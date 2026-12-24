"""The figure of a hero cut out of every picture of the classic gallery (owner 2026-12-24: the player chooses how the hero looks).

A gallery picture (src/scripts/script-08.txt: race, class, gender, set) shows one set from four sides on a dark background with the
name of the set. The equipment window and the hero creation show only the big figure: the largest bright spot of the picture and the
small bright spots over it. The cut figure stands on black and is written as a WebP into src/html-assets (named by its SHA-256, like
every picture of the template); the picture gets the field "figure" in script-08. The gallery pictures themselves do not change.
The brightness threshold is chosen per picture: the highest figure that is not wider than the narrow variants; BY_HAND holds the
pictures where that choice was wrong (checked by eye, all 200 on one sheet).

Not run by the build or CI (needs Pillow). Run: python3 scripts/build_hero_looks.py [--sheet out.png]
"""
import base64
import hashlib
import io
import json
import sys
from multiprocessing import Pool
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
GALLERY, ASSETS = ROOT / 'src/scripts/script-08.txt', ROOT / 'src/html-assets'
MARK = '__AZEROT_HTML_ASSET_%s__'
TITLE_TOP = 466  # the name of the set is written under this line
TRIES = ((18, 3), (22, 3), (30, 0), (30, 3), (30, 5), (40, 3), (50, 3), (62, 3), (75, 0))  # brightness threshold, growth of the mask
BY_HAND = {**{i: (30, 5) for i in (43, 17, 41, 164, 78, 4, 11, 152, 12, 16, 80, 21)}, 47: (18, 3)}


def spots(image, threshold, grow):
    """Bright spots of the picture at half size, the largest first: (pixels, left, top, right, bottom)."""
    r, g, b = image.split()
    mask = ImageChops.lighter(ImageChops.lighter(r, g), b).point(lambda v: 255 if v > threshold else 0).filter(ImageFilter.MedianFilter(3))
    if grow:
        mask = mask.filter(ImageFilter.MaxFilter(grow))
    small = mask.resize((image.width // 2, image.height // 2), Image.Resampling.NEAREST).point(lambda v: 1 if v else 0)
    w, h = small.size
    left, found = bytearray(small.tobytes()), []
    for start in range(w * h):
        if left[start] != 1:
            continue
        queue, pixels = [start], []
        left[start] = 2
        while queue:
            k = queue.pop()
            pixels.append(k)
            x = k % w
            for n in (k - 1 if x else -1, k + 1 if x < w - 1 else -1, k - w, k + w):
                if 0 <= n < w * h and left[n] == 1:
                    left[n] = 2
                    queue.append(n)
        if len(pixels) > 25:
            xs, ys = [k % w for k in pixels], [k // w for k in pixels]
            found.append((pixels, min(xs), min(ys), max(xs) + 1, max(ys) + 1))
    return sorted(found, key=lambda s: -len(s[0])), w, h


def cut(job):
    index, payload = job
    image = Image.open(io.BytesIO(base64.b64decode(payload))).convert('RGB')
    ImageDraw.Draw(image).rectangle((0, TITLE_TOP, image.width, image.height), fill=0)
    options = []
    for threshold, grow in TRIES:
        found, w, h = spots(image, threshold, grow)
        body = found[0]
        options.append((threshold, grow, body[3] - body[1], body[4] - body[2], found))
    options = [o for o in options if index not in BY_HAND or o[:2] == BY_HAND[index]]
    highest = max(o[3] for o in options)
    narrow = min(o[2] for o in options if o[3] >= .6 * highest)
    options = [o for o in options if o[2] <= 1.3 * narrow]
    highest = max(o[3] for o in options)
    threshold, _, _, _, found = max((o for o in options if o[3] >= .97 * highest), key=lambda o: len(o[4][0][0]))
    body, parts = found[0], [found[0]]
    for s in found[1:]:  # horns, blades and feathers torn off by the threshold
        inside, middle = min(s[3], body[3]) - max(s[1], body[1]), (s[1] + s[3]) / 2
        if body[1] <= middle <= body[3] and inside >= .7 * (s[3] - s[1]) and s[2] >= body[2] - 6 and s[2] <= body[4] + 14 and len(s[0]) < .3 * len(body[0]):
            parts.append(s)
    mask = bytearray(w * h)
    for s in parts:
        for k in s[0]:
            mask[k] = 255
    mask = Image.frombytes('L', (w, h), bytes(mask)).resize(image.size, Image.Resampling.BILINEAR)
    if threshold > 22:
        mask = mask.filter(ImageFilter.MaxFilter(7))
    box = mask.point(lambda v: 255 if v > 90 else 0).getbbox()
    figure = Image.composite(image, Image.new('RGB', image.size), mask.filter(ImageFilter.GaussianBlur(1.2))).crop(box)
    out = io.BytesIO()
    figure.save(out, 'WEBP', quality=84, method=6)
    return base64.b64encode(out.getvalue())


def main():
    gallery = json.loads(GALLERY.read_text(encoding='utf-8'))
    pictures = gallery['assets']
    old = {p['figure'].split(',', 1)[1] for p in pictures if 'figure' in p}
    with Pool() as pool:
        figures = pool.map(cut, [(i, (ASSETS / (p['data'].split('_ASSET_')[1].strip('_') + '.b64')).read_bytes()) for i, p in enumerate(pictures)])
    for picture, figure in zip(pictures, figures):
        key = hashlib.sha256(figure).hexdigest()
        (ASSETS / (key + '.b64')).write_bytes(figure)
        picture['figure'] = 'data:image/webp;base64,' + MARK % key
        old.discard(MARK % key)
    for mark in old:
        (ASSETS / (mark.split('_ASSET_')[1].strip('_') + '.b64')).unlink()
    GALLERY.write_text(json.dumps(gallery, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print('figures', len(figures), 'KB', sum(map(len, figures)) // 1024, 'replaced', len(old))
    if '--sheet' in sys.argv:
        sheet = Image.new('RGB', (20 * 92, 10 * 150), '#333')
        for i, figure in enumerate(figures):
            im = Image.open(io.BytesIO(base64.b64decode(figure)))
            im.thumbnail((88, 146))
            sheet.paste(im, (i % 20 * 92, i // 20 * 150))
        sheet.save(sys.argv[sys.argv.index('--sheet') + 1])


if __name__ == '__main__':
    main()
