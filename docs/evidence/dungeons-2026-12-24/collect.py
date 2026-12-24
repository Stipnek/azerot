"""Dungeons of Classic 1.12: who stands in them (docs/evidence/dungeons-2026-12-24.md). Reads the VMaNGOS database (docs/source-map.md, «Умения врагов»), writes nothing in the game.

  python3 docs/evidence/dungeons-2026-12-24/collect.py SOCKET OUT.json
"""
from collections import defaultdict
from pathlib import Path
import json
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / 'scripts'))
from build_creature_spells import sql  # noqa: E402

PATCH = 10
# map -> (key, area id of the dungeon in area_template)
MAPS = {389: ('ragefire', 2437), 43: ('wailing', 718), 36: ('deadmines', 1581), 33: ('shadowfang', 209), 48: ('blackfathom', 719), 34: ('stockade', 717), 90: ('gnomeregan', 721), 47: ('kraul', 491),
        189: ('monastery', 796), 129: ('downs', 722), 70: ('uldaman', 1337), 209: ('zulfarrak', 1176), 349: ('maraudon', 2100), 109: ('sunken', 1477), 230: ('depths', 1584), 229: ('spire', 1583),
        429: ('diremaul', 2557), 289: ('scholomance', 2057), 329: ('stratholme', 2017)}
best = lambda t, key='entry', a='c': f'{a}.patch = (select max(patch) from {t} x where x.{key} = {a}.{key} and x.patch <= {PATCH})'


def spawns(db):
    """Expected number of every creature on the map: a spawn point with several ids picks one at random (id..id5), a pool lets max_limit of its points stand."""
    pool = {}
    size, limit, taken = defaultdict(float), {}, defaultdict(float)
    rows = sql(db, f'select p.guid, p.pool_entry, p.chance, t.max_limit from pool_creature p join pool_template t on t.entry = p.pool_entry where p.patch_min <= {PATCH} and p.patch_max >= {PATCH}')
    rows += sql(db, f'select c.guid, p.pool_entry, p.chance, t.max_limit from pool_creature_template p join pool_template t on t.entry = p.pool_entry join creature c on c.id = p.id '
                    f'where p.patch_min <= {PATCH} and p.patch_max >= {PATCH} and c.map in ({",".join(map(str, MAPS))}) and c.patch_min <= {PATCH} and c.patch_max >= {PATCH}')
    for g, p, chance, most in rows:
        limit[p] = int(most)
        size[p] += not float(chance)
        taken[p] += float(chance)
        pool[int(g)] = (p, float(chance))
    events = {int(g) for g, in sql(db, 'select guid from game_event_creature where event > 0')}
    out = defaultdict(lambda: defaultdict(float))
    points = defaultdict(list)
    for g, m, *ids, x, y, z, flags, move in sql(db, f'select guid, map, id, id2, id3, id4, id5, position_x, position_y, position_z, spawn_flags, movement_type from creature '
                                                    f'where map in ({",".join(map(str, MAPS))}) and patch_min <= {PATCH} and patch_max >= {PATCH}'):
        g, m, ids = int(g), int(m), [int(i) for i in ids if int(i)]
        if g in events or int(flags) & 2:  # SPAWN_FLAG_DISABLED
            continue
        share = 1.0
        if g in pool:
            p, chance = pool[g]
            share = min(1.0, chance / 100 if chance else max(0, limit[p] - taken[p] / 100) / size[p])
        for i in ids:
            out[m][i] += share / len(ids)
        points[m].append([g, ids, round(float(x), 1), round(float(y), 1), round(float(z), 1), round(share, 3), int(move)])
    return out, points


def creatures(db, ids):
    fields = ['entry', 'name', 'subname', 'level_min', 'level_max', 'rank', 'type', 'unit_class', 'faction', 'xp_multiplier', 'health_multiplier', 'loot_id', 'pickpocket_loot_id', 'skinning_loot_id', 'gold_min', 'gold_max',
              'spell_list_id', 'ai_name', 'script_name', 'mechanic_immune_mask', 'display_id1', 'equipment_id', 'static_flags1', 'damage_multiplier', 'armor_multiplier', 'mana_multiplier', 'base_attack_time', 'npc_flags']
    ru = dict(sql(db, f'select entry, name_loc8 from locales_creature where entry in ({ids})'))
    hostile = {int(i): (int(h), int(f)) for i, h, f in sql(db, 'select id, hostile_mask, friendly_mask from faction_template t where build = (select max(build) from faction_template x where x.id = t.id and x.build <= 5875)')}
    out = {}
    for r in sql(db, f'select {", ".join("`%s`" % f for f in fields)} from creature_template c where entry in ({ids}) and {best("creature_template")}'):
        d = {k: (float(v) if '.' in (v or '') and k != 'script_name' else int(v)) if (v or '').replace('.', '').lstrip('-').isdigit() else v for k, v in zip(fields, r)}
        d['name'], d['ru'] = r[1], ru.get(r[0]) or ''
        h, f = hostile.get(d['faction'], (0, 0))
        d['hostile'], d['friendly'] = bool(h & 3), bool(f & 3)
        out[d['entry']] = d
    return out


if __name__ == '__main__':
    db, target = sys.argv[1:3]
    count, points = spawns(db)
    every = creatures(db, ','.join(sorted({str(i) for c in count.values() for i in c})))
    data = {k: {'map': m, 'area': a, 'count': {str(i): round(n, 2) for i, n in sorted(count[m].items())}, 'points': points[m]} for m, (k, a) in MAPS.items()}
    Path(target).write_text(json.dumps({'dungeons': data, 'creatures': every}, ensure_ascii=False))
