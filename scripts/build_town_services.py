"""Who serves the Alliance in the towns of Classic 1.12: innkeepers, merchants, flight masters and auctioneers of both continents.

Snapshot scripts/data/classic-town-services.json — the VMaNGOS database (creature, creature_template, locales_creature, faction_template,
game_event_creature, npc_vendor, npc_vendor_template, item_template; the dump of scripts/build_creature_spells.py):
  npcs  [entry, Russian name, what he does, continent map, x, y (yards)]; what he does: i innkeeper, f flight master, a auctioneer, s merchant; of his goods:
        g weapons or armour (white or better), e food or drink; w he walks a road, stays in no town
Left out: enemies of the Alliance, those of holidays and other events, those of a patch other than 1.12. The whole of both continents is here, so a new
zone needs no new snapshot: scripts/test_zone_services.cjs reads it and names what the zone file lacks.

  python3 scripts/build_town_services.py world_full_14_june_2021.sql
"""
import json
import re
import sys
from pathlib import Path

from build_creature_spells import VMANGOS_DUMP

OUT = Path(__file__).resolve().parents[1] / 'scripts/data/classic-town-services.json'
PATCH, ALLIANCE = 10, 2
KINDS = {'i': 128, 'f': 8, 's': 4, 'a': 4096}
VALUE = re.compile(r"'((?:[^'\\]|\\.|'')*)'|([^,()'\s][^,()]*)")
TABLES = ('creature', 'creature_template', 'locales_creature', 'faction_template', 'game_event_creature', 'npc_vendor', 'npc_vendor_template', 'item_template')
DRINKS = {'159', '1179', '1205', '1708', '1645', '8766'}  # spring water ... morning glory dew
TOOLS = {('2', '14'), ('2', '20')}  # hammers, spanners, fishing poles; inventory types 4 and 19 are shirts and tabards


def read(dump):
    """{table: [row as {column: text}]}"""
    out, table, columns = {t: [] for t in TABLES}, None, []
    for line in open(dump, encoding='utf-8', errors='replace'):
        if line.startswith('INSERT INTO `'):
            table = line.split('`')[1]
            columns = re.findall(r'`(\w+)`', line.split('VALUES')[0])[1:]
        elif table in out and line.startswith('\t('):
            values = [(a.replace("\\'", "'").replace("''", "'") if a or not b else b.strip()) for a, b in VALUE.findall(line.strip().rstrip(',;')[1:-1])]
            assert len(values) == len(columns), (table, line[:120])
            out[table].append(dict(zip(columns, values)))
        elif not line.startswith('\t'):
            table = None
    return out


def main():
    db = read(sys.argv[1])
    names = {r['entry']: r['name_loc8'] for r in db['locales_creature']}
    enemy = {r['id'] for r in db['faction_template'] if int(r['hostile_mask']) & ALLIANCE}
    event = {r['guid'] for r in db['game_event_creature'] if int(r['event']) > 0}
    who = {}
    for r in sorted(db['creature_template'], key=lambda r: int(r['patch'])):
        if int(r['patch']) <= PATCH:
            who[r['entry']] = r
    goods, shelf = {}, {'npc_vendor': {}, 'npc_vendor_template': {}}
    for r in db['item_template']:
        if r['class'] in ('2', '4') and int(r['quality']) and r['inventory_type'] not in ('0', '4', '19') and (r['class'], r['subclass']) not in TOOLS:
            goods[r['entry']] = 'g'
        elif r['class'] == '0' and int(r['food_type']) or r['entry'] in DRINKS:
            goods[r['entry']] = 'e'
    for table, sold in shelf.items():
        for r in db[table]:
            sold.setdefault(r['entry'], set()).add(goods.get(r['item'], ''))
    rows = set()
    for r in db['creature']:
        t = who.get(r['id'])
        if not t or r['map'] not in ('0', '1') or r['guid'] in event or t['faction'] in enemy or not int(r['patch_min']) <= PATCH <= int(r['patch_max']):
            continue
        kinds = ''.join(k for k, bit in KINDS.items() if int(t['npc_flags']) & bit)
        if 's' in kinds:
            sold = shelf['npc_vendor'].get(r['id'], set()) | shelf['npc_vendor_template'].get(t['vendor_id'], set())
            kinds += ''.join(k for k in 'ge' if k in sold)
        if kinds and r['movement_type'] == '2':
            kinds += 'w'
        if kinds:
            rows.add((int(r['id']), names.get(r['id'], '') or t['name'], kinds, int(r['map']), round(float(r['position_x'])), round(float(r['position_y']))))
    assert rows, 'no rows: is this the dump?'
    OUT.write_text('{\n "source": ' + json.dumps({'dump': VMANGOS_DUMP, 'tables': ', '.join(TABLES)}) + ',\n "npcs": [\n  '
                   + ',\n  '.join(json.dumps(r, ensure_ascii=False) for r in sorted(rows)) + '\n ]\n}\n', encoding='utf-8')
    print(OUT.name, len(rows), 'npcs')


main()
