"""Vendored Wowhead ability icons (owner 2026-11-28: no runtime icon loads from Wowhead).

src/assets/icons/<name>.jpg are unchanged 56x56 copies of https://wow.zamimg.com/images/wow/icons/large/<name>.jpg
(World of Warcraft artwork, copyright Blizzard Entertainment; see src/assets/icons/NOTICE.md; no licence is granted).
The build (scripts/build_game.py) calls vendor() on the assembled HTML:
  1. every literal icon URL becomes a data: URI of its vendored file;
  2. runtime-built URLs ('...large/' + name + '.jpg', AZ_ICON_ROOT + name + '.jpg': class and spec badges, two older panels)
     call azIconData(name), a map of every vendored icon injected before the first script;
  3. the build fails if a Wowhead icon URL is left or a literal URL has no vendored file.
Add a new icon: python3 scripts/icon_assets.py --fetch <name> ... (needs network), commit the .jpg and the manifest.
No access to Wowhead: --texture <File_Name> ... takes the same picture from the client textures (Gethe/wow-ui-textures, `classic`).
Portraits (classes, enemies, the coin of the merchant) are drawn far larger than 56 pixels: the game gets their 3x copies from sharp/
(scripts/sharpen_ui_textures.py, owner 2026-12-24).
clear/<name>.png — the same picture without its black background, for signs in text (scripts/build_clear_icons.py); its name in the map is clear_<name>.
A creature without an icon in WoW: --portrait <display id> cuts creature_<id>.jpg from Wowhead's picture of its model."""
import base64
import hashlib
import json
import re
import sys
from pathlib import Path

from build_elite_frame import sharp

ROOT = Path(__file__).resolve().parents[1]
DIR = ROOT / 'src' / 'assets' / 'icons'
PREFIX = 'https://wow.zamimg.com/images/wow/icons/large/'
TEXTURE = 'https://raw.githubusercontent.com/Gethe/wow-ui-textures/classic/ICONS/{file}.PNG'
PORTRAIT = 'https://wow.zamimg.com/modelviewer/live/webthumbs/npc/{folder}/{id}.webp'
LITERAL = re.compile(rb'https://wow\.zamimg\.com/images/wow/icons/large/([A-Za-z0-9_\-]+)\.jpg')
DYNAMIC = re.compile(rb"https://wow\.zamimg\.com/images/wow/icons/large/'\s*\+\s*([A-Za-z_$][\w$]*(?:\[\d+\])?)\s*\+\s*'\.jpg")
ROOTVAR = re.compile(rb"AZ_ICON_ROOT\s*\+\s*([A-Za-z_$][\w$]*)\s*\+\s*'\.jpg")
ROOTDEF = b"const AZ_ICON_ROOT = 'https://wow.zamimg.com/images/wow/icons/large/';"


def portraits():
    """Icons drawn as a round portrait: every class, enemy and pet, the druid's forms, the enemies' totems, the coin."""
    parts = ROOT / 'src/scripts/script-06'
    registry = (parts / '100-icons-registry.js').read_text(encoding='utf-8')
    forms = (parts / '155-battle-behind.js').read_text(encoding='utf-8')
    names = {p.stem for p in DIR.glob('classicon_*.jpg')} | set(re.findall(r"coins: '(\w+)'", registry))
    for text, table in ((registry, 'ENEMY_WOW_ICON'), (registry, 'PET_WOW_ICON'), (forms, 'FORM_ICONS')):
        body = text[text.index('const ' + table + ' = {'):]
        names |= set(re.findall(r":\s*'([\w-]+)'", body[:re.search(r'\};', body).start()]))
    spells = json.loads((ROOT / 'src/generated/classic-creature-spells.json').read_text(encoding='utf-8'))['spells']
    names |= {s['icon'] for s in spells.values() if any(e.get('type') == 'totem' for e in s['effects'])}
    return sorted(names)


