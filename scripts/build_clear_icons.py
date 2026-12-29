"""Icons that stand in a line of text and in the journal, without their black background (owner 2026-12-27: «зачистка иконок типа мечей от фона чёрного»).

src/assets/icons/clear/<name>.png: the sharp 3x picture of the icon (src/assets/icons/sharp/<name>.webp) unchanged, only the black joined to the edge of the icon is transparent; a pixel at the
border of the drawing keeps its colour and gets a part of its opacity, so there is no dark rim. Black inside the drawing stays. In slots the icons keep their background, as in Classic.
Names: SIGNS below and the quest things to gather (GATHER icons of src/quests/zones) that have such a background.
Run: python3 scripts/build_clear_icons.py (needs Pillow). The build takes them by the name clear_<name> (scripts/icon_assets.py)."""
import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
ICONS = ROOT / 'src/assets/icons'
SIGNS = ('ability_dualwield', 'inv_misc_note_01', 'inv_tradeskillitem_03', 'inv_misc_key_14')
SKIP = {'inv_ammo_bullet_02', 'inv_misc_wrench_01', 'inv_torch_lit'}  # a glow around the drawing: it would be cut in pieces
DARK, SOLID = 30, 96  # the brightest channel: up to DARK a pixel is background, from SOLID it is the drawing


def clear(path):
    im = Image.open(path).convert('RGB')
    w, h = im.size
    px = im.load()
    light = [[max(px[x, y]) for x in range(w)] for y in range(h)]
    todo = [(x, y) for x in range(w) for y in range(h) if (x in (0, w - 1) or y in (0, h - 1)) and (light[y][x] <= DARK or min(x, w - 1 - x) + min(y, h - 1 - y) < 9)]  # the corners of the icon are cut anyway
    back = set(todo)
    near = lambda x, y: ((x + a, y + b) for a in (-1, 0, 1) for b in (-1, 0, 1) if (a or b) and 0 <= x + a < w and 0 <= y + b < h)
    while todo:
        for q in near(*todo.pop()):
            if q not in back and light[q[1]][q[0]] <= DARK:
                back.add(q)
                todo.append(q)
    out = Image.new('RGBA', (w, h))
    to = out.load()
    for y in range(h):
        for x in range(w):
            if (x, y) in back:
                continue
            v, a = light[y][x], 255
            if v < SOLID and any(q in back for q in near(x, y)):
                a = round(255 * (v - DARK / 2) / (SOLID - DARK / 2))
            to[x, y] = tuple(min(255, round(c * 255 / max(a, 128))) for c in px[x, y]) + (a,)
    return out, len(back) / (w * h)


def main():
    names = set(SIGNS)
    for zone in (ROOT / 'src/quests/zones').glob('*.json'):
        for q in json.loads(zone.read_text(encoding='utf-8'))['game']:
            if q.get('gather', {}).get('icon'):
                names.add(q['gather']['icon'])
    (ICONS / 'clear').mkdir(exist_ok=True)
    for old in (ICONS / 'clear').glob('*.png'):
        old.unlink()
    for name in sorted(names - SKIP):
        im, share = clear(ICONS / 'sharp' / (name + '.webp'))
        if name in SIGNS or share > .08:
            im.save(ICONS / 'clear' / (name + '.png'), optimize=True)
            print(name, f'{share:.0%}')


if __name__ == '__main__':
    main()
