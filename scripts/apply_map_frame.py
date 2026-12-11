"""Stamp the shared map frame (src/assets/map-frame.png, owner's, transparent centre) onto zone map art.

Owner 2026-12-11: every zone map carries the same frame; new art is generated with or without its own frame and
gets this one on top. The frame is scaled to the map size and alpha-composited into the PNG, so the map keeps its
size and place coordinates do not move.

    python3 scripts/apply_map_frame.py src/assets/<zone>.png [...]
"""
import sys
from pathlib import Path
from PIL import Image

FRAME = Path(__file__).resolve().parents[1] / 'src' / 'assets' / 'map-frame.png'


def apply(path):
    art = Image.open(path).convert('RGBA')
    frame = Image.open(FRAME).convert('RGBA').resize(art.size, Image.LANCZOS)
    Image.alpha_composite(art, frame).convert('RGB').save(path, optimize=True)


if __name__ == '__main__':
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    for p in sys.argv[1:]:
        apply(p)
        print('framed', p)
