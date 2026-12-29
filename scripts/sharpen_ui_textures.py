"""Sharp interface textures for phones (owner 2026-12-24: «одобряю улучшение через ai»): the WoW Classic 1.12 frames, buttons and
slots are 1x pictures, a phone shows them at 3x, so their edges were stairs. Same tool and same mix as the zone maps
(scripts/sharpen_zone_maps.py): Real-ESRGAN x4plus, brought to x3 and blended 50/50 with the original; transparency is only stretched.

Inputs: every texture of FILES in scripts/build_elite_frame.py (src/assets/ui) except KEEP, the dungeon entrance (build_game.py), the talent window art (src/assets/talents) and
every icon (src/assets/icons; for new ones --missing, about a second and a half each).
Output: <folder>/sharp/<name>.webp, exactly 3x its source. The originals stay: they are the source and the proof of 1.12. A frame of four
quarters is put together first and cut after, so no seam appears. After a run: build_elite_frame.py and build_talent_window.py.
Slices of `border-image` count pixels of the picture: in the styles they are 3x the 1.12 numbers.
Not run by the build or CI: it needs PyTorch, spandrel and the model weights (see sharpen_zone_maps.py for the commands).

  /tmp/up/bin/python scripts/sharpen_ui_textures.py --model RealESRGAN_x4plus.pth [close-button ...]
"""
import argparse
from pathlib import Path

import numpy as np
from PIL import Image
from spandrel import ModelLoader

from build_elite_frame import FILES, KEEP, UI
from icon_assets import DIR as ICONS
from sharpen_zone_maps import MIX, SCALE, upscale

TALENTS = UI.parent / 'talents'
QUARTERS = {'merchant': ('merchant-topleft', 'merchant-topright', 'merchant-botleft', 'merchant-botright'),
            'character': ('character-topleft', 'character-topright', 'character-botleft', 'character-botright')}
PAD = 8  # source pixels around a picture, so the network does not smear its edge


def sharpen(model, im, wrap=False):
    """x3 of an RGBA picture; `wrap`: it repeats down the window (a bag row), so its edge continues itself."""
    a = np.asarray(im.convert('RGBA'))
    a = np.pad(a, ((PAD, PAD), (0, 0), (0, 0)), mode='wrap' if wrap else 'edge')
    a = np.pad(a, ((0, 0), (PAD, PAD), (0, 0)), mode='edge')
    src = Image.fromarray(a, 'RGBA')
    size = (src.width * SCALE, src.height * SCALE)
    base = Image.new('RGBA', src.size, '#000')
    base.alpha_composite(src)
    base = base.convert('RGB')
    rgb = Image.blend(base.resize(size, Image.BICUBIC), upscale(model, base).resize(size, Image.LANCZOS), MIX)
    alpha = np.asarray(src.getchannel('A').resize(size, Image.BICUBIC)).astype(float)
    rgb = np.where(alpha[..., None] > 8, np.asarray(rgb) * 255. / np.maximum(alpha[..., None], 1), 0).clip(0, 255)  # take the black ground off
    out = Image.fromarray(np.dstack([rgb, alpha]).round().astype(np.uint8), 'RGBA')
    p = PAD * SCALE
    return out.crop((p, p, out.width - p, out.height - p))


def save(im, folder, name):
    dest = folder / 'sharp' / (name + '.webp')
    dest.parent.mkdir(exist_ok=True)
    im.save(dest, quality=88, method=6, alpha_quality=95)
    print(dest.name, im.size, dest.stat().st_size, flush=True)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--model', required=True, help='RealESRGAN_x4plus.pth')
    ap.add_argument('names', nargs='*', help='texture names without the extension (default: all)')
    ap.add_argument('--missing', action='store_true', help='only the pictures without a sharp copy')
    a = ap.parse_args()
    model = ModelLoader().load_from_file(a.model).eval()
    quarters = {q for four in QUARTERS.values() for q in four}
    for four in QUARTERS.values():
        if a.names and not set(four) & set(a.names) or a.missing and all((UI / 'sharp' / (n + '.webp')).exists() for n in four):
            continue
        spots = ((0, 0), (256, 0), (0, 256), (256, 256))
        whole = Image.new('RGBA', (384, 512))
        parts = [Image.open(UI / (n + '.png')).convert('RGBA') for n in four]
        for im, at in zip(parts, spots):
            whole.paste(im, at)
        whole = sharpen(model, whole)
        for name, im, (x, y) in zip(four, parts, spots):
            save(whole.crop((x * SCALE, y * SCALE, (x + im.width) * SCALE, (y + im.height) * SCALE)), UI, name)
    singles = [(UI, f) for f in dict.fromkeys(FILES.values()) if f not in KEEP] + [(UI, 'dungeon-entrance.png')] + [(TALENTS, 'frame.png'), (TALENTS, 'rank.png')] + [(ICONS, p.name) for p in sorted(ICONS.glob('*.jpg'))]
    for folder, file in singles:
        name = Path(file).stem
        if name in quarters or a.names and name not in a.names or a.missing and (folder / 'sharp' / (name + '.webp')).exists():
            continue
        save(sharpen(model, Image.open(folder / file), wrap=name == 'bag-row'), folder, name)


if __name__ == '__main__':
    main()
