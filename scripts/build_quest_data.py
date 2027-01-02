"""Quest machine, step 3 — generator and checks: zone files -> game quest data, plus a per-zone report.

Owner 2026-12-10: «строй машину». Pipeline (docs/quests/MACHINE.md):
  scripts/quest_extract.py   wiki -> src/quests/classic/<zone>.json   (Classic snapshot, by hand, network)
  src/quests/zones/<zone>.json                                       (zone file: our quests and a decision per Classic quest)
  scripts/build_quest_data.py -> src/generated/quest-data.json        (prerequisites, required level, restore list; script-06)
                              -> src/generated/quest-xp.json          (Classic XP per quest key; script-05 engine)
                              -> src/generated/quest-fights.json      (enemy clones, fights of new quests, fight corrections; script-05 engine)
                              -> docs/quests/machine/<zone>.md        (one-table report, with --report)
  scripts/loot_extract.py    classic-quest-numbers.json + Wowhead -> src/quests/classic/rewards.json (LOOT-01: Classic reward items, by hand, network)
  src/quests/loot.json                                               (owner corrections to rewards; rules are LOOT_RULES below)
  scripts/build_dungeon_loot.py VMaNGOS + Wowhead -> src/generated/dungeon-loot.json (LOOT-03: the tables of the dungeon bosses; run it first)
  scripts/build_quest_data.py -> quest-data.json «items» (quest rewards and dungeon loot) and quests[k].loot; docs/quests/machine/loot.md (with --report)
Checks (the build fails on any): unique keys; every prerequisite is a game quest; no prerequisite cycles; every Classic id
in a zone file exists in a snapshot; every snapshot quest has exactly one decision; a «game» decision names a game quest
mapped to that id; a post-Classic quest is «cut»; statuses and fields are known. Level gaps are reported, not failed.
Run: python3 scripts/build_quest_data.py [--check] [--report]
"""
import json
import re
import sys
from pathlib import Path

from build_item_bonuses import item_bonuses

ROOT = Path(__file__).resolve().parents[1]
# Zone files in the game's zone order (the zone list, the world map, quest order): map (the zone), places, roads, quests.
ZONES = ['elwynn', 'westfall', 'loch-modan', 'redridge', 'duskwood', 'wetlands', 'tirisfal', 'hillsbrad', 'alterac', 'arathi', 'stranglethorn', 'dun-morogh', 'badlands', 'teldrassil', 'darkshore', 'moonglade', 'deadwind-pass', 'swamp-of-sorrows']
OUT_DATA = ROOT / 'src/generated/quest-data.json'
OUT_XP = ROOT / 'src/generated/quest-xp.json'
OUT_FIGHTS = ROOT / 'src/generated/quest-fights.json'
DUNGEON_LOOT = ROOT / 'src/generated/dungeon-loot.json'  # LOOT-03: the tables of the dungeon bosses (scripts/build_dungeon_loot.py)
VENDOR_FOOD = ROOT / 'src' / 'quests' / 'vendor-food.json'  # what the merchant sells to eat and drink
AREAS = ROOT / 'scripts/data/classic-areas.json'  # scripts/explore_areas.py: Classic area id -> name, zone, level (the experience for discovering a place)
QUEST_ITEM_ICONS = ROOT / 'scripts/data/quest-item-icons.json'  # scripts/build_quest_item_icons.py: item of a goal -> its icon, for the bag
QUEST_NUMBERS = ROOT / 'scripts/data/classic-quest-numbers.json'  # scripts/quest_numbers.py: Classic quest id -> money, xp, level, minLevel (1.12)
DUNGEON_ITEMS = ROOT / 'scripts/data/classic-dungeon-loot.json'
REPORT = ROOT / 'docs/quests/machine'
# Shield block values of MaNGOS Zero item_template (STAT-01 E4b part 2, docs/warrior-classic-spec.md §5): the tooltip snapshot has no block line.
SHIELD_BLOCK = ROOT / 'scripts/data/classic-shield-block.json'
_shield_block = None


def shield_block(iid):
    """Block value of a Classic shield (item_template.block); a shield missing from the snapshot is an error."""
    global _shield_block
    if _shield_block is None:
        _shield_block = json.loads(SHIELD_BLOCK.read_text(encoding='utf-8'))['shields']
    if str(iid) not in _shield_block:
        raise SystemExit(f'shield {iid} is not in {SHIELD_BLOCK.relative_to(ROOT)}')
    return _shield_block[str(iid)]['block']


# Recipes (class 9) and raw materials (5 reagents, 7 trade goods) of item_template 1.12, scripts/build_item_classes.py.
ITEM_CLASSES = ROOT / 'scripts/data/classic-item-classes.json'
_craft = None


def craft_item(iid, it):
    """A recipe, or a raw material without a use of its own: a sharpening stone or a scope is used, not only worked."""
    global _craft
    if _craft is None:
        _craft = {i: int(k.split(':')[0]) for k, ids in json.loads(ITEM_CLASSES.read_text(encoding='utf-8'))['classes'].items() for i in ids}
    return _craft.get(iid) == 9 or iid in _craft and not any(e['kind'] == 'use' for e in it.get('effects', []))


STATUS = {'game': 'в игре', 'import': 'перенести', 'cut': 'не нужен', 'later': 'позже', 'class': 'классовый (D24)', 'doubt': 'решает владелец'}
GAME_FIELDS = {'k', 'classic', 'need', 'minLevel', 'new', 'quest', 'enc', 'gather', 'escort', 'note'}
GATHER_OPTIONAL = {'guard', 'guarded'}  # 2026-12-10: guarded nodes (Nek'rosh's Gambit): the first click on a node always fights its guard
ESCORT_KEYS = {'npc', 'waves', 'msg'}
ESCORT_MSG = {'start', 'wave', 'lost', 'safe'}
# The full quest record of every game quest (the only source of quest records).
# goalGate: turn-in only once the goals are done (310-turn-in.js); tutorial: an onboarding quest at the Goldshire instructor;
# origin/source/adaptation: where the quest comes from; classicId, drop, gather: as named.
# dungeon: the quest is done in the rooms of this dungeon (DUNGEONS, script-05/180): every kill there counts for it (questDungeonSync, 030-quest-progress.js).
# action: a talk quest done in a game window instead of on the map (QUEST_ACTIONS in 260-world-content.js): tavern, party.
QUEST_KEYS = {'t', 'd', 'e', 'npc', 'goals', 'englishName', 'classicId', 'drop', 'gather', 'origin', 'source', 'adaptation', 'goalGate', 'tutorial',
              'action', 'dungeon'}
