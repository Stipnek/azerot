"""Rare enemies of the game's zones as in Classic 1.12 (creature_template.rank 4 «rare» and 2 «rare elite»): who, where, how often, what they do and drop.

Writes src/generated/rare-enemies.json (one line, inlined into the engine by scripts/core_sources.py; script-05/055-rare-enemies.js):
  rares      enemy key -> {zone, look, elite?, spots: [[x %, y %] of the zone map], respawn: [min, max] seconds}
  minions    enemies the rare ones summon: enemy key -> {look}; no place, no loot; their body and skills are in creatures and skills
  weapons    what it holds, as in scripts/data/classic-creature-weapons.json (battle sounds, core_sources.py)
  creatures  the record of src/generated/classic-creatures.json (body: vmangos)
  skills     {enemies, spells} as in src/generated/classic-creature-spells.json; only the spells that file lacks
  loot       {creatures, shared, coins} as in src/generated/world-loot.json; only the shared tables that file lacks
Which creature is which enemy: scripts/data/classic-rare-enemies.json (by hand). A rare creature on the map of a zone that is neither there nor
in its list «left» stops the build. The items go to quest-data.json (scripts/build_quest_data.py, run it after this one).

Snapshot scripts/data/vmangos-rare-enemies.json: the VMaNGOS database (dump, migrations and rules of scripts/build_creature_spells.py; how to load it:
docs/source-map.md «Умения врагов»). Two things are not in that database:
  spells  cast time, duration, range and radius (spell_template holds only the row numbers) and the Russian name: the tables of the Classic Era client
          in DIR (which and how to get them: scripts/build_creature_spells.py, --spell-csv); the icon: the Wowhead Classic tooltip;
  items   those the game lacked are made of item_template and locales_item; the text of an effect comes from an item with the same spell. Compared so with
          the 2783 items the game has: the numbers are the same, 102 names differ (an older translation).
What is left out is printed with the reason (docs/evidence/rare-enemies-2026-12-26/README.md).

  python3 scripts/build_rare_enemies.py [--check] [--db SOCKET --spell-csv DIR]
"""
from pathlib import Path
import argparse
import json
import time

import build_creature_spells as ai
import build_dungeon_loot as boss
import build_quest_data
import build_world_loot as world
from build_classic_data import CREATURE_TYPES, MECHANICS, RANKS, SCHOOLS, body_rows, number, vmangos_body
from build_creature_spells import VMANGOS_CORE, VMANGOS_DUMP, sql
from loot_extract import ARMOR, WEAPON

ROOT = Path(__file__).resolve().parents[1]
MAPPING = ROOT / 'scripts/data/classic-rare-enemies.json'
SNAPSHOT = ROOT / 'scripts/data/vmangos-rare-enemies.json'
OUT = ROOT / 'src/generated/rare-enemies.json'
REGIONS = ROOT / 'scripts/data/classic-map-regions.json'
RARE_RANKS = (2, 4)
PATCH = boss.PATCH
NEWEST = '(select max(patch) from {0} x where x.entry = {1}.entry and x.patch <= %d)' % PATCH
UNKNOWN_ICON = 'inv_misc_questionmark'  # what the game itself shows for a missing icon
# creature_template columns -> resistances of the record (build_classic_data.RESISTANCES)
RESIST = {'holy_res': 'holy', 'fire_res': 'fire', 'nature_res': 'nature', 'frost_res': 'frost', 'shadow_res': 'shadow', 'arcane_res': 'arcane'}
# item_template.inventory_type (ItemPrototype.h) -> invType of scripts/loot_extract.py
INVENTORY = {1: 'head', 2: 'neck', 3: 'shoulder', 4: 'shirt', 5: 'chest', 6: 'waist', 7: 'legs', 8: 'feet', 9: 'wrist', 10: 'hands', 11: 'finger', 12: 'trinket', 13: 'onehand',
             14: 'shield', 15: 'ranged', 16: 'back', 17: 'twohand', 18: 'bag', 19: 'tabard', 20: 'chest', 21: 'mainhand', 22: 'offhand', 23: 'offhand', 25: 'thrown', 26: 'ranged'}
