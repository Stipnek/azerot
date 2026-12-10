  /* Владелец 2026-12-06: «звук применения способностей из вова на 1–2 скилла паладина, самые частые». По пробным боям паладина
     (90 боёв, 6–30 ур., три спека) чаще всего: Печать праведности (crusader) 410, Правосудие 408, Молот правосудия 217, Свет небес 185.
     Озвучены Печать праведности, Правосудие и Свет небес — файлы клиента WoW (src/assets/audio/spell-*.ogg, встроены
     scripts/build_skill_sound.py). Играет на шине эффектов (громкость эффектов, музыку не трогает), когда ход показывается в бою. */
  const SKILL_SOUND = __AZEROT_DATA_SKILL_SOUND__;
  const skillSoundBufs = {};
  let skillSoundAt = 0;
  function skillSound(id) {
    /* Владелец 2026-12-09: на скоростях боя x4 и x8 звуков умений нет (на x1–x2 есть) — у 3–5 героев и мобов будет «галдёж». */
    if (S.sound === false || !SKILL_SOUND[id] || document.hidden || speed >= 4) return;
    const now = Date.now(); if (now - skillSoundAt < 150) return; skillSoundAt = now;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC || !window.AzerothAudio || !window.AzerothAudio.effectsOutput) return;
      if (!actx) actx = new AC();
      if (actx.state === 'suspended') actx.resume();
      const ctx = actx, play = function (buf) { const src = ctx.createBufferSource(), g = ctx.createGain(); g.gain.value = 0.7; src.buffer = buf; src.connect(g); g.connect(window.AzerothAudio.effectsOutput(ctx)); src.start(); };
      if (skillSoundBufs[id]) { play(skillSoundBufs[id]); return; }
      const list = SKILL_SOUND[id];
      const tryAt = function (i) { if (i >= list.length) return; fetch(list[i]).then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(function (b) { ctx.decodeAudioData(b, function (buf) { skillSoundBufs[id] = buf; play(buf); }, function () { tryAt(i + 1); }); }, function () { tryAt(i + 1); }); };
      tryAt(0);
    } catch (e) {}
  }
