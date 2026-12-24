"""Exploration of Classic 1.12 for the places of the game (owner 2026-12-24: experience «как в классике»).

A place of a zone file (src/quests/zones/*.json) names its Classic area: "area": AreaTable id. The snapshot scripts/data/classic-areas.json
holds the name, zone and level of these areas (area_template of the VMaNGOS database; Russian names from locales_area). An area of level 0
gives no experience in Classic, so no place names one. scripts/build_quest_data.py checks the ids and gives the place its area level
(explore); the experience itself is exploreXp (script-05/040).

  python3 scripts/explore_areas.py SOCKET    (by hand; the server is set up as for scripts/build_creature_spells.py)
"""
import json
import sys
import time

import build_quest_data
from build_creature_spells import VMANGOS_CORE, VMANGOS_DUMP, sql


def main(socket):
    zones, _ = build_quest_data.load()
    ids = sorted({p['area'] for z in zones.values() for p in z['places'].values() if 'area' in p})
    rows = {int(i): {'name': name, 'nameRu': ru, 'zone': int(zone), 'level': int(level)} for i, name, ru, zone, level in sql(
        socket, f'select a.entry, a.name, l.NameLoc8, a.zone_id, a.area_level from area_template a join locales_area l on l.Entry = a.entry where a.entry in ({",".join(map(str, ids))}) order by a.entry')}
    if missing := [i for i in ids if i not in rows]:
        raise SystemExit(f'not in area_template: {missing}')
    data = {'source': {'dump': VMANGOS_DUMP, 'core': VMANGOS_CORE, 'table': 'area_template, locales_area', 'retrieved': time.strftime('%Y-%m-%d')}}
    lines = ',\n'.join(f'  "{i}": {json.dumps(r, ensure_ascii=False)}' for i, r in rows.items())
    build_quest_data.AREAS.write_text('{\n "source": %s,\n "areas": {\n%s\n }\n}\n' % (json.dumps(data['source']), lines), encoding='utf-8')
    print(build_quest_data.AREAS.name, len(rows), 'areas')


if __name__ == '__main__':
    main(sys.argv[1])
