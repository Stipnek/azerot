  /* Автоатака: базовый удар героя перед умением, вне слотов умений, нажимать не нужно.
     У ближнего боя удар оружием, у дальнего жезлом (ванд) или луком. Числа ориентировочные, баланс потом. */
  const AUTO_MULT = 0.2;
  /* Временная компенсация общего урона после урезания автоатак: атака всех героев ×1,35 (снимется при общем проходе баланса). */
  const ATKMUL = 1.35;
  const AUTO_DEFAULT = { name: 'Удар оружием', icon: '🗡️', type: 'phys' };
  const AUTO = {
    warrior: { name: 'Удар оружием', icon: '🗡️', type: 'phys' },
    paladin: { name: 'Удар оружием', icon: '🔨', type: 'phys' },
    rogue: { name: 'Удар кинжалом', icon: '🔪', type: 'phys' },
    druid: { name: 'Удар посохом', icon: '🪵', type: 'phys' },
    hunter: { name: 'Выстрел из лука', icon: '🏹', type: 'phys', ranged: true },
    mage: { name: 'Удар жезлом', icon: '🪄', type: 'magic', ranged: true },
    priest: { name: 'Удар жезлом', icon: '🪄', type: 'magic', ranged: true },
    warlock: { name: 'Удар жезлом', icon: '🪄', type: 'magic', ranged: true },
  };
  function autoOf(cls, spec) { if (!spec && (cls === 'mage' || cls === 'priest' || cls === 'warlock')) return TRAINING_STAFF; /* PLAY-11: учебный набор (spec null) */ const c = CLASSES[cls], sp = c && c.specs[spec]; return (sp && sp.auto) || AUTO[cls] || AUTO_DEFAULT; }
  /* Bug hunt 2026-11-28, finding 1.1 (PLAY-11, PLAY-19): spell casters whose auto-attack is a melee staff (training mage, priest,
     warlock and druid; Balance and Restoration druids) stay at range. On their turn they cast; the staff swing (melee) happens
     only on a turn with no spell cast, e.g. out of mana. A root then stops only that swing, not the spells; nets target melee heroes. */
  /* Решение 5 (Classic): у мага, жреца и чернокнижника дальняя автоатака — только с жезлом (выстрел перед заклинанием каждый ход, 170);
     без жезла — удар посохом вблизи и только в ход без заклинания (casterTurn). */
  function heroAuto(h) {
    const a = autoOf(h.cls, h.spec);
    if (h.pet || !h.classic || ['mage', 'priest', 'warlock'].indexOf(h.cls) === -1) return a;
    return hasWand(h) ? (a.ranged ? a : AUTO[h.cls]) : TRAINING_STAFF;
  }
  function casterStaff(h) {
    if (!h || h.pet || heroAuto(h).ranged) return false;
    return h.cls === 'mage' || h.cls === 'priest' || h.cls === 'warlock' || (h.cls === 'druid' && h.spec !== 'bear' && h.spec !== 'cat');
  }
  function casterTurn(st, u) {
    const hidden = u.effects.some(function (f) { return f.kind === 'hidden'; });
    let acted = !hidden && u.role === 'heal' && autoAttack(st, u, { healOnly: true }) === true;
    const from = st.events.length;
    heroAct(st, u);
    if (st.events.slice(from).some(function (x) { return x.t === 'skill' && x.src === u.id; })) acted = true;
    if (acted) { u.extraAuto = false; return; }
    if (hidden || u.effects.some(function (f) { return f.kind === 'root'; })) return;
    autoAttack(st, u); if (u.extraAuto) { u.extraAuto = false; autoAttack(st, u); }
  }
  const HEALAUTO = { frac: 0.55, below: 0.7, mana: 3 };
  function autoAttack(st, h, opt) {
    if (h.hp <= 0 || !alive(st.enemies).length) return false;
    if (h.role === 'heal' && (!h.maxMana || h.mana >= HEALAUTO.mana)) {
      const lw = lowestAlly(st);
      if (lw && lw.hp / lw.maxHp < HEALAUTO.below) {
        if (h.maxMana) h.mana -= HEALAUTO.mana;
        emit(st, { t: 'auto', src: h.id, name: h.cls === 'paladin' ? 'Вспышка Света' : 'Малое исцеление', icon: h.cls === 'paladin' ? '✨' : '💧' });
        heal(st, h, lw, h.healPow * HEALAUTO.frac);
        return true;
      }
    }
    if (opt && opt.healOnly) return false;
    if (st.pal && paladinNoAttack(h)) return false; /* под Божественной защитой и Благословением защиты оружием не бьют (Classic) */
    const a = heroAuto(h), tank = h.role === 'tank', n = a.hits || 1, wand = hasWand(h) && a.ranged;
    let t = opt && opt.target && opt.target.hp > 0 ? opt.target : tank ? tankTarget(st, h) : focusEnemy(st);
    emit(st, { t: 'auto', src: h.id, name: a.name, icon: a.icon });
    for (let i = 0; i < n; i++) {
      if (t.hp <= 0) { if (!alive(st.enemies).length) break; t = tank ? tankTarget(st, h) : focusEnemy(st); }
      damage(st, h, t, (wand || classicBlow(h, a.type) ? 1 : AUTO_MULT * (h.autoMul || 1)) / n, { type: a.type, auto: true, wand: wand, threatBonus: tank ? 1.3 : 1 }); /* Classic: белые удары хода (classicHit, 120) */
    }
  }

  function use(st, h, skill) {
    h.castNow = skill; /* владелец 2026-12-10: мгновенные заклинания не сбиваются (CAST_INSTANT, 160) */
    if (skill === 'revenge' && !(h.revengeReady > 0)) return false;
    if (!canPayRage(h, skill)) return false;
    if (!canPayEnergy(h, skill)) return false;
    if (Object.prototype.hasOwnProperty.call(ENERGY_COST, skill)) { h.energy = Math.max(0, h.energy - ENERGY_COST[skill]); h.totalEnergySpent = (h.totalEnergySpent || 0) + ENERGY_COST[skill]; }
    if (Object.prototype.hasOwnProperty.call(RAGE_COST, skill)) {
      const paid = rageCost(h, skill);
      h.rage = Math.max(0, h.rage - paid);
      h.lastRageSpent = paid;
      if (['shieldslam','thunder','bloodthirst','whirlwind','maul','swipe'].indexOf(skill) !== -1) h.lastMainRageSkill = skill;
      h.totalRageSpent = (h.totalRageSpent || 0) + paid;
    }
    if (skill === 'revenge') h.revengeReady = 0;
    h.cd[skill] = SKILLS[skill].cd;
    h.curSkill = skill; /* школа магии удара без явного skill (205-creature-schools.js) */
    if (h.arcConc && st.rnd() < 0.10) { const ks = Object.keys(h.cd).filter(function (k) { return k !== skill && h.cd[k] > 0; }); if (ks.length) { const k = ks[Math.floor(st.rnd() * ks.length)]; h.cd[k] = 0; log(st, h.name + ': «' + SKILLS[k].name + '» снова готово', 'good'); } }
    if (skill !== 'pom') { const pm = h.effects.find(function (f) { return f.kind === 'pom'; }); if (pm) { h.effects = h.effects.filter(function (f) { return f !== pm; }); h.pomNow = true; } }
    const c = h.cls === 'paladin' ? paladinManaCost(h, skill) : priestManaCost(h, skill); /* шаг 4: таланты жреца и паладина меняют цену; у остальных — manaCostOf (ранг Classic) */
    if (c && h.maxMana) h.mana = Math.max(0, h.mana - c);
    priestSpend(h, skill);
    emit(st, { t: 'skill', src: h.id, skill });
    return true;
  }

  /* Не бить без нужды скованного (урон снимет оковы) и подконтрольного жрецу врага (Контроль над разумом), пока есть другие. */
  /* Оковы жреца (урон их снимает, Classic): пока они на враге, герои не бьют по площади — как игроки в Classic (владелец 2026-12-10 «как было в классике»). */
  function shackleUp(st) { return alive(st.enemies).some(function (e) { return e.effects.some(function (f) { return f.brk; }); }); }
  function heldOff(e) { return e.effects.some(function (f) { return f.brk || f.kind === 'mc'; }); }
  function freeFoes(st) { const f = alive(st.enemies), free = f.filter(function (e) { return !heldOff(e); }); return free.length ? free : f; }
  function focusEnemy(st) { const f = freeFoes(st); f.sort(function (a, b) { return a.hp - b.hp; }); return f[0]; }
  function tankTarget(st, h) { const f = freeFoes(st); return f.find(function (e) { return e.aggro !== h.id; }) || focusEnemy(st); }
  function lowestAlly(st) { const a = alive(st.heroes); a.sort(function (x, y) { return pct(x) - pct(y); }); return a[0]; }
  function mostTargeted(st) {
    const counts = {};
    alive(st.enemies).forEach(function (e) { if (e.aggro) counts[e.aggro] = (counts[e.aggro] || 0) + (e.boss ? 3 : 1); });
    let best = null, bestV = 0;
    alive(st.heroes).forEach(function (h) { if ((counts[h.id] || 0) > bestV) { bestV = counts[h.id]; best = h; } });
    return best;
  }

  function doTaunt(st, h, skill, one) {
    const s = SKILLS[skill];
    (one ? [one] : alive(st.enemies)).forEach(function (e) {
      let max = 0;
      Object.keys(e.threat).forEach(function (k) { max = Math.max(max, e.threat[k]); });
      e.threat[h.id] = max * 1.1 + 50;
      e.effects = e.effects.filter(function (f) { return f.kind !== 'taunt'; });
      e.effects.push({ kind: 'taunt', target: h.id, turns: 3, name: s.name + ': ' + h.name, icon: s.icon });
    });
    log(st, h.name + ': «' + s.name + '», все враги переключаются на него', 'skill');
  }

  function aoe(st, h, mult, opt) { alive(st.enemies).forEach(function (e) { damage(st, h, e, mult, opt); }); }
  function dot(st, h, t, skill, mult) { const s = SKILLS[skill]; addEffect(t, { kind: 'dot', mult, turns: 3, src: h.id, name: s.name, icon: s.icon, skill: skill }); }
  /* Раздел 18: лечение по времени с рангом Classic — от числа ранга (amt идёт от силы опорного лечения healBase). */
  function hot(st, h, t, skill, amt, turns) { const s = SKILLS[skill], p = spellPart(h, { skill: skill }, 'o'); if (p && h.healBase) amt = amt * p.ref / h.healBase; addEffect(t, { kind: 'hot', amt, turns: turns || 3, src: h.id, name: s.name, icon: s.icon }); }
  /* Раздел 18: щит заклинания с рангом Classic — от числа ранга (amt идёт от силы опорного лечения). */
  function absorbOf(h, skill, amt) { const p = spellPart(h, { skill: skill }, 'a'); return p && h.healBase ? Math.round(amt * p.ref / h.healBase) : amt; }
  function mitig(h, skill, mult, turns) { const s = SKILLS[skill]; addEffect(h, { kind: 'wall', mult, turns, src: h.id, name: s.name, icon: s.icon }); }

