"""What Classic 1.12 binds to the hero (the mail and the auction do not take it): src/generated/item-binds.json, one line, inlined by scripts/core_sources.py.

  pickup  items of the game bound when picked up: quest rewards, bosses
  unique  rings, trinkets and one-hand weapons of the game that Classic calls «Unique» (item_template.maxcount 1): two of them are never worn
  equip   weapons and armour bound when worn that the auction does not trade (src/generated/auction-goods.json has the rest)

The binding comes from the snapshots the items themselves come from (field bind: VMaNGOS 1.12 and the Classic tooltips); an item in none of them stops the
build. Run after scripts/build_quest_data.py and scripts/build_auction_goods.py.

  python3 scripts/build_item_binds.py [--check]
  python3 scripts/build_item_binds.py --export item_template.sql   (the MaNGOS Zero file of scripts/build_classic_data.py -> scripts/data/classic-unique-items.json)
"""
from pathlib import Path
import hashlib
import json
import sys

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'src/generated/item-binds.json'
SNAPSHOTS = ('scripts/data/classic-world-loot.json', 'scripts/data/classic-vendor-goods.json', 'scripts/data/classic-dungeon-loot.json', 'scripts/data/vmangos-auction-items.json',
             'scripts/data/vmangos-rare-enemies.json', 'src/quests/classic/rewards.json')

UNIQUE = 'scripts/data/classic-unique-items.json'


def load(path):
    return json.loads((ROOT / path).read_text(encoding='utf-8'))


def binds():
    items, traded, seen = load('src/generated/quest-data.json')['items'], set(load('src/generated/auction-goods.json')['gear']), {}
    for path in SNAPSHOTS:
        for iid, item in load(path)['items'].items():
            seen.setdefault(iid, set()).add(item.get('bind'))
    unknown = [f'{i} {items[i]["name"]}' for i in items if i not in seen]
    if unknown:
        raise SystemExit('No binding known for: ' + ', '.join(unknown))
    pickup = sorted(int(i) for i in items if 'pickup' in seen[i])
    equip = sorted(int(i) for i in items if 'equip' in seen[i] and 'pickup' not in seen[i] and items[i]['kind'] == 'gear' and int(i) not in traded)
    if traded & set(pickup):
        raise SystemExit(f'Traded, but bound when picked up: {sorted(traded & set(pickup))}')
    unique = set(load(UNIQUE)['items'])
    pairs = sorted(int(i) for i, x in items.items() if int(i) in unique and (x.get('slot') in ('finger', 'trinket') or x.get('slot') == 'mainhand' and x.get('hand') == 'Одноручное'))
    return {'pickup': pickup, 'equip': equip, 'unique': pairs}


def export(path):
    from build_classic_data import COMMIT, FILES, REPO, sql_rows
    name, sha = FILES['item_template']
    raw = Path(path).read_bytes()
    if hashlib.sha256(raw).hexdigest() != sha:
        raise SystemExit(f'{path} is not {name} of {REPO} at {COMMIT}')
    ids = sorted(int(r['entry']) for r in sql_rows(raw.decode('utf-8'), 'item_template') if r['maxcount'] == '1' and r['class'] in ('2', '4'))
    (ROOT / UNIQUE).write_text(json.dumps({'source': {'repo': REPO, 'commit': COMMIT, 'file': name, 'field': 'maxcount = 1, weapons and armour'}, 'items': ids}, separators=(',', ':')) + '\n', encoding='utf-8')
    print('wrote', UNIQUE, len(ids))


def main():
    if '--export' in sys.argv[1:]:
        export(sys.argv[sys.argv.index('--export') + 1])
    data = binds()
    text = json.dumps(data, separators=(',', ':'))
    if '--check' in sys.argv[1:]:
        if not OUT.exists() or OUT.read_text(encoding='utf-8') != text:
            raise SystemExit('Item binds are out of date: run python3 scripts/build_item_binds.py')
        print('item binds up to date')
        return
    OUT.write_text(text, encoding='utf-8')
    print('wrote', OUT.relative_to(ROOT), {k: len(v) for k, v in data.items()})


if __name__ == '__main__':
    main()
