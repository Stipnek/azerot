"""Original WoW Classic 1.12 zone maps for the game's zone art (owner 2026-12-11: «ставим оригинальные карты из wow»).

A Classic zone map is 12 tiles of 256x256 (<Zone>1..12, 4 columns x 3 rows) showing the unexplored zone, plus one
exploration overlay per subzone drawn on top at its rectangle (scripts/data/classic-worldmap-overlays.json). The
visible map is the top-left 1002x668 of the 1024x768 tile grid. The result is the fully explored map, as with a
«reveal map» addon. Coordinates on it are the usual Classic map coordinates (percent of width and height), so places
can be set from Wowhead / warcraft.wiki.gg coordinates directly.

Textures: Gethe/wow-ui-textures, branch classic, folder WorldMap/ (not vendored; pass the checkout):

    git clone --depth 1 --branch classic --filter=blob:none --sparse https://github.com/Gethe/wow-ui-textures
    git -C wow-ui-textures sparse-checkout set --no-cone /WorldMap/Elwynn/ ...
    python3 scripts/build_classic_maps.py --textures wow-ui-textures [Zone ...]

The game shows the sharp 3x WebP made from this PNG: after rebuilding a map, rerun scripts/sharpen_zone_maps.py for it.
"""
import argparse
import json
import math
from pathlib import Path
from PIL import Image

from build_quest_data import CONTINENT_CUT, CONTINENT_SIZE

ROOT = Path(__file__).resolve().parents[1]
OVERLAYS = ROOT / 'scripts' / 'data' / 'classic-worldmap-overlays.json'
# Classic texture folder -> game asset (src/assets); the two last ones have no zone in the game yet.
TARGETS = {
    'Elwynn': 'elwynn.png', 'Redridge': 'redridge.png', 'Westfall': 'westfall.png', 'Duskwood': 'duskwood.png',
    'Wetlands': 'wetlands.png', 'Tirisfal': 'tirisfal-glades.png', 'Hilsbrad': 'hillsbrad.png', 'Alterac': 'alterac.png',
    'LochModan': 'loch-modan.png', 'Arathi': 'arathi.png', 'Stranglethorn': 'stranglethorn.png', 'Silverpine': 'silverpine.png', 'DunMorogh': 'dun-morogh.png', 'Badlands': 'badlands.png', 'DeadwindPass': 'deadwind-pass.png', 'SwampOfSorrows': 'swamp-of-sorrows.png', 'Teldrassil': 'teldrassil.png', 'Darkshore': 'darkshore.png', 'Moonglade': 'moonglade.png',
}
# The continent maps (WorldMap/Azeroth and Kalimdor, no overlays), cut to the land: 334x668, a 1:2 strip for the phone window of the world map.
# Classic folder -> continent; where its picture is cut: CONTINENT_CUT and CONTINENT_SIZE of scripts/build_quest_data.py.
CONTINENTS = {'Azeroth': 'eastern-kingdoms', 'Kalimdor': 'kalimdor'}
CONTINENT_WIDTH, WIDTH = CONTINENT_SIZE
HEIGHT, TILE = 668, 256


def build(textures, zone):
    folder = Path(textures) / 'WorldMap' / zone
    files = {p.name.lower(): p for p in folder.iterdir()}

    def tile(name):
        path = files.get(name.lower() + '.png')
        if not path:
            raise SystemExit(f'{zone}: missing texture {name}')
        return Image.open(path).convert('RGBA')

    canvas = Image.new('RGBA', (TILE * 4, TILE * 3))
    for i in range(12):
        canvas.alpha_composite(tile(f'{zone}{i + 1}'), ((i % 4) * TILE, (i // 4) * TILE))
    for name, w, h, x, y in [] if zone in CONTINENTS else json.loads(OVERLAYS.read_text(encoding='utf-8'))[zone]:
        across = math.ceil(w / TILE)
        for j in range(math.ceil(h / TILE)):
            for k in range(across):
                canvas.alpha_composite(tile(f'{name}{j * across + k + 1}'), (x + k * TILE, y + j * TILE))
    name, left = (CONTINENTS[zone] + '.png', CONTINENT_CUT[CONTINENTS[zone]]) if zone in CONTINENTS else (TARGETS[zone], 0)
    out = ROOT / 'src' / 'assets' / name
    box = (left, 0, left + CONTINENT_WIDTH, HEIGHT) if zone in CONTINENTS else (0, 0, WIDTH, HEIGHT)
    canvas.crop(box).convert('RGB').save(out, optimize=True)
    print('built', out.relative_to(ROOT))


if __name__ == '__main__':
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--textures', required=True, help='checkout of Gethe/wow-ui-textures, branch classic')
    ap.add_argument('zones', nargs='*', help='Classic folder names (default: all)')
    args = ap.parse_args()
    for z in args.zones or [*TARGETS, 'Azeroth']:
        build(args.textures, z)
