"""Graveyards of the game's zones and the speed of a spirit as in Classic 1.12 (death outside a dungeon, src/core/spirit.js).

Snapshot scripts/data/classic-graveyards.json — the VMaNGOS database (dump and migrations of scripts/build_creature_spells.py):
  links    game_graveyard_zone: graveyard, ghost_zone (a zone or an area of it), faction; patch 1.12, both continents, for the Alliance
  facing   world_safe_locs_facing: where a spirit looks when it comes to the graveyard — at the Spirit Healer (patch 1.8)
  healers  creature 6491 Spirit Healer: x, y, where it looks, game map (0 the Eastern Kingdoms, 1 Kalimdor)
  speed    spell_template, effect «speed» (aura 31): 8326 Ghost, 20584 the wisp of a night elf; the greater of the two works (Unit.cpp)
The points themselves are the client table WorldSafeLocs, which is not in the database (wago.tools was closed, 2026-12-26). So the point here is
the Spirit Healer of the graveyard, a few steps from it. HEALER says which one, and the build checks it: the two look at each other. When the table is
at hand, put its rows into "points" of the snapshot (id -> [x, y, game map]): they come before the healer.

Output: src/generated/graveyards.json
  speed   {race or all: per cent}      yards  {id: {z: zone, x, y: per cent of its map}}
  zones   {zone: [ids]}                places {place: [ids]} — places of an area with a graveyard of its own (the server asks the area first)
A new zone needs only the snapshot again and its graveyards in HEALER; without them the build stops.

  python3 scripts/build_graveyards.py [--check] [--db SOCKET]
"""
import argparse
import json
import math
import time
from pathlib import Path

import build_quest_data
from build_classic_battle_sounds import AREA
from build_creature_spells import VMANGOS_CORE, VMANGOS_DUMP, sql

ROOT = Path(__file__).resolve().parents[1]
SNAPSHOT = ROOT / 'scripts/data/classic-graveyards.json'
REGIONS = ROOT / 'scripts/data/classic-map-regions.json'
OUT = ROOT / 'src/generated/graveyards.json'
# Graveyard (WorldSafeLocs) -> guid of its Spirit Healer
HEALER = {3: 40522, 4: 40524, 6: 40533, 7: 40536, 8: 40593, 99: 40537, 100: 87046, 101: 87045, 103: 40529, 104: 40525, 105: 87047, 106: 79628, 109: 40519, 149: 40538, 389: 40520, 429: 40550,
          90: 87049, 91: 87048, 93: 87050, 489: 40535, 852: 87044, 854: 17650, 911: 12783, 35: 40585, 469: 40582, 633: 40587, 36: 17649, 108: 40523}
# Raven Hill: named so in sql/migrations/20220705212140_world.sql; Badlands NE: 9 yards from the healer in WorldSafeLocs of client 1.13.2 (wago.tools), who looks 45 degrees aside
NO_FACING = {8, 911}
FACE = 0.5  # radians: how far from «at each other» the two may look
# Areas of places without the field area (their level is 0 or the area is another place's): AreaTable ids, as in game_graveyard_zone
PLACE_AREA = {'valley': 9, 'abbey': 24, 'echo': 34, 'nvine': 59, 'dun_anvilmar': 77,
              'dun_coldridge': 132, 'dun_valleywest': 132, 'dun_grelin': 132, 'dun_wolves': 132, 'dun_trollcave': 132,
              'td_aldrassil': 256, 'td_webwood': 257, **dict.fromkeys(('td_southglen', 'td_northglen', 'td_dryad', 'td_grellhills', 'td_glenwell', 'td_glenpass'), 188)}
SPEED = {'8326': 'all', '20584': 'nelf'}


def snapshot(socket):
    links = [[int(v) for v in r] for r in sql(socket, 'select g.id, g.ghost_zone, g.faction from game_graveyard_zone g join area_template a on a.entry = g.ghost_zone '
                                              'where a.map_id in (0, 1) and g.faction in (0, 469) and g.patch_min <= 10 and g.patch_max >= 10 order by g.ghost_zone, g.id')]
    ids = ','.join(sorted({str(l[0]) for l in links}))
    facing = {i: float(o) for i, o in sql(socket, f'select id, orientation from world_safe_locs_facing where id in ({ids}) order by id')}
    healers = {g: [float(x), float(y), float(o), int(m)] for g, x, y, o, m in sql(socket, 'select guid, position_x, position_y, orientation, map from creature where id = 6491 and map in (0, 1) and patch_max >= 10 order by guid')}
    speed = {e: int(b) for e, b in sql(socket, f'select entry, effectBasePoints1 + effectBaseDice1 from spell_template where entry in ({",".join(SPEED)}) and effectApplyAuraName1 = 31 '
                                       'union select entry, effectBasePoints2 + 1 from spell_template where entry in (8326) and effectApplyAuraName2 = 31')}
    source = {'dump': VMANGOS_DUMP, 'core': VMANGOS_CORE, 'tables': 'game_graveyard_zone, world_safe_locs_facing, creature 6491, spell_template', 'retrieved': time.strftime('%Y-%m-%d')}
    rows = ['"source": ' + json.dumps(source), '"links": ' + json.dumps(links), '"facing": ' + json.dumps(facing),
            '"healers": {\n  ' + ',\n  '.join(f'"{g}": {json.dumps(v)}' for g, v in healers.items()) + '\n }', '"points": {}', '"speed": ' + json.dumps(speed)]
    SNAPSHOT.write_text('{\n ' + ',\n '.join(rows) + '\n}\n', encoding='utf-8')
    print(SNAPSHOT.name, len(links), 'links,', len(healers), 'healers')


