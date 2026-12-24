"""Quest machine, LOOT-01 — reward extractor: Classic reward items of the game's quests into a committed snapshot.

Owner 2026-12-10 (docs/OPEN-WORK.md, LOOT-01): quest rewards as in Classic 1.12, every item, choice and fixed.
Sources (network, only when run by hand):
  1. warcraft.wiki.gg quest pages (the same pages scripts/quest_extract.py reads): the «Rewards» section, or the
     Questbox «rewards» field when the page has no such section. «choose one» lists are choices, «receive» lists are fixed.
  2. warcraft.wiki.gg item pages: the item id (the «#Classic» data block when there is one). «Forever only» items
     (Season of Discovery, 1.15) are dropped.
  3. Wowhead Classic tooltips (nether.wowhead.com/classic/tooltip/item/<id>, dataEnv=4): locale=7 (ruRU) for the name,
     slot, armour/weapon type, armour, stats, damage, required level, class restriction, effects and sell price;
     locale=0 for the English name. An item Wowhead Classic does not know is not a Classic item (retail rewards on mixed
     wiki pages) and is dropped with the reason.
Output: src/quests/classic/rewards.json (by Classic quest id; dropped entries keep their reason for the report).
Do not edit it by hand: corrections go to src/quests/loot.json (scripts/build_quest_data.py applies them).
Run: python3 scripts/loot_extract.py [--cache DIR]
"""
import hashlib
import html
import json
import re
import sys
import tempfile
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
API = 'https://warcraft.wiki.gg/api.php'
TIP = 'https://nether.wowhead.com/classic/tooltip/item/{id}?dataEnv=4&locale={loc}'
ZONES = ['elwynn', 'westfall', 'loch-modan', 'redridge', 'duskwood', 'wetlands', 'hillsbrad', 'alterac', 'arathi', 'stranglethorn']
OUT = ROOT / 'src/quests/classic/rewards.json'
# Quests whose wiki page lists only later (retail) rewards: the rewards of 1.12 from quest_template of the VMaNGOS database
# (RewChoiceItemId, RewItemId; dump and migrations: scripts/build_creature_spells.py), 2026-12-24. Every other quest of Loch Modan agrees with it.
QUEST_TEMPLATE = {
    297: {'choice': [5241, 6186, 3154]},  # Gathering Idols
    531: {'choice': [3574, 3573]},  # Vyrin's Revenge
}
NOT_ITEMS = {'xp', 'experience', 'reputation', 'money', 'copper', 'silver', 'gold', 'stormwind', 'ironforge', 'darnassus',
             'gnomeregan exiles', 'exodar'}


def get(url, cache, name, wiki=True):
    path = cache / (name + '.json')
    if path.exists():
        return json.loads(path.read_text(encoding='utf-8'))
    req = urllib.request.Request(url, headers={'User-Agent': 'quest-machine-extractor/1.0'})
    data = None
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                data = json.loads(r.read().decode('utf-8'))
            break
        except urllib.error.HTTPError as e:
            if e.code == 404:
                data = {'error': 404}
                break
            if attempt == 3:
                raise
            time.sleep(2 ** attempt)
        except OSError:
            if attempt == 3:
                raise
            time.sleep(2 ** attempt)
    path.write_text(json.dumps(data), encoding='utf-8')
    time.sleep(0.2 if wiki else 0.1)
    return data


def wiki_pages(titles, cache, tag):
    """Wikitext of pages by title (redirects followed), 40 titles per request."""
    pages = {}
    titles = sorted(set(titles))
    for n in range(0, len(titles), 40):
        part = titles[n:n + 40]
        url = API + '?' + urllib.parse.urlencode({'action': 'query', 'prop': 'revisions', 'rvprop': 'content', 'rvslots': 'main',
                                                  'redirects': 1, 'titles': '|'.join(part), 'format': 'json'})
        data = get(url, cache, tag + '-' + hashlib.sha1('|'.join(part).encode()).hexdigest()[:12])
        alias = {r['from']: r['to'] for r in data['query'].get('redirects', []) + data['query'].get('normalized', [])}
        got = {p['title']: p for p in data['query']['pages'].values()}
        for t in part:
            target = alias.get(alias.get(t, t), alias.get(t, t))
            p = got.get(target)
            if p and 'revisions' in p:
                pages[t] = p['revisions'][0]['slots']['main']['*']
    return pages


