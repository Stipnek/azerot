"""Loot of the dungeon bosses as in Classic 1.12 (LOOT-03, owner 2026-12-22: «дроп рейт и шмотки из инстов … так же как в вове»).

Writes src/generated/dungeon-loot.json (one line, inlined into the engine by scripts/core_sources.py): for every room of DUNGEONS the bosses,
their money (creature_template gold_min..gold_max, copper) and their loot table; the engine rolls it by the rules of the VMaNGOS server
(src/game/LootMgr.cpp; script-05/180-dungeons.js rollLootTable). A table is {rows, refs, groups}:
  rows    [item, chance %, min, max]   every row has its own roll (LootStoreItem::Roll);
  refs    [chance %, times, table]     a reference_loot_template (mincountOrRef < 0): its own roll, then the table is processed maxcount times;
          a table the ordinary enemies use too is named, not repeated: its rows are world-loot.json «shared» (run build_world_loot.py first);
  groups  [[item, chance %, min, max]] one roll per group, at most one item (LootGroup::Roll); rows with chance 0 share what the others leave.
The items themselves go the way of the quest rewards (LOOT-01): Wowhead Classic tooltips parsed by scripts/loot_extract.py, game records made by
loot_item of scripts/build_quest_data.py in src/generated/quest-data.json «items» — run that generator after this one.

Snapshot scripts/data/classic-dungeon-loot.json: the VMaNGOS rows (dump and migrations of scripts/build_creature_spells.py, how to load the
database: docs/source-map.md «Умения врагов»), the items as Wowhead Classic shows them and the 1.12 numbers of item_template; the build
stops when the two disagree (2026-12-23: no difference).
To add a dungeon: its rooms in DUNGEONS, then --db.

  python3 scripts/build_dungeon_loot.py [--check] [--db SOCKET [--cache DIR]]
"""
from pathlib import Path
import argparse
import json
import tempfile
import time

from build_creature_spells import CREATURES, VMANGOS_CORE, VMANGOS_DUMP, sql
from build_quest_data import LOOT_CUT, dungeon_items, loot_kind
from loot_extract import TIP, get, parse_tooltip

ROOT = Path(__file__).resolve().parents[1]
SNAPSHOT = ROOT / 'scripts/data/classic-dungeon-loot.json'
OUT = ROOT / 'src/generated/dungeon-loot.json'
# dungeon -> room (ENCOUNTERS key) -> bosses of the room (enemy keys of classic-creatures.json); each boss drops its own loot.
DUNGEONS = {
    'deadmines': {'dm_rhahk': ['rhahkzor'], 'dm_johnson': ['minerJohnson'], 'dm_sneed': ['shredder', 'sneed'], 'dm_gilnid': ['gilnid'], 'dm_smite': ['smite'], 'dm_green': ['greenskin'],
                  'vancleef': ['vancleef'], 'dm_cookie': ['cookie']},
    'stockade': {'stock_targorr': ['targorr'], 'stock_ward': ['dextrenWard'], 'stock_kam': ['kamDeepfury'], 'stock_hamhock': ['hamhock'], 'stock_thredd': ['bazilThredd'],
                 'stock_bruegal': ['bruegal']},
    'gnomeregan': {'gn_grubbis': ['grubbis'], 'gn_fallout': ['fallout'], 'gn_electro': ['electrocutioner'], 'gn_pummeler': ['pummeler'], 'gn_thermaplugg': ['thermaplugg'],
                   'gn_ambassador': ['gnAmbassador']},
    'monastery_graveyard': {'smg_vishas': ['vishas'], 'smg_thalnos': ['thalnos'], 'smg_ironspine': ['ironspine'], 'smg_azshir': ['azshir'], 'smg_fallen': ['smFallen']},
    'monastery_library': {'sml_loksey': ['loksey'], 'sml_doan': ['doan']},
    'monastery_armory': {'sma_herod': ['herod']},
    'monastery_cathedral': {'smc_mograine': ['mograine', 'whitemane'], 'smc_fairbanks': ['fairbanks']},
}
# Tables many creatures of the world share (random suffixes among them) live in world-loot.json: a boss names them, as an ordinary enemy does.
WORLD_SNAPSHOT, WORLD = ROOT / 'scripts/data/classic-world-loot.json', ROOT / 'src/generated/world-loot.json'
PATCH = 10  # 1.12
STAT_TYPES = {3: 'agility', 4: 'strength', 5: 'intellect', 6: 'spirit', 7: 'stamina'}
# Fields compared between Wowhead Classic (the 1.15 client) and item_template of 1.12.
COMPARED = ['quality', 'requiredLevel', 'sellPrice', 'armor', 'speed', 'dmg', *STAT_TYPES.values()]


