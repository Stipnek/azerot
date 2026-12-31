"""Loot of every enemy of the game as in Classic 1.12 (LOOT-05, owner 2026-12-23), random suffixes included.

Writes src/generated/world-loot.json (one line, inlined into the engine by scripts/core_sources.py):
  creatures  enemy key -> loot table of the creature; format and rolls: scripts/build_dungeon_loot.py, script-05/180-dungeons.js rollLootTable;
  shared     "table" or "table:group" -> a reference_loot_template used by many creatures; a ref row names it instead of holding it;
  coins      enemy key -> [min, max] copper (creature_template gold_min, gold_max); beasts carry none;
  random     item id -> list of random properties of the item (item_template.random_property);
  lists      that list: [[property, chance %]] (item_enchantment_template); one is rolled when the item drops (GetItemEnchantMod);
  suffixes   property -> {name: «со знаком медведя», strength, stamina…, resist, bonus (scripts/build_item_bonuses.py), effects} (ItemRandomProperties and SpellItemEnchantment of the client, ruRU).
A dropped item with a suffix has the id SUFFIX_ID * property + item id (script-06/020 suffixItem): a plain number, so the save format does not change.
The items themselves are game records in src/generated/quest-data.json «items» — run scripts/build_quest_data.py after this one.

Dungeon bosses keep their own tables (dungeon-loot.json): they are left out here.
Snapshot scripts/data/classic-world-loot.json: rows of the VMaNGOS database, items as Wowhead Classic shows them with the 1.12 numbers of item_template.

  python3 scripts/build_world_loot.py [--check] [--db SOCKET --client DIR [--cache DIR]]
  DIR: ItemRandomProperties.csv and SpellItemEnchantment.csv, curl "https://wago.tools/db2/<table>/csv?build=1.15.9.71313&locale=ruRU"
"""
from pathlib import Path
import argparse
import csv
import json
import re
import tempfile
import time

import build_dungeon_loot as boss
from build_creature_spells import CREATURES, VMANGOS_CORE, VMANGOS_DUMP, sql
from build_item_bonuses import suffix_bonus
from build_quest_data import LOOT_CUT, loot_kind
from loot_extract import TIP

ROOT = Path(__file__).resolve().parents[1]
SNAPSHOT = ROOT / 'scripts/data/classic-world-loot.json'
OUT = ROOT / 'src/generated/world-loot.json'
SUFFIX_ID = 100000
STAT = {'выносливости': 'stamina', 'силе': 'strength', 'ловкости': 'agility', 'интеллекту': 'intellect', 'духу': 'spirit', 'броне': 'armorFlat'}
SCHOOL = {'огню': 'fire', 'магии огня': 'fire', 'магии льда': 'frost', 'силам природы': 'nature', 'темной магии': 'shadow', 'тайной магии': 'arcane'}


