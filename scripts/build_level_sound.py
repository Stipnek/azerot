"""Inline the owner-supplied WoW «Level Up» sound into the game (slice 1 step 3 sector 7, owner 2026-12-03).

Input: src/assets/audio/level-up.ogg (bytes as supplied) and its .mp3 fallback.
Output: src/scripts/script-06.<37 tildes>level-sound.edits.json (data URIs inlined; the game fetches nothing).
The sound replaces the synthesized chord in levelUpFx and goes through the WebAudio effects bus, like the spec switch sound
(a separate <audio> element takes audio focus from the background music on phones).
Run: python3 scripts/build_level_sound.py [--check]
World of Warcraft sounds are copyright Blizzard Entertainment (see src/assets/audio/NOTICE.md); no licence is granted.
"""
import base64
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
AUDIO = ROOT / 'src/assets/audio'
OUT = ROOT / ('src/scripts/script-06.' + '~' * 37 + 'level-sound.edits.json')
SOURCE_SHA256 = 'd6b8884a64eac761cbb061e28a3cfe001324a01b19917a813ae6bb6c1a0879c3'
HEAD_OLD = "  /* Новый уровень вашего героя: надпись на весь экран и звук в духе WoW (синтез, без файлов игры). */\n  function levelUpFx(n) {\n"
HEAD_NEW = "  /* Новый уровень вашего героя: надпись на весь экран и звук WoW «Level Up» от владельца (src/assets/audio, встроен scripts/build_level_sound.py). */\n  function levelUpFx(n) {\n"
OLD = """    if (S.sound === false) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      if (!actx) actx = new AC();
      if (actx.state === 'suspended') actx.resume();
      const t0 = actx.currentTime + 0.05, m = actx.createGain(); m.gain.value = 0.2; m.connect(window.AzerothAudio.effectsOutput(actx));
      const tone = function (f, at, len, type, vol) {
        const o = actx.createOscillator(), g = actx.createGain(); o.type = type; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t0 + at); g.gain.exponentialRampToValueAtTime(vol, t0 + at + 0.04); g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + len);
        o.connect(g); g.connect(m); o.start(t0 + at); o.stop(t0 + at + len + 0.05);
      };
      /* светлый «колокольный» аккорд с восходящим арпеджио и длинным хвостом */
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach(function (f, i) { tone(f, i * 0.07, 1.6, 'sine', 0.5); tone(f * 2.01, i * 0.07, 0.8, 'sine', 0.12); });
      [261.63, 392, 523.25].forEach(function (f) { tone(f, 0.35, 1.8, 'triangle', 0.35); });
    } catch (e) {}
  }
"""
NEW = """    levelUpSound();
  }
  /* Сектор 7: звук через WebAudio-шину эффектов (громкость эффектов из настроек), музыку не трогает — как звук смены спека. */
  function levelUpSound() {
    if (S.sound === false) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC || !window.AzerothAudio || !window.AzerothAudio.effectsOutput) return;
      if (!actx) actx = new AC();
      if (actx.state === 'suspended') actx.resume();
      const ctx = actx, play = function (buf) { const src = ctx.createBufferSource(), g = ctx.createGain(); g.gain.value = 0.8; src.buffer = buf; src.connect(g); g.connect(window.AzerothAudio.effectsOutput(ctx)); src.start(); };
      if (levelUpSound.buf) { play(levelUpSound.buf); return; }
      const bytes = function (uri) { const bin = atob(uri.slice(uri.indexOf(',') + 1)), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u.buffer; };
      const decode = function (uri, fail) { ctx.decodeAudioData(bytes(uri), function (buf) { levelUpSound.buf = buf; play(buf); }, fail); };
      decode(LEVEL_SOUND.ogg, function () { decode(LEVEL_SOUND.mp3, function () {}); });
    } catch (e) {}
  }
"""


def uri(path, kind):
    return 'data:' + kind + ';base64,' + base64.b64encode(path.read_bytes()).decode('ascii')


def build():
    sound = {'ogg': uri(AUDIO / 'level-up.ogg', 'audio/ogg'), 'mp3': uri(AUDIO / 'level-up.mp3', 'audio/mpeg')}
    data = '  const LEVEL_SOUND = ' + json.dumps(sound, separators=(',', ':')) + ';\n'
    return {
        'sourceSha256': SOURCE_SHA256,
        'description': 'Slice 1 step 3 sector 7 (owner 2026-12-03): the owner-supplied WoW «Level Up» sound plays with the «Новый уровень» notice through the WebAudio effects bus, replacing the synthesized chord; built by scripts/build_level_sound.py.',
        'edits': [
            {'name': 'Level Up sound data', 'old': HEAD_OLD, 'new': data + HEAD_NEW},
            {'name': 'Level Up sound replaces the synthesized chord', 'old': OLD, 'new': NEW},
        ],
    }


if __name__ == '__main__':
    text = json.dumps(build(), ensure_ascii=False, indent=1) + '\n'
    if '--check' in sys.argv:
        if not OUT.exists() or OUT.read_text(encoding='utf-8') != text:
            raise SystemExit('Level sound edit is out of date: run python3 scripts/build_level_sound.py')
        print('level sound edit up to date')
    else:
        OUT.write_text(text, encoding='utf-8')
        print('wrote', OUT.relative_to(ROOT), len(text), 'bytes')
