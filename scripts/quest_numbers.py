"""Money, experience, level, required level and reward items of the Classic 1.12 quests (LOOT-04, owner 2026-12-23: «награды за задания оставляем как в Classic»;
owner 2026-12-24: «проверить все задания и исправить с DB»: the pages of the wiki have typos).

Snapshot scripts/data/classic-quest-numbers.json: Classic quest id -> money (copper, RewOrReqMoney), xp (RewXP), level (QuestLevel), minLevel (MinLevel),
choice (RewChoiceItemId) and fixed (RewItemId, RewItemCount) of quest_template of the VMaNGOS database, for every quest of the zone files.
scripts/build_quest_data.py puts money and xp into the game quest and checks both levels of the zone files; scripts/loot_extract.py takes the reward items; a quest that asks for money has none.

  python3 scripts/quest_numbers.py SOCKET    (by hand; the server is set up as for scripts/build_creature_spells.py)
"""
from pathlib import Path
import json
import sys
import time

import build_quest_data
from build_creature_spells import VMANGOS_CORE, VMANGOS_DUMP, sql
from build_dungeon_loot import PATCH


def main(socket):
    errors, game, _ = build_quest_data.check(*build_quest_data.load(), new=True)
    if errors:
        raise SystemExit('\n'.join(errors))
    ids = sorted({g['classic'] for g in game.values() if g.get('classic')})
    pairs = lambda kind, slots: [f'Rew{kind}{part}{n}' for n in range(1, slots + 1) for part in ('Id', 'Count')]
    choice, fixed = pairs('ChoiceItem', 6), pairs('Item', 4)
    rows = {}
    for i, money, xp, level, low, *items in sql(socket, f'select entry, RewOrReqMoney, RewXP, QuestLevel, MinLevel, {", ".join(choice + fixed)} from quest_template q '
                                                        f'where entry in ({",".join(map(str, ids))}) and patch = '
                                                        f'(select max(patch) from quest_template x where x.entry = q.entry and x.patch <= {PATCH}) order by entry'):
        got = [[int(a), int(b)] for a, b in zip(items[::2], items[1::2])]
        rows[int(i)] = {'money': max(0, int(money)), 'xp': int(xp), 'level': int(level), 'minLevel': int(low),
                        'choice': [a for a, _ in got[:6] if a], 'fixed': [x for x in got[6:] if x[0]]}
    if missing := [i for i in ids if i not in rows]:
        raise SystemExit(f'not in quest_template: {missing}')
    data = {'source': {'dump': VMANGOS_DUMP, 'core': VMANGOS_CORE, 'table': 'quest_template, patch 1.12', 'retrieved': time.strftime('%Y-%m-%d')}, 'quests': rows}
    lines = ',\n'.join(f'  "{i}": {json.dumps(r)}' for i, r in rows.items())
    build_quest_data.QUEST_NUMBERS.write_text('{\n "source": %s,\n "quests": {\n%s\n }\n}\n' % (json.dumps(data['source']), lines), encoding='utf-8')
    print(build_quest_data.QUEST_NUMBERS.relative_to(Path(__file__).resolve().parents[1]), len(rows), 'quests')


if __name__ == '__main__':
    main(sys.argv[1])
