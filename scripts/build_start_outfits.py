"""STAT-01 E2v, decision 13: the Classic starting outfit of every race and class of the game, as items of the game.

Owner 2026-12-13: «Разрешу wago.tools, делай по расе и классу».
Sources (network only with --refresh):
  1. wago.tools CharStartOutfit (the client table «race, class, sex -> items»), build CLASSIC_BUILD of Classic Era, whose
     starting outfits are those of 1.12. Every item must exist in the pinned MaNGOS Zero item_template (1.12): an item that
     does not is not a 1.12 starting item and stops the build.
  2. Wowhead Classic item tooltips (ruRU name and numbers, English name), parsed by scripts/loot_extract.py and turned into
     game items by scripts/build_quest_data.py (the same records as quest rewards).
The armor, damage and speed of every item are checked against item_template.
Snapshot: scripts/data/classic-start-outfits.json (table rows and tooltips). Output: src/generated/start-outfits.json,
{race: {class: [item]}} with the items a hero wears (shirts left out: decision 3 of LOOT-01; food, water, ammunition and the
hearthstone are not equipment and wait for the consumables of decisions 14-18).
Run: python3 scripts/build_start_outfits.py [--refresh] [--check]
"""
import argparse
import csv
import io
import json
import sys
import tempfile
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import loot_extract  # noqa: E402
import build_quest_data  # noqa: E402
import build_classic_data  # noqa: E402

CLASSIC_BUILD = '1.15.9.71313'
TABLE_URL = 'https://wago.tools/db2/CharStartOutfit/csv?build=' + CLASSIC_BUILD
SNAPSHOT = ROOT / 'scripts' / 'data' / 'classic-start-outfits.json'
OUT = ROOT / 'src' / 'generated' / 'start-outfits.json'
RACE_IDS = {1: 'human', 3: 'dwarf', 4: 'nelf', 7: 'gnome'}  # the game's races (script-06/010 RACES); Horde later
CLASS_IDS = {v: k for k, v in build_classic_data.CLASS_IDS.items()}


def refresh():
    req = urllib.request.Request(TABLE_URL, headers={'User-Agent': 'azerot-data-build/1.0'})
    with urllib.request.urlopen(req, timeout=60) as r:
        rows = list(csv.DictReader(io.StringIO(r.read().decode('utf-8'))))
    outfits = {}
    for row in rows:
        race, cls = int(row['RaceID']), int(row['ClassID'])
        if race not in RACE_IDS or cls not in CLASS_IDS:
            continue
        items = [int(row['ItemID_%d' % i]) for i in range(24) if row['ItemID_%d' % i] != '0']
        key = RACE_IDS[race] + '.' + CLASS_IDS[cls]
        if key in outfits and sorted(outfits[key]) != sorted(items):
            raise SystemExit(f'{key}: the two sexes start with different items')
        outfits[key] = items
    cache = Path(tempfile.gettempdir()) / 'azerot-start-outfits'
    cache.mkdir(parents=True, exist_ok=True)
    tips = {}
    for iid in sorted({i for v in outfits.values() for i in v}):
        ru = loot_extract.get(loot_extract.TIP.format(id=iid, loc=7), cache, f'tip-{iid}-7', wiki=False)
        en = loot_extract.get(loot_extract.TIP.format(id=iid, loc=0), cache, f'tip-{iid}-0', wiki=False)
        tips[str(iid)] = {'ru': ru, 'en': (en or {}).get('name')}
    SNAPSHOT.write_text(json.dumps({'source': TABLE_URL, 'outfits': dict(sorted(outfits.items())), 'tooltips': tips},
                                   ensure_ascii=False, indent=1) + '\n', encoding='utf-8')


def build(raw=None):
    snap = json.loads(SNAPSHOT.read_text(encoding='utf-8'))
    texts = build_classic_data.fetch(Path(raw) if raw else Path(tempfile.mkdtemp()))
    known = {int(r['entry']): r for r in build_classic_data.sql_rows(texts['item_template'], 'item_template')}
    out = {}
    for key, ids in snap['outfits'].items():
        race, cls = key.split('.')
        missing = [i for i in ids if i not in known]
        if missing:
            raise SystemExit(f'{key}: items {missing} are not in MaNGOS Zero item_template (not 1.12)')
        kit = []
        for iid in ids:
            tip = snap['tooltips'][str(iid)]
            it = loot_extract.parse_tooltip(tip['ru'])
            it['englishName'] = tip['en']
            item = build_quest_data.loot_item(iid, it)
            if item['kind'] == 'gear':
                r = known[iid]  # the tooltip's numbers are the 1.12 numbers
                same = item.get('block', 0) == (int(r['block']) if item.get('shield') else 0) and item.get('armorFlat', 0) == int(r['armor']) and (not item.get('dmg') or (item['dmg'] == [int(float(r['dmg_min1'])), int(float(r['dmg_max1']))]
                                                                                              and abs(item['speed'] - int(r['delay']) / 1000) < 1e-9))
                if not same:
                    raise SystemExit(f'{key}: item {iid} differs from MaNGOS Zero item_template')
                kit.append(item)
        out.setdefault(race, {})[cls] = kit
    return out


def main():
    parser = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    parser.add_argument('--refresh', action='store_true', help='download the table and tooltips again into ' + str(SNAPSHOT.relative_to(ROOT)))
    parser.add_argument('--raw', help='directory for the downloaded MaNGOS Zero SQL files')
    parser.add_argument('--check', action='store_true', help='fail if the committed output differs from a fresh build')
    args = parser.parse_args()
    if args.refresh:
        refresh()
    text = json.dumps(build(args.raw), ensure_ascii=False, separators=(',', ':'))
    if args.check:
        if not OUT.exists() or OUT.read_text(encoding='utf-8') != text:
            raise SystemExit(f'{OUT.relative_to(ROOT)} differs from a fresh build: run python3 scripts/build_start_outfits.py')
    else:
        OUT.write_text(text, encoding='utf-8')
    print(f'{OUT.relative_to(ROOT)}: {len(text.encode())} bytes')


if __name__ == '__main__':
    sys.exit(main())
