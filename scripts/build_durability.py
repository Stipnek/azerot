"""Durability of the weapons and armour and the price of its repair, Classic 1.12: src/generated/durability.json, one line, inlined by scripts/core_sources.py.

{id: [durability, copper for one lost point]}; 0 - the thing does not wear out (cloaks, rings, necklaces, trinkets, held things).
Price (VMaNGOS Player::DurabilityRepair): lost points x DurabilityCosts[item level][weapon or armour subclass] x DurabilityQuality[(quality + 1) x 2].
Durability, class, subclass, level and quality: item_template of the MaNGOS Zero file pinned in scripts/build_classic_data.py. The two tables of the client:
scripts/data/classic-durability-costs.json (its `source` says where from and what it was compared with). Run after scripts/build_quest_data.py when a thing is new.

  python3 scripts/build_durability.py [--raw DIR]   (DIR keeps the downloaded file)
  python3 scripts/build_durability.py --check       (offline: every thing of the game is here, nothing else is in the file)
  python3 scripts/build_durability.py --export DurabilityCosts.dbc.csv DurabilityQuality.dbc.csv   (the tables -> scripts/data)
"""
from pathlib import Path
import csv
import hashlib
import json
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'src/generated/durability.json'
COSTS = ROOT / 'scripts/data/classic-durability-costs.json'
WEAPON, ARMOUR, WEAPONS = 2, 4, 21  # item classes; armour columns stand after the 21 weapon subclasses


def gear():
    items = json.loads((ROOT / 'src/generated/quest-data.json').read_text(encoding='utf-8'))['items']
    return sorted(int(i) for i, x in items.items() if x['kind'] == 'gear')


def export(costs, quality):
    def rows(path):
        return [r for r in csv.reader(Path(path).read_text(encoding='utf-8').splitlines()[1:]) if r]
    data = {
        'source': 'DurabilityCosts.dbc and DurabilityQuality.dbc: Selenium/wow-emulator-archive, SWEmu/Raw Data (logs, dumps), CSV. Compared 2026-12-30, levels 1-100: '
                  'the 3.3.5 tables of three server databases are the same except thrown weapons; the tables of a changed 1.12 client (Turtle WoW) are the same except leather, mail, plate.',
        'sha256': {Path(p).name: hashlib.sha256(Path(p).read_bytes()).hexdigest() for p in (costs, quality)},
        'quality': {r[0]: round(float(r[1]), 3) for r in rows(quality)},
        'costs': {r[0]: [int(x) if x else 0 for x in r[1:30]] for r in rows(costs)},
    }
    lines = ',\n'.join(f' {json.dumps(k)}: {json.dumps(v, ensure_ascii=False)}' for k, v in data.items() if k != 'costs')
    levels = ',\n'.join(f'  "{k}": {json.dumps(v, separators=(",", ":"))}' for k, v in data['costs'].items())
    COSTS.write_text('{\n' + lines + ',\n "costs": {\n' + levels + '\n }\n}\n', encoding='utf-8')


def durability(raw_dir):
    from build_classic_data import COMMIT, FILES, REPO, download, sql_rows
    name, sha = FILES['item_template']
    download(raw_dir, {'item_template': FILES['item_template']})
    raw = (Path(raw_dir) / Path(name).name).read_bytes()
    if hashlib.sha256(raw).hexdigest() != sha:
        raise SystemExit(f'{name} is not the file of {REPO} at {COMMIT}')
    known, table = {int(r['entry']): r for r in sql_rows(raw.decode('utf-8'), 'item_template')}, json.loads(COSTS.read_text(encoding='utf-8'))
    out = {}
    for i in gear():
        r = known[i]
        most, kind, sub = int(r['MaxDurability']), int(r['class']), int(r['subclass'])
        if not most:
            out[str(i)] = 0
            continue
        if kind not in (WEAPON, ARMOUR):
            raise SystemExit(f'{i}: class {kind} has no repair price')
        point = table['costs'][r['ItemLevel']][sub + (WEAPONS if kind == ARMOUR else 0)] * table['quality'][str((int(r['Quality']) + 1) * 2)]
        if not point:
            raise SystemExit(f'{i}: no repair price for class {kind}, subclass {sub}, level {r["ItemLevel"]}')
        out[str(i)] = [most, int(point) if point == int(point) else round(point, 2)]
    return out


def main():
    args = sys.argv[1:]
    if '--check' in args:
        have = json.loads(OUT.read_text(encoding='utf-8')) if OUT.exists() else {}
        if [int(i) for i in have] != gear() or any(v != 0 and not (v[0] > 0 and v[1] > 0) for v in have.values()):
            raise SystemExit('Durability is out of date: run python3 scripts/build_durability.py')
        print('durability up to date')
        return
    if '--export' in args:
        export(*args[args.index('--export') + 1:][:2])
        return
    with tempfile.TemporaryDirectory() as tmp:
        data = durability(args[args.index('--raw') + 1] if '--raw' in args else tmp)
    OUT.write_text(json.dumps(data, separators=(',', ':')), encoding='utf-8')
    print('wrote', OUT.relative_to(ROOT), len(data))


if __name__ == '__main__':
    main()
