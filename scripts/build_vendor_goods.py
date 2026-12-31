"""Weapons and armour sold by the Classic 1.12 vendors of our zones (LOOT-04, owner 2026-12-11 and 2026-12-23).

Writes src/generated/vendor-goods.json (one line, inlined by scripts/core_sources.py): item id -> price in copper (item_template.buy_price).
The items themselves are game records in src/generated/quest-data.json «items» — run scripts/build_quest_data.py after this one.

Snapshot scripts/data/classic-vendor-goods.json: the vendors standing in the zones of the game that sell to the Alliance, their goods
(npc_vendor, npc_vendor_template) and the items as Wowhead Classic shows them with the 1.12 numbers of item_template.
Limited goods (npc_vendor.maxcount: one piece, back in stock after a while) are kept in the snapshot and not sold: the shop has no stock clock.
Thrown weapons (sold by the 200, spent in a fight) are left out: the game does not count ammunition. So is clothing without armour (flowers, festive robes), as shirts and tabards (owner 2026-12-10).

  python3 scripts/build_vendor_goods.py [--check] [--db SOCKET --spawns DATABASE [--cache DIR]]
  DATABASE: a database on the same server with the full table creature of the dump (positions).
"""
from pathlib import Path
import argparse
import json
import tempfile
import time

import build_dungeon_loot as boss
from build_creature_spells import VMANGOS_CORE, VMANGOS_DUMP, sql
from build_quest_data import loot_kind
from build_world_loot import as_in_1_12
from loot_extract import TIP

ROOT = Path(__file__).resolve().parents[1]
SNAPSHOT = ROOT / 'scripts/data/classic-vendor-goods.json'
OUT = ROOT / 'src/generated/vendor-goods.json'
# x and y from-to, game map (0, the Eastern Kingdoms, unless named; 1 is Kalimdor): the zones of the game (Stormwind is reached from Elwynn).
AREAS = {'stormwind': (-9160, -8280, 280, 1200), 'elwynn': (-10300, -8300, -1700, 280), 'westfall': (-11500, -9600, 700, 2100), 'redridge': (-9900, -8700, -3400, -1700),
         'duskwood': (-11300, -9900, -1700, 700), 'lochmodan': (-6327, -4488, -4752, -1994), 'wetlands': (-4300, -2400, -3700, -600), 'hillsbrad': (-1200, 200, -1700, 300), 'arathi': (-2533, -133, -4467, -867),
         'stranglethorn': (-15423, -11168, -4160, 2221),
         'badlands': (-7548, -5889, -4567, -2079),
         'teldrassil': (8437, 11831, -1277, 3815, 1),  # with Darnassus: in the game it is a place of this zone
         'darkshore': (3967, 8333, -3608, 2942, 1),
         'moonglade': (6952, 8492, -3690, -1381, 1),
         'deadwind': (-11533, -9867, -3333, -833), 'swampofsorrows': (-11150, -9621, -4517, -2223),
         'dunmorogh': (-7160, -5120, -1993, 1802)}  # north of -5120 stands Ironforge, a capital the game does not have
FRIENDLY = (11, 12, 55, 875, 80, 35, 120)  # factions Stormwind, Ironforge, Gnomeregan, Darnassus, friendly to all, Booty Bay (neutral to the Alliance)
LEFT_OUT = {12805: 'honour ranks'}
TOOLS = (14, 20)  # item_template.subclass of weapons: tools (mining pick, skinning knife), fishing poles


