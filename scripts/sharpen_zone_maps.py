"""Sharp zone maps for the phone zoom (owner 2026-12-11): each original Classic zone map (src/assets/<zone>.png, 1002x668,
scripts/build_classic_maps.py) is upscaled x4 by Real-ESRGAN (RealESRGAN_x4plus), brought to x3 (3006x2004) and blended
50/50 with the original stretched x3, so lines and letters are crisp and the painted texture stays (the owner chose 50/50
over the pure network result, «бездушный», and 70/30). Written as src/assets/<zone>.webp; the game shows the WebP, the
PNG stays the source. Not run by the build or CI: it needs PyTorch, spandrel and the model weights.

  python3 -m venv /tmp/up && /tmp/up/bin/pip install torch spandrel pillow numpy
  curl -LO https://github.com/xinntao/Real-ESRGAN/releases/download/v0.1.0/RealESRGAN_x4plus.pth
  /tmp/up/bin/python scripts/sharpen_zone_maps.py --model RealESRGAN_x4plus.pth [elwynn.png ...]
"""
import argparse
import time
from pathlib import Path

import numpy as np
import torch
from PIL import Image
from spandrel import ModelLoader

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / 'src' / 'assets'
SCALE, MIX, QUALITY, TILE, PAD = 3, 0.5, 88, 192, 16
GAME_MAPS = ['elwynn.png', 'redridge.png', 'westfall.png', 'loch-modan.png', 'wetlands.png', 'duskwood.png', 'tirisfal-glades.png', 'hillsbrad.png', 'alterac.png', 'arathi.png', 'stranglethorn.png', 'dun-morogh.png', 'badlands.png', 'teldrassil.png', 'darkshore.png', 'moonglade.png', 'deadwind-pass.png', 'swamp-of-sorrows.png', 'eastern-kingdoms.png', 'kalimdor.png']


def upscale(model, im):
    w, h = im.size
    s = model.scale
    x = torch.from_numpy(np.asarray(im).astype(np.float32) / 255).permute(2, 0, 1)[None]
    y = torch.zeros(1, 3, h * s, w * s)
    with torch.inference_mode():
        for ty in range(0, h, TILE):
            for tx in range(0, w, TILE):
                y0, x0, y1, x1 = max(0, ty - PAD), max(0, tx - PAD), min(h, ty + TILE + PAD), min(w, tx + TILE + PAD)
                r = model(x[:, :, y0:y1, x0:x1])
                cy, cx = (ty - y0) * s, (tx - x0) * s
                hh, ww = (min(h, ty + TILE) - ty) * s, (min(w, tx + TILE) - tx) * s
                y[:, :, ty * s:ty * s + hh, tx * s:tx * s + ww] = r[:, :, cy:cy + hh, cx:cx + ww]
    return Image.fromarray((y[0].clamp(0, 1).permute(1, 2, 0).numpy() * 255).round().astype(np.uint8))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--model', required=True, help='RealESRGAN_x4plus.pth')
    ap.add_argument('maps', nargs='*', help='zone map PNGs in src/assets (default: all game maps)')
    a = ap.parse_args()
    model = ModelLoader().load_from_file(a.model).eval()
    for name in a.maps or GAME_MAPS:
        t0 = time.time()
        src = Image.open(ASSETS / name).convert('RGB')
        size = (src.width * SCALE, src.height * SCALE)
        sharp = upscale(model, src).resize(size, Image.LANCZOS)
        out = Image.blend(src.resize(size, Image.BICUBIC), sharp, MIX)
        dest = ASSETS / (Path(name).stem + '.webp')
        out.save(dest, quality=QUALITY, method=6)
        print(f'{dest.relative_to(ROOT)} {size[0]}x{size[1]} {dest.stat().st_size // 1024} KB, {time.time() - t0:.0f} s', flush=True)


if __name__ == '__main__':
    main()
