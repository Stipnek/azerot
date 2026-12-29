"""Draw a zone's places and roads (with their waypoints) over its map art, with a 5% grid, to place road waypoints by eye
along the real Classic roads (docs/quests/MACHINE.md, roads). A tool for people, not a test.

  python3 scripts/draw_zone_roads.py elwynn        -> test-results/zone-roads/elwynn.png
"""
import json
import re
import sys
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
zone = sys.argv[1]
data = json.loads((ROOT / f'src/quests/zones/{zone}.json').read_text(encoding='utf-8'))
arts = dict(re.findall(r"(\w+): \{ file: '([^']+)'", (ROOT / 'src/core/world-maps.js').read_text(encoding='utf-8')))
art = arts.get(data['map']['key']) or next(f for k, f in arts.items() if k.startswith(zone))
im = Image.open(ROOT / 'src/assets' / art).convert('RGB')
w, h = im.size
dr = ImageDraw.Draw(im)
P = lambda x, y: (x * w / 100, y * h / 100)
for g in range(0, 101, 5):
    col = (255, 255, 255) if g % 10 == 0 else (150, 150, 150)
    dr.line([P(g, 0), P(g, 100)], fill=col)
    dr.line([P(0, g), P(100, g)], fill=col)
    dr.text(P(g, 0.5), str(g), fill=(255, 255, 0))
    dr.text(P(0.3, g), str(g), fill=(255, 255, 0))
places = data['places']
for r in data['roads']:
    if r[2:] == ['portal']:
        continue
    pts = [P(places[r[0]]['x'], places[r[0]]['y'])] + [P(*p) for p in (r[2] if len(r) > 2 else [])] + [P(places[r[1]]['x'], places[r[1]]['y'])]
    dr.line(pts, fill=(255, 0, 0), width=3)
for k, p in places.items():
    x, y = P(p['x'], p['y'])
    dr.ellipse([x - 6, y - 6, x + 6, y + 6], fill=(0, 200, 255))
    dr.text((x + 8, y - 6), k, fill=(255, 255, 255), stroke_width=2, stroke_fill=(0, 0, 0))
out = ROOT / 'test-results' / 'zone-roads'
out.mkdir(parents=True, exist_ok=True)
im.save(out / f'{zone}.png')
print(out / f'{zone}.png')