def loot_rows(socket, table, entries):
    """Rows of a loot table as the server loads them for 1.12 (LootStore::LoadLootTable): patch window, forbidden items left out."""
    out = {e: [] for e in entries}
    if entries:
        q = (f'select entry, item, ChanceOrQuestChance, groupid, mincountOrRef, maxcount, condition_id from {table} where entry in ({",".join(map(str, sorted(entries)))}) '
             f'and patch_min <= {PATCH} and patch_max >= {PATCH} and (mincountOrRef < 0 or item not in (select entry from forbidden_items '
             f'where (after_or_before = 0 and patch <= {PATCH}) or (after_or_before = 1 and patch >= {PATCH}))) order by entry, groupid, item')
        for e, item, chance, group, count, most, condition in sql(socket, q):
            out[int(e)].append({'item': int(item), 'chance': float(chance), 'group': int(group), 'min': int(count), 'max': int(most), 'condition': int(condition)})
    return out


def item_records(socket, cache, ids):
    """Items as Wowhead Classic shows them, with the 1.12 numbers of item_template under "server"."""
    server = {}
    stats = ', '.join(f'stat_type{i}, stat_value{i}' for i in range(1, 11))
    for r in sql(socket, f'select entry, quality, required_level, sell_price, armor, delay, dmg_min1, dmg_max1, random_property, start_quest, {stats} from item_template i '
                         f'where entry in ({",".join(map(str, ids))}) and patch = (select max(patch) from item_template x where x.entry = i.entry and x.patch <= {PATCH})'):
        weapon = float(r[7]) > 0
        d = {'quality': int(r[1]), 'requiredLevel': int(r[2]), 'sellPrice': int(r[3]), 'armor': int(r[4]), 'speed': int(r[5]) / 1000 if weapon else 0,
             'dmg': [int(float(r[6])), int(float(r[7]))] if weapon else 0, 'randomProperty': int(r[8]), 'startQuest': int(r[9])}
        for kind, value in zip(r[10::2], r[11::2]):
            if int(kind) in STAT_TYPES and int(value):
                d[STAT_TYPES[int(kind)]] = int(value)
        server[int(r[0])] = {k: v for k, v in d.items() if v or k == 'quality'}
    items = {}
    for iid in ids:
        ru, en = (get(TIP.format(id=iid, loc=loc), cache, f'tip-{iid}-{loc}', wiki=False) for loc in (7, 0))
        if 'tooltip' not in ru:
            raise SystemExit(f'item {iid}: not in Wowhead Classic')
        items[str(iid)] = dict(parse_tooltip(ru), englishName=en['name'], server=server[iid])
    return items


def recipe(it):
    """A recipe without the item it makes: its tooltip shows both."""
    return dict({k: it[k] for k in ('name', 'quality', 'icon', 'englishName', 'server') if k in it}, recipe=True, sellPrice=it['server'].get('sellPrice', it.get('sellPrice', 0)))


def collect(socket, cache, enemies, known=()):
    """known: references kept elsewhere, not followed. Creatures (enemy key -> entry), their reference tables (followed to the end) and items; also for scripts/build_world_loot.py."""
    entries = {entry: k for k, entry in enemies.items()}
    creatures, tables = {}, {}
    for e, name, loot_id, low, high in sql(socket, f'select entry, name, loot_id, gold_min, gold_max from creature_template c where entry in ({",".join(map(str, sorted(entries)))}) '
                                                  f'and patch = (select max(patch) from creature_template x where x.entry = c.entry and x.patch <= {PATCH}) order by entry'):
        creatures[entries[int(e)]] = {'entry': int(e), 'name': name, 'gold': [int(low), int(high)], 'loot': int(loot_id)}
    rows = loot_rows(socket, 'creature_loot_template', {c['loot'] for c in creatures.values()})
    for c in creatures.values():
        c['rows'] = rows[c.pop('loot')]
    todo = {-r['min'] for c in creatures.values() for r in c['rows'] if r['min'] < 0} - set(known)
    while todo:
        found = loot_rows(socket, 'reference_loot_template', todo)
        tables.update(found)
        todo = {-r['min'] for t in found.values() for r in t if r['min'] < 0} - set(tables) - set(known)
    ids = sorted({r['item'] for t in [c['rows'] for c in creatures.values()] + list(tables.values()) for r in t if r['min'] > 0})
    return creatures, tables, item_records(socket, cache, ids)


