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
      const au = after.find(function (e) { return e.t === 'auto'; }), adm = after.find(function (e) { return e.t === 'dmg' && e.auto; }), admSum = after.filter(function (e) { return e.t === 'dmg' && e.auto; }).reduce(function (a, e) { return a + e.amt + e.absorbed; }, 0);
      const nm = sk ? B.SKILLS[sk.skill].name : (es ? es.name : (au ? au.name : 'Атака'));
      const icon = sk ? wowIcon(B.SKILLS[sk.skill]) : (es ? foeActIcon(es) : (au ? autoEventIcon(au,st) : (u.side === 'hero' ? unitBadge(u) : foeActIcon({ id: 'atk', name: 'Атака' }))));
      const dm = after.filter(function (e) { return e.t === 'dmg' && e.src === u.id && !e.dot && !e.auto; });
      const dmT = dm.filter(function (e, i) { return dm.findIndex(function (d) { return d.tgt === e.tgt; }) === i; }).length; /* тики канала по одной цели — одна цель, не «по 5 целям» */
      const hlv = after.filter(function (e) { return e.t === 'heal' && e.src === u.id && !e.hot && e.amt > 0; });
      const bf = after.find(function (e) { return e.t === 'buff' || e.t === 'debuff'; });
      const side = u.side === 'hero' ? 'h' : 'e';
      let l2 = '', logTxt = '';
      if (dmT === 1) {
        const t = B.byId(st, dm[0].tgt), v = Math.round(dm.reduce(function (a, e) { return a + e.amt + e.absorbed; }, 0));
        l2 = 'по ' + colorName(t) + (dm[0].immune ? ': иммунитет' : ': <b>' + v + '</b>') + (dm.some(function (e) { return e.crit; }) ? ' крит' : '') + (dm[0].blocked ? ' (блок ' + dm[0].blocked + ')' : '') + (dm[0].resisted ? ' (сопр. ' + Math.round(dm[0].resisted * 100) + '%)' : '') + (dm[0].absorbed ? (dm[0].amt ? ' (щит забрал ' + Math.round(dm[0].absorbed) + ')' : ', всё забрал щит') : '');
        logTxt = u.name + ': «' + nm + '» по ' + t.name + ', ' + v + (dm.some(function (e) { return e.crit; }) ? ', крит' : '');
        if (dm.some(function (e) { return e.crit; }) && u.side === 'hero' && Math.random() < 0.35) setTimeout(function () { say(u, 'crit'); renderLog(); }, 0);
      } else if (dm.length > 1) {
        const sum = Math.round(dm.reduce(function (a, e) { return a + e.amt + e.absorbed; }, 0));
        l2 = 'по ' + dmT + ' целям: <b>' + sum + '</b>';
        logTxt = u.name + ': «' + nm + '» по ' + dmT + ' целям, ' + sum;
      }
      if (hlv.length) {
        const sum = Math.round(hlv.reduce(function (a, e) { return a + e.amt; }, 0));
        l2 = (l2 ? l2 + ', ' : '') + (hlv.length === 1 ? 'лечит ' + colorName(B.byId(st, hlv[0].tgt)) + ': <b>+' + sum + '</b>' : 'лечит группу: <b>+' + sum + '</b>');
        if (!logTxt) logTxt = u.name + ': «' + nm + '»' + (hlv.length === 1 ? ' на ' + B.byId(st, hlv[0].tgt).name : ' на группу') + ', +' + sum;
      }
      if (!l2 && bf) { l2 = 'на ' + colorName(B.byId(st, bf.tgt)); logTxt = u.name + ': «' + nm + '» на ' + B.byId(st, bf.tgt).name; }
      if (!l2 && sk && !(au && adm)) { const tg = after.find(function (e) { return e.tgt && e.tgt !== u.id && B.byId(st, e.tgt); }); if (tg) l2 = 'на ' + colorName(B.byId(st, tg.tgt)); } /* owner 2026-12-04: no skill description in the banner (it lives in the book) */
      if (au && adm) { const av = Math.round(admSum), at = B.byId(st, adm.tgt); l2 = l2 && sk ? '<span class="m">' + autoEventIcon(au,st) + ' ' + av + '</span> · ' + l2 : 'по ' + colorName(at) + ': <b>' + av + '</b>' + (adm.crit ? ' крит' : ''); if (!l2.length) l2 = ''; }
      if (!o.quiet) $('now').className = 'banner' + (u.side === 'enemy' ? ' foe' : '');
      if (!o.quiet) $('now').innerHTML = '<span class="ic" aria-hidden="true">' + icon + '</span><span><b>' + colorName(u) + ': «' + esc(nm) + '»</b><br><span class="l2">' + l2 + '</span></span>';
      if (au && adm) addLine(u.name + ': «' + au.name + '» по ' + B.byId(st, adm.tgt).name + ', ' + Math.round(admSum) + (adm.crit ? ', крит' : ''), side);
      if (logTxt) addLine(logTxt, hlv.length && !dm.length ? 'heal' : side);
    } else {
      /* owner 2026-12-04 (Garrick): a unit killed by a periodic tick at the start of its own turn has no action, so the banner kept the
         previous turn and the death looked causeless. Show the lethal tick: whose effect, on whom, how much. */
      evs.forEach(function (e) {
        if (e.t !== 'death') return;
        const tick = evs.filter(function (d) { return d.t === 'dmg' && d.dot && d.tgt === e.id; }).pop(), v = tick && B.byId(st, tick.tgt), s0 = tick && B.byId(st, tick.src);
        if (!tick || !v || !s0) return;
        const nm2 = tick.fx || 'Урон по времени', amt2 = Math.round(tick.amt + (tick.absorbed || 0));
        $('now').className = 'banner' + (s0.side === 'enemy' ? ' foe' : '');
        $('now').innerHTML = '<span class="ic" aria-hidden="true">' + gameIcon('death') + '</span><span><b>' + colorName(s0) + ': «' + esc(nm2) + '»</b><br><span class="l2">по ' + colorName(v) + ': <b>' + amt2 + '</b></span></span>';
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
    else if (part.sq !== 'atk') { const se = part.evs.find(function (e) { return e.t === 'skill' || e.t === 'eskill'; }); if (se && se.skill) { nm = B.SKILLS[se.skill].name; ic = wowIcon(B.SKILLS[se.skill]); } else if (se) { nm = se.name || nm; ic = foeActIcon(se) || ic; } }
    if (part.sq === 'auto' && fxAutoKey(actor) === 'autoshot') spellSound(autoSound(actor, 'autoshot'), 'load'); /* стрела на тетиве, порох в стволе */
    const names = tg.map(function (id) { return B.byId(st, id).name; });
    const banner = function () {
      $('now').className = 'banner pre' + (actor.side === 'enemy' ? ' foe' : '');
      $('now').innerHTML = '<span class="ic" aria-hidden="true">' + ic + '</span><span><b>' + colorName(actor) + ': «' + esc(nm) + '»</b><br><span class="l2">' + (names.length ? 'Цель: ' + (names.length <= 2 ? esc(names.join(', ')) : names.length + ' цели') : 'Готовится') + '</span></span>';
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
  function delay() { return actionGap() / speed * 1000; }
  function schedule(ms) { clearTimeout(timer); if (paused || playing || !st || st.over) return; timer = setTimeout(tick, ms === undefined ? delay() : ms); }
  /* Ход показывается по частям: сначала мигает квадратик того, что сейчас будет (и подсвечивается цель),
     короткая пауза, потом анимация и удар. У героя сначала автоатака, потом умение; у врага его действие. */
  function playTurn(evs, done) {
    fxTurn = evs;
    const mySt = st, actIdx = evs.findIndex(function (e) { return e.t === 'act'; });
    const actor = actIdx === -1 ? null : B.byId(st, evs[actIdx].id);
    if (!actor || actor.ghost) { applyEvents(evs); done(); return; }
    /* Тики канала героя, которые расчёт выдал в чужой ход (chanGap, 130), — от его имени и до хода бойца, а не как удар бойца по целям. */
    const foreign = evs.filter(function (e) { return (e.t === 'dmg' || e.t === 'heal') && e.chan && e.src !== actor.id; });
    if (foreign.length) {
      const who = foreign[0].src, mine = foreign.filter(function (e) { return e.src === who; });
      applyEvents([{ t: 'act', id: who }].concat(mine), true);
      setTimeout(function () { if (st === mySt) playTurn(evs.filter(function (e) { return mine.indexOf(e) === -1; }), done); }, Math.min(760, 600 / speed * 0.72));
      playing = true; return;
    }
    const pre = evs.slice(0, actIdx + 1), rest = evs.slice(actIdx + 1), parts = [];
    if (rest.some(function (e) { return e.t === 'eskill' && (e.id === 'stun' || e.id === 'root' || e.id === 'wait'); })) { applyEvents(evs); done(); return; }
    if (st.clockUnit === actor && !actor.dummy && (actor.side === 'hero' && !actor.pet || foeSeconds(actor, rest))) { turnPlay(evs, actIdx, actor, done); return; } /* ход по своим секундам: герой, враг, питомец */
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
     умение; 2026-12-19: ход врага и питомца — тоже его 6 с, удары по времени атаки Classic). Секунды — отметки расчёта (at, end;
     script-05/125-battle-clock.js): действие — в свою секунду хода, полоса каста — на секунды каста, урон — в конце каста, тики канала —
     каждый в свою секунду, ХП на полосках — на момент показанного события (hpView, 130). Ход длится 6 с бойца × secRate; каст героя,
     не уместившийся в 6 с, доигрывается, и следующий ход героя начинается с того, что после него (heroCarry). */
  let heroCarry = {}, carrySt = null;
  function heroTurnParts(rest) {
    const parts = []; let cur = null;
    rest.forEach(function (e) {
      if (e.t === 'skill' || e.t === 'auto') {
        cur = { at: e.at, applyAt: e.t === 'skill' && e.end !== undefined ? e.end : e.at, evs: [e], sq: e.skill || 'auto', cast: e.t === 'skill' && e.end !== undefined, act: true };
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
  function foeTurnParts(rest, actor) {
    const parts = []; let cur = null, sw = null;
    rest.forEach(function (e) {
      if (e.t === 'eskill' || e.t === 'skill') {
        cur = { at: e.at, applyAt: e.end !== undefined ? e.end : e.at, evs: [e], sq: e.skill || e.id, cast: e.end !== undefined, act: true };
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
  function foeSeconds(actor, rest) { return !!(actor.pet || actor.foe) && rest.length > 0; }
  function turnPlay(evs, actIdx, actor, done) {
    const mySt = st, actEv = evs[actIdx], pre = evs.slice(0, actIdx + 1), hero = actor.side === 'hero' && !actor.pet;
    const parts = hero ? heroTurnParts(evs.slice(actIdx + 1)) : foeTurnParts(evs.slice(actIdx + 1), actor);
    if (carrySt !== st) { heroCarry = {}; carrySt = st; }
    const rate = actor.secRate || 1, t0 = (evs.find(function (e) { return e.t === 'turn'; }) || actEv).at, span = B.TURN_SEC * rate;
    const from = t0 + (hero ? Math.min(heroCarry[actor.id] || 0, span) : 0);
    const swing = hero ? null : actor.swing, swingFrom = t0 + (swing ? Math.min(swing.from, B.TURN_SEC) * rate : 0); /* враг после оглушения короче хода, питомец после каста (script-05/130 swingMark) */
    const last = parts.reduce(function (a, p) { return Math.max(a, p.applyAt); }, t0);
    if (hero) {
      const busy = evs.reduce(function (a, e) { return e.t === 'chan' && e.id === actor.id ? Math.max(a, e.end) : a; }, last); /* канал дальше 6 с идёт тиками в чужие ходы */
      heroCarry[actor.id] = Math.max(0, busy - (t0 + span));
    }
    const P = Math.max(90, 380 / speed) * speed / 1000; /* квадратик «что сейчас будет» перед мгновенным действием — как в обычном ходе */
    const hp = {}; st.heroes.concat(st.pets, st.enemies).forEach(function (u) { hp[u.id] = hpSeen[u.id] !== undefined ? hpSeen[u.id] : u.hp; });
    hpView = hp;
    const chan = {}, items = [], HOLD = 500; /* баннер с уроном виден не меньше 0,5 с на x1 (на x2–x8 — быстрее, как всё время хода) */
    const GAP = actionGap(); /* действия одной секунды — друг за другом (владелец 2026-12-19) */
    let first = true, shownAt = -Infinity;
    const apply = function (p, x) {
      const evsP = x.view ? x.view.evs : p.evs, head = first ? pre : [actEv]; first = false;
      const list = head.concat(evsP);
      list.forEach(function (e) {
        const u = e.tgt && B.byId(st, e.tgt); if (!u) return;
        if (e.t === 'dmg') hp[u.id] = Math.max(0, hp[u.id] - (e.amt || 0));
        if (e.t === 'heal') hp[u.id] = Math.min(u.maxHp, hp[u.id] + (e.amt || 0));
        if (e.t === 'chan') chan[e.id] = e;
      });
      const used = evsP.find(function (e) { return e.t === 'skill' || e.t === 'eskill'; });
      if (used) cdHide = { id: actor.id, sk: used.skill || used.id };
      const quiet = !!x.view && x.view.k > 0 && performance.now() < shownAt + HOLD / speed;
      stealthStep(actor, list); formStep(actor, list);
      applyEvents(list, !x.last, x.view ? { track: x.view.k === 0 ? head.concat(p.evs) : [], quiet: quiet } : null);
      if (!quiet) { bannerSeq++; shownAt = performance.now(); }
      updateTokens();
      const c = chan[actor.id], tk = toks[actor.id];
      if (c && tk && tk.cb) { /* полоса канала тает по тикам этого хода */
        const at = p.tick ? p.applyAt : c.at, left = Math.max(0, c.end - at), all = Math.max(1e-6, c.end - c.at);
        tk.casting = left > 1e-6;
        if (left > 1e-6) castBarSet(tk, c.skill, true, left / all * 100, c.name || '', secTxt(Math.round(left * 10) / 10).replace('.', ','), 300); else castBarHide(tk);
      }
    };
    /* Удары хода: у героя (autoAttack, script-05/130) и питомца (белые удары тела, classic-stats.js) расчёт даёт их за ход одним числом;
       показ делит его поровну на round(свободное время / секунды удара) ударов (враг бьёт удар за ударом своими событиями). У героя — в свободные от кастов секунды
       хода (как в Classic: мгновенные умения замах не останавливают, каст останавливает), секунды удара — B.autoSwingSec; у
       питомца — с секунды, когда он бьёт, раз в его время атаки Classic (swingMark). В итог боя — исходное число. */
    const swings = function (p) {
      if (actor.foe) return null;
      const a = p.evs.find(function (e) { return e.t === 'auto'; }), hits = p.evs.filter(function (e) { return hero ? e.t === 'dmg' && e.auto : foeHit(actor, e); });
      if ((hero && !a) || !hits.length || !hits.some(function (e) { return (e.amt || 0) + (e.absorbed || 0) > 0; })) return null;
      const end = t0 + span, every = (hero ? B.autoSwingSec(actor) : swing ? swing.every : 0) * rate;
      if (!(every > 0)) return null;
      let segs = [[hero ? p.at : Math.max(p.at, swingFrom), end]];
      if (hero) parts.forEach(function (q) {
        if (!q.cast || q.applyAt <= p.at) return;
        const c0 = q.at, c1 = q.applyAt, out = [];
        segs.forEach(function (s) { if (c1 <= s[0] || c0 >= s[1]) out.push(s); else { if (c0 - s[0] > 1e-6) out.push([s[0], c0]); if (s[1] - c1 > 1e-6) out.push([c1, s[1]]); } });
        segs = out;
      });
      const free = segs.reduce(function (t, s) { return t + s[1] - s[0]; }, 0), n = Math.max(1, Math.round(free / every));
      if (n < 2) return null;
      const step = free / n, views = [];
      for (let k = 0; k < n; k++) {
        let pos = k * step, at = p.at;
        for (let j = 0; j < segs.length; j++) { const len = segs[j][1] - segs[j][0]; if (pos < len - 1e-9 || j === segs.length - 1) { at = segs[j][0] + Math.min(pos, len); break; } pos -= len; }
        const cut = function (v) { const x = v || 0, f = function (i) { return Math.floor(x * i / n); }; return k < n - 1 ? f(k + 1) - f(k) : x - f(k); }; /* поровну: доли отличаются не больше чем на 1, сумма — весь урон */
        const copies = hits.map(function (e) { return Object.assign({}, e, { amt: cut(e.amt), absorbed: cut(e.absorbed), crit: k === 0 && e.crit }); });
        const own = k === 0 ? p.evs.filter(function (e) { return e.t !== 'death'; }).map(function (e) { const i = hits.indexOf(e); return i === -1 ? e : copies[i]; }) : (a ? [a] : []).concat(copies);
        views.push({ k: k, at: at, evs: k === n - 1 ? own.concat(p.evs.filter(function (e) { return e.t === 'death'; })) : own }); /* смерть — с последним ударом */
      }
      return views;
    };
    const acts = []; let swingLed = false; /* враг: квадратик — перед первым ударом хода, следующие удары — в свои секунды без него */
    parts.forEach(function (p) {
      if (!p.act) { /* тик канала и эффекты без нового действия — сразу в свою секунду */ const x = { t: p.applyAt }; items.push({ t: p.applyAt, fn: function () { apply(p, x); }, x: x }); return; }
      const at = hero || actor.pet ? p.at : Math.max(p.at, swingFrom); /* враг, оглушённый на часть хода, действует после оглушения; питомец бьёт после каста, умения — с начала хода */
      const sw = p.cast ? null : swings(p);
      if (sw) sw.forEach(function (v) { acts.push({ p: p, at: v.at, lead: v.k === 0 ? P : 0, cast: false, view: v }); });
      else acts.push({ p: p, at: at, lead: p.cast ? p.applyAt - p.at : p.swing && actor.foe && swingLed ? 0 : P, cast: p.cast });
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
      items.push({ t: x.t, fn: function () { if (off) off(); apply(x.p, x); }, x: x });
    });
    const applies = items.filter(function (it) { return it.x; });
    if (applies.length) applies.reduce(function (a, b) { return b.t >= a.t ? b : a; }).x.last = true; /* журнал расчёта — после последнего показанного */
    const shown = applies.reduce(function (a, it) { return Math.max(a, it.t); }, last);
    if (!parts.length) items.push({ t: t0, fn: function () { applyEvents(pre); } });
    items.push({ t: Math.max(t0 + span, shown), fn: null });
    items.sort(function (a, b) { return a.t - b.t; });
    /* Часы показа: время боя идёт со скоростью x1–x8, на паузе стоит; «Стоп» и новый бой обрывают ход (st !== mySt). */
    let now = from, i = 0, prev = performance.now();
    const run = function () {
      if (st !== mySt) return;
      const n = performance.now(); if (!paused) now += (n - prev) / 1000 * speed; prev = n;
      while (i < items.length && items[i].t <= now + 1e-9) { const it = items[i++]; if (it.fn) it.fn(); if (st !== mySt) return; }
      if (i >= items.length) { hpView = null; cdHide = null; const tk = toks[actor.id]; if (tk) tk.casting = false; backHome(actor.id, BACK_MS / speed); renderSkillBar(); done(); return; }
      setTimeout(run, 20);
    };
    playing = true; run();
  }
  function tick() {
    const mySt = st, evs = B.step(st);
    questSyncKills(st).forEach(function (t) { addLine('Задание: ' + t, 'info'); });
    barCount(evs); payConsumables(evs);
    playTurn(evs, function () {
      if (st !== mySt) return;
      playing = false;
      updateTokens(); renderOrder(); renderEnrage(); renderPull();
      if (st.over) finish(); else schedule();
    });
  }

