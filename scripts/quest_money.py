"""Money of the Classic 1.12 quests (LOOT-04, owner 2026-12-23: «награды за задания оставляем как в Classic»).

Snapshot scripts/data/classic-quest-money.json: Classic quest id -> copper (quest_template.RewOrReqMoney of the VMaNGOS database), for every quest of the zone files.
scripts/build_quest_data.py puts it into the game quest as «money»; a quest that asks for money has none.

  python3 scripts/quest_money.py SOCKET    (by hand; the server is set up as for scripts/build_creature_spells.py)
"""
from pathlib import Path
import json
import sys
import time

import build_quest_data
from build_creature_spells import VMANGOS_CORE, VMANGOS_DUMP, sql
from build_dungeon_loot import PATCH


def main(socket):
    errors, game, _ = build_quest_data.check(*build_quest_data.load())
    if errors:
        raise SystemExit('\n'.join(errors))
    ids = sorted({g['classic'] for g in game.values() if g.get('classic')})
    rows = {int(i): max(0, int(m)) for i, m in sql(socket, f'select entry, RewOrReqMoney from quest_template q where entry in ({",".join(map(str, ids))}) '
                                                           f'and patch = (select max(patch) from quest_template x where x.entry = q.entry and x.patch <= {PATCH}) order by entry')}
    if missing := [i for i in ids if i not in rows]:
        raise SystemExit(f'not in quest_template: {missing}')
    data = {'source': {'dump': VMANGOS_DUMP, 'core': VMANGOS_CORE, 'field': 'quest_template.RewOrReqMoney, copper', 'retrieved': time.strftime('%Y-%m-%d')}, 'money': rows}
    build_quest_data.QUEST_MONEY.write_text(json.dumps(data, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print(build_quest_data.QUEST_MONEY.relative_to(Path(__file__).resolve().parents[1]), len(rows), 'quests')


if __name__ == '__main__':
    main(sys.argv[1])
