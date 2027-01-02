  /* Звуки умений WoW Classic (п. 7 плана, владелец 2026-12-23: «продолжай по… звукам»): таблица «умение или заклинание врага → событие →
     файлы» scripts/data/classic-spell-sounds.json и файлы src/assets/audio/spells встраивает сборка (scripts/core_sources.py).
     События — по показу боя (150): precast — пока идёт каст, cast — выпуск, missile — полёт, impact — попадание, channel — канал, area —
     земля и дождь, aura — если у попадания своего звука нет. Идут на шину эффектов (громкость эффектов, музыку не трогают).
     Владелец 2026-12-09: на x4 и x8 звуков нет — у 3–5 героев и мобов будет «галдёж». Разом — не больше SOUND_MAX. */
  const SPELL_SOUND = __AZEROT_DATA_SPELL_SOUND__;
  const SOUND_GAIN = { precast: 0.3, cast: 0.45, missile: 0.25, impact: 0.5, channel: 0.35, area: 0.35, aura: 0.3, flap: 0.9, glide: 3 /* крылья: низкий звук, парение записано тихо — при прежних 0,3 и 0,6 их не слышно под музыкой */,
    paper: 0.5, queue: 0.4, bell: 0.45, reveal0: 2.4, reveal1: 0.6, reveal2: 0.5, reveal3: 0.6, reveal4: 0.5, star: 0.8, play: 0.6, take: 0.6, put: 0.6 /* окна и вещи (176) */, coin: 0.7 /* призыв в таверне (190); страница в клиенте записана тихо */, 'mail:coin': 1.3, 'mail:item': 1 /* почта (366): монеты записаны тихо */ }, SOUND_MAX = 5, SOUND_SEC = 3.5, SOUND_LATE = 400, SOUND_WAIT = 1500 /* вне боя звук ждёт свой файл дольше */;
  /* Удары без умения (владелец 2026-12-23: «найди звуки автоатак… они зависят от оружия»): scripts/data/classic-battle-sounds.json — взмах, попадание
     по материалу цели и крит, блок щитом, парирование — и оружие врагов, classic-creature-weapons.json. Ключ звука: 'blow:<оружие>' вблизи,
     'shot:bow', 'shot:gun', 'shot:wand:<школа>' издали. Своего звука у арбалета и метательного в клиенте нет — лук. */
  const BATTLE_SOUND = __AZEROT_DATA_BATTLE_SOUND__;
  const BLOW_GAIN = { swing: 0.32, fire: 0.36, load: 0.18, impact: 0.36, block: 0.36, parry: 0.36 };
  const MAP_SOUND = /^(mount:|item:6948$|summon$|mail$|outside:|ui:|thing:)/; /* грифон (308), камень возвращения (189), призыв (190), почта (366), воскрешение после боя (moments), окна и вещи (176): звучат вне боя, скорость боя их не глушит */
  const blowHand = {};
  const soundBufs = {}, soundHeld = {};
  let soundVoices = [];
  /* Громко — свой герой и его цель, остальные тише (владелец 2027-01-01: «в бою 5 на 5 не должно быть каши»). Звук без бойца (карта, таверна) — как есть. */
  const SOUND_SOFT = 0.45;
  function soundSoft(ids) { const on = [].concat(ids || []).filter(function (id) { return st && toks[id]; }); return on.length > 0 && !on.some(function (id) { return id === aimId || id === (meHero() || {}).id; }); }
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
    if (auto === 'autoshot' || auto === 'gunshot') return 'shot:' + (auto === 'gunshot' ? 'gun' : 'bow');
    const own = foeShot(u); if (own) return own;
    const wand = u.side === 'hero' && /^wand_(\w+)$/.exec(auto); return wand ? 'shot:wand:' + wand[1] : auto;
  }
  /* Во что попал удар: у героя — доспех класса по уровню Classic (кольчуга и латы), у врага материала в данных нет — плоть. */
  function bodyOf(u) {
    if (!u || u.side !== 'hero' || u.pet || (u.classic && u.classic.form)) return 'flesh';
    return u.cls === 'warrior' || u.cls === 'paladin' ? (u.level >= 40 ? 'plate' : 'chain') : u.cls === 'hunter' && u.level >= 40 ? 'chain' : 'flesh';
  }
  function soundEvents(key) { if (key === 'summon' || key === 'mail') return SPELL_SOUND[key]; const m = /^(?:moment|outside):(\w+)$/.exec(key || ''); if (m) return SPELL_SOUND.moments[m[1]].sounds; const w = /^(ui|thing):(\w+)$/.exec(key || ''); if (w) return w[1] === 'ui' ? { play: SPELL_SOUND.ui[w[2]] } : SPELL_SOUND.things[w[2]].sounds; if (isBlow(key)) return blowTable(key); if (/^mount:/.test(key || '')) return SPELL_SOUND.mounts[key.slice(6)].sounds; const n = /^foe:(\d+)$/.exec(key || ''); return n ? SPELL_SOUND.creatures[n[1]] : /^item:/.test(key) ? (SPELL_SOUND.items[key.slice(5)] || {}).sounds : (SPELL_SOUND.skills[key] || {}).sounds; }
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
  /* Пустить файл; опоздавший к своему моменту больше чем на late мс (файл ещё качался) не играет. */
  function soundStart(v, list, gain, late, loop) {
    if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)(); if (actx.state !== 'running') actx.resume();
    const ctx = v.ctx = actx, asked = performance.now();
    soundBuf(ctx, list[Math.floor(Math.random() * list.length)]).then(function (buf) {
      if (v.off) return; if (performance.now() - asked > late) { soundStop(v, 0); return; }
      v.gain = ctx.createGain(); v.gain.gain.value = gain; v.src = ctx.createBufferSource(); v.src.buffer = buf; v.src.loop = !!loop; v.src.connect(v.gain); v.gain.connect(window.AzerothAudio.effectsOutput(ctx));
      v.src.onended = function () { v.off = true; soundVoices = soundVoices.filter(function (x) { return x !== v; }); }; v.src.start();
    }, function () { soundStop(v, 0); });
  }
  /* Один звук события. sec — сколько ему звучать: дальше затихает. who — чей звук (бойцы): чужой тише и не вытесняет звук своего героя. */
  function spellSound(key, event, sec, who) {
    const list = soundOn(key) && (soundEvents(key) || {})[event]; if (!list) return null;
    const blow = isBlow(key), soft = soundSoft(who), full = soundVoices.length >= SOUND_MAX - (blow ? 1 : 0); /* белый удар не перебивает умения */
    if (full) {
      const weak = soundVoices.find(function (x) { return x.soft; }), out = soft ? null : weak || (blow ? null : soundVoices[0]);
      if (!out || !blow && (event === 'missile' || event === 'aura' || event === 'area')) return null; soundStop(out, 0.15);
    }
    try {
      const v = { off: false, soft: soft }, gain = blow ? BLOW_GAIN[event] || (/^block/.test(event) ? BLOW_GAIN.block : /^parry/.test(event) ? BLOW_GAIN.parry : /^swing/.test(event) ? BLOW_GAIN.swing : BLOW_GAIN.impact) : SOUND_GAIN[key + ':' + event] || SOUND_GAIN[event]; soundVoices.push(v);
      soundStart(v, list, gain * (soft ? SOUND_SOFT : 1), event === 'precast' || event === 'channel' || MAP_SOUND.test(key) ? SOUND_WAIT : SOUND_LATE, event === 'precast' && MAP_SOUND.test(key) /* чтение камня дольше своего звука */);
      setTimeout(function () { soundStop(v, 0.4); }, (sec || SOUND_SEC) * 1000);
      return v;
    } catch (e) { return null; }
  }
  /* Каст и канал: один звук на бойца; каст смолкает с выпуском, канал тянется, пока идут тики. */
  function soundHold(id, key, event, ms, all) { /* all — звук для всего отряда: громкий, кто бы ни читал */
    const h = soundHeld[id];
    if (h && h.key === key && h.event === event) { clearTimeout(h.timer); h.timer = setTimeout(function () { soundRelease(id); }, ms); return; }
    soundRelease(id); const v = spellSound(key, event, 12, all ? null : id); if (!v) return;
    soundHeld[id] = { key: key, event: event, v: v, timer: setTimeout(function () { soundRelease(id); }, ms) };
  }
  function soundRelease(id) { const h = soundHeld[id]; if (!h) return; clearTimeout(h.timer); delete soundHeld[id]; soundStop(h.v, 0.25); }
  function soundLaunch(id, key, flight, crit) {
    soundRelease(id);
    if (isBlow(key)) { const shot = /^shot/.test(key), u = st && B.byId(st, id); spellSound(key, shot ? 'fire' : crit ? 'swingCrit' : 'swing', 0, id); if (u && !shot) voice(u, 'attack', crit); return; }
    if (key === 'feign') voice(B.byId(st, id), 'death'); /* в клиенте беззвучно; охотник падает со своим предсмертным криком (владелец 2027-01-02) */
    spellSound(key, 'cast', 0, id); spellSound(key, 'area', 0, id); if (flight > 0) spellSound(key, 'missile', flight / 1000, id);
  }
  /* Удар оружием: промах и уклонение — только взмах, парирование — оружием цели (посох деревянный), блок — щитом, иначе материал цели. */
  function blowLand(key, e) {
    if (!e || e.miss || e.dodge || e.immune || e.t === 'immune') return;
    const u = B.byId(st, e.tgt), shot = /^shot/.test(key), who = [e.src, e.tgt];
    if (e.parry) { spellSound(key, u && heldWeapon(u) === 'staff' ? 'parryWood' : 'parryMetal', 0, who); return; }
    spellSound(key, shot ? 'impact' : e.blocked ? 'blockMetal' : bodyOf(u) + (e.crit ? 'Crit' : ''), 0, who);
  }
  /* Попадание умения: промах, уклонение и парирование молчат. */
  function soundLand(key, tick, effects) {
    const e = soundEvents(key), hits = (effects || []).filter(function (x) { return x.t === 'dmg' || x.t === 'immune'; });
    if (isBlow(key)) { blowLand(key, hits.find(function (x) { return !x.dot; })); return; }
    if (!e || (hits.length && hits.every(function (x) { return x.miss || x.dodge || x.parry || x.immune || x.t === 'immune'; }))) return;
    spellSound(key, e.impact ? 'impact' : tick ? 'area' : 'aura', 0, (effects || []).reduce(function (a, x) { return a.concat(x.src, x.tgt); }, []));
  }
  /* Голоса бойцов (владелец 2027-01-01: «смерть, боль и нападение врагов и героев»): CreatureSoundData клиента, файлы src/assets/audio/voices.
     aggro — враг вступает в бой, attack — выкрик удара вблизи, hurt — боль, death — вместе со сценой смерти (deathLook, 150). Чего у бойца в клиенте
     нет (бес; «нападение» у игровых рас, кроме человека-мужчины), то молчит. Чтобы не было каши: вскрикивают от каждого удара и выкрикивают
     удар только свой герой и его цель, остальные — лишь от крита и гибели, тише; одинаковый крик второй раз не ложится; разом не больше VOICE_MAX,
     важный вытесняет неважный. */
  const VOICE_GAIN = { aggro: 0.5, attack: 0.26, hurt: 0.34, death: 0.6, oom: 0.5 }, VOICE_RANK = { attack: 1, hurt: 2, aggro: 3, death: 4 }, VOICE_MAX = 3, VOICE_WAIT = { attack: 3000, hurt: 1500 };
  let voicesLive = []; const voiceAt = {};
  function heroSex(u) { return u.isMain && S.hero ? S.hero.gender || /^(female)?/.exec(S.hero.look || '')[0] || 'male' : HERO_WOMEN.indexOf(u.name) !== -1 ? 'female' : 'male'; }
  function voiceOf(u) {
    if (u.totem || u.dummy) return null;
    const form = u.form === 'moonkin' ? 'moonkin' : u.classic && u.classic.form;
    return BATTLE_SOUND.who[u.side === 'enemy' ? 'creature:' + u.key : u.pet ? (u.called ? 'creature:' + u.called : 'pet:' + u.spec) : form ? 'form:' + form : 'hero:' + u.race + '-' + heroSex(u)] || null;
  }
  function voice(u, event, crit, lead) { /* lead — первый крик боя: цели ещё нет, он громкий */
    const id = voiceOf(u), row = BATTLE_SOUND.voices[id] || {}, list = crit && row[event + 'Crit'] || row[event], soft = !lead && soundSoft(u.id), now = performance.now(), mark = u.id + event;
    if (!list || !soundOn() || soft && (event === 'attack' || event === 'hurt' && !crit) || VOICE_WAIT[event] && !crit && now - voiceAt[mark] < VOICE_WAIT[event]) return null;
    const rank = VOICE_RANK[event] * 2 + (soft ? 0 : 1), same = (voicesLive = voicesLive.filter(function (x) { return !x.off; })).find(function (x) { return x.id === id && x.event === event; });
    const out = same || (voicesLive.length >= VOICE_MAX ? voicesLive.slice().sort(function (a, b) { return a.rank - b.rank; })[0] : null);
    if (out && out.rank >= rank) return null; if (out) soundStop(out, 0.15);
    voicesLive.forEach(function (x) { if (x.unit === u.id) soundStop(x, 0.1); }); /* у бойца один голос: предсмертный крик обрывает вскрик */
    const v = { off: false, id: id, unit: u.id, event: event, rank: rank, soft: soft }; voiceAt[mark] = now;
    try { soundStart(v, list, VOICE_GAIN[event] * (soft ? SOUND_SOFT : 1), event === 'aggro' ? SOUND_WAIT : SOUND_LATE); } catch (e) { return null; }
    voicesLive.push(v); return v;
  }
  /* Начало боя: вожак, за ним ещё один враг с другим голосом — не вся толпа разом. */
  function openAura(h) { const f = h.cls === 'paladin' && h.effects.find(function (x) { return (x.kind === 'aura' || x.kind === 'resaura') && x.src === h.id && B.SKILLS[x.aura]; }); return f ? f.aura : ''; }
  function voicesMeet() {
    const seen = {}, list = st.enemies.filter(function (e) { return e.hp > 0 && !e.ghost; }).sort(function (a, b) { return (b.boss ? 1 : 0) - (a.boss ? 1 : 0); }).filter(function (e) { const v = voiceOf(e); if (!v || seen[v] || !BATTLE_SOUND.voices[v].aggro) return false; return (seen[v] = true); });
    const dark = st.heroes.filter(function (h) { return h.shadowform && h.hp > 0; }), own = dark.find(function (h) { return h === meHero(); }) || dark[0]; if (own) spellSound('moment:shadowform', 'impact', 0, own.id); /* «Облик Тьмы» надет к бою, как облик друида */
    const pal = st.heroes.filter(function (h) { return h.hp > 0 && openAura(h); }), lead = pal.find(function (h) { return h === meHero(); }) || pal[0]; if (lead) spellSound(openAura(lead), 'cast', 0, lead.id); /* аура паладина: одна на отряд */
    if (list[0]) voice(list[0], 'aggro', false, true); if (list[1]) fxLater(700 / speed, function () { voice(list[1], 'aggro'); });
  }
  /* «Не хватает маны» голосом расы и пола (Classic, VocalUISounds; владелец 2027-01-01): только свой герой, на языке страницы, выключается в
     настройках звука, как Error Speech клиента. Событие oom приходит раз, пока мана не вернётся до трети (120), поэтому фраза не повторяется на каждом ходу. */
  function lackSpeech(u) {
    const row = u === meHero() && window.AzerothAudio.errorSpeech() && BATTLE_SOUND.speech[u.race + '-' + heroSex(u)], list = row && (row[document.documentElement.lang] || row.en);
    if (!list || !soundOn() || u.hp <= 0) return null;
    voicesLive = voicesLive.filter(function (x) { return !x.off; }); if (voicesLive.some(function (x) { return x.unit === u.id && x.event === 'death'; })) return null;
    const v = { off: false, id: 'speech', unit: u.id, event: 'oom', rank: VOICE_RANK.aggro * 2, soft: false };
    try { soundStart(v, list, VOICE_GAIN.oom, SOUND_WAIT); } catch (e) { return null; }
    voicesLive.push(v); return v;
  }
  /* Подняли павших после боя или между комнатами (B.partyAid): звук «Воскрешения», один на всех. */
  function soundAid(aid) { if ((aid || []).some(function (a) { return a.act === 'raise'; })) ['cast', 'impact'].forEach(function (e) { spellSound('outside:resurrection', e); }); }
  function soundClear() { voicesLive.forEach(function (v) { soundStop(v, 0.3); }); voicesLive = []; Object.keys(voiceAt).forEach(function (k) { delete voiceAt[k]; }); Object.keys(soundHeld).forEach(soundRelease); soundVoices.slice().forEach(function (v) { soundStop(v, 0.3); }); }
  /* Файлы умений отряда и врагов — в кэш браузера до боя, чтобы первый удар не молчал. */
  function soundWarm() {
    if (!soundOn()) return;
    const ids = {}, take = function (key) { const e = soundEvents(key); if (e) Object.keys(e).forEach(function (k) { e[k].forEach(function (f) { ids[f] = 1; }); }); };
    st.heroes.concat(st.pets).forEach(function (h) { (h.skills || []).forEach(take); if (h.legend) take((B.ultimate(h.cls, h.spec) || {}).skill); }); st.enemies.forEach(function (e) { e.eskills.forEach(function (s) { take(soundFoeKey(s.id)); }); [e].concat(foeSummons(e)).forEach(function (u) { foeProcSpells(u).forEach(function (id) { take('foe:' + id); }); }); take(foeShot(e)); Object.values((BATTLE_SOUND.creatures[e.key] || {}).steps || {}).forEach(function (w) { Object.values(w).forEach(function (k) { take('blow:' + k); }); }); }); 
    st.heroes.concat(st.pets, st.enemies).forEach(function (u) { const auto = fxAutoKey(u); if (auto !== 'swing') { take(autoSound(u, auto)); return; } [heldWeapon(u) || 'fist', heldWeapon(u, true)].forEach(function (w) { if (w) take('blow:' + w); }); });
    if (st.heroes.some(function (h) { return h.soulstone; })) take('moment:soulstone'); if (st.heroes.some(function (h) { return h.shadowform; })) take('moment:shadowform'); if (st.heroes.some(function (h) { return h.cls === 'warrior'; })) take('moment:battleshout'); if (st.heroes.some(function (h) { return h.cls === 'rogue'; })) take('moment:venom');
    if (st.heroes.some(function (h) { return h.legend && (B.ultimate(h.cls, h.spec) || {}).skill === 'ultraise'; })) soundReady('ultraise'); /* раз за бой и на весь отряд: разобрать заранее, на слабом телефоне он опаздывал */
    const me = meHero(), lack = me && me.maxMana && window.AzerothAudio.errorSpeech() && BATTLE_SOUND.speech[me.race + '-' + heroSex(me)]; if (lack) (lack[document.documentElement.lang] || lack.en).forEach(function (f) { ids['v' + f] = 1; });
    const cries = st.enemies.concat(st.heroes, st.pets).map(function (u) { return BATTLE_SOUND.voices[voiceOf(u)] || {}; });
    ['aggro', 'hurt', 'death', 'hurtCrit', 'attack', 'attackCrit'].forEach(function (e) { cries.forEach(function (v) { (v[e] || []).forEach(function (f) { ids['v' + f] = 1; }); }); }); /* буква — порядок: числа объект ставит по величине */
    const q = Object.keys(ids), next = function () { const id = (q.shift() || '').replace('v', ''); if (id) fetch(soundFile(id)).then(function (r) { return r.arrayBuffer(); }).then(next, next); }; next(); next(); next();
  }
  function foeSummons(u) { return ((B.enemySkills.DATA.enemies[u.key] || {}).skills || []).reduce(function (a, s) { return a.concat(((B.enemySkills.DATA.spells[s.spell] || {}).effects || []).filter(function (x) { return x.type === 'summon' && x.enemy; }).map(function (x) { return { key: x.enemy }; })); }, []); } /* призванных в начале боя нет, а живут они один удар */
  function foeProcSpells(u) { return ((B.enemySkills.DATA.enemies[u.key] || {}).skills || []).reduce(function (a, s) { return a.concat(((B.enemySkills.DATA.spells[s.spell] || {}).effects || []).filter(function (x) { return x.type === 'proc' && x.on === 'hit' && x.spell; }).map(function (x) { return x.spell; })); }, []); }
  /* Сработало от удара врага (Процесс отравления, Нокдаун: foeProcs, 165) — звук самого срабатывания, а не второй взмах. В событии его имени нет: оно — в эффекте цели. */
  function procSound(actor, effects) {
    const own = foeProcSpells(actor); if (!own.length) return null;
    const hit = effects.filter(function (e) { return e.t === 'debuff'; }).map(function (e) { return (B.byId(st, e.tgt).effects || []).find(function (f) { return f.src === actor.id && own.indexOf(f.spell) !== -1; }); }).find(Boolean), key = hit && 'foe:' + hit.spell;
    return key && soundEvents(key) ? key : null;
  }
  function soundFoeKey(id) { return String(id).replace(/^cs(\d+)$/, 'foe:$1'); }