CLOAK = 16  # its tooltip names no kind of armour
ITEM_CLASS = {2: 'weapon', 4: 'armor'}
BIND = {1: 'pickup', 2: 'equip'}
TRIGGER = {0: 'use', 1: 'equip', 2: 'hit'}  # item_template.spelltrigger
# item_template.allowable_class, bit = class id - 1, in the words of the tooltip
CLASS_BIT = {'Воин': 0, 'Паладин': 1, 'Охотник': 2, 'Разбойник': 3, 'Жрец': 4, 'Шаман': 6, 'Маг': 7, 'Чернокнижник': 8, 'Друид': 10}


def load(path):
    return json.loads(path.read_text(encoding='utf-8'))


def rares(mapping):
    """(enemy key, its row, zone) of every rare enemy."""
    return [(k, row, zone) for zone, z in mapping['zones'].items() for k, row in z['enemies'].items()]


def minions(mapping):
    """(enemy key, its row) of every creature a rare enemy summons."""
    return list(mapping['minions'].items())


def map_point(region, x, y):
    """World position -> per cent of the zone map (classic-map-regions.json: north min, west min, north max, west max)."""
    return [round((region[3] - y) / (region[3] - region[1]) * 100, 1), round((region[2] - x) / (region[2] - region[0]) * 100, 1)]


# ---- snapshot (--db) ----

def known_items():
    """Items the game's snapshots hold already, as those snapshots show them."""
    out = dict(load(ROOT / 'src/quests/classic/rewards.json')['items'])
    for f in ('classic-vendor-goods', 'classic-dungeon-loot', 'classic-world-loot'):
        out.update(load(ROOT / f'scripts/data/{f}.json')['items'])
    return out


def item_records(socket, ids, known):
    """Items made of the database (the module's description): records of loot_extract.parse_tooltip; effects without a text are listed under «untold»."""
    spells = [f'spellid_{i}, spelltrigger_{i}' for i in range(1, 6)]
    said = {}  # (spell, trigger) -> its Russian text on an item the game has
    for r in sql(socket, f'select entry, {", ".join(spells)} from item_template i where entry in ({",".join(known)}) and patch = {NEWEST.format("item_template", "i")}'):
        own = [(int(s), TRIGGER.get(int(t))) for s, t in zip(r[1::2], r[2::2]) if int(s)]
        for kind in TRIGGER.values():
            cast, told = [o for o in own if o[1] == kind], [e['text'] for e in known[r[0]].get('effects', []) if e['kind'] == kind]
            if len(cast) == len(told):
                said.update(zip(cast, told))
    stats = ', '.join(f'stat_type{i}, stat_value{i}' for i in range(1, 11))
    resist = ', '.join(RESIST)
    out = {}
    for r in sql(socket, f'select i.entry, i.name, l.name_loc8, l.description_loc8, i.class, i.subclass, i.inventory_type, i.quality, i.bonding, i.armor, i.delay, i.dmg_min1, i.dmg_max1, '
                         f'i.required_level, i.sell_price, i.stackable, i.random_property, i.start_quest, d.icon, {resist}, {", ".join(spells)}, {stats}, i.allowable_class from item_template i '
                         f'left join locales_item l on l.entry = i.entry left join item_display_info d on d.id = i.display_id '
                         f'where i.entry in ({",".join(map(str, ids))}) and i.patch = {NEWEST.format("item_template", "i")} order by i.entry'):
        iid, name, ru, flavor, icon = r[0], r[1], r[2], r[3], (r[18] or '').lower()
        cls, sub, inv, quality, bind, armor = map(int, r[4:10])
        weapon, typed = float(r[12]) > 0, inv and inv != CLOAK
        d = {'name': ru, 'quality': quality, 'icon': icon, 'invType': INVENTORY.get(inv), 'itemClass': ITEM_CLASS.get(cls) if typed else None,
             'subtype': {2: WEAPON, 4: ARMOR}.get(cls, {}).get(sub) if typed else None, 'armor': armor, 'dmg': [int(float(r[11])), int(float(r[12]))] if weapon else 0,
             'speed': int(r[10]) / 1000 if weapon else 0, 'requiredLevel': int(r[13]) if int(r[13]) > 1 else 0, 'bind': BIND.get(bind),
             'stack': int(r[15]) if int(r[15]) > 1 else 0, 'sellPrice': int(r[14]), 'flavor': flavor}
        for kind, value in zip(r[35::2], r[36::2]):
            if int(kind) in boss.STAT_TYPES and int(value):
                d[boss.STAT_TYPES[int(kind)]] = int(value)
        d['resist'] = {school: int(v) for school, v in zip(RESIST.values(), r[19:25]) if int(v)}
        allowed = [name for name, bit in CLASS_BIT.items() if int(r[-1]) >> bit & 1]
        if len(allowed) < len(CLASS_BIT):
            d['classes'] = allowed
        own = [(int(s), TRIGGER.get(int(t))) for s, t in zip(r[25:35:2], r[26:35:2]) if int(s)]
        d['effects'] = [{'kind': o[1], 'text': said[o]} for o in own if o in said]
        d = {k: v for k, v in d.items() if v or k == 'quality'}
        untold = [f'{kind} {sid}' for sid, kind in own if (sid, kind) not in said]
        server = {'quality': quality, 'class': cls, 'randomProperty': int(r[16]), 'startQuest': int(r[17])}
        out[iid] = dict(d, englishName=name, server={k: v for k, v in server.items() if v or k in ('quality', 'class')}, **({'untold': untold} if untold else {}))
        if not ru:
            raise SystemExit(f'item {iid} {name}: no Russian name in locales_item')
    return out


