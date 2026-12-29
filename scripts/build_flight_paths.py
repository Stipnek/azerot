"""Flight points of the game as in Classic 1.12 (plan 2.3): who keeps the gryphons of a place, which flights lead where and what they cost.

Writes src/generated/flight-paths.json (one line, inlined into the engine by scripts/core_sources.py; script-05/056-flight-paths.js):
  points  place of a zone file -> {npc, at: [x %, y %] of the picture of its continent, land: the continent, home?: races that know it from the start}
  paths   [from, to, yards, copper, curve], one row for every direct flight; yards: the straight line, by which a way with changes is chosen;
          curve: [x %, y %, yards flown so far] for every point of the flight
  turns   'from via to' -> [in, out]: a flight with a change does not land, it leaves the first curve at point in and joins the second at point out
  percent continent -> yards in one per cent of its picture, across and down
Points and prices are by hand in scripts/data/classic-flight-paths.json (the sources are there): the server reads the flights from TaxiPath.dbc of
the client, the database has neither the flights nor their prices.

Snapshot scripts/data/vmangos-flight-paths.json: the VMaNGOS database (how to load it: docs/source-map.md, «Умения врагов»):
  nodes    taxi_nodes: name and place in the world (yards), map 1 — Kalimdor
  masters  the flight master at the node: creature_template.npc_flags & 8, creature, locales_creature
  proven   taxi_path_transitions: two flights in a row name both by «A -> B -> C», so these direct flights exist: [TaxiPath id, from, to]
  through  the rows of that table that stay between the points of the game: [from, through, to, in_node, out_node]
Snapshot scripts/data/classic-flight-curves.json: TaxiPathNode of the client, the points [x, y, z] (yards) of our flights by TaxiPath id. --nodes DIR
refreshes it from DIR/TaxiPath.csv and DIR/TaxiPathNode.csv (wago.tools/db2/<table>/csv?build=<CURVES_BUILD>).

  python3 scripts/build_flight_paths.py [--check] [--db SOCKET] [--nodes DIR]
"""
from pathlib import Path
import argparse
import csv
import json
import math

import build_quest_data
from build_creature_spells import VMANGOS_CORE, VMANGOS_DUMP, sql

ROOT = Path(__file__).resolve().parents[1]
MAPPING = ROOT / 'scripts/data/classic-flight-paths.json'
SNAPSHOT = ROOT / 'scripts/data/vmangos-flight-paths.json'
REGIONS = ROOT / 'scripts/data/classic-map-regions.json'
CURVES = ROOT / 'scripts/data/classic-flight-curves.json'
OUT = ROOT / 'src/generated/flight-paths.json'
CURVES_BUILD = '1.13.0.28211'  # the oldest Classic build of wago.tools
BUILD, PATCH = 5875, 10  # the client 1.12.1
FLIGHT_MASTER = 8  # UNIT_NPC_FLAG_FLIGHTMASTER
SCRIPTED = 11800  # Silva Fil'naveth, «Darnassus Flight Master» of Nighthaven: flies the druids by her talk, without the flag
NEAR = 15  # yards: a master stands by the landing place (the Horde one of Booty Bay is 49 yards away)


def load(path):
    return json.loads(path.read_text(encoding='utf-8'))


