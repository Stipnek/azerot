"""Flight points of the game as in Classic 1.12 (plan 2.3): who keeps the gryphons of a place, which flights lead where and what they cost.

Writes src/generated/flight-paths.json (one line, inlined into the engine by scripts/core_sources.py; script-05/056-flight-paths.js):
  points  place of a zone file -> {npc, at: [x %, y %] of the continent picture, home?: races that know it from the start}
  paths   [from, to, yards, copper], one row for every direct flight
Points and prices are by hand in scripts/data/classic-flight-paths.json (the sources are there): the server reads the flights from TaxiPath.dbc of
the client, the database has neither the flights nor their prices.

Snapshot scripts/data/vmangos-flight-paths.json: the VMaNGOS database (how to load it: docs/source-map.md, «Умения врагов»):
  nodes    taxi_nodes: name and place in the world (yards)
  masters  the flight master at the node: creature_template.npc_flags & 8, creature, locales_creature
  proven   taxi_path_transitions: two flights in a row name both by «A -> B -> C», so these direct flights exist: [TaxiPath id, from, to]
  through  the rows of that table that stay between the points of the game: [from, through, to]
Yards are straight lines between the nodes: the curve of a flight is TaxiPathNode.dbc (PathID, NodeIndex, LocX, LocY), which the database lacks too.

  python3 scripts/build_flight_paths.py [--check] [--db SOCKET]
"""
from pathlib import Path
import argparse
import json
import math

import build_quest_data
from build_creature_spells import VMANGOS_CORE, VMANGOS_DUMP, sql

ROOT = Path(__file__).resolve().parents[1]
MAPPING = ROOT / 'scripts/data/classic-flight-paths.json'
SNAPSHOT = ROOT / 'scripts/data/vmangos-flight-paths.json'
REGIONS = ROOT / 'scripts/data/classic-map-regions.json'
OUT = ROOT / 'src/generated/flight-paths.json'
BUILD, PATCH = 5875, 10  # the client 1.12.1
FLIGHT_MASTER = 8  # UNIT_NPC_FLAG_FLIGHTMASTER
NEAR = 15  # yards: a master stands by the landing place (the Horde one of Booty Bay is 49 yards away)


def load(path):
    return json.loads(path.read_text(encoding='utf-8'))


def export(socket, mapping):
    ids = sorted(p['node'] for p in mapping['points'].values())
    newest = f'n.build = (select max(build) from taxi_nodes x where x.id = n.id and x.build <= {BUILD})'
    nodes = {int(i): {'name': name, 'x': round(float(x), 2), 'y': round(float(y), 2)} for i, name, x, y in sql(socket, f'select n.id, n.name, n.x, n.y from taxi_nodes n where n.map_id = 0 and n.id in ({",".join(map(str, ids))}) and n.mount_creature_id2 > 0 and {newest} order by n.id')}
    if missing := [i for i in ids if i not in nodes]:
        raise SystemExit(f'no Alliance flight point {missing} in taxi_nodes')
    masters = {}
    for entry, name, ru, x, y in sql(socket, f'select distinct t.entry, t.name, l.name_loc8, c.position_x, c.position_y from creature_template t join creature c on c.id = t.entry join locales_creature l on l.entry = t.entry '
                                             f'where t.npc_flags & {FLIGHT_MASTER} and c.map = 0 and c.patch_min <= {PATCH} and c.patch_max >= {PATCH} order by t.entry'):
        near = [i for i, n in nodes.items() if math.dist((float(x), float(y)), (n['x'], n['y'])) <= NEAR]
        for i in near:
            if i in masters:
                raise SystemExit(f'two flight masters at {nodes[i]["name"]}')
            masters[i] = {'entry': int(entry), 'name': name, 'nameRu': ru}
    if missing := [nodes[i]['name'] for i in ids if i not in masters]:
        raise SystemExit(f'no flight master at {missing}')
    by_name, named, through = {n['name']: i for i, n in nodes.items()}, {}, []
    for first, second, comment in sql(socket, f'select in_path, out_path, comment from taxi_path_transitions where build_min <= {BUILD} order by in_path, out_path'):
        stops = comment.split(' -> ')
        if len(stops) != 3:
            raise SystemExit(f'taxi_path_transitions {first} {second}: unreadable «{comment}»')
        for path, ends in ((first, stops[:2]), (second, stops[1:])):
            if named.setdefault(path, ends) != ends:
                raise SystemExit(f'taxi_path_transitions: path {path} is {named[path]} and {ends}')
        if all(s in by_name for s in stops):
            through.append([by_name[s] for s in stops])
    proven = [[int(p), by_name[a], by_name[b]] for p, (a, b) in sorted(named.items(), key=lambda r: int(r[0])) if a in by_name and b in by_name]
    lines = ['"source": ' + json.dumps({'dump': VMANGOS_DUMP, 'core': VMANGOS_CORE, 'tables': 'taxi_nodes, taxi_path_transitions, creature_template, creature, locales_creature'}, ensure_ascii=False)]
    lines += [f'"{k}": {json.dumps(v, ensure_ascii=False)}' for k, v in (('nodes', nodes), ('masters', dict(sorted(masters.items()))), ('proven', proven), ('through', sorted(through)))]
    SNAPSHOT.write_text('{\n ' + ',\n '.join(lines) + '\n}\n', encoding='utf-8')