def new_spells(socket, folder, wanted):
    """Snapshots of the spells the game lacks, with those they trigger, and their icons."""
    snap, tables = load(ai.SNAPSHOT)['spells'], ai.read_tables(folder)
    out, icons, todo = {}, {}, [s for s in wanted if str(s) not in snap]
    while todo:
        sid = todo.pop(0)
        if str(sid) in out:
            continue
        out[str(sid)] = d = ai.snapshot_spell(tables, socket, sid)
        if not d['nameRu']:
            raise SystemExit(f'spell {sid} {d["name"]}: no Russian name in the client')
        icons[str(sid)] = ai.wowhead_icon(sid)
        todo += [x for x in ai.spell_ids_of([{'spell': sid}], {**snap, **out}) if str(x) not in snap]
    out = dict(sorted(out.items(), key=lambda kv: int(kv[0])))
    return out, dict(sorted(icons.items(), key=lambda kv: int(kv[0])))


def weapons(socket, entries):
    """What a creature holds, as scripts/data/classic-creature-weapons.json: entry -> {main, off, ranged}; the first of its sets the server may pick."""
    from build_creature_weapons import held
    out = {}
    rows = sql(socket, f'select c.entry, q.item1, q.item2, q.item3 from creature_template c join creature_equip_template q on q.entry = c.equipment_id where c.entry in ({",".join(map(str, entries))}) '
                       f'and c.patch = {NEWEST.format("creature_template", "c")} and q.probability > 0 and q.patch_min <= {PATCH} and q.patch_max >= {PATCH} order by c.entry, q.item1')
    ids = {i for r in rows for i in r[1:] if i != '0'}
    items = {e: {'class': c, 'subclass': s} for e, c, s in sql(socket, f'select entry, class, subclass from item_template where entry in ({",".join(sorted(ids))}) order by patch')}
    for r in rows:
        hands = {hand: held(items.get(i)) for hand, i in zip(('main', 'off', 'ranged'), r[1:])}
        out.setdefault(r[0], {k: v for k, v in hands.items() if v})
    return {k: v for k, v in out.items() if v}


