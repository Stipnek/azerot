"""Inline the owner-supplied WoW «Level Up» sound into the game (slice 1 step 3 sector 7, owner 2026-12-03).

Input: src/assets/audio/level-up.ogg (bytes as supplied) and its .mp3 fallback.
Output: src/generated/level-sound.json, the LEVEL_SOUND literal; the build inlines it at __AZEROT_DATA_LEVEL_SOUND__
in script-06 (the game fetches nothing). The code that plays it (levelUpFx) lives in src/scripts/script-06/300-ambush-quest-state-xp.js: the sound
goes through the WebAudio effects bus, like the spec switch sound (a separate <audio> element takes audio focus from the
background music on phones).
Run: python3 scripts/build_level_sound.py [--check]
World of Warcraft sounds are copyright Blizzard Entertainment (see src/assets/audio/NOTICE.md); no licence is granted.
"""
import base64
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
AUDIO = ROOT / 'src/assets/audio'
OUT = ROOT / 'src/generated/level-sound.json'


def uri(path, kind):
    return 'data:' + kind + ';base64,' + base64.b64encode(path.read_bytes()).decode('ascii')


def build():
    sound = {'ogg': uri(AUDIO / 'level-up.ogg', 'audio/ogg'), 'mp3': uri(AUDIO / 'level-up.mp3', 'audio/mpeg')}
    return json.dumps(sound, separators=(',', ':'))


if __name__ == '__main__':
    text = build()
    if '--check' in sys.argv:
        if not OUT.exists() or OUT.read_text(encoding='utf-8') != text:
            raise SystemExit('Level sound data is out of date: run python3 scripts/build_level_sound.py')
        print('level sound data up to date')
    else:
        OUT.write_text(text, encoding='utf-8')
        print('wrote', OUT.relative_to(ROOT), len(text), 'bytes')