QUEST_ACTIONS = {'tavern', 'party'}
ENC_KEYS = {'name', 'place', 'level', 'size', 'type', 'elite', 'enemies', 'text', 'tip', 'verb', 'enrage'}
PLACE_KEYS = {'x', 'y', 'name', 'lx', 'ly', 'z'}  # a map pin: percent of the zone art, label offset, game zone key; label (default: the name), edge (a CSS class edge-<value> on the label, e.g. 'right') and svc (a service opened by the place marker: poly) are optional
TRAINING_KEYS = {'at', 'npc', 'quests'}  # map.training (optional): the training quests (quest.tutorial) are met at this place too; quests: quest -> name, text, verb as they read there; races (optional): new heroes of these races begin here
MAP_KEYS = ['key', 'name', 'short', 'entry', 'lv', 'side', 'wm', 'intro']  # a zone: game key, names, entry place, level range, whose land it is in Classic (alliance, horde, contested), world-map pin, text on first entry
GATHER_KEYS = {'item', 'name', 'short', 'icon', 'count', 'originalCount', 'nodes'}
GATHER_MSG = {'accept', 'pick', 'arrive', 'stop', 'pend', 'busy', 'saveFail', 'bring', 'inBag', 'won', 'ambush', 'lPend', 'lBusy', 'lTake',
              'toPlace', 'progress', 'progressTail', 'needA', 'needB'}
CLASSIC_FIELDS = {'id', 'title', 'level', 'status', 'key', 'why'}
CREATURES = ROOT / 'src/generated/classic-creatures.json'  # enemy key -> Classic creature
AMBUSH_MAX = 3  # escort waves and guards fight as a road ambush: 1-3 enemies (owner 2026-12-12; 300-ambush-quest-state-xp.js)
GROUP_WAVE_MAX = 5  # waves of a group quest: as many as in a group quest fight (GROUP, src/core/quest-foes.js)
# LOOT-01 (owner 2026-12-10, docs/OPEN-WORK.md): every Classic reward item; no shirts or tabards (3); health and mana
# potions are back (owner 2026-12-12, STAT-01 decision 16: they go into the two consumable slots);
# elixirs, scrolls and other enhancers are buff items (5; they work from LOOT-02); food, recipes and other items go to the
# bag as items and can be sold (owner 2026-12-11).
# bags, quivers and ammo pouches: the game has one bag of 80 cells, a quest pays their Classic sell price instead (owner 2026-12-26).
LOOT_CUT = {'shirt': 'рубашки и накидки не нужны (владелец 2026-12-10, решение 3)', 'bag': 'сумка в игре одна: вместо вещи — монеты, её цена продажи Classic (владелец 2026-12-26)', 'quest': 'предмет для следующего шага цепочки: у нас шаг знает о нём сам'}
# Consumables of the slots (STAT-01 Э9, owner 2026-12-12 and 2026-12-24): the numbers come from the Classic text of the item.
# potion — «Восполнение 70 в 90 ед. здоровья»; buff — scrolls, elixirs and food with «сытость»; use — an item thrown or rubbed on in the battle.
POTION_NUMBERS = re.compile(r'(\d+) в (\d+) ед\. (здоровья|маны)')
BUFF_STATS = (('str', r'\bсил[ыу]'), ('agi', r'ловкост'), ('sta', r'выносливост'), ('int', r'интеллект'), ('spi', r'\bдуха?\b'), ('armor', r'Улучшение брони'))
ITEM_USES = (('haste', r'Повышение скорости атаки на (\d+)%\. Время действия – (\d+) сек', ('pct', 'secs')),
             ('bomb', r'(\d+) в (\d+) ед\. урона от огня единовременно и (\d+) ед\. урона от огня в течение (\d+) сек', ('min', 'max', 'dot', 'secs')),
             ('blur', r'Снижение на (\d+)% вероятности цели нанести точный удар на (\d+) сек', ('pct', 'secs')),
             ('acid', r'Ослабляет броню на (\d+) ед\. на (\d+) сек', ('armor', 'secs')))
# Classic charges of an item, one is spent per use (item_template 1.12, Wowhead Classic «10 Charges»)
ITEM_CHARGES = {1191: 10}
LOOT_SLOTS = {'head': 'Голова', 'neck': 'Шея', 'shoulder': 'Плечи', 'back': 'Спина', 'chest': 'Грудь', 'wrist': 'Запястья', 'hands': 'Кисти рук',
              'waist': 'Пояс', 'legs': 'Ноги', 'feet': 'Ступни', 'finger': 'Палец', 'trinket': 'Аксессуар', 'mainhand': 'Правая рука',
              'offhand': 'Левая рука', 'ranged': 'Дальний бой'}
INV_SLOT = {'onehand': 'mainhand', 'twohand': 'mainhand', 'mainhand': 'mainhand', 'offhand': 'offhand', 'holdable': 'offhand', 'shield': 'offhand',
            'ranged': 'ranged', 'thrown': 'ranged'}
HAND = {'onehand': 'Одноручное', 'twohand': 'Двуручное', 'mainhand': 'Правая рука', 'offhand': 'Левая рука', 'holdable': 'Для левой руки', 'shield': 'Щит'}
WEAPON_TYPE = {'axe2h': 'axe', 'mace2h': 'mace', 'sword2h': 'sword'}  # the engine knows the family (script-05/110 WEAPON_TYPES), not the hand
QUALITY_COLOR = ['#9d9d9d', '#ffffff', '#1eff00', '#0070dd', '#a335ee', '#ff8000']
LOOT_FIELDS = {'quests', 'items', 'note'}


def load():
    zones = {z: json.loads((ROOT / 'src/quests/zones' / (z + '.json')).read_text(encoding='utf-8')) for z in ZONES}
    for z in ZONES:
        zones[z].setdefault('enemies', {})
        zones[z].setdefault('places', {})
        zones[z].setdefault('roads', [])
    snaps = {}
    for z in ZONES:
        f = ROOT / 'src/quests/classic' / (z + '.json')
        snaps[z] = json.loads(f.read_text(encoding='utf-8')) if f.exists() else {'quests': []}  # a zone without Classic quests yet
    return zones, snaps


def classic_numbers():
    return json.loads(QUEST_NUMBERS.read_text(encoding='utf-8'))['quests']


def goal_needs(g, numbers, entries):
    """What each goal of a game quest stands for in Classic: index in needs of the quest numbers (None: an own goal, or an object of the zone).
    Enemies that carry the same item share its count (Classic: any of them drops it)."""
    needs, used, out = numbers.get('needs', []), set(), []
    for goal in g.get('quest', {}).get('goals', []):
        e = entries.get(goal['enemy'], {}).get('entry')
        fit = [i for i, n in enumerate(needs) if (n.get('creature') == e if 'creature' in n else goal['kind'] == 'collect' and str(e) in n['drops'])]
        out.append(next((i for i in fit if i not in used), fit[0] if fit else None))
        used.add(out[-1])
    return out