def uri(name, portrait=portraits(), cache={}):
    if name not in cache:
        path = DIR / 'clear' / (name[6:] + '.png') if name.startswith('clear_') else DIR / (name + '.jpg')
        if not path.is_file():
            raise SystemExit('Icon not vendored: %s (run python3 scripts/icon_assets.py --fetch %s)' % (name, name))
        if name in portrait:
            path = sharp(path)
        cache[name] = 'data:image/' + {'.webp': 'webp', '.png': 'png'}.get(path.suffix, 'jpeg') + ';base64,' + base64.b64encode(path.read_bytes()).decode('ascii')
    return cache[name]


def vendor(data: bytes) -> bytes:
    data, dynamic = DYNAMIC.subn(lambda m: b"'+azIconData(" + m[1] + b")+'", data)
    data, rootvar = ROOTVAR.subn(lambda m: b"azIconData(" + m[1] + b") + '", data)
    if rootvar:
        if data.count(ROOTDEF) != 1 or b'AZ_ICON_ROOT' in data.replace(ROOTDEF, b''):
            raise SystemExit('AZ_ICON_ROOT used in an unknown way; extend scripts/icon_assets.py')
        data = data.replace(ROOTDEF, b"const AZ_ICON_ROOT = '';")
        dynamic += rootvar
    data = LITERAL.sub(lambda m: uri(m[1].decode()).encode('ascii'), data)
    if b'wow.zamimg.com' in data:
        raise SystemExit('A Wowhead icon URL is left in the build; vendor it in src/assets/icons')
    if dynamic:
        names = [p.stem for p in sorted(DIR.glob('*.jpg'))] + ['clear_' + p.stem for p in sorted((DIR / 'clear').glob('*.png'))]
        table = json.dumps({n: uri(n) for n in names}, separators=(',', ':'))
        script = ('<script>window.AZ_ICON_DATA=' + table + ';window.azIconData=function(n){return window.AZ_ICON_DATA[n]||"";};</script>').encode('ascii')
        at = data.lower().find(b'<script')
        if at < 0:
            raise SystemExit('No script tag for the icon table')
        data = data[:at] + script + data[at:]
    return data


def fetch(names):
    import urllib.request
    manifest = json.loads((DIR / 'manifest.json').read_text()) if (DIR / 'manifest.json').exists() else {}
    for n in names:
        body = urllib.request.urlopen(PREFIX + n + '.jpg', timeout=30).read()
        if body[:3] != b'\xff\xd8\xff':
            raise SystemExit('Not a JPEG: ' + n)
        (DIR / (n + '.jpg')).write_bytes(body)
    write_manifest()


# display id -> centre of the head and half the side of the crop on Wowhead's 300x300 picture
HEADS = {517: (149, 54, 33), 2149: (151, 32, 28), 825: (151, 46, 33), 3250: (149, 45, 43), 1621: (151, 32, 28), 2142: (150, 39, 33),
         2148: (151, 34, 28), 2144: (151, 33, 28), 2146: (151, 34, 28), 2145: (150, 34, 28), 2147: (151, 34, 28),
         308: (145, 38, 28), 2316: (150, 36, 28), 2318: (150, 34, 28), 14403: (149, 44, 34), 184: (153, 38, 28), 556: (146, 38, 28), 7111: (144, 60, 40),
         1269: (158, 122, 42), 7125: (147, 55, 40), 7110: (145, 57, 40), 7124: (145, 44, 43), 7112: (150, 48, 42), 11402: (131, 32, 28), 10630: (147, 44, 42), 829: (143, 44, 42), 10628: (143, 44, 42), 2440: (150, 36, 28), 2447: (151, 38, 28),
         2026: (147, 80, 42), 2347: (152, 38, 28), 2349: (145, 38, 27), 7113: (145, 50, 48), 1305: (145, 135, 54), 2029: (152, 38, 28), 2314: (151, 36, 28),
         1161: (150, 105, 60), 171: (150, 105, 60), 14328: (150, 105, 60), 8550: (150, 105, 60), 1162: (150, 105, 60), 4932: (150, 38, 34), 4933: (150, 36, 34), 4935: (150, 36, 32),
         4936: (150, 34, 32), 10804: (150, 50, 40), 5488: (148, 115, 40), 4938: (155, 40, 32), 2695: (150, 52, 40), 6051: (150, 38, 32), 6052: (150, 36, 32), 6053: (150, 36, 32),
         715: (171, 50, 38), 1165: (149, 34, 24), 9588: (155, 90, 60),
         6806: (150, 55, 42), 3023: (150, 55, 42), 6811: (150, 55, 42), 1013: (150, 48, 40), 6804: (158, 92, 58), 3024: (160, 92, 58), 897: (160, 92, 58),
         6802: (162, 92, 58), 1996: (155, 92, 58), 6818: (158, 92, 58), 6231: (149, 28, 27), 3033: (178, 115, 46), 3034: (158, 115, 46), 863: (178, 115, 46),
         2567: (196, 112, 46), 1549: (186, 112, 46), 3021: (145, 70, 24), 3022: (147, 67, 24),
         1000: (156, 118, 58), 1010: (162, 92, 58), 6820: (162, 92, 58), 2452: (152, 46, 40), 1015: (152, 62, 40), 985: (140, 76, 34), 5430: (145, 74, 46), 10690: (140, 80, 34),
         1937: (151, 33, 27)}


