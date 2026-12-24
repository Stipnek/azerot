"""Writes the files of this folder from the VMaNGOS database: a page per dungeon, loot.json (rows as scripts/data/classic-dungeon-loot.json), items.md and items.json (items the game does not give), quests-capitals.md, xp.json.

  python3 docs/evidence/dungeons-2026-12-24/report.py SOCKET CSV CORE
  SOCKET: the database (docs/source-map.md, «Умения врагов»); CSV: SpellName, SpellDuration, SpellCastTimes, UiMap, UiMapAssignment of wago.tools, build 1.15.9.71313, ruRU; CORE: a checkout of vmangos/core.
"""
from collections import Counter, defaultdict
from pathlib import Path
import csv
import json
import math
import re
import sys

from classic import PATCH, Loot, Skills, Spells, item_rows, newest, num, sql
from collect import MAPS, creatures, spawns

HERE, ROOT = Path(__file__).resolve().parent, Path(__file__).resolve().parents[3]
# key -> name, meeting stone (gameobject type 23: levels data0-data1), entrances (areatrigger), continent
D = {
    'ragefire': ('Огненная пропасть', 179596, {2230: ''}), 'wailing': ('Пещеры Стенаний', 178884, {228: ''}), 'deadmines': ('Мёртвые копи', 178834, {78: ''}), 'shadowfang': ('Крепость Темного Клыка', 178845, {145: ''}),
    'blackfathom': ('Непроглядная Пучина', 178828, {257: ''}), 'stockade': ('Тюрьма Штормграда', 179595, {101: ''}), 'gnomeregan': ('Гномреган', 179555, {324: 'главный вход', 523: 'задний вход'}),
    'kraul': ('Лабиринты Иглошкурых', 178825, {244: ''}), 'monastery': ('Монастырь Алого ордена', 178844, {45: 'Кладбище', 614: 'Библиотека', 612: 'Оружейная', 610: 'Собор'}), 'downs': ('Курганы Иглошкурых', 178824, {442: ''}),
    'uldaman': ('Ульдаман', 178833, {286: 'главный вход', 902: 'задний вход'}), 'zulfarrak': ("Зул'Фаррак", 178829, {924: ''}), 'maraudon': ('Мародон', 178827, {3133: 'оранжевый вход', 3134: 'фиолетовый вход'}),
    'sunken': ('Затонувший храм', 179554, {446: ''}), 'depths': ('Глубины Черной горы', 179584, {1466: ''}), 'spire': ('Пик Черной горы', 179585, {1468: ''}), 'diremaul': ('Забытый Город', 178826, {3183: '', 3184: '', 3185: '', 3186: '', 3187: '', 3189: ''}),
    'scholomance': ('Некроситет', 178832, {2567: ''}), 'stratholme': ('Стратхольм', 178831, {2216: 'главный вход', 2214: 'служебный вход'})}
KALIMDOR = {'ragefire', 'wailing', 'blackfathom', 'kraul', 'downs', 'zulfarrak', 'maraudon', 'diremaul'}
# Bosses the server script, a game object or an event brings in: they have no row in `creature`. Bosses that stand there are found by xp_multiplier 2 or rank rare.
SUMMONED = {'deadmines': [643], 'gnomeregan': [7361], 'wailing': [3654], 'blackfathom': [12876], 'downs': [7355, 7356], 'zulfarrak': [7273, 7796, 7275], 'sunken': [8443], 'depths': [9027, 9028, 9029, 9030, 9031, 9032, 9034, 9035, 9036, 9037, 9038, 9040, 9537],
            'spire': [10268, 10584, 10264, 10339], 'scholomance': [10506, 1853], 'stratholme': [10439, 10808, 10813, 11143, 10516], 'diremaul': [14354]}
ALSO_BOSS = {9039, 10162, 8923, 14308, 10812, 7274}
NOT_BOSS = {10000, 6906}  # the event double of Arugal; Baelog is an enemy of the Horde only
CITIES = {'Штормград', 'Стальгорн', 'Дарнасс', 'Подгород', 'Оргриммар', 'Громовой Утес'}
# UiMapAssignment boxes overlap; the zone of these quest givers is chosen by hand among the boxes that hold the point.
ZONE = {270: 'Сумеречный лес', 1443: 'Болото Печали', 2921: 'Бесплодные земли', 3446: 'Степи', 3448: 'Степи', 3665: 'Степи', 3980: 'Предгорья Хилсбрада', 3982: 'Предгорья Хилсбрада', 4048: 'Фералас', 4453: 'Тысяча Игл', 4630: 'Тысяча Игл',
        4967: 'Пылевые топи', 5598: 'Внутренние земли', 5767: 'Степи', 5768: 'Степи', 5878: 'Степи', 6176: 'Альтеракские горы', 6247: 'Степи', 6546: 'Пылевые топи', 6548: 'Тысяча Игл', 6768: 'Альтеракские горы', 6868: 'Бесплодные земли',
        7407: 'Танарис', 7572: 'Болото Печали', 8022: 'Выжженные земли', 8418: 'Степи', 8496: 'Степи', 8997: 'Темные берега', 9077: 'Бесплодные земли', 9078: 'Бесплодные земли', 9080: 'Бесплодные земли', 9081: 'Бесплодные земли', 9084: 'Бесплодные земли',
        9536: 'Пылающие степи', 9540: 'Выжженные земли', 9544: 'Пылающие степи', 9563: 'Пылающие степи', 9836: 'Пылающие степи', 10260: 'Пылающие степи', 10267: 'Пылающие степи', 10838: 'Западные Чумные земли', 10922: 'Оскверненный лес',
        10976: 'Западные Чумные земли', 11023: 'Западные Чумные земли', 11140: 'Восточные Чумные земли', 11216: 'Западные Чумные земли', 11286: 'Западные Чумные земли', 11872: 'Западные Чумные земли', 11878: 'Восточные Чумные земли',
        11936: 'Западные Чумные земли', 12736: 'Ясеневый лес', 12866: 'Степи', 16016: 'Восточные Чумные земли', 16033: 'Пылающие степи', 1855: 'Западные Чумные земли', 10918: 'Азшара', 13278: 'Азшара', 15282: 'Силитус', 14463: 'Выжженные земли'}
