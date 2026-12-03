"""Print SHA256 fingerprints of the built HTML that do not depend on the source commit.

Every build embeds the commit and its date (az-build-metadata), so two commits never produce identical bytes. For a
refactor that must not change the game (architecture work), compare these fingerprints before and after: the
metadata JSON is replaced by a fixed placeholder, everything else is hashed as built.

Run after python3 scripts/build_combined_preview.py:  python3 scripts/build_fingerprint.py [--json]
"""
from pathlib import Path
import hashlib
import json
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
METADATA = re.compile(rb'(<script type="application/json" id="az-build-metadata">)[^<]*(</script>)')


def fingerprint(path):
    data = path.read_bytes()
    normalized, count = METADATA.subn(rb'\1{}\2', data)
    if count != 1:
        raise SystemExit(f'{path.name}: expected one build metadata block, found {count}')
    return {'bytes': len(data), 'sha256': hashlib.sha256(normalized).hexdigest()}


result = {name: fingerprint(ROOT / 'preview' / name) for name in ('index.html', 'arms-hero.html', 'combined.html')}
if '--json' in sys.argv:
    print(json.dumps(result, indent=1))
else:
    for name, row in result.items():
        print(f"{row['sha256']}  {row['bytes']:>9}  preview/{name}")
