"""Vendored third-party art and fonts (owner 2026-12-05: no runtime loads from other sites; materials live in our folders).

- src/assets/hearthstone/<ID>.png: unchanged copies of https://art.hearthstonejson.com/v1/orig/<ID>.png (Hearthstone art,
  copyright Blizzard Entertainment; see src/assets/hearthstone/NOTICE.md). Every art.hearthstonejson.com URL of that ID in the
  build (orig .png and the 512x .jpg/.webp fallbacks) becomes the vendored file.
- src/assets/fonts/: Forum and PT Sans (SIL Open Font License) as served by Google Fonts (woff2 per unicode subset) and
  fonts.css with relative file names. The Google Fonts <link> tags of src/template.html become an inline <style>.
The build (scripts/build_game.py) calls vendor() on the assembled HTML; files become data: URIs there and are moved
out of the HTML into assets/ by scripts/externalize_assets.py for the released build. The build fails if a URL of these
hosts is left. Refresh the files: python3 scripts/remote_assets.py --fetch (needs network)."""
import base64
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
HS = ROOT / 'src' / 'assets' / 'hearthstone'
FONTS = ROOT / 'src' / 'assets' / 'fonts'
HS_URL = re.compile(rb'https://art\.hearthstonejson\.com/v1/(?:orig|512x)/([A-Za-z0-9_]+)\.(?:png|jpg|webp)')
FONT_LINKS = (b'<link rel="preconnect" href="https://fonts.googleapis.com">\n'
              b'<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n'
              b'<link href="https://fonts.googleapis.com/css2?family=Forum&family=PT+Sans:wght@400;700&display=swap" rel="stylesheet">')
FONT_CSS_URL = 'https://fonts.googleapis.com/css2?family=Forum&family=PT+Sans:wght@400;700&display=swap'
UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36'


def _uri(path, mime):
    return 'data:' + mime + ';base64,' + base64.b64encode(path.read_bytes()).decode('ascii')


def vendor(data: bytes) -> bytes:
    def hs(m):
        path = HS / (m[1].decode() + '.png')
        if not path.is_file():
            raise SystemExit('Hearthstone art not vendored: %s (run python3 scripts/remote_assets.py --fetch)' % m[1].decode())
        return _uri(path, 'image/png').encode('ascii')
    data = HS_URL.sub(hs, data)
    if data.count(FONT_LINKS) > 1:
        raise SystemExit('Google Fonts links found more than once')
    if FONT_LINKS in data:
        css = (FONTS / 'fonts.css').read_text(encoding='utf-8')
        css = re.sub(r'url\(([a-z0-9-]+\.woff2)\)', lambda m: 'url(' + _uri(FONTS / m[1], 'font/woff2') + ')', css)
        data = data.replace(FONT_LINKS, ('<style id="az-fonts">' + css + '</style>').encode('ascii'))
    for host in (b'art.hearthstonejson.com', b'fonts.googleapis.com', b'fonts.gstatic.com'):
        if host in data:
            raise SystemExit('A %s URL is left in the build; vendor it with scripts/remote_assets.py' % host.decode())
    return data


def fetch():
    import urllib.request
    def get(url):
        return urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=60).read()
    ids = sorted({m[1].decode() for f in (ROOT / 'src').rglob('*') if f.is_file() and f.suffix in ('.txt', '.js', '.html')
                  for m in HS_URL.finditer(f.read_bytes())})
    HS.mkdir(parents=True, exist_ok=True)
    for i in ids:
        raw = get('https://art.hearthstonejson.com/v1/orig/%s.png' % i)
        if raw[:8] != b'\x89PNG\r\n\x1a\n':
            raise SystemExit('Not a PNG: ' + i)
        (HS / (i + '.png')).write_bytes(raw)
        print('hearthstone', i, len(raw))
    FONTS.mkdir(parents=True, exist_ok=True)
    css = get(FONT_CSS_URL).decode('utf-8')
    names = {}
    def local(m):
        url = m[1]
        if url not in names:
            fam = re.search(r'/s/([a-z]+)/', url)[1]
            names[url] = '%s-%02d.woff2' % (fam, len(names) + 1)
            (FONTS / names[url]).write_bytes(get(url))
        return 'url(' + names[url] + ')'
    css = re.sub(r'url\((https://fonts\.gstatic\.com/[^)]+\.woff2)\)', local, css)
    (FONTS / 'fonts.css').write_text(css, encoding='utf-8')
    print('fonts', len(names), 'files')


if __name__ == '__main__':
    if sys.argv[1:] == ['--fetch']:
        fetch()
    else:
        print(__doc__)