def link_title(text):
    m = re.match(r'\s*\[\[([^\]|#]+)(?:#([^\]|]*))?', text)
    return (m.group(1).strip(), (m.group(2) or '').strip()) if m else (None, '')


def parse_rewards(text):
    """[(title, anchor, count, group)] from a quest page; group is 'choice' or 'fixed'."""
    out = []
    m = re.search(r'==\s*Rewards?\s*==\n(.*?)(?=\n==[^=]|\Z)', text, re.S)
    if m:
        body = m.group(1)
        # {{Itembox|header|item|item|q1=5|...}}: positional items, qN = count of the N-th item.
        def itembox(mm):
            parts = [p.strip() for p in re.split(r'\|(?![^{]*\}\})', mm.group(1))]
            head, rest = parts[0], parts[1:]
            group = 'choice' if re.search(r'choose|one of', head, re.I) else 'fixed'
            names = [p for p in rest if p and not re.match(r'q\d+\s*=', p)]
            qty = {int(q.group(1)): int(q.group(2)) for p in rest for q in [re.match(r'q(\d+)\s*=\s*(\d+)', p)] if q}
            lines = []
            for i, name in enumerate(names, 1):
                lines.append(('CHOICE' if group == 'choice' else 'FIXED', '*' + str(qty.get(i, 1)) + ' [[' + name + ']]'))
            return '\n' + '\n'.join(g + l for g, l in lines) + '\n'
        body = re.sub(r'\{\{[Ii]tembox\|((?:[^{}]|\{\{[^{}]*\}\})*)\}\}', itembox, body)
        group = 'fixed'
        for line in body.split('\n'):
            s = line.strip()
            forced = None
            if s.startswith('CHOICE*') or s.startswith('FIXED*'):
                forced = 'choice' if s.startswith('CHOICE') else 'fixed'
                s = s[s.index('*'):]
            elif re.search(r'choose|one of', s, re.I) and not s.startswith('*'):
                group = 'choice'
                continue
            elif re.search(r'receive|gain', s, re.I) and not s.startswith('*'):
                group = 'fixed'
                continue
            if not (s.startswith('*') or s.startswith('|')):
                continue
            # a darktable row «{{qty|10}} [[A]] {{*}} {{qty|10}} [[B]]», or a list line «*3 [[A]]», «*[[A]] or [[B]]»
            chunks = re.split(r'\{\{\*\}\}|\bor\b', s)
            alternatives = len(chunks) > 1 and ' or ' in s
            for chunk in chunks:
                for mm in re.finditer(r'(?:\{\{qty\|(\d+)\}\}\s*|(?<![\d,])(\d+)\s+)?\[\[([^\]|#]+)(?:#([^\]|]*))?(?:\|[^\]]*)?\]\]([^\[]*)', chunk):
                    title = mm.group(3).strip()
                    if title.lower() in NOT_ITEMS or '(faction)' in title or title.startswith(('File:', 'Category:')):
                        continue
                    tail = mm.group(5) or ''
                    count = int(mm.group(1) or mm.group(2) or 1)
                    out.append({'title': title, 'anchor': (mm.group(4) or '').strip(), 'count': count,
                                'group': 'choice' if alternatives else (forced or group), 'forever': 'Forever-inline' in tail})
    if not out:
        box = re.search(r'\|\s*rewards\s*=\s*([^\n]*)', text)
        if box and box.group(1).strip():
            value = box.group(1)
            alternatives = bool(re.search(r'\bor\b|,', value))
            fixed_tail = value.split('&', 1)[1] if '&' in value else ''
            head = value.split('&', 1)[0]
            for part, group in ((head, 'choice' if alternatives else 'fixed'), (fixed_tail, 'fixed')):
                for mm in re.finditer(r'\[\[([^\]|#]+)(?:#([^\]|]*))?(?:\|[^\]]*)?\]\]([^\[]*)', part):
                    out.append({'title': mm.group(1).strip(), 'anchor': (mm.group(2) or '').strip(), 'count': 1, 'group': group,
                                'forever': 'Forever-inline' in (mm.group(3) or '')})
    # one-item «choice» lists are fixed rewards
    if sum(1 for r in out if r['group'] == 'choice') == 1:
        for r in out:
            r['group'] = 'fixed'
    seen, unique = set(), []
    for r in out:
        if (r['title'], r['group']) not in seen:
            seen.add((r['title'], r['group']))
            unique.append(r)
    return unique


