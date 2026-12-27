"""Build the published page: the game (preview/index.html) with the entry screen, its files moved to preview/assets/. Never publishes."""
from pathlib import Path
import hashlib
import json
import subprocess
import sys
from build_entry_preview import assemble
from externalize_assets import externalize

ROOT = Path(__file__).resolve().parents[1]
subprocess.run([sys.executable, str(ROOT / 'scripts/build_game.py')], cwd=ROOT, check=True)
game = (ROOT / 'preview/index.html').read_bytes()
if b'id="pa-entry"' in game:
    raise SystemExit('Expected a preview without an existing entry overlay')
combined = assemble(ROOT, game.decode('utf-8')).encode('utf-8')
if combined.count(b'id="pa-entry"') != 1:
    raise SystemExit('Combined preview lost the entry screen')
if (ROOT / 'preview/index.html').read_bytes() != game:
    raise SystemExit('Combination unexpectedly changed the game preview')
combined, files = externalize(combined, ROOT / 'preview')  # owner 2026-12-05: pictures, sounds, fonts load from preview/assets/
if b';base64,' in combined and any(len(m) >= 2048 for m in __import__('re').findall(rb';base64,([A-Za-z0-9+/]+)', combined)):
    raise SystemExit('A large embedded file is left in combined.html; extend scripts/externalize_assets.py')
(ROOT / 'preview/combined.html').write_bytes(combined)
commit = subprocess.check_output(['git', '-C', str(ROOT), 'rev-parse', 'HEAD'], text=True).strip()
manifest = {'sourceCommit': commit, 'scope': 'Release candidate page; building it does not publish.',
    'sha256': {name: hashlib.sha256(data).hexdigest() for name, data in [('index.html', game), ('combined.html', combined)]},
    'assets': {name: hashlib.sha256(raw).hexdigest() for name, raw in sorted(files.items())}}
(ROOT / 'preview/combined-build.json').write_text(json.dumps(manifest, indent=2) + '\n', encoding='utf-8')
print(json.dumps(manifest))