OURS = {'Элвиннский лес', 'Западный Край', 'Лок Модан', 'Красногорье', 'Сумеречный лес', 'Болотина', 'Тирисфальские леса', 'Предгорья Хилсбрада', 'Альтеракские горы', 'Нагорье Арати', 'Тернистая долина'}
QUALITY = ['серая', 'белая', 'зелёная', 'синяя', 'эпик', 'легендарная']
SLOT = {1: 'голова', 2: 'шея', 3: 'плечи', 4: 'рубашка', 5: 'грудь', 6: 'пояс', 7: 'ноги', 8: 'ступни', 9: 'запястья', 10: 'кисти рук', 11: 'палец', 12: 'аксессуар', 13: 'одноручное', 14: 'щит', 15: 'лук', 16: 'спина', 17: 'двуручное', 19: 'накидка',
        20: 'грудь', 21: 'правая рука', 22: 'левая рука', 23: 'в левой руке', 25: 'метательное', 26: 'дальний бой', 28: 'реликвия', 18: 'сумка'}
ARMOR, WEAPON = {1: 'ткань', 2: 'кожа', 3: 'кольчуга', 4: 'латы'}, {0: 'топор', 1: 'топор', 2: 'лук', 3: 'ружьё', 4: 'дробящее', 5: 'дробящее', 6: 'древковое', 7: 'меч', 8: 'меч', 10: 'посох', 13: 'кистевое', 15: 'кинжал', 16: 'метательное', 18: 'арбалет', 19: 'жезл', 20: 'удочка'}
STAT = {3: 'ловк.', 4: 'сила', 5: 'инт.', 6: 'дух', 7: 'вын.', 0: 'мана', 1: 'здоровье'}
RANK = {0: '', 1: ' элита', 2: ' редкий', 3: ' босс', 4: ' редкий'}

db, folder, core = sys.argv[1], Path(sys.argv[2]), Path(sys.argv[3])
spells = Spells(db, folder)
skills, L, I = Skills(db, spells), Loot(db), item_rows(db)
count, points = spawns(db)
present = {i for c in count.values() for i in c} | {i for v in SUMMONED.values() for i in v}
C = creatures(db, ','.join(map(str, sorted(present))))
names = {r['ID']: r['Name_lang'] for r in csv.DictReader(open(folder / 'UiMap.csv', encoding='utf-8'))}
boxes = [(names[r['UiMapID']], int(r['MapID']), *(float(r[f'Region_{k}']) for k in (0, 1, 3, 4))) for r in csv.DictReader(open(folder / 'UiMapAssignment.csv', encoding='utf-8')) if r['UiMapID'] in names]


def where(m, x, y, prefer=None):
    got = sorted((x1 - x0, n, 100 * (y1 - y) / (y1 - y0), 100 * (x1 - x) / (x1 - x0)) for n, mm, x0, y0, x1, y1 in boxes if mm == m and x0 <= x <= x1 and y0 <= y <= y1 and x1 - x0 < 9000)
    if prefer:
        got = [g for g in got if g[1] == prefer]
    else:
        got = [g for g in got if g[1] in CITIES] or got
    return (got[0][1], round(got[0][2], 1), round(got[0][3], 1)) if got else ('?', 0, 0)


# ---- server scripts (C++): the spells an AI uses
AI = {}
for f in core.glob('src/scripts/**/*.cpp'):
    text = f.read_text(encoding='utf-8', errors='replace')
    const = {n: int(v) for n, v in re.findall(r'\b(\w*SPELL\w*|\w+)\s*=\s*(\d{2,5})\b', text) if 'SPELL' in n}
    for block in re.split(r'=\s*new Script\b|new Script;', text)[1:]:
        name, get = re.search(r'->Name\s*=\s*"([^"]+)"', block), re.search(r'->GetAI\s*=\s*&?\s*(\w+)', block)
        body = get and re.search(r'\b' + get.group(1) + r'\b[^;{]*\{[^}]*new\s+(\w+)', text)
        start = body and re.search(r'struct\s+' + body.group(1) + r'\b[^;{]*\{', text)
        if name and start:
            depth, k = 1, start.end()
            while depth and k < len(text):
                depth += {'{': 1, '}': -1}.get(text[k], 0)
                k += 1
            used = [const[n] for n in dict.fromkeys(re.findall(r'\b\w*SPELL\w*\b', text[start.start():k])) if n in const]
            AI[name.group(1)] = (str(f.relative_to(core)), used)


def skill_list(c):
    out = skills.of(c)
    if c['script_name'] in AI:
        src, used = AI[c['script_name']]
        out += [spells.text(s, c['level_max']) for s in used]
        out.append(f'время и порядок — в скрипте `{src.split("/")[-1]}`')
    elif c['script_name']:
        out.append(f'скрипт `{c["script_name"]}`')
    return out


def levels(c):
    return str(c['level_min']) if c['level_min'] == c['level_max'] else f'{c["level_min"]}–{c["level_max"]}'


stats = {(int(k), int(l)): (int(h), int(a), int(m)) for k, l, h, a, m in sql(db, 'select class, level, health, armor, mana from creature_classlevelstats')}
health = lambda c: '–'.join(dict.fromkeys(str(round(stats[(c['unit_class'], l)][0] * c['health_multiplier'])) for l in (c['level_min'], c['level_max'])))
cname = lambda c: f'{c["ru"] or c["name"]} ({c["name"]}, {c["entry"]})' if c['ru'] else f'{c["name"]} ({c["entry"]})'
gear = lambda i: I[i]['class'] in (2, 4) and I[i]['inventory_type'] not in (0, 18, 19, 4)
iname = lambda i: f'{I[i]["ru"]} ({i})'
pct = lambda p: f'{100 * p:.0f}%' if p >= 0.0995 else f'{100 * p:.1f}%'.replace('.', ',') if p >= 0.00995 else f'{100 * p:.2f}%'.replace('.', ',')