def check_goals(g, numbers, entries):
    """Owner 2026-12-24: «вернём как в Classic всё» — a goal asks for as many as in Classic 1.12 (no cap)."""
    goals, needs, at = g.get('quest', {}).get('goals', []), numbers.get('needs', []), goal_needs(g, numbers, entries)
    return [f'{[x["label"] for x, i in zip(goals, at) if i == n]}: {have} instead of {need["count"]} in Classic' for n, need in enumerate(needs)
            if n in at and (have := sum(x['count'] for x, i in zip(goals, at) if i == n)) != need['count']]


def check(zones, snaps, new=False):
    """new: called by scripts/quest_numbers.py, which has yet to write the numbers of the quests."""
    errors = []
    numbers = {} if new else classic_numbers()
    entries = json.loads(CREATURES.read_text(encoding='utf-8'))['creatures']
    classic = {}
    for z in ZONES:
        for q in snaps[z]['quests']:
            if q['id']:
                classic.setdefault(q['id'], q)
    game = {}
    for z in ZONES:
        for g in zones[z]['game']:
            extra = set(g) - GAME_FIELDS
            if extra:
                errors.append(f'{z}: {g.get("k")}: unknown fields {sorted(extra)}')
            if g['k'] in game:
                errors.append(f'{z}: duplicate quest key {g["k"]}')
            if g.get('classic') is not None and g['classic'] not in classic:
                errors.append(f'{z}: {g["k"]}: Classic id {g["classic"]} is in no snapshot')
            if not isinstance(g.get('need'), list) or not isinstance(g.get('minLevel'), int):
                errors.append(f'{z}: {g["k"]}: need (list) and minLevel (int) are required')
            errors += [f'{z}: {g["k"]}: {e}' for e in check_shape(g)]
            own = numbers.get(str(g.get('classic')))
            errors += [f'{z}: {g["k"]}: {e}' for e in check_goals(g, own or {}, entries)]
            if own:  # both levels are of 1.12 (owner 2026-12-24)
                errors += [f'{z}: {g["k"]}: {name} {have}, in Classic {own[name]}' for name, have in (('level', g.get('enc', {}).get('level', own['level'])), ('minLevel', g.get('minLevel'))) if have != own[name]]
            elif g.get('classic') and not new:
                errors.append(f'{z}: {g["k"]}: no numbers of Classic quest {g["classic"]} (scripts/quest_numbers.py)')
            game[g['k']] = dict(g, zone=z)
        m = zones[z].get('map')
        if not isinstance(m, dict) or [k for k in m if k != 'training'] != MAP_KEYS or not isinstance(m['wm'], list) or len(m['wm']) != 2:
            errors.append(f'{z}: map needs exactly {MAP_KEYS} in this order, wm [x, y]')
        elif m['entry'] not in zones[z]['places']:
            errors.append(f'{z}: map entry {m["entry"]} is not a place of this zone')
        st = m.get('training') if isinstance(m, dict) else None
        if st is not None and (not TRAINING_KEYS <= set(st) <= TRAINING_KEYS | {'races'} or st['at'] not in zones[z]['places'] or set(st['quests']) != {g['k'] for x in ZONES for g in zones[x]['game'] if g['quest'].get('tutorial')}
                               or any(set(t) - {'name', 'text', 'verb'} for t in st['quests'].values())):
            errors.append(f'{z}: map training needs {sorted(TRAINING_KEYS)} (and optional races), a place of this zone and every training quest (name, text, verb)')
        for k, p in zones[z]['places'].items():
            if isinstance(m, dict) and p.get('z') != m.get('key'):
                errors.append(f'{z}: place {k}: z must be the zone key {m.get("key")}')
            if not PLACE_KEYS <= set(p) <= PLACE_KEYS | {'label', 'edge', 'svc', 'area', 'rest', 'sellers', 'auctioneer'} or p.get('svc', 'poly') != 'poly' or p.get('rest', 'inn') not in ('inn', 'city') or not {'gear'} <= set(p.get('sellers', {'gear': 'x'})) <= {'gear', 'food'} or not all(isinstance(p[f], (int, float)) for f in ('x', 'y', 'lx', 'ly')) or not 0 <= p['x'] <= 100 or not 0 <= p['y'] <= 100:
                errors.append(f'{z}: place {k}: needs {sorted(PLACE_KEYS)} (and optional label, edge, svc: poly, area: the Classic area, rest: inn|city, sellers: gear and optional food, auctioneer), x and y in 0..100')
        for r in zones[z]['roads']:
            way = r[2] if isinstance(r, list) and len(r) == 3 else []
            if not (isinstance(r, list) and len(r) in (2, 3) and all(isinstance(x, str) for x in r[:2])) or not (
                    isinstance(way, list) and way and all(isinstance(w, list) and len(w) == 2 and all(isinstance(v, (int, float)) and 0 <= v <= 100 for v in w) for w in way)
                    or way == PORTAL or len(r) == 2):
                errors.append(f'{z}: road {r}: a pair of place keys, then optional waypoints [[x, y], ...] (map %, from the first place to the second) or "{PORTAL}"')
        for k, e in zones[z]['enemies'].items():
            if set(e) - {'base', 'set'} or not isinstance(e.get('base'), str) or not isinstance(e.get('set', {}), dict) or not e.get('set', {}).get('name'):
                errors.append(f'{z}: enemy {k}: needs base (enemy key) and set with a name')
    for k, g in game.items():
        for n in g.get('need', []):
            if n not in game:
                errors.append(f'{g["zone"]}: {k}: prerequisite {n} is not a game quest')
    state = {}

    def visit(k, path):
        if state.get(k) == 1:
            errors.append('prerequisite cycle: ' + ' -> '.join(path + [k]))
            return
        if state.get(k) == 2:
            return
        state[k] = 1
        for n in game[k].get('need', []):
            if n in game:
                visit(n, path + [k])
        state[k] = 2
    for k in game:
        visit(k, [])
    decided = {}
    for z in ZONES:
        for c in zones[z]['classic']:
            extra = set(c) - CLASSIC_FIELDS
            if extra:
                errors.append(f'{z}: Classic {c.get("id")}: unknown fields {sorted(extra)}')
            if c.get('status') not in STATUS:
                errors.append(f'{z}: Classic {c.get("id")}: unknown status {c.get("status")}')
            if c['id'] in decided:
                errors.append(f'{z}: Classic {c["id"]} has two decisions')
            decided[c['id']] = c
            if c['id'] not in classic:
                errors.append(f'{z}: Classic {c["id"]} is in no snapshot')
            elif classic[c['id']].get('postClassic') and c.get('status') != 'cut':
                errors.append(f'{z}: Classic {c["id"]} is post-Classic (2.x+ or Season of Discovery) and must be «cut»')
            if c.get('status') == 'game':
                g = game.get(c.get('key'))
                if not g or g.get('classic') != c['id']:
                    errors.append(f'{z}: Classic {c["id"]} «game» but no game quest {c.get("key")} mapped to it')
    for cid, q in classic.items():
        if cid not in decided:
            errors.append(f'Classic {cid} «{q["title"]}» has no decision in any zone file')
    return errors, game, classic


