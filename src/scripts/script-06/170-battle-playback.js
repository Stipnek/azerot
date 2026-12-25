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
  /* o.quiet — без смены баннера (белый удар, пока виден баннер прошлого действия). */
  function applyEvents(evs, o) {
    o = o || {};
    trackBd(evs);
    barProcs(evs);
    const actIdx = evs.findIndex(function (e) { return e.t === 'act'; });
    if (actIdx !== -1) {
      const actEv = evs[actIdx], u = B.byId(st, actEv.id), after = evs.slice(actIdx + 1);
      if (u && u.ghost) { animateStep(evs); return; }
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
    evs.forEach(function (e) { if (e.t === 'oom') say(B.byId(st, e.id), 'oom'); });
    renderLog();
    animateStep(evs);
    const used = evs.find(function (e) { return e.t === 'skill' || e.t === 'eskill'; });
    renderSkillBar();
    const autoUsed = evs.find(function (e) { return e.t === 'auto'; });
    if (autoUsed) { const ab = $('skillbar').querySelector('[data-sk="auto"]'); if (ab) { ab.classList.add('used'); setTimeout(function () { ab.classList.remove('used'); }, 320); } }
    if (used) { const bar = $('skillbar').querySelector('[data-sk="' + (used.skill || used.id) + '"]'); if (bar) { if (autoUsed) setTimeout(function () { bar.classList.add('used'); }, 340); else bar.classList.add('used'); } }
  }

  /* Квадратик того, что сейчас будет, подсветка цели и (note) баннер «Готовится»; у каста — сияние и звук на ms. Возвращает снятие подсветки. */
  function telegraphOn(actor, part, ms, note) {
    if (note) barSoon = part.sq;
    renderSkillBar();
    backStep(actor, part.evs, ms); /* разбойник и кошка заходят за спину или возвращаются (155) */
    const tg = [];
    part.evs.forEach(function (e) { if ((e.t === 'dmg' || e.t === 'heal' || e.t === 'buff' || e.t === 'debuff') && e.tgt && e.tgt !== actor.id && !e.dot && !e.hot && tg.indexOf(e.tgt) === -1 && toks[e.tgt]) tg.push(e.tgt); });
    tg.forEach(function (id) { const t = B.byId(st, id); toks[id].tc.classList.add('tgt'); if (t && t.side === actor.side) toks[id].tc.classList.add('ally'); });
    let nm = 'Атака', ic = foeActIcon({ id: 'atk', name: 'Атака' });
    if (part.sq === 'auto') { const a = part.evs.find(function (e) { return e.t === 'auto'; }); if (a) { nm = a.name; ic = autoEventIcon(a,st); } }
    else if (part.sq !== 'atk') { const se = part.evs.find(function (e) { return e.t === 'skill' || e.t === 'eskill' || e.t === 'cast'; }); if (se && se.skill) { nm = B.SKILLS[se.skill].name; ic = wowIcon(B.SKILLS[se.skill]); } else if (se) { nm = se.name || nm; ic = foeActIcon(se) || ic; } }
    if (part.sq === 'auto' && fxAutoKey(actor) === 'autoshot') spellSound(autoSound(actor, 'autoshot'), 'load'); /* стрела на тетиве, порох в стволе */
    const names = tg.map(function (id) { return B.byId(st, id).name; });
    if (note) battleNote({ who: actor, on: tg.length === 1 ? B.byId(st, tg[0]) : null, icon: ic, name: nm, pre: true, line: names.length ? 'Цель: ' + (names.length <= 2 ? esc(names.join(', ')) : names.length + ' цели') : 'Готовится' });
    if (part.cast) { fxCast(actor, actor.side === 'hero' ? part.sq : fxFoeKey(part.sq), ms); soundHold(actor.id, soundFoeKey(part.sq), 'precast', ms); } /* сияние у рук (150) и звук (175) на время каста */
    return function () {
      if (note && barSoon === part.sq) { barSoon = null; const el = $('skillbar').querySelector('.ab.pre'); if (el) el.classList.remove('pre'); }
      tg.forEach(function (id) { if (toks[id]) toks[id].tc.classList.remove('tgt', 'ally'); });
    };
  }
  function schedule(ms) { clearTimeout(timer); if (paused || playing || !st || st.over) return; timer = setTimeout(playBattle, ms || 0); }
  /* События одного хода расчёта (0,5 с бойца) — части со своими секундами (отметки at, end; script-05/125-battle-clock.js): действие — в свою
     секунду, каст — полосой от начала до конца, его урон — в конце, тики канала — каждый в свою. */
  function heroTurnParts(rest) {
    const parts = []; let cur = null;
    rest.forEach(function (e) {
      if (e.t === 'cast') { parts.push({ at: e.at, applyAt: e.at, evs: [e], sq: e.skill, act: true, start: true }); return; }
      if (e.t === 'skill' || e.t === 'auto' || e.id === 'retreat' && e.secs) {
        cur = { held: e.held, at: e.at, applyAt: e.t === 'skill' && e.end !== undefined ? e.end : e.at, evs: [e], sq: e.skill || e.id || 'auto', cast: e.t === 'skill' && e.end !== undefined, act: true };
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
  /* Живой бой (владелец 2026-12-25): все бойцы действуют одновременно, x1 — секунда в секунду, x2–x8 — ускорение. Расчёт идёт ходами по 0,5 с
     чуть впереди экрана (ahead), части ходов всех бойцов ложатся на одни часы now и показываются в свою секунду. Пауза останавливает часы.
     Погибший на экране больше не действует и не получает ударов. */
  const LIVE = Object.freeze({ intro: 0.6, ahead: 0.3, gap: 0.25, sums: 2, frame: 16, hud: 200, skip: 1, outro: 0.9 }); /* gap — между действиями бойца в одну секунду; sums — раз во сколько секунд показана сумма урона со временем; skip — самый длинный скачок часов (вкладка была скрыта); outro — долёт последнего удара до итога боя */
  function playBattle() {
    const mySt = st, items = [], down = {}, last = {}, hp = {}, sums = {};
    let now = -LIVE.intro, calc = -1, prev = performance.now(), n = 0, drawn = 0, close = null;
    const units = function () { return st.heroes.concat(st.pets || [], st.enemies); };
    const me = st.heroes.find(function (h) { return h.isMain; }) || st.heroes[0];
    const lead = function () { return Math.max(90, 380 / speed) * speed / 1000; }; /* квадратик «что сейчас будет» перед мгновенным действием */
    const real = function (secs) { return secs / speed * 1000; };
    const put = function (t, fn) { items.push({ t: t, n: n++, fn: fn }); };
    units().forEach(function (u) { hp[u.id] = u.hp; }); hpView = hp;
    const move = function (all, e, u) { all[u.id] = e.t === 'dmg' ? Math.max(0, all[u.id] - (e.amt || 0)) : e.t === 'heal' ? Math.min(u.maxHp, all[u.id] + (e.amt || 0)) : all[u.id]; };
    /* Урон и лечение со временем расчёт даёт каждые 0,5 с: здоровье идёт сразу, число — суммой. */
    const overTime = function (evs) {
      return evs.filter(function (e) {
        if (!(e.t === 'dmg' && e.dot || e.t === 'heal' && e.hot) || e.chan) return true;
        const k = [e.t, e.src, e.tgt, e.fx].join('|'), a = sums[k] || (sums[k] = { from: now, amt: 0, absorbed: 0 });
        a.amt += e.amt || 0; a.absorbed += e.absorbed || 0; a.e = e;
        if (now - a.from < LIVE.sums - 0.1 && !evs.some(function (x) { return x.t === 'death' && x.id === e.tgt; })) return false;
        e.amt = a.amt; if (a.absorbed) e.absorbed = a.absorbed; delete sums[k]; return true;
      });
    };
    const show = function (actor, actEv, evs, quiet) {
      const dead = down[actor.id];
      evs = evs.filter(function (e) { return e.t === 'heal' || !(e.tgt && down[e.tgt]); });
      evs.forEach(function (e) {
        if (e.t === 'revive') { delete down[e.id]; hp[e.id] = (B.byId(st, e.id) || {}).hp || 1; return; }
        const u = e.tgt && B.byId(st, e.tgt); if (u && hp[u.id] !== undefined && !down[u.id]) move(hp, e, u);
      });
      evs = overTime(evs);
      if (dead) evs = evs.filter(function (e) { return e.t !== 'skill' && e.t !== 'eskill' && e.t !== 'auto'; });
      if (!evs.length) return;
      stealthStep(actor, evs); formStep(actor, evs);
      const loud = !quiet && !dead && (actor === me || actor.side === 'enemy' && evs.some(function (e) { return e.t === 'eskill'; })); /* баннер — действия своего героя и умения врагов */
      fxTurn = evs; applyEvents(actEv && !dead ? [actEv].concat(evs) : evs, { quiet: !loud });
      evs.forEach(function (e) {
        if (e.t === 'death') { down[e.id] = true; hp[e.id] = 0; }
        if ((e.t === 'death' || e.t === 'chanEnd') && toks[e.id]) castBarOff(toks[e.id]);
        if (e.t === 'chan' && e.id === actor.id && !dead) castBarStart(actor, e.skill, now, e.end, true, e.name);
      });
      updateTokens();
    };
    const aim = function (actor, p, secs) {
      if (down[actor.id]) return;
      if (actor !== me && !p.start) { backStep(actor, p.evs, real(secs)); return; }
      const e = p.evs[0]; if (p.start) castBarStart(actor, p.sq, p.at, e.end, false, e.name, actor.foe ? foeActIcon(e) : undefined);
      const off = telegraphOn(actor, { sq: p.sq, evs: p.evs, cast: p.start }, real(secs), actor === me); setTimeout(off, Math.min(real(secs), 600 / speed));
    };
    /* Один ход расчёта: его части — на часы. */
    const plan = function () {
      const sim = {}, fix = {}; units().forEach(function (u) { sim[u.id] = u.hp; });
      const evs = B.step(st); if (!evs.length) return;
      questSyncKills(st).concat(questDungeonSync(st)).forEach(function (t) { addLine('Задание: ' + t, 'info'); });
      barCount(evs); payConsumables(evs);
      const t0 = evs[0].at, ai = evs.findIndex(function (e) { return e.t === 'act'; }), actEv = ai === -1 ? null : evs[ai], actor = B.byId(st, (actEv || evs[0]).id), rest = evs.slice(ai + 1), hero = actor.side === 'hero' && !actor.pet;
      const till = t0 + B.TURN_SEC * (actor.secRate || 1), idle = !actEv || actor.ghost || actor.dummy || rest.some(function (e) { return e.t === 'eskill' && (e.id === 'stun' || e.id === 'root' || e.id === 'wait'); });
      let end = t0; calc = Math.max(calc, t0);
      const at = function (t, fn) { end = Math.max(end, t); put(t, fn); };
      if (idle) {
        const own = evs.filter(function (e) { return e.t !== 'act' && e.t !== 'turn'; });
        own.map(function (e) { return e.at; }).filter(function (t, i, all) { return all.indexOf(t) === i; }).forEach(function (t) { /* события одной секунды — вместе: смертельный тик и смерть */
          at(t, function () { show(actor, null, own.filter(function (e) { return e.at === t; }), true); });
        });
      }
      else {
        const ci = hero ? evs.findIndex(function (e, i) { return i < ai && e.chan && e.src === actor.id; }) : -1, cut = ci === -1 ? ai : ci; /* тики канала с прошлого хода расчёт выдаёт до act */
        const pre = evs.slice(0, cut).filter(function (e) { return e.t !== 'turn'; }); if (pre.length) at(t0, function () { show(actor, null, pre, true); });
        (hero ? heroTurnParts(evs.slice(cut, ai).concat(rest)) : foeTurnParts(rest, actor, till)).forEach(function (p) {
          if (p.start) { at(p.at, function () { aim(actor, p, p.evs[0].end - p.at); }); return; }
          if (!p.act) { at(p.applyAt, function () { show(actor, actEv, p.evs, true); }); return; }
          const s = Math.min(Math.max(p.applyAt, (last[actor.id] || -9) + LIVE.gap), p.applyAt + LIVE.gap), P = lead(); last[actor.id] = s;
          if (!p.held && !p.swing || sneaks(actor)) put(s - P, function () { aim(actor, p, P); });
          at(s, function () { if (p.held && toks[actor.id]) castBarOff(toks[actor.id]); show(actor, actEv, p.evs, false); });
        });
      }
      const c = actor.casting || actor.foe && actor.foe.cast || actor.running, castEnd = actor.casting && !evs.some(function (e) { return e.t === 'cast'; }) ? till + actor.casting.end * (actor.secRate || 1) : 0; /* каст, начатый раньше; его часы — от начала следующего хода */
      if (castEnd) put(t0, function () { const t = toks[actor.id]; if (t && t.bar && !t.bar.chan) t.bar.end = castEnd; }); /* удар задержал каст: полоса отходит назад, как в Classic */
      evs.forEach(function (e) { const u = e.tgt && B.byId(st, e.tgt); if (u && sim[u.id] !== undefined) move(sim, e, u); });
      units().forEach(function (u) { if (sim[u.id] === undefined) hp[u.id] = u.hp; else if (Math.abs(u.hp - sim[u.id]) > 0.01) fix[u.id] = u.hp - sim[u.id]; });
      evs.slice(0, Math.max(0, ai)).forEach(function (e) { if (e.t === 'regroup') put(t0, function () { retreatStep(e.id); }); }); /* враг в страхе убежал */
      if (actor.running) { /* герой бежит (160): враги, от которых он отходит, отстают, под героем — полоса «Отход» */
        const run = evs.find(function (e) { return e.id === 'retreat' && e.secs; });
        if (run) put(t0, function () { if (!down[actor.id]) castBarStart(actor, null, t0, t0 + run.secs, false, run.name, foeActIcon(run)); });
        st.enemies.forEach(function (e) { if (e.leftBy === actor.id && e.hp > 0) { const share = 1 - e.approach / e.run; put(t0, function () { if (!down[e.id]) approachStep(e, share, B.TURN_SEC, true); }); } });
      }
      if (actor.walked && actor.run && !actor.setOff && !(actor.leftBy && (B.byId(st, actor.leftBy) || {}).running)) { /* враг бежит к дальнику: фигурка идёт столько, сколько он бежит */
        const share = 1 - (actor.approach || 0) / actor.run; if (!(actor.approach > 0)) actor.run = 0;
        put(t0, function () { if (!down[actor.id]) approachStep(actor, share, B.TURN_SEC); });
      }
      const fresh = logTake();
      put(end, function () { /* конец хода: брошенный каст, здоровье без своего события, строки расчёта */
        const t = toks[actor.id]; if (t && t.bar && !t.bar.chan && !c) castBarOff(t);
        Object.keys(fix).forEach(function (id) { if (!down[id]) hp[id] = Math.max(0, hp[id] + fix[id]); });
        if (!idle) backAfter(actor, evs);
        if (fresh.length) { fresh.forEach(function (l) { addLine(l.text, l.cls); }); renderLog(); }
      });
    };
    const run = function () {
      if (st !== mySt) return;
      const t = performance.now(); if (!paused) now += Math.min(LIVE.skip, (t - prev) / 1000) * speed; prev = t;
      while (!st.over && calc < now + lead() + LIVE.ahead) plan();
      items.sort(function (a, b) { return a.t - b.t || a.n - b.n; });
      while (items.length && items[0].t <= now) { items.shift().fn(); if (st !== mySt) return; }
      castBarsAt(now);
      if (t - drawn > LIVE.hud) { drawn = t; updateTokens(); renderSkillBar(); renderEnrage(); renderPull(); }
      if (st.over && !items.length && close === null) close = now + LIVE.outro;
      if (close !== null && now >= close) {
        trackBd(Object.keys(sums).map(function (k) { const a = sums[k]; return Object.assign({}, a.e, { amt: a.amt, absorbed: a.absorbed }); })); /* недосчитанные суммы — в итоги боя */
        playing = false; hpView = null; updateTokens(); finish(); return;
      }
      setTimeout(run, LIVE.frame);
    };
    playing = true; run();
  }