def face(display):
    x, y, r = HEADS.get(display, (140, 76, 68))
    return x - r, y - r, x + r, y + r


def portrait(ids):
    """creature_<display id>.jpg: the head of the creature on Wowhead's picture of its Classic model (a creature without an icon in WoW: troggs,
    owner 2026-12-24). HEADS: where the head is on that picture, so the face is in the middle of the round frame (owner 2026-12-24, all new enemies);
    a new model gets its row here. The default box fits the trogg model. Needs Pillow; the display id is display_id1 of creature_template."""
    import io
    import urllib.request
    from PIL import Image
    for i in map(int, ids):
        body = urllib.request.urlopen(PORTRAIT.format(folder=i % 256, id=i), timeout=30).read()
        im = Image.open(io.BytesIO(body)).convert('RGBA').crop(face(i))
        back = Image.new('RGBA', im.size, (34, 28, 24, 255))
        back.alpha_composite(im)
        back.convert('RGB').resize((56, 56), Image.LANCZOS).save(DIR / f'creature_{i}.jpg', quality=92)
    write_manifest()


def texture(files):
    """The icon from the client texture ICONS/<File_Name>.PNG (64x64): Wowhead's 56x56 file is its middle. `name=File_Name` gives the icon
    another name. Needs Pillow."""
    import io
    import urllib.request
    from PIL import Image
    for entry in files:
        name, _, file = entry.rpartition('=')
        body = urllib.request.urlopen(TEXTURE.format(file=file), timeout=30).read()
        im = Image.open(io.BytesIO(body)).convert('RGB')
        if im.size != (64, 64):
            raise SystemExit('Not a 64x64 icon: ' + file)
        im.crop((4, 4, 60, 60)).save(DIR / ((name or file.lower()) + '.jpg'), quality=92)
    write_manifest()


def write_manifest():
    files = sorted(DIR.glob('*.jpg'))
    out = {'source': PREFIX + '<name>.jpg', 'note': 'Unchanged Wowhead icon files, creature_<id> cut from model pictures, some cut from client textures; see NOTICE.md.',
           'icons': {p.stem: {'bytes': p.stat().st_size, 'sha256': hashlib.sha256(p.read_bytes()).hexdigest()} for p in files}}
    (DIR / 'manifest.json').write_text(json.dumps(out, indent=1) + '\n')


def check():
    m = json.loads((DIR / 'manifest.json').read_text())['icons']
    files = {p.stem: p for p in DIR.glob('*.jpg')}
    if set(m) != set(files):
        raise SystemExit('icons manifest out of date: %s' % sorted(set(m) ^ set(files)))
    for n, p in files.items():
        if hashlib.sha256(p.read_bytes()).hexdigest() != m[n]['sha256']:
            raise SystemExit('icon changed: ' + n)
    print('icons: %d vendored files match the manifest' % len(files))


if __name__ == '__main__':
    if sys.argv[1:2] == ['--fetch']:
        fetch(sys.argv[2:])
    elif sys.argv[1:2] == ['--portrait']:
        portrait(sys.argv[2:])
    elif sys.argv[1:2] == ['--texture']:
        texture(sys.argv[2:])
    elif sys.argv[1:2] == ['--manifest']:
        write_manifest()
    check()