def export(socket, mapping):
    ids = sorted(p['node'] for p in mapping['points'].values())
    newest = f'n.build = (select max(build) from taxi_nodes x where x.id = n.id and x.build <= {BUILD})'
    nodes = {int(i): {'name': name, 'x': round(float(x), 2), 'y': round(float(y), 2), **({'map': int(m)} if m != '0' else {})} for i, name, x, y, m in sql(socket, f'select n.id, n.name, n.x, n.y, n.map_id from taxi_nodes n where n.map_id in (0, 1) and n.id in ({",".join(map(str, ids))}) and n.mount_creature_id2 > 0 and {newest} order by n.id')}
    if missing := [i for i in ids if i not in nodes]:
        raise SystemExit(f'no Alliance flight point {missing} in taxi_nodes')
    masters = {}
    for entry, name, ru, x, y, m in sql(socket, f'select distinct t.entry, t.name, l.name_loc8, c.position_x, c.position_y, c.map from creature_template t join creature c on c.id = t.entry join locales_creature l on l.entry = t.entry '
                                             f'where (t.npc_flags & {FLIGHT_MASTER} or t.entry = {SCRIPTED}) and c.map in (0, 1) and c.patch_min <= {PATCH} and c.patch_max >= {PATCH} order by t.entry'):
        near = [i for i, n in nodes.items() if n.get('map', 0) == int(m) and math.dist((float(x), float(y)), (n['x'], n['y'])) <= NEAR]
        for i in near:
            if i in masters:
                raise SystemExit(f'two flight masters at {nodes[i]["name"]}')
            masters[i] = {'entry': int(entry), 'name': name, 'nameRu': ru}
    if missing := [nodes[i]['name'] for i in ids if i not in masters]:
        raise SystemExit(f'no flight master at {missing}')
    by_name, named, through = {n['name']: i for i, n in nodes.items()}, {}, []
    for first, second, comment, leave, join in sql(socket, f'select in_path, out_path, comment, in_node, out_node from taxi_path_transitions where build_min <= {BUILD} order by in_path, out_path'):
        stops = comment.split(' -> ')
        if len(stops) != 3:
            raise SystemExit(f'taxi_path_transitions {first} {second}: unreadable «{comment}»')
        for path, ends in ((first, stops[:2]), (second, stops[1:])):
            if named.setdefault(path, ends) != ends:
                raise SystemExit(f'taxi_path_transitions: path {path} is {named[path]} and {ends}')
        if all(s in by_name for s in stops):
            through.append([by_name[s] for s in stops] + [int(leave), int(join)])
    proven = [[int(p), by_name[a], by_name[b]] for p, (a, b) in sorted(named.items(), key=lambda r: int(r[0])) if a in by_name and b in by_name]
    lines = ['"source": ' + json.dumps({'dump': VMANGOS_DUMP, 'core': VMANGOS_CORE, 'tables': 'taxi_nodes, taxi_path_transitions, creature_template, creature, locales_creature'}, ensure_ascii=False)]
    lines += [f'"{k}": {json.dumps(v, ensure_ascii=False)}' for k, v in (('nodes', nodes), ('masters', dict(sorted(masters.items()))), ('proven', proven), ('through', sorted(through)))]
    SNAPSHOT.write_text('{\n ' + ',\n '.join(lines) + '\n}\n', encoding='utf-8')


def export_curves(folder, mapping):
    rows = lambda table: csv.DictReader((folder / f'{table}.csv').open(encoding='utf-8'))
    ours = {(a, b) for a, b, *_ in mapping['paths']}
    paths = {int(r['ID']): [int(r['FromTaxiNode']), int(r['ToTaxiNode'])] for r in rows('TaxiPath') if (int(r['FromTaxiNode']), int(r['ToTaxiNode'])) in ours}
    points, lands = {i: {} for i in paths}, {}
    for r in rows('TaxiPathNode'):
        if int(r['PathID']) in points:
            lands.setdefault(r['PathID'], r['ContinentID'])
            if r['ContinentID'] != lands[r['PathID']]:
                raise SystemExit(f'TaxiPath {r["PathID"]} leaves its continent')
            points[int(r['PathID'])][int(r['NodeIndex'])] = [round(float(r[f'Loc_{k}']), 2) for k in range(3)]
    for i, p in points.items():
        if sorted(p) != list(range(len(p))) or len(p) < 2:
            raise SystemExit(f'TaxiPath {i}: a gap in its points')
    lines = ['"source": ' + json.dumps({'tables': 'TaxiPath, TaxiPathNode', 'url': f'https://wago.tools/db2/TaxiPathNode/csv?build={CURVES_BUILD}'})]
    lines += [f'"{i}": ' + json.dumps({'flight': paths[i], 'points': [points[i][k] for k in sorted(points[i])]}, separators=(',', ':')) for i in sorted(paths)]
    CURVES.write_text('{\n ' + ',\n '.join(lines) + '\n}\n', encoding='utf-8')


