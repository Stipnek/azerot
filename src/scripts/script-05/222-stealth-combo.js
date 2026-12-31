  /* Незаметность, энергия, приёмы серии и удары со спины — общее у разбойника (224) и друида-кошки (221). Числа: MaNGOS Zero
     Player::Regenerate (+20 энергии каждые 2 с), промах возвращает 80% энергии (SpellMisc.Attributes_1 0x08000000, клиент 1.15.9). */
  const ENERGY_TICK = Object.freeze({ secs: 2, energy: 20, refund: 0.8 });
  function comboFighter(h) { return isRogue(h) || (!!h && h.beast === 'cat' && h.side === 'hero' && !h.pet && !h.dummy); }
  function heroHidden(h) { return hasEff(h, 'hidden'); }
  function heroHide(h, skill) { addEffect(h, { kind: 'hidden', turns: 999, permanent: true, desc: 'Враги не выбирают его целью, пока он не ударит', src: h.id, name: SKILLS[skill].name, icon: SKILLS[skill].icon }); }
  /* Player::Regenerate (MaNGOS Zero): +20 энергии каждые 2 с; Выброс адреналина (13750) — вдвое. Зовёт cdTick (130) на каждый отрезок хода. */
  function energyTick(h, sec) {
    h.energyT = (h.energyT || 0) + sec;
    while (h.energyT >= ENERGY_TICK.secs - 1e-9) {
      h.energyT -= ENERGY_TICK.secs;
      const ar = h.effects.find(function (f) { return f.kind === 'adrenaline'; });
      h.energy = Math.min(h.maxEnergy, h.energy + ENERGY_TICK.energy * (ar ? 1 + ar.amt : 1));
    }
  }
  /* Секунды до тика, с которым энергии хватит на задуманный удар (cdWait, 130); дальше конца хода — 0. */
  function energyWait(h) {
    if (!(h.wantEnergy > h.energy)) return 0;
    const per = ENERGY_TICK.energy * (hasEff(h, 'adrenaline') ? 2 : 1), n = Math.ceil((h.wantEnergy - h.energy) / per - 1e-9);
    const w = ENERGY_TICK.secs * n - (h.energyT || 0);
    return h.wantEnergy <= h.maxEnergy && w < turnLeft(h) - 1e-9 ? w : 0;
  }
  /* Враг замечает незаметного в начале боя — «Адаптации Classic» (владелец 2026-12-30): разбойника, кошку в облике Крадущегося зверя и эльфа в Слиянии с тенью.
     Шанс зависит от разницы уровней; Мастер маскировки (13958…) и Животный инстинкт (16947…) убирают его по пятой части за ранг. Замеченный теряет
     незаметность, враг идёт на него, а стоящему вплотную сразу достаётся удар — в начале первого хода боя (spottedBlows, 170). */
  const SPOTTED = Object.freeze({ base: 0.15, perLevel: 0.03, min: 0.05, max: 0.35 });
  function stealthSpotted(st) {
    if (st.test) return;
    const foes = alive(st.enemies), by = foes.slice().sort(function (a, b) { return unitLevel(b) - unitLevel(a); })[0]; if (!by) return;
    st.heroes.forEach(function (h) {
      if (h.hp <= 0 || !heroHidden(h)) return;
      const p = Math.min(SPOTTED.max, Math.max(SPOTTED.min, SPOTTED.base + SPOTTED.perLevel * (unitLevel(by) - h.level))) * (1 - 0.2 * specTalentRank(h, isRogue(h) ? 'deception' : 'feralinstinct'));
      if (p < 1e-9 || st.rnd() >= p) return;
      h.effects = h.effects.filter(function (f) { return f.kind !== 'hidden'; });
      (st.spotted || (st.spotted = [])).push({ hero: h.id, foe: by.id });
      addThreat(by, h, TANK_PULL.threat * THREAT_SWITCH.far + 1); refreshAggro(st, by);
    });
  }
  function spottedBlows(st) {
    const list = st.spotted; if (!list) return; delete st.spotted;
    list.forEach(function (s) {
      const h = byId(st, s.hero), e = byId(st, s.foe); if (!h || !e || h.hp <= 0 || e.hp <= 0) return;
      emit(st, { t: 'eskill', src: h.id, id: 'spotted', name: 'Замечен', icon: '👁️' }); log(st, e.name + ' замечает: ' + h.name, 'bad');
      if (e.foe && comboFighter(h) && !stunned(e)) foeBlow(st, e, h, true); /* он подкрался вплотную */
    });
  }
  /* Кто ходит первым (110, после появления врагов): незаметный разбойник или кошка, если враг не видит никого другого или он начнёт с Ошеломления. */
  function hiddenFirst(st) {
    const seen = alive(st.heroes).some(function (h) { return !h.dummy && !heroHidden(h); });
    st.heroes.forEach(function (h) { if (comboFighter(h) && h.hp > 0 && heroHidden(h) && (!seen || (isRogue(h) && rogueSapTarget(st, h)))) h.tm = Math.max(h.tm, TM); });
  }
  /* Начало хода и белые удары хода, начатого в незаметности: step (170) незаметному их не даёт, они бьют после первого удара (from — секунда
     хода, с которой он вышел из незаметности). */
  function comboTurn(h, foes) { if (h.turnStep) return; h.whitesDue = heroHidden(h); foes.forEach(function (e) { e.effects.forEach(function (f) { if (f.src === h.id) delete f.at; }); }); }
  function hiddenWhites() {} /* первый белый удар после незаметности бьёт swingsTo (130) */
  function meleeStun(st, h, e, secs, group, name, icon, extra) {
    const s = stunImmune(e) || !group ? secs : stunSecs(e, secs, group);
    if (!(s > 0)) { (e.immuneQ || (e.immuneQ = [])).push(name); return; }
    addEffect(e, Object.assign({ kind: 'stun', sec: s, at: h.clock || 0, src: h.id, name: name, icon: icon }, extra || {})); emit(st, { t: 'debuff', tgt: e.id });
  }
  function comboAdd(h, tgt, n) { if (h.cpTgt !== tgt.id) { h.cp = 0; h.cpTgt = tgt.id; } h.cp = Math.min(h.maxCp, h.cp + n); }
  function comboOn(h, t) { return t && h.cpTgt === t.id ? h.cp : 0; }
  /* Цель разбойника и кошки: враг с его приёмами серии, пока он жив и его не держат чужим контролем; иначе цель отряда. */
  function comboTarget(st, h) {
    const cur = h.cp > 0 && alive(st.enemies).find(function (e) { return e.id === h.cpTgt; });
    return cur && !foeOutOfReach(h, cur, {}, 'phys') && (!heldOff(cur) || cur.effects.some(function (f) { return f.gouge && f.src === h.id; })) ? cur : focusEnemy(st);
  }
  /* Разбойник и кошка за спиной врага (решение владельца 2026-12-23, то же правило, что у врагов — В10): враг бьёт другого или оглушён. Своё
     оглушение в этом ходу держит свои секунды с места наложения (at), чужое и прежнее — с начала хода. */
  function behindFoe(h, e) {
    if (e.aggro && e.aggro !== h.id) return true;
    return e.effects.some(function (f) { return f.kind === 'stun' && !f.fear && (!effectSecs(f) || (h.clock || 0) < (f.src === h.id && f.at !== undefined ? f.at : 0) + f.sec - 1e-9); });
  }
  /* Показ (06/155): умение или белые удары, которые герой бьёт со спины, несут id врага. На расчёт не влияет. */
  function markBack(h, t, ev, hidden) { if (ev && t && (hidden || behindFoe(h, t))) ev.back = t.id; return ev; }
  /* Удар по цели (o.rank — ранг умения; o.finisher — урон завершающего; o.hit — поля damage): попал ли он. Промах возвращает 80% энергии o.refund
     (у завершающих — 0, приёмы серии остаются), попадание даёт приёмы серии ранга. */
  function comboStrike(st, h, s, x, o) {
    const r = o.rank, n0 = st.events.length, dmg = r.weapon || r.hit !== undefined || o.finisher;
    let ok; markBack(h, x, st.events.slice().reverse().find(function (e) { return e.t === 'skill' && e.src === h.id; }), heroHidden(h));
    if (dmg) { damage(st, h, x, 1, Object.assign({ skill: s, type: 'phys' }, o.hit || {})); const ev = st.events.slice(n0).find(function (e) { return e.t === 'dmg' && e.src === h.id && e.tgt === x.id; }); ok = !!ev && !ev.miss && !ev.dodge && !ev.immune; }
    else { h.effects = h.effects.filter(function (f) { return f.kind !== 'hidden'; }); h.hitting = x.id; ok = st.test || st.rnd() >= missChance(h, x, 'phys', {}); if (!ok) { emit(st, { t: 'dmg', src: h.id, tgt: x.id, amt: 0, absorbed: 0, crit: false, dot: false, auto: false, dodge: true }); log(st, x.name + ' уклоняется от удара', ''); } else addThreat(x, h, 1); }
    if (!ok && o.refund) h.energy = Math.min(h.maxEnergy, h.energy + o.refund * ENERGY_TICK.refund);
    if (ok && r.combo && x.hp > 0) comboAdd(h, x, r.combo);
    return ok;
  }
  /* Враг погиб: приёмы серии на нём пропали (Classic 1.12). */
  function comboKilled(h, tgt) { if (h.cpTgt === tgt.id) { h.cp = 0; h.cpTgt = null; } }
  /* Перезарядки 5–10 мин, потраченные в заходе (carry, 180): в следующем бою подземелья их нет. */
  function longUsedOf(h) { return h.longUsed ? Object.keys(h.longUsed).filter(function (k) { return h.longUsed[k]; }) : []; }
