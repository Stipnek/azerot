"""Inline the owner-supplied spec switch sound into the game (TALENT-01, 2026-11-27).

Input: src/assets/audio/ui-dual-talent-specialization.ogg (WotLK UI_DualTalentSpecilization, bytes as supplied) and its .mp3 fallback.
Output: src/generated/spec-sound.json, the SPEC_SOUND literal; the build inlines it at __AZEROT_DATA_SPEC_SOUND__ in script-06 (the game fetches nothing).
The code that plays it (specCastSound) lives in src/scripts/script-06/040-spec-switch.js.
Run: python3 scripts/build_spec_sound.py [--check]
World of Warcraft sounds are copyright Blizzard Entertainment (see src/assets/audio/NOTICE.md); no licence is granted.
"""
import base64
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
AUDIO = ROOT / 'src/assets/audio'
OUT = ROOT / 'src/generated/spec-sound.json'


def uri(path, kind):
    return 'data:' + kind + ';base64,' + base64.b64encode(path.read_bytes()).decode('ascii')


def build():
    sound = {'ogg': uri(AUDIO / 'ui-dual-talent-specialization.ogg', 'audio/ogg'), 'mp3': uri(AUDIO / 'ui-dual-talent-specialization.mp3', 'audio/mpeg')}
    return json.dumps(sound, separators=(',', ':'))


if __name__ == '__main__':
    text = build()
    if '--check' in sys.argv:
        if not OUT.exists() or OUT.read_text(encoding='utf-8') != text:
            raise SystemExit('Spec sound data is out of date: run python3 scripts/build_spec_sound.py')
        print('spec sound data up to date')
    else:
        OUT.write_text(text, encoding='utf-8')
        print('wrote', OUT.relative_to(ROOT), len(text), 'bytes')
