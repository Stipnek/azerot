"""Recipes and raw materials of Classic 1.12 by the class and subclass of the item (owner 2026-12-26: without professions both are sold as junk).

Snapshot scripts/data/classic-item-classes.json: "class:subclass" of item_template -> item ids, for the classes 5 (reagents), 7 (trade goods) and 9 (recipes)
of the VMaNGOS database, patch 1.12. scripts/build_quest_data.py marks the items of the game with it (field craft); run that generator after this one.

  python3 scripts/build_item_classes.py SOCKET    (by hand; the server is set up as for scripts/build_creature_spells.py)
"""
import json
import sys
import time

import build_quest_data
from build_creature_spells import VMANGOS_CORE, VMANGOS_DUMP, sql
from build_dungeon_loot import PATCH

CLASSES = (5, 7, 9)


def main(socket):
    classes = {}
    for cls, sub, iid in sql(socket, f'select class, subclass, entry from item_template i where class in ({",".join(map(str, CLASSES))}) and patch = '
                                     f'(select max(patch) from item_template x where x.entry = i.entry and x.patch <= {PATCH}) order by class, subclass, entry'):
        classes.setdefault(f'{cls}:{sub}', []).append(int(iid))
    source = {'dump': VMANGOS_DUMP, 'core': VMANGOS_CORE, 'table': 'item_template, patch 1.12', 'retrieved': time.strftime('%Y-%m-%d')}
    lines = ',\n'.join(f'  "{k}": {json.dumps(v, separators=(",", ":"))}' for k, v in classes.items())
    build_quest_data.ITEM_CLASSES.write_text('{\n "source": %s,\n "classes": {\n%s\n }\n}\n' % (json.dumps(source), lines), encoding='utf-8')
    print(build_quest_data.ITEM_CLASSES.name, {k: len(v) for k, v in classes.items()})


if __name__ == '__main__':
    main(sys.argv[1])
