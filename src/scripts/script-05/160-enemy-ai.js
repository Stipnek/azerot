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
     (маг, жрец, чернокнижник, охотник, друид вне облика), враг ближнего боя сначала бежит к ним — как в Classic, где кастер успевал
     2–3 заклинания, пока враг бежал. Живой бой (владелец 2026-12-25): путь в ярдах, e.approach — сколько секунд бега осталось. Замедление от героя
     растягивает остаток (−40% бега — в 1 / 0,6 раза), корни, страх и оглушение его останавливают, Скачок возвращает 20 ярдов. Враги-заклинатели
     (ИИ mystic, hexer) и манекены не подходят. В отряде с бойцом ближнего боя или с питомцем враги сразу заняты им (как танк в Classic). APPROACH.yards 0 (симуляторы) — без подхода. */
  const APPROACH = { yards: 25, /* 30 ярдов дальности заклинаний минус 5 ярдов удара */ range: 30, run: 8, /* ярдов в секунду: VMaNGOS speed_run 1,14286 × 7 */ hero: 7, /* бег игрока, VMaNGOS baseMoveSpeed */ shotGap: 12, /* охотник от замедленного: выйти из мёртвой зоны и успеть выстрелить (замер 2026-12-25: 0, 6 и 12 ярдов) */ blink: 20, /* Скачок 1953 */ skipAi: ['mystic', 'hexer', 'dummy', 'tankdummy', 'srcdummy'] };
  /* Owner 2026-11-28 (bug hunt): the imp casts from range, so it does not stop the approach (only melee pets hold enemies);
     Survival hunters fight in melee («Удар»), so they do not count as ranged. */
  const RANGED_PETS = { imp: true };
  function rangedHero(h) {
    if (h.cls === 'hunter') return h.spec !== 'surv';
    if (h.cls === 'mage' || h.cls === 'priest' || h.cls === 'warlock') return true;
    return h.cls === 'druid' && !h.beast;
  }
  /* Шаг 3б (владелец 2026-12-03, «готов попробовать»): модель дистанции без координат. Враг ближнего боя помнит, с кем он вплотную (e.near).
     Бойцы ближнего боя и питомцы подходят к врагу сами; к герою дальнего боя (rangedHero) враг бежит («Сближение») — в начале боя отряда
     из одних дальников (как раньше) и когда агро уходит на дальника, с которым он не вплотную. Первую цель в отряде с бойцом ближнего боя
     или питомцем враг берёт без подхода (как раньше). Рывок воина ставит цель вплотную к воину и отменяет её подход.
     Удар по заклинателю задерживает его следующий каст по правилу Classic (pushback, spendTime в 130: 1,0 с, затем на 0,2 с меньше;
     мгновенные — без задержки, канал — короче); охотник (не Выживание), к которому враг вплотную, — в мёртвой зоне: его урон ×DISTANCE.deadZone. */
  /* Враг отправляется к дальнику t: секунды бега. Скачок оставил e.gap ярдов; таланты дальности (Досягаемость Света и Тьмы, Предел сил Природы) — +10/20% к 30 ярдам. */
  function setOff(e, t) {
    const yards = e.gap || APPROACH.yards + APPROACH.range * (t && t.reach || 0);
    e.gap = 0; e.approach = e.run = APPROACH.yards > 0 ? yards / APPROACH.run : 0; e.setOff = true;
  }
  /* Доля скорости бега: сильнейшее замедление от героя (Classic: замедления не складываются); босса не замедлить. */
  function runRate(e) { return e.boss ? 1 : 1 - e.effects.reduce(function (a, f) { return f.kind === 'slow' && String(f.src || '').charAt(0) === 'h' ? Math.max(a, f.slowPct || 50) : a; }, 0) / 100; }
  const DISTANCE = { deadZone: 0.7, step: 8, /* ярдов: из-под удара скованного (5 ярдов удара и запас) */ stepSecs: 3 /* корни держат ещё хотя бы столько: шаг окупается */ };
  /* Шаг 3в: враг удержан героем — оглушён, в страхе, в корнях или замедлен эффектом героя; его дальник снова не удерживает, от него отходит. */
  function heldByHeroes(e) { return e.effects.some(function (f) { return f.kind === 'stun' || ((f.kind === 'root' || f.kind === 'slow') && f.src && String(f.src).charAt(0) === 'h'); }); }
  /* Враг вплотную к заклинателю: near или дошедший первым сближением (near '*', walked — ударит своим ходом). */
  function atCaster(e, h) { return !(e.approach > 0) && (e.near === h.id || (e.near === '*' && e.walked && e.aggro === h.id)); }
  /* Отход дальника (владелец 2026-12-25: «герой бежал и не кастовал»): герой бежит APPROACH.hero ярдов в секунду и в это время не колдует и не стреляет;
     глобальная перезарядка идёт (Кольцо льда — и сразу бегом, как в Classic). От врага в корнях, оглушённого или усыплённого — на всю дальность; замедленный
     гонится следом: от него бегает только охотник, на shotGap ярдов (заклинатель за это время теряет больше, чем выигрывает). Не бежит, если рядом враг, который не отстанет: не удержан или босс (владелец 2026-12-05: босса не закайтить),
     и от врага с дальним заклинанием. Начатый каст дочитывает. Один скован, другой свободен (владелец 2026-12-28: «корни друида не отодвигали одного, он в корнях херачил»):
     герой, как игрок в Classic, выходит из-под удара скованного (DISTANCE.step ярдов), свободный идёт за ним и бьёт дальше. */
  function pinned(e) { return e.effects.some(function (f) { return f.kind === 'stun' || f.kind === 'root' && String(f.src || '').charAt(0) === 'h'; }); }
  function fullGap(h) { return APPROACH.yards + APPROACH.range * (h.reach || 0); }
  function runFrom(st, u) {
    if (!(APPROACH.yards > 0) || u.pet || u.dummy || !rangedHero(u) || u.casting || u.chan || stunned(u) || u.effects.some(function (f) { return f.kind === 'root'; })) return []; /* в корнях (Сеть, Кольцо льда врага Classic) не отойти */
    /* начинает бежать, только если есть смысл: враг удержан ещё хотя бы GCD.base секунд и за это время не добежит свободный */
    const need = u.running ? 0 : GCD.base, foes = alive(st.enemies).filter(function (e) { return e.aggro ? e.aggro === u.id : e.walked && firstTarget(st, e) === u; }); /* без агро — первый подход к одинокому герою */
    const lasts = function (f) { return f.sec === undefined || f.sec >= need; }, mine = function (f) { return String(f.src || '').charAt(0) === 'h'; };
    const slower = function (e) {
      if (e.boss) return false;
      return e.effects.some(function (f) { return lasts(f) && (f.kind === 'stun' || f.kind === 'root' && mine(f) || u.cls === 'hunter' && f.kind === 'slow' && mine(f) && (1 - (f.slowPct || 50) / 100) * APPROACH.run < APPROACH.hero); });
    };
    const on = foes.filter(function (e) { return (atCaster(e, u) || e.leftBy === u.id && e.approach > 0) && !e.effects.some(function (f) { return f.fear; }); });
    if (!on.length) return [];
    /* свободный рядом или вот-вот добежит: далеко не уйти, только шаг из-под удара скованного */
    if (on.some(function (e) { return !slower(e); }) || foes.some(function (e) { return on.indexOf(e) === -1 && !slower(e) && (e.approach > 0 ? u.running && u.runStep || e.approach < need * runRate(e) : !e.aggro); })) {
      const step = u.cls === 'hunter' ? [] : on.filter(function (e) {
        return !e.boss && !(e.foe && foeKeepsRange(st, e)) && (e.approach || 0) * APPROACH.run < DISTANCE.step - 1e-9 && e.effects.some(function (f) { return f.kind === 'root' && mine(f) && (u.running || f.sec === undefined || f.sec >= DISTANCE.stepSecs); });
      });
      step.short = true; return step;
    }
    return on.filter(function (e) { return !(e.foe && foeKeepsRange(st, e)) && (e.approach || 0) * APPROACH.run < (pinned(e) ? fullGap(u) : APPROACH.shotGap) - 1e-9; });
  }
  /* Ход бегущего героя (170). secs — сколько он пробежит, для полосы «Отход» на экране (script-06/170). */
  function runTurn(st, u) {
    if (!u.runNew) return; u.runNew = false;
    const secs = Math.max.apply(null, st.enemies.filter(function (e) { return e.leftBy === u.id; }).map(function (e) { return u.runStep ? DISTANCE.step / APPROACH.hero : pinned(e) ? fullGap(u) / APPROACH.hero : APPROACH.shotGap / (APPROACH.hero - runRate(e) * APPROACH.run); }));
    emit(st, { t: 'eskill', src: u.id, id: 'retreat', name: 'Отход', icon: '↩️', secs: Math.ceil(secs / CLASSIC.TURN_SECONDS) * CLASSIC.TURN_SECONDS }); log(st, u.name + ' отходит', 'info');
  }
  function distanceTurn(st, u) {
    u.pushNow = u.pushback || 0; u.pushback = 0;
    if (!u.pet && rangedHero(u)) alive(st.enemies).filter(function (e) { return e.aggro === u.id && !e.boss && atCaster(e, u) && e.effects.some(function (f) { return f.fear; }); }).forEach(function (e) { /* враг в страхе убегает сам: герой стоит и колдует */
      e.near = null; e.walked = false; emit(st, { t: 'regroup', id: e.id, tgt: u.id }); log(st, e.name + ' убегает в страхе', 'info');
    });
    const from = runFrom(st, u);
    u.runNew = from.length > 0 && !u.running;
    if (!from.length && u.running) st.enemies.forEach(function (e) { if (e.leftBy === u.id) e.leftBy = null; });
    u.running = from.length > 0; u.runStep = !!from.short;
    from.forEach(function (e) {
      if (e.leftBy !== u.id) { e.leftBy = u.id; e.near = u.id; e.walked = true; e.setOff = true; }
      e.run = (u.runStep ? DISTANCE.step : fullGap(u)) / APPROACH.run; /* по нему экран сдвигает фигурку: и короткий шаг виден целиком (script-06/170) */
      e.approach = Math.min(e.run, (e.approach || 0) + CLASSIC.TURN_SECONDS * APPROACH.hero / APPROACH.run);
    });
    if (u.running) u.swingAt = Math.max(u.swingAt || 0, CLASSIC.TURN_SECONDS); /* выстрел ждёт, пока герой остановится */
    u.deadZone = u.cls === 'hunter' && u.spec !== 'surv' && alive(st.enemies).some(function (e) { return e.near === u.id && e.aggro === u.id && !(e.approach > 0); });
  }
  /* Первый ход врага — сближение: отряд из одних дальников и без питомца ближнего боя (с питомцем сближения нет: в Classic враг шёл на
     питомца, у чернокнижника с 10 — Демон Бездны). */
  function approachAtStart(st, e) {
    const party = alive(st.heroes).filter(function (h) { return !h.pet && !h.dummy; });
    const meleePet = (st.pets || []).some(function (p) { return p.hp > 0 && !p.gone && !RANGED_PETS[p.spec]; });
    return APPROACH.yards > 0 && APPROACH.skipAi.indexOf(e.ai) === -1 && party.length > 0 && !meleePet && party.every(rangedHero);
  }
  /* Враг идёт или пойдёт к дальнику h (агро на нём, ещё не вплотную) и замедление растянет его подход (enemyApproach): по правилам
     этого файла — сейчас подходит и ещё не замедлен, первый ход с подходом (approachAtStart) или смена цели на дальника не вплотную. */
  function approachComing(st, e, h) {
    if (e.boss || !rangedHero(h) || !(APPROACH.yards > 0) || APPROACH.skipAi.indexOf(e.ai) !== -1) return false;
    if (e.approach === undefined) return firstTarget(st, e) === h && approachAtStart(st, e);
    if (e.aggro !== h.id) return false;
    if (e.approach > 0) return runRate(e) === 1;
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
      if (approachAtStart(st, e)) setOff(e, firstTarget(st, e)); else e.approach = 0;
    }
    if (!(e.approach > 0)) {
      if (!(APPROACH.yards > 0) || APPROACH.skipAi.indexOf(e.ai) !== -1) return false;
      const t = e.aggro ? byId(st, e.aggro) : null;
      if (!t || t.hp <= 0) return false;
      if (e.near === '*' || t.pet || t.side !== 'hero' || !rangedHero(t)) {
        /* Владелец 2026-12-09: враг подошёл к дальнику, потом танк (или питомец) перехватил агро — враг возвращается к центру, к танку.
           Только событие для показа (retreatStep в script-06/150), ход врага и случайные числа не меняются. e.walked — фигурка врага сдвинута
           «Сближением» (approachStep); сбрасывается здесь и при отходе дальника (retreat). Рывок воина тоже ставит near на воина — возврат тот же. */
        if (e.walked && (t.pet || !rangedHero(t))) { e.walked = false; emit(st, { t: 'regroup', id: e.id, tgt: t.id }); log(st, e.name + ' возвращается к ' + t.name, 'info'); }
        e.near = t.id; return false;
      }
      if (e.near === t.id) return false;
      setOff(e, t); e.near = t.id;
    }
    if (!e.boss && e.effects.some(function (f) { return f.kind === 'root' && f.src && String(f.src).charAt(0) === 'h'; })) { /* босса корни героев не держат (владелец 2026-12-05) */
      if (!e.rootTold) { e.rootTold = true; emit(st, { t: 'eskill', src: e.id, id: 'root', name: 'Скован', icon: '🧊' }); log(st, e.name + ' скован и не может подойти', 'info'); } return true; /* один раз за корни */
    }
    e.rootTold = false;
    e.approach = Math.max(0, e.approach - CLASSIC.TURN_SECONDS * runRate(e)); if (e.approach < 1e-9) e.approach = 0;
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

