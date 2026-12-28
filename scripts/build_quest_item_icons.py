"""Icons of the items a quest asks for (collect goals): scripts/data/quest-item-icons.json, item id -> icon of the Classic client.

The ids come from the needs of scripts/data/classic-quest-numbers.json, the icon from the Wowhead Classic tooltip of the item (nether.wowhead.com).
Run after quest_numbers.py for a new zone; items already in the file are not asked again. build_quest_data.py puts the icon into the goal.
"""
import json
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'scripts/data/quest-item-icons.json'


def icon(item):
    req = urllib.request.Request(f'https://nether.wowhead.com/classic/tooltip/item/{item}', headers={'User-Agent': 'Mozilla/5.0'})
    with urllib.request.urlopen(req, timeout=30) as r:
        return item, json.load(r)['icon'].lower()


def main():
    numbers = json.loads((ROOT / 'scripts/data/classic-quest-numbers.json').read_text(encoding='utf-8'))
    have = json.loads(OUT.read_text(encoding='utf-8')) if OUT.is_file() else {}
    used = {str(g.get('classic')) for f in (ROOT / 'src/quests/zones').glob('*.json') for g in json.loads(f.read_text(encoding='utf-8'))['game']}
    quests = numbers.get('quests', numbers)
    want = sorted({str(n['item']) for q in used for n in (quests.get(q) or {}).get('needs', []) if 'item' in n})
    with ThreadPoolExecutor(8) as pool:
        have.update(pool.map(icon, [i for i in want if i not in have]))
    OUT.write_text('{\n' + ',\n'.join(f' "{i}": "{have[i]}"' for i in sorted(want, key=int)) + '\n}\n', encoding='utf-8')
    print(f'{len(want)} quest items; icons to vendor:', ' '.join(sorted({have[i] for i in want if not (ROOT / f"src/assets/icons/{have[i]}.jpg").is_file()})))


if __name__ == '__main__':
    sys.exit(main())