def item_id(text, anchor):
    """Item id from an item page: the «#Classic» data block if the page has one, else the first block."""
    if re.search(r'\{\{Forever only', text):
        return None, 'Season of Discovery (Forever only)'
    blocks = re.findall(r'\{\{#data:(#?[^\n|]*)\n(.*?)\n\}\}', text, re.S)
    if not blocks:
        m = re.search(r'Elinks-item\|(\d+)', text)
        return (int(m.group(1)), '') if m else (None, 'no item id on the wiki page')
    chosen = None
    for name, body in blocks:
        if name.strip().lower() == '#classic':
            chosen = body
    chosen = chosen or blocks[0][1]
    m = re.search(r'\|\s*itemid\s*=\s*(\d+)', chosen)
    return (int(m.group(1)), '') if m else (None, 'no item id on the wiki page')


SLOTS = {'Голова': 'head', 'Шея': 'neck', 'Плечи': 'shoulder', 'Плечо': 'shoulder', 'Спина': 'back', 'Грудь': 'chest', 'Рубашка': 'shirt',
         'Гербовая накидка': 'tabard', 'Запястья': 'wrist', 'Кисти рук': 'hands', 'Пояс': 'waist', 'Ноги': 'legs', 'Ступни': 'feet',
         'Палец': 'finger', 'Аксессуар': 'trinket', 'Одноручное': 'onehand', 'Двуручное': 'twohand', 'Правая рука': 'mainhand',
         'Левая рука': 'offhand', 'Не для боя': 'holdable', 'Для левой руки': 'holdable', 'Дальний бой': 'ranged', 'Метательное': 'thrown',
         'Боеприпасы': 'ammo', 'Реликвия': 'relic', 'Сумка': 'bag', 'Колчан': 'quiver', 'Подсумок': 'pouch'}
# Item class:subclass of Wowhead's «scstartC:S» marker (Classic item_template class/subclass).
WEAPON = {0: 'axe', 1: 'axe2h', 2: 'bow', 3: 'gun', 4: 'mace', 5: 'mace2h', 6: 'polearm', 7: 'sword', 8: 'sword2h', 10: 'staff',
          13: 'fist', 14: 'misc', 15: 'dagger', 16: 'thrown', 18: 'crossbow', 19: 'wand', 20: 'fishingpole'}
ARMOR = {0: 'misc', 1: 'cloth', 2: 'leather', 3: 'mail', 4: 'plate', 6: 'shield', 7: 'libram', 8: 'idol', 9: 'totem'}
STATS = {'stat3': 'agility', 'stat4': 'strength', 'stat5': 'intellect', 'stat6': 'spirit', 'stat7': 'stamina'}
RESIST = {'огню': 'fire', 'льду': 'frost', 'силам природы': 'nature', 'темной магии': 'shadow', 'тёмной магии': 'shadow', 'тайной магии': 'arcane'}


def text_of(fragment):
    return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', '', fragment))).strip()