def describe(i):
    d = I[i]
    kind = (ARMOR.get(d['subclass'], '') if d['class'] == 4 else WEAPON.get(d['subclass'], '')) if d['class'] in (2, 4) else ''
    t = [QUALITY[d['quality']], ' '.join(x for x in (SLOT.get(d['inventory_type'], ''), kind) if x), f'треб. {d["required_level"]}' if d['required_level'] > 1 else f'ур. вещи {d["item_level"]}']
    if d['class'] == 2 and d['delay']:
        t.append(f'урон {num(d["dmg_min1"])}–{num(d["dmg_max1"])}, {d["delay"] / 1000:.1f} с'.replace('.', ','))
    if d['armor']:
        t.append(f'броня {d["armor"]}')
    t += [f'{STAT[d[f"stat_type{n}"]]} {d[f"stat_value{n}"]:+d}' for n in range(1, 11) if d[f'stat_value{n}'] and d[f'stat_type{n}'] in STAT]
    if d['random_property']:
        t.append('случайный суффикс')
    if any(d[f'spellid_{n}'] for n in (1, 2, 3)):
        t.append('особый эффект')
    return ', '.join(x for x in t if x)


# ---- where every item of 1.12 comes from
all_c = {int(e): (int(l), n, int(lo), int(hi), int(p), int(s)) for e, l, n, lo, hi, p, s in sql(db, f'select entry, loot_id, name, level_min, level_max, pickpocket_loot_id, skinning_loot_id from creature_template c where {newest("creature_template", "c")}')}
world = {int(i) for r in sql(db, f'select distinct id, id2, id3, id4, id5 from creature where patch_min <= {PATCH} and patch_max >= {PATCH} and map not in ({",".join(map(str, MAPS))})') for i in r if int(i)}
inside = defaultdict(dict)
for m, c in count.items():
    for i, n in c.items():
        inside[i][MAPS[m][0]] = n
for k, v in SUMMONED.items():
    for i in v:
        inside[i][k] = 1.0
sources, droppers = defaultdict(list), Counter()
for e, (loot, name, lo, hi, _p, _s) in all_c.items():
    if loot and (e in world or e in inside):
        for i, (p, quest, ref) in L.chances('creature', loot).items():
            droppers[i] += 1
            for k, n in inside.get(e, {}).items():
                sources[i].append((k, 'враг', e, p, n))
            if e in world:
                sources[i].append(('мир', 'враг', e, p, 1))
gobs = defaultdict(set)
for i, m in sql(db, f'select distinct id, map from gameobject where patch_min <= {PATCH} and patch_max >= {PATCH}'):
    gobs[int(i)].add(MAPS[int(m)][0] if int(m) in MAPS else 'мир')
gname = dict(sql(db, 'select entry, name_loc8 from locales_gameobject'))
chests = defaultdict(list)
for e, name, table in sql(db, f'select entry, name, data1 from gameobject_template g where type in (3, 25) and {newest("gameobject_template", "g")}'):
    for k in gobs.get(int(e), ()):
        chests[k].append((int(e), gname.get(e) or name, int(table)))
        for i, (p, quest, ref) in L.chances('gameobject', int(table)).items():
            sources[i].append((k, 'сундук', int(e), p, 1))
quest_rel = {t: defaultdict(list) for t in ('creature_questrelation', 'creature_involvedrelation', 'gameobject_questrelation', 'gameobject_involvedrelation')}
for t, d in quest_rel.items():
    for i, q in sql(db, f'select id, quest from {t} where patch_min <= {PATCH} and patch_max >= {PATCH}'):
        d[int(q)].append(int(i))
f = 'entry Title ZoneOrSort MinLevel QuestLevel Type RequiredClasses RequiredRaces RequiredSkill PrevQuestId Method SpecialFlags RewXP RewOrReqMoney SrcItemId NextQuestInChain'.split() + [f'{a}{n}' for n in range(1, 5) for a in ('ReqItemId', 'ReqItemCount', 'ReqCreatureOrGOId', 'ReqCreatureOrGOCount', 'RewItemId', 'RewItemCount')] + [f'RewChoiceItemId{n}' for n in range(1, 7)]
qru = dict(sql(db, 'select entry, Title_loc8 from locales_quest'))
Q = {}
for r in sql(db, f'select {", ".join(f)} from quest_template q where {newest("quest_template", "q")}'):
    q = {k: v if k == 'Title' else int(v) for k, v in zip(f, r)}
    q['ru'] = qru.get(r[0]) or q['Title']
    q['rewards'] = [q[f'RewChoiceItemId{n}'] for n in range(1, 7) if q[f'RewChoiceItemId{n}']]
    q['fixed'] = [(q[f'RewItemId{n}'], q[f'RewItemCount{n}']) for n in range(1, 5) if q[f'RewItemId{n}']]
    Q[q['entry']] = q
starts = defaultdict(list)
for i, d in I.items():
    if d['start_quest']:
        starts[d['start_quest']].append(i)
given = lambda q: quest_rel['creature_questrelation'].get(q) or quest_rel['gameobject_questrelation'].get(q) or [i for i in starts.get(q, []) if sources.get(i)]
for i, q in Q.items():
    if q['Method'] and given(i) and q['QuestLevel']:
        for item in q['rewards'] + [x for x, _ in q['fixed']]:
            sources[item].append(('задание', 'задание', i, 1, 1))
for item, vendor in sql(db, f'select v.item, v.entry from npc_vendor v union select v.item, c.entry from npc_vendor_template v join creature_template c on c.vendor_id = v.entry'):
    if int(vendor) in world:
        sources[int(item)].append(('торговец', 'торговец', int(vendor), 1, 1))
