  /* Звуки умений WoW Classic (п. 7 плана, владелец 2026-12-23: «продолжай по… звукам»): таблица «умение или заклинание врага → событие →
     файлы» scripts/data/classic-spell-sounds.json и файлы src/assets/audio/spells встраивает сборка (scripts/core_sources.py).
     События — по показу боя (150): precast — пока идёт каст, cast — выпуск, missile — полёт, impact — попадание, channel — канал, area —
     земля и дождь, aura — если у попадания своего звука нет. Идут на шину эффектов (громкость эффектов, музыку не трогают).
     Владелец 2026-12-09: на x4 и x8 звуков нет — у 3–5 героев и мобов будет «галдёж». Разом — не больше SOUND_MAX. */
  const SPELL_SOUND = __AZEROT_DATA_SPELL_SOUND__;
  const SOUND_GAIN = { precast: 0.3, cast: 0.45, missile: 0.25, impact: 0.5, channel: 0.35, area: 0.35, aura: 0.3, block: 0.3 }, SOUND_MAX = 5, SOUND_SEC = 3.5, SOUND_LATE = 400;
  /* Удары без умения (владелец 2026-12-23: «удары в милли тоже надо озвучить»): своих звуков оружия в собранном наборе нет, играют записи WoW
     из него же — взмах, общий у приёмов ближнего боя, попадание Подрезать сухожилия и Раздирания, щит — Блок щитом, стрела — Прицельный выстрел. */
  const SWING_SOUND = { swing: { cast: [569827, 569828, 569829, 569830, 569831], impact: [568003], block: [569473] }, autoshot: { impact: [569554, 569565, 569631] } };
  const soundBufs = {}, soundHeld = {};
  let soundVoices = [];
  function soundOn() { return S.sound !== false && !document.hidden && speed < 4 && !!(window.AzerothAudio && window.AzerothAudio.effectsOutput) && !!(window.AudioContext || window.webkitAudioContext); }
  function soundEvents(key) { if (SWING_SOUND[key]) return SWING_SOUND[key]; const n = /^foe:(\d+)$/.exec(key || ''); return n ? SPELL_SOUND.creatures[n[1]] : (SPELL_SOUND.skills[key] || {}).sounds; }
  function soundBuf(ctx, id) {
    if (!soundBufs[id]) {
      soundBufs[id] = fetch(SPELL_SOUND.files[id]).then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(function (b) { return new Promise(function (ok, no) { ctx.decodeAudioData(b, ok, no); }); });
      soundBufs[id].catch(function () { delete soundBufs[id]; });
    }
    return soundBufs[id];
  }
  function soundStop(v, sec) { /* затихнуть за sec, а не оборваться щелчком */
    if (!v || v.off) return; v.off = true; soundVoices = soundVoices.filter(function (x) { return x !== v; });
    if (v.src) { const t = v.ctx.currentTime; v.gain.gain.setTargetAtTime(0, t, sec / 3); v.src.stop(t + sec); }
  }
  /* Один звук события. sec — сколько ему звучать: дальше затихает. Опоздавший к своему моменту (файл ещё качался) не играет. */
  function spellSound(key, event, sec) {
    const list = soundOn() && (soundEvents(key) || {})[event]; if (!list) return null;
    if (SWING_SOUND[key] && soundVoices.length >= SOUND_MAX - 1) return null; /* белый удар не перебивает умения */
    if (soundVoices.length >= SOUND_MAX) { if (event === 'missile' || event === 'aura' || event === 'area') return null; soundStop(soundVoices[0], 0.15); }
    try {
      if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume();
      const ctx = actx, v = { ctx: ctx, off: false }, asked = performance.now(); soundVoices.push(v);
      soundBuf(ctx, list[Math.floor(Math.random() * list.length)]).then(function (buf) {
        if (v.off) return; if (performance.now() - asked > (event === 'precast' || event === 'channel' ? 1500 : SOUND_LATE)) { soundStop(v, 0); return; }
        v.gain = ctx.createGain(); v.gain.gain.value = SOUND_GAIN[event] * (SWING_SOUND[key] ? 0.7 : 1); v.src = ctx.createBufferSource(); v.src.buffer = buf; v.src.connect(v.gain); v.gain.connect(window.AzerothAudio.effectsOutput(ctx));
        v.src.onended = function () { v.off = true; soundVoices = soundVoices.filter(function (x) { return x !== v; }); }; v.src.start();
      }, function () { soundStop(v, 0); });
      setTimeout(function () { soundStop(v, 0.4); }, (sec || SOUND_SEC) * 1000);
      return v;
    } catch (e) { return null; }
  }
  /* Каст и канал: один звук на бойца; каст смолкает с выпуском, канал тянется, пока идут тики. */
  function soundHold(id, key, event, ms) {
    const h = soundHeld[id];
    if (h && h.key === key && h.event === event) { clearTimeout(h.timer); h.timer = setTimeout(function () { soundRelease(id); }, ms); return; }
    soundRelease(id); const v = spellSound(key, event, 12); if (!v) return;
    soundHeld[id] = { key: key, event: event, v: v, timer: setTimeout(function () { soundRelease(id); }, ms) };
  }
  function soundRelease(id) { const h = soundHeld[id]; if (!h) return; clearTimeout(h.timer); delete soundHeld[id]; soundStop(h.v, 0.25); }
  function soundLaunch(id, key, flight) { soundRelease(id); spellSound(key, 'cast'); spellSound(key, 'area'); if (flight > 0) spellSound(key, 'missile', flight / 1000); }
  /* Попадание: промах, уклонение и парирование молчат (слышен взмах), блок белого удара звучит щитом. */
  function soundLand(key, tick, effects) {
    const e = soundEvents(key), hits = (effects || []).filter(function (x) { return x.t === 'dmg' || x.t === 'immune'; }); if (!e || (hits.length && hits.every(function (x) { return x.miss || x.dodge || x.parry || x.immune || x.t === 'immune'; }))) return;
    if (e.block && hits.some(function (x) { return x.blocked; })) spellSound(key, 'block'); else spellSound(key, e.impact ? 'impact' : tick ? 'area' : 'aura');
  }
  function soundClear() { Object.keys(soundHeld).forEach(soundRelease); soundVoices.slice().forEach(function (v) { soundStop(v, 0.3); }); }
  /* Файлы умений отряда и врагов — в кэш браузера до боя, чтобы первый удар не молчал. */
  function soundWarm() {
    if (!soundOn()) return;
    const ids = {}, take = function (key) { const e = soundEvents(key); if (e) Object.keys(e).forEach(function (k) { e[k].forEach(function (f) { ids[f] = 1; }); }); };
    st.heroes.concat(st.pets).forEach(function (h) { (h.skills || []).forEach(take); }); st.enemies.forEach(function (e) { e.eskills.forEach(function (s) { take(soundFoeKey(s.id)); }); }); take('swing'); take('autoshot');
    const q = Object.keys(ids), next = function () { const id = q.shift(); if (id) fetch(SPELL_SOUND.files[id]).then(function (r) { return r.arrayBuffer(); }).then(next, next); }; next(); next(); next();
  }
  function soundFoeKey(id) { return String(id).replace(/^cs(\d+)$/, 'foe:$1'); }