def build(mapping, snap):
    regions, places = load(REGIONS)['regions'], {k: p for z in build_quest_data.load()[0].values() for k, p in z['places'].items()}
    points, place_of, errors = {}, {}, []
    for place, p in mapping['points'].items():
        node = str(p['node'])
        if place not in places:
            errors.append(f'{place} is no place of a zone file')
        place_of[p['node']] = place
        points[place] = {'npc': snap['masters'][node]['nameRu'], 'at': build_quest_data.continent_point(regions, snap['nodes'][node]['x'], snap['nodes'][node]['y']), **({'home': p['home']} if 'home' in p else {})}
    paths, seen = [], set()
    for a, b, cost, source in mapping['paths']:
        if a not in place_of or b not in place_of or a == b or (a, b) in seen or not set(source) <= set(mapping['sources']) or cost is not None and not (isinstance(cost, int) and cost > 0):
            errors.append(f'bad flight {[a, b, cost, source]}')
            continue
        seen.add((a, b))
        ends = [snap['nodes'][str(n)] for n in (a, b)]
        paths.append([place_of[a], place_of[b], round(math.dist(*((n['x'], n['y']) for n in ends))), cost])
    errors += [f'TaxiPath {path}: {snap["nodes"][str(a)]["name"]} -> {snap["nodes"][str(b)]["name"]} is in the database but not in {MAPPING.name}' for path, a, b in snap['proven'] if (a, b) not in seen]
    if errors:
        raise SystemExit('Flight paths:\n' + '\n'.join(errors))
    return json.dumps({'points': points, 'paths': paths}, ensure_ascii=False, separators=(',', ':'))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--check', action='store_true')
    parser.add_argument('--db')
    args = parser.parse_args()
    mapping = load(MAPPING)
    if args.db:
        export(args.db, mapping)
    snap = load(SNAPSHOT)
    text = build(mapping, snap)
    if args.check:
        if not OUT.exists() or OUT.read_text(encoding='utf-8') != text:
            raise SystemExit('Flight paths are out of date: run python3 scripts/build_flight_paths.py')
        print('flight paths up to date')
        return
    OUT.write_text(text, encoding='utf-8')
    proven = {(a, b) for _, a, b in snap['proven']}
    print(f'{OUT.relative_to(ROOT)}: {len(mapping["points"])} points, {len(mapping["paths"])} flights, {len(proven)} of them named by the database')
    print('  not named by the database:', ', '.join(f'{a}-{b}' for a, b, *_ in mapping['paths'] if (a, b) not in proven))
    print('  no price, not offered:', ', '.join(f'{a}-{b}' for a, b, cost, _ in mapping['paths'] if cost is None) or 'none')


if __name__ == '__main__':
    main()