taught = {int(s) for s, in sql(db, 'select effectTriggerSpell1 from spell_template where effect1 = 36 union select spell from npc_trainer union select spell from npc_trainer_template union select ability from (select spell_id as ability from skill_line_ability) a')}
for i, *made in sql(db, 'select entry, effectItemType1, effectItemType2, effectItemType3 from spell_template where 24 in (effect1, effect2, effect3) and build <= 5875'):
    if int(i) in taught:
        for x in made:
            if int(x):
                sources[int(x)].append(('профессия', 'профессия', int(i), 1, 1))
for i in list(I):
    if L.t['item'].get(i) and sources.get(i):
        for x, (p, quest, ref) in L.chances('item', i).items():
            sources[x].append(('из предмета', 'предмет', i, p, 1))
for t, kind in (('fishing', 'рыбалка'),):
    for e in L.t[t]:
        for x, (p, q, r) in L.chances(t, e).items():
            sources[x].append(('мир', kind, e, p, 1))

# ---- quests of the dungeons
area = {}
for m, (k, a) in MAPS.items():
    area.update({int(e): k for e, in sql(db, f'select entry from area_template where map_id = {m}')}, **{})
    area[a] = k
area.update({1517: 'uldaman', 133: None, 978: None, 1477: 'sunken'})
faction = {int(e): (int(h), int(fr)) for e, h, fr in sql(db, f'select c.entry, t.hostile_mask, t.friendly_mask from creature_template c join faction_template t on t.id = c.faction and t.build = (select max(build) from faction_template x where x.id = t.id and x.build <= 5875) where {newest("creature_template", "c")}')}
npc_at = {}
for i, m, x, y in sql(db, f'select id, map, position_x, position_y from creature where patch_max >= {PATCH} group by id'):
    npc_at[int(i)] = (int(m), float(x), float(y))
nru = dict(sql(db, 'select entry, name_loc8 from locales_creature'))
Dq = defaultdict(dict)
for i, q in Q.items():
    why = defaultdict(set)
    if area.get(q['ZoneOrSort']):
        why[area[q['ZoneOrSort']]].add('зона')
    for n in range(1, 5):
        c, item = q[f'ReqCreatureOrGOId{n}'], q[f'ReqItemId{n}']
        for k in inside.get(c, {}) if c > 0 and c not in world else ():
            why[k].add('враг')
        places = {s[0] for s in sources.get(item, []) if s[0] not in ('задание',)} if item else set()
        if places and places <= set(D):
            for k in places:
                why[k].add('предмет')
        if c < 0 and gobs.get(-c) and gobs[-c] <= set(D):
            for k in gobs[-c]:
                why[k].add('объект')
    for t in ('creature_questrelation', 'creature_involvedrelation'):
        for c in quest_rel[t].get(i, []):
            for k in inside.get(c, {}) if c not in world else ():
                why[k].add('внутри')
    for t in ('gameobject_questrelation', 'gameobject_involvedrelation'):
        for c in quest_rel[t].get(i, []):
            if gobs.get(c) and gobs[c] <= set(D):
                for k in gobs[c]:
                    why[k].add('внутри')
    if q['Method'] and given(i) and q['QuestLevel'] and not re.search(r'<|REUSE|\[', q['Title']):
        for k, w in why.items():
            Dq[k][i] = w


def person(i):
    if i in inside and i not in world:
        k = next(iter(inside[i]))
        return nru.get(str(i)) or C[i]['name'], D[k][0], None
    m, x, y = npc_at.get(i, (0, 0, 0))
    z = where(m, x, y, ZONE.get(i))
    return nru.get(str(i)) or all_c[i][1], z[0], z[1:]


def ends(i, which):
    c = quest_rel[f'creature_{which}relation'].get(i, [])
    if c:
        return [person(x) for x in c]
    g = quest_rel[f'gameobject_{which}relation'].get(i, [])
    if g:
        return [(gname.get(str(x)) or f'объект {x}', D[next(iter(gobs[x]))][0] if gobs.get(x) and next(iter(gobs[x])) in D else '?', None) for x in g]
    return [('предмет ' + iname(x), '', None) for x in starts.get(i, [])] if which == 'quest' else []


def side(i):
    q = Q[i]
    if q['RequiredRaces']:
        a, h = bool(q['RequiredRaces'] & 77), bool(q['RequiredRaces'] & 178)
    else:
        a = h = True
        for t in ('creature_questrelation', 'creature_involvedrelation'):
            who = quest_rel[t].get(i, [])
            if who:
                a &= any(not faction[c][0] & 2 for c in who)
                h &= any(not faction[c][0] & 4 for c in who)
    return 'Альянс' if a and not h else 'Орда' if h and not a else 'обе'


def chain(i):
    out, seen = [], {i}
    p = abs(Q[i]['PrevQuestId'])
    while p and p in Q and p not in seen:
        out.append(p)
        seen.add(p)
        p = abs(Q[p]['PrevQuestId'])
    return out


game = json.loads((ROOT / 'src/generated/quest-data.json').read_text(encoding='utf-8'))
in_game = {q.get('classic') for z in (ROOT / 'src/quests/zones').glob('*.json') for q in json.loads(z.read_text(encoding='utf-8'))['game']}


def kind(i):
    """our: the giver and the taker stand in zones of the game or in the dungeon; city: one of them is in a capital; far: in a zone the game has not; class: for one class."""
    q, zones = Q[i], {z for w in ('quest', 'involved') for _, z, _ in ends(i, w)}
    if side(i) == 'Орда':
        return 'horde'
    if q['RequiredSkill']:
        return 'skill'
    if q['RequiredClasses']:
        return 'class'
    if zones & CITIES:
        return 'city'
    return 'our' if all(z in OURS or z == '' or z in {v[0] for v in D.values()} for z in zones) else 'far'


