"""The dark stone behind every window (owner 2026-12-24: «слишком чёрный фон … по-вововски, очень тёмное», «везде так делай»).

The stone is the field of the vendor window of WoW Classic (MerchantFrame/UI-Merchant), the only large piece of it in the 1.12 interface; its
colour and its fine grain are taken from the stone head of the quest window (QuestFrame/UI-QuestGreeting): the field is soft when it is drawn
twice as large for sharp screens. The grain strip is only 32 pixels high, so its patches are laid side by side and cut along the least visible
seam, and only the fine part of the result is used. The same seam closes everything into a tile. Nothing is drawn by hand.

Inputs in src/assets/ui: merchant-*.png, quest-*.png. Output beside them: window-stone.webp (512x600, shown at 256x300 as --ui-stone).
Not run by the build or CI (needs Pillow and numpy); after it run scripts/build_elite_frame.py.
Run: python3 scripts/build_window_stone.py
"""
import numpy as np
from PIL import Image, ImageFilter

from build_quest_window import UI, window

LIGHT, CONTRAST, SEAM = 24, .55, 44  # calm: the stone must not catch the eye (owner 2026-12-24)
PATCH, LAP = 28, 10  # the grain strip in patches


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
    return mask


def soft(a, radius):
    """Blur of a tile (or of a mask) with its opposite edges joined."""
    a = a if a.ndim == 3 else a[..., None]
    wide = np.pad(a, ((40, 40), (40, 40), (0, 0)), mode='wrap')
    out = [Image.fromarray((wide[..., i] * 3).clip(0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(radius)) for i in range(a.shape[2])]
    return np.stack([np.asarray(c).astype(float) / 3 for c in out], 2)[40:-40, 40:-40]


def close(a):
    """The right edge runs into the left one."""
    left, right = a[:, :SEAM], a[:, -SEAM:]
    mask = Image.fromarray((seam(((left - right) ** 2).sum(2)) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(5))
    k = np.asarray(mask).astype(float)[..., None] / 255
    out = a[:, :-SEAM].copy()
    out[:, :SEAM] = right * (1 - k) + left * k
    return out


def tile(a):
    return close(close(a).transpose(1, 0, 2)).transpose(1, 0, 2)


def grain(strip, height, width):
    """Fine detail of the strip over the whole tile (image quilting; the choice of patches is fixed by the seed)."""
    rng, step = np.random.default_rng(7), PATCH - LAP
    smooth = np.asarray(Image.fromarray(strip.astype('uint8')).filter(ImageFilter.GaussianBlur(14))).astype(float).mean(2).mean(1)
    strip = strip * (strip.mean() / smooth)[:, None, None]
    out = np.zeros((height + SEAM + PATCH, width + SEAM + PATCH, 3))
    spots = [(y, x) for y in range(strip.shape[0] - PATCH + 1) for x in range(0, strip.shape[1] - PATCH + 1, 2)]
    for y in range(0, height + SEAM, step):
        for x in range(0, width + SEAM, step):
            here = out[y:y + PATCH, x:x + PATCH]
            known = np.zeros((PATCH, PATCH))
            known[:LAP if y else 0] = 1
            known[:, :LAP if x else 0] = 1
            cost = np.array([(((strip[a:a + PATCH, b:b + PATCH] - here) ** 2).sum(2) * known).sum() for a, b in spots])
            best = np.argsort(cost)[:12]
            a, b = spots[rng.choice(best[cost[best] <= cost[best[0]] * 1.15 + 1])]
            piece = strip[a:a + PATCH, b:b + PATCH]
            far, keep = ((piece - here) ** 2).sum(2), np.ones((PATCH, PATCH))
            if x:
                keep[:, :LAP] = np.minimum(keep[:, :LAP], seam(far[:, :LAP]))
            if y:
                keep[:LAP] = np.minimum(keep[:LAP], seam(far[:LAP].T).T)
            out[y:y + PATCH, x:x + PATCH] = here * (1 - keep[..., None]) + piece * keep[..., None]
    whole = tile(out[:height + SEAM, :width + SEAM])
    return whole - soft(whole, 3)


if __name__ == '__main__':
    field = np.asarray(window('merchant').convert('RGB').crop((22, 78, 322, 422))).astype(float)
    strip = np.asarray(window('quest').convert('RGB').crop((78, 44, 338, 76))).astype(float)
    tint = strip.reshape(-1, 3).mean(0)
    field = tile(field)
    light = field.mean(2)
    stone = (LIGHT + (light - light.mean()) * CONTRAST)[..., None] * (tint / tint.mean())
    h, w = stone.shape[:2]
    wide = np.pad(stone, ((16, 16), (16, 16), (0, 0)), mode='wrap')
    big = [Image.fromarray(wide[..., i].astype('float32')).resize((2 * (w + 32), 2 * (h + 32)), Image.LANCZOS) for i in range(3)]
    out = np.stack([np.asarray(c) for c in big], 2)[32:-32, 32:-32]
    out = out + .2 * (out - soft(out, 8)) + .5 * np.tile(grain(strip, h, w), (2, 2, 1))
    Image.fromarray(out.clip(0, 255).round().astype('uint8')).save(UI / 'window-stone.webp', quality=90, method=6)
    print('wrote window-stone.webp', (2 * w, 2 * h), (UI / 'window-stone.webp').stat().st_size, 'bytes')
