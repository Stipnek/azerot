"""The dark stone behind every window (owner 2026-12-24: «слишком чёрный фон … по-вововски, очень тёмное», «везде так делай»).

The stone is the field of the vendor window of WoW Classic (MerchantFrame/UI-Merchant), the only large piece of it in the 1.12 interface; its
colour is taken from the stone head of the quest window (QuestFrame/UI-QuestGreeting). The field is closed into a tile along the least visible
seam and drawn twice as large for sharp screens. Nothing is drawn by hand and no detail is added.

Inputs in src/assets/ui: merchant-*.png, quest-*.png. Output beside them: window-stone.webp (512x600, shown at 256x300 as --ui-stone).
Not run by the build or CI (needs Pillow and numpy); after it run scripts/build_elite_frame.py.
Run: python3 scripts/build_window_stone.py
"""
import numpy as np
from PIL import Image, ImageFilter

from build_quest_window import UI, window

LIGHT, CONTRAST, SEAM = 34, 1.5, 44


def seam(cost):
    """Mask 0..1: 1 to the right of the cheapest path from top to bottom."""
    c = cost.copy()
    for y in range(1, len(c)):
        p = np.pad(c[y - 1], 1, constant_values=1e9)
        c[y] += np.minimum(np.minimum(p[:-2], p[1:-1]), p[2:])
    x, mask = int(c[-1].argmin()), np.zeros(cost.shape)
    for y in range(len(c) - 1, -1, -1):
        mask[y, x:] = 1
        if y:
            lo = max(0, x - 1)
            x = lo + int(c[y - 1, lo:x + 2].argmin())
    return np.asarray(Image.fromarray((mask * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(5))).astype(float) / 255


def close(a):
    """The right edge runs into the left one."""
    left, right = a[:, :SEAM], a[:, -SEAM:]
    k = seam(((left - right) ** 2).sum(2))[..., None]
    out = a[:, :-SEAM].copy()
    out[:, :SEAM] = right * (1 - k) + left * k
    return out


if __name__ == '__main__':
    field = np.asarray(window('merchant').convert('RGB').crop((22, 78, 322, 422))).astype(float)
    tint = np.asarray(window('quest').convert('RGB').crop((78, 44, 338, 76))).reshape(-1, 3).mean(0)
    field = close(close(field).transpose(1, 0, 2)).transpose(1, 0, 2)
    light = field.mean(2)
    stone = (LIGHT + (light - light.mean()) * CONTRAST)[..., None] * (tint / tint.mean())
    h, w = stone.shape[:2]
    wide = np.pad(stone, ((16, 16), (16, 16), (0, 0)), mode='wrap')
    big = [Image.fromarray(wide[..., i].astype('float32')).resize((2 * (w + 32), 2 * (h + 32)), Image.LANCZOS) for i in range(3)]
    out = np.stack([np.asarray(c) for c in big], 2)[32:-32, 32:-32]
    out = out + np.random.default_rng(1).random(out.shape[:2])[..., None] - .5  # no steps in the dark
    Image.fromarray(out.clip(0, 255).round().astype('uint8')).save(UI / 'window-stone.webp', quality=80, method=6)
    print('wrote window-stone.webp', (2 * w, 2 * h), (UI / 'window-stone.webp').stat().st_size, 'bytes')