def quest_text(i):
    q = Q[i]
    who = lambda w: '; '.join(f'{n}, {z}' + (f' {num(p[0])}, {num(p[1])}' if p else '') if z else n for n, z, p in ends(i, w)) or '—'
    need = [f'{iname(q[f"ReqItemId{n}"])} ×{q[f"ReqItemCount{n}"]}' for n in range(1, 5) if q[f'ReqItemId{n}']]
    need += [(f'убить {nru.get(str(q[f"ReqCreatureOrGOId{n}"])) or all_c.get(q[f"ReqCreatureOrGOId{n}"], [0, "?"])[1]} ×{q[f"ReqCreatureOrGOCount{n}"]}' if q[f'ReqCreatureOrGOId{n}'] > 0 else f'объект «{gname.get(str(-q[f"ReqCreatureOrGOId{n}"])) or -q[f"ReqCreatureOrGOId{n}"]}» ×{q[f"ReqCreatureOrGOCount{n}"]}') for n in range(1, 5) if q[f'ReqCreatureOrGOId{n}']]
    rew = [f'{iname(x)} — {describe(x)}' for x in q['rewards']]
    fixed = [f'{iname(x)}' + (f' ×{n}' if n > 1 else '') + (f' — {describe(x)}' if gear(x) else '') for x, n in q['fixed']]
    return who('quest'), who('involved'), need, rew, fixed


def quest_table(ids):
    out = ['| Задание | Ур. / с ур. | Кто даёт → кому сдать | Что нужно | Опыт / деньги | Награда |', '|---|---|---|---|---|---|']
    for i in ids:
        q = Q[i]
        a, b, need, rew, fixed = quest_text(i)
        prev = chain(i)
        gold = max(0, q['RewOrReqMoney'])
        note = ''.join([f'<br>после: {", ".join(f"{Q[p]["ru"]} ({p})" + (" ✓" if p in in_game else "") for p in reversed(prev))}' if prev else '', '<br>**уже в игре**' if i in in_game else ''])
        out.append(f'| {q["ru"]} ({q["Title"]}, {i}){note} | {q["QuestLevel"]} / {q["MinLevel"]} | {a} → {b} | {"; ".join(need) or "поговорить / пройти"} | {q["RewXP"]} / {gold // 100 if gold else 0} с | '
                   + ('<br>'.join((['на выбор: ' + '; '.join(rew)] if rew else []) + (['всегда: ' + '; '.join(fixed)] if fixed else [])) or '—') + ' |')
    return out


# ---- pages
def boss_ids(k):
    m = next(m for m, (x, _) in MAPS.items() if x == k)
    b = [i for i in count[m] if i not in NOT_BOSS and (C[i]['xp_multiplier'] >= 2 or C[i]['rank'] in (2, 4) or i in ALSO_BOSS)] + SUMMONED.get(k, [])
    return sorted(set(b), key=lambda i: (C[i]['level_max'], i))


def mob_ids(k):
    m = next(m for m, (x, _) in MAPS.items() if x == k)
    b = set(boss_ids(k))
    return sorted((i for i in count[m] if i not in b and i not in NOT_BOSS and C[i]['type'] != 8 and not C[i]['friendly'] and C[i]['level_max'] > 1 and C[i]['name'] != 'World Trigger'), key=lambda i: (C[i]['level_min'], i))


def split(i):
    """Loot of a creature: own gear and rare things, quest items, common green gear (dropped by more than 25 kinds of creatures), the rest."""
    own, quest, common, rest = [], [], {}, []
    for item, (p, q, ref) in sorted(L.chances('creature', C[i]['loot_id']).items(), key=lambda t: (-t[1][0], t[0])):
        d = I.get(item)
        if not d:
            continue
        if q:
            quest.append((item, p))
        elif gear(item) or d['class'] in (1, 9) or d['quality'] >= 3:
            if droppers[item] > 25:
                common.setdefault(d['quality'], []).append(p)
            else:
                own.append((item, p))
        else:
            rest.append((item, p))
    return own, quest, common, rest


