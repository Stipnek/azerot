from pathlib import Path
import argparse
import hashlib
import json
import re
import subprocess
from urllib.parse import quote
from coin_assets import restore_coin
from split_script_sources import read_source
from core_sources import inline_core
from icon_assets import vendor as vendor_icons
from remote_assets import vendor as vendor_remote

p = argparse.ArgumentParser(description='Build Azerot without publishing')
p.add_argument('--root', type=Path, default=Path(__file__).resolve().parents[1])
p.add_argument('--entry-screen', action='store_true', help='Include the entry screen in preview/index.html without publishing')
a = p.parse_args()
root = a.root.resolve()
src = root / 'src'

def script(m):
    path = src / 'scripts' / f'script-{int(m[1]):02d}.txt'
    data = read_source(path)
    return inline_core(data, root)

def asset(folder):
    def restore(m):
        key = m[1].decode()
        data = (src / folder / (key + '.b64')).read_bytes()
        if hashlib.sha256(data).hexdigest() != key:
            raise SystemExit(f'Asset checksum mismatch: {folder}/{key}')
        return data
    return restore

def css(m):
    i = int(m[1])
    return (src / ('styles.css' if i == 1 else f'styles-{i}.css')).read_bytes()

data = (src / 'template.html').read_bytes()
data = re.sub(rb'__AZEROT_SCRIPT_SOURCE_([0-9]+)__', script, data)
data = re.sub(rb'__AZEROT_CSS_BLOCK_([0-9]+)__', css, data)
data = re.sub(rb'__AZEROT_HTML_ASSET_([a-f0-9]{64})__', asset('html-assets'), data)
data = re.sub(rb'__AZEROT_CSS_ASSET_([a-f0-9]{64})__', asset('css-assets'), data)
data = re.sub(rb'__AZEROT_COIN_ICON_(gold|silver|copper)__', lambda m: restore_coin(root, m[1].decode()), data)
entrance_marker = b'__AZEROT_DUNGEON_ENTRANCE__'
if entrance_marker in data:
    entrance_svg = (src / 'assets' / 'dungeon-entrance.svg').read_text(encoding='utf-8')
    entrance_uri = ('data:image/svg+xml,' + quote(entrance_svg, safe='')).encode('ascii')
    data = data.replace(entrance_marker, entrance_uri)
if re.search(rb'__AZEROT_(?:SCRIPT_SOURCE|CSS_BLOCK|HTML_ASSET|CSS_ASSET|COIN_ICON|DUNGEON_ENTRANCE)_[A-Za-z0-9_]*__', data) or entrance_marker in data:
    raise SystemExit('Unresolved source marker in build')
data = vendor_icons(data)  # owner 2026-11-28: Wowhead icons are embedded, not loaded at runtime
data = vendor_remote(data)  # owner 2026-12-05: Hearthstone art and fonts from our folders, not other sites
def git_value(*args):
    return subprocess.check_output(['git', '-C', str(root), *args], text=True).strip()
try:
    commit = git_value('rev-parse', 'HEAD')
    source_date = git_value('show', '-s', '--format=%cI', 'HEAD')
except (OSError, subprocess.CalledProcessError):
    commit, source_date = 'unknown', 'unknown'
metadata = {'version': 'build-' + commit[:7] if commit != 'unknown' else 'local-preview', 'sourceCommit': commit, 'sourceDate': source_date}
payload = json.dumps(metadata, ensure_ascii=True).replace('<', '\u003c').encode('ascii')
ui = (src / 'build-info.js').read_bytes()
if b'</script' in ui.lower():
    raise SystemExit('Unsafe build-info script terminator')
addition = b'<script type="application/json" id="az-build-metadata">' + payload + b'</script><script>' + ui + b'</script>'
position = data.lower().rfind(b'</body>')
if position < 0:
    raise SystemExit('Missing body close for build information')
data = data[:position] + addition + data[position:]
if a.entry_screen:
    from build_entry_preview import assemble
    data = assemble(root, data.decode('utf-8')).encode('utf-8')
output = root / 'preview' / 'index.html'
output.parent.mkdir(parents=True, exist_ok=True)
output.write_bytes(data)
print(f'Built {len(data)} bytes; SHA256 {hashlib.sha256(data).hexdigest()}')
