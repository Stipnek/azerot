"""Check the game script sources (run in CI before the tests).

Since 2026-12-03 (architecture stage 2) every source edit is made directly in the script source: the old
ordered *.edits.json manifests were baked into the bases and new ones are rejected here. The builder keeps reading
manifests only so that the frozen baseline round-trip (browser-smoke.yml, --check-original) still builds.

Since 2026-12-04 (stage 3) a script may be a folder src/scripts/script-NN/ of NNN-<system>.js parts, glued in name
order (split_script_sources.read_source, docs/source-map.md); edit the part that holds the code.

Checks: no edit manifests; every source referenced by src/template.html exists; JavaScript sources parse with
node --check after core and generated-data inlining; JSON sources parse; generated data is up to date.
"""
from pathlib import Path
import json
import re
import subprocess
import sys
from core_sources import DATA_FILES, inline_core
from split_script_sources import read_source

root = Path(__file__).resolve().parents[1]
folder = root / 'src' / 'scripts'
manifests = sorted(str(p.relative_to(folder)) for p in folder.rglob('*.edits.json'))
if manifests:
    raise SystemExit('Edit manifests are retired: change the script source directly. Found: ' + ', '.join(manifests))
template = (root / 'src' / 'template.html').read_text(encoding='utf-8')
tags = re.findall(r'<script([^>]*)>__AZEROT_SCRIPT_SOURCE_([0-9]+)__', template)
if not tags:
    raise SystemExit('No script source markers in src/template.html')
checked = {'js': 0, 'json': 0}
for attrs, number in tags:
    source = folder / f'script-{int(number):02d}.txt'
    try:
        raw = read_source(source)
    except (OSError, ValueError) as error:
        raise SystemExit(f'{source}: {error}') from error
    data = inline_core(raw, root)
    if 'application/json' in attrs:
        try:
            json.loads(data)
        except ValueError as error:
            raise SystemExit(f'{source}: invalid JSON: {error}') from error
        checked['json'] += 1
        continue
    result = subprocess.run(['node', '--check'], input=data, capture_output=True)
    if result.returncode:
        raise SystemExit(f'{source}: JavaScript syntax error\n' + result.stderr.decode('utf-8', errors='replace'))
    checked['js'] += 1
for generator in ('build_vendor_goods.py', 'build_world_loot.py', 'build_dungeon_loot.py', 'build_talent_window.py', 'build_spec_sound.py', 'build_level_sound.py', 'build_quest_sound.py', 'build_elite_frame.py', 'build_auction_items.py', 'build_quest_data.py', 'build_auction_goods.py', 'build_item_binds.py', 'build_classic_data.py', 'build_creature_spells.py'):
    result = subprocess.run([sys.executable, str(root / 'scripts' / generator), '--check'], capture_output=True, text=True)
    if result.returncode:
        raise SystemExit(f'{generator}: ' + (result.stdout + result.stderr).strip())
print(f'Checked {checked["js"]} JavaScript and {checked["json"]} JSON script sources and {len(DATA_FILES)} generated data files; no edit manifests.')
