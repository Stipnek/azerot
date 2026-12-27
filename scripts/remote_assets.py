"""Vendored fonts (owner 2026-12-05: no runtime loads from other sites; materials live in our folders).

- Hearthstone art (art.hearthstonejson.com) is not used: the old creation gallery that requested it was hidden under the
  current one (owner 2026-12-05: «портреты из хартстоун нигде не юзаются»); its entries were removed from script-04.
  The build fails if such a URL comes back.
- src/assets/fonts/: Forum, PT Sans, Philosopher and Ponomar (SIL Open Font License) as served by Google Fonts (woff2 per unicode subset) and
  fonts.css with relative file names. The Google Fonts <link> tags of src/template.html become an inline <style>.
The build (scripts/build_game.py) calls vendor() on the assembled HTML; files become data: URIs there and are moved
out of the HTML into assets/ by scripts/externalize_assets.py for the released build. The build fails if a URL of these
hosts is left. Refresh the fonts: python3 scripts/remote_assets.py --fetch (needs network)."""
import base64
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FONTS = ROOT / 'src' / 'assets' / 'fonts'
FONT_LINKS = (b'<link rel="preconnect" href="https://fonts.googleapis.com">\n'
              b'<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n'
              b'<link href="https://fonts.googleapis.com/css2?family=Forum&family=PT+Sans:wght@400;700&family=Philosopher:wght@700&family=Ponomar&display=swap" rel="stylesheet">')
FONT_CSS_URL = 'https://fonts.googleapis.com/css2?family=Forum&family=PT+Sans:wght@400;700&family=Philosopher:wght@700&family=Ponomar&display=swap'
UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36'


def _uri(path, mime):
    return 'data:' + mime + ';base64,' + base64.b64encode(path.read_bytes()).decode('ascii')


def vendor(data: bytes) -> bytes:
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