def export(socket, cache):
    known = json.loads(CREATURES.read_text(encoding='utf-8'))['creatures']
    creatures, tables, items = collect(socket, cache, {k: known[k]['entry'] for rooms in DUNGEONS.values() for keys in rooms.values() for k in keys},
                                      map(int, json.loads(WORLD_SNAPSHOT.read_text(encoding='utf-8'))['references']))
    for e, cls in sql(socket, f'select entry, class from item_template i where entry in ({",".join(items)}) and patch = (select max(patch) from item_template x where x.entry = i.entry and x.patch <= {PATCH})'):
        if int(cls) == 9:
            items[e] = recipe(items[e])
    SNAPSHOT.write_text(json.dumps({'source': {'dump': VMANGOS_DUMP, 'core': dict(VMANGOS_CORE, server='src/game/LootMgr.cpp'), 'items': TIP, 'retrieved': time.strftime('%Y-%m-%d')},
                                    'creatures': creatures, 'references': {str(k): tables[k] for k in sorted(tables)}, 'items': items}, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print(f'{SNAPSHOT.relative_to(ROOT)}: {len(creatures)} creatures, {len(tables)} references, {len(items)} items')


# Things of Gnomeregan with nothing to use them on yet: the Sparklematic 5200 (owner 2026-12-31: later), the back door and the security terminals.
NO_USE = {9308: 'машины «Чистер 5200» в игре пока нет', 6893: 'дверей в подземелье нет', 9327: 'терминалов в подземелье нет'}


def left_out(row, item):
    """Why a row has no place in the game, or None."""
    if row['chance'] < 0:
        return 'предмет задания'
    if item['server'].get('startQuest'):
        return 'начинает задание, которого в игре нет'
    return NO_USE.get(row['item']) or LOOT_CUT.get(loot_kind(item))


def table(rows, snap, where, only=None):
    """Compact table of the engine; only: a reference called with a group uses just that group (LootTemplate::Process groupId)."""
    own, refs, groups = [], [], {}
    for r in rows:
        if r['min'] < 0:
            if r['chance'] < 0 or r['condition']:
                raise SystemExit(f'{where}: reference {-r["min"]} with a quest or a condition is not supported')
            if only is not None:
                continue
            if str(-r['min']) in snap['world']:
                key = str(-r['min']) + (f':{r["group"]}' if r['group'] else '')
                if key in snap['shared']:  # absent: every row of it is left out
                    refs.append([r['chance'], r['max'], key])
            else:
                refs.append([r['chance'], r['max'], table(snap['references'][str(-r['min'])], snap, f'reference {-r["min"]}', r['group'] or None)])
            continue
        why = left_out(r, snap['items'][str(r['item'])])
        if r['group']:
            if why or r['condition']:
                raise SystemExit(f'{where}: item {r["item"]} of group {r["group"]} cannot be left out ({why or "condition"}): the chances of the group would change')
            groups.setdefault(r['group'], []).append(r)
        elif not why and only is None:
            if r['condition']:
                raise SystemExit(f'{where}: item {r["item"]} has a condition')
            own.append([r['item'], r['chance'], r['min'], r['max']])
    out = []
    for g, members in sorted(groups.items()):
        if only not in (None, g):
            continue
        rest, equal = 100 - sum(r['chance'] for r in members), sum(1 for r in members if not r['chance'])
        if rest < -0.01:
            raise SystemExit(f'{where}: group {g} adds up to more than 100%')
        out.append([[r['item'], r['chance'] or rest / equal, r['min'], r['max']] for r in members])
    return {k: v for k, v in (('rows', own), ('refs', refs), ('groups', out)) if v}


def build(snap):
    snap['world'] = json.loads(WORLD_SNAPSHOT.read_text(encoding='utf-8'))['references']
    snap['shared'] = json.loads(WORLD.read_text(encoding='utf-8'))['shared']
    for iid, it in snap['items'].items():
        for f in COMPARED:
            if (it.get(f) or 0) != (it['server'].get(f) or 0):
                raise SystemExit(f'item {iid} {it["englishName"]}: {f} is {it.get(f)} at Wowhead Classic and {it["server"].get(f)} in item_template 1.12')
    rooms = {}
    for dungeon in DUNGEONS.values():
        for room, keys in dungeon.items():
            rooms[room] = [{'enemy': k, 'gold': snap['creatures'][k]['gold'], 'loot': table(snap['creatures'][k]['rows'], snap, k)} for k in keys]
    return json.dumps(rooms, separators=(',', ':'))


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--check', action='store_true')
    p.add_argument('--db', metavar='SOCKET')
    p.add_argument('--cache', type=Path, default=Path(tempfile.gettempdir()) / 'azerot-loot-extract')
    a = p.parse_args()
    if a.db:
        a.cache.mkdir(parents=True, exist_ok=True)
        export(a.db, a.cache)
    snap = json.loads(SNAPSHOT.read_text(encoding='utf-8'))
    data = build(snap)
    if a.check:
        if not OUT.exists() or OUT.read_text(encoding='utf-8') != data:
            raise SystemExit('Dungeon loot is out of date: run python3 scripts/build_dungeon_loot.py')
        print('dungeon loot up to date')
        return
    OUT.write_text(data, encoding='utf-8')
    print(f'{OUT.relative_to(ROOT)}: {len(json.loads(data))} rooms, {len(dungeon_items())} items; left out:')
    for k, c in snap['creatures'].items():
        for r in c['rows']:
            why = r['min'] > 0 and left_out(r, snap['items'][str(r['item'])])
            if why:
                print(f'  {k}: {snap["items"][str(r["item"])]["name"]} ({r["item"]}), {r["chance"]:g}% — {why}')


if __name__ == '__main__':
    main()