def export(socket, folder, mapping):
    classic = load(REGIONS)
    entry_of = {row['entry']: k for k, row, _ in rares(mapping)}
    called = [row['entry'] for _, row in minions(mapping)]
    left = {int(e) for group in mapping['left'].values() for e in group}
    boxes = ' or '.join('(s.map = {} and s.position_x between {} and {} and s.position_y between {} and {})'.format(build_quest_data.game_map(classic, z), b[0], b[2], b[1], b[3]) for z, b in ((z['region'], classic['regions'][z['region']]) for z in mapping['zones'].values()))
    spawns = {}
    for e, guid, x, y, low, high in sql(socket, f'select t.entry, s.guid, s.position_x, s.position_y, s.spawntimesecsmin, s.spawntimesecsmax from creature s join creature_template t on t.entry in (s.id, s.id2, s.id3, s.id4, s.id5) '
                                                f'where s.patch_min <= {PATCH} and s.patch_max >= {PATCH} and t.`rank` in {RARE_RANKS} and t.patch = {NEWEST.format("creature_template", "t")} and ({boxes}) order by t.entry, s.guid'):
        if int(e) in entry_of:
            spawns.setdefault(e, []).append([int(guid), round(float(x), 2), round(float(y), 2), int(low), int(high)])
        elif int(e) not in left:
            raise SystemExit(f'creature {e} is rare and stands on the map of a zone: add it to {MAPPING.relative_to(ROOT)}')
    entries = sorted(entry_of)
    everyone = sorted(entries + called)
    cols = ['name', '`rank`', 'type', 'xp_multiplier', 'health_multiplier', 'mana_multiplier', 'damage_school', 'mechanic_immune_mask', 'school_immune_mask', *RESIST]
    creatures = {}
    for r in sql(socket, f'select c.entry, l.name_loc8, {", ".join("c." + c for c in cols)} from creature_template c left join locales_creature l on l.entry = c.entry '
                         f'where c.entry in ({",".join(map(str, everyone))}) and c.patch = {NEWEST.format("creature_template", "c")} order by c.entry'):
        creatures[r[0]] = dict(nameRu=r[1], **{c.strip('`'): v if c == 'name' else number(v) for c, v in zip(cols, r[2:])})
    behaviour = ai.creatures_ai(socket, everyone)
    for e, auras in sql(socket, f'select c.entry, c.auras from creature_template c where c.entry in ({",".join(map(str, called))}) and c.patch = {NEWEST.format("creature_template", "c")}'):
        behaviour[e]['auras'] = [int(s) for s in (auras or '').split()]
    known = known_items()
    boss.item_records, keep = lambda s, cache, ids: ids, boss.item_records
    loot, tables, ids = boss.collect(socket, None, {str(e): e for e in entries}, map(int, load(world.SNAPSHOT)['references']))
    boss.item_records = keep
    casts = sorted({s for e, c in behaviour.items() for s in ai.creature_spell_ids(dict(c, scriptName=None)) + c.get('auras', [])})
    spells, icons = new_spells(socket, folder, casts)
    short = lambda rows: [[r[k] for k in ('item', 'chance', 'group', 'min', 'max', 'condition')] for r in rows]
    data = {'source': {'dump': VMANGOS_DUMP, 'core': VMANGOS_CORE, 'spells': ai.SPELL_TABLES + ' (SpellCastTimes, SpellDuration, SpellRange, SpellRadius, SpellName ruRU)', 'retrieved': time.strftime('%Y-%m-%d'), 'spawn': ['guid', 'x', 'y', 'respawn min, s', 'respawn max, s'], 'row': ['item', 'chance', 'group', 'min (< 0: reference)', 'max', 'condition']},
            'creatures': creatures, 'bodies': body_rows(socket, everyone), 'spawns': spawns, 'weapons': weapons(socket, everyone), 'behaviour': behaviour,
            'loot': {k: dict(c, rows=short(c['rows'])) for k, c in loot.items()}, 'references': {k: short(tables[k]) for k in sorted(tables)},
            'items': item_records(socket, [i for i in ids if str(i) not in known], known), 'spells': spells, 'icons': icons}
    lines = lambda d: '{\n' + ',\n'.join('  %s: %s' % (json.dumps(str(k)), json.dumps(v, ensure_ascii=False, separators=(',', ':'))) for k, v in d.items()) + '\n }'
    SNAPSHOT.write_text('{\n' + ',\n'.join(' %s: %s' % (json.dumps(k), lines(v)) for k, v in data.items()) + '\n}\n', encoding='utf-8')
    print(f'{SNAPSHOT.relative_to(ROOT)}: {len(creatures)} creatures, {sum(map(len, spawns.values()))} spawn points, {len(data["items"])} new items, {len(spells)} new spells')


# ---- build ----

def creature_records(mapping, snap):
    out = {}
    for key, row, rare in [(k, r, True) for k, r, _ in rares(mapping)] + [(k, r, False) for k, r in minions(mapping)]:
        c = snap['creatures'][str(row['entry'])]
        if c['name'] != row['name'] or (c['rank'] in RARE_RANKS) != rare or c['xp_multiplier'] != 1:
            raise SystemExit(f'{key}: creature {row["entry"]} is {c["name"]}, rank {c["rank"]}, experience x{c["xp_multiplier"]}')
        name = mapping['names'].get(str(row['entry']), [c['nameRu']])[0]
        record = {'entry': row['entry'], 'name': c['name'], 'nameRu': name, 'basis': 'rare' if rare else 'summon', 'rank': RANKS[c['rank']], 'type': CREATURE_TYPES[c['type']],
                  'powerMultiplier': c['mana_multiplier'], 'school': SCHOOLS[c['damage_school']]}
        vmangos_body(record, key, snap['bodies'])
        resist = {school: c[col] for col, school in RESIST.items() if c[col]}
        immune = [n for m, n in MECHANICS.items() if c['mechanic_immune_mask'] >> (m - 1) & 1]
        out[key] = dict(record, **({'resist': resist} if resist else {}), **({'mechanicImmune': immune} if immune else {}))
    return out


