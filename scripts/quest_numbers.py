"""Money, experience, level, required level and reward items of the Classic 1.12 quests (LOOT-04, owner 2026-12-23: «награды за задания оставляем как в Classic»;
owner 2026-12-24: «проверить все задания и исправить с DB»: the pages of the wiki have typos).

Snapshot scripts/data/classic-quest-numbers.json: Classic quest id -> money (copper, RewOrReqMoney), xp (RewXP), level (QuestLevel), minLevel (MinLevel),
needs (ReqCreatureOrGOId, ReqItemId: what the quest asks for, with the drop chance in % of every goal enemy that carries the item),
classes (RequiredClasses, only for class quests), group (ExclusiveGroup above 0: only one quest of the group can be taken),
choice (RewChoiceItemId) and fixed (RewItemId, RewItemCount) of quest_template of the VMaNGOS database, for every quest of the zone files.
scripts/build_quest_data.py puts money and xp into the game quest and checks both levels of the zone files; scripts/loot_extract.py takes the reward items; a quest that asks for money has none.

  python3 scripts/quest_numbers.py SOCKET    (by hand; the server is set up as for scripts/build_creature_spells.py)
"""
from pathlib import Path
import json
import sys
import time

import build_quest_data
from build_creature_spells import CREATURES, VMANGOS_CORE, VMANGOS_DUMP, sql
from build_dungeon_loot import PATCH


CLASS_BITS = {1: 'warrior', 2: 'paladin', 4: 'hunter', 8: 'rogue', 16: 'priest', 128: 'mage', 256: 'warlock', 1024: 'druid'}  # RequiredClasses of quest_template; the shaman (64) is not in the game


def main(socket):
    errors, game, _ = build_quest_data.check(*build_quest_data.load(), new=True)
    if errors:
        raise SystemExit('\n'.join(errors))
    ids = sorted({g['classic'] for g in game.values() if g.get('classic')})
    pairs = lambda kind, slots: [f'Rew{kind}{part}{n}' for n in range(1, slots + 1) for part in ('Id', 'Count')]
    choice, fixed = pairs('ChoiceItem', 6), pairs('Item', 4)
    rows = {}
    for i, money, xp, level, low, mask, group, *items in sql(socket, f'select entry, RewOrReqMoney, RewXP, QuestLevel, MinLevel, RequiredClasses, ExclusiveGroup, {", ".join(choice + fixed)} from quest_template q '
                                                        f'where entry in ({",".join(map(str, ids))}) and patch = '
                                                        f'(select max(patch) from quest_template x where x.entry = q.entry and x.patch <= {PATCH}) order by entry'):
        got = [[int(a), int(b)] for a, b in zip(items[::2], items[1::2])]
        rows[int(i)] = {'money': max(0, int(money)), 'xp': int(xp), 'level': int(level), 'minLevel': int(low),
                        'choice': [a for a, _ in got[:6] if a], 'fixed': [x for x in got[6:] if x[0]]}
        if int(mask):
            rows[int(i)]['classes'] = [c for bit, c in CLASS_BITS.items() if int(mask) & bit]
        if int(group) > 0:
            rows[int(i)]['group'] = int(group)
    creatures = json.loads(CREATURES.read_text(encoding='utf-8'))['creatures']
    goal_entries = {g['classic']: sorted({creatures[e]['entry'] for x in g['quest'].get('goals', []) for e in [x['enemy'], *x.get('also', []), *x.get('inside', [])] if e in creatures}) for g in game.values() if g.get('classic') and g.get('quest')}
    req = [f'Req{kind}{n}' for n in range(1, 5) for kind in ('CreatureOrGOId', 'CreatureOrGOCount', 'ItemId', 'ItemCount')]
    for i, *need in sql(socket, f'select entry, {", ".join(req)} from quest_template q where entry in ({",".join(map(str, ids))}) and patch = '
                                f'(select max(patch) from quest_template x where x.entry = q.entry and x.patch <= {PATCH}) order by entry'):
        need, out, foes = list(map(int, need)), [], goal_entries.get(int(i))
        for creature, kills, item, count in zip(*[iter(need)] * 4):
            if creature > 0:
                out.append({'creature': creature, 'count': kills})
            if item and foes:
                drops = {e: round(float(c), 2) for e, c in sql(socket, 'select t.entry, max(abs(l.ChanceOrQuestChance)) from creature_loot_template l join creature_template t on t.loot_id = l.entry '
                                                                       f'where l.item = {item} and t.entry in ({",".join(map(str, foes))}) group by t.entry')}
                if drops:
                    out.append({'item': item, 'count': count, 'drops': drops})
        if out and foes:
            rows[int(i)]['needs'] = out
    if missing := [i for i in ids if i not in rows]:
        raise SystemExit(f'not in quest_template: {missing}')
    data = {'source': {'dump': VMANGOS_DUMP, 'core': VMANGOS_CORE, 'table': 'quest_template and creature_loot_template, patch 1.12', 'retrieved': time.strftime('%Y-%m-%d')}, 'quests': rows}
    lines = ',\n'.join(f'  "{i}": {json.dumps(r)}' for i, r in rows.items())
    build_quest_data.QUEST_NUMBERS.write_text('{\n "source": %s,\n "quests": {\n%s\n }\n}\n' % (json.dumps(data['source']), lines), encoding='utf-8')
    print(build_quest_data.QUEST_NUMBERS.relative_to(Path(__file__).resolve().parents[1]), len(rows), 'quests')


if __name__ == '__main__':
    main(sys.argv[1])
