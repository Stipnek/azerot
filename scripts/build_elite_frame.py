"""Inline the elite dragon ring into the game (owner 2026-12-05: the boss bar is the WoW Classic elite target frame).

Input: src/assets/ui/target-elite.png (the owner-supplied UI-TargetingFrame-Elite texture, bytes as supplied).
Output: src/generated/elite-frame.json, the ELITE_FRAME literal; the build inlines it at __AZEROT_DATA_ELITE_FRAME__ in
script-06 (the game fetches nothing). The boss frame code lives in src/scripts/script-06/130-battle-view.js (updateBoss).
Run: python3 scripts/build_elite_frame.py [--check]
"""
import base64
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'src/assets/ui/target-elite.png'
OUT = ROOT / 'src/generated/elite-frame.json'


def build():
    return json.dumps({'frame': 'data:image/png;base64,' + base64.b64encode(SRC.read_bytes()).decode('ascii')}, separators=(',', ':'))


if __name__ == '__main__':
    text = build()
    if '--check' in sys.argv:
        if not OUT.exists() or OUT.read_text(encoding='utf-8') != text:
            raise SystemExit('Elite frame data is out of date: run python3 scripts/build_elite_frame.py')
        print('elite frame data up to date')
    else:
        OUT.write_text(text, encoding='utf-8')
        print('wrote', OUT.relative_to(ROOT), len(text), 'bytes')