def parse_tooltip(tip):
    """Fields of a Wowhead Classic ruRU tooltip."""
    t = tip['tooltip']
    d = {'name': tip['name'], 'quality': tip.get('quality', 1), 'icon': tip.get('icon', '')}
    m = re.search(r'<table width="100%"><tr><td>([^<]*)</td>(?:<th>(?:<!--scstart(\d+):(-?\d+)-->)?)?', t)
    if m and m.group(1).strip() in SLOTS:
        d['invType'] = SLOTS[m.group(1).strip()]
        if m.group(2):
            cls, sub = int(m.group(2)), int(m.group(3))
            d['itemClass'] = 'weapon' if cls == 2 else 'armor' if cls == 4 else 'container' if cls in (1, 11) else str(cls)
            if cls == 2:
                d['subtype'] = WEAPON.get(sub, 'misc')
            elif cls == 4:
                d['subtype'] = ARMOR.get(sub, 'misc')
    if d.get('subtype') == 'shield':
        d['invType'] = 'shield'
    m = re.search(r'<!--amr-->[^0-9]*(\d+)', t)
    if m:
        d['armor'] = int(m.group(1))
    for k, v in STATS.items():
        m = re.search(r'<!--' + k + r'-->\+?(-?\d+)', t)
        if m:
            d[v] = int(m.group(1))
    for word, school in RESIST.items():
        m = re.search(r'\+(\d+) к сопротивлению ' + word, t)
        if m:
            d.setdefault('resist', {})[school] = int(m.group(1))
    m = re.search(r'<!--dmg-->[^0-9]*(\d+)\s*-\s*(\d+)', t)
    if m:
        d['dmg'] = [int(m.group(1)), int(m.group(2))]
    m = re.search(r'<!--spd-->([\d.,]+)', t)
    if m:
        d['speed'] = float(m.group(1).replace(',', '.'))
    m = re.search(r'<!--rlvl-->(\d+)', t)
    if m:
        d['requiredLevel'] = int(m.group(1))
    m = re.search(r'Классы:\s*(.*?)</td>|Классы:\s*(.*?)<br', t)
    if m:
        d['classes'] = [text_of(c) for c in (m.group(1) or m.group(2)).split(',')]
    effects = []
    for e in re.finditer(r'<span[^>]*class="q2"[^>]*>(.*?)</span>', t, re.S):
        body = text_of(e.group(1))
        if body.startswith('Использование:'):
            effects.append({'kind': 'use', 'text': body.split(':', 1)[1].strip()})
        elif body.startswith('Если на персонаже:'):
            effects.append({'kind': 'equip', 'text': body.split(':', 1)[1].strip()})
        elif body.startswith('Вероятность при попадании:'):
            effects.append({'kind': 'hit', 'text': body.split(':', 1)[1].strip()})
    if effects:
        d['effects'] = effects
    m = re.search(r'<span class="q">&quot;(.*?)&quot;</span>|<span class="q">"(.*?)"</span>', t)
    if m:
        d['flavor'] = text_of(m.group(1) or m.group(2))
    if 'Становится персональным при надевании' in t:
        d['bind'] = 'equip'
    elif 'Становится персональным при поднятии' in t:
        d['bind'] = 'pickup'
    if 'Предмет, необходимый для задания' in t:
        d['questItem'] = True
    m = re.search(r'Максимум в стопке:\s*(\d+)', t)
    if m:
        d['stack'] = int(m.group(1))
    m = re.search(r'<br />(Сумка|Колчан|Подсумок) \(ячеек: (\d+)\)', t)
    if m:
        d['invType'] = SLOTS[m.group(1)]
        d['bagSlots'] = int(m.group(2))
    m = re.search(r'whtt-sellprice.*?</div>', t, re.S)
    if m:
        d['sellPrice'] = sum(int(n) * {'gold': 10000, 'silver': 100, 'copper': 1}[u] for u, n in re.findall(r'class="money(gold|silver|copper)">(\d+)<', m.group(0)))
    return d