def check_shape(g):
    """Fields of every game quest: the full quest record; `new` also creates the fight from enc, otherwise enc corrects the game's fight."""
    out = []
    q, e = g.get('quest', {}), g.get('enc', {})
    if set(q) - QUEST_KEYS:
        out.append(f'unknown quest fields {sorted(set(q) - QUEST_KEYS)}')
    if set(e) - ENC_KEYS:
        out.append(f'unknown enc fields {sorted(set(e) - ENC_KEYS)}')
    if 'action' in q and (q['action'] not in QUEST_ACTIONS or e.get('type') != 'talk'):
        out.append(f'quest.action is one of {sorted(QUEST_ACTIONS)} on a talk quest')
    if g.get('new') and ('dungeon' in q) != (e.get('type') == 'dungeon') or 'dungeon' in q and not q.get('goals'):
        out.append('quest.dungeon (a key of DUNGEONS) goes with enc.type dungeon and goals')
    if not all(isinstance(q.get(f), str) and q[f] for f in ('t', 'd')):
        out.append('every game quest needs quest.t and quest.d')
    if g.get('new'):
        if not (isinstance(q.get('npc'), str) and q['npc']):
            out.append('a new quest needs quest.npc')
        if not all(e.get(f) not in (None, '') for f in ('name', 'level', 'size', 'type', 'text')) or not isinstance(e.get('enemies'), list):
            out.append('a new quest needs enc.name, level, size, type, text and enemies')
        elif e['type'] != 'talk' and not e['enemies']:
            out.append('a fight needs enemies')
        elif e['type'] == 'solo' and e['size'] == 1 and not q.get('goals') and not q.get('tutorial'):  # the tutorial dummy fight counts no kills
            out.append('a one-hero solo fight needs goals (owner 2026-12-05: every solo quest counts kills; test_quest_pull_browser.py)')
    for goal in q.get('goals', []):
        if set(goal) - {'also', 'inside'} != {'enemy', 'count', 'label', 'kind'} or goal['kind'] not in ('kill', 'collect') or not (isinstance(goal['count'], int) and goal['count'] > 0):
            out.append(f'goal {goal}: enemy, count, label, kind kill|collect')
        elif 'also' in goal and (goal['kind'] != 'collect' or not goal['also'] or goal['enemy'] in goal['also']):
            out.append(f'goal {goal}: also lists the other enemies that carry the same item')
        elif 'inside' in goal and (goal['kind'] != 'collect' or not goal['inside'] or 'dungeon' in q or goal['enemy'] in goal['inside']):
            out.append(f'goal {goal}: inside lists the enemies of a dungeon that carry the item of a quest fought outside it')
    gt = g.get('gather')
    if gt is not None:
        if gt.get('guarded') is not None and (not isinstance(gt['guarded'], bool) or not isinstance(gt.get('guard'), list) or not 1 <= len(gt['guard']) <= AMBUSH_MAX):
            out.append(f'gather.guarded needs gather.guard: 1..{AMBUSH_MAX} enemy keys (a road-ambush fight, AMBUSH_MAX in 300)')
        if set(gt) - GATHER_KEYS - GATHER_OPTIONAL - {'msg'} or GATHER_KEYS - set(gt):
            out.append(f'gather needs exactly {sorted(GATHER_KEYS | {"msg"})}')
        elif not (0 < gt['count'] <= gt['originalCount']) or not gt['nodes'] or len(gt['nodes']) > 16:
            out.append('gather: 0 < count <= originalCount, 1..16 nodes')
        elif any(set(n) != {'at', 'dx', 'dy'} for n in gt['nodes']):
            out.append('gather nodes are {at, dx, dy}')
        if set(gt.get('msg', {})) != GATHER_MSG:
            out.append(f'gather.msg needs exactly {sorted(GATHER_MSG)}')
    es = g.get('escort')
    if es is not None:
        if not g.get('new') or e.get('type') != 'talk' or q.get('goals'):
            out.append('escort is a new talk quest without goals')
        if set(es) - {'stay'} != ESCORT_KEYS or es.get('stay') not in (None, True) or set(es.get('msg', {})) != ESCORT_MSG:
            out.append(f'escort needs exactly {sorted(ESCORT_KEYS)} and msg {sorted(ESCORT_MSG)}')
        elif not 1 <= len(es['waves']) <= 3 or any(not isinstance(w, list) or not 1 <= len(w) <= (GROUP_WAVE_MAX if e.get('size', 1) > 1 else AMBUSH_MAX) for w in es['waves']):
            out.append(f'escort.waves: 1..3 waves of 1..{AMBUSH_MAX} enemy keys (each wave is a road-ambush fight, AMBUSH_MAX in 300; a group quest: up to {GROUP_WAVE_MAX})')
        elif q.get('d') == q.get('e') and not es.get('stay'):
            out.append('escort leads from quest.d to another quest.e (escort.stay: the waves come to one place)')
    return out


REGIONS = ROOT / 'scripts/data/classic-map-regions.json'
CONTINENT_CUT = {'eastern-kingdoms': 331, 'kalimdor': 355}  # the left edge of the continent picture, read by scripts/build_classic_maps.py
CONTINENT_SIZE = (334, 1002)  # its width and the width of the whole Classic picture
PORTAL = 'portal'  # the third element of a road between two ends of a Classic portal (Darnassus and Rut'theran): a step without a way
PIER = 350  # yards: how far the ship may stand from the place of its town
SAME_SPOT = 60  # yards: how far the two sides of one border crossing may lie apart


def explore_levels(places):
    """Places with the level of their Classic area (explore) in place of its id (area): discovering it gives experience once (script-05/040 exploreXp).
    One area may stand on two maps under one name (Thoradin's Wall): each side gives experience (owner 2026-12-28)."""
    areas, seen, out = json.loads(AREAS.read_text(encoding='utf-8'))['areas'], {}, {}
    for k, p in places.items():
        out[k] = {f: v for f, v in p.items() if f != 'area'}
        if 'area' in p:
            area = areas.get(str(p['area']))
            twice = p['area'] in seen and (places[seen[p['area']]]['z'] == p['z'] or places[seen[p['area']]]['name'] != p['name'])
            if not area or area['level'] < 1 or twice:
                raise SystemExit(f'Quest machine checks failed:\nplace {k}: area {p["area"]} ' + (f'is already {seen[p["area"]]}' if twice else 'has no level in ' + AREAS.name + ' (scripts/explore_areas.py)'))
            seen[p['area']], out[k]['explore'] = k, area['level']
    return out


def continent_of(classic, zone):
    """The continent of a zone file (scripts/data/classic-map-regions.json)."""
    return next((c for c, v in classic['continents'].items() if zone in v.get('zones', [])), 'eastern-kingdoms')


def game_map(classic, zone):
    """The map of the zone in the database: 0 the Eastern Kingdoms, 1 Kalimdor. The coordinates of the two overlap: ask for the map too."""
    return classic['continents'][continent_of(classic, zone)]['map']