def export(socket, client, cache):
    known = json.loads(CREATURES.read_text(encoding='utf-8'))['creatures']
    bosses = {k for rooms in boss.DUNGEONS.values() for keys in rooms.values() for k in keys}
    creatures, tables, items = boss.collect(socket, cache, {k: v['entry'] for k, v in known.items() if k not in bosses})
    for e, cls in sql(socket, f'select entry, class from item_template i where entry in ({",".join(items)}) and patch = (select max(patch) from item_template x where x.entry = i.entry and x.patch <= {boss.PATCH})'):
        items[e]['server']['class'] = int(cls)
    lists = {}
    for p in sorted({i['server']['randomProperty'] for i in [*items.values(), *boss_items().values()] if i['server'].get('randomProperty')}):
        lists[p] = [[int(e), float(c)] for e, c in sql(socket, f'select ench, chance from item_enchantment_template where entry = {p} and patch_min <= {boss.PATCH} and patch_max >= {boss.PATCH} order by ench')]
    rd = lambda t: {r['ID']: r for r in csv.DictReader(open(client / (t + '.csv'), encoding='utf-8'))}
    prop, ench = rd('ItemRandomProperties'), rd('SpellItemEnchantment')
    suffixes = {e: [prop[str(e)]['Name_lang'], [ench[prop[str(e)][f'Enchantment_{n}']]['Name_lang'] for n in range(5) if prop[str(e)][f'Enchantment_{n}'] != '0']]
                for e in sorted({e for l in lists.values() for e, _ in l})}
    short = lambda rows: [[r[k] for k in ('item', 'chance', 'group', 'min', 'max', 'condition')] for r in rows]
    data = {'source': {'dump': VMANGOS_DUMP, 'core': dict(VMANGOS_CORE, server='src/game/LootMgr.cpp, ItemEnchantmentMgr.cpp'), 'items': TIP, 'client': 'wago.tools db2 1.15.9.71313 ruRU',
                       'retrieved': time.strftime('%Y-%m-%d'), 'row': ['item', 'chance', 'group', 'min (< 0: reference)', 'max', 'condition']},
            'creatures': {k: dict(c, rows=short(c['rows'])) for k, c in creatures.items()}, 'references': {k: short(tables[k]) for k in sorted(tables)},
            'lists': lists, 'suffixes': suffixes, 'items': items}
    lines = lambda d: '{\n' + ',\n'.join('  %s: %s' % (json.dumps(str(k)), json.dumps(v, ensure_ascii=False, separators=(',', ':'))) for k, v in d.items()) + '\n }'
    SNAPSHOT.write_text('{\n' + ',\n'.join(' %s: %s' % (json.dumps(k), lines(v)) for k, v in data.items()) + '\n}\n', encoding='utf-8')
    print(f'{SNAPSHOT.relative_to(ROOT)}: {len(creatures)} creatures, {len(tables)} references, {len(items)} items, {len(lists)} suffix lists, {len(suffixes)} suffixes')


def suffix(name, texts):
    d = {'name': name}
    for t in texts:
        for new, old in (('рейтингу уклонения', 'уклонению'), ('рейтингу блока', 'вероятности блока'), ('рейтингу защиты', 'защите')):
            t = t.replace(new, old)  # ratings came after 1.12
        m = re.fullmatch(r'\+(\d+) к (.+)', t)
        what = m and re.sub(r'^сопротивлению ', '', m.group(2))
        if m and what in STAT:
            d[STAT[what]] = d.get(STAT[what], 0) + int(m.group(1))
        elif m and what != m.group(2) and what in SCHOOL:
            d.setdefault('resist', {})[SCHOOL[what]] = int(m.group(1))
        else:
            known = suffix_bonus(t, d.setdefault('bonus', {}))
            d.setdefault('effects', []).append({'kind': 'equip', 'text': t} if known else {'kind': 'equip', 'text': t, 'idle': True})
    if not d.get('bonus', True):
        del d['bonus']
    return d


def as_in_1_12(it):
    """The item with the numbers of 1.12 where the 1.15 client of Wowhead Classic differs; a recipe without the item it makes (its tooltip shows both)."""
    if it['server']['class'] == 9:
        return boss.recipe(it)
    it = dict(it)
    for f in boss.COMPARED:
        if (it.get(f) or 0) != (it['server'].get(f) or 0):
            it[f] = it['server'].get(f, 0)
    if it.get('requiredLevel') == 1:
        del it['requiredLevel']  # everyone can: the tooltip does not show it
    return it


def load():
    snap = json.loads(SNAPSHOT.read_text(encoding='utf-8'))
    snap['raw'], snap['items'] = snap['items'], {k: as_in_1_12(it) for k, it in snap['items'].items()}
    full = lambda rows: [dict(zip(('item', 'chance', 'group', 'min', 'max', 'condition'), r)) for r in rows]
    snap['references'] = {k: full(v) for k, v in snap['references'].items()}
    for c in snap['creatures'].values():
        c['rows'] = full(c['rows'])
    return snap


def left_out(row, item):
    if row['chance'] < 0:
        return 'предмет задания'
    if item['server'].get('startQuest'):
        return 'начинает задание'
    if row['condition']:
        return 'только при условии'
    return boss.NO_USE.get(row['item']) or LOOT_CUT.get(loot_kind(item))