# Server scripts the EventAI events of the same creature stand for. Commander Felstrom: at 10% health he casts Felstrom Resurrection. The script casts it
# at once, the event with the 3 seconds the client gives the spell: the game plays the event, so he can be killed or stunned before the cast ends.
SCRIPT_AS_EVENTS = {771}


def own_skills(entry, c, left):
    """List and EventAI skills of a creature; an event the game cannot run is left out and told."""
    if c.get('scriptName') and entry not in SCRIPT_AS_EVENTS:
        left.append((entry, f'скрипт сервера {c["scriptName"]}'))
    skills, events, bad = ai.list_skills(c['list']), c['events'] if c['aiName'] == 'EventAI' else [], []
    for ev in events:
        try:
            ai.event_skills([ev], entry)
        except SystemExit as why:
            bad.append(ev['id'])
            left.append((entry, str(why)))
    ev, flee = ai.event_skills([e for e in events if e['id'] not in bad], entry)
    return skills + ev, flee


def unplayable(sid, spells, seen=()):
    """Why the game cannot play a spell (or one it triggers), or None."""
    try:
        ai.typed_effects(sid, spells[str(sid)], spells)
    except SystemExit as why:
        return f'{spells[str(sid)]["name"]}: {why}'
    except KeyError as lacks:
        return f'{spells[str(sid)]["name"]}: запускает заклинание {lacks}, которого нет'
    return next((w for x in ai.spell_ids_of([{'spell': sid}], spells)[1:] if x not in seen for w in [unplayable(x, spells, (*seen, sid))] if w), None)


def skills(mapping, snap, left):
    known = load(ai.OUT)['spells']
    spells = {**load(ai.SNAPSHOT)['spells'], **snap['spells']}
    icons = {**load(ai.ICONS)['icons'], **snap['icons']}
    enemies, used = {}, []
    ai.OWN_ENEMIES.update({row['entry']: key for key, row, *_ in rares(mapping) + minions(mapping)})
    for key, row, *_ in rares(mapping) + minions(mapping):
        c = snap['behaviour'][str(row['entry'])]
        own, flee = own_skills(row['entry'], c, left)
        own += [{'via': 'event', 'spell': s, 'event': 'spawn', 'chance': 100, 'eventFlags': [], 'target': 'self', 'flags': []} for s in c.get('auras', [])]  # creature_template.auras: it always bears them
        why = {s['spell']: unplayable(s['spell'], spells) for s in own if 'spell' in s}
        left += [(row['entry'], f'умение {sid} {w}') for sid, w in why.items() if w]
        own = [s for s in own if not why.get(s.get('spell')) and ai.plays(s, spells)]
        enemies[key] = dict({'entry': row['entry'], 'skills': own, 'flee': flee}, **{k: True for k in ('offhand', 'weapon') if c.get(k)})
        used += [{'spell': s['spell']} for s in own if 'spell' in s]
    icon = lambda sid: icons[str(sid)]
    ai.spell_icon, keep = icon, ai.spell_icon
    records = {str(sid): ai.spell_record(sid, spells) for sid in ai.spell_ids_of(used, spells) if str(sid) not in known}
    ai.spell_icon = keep
    return {'enemies': enemies, 'spells': records}


def tables(snap):
    """The world tables with the rows of the rare enemies: the snapshot as scripts/build_world_loot.py reads its own."""
    full = lambda rows: [dict(zip(('item', 'chance', 'group', 'min', 'max', 'condition'), r)) for r in rows]
    base = world.load()
    fresh = {k: dict(it, icon=it['icon'] if (ROOT / f'src/assets/icons/{it["icon"]}.jpg').exists() else UNKNOWN_ICON) for k, it in snap['items'].items()}
    items = {**{k: dict(it, server=it.get('server', {})) for k, it in known_items().items()}, **{k: boss.recipe(it) if it['server']['class'] == 9 else it for k, it in fresh.items()}, **base['items']}
    return {'items': items, 'references': {**base['references'], **{k: full(v) for k, v in snap['references'].items()}}}, {k: dict(c, rows=full(c['rows'])) for k, c in snap['loot'].items()}


