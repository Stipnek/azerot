"""Move embedded files out of the released HTML into assets/ (owner 2026-12-05: «выноси отдельно ... папку, оттуда грузится
всё — иконки, карты и т. д.»).

The build embeds every picture, sound and font as a data: URI (sources: src/assets, src/css-assets, src/html-assets,
src/generated, vendored icons). For the released build (preview/combined.html) every base64 data: URI of at least MIN_BYTES
is written once to <out>/assets/<sha256[:20]>.<ext> and replaced by the relative URL assets/<name>. Equal files are stored
once. The game page shrinks from ~62 MB to a few MB; pictures load on demand and are cached by the browser (the name
changes with the content). Code that reads such a file must load it by URL (fetch / <img> / <audio> / CSS url()).
"""
import base64
import hashlib
import re
from pathlib import Path

MIN_BYTES = 2048
EXT = {'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif', 'image/svg+xml': 'svg',
       'audio/mpeg': 'mp3', 'audio/ogg': 'ogg', 'audio/wav': 'wav', 'font/woff2': 'woff2'}
DATA = re.compile(rb'data:([a-z]+/[a-z0-9.+-]+);base64,([A-Za-z0-9+/]+=*)')


def externalize(html: bytes, out: Path, kinds=tuple(EXT)):
    """Return (html, {name: bytes}); write the files into out/assets. kinds: MIME types to move (all of EXT in the release)."""
    files = {}

    def move(m):
        mime = m[1].decode('ascii')
        if mime not in kinds or len(m[2]) < MIN_BYTES:
            return m[0]
        raw = base64.b64decode(m[2], validate=True)
        name = hashlib.sha256(raw).hexdigest()[:20] + '.' + EXT[mime]
        files[name] = raw
        return b'assets/' + name.encode('ascii')

    html = DATA.sub(move, html)
    folder = out / 'assets'
    folder.mkdir(parents=True, exist_ok=True)
    for old in folder.iterdir():
        if old.name not in files:
            old.unlink()
    for name, raw in files.items():
        path = folder / name
        if not path.exists() or path.read_bytes() != raw:
            path.write_bytes(raw)
    return html, files


def referenced(html: bytes):
    return sorted(set(m.decode('ascii') for m in re.findall(rb'assets/([0-9a-f]{20}\.[a-z0-9]+)', html)))
