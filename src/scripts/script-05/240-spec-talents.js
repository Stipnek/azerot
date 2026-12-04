  /* TALENT-03 + TALENT-01 (владелец, 27 ноября): таланты WoW Classic 1.12 по веткам, воин первым.
     Шаг 3б (владелец 2026-12-03, «всё как в классике»): первое очко на 10, дальше 1 за уровень (51 к 60); следующий ряд — после 5 очков в дереве
     (ряд 7 — 30 очков, 40 уровень). Раньше (решение B) ряды были сжаты до 3 очков и таланты открывались на 15. У каждого спека своя раскладка (сохранение героя), действует только дерево текущего спека.
     Умения, которые в Classic давали таланты, открываются только талантом; спутники берут их автоматически по своей линии.
     Эффекты — по Classic; где механики нет (крики, стойки, Перехват, Разоружение, Раскол брони, оглушения героев), узел закрыт.
     Числа с пометкой «адаптация» переводят секунды Classic в ходы автобоя — это предложение, баланс проверяется симуляторами. */
  const TALENT_CFG = Object.freeze({ specLevel: 10, pointsOffset: 9, perTier: 5, classicPerTier: 5 });
  function talentPoints(level) { const l = Math.floor(Number(level) || 0); return l < TALENT_CFG.specLevel ? 0 : Math.max(0, l - TALENT_CFG.pointsOffset); }
  function talentTierLevel(tier) { return Math.max(TALENT_CFG.specLevel, TALENT_CFG.perTier * (tier - 1) + 1 + TALENT_CFG.pointsOffset); }
  function talentValidate(tree, raw, level) {
    const budget = talentPoints(level);
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { ok: false, errors: ['Некорректный формат талантов'], spent: 0, budget: budget };
    const node = {}; tree.forEach(function (n) { node[n.id] = n; });
    const errors = [], perTier = [0, 0, 0, 0, 0, 0, 0, 0];
    let total = 0;
    Object.keys(raw).forEach(function (id) {
      const r = raw[id], n = node[id];
      if (!n) { errors.push('Неизвестный узел: ' + id); return; }
      if (!Number.isInteger(r) || r < 0 || r > n.max) { errors.push(n.ru + ': недопустимый ранг ' + r); return; }
      if (r > 0 && n.unavailable) errors.push(n.ru + ': пока недоступно');
      total += r; perTier[n.tier] += r;
    });
    if (total > budget) errors.push('Вложено ' + total + ' при бюджете ' + budget);
    for (let t = 2; t <= 7; t++) {
      if (!perTier[t]) continue;
      let below = 0; for (let k = 1; k < t; k++) below += perTier[k];
      const need = TALENT_CFG.perTier * (t - 1);
      if (below < need) errors.push('Ряд ' + t + ' требует ' + need + ' очков в нижних рядах, есть ' + below);
    }
    tree.forEach(function (n) { if (n.req && (raw[n.id] || 0) > 0 && (raw[n.req] || 0) < node[n.req].max) errors.push(n.ru + ' требует полного узла «' + node[n.req].ru + '»'); });
    return { ok: errors.length === 0, errors: errors, spent: total, budget: budget };
  }
  function makeTalentRules(def) {
    const TREE = Object.freeze(def.tree.map(function (n) { return Object.freeze(Object.assign({}, n)); }));
    const NODE = {}; TREE.forEach(function (n) { NODE[n.id] = n; });
    TREE.forEach(function (n) { if (n.active && !SKILLS[n.active]) throw new Error('Talent grants unknown skill: ' + n.active); if (n.req && !NODE[n.req]) throw new Error('Unknown talent prerequisite: ' + n.req); });
    const CONFIG = Object.freeze({ perTier: TALENT_CFG.perTier, specLevel: TALENT_CFG.specLevel, unavailable: Object.freeze(TREE.filter(function (n) { return n.unavailable; }).map(function (n) { return n.id; })) });
    function validate(raw, level) { return talentValidate(TREE, raw, level); }
    function change(raw, id, delta, level) {
      const base = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
      if (!NODE[id] || NODE[id].unavailable || [1, -1].indexOf(delta) === -1) return { ok: false, alloc: Object.assign({}, base), errors: ['Узел недоступен'] };
      const next = Object.assign({}, base); next[id] = (next[id] || 0) + delta; if (!next[id]) delete next[id];
      const v = validate(next, level);
      return { ok: v.ok, alloc: v.ok ? next : Object.assign({}, base), errors: v.errors };
    }
    function line(level) { const a = {}; def.line.slice(0, talentPoints(level)).forEach(function (id) { a[id] = (a[id] || 0) + 1; }); return a; }
    function rank(a, id) { const n = NODE[id], r = a && a[id]; return n && Number.isInteger(r) && r >= 1 && r <= n.max ? r : 0; }
    function actives(a) { return TREE.filter(function (n) { return n.active && rank(a, n.id) > 0; }).map(function (n) { return n.active; }); }
    function slots(level, a) {
      return TREE.filter(function (n) { return n.active; }).map(function (n) {
        return Object.freeze({ id: n.active, talent: n.id, name: SKILLS[n.active].name, icon: SKILLS[n.active].icon, description: SKILLS[n.active].text, unlockLevel: talentTierLevel(n.tier), source: 'talent', available: level >= TALENT_CFG.specLevel && rank(a, n.id) > 0 });
      });
    }
    function effect(id) { const n = NODE[id]; return n && !n.unavailable ? n.text : null; }
    for (let l = 1; l <= LEVEL_MAX; l++) { const v = validate(line(l), l); if (!v.ok) throw new Error('Invalid talent line ' + def.key + ' at ' + l + ': ' + v.errors.join('; ')); }
    if (def.line.length < talentPoints(XPC.cap)) throw new Error('Talent line too short: ' + def.key);
    return Object.freeze({ key: def.key, TREE: TREE, CONFIG: CONFIG, LINE: Object.freeze(def.line.slice()), points: talentPoints, tierLevel: talentTierLevel, validate: validate, change: change, line: line, rank: rank, actives: actives, slots: slots, effect: effect, apply: def.apply });
  }
  /* Новые умения из талантов и набора тренера (Classic). */
  const SHIELD_BLOCK = Object.freeze({ chance: 0.75, turns: 2 });
  const pctTxt = function (a) { return a.map(function (x) { return Math.round(x * 1000) / 10; }).join('/') + '%'; };
  const WARRIOR_FURY = makeTalentRules({ key: 'warrior:fury',
    tree: [
      { id: 'boomingvoice', tier: 1, max: 5, ru: 'Зычный голос', en: 'Booming Voice', unavailable: true },
      { id: 'cruelty', tier: 1, max: 5, ru: 'Жестокость', en: 'Cruelty', text: 'Шанс критического удара +1% за ранг (Classic).' },
      { id: 'impdemo', tier: 2, max: 5, ru: 'Улучшенный деморализующий крик', en: 'Improved Demoralizing Shout', unavailable: true },
      { id: 'unbridled', tier: 2, max: 5, ru: 'Необузданный гнев', en: 'Unbridled Wrath', text: 'Удар автоатаки с шансом ' + pctTxt([0.08, 0.16, 0.24, 0.32, 0.40]) + ' даёт ещё 1 ярость (Classic).' },
      { id: 'impcleave', tier: 3, max: 3, ru: 'Улучшенный рассекающий удар', en: 'Improved Cleave', text: 'Урон Рассекающего удара +10/20/30%. Classic: +40/80/120% к бонусу урона Рассекающего удара (адаптация).' },
      { id: 'piercinghowl', tier: 3, max: 1, ru: 'Пронзительный вой', en: 'Piercing Howl', active: 'piercinghowl', text: 'Открывает умение «Пронзительный вой»: все враги медленнее на 20% на 3 хода (Classic: −50% скорости на 6 с; адаптация).' },
      { id: 'bloodcraze', tier: 3, max: 3, ru: 'Кровавое бешенство', en: 'Blood Craze', text: 'После полученного критического удара восстанавливает 1/2/3% максимума ХП за 3 хода (Classic: за 6 с).' },
      { id: 'impbattleshout', tier: 3, max: 5, ru: 'Улучшенный боевой крик', en: 'Improved Battle Shout', unavailable: true },
      { id: 'dualwield', tier: 4, max: 5, ru: 'Специализация на бое двумя оружиями', en: 'Dual Wield Specialization', text: 'Урон второй руки +5% за ранг (Classic); в автобое автоатака двумя мечами сильнее на 2,5% за ранг.' },
      { id: 'impexecute', tier: 4, max: 2, ru: 'Улучшенная казнь', en: 'Improved Execute', text: 'Казнь требует на 2/5 ярости меньше (Classic).' },
      { id: 'enrage', tier: 4, max: 5, ru: 'Исступление', en: 'Enrage', text: 'После полученного критического удара урон +5% за ранг на 3 своих хода (Classic: 12 с или 12 ударов; адаптация).' },
      { id: 'impslam', tier: 5, max: 5, ru: 'Улучшенный мощный удар', en: 'Improved Slam', text: 'Урон Мощного удара +4% за ранг. Classic: время применения −0,1 с за ранг; в автобое времени применения нет (адаптация).' },
      { id: 'deathwish', tier: 5, max: 1, ru: 'Жажда смерти', en: 'Death Wish', active: 'deathwish', text: 'Открывает умение «Жажда смерти»: +20% наносимого и +5% получаемого урона на 3 хода (Classic: +20% урона на 30 с).' },
      { id: 'impintercept', tier: 5, max: 2, ru: 'Улучшенный перехват', en: 'Improved Intercept', unavailable: true },
      { id: 'impberserker', tier: 6, max: 2, ru: 'Улучшенная ярость берсерка', en: 'Improved Berserker Rage', unavailable: true },
      { id: 'flurry', tier: 6, max: 5, ru: 'Шквал', en: 'Flurry', req: 'enrage', text: 'После критического удара скорость атаки +10/15/20/25/30% на 2 своих хода (Classic: на 3 удара).' },
      { id: 'bloodthirst', tier: 7, max: 1, ru: 'Кровожадность', en: 'Bloodthirst', active: 'bloodthirst', req: 'deathwish', text: 'Открывает умение «Кровожадность»: 160% урона цели, следующие 3 удара лечат по 2% максимума ХП.' }
    ],
    /* Шаг 3б: линия спутника под 5 очков на ряд — Жажда смерти на 30, Кровожадность на 40 (как в Classic). */
    line: ['cruelty', 'cruelty', 'cruelty', 'cruelty', 'cruelty', 'unbridled', 'unbridled', 'unbridled', 'unbridled', 'unbridled',
      'piercinghowl', 'bloodcraze', 'bloodcraze', 'bloodcraze', 'impcleave', 'enrage', 'enrage', 'enrage', 'enrage', 'enrage', 'deathwish',
      'impslam', 'impslam', 'impslam', 'impslam', 'flurry', 'flurry', 'flurry', 'flurry', 'flurry', 'bloodthirst',
      'dualwield', 'dualwield', 'dualwield', 'dualwield', 'dualwield', 'impexecute', 'impexecute', 'impslam', 'impcleave', 'impcleave'],
    apply: function (h, T) {
      h.crit += 0.01 * (T.cruelty || 0);
      if (T.unbridled) h.wtRageChance = 0.08 * T.unbridled;
      if (T.dualwield) h.autoMul = (h.autoMul || 1) * (1 + 0.025 * T.dualwield);
      if (T.flurry) { h.flurryAmt = [0.10, 0.15, 0.20, 0.25, 0.30][T.flurry - 1]; if (h.pids.indexOf('flurry') === -1) h.pids.push('flurry'); }
    } });
  const WARRIOR_PROT = makeTalentRules({ key: 'warrior:prot',
    tree: [
      { id: 'shieldspec', tier: 1, max: 5, ru: 'Специализация на щитах', en: 'Shield Specialization', text: 'Шанс блока щитом +1% за ранг; при блоке с шансом 20% за ранг +1 ярость (Classic).' },
      { id: 'anticipation', tier: 1, max: 5, ru: 'Предчувствие', en: 'Anticipation', text: 'Защита +2 за ранг (Classic); в автобое +0,1% к уклонению, парированию и блоку за ранг.' },
      { id: 'impbloodrage', tier: 2, max: 2, ru: 'Улучшенная кровавая ярость', en: 'Improved Bloodrage', text: 'Бой начинается с +2/+5 ярости. Classic: Кровавая ярость даёт на 2/5 ярости больше; отдельной кнопки нет (адаптация).' },
      { id: 'toughness', tier: 2, max: 5, ru: 'Крепость', en: 'Toughness', text: 'Броня +2% за ранг (Classic: броня от предметов).' },
      { id: 'ironwill', tier: 2, max: 5, ru: 'Железная воля', en: 'Iron Will', unavailable: true },
      { id: 'laststand', tier: 3, max: 1, ru: 'Ни шагу назад', en: 'Last Stand', active: 'laststand', req: 'impbloodrage', text: 'Открывает «Ни шагу назад» (срабатывает само): смертельный удар оставляет воину 1 ХП, и до своего следующего хода он бессмертен; раз за бой, в подземелье — раз за заход (переработка; в Classic: +30% к максимуму ХП на 20 с).' },
      { id: 'impshieldblock', tier: 3, max: 3, ru: 'Улучшенный блок щитом', en: 'Improved Shield Block', req: 'shieldspec', text: 'Блок щитом блокирует ещё 1 удар за ранг (Classic: ещё один удар и дольше действует).' },
      { id: 'imprevenge', tier: 3, max: 3, ru: 'Улучшенный реванш', en: 'Improved Revenge', text: 'Реванш с шансом 15/30/45% оглушает цель (не босса): она пропускает следующий ход (Classic: оглушение на 3 с).' },
      { id: 'defiance', tier: 3, max: 5, ru: 'Непокорность', en: 'Defiance', text: 'Угроза +3% за ранг (Classic: в оборонительной стойке; стоек в игре нет).' },
      { id: 'impsunder', tier: 4, max: 3, ru: 'Улучшенный раскол брони', en: 'Improved Sunder Armor', unavailable: true },
      { id: 'impdisarm', tier: 4, max: 3, ru: 'Улучшенное разоружение', en: 'Improved Disarm', unavailable: true },
      { id: 'imptaunt', tier: 4, max: 2, ru: 'Улучшенная провокация', en: 'Improved Taunt', text: 'Перезарядка Провокации −1 ход за ранг (Classic: −1/−2 с из 10; адаптация).' },
      { id: 'impwall', tier: 5, max: 2, ru: 'Улучшенная глухая оборона', en: 'Improved Shield Wall', text: 'Глухая оборона действует на 1/2 хода дольше (Classic: +3/+5 с из 10).' },
      { id: 'concussion', tier: 5, max: 1, ru: 'Оглушающий удар', en: 'Concussion Blow', active: 'concussion', text: 'Открывает умение «Оглушающий удар»: враг (не босс) пропускает следующий ход (Classic: оглушение на 5 с).' },
      { id: 'impshieldbash', tier: 5, max: 2, ru: 'Улучшенный удар щитом', en: 'Improved Shield Bash', unavailable: true },
      { id: 'onehand', tier: 6, max: 5, ru: 'Специализация на одноручном оружии', en: 'One-Handed Weapon Specialization', text: 'Физический урон оружием +2% за ранг (Classic: с одноручным оружием).' },
      { id: 'shieldslam', tier: 7, max: 1, ru: 'Мощный удар щитом', en: 'Shield Slam', active: 'shieldslam', req: 'concussion', text: 'Открывает умение «Мощный удар щитом»: 140% урона цели, очень много угрозы.' }
    ],
    /* Шаг 3б: линия спутника под 5 очков на ряд — Оглушающий удар на 30, Мощный удар щитом на 40 (как в Classic). */
    line: ['shieldspec', 'shieldspec', 'shieldspec', 'shieldspec', 'shieldspec', 'impbloodrage', 'impbloodrage', 'toughness', 'toughness', 'toughness',
      'laststand', 'defiance', 'defiance', 'defiance', 'defiance', 'imptaunt', 'imptaunt', 'defiance', 'impshieldblock', 'impshieldblock', 'concussion',
      'impwall', 'impwall', 'impshieldblock', 'toughness', 'onehand', 'onehand', 'onehand', 'onehand', 'onehand', 'shieldslam',
      'toughness', 'imprevenge', 'imprevenge', 'imprevenge', 'anticipation', 'anticipation', 'anticipation', 'anticipation', 'anticipation'],
    apply: function (h, T) {
      if (T.shieldspec) { h.blockBonus = (h.blockBonus || 0) + 0.01 * T.shieldspec; h.blockRage = 0.2 * T.shieldspec; }
      if (T.anticipation) { const a = 0.001 * T.anticipation; h.blockBonus = (h.blockBonus || 0) + a; h.parryBase = (h.parryBase || 0) + a; h.dodgeBase = (h.dodgeBase || 0) + a; }
      if (T.impbloodrage && h.maxRage) h.rage = Math.min(h.maxRage, (Number(h.rage) || 0) + [2, 5][T.impbloodrage - 1]);
      if (T.toughness) h.armor = Math.min(0.75, h.armor * (1 + 0.02 * T.toughness));
      if (T.defiance) h.threatMult *= 1 + 0.03 * T.defiance;
    } });
  const SPEC_TALENTS = Object.freeze({ 'warrior:fury': WARRIOR_FURY, 'warrior:prot': WARRIOR_PROT });
  function specTalentRank(h, id) { return h && h.wt ? (h.wt[id] || 0) : 0; }
  function specTalentSetup(st, h, p) {
    if (!h || !p || h.neutralTraining || h.dummy || p.proto) return;
    const R = SPEC_TALENTS[h.cls + ':' + h.spec]; if (!R) return;
    let a = p.main === true ? (p.talents || {}) : R.line(h.level);
    const v = R.validate(a, h.level);
    if (!v.ok) { st.talentErrors = (st.talentErrors || []).concat(v.errors); a = {}; }
    const T = {}; R.TREE.forEach(function (n) { const r = R.rank(a, n.id); if (r) T[n.id] = r; });
    h.wt = T; h.talentKey = R.key;
    R.actives(a).forEach(function (id) { if (h.skills.indexOf(id) === -1) h.skills.push(id); });
    if (!h.pids) h.pids = [];
    R.apply(h, T);
  }
  function talentRageNeed(h, skill) {
    const base = RAGE_COST[skill];
    if (skill === 'execute' && specTalentRank(h, 'impexecute')) return Math.max(0, base - [2, 5][specTalentRank(h, 'impexecute') - 1]);
    return base;
  }
  function talentDmgMul(src, opt) {
    let m = 1;
    if (opt.dot || opt.refl) return m;
    const T = src.wt;
    if (T.onehand && (opt.auto || opt.weapon) && (opt.type || src.type || 'phys') === 'phys') m *= 1 + 0.02 * T.onehand;
    if (T.impcleave && opt.skill === 'cleave') m *= 1 + 0.10 * T.impcleave;
    if (T.impslam && opt.skill === 'slam') m *= 1 + 0.04 * T.impslam;
    const en = src.effects && src.effects.find(function (f) { return f.kind === 'wtenrage'; });
    if (en && (opt.auto || opt.weapon)) m *= 1 + en.amt;
    return m;
  }
  function talentCritTaken(st, h) {
    const T = h.wt;
    if (T.enrage) addEffect(h, { kind: 'wtenrage', amt: 0.05 * T.enrage, turns: 3, src: h.id, name: 'Исступление', icon: '😤' });
    if (T.bloodcraze) addEffect(h, { kind: 'hot', amt: Math.max(1, Math.round(h.maxHp * 0.01 * T.bloodcraze / 3)), turns: 3, src: h.id, name: 'Кровавое бешенство', icon: '🩸' });
  }
