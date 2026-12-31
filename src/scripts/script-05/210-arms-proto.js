  /* ===== ТЕСТОВЫЙ ПРОТОТИП: дерево талантов Оружия (Classic Era), только под флагом party[i].proto === 'arms'.
     Не включено в обычную игру. Значения ARMS_PROTO, помеченные «предложение», не являются согласованным балансом.
     Дерево и линия — по разбору талантов WoW Classic (Warcraft Tavern, ссылки warcraftdb). Доступность узлов —
     ограничение прототипа (ARMS_PROTO.unavailable), а не правило будущей общей схемы. ===== */
  const ARMS_PROTO = Object.freeze({
    schema: 1,
    specLevel: 15, pointsOffset: 9,
    trainingKit: Object.freeze([['heroicstrike', 2], ['thunder', 5], ['rend', 9]]),
    specKit: Object.freeze([['cleave', 20], ['execute', 24], ['slam', 30]]),
    unavailable: Object.freeze(['impcharge', 'impoverpower', 'axe', 'mace', 'sword', 'polearm', 'imphamstring']),
    /* Владелец, 27 ноября: стоек в игре нет, поэтому «Мастер тактики» адаптирован — бой начинается с запасом ярости (в Classic ярость сохранялась при смене стойки, до 25);
       «Управление гневом» (требует 5/5 «Мастера тактики») даёт ярость в начале каждого своего хода (в Classic 1 ярость раз в 3 с). Числа — предложение. */
    tacticalRage: 5, angerRage: 2,
    ihs: Object.freeze([1, 2, 3]), impThunder: Object.freeze([1, 2, 4]), impRend: Object.freeze([0.15, 0.25, 0.35]),
    deflectionPerRank: 0.01, impalePerRank: 0.10,
    deepWounds: Object.freeze({ ofHit: Object.freeze([0.20, 0.40, 0.60]), secs: 12, tick: 3 }), // Classic 12721: доля среднего удара оружием (12162, 12850, 12868) за 12 с
    twoHandPerRank: 0.01, // предложение: автоатака и удары оружием
    sweeping: Object.freeze({ rage: 30, cd: 5, charges: 5, secs: 20, consumeWithoutSecondTarget: false }), // Classic 12292 (Э4б): 30 ярости, перезарядка 30 с = 5 кругов по 6 с, 5 атак, 20 с (SpellDuration клиента); промах до хука не доходит и заряд не тратит
    saveKey: 'azerot.proto.arms.v1'
  });
  if (Object.prototype.hasOwnProperty.call(SKILLS, 'sweeping')) throw new Error('Inspect existing Sweeping Strikes metadata before applying prototype metadata');
  SKILLS.sweeping = {
    name: 'Размашистые удары', icon: '\u{1F300}',
    cd: ARMS_PROTO.sweeping.cd, rage: ARMS_PROTO.sweeping.rage,
    text: 'Если рядом есть вторая цель, удары оружием задевают и её: следующие ' + ARMS_PROTO.sweeping.charges + ' ударов за ' + ARMS_PROTO.sweeping.secs + ' с.'
  };
  const ARMS_TREE = Object.freeze([
    { id: 'ihs', tier: 1, max: 3, en: 'Improved Heroic Strike', ru: 'Улучшенный удар героя', wdb: 12664 },
    { id: 'deflection', tier: 1, max: 5, en: 'Deflection', ru: 'Отражение', wdb: 16466 },
    { id: 'imprend', tier: 1, max: 3, en: 'Improved Rend', ru: 'Улучшенное кровопускание', wdb: 12659 },
    { id: 'impcharge', tier: 2, max: 2, en: 'Improved Charge', ru: 'Улучшенный рывок', wdb: 12697 },
    { id: 'tactical', tier: 2, max: 5, en: 'Tactical Mastery', ru: 'Мастер тактики', wdb: 12679 },
    { id: 'impthunder', tier: 2, max: 3, en: 'Improved Thunder Clap', ru: 'Улучшенный удар грома', wdb: 12666 },
    { id: 'impoverpower', tier: 3, max: 2, en: 'Improved Overpower', ru: 'Улучшенное превосходство', wdb: 12290 },
    { id: 'anger', tier: 3, max: 1, en: 'Anger Management', ru: 'Управление гневом', wdb: 12296, req: 'tactical' },
    { id: 'deepwounds', tier: 3, max: 3, en: 'Deep Wounds', ru: 'Глубокие раны', wdb: 12867, req: 'imprend' },
    { id: 'twohand', tier: 4, max: 5, en: 'Two-Handed Weapon Specialization', ru: 'Специализация на двуручном оружии', wdb: 12714 },
    { id: 'impale', tier: 4, max: 2, en: 'Impale', ru: 'Пронзание', wdb: 28783, req: 'deepwounds' },
    { id: 'axe', tier: 5, max: 5, en: 'Axe Specialization', ru: 'Специализация на топорах', wdb: 12785 },
    { id: 'sweeping', tier: 5, max: 1, en: 'Sweeping Strikes', ru: 'Размашистые удары', wdb: 12292, active: true },
    { id: 'mace', tier: 5, max: 5, en: 'Mace Specialization', ru: 'Специализация на дробящем оружии', wdb: 12704 },
    { id: 'sword', tier: 5, max: 5, en: 'Sword Specialization', ru: 'Специализация на мечах', wdb: 12815 },
    { id: 'polearm', tier: 6, max: 5, en: 'Polearm Specialization', ru: 'Специализация на древковом оружии', wdb: 12833 },
    { id: 'imphamstring', tier: 6, max: 3, en: 'Improved Hamstring', ru: 'Улучшенное подрезание сухожилий', wdb: 23695 },
    { id: 'mortal', tier: 7, max: 1, en: 'Mortal Strike', ru: 'Смертельный удар', wdb: 12294, req: 'sweeping', active: true }
  ]);
  const ARMS_NODE = {}; ARMS_TREE.forEach(function (n) { ARMS_NODE[n.id] = n; });
  /* Порядок покупки: линия спутника (= билд A) и билд B. Билд на уровне L — первые points(L) шагов. */
  const ARMS_LINE = Object.freeze(['imprend', 'imprend', 'imprend', 'deflection', 'deflection', 'impthunder', 'impthunder', 'impthunder', 'deflection', 'deflection',
    'deepwounds', 'deepwounds', 'deepwounds', 'deflection', 'ihs', 'impale', 'impale', 'twohand', 'twohand', 'twohand', 'sweeping']);
  const ARMS_BUILD_B = Object.freeze(['ihs', 'ihs', 'ihs', 'imprend', 'imprend', 'imprend', 'impthunder', 'impthunder', 'impthunder', 'deflection',
    'deepwounds', 'deepwounds', 'deepwounds', 'deflection', 'deflection', 'impale', 'impale', 'twohand', 'twohand', 'twohand', 'sweeping']);
  function armsPoints(level) { const l = Math.floor(Number(level) || 0); return l < ARMS_PROTO.specLevel ? 0 : l - ARMS_PROTO.pointsOffset; }
  function armsFromOrder(order, level) { const a = {}; order.slice(0, armsPoints(level)).forEach(function (id) { a[id] = (a[id] || 0) + 1; }); return a; }
  function armsLine(level) { return armsFromOrder(ARMS_LINE, level); }
  function armsValidate(alloc, level, opt) {
    opt = opt || {};
    const errors = [], a = alloc && typeof alloc === 'object' ? alloc : {}, perTier = [0, 0, 0, 0, 0, 0, 0, 0];
    let total = 0;
    Object.keys(a).forEach(function (id) {
      const r = a[id], n = ARMS_NODE[id];
      if (!n) { errors.push('Неизвестный узел: ' + id); return; }
      if (!Number.isInteger(r) || r < 0 || r > n.max) { errors.push(n.ru + ': недопустимый ранг ' + r); return; }
      if (r > 0 && !opt.ignoreAvailability && ARMS_PROTO.unavailable.indexOf(id) !== -1) errors.push(n.ru + ': недоступно в прототипе');
      total += r; perTier[n.tier] += r;
    });
    const budget = armsPoints(level);
    if (total > budget) errors.push('Вложено ' + total + ' при бюджете ' + budget);
    for (let t = 2; t <= 7; t++) {
      if (!perTier[t]) continue;
      let below = 0; for (let k = 1; k < t; k++) below += perTier[k];
      if (below < 5 * (t - 1)) errors.push('Ряд ' + t + ' требует ' + 5 * (t - 1) + ' очков в нижних рядах, есть ' + below);
    }
    ARMS_TREE.forEach(function (n) { if (n.req && (a[n.id] || 0) > 0 && (a[n.req] || 0) < ARMS_NODE[n.req].max) errors.push(n.ru + ' требует полного узла «' + ARMS_NODE[n.req].ru + '»'); });
    return { ok: errors.length === 0, errors: errors, spent: total, budget: budget };
  }
  function armsChange(alloc, id, delta, level) {
    const next = Object.assign({}, alloc || {}); next[id] = (next[id] || 0) + delta; if (!next[id]) delete next[id];
    const v = armsValidate(next, level);
    return v.ok ? { ok: true, alloc: next, errors: [] } : { ok: false, alloc: Object.assign({}, alloc || {}), errors: v.errors };
  }
  function armsKit(level, alloc) {
    const k = [], a = alloc || {};
    ARMS_PROTO.trainingKit.forEach(function (x) { if (level >= x[1]) k.push(x[0]); });
    if (level >= ARMS_PROTO.specLevel) ARMS_PROTO.specKit.forEach(function (x) { if (level >= x[1]) k.push(x[0]); });
    if ((a.sweeping || 0) > 0) k.push('sweeping');
    if ((a.mortal || 0) > 0) k.push('mortal');
    return k;
  }
  function protoRank(h, id) { return h && h.tal ? (h.tal[id] || 0) : 0; }
  function protoRageNeed(h, skill) {
    const base = RAGE_COST[skill];
    if (h && h.integratedArms && skill === 'mortal') return api.armsIntegrated.cost(skill, h.tal);
    if (!h || !h.proto || !Number.isFinite(base)) return base;
    if (skill === 'heroicstrike' && protoRank(h, 'ihs')) return Math.max(0, base - ARMS_PROTO.ihs[protoRank(h, 'ihs') - 1]);
    if (skill === 'thunder' && protoRank(h, 'impthunder')) return Math.max(0, base - ARMS_PROTO.impThunder[protoRank(h, 'impthunder') - 1]);
    return base;
  }
  function protoCritMul(src, opt) {
    const base = src.critMul || 1.5;
    if (!src.proto || opt.auto || opt.autoDerived || opt.dot || opt.refl) return base;
    const r = protoRank(src, 'impale');
    return r ? 1 + (base - 1) * (1 + ARMS_PROTO.impalePerRank * r) : base;
  }
  /* Двуручное ли оружие в правой руке (12163…, 16538…): специализации действуют только со своим. */
  function holdsTwoHand(h) { const w = h.classic && h.classic.main; return !!w && w.type === 'twoHand'; }
  function protoWeaponMul(src, opt) { return src.proto && (opt.auto || opt.weapon) && !opt.dot && holdsTwoHand(src) ? 1 + ARMS_PROTO.twoHandPerRank * protoRank(src, 'twohand') : 1; }
  /* Средний удар основной рукой с силой атаки (VMaNGOS SpellEffects.cpp, 12162: середина UNIT_FIELD_MINDAMAGE и MAXDAMAGE). */
  function weaponMean(h) { const x = CLASSIC.weaponHit(h.classic.main, meleeAP(h), false); return (x.min + x.max) / 2 * protoWeaponMul(h, { weapon: true }); }
  function protoAfterHit(st, src, tgt, mult, opt, crit, dealt) {
    if (opt.dot || opt.refl || opt.sweep || opt.noProc || !(opt.auto || opt.weapon)) return;
    if (dealt > 0) weaponSpecAfterHit(st, src, tgt, opt);
    const dw = protoRank(src, 'deepwounds');
    const dwTotal = src.integratedArms ? api.armsIntegrated.bleed(src.level, src.tal).ofHit : (dw ? ARMS_PROTO.deepWounds.ofHit[dw - 1] : 0);
    if (crit && dwTotal > 0 && tgt.hp > 0) {
      addEffect(tgt, { kind: 'dot', bleed: true, mult: dwTotal, flat: weaponMean(src), sec: ARMS_PROTO.deepWounds.secs, dur: ARMS_PROTO.deepWounds.secs, every: ARMS_PROTO.deepWounds.tick, src: src.id, name: 'Глубокие раны', icon: '🩸' });
      emit(st, { t: 'proc', src: src.id, tgt: tgt.id, proc: 'deepwounds', via: opt.auto ? 'auto' : (opt.skill || 'weapon') });
    }
    if (src.sweepCharges > 0 && dealt > 0) {
      const other = alive(st.enemies).find(function (e) { return e !== tgt; });
      if (!other) { if (ARMS_PROTO.sweeping.consumeWithoutSecondTarget) src.sweepCharges--; return; }
      src.sweepCharges--;
      emit(st, { t: 'proc', src: src.id, tgt: other.id, proc: 'sweeping', left: src.sweepCharges });
      damage(st, src, other, mult, { type: 'phys', weapon: true, autoDerived: !!opt.auto, sweep: true, noProc: true });
    }
  }
  /* Специализации на оружии (Classic 1.12, владелец 2026-12-04): действуют только с оружием своего типа (h.weapon).
     Меч: 1% за ранг на лишний удар после попадания оружием (лишний удар сам лишних не даёт). Дробящее: 1/2/3/4/6% оглушить
     на ход (Classic: 3 с). Топор и древковое: +1% крита за ранг (protoSetup). */
  const WEAPON_SPEC = Object.freeze({ critPerRank: 0.01, swordPerRank: 0.01, maceStun: Object.freeze([0.01, 0.02, 0.03, 0.04, 0.06]) });
  function weaponSpecAfterHit(st, src, tgt, opt) {
    if (!src.integratedArms || tgt.hp <= 0 || opt.extraSwing) return;
    const r = protoRank(src, src.weapon);
    if (!r) return;
    if (src.weapon === 'sword' && st.rnd() < WEAPON_SPEC.swordPerRank * r) {
      emit(st, { t: 'proc', src: src.id, tgt: tgt.id, proc: 'swordspec' });
      damage(st, src, tgt, AUTO_MULT * (src.autoMul || 1), { type: 'phys', auto: true, extraSwing: true });
    } else if (src.weapon === 'mace' && !stunImmune(tgt) && st.rnd() < WEAPON_SPEC.maceStun[r - 1]) {
      addEffect(tgt, { kind: 'stun', sec: stunSecs(tgt, 3, 'trigger'), src: src.id, name: 'Специализация на дробящем оружии', icon: '🔨' });
      emit(st, { t: 'proc', src: src.id, tgt: tgt.id, proc: 'macespec' });
    }
  }
  function protoAcc(opts, p) { return opts && opts.experiment && opts.experiment.acc && Number(p.acc) > 0 ? Number(p.acc) : 0; }
  function protoSetup(st, h, p) {
    const lvl = h.level;
    let alloc = p.main ? (p.talents || {}) : (p.integratedArms === true ? api.armsIntegrated.line(lvl) : armsLine(lvl));
    if (!p.main && p.protoNoExtraActive === true && p.integratedArms !== true) {
      alloc = Object.assign({}, alloc);
      ARMS_TREE.forEach(function (node) { if (node.active) delete alloc[node.id]; });
    }
    const v = p.integratedArms === true ? api.armsIntegrated.validate(alloc, lvl) : armsValidate(alloc, lvl);
    if (!v.ok) { st.protoErrors = (st.protoErrors || []).concat(v.errors); alloc = {}; }
    h.proto = 'arms'; h.tal = Object.assign({}, alloc); h.ai = 'warrior_armsproto'; h.pids = []; h.skills = armsKit(lvl, alloc);
    h.parryBase = ARMS_PROTO.deflectionPerRank * (alloc.deflection || 0); h.sweepCharges = 0; h.sweepSec = 0;
    if (alloc.tactical > 0 && h.maxRage) h.rage = Math.min(h.maxRage, (Number(h.rage) || 0) + ARMS_PROTO.tacticalRage * alloc.tactical);
    h.specName = lvl < ARMS_PROTO.specLevel ? 'без специализации (прототип)' : 'Оружие (прототип)';
    if (p.integratedArms === true) {
      h.integratedArms = true; h.skills = api.armsIntegrated.kit(lvl, alloc, !!p.main);
      h.impCharge = alloc.impcharge > 0 ? alloc.impcharge : 0;
      if (h.weapon === 'axe' || h.weapon === 'polearm') h.crit += WEAPON_SPEC.critPerRank * (alloc[h.weapon] || 0); /* Classic: +1% крита за ранг с этим оружием */ /* шаг 3б: «Улучшенный рывок» — +3/+6 ярости к Рывку (WARRIOR_CHARGE), не к началу боя */
      h.specName = lvl < TALENT_CFG.specLevel ? 'без специализации' : 'Оружие';
    }
  }
  function protoSetupAll(st, opts) {
    const exp = opts.experiment || null;
    st.exp = exp;
    opts.party.forEach(function (p, i) {
      const h = st.heroes[i]; if (!h) return;
      if (exp) { h.rbv = Number(p.rb) || 0; h.accv = protoAcc(opts, p); }
      if (p.proto === 'arms' && p.cls === 'warrior') protoSetup(st, h, p);
    });
  }
  function protoPetBonus(st, owner) {
    if (!st.exp || !owner) return 0;
    return (st.exp.petRb ? owner.rbv || 0 : 0) + (st.exp.acc ? owner.accv || 0 : 0);
  }
