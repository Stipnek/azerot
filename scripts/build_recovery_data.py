"""Health and mana outside battle: the food and water a new hero starts with and what a mage conjures (Classic 1.12).

Sources (no network but the pinned MaNGOS Zero SQL of scripts/build_classic_data.py):
  start     the client table CharStartOutfit (scripts/data/classic-start-outfits.json); how many — MaNGOS Zero b7fface,
            src/game/Object/Player.cpp, Player::Create: food (spell category 11) by 4, drink (category 59) by 2.
  conjured  the mage's level of every rank — Wowhead Classic tooltips (scripts/data/classic-class-spell-tooltips.json);
            the level to eat it and its spell — item_template. The item's numbers are those of the ordinary food with the same
            spell (field meal of src/generated/quest-data.json). A rank whose spell no item of the game has is left out.
Output: src/generated/recovery.json {start: {race: {class: [[item, count]]}}, conjured: {health|mana: [{from, level, amount, secs}]}}.
Run after build_quest_data.py: python3 scripts/build_recovery_data.py [--raw DIR] [--check]
"""
import argparse
import json
import re
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import build_classic_data  # noqa: E402

OUT = ROOT / 'src' / 'generated' / 'recovery.json'
OUTFITS = ROOT / 'scripts' / 'data' / 'classic-start-outfits.json'
TOOLTIPS = ROOT / 'scripts' / 'data' / 'classic-class-spell-tooltips.json'
QUEST_DATA = ROOT / 'src' / 'generated' / 'quest-data.json'
FOOD, DRINK = 11, 59  # item_template.spellcategory_1
START = {FOOD: 4, DRINK: 2}
# Conjured items by rank (Conjure Food, Conjure Water)
CONJURED = {'health': ('Conjure Food', [5349, 1113, 1114, 1487, 8075, 8076, 22895]), 'mana': ('Conjure Water', [5350, 2288, 2136, 3772, 8077, 8078, 8079])}


def build(raw=None):
    texts = build_classic_data.fetch(Path(raw) if raw else Path(tempfile.mkdtemp()))
    template = {int(r['entry']): r for r in build_classic_data.sql_rows(texts['item_template'], 'item_template')}
    items = json.loads(QUEST_DATA.read_text(encoding='utf-8'))['items']
    start = {}
    for key, ids in json.loads(OUTFITS.read_text(encoding='utf-8'))['outfits'].items():
        race, cls = key.split('.')
        meals = [[i, START[int(template[i]['spellcategory_1'])]] for i in ids if template[i]['class'] == '0' and int(template[i]['spellcategory_1']) in START]
        for i, _ in meals:
            if 'meal' not in items.get(str(i), {}):
                raise SystemExit(f'{key}: item {i} is not a food item of the game')
        start.setdefault(race, {})[cls] = meals
    numbers = {}  # spell of ordinary food -> [amount, seconds]
    for i, item in items.items():
        if item.get('meal') and int(i) in template:
            spell = template[int(i)]['spellid_1']
            if numbers.setdefault(spell, item['meal']) != item['meal']:
                raise SystemExit(f'spell {spell}: two amounts')
    tips = json.loads(TOOLTIPS.read_text(encoding='utf-8'))
    tips = [t for t in tips.get('spells', tips).values() if isinstance(t, dict)]
    conjured = {}
    for kind, (name, ids) in CONJURED.items():
        levels = sorted({int(re.search(r'Requires level (\d+)', t['text']).group(1)) for t in tips if t.get('name') == name})
        out = conjured[kind] = []
        for level, i in zip(levels, ids):
            meal = numbers.get(template[i]['spellid_1'])
            if meal:
                out.append({'from': level, 'level': int(template[i]['RequiredLevel']), 'amount': meal[0], 'secs': meal[1]})
        if len(out) < 4 or [r['from'] for r in out] != levels[:len(out)]:
            raise SystemExit(f'{name}: ranks {levels}, numbers for {out}')
    return {'start': start, 'conjured': conjured}


def main():
    parser = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    parser.add_argument('--raw', help='directory for the downloaded MaNGOS Zero SQL files')
    parser.add_argument('--check', action='store_true', help='fail if the committed output differs from a fresh build')
    args = parser.parse_args()
    text = json.dumps(build(args.raw), ensure_ascii=False, separators=(',', ':'))
    if args.check:
        if not OUT.exists() or OUT.read_text(encoding='utf-8') != text:
            raise SystemExit(f'{OUT.relative_to(ROOT)} differs from a fresh build: run python3 scripts/build_recovery_data.py')
    else:
        OUT.write_text(text, encoding='utf-8')
    print(f'{OUT.relative_to(ROOT)}: {len(text.encode())} bytes')


if __name__ == '__main__':
    sys.exit(main())
