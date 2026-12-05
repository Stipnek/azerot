"""Inline the owner-supplied WoW quest sounds into the game (owner 2026-12-05: «звук принятия квеста из вова и сдачи квеста»).

Input: src/assets/audio/quest-accept.ogg (WoW «iQuestActivate», bytes as supplied) and its .mp3 fallback;
src/assets/audio/quest-complete.mp3 (WoW «Quest Complete», bytes as supplied; MP3 plays in every browser, no fallback).
Output: src/generated/quest-sound.json, the QUEST_SOUND literal; the build inlines it at __AZEROT_DATA_QUEST_SOUND__
in script-06 (the game fetches nothing). The code that plays it (questSound, questAcceptSound) lives in
src/scripts/script-06/300-ambush-quest-state-xp.js and goes through the WebAudio effects bus, like the level-up sound.
Run: python3 scripts/build_quest_sound.py [--check]
World of Warcraft sounds are copyright Blizzard Entertainment (see src/assets/audio/NOTICE.md); no licence is granted.
"""
import base64
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
AUDIO = ROOT / 'src/assets/audio'
OUT = ROOT / 'src/generated/quest-sound.json'


def uri(path, kind):
    return 'data:' + kind + ';base64,' + base64.b64encode(path.read_bytes()).decode('ascii')


def build():
    sound = {'accept': [uri(AUDIO / 'quest-accept.ogg', 'audio/ogg'), uri(AUDIO / 'quest-accept.mp3', 'audio/mpeg')],
             'done': [uri(AUDIO / 'quest-complete.mp3', 'audio/mpeg')]}
    return json.dumps(sound, separators=(',', ':'))


if __name__ == '__main__':
    text = build()
    if '--check' in sys.argv:
        if not OUT.exists() or OUT.read_text(encoding='utf-8') != text:
            raise SystemExit('Quest sound data is out of date: run python3 scripts/build_quest_sound.py')
        print('quest sound data up to date')
    else:
        OUT.write_text(text, encoding='utf-8')
        print('wrote', OUT.relative_to(ROOT), len(text), 'bytes')
