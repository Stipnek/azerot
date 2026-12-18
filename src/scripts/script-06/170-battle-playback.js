  function applyEvents(evs, holdLog) {
    trackBd(evs);
    barProcs(evs);
    const actIdx = evs.findIndex(function (e) { return e.t === 'act'; });
    if (actIdx !== -1) {
      const actEv = evs[actIdx], u = B.byId(st, actEv.id), after = evs.slice(actIdx + 1);
      if (u && u.ghost) { while (logIdx < st.log.length) { const l = st.log[logIdx++]; addLine(l.text, l.cls); } renderLog(); animateStep(evs); return; }
      const sk = after.find(function (e) { return e.t === 'skill' && B.OFF_GCD.indexOf(e.skill) === -1; }) || after.find(function (e) { return e.t === 'skill'; }); /* мгновенное вне ГКД (Присутствие разума, Внутреннее сосредоточение) не называет урон хода: имя — у основного умения */
      const es = after.find(function (e) { return e.t === 'eskill'; });
      const au = after.find(function (e) { return e.t === 'auto'; }), adm = after.find(function (e) { return e.t === 'dmg' && e.auto; }), admSum = after.filter(function (e) { return e.t === 'dmg' && e.auto; }).reduce(function (a, e) { return a + e.amt + e.absorbed; }, 0);
      const nm = sk ? B.SKILLS[sk.skill].name : (es ? es.name : (au ? au.name : 'Атака'));
      const icon = sk ? wowIcon(B.SKILLS[sk.skill]) : (es && es.icon ? es.icon : (au ? autoEventIcon(au,st) : (u.side === 'hero' ? u.icon : '⚔️')));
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
      $('now').className = 'banner' + (u.side === 'enemy' ? ' foe' : '');
      $('now').innerHTML = '<span class="ic" aria-hidden="true">' + icon + '</span><span><b>' + colorName(u) + ': «' + esc(nm) + '»</b><br><span class="l2">' + l2 + '</span></span>';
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
        $('now').innerHTML = '<span class="ic" aria-hidden="true">☠️</span><span><b>' + colorName(s0) + ': «' + esc(nm2) + '»</b><br><span class="l2">по ' + colorName(v) + ': <b>' + amt2 + '</b></span></span>';
        addLine(s0.name + ': «' + nm2 + '» по ' + v.name + ', ' + amt2, s0.side === 'hero' ? 'h' : 'e');
      });
    }
    if (!holdLog) while (logIdx < st.log.length) { const l = st.log[logIdx++]; addLine(l.text, l.cls); }
    evs.forEach(function (e) { if (e.t === 'oom') say(B.byId(st, e.id), 'oom'); });
    renderLog();
    animateStep(evs);
    const used = evs.find(function (e) { return e.t === 'skill' || e.t === 'eskill'; });
    if (used && used.t === 'skill' && typeof skillSound === 'function') skillSound(used.skill);
    renderSkillBar();
    const autoUsed = evs.find(function (e) { return e.t === 'auto'; });
    if (autoUsed) { const ab = $('skillbar').querySelector('[data-sk="auto"]'); if (ab) { ab.classList.add('used'); setTimeout(function () { ab.classList.remove('used'); }, 320); } }
    if (used) { const bar = $('skillbar').querySelector('[data-sk="' + (used.skill || used.id) + '"]'); if (bar) { if (autoUsed) setTimeout(function () { bar.classList.add('used'); }, 340); else bar.classList.add('used'); } }
  }

  function delay() { return 600 / speed; }
  function schedule(ms) { clearTimeout(timer); if (paused || playing || !st || st.over) return; timer = setTimeout(tick, ms === undefined ? delay() : ms); }
  /* Ход показывается по частям: сначала мигает квадратик того, что сейчас будет (и подсвечивается цель),
     короткая пауза, потом анимация и удар. У героя сначала автоатака, потом умение; у врага его действие. */
  function playTurn(evs, done) {
    const mySt = st, actIdx = evs.findIndex(function (e) { return e.t === 'act'; });
    const actor = actIdx === -1 ? null : B.byId(st, evs[actIdx].id);
    if (!actor || actor.ghost) { applyEvents(evs); done(); return; }
    const pre = evs.slice(0, actIdx + 1), rest = evs.slice(actIdx + 1), parts = [];
    if (rest.some(function (e) { return e.t === 'eskill' && (e.id === 'stun' || e.id === 'root'); })) { applyEvents(evs); done(); return; }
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
      renderSkillBar();
      const el = $('skillbar').querySelector('[data-sk="' + part.sq + '"]'); if (el) el.classList.add('pre');
      const tg = [];
      part.evs.forEach(function (e) { if ((e.t === 'dmg' || e.t === 'heal' || e.t === 'buff' || e.t === 'debuff') && e.tgt && e.tgt !== actor.id && !e.dot && !e.hot && tg.indexOf(e.tgt) === -1 && toks[e.tgt]) tg.push(e.tgt); });
      tg.forEach(function (id) { const t = B.byId(st, id); toks[id].tc.classList.add('tgt'); if (t && t.side === actor.side) toks[id].tc.classList.add('ally'); });
      let nm = 'Атака', ic = '⚔️';
      if (part.sq === 'auto') { const a = part.evs.find(function (e) { return e.t === 'auto'; }); if (a) { nm = a.name; ic = autoEventIcon(a,st); } }
      else if (part.sq !== 'atk') { const se = part.evs.find(function (e) { return e.t === 'skill' || e.t === 'eskill'; }); if (se && se.skill) { nm = B.SKILLS[se.skill].name; ic = wowIcon(B.SKILLS[se.skill]); } else if (se) { nm = se.name || nm; ic = se.icon || ic; } }
      const names = tg.map(function (id) { return B.byId(st, id).name; });
      $('now').className = 'banner pre' + (actor.side === 'enemy' ? ' foe' : '');
      $('now').innerHTML = '<span class="ic" aria-hidden="true">' + ic + '</span><span><b>' + colorName(actor) + ': «' + esc(nm) + '»</b><br><span class="l2">' + (names.length ? 'Цель: ' + (names.length <= 2 ? esc(names.join(', ')) : names.length + ' цели') : 'Готовится') + '</span></span>';
      if (actor.side === 'hero' && B.SKILLS[part.sq]) castFill(actor, part.sq, P); /* полоса каста под героем (130) */
      setTimeout(function () {
        if (el) el.classList.remove('pre');
        tg.forEach(function (id) { if (toks[id]) toks[id].tc.classList.remove('tgt', 'ally'); });
        cb();
      }, P);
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
  function tick() {
    const mySt = st, evs = B.step(st);
    questSyncKills(st).forEach(function (t) { addLine('Задание: ' + t, 'info'); });
    barCount(evs);
    playTurn(evs, function () {
      if (st !== mySt) return;
      playing = false;
      updateTokens(); renderOrder(); renderEnrage(); renderPull();
      if (st.over) finish(); else schedule();
    });
  }

