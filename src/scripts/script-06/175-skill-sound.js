  /* Звуки умений WoW Classic (п. 7 плана, владелец 2026-12-23: «продолжай по… звукам»): таблица «умение или заклинание врага → событие →
     файлы» scripts/data/classic-spell-sounds.json и файлы src/assets/audio/spells встраивает сборка (scripts/core_sources.py).
     События — по показу боя (150): precast — пока идёт каст, cast — выпуск, missile — полёт, impact — попадание, channel — канал, area —
     земля и дождь, aura — если у попадания своего звука нет. Идут на шину эффектов (громкость эффектов, музыку не трогают).
     Владелец 2026-12-09: на x4 и x8 звуков нет — у 3–5 героев и мобов будет «галдёж». Разом — не больше SOUND_MAX. */
  const SPELL_SOUND = __AZEROT_DATA_SPELL_SOUND__;
  const SOUND_GAIN = { precast: 0.3, cast: 0.45, missile: 0.25, impact: 0.5, channel: 0.35, area: 0.35, aura: 0.3, flap: 0.9, glide: 3 /* крылья: низкий звук, парение записано тихо — при прежних 0,3 и 0,6 их не слышно под музыкой */,
    paper: 0.5, queue: 0.4, bell: 0.45, reveal0: 2.4, reveal1: 0.6, reveal2: 0.5, reveal3: 0.6, reveal4: 0.5, star: 0.8, coin: 0.7 /* призыв в таверне (190); страница в клиенте записана тихо */, 'mail:coin': 1.3, 'mail:item': 1 /* почта (366): монеты записаны тихо */ }, SOUND_MAX = 5, SOUND_SEC = 3.5, SOUND_LATE = 400, SOUND_WAIT = 1500 /* вне боя звук ждёт свой файл дольше */;
  /* Удары без умения (владелец 2026-12-23: «найди звуки автоатак… они зависят от оружия»): scripts/data/classic-battle-sounds.json — взмах, попадание
     по материалу цели и крит, блок щитом, парирование — и оружие врагов, classic-creature-weapons.json. Ключ звука: 'blow:<оружие>' вблизи,
     'shot:bow', 'shot:gun', 'shot:wand:<школа>' издали. Своего звука у арбалета и метательного в клиенте нет — лук. */
  const BATTLE_SOUND = __AZEROT_DATA_BATTLE_SOUND__;
  const BLOW_GAIN = { swing: 0.32, fire: 0.36, load: 0.18, impact: 0.36, block: 0.36, parry: 0.36 };
  const MAP_SOUND = /^(mount:|item:6948$|summon$|mail$)/; /* грифон (308), камень возвращения (189), призыв (190) и почта (366): звучат вне боя, скорость боя их не глушит */
  const blowHand = {};
  const soundBufs = {}, soundHeld = {};
  let soundVoices = [];
  function soundOn(key) { return S.sound !== false && window.AzerothAudio && window.AzerothAudio.heard() && (speed < 4 || MAP_SOUND.test(key || '')) && !!(window.AudioContext || window.webkitAudioContext); }
  function isBlow(key) { return /^(blow|shot):/.test(key || ''); }
  function blowTable(key) { const k = key.split(':'); return k[0] === 'blow' ? BATTLE_SOUND.weapons[k[1]] : k[1] === 'wand' ? { fire: BATTLE_SOUND.shots.wand[k[2]] || BATTLE_SOUND.shots.wand.arcane } : BATTLE_SOUND.shots[k[1]]; }
  /* Оружие врага из данных Classic; steps — чем он бьёт после смены оружия (Мистер Смайт: сабля, два топора, молот), foe.step — шаг боя (165). */
  function foeArms(u) { const own = BATTLE_SOUND.creatures[u.key] || {}; return (own.steps && u.foe && own.steps[u.foe.step]) || own; }
  /* Чем бьёт боец: оружие героя — из вещей (classic.main, off), врага — из данных Classic. Облик зверя, животное, пустая или разоружённая рука — голая рука.
     Два оружия бьют по очереди. */
  function heldWeapon(u, off) {
    const w = u.classic && (off ? u.classic.off : u.classic.main), bare = (u.classic && u.classic.form) || (!off && (u.effects || []).some(function (f) { return f.kind === 'disarm'; }));
    const kind = bare ? null : u.side === 'enemy' ? foeArms(u)[off ? 'off' : 'main'] : w && w.kind + (w.type === 'twoHand' && BATTLE_SOUND.weapons[w.kind + '2h'] ? '2h' : '');
    return BATTLE_SOUND.weapons[kind] ? kind : null;
  }
  function blowKey(u) { const off = heldWeapon(u, true); blowHand[u.id] = !!off && !blowHand[u.id]; return 'blow:' + ((off && !blowHand[u.id] ? off : heldWeapon(u)) || 'fist'); }
  function foeShot(u) { const own = u.side === 'enemy' && (BATTLE_SOUND.creatures[u.key] || {}).ranged; return own ? 'shot:' + (own === 'gun' ? 'gun' : 'bow') : null; } /* чем враг стреляет или что бросает */
  function autoSound(u, auto) { /* auto — рецепт удара (fxAutoKey, 150) */
    if (auto === 'swing') return blowKey(u);
    if (auto === 'autoshot') return 'shot:' + (u.classic && u.classic.ranged && u.classic.ranged.kind === 'gun' ? 'gun' : 'bow');
    const own = foeShot(u); if (own) return own;
    const wand = u.side === 'hero' && /^wand_(\w+)$/.exec(auto); return wand ? 'shot:wand:' + wand[1] : auto;
  }
  /* Во что попал удар: у героя — доспех класса по уровню Classic (кольчуга и латы), у врага материала в данных нет — плоть. */
  function bodyOf(u) {
    if (!u || u.side !== 'hero' || u.pet || (u.classic && u.classic.form)) return 'flesh';
    return u.cls === 'warrior' || u.cls === 'paladin' ? (u.level >= 40 ? 'plate' : 'chain') : u.cls === 'hunter' && u.level >= 40 ? 'chain' : 'flesh';
  }
  function soundEvents(key) { if (key === 'summon' || key === 'mail') return SPELL_SOUND[key]; if (isBlow(key)) return blowTable(key); if (/^mount:/.test(key || '')) return SPELL_SOUND.mounts[key.slice(6)].sounds; const n = /^foe:(\d+)$/.exec(key || ''); return n ? SPELL_SOUND.creatures[n[1]] : /^item:/.test(key) ? (SPELL_SOUND.items[key.slice(5)] || {}).sounds : (SPELL_SOUND.skills[key] || {}).sounds; }
  function soundFile(id) { return SPELL_SOUND.files[id] || BATTLE_SOUND.files[id]; }
  function soundBuf(ctx, id) {
    if (!soundBufs[id]) {
      soundBufs[id] = fetch(soundFile(id)).then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(function (b) { return new Promise(function (ok, no) { ctx.decodeAudioData(b, ok, no); }); });
      soundBufs[id].catch(function () { delete soundBufs[id]; });
    }
    return soundBufs[id];
  }
  function soundStop(v, sec) { /* затихнуть за sec, а не оборваться щелчком */
    if (!v || v.off) return; v.off = true; soundVoices = soundVoices.filter(function (x) { return x !== v; });
    if (v.src) { const t = v.ctx.currentTime; v.gain.gain.setTargetAtTime(0, t, sec / 3); v.src.stop(t + sec); }
  }
  /* Скачать и разобрать звуки заранее: окно открыто, нажмут сейчас. */
  function soundReady(key) {
    if (!soundOn(key)) return;
    try { if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)(); Object.values(soundEvents(key) || {}).flat().forEach(function (id) { soundBuf(actx, id).catch(function () {}); }); } catch (e) { /* без звука */ }
  }
  /* Один звук события. sec — сколько ему звучать: дальше затихает. Опоздавший к своему моменту (файл ещё качался) не играет. */
  function spellSound(key, event, sec) {
    const list = soundOn(key) && (soundEvents(key) || {})[event]; if (!list) return null;
    const blow = isBlow(key); if (blow && soundVoices.length >= SOUND_MAX - 1) return null; /* белый удар не перебивает умения */
    if (soundVoices.length >= SOUND_MAX) { if (event === 'missile' || event === 'aura' || event === 'area') return null; soundStop(soundVoices[0], 0.15); }
    try {
      if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)(); if (actx.state !== 'running') actx.resume();
      const ctx = actx, v = { ctx: ctx, off: false }, asked = performance.now(); soundVoices.push(v);
      soundBuf(ctx, list[Math.floor(Math.random() * list.length)]).then(function (buf) {
        if (v.off) return; if (performance.now() - asked > (event === 'precast' || event === 'channel' || MAP_SOUND.test(key) ? SOUND_WAIT : SOUND_LATE)) { soundStop(v, 0); return; }
        v.gain = ctx.createGain(); v.gain.gain.value = blow ? BLOW_GAIN[event] || (/^block/.test(event) ? BLOW_GAIN.block : /^parry/.test(event) ? BLOW_GAIN.parry : /^swing/.test(event) ? BLOW_GAIN.swing : BLOW_GAIN.impact) : SOUND_GAIN[key + ':' + event] || SOUND_GAIN[event]; v.src = ctx.createBufferSource(); v.src.buffer = buf; v.src.loop = event === 'precast' && MAP_SOUND.test(key); /* чтение камня дольше своего звука */ v.src.connect(v.gain); v.gain.connect(window.AzerothAudio.effectsOutput(ctx));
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
  function soundLaunch(id, key, flight, crit) { soundRelease(id); if (isBlow(key)) { spellSound(key, /^shot/.test(key) ? 'fire' : crit ? 'swingCrit' : 'swing'); return; } spellSound(key, 'cast'); spellSound(key, 'area'); if (flight > 0) spellSound(key, 'missile', flight / 1000); }
  /* Удар оружием: промах и уклонение — только взмах, парирование — оружием цели (посох деревянный), блок — щитом, иначе материал цели. */
  function blowLand(key, e) {
    if (!e || e.miss || e.dodge || e.immune || e.t === 'immune') return;
    const u = B.byId(st, e.tgt), shot = /^shot/.test(key);
    if (e.parry) { spellSound(key, u && heldWeapon(u) === 'staff' ? 'parryWood' : 'parryMetal'); return; }
    spellSound(key, shot ? 'impact' : e.blocked ? 'blockMetal' : bodyOf(u) + (e.crit ? 'Crit' : ''));
  }
  /* Попадание умения: промах, уклонение и парирование молчат. */
  function soundLand(key, tick, effects) {
    const e = soundEvents(key), hits = (effects || []).filter(function (x) { return x.t === 'dmg' || x.t === 'immune'; });
    if (isBlow(key)) { blowLand(key, hits.find(function (x) { return !x.dot; })); return; }
    if (!e || (hits.length && hits.every(function (x) { return x.miss || x.dodge || x.parry || x.immune || x.t === 'immune'; }))) return;
    spellSound(key, e.impact ? 'impact' : tick ? 'area' : 'aura');
  }
  function soundClear() { Object.keys(soundHeld).forEach(soundRelease); soundVoices.slice().forEach(function (v) { soundStop(v, 0.3); }); }
  /* Файлы умений отряда и врагов — в кэш браузера до боя, чтобы первый удар не молчал. */
  function soundWarm() {
    if (!soundOn()) return;
    const ids = {}, take = function (key) { const e = soundEvents(key); if (e) Object.keys(e).forEach(function (k) { e[k].forEach(function (f) { ids[f] = 1; }); }); };
    st.heroes.concat(st.pets).forEach(function (h) { (h.skills || []).forEach(take); if (h.legend) take((B.ultimate(h.cls, h.spec) || {}).skill); }); st.enemies.forEach(function (e) { e.eskills.forEach(function (s) { take(soundFoeKey(s.id)); }); take(foeShot(e)); Object.values((BATTLE_SOUND.creatures[e.key] || {}).steps || {}).forEach(function (w) { Object.values(w).forEach(function (k) { take('blow:' + k); }); }); }); 
    st.heroes.concat(st.pets, st.enemies).forEach(function (u) { const auto = fxAutoKey(u); if (auto !== 'swing') { take(autoSound(u, auto)); return; } [heldWeapon(u) || 'fist', heldWeapon(u, true)].forEach(function (w) { if (w) take('blow:' + w); }); });
    const q = Object.keys(ids), next = function () { const id = q.shift(); if (id) fetch(soundFile(id)).then(function (r) { return r.arrayBuffer(); }).then(next, next); }; next(); next(); next();
  }
  function soundFoeKey(id) { return String(id).replace(/^cs(\d+)$/, 'foe:$1'); }
