"""Draws places.json (and with a socket the spawn points of all creatures, white) on the Classic map of Dun Morogh: python3 docs/evidence/dun-morogh-2026-12-24/draw.py [SOCKET] -> roads.webp"""
import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw

HERE, ROOT = Path(__file__).resolve().parent, Path(__file__).resolve().parents[3]
data = json.loads((HERE / 'places.json').read_text(encoding='utf-8'))
im = Image.open(ROOT / 'src/assets/dun-morogh.png').convert('RGB')
im = im.resize((im.width * 2, im.height * 2), Image.LANCZOS)
dr, P = ImageDraw.Draw(im), lambda x, y: (x * im.width / 100, y * im.height / 100)
if len(sys.argv) > 1:
    sys.path.insert(0, str(ROOT / 'scripts'))
    from build_creature_spells import sql
    for x, y in sql(sys.argv[1], 'select position_x, position_y from creature where map = 0 and patch_min <= 10 and patch_max >= 10 and position_x between -7160 and -3877 and position_y between -3123 and 1802'):
        a, b = P(100 * (1802.0833 - float(y)) / 4925, 100 * (-3877.0833 - float(x)) / 3283.33)
        dr.ellipse([a - 2, b - 2, a + 2, b + 2], fill=(255, 255, 255))
for a, b, way in data['roads']:
    pts = [P(data['places'][a]['x'], data['places'][a]['y']), *(P(*w) for w in way), P(data['places'][b]['x'], data['places'][b]['y'])]
    dr.line(pts, fill=(220, 0, 0), width=4)
for k, p in data['places'].items():
    x, y = P(p['x'], p['y'])
    dr.ellipse([x - 8, y - 8, x + 8, y + 8], fill=(0, 200, 255), outline=(0, 0, 0))
    dr.text((x + 10, y - 7), k[3:], fill=(255, 255, 255), stroke_width=3, stroke_fill=(0, 0, 0), font_size=18)
im.crop((260, 330, 1820, 1140)).save(HERE / 'roads.webp', quality=82)
