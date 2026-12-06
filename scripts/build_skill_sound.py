"""Inline WoW spell sounds for the most used paladin abilities (owner 2026-12-06: «звук применения способностей из вова на 1–2 скилла паладина»).

Input (src/assets/audio, WoW client files from wow.zamimg.com/sound-ids by FileDataID, bytes unchanged; .mp3 = ffmpeg libmp3lame 64 kbit/s fallback):
  spell-holy-light.ogg   569383 sound/spells/holylight_low_head.ogg            — Holy Light («Свет небес»)
  spell-holy-cast.ogg    569763 sound/spells/cast/holycast.ogg                 — Seal of Righteousness («Печать праведности»)
  spell-holy-impact.ogg  569769 sound/spells/directdamage/holyimpactddmedium.ogg — Judgement («Правосудие»)
Output: src/generated/skill-sound.json, the SKILL_SOUND literal {skill id: [ogg data URI, mp3 data URI]}, inlined at __AZEROT_DATA_SKILL_SOUND__
in script-06/175-skill-sound.js. Run: python3 scripts/build_skill_sound.py [--check]
World of Warcraft sounds are copyright Blizzard Entertainment (see src/assets/audio/NOTICE.md); no licence is granted.
"""
import base64
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
AUDIO = ROOT / 'src/assets/audio'
OUT = ROOT / 'src/generated/skill-sound.json'
SKILLS = {'holylight': 'spell-holy-light', 'crusader': 'spell-holy-cast', 'judgement': 'spell-holy-impact'}


def uri(path, kind):
    return 'data:' + kind + ';base64,' + base64.b64encode(path.read_bytes()).decode('ascii')


def build():
    return json.dumps({k: [uri(AUDIO / (f + '.ogg'), 'audio/ogg'), uri(AUDIO / (f + '.mp3'), 'audio/mpeg')] for k, f in SKILLS.items()}, separators=(',', ':'))


if __name__ == '__main__':
    text = build()
    if '--check' in sys.argv:
        if not OUT.exists() or OUT.read_text(encoding='utf-8') != text:
            raise SystemExit('Skill sound data is out of date: run python3 scripts/build_skill_sound.py')
        print('skill sound data up to date')
    else:
        OUT.write_text(text, encoding='utf-8')
        print('wrote', OUT.relative_to(ROOT), len(text), 'bytes')