fixed_boss = lambda k, i: i in SUMMONED.get(k, []) or (C[i]['xp_multiplier'] >= 2 or i in ALSO_BOSS) and next(iter(inside[i].values())) >= 0.995
some = lambda ps: 1 - math.prod(1 - p for p in ps)
OUTDATED = []
order = list(D)
xp, loot, stone_of = {}, {'creatures': {}, 'references': {}, 'items': {}}, {}
stones = {int(e): (int(a), int(b)) for e, a, b in sql(db, 'select entry, data0, data1 from gameobject_template where type = 23')}
triggers = {int(i): (int(m), float(x), float(y)) for i, m, x, y in sql(db, 'select id, map_id, x, y from areatrigger_template where id in (select id from areatrigger_teleport) group by id')}
gate = {int(i): int(l) for i, l in sql(db, f'select id, required_level from areatrigger_teleport p where patch = (select max(patch) from areatrigger_teleport x where x.id = p.id and x.patch <= {PATCH})')}
rows_short = lambda rows: [[r[0], r[1], r[2], r[3], r[4], r[5]] for r in rows]
overview = []
for n, k in enumerate(order, 1):
    name, stone, doors = D[k]
    bosses, mobs = boss_ids(k), mob_ids(k)
    m = next(m for m, (x, _) in MAPS.items() if x == k)
    low, high = stones[stone]
    door_text = []
    for t, what in doors.items():
        z = where(*triggers[t], {'uldaman': 'Бесплодные земли', 'monastery': 'Тирисфальские леса', 'wailing': 'Степи', 'kraul': 'Степи', 'downs': 'Степи', 'blackfathom': 'Ясеневый лес', 'zulfarrak': 'Танарис', 'maraudon': 'Пустоши', 'sunken': 'Болото Печали', 'scholomance': 'Западные Чумные земли', 'diremaul': 'Фералас', 'depths': 'Пылающие степи' if False else 'Тлеющее ущелье', 'spire': 'Пылающие степи'}.get(k))
        door_text.append((what + ': ' if what else '') + f'{z[0]} {num(z[1])}, {num(z[2])}')
    if k == 'diremaul':
        door_text = door_text[:1]
    total, elite = sum(count[m][i] for i in mobs), sum(count[m][i] for i in mobs if C[i]['rank'])
    mean = sum(count[m][i] * (C[i]['level_min'] + C[i]['level_max']) / 2 for i in mobs) / total
    # experience of one full clear: Formulas.h; a rare creature by its chance to stand there
    xp[k] = {'name': name, 'kalimdor': k in KALIMDOR, 'stone': [low, high], 'mobs': round(total), 'elite': round(elite), 'bosses': len([i for i in bosses if fixed_boss(k, i)]), 'mean': round(mean, 1),
             'bossMean': round(sum(C[i]['level_max'] for i in bosses if fixed_boss(k, i)) / max(1, len([i for i in bosses if fixed_boss(k, i)])), 1),
             'foes': [[C[i]['level_min'], C[i]['level_max'], C[i]['rank'], C[i]['xp_multiplier'], round(count[m].get(i, 1.0), 3)] for i in mobs + bosses],
             'quests': {t: [[i, Q[i]['QuestLevel'], Q[i]['MinLevel'], Q[i]['RewXP'], int(i in in_game)] for i in sorted(Dq[k], key=lambda i: Q[i]['QuestLevel']) if kind(i) == t] for t in ('our', 'city', 'far', 'class', 'skill', 'horde')}}
    out = [f'# {n}. {name}' + (' — Калимдор, в игре нет' if k in KALIMDOR else ''), '', 'Собрано скриптом [report.py](report.py), правки — в нём. Главный отчёт — [../dungeons-2026-12-24.md](../dungeons-2026-12-24.md).', '',
           f'- **Уровни:** камень встреч {low}–{high} (`gameobject_template` {stone}), вход с {min(gate[t] for t in doors)} (`areatrigger_teleport`), обычные враги в среднем {num(mean)}.',
           f'- **Вход:** {"; ".join(door_text)} (`areatrigger_template` {", ".join(map(str, doors))}).',
           f'- **Враги полной зачистки:** около {total:.0f} обычных ({elite:.0f} элитных) и {xp[k]["bosses"]} боссов, карта {m}. Дробное число — в точке стоит один из нескольких врагов или точка пустует (`creature`, `pool_creature`).', '',
           '## Боссы', '', '| Босс | Ур. | Здоровье | Умения | Вещи (шанс) | Прочее | Медь |', '|---|---|---|---|---|---|---|']
    for i in bosses:
        c = C[i]
        own, quest, common, rest = split(i)
        things = '<br>'.join(f'{iname(x)} — **{pct(p)}**, {describe(x)}' for x, p in own) or 'своих вещей нет'
        for q, ps in sorted(common.items()):
            things += f'<br>общие {["серые", "белые", "зелёные", "синие", "эпические"][q]}: {pct(some(ps))} ({len(ps)} видов)'
        extra = [f'{iname(x)} {pct(p)}' for x, p in rest if p >= 0.03] + [f'{iname(x)} {pct(p)} — предмет задания' for x, p in quest]
        chance = count[m].get(i)
        tag = ('' if fixed_boss(k, i) else ' — редкий') + (f', стоит с шансом {pct(chance)}' if chance and chance < 0.995 else '') + (' — вызывается скриптом или заданием' if chance is None else '')
        out.append(f'| {cname(c)}{tag} | {levels(c)} | {health(c)} | {"<br>".join(skill_list(c)) or "только удары"} | {things} | {"; ".join(extra) or "—"} | {c["gold_min"]}–{c["gold_max"]} |')
    out += ['', '## Обычные враги', '', '| Враг | Ур. | Сколько | Здоровье | Умения |', '|---|---|---|---|---|']
    for i in mobs:
        c = C[i]
        out.append(f'| {cname(c)} | {levels(c)}{RANK[c["rank"]]} | {num(count[m][i])} | {health(c)} | {"<br>".join(skill_list(c)) or "только удары"} |')
    # loot of the ordinary enemies: own things of the dungeon, by the number that drops in a full clear
    per, per_common, per_rest = defaultdict(lambda: [0, []]), Counter(), Counter()
    for i in mobs:
        own, quest, common, rest = split(i)
        for x, p in own:
            per[x][0] += p * count[m][i]
            per[x][1].append((i, p))
        for q, ps in common.items():
            per_common[q] += sum(ps) * count[m][i]
        for x, p in rest:
            per_rest[x] += p * count[m][i]
    out += ['', '## Вещи обычных врагов', '', f'За полную зачистку в среднем: общих зелёных {num(per_common[2])}, общих синих {num(per_common[3])}, эпических {per_common[4]:.2f} (таблицы, общие для многих врагов мира). '
            + 'Ткань, еда и прочее, штук: ' + (', '.join(f'{I[x]["ru"]} {num(v)}' for x, v in per_rest.most_common(10) if v >= 1) or 'почти нет') + '.', '']
    if per:
        out += ['Свои вещи (их роняют не больше 25 видов врагов во всей игре):', '', '| Вещь | С кого, шанс | За зачистку |', '|---|---|---|']
        for x, (v, who) in sorted(per.items(), key=lambda t: (-I[t[0]]['quality'], -t[1][0])):
            who.sort(key=lambda t: -t[1])
            out.append(f'| {iname(x)} — {describe(x)} | ' + '; '.join(f'{C[i]["ru"] or C[i]["name"]} {pct(p)}' for i, p in who[:4]) + (f' и ещё {len(who) - 4}' if len(who) > 4 else '') + f' | {v:.2f} |'.replace('.', ','))
    boxes_in = [(e, nm, t) for e, nm, t in chests.get(k, []) if any(gear(x) for x in L.chances('gameobject', t))]
    if boxes_in:
        out += ['', '## Сундуки', ''] + [f'- {nm} ({e}): ' + (', '.join(f'{iname(x)} {pct(p)}' for x, (p, _, _) in sorted(L.chances("gameobject", t).items(), key=lambda z: -z[1][0]) if gear(x) and droppers[x] <= 25)[:900] or f'общие вещи, видов — {sum(1 for x in L.chances("gameobject", t) if gear(x))}') for e, nm, t in boxes_in]
    out += ['', '## Задания', '']
    for t, title in (('our', 'Выдают и принимают в наших зонах или в самом подземелье'), ('city', 'Через столицу (беготня по столицам — не делаем, владелец 2026-12-10 и 2026-12-24)'), ('far', 'Через зону, которой в игре нет'), ('class', 'Классовые'), ('skill', 'Для профессий')):
        ids = [i for i in sorted(Dq[k], key=lambda i: (Q[i]['QuestLevel'], i)) if kind(i) == t]
        if ids:
            out += [f'### {title}', ''] + quest_table(ids) + ['']
    horde = [i for i in Dq[k] if kind(i) == 'horde']
    if horde:
        out += [f'Только для Орды: {len(horde)} — ' + ', '.join(f'{Q[i]["ru"]} ({i})' for i in sorted(horde)) + '.', '']
    (HERE / f'{n:02d}-{k}.md').write_text('\n'.join(out).rstrip() + '\n', encoding='utf-8')
    for i in bosses + mobs:
        c = C[i]
        loot['creatures'][str(i)] = {'name': c['name'], 'dungeon': k, 'boss': i in bosses, 'gold': [c['gold_min'], c['gold_max']], 'rows': rows_short(L.rows('creature', c['loot_id']))}
    overview.append((n, k, name, low, high, total, elite, xp[k]['bosses'], door_text))

