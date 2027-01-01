  function step(st) {
    st.events = [];
    if (st.over) return st.events;
    const u = nextActor(st);
    if (!u) return st.events;
    battleTurnAt(st, u); /* секунда боя: начало хода (125) */
    st.heroes.forEach(foeStatSync); /* характеристики −N от умений врагов: здоровье, мана, крит, уклонение, броня (165) */
    u.tm -= TM;
    st.actions++;
    st.current = u.id;
    emit(st, { t: 'turn', id: u.id });
    if (ultRiseWait(st)) return st.events; /* отряд пал, Утер его поднимает (237) */
    enrageTick(st);
    spottedBlows(st); /* замеченные в незаметности (222) */
    spiritsHeal(st, battleSec(st)); /* Дух воздаяния погибшего жреца (225) */
    startTurn(st, u);
    if (u.foe && u.hp > 0) foeTurnBegin(st, u); /* часы врага Classic, конец бегства (165) */
    const clockHero = u.side === 'hero' && !u.pet && !u.dummy;
    chanGap(st, u); /* удары, смерть и оглушение укорачивают и обрывают каналы героев (130) */
    if (clockHero) heroClockStart(st, u); /* часы хода (130) */
    if (u.side === 'hero' && !u.pet) petsTick(st, u);
    if (u.side === 'hero' && !u.pet && !u.dummy) distanceTurn(st, u);
    if (u.side === 'enemy') swingMark(u, u.turnFrac !== undefined ? (1 - u.turnFrac) * CLASSIC.TURN_SECONDS : 0, 0); /* начало хода для показа (130): враг бьёт удар за ударом своими событиями (165) */
    if (u.hp > 0 && !checkEnd(st)) { emit(st, { t: 'act', id: u.id }); if (st.test && u.side === 'hero' && !u.pet && !u.dummy) { u.stats.turns = (u.stats.turns || 0) + 1; if (u.isMain || (u === st.heroes[0] && !st.heroes.some(function (x) { return x.isMain; }))) st.mainTurns++; }
    if (heroCharm(u) && !stunned(u)) heroCharmTurn(st, u); /* подчинён врагом: бьёт своих (165) */ else if (u.side === 'enemy' && (ENEMIES[u.key] || {}).training) { /* учебный манекен стоит: не подходит и не бьёт (владелец 2026-12-26) */ } else if (u.side === 'hero' && !u.dummy && !stunned(u) && waitTurn(st, u)) { /* танк ещё никого не ударил (120) */ } else if (u.pet) { petAct(st, u); if (u.burn) calledBurn(st, u); /* инфернал ульты (237) */ } else if (u.dummy) { emit(st, { t: 'idle', id: u.id }); } else if (u.running) { runTurn(st, u); /* бежит: ни кастов, ни выстрелов (160) */ } else if (u.side === 'hero' && u.mcHold && priestMcHold(st, u)) { /* жрец держит Контроль над разумом (225) */ } else if (u.side === 'hero') { if (!u.casting) { warlockStoneUse(st, u); warlockSpellstoneUse(st, u); /* камни здоровья и чар (229) */ mageGemUse(st, u); /* самоцвет маны (226) */ rogueBreakFree(st, u); /* Улучшенный спринт (224) */ consumableUse(st, u); /* вещь из ячейки (235); не посреди каста */ } ultimateUse(st, u); /* ульта именной легенды (237) */ racialAct(st, u); if (stunned(u)) { emit(st, { t: 'eskill', src: u.id, id: 'stun', name: 'Оглушён', icon: '💫' }); lostLog(st, u, 'оглушён'); } else if (u.role !== 'heal' && !autoOf(u.cls, u.spec).ranged && !casterStaff(u) && u.effects.some(function (f) { return f.kind === 'root' && !f.inMelee; })) { emit(st, { t: 'eskill', src: u.id, id: 'root', name: 'Обездвижен', icon: '🕸️' }); lostLog(st, u, 'обездвижен и не может подойти к врагу'); } else if (spellCaster(u)) { u.lostWhy = null; casterTurn(st, u); } else { u.lostWhy = null; u.swingOn = warriorCharge(st, u) || undefined; heroTurnLoop(st, u); swingsTo(st, u, TURN_SEC - 1e-6); } } else if (!stunned(u) && charmAct(st, u)) { /* враг под Контролем над разумом дерётся за отряд (225) */ } else if (stunned(u)) { const fr = u.effects.some(function (f) { return f.kind === 'stun' && f.fear; }); emit(st, { t: 'eskill', src: u.id, id: 'stun', name: fr ? 'В страхе' : 'Оглушён', icon: fr ? '😱' : '💫' }); lostLog(st, u, fr ? 'в страхе убегает' : 'оглушён'); } else { u.lostWhy = null; if (!enemyApproach(st, u)) enemyAct(st, u); } }
    if (clockHero) heroClockEnd(u);
    effectsEnd(st, u); /* секундные эффекты (120) */
    st.enemies.forEach(function (e) { if (e.lockQ) { emit(st, { t: 'locked', tgt: e.id }); e.lockQ = false; } });
    st.enemies.forEach(function (e) { if (e.immuneQ && e.immuneQ.length) { e.immuneQ.forEach(function (nm) { emit(st, { t: 'immune', tgt: e.id, name: nm }); }); e.immuneQ = []; } }); /* владелец 2026-12-05: контроль на босса не лёг — над ним «Иммунитет» */
    if (u.revengeReady > 0) u.revengeReady--;
    if (u.overpowerReady > 0) u.overpowerReady--;
    if (u.side === 'hero' && u.oomHit) {
      u.oomHit = false;
      if (!u.oom) { u.oom = true; emit(st, { t: 'oom', id: u.id }); log(st, u.name + ': не хватает маны для одного из умений', 'bad'); }
    }
    warlockSoulstones(st); /* камень души: погибший в этом ходу встаёт (229) */
    (st.pets || []).forEach(function (p) { const o = byId(st, p.owner); if (o && o.hp <= 0 && !p.gone && !p.called) { /* позванные ультой остаются (237) */ p.hp = 0; p.gone = true; } });
    st.enemies.forEach(function (e) { if (e.hp > 0) refreshAggro(st, e); });
    checkEnd(st);
    if (!st.over && st.actions >= MAX_ACTIONS) { st.over = true; st.result = 'lose'; log(st, 'Бой затянулся. Отряд отступает', 'bad'); }
    if (st.over) chanEndAll(st); /* канал, начатый до конца боя, не остаётся открытым (130) */
    return st.events;
  }

  function checkEnd(st) {
    if (st.over) return true;
    if (st.test) {
      if (!alive(st.heroes).filter(function (h) { return !h.dummy; }).length) { st.over = true; st.result = 'lose'; log(st, 'Отряд погиб', 'bad'); return true; }
      if (st.test.limit && st.mainTurns >= st.test.limit * ROUND_TURNS) { st.over = true; st.result = 'test'; log(st, 'Проба окончена', 'good'); return true; }
      return false;
    }
    if (!alive(st.enemies).length) { st.over = true; st.result = 'win'; log(st, 'Победа!', 'good'); return true; }
    if (!alive(st.heroes).length && ultRising(st)) return false;
    if (!alive(st.heroes).length) { st.over = true; st.result = 'lose'; log(st, 'Отряд погиб', 'bad'); return true; }
    return false;
  }

