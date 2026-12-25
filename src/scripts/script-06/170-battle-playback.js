  /* Плашка действия (владелец 2026-12-24, бой, вариант А): кто, чем, кого — портреты и значок, золотом «имя: действие», ниже исход словами.
     Одна на все крупные слова боя; видна на любом экране. o: who, on — бойцы, icon, name, line — html, title — вместо «имя: действие». */
  function battleNote(o) {
    const face = function (u, c) { return u ? '<span class="face ' + c + (u.side === 'enemy' ? ' foe' : '') + '" aria-hidden="true"' + (u.side === 'hero' && !u.pet ? ' style="--fc:var(--c-' + u.cls + ')"' : '') + '>' + unitBadge(u) + '</span>' : ''; };
    $('now').className = 'banner ui-panel' + (o.pre ? ' pre' : '') + (o.who && o.who.side === 'enemy' ? ' foe' : '');
    $('now').innerHTML = face(o.who, 'who') + '<span class="ic" aria-hidden="true">' + (o.icon || '') + '</span>' + face(o.on && o.on !== o.who ? o.on : null, 'whom') +
      '<span class="tx"><b>' + (o.title ? esc(o.title) : '<span class="by">' + esc(o.who.name) + '</span><span>: ' + esc(o.name) + '</span>') + '</b><span class="l2">' + (o.line || '') + '</span></span>';
  }
  /* Исход ударов по целям словами: удар мимо — «уклонение», а не «0» (те же слова, что над фигуркой, hitFx 150). */
  function hitWord(e) { return e.immune ? 'иммунитет' : e.miss ? 'промах' : e.dodge ? 'уклонение' : e.parry ? 'парирование' : e.blocked && !e.amt && !e.absorbed ? 'блок' : ''; }
  function hitSum(hits) { return Math.round(hits.reduce(function (a, e) { return a + (e.amt || 0) + (e.absorbed || 0); }, 0)); }
  function hitTargets(hits) { return hits.map(function (e) { return e.tgt; }).filter(function (id, i, a) { return a.indexOf(id) === i; }); } /* тики канала по одной цели — одна цель, не «по 5 целям» */
  function hitLine(hits) {
    const n = hitTargets(hits).length, sum = hitSum(hits), e = hits[0];
    if (n > 1) return 'по ' + n + ' целям: <b>' + sum + '</b>';
    const word = sum ? '' : hitWord(e), shield = Math.round(hits.reduce(function (a, x) { return a + (x.absorbed || 0); }, 0));
    return colorName(B.byId(st, e.tgt)) + ': <b>' + (word || sum) + '</b>' + (hits.some(function (x) { return x.crit; }) ? ' крит' : '') + (!word && e.blocked ? ' (блок ' + e.blocked + ')' : '') + (e.resisted ? ' (сопр. ' + Math.round(e.resisted * 100) + '%)' : '') +
      (shield ? (shield < sum ? ' (щит забрал ' + shield + ')' : ', всё забрал щит') : '');
  }
  /* Строка журнала; уклонение, парирование и блок удара расчёт пишет сам (script-05/120) — второй строки нет. Умение врага мимо цели (fx, script-05/165)
     и обычный промах он не пишет; «промахивается» — только под ослеплением. */
  function hitLog(u, nm, hits) {
    const ids = hitTargets(hits), sum = hitSum(hits), word = sum ? '' : hitWord(hits[0]), head = u.name + ': «' + nm + '» по ';
    if (ids.length > 1) return head + ids.length + ' целям, ' + sum;
    if (word === 'блок' || ((word === 'уклонение' || word === 'парирование') && !hits[0].fx) || (word === 'промах' && st.log.slice(-12).some(function (l) { return l.text === u.name + ' промахивается'; }))) return '';
    return head + B.byId(st, ids[0]).name + ', ' + (word || sum) + (hits.some(function (e) { return e.crit; }) ? ', крит' : '');
  }
  /* o.track — события для итога боя вместо evs (белые удары хода, разнесённые показом по скорости оружия: в итог идут исходные, один раз);
     o.quiet — без смены баннера (белый удар, пока виден баннер прошлого действия). */
  function applyEvents(evs, holdLog, o) {
    o = o || {};
    trackBd(o.track || evs);
    barProcs(evs);
    const actIdx = evs.findIndex(function (e) { return e.t === 'act'; });
    if (actIdx !== -1) {
      const actEv = evs[actIdx], u = B.byId(st, actEv.id), after = evs.slice(actIdx + 1);
      if (u && u.ghost) { while (logIdx < st.log.length) { const l = st.log[logIdx++]; addLine(l.text, l.cls); } renderLog(); animateStep(evs); return; }
      const chanTick = after.find(function (e) { return e.chan && B.SKILLS[e.chan]; });
      const sk = after.find(function (e) { return e.t === 'skill' && B.OFF_GCD.indexOf(e.skill) === -1; }) || after.find(function (e) { return e.t === 'skill'; }) || (chanTick ? { t: 'skill', skill: chanTick.chan } : null); /* мгновенное вне ГКД (Присутствие разума, Внутреннее сосредоточение) не называет урон хода: имя — у основного умения; тик канала в ходе героя по секундам (turnPlay) — по имени канала */
      const es = after.find(function (e) { return e.t === 'eskill'; });
      const au = after.find(function (e) { return e.t === 'auto'; }), white = after.filter(function (e) { return e.t === 'dmg' && e.auto && !e.dot && e.src === u.id; });
      const nm = sk ? B.SKILLS[sk.skill].name : (es ? es.name : (au ? au.name : 'Атака'));
      const icon = sk ? wowIcon(B.SKILLS[sk.skill]) : (es ? foeActIcon(es) : (au ? autoEventIcon(au,st) : (u.side === 'hero' ? unitBadge(u) : foeActIcon({ id: 'atk', name: 'Атака' }))));
      const dm = after.filter(function (e) { return e.t === 'dmg' && e.src === u.id && !e.dot && !e.auto; });
      const hlv = after.filter(function (e) { return e.t === 'heal' && e.src === u.id && !e.hot && e.amt > 0; });
      const bf = after.find(function (e) { return e.t === 'buff' || e.t === 'debuff'; });
      const side = u.side === 'hero' ? 'h' : 'e';
      let l2 = '', logTxt = '';
      if (dm.length) {
        l2 = hitLine(dm); logTxt = hitLog(u, nm, dm);
        if (hitTargets(dm).length === 1 && dm.some(function (e) { return e.crit; }) && u.side === 'hero' && Math.random() < 0.35) setTimeout(function () { say(u, 'crit'); renderLog(); }, 0);
      }
      if (hlv.length) {
        const sum = Math.round(hlv.reduce(function (a, e) { return a + e.amt; }, 0));
        l2 = (l2 ? l2 + ', ' : '') + (hlv.length === 1 ? colorName(B.byId(st, hlv[0].tgt)) + ': <b class="up">+' + sum + '</b>' : 'группа: <b class="up">+' + sum + '</b>');
        if (!logTxt) logTxt = u.name + ': «' + nm + '»' + (hlv.length === 1 ? ' на ' + B.byId(st, hlv[0].tgt).name : ' на группу') + ', +' + sum;
      }
      if (!l2 && bf) { l2 = 'на ' + colorName(B.byId(st, bf.tgt)); if (sk || es || !white.length) logTxt = u.name + ': «' + nm + '» на ' + B.byId(st, bf.tgt).name; }
      if (!l2 && sk && !white.length) { const tg = after.find(function (e) { return e.tgt && e.tgt !== u.id && B.byId(st, e.tgt); }); if (tg) l2 = 'на ' + colorName(B.byId(st, tg.tgt)); } /* owner 2026-12-04: no skill description in the banner (it lives in the book) */
      if (white.length) l2 = l2 && (sk || es) ? '<span class="m">' + (au ? autoEventIcon(au, st) : foeActIcon({ id: 'atk', name: 'Атака' })) + ' ' + (hitSum(white) || hitWord(white[0]) || 0) + '</span> · ' + l2 : hitLine(white);
      const aim = after.find(function (e) { return (e.t === 'dmg' || e.t === 'heal' || e.t === 'buff' || e.t === 'debuff') && !e.dot && !e.hot && e.tgt && e.tgt !== u.id && (e.src === undefined || e.src === u.id) && B.byId(st, e.tgt); });
      const aims = hitTargets(dm.concat(white).filter(function (e) { return e.tgt !== u.id; }));
      if (!o.quiet) battleNote({ who: u, icon: icon, name: nm, line: l2, on: aims.length > 1 || hlv.length > 1 ? null : aim && B.byId(st, aims[0] || aim.tgt) });
      const wt = white.length ? hitLog(u, au ? au.name : 'Атака', white) : ''; if (wt) addLine(wt, side);
      if (logTxt) addLine(logTxt, hlv.length && !dm.length ? 'heal' : side);
    } else {
      /* owner 2026-12-04 (Garrick): a unit killed by a periodic tick at the start of its own turn has no action, so the banner kept the
         previous turn and the death looked causeless. Show the lethal tick: whose effect, on whom, how much. */
      evs.forEach(function (e) {
        if (e.t !== 'death') return;
        const tick = evs.filter(function (d) { return d.t === 'dmg' && d.dot && d.tgt === e.id; }).pop(), v = tick && B.byId(st, tick.tgt), s0 = tick && B.byId(st, tick.src);
        if (!tick || !v || !s0) return;
        const nm2 = tick.fx || 'Урон по времени', amt2 = Math.round(tick.amt + (tick.absorbed || 0));
        battleNote({ who: s0, on: v, icon: gameIcon('death'), name: nm2, line: colorName(v) + ': <b>' + amt2 + '</b>' });
        addLine(s0.name + ': «' + nm2 + '» по ' + v.name + ', ' + amt2, s0.side === 'hero' ? 'h' : 'e');
      });
    }
    if (!holdLog) while (logIdx < st.log.length) { const l = st.log[logIdx++]; addLine(l.text, l.cls); }
    evs.forEach(function (e) { if (e.t === 'oom') say(B.byId(st, e.id), 'oom'); });
    renderLog();
    animateStep(evs);
    const used = evs.find(function (e) { return e.t === 'skill' || e.t === 'eskill'; });
    renderSkillBar();
    const autoUsed = evs.find(function (e) { return e.t === 'auto'; });
    if (autoUsed) { const ab = $('skillbar').querySelector('[data-sk="auto"]'); if (ab) { ab.classList.add('used'); setTimeout(function () { ab.classList.remove('used'); }, 320); } }
    if (used) { const bar = $('skillbar').querySelector('[data-sk="' + (used.skill || used.id) + '"]'); if (bar) { if (autoUsed) setTimeout(function () { bar.classList.add('used'); }, 340); else bar.classList.add('used'); } }
  }

  /* Квадратик того, что сейчас будет, подсветка цели и баннер «Готовится»; у героя — полоса каста на ms. Баннер можно придержать на hold мс
     (ход героя по секундам: баннер с уроном прошлого действия виден ещё 0,5 с, владелец 2026-12-19), если до тех пор не пришло новое
     действие (bannerSeq). Возвращает снятие подсветки. */
  let bannerSeq = 0;
  function telegraphOn(actor, part, ms, hold) {
    renderSkillBar();
    backStep(actor, part.evs, ms); /* разбойник и кошка заходят за спину или возвращаются (155) */
    const el = $('skillbar').querySelector('[data-sk="' + part.sq + '"]'); if (el) el.classList.add('pre');
    const tg = [];
    part.evs.forEach(function (e) { if ((e.t === 'dmg' || e.t === 'heal' || e.t === 'buff' || e.t === 'debuff') && e.tgt && e.tgt !== actor.id && !e.dot && !e.hot && tg.indexOf(e.tgt) === -1 && toks[e.tgt]) tg.push(e.tgt); });
    tg.forEach(function (id) { const t = B.byId(st, id); toks[id].tc.classList.add('tgt'); if (t && t.side === actor.side) toks[id].tc.classList.add('ally'); });
    let nm = 'Атака', ic = foeActIcon({ id: 'atk', name: 'Атака' });
    if (part.sq === 'auto') { const a = part.evs.find(function (e) { return e.t === 'auto'; }); if (a) { nm = a.name; ic = autoEventIcon(a,st); } }
    else if (part.sq !== 'atk') { const se = part.evs.find(function (e) { return e.t === 'skill' || e.t === 'eskill' || e.t === 'cast'; }); if (se && se.skill) { nm = B.SKILLS[se.skill].name; ic = wowIcon(B.SKILLS[se.skill]); } else if (se) { nm = se.name || nm; ic = foeActIcon(se) || ic; } }
    if (part.sq === 'auto' && fxAutoKey(actor) === 'autoshot') spellSound(autoSound(actor, 'autoshot'), 'load'); /* стрела на тетиве, порох в стволе */
    const names = tg.map(function (id) { return B.byId(st, id).name; });
    const banner = function () {
      battleNote({ who: actor, on: tg.length === 1 ? B.byId(st, tg[0]) : null, icon: ic, name: nm, pre: true, line: names.length ? 'Цель: ' + (names.length <= 2 ? esc(names.join(', ')) : names.length + ' цели') : 'Готовится' });
    };
    if (hold > 0) { const seq = bannerSeq, mySt = st; setTimeout(function () { if (st === mySt && seq === bannerSeq) banner(); }, hold); } else banner();
    if (part.cast) { fxCast(actor, actor.side === 'hero' ? part.sq : fxFoeKey(part.sq), ms); soundHold(actor.id, soundFoeKey(part.sq), 'precast', ms); } /* сияние у рук (150) и звук (175) на время каста */
    if (actor.side === 'hero' && B.SKILLS[part.sq]) castFill(actor, part.sq, ms); /* полоса каста под героем (130) */
    if (actor.foe && part.cast) castFillFoe(actor, part.evs[0], ms); /* полоса каста над врагом Classic (130) */
    return function () {
      if (el) el.classList.remove('pre');
      tg.forEach(function (id) { if (toks[id]) toks[id].tc.classList.remove('tgt', 'ally'); });
    };
  }
  /* Пауза между действиями — одна для всех (владелец 2026-12-19, «везде консистент»): между действиями хода и между ходами разных бойцов —
     0,3 с хода, на x2–x8 — не меньше 0,15 с на экране. */
  function actionGap() { return Math.max(0.3, 0.15 * Math.min(speed, 8)); }
  let actionAt = -Infinity; /* когда показано последнее действие: пауза между ходами — только остаток от него, иначе ходы по 2 с идут медленнее часов боя */
  function delay() { return Math.max(0, actionGap() / speed * 1000 - (performance.now() - actionAt)); }
  function schedule(ms) { clearTimeout(timer); if (paused || playing || !st || st.over) return; timer = setTimeout(tick, ms === undefined ? delay() : ms); }
  /* Ход показывается по частям: сначала мигает квадратик того, что сейчас будет (и подсвечивается цель),
     короткая пауза, потом анимация и удар. У героя сначала автоатака, потом умение; у врага его действие. */
  function playTurn(evs, done) {
    fxTurn = evs;
    const mySt = st, actIdx = evs.findIndex(function (e) { return e.t === 'act'; });
    const actor = actIdx === -1 ? null : B.byId(st, evs[actIdx].id);
    if (!actor || actor.ghost) { applyEvents(evs); done(); return; }
    const pre = evs.slice(0, actIdx + 1), rest = evs.slice(actIdx + 1), parts = [];
    if (rest.some(function (e) { return e.t === 'eskill' && (e.id === 'stun' || e.id === 'root' || e.id === 'wait'); })) { applyEvents(evs); done(); return; }
    if (st.clockUnit === actor && !actor.dummy && (actor.side === 'hero' && !actor.pet || foeSeconds(actor, rest))) { turnPlay(evs, actIdx, actor, done); return; } /* ход по своим секундам: герой, враг, питомец */
    if (!rest.some(function (e) { return e.t === 'skill' || e.t === 'eskill' || e.t === 'auto' || e.t === 'dmg' && !e.dot; })) { applyEvents(evs, false, { quiet: true }); done(); return; } /* стоит (манекен): ход без действия времени показа не занимает */
    const autoI = rest.findIndex(function (e) { return e.t === 'auto'; });
    if (actor.side === 'hero' && autoI !== -1) {
      const skI = rest.findIndex(function (e, i) { return i > autoI && e.t === 'skill'; });
      if (skI === -1) parts.push({ evs: evs, sq: 'auto' });
      else { parts.push({ evs: pre.concat(rest.slice(0, skI)), sq: 'auto' }); parts.push({ evs: [evs[actIdx]].concat(rest.slice(skI)), sq: rest[skI].skill }); }
    } else {
      const se = rest.find(function (e) { return e.t === 'skill' || e.t === 'eskill'; });
      parts.push({ evs: evs, sq: se ? (se.skill || se.id) : (actor.side === 'hero' ? 'auto' : 'atk') });
    }
    const P = Math.max(90, 380 / speed), D = Math.min(760, 600 / speed * 0.72);
    const used = rest.find(function (e) { return e.t === 'skill' || e.t === 'eskill'; });
    cdHide = used ? { id: actor.id, sk: used.skill || used.id } : null;
    const telegraph = function (part, cb) {
      const off = telegraphOn(actor, part, P);
      setTimeout(function () { off(); cb(); }, P);
    };
    let i = 0;
    const next = function () {
      if (st !== mySt) return;
      if (i >= parts.length) { done(); return; }
      const part = parts[i++];
      telegraph(part, function () {
        if (st !== mySt) return;
        applyEvents(part.evs, i < parts.length);
        if (i >= parts.length) { setTimeout(function () { if (st === mySt) { cdHide = null; renderSkillBar(); } }, D * 0.55); done(); } else setTimeout(next, D * 0.9);
      });
    };
    playing = true; next();
  }
  /* Ход по своим секундам (владелец 2026-12-18: бой по очереди, ход виден целиком, x1 = время 1 к 1, x2–x8 — ускорение; видно каждое
     умение; 2026-12-19: ход врага и питомца — тоже его секунды, удары по времени атаки Classic). Секунды — отметки расчёта (at, end;
     script-05/125-battle-clock.js): действие — в свою секунду хода, полоса каста — на секунды каста, урон — в конце каста, тики канала —
     каждый в свою секунду, ХП на полосках — на момент показанного события (hpView, 130). Ход длится 6 с бойца × secRate; каст героя,
     не уместившийся в ход, доигрывается, и следующий ход героя начинается с того, что после него (heroCarry). */
  let heroCarry = {}, carrySt = null;
  function heroTurnParts(rest) {
    const parts = []; let cur = null;
    rest.forEach(function (e) {
      if (e.t === 'cast') { parts.push({ at: e.at, applyAt: e.at, evs: [e], sq: e.skill, act: true, start: true }); return; }
      if (e.t === 'skill' || e.t === 'auto') {
        cur = { held: e.held, at: e.at, applyAt: e.t === 'skill' && e.end !== undefined ? e.end : e.at, evs: [e], sq: e.skill || 'auto', cast: e.t === 'skill' && e.end !== undefined, act: true };
        parts.push(cur); return;
      }
      if (cur && Math.abs(e.at - cur.applyAt) < 1e-6) { cur.evs.push(e); return; }
      cur = { at: e.at, applyAt: e.at, evs: [e], sq: e.chan || (cur ? cur.sq : 'auto'), tick: !!e.chan };
      parts.push(cur);
    });
    return parts;
  }
  /* Удар хода врага или питомца: у врага — любой прямой урон бойца в его ход (каждый удар — своё событие, script-05/165),
     у питомца — белые удары (auto); умения питомца бьют своими событиями. */
  function foeHit(actor, e) { return e.t === 'dmg' && e.src === actor.id && !e.dot && !e.chan && (!actor.pet || e.auto); }
  /* Части хода врага и питомца: умение (eskill, у питомца skill) начинает часть, к ней — события до следующего; удары хода собираются в
     одну часть ударов (у врага — по части на удар), к ней — события после удара (блок, отражение, смерть). Каст с отметкой end —
     полосой на свои секунды. */
  function foeTurnParts(rest, actor, till) {
    const parts = []; let cur = null, sw = null;
    rest.forEach(function (e) {
      if (e.t === 'eskill' && e.end > till + 1e-6) { parts.push({ at: e.at, applyAt: e.at, evs: [e], sq: e.id, act: true, start: true }); return; } /* каст длиннее хода */
      if (e.t === 'eskill' || e.t === 'skill') {
        cur = { held: e.held, at: e.at, applyAt: e.end !== undefined ? e.end : e.at, evs: [e], sq: e.skill || e.id, cast: e.end !== undefined, act: true };
        parts.push(cur); return;
      }
      if (e.t === 'auto' || foeHit(actor, e)) {
        if (!sw || (!actor.pet && Math.abs(e.at - sw.at) > 1e-6)) { sw = { at: e.at, applyAt: e.at, evs: [], sq: actor.pet ? 'auto' : 'atk', act: true, swing: true }; parts.push(sw); }
        sw.evs.push(e); cur = sw; return;
      }
      if (!cur) { cur = { at: e.at, applyAt: e.at, evs: [], sq: 'atk' }; parts.push(cur); }
      cur.evs.push(e);
    });
    return parts;
  }
  /* Враг Classic (foe, script-05/165) и питомец идут по своим секундам, если что-то делают в этот ход; манекены — одним действием. */
  function foeSeconds(actor, rest) { return !!(actor.pet || actor.foe); }
  function turnPlay(evs, actIdx, actor, done) {
    const mySt = st, actEv = evs[actIdx], hero = actor.side === 'hero' && !actor.pet;
    /* канал с прошлого хода: его тики расчёт выдаёт до act (heroClockStart, 130) — показать каждый в свою секунду */
    const chanI = hero ? evs.findIndex(function (e, i) { return i < actIdx && e.chan && e.src === actor.id; }) : -1, cutAt = chanI === -1 ? actIdx : chanI;
    const pre = evs.slice(0, cutAt).concat([actEv]);
    const parts = hero ? heroTurnParts(evs.slice(cutAt, actIdx).concat(evs.slice(actIdx + 1))) : foeTurnParts(evs.slice(actIdx + 1), actor, evs[0].at + B.TURN_SEC * (actor.secRate || 1));
    if (carrySt !== st) { heroCarry = {}; carrySt = st; }
    const rate = actor.secRate || 1, t0 = (evs.find(function (e) { return e.t === 'turn'; }) || actEv).at, span = B.TURN_SEC * rate;
    const from = t0 + (hero ? Math.min(heroCarry[actor.id] || 0, span) : 0);
    const swing = hero ? null : actor.swing, swingFrom = t0 + (swing ? Math.min(swing.from, B.TURN_SEC) * rate : 0); /* враг после оглушения короче хода, питомец после каста (script-05/130 swingMark) */
    const last = parts.reduce(function (a, p) { return Math.max(a, p.applyAt); }, t0);
    if (hero) {
      heroCarry[actor.id] = Math.max(0, last - (t0 + span));
    }
    const P = Math.max(90, 380 / speed) * speed / 1000; /* квадратик «что сейчас будет» перед мгновенным действием — как в обычном ходе */
    const hp = {}; st.heroes.concat(st.pets, st.enemies).forEach(function (u) { hp[u.id] = hpSeen[u.id] !== undefined ? hpSeen[u.id] : u.hp; });
    hpView = hp;
    const chan = {}, items = [], HOLD = 500; /* баннер с уроном виден не меньше 0,5 с на x1 (на x2–x8 — быстрее, как всё время хода) */
    const GAP = actionGap(); /* действия одной секунды — друг за другом (владелец 2026-12-19) */
    let first = true, shownAt = -Infinity;
    const apply = function (p, x) {
      const evsP = p.evs, head = first ? pre : [actEv]; first = false;
      const list = head.concat(evsP);
      list.forEach(function (e) {
        const u = e.tgt && B.byId(st, e.tgt); if (!u) return;
        if (e.t === 'dmg') hp[u.id] = Math.max(0, hp[u.id] - (e.amt || 0));
        if (e.t === 'heal') hp[u.id] = Math.min(u.maxHp, hp[u.id] + (e.amt || 0));
        if (e.t === 'chan') chan[e.id] = e;
      });
      const used = evsP.find(function (e) { return e.t === 'skill' || e.t === 'eskill'; });
      if (used) cdHide = { id: actor.id, sk: used.skill || used.id };
      const quiet = !p.act && (!p.tick || performance.now() < shownAt + HOLD / speed); /* урон со временем в чужой ход — не «Атака» бойца: баннер прежний */
      stealthStep(actor, list); formStep(actor, list);
      applyEvents(list, !x.last, { quiet: quiet });
      if (!quiet) { bannerSeq++; shownAt = performance.now(); if (p.act) actionAt = shownAt; }
      updateTokens();
      const c = chan[actor.id], tk = toks[actor.id];
      if (c && tk && tk.cb) { /* полоса канала тает по тикам этого хода */
        const at = p.tick ? p.applyAt : c.at, left = Math.max(0, c.end - at), all = Math.max(1e-6, c.end - c.at);
        tk.casting = left > 1e-6;
        if (left > 1e-6) castBarSet(tk, c.skill, true, left / all * 100, c.name || '', secTxt(Math.round(left * 10) / 10).replace('.', ','), 300); else castBarHide(tk);
      }
    };
    /* Каст длиннее хода: полоса начинается здесь и идёт через ходы остальных бойцов — столько, сколько займёт их показ. */
    const castStart = function (p) {
      const e = p.evs[0], tk = toks[actor.id], n = Math.floor((e.end - t0) / span + 1e-6),
        ms = (n * span * battlePace() + e.end - t0 - n * span - (e.at - t0)) / speed * 1000; /* n полных кругов показа и остаток в ходу, где каст кончится */
      if (first) { first = false; applyEvents(pre, true, { quiet: true }); }
      const off = telegraphOn(actor, { sq: p.sq, evs: p.evs, cast: true }, ms); setTimeout(off, 600 / speed);
      if (tk) tk.castOn = true;
    };
    const castDone = function () { const tk = toks[actor.id]; if (tk) castBarOff(tk); };
    const acts = []; let swingLed = false; /* враг: квадратик — перед первым ударом хода, следующие удары — в свои секунды без него */
    parts.forEach(function (p) {
      if (!p.act) { /* тик канала и эффекты без нового действия — сразу в свою секунду */ const x = { t: p.applyAt }; items.push({ t: p.applyAt, fn: function () { apply(p, x); }, x: x }); return; }
      const at = hero || actor.pet ? p.at : Math.max(p.at, swingFrom); /* враг, оглушённый на часть хода, действует после оглушения; питомец бьёт после каста, умения — с начала хода */
      acts.push({ p: p, at: at, lead: p.start || p.held ? 0 : p.cast ? p.applyAt - p.at : p.swing && actor.foe && swingLed ? 0 : P, cast: p.cast });
      if (p.swing && actor.foe) swingLed = true;
    });
    acts.sort(function (a, b) { return a.at - b.at; }); /* sort устойчивая: в одну секунду — в порядке расчёта */
    let prevApply = -Infinity, prevCast = false;
    acts.forEach(function (x) {
      const s = Math.max(x.at, prevApply + (prevCast ? 0 : GAP)); /* после каста следующее начинается сразу (цепочка кастов), после мгновенного — через GAP */
      prevApply = s + x.lead; prevCast = x.cast;
      let off = null;
      if (x.lead > 0) items.push({ t: s, fn: function () { off = telegraphOn(actor, x.p, x.lead / speed * 1000, shownAt + HOLD / speed - performance.now()); } });
      x.t = s + x.lead;
      if (x.p.held && toks[actor.id]) castBarFinish(toks[actor.id], (x.t - from) / speed * 1000);
      items.push({ t: x.t, fn: function () { if (off) off(); if (x.p.start) castStart(x.p); else { if (x.p.held) castDone(); apply(x.p, x); } }, x: x });
    });
    const applies = items.filter(function (it) { return it.x; });
    if (applies.length) applies.reduce(function (a, b) { return b.t >= a.t ? b : a; }).x.last = true; /* журнал расчёта — после последнего показанного */
    const shown = applies.reduce(function (a, it) { return Math.max(a, it.t); }, last);
    if (!parts.length) items.push({ t: t0, fn: function () { applyEvents(pre, false, { quiet: true }); } }); /* боец идёт к цели или читает заклинание — баннер прежний */
    items.push({ t: Math.max(t0 + span, shown), fn: null });
    items.sort(function (a, b) { return a.t - b.t; });
    /* Часы показа: время боя идёт со скоростью x1–x8, на паузе стоит; «Стоп» и новый бой обрывают ход (st !== mySt). */
    let now = from, i = 0, prev = performance.now();
    const run = function () {
      if (st !== mySt) return;
      const n = performance.now(); if (!paused) now += (n - prev) / 1000 * speed; prev = n;
      while (i < items.length && items[i].t <= now + 1e-9) { const it = items[i++]; if (it.fn) it.fn(); if (st !== mySt) return; }
      if (i >= items.length) { hpView = null; cdHide = null; const tk = toks[actor.id]; if (tk) tk.casting = false; backAfter(actor, evs); renderSkillBar(); done(); return; }
      setTimeout(run, 20);
    };
    playing = true; run();
  }
  /* Живой бой: расчёт идёт ходами по 0,5 с чуть впереди экрана, события всех бойцов ложатся на одни часы (отметки at, end) и показываются
     в свою секунду. Мёртвый на экране больше не действует и не получает ударов. */
  function tick() {
    const mySt = st, items = [], down = {}, last = {}, hp = {};
    let now = -0.6, calc = -1, prev = performance.now(), n = 0;
    const units = function () { return st.heroes.concat(st.pets || [], st.enemies); };
    const lead = function () { return Math.max(90, 380 / speed) * speed / 1000; };
    units().forEach(function (u) { hp[u.id] = u.hp; }); hpView = hp;
    const put = function (t, fn) { items.push({ t: t, n: n++, fn: fn }); };
    const main = function () { return st.heroes.find(function (h) { return h.isMain; }) || st.heroes[0]; };
    /* Урон и лечение со временем расчёт даёт каждые 0,5 с: здоровье идёт сразу, число — суммой раз в 2 с. */
    const sums = {};
    const ticks = function (evs) {
      return evs.filter(function (e) {
        if (!(e.t === 'dmg' && e.dot || e.t === 'heal' && e.hot) || e.chan) return true;
        const k = [e.t, e.src, e.tgt, e.fx].join('|'), a = sums[k] || (sums[k] = { from: now, amt: 0, abs: 0 });
        a.amt += e.amt || 0; a.abs += e.absorbed || 0; a.e = e;
        if (now - a.from < 1.9 && !evs.some(function (x) { return x.t === 'death' && x.id === e.tgt; })) return false;
        e.amt = a.amt; if (a.abs) e.absorbed = a.abs; delete sums[k]; return true;
      });
    };
    const show = function (actor, actEv, evs, quiet) {
      evs = evs.filter(function (e) { return e.t === 'revive' || !(e.tgt && down[e.tgt] && e.t !== 'heal'); });
      const dead = actor && down[actor.id];
      evs.forEach(function (e) {
        if (e.t === 'revive') { delete down[e.id]; hp[e.id] = (B.byId(st, e.id) || {}).hp || 1; return; }
        const u = e.tgt && B.byId(st, e.tgt); if (!u || hp[u.id] === undefined) return;
        if (e.t === 'dmg') hp[u.id] = Math.max(0, hp[u.id] - (e.amt || 0));
        if (e.t === 'heal' && !down[u.id]) hp[u.id] = Math.min(u.maxHp, hp[u.id] + (e.amt || 0));
      });
      window.__live = window.__live || { late: 0, acts: 0 }; if (actEv && !quiet) { __live.acts++; if (dead) __live.late++; }
      evs = ticks(evs);
      if (dead) evs = evs.filter(function (e) { return e.t !== 'skill' && e.t !== 'eskill' && e.t !== 'auto'; });
      if (!evs.length) return;
      if (actor) { stealthStep(actor, evs); formStep(actor, evs); }
      const loud = actor && !quiet && !dead && (actor === main() || actor.side === 'enemy' && evs.some(function (e) { return e.t === 'eskill'; }));
      applyEvents(actEv && !dead ? [actEv].concat(evs) : evs, true, { quiet: !loud });
      evs.forEach(function (e) { if (e.t === 'death') { down[e.id] = true; hp[e.id] = 0; const t = toks[e.id]; if (t) castBarOff(t); } });
      updateTokens();
    };
    const plan = function () {
      const before = {}; units().forEach(function (u) { before[u.id] = u.hp; });
      const evs = B.step(st); if (!evs.length) return;
      questSyncKills(st).concat(questDungeonSync(st)).forEach(function (t) { addLine('Задание: ' + t, 'info'); });
      barCount(evs); payConsumables(evs);
      const t0 = evs[0].at, ai = evs.findIndex(function (e) { return e.t === 'act'; }), actEv = ai === -1 ? null : evs[ai], actor = B.byId(st, (actEv || evs[0]).id);
      calc = Math.max(calc, t0); let end = t0;
      const at = function (t, fn) { end = Math.max(end, t); put(t, fn); };
      const rest = actEv ? evs.slice(ai + 1) : [], hero = actor && actor.side === 'hero' && !actor.pet;
      const plain = !actEv || actor.ghost || actor.dummy || rest.some(function (e) { return e.t === 'eskill' && (e.id === 'stun' || e.id === 'root' || e.id === 'wait'); });
      if (plain) { evs.forEach(function (e) { if (e.t !== 'act' && e.t !== 'turn') at(e.at || t0, function () { show(actor, null, [e], true); }); }); }
      else {
        const ci = hero ? evs.findIndex(function (e, i) { return i < ai && e.chan && e.src === actor.id; }) : -1, cut = ci === -1 ? ai : ci;
        const pre = evs.slice(0, cut).filter(function (e) { return e.t !== 'turn'; }); if (pre.length) at(t0, function () { show(actor, null, pre, true); });
        const parts = hero ? heroTurnParts(evs.slice(cut, ai).concat(rest)) : foeTurnParts(rest, actor, t0 + B.TURN_SEC * (actor.secRate || 1));
        parts.forEach(function (p) {
          const P = lead(), e0 = p.evs[0];
          if (!p.act) { at(p.applyAt, function () { show(actor, actEv, p.evs, true); channel(actor, p); }); return; }
          const s = Math.max(p.applyAt, Math.min((last[actor.id] || -9) + 0.25, p.applyAt + 0.25)); last[actor.id] = s;
          if (p.start) { at(p.at, function () { if (down[actor.id]) return; const tk = toks[actor.id]; if (tk) { clearTimeout(tk.castT); tk.castOn = true; } aim(actor, p, (e0.end - p.at) / speed * 1000, true); }); return; }
          if (!p.held && !p.swing && !p.cast) put(s - P, function () { if (!down[actor.id]) aim(actor, p, P / speed * 1000, false); });
          else if (p.swing && sneaks(actor) || p.held && sneaks(actor)) put(s - P, function () { backStep(actor, p.evs, P / speed * 1000); });
          at(s, function () { const tk = toks[actor.id]; if (p.held && tk) castBarOff(tk); const u = p.evs.find(function (e) { return e.t === 'skill' || e.t === 'eskill'; }); if (u && actor === main()) cdHide = null; show(actor, actEv, p.evs, false); channel(actor, p); });
        });
      }
      const casting = actor && (actor.casting || actor.foe && actor.foe.cast), sim = {}, fix = {}, log = st.log.length;
      units().forEach(function (u) { sim[u.id] = before[u.id] === undefined ? u.hp : before[u.id]; if (hp[u.id] === undefined) hp[u.id] = u.hp; });
      evs.forEach(function (e) { const u = e.tgt && B.byId(st, e.tgt); if (!u || sim[u.id] === undefined) return; if (e.t === 'dmg') sim[u.id] = Math.max(0, sim[u.id] - (e.amt || 0)); if (e.t === 'heal') sim[u.id] = Math.min(u.maxHp, sim[u.id] + (e.amt || 0)); });
      units().forEach(function (u) { if (Math.abs(u.hp - sim[u.id]) > 0.01) fix[u.id] = u.hp - sim[u.id]; });
      put(end, function () { /* конец кусочка: брошенный каст, здоровье без своего события, строки расчёта */
        const tk = actor && toks[actor.id]; if (tk && tk.castOn && !casting) castBarOff(tk);
        Object.keys(fix).forEach(function (id) { if (!down[id]) hp[id] = Math.max(0, hp[id] + fix[id]); });
        if (actor && !plain) backAfter(actor, evs);
        if (logIdx < log) { while (logIdx < log) { const l = st.log[logIdx++]; if (!/пропускает ход/.test(l.text) || !lines.some(function (x) { return x.text === l.text; })) addLine(l.text, l.cls); } renderLog(); }
      });
    };
    const aim = function (actor, p, ms, cast) { if (actor !== main() && !cast) { backStep(actor, p.evs, ms); return; } const off = telegraphOn(actor, { sq: p.sq, evs: p.evs, cast: cast }, ms, actor === main() ? 0 : 1e9); setTimeout(off, Math.min(ms, 600 / speed)); };
    const channel = function (actor, p) {
      const c = p.evs.find(function (e) { return e.t === 'chan' && e.id === actor.id; }), tk = toks[actor.id]; if (!c || !tk || !tk.cb || reduced || down[actor.id]) return;
      const ms = (c.end - now) / speed * 1000; if (!(ms > 0)) return;
      tk.casting = true; castBarSet(tk, c.skill, true, 100, c.name || '', '', 0); void tk.cb.offsetWidth; castBarSet(tk, c.skill, true, 0, c.name || '', '', ms);
      clearTimeout(tk.castT); tk.castT = setTimeout(function () { tk.casting = false; castBarHide(tk); }, ms);
    };
    let drawn = 0;
    const run = function () {
      if (st !== mySt) return;
      paceApply(); const t = performance.now(); if (!paused) now += Math.min(0.25, (t - prev) / 1000) * speed; prev = t;
      let g = 0; while (!st.over && calc < now + lead() + 0.3 && g++ < 200) plan();
      items.sort(function (a, b) { return a.t - b.t || a.n - b.n; });
      while (items.length && items[0].t <= now) { items.shift().fn(); if (st !== mySt) return; }
      if (t - drawn > 200) { drawn = t; updateTokens(); renderSkillBar(); renderEnrage(); renderPull(); }
      if (st.over && !items.length) { trackBd(Object.keys(sums).map(function (k) { const a = sums[k]; return Object.assign({}, a.e, { amt: a.amt, absorbed: a.abs }); })); playing = false; hpView = null; cdHide = null; updateTokens(); finish(); return; }
      setTimeout(run, 16);
    };
    playing = true; run();
  }

