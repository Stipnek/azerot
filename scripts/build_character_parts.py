"""Pieces of the 1.12 bag and stat box for the equipment window (owner 2026-12-24: the bag is 8 cells wide, the stats stand under the hero).

The bag frame of WoW is 4 cells wide, so the same texture is laid out for 8: the head and the foot keep their left and right ends
and repeat the middle, a row repeats the pair of cells. Nothing is drawn by hand. The stat box is the three parts that
PaperDollFrame.xml puts on top of each other (TexCoords 0-.125, .125-.195 stretched, .484-.609 of the height, 0-.898 of the width).

Inputs in src/assets/ui (names in NOTICE.md): bag-components.png, stat-background.png
Outputs beside them: bag-head.png, bag-row.png, bag-foot.png, bag-empty.png, stat-box.png
Not run by the build or CI (needs Pillow); after it run scripts/build_elite_frame.py.
Run: python3 scripts/build_character_parts.py
"""
from pathlib import Path

from PIL import Image

UI = Path(__file__).resolve().parents[1] / 'src/assets/ui'
WIDTH, PAIR = 360, 84  # 14 px of the left edge, 8 cells of 42 px, 10 px of the right edge; two cells


def tiled(piece, width):
    """The piece repeated to the width, every second one mirrored so that the seams do not show."""
    out, x, turn = Image.new('RGBA', (width, piece.height)), 0, False
    while x < width:
        out.paste(piece.transpose(Image.Transpose.FLIP_LEFT_RIGHT) if turn else piece, (x, 0))
        x, turn = x + piece.width, not turn
    return out


def row(bag, top, height):
    """One row of the cells: 64 is the left edge of the frame in the texture, 120 the second pair of cells, 246 the right edge."""
    out = Image.new('RGBA', (WIDTH, height))
    out.paste(bag.crop((64, top, 78, top + height)), (0, 0))
    for x in range(14, 14 + 4 * PAIR, PAIR):
        out.paste(bag.crop((120, top, 120 + PAIR, top + height)), (x, 0))
    out.paste(bag.crop((246, top, 256, top + height)), (WIDTH - 10, 0))
    return out


def head(bag):
    """The portrait ring, the title strip and the leather under it (46 px); the right corner is the corner of the foot turned over."""
    out = Image.new('RGBA', (WIDTH, 46))
    out.paste(bag.crop((64, 2, 126, 48)), (0, 0))
    out.paste(tiled(bag.crop((126, 2, 218, 48)), WIDTH - 62 - 10), (62, 0))
    out.paste(bag.crop((246, 30, 256, 48)).resize((10, 46)), (WIDTH - 10, 0))
    corner = bag.crop((246, 170, 256, 179)).transpose(Image.Transpose.FLIP_TOP_BOTTOM)
    top = next(y for y in range(46) if out.getpixel((200, y))[3])
    out.paste(Image.new('RGBA', (10, top)), (WIDTH - 10, 0))
    out.paste(corner, (WIDTH - 10, top))
    return out


def main():
    bag = Image.open(UI / 'bag-components.png').convert('RGBA')
    stat = Image.open(UI / 'stat-background.png').convert('RGBA')
    box = Image.new('RGBA', (115, 84))
    box.paste(stat.crop((0, 0, 115, 16)), (0, 0))
    box.paste(stat.crop((0, 16, 115, 25)).resize((115, 53)), (0, 16))
    box.paste(stat.crop((0, 62, 115, 77)), (0, 69))
    leather = bag.crop((114, 128, 158, 160)).resize((56, 41), Image.Resampling.BICUBIC)
    for name, image in {'bag-head': head(bag), 'bag-row': row(bag, 181, 41), 'bag-foot': row(bag, 169, 10),
                        'bag-empty': tiled(leather, 336), 'stat-box': box}.items():
        image.save(UI / (name + '.png'), optimize=True)
        print(name + '.png', image.size)


if __name__ == '__main__':
    main()
