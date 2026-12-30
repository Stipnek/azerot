"""The Classic 1.12 item level of every weapon and piece of armour of the game: src/generated/item-levels.json, {id: level}, one line, inlined by scripts/core_sources.py.

The average item level of what the main hero wears with their colour is how the companions are dressed (gearLevel, gearRatio, src/scripts/script-05/060-primary-stats.js).
Source: item_template.ItemLevel of the MaNGOS Zero file pinned in scripts/build_classic_data.py. Run after scripts/build_quest_data.py when a thing is new.

  python3 scripts/build_item_levels.py [--raw DIR]   (DIR keeps the downloaded file)
  python3 scripts/build_item_levels.py --check       (offline: every thing of the game has its level, nothing else is in the file)
"""
from pathlib import Path
import hashlib
import json
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'src/generated/item-levels.json'


def gear():
    items = json.loads((ROOT / 'src/generated/quest-data.json').read_text(encoding='utf-8'))['items']
    return sorted(int(i) for i, x in items.items() if x['kind'] == 'gear')


def levels(raw_dir):
    from build_classic_data import COMMIT, FILES, REPO, download, sql_rows
    name, sha = FILES['item_template']
    download(raw_dir, {'item_template': FILES['item_template']})
    raw = (Path(raw_dir) / Path(name).name).read_bytes()
    if hashlib.sha256(raw).hexdigest() != sha:
        raise SystemExit(f'{name} is not the file of {REPO} at {COMMIT}')
    known = {int(r['entry']): int(r['ItemLevel']) for r in sql_rows(raw.decode('utf-8'), 'item_template')}
    missing = [i for i in gear() if known.get(i, 0) < 1]
    if missing:
        raise SystemExit(f'No item level in Classic for: {missing}')
    return {str(i): known[i] for i in gear()}


def main():
    args = sys.argv[1:]
    if '--check' in args:
        have = json.loads(OUT.read_text(encoding='utf-8')) if OUT.exists() else {}
        if [int(i) for i in have] != gear() or any(not isinstance(v, int) or v < 1 for v in have.values()):
            raise SystemExit('Item levels are out of date: run python3 scripts/build_item_levels.py')
        print('item levels up to date')
        return
    with tempfile.TemporaryDirectory() as tmp:
        data = levels(args[args.index('--raw') + 1] if '--raw' in args else tmp)
    OUT.write_text(json.dumps(data, separators=(',', ':')), encoding='utf-8')
    print('wrote', OUT.relative_to(ROOT), len(data))


if __name__ == '__main__':
    main()