todo = {-r[3] for c in loot['creatures'].values() for r in c['rows'] if r[3] < 0}
while todo:
    for e in todo:
        loot['references'][str(e)] = rows_short(L.rows('reference', e))
    todo = {-r[3] for t in loot['references'].values() for r in t if r[3] < 0} - {int(e) for e in loot['references']}
ids = sorted({r[0] for t in [c['rows'] for c in loot['creatures'].values()] + list(loot['references'].values()) for r in t if r[3] > 0 and r[0] in I})
loot['items'] = {str(i): [I[i]['ru'], I[i]['name'], I[i]['quality'], I[i]['required_level'], I[i]['random_property']] for i in ids}
line = lambda d: '{\n' + ',\n'.join('  %s: %s' % (json.dumps(str(k)), json.dumps(v, ensure_ascii=False, separators=(',', ':'))) for k, v in d.items()) + '\n }'
head = {'about': {'source': 'VMaNGOS brotalnia/database fc4af48 + 1160 migrations of vmangos/core 6ac8a74, patch 1.12', 'row': ['item', 'chance', 'group', 'min (< 0: reference)', 'max', 'condition'], 'item': ['ru', 'en', 'quality', 'required level', 'random property']}}
(HERE / 'loot.json').write_text('{\n' + ',\n'.join(' %s: %s' % (json.dumps(k), line(v)) for k, v in {**head, **loot}.items()) + '\n}\n', encoding='utf-8')

# ---- items up to level 40 the game does not give
have = {int(i) for i in json.loads((ROOT / 'src/generated/vendor-goods.json').read_text(encoding='utf-8'))}
for q in game['quests'].values():
    have |= set(q.get('loot', {}).get('choice', [])) | {x[0] for x in q.get('loot', {}).get('fixed', [])}


def table_items(t):
    return {r[0] for r in t.get('rows', [])} | {r[0] for g in t.get('groups', []) for r in g} | {x for r in t.get('refs', []) if isinstance(r[2], dict) for x in table_items(r[2])}


wl = json.loads((ROOT / 'src/generated/world-loot.json').read_text(encoding='utf-8'))
for t in [*wl['creatures'].values(), *wl['shared'].values()]:
    have |= table_items(t)
for room in json.loads((ROOT / 'src/generated/dungeon-loot.json').read_text(encoding='utf-8')).values():
    for b in room:
        have |= table_items(b['loot'])
have |= {int(x['id']) for r in json.loads((ROOT / 'src/generated/start-outfits.json').read_text(encoding='utf-8')).values() for c in r.values() for x in c}
fits = lambda d: (0 < d['required_level'] <= 40) or (d['required_level'] == 0 and d['item_level'] <= 45)
real = {i for i, d in I.items() if gear(i) and fits(d) and sources.get(i) and i not in L.forbidden and not d['required_honor_rank'] and d['quality'] <= 5}
miss = sorted(real - have)
rank_order = {k: n for n, k in enumerate(order)}
info = {}
for i in miss:
    dung = defaultdict(list)
    for s in sources[i]:
        if s[0] in rank_order:
            dung[s[0]].append(s)
        elif s[0] == 'задание':
            for k in order:
                if s[2] in Dq[k]:
                    dung[k].append((k, 'задание', s[2], 1, kind(s[2])))
    info[i] = {'dungeons': dung, 'other': sorted({s[0] for s in sources[i] if s[0] not in rank_order})}
json_items = {}
for i in miss:
    json_items[str(i)] = {'name': I[i]['ru'], 'quality': I[i]['quality'], 'level': I[i]['required_level'], 'itemLevel': I[i]['item_level'], 'random': bool(I[i]['random_property']),
                          'dungeons': {k: [[s[1], s[2], round(100 * s[3], 3)] for s in sorted(v, key=lambda s: -s[3])[:4]] for k, v in info[i]['dungeons'].items()}, 'other': info[i]['other']}
(HERE / 'items.json').write_text(line(json_items) + '\n', encoding='utf-8')


def how(k, i):
    out = []
    for s in sorted(info[i]['dungeons'][k], key=lambda s: -s[3])[:3]:
        if s[1] == 'задание':
            out.append(f'задание {Q[s[2]]["ru"]} ({s[2]})' + {'city': ' — через столицу', 'far': ' — через чужую зону', 'horde': ' — Орда', 'class': ' — классовое'}.get(s[4], ''))
        elif s[1] == 'сундук':
            out.append(f'{gname.get(str(s[2])) or "сундук"} {pct(s[3])}')
        else:
            out.append(f'{C[s[2]]["ru"] or C[s[2]]["name"]} {pct(s[3])}')
    return '; '.join(out)


