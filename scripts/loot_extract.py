"""Quest machine, LOOT-01 — reward extractor: Classic reward items of the game's quests into a committed snapshot.

Owner 2026-12-10 (docs/OPEN-WORK.md, LOOT-01): quest rewards as in Classic 1.12, every item, choice and fixed.
Sources:
  1. scripts/data/classic-quest-numbers.json (scripts/quest_numbers.py): the reward items of quest_template of the VMaNGOS
     database, 1.12. The wiki pages mix in retail rewards and lose counts and choices (owner 2026-12-24: «исправить с DB»).
  2. Wowhead Classic tooltips (nether.wowhead.com/classic/tooltip/item/<id>, dataEnv=4; network, only when run by hand): locale=7
     (ruRU) for the name, slot, armour/weapon type, armour, stats, damage, required level, class restriction, effects and sell price;
     locale=0 for the English name.
Output: src/quests/classic/rewards.json (by Classic quest id).
Do not edit it by hand: corrections go to src/quests/loot.json (scripts/build_quest_data.py applies them).
Run: python3 scripts/loot_extract.py [--cache DIR]
"""
import html
import json
import re
import sys
import tempfile
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TIP = 'https://nether.wowhead.com/classic/tooltip/item/{id}?dataEnv=4&locale={loc}'
ZONES = ['elwynn', 'westfall', 'loch-modan', 'redridge', 'duskwood', 'wetlands', 'hillsbrad', 'alterac', 'arathi', 'stranglethorn', 'dun-morogh', 'badlands', 'teldrassil', 'darkshore', 'moonglade', 'swamp-of-sorrows']
OUT = ROOT / 'src/quests/classic/rewards.json'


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
    numbers = json.loads((ROOT / 'scripts/data/classic-quest-numbers.json').read_text(encoding='utf-8'))['quests']  # scripts/quest_numbers.py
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
        r = numbers[str(i)]
        if missing := [x for x in r['choice'] + [f[0] for f in r['fixed']] if not take(x, str(x))]:
            raise SystemExit(f'quest {i}: items {missing} are not in Wowhead Classic')
        choice, fixed = r['choice'], r['fixed']
        if len(choice) == 1:  # a choice of one is a fixed reward
            choice, fixed = [], [[choice[0], 1]] + fixed
        quests[str(i)] = {k: v for k, v in {'title': snap[i]['title'], 'choice': choice, 'fixed': fixed}.items() if v or k == 'title'}
    data = {'source': 'quest_template of VMaNGOS 1.12 (scripts/data/classic-quest-numbers.json); nether.wowhead.com Classic tooltips (ruRU, enUS)',
            'retrieved': time.strftime('%Y-%m-%d'), 'quests': quests,
            'items': {str(k): items[k] for k in sorted(items)}}
    OUT.write_text(json.dumps(data, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print('wrote', OUT.relative_to(ROOT), len(quests), 'quests,', len(items), 'items')


if __name__ == '__main__':
    main(sys.argv[1:])