def table(rows, snap, shared, only=None):
    """As build_dungeon_loot.table, but references are shared and a row that is left out of a group leaves its chance empty."""
    own, refs, groups = [], [], {}
    for r in rows:
        if r['min'] < 0:
            if only is None and r['chance'] > 0:
                key = str(-r['min']) + (f':{r["group"]}' if r['group'] else '')
                if key not in shared:
                    shared[key] = {}
                    shared[key] = table(snap['references'][str(-r['min'])], snap, shared, r['group'] or None)
                if shared[key]:
                    refs.append([r['chance'], r['max'], key])
        elif r['group']:
            groups.setdefault(r['group'], []).append(r)
        elif only is None and not left_out(r, snap['items'][str(r['item'])]):
            own.append([r['item'], r['chance'], r['min'], r['max']])
    out = []
    for g, members in sorted(groups.items()):
        if only not in (None, g):
            continue
        rest, equal = 100 - sum(r['chance'] for r in members if r['chance'] > 0), sum(1 for r in members if not r['chance'])
        rows = [[0 if left_out(r, snap['items'][str(r['item'])]) else r['item'], round(r['chance'] or max(rest, 0) / equal, 4), r['min'], r['max']] for r in members]
        if any(r[0] for r in rows):
            out.append(rows)
    return {k: v for k, v in (('rows', own), ('refs', refs), ('groups', out)) if v}


def used(data):
    return sorted({r[0] for t in [*data['creatures'].values(), *data['shared'].values()] for rows in [t.get('rows', []), *t.get('groups', [])] for r in rows if r[0]})


def build(snap):
    shared = {}
    creatures = {k: table(c['rows'], snap, shared) for k, c in snap['creatures'].items()}
    data = {'creatures': {k: v for k, v in creatures.items() if v}, 'shared': dict(sorted((k, v) for k, v in shared.items() if v))}
    data['coins'] = {k: c['gold'] for k, c in snap['creatures'].items() if c['gold'][1]}
    data['random'] = {i: snap['items'][str(i)]['server']['randomProperty'] for i in used(data) if snap['items'][str(i)]['server'].get('randomProperty')}
    data['random'].update({int(i): it['server']['randomProperty'] for i, it in boss_items().items() if it['server'].get('randomProperty')})  # the suffixes of what only bosses drop (Charged Gear)
    data['random'] = dict(sorted(data['random'].items()))
    data['lists'] = {p: snap['lists'][str(p)] for p in sorted(set(data['random'].values()))}
    data['suffixes'] = {e: suffix(*snap['suffixes'][str(e)]) for e in sorted({e for l in data['lists'].values() for e, _ in l})}
    return data


def boss_items():
    """Items of the bosses' own tables (scripts/build_dungeon_loot.py --db, run before this script)."""
    return json.loads(boss.SNAPSHOT.read_text(encoding='utf-8'))['items']


def world_items():
    """Items of the world tables for scripts/build_quest_data.py."""
    snap = load()
    return {i: snap['items'][str(i)] for i in used(json.loads(OUT.read_text(encoding='utf-8')))}


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--check', action='store_true')
    p.add_argument('--db', metavar='SOCKET')
    p.add_argument('--client', type=Path)
    p.add_argument('--cache', type=Path, default=Path(tempfile.gettempdir()) / 'azerot-loot-extract')
    a = p.parse_args()
    if a.db:
        a.cache.mkdir(parents=True, exist_ok=True)
        export(a.db, a.client, a.cache)
    snap = load()
    data = build(snap)
    text = json.dumps(data, ensure_ascii=False, separators=(',', ':'))
    if a.check:
        if not OUT.exists() or OUT.read_text(encoding='utf-8') != text:
            raise SystemExit('World loot is out of date: run python3 scripts/build_world_loot.py')
        print('world loot up to date')
        return
    OUT.write_text(text, encoding='utf-8')
    ids = used(data)
    print(f'{OUT.relative_to(ROOT)}: {len(data["creatures"])} creatures, {len(ids)} items ({len(data["random"])} with suffixes), {len(data["suffixes"])} suffixes, {len(text) // 1024} KB')
    raw = [(i, snap['raw'][str(i)]) for i in ids if snap['raw'][str(i)]['server']['class'] != 9]
    diff = [f'{i} {it["englishName"]}: {f} {it.get(f)} / {it["server"].get(f)}' for i, it in raw for f in boss.COMPARED
            if (it.get(f) or 0) != (it['server'].get(f) or 0) and (f, it['server'].get(f)) != ('requiredLevel', 1)]
    print(f'Wowhead Classic / item_template 1.12 disagree, 1.12 taken: {len(diff)}', *diff, sep='\n  ')


if __name__ == '__main__':
    main()
