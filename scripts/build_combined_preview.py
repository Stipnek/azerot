"""Build an isolated combined entry/Arms preview; never publish or enable ordinary saves."""
from pathlib import Path
import hashlib
import json
import subprocess
import sys
from build_entry_preview import assemble
from externalize_assets import externalize

ROOT = Path(__file__).resolve().parents[1]
subprocess.run([sys.executable, str(ROOT / 'scripts/build_arms_hero.py')], cwd=ROOT, check=True)
ordinary = (ROOT / 'preview/index.html').read_bytes()
hero = (ROOT / 'preview/arms-hero.html').read_bytes()
if b'id="pa-entry"' in ordinary or b'id="pa-entry"' in hero:
    raise SystemExit('Expected previews without an existing entry overlay')
if hero.count(b'window.__AZEROT_ARMS_HERO__=true;') != 1:
    raise SystemExit('Expected exactly one opt-in Arms flag')
combined = assemble(ROOT, hero.decode('utf-8')).encode('utf-8')
if combined.count(b'id="pa-entry"') != 1 or combined.count(b'window.__AZEROT_ARMS_HERO__=true;') != 1:
    raise SystemExit('Combined preview lost entry or Arms integration')
if (ROOT / 'preview/index.html').read_bytes() != ordinary or (ROOT / 'preview/arms-hero.html').read_bytes() != hero:
    raise SystemExit('Combination unexpectedly changed an existing preview')
combined, files = externalize(combined, ROOT / 'preview')  # owner 2026-12-05: pictures, sounds, fonts load from preview/assets/
if b';base64,' in combined and any(len(m) >= 2048 for m in __import__('re').findall(rb';base64,([A-Za-z0-9+/]+)', combined)):
    raise SystemExit('A large embedded file is left in combined.html; extend scripts/externalize_assets.py')
(ROOT / 'preview/combined.html').write_bytes(combined)
commit = subprocess.check_output(['git', '-C', str(ROOT), 'rev-parse', 'HEAD'], text=True).strip()
manifest = {'sourceCommit': commit, 'scope': 'Isolated opt-in combined preview; not publication or normal-save migration acceptance.',
    'sha256': {name: hashlib.sha256(data).hexdigest() for name, data in [('index.html', ordinary), ('arms-hero.html', hero), ('combined.html', combined)]},
    'assets': {name: hashlib.sha256(raw).hexdigest() for name, raw in sorted(files.items())}}
(ROOT / 'preview/combined-build.json').write_text(json.dumps(manifest, indent=2) + '\n', encoding='utf-8')
print(json.dumps(manifest))
