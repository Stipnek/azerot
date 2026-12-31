  /* Случайная встреча по дороге к заданию: соло-бой мейна с 1–3 обычными врагами зоны его уровня (AMBUSH_MAX). */
  /* 2026-12-10: zones from the quest machine (Wetlands, Hillsbrad, Alterac) had no ambush pool and fell back to Elwynn's wolves and kobolds.
     Their pool is the ordinary enemies of the zone's one-hero quest fights (no bosses). */
  const AMBUSH_ZONE_POOL = {}, AMBUSH_OWN = ['elwynn', 'duskwood', 'westfall', 'redridge']; /* у этих зон свои списки, ambushFoes */
  /* Нападать некому: у дороги этой земли в Classic врагов нет (Перевал Мертвого Ветра), и заданий в ней нет. */
  function ambushNobody(hz) { return AMBUSH_OWN.indexOf(hz) === -1 && !ambushZonePool(hz).length; }
  function ambushZonePool(hz) {
    if (AMBUSH_ZONE_POOL[hz]) return AMBUSH_ZONE_POOL[hz];
    const seen = {};
    QUESTS.forEach(function (q) {
      const e = B.ENCOUNTERS[q.k], pl = PLACES[q.d];
      if (!e || !pl || pl.z !== hz || e.type !== 'solo' || e.size !== 1) return;
      (e.enemies || []).forEach(function (k) { const en = B.ENEMIES[k]; if (en && en.hp < 1000) seen[k] = 1; });
    });
    return (AMBUSH_ZONE_POOL[hz] = Object.keys(seen));
  }
  /* Засада начинается как одиночное задание (soloPack, 030; правило 13): один враг, в «Хардкоре» 2–3. Проигрыш засады ничего не стоит (toPrep, 220).
     AMBUSH_MAX — предел точного списка: волны сопровождения и охрана, его же проверяет build_quest_data.py. */
  const AMBUSH_MAX = 3;
  /* Случайные враги дороги: soloPack (030) одного вида из пула зоны. Их же видит незаметный разбойник (305). */
  function ambushFoes() {
    const p = mePos(), hz = heroZone();
    const own = AMBUSH_OWN.indexOf(hz) === -1 && ambushZonePool(hz).length ? ambushZonePool(hz) : null;
    const pools = own || (hz === 'duskwood' ? ['starvingDireWolf', 'pygmyVenomSpider', 'skeletalHorror'] : hz === 'westfall' ? ['youngGoretusk', 'fleshripper', 'looter'] : hz === 'redridge' ? ['redridgeMongrel', 'tarantula', 'murlocShorestriker'] : p.y < 56 ? ['timberWolf', 'koboldVermin', 'defiasThug'] : p.x > 60 ? ['murloc', 'prowler', 'defiasBandit'] : p.x < 32 ? ['defiasThug', 'stonetuskBoar', 'riverpawRunt'] : ['stonetuskBoar', 'koboldTunneler', 'defiasThug']);
    const sp = pools[Math.floor(Math.random() * pools.length)];
    return Array(soloPack()).fill(sp);
  }
  /* opts (optional): enemies (exact list), level, name, text, fail (called when the fight is lost) — escort waves and guarded gather nodes;
     banner, sneak, seen — the hidden rogue's own fight (305); group — the group quest whose guards the whole party fights (its level, size, elite).
     An exact list (ownLevels) fights at its own Classic levels, like a quest fight; a random road ambush — at the hero's level. */
  function ambush(resume, opts) {
    const hz = heroZone(), o = opts || {}, lv = Math.max(1, Math.min(B.XPC.cap, o.level || S.level));
    const list = o.enemies ? o.enemies.slice() : ambushFoes(); /* волны и охрана — до AMBUSH_MAX, проверяет build_quest_data.py */
    B.ENCOUNTERS.ambush = { room: true, enrage: { after: 100, every: 10, step: 0.15 }, name: o.name || 'Засада на дороге', place: ZONES[hz].name, scene: hz === 'duskwood' ? 'duskwood' : hz === 'westfall' ? 'fields' : hz === 'redridge' ? 'redridge' : 'forest', type: o.group ? 'group' : 'solo', size: o.group ? o.group.size : 1, level: o.group ? o.group.level : lv, elite: !!(o.group && o.group.elite), ownLevels: !!o.enemies, cnt: list.length,
      text: o.text || 'В пути на тебя напали', enemies: list };
    S.amb = { resume: resume, fail: o.fail, sneak: !!o.sneak, seen: !!o.seen, group: !!o.group };
    const wc = $('mapui').querySelector('.wcap'); if (wc) wc.remove();
    $('mapui').insertAdjacentHTML('beforeend', '<div class="ambx" role="status">' + gameIcon('fight') + ' ' + esc(o.banner || 'Засада!') + '</div>');
    setTimeout(function () { run = null; beginBattle('ambush', null); }, 900);
  }
  function qPlace(q) { const s = qState(q.k); return s === 1 ? q.d : s === 2 ? (q.e || q.t) : q.t; }
  function placeQuests(pl) { return QUESTS.filter(function (q, i) { return qVisible(i) && qPlace(q) === pl; }); }
  function qCount(n) { const a = n % 100, b = n % 10; return n + (a > 10 && a < 15 ? ' квестов' : b === 1 ? ' квест' : b > 1 && b < 5 ? ' квеста' : ' квестов'); }
  /* Камни призыва за квесты (решено 15 ноября): квест даёт 5 + уровень (×1,5 у группового). Ежедневных заданий нет (владелец 2026-12-12: в Classic их не было). */
  function qStones(k) {
    const e0 = encOf(k);
    if (qRepN(k)) return 0;
    return Math.round((5 + e0.level) * (e0.size >= 3 ? 1.5 : 1));
  }
  /* Деньги задания — Classic 1.12 (владелец 2026-12-23); формула — только для учебных заданий, которых в Classic нет. */
  function qMoney(k) {
    const q = QUEST_DATA.quests[k], e = encOf(k);
    if (q && Number.isSafeInteger(q.money)) return q.money;
    return Math.round(40 * (1 + 0.05 * (e.level - 1)) * (e.type === 'talk' ? 0.6 : 1));
  }
  function moneyParts(c) { c = Math.max(0, Math.round(c)); return [Math.floor(c / 10000), Math.floor(c % 10000 / 100), c % 100]; }
  function moneyTxt(c) { const p = moneyParts(c), o = []; if (p[0]) o.push(p[0] + ' з'); if (p[1]) o.push(p[1] + ' с'); if (p[2] || !o.length) o.push(p[2] + ' м'); return o.join(' '); }
  function moneyHtml(c) {
    const p = moneyParts(c), out = [];
    const images = ['data:image/png;base64,__AZEROT_COIN_ICON_gold__', 'data:image/png;base64,__AZEROT_COIN_ICON_silver__', 'data:image/png;base64,__AZEROT_COIN_ICON_copper__'];
    const names = ['золото', 'серебро', 'медь'], classes = ['cg', 'cs', 'cm'];
    p.forEach(function (n, i) {
      if (n || (i === 2 && !out.length)) out.push('<span class="' + classes[i] + '">' + n + ' <img src="' + images[i] + '" alt="' + names[i] + '" width="14" height="14" style="vertical-align:-2px;object-fit:contain"></span>');
    });
    return out.join(' ');
  }
  /* Значок задания по его ходу; у взятого — что делать: мечи — только где бой, что собрать — у сбора, записка — разговор и посылка (владелец 2026-12-27). */
  function questWork(k) { const g = GATHER[k], q = QUESTS[qIdx(k)]; return g && !(qState(k) === 1 && !questKillsDone(q)) ? gameIcon('gather', g.icon) : gameIcon(encOf(k).type === 'talk' ? 'talk' : 'fight'); }
  /* Знак задания — «!» и «?» клиента Classic (GossipFrame, там 16×16 точек), обведённые линиями: чёткие в любом размере (владелец 2026-12-29: «вововские», «почётче»).
     Цвет — сложность: серый, зелёный, жёлтый, оранжевый, красный. */
  const Q_DOT = 'M4.8 12.7C6 11.2 7 11 8 11s2 .2 3.2 1.7C10 14.3 9 14.9 8 14.9s-2-.6-3.2-2.2z';
  const Q_SIGN = { take: 'M4.9 3.6C4.9 1.6 6 .9 8 .9s3.1.7 3.1 2.7C11.1 6 9.6 8.6 9 10q-1 .8-2 0C6.4 8.6 4.9 6 4.9 3.6z' + Q_DOT,
    turn: 'M3.8 4.6C3.8 2 5.4.9 7.9.9c3.1 0 4.6 1.4 4.6 3.7 0 2.9-2.9 3.4-3.4 5.4q-1 .8-2.1 0C6.6 7.5 9.3 6.6 9.3 4.9 9.3 4 8.7 3.8 7.9 3.8 7 3.8 7.1 5 6.4 5.2 5.4 5.6 3.8 5.4 3.8 4.6z' + Q_DOT };
  function questMark(k, s) { return s === 1 ? questWork(k) : s === 3 ? '✓' : '<svg class="q-sign q-' + B.levelColor(S.level, encOf(k).level) + '" viewBox="0 0 16 16"><path d="' + Q_SIGN[s ? 'turn' : 'take'] + '"/></svg>'; }
  const Q_WORD = ['можно взять', 'взят', 'выполнен, сдай', 'сдан'];
  function qState(k) { return (S.hero && S.hero.q && S.hero.q[k]) || 0; }
  function setQ(k, v) { if (!S.hero) return; S.hero.q[k] = v; save(); }
  function qIdx(k) { return QUESTS.findIndex(function (q) { return q.k === k; }); }
  /* Повторяемые данжи (решено 16 ноября): после первой сдачи квест снова можно взять — опыт и деньги дают, камни призыва нет. */
  function qRepN(k) { return (S.hero && S.hero.rep && S.hero.rep[k]) || 0; }
  function qDone(k) { return qState(k) === 3 || qRepN(k) > 0; }
  function qNeedMet(q) { if(!q)return false;if(q.tutorial&&!S.hero?.onboarding)return false;if(!q.tutorial&&S.hero?.onboarding&&!qDone('tutorial_team'))return false;if(q.classes&&!(S.hero&&q.classes.indexOf(S.hero.cls)!==-1)||q.group&&QUESTS.some(function(x){return x.group===q.group&&x.k!==q.k&&qState(x.k)>0;}))return false;/* классовые; из группы берут одно (ExclusiveGroup) */return (!q.minLevel || hLevel('me') >= q.minLevel) && (q.need || []).every(function(k){return qDone(k);}); }
  function qOpen(i) { return S.allQ || qNeedMet(QUESTS[i]); }
  function qVisible(i) { const q = QUESTS[i]; if (q.drop && !S.allQ) return qState(q.k) === 1 || qState(q.k) === 2; return S.allQ || (qNeedMet(q) && qState(q.k) !== 3); }
  function giveXp(e) {
    const fighters = e.size === 1 ? ['me'] : st ? battleParty() : S.party /* в бою — кто дрался, при сдаче — весь отряд */, keys = ['me'].concat(rosterKeys());
    const heroes = keys.map(function (k) { return { cls: k, level: hLevel(k), main: k === 'me', fights: fighters.indexOf(k) !== -1 }; });
    const before = {}; heroes.forEach(function (h) { before[h.cls] = h.level; });
    const skillsBefore = learnedSkillIds(); /* сектор 7: какие умения открылись с новым уровнем */
    const sh = B.xpShares(e, heroes), own = sh.find(function (s) { return s.cls === 'me'; }).xp, more = B.killXp(e) ? restSpend(own) : 0; /* отдых (188): двойной только опыт за врагов */
    if (more) sh.forEach(function (s) { s.xp += Math.round(s.xp * more / own); });
    sh.forEach(function (s) { S.hero.hxp[s.cls] = (S.hero.hxp[s.cls] || 0) + s.xp; });
    let mainUp = 0, others = 0;
    keys.forEach(function (k) { const l = hLevel(k); if (l > before[k]) { vitalsLevelUp(k); if (k === 'me') mainUp = l; else others++; } });
    if (mainUp) { const after = learnedSkillIds(), fresh = skillsBefore && after ? after.filter(function (a) { return !skillsBefore.some(function (b) { return b.id === a.id && b.rank >= a.rank; }); }) : [];
      fresh.forEach(function (a) { bookNew[a.id] = 1; a.up = skillsBefore.some(function (b) { return b.id === a.id; }); }); setTimeout(function () { levelUpFx(mainUp, fresh); }, 250); }
    return { main: own + more, rest: more, mainUp: mainUp, others: others };
  }
  const LEVEL_SOUND = __AZEROT_DATA_LEVEL_SOUND__;
  /* Новый уровень вашего героя: надпись на весь экран и звук WoW «Level Up» от владельца (src/assets/audio, встроен scripts/build_level_sound.py). */
  function levelUpFx(n, fresh) {
    let el = $('lvup');
    if (!el) { el = document.createElement('div'); el.id = 'lvup'; el.setAttribute('role', 'status'); document.body.appendChild(el); el.addEventListener('click', function () { lvupDone(el); }); }
    el.innerHTML = '<div class="lv-in"><div class="lv-t">Новый уровень</div><div class="lv-n">' + n + '</div><div class="lv-s">' + esc(S.hero ? S.hero.name : '') + ' стал сильнее</div></div>';
    el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
    clearTimeout(el._t); el._fresh = (el._fresh || []).concat(fresh || []); el._t = setTimeout(function () { lvupDone(el); }, 2600);
    levelUpSound();
  }
  /* SLICE1_NOTIFY: сектор 7 (владелец 2026-12-03) — после «Нового уровня» по центру «Новое умение»: иконка WoW, название, «Умения» (как вкладка меню). */
  const bookNew = {};
  function lvupDone(el) {
    clearTimeout(el._t); el.classList.remove('on');
    levelUpNews();
  }
  /* Что показать после «Нового уровня». Опыт за открытое место приходит перед самым боем: в бою окна ждут возвращения на карту (showWorld 320). */
  function levelUpNews() {
    const el = $('lvup');
    if (!el || el.classList.contains('on') || (st && !st.over)) return;
    const f = el._fresh; el._fresh = null;
    if (specPickNeeded()) { specPickShow(); return; } /* шаг 3б: на 10 — окно выбора специализации */
    if (f && f.length) newSkillFx(f);
  }
  function learnedSkillIds() {
    if (!S.hero) return null;
    /* Ранг Classic умения на уровне героя (решение «ранги»: новый ранг показывается как новое умение). */
    const cls = clsOf('me'), lv = hLevel('me');
    try { return bookEntries('me').filter(function (e) { return e.available && !e.talent && e.tab !== 'race' && (B.SKILLS[e.id] || e.outside); })
      .map(function (e) { const p = B.spellParts(cls, e.id, lv); return { id: e.id, rank: p ? p.rank : e.outside || 0 }; }); }
    catch (e) { return null; }
  }
  function newSkillFx(fresh) {
    let all = []; try { all = bookEntries('me'); } catch (e) {}
    const rows = fresh.map(function (a) { const e = all.find(function (x) { return x.id === a.id; }); return e && Object.assign({}, e, { name: a.up && a.rank > 1 ? e.name + ' — ранг ' + a.rank : e.name }); }).filter(Boolean);
    if (!rows.length) return;
    let el = $('az-newskill');
    if (!el) {
      el = document.createElement('div'); el.id = 'az-newskill'; el.className = 'ui-over'; el.hidden = true; document.body.appendChild(el);
      el.addEventListener('click', function (ev) {
        if (ev.target.closest('[data-ns-book]')) { el.hidden = true; const first = el._first; if (first) bookTab.me = first.tab; openBook('me'); return; }
        if (ev.target === el || ev.target.closest('[data-ns-close]')) el.hidden = true;
      });
    }
    el._first = rows[0];
    el.innerHTML = '<div class="az-ns-in ui-win" role="dialog" aria-label="Новое умение"><button type="button" class="ui-close" data-ns-close aria-label="Закрыть">×</button><div class="az-ns-t">Новое умение</div><ul class="az-ns-list">' +
      rows.map(function (e) { return '<li><span class="az-ns-ic" aria-hidden="true">' + e.icon + '</span><b>' + esc(e.name) + '</b></li>'; }).join('') +
      '</ul><button type="button" class="btn az-ns-book" data-ns-book><img alt="" src="https://wow.zamimg.com/images/wow/icons/large/inv_misc_book_09.jpg" width="26" height="26"><span>Умения</span></button></div>';
    el.hidden = false;
    const b = el.querySelector('[data-ns-book]'); if (b) b.focus({ preventScroll: true });
  }
  /* Сектор 7: звук через WebAudio-шину эффектов (громкость эффектов из настроек), музыку не трогает — как звук смены спека. */
  function levelUpSound() {
    if (S.sound === false) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC || !window.AzerothAudio || !window.AzerothAudio.effectsOutput) return;
      if (!actx) actx = new AC();
      if (actx.state === 'suspended') actx.resume();
      const ctx = actx, play = function (buf) { const go = function () { const src = ctx.createBufferSource(), g = ctx.createGain(); g.gain.value = 0.8; src.buffer = buf; src.connect(g); g.connect(window.AzerothAudio.effectsOutput(ctx)); src.start(Math.max(ctx.currentTime, questTail.end)); }; if (questTail.wait) questTail.wait.push(go); else go(); };
      if (levelUpSound.buf) { play(levelUpSound.buf); return; }
      const bytes = function (uri) { return fetch(uri).then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }); }; /* 2026-12-05: data: URI или файл из assets/ */
      const decode = function (uri, fail) { bytes(uri).then(function (b) { ctx.decodeAudioData(b, function (buf) { levelUpSound.buf = buf; play(buf); }, fail); }, fail); };
      decode(LEVEL_SOUND.ogg, function () { decode(LEVEL_SOUND.mp3, function () {}); });
    } catch (e) {}
  }
  /* Владелец 2026-12-05: звуки WoW принятия («iQuestActivate») и сдачи («Quest Complete») квеста — файлы владельца (src/assets/audio,
     встроены scripts/build_quest_sound.py). Через WebAudio-шину эффектов, как «Новый уровень»; музыку не трогают.
     Если браузер не смог декодировать файл, сдача играет прежнюю синтезированную фанфару, принятие — ничего. */
  const QUEST_SOUND = __AZEROT_DATA_QUEST_SOUND__;
  const questBufs = {};
  let actx = null;
  /* Владелец 2026-12-05: «сдаёшь квест — звук сдачи квеста, получаешь экспу, получаешь уровень — срабатывает музыка уровня»: звук уровня
     после звука сдачи, а не поверх. Слышимая часть «Quest Complete» — первые ~5,5 с (дальше тихий хвост до 8,6 с), с неё и стартует звук уровня.
     wait — пока файл сдачи ещё грузится, звук уровня ждёт его начала. */
  const QUEST_DONE_AUDIBLE = 5.5;
  const questTail = { end: 0, wait: null };
  function questTailDone(end) { questTail.end = end; const w = questTail.wait || []; questTail.wait = null; w.forEach(function (f) { f(); }); }
  function questFile(kind, fail) {
    if (S.sound === false) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC || !window.AzerothAudio || !window.AzerothAudio.effectsOutput) { if (fail) fail(); return; }
      if (!actx) actx = new AC();
      if (actx.state === 'suspended') actx.resume();
      const ctx = actx, play = function (buf) { const src = ctx.createBufferSource(), g = ctx.createGain(); g.gain.value = 0.8; src.buffer = buf; src.connect(g); g.connect(window.AzerothAudio.effectsOutput(ctx)); src.start(); if (kind === 'done') questTailDone(ctx.currentTime + Math.min(buf.duration, QUEST_DONE_AUDIBLE)); };
      if (kind === 'done' && !questTail.wait) questTail.wait = [];
      const failed = function () { if (kind === 'done') questTailDone(0); if (fail) fail(); };
      if (questBufs[kind]) { play(questBufs[kind]); return; }
      const bytes = function (uri) { return fetch(uri).then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }); }; /* 2026-12-05: data: URI или файл из assets/ */
      const list = QUEST_SOUND[kind] || [];
      const tryAt = function (i) { if (i >= list.length) { failed(); return; } bytes(list[i]).then(function (b) { ctx.decodeAudioData(b, function (buf) { questBufs[kind] = buf; play(buf); }, function () { tryAt(i + 1); }); }, function () { tryAt(i + 1); }); };
      tryAt(0);
    } catch (e) { if (kind === 'done' && questTail.wait) questTailDone(0); if (fail) fail(); }
  }
  function questSound() { questFile('done', questSynth); }
  function questAcceptSound() { questFile('accept'); }
  /* Прежний звук сдачи (запасной): короткая восходящая фанфара из трёх нот и аккорда, синтез в браузере. */
  function questSynth() {
    if (S.sound === false) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      if (!actx) actx = new AC();
      if (actx.state === 'suspended') actx.resume();
      const t0 = actx.currentTime + 0.02, master = actx.createGain();
      master.gain.value = 0.22; master.connect(window.AzerothAudio.effectsOutput(actx));
      const note = function (f, at, len, type, vol) {
        const o = actx.createOscillator(), g = actx.createGain();
        o.type = type; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t0 + at);
        g.gain.exponentialRampToValueAtTime(vol, t0 + at + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + len);
        o.connect(g); g.connect(master); o.start(t0 + at); o.stop(t0 + at + len + 0.05);
      };
      [[392, 0, 0.16], [523.25, 0.12, 0.16], [659.25, 0.24, 0.2]].forEach(function (n) { note(n[0], n[1], n[2], 'triangle', 0.9); note(n[0] * 2, n[1], n[2], 'sine', 0.25); });
      [[392, 0.4], [523.25, 0.4], [659.25, 0.4], [783.99, 0.4]].forEach(function (n) { note(n[0], n[1], 0.9, 'triangle', 0.5); note(n[0] * 2, n[1], 0.9, 'sine', 0.16); });
    } catch (e) {}
  }
