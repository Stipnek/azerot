  function enemyTarget(st, e) {
    refreshAggro(st, e);
    let t = e.aggro ? byId(st, e.aggro) : null;
    if (charmOf(e)) return t;
    if (!t || t.hp <= 0) {
      const a = targetsOf(st);
      t = a[Math.floor(st.rnd() * a.length)];
      if (t) { e.threat[t.id] = (e.threat[t.id] || 0) + 1; e.aggro = t.id; }
    }
    return t;
  }

  function eskill(st, e, id, cd) {
    e.cd[id] = cd;
    const s = e.eskills.find(function (x) { return x.id === id; });
    emit(st, { t: 'eskill', src: e.id, id, name: s ? s.name : id, icon: s ? s.icon : '' });
  }

  /* PLAY-19 (владелец, 27 ноября): механики бега нет, поэтому дистанцию Classic передаём «сближением». Если в отряде только бойцы дальнего боя
     (маг, жрец, чернокнижник, охотник, друид вне облика), враг ближнего боя первый свой ход тратит на подход — как в Classic, где кастер успевал
     2–3 заклинания, пока враг бежал. Замедление или корни от героя во время подхода продлевают его на один ход (один раз). Враги-заклинатели
     (ИИ mystic, hexer) и манекены не подходят. В отряде с бойцом ближнего боя или с питомцем враги сразу заняты им (как танк в Classic). APPROACH.turns для симуляторов. */
  const APPROACH = { turns: 1, secs: 4, /* 30 м до дальника минус 5 м удара — 25 м, бег существа 8 м/с (VMaNGOS: speed_run 1,14286 × 7): 3,1 с, вверх до целого хода */ skipAi: ['mystic', 'hexer', 'dummy', 'tankdummy', 'srcdummy'] };
  /* Owner 2026-11-28 (bug hunt): the imp casts from range, so it does not stop the approach (only melee pets hold enemies);
     Survival hunters fight in melee («Удар»), so they do not count as ranged. */
  const RANGED_PETS = { imp: true };
  function rangedHero(h) {
    if (h.cls === 'hunter') return h.spec !== 'surv';
    if (h.cls === 'mage' || h.cls === 'priest' || h.cls === 'warlock') return true;
    return h.cls === 'druid' && !h.beast;
  }
  /* Шаг 3б (владелец 2026-12-03, «готов попробовать»): модель дистанции без координат. Враг ближнего боя помнит, с кем он вплотную (e.near).
     Бойцы ближнего боя и питомцы подходят к врагу сами; к герою дальнего боя (rangedHero) враг тратит ход на «Сближение» — в начале боя отряда
     из одних дальников (как раньше) и когда агро уходит на дальника, с которым он не вплотную. Первую цель в отряде с бойцом ближнего боя
     или питомцем враг берёт без подхода (как раньше). Рывок воина ставит цель вплотную к воину и отменяет её подход.
     Удар по заклинателю задерживает его следующий каст по правилу Classic (pushback, spendTime в 130: 1,0 с, затем на 0,2 с меньше;
     мгновенные — без задержки, канал — короче); охотник (не Выживание), к которому враг вплотную, — в мёртвой зоне: его урон ×DISTANCE.deadZone. */
  /* Подход в ходах врага; замедление и Досягаемость продлевают его ещё на столько же. */
  function approachTurns() { return APPROACH.turns > 0 ? Math.max(1, Math.round(APPROACH.turns * APPROACH.secs / CLASSIC.TURN_SECONDS)) : 0; }
  const DISTANCE = { deadZone: 0.7 };
  /* Шаг 3в: враг удержан героем — оглушён, в страхе, в корнях или замедлен эффектом героя; такого врага дальник покидает (отход). */
  function heldByHeroes(e) { return e.effects.some(function (f) { return f.kind === 'stun' || ((f.kind === 'root' || f.kind === 'slow') && f.src && String(f.src).charAt(0) === 'h'); }); }
  /* Враг вплотную к заклинателю: near или дошедший первым сближением (near '*', walked — ударит своим ходом). */
  function atCaster(e, h) { return !(e.approach > 0) && (e.near === h.id || (e.near === '*' && e.walked && e.aggro === h.id)); }
  /* Дальник отходит от скованных врагов сразу, во время ГКД (Кольцо льда 226, Гнев деревьев 223). */
  function stepBack(st, h, held) { held.forEach(function (e) { e.near = null; e.walked = false; }); emit(st, { t: 'eskill', src: h.id, id: 'retreat', name: 'Отход', icon: '↩️', ids: held.map(function (e) { return e.id; }) }); log(st, h.name + ' отходит', 'info'); }
  function distanceTurn(st, u) {
    u.pushNow = u.pushback || 0; u.pushback = 0;
    if (!u.pet && rangedHero(u) && !u.effects.some(function (f) { return f.kind === 'root'; })) { /* в корнях (Сеть, Кольцо льда врага Classic) не отойти */
      const held = alive(st.enemies).filter(function (e) { return e.near === u.id && !(e.approach > 0) && !e.boss && e.aggro === u.id && heldByHeroes(e); }); /* владелец 2026-12-05 (Золотозуб): от врага, который ещё идёт к дальнику, отходить не от чего; кайт — только когда агро врага на этом дальнике и только обычного врага: босса не закайтить */
      if (held.length) {
        held.forEach(function (e) { e.near = null; e.walked = false; });
        emit(st, { t: 'eskill', src: u.id, id: 'retreat', name: 'Отход', icon: '↩️', ids: held.map(function (e) { return e.id; }) });
        log(st, u.name + ' отходит', 'info'); /* Э7: бесплатный «Рык» питомца при отходе убран — Рык теперь умение питомца с угрозой ранга Classic (090) */
      }
    }
    u.deadZone = u.cls === 'hunter' && u.spec !== 'surv' && alive(st.enemies).some(function (e) { return e.near === u.id && e.aggro === u.id && !(e.approach > 0); });
  }
  /* Первый ход врага — сближение: отряд из одних дальников и без питомца ближнего боя (с питомцем сближения нет: в Classic враг шёл на
     питомца, у чернокнижника с 10 — Демон Бездны). */
  function approachAtStart(st, e) {
    const party = alive(st.heroes).filter(function (h) { return !h.pet && !h.dummy; });
    const meleePet = (st.pets || []).some(function (p) { return p.hp > 0 && !p.gone && !RANGED_PETS[p.spec]; });
    return APPROACH.turns > 0 && APPROACH.skipAi.indexOf(e.ai) === -1 && party.length > 0 && !meleePet && party.every(rangedHero);
  }
  /* Враг идёт или пойдёт к дальнику h (агро на нём, ещё не вплотную) и замедление продлит его подход на ход (enemyApproach): по правилам
     этого файла — сейчас подходит и ещё не замедлен, первый ход с подходом (approachAtStart) или смена цели на дальника не вплотную. */
  function approachComing(st, e, h) {
    if (e.boss || !rangedHero(h) || !(APPROACH.turns > 0) || APPROACH.skipAi.indexOf(e.ai) !== -1) return false;
    if (e.approach === undefined) return firstTarget(st, e) === h && approachAtStart(st, e);
    if (e.aggro !== h.id) return false;
    if (e.approach > 0) return !e.approachSlowed;
    return e.near !== h.id && e.near !== '*';
  }
  /* Цель первого подхода: агро, а до первого удара в одиночном бою — единственный герой (2026-12-10). */
  function firstTarget(st, e) {
    if (e.aggro) return byId(st, e.aggro);
    const party = alive(st.heroes).filter(function (h) { return !h.pet && !h.dummy; });
    return party.length === 1 ? party[0] : null;
  }
  function enemyApproach(st, e) {
    if (e.foe && e.foe.cast) return false; /* дочитывает каст */
    if (e.foe && foeKeepsRange(st, e)) { /* враг Classic с дальним заклинанием не подходит, пока может его применить (165, решение В13) */
      if (e.approach === undefined) { e.approach = 0; e.near = approachAtStart(st, e) ? null : '*'; }
      return false;
    }
    if (e.approach === undefined) {
      e.near = '*';
      e.approach = approachAtStart(st, e) ? approachTurns() : 0; e.setOff = true;
      const rt = e.approach > 0 ? firstTarget(st, e) : null; /* 2026-12-10: в первый ход у врага ещё нет цели — в одиночном бою цель одна (Досягаемость работала только при смене цели) */
      if (rt && rt.reach && st.rnd() < rt.reach) e.approach += approachTurns();
    }
    if (!(e.approach > 0)) {
      if (!(APPROACH.turns > 0) || APPROACH.skipAi.indexOf(e.ai) !== -1) return false;
      const t = e.aggro ? byId(st, e.aggro) : null;
      if (!t || t.hp <= 0) return false;
      if (e.near === '*' || t.pet || t.side !== 'hero' || !rangedHero(t)) {
        /* Владелец 2026-12-09: враг подошёл к дальнику, потом танк (или питомец) перехватил агро — враг возвращается к центру, к танку.
           Только событие для показа (retreatStep в script-06/150), ход врага и случайные числа не меняются. e.walked — фигурка врага сдвинута
           «Сближением» (approachStep); сбрасывается здесь и при отходе дальника (retreat). Рывок воина тоже ставит near на воина — возврат тот же. */
        if (e.walked) { e.walked = false; emit(st, { t: 'regroup', id: e.id, tgt: t.id }); log(st, e.name + ' возвращается к ' + t.name, 'info'); }
        e.near = t.id; return false;
      }
      if (e.near === t.id) return false;
      e.approach = approachTurns(); e.setOff = true; e.near = t.id; e.approachSlowed = false;
      if (t.reach && st.rnd() < t.reach) { e.approach += approachTurns(); log(st, t.name + ' держится дальше: ' + e.name + ' подходит дольше', 'info'); } /* Досягаемость Света/Тьмы (владелец 2026-12-04) */
    }
    if (!e.boss && e.effects.some(function (f) { return f.kind === 'root' && f.src && String(f.src).charAt(0) === 'h'; })) { /* босса корни героев не держат (владелец 2026-12-05) */
      emit(st, { t: 'eskill', src: e.id, id: 'root', name: 'Скован', icon: '🧊' }); log(st, e.name + ' скован и не может подойти', 'info'); return true;
    }
    e.approach--;
    if (!e.boss && !e.approachSlowed && e.effects.some(function (f) { return (f.kind === 'slow' || f.kind === 'root') && f.src && String(f.src).charAt(0) === 'h'; })) {
      const slow = e.effects.reduce(function (a, f) { return f.kind === 'slow' ? Math.max(a, f.slowPct || 50) : a; }, 0);
      e.approachSlowed = true; e.approach += Math.max(1, Math.round(approachTurns() * (slow ? slow / (100 - slow) : 1))); /* −40% бега — путь дольше в 1 / 0,6 раза */
    }
    e.walked = true;
    if (!e.setOff) return true; /* показ и журнал — в начале подхода */
    e.setOff = false;
    emit(st, { t: 'eskill', src: e.id, id: 'approach', name: 'Сближение', icon: '🏃' });
    log(st, e.name + ' сближается', 'info');
    return true;
  }
  const PLAIN_FOE_SECS = 2;
  function atkSecs(u) { return u.atkSecs || CLASSIC.TURN_SECONDS; } /* за сколько секунд ударов нынешний atk врага */
  function atkSwings(u) { return atkSecs(u) / (u.attackTime || 2); }
  function enemyAct(st, e) {
    const heroes = alive(st.heroes);
    if (!heroes.length) return;
    if (e.foe) { foeTurn(st, e); return; } /* враг Classic (165) */
    /* Враг без данных Classic бьёт раз в PLAIN_FOE_SECS секунд целым ударом: удар каждые 0,5 с вчетверо чаще сбивал бы касты. */
    e.plainWait = (e.plainWait || 0) - CLASSIC.TURN_SECONDS;
    if (e.plainWait > 1e-9) return;
    e.plainWait = PLAIN_FOE_SECS;
    const atk = e.atk; e.atk = atk * PLAIN_FOE_SECS / CLASSIC.TURN_SECONDS; e.atkSecs = PLAIN_FOE_SECS;
    try { plainFoeAct(st, e); } finally { e.atk = atk; delete e.atkSecs; }
  }
  function plainFoeAct(st, e) {
    const ready = function (s) { return !e.cd[s]; };
    if (e.effects.some(function (f) { return f.kind === 'silence'; })) { damage(st, e, enemyTarget(st, e), 1.0); return; }
    switch (e.ai) {
      case 'brute': {
        const t = enemyTarget(st, e);
        if (ready('smash')) { eskill(st, e, 'smash', 3); damage(st, e, t, 1.7); return; }
        damage(st, e, t, 1.0); return;
      }
      case 'alpha': {
        if (!e.flags.enraged && pct(e) <= 0.3) {
          e.flags.enraged = true; e.spd += 20;
          e.effects.push({ kind: 'enrage', name: 'Ярость', icon: '😡' });
          log(st, e.name + ' впадает в ярость: бьёт на 50% сильнее и ходит чаще', 'yell');
          emit(st, { t: 'yell', src: e.id });
        }
        const t = enemyTarget(st, e);
        if (ready('crush')) { eskill(st, e, 'crush', 3); damage(st, e, t, 2.1); return; }
        damage(st, e, t, 1.0); return;
      }
      case 'dummy': return;
      case 'tankdummy': { const tt = enemyTarget(st, e); if (tt) damage(st, e, tt, 1.0); return; }
      case 'srcdummy': {
        const dm = byId(st, e.flags.targetId); if (!dm || dm.hp <= 0) return;
        e.flags.n++; const n = e.flags.n, p = e.flags.pattern;
        if (p === 'pulse') { if (n % 4 === 0) directHit(st, e, dm, dm.maxHp * 0.24); }
        else if (p === 'burst') { directHit(st, e, dm, dm.maxHp * 0.02); if (n % 8 === 0) directHit(st, e, dm, dm.maxHp * 0.5); }
        else directHit(st, e, dm, dm.maxHp * 0.06);
        return;
      }
    }
  }

  /* Ярость боя записана в действиях круга (030). */
  function enrageRule(en) { return en ? Object.assign({}, en, { after: en.after * ROUND_TURNS, every: en.every * ROUND_TURNS }) : en; }
  function enrageIn(st) {
    if (!st.enrage) return null;
    if (st.actions < st.enrage.after) return st.enrage.after - st.actions;
    return st.enrage.every - ((st.actions - st.enrage.after) % st.enrage.every);
  }
  function enrageTick(st) {
    const c = st.enrage; if (!c) return;
    if (st.actions >= c.after && (st.actions - c.after) % c.every === 0) {
      st.enrageStacks++;
      const pct = Math.round(st.enrageStacks * c.step * 100);
      log(st, st.enrageStacks === 1 ? 'Враги в ярости: урон +' + pct + '%' : 'Ярость врагов растёт: урон +' + pct + '%', 'yell');
      emit(st, { t: 'enrage', stacks: st.enrageStacks, pct: pct });
    }
  }

