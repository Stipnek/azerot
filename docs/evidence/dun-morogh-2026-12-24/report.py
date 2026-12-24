"""Writes quests.md, enemies.md and loot.json of this folder (report only, nothing in the game reads them).

  python3 docs/evidence/dun-morogh-2026-12-24/report.py SOCKET CSV
  SOCKET: the VMaNGOS database (docs/source-map.md, «Умения врагов»); CSV: SpellName, SpellDuration, SpellCastTimes, SpellXSpellVisual of wago.tools, build 1.15.9.71313, ruRU.
Names: names.json (Wowhead Classic, ruRU). Coordinates: percent of the zone map (UiMapAssignment 1426), from the spawn points of the database.
"""
from collections import Counter, defaultdict
from pathlib import Path
import csv
import json
import sys

from classic import PATCH, Loot, Skills, Spells, item_rows, newest, num, sql

HERE, ROOT = Path(__file__).resolve().parent, Path(__file__).resolve().parents[3]
db, folder = sys.argv[1], Path(sys.argv[2])
BOX = json.loads((ROOT / 'scripts/data/classic-map-regions.json').read_text())['regions']
NAMES = json.loads((HERE / 'names.json').read_text(encoding='utf-8'))
spells = Spells(db, folder)
skills, L, I = Skills(db, spells), Loot(db), item_rows(db)
KIND = {0: 'топор', 1: 'двуручный топор', 2: 'лук', 3: 'ружьё', 4: 'дробящее', 5: 'двуручное дробящее', 6: 'древковое', 7: 'меч', 8: 'двуручный меч', 10: 'посох', 13: 'кистевое', 14: 'дробящее', 15: 'кинжал', 16: 'метательное'}
QUALITY = ['серая', 'белая', 'зелёная', 'синяя', 'эпик']
SLOT = {1: 'голова', 2: 'шея', 3: 'плечи', 5: 'грудь', 6: 'пояс', 7: 'ноги', 8: 'ступни', 9: 'запястья', 10: 'кисти рук', 11: 'палец', 12: 'аксессуар', 13: 'одноручное', 14: 'щит', 16: 'спина', 17: 'двуручное', 20: 'грудь', 21: 'правая рука', 22: 'левая рука', 23: 'в левой руке'}
ARMOR, STAT = {1: 'ткань', 2: 'кожа', 3: 'кольчуга', 4: 'латы'}, {3: 'ловк.', 4: 'сила', 5: 'инт.', 6: 'дух', 7: 'вын.', 0: 'мана', 1: 'здоровье'}


def at(zone, x, y):
    a = BOX[zone]
    return round(100 * (a[3] - y) / (a[3] - a[1]), 1), round(100 * (a[2] - x) / (a[2] - a[0]), 1)


def inside(p):  # the box also holds a corner of Loch Modan and the north of the Searing Gorge
    return 0 < p[0] < 87.5 and 20 < p[1] < 95 and not (p[0] > 45 and p[1] > 64)


events = {int(g) for g, in sql(db, 'select guid from game_event_creature where event > 0')}
C = {}
cols = ['entry', 'name', 'level_min', 'level_max', 'rank', 'type', 'unit_class', 'faction', 'health_multiplier', 'loot_id', 'gold_min', 'gold_max', 'spell_list_id', 'ai_name', 'script_name', 'equipment_id', 'display_id1', 'skinning_loot_id']
for r in sql(db, f'select {", ".join("`%s`" % c for c in cols)} from creature_template c where {newest("creature_template", "c")}'):
    C[int(r[0])] = {k: v if k in ('name', 'ai_name', 'script_name') else float(v) if '.' in v else int(v) for k, v in zip(cols, r)}
ru = dict(sql(db, 'select entry, name_loc8 from locales_creature'))
gru = dict(sql(db, 'select entry, name_loc8 from locales_gameobject'))
name = lambda i: NAMES.get(f'npc {i}') or ru.get(str(i)) or C[i]['name']
iname = lambda i: NAMES.get(f'item {i}') or I[i]['ru']
spots, where = defaultdict(list), {}
for g, *ids, m, x, y in sql(db, f'select guid, id, id2, id3, id4, id5, map, position_x, position_y from creature where patch_min <= {PATCH} and patch_max >= {PATCH}'):
    for i in {int(i) for i in ids} - {0}:
        where.setdefault(i, (int(m), float(x), float(y)))
        p = at('dun-morogh', float(x), float(y))
        if int(m) == 0 and inside(p) and int(g) not in events:
            spots[i].append(p)