def build():
    data = json.loads(SNAPSHOT.read_text(encoding='utf-8'))
    classic = json.loads(REGIONS.read_text(encoding='utf-8'))
    regions = classic['regions']
    zones, _ = build_quest_data.load()
    region = {z['map']['key']: regions[name] for name, z in zones.items()}
    maps = {z['map']['key']: build_quest_data.game_map(classic, name) for name, z in zones.items()}
    places = {k: dict(p, z=z['map']['key']) for z in zones.values() for k, p in z['places'].items()}
    errors = []

    def point(i):
        if str(i) in data['points']:
            return data['points'][str(i)]
        x, y, look, land = data['healers'][str(HEALER[i])]
        if i not in NO_FACING and abs(math.remainder(data['facing'][str(i)] + math.pi - look, 2 * math.pi)) > FACE:
            errors.append(f'graveyard {i}: healer {HEALER[i]} does not face it')
        return [x, y, land]

    def on_map(z, p):
        n0, w0, n1, w1 = region[z]
        return round((w1 - p[1]) / (w1 - w0) * 100, 1), round((n1 - p[0]) / (n1 - n0) * 100, 1)

    def inside(z, p):
        return maps[z] == p[2] and all(0 <= v <= 100 for v in on_map(z, p))

    def ids_of(area):
        return [i for i, ghost, _ in data['links'] if ghost == area]

    yards, out = {}, {'zones': {}, 'places': {}}

    def add(kind, key, ids, home):
        for i in ids:
            if i not in HEALER and str(i) not in data['points']:
                errors.append(f'{key}: graveyard {i} has no point (HEALER)')
                return
            p = point(i)
            at = [home] if inside(home, p) else [z for z in region if inside(z, p)]
            if len(at) != 1:
                errors.append(f'{key}: graveyard {i} lies on the maps {at}')
                return
            x, y = on_map(at[0], p)
            yards[i] = {'z': at[0], 'x': x, 'y': y}
        if len(ids) > 1 and any(yards[i]['z'] != home for i in ids):
            errors.append(f'{key}: several graveyards and not all in {home}')  # the nearest is chosen on one map
        out[kind][key] = ids

    for z in region:
        ids = ids_of(AREA[z])
        if not ids:
            errors.append(f'{z}: no graveyard')
        add('zones', z, ids, z)
    for k, p in places.items():
        ids = ids_of(PLACE_AREA.get(k, p.get('area')))
        if ids:
            add('places', k, ids, p['z'])
    errors += [f'PLACE_AREA: no place {k}' for k in PLACE_AREA if k not in places]
    errors += [f'PLACE_AREA: {k} has no graveyard of its own' for k in PLACE_AREA if k in places and k not in out['places']]
    if errors:
        raise SystemExit('Graveyards:\n' + '\n'.join(sorted(set(errors))))
    speed = {SPEED[e]: v for e, v in data['speed'].items()}
    return json.dumps({'speed': speed, 'yards': {str(i): yards[i] for i in sorted(yards)}, **out}, ensure_ascii=False, separators=(',', ':'))


def main():
    parser = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    parser.add_argument('--check', action='store_true', help='fail if the committed output differs from a fresh build')
    parser.add_argument('--db', metavar='SOCKET', help='take the snapshot from the VMaNGOS database again')
    args = parser.parse_args()
    if args.db:
        snapshot(args.db)
    text = build()
    if args.check:
        if not OUT.exists() or OUT.read_text(encoding='utf-8') != text:
            raise SystemExit(f'{OUT.relative_to(ROOT)} differs from a fresh build: run python3 scripts/build_graveyards.py')
    else:
        OUT.write_text(text, encoding='utf-8')
    print(f'{OUT.relative_to(ROOT)}: {len(json.loads(text)["yards"])} graveyards')


if __name__ == '__main__':
    main()