def export(socket, spawns, cache):
    top = lambda t, a: f'{a}.patch = (select max(patch) from {t} x where x.entry = {a}.entry and x.patch <= {boss.PATCH})'
    vendors = {}
    for zone, (x0, x1, y0, y1, *land) in AREAS.items():
        for v, name, title, item, count in sql(socket, f'''select distinct t.entry, t.name, t.subname, v.item, v.maxcount from {spawns}.creature c
            join creature_template t on t.entry = c.id and {top('creature_template', 't')}
            join (select entry, item, maxcount from npc_vendor union select ct.entry, nt.item, nt.maxcount from npc_vendor_template nt join creature_template ct on ct.vendor_id = nt.entry) v on v.entry = t.entry
            join item_template i on i.entry = v.item and {top('item_template', 'i')}
            where c.map = {land[0] if land else 0} and c.position_x between {x0} and {x1} and c.position_y between {y0} and {y1} and t.faction in {FRIENDLY}
              and i.class in (2, 4) and not (i.class = 2 and i.subclass in {TOOLS}) and i.required_honor_rank = 0 order by t.entry, v.item'''):
            if int(v) not in LEFT_OUT:
                vendors.setdefault(int(v), {'name': name, 'title': title, 'zone': zone, 'goods': {}})['goods'][int(item)] = int(count)
    ids = sorted({i for v in vendors.values() for i in v['goods']})
    print(len(vendors), "vendors", len(ids), "items", flush=True)
    items = boss.item_records(socket, cache, ids)
    for e, cls, price, pack in sql(socket, f'select entry, class, buy_price, buy_count from item_template i where entry in ({",".join(map(str, ids))}) and {top("item_template", "i")}'):
        items[e]['server'].update({'class': int(cls), 'buyPrice': int(price), 'pack': int(pack)})
    data = {'source': {'dump': VMANGOS_DUMP, 'core': VMANGOS_CORE, 'items': TIP, 'retrieved': time.strftime('%Y-%m-%d'), 'goods': 'item id -> maxcount (0: always in stock)'}, 'vendors': vendors, 'items': items}
    lines = lambda d: '{\n' + ',\n'.join('  %s: %s' % (json.dumps(str(k)), json.dumps(v, ensure_ascii=False, separators=(',', ':'))) for k, v in d.items()) + '\n }'
    SNAPSHOT.write_text('{\n' + ',\n'.join(' %s: %s' % (json.dumps(k), lines(v)) for k, v in data.items()) + '\n}\n', encoding='utf-8')
    print(f'{SNAPSHOT.relative_to(ROOT)}: {len(vendors)} vendors, {len(items)} items')


def useful(it):
    s = it['server']
    return s['buyPrice'] and s['pack'] == 1 and (s.get('armor') or s.get('dmg')) and loot_kind(it) == 'gear'


def sold(snap):
    always = {i for v in snap['vendors'].values() for i, count in v['goods'].items() if not count}
    return sorted(int(i) for i in always if useful(snap['items'][i]))


def vendor_items():
    """Items of the shop for scripts/build_quest_data.py."""
    snap = json.loads(SNAPSHOT.read_text(encoding='utf-8'))
    return {i: as_in_1_12(snap['items'][str(i)]) for i in sold(snap)}


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--check', action='store_true')
    p.add_argument('--db', metavar='SOCKET')
    p.add_argument('--spawns')
    p.add_argument('--cache', type=Path, default=Path(tempfile.gettempdir()) / 'azerot-loot-extract')
    a = p.parse_args()
    if a.db:
        a.cache.mkdir(parents=True, exist_ok=True)
        export(a.db, a.spawns, a.cache)
    snap = json.loads(SNAPSHOT.read_text(encoding='utf-8'))
    text = json.dumps({i: snap['items'][str(i)]['server']['buyPrice'] for i in sold(snap)}, separators=(',', ':'))
    if a.check:
        if not OUT.exists() or OUT.read_text(encoding='utf-8') != text:
            raise SystemExit('Vendor goods are out of date: run python3 scripts/build_vendor_goods.py')
        print('vendor goods up to date')
        return
    OUT.write_text(text, encoding='utf-8')
    print('wrote', OUT.relative_to(ROOT), len(sold(snap)), 'items')


if __name__ == '__main__':
    main()