def main(argv):
    cache = Path(argv[argv.index('--cache') + 1]) if '--cache' in argv else Path(tempfile.gettempdir()) / 'azerot-loot-extract'
    cache.mkdir(parents=True, exist_ok=True)
    snap = {}
    for z in ZONES:
        for q in json.loads((ROOT / 'src/quests/classic' / (z + '.json')).read_text(encoding='utf-8'))['quests']:
            snap.setdefault(q['id'], q)
    ids = sorted({g['classic'] for z in ZONES for g in json.loads((ROOT / 'src/quests/zones' / (z + '.json')).read_text(encoding='utf-8'))['game'] if g.get('classic')})
    quest_pages = wiki_pages([snap[i]['title'] for i in ids], cache, 'quest')
    rewards = {i: parse_rewards(quest_pages.get(snap[i]['title'], '')) for i in ids}
    item_pages = wiki_pages([r['title'] for rs in rewards.values() for r in rs], cache, 'item')
    items, tips = {}, {}
    quests = {}

    def take(iid, title):
        if iid not in tips:
            ru = get(TIP.format(id=iid, loc=7), cache, f'tip-{iid}-7', wiki=False)
            en = get(TIP.format(id=iid, loc=0), cache, f'tip-{iid}-0', wiki=False) if ru and 'tooltip' in ru else None
            tips[iid] = (ru, en)
        ru, en = tips[iid]
        if not ru or 'tooltip' not in ru or not ru.get('name'):
            return False
        if iid not in items:
            d = parse_tooltip(ru)
            d['englishName'] = (en or {}).get('name', title)
            items[iid] = d
        return True

    for i in ids:
        entry = {'title': snap[i]['title'], 'choice': [], 'fixed': [], 'dropped': []}
        for r in rewards[i]:
            if r['forever']:
                entry['dropped'].append({'title': r['title'], 'why': 'Season of Discovery (Forever)'})
                continue
            iid, why = item_id(item_pages.get(r['title'], ''), r['anchor'])
            if iid is None:
                entry['dropped'].append({'title': r['title'], 'why': why or 'no wiki item page'})
                continue
            if not take(iid, r['title']):
                entry['dropped'].append({'title': r['title'], 'id': iid, 'why': 'not in Wowhead Classic (retail reward)'})
                continue
            if iid in entry['choice'] or any(f[0] == iid for f in entry['fixed']):
                continue  # the same item listed twice (retail list and a «Classic only» section)
            if r['group'] == 'choice':
                entry['choice'].append(iid)
            else:
                entry['fixed'].append([iid, r['count']])
        if len(entry['choice']) == 1:  # a choice of one is a fixed reward
            entry['fixed'].insert(0, [entry['choice'].pop(), 1])
        if i in QUEST_TEMPLATE:
            entry['choice'], entry['fixed'] = QUEST_TEMPLATE[i].get('choice', []), QUEST_TEMPLATE[i].get('fixed', [])
            if missing := [x for x in entry['choice'] + [f[0] for f in entry['fixed']] if not take(x, str(x))]:
                raise SystemExit(f'quest {i}: items {missing} are not in Wowhead Classic')
        quests[str(i)] = {k: v for k, v in entry.items() if v or k == 'title'}
    data = {'source': 'warcraft.wiki.gg quest and item pages; nether.wowhead.com Classic tooltips (ruRU, enUS)',
            'retrieved': time.strftime('%Y-%m-%d'), 'quests': quests,
            'items': {str(k): items[k] for k in sorted(items)}}
    OUT.write_text(json.dumps(data, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print('wrote', OUT.relative_to(ROOT), len(quests), 'quests,', len(items), 'items,',
          sum(len(q.get('dropped', [])) for q in quests.values()), 'dropped')


if __name__ == '__main__':
    main(sys.argv[1:])