def build(mapping, snap):
    regions = load(REGIONS)['regions']
    left = []
    out = {}
    for key, row, zone in rares(mapping):
        region = regions[mapping['zones'][zone]['region']]
        spawns = snap['spawns'].get(str(row['entry']), [])
        spots = sorted(map(list, {tuple(map_point(region, x, y)) for _, x, y, _, _ in spawns}))
        if not spots or any(not 0 <= v <= 100 for p in spots for v in p):
            raise SystemExit(f'{key}: not on the map of {zone}')
        respawn = max(s[3:] for s in spawns)  # Nefaru's second point is shared with an ordinary worgen and returns in minutes
        out[key] = dict({'zone': zone, 'look': row['look'], 'spots': spots, 'respawn': respawn}, **({'elite': True} if snap['creatures'][str(row['entry'])]['rank'] == 2 else {}))
        immune = snap['creatures'][str(row['entry'])]['school_immune_mask']
        if immune:
            out[key]['immune'] = [s for bit, s in ai.SCHOOLS.items() if immune & bit]
    loot_snap, loot = tables(snap)
    ready = load(world.OUT)['shared']
    shared = dict(ready)
    rows = {key: world.table(loot[str(row['entry'])]['rows'], loot_snap, shared) for key, row, _ in rares(mapping)}
    held = {key: snap['weapons'].get(str(row['entry'])) for key, row, *_ in rares(mapping) + minions(mapping)}
    data = {'rares': out, 'minions': {key: {'look': row['look']} for key, row in minions(mapping)}, 'weapons': {k: v for k, v in held.items() if v}, 'creatures': creature_records(mapping, snap), 'skills': skills(mapping, snap, left),
            'loot': {'creatures': {k: v for k, v in rows.items() if v}, 'shared': {k: v for k, v in sorted(shared.items()) if v and k not in ready},
                     'coins': {key: loot[str(row['entry'])]['gold'] for key, row, _ in rares(mapping) if loot[str(row['entry'])]['gold'][1]}}}
    return data, left


def rare_items():
    """Items of the rare enemies' tables for scripts/build_quest_data.py."""
    snap = tables(load(SNAPSHOT))[0]
    return {i: snap['items'][str(i)] for i in world.used(load(OUT)['loot'])}


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--check', action='store_true')
    p.add_argument('--db', metavar='SOCKET')
    p.add_argument('--spell-csv', metavar='DIR')
    a = p.parse_args()
    mapping = load(MAPPING)
    if a.db:
        if not a.spell_csv:
            raise SystemExit('--db needs --spell-csv DIR (the client tables of scripts/build_creature_spells.py)')
        export(a.db, a.spell_csv, mapping)
    snap = load(SNAPSHOT)
    data, left = build(mapping, snap)
    text = json.dumps(data, ensure_ascii=False, separators=(',', ':'))
    if a.check:
        if not OUT.exists() or OUT.read_text(encoding='utf-8') != text:
            raise SystemExit(f'{OUT.relative_to(ROOT)} is out of date: run python3 scripts/build_rare_enemies.py')
        print('rare enemies up to date')
        return
    OUT.write_text(text, encoding='utf-8')
    print(f'{OUT.relative_to(ROOT)}: {len(data["rares"])} enemies, {len(text.encode()) // 1024} KB, {len(world.used(data["loot"]))} items; left out:')
    names = {row['entry']: k for k, row, *_ in rares(mapping) + minions(mapping)}
    print(*sorted(f'  {names[e]}: {why}' for e, why in left), sep='\n')
    fresh = snap['items']
    print('effects without a text:', *[f'{i} {it["name"]} ({", ".join(it["untold"])})' for i, it in fresh.items() if it.get('untold')], sep='\n  ')
    print('icons not in the game:', *[f'{i} {it["name"]} ({it["icon"]})' for i, it in fresh.items() if not (ROOT / f'src/assets/icons/{it["icon"]}.jpg').exists()], sep='\n  ')


if __name__ == '__main__':
    main()