special = lambda i: droppers[i] <= 25  # not a common drop of the world
east = [k for k in order if k not in KALIMDOR]
summary = {}
out = ['# Вещи 1.12 до 40 уровня, которых в игре не добыть', '', 'Собрано скриптом [report.py](report.py). Полный список — [items.json](items.json).', '',
       'Считаем оружие, броню, кольца, амулеты и аксессуары, требующие не выше 40 уровня (без требования — уровень вещи до 45), у которых в базе 1.12 есть настоящий источник. «Есть у нас» — награды заданий, торговец, добыча врагов и боссов, стартовая одежда.', '']
qn = ['серых', 'белых', 'зелёных', 'синих', 'эпических', 'легендарных']
tab = lambda s: ' | '.join(str(sum(1 for i in s if I[i]['quality'] == q)) for q in range(5)) + f' | {len(s)}'
only_dungeon = {i for i in miss if info[i]['dungeons']}
out += ['| | Серые | Белые | Зелёные | Синие | Эпические | Всего |', '|---|---|---|---|---|---|---|', f'| Всего в Classic до 40 | {tab(real)} |', f'| Есть у нас | {tab(real & have)} |', f'| **Нет у нас** | {tab(miss)} |',
        f'| — из них дают подземелья | {tab(only_dungeon)} |', f'| — дают подземелья Восточных королевств | {tab([i for i in miss if set(info[i]["dungeons"]) & set(east)])} |', f'| — только подземелья Калимдора | {tab([i for i in only_dungeon if not set(info[i]["dungeons"]) & set(east)])} |',
        f'| — подземелья не дают | {tab([i for i in miss if i not in only_dungeon])} |', '']
other = Counter()
for i in miss:
    if i not in only_dungeon and I[i]['quality'] >= 2:
        o = info[i]['other']
        other['профессия' if o == ['профессия'] else 'торговец чужой зоны' if o == ['торговец'] else 'задание, которого у нас нет' if 'задание' in o and 'мир' not in o else 'враги и сундуки мира вне наших зон' if 'мир' in o else 'прочее'] += 1
out += ['Зелёные и лучше, которых подземелья не дают: ' + ', '.join(f'{k} — {v}' for k, v in other.most_common()) + '.', '', '## Что даст каждое подземелье', '',
        '«Новых» — вещи, которых не дают ни игра, ни подземелья выше по списку (Калимдор в счёт не идёт).', '', '| Подземелье | Зелёных и лучше, которых у нас нет | Новых | Из них своих, не общих с миром | Синих и эпических |', '|---|---|---|---|---|']
seen = set()
for k in order:
    mine = {i for i in miss if k in info[i]['dungeons'] and I[i]['quality'] >= 2 and any(s[1] != 'задание' or s[4] in ('our', 'city') for s in info[i]['dungeons'][k])}
    new = mine - seen if k not in KALIMDOR else mine - seen
    if k not in KALIMDOR:
        seen |= mine
    summary[k] = (len(mine), len(new), len([i for i in new if special(i)]), len([i for i in new if I[i]['quality'] >= 3]))
    out.append(f'| {D[k][0]}{" (Калимдор)" if k in KALIMDOR else ""} | ' + ' | '.join(map(str, summary[k])) + ' |')
out += ['', '## Свои вещи подземелий (зелёные и лучше)', '', 'Общие вещи мира (их роняют больше 25 видов врагов) здесь не перечислены, они в items.json.', '']
for k in order:
    mine = sorted((i for i in miss if k in info[i]['dungeons'] and I[i]['quality'] >= 2 and special(i)), key=lambda i: (-I[i]['quality'], I[i]['required_level'], i))
    if mine:
        out += [f'### {D[k][0]}' + (' (Калимдор)' if k in KALIMDOR else ''), '', '| Вещь | Откуда |', '|---|---|'] + [f'| {iname(i)} — {describe(i)} | {how(k, i)} |' for i in mine] + ['']
lost = sorted((i for i in miss if i not in only_dungeon and I[i]['quality'] >= 3), key=lambda i: (I[i]['required_level'], i))
out += ['## Синие и лучше, которых подземелья не дают', '', '| Вещь | Источник в Classic |', '|---|---|']


def outside(i):
    got = []
    for s in sorted(sources[i], key=lambda s: -s[3])[:3]:
        got.append(f'задание {Q[s[2]]["ru"]} ({s[2]})' if s[1] == 'задание' else f'{nru.get(str(s[2])) or all_c[s[2]][1]} {pct(s[3])}' if s[1] == 'враг' else f'{gname.get(str(s[2])) or "сундук"} {pct(s[3])}' if s[1] == 'сундук' else f'из предмета {iname(s[2])} {pct(s[3])}' if s[1] == 'предмет' else s[1])
    return '; '.join(dict.fromkeys(got)) + (f' (всего источников {len(sources[i])})' if len(sources[i]) > 3 else '')


out += [f'| {iname(i)} — {describe(i)} | {outside(i)} |' for i in lost]
(HERE / 'items.md').write_text('\n'.join(out) + '\n', encoding='utf-8')
xp['_items'] = summary
(HERE / 'xp.json').write_text(line(xp) + '\n', encoding='utf-8')

# ---- quests that run through the capitals
out = ['# Задания подземелий через столицы', '', 'Беготню по столицам не делаем (владелец 2026-12-10, 2026-12-24). Здесь задания подземелий, которые в Classic выдают или принимают в столице; сами по себе они могут быть и простыми. Собрано скриптом [report.py](report.py). Остальные задания — на страницах подземелий.', '']
for k in order:
    ids = [i for i in sorted(Dq[k], key=lambda i: (Q[i]['QuestLevel'], i)) if kind(i) == 'city']
    if ids:
        out += [f'## {D[k][0]}' + (' (Калимдор)' if k in KALIMDOR else ''), ''] + quest_table(ids) + ['']
(HERE / 'quests-capitals.md').write_text('\n'.join(out).rstrip() + '\n', encoding='utf-8')
for o in overview:
    print(o)
print({k: {t: len(v) for t, v in xp[k]['quests'].items()} for k in order})
print(summary, len(real), len(miss))