def continent_point(regions, x, y, continent='eastern-kingdoms'):
    """World position (yards) -> per cent of the picture of its continent."""
    n0, w0, n1, w1 = regions[continent]
    left, (width, full) = CONTINENT_CUT[continent], CONTINENT_SIZE
    return [round(((w1 - y) / (w1 - w0) * full - left) / width * 100, 2), round((n1 - x) / (n1 - n0) * 100, 2)]


def world_links(zones, places):
    """Zones and roads on the continent map (scripts/data/classic-map-regions.json, yards): the box of every zone and the crossings
    (src/quests/zone-links.json) in percent of the continent picture, lengths in yards. Every zone must be reachable on foot."""
    classic = json.loads(REGIONS.read_text(encoding='utf-8'))
    regions, sides = classic['regions'], classic['sides']
    links = json.loads((ROOT / 'src/quests/zone-links.json').read_text(encoding='utf-8'))['links']
    region_of = {zones[z]['map']['key']: z for z in ZONES}

    def world(zone, x, y):
        r = regions[zone]
        return r[2] - y / 100 * (r[2] - r[0]), r[3] - x / 100 * (r[3] - r[1])

    def picture(zone, p):
        return continent_point(regions, *p, continent_of(classic, zone))

    def yards(a, b):
        return ((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2) ** 0.5

    boxes = {}
    for key, z in region_of.items():
        a, b = picture(z, world(z, 0, 0)), picture(z, world(z, 100, 100))
        boxes[key] = [a[0], a[1], round(b[0] - a[0], 2), round(b[1] - a[1], 2)]
    out, errors, near = [], [], {key: set() for key in region_of}
    for link in links:
        a, b = link['places']
        if a not in places or b not in places or places[a]['z'] == places[b]['z']:
            errors.append(f'link {a} - {b}: needs places of two zones')
            continue
        ends = [region_of[places[k]['z']] for k in (a, b)]
        if 'ship' in link:  # over the sea, also from one continent to the other: the yards of the ship's path on the map of each
            sails = []
            for land, pts in link['ship']:
                way, steps = [continent_point(regions, *p, land) for p in pts], [0]
                for p, q in zip(pts, pts[1:]):
                    steps.append(steps[-1] + yards(p, q))
                sails.append({'land': land, 'way': way, 'len': [round(s) for s in steps]})
            piers = [(link['ship'][0], 0, a), (link['ship'][-1], -1, b)]
            for (land, pts), i, k in piers:
                z = region_of[places[k]['z']]
                if land != continent_of(classic, z) or yards(pts[i], world(z, places[k]['x'], places[k]['y'])) > PIER:
                    errors.append(f'link {a} - {b}: the ship does not stand at {k}')
            out.append({'a': a, 'b': b, 'name': link['name'], 'yards': sum(s['len'][-1] for s in sails), 'sails': sails})
            near[places[a]['z']].add(places[b]['z'])
            near[places[b]['z']].add(places[a]['z'])
            continue
        if link.get('flight'):  # the flight master takes the hero for nothing, one way (scripts/data/classic-flight-paths.json has the flight)
            out.append({'a': a, 'b': b, 'flight': True, 'yards': round(yards(*(world(z, places[k]['x'], places[k]['y']) for z, k in zip(ends, (a, b)))))})
            near[places[a]['z']].add(places[b]['z'])
            near[places[b]['z']].add(places[a]['z'])  # the way in is a spell: SKILL_OUTSIDE of the engine
            continue
        if len({continent_of(classic, z) for z in [*ends, *(p[0] for p in link.get('way', []))]}) > 1:
            errors.append(f'link {a} - {b}: leads from one continent to another')
            continue
        pts = [world(z, places[k]['x'], places[k]['y']) for z, k in zip(ends, (a, b))]
        way = [world(*p) for p in link.get('way', [])]
        if not way and yards(*pts) > SAME_SPOT:
            errors.append(f'link {a} - {b}: the two sides of the crossing are {yards(*pts):.0f} yards apart')
        d = {'a': a, 'b': b}
        if way:
            path = [pts[0], *way, pts[1]]
            d.update(name=link['name'], yards=round(sum(yards(p, q) for p, q in zip(path, path[1:]))), way=[picture(ends[0], p) for p in path])
        out.append(d)
        near[places[a]['z']].add(places[b]['z'])
        near[places[b]['z']].add(places[a]['z'])
    errors += [f'{z}: side must be {sides[z]}, as in Classic' for z in ZONES if zones[z]['map']['side'] != sides[z]]
    seen, todo = set(), [next(iter(region_of))]
    while todo:
        z = todo.pop()
        if z not in seen:
            seen.add(z)
            todo += near[z]
    if seen != set(region_of):
        errors.append(f'no road to {sorted(set(region_of) - seen)}')
    if errors:
        raise SystemExit('Quest machine checks failed:\n' + '\n'.join(errors))
    return boxes, out


def build(game, classic, enemies, places=None, roads=None, per_quest=None, items=None, zones=None, links=None, coins=None, bags=None):
    quests, xp, fights = {}, {}, {}
    homes = {z: json.loads((ROOT / 'src/quests/zones' / (z + '.json')).read_text(encoding='utf-8'))['map']['key'] for z in {g['zone'] for g in game.values()}} if places else {}
    numbers = classic_numbers()
    entries, item_icons = json.loads(CREATURES.read_text(encoding='utf-8'))['creatures'], json.loads(QUEST_ITEM_ICONS.read_text(encoding='utf-8'))
    for k, g in sorted(game.items()):
        value = numbers[str(g['classic'])]['xp'] if g.get('classic') else None
        d = {'need': g['need'], 'minLevel': g['minLevel']}
        if g.get('new'):
            d['new'] = True
        if g.get('classic'):
            d['money'] = numbers[str(g['classic'])]['money'] + (coins or {}).get(k, 0)
            d.update({f: numbers[str(g['classic'])][f] for f in ('classes', 'group') if f in numbers[str(g['classic'])]})  # who may take it; one of a group
        if g.get('quest'):
            d['quest'] = g['quest']
            home = homes.get(g['zone'])
            if home and (places or {}).get(g['quest'].get('t'), {}).get('z', home) != home:  # the zone the quest belongs to, when it is taken in another (the journal goes by it)
                d['home'] = home
            own = numbers.get(str(g.get('classic')), {})
            drops = [own['needs'][i].get('drops', {}).get(str(entries[x['enemy']]['entry'])) if i is not None else None for x, i in zip(g['quest'].get('goals', []), goal_needs(g, own, entries))]
            if any(c is not None and c < 100 for c in drops):  # the chance in % that a killed enemy gives the item (creature_loot_template)
                own_drops = [own['needs'][i]['drops'] if i is not None and 'drops' in own['needs'][i] else {} for i in goal_needs(g, own, entries)]
                d['quest'] = dict(g['quest'], goals=[dict(x, drops={e: c[str(entries[e]['entry'])] for e in [x['enemy'], *x.get('also', []), *x.get('inside', [])]}) if 'also' in x or 'inside' in x else x for x, c in zip(g['quest']['goals'], own_drops)])
                d['quest'] = dict(d['quest'], goals=[dict(x, drop=c) if c is not None and c < 100 and 'also' not in x and 'inside' not in x else x for x, c in zip(d['quest']['goals'], drops)])
            of = [own['needs'][i].get('item') if i is not None else None for i in goal_needs(g, own, entries)]  # the bag shows what a collect goal gathers
            if any(of):
                d['quest'] = dict(d['quest'], goals=[dict(x, icon=item_icons[str(n)]) if n and x['kind'] == 'collect' else x for x, n in zip(d['quest']['goals'], of)])
        if g.get('enc'):
            fights[k] = {'new': True, 'enc': g['enc']} if g.get('new') else {'enc': g['enc']}
        if g.get('gather'):
            d['gather'] = dict(g['gather'], classicId=g.get('classic'))
        if g.get('escort'):
            d['escort'] = g['escort']
        if per_quest and k in per_quest:
            d['loot'] = per_quest[k]
        for need in numbers.get(str(g.get('classic')), {}).get('needs', []):  # a thing the quest asks for in Classic is no junk until the quest is done
            if (item := (items or {}).get(need.get('item'))) and item.get('craft') and k not in item.setdefault('quests', []):
                item['quests'].append(k)
        quests[k] = d
        if value is not None:  # 0 is a real Classic reward (657: the quest gives no experience)
            xp[k] = value
    # order: the game's quest list (journal ties sort by it): zones in ZONES order, quests in zone-file order.
    # zones, places and roads: the whole world map, in zone order (the game has no other source of them).
    data = json.dumps({'v': 1, 'zones': zones or [], 'places': places or {}, 'roads': roads or [], 'links': links or [], 'quests': quests, 'order': list(game),
                       'items': {str(i): items[i] for i in sorted(items or {})}, 'bags': {str(i): bags[i] for i in sorted(bags or {})}}, ensure_ascii=False, separators=(',', ':'))
    # Fights belong to the engine (script-05/245-quest-fights.js builds them), so engine-only tests and simulators see the game's fights.
    fight_data = json.dumps({'enemies': enemies, 'fights': fights}, ensure_ascii=False, separators=(',', ':'))
    return data, json.dumps(xp, separators=(',', ':')), fight_data


def loot_kind(it):
    """Kind of a Classic reward item: gear, bag, buff, food, potion, recipe, misc, or a cut reason key."""
    inv = it.get('invType')
    use = ' '.join(e['text'] for e in it.get('effects', []) if e['kind'] == 'use')
    if it.get('questItem'):
        return 'quest'
    if inv in ('shirt', 'tabard'):
        return 'shirt'
    if inv in LOOT_SLOTS or inv in INV_SLOT:
        return 'gear'
    if inv in ('bag', 'quiver', 'pouch'):
        return 'bag'
    if it.get('recipe') or it['name'].startswith('Рецепт'):
        return 'recipe'
    if it.get('icon', '').startswith('inv_potion') and re.search(r'ед\. (здоровья|маны)', use) and 'встать с места' not in use and 'встает с места' not in use:
        return 'potion'
    if 'встать с места' in use or 'встает с места' in use:
        return 'food'
    if re.match(r'(Повышение|Усиление)', use) or it['name'].startswith(('Свиток', 'Охранный свиток', 'Эликсир')):
        return 'buff'
    return 'misc'


def consumable(iid, it, kind):
    """What the item does in a consumable slot of the hero, or None: such an item stays a thing of the bag."""
    text = ' '.join(e['text'] for e in it.get('effects', []) if e['kind'] == 'use')
    if kind == 'potion':
        out = {'type': 'potion'}
        out.update({{'здоровья': 'health', 'маны': 'mana'}[what]: [int(a), int(b)] for a, b, what in POTION_NUMBERS.findall(text)})
        if len(out) == 1:
            raise ValueError(f'potion {iid}: no numbers in «{text}»')
        return out
    if kind == 'food':
        fed = re.search(r'насыщается и его выносливость и дух повышаются на (\d+)', text)
        return {'type': 'buff', 'group': 'food', 'stats': {'sta': int(fed[1]), 'spi': int(fed[1])}} if fed else None
    if kind == 'buff' and it['name'].startswith(('Свиток', 'Охранный свиток')) or kind == 'buff' and 'эликсир' in it['name'].lower():
        amount = re.search(r'на (\d+) ед', text)
        stats = {k: int(amount[1]) for k, pattern in BUFF_STATS if amount and re.search(pattern, text)}
        if not stats:
            raise ValueError(f'scroll or elixir {iid}: no numbers in «{text}»')
        return {'type': 'buff', 'group': 'elixir' if 'эликсир' in it['name'].lower() else 'scroll:' + next(iter(stats)), 'stats': stats}
    for effect, pattern, fields in ITEM_USES:
        m = re.search(pattern, text)
        if m:
            cd = re.search(r'\((\d+) Мин Восстановление\)', text)
            out = {'type': 'use', 'effect': effect, **{f: int(v) for f, v in zip(fields, m.groups())}, 'cd': int(cd[1]) * 60}
            if iid in ITEM_CHARGES:
                out['charges'] = ITEM_CHARGES[iid]
            return out
    return None


def loot_item(iid, it):
    """Game record of a Classic reward item (gearItems in script-06/020)."""
    inv = it.get('invType')
    kind = loot_kind(it)
    slot = INV_SLOT.get(inv, inv) if kind == 'gear' else None
    d = {'id': iid, 'name': it['name'], 'englishName': it['englishName'], 'color': QUALITY_COLOR[it.get('quality', 1)], 'icon': it['icon'],
         'kind': kind, 'classic': True}
    if slot:
        d['slot'] = slot
        d['label'] = LOOT_SLOTS[slot]
        if inv in HAND:
            d['hand'] = HAND[inv]
    sub = it.get('subtype')
    if it.get('itemClass') == 'armor' and sub in ('cloth', 'leather', 'mail', 'plate'):
        d['armorType'] = sub
    if sub == 'shield':
        d['shield'] = True
        d['block'] = shield_block(iid)
    if it.get('itemClass') == 'weapon' and sub not in (None, 'misc', 'fishingpole'):
        d['weaponType'] = WEAPON_TYPE.get(sub, sub)
    if inv == 'twohand':
        d['twoHand'] = True
    for src, dst in (('armor', 'armorFlat'), ('stamina', 'stamina'), ('strength', 'strength'), ('agility', 'agility'), ('intellect', 'intellect'),
                     ('spirit', 'spirit'), ('resist', 'resist'), ('dmg', 'dmg'), ('speed', 'speed'), ('requiredLevel', 'requiredLevel'),
                     ('effects', 'effects'), ('flavor', 'flavor'), ('stack', 'stack'), ('classes', 'classes')):
        if it.get(src) not in (None, 0, '', [], {}):
            d[dst] = it[src]
    if slot:
        d.pop('effects', None)
        d.update(item_bonuses(iid, it.get('effects', []), d['name']))  # resistances, bonus, procs of 1.12 and which of the texts work
    use = consumable(iid, it, kind)
    if use:
        d['consumable'] = use
    if kind != 'gear' and craft_item(iid, it):
        d['craft'] = True  # no professions yet: junk for the merchant (junkItems in script-06/020)
    d['price'] = it.get('sellPrice', 0)
    return d


def loot(game, zones_loot, rewards, dungeon):
    """quests[k].loot and the item table; cut and dropped entries for the report. Owner corrections (src/quests/loot.json):
    quests: {"<key>": {"choice": [ids], "fixed": [[id, n]]}} replaces a quest's rewards; items: {"<id>": {field: value}} patches an item."""
    errors, per_quest, items, cut, coins = [], {}, {}, [], {}
    if set(zones_loot) - LOOT_FIELDS:
        errors.append(f'loot.json: unknown fields {sorted(set(zones_loot) - LOOT_FIELDS)}')
    source = rewards['items']
    for k, g in sorted(game.items()):
        r = zones_loot.get('quests', {}).get(k) or rewards['quests'].get(str(g.get('classic')), {})
        choice, fixed = [], []
        for iid in r.get('choice', []):
            choice.append(iid)
        for iid, n in r.get('fixed', []):
            fixed.append([iid, n])
        keep = lambda iid: loot_kind(source[str(iid)]) not in LOOT_CUT
        for iid in [i for i in choice] + [i for i, _ in fixed]:
            if str(iid) not in source:
                errors.append(f'{k}: reward item {iid} is not in src/quests/classic/rewards.json')
        if any(str(i) not in source for i in choice + [i for i, _ in fixed]):
            continue
        for iid in [i for i in choice if not keep(i)] + [i for i, _ in fixed if not keep(i)]:
            cut.append((k, iid, LOOT_CUT[loot_kind(source[str(iid)])]))
        price = lambda iid: source[str(iid)].get('sellPrice', 0) if loot_kind(source[str(iid)]) == 'bag' else 0
        paid = sum(price(i) * n for i, n in fixed)
        if choice and not any(map(keep, choice)):  # a choice of bags only; next to other things the player takes one of those
            paid += max(map(price, choice))
        if paid:
            coins[k] = paid
        choice = [i for i in choice if keep(i)]
        fixed = [f for f in fixed if keep(f[0])]
        if len(choice) == 1:
            fixed.insert(0, [choice.pop(), 1])
        if choice or fixed:
            per_quest[k] = {'choice': choice, 'fixed': fixed}
            for iid in choice + [i for i, _ in fixed]:
                items[iid] = loot_item(iid, source[str(iid)])
    for iid, it in dungeon.items():
        items.setdefault(iid, loot_item(iid, it))
    for iid, patch in zones_loot.get('items', {}).items():
        if int(iid) in items:
            items[int(iid)].update(patch)
    food = json.loads(VENDOR_FOOD.read_text(encoding='utf-8'))
    for kind in ('food', 'water'):
        for iid, buy in food[kind].items():
            if int(iid) in items and items[int(iid)]['kind'] == 'food':
                items[int(iid)]['buy'] = buy
            else:
                errors.append(f'{VENDOR_FOOD.name}: {iid} is not a food item of the game')
    for iid, d in items.items():
        # what it restores: a rest in a dungeon takes food and water; food that leaves a buff is kept for the buff (STAT-01 decisions 17, 18)
        if d['kind'] == 'food' and not any(re.search(r'сыт|вынослив|дух', e['text'], re.I) for e in d['effects']):
            d['restores'] = 'mana' if any('ед. маны' in e['text'] for e in d['effects']) else 'health'
            # [amount, seconds] of one piece, from its Classic text: meals after a battle (src/core/recovery.js)
            m = next((m for m in (re.search(r'([\d.]+) ед\. \S+ за (\d+) сек', e['text']) for e in d['effects']) if m), None)
            if m:
                d['meal'] = [float(m.group(1)), int(m.group(2))]
            else:
                errors.append(f'item {iid} {d["name"]}: no amount and seconds in its text')
        if not (ROOT / 'src/assets/icons' / (d['icon'] + '.jpg')).is_file():
            errors.append(f'item {iid} {d["name"]}: icon {d["icon"]} is not vendored (python3 scripts/icon_assets.py --fetch {d["icon"]})')
        if d['kind'] == 'gear' and not d.get('slot'):
            errors.append(f'item {iid} {d["name"]}: gear without a slot')
    return errors, per_quest, items, cut, coins


def bag_prices(rewards):
    """Sell price of every bag the game ever gave (quests, enemies): an old save gets it for the bags it holds (script-06/020 sellOldBags)."""
    from build_world_loot import load as world_loot  # that module reads this one
    return {int(i): it.get('sellPrice', 0) for source in (world_loot()['items'], rewards['items']) for i, it in source.items() if loot_kind(it) == 'bag'}


def dungeon_items():
    """Items the dungeon bosses drop (LOOT-03): ids of the tables in src/generated/dungeon-loot.json, records of scripts/build_dungeon_loot.py."""
    source = json.loads(DUNGEON_ITEMS.read_text(encoding='utf-8'))['items']
    ids = set()

    def walk(table):
        ids.update(r[0] for rows in [table.get('rows', []), *table.get('groups', [])] for r in rows)
        for ref in table.get('refs', []):
            if isinstance(ref[2], dict):  # a named table is one of world-loot.json: world_items()
                walk(ref[2])
    for bosses in json.loads(DUNGEON_LOOT.read_text(encoding='utf-8')).values():
        for boss in bosses:
            walk(boss['loot'])
    return {i: source[str(i)] for i in sorted(ids)}


def world_items():
    """Items the ordinary enemies drop (LOOT-05), records of scripts/build_world_loot.py."""
    from build_world_loot import world_items as items  # that module reads this one
    return items()


def rare_items():
    """Items of the rare enemies (scripts/build_rare_enemies.py, made of the database)."""
    from build_rare_enemies import rare_items as items  # that module reads this one
    return items()


def vendor_items():
    """Weapons and armour of the shop (LOOT-04), records of scripts/build_vendor_goods.py."""
    from build_vendor_goods import vendor_items as items  # that module reads this one
    return items()


def auction_items():
    """Items the auction is to sell (scripts/build_auction_items.py, made of the database); nothing sells or drops them yet."""
    from build_auction_items import auction_items as items  # that module reads this one
    return items()


def loot_report(game, classic, rewards, per_quest, items, cut):
    used = {i for r in per_quest.values() for i in r['choice'] + [f[0] for f in r['fixed']]}
    items = {i: d for i, d in items.items() if i in used}  # quest rewards only: the dungeon loot is in docs/loot/deadmines.md
    lines = ['# Квестовая машина: награды (LOOT-01)', '',
             'Сгенерировано `scripts/build_quest_data.py --report` из снимка `src/quests/classic/rewards.json` (вики + Wowhead Classic) и правок `src/quests/loot.json`. Не править руками.', '',
             f'Квестов с наградой: {len(per_quest)}; предметов: {len(items)}.', '',
             '## Награды по квестам', '', '| Ключ | Квест Classic | На выбор | Сразу |', '|---|---|---|---|']
    name = lambda i: items[i]['name'] if i in items else str(i)
    for k in sorted(per_quest, key=lambda k: (game[k]['zone'], k)):
        c = classic.get(game[k].get('classic'), {})
        r = per_quest[k]
        lines.append(f'| `{k}` | {c.get("title", "—")} ({game[k].get("classic")}) | {", ".join(name(i) for i in r["choice"]) or "—"} | '
                     + (', '.join(name(i) + (f' ×{n}' if n > 1 else '') for i, n in r['fixed']) or '—') + ' |')
    lines += ['', '## Вырезано по решениям владельца', '', '| Ключ | Предмет | Почему |', '|---|---|---|']
    for k, iid, why in cut:
        lines.append(f'| `{k}` | {rewards["items"][str(iid)]["name"]} ({iid}) | {why} |')
    kinds = {}
    for d in items.values():
        kinds[d['kind']] = kinds.get(d['kind'], 0) + 1
    lines += ['', 'Виды предметов: ' + ', '.join(f'{k} {n}' for k, n in sorted(kinds.items())) + '.', '']
    (REPORT / 'loot.md').write_text('\n'.join(lines), encoding='utf-8')


def report(zones, game, classic):
    REPORT.mkdir(parents=True, exist_ok=True)
    numbers = classic_numbers()
    for z in ZONES:
        rows = sorted((g for g in game.values() if g['zone'] == z), key=lambda g: (classic.get(g.get('classic'), {}).get('level') or 0, g['k']))
        lines = [f'# Квестовая машина: {z}', '', 'Сгенерировано `scripts/build_quest_data.py --report` из `src/quests/zones/' + z + '.json` и снимка Classic `src/quests/classic/' + z + '.json`. Не править руками.', '',
                 '## Квесты в игре', '', '| Ключ | Classic | Ур. Classic | Треб. ур. у нас | Нужны | Опыт |', '|---|---|---|---|---|---|']
        for g in rows:
            c = classic.get(g.get('classic'), {})
            own = numbers.get(str(g.get('classic')), {})
            xp = own.get('—')
            lines.append(f'| `{g["k"]}`{" (возвращён)" if g.get("restore") else ""} | {c.get("title", "—")} | {own.get("level", "—")} | {g["minLevel"] or "—"} | {", ".join(g["need"]) or "—"} | {xp} |')
        counts = {}
        lines += ['', '## Квесты Classic зоны и решения', '', '| Classic | Ур. | Решение | Ключ | Почему |', '|---|---|---|---|---|']
        for c in sorted(zones[z]['classic'], key=lambda c: (c.get('level') or 0, c['title'])):
            counts[c['status']] = counts.get(c['status'], 0) + 1
            lines.append(f'| {c["title"]} ({c["id"]}) | {c.get("level") or "—"} | {STATUS[c["status"]]} | {("`" + c["key"] + "`") if c.get("key") else "—"} | {c.get("why", "")} |')
        lines += ['', 'Итого: ' + ', '.join(f'{STATUS[s]} {n}' for s, n in sorted(counts.items())) + '.', '']
        (REPORT / (z + '.md')).write_text('\n'.join(lines), encoding='utf-8')


def main(argv):
    zones, snaps = load()
    errors, game, classic = check(zones, snaps)
    if errors:
        raise SystemExit('Quest machine checks failed:\n' + '\n'.join(errors))
    enemies = {}
    for z in ZONES:
        for k, e in zones[z]['enemies'].items():
            if k in enemies:
                raise SystemExit(f'Quest machine checks failed:\n{z}: enemy {k} defined twice')
            enemies[k] = e
    places, roads = {}, []
    for z in ZONES:
        for k, p in zones[z]['places'].items():
            if k in places:
                raise SystemExit(f'Quest machine checks failed:\n{z}: place {k} defined twice')
            places[k] = p
        roads += zones[z]['roads']
    places = explore_levels(places)
    for r in roads:
        if r[0] not in places or r[1] not in places:
            raise SystemExit(f'Quest machine checks failed:\nroad {r}: both ends must be places')
    boxes, links = world_links(zones, places)
    regions = json.loads(REGIONS.read_text(encoding='utf-8'))
    world = [dict(zones[z]['map'], box=boxes[zones[z]['map']['key']], land=continent_of(regions, z)) for z in ZONES]
    lost = [f'{k}: place {g["quest"].get(f)} ({f})' for k, g in game.items() for f in ('t', 'd', 'e') if g['quest'].get(f) and g['quest'][f] not in places]
    if lost:
        raise SystemExit('Quest machine checks failed: quest places that are no place of any zone:\n' + '\n'.join(lost))
    rewards = json.loads((ROOT / 'src/quests/classic/rewards.json').read_text(encoding='utf-8'))
    loot_path = ROOT / 'src/quests/loot.json'
    zones_loot = json.loads(loot_path.read_text(encoding='utf-8')) if loot_path.exists() else {}
    loot_errors, per_quest, items, cut, coins = loot(game, zones_loot, rewards, {**rare_items(), **auction_items(), **vendor_items(), **world_items(), **dungeon_items()})
    if loot_errors:
        raise SystemExit('Quest machine checks failed:\n' + '\n'.join(loot_errors))
    data, xp, fight_data = build(game, classic, enemies, places, roads, per_quest, items, world, links, coins, bag_prices(rewards))
    if '--check' in argv:
        if any(not out.exists() or out.read_text(encoding='utf-8') != text for out, text in ((OUT_DATA, data), (OUT_XP, xp), (OUT_FIGHTS, fight_data))):
            raise SystemExit('Quest data is out of date: run python3 scripts/build_quest_data.py')
        print('quest data up to date')
        return
    OUT_DATA.write_text(data, encoding='utf-8')
    OUT_XP.write_text(xp, encoding='utf-8')
    OUT_FIGHTS.write_text(fight_data, encoding='utf-8')
    if '--report' in argv:
        report(zones, game, classic)
        loot_report(game, classic, rewards, per_quest, items, cut)
    print('wrote', OUT_DATA.relative_to(ROOT), len(game), 'quests;', OUT_XP.relative_to(ROOT), len(json.loads(xp)), 'XP values')


if __name__ == '__main__':
    main(sys.argv[1:])
