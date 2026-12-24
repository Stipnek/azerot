"""Build the WoW Classic talent window data from src/talents and vendored art.

Inputs (owner decision 2026-11-27: original Classic look, one window for every class):
  src/talents/<class>.json      trees: background id, live rules, node rows/cols/icons
  src/assets/talents/frame.png  Classic talent frame (384x512), rank.png rank border
                                (the game gets their 3x copies in sharp/, scripts/sharpen_ui_textures.py)
  src/assets/talents/bg-<id>.jpg Wowhead classic talent backgrounds
  src/assets/icons/<name>.jpg   talent icons: the 56x56 icons of the whole game, only their names go into the data
Output: src/generated/talent-window.json, the TALENT_WINDOW literal; the build inlines it at __AZEROT_DATA_TALENT_WINDOW__
in script-06 (the game fetches nothing). The window code (TALENT_WINDOW_BEGIN ... TALENT_WINDOW_END) lives in src/scripts/script-06/330-hero-tab.js.
To add a class: add src/talents/<class>.json with its backgrounds and node layout, vendor the art, rerun.
Run: python3 scripts/build_talent_window.py [--check]
World of Warcraft artwork is copyright Blizzard Entertainment (see src/assets/talents/NOTICE.md); no licence is granted.
"""
import base64
import json
import sys
from pathlib import Path

from build_elite_frame import sharp

ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / 'src/assets/talents'
OUT = ROOT / 'src/generated/talent-window.json'


def uri(path):
    return 'data:image/' + {'.webp': 'webp', '.jpg': 'jpeg'}[path.suffix] + ';base64,' + base64.b64encode(path.read_bytes()).decode('ascii')


def window_data():
    classes = {}
    for path in sorted((ROOT / 'src/talents').glob('*.json')):
        spec = json.loads(path.read_text(encoding='utf-8'))
        trees = []
        for tree in spec['trees']:
            bg = ART / ('bg-%d.jpg' % tree['background'])
            if not bg.exists():
                raise SystemExit('Missing background ' + bg.name)
            nodes = []
            for node in tree['nodes']:
                if not (ART.parent / 'icons' / (node['icon'] + '.jpg')).exists():
                    raise SystemExit('Missing icon %s (scripts/icon_assets.py)' % node['icon'])
                if not (1 <= node['row'] <= 7 and 1 <= node['col'] <= 4):
                    raise SystemExit('Node outside the 7x4 grid: ' + node['id'])
                nodes.append({k: node[k] for k in ('id', 'row', 'col', 'icon', 'max', 'name', 'req', 'baseline') if k in node})
            trees.append({'id': tree['id'], 'name': tree['name'], 'live': tree.get('live'), 'bg': uri(bg), 'nodes': nodes})
        classes[spec['class']] = {'trees': trees}
    return {'art': {'frame': uri(sharp(ART / 'frame.png')), 'rank': uri(sharp(ART / 'rank.png'))}, 'classes': classes}


def build():
    data = json.dumps(window_data(), ensure_ascii=False, separators=(',', ':'))
    if '</script' in data.lower():
        raise SystemExit('Unsafe data')
    return data


if __name__ == '__main__':
    text = build()
    if '--check' in sys.argv:
        if not OUT.exists() or OUT.read_text(encoding='utf-8') != text:
            raise SystemExit('Talent window data is out of date: run python3 scripts/build_talent_window.py')
        print('talent window data up to date')
    else:
        OUT.write_text(text, encoding='utf-8')
        print('wrote', OUT.relative_to(ROOT), len(text), 'bytes')