gspots, G = defaultdict(list), {}
for i, m, x, y in sql(db, f'select id, map, position_x, position_y from gameobject where patch_min <= {PATCH} and patch_max >= {PATCH}'):
    p = at('dun-morogh', float(x), float(y))
    if int(m) == 0 and inside(p):
        gspots[int(i)].append(p)
for i, t, d1 in sql(db, f'select entry, type, data1 from gameobject_template g where {newest("gameobject_template", "g")}'):
    G[int(i)] = (int(t), int(d1))
f = lambda v: f'{v:.1f}'.replace('.', ',')
xy = lambda p: f'{f(p[0])}; {f(p[1])}'


def spread(l):
    """Where the points are: every one up to three, otherwise the clusters (12 percent of the map apart), biggest first."""
    if len(l) <= 3:
        return ' / '.join(xy(p) for p in l)
    left, out = list(l), []
    while left:
        group, todo = [], [left.pop()]
        while todo:
            p = todo.pop()
            group.append(p)
            near = [q for q in left if (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 < 9]
            left = [q for q in left if q not in near]
            todo += near
        out.append(group)
    out.sort(key=len, reverse=True)
    return '; '.join(f'{len(g)} у {xy((sum(p[0] for p in g) / len(g), sum(p[1] for p in g) / len(g)))}' for g in out[:3]) + (f'; ещё {sum(map(len, out[3:]))}' if len(out) > 3 else '')


def person(i):
    m, x, y = where.get(i, (None, 0, 0))
    if m is None:
        return f'{name(i)} ({i})'
    if m == 0:
        for z, ruz in (('ironforge', 'Стальгорн'), ('dun-morogh', ''), ('loch-modan', 'Лок Модан')):
            if z == 'ironforge':
                if -5096.85 < x < -4569.24 and -1504.2 < y < -713.6:
                    return f'{name(i)} ({i}), Стальгорн'
            elif all(0 <= v <= 100 for v in at(z, x, y)) and (z != 'dun-morogh' or inside(at(z, x, y))):
                return f'{name(i)} ({i}){", " + ruz if ruz else ""} {xy(at(z, x, y))}'
    return f'{name(i)} ({i}), другая зона'


def describe(i):
    d = I[i]
    t = [QUALITY[d['quality']], ' '.join(dict.fromkeys(' '.join(x for x in (SLOT.get(d['inventory_type'], ''), ARMOR.get(d['subclass'], '') if d['class'] == 4 else KIND.get(d['subclass'], '') if d['class'] == 2 else '') if x).split()))]
    if d['class'] == 2:
        t.append(f'урон {num(d["dmg_min1"])}–{num(d["dmg_max1"])}, {f(d["delay"] / 1000)} с')
    if d['armor']:
        t.append(f'броня {d["armor"]}')
    t += [f'{STAT[d[f"stat_type{n}"]]} {d[f"stat_value{n}"]:+d}' for n in range(1, 11) if d[f'stat_value{n}'] and d[f'stat_type{n}'] in STAT]
    return ', '.join(x for x in t if x)


# ---- quests
rel = {t: defaultdict(list) for t in ('creature_questrelation', 'creature_involvedrelation', 'gameobject_questrelation', 'gameobject_involvedrelation')}
for t, d in rel.items():
    for i, q in sql(db, f'select id, quest from {t} where patch_min <= {PATCH} and patch_max >= {PATCH}'):
        d[int(q)].append(int(i))
qf = 'entry Title MinLevel QuestLevel Type RequiredClasses RequiredRaces RequiredSkill PrevQuestId LimitTime SpecialFlags RewXP RewOrReqMoney RewSpellCast'.split() + [f'{a}{n}' for n in range(1, 5) for a in ('ReqItemId', 'ReqItemCount', 'ReqCreatureOrGOId', 'ReqCreatureOrGOCount', 'RewItemId', 'RewItemCount')] + [f'{a}{n}' for n in range(1, 7) for a in ('RewChoiceItemId', 'RewChoiceItemCount')] + ['SrcItemId']
Q = {}
for r in sql(db, f'select {", ".join(qf)} from quest_template q where {newest("quest_template", "q")}'):
    Q[int(r[0])] = {k: v if k == 'Title' else int(v) for k, v in zip(qf, r)}
qru = dict(sql(db, 'select entry, Title_loc8 from locales_quest'))
qname = lambda i: NAMES.get(f'quest {i}') or qru.get(str(i)) or Q[i]['Title']


def ends(q, which):
    out = [person(i) for i in rel[f'creature_{which}relation'].get(q, [])]
    out += [f'предмет мира «{gru.get(str(i)) or i}» ({i}) {spread(gspots[i])}' for i in rel[f'gameobject_{which}relation'].get(q, [])]
    return ' или '.join(out) or '—'


def pct(p):
    return f'{100 * p:.0f}%' if p >= 0.0995 else f'{100 * p:.1f}%'.replace('.', ',') if p >= 0.00995 else f'{100 * p:.2f}%'.replace('.', ',')


vendors = defaultdict(list)
for i, e in sql(db, 'select item, entry from npc_vendor'):
    if int(e) in spots:
        vendors[int(i)].append(int(e))


def needs(q):
    out, r = [], Q[q]
    for n in range(1, 5):
        i, k, c, m = r[f'ReqItemId{n}'], r[f'ReqItemCount{n}'], r[f'ReqCreatureOrGOId{n}'], r[f'ReqCreatureOrGOCount{n}']
        if i and i == r['SrcItemId']:
            out.append(f'отнести: {iname(i)} ({i})')
        elif i:
            src = [f'{name(e)} {pct(L.chances("creature", C[e]["loot_id"])[i][0])}' for e in sorted(spots, key=lambda e: C[e]['level_min']) if L.chances('creature', C[e]['loot_id']).get(i, [0])[0] >= 0.05]
            src += [f'лежит: «{gru.get(str(e))}» {spread(p)}' for e, p in gspots.items() if G[e][0] == 3 and i in L.chances('gameobject', G[e][1])]
            src += [f'продаёт {person(e)}' for e in vendors.get(i, [])]
            out.append(f'{iname(i)} ({i}) ×{k}' + (' — ' + '; '.join(src) if src else ' — в зоне не добывается'))
        if c > 0:
            out.append(f'убить {name(c)} ({c}) ×{m}' if C[c]['faction'] and c != 12427 else f'{name(c)} ({c}): {xy(spots[c][0])}')
    if r['SpecialFlags'] & 2 and q == 287:
        out.append('дойти до точки «Форт Мерзлогривов» 21,3; 54,3 (areatrigger 97)')
    if r['LimitTime']:
        out.append(f'**за {r["LimitTime"] // 60} мин**')
    return '<br>'.join(out) or 'поговорить / принять'


NOTE = {
    3364: 'Таймера в машине нет. Задания с таймером 257 и 258 в Лок Модане сделаны без него (владелец 2026-12-24)',
    310: 'Бочонок в подвале доступен после 308 (сценарий `quest_end_scripts` 308: Ярвен уходит на минуту)', 308: 'Купить «Громовой эль» (2686) у трактирщика и отдать Ярвену, чтобы он отошёл. Опыта нет',
    403: 'Служебное: проверка «бочонок под охраной», опыта нет. Не брать', 384: 'Требует кулинарию (`RequiredSkill` 185, уровень навыка 0). Профессий у нас нет; остальное обычное: рёбра с вепрей и пиво у трактирщика',
    415: 'Необязательная подводка к 413', 5541: 'При сдаче — выстрел мортиры, наград-вещей нет', 412: 'Две вещи с одного врага', 419: 'Останки пилота — предмет мира, не враг', 417: 'Берётся у останков пилота, один враг',
    287: 'Убийство и разведка в одном задании: как «бой и сбор» (604)', 233: 'Почтовая цепочка', 314: 'Групповое в Classic (`Type` 1), враг элитный', 312: 'Ларь под охраной Старого Ледоборода (11, элитный): `gather.guard`',
    291: 'Сдаётся в Стальгорне', 414: 'Сдаётся в Лок Модане у Кэдрелла (32,7; 49,7, у Телсамара). Готовый переход в следующую зону', 467: 'Выдаётся в Лок Модане у Кэдрелла', 466: 'Руда лежит в Болотине (предмет мира 1610), Болотина в игре есть', 400: 'Доставка', 2160: 'Доставка',
    413: 'Дальше идёт 414', 315: 'Собирать или выбивать с ясновидцев', 5841: 'Подарок коллекционного издания. Не брать', 3861: 'Шуточное задание про курицу. Не брать'}
ZONE = [179, 233, 234, 170, 183, 3361, 182, 218, 282, 420, 3364, 3365, 400, 2160, 317, 318, 319, 320, 5541, 313, 308, 310, 311, 384, 315, 415, 413, 414, 432, 433, 287, 291, 412, 419, 417, 312, 314, 467, 466]
TITLES = '| Задание | Ур. / с ур. | Кто даёт → кому сдать | Что нужно | Опыт / медь | Награда |'


def table(ids):
    out = [TITLES, '|---|---|---|---|---|---|']
    for i in ids:
        q = Q[i]
        prev = f'<br>после: {qname(abs(q["PrevQuestId"]))} ({abs(q["PrevQuestId"])})' if q['PrevQuestId'] > 0 else ''
        gear = lambda x, n: f'{iname(x)} ({x})' + (f' ×{n}' if n > 1 else '') + (f' — {describe(x)}' if I[x]['class'] in (2, 4) else '')
        rew = [gear(q[f'RewChoiceItemId{n}'], q[f'RewChoiceItemCount{n}']) for n in range(1, 7) if q[f'RewChoiceItemId{n}']]
        fixed = [gear(q[f'RewItemId{n}'], q[f'RewItemCount{n}']) for n in range(1, 5) if q[f'RewItemId{n}']]
        reward = '<br>'.join((['**на выбор:** ' + '; '.join(rew)] if rew else []) + (['**всегда:** ' + '; '.join(fixed)] if fixed else [])) or '—'
        out.append(f'| **{qname(i)}** ({q["Title"]}, {i}){prev}{"<br>_" + NOTE[i] + "_" if i in NOTE else ""} | {q["QuestLevel"]} / {q["MinLevel"]} | {ends(i, "quest")} → {ends(i, "involved")} | {needs(i)} | {q["RewXP"]} / {max(0, q["RewOrReqMoney"])} | {reward} |')
    return out


CITY = [291, 1679, 1879, 2218, 2238, 2239, 6086, 2997, 1783, 1784, 6391, 6388, 6392, 1578, 2927, 2926, 2962]
CLASS = {'Письма классов в Холодной долине (1 уровень, берутся у Стена Крепкорука после 179)': [3106, 3107, 3108, 3109, 3110, 3112, 3113, 3114, 3115], 'Классовые внутри зоны': [1599, 5626, 5625, 6075, 6064, 6084, 6085]}
out = ['# Задания Дун Морога', '', 'Собрано скриптом [report.py](report.py), правки — в нём. Главный отчёт — [../dun-morogh-2026-12-24.md](../dun-morogh-2026-12-24.md).', '',
       'Источник чисел — VMaNGOS 1.12: `quest_template`, `creature_questrelation`, `creature_involvedrelation`, `gameobject_*relation`, `creature_loot_template`, `gameobject_loot_template`. Имена — Wowhead Classic, ruRU ([names.json](names.json)). Координаты — проценты карты Дун Морога. «Ур. / с ур.» — уровень задания и требование.', '',
       '## Задания зоны', ''] + table([i for i in ZONE if i != 291])
out += ['', '## Беготня по Стальгорну', '', 'Выдаются или сдаются в столице. По решению владельца (2026-12-10, 2026-12-24) такие не делаем. Для 291 есть вопрос в главном отчёте.', ''] + table(CITY)
for t, ids in CLASS.items():
    out += ['', f'## {t}', ''] + table(ids)
out += ['', '## Не берём', '', 'Служебные, праздничные и чужие задания, у которых один конец в зоне:', '',
        '- 403 «Охраняемый бочонок громопойла» — служебная проверка, опыта нет; 5841 — подарок коллекционного издания; 3861 «Куд-кудааа!» — шутка.', '- 7673–7676 — обмен старых ездовых животных (60 уровень); 1919, 2299 — отсылают в Штормград и Стальгорн на 15–16 уровне.',
        '- 2997, 1783, 1784 — «Фолиант Божественности» паладина, 12–13 уровень, шаги в Стальгорне.']
(HERE / 'quests.md').write_text('\n'.join(out) + '\n', encoding='utf-8')

# ---- enemies
hostile = {int(i): (int(h), int(fr)) for i, h, fr in sql(db, 'select id, hostile_mask, friendly_mask from faction_template t where build = (select max(build) from faction_template x where x.id = t.id and x.build <= 5875)')}
SKIP = {15186, 16069, 6391, 8320, 15730, 15897, 16995, 6210, 6213, 6221, 6208, 6209, 6231}
foes = sorted((i for i in spots if C[i]['type'] not in (8, 10) and not hostile[C[i]['faction']][1] & 3 and (hostile[C[i]['faction']][0] & 3 or C[i]['type'] == 1 or i in (707, 724)) and C[i]['level_max'] <= 15 and i not in SKIP), key=lambda i: (C[i]['level_min'], C[i]['level_max'], i))
stats = {(int(k), int(l)): int(h) for k, l, h in sql(db, 'select class, level, health from creature_classlevelstats')}
held = {}
for e, a, b, r, c1, s1, c2, s2, c3, s3 in sql(db, f'select p.entry, p.item1, p.item2, p.item3, a.class, a.subclass, b.class, b.subclass, d.class, d.subclass from creature_equip_template p left join item_template a on a.entry = p.item1 left join item_template b on b.entry = p.item2 left join item_template d on d.entry = p.item3 where p.patch_max >= {PATCH}'):
    w = [KIND.get(int(s), '?') if c == '2' else 'щит' for c, s in ((c1, s1), (c2, s2), (c3, s3)) if c in ('2', '4')]
    held[int(e)] = ', '.join(w)
RANK = {0: '', 1: ' элита', 2: ' редкий элитный', 4: ' редкий'}
mapped = {v['entry']: k for k, v in json.loads((ROOT / 'scripts/data/classic-creatures.json').read_text(encoding='utf-8'))['creatures'].items()}
level = lambda c: str(c['level_min']) if c['level_min'] == c['level_max'] else f'{c["level_min"]}–{c["level_max"]}'
hp = lambda c: '–'.join(dict.fromkeys(str(round(stats[(c['unit_class'], l)] * c['health_multiplier'])) for l in (c['level_min'], c['level_max'])))
goal = defaultdict(list)
for q in ZONE + sum(CLASS.values(), []) + [1784]:
    for n in range(1, 5):
        if Q[q][f'ReqCreatureOrGOId{n}'] > 0:
            goal[Q[q][f'ReqCreatureOrGOId{n}']].append(q)
        if Q[q][f'ReqItemId{n}']:
            for e in foes:
                if L.chances('creature', C[e]['loot_id']).get(Q[q][f'ReqItemId{n}'], [0])[0] >= 0.05:
                    goal[e].append(q)
out = ['# Враги Дун Морога', '', 'Собрано скриптом [report.py](report.py), правки — в нём. Главный отчёт — [../dun-morogh-2026-12-24.md](../dun-morogh-2026-12-24.md).', '',
       'Источник — VMaNGOS 1.12: `creature_template`, `creature` (точки появления без праздников и событий), `creature_equip_template`, `creature_spells`, `creature_ai_events`, `creature_loot_template`, `creature_classlevelstats`. Числа заклинаний — `spell_template` сборки 5875, посчитаны для верхнего уровня врага. «Точек» — сколько мест появления, рядом — где они сгруппированы.', '',
       '## Кто, где и чем бьёт', '', '| Враг | Ур. | Здоровье | Точек и где | Оружие | Умения | Задания | Медь |', '|---|---|---|---|---|---|---|---|']
used = Counter()
for i in foes:
    c = C[i]
    lines = skills.of(c)
    out.append(f'| {name(i)} ({c["name"]}, {i}){" — уже есть: `" + mapped[i] + "`" if i in mapped else ""} | {level(c)}{RANK[c["rank"]]} | {hp(c)} | {len(spots[i])}: {spread(spots[i])} | {held.get(c["equipment_id"], "") or "без оружия"} | {"<br>".join(lines) or "только удары"} | '
               + (', '.join(map(str, dict.fromkeys(goal[i]))) or '—') + f' | {c["gold_min"]}–{c["gold_max"]} |')
out += ['', 'Рядом с Гномреганом (не для 1–10): захватчики, мошенники и лепрогномы 24–26 уровня, Техбот 26 (6231) у 17–23; 31–40. Это задний двор подземелья, на карту зоны их не ставить до самого подземелья.', '',
        '## Добыча', '', 'Шанс получить вещь хотя бы раз с одного убийства; правила `LootMgr.cpp`, счёт — `Loot` в [classic.py](classic.py). «Общие» — таблицы, которыми зона делится с миром (ссылки `reference_loot_template`), сложены по качеству. Полные строки базы — [loot.json](loot.json).', '',
        '| Враг | Заданий и своё | Общие вещи: шанс серой / белой / зелёной / синей | Шкура |', '|---|---|---|---|']
quest_items = {Q[q][f'ReqItemId{n}'] for q in Q for n in range(1, 5)} - {0}
equip = lambda x: I[x]['class'] in (2, 4) and I[x]['inventory_type'] not in (0, 4, 18, 19)
for i in foes:
    ch = L.chances('creature', C[i]['loot_id'])
    own = sorted(((x, p, q) for x, (p, q, r) in ch.items() if x in I and not r), key=lambda t: -t[1])
    show = [f'{iname(x)} ({x}{", задание" if q else ""}{", " + describe(x) if equip(x) else ""}) {pct(p)}' for x, p, q in own if p >= 0.01 or (equip(x) and I[x]['quality'] >= 2)]
    miss = {q: 1.0 for q in range(4)}
    for x, (p, q, r) in ch.items():
        if r and x in I and equip(x) and I[x]['quality'] < 4:
            miss[I[x]['quality']] *= 1 - p
    skin = L.chances('skinning', C[i]['skinning_loot_id']) if C[i]['skinning_loot_id'] else {}
    out.append(f'| {name(i)} ({i}) | {"; ".join(show) or "—"} | ' + ' / '.join(pct(1 - miss[q]) if miss[q] < 1 else '0' for q in range(4)) + f' | {"да" if skin else "—"} |')
(HERE / 'enemies.md').write_text('\n'.join(out) + '\n', encoding='utf-8')
short = lambda rows: [[r[0], round(r[1], 4), r[2], r[3], r[4], r[5]] for r in rows]
loot = {'creatures': {str(i): {'name': name(i), 'rows': short(L.rows('creature', C[i]['loot_id']))} for i in foes}, 'references': {}}
todo = {-r[3] for c in loot['creatures'].values() for r in c['rows'] if r[3] < 0}
while todo:
    for e in todo:
        loot['references'][str(e)] = short(L.rows('reference', e))
    todo = {-r[3] for t in loot['references'].values() for r in t if r[3] < 0} - {int(e) for e in loot['references']}
ids = sorted({r[0] for t in [c['rows'] for c in loot['creatures'].values()] + list(loot['references'].values()) for r in t if r[3] > 0 and r[0] in I})
loot['items'] = {str(i): [iname(i), I[i]['name'], I[i]['quality'], I[i]['required_level'], I[i]['random_property']] for i in ids}
line = lambda d: '{\n' + ',\n'.join('  %s: %s' % (json.dumps(str(k)), json.dumps(v, ensure_ascii=False, separators=(',', ':'))) for k, v in d.items()) + '\n }'
head = {'about': {'source': 'VMaNGOS brotalnia/database fc4af48 + 1160 migrations of vmangos/core 6ac8a74, patch 1.12', 'row': ['item', 'chance', 'group', 'min (< 0: reference)', 'max', 'condition'], 'item': ['ru', 'en', 'quality', 'required level', 'random property']}}
(HERE / 'loot.json').write_text('{\n' + ',\n'.join(' %s: %s' % (json.dumps(k), line(v)) for k, v in {**head, **loot}.items()) + '\n}\n', encoding='utf-8')

# ---- what the game lacks: spells, sounds, pictures
have = json.loads((ROOT / 'src/generated/classic-creature-spells.json').read_text(encoding='utf-8'))['spells']
sound = json.loads((ROOT / 'scripts/data/classic-spell-sounds.json').read_text(encoding='utf-8'))['creatures']
cast = defaultdict(set)
for i in foes:
    for s, *_ in skills.lists.get(C[i]['spell_list_id'], []):
        cast[s].add(i)
    for t, *_, acts in skills.events.get(i, []) if C[i]['ai_name'] == 'EventAI' or not C[i]['ai_name'] else []:
        for a in acts:
            for cmd, x in skills.scripts.get(a, []):
                if cmd == 15:
                    cast[x].add(i)
print('enemies', len(foes), 'quests', len(ZONE) - 1, 'loot items', len(ids))
for s, who in sorted(cast.items()):
    print(s, spells.name(s), '| in the game:', str(s) in have, '| sound:', str(s) in sound, '|', ', '.join(name(i) for i in sorted(who)))
print('displays', {i: C[i]['display_id1'] for i in foes})
print('xp', sum(Q[i]['RewXP'] for i in ZONE), {i: Q[i]['RewXP'] for i in ZONE})