def build(mapping, snap, curves):
    classic = load(REGIONS)
    regions, land_of = classic['regions'], {c['map']: k for k, c in classic['continents'].items()}
    land = lambda node: land_of[snap['nodes'][str(node)].get('map', 0)]
    places = {k: p for z in build_quest_data.load()[0].values() for k, p in z['places'].items()}
    points, place_of, errors = {}, {}, []
    for place, p in mapping['points'].items():
        node = str(p['node'])
        if place not in places:
            errors.append(f'{place} is no place of a zone file')
        place_of[p['node']] = place
        points[place] = {'npc': snap['masters'][node]['nameRu'], 'at': build_quest_data.continent_point(regions, snap['nodes'][node]['x'], snap['nodes'][node]['y'], land(node)), 'land': land(node), **({'home': p['home']} if 'home' in p else {})}
    paths, seen, curve_of = [], set(), {tuple(c['flight']): c['points'] for k, c in curves.items() if k != 'source'}
    for a, b, cost, source in mapping['paths']:
        if a not in place_of or b not in place_of or a == b or (a, b) in seen or not set(source) <= set(mapping['sources']) or cost is not None and not (isinstance(cost, int) and cost >= 0):
            errors.append(f'bad flight {[a, b, cost, source]}')
            continue
        seen.add((a, b))
        ends = [snap['nodes'][str(n)] for n in (a, b)]
        points3, flown, curve = curve_of.get((a, b)), 0, []
        if not points3 or any(math.dist(p[:2], (n['x'], n['y'])) > NEAR for p, n in zip((points3[0], points3[-1]), ends)):
            errors.append(f'the curve of flight {a} -> {b} is missing or does not join its points')
            continue
        for i, p in enumerate(points3):
            flown += math.dist(points3[i - 1], p) if i else 0
            curve.append([*build_quest_data.continent_point(regions, p[0], p[1], land(a)), round(flown)])
        paths.append([place_of[a], place_of[b], round(math.dist(*((n['x'], n['y']) for n in ends))), cost, curve])
    errors += [f'TaxiPath {path}: {snap["nodes"][str(a)]["name"]} -> {snap["nodes"][str(b)]["name"]} is in the database but not in {MAPPING.name}' for path, a, b in snap['proven'] if (a, b) not in seen]
    percent = {}
    for k in sorted({p['land'] for p in points.values()}):
        (x0, y0), (x1, y1) = (build_quest_data.continent_point(regions, *p, k) for p in ((0, 0), (-10000, -10000)))
        percent[k] = [round(10000 / (x1 - x0), 2), round(10000 / (y1 - y0), 2)]
    size = {(p[0], p[1]): len(p[4]) for p in paths}
    turns = {}
    for a, via, b, leave, join in snap['through']:
        x, y, z = (place_of[n] for n in (a, via, b))
        if not (0 < leave < size.get((x, y), 0) and 0 < join < size.get((y, z), 0)):
            errors.append(f'the change {x} {y} {z} is not on its curves')
        turns[f'{x} {y} {z}'] = [leave, join]
    if errors:
        raise SystemExit('Flight paths:\n' + '\n'.join(errors))
    return json.dumps({'points': points, 'paths': paths, 'turns': turns, 'percent': percent}, ensure_ascii=False, separators=(',', ':'))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--check', action='store_true')
    parser.add_argument('--db')
    parser.add_argument('--nodes', type=Path)
    args = parser.parse_args()
    mapping = load(MAPPING)
    if args.db:
        export(args.db, mapping)
    if args.nodes:
        export_curves(args.nodes, mapping)
    snap = load(SNAPSHOT)
    text = build(mapping, snap, load(CURVES))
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
