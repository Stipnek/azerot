  /* Охотник по Classic 1.12 (Э7, владелец 2026-12-17: «набор умений и ранги тренера Classic до 60, таланты, ИИ, длительности в секундах, как у воина»).
     Образец — жрец (225) и паладин (227): умения тренера одинаковы у всех спеков и в учебном наборе (HUNTER_TRAINER, 010), один ИИ на все спеки.
     Числа — ранги Classic (src/generated/classic-spells.json, build_hunter_spells в scripts/build_classic_data.py): выстрелы — удар оружием
     дальнего боя (Удар ящера и Укус мангуста — ближнего) + число ранга (CLASSIC_SPELLS, rankHit в 120), длительности — секунды ранга (поле sec).
     Адаптации к автобою (правило 15 плана, раздел «Адаптации Classic»):
     — Дух (ястреба или обезьяны) и Аура меткого выстрела — весь бой с начала, без маны и хода (перебаф, «а»); у отряда одна аура — сильнейшая;
     — ловушки и Жало виверны в Classic ставят только вне боя: охотник ставит одну ловушку и жалит одного врага «до боя» — в первый свой ход, без
       маны и времени; ловушку задевает первый враг (Замораживающая — враг не из цели отряда, как охотник в Classic ловит второго);
     — перезарядки 5 мин (Быстрая стрельба, Сдерживание) — раз за бой («в»); Подрезать крылья и Шокирующий выстрел замедляют только передвижение:
       охотник отходит от замедленного врага (модель дистанции 160), атаки врага не замедляются (как Подрезать сухожилия у воина, Х20). */
  const HUNTER_CLASSIC = {
    parry: 0.05, parryLevel: 8, /* Парирование (Classic: тренер на 8) */
    hawkPct: 0.30, hawkSecs: 12, /* Улучшенный дух ястреба (19552…): шанс 1% за ранг ускорить стрельбу на 30% на 12 с */
    frenzy: { pct: 0.30, secs: 8 }, /* Бешенство питомца (19621…): +30% скорости атаки на 8 с после крита, шанс 20% за ранг */
    mendLow: 0.5, reviveFoePct: 0.3, feignPct: 0.5, deterPct: 0.5, markHits: 3, arcMana: 0.5, /* Чародейский выстрел — пока маны больше половины: гайды Classic (Icy Veins, 1–60): «only if you are fine on mana» */
    melee: ['raptor', 'mongoose', 'wingclip', 'counterattack', 'disengage'],
    shots: ['arcshot', 'aimed', 'multishot', 'steady', 'scatter', 'serpent', 'wyvern'], /* «Shots and Stings» Эффективности */
    needRanged: ['arcshot', 'aimed', 'multishot', 'steady', 'scatter', 'serpent', 'wyvern', 'volley', 'distract', 'scorpid'] }; /* Classic: «Requires Ranged Weapon» */
  /* Ранг умения охотника на его уровне (null — ещё нет или не умение охотника). */
  function hunterRank(h, skill) { const d = CLASSIC_SPELLS[skill]; return d && d.mode === 'hunter' ? CLASSIC.spellRank(d.ranks, h.level) : null; }
  function hunterNum(h, x) { return CLASSIC.rankAmount(x, h.level); }
  /* Удар умения охотника по рангу (rankHit, 120): «урон оружием плюс N» — удар оружием (нормализованный или со скоростью оружия, поле weapon)
     + N; «N урона» (Подрезать крылья, Укус мангуста, Контратака) — число ранга; Дезориентирующий выстрел — доля удара оружием (множитель вызова). */
  function hunterHit(st, h, opt, tgt) {
    if (opt.auto || !opt.skill || opt.dot) return null;
    const r = hunterRank(h, opt.skill); if (!r) return null;
    const o = r.weapon === 'real' ? Object.assign({}, opt, { real: true }) : opt;
    if (r.bonus) return classicHit(st, h, o, tgt) + hunterNum(h, r.bonus);
    if (r.hit) { const lo = hunterNum(h, r.hit.min), hi = hunterNum(h, r.hit.max); return lo + st.rnd() * (hi - lo); }
    if (r.pct) return classicHit(st, h, o, tgt);
    return null;
  }
  /* Цена с талантами: Эффективность −2% за ранг у выстрелов и укусов; Улучшенное воскрешение питомца −20% за ранг. */
  function hunterManaCost(h, skill) {
    const c = manaCostOf(h, skill); if (!c || !h || h.cls !== 'hunter') return c;
    const T = h.wt || {};
    let m = 1;
    if (T.efficiency && HUNTER_CLASSIC.shots.indexOf(skill) !== -1) m -= 0.02 * T.efficiency;
    if (T.imprevive && skill === 'revivepet') m -= 0.20 * T.imprevive;
    return c * m;
  }
  /* Сила атаки дальнего боя против цели: своя (Classic, Дух ястреба, Аура) + Метка охотника на цели (Улучшенная метка +3% за ранг). */
  function hunterRap(h, tgt) {
    let ap = h.classic.rap - foeStatRAP(h); /* ловкость −N (Проклятие Сталвана, 165) */
    (h.effects || []).forEach(function (f) { if (f.rap && (f.kind === 'aspect' || f.kind === 'trueshot')) ap += f.rap; });
    const mk = tgt && tgt.effects && tgt.effects.find(function (f) { return f.kind === 'hmark'; });
    return ap + (mk ? mk.rap : 0);
  }
  /* Скорость стрельбы: Быстрая стрельба и Скорострельность (Улучшенный дух ястреба) — множители скорости Classic. */
  function hunterHaste(h) { return (h.effects || []).reduce(function (m, f) { return f.kind === 'rhaste' ? m * (1 + f.amt) : m; }, 1); }
  /* Выстрел или удар охотника: оружие дальнего боя, если умение — выстрел или автоатака стреляющего охотника. */
  function hunterShoots(h, opt) { return opt.ranged !== undefined ? opt.ranged : !!(h.classic && h.classic.shoots); }
  /* Множитель урона от талантов охотника (talentDmgMul, 240): Специализация на оружии дальнего боя, Заградительный огонь (Залп, Град стрел),
     Улучшенный укус змеи, Убийство монстров и гуманоидов, Хитрые ловушки. */
  function hunterDmgMul(src, opt, tgt) {
    const T = src.wt || {}, s = opt.skill;
    let m = 1;
    if (T.rangedspec && (opt.auto || s) && hunterShoots(src, opt) && (opt.type || 'phys') === 'phys' && !opt.dot) m *= 1 + 0.01 * T.rangedspec;
    if (T.barrage && (s === 'multishot' || s === 'volley')) m *= 1 + 0.05 * T.barrage;
    if (T.impserpent && s === 'serpent') m *= 1 + 0.02 * T.impserpent;
    if (T.clevertraps && (s === 'immotrap' || s === 'explotrap')) m *= 1 + 0.15 * T.clevertraps;
    const c = creatureOf(tgt);
    if (T.monsterslaying && (c === 'beast' || c === 'giant' || c === 'dragonkin')) m *= 1 + 0.01 * T.monsterslaying;
    if (T.humanoidslaying && c === 'humanoid') m *= 1 + 0.01 * T.humanoidslaying;
    return m;
  }
  /* Шанс крита: Стрельба на поражение — дальний бой +1% за ранг; Беспощадные удары — Удар ящера и Укус мангуста +10% за ранг. */
  function hunterCritBonus(src, opt) {
    const T = src.wt || {};
    let b = 0;
    if (T.lethalshots && hunterShoots(src, opt) && (opt.type || 'phys') === 'phys') b += 0.01 * T.lethalshots;
    if (T.savagestrikes && (opt.skill === 'raptor' || opt.skill === 'mongoose')) b += 0.10 * T.savagestrikes;
    return b;
  }
  /* Множитель крита: Смертоносные выстрелы — бонус крита дальнего боя +6% за ранг; Убийство монстров и гуманоидов — +1% за ранг. */
  function hunterCritMul(src, opt, tgt, base) {
    const T = src.wt || {}, c = creatureOf(tgt);
    let bonus = base - 1;
    if (T.mortalshots && hunterShoots(src, opt) && (opt.type || 'phys') === 'phys') bonus *= 1 + 0.06 * T.mortalshots;
    if ((T.monsterslaying && (c === 'beast' || c === 'giant' || c === 'dragonkin')) || (T.humanoidslaying && c === 'humanoid')) bonus *= 1 + 0.01 * ((c === 'humanoid' ? T.humanoidslaying : T.monsterslaying) || 0);
    return 1 + bonus;
  }
  function hunterPet(st, h) { return (st.pets || []).find(function (p) { return p.owner === h.id && !p.gone && !p.called; }) || null; } /* called — звери ульты (237) */
  /* Начало боя (после питомцев, 110): Дух, Аура меткого выстрела, Парирование, Выживший, Молниеносные рефлексы, таланты на питомца. */
  function hunterClassicSetup(st) {
    st.heroes.forEach(function (h) {
      if (h.cls !== 'hunter' || h.pet || h.dummy) return;
      const T = h.wt || {}, has = function (s) { return h.skills.indexOf(s) !== -1; };
      if (h.level >= HUNTER_CLASSIC.parryLevel) h.parryBase = (h.parryBase || 0) + HUNTER_CLASSIC.parry;
      /* Дух: стреляющий охотник — Дух ястреба (с 10), без дальнего оружия и до 10 — Дух обезьяны. */
      /* Дух дикой природы (владелец 2026-12-17): вместо ястреба, если в бою босс, бьющий природой (по составу боя: враги ещё не созданы); один дух за раз (Classic). */
      const wild = has('wild') && ENCOUNTERS[st.encounter].enemies.some(function (k) { return ENEMIES[k] && ENEMIES[k].boss && ENEMIES[k].school === 'nature'; }) ? hunterRank(h, 'wild') : null;
      if (wild) st.heroes.forEach(function (x) { if (x.pet || x.dummy) return; x.resist = Object.assign({}, x.resist); x.resist.nature = (x.resist.nature || 0) + wild.resist; x.effects.push({ kind: 'aspect', turns: 999, permanent: true, src: h.id, name: SKILLS.wild.name, icon: SKILLS.wild.icon, desc: '+' + wild.resist + ' к сопротивлению силам природы' }); });
      const hawk = !wild && has('hawk') && h.classic.shoots ? hunterRank(h, 'hawk') : null, monkey = !wild && !hawk && has('monkey') ? hunterRank(h, 'monkey') : null;
      if (hawk) h.effects.push({ kind: 'aspect', rap: hawk.rap, turns: 999, permanent: true, src: h.id, name: SKILLS.hawk.name, icon: SKILLS.hawk.icon, desc: '+' + hawk.rap + ' к силе атаки дальнего боя' });
      if (monkey) { const d = (monkey.dodge + (T.impmonkey || 0)) / 100; h.dodgeBase = (h.dodgeBase || 0) + d; h.effects.push({ kind: 'aspect', turns: 999, permanent: true, src: h.id, name: SKILLS.monkey.name, icon: SKILLS.monkey.icon, desc: '+' + Math.round(d * 100) + '% к уклонению' }); }
      const pet = hunterPet(st, h); if (!pet) return;
      if (h.neutralTraining) return;
      if (T.endurance) { pet.maxHp = pet.hp = Math.round(pet.maxHp * (1 + 0.03 * T.endurance)); }
      if (T.thickhide) pet.armorValue = Math.round(pet.armorValue * (1 + 0.10 * T.thickhide));
      if (T.unleashedfury) pet.petDmg = 1 + 0.04 * T.unleashedfury;
      if (T.ferocity) pet.crit += 0.03 * T.ferocity;
      if (T.bestialdisc) pet.focusMul = 1 + 0.10 * T.bestialdisc;
      if (T.frenzy) pet.frenzy = 0.20 * T.frenzy;
      if (T.impeyes) pet.hitBonus = 0.025 * T.impeyes; /* Улучшенный звериный глаз — «Адаптации Classic» (владелец 2026-12-30): меткость питомца */
      if (T.bestialswift) pet.dash = true; /* Звериная стремительность (19596): без задержки на новую цель (petAct, 090) */
    });
    /* Аура меткого выстрела (талант Стрельбы): сила атаки ближнего и дальнего боя отряда; у двух охотников не складывается — сильнейшая. */
    const aura = st.heroes.filter(function (h) { return h.cls === 'hunter' && !h.pet && h.skills.indexOf('trueshot') !== -1; }).map(function (h) { return { h: h, r: hunterRank(h, 'trueshot') }; }).sort(function (a, b) { return b.r.ap - a.r.ap; })[0];
    if (aura) st.heroes.forEach(function (x) { if (x.pet || x.dummy || !x.classic) return; x.effects.push({ kind: 'trueshot', ap: aura.r.ap, rap: aura.r.rap, turns: 999, permanent: true, src: aura.h.id, name: SKILLS.trueshot.name, icon: SKILLS.trueshot.icon, desc: '+' + aura.r.ap + ' к силе атаки' }); });
  }
  /* Ловушка и Жало виверны «до боя» (адаптация): первый ход охотника, без маны и времени. */
  const HUNTER_TRAPS = Object.freeze(['immotrap', 'freezetrap', 'frosttrap', 'explotrap']); /* ловушки тренера по уровню: 16, 20, 28, 34 */
  function hunterOpener(st, h) {
    h.openerDone = true;
    const T = h.wt || {}, foes = alive(st.enemies), t = focusEnemy(st), has = function (s) { return h.skills.indexOf(s) !== -1; };
    if (!foes.length) return;
    const trapHit = 0.05 * (T.trapmastery || 0); /* Мастерство в установке ловушек (19376, 19377) */
    const free = function (e) { return !e.boss && !heldOff(e) && !hasEff(e, 'stun'); };
    const other = foes.filter(function (e) { return e !== t && free(e); }).sort(function (a, b) { return b.atk - a.atk; })[0];
    const mark = function (s, e) { emit(st, { t: 'skill', src: h.id, skill: s }); emit(st, { t: 'debuff', tgt: e.id }); log(st, h.name + ': «' + SKILLS[s].name + '» — ' + e.name, 'skill'); };
    const dur = function (secs) { return secs * (1 + 0.15 * (T.clevertraps || 0)); };
    const entrap = function (e) { if (T.entrapment && e.hp > 0 && st.rnd() < 0.05 * T.entrapment) addEffect(e, { kind: 'root', sec: 5, src: h.id, name: 'Удержание', icon: SKILLS.immotrap.icon }); }; /* Удержание (19184…): 5 с */
    /* Жало виверны: второго врага — в сон; урон будит, проснувшийся получает урон природой ранга. */
    if (has('wyvern') && other) {
      const r = hunterRank(h, 'wyvern');
      if (skillLands(st, h, other, 'phys', 'wyvern')) addEffect(other, { kind: 'stun', sleep: true, brk: true, sec: r.secs, src: h.id, name: SKILLS.wyvern.name, icon: SKILLS.wyvern.icon, wake: { flat: hunterNum(h, r.over), secs: r.overSecs } });
      mark('wyvern', other);
    }
    /* Ловушка до боя (владелец 2026-12-17: выбирает игрок, блок «Ловушка» в «Отряде»; HUNTER_TRAPS). trapPick — выбор игрока ('none' — без
       ловушки); без выбора (симуляторы) — прежний автовыбор: Замораживающая, если есть кого заморозить кроме цели, иначе Взрывная при
       двух врагах, Обжигающая. Ловушка недоступна до своего уровня тренера. */
    const ice = other && !other.effects.some(function (f) { return f.brk; }) ? other : null;
    const pick = h.trapPick === undefined ? (has('freezetrap') && ice && foes.length >= 2 ? 'freezetrap' : has('explotrap') && foes.length >= 2 ? 'explotrap' : has('immotrap') && t ? 'immotrap' : null)
      : HUNTER_TRAPS.indexOf(h.trapPick) !== -1 && has(h.trapPick) ? h.trapPick : null;
    if (pick === 'freezetrap') { /* Замораживающая (1499…): первый подошедший враг — лучше не цель отряда: урон снимает */
      const e = ice || t, r = hunterRank(h, 'freezetrap'); if (!e) return;
      if (skillLands(st, h, e, 'magic', 'freezetrap', trapHit)) addEffect(e, { kind: 'stun', freeze: true, brk: true, sec: dur(r.secs), src: h.id, name: SKILLS.freezetrap.name, icon: SKILLS.freezetrap.icon });
      return mark('freezetrap', e);
    }
    if (pick === 'frosttrap') { /* Ледяная (13809): ледяная корка на 30 с, все враги в ней на 60% медленнее — в автобое подходят на ход позже */
      const r = hunterRank(h, 'frosttrap');
      foes.filter(function (e) { return !e.boss && !heldOff(e) && skillLands(st, h, e, 'magic', 'frosttrap', trapHit); }).forEach(function (e) { addEffect(e, { kind: 'slow', amt: 0, move: true, slowPct: r.slow, sec: dur(r.secs), src: h.id, name: SKILLS.frosttrap.name, icon: SKILLS.frosttrap.icon }); entrap(e); emit(st, { t: 'debuff', tgt: e.id }); });
      emit(st, { t: 'skill', src: h.id, skill: 'frosttrap' });
      return log(st, h.name + ': «' + SKILLS.frosttrap.name + '»', 'skill');
    }
    if (pick === 'explotrap') {
      const r = hunterRank(h, 'explotrap'), lo = hunterNum(h, r.min), hi = hunterNum(h, r.max);
      emit(st, { t: 'skill', src: h.id, skill: 'explotrap' });
      foes.filter(function (e) { return !heldOff(e); }).forEach(function (e) { if (damage(st, h, e, 1, { type: 'magic', skill: 'explotrap', hitBonus: trapHit, flat: lo + st.rnd() * (hi - lo) }) > 0 && e.hp > 0) addEffect(e, { kind: 'dot', flat: hunterNum(h, r.over), mult: 1, sec: r.overSecs, dur: r.overSecs, src: h.id, skill: 'explotrap', name: SKILLS.explotrap.name, icon: SKILLS.explotrap.icon }); entrap(e); }); /* спящего Жалом виверны не задевает */
      return log(st, h.name + ': «' + SKILLS.explotrap.name + '»', 'skill');
    }
    if (pick === 'immotrap' && t) {
      const r = hunterRank(h, 'immotrap');
      if (skillLands(st, h, t, 'magic', 'immotrap', trapHit)) addEffect(t, { kind: 'dot', flat: hunterNum(h, r.over), mult: 1, sec: r.overSecs, dur: r.overSecs, src: h.id, skill: 'immotrap', name: SKILLS.immotrap.name, icon: SKILLS.immotrap.icon });
      entrap(t); mark('immotrap', t);
    }
  }
  /* Жало виверны спадает (урон или время): проснувшийся получает урон природой ранга за overSecs (Classic: «When the target wakes up»). */
  function hunterWake(st, e, f) {
    if (!f.wake || e.hp <= 0) return;
    const h = byId(st, f.src); if (!h) return;
    addEffect(e, { kind: 'dot', flat: f.wake.flat, mult: 1, sec: f.wake.secs, dur: f.wake.secs, src: h.id, skill: 'wyvern', name: SKILLS.wyvern.name, icon: SKILLS.wyvern.icon });
  }
  /* После удара по охотнику: уклонение открывает Укус мангуста, парирование — Контратаку (5 с Classic). */
  function hunterAvoided(h, how) {
    if (h.cls !== 'hunter' || h.pet) return;
    if (how === 'dodge' && h.skills.indexOf('mongoose') !== -1) h.mongooseAt = 5;
    if (how === 'parry' && h.skills.indexOf('counterattack') !== -1) h.counterAt = 5;
  }
  /* Крит выстрела дальнего боя: Улучшенный дух ястреба — с шансом 1% за ранг (Classic: от любого выстрела) ускорить стрельбу. */
  function hunterShotDone(st, h, opt) {
    const T = h.wt || {};
    if (!T.imphawk || !hunterShoots(h, opt) || !h.effects.some(function (f) { return f.kind === 'aspect' && f.rap; })) return;
    if (st.rnd() < 0.01 * T.imphawk) addEffect(h, { kind: 'rhaste', amt: HUNTER_CLASSIC.hawkPct, sec: HUNTER_CLASSIC.hawkSecs, src: h.id, name: 'Скорострельность', icon: SKILLS.hawk.icon });
  }
  /* Воскрешение питомца: каст 10 с (Улучшенное — короче на 3 с за ранг), питомец возвращается с 15% здоровья (+15% за ранг). Эффект — сразу,
     время каста — часы хода (что не уместилось — долг следующего хода, как у любого каста). */
  function hunterRevive(st, h, pet) {
    const T = h.wt || {}, r = hunterRank(h, 'revivepet');
    if (!use(st, h, 'revivepet')) return false;
    pet.hp = Math.max(1, Math.round(pet.maxHp * (r.health + 15 * (T.imprevive || 0)) / 100)); pet.dead = false; pet.effects = []; pet.cd = {};
    st.enemies.forEach(function (e) { if (e.threat) delete e.threat[pet.id]; });
    emit(st, { t: 'revive', id: pet.id }); log(st, h.name + ': «' + SKILLS.revivepet.name + '» — ' + pet.name + ' снова в бою', 'good');
    return true;
  }
  /* Один ИИ охотника. Порядок: «до боя» (ловушка, виверна) → питомец (воскресить, лечить, Устрашение, Звериный гнев) → свои беды (Притвориться
     мёртвым, Сдерживание, Отрыв) → отход от врага вплотную (Подрезать крылья, Дезориентирующий, Шокирующий) → Отпугивание зверя → Быстрая стрельба,
     Метка, Укус змеи → вплотную (Контратака, Укус мангуста, Удар ящера) или выстрелы (Град стрел, Залп, Прицельный, Чародейский). */
  function hunterTurn(st, h) {
    const foes = alive(st.enemies); if (!foes.length) return;
    if (!h.openerDone) hunterOpener(st, h);
    const T = h.wt || {}, t = focusEnemy(st), pet = hunterPet(st, h), petUp = pet && pet.hp > 0;
    const has = function (s) { return h.skills.indexOf(s) !== -1; };
    const sk = function (s) {
      if (!has(s) || h.cd[s] || castElse(h, s) || !weaponReady(h, s)) return false;
      if (!h.classic.ranged && HUNTER_CLASSIC.needRanged.indexOf(s) !== -1) return false; /* Classic: «Requires Ranged Weapon» у выстрелов и укусов */
      const c = hunterManaCost(h, s);
      if (c && h.maxMana && h.mana < c) { h.oomHit = true; return false; }
      return true;
    };
    const R = function (s) { return hunterRank(h, s); };
    const attackers = foes.filter(function (e) { return e.aggro === h.id; });
    const close = attackers.filter(function (e) { return e.near === h.id && !(e.approach > 0); });
    const tank = st.heroes.find(function (x) { return x.role === 'tank' && x.hp > 0 && !x.pet; });
    const shot = function (s, x, mult, opt) { const r = damage(st, h, x, mult === undefined ? 1 : mult, Object.assign({ skill: s, ranged: true }, opt || {})); hunterShotDone(st, h, { ranged: true }); return r; };
    const strike = function (s, x, opt) { return damage(st, h, x, 1, Object.assign({ skill: s, ranged: false }, opt || {})); };
    const move = function (x, s, secs) { if (s !== 'wingclip' && !skillLands(st, h, x, 'phys', s)) return false; addEffect(x, { kind: 'slow', amt: 0, move: true, sec: secs, src: h.id, name: SKILLS[s].name, icon: SKILLS[s].icon }); emit(st, { t: 'debuff', tgt: x.id }); return true; }; /* Шокирующий выстрел урона не несёт — бросок попадания свой; у Подрезать крылья — бросок удара */
    /* Питомец: воскресить (враги ещё крепкие), лечить (ниже половины), Устрашение, Звериный гнев. */
    if (pet && !petUp && sk('revivepet') && foes.some(function (e) { return e.boss || pct(e) > HUNTER_CLASSIC.reviveFoePct; }) && hunterRevive(st, h, pet)) return;
    if (petUp && pct(pet) < HUNTER_CLASSIC.mendLow && sk('mendpet') && !h.chan) {
      const r = R('mendpet'); use(st, h, 'mendpet');
      channel(st, h, 'mendpet', function () {
        if (pet.hp <= 0) return false;
        heal(st, h, pet, r.tick, { hot: true, noCrit: true, fx: SKILLS.mendpet.name });
        if (T.impmendpet && st.rnd() < [0, 0.15, 0.50][T.impmendpet]) { const f = pet.effects.find(function (x) { return String(x.src || '').charAt(0) !== 'h' && String(x.src || '').charAt(0) !== 'p' && (x.kind === 'dot' || x.magic || x.disease); }); if (f) pet.effects = pet.effects.filter(function (x) { return x !== f; }); }
      });
      return;
    }
    if (petUp && sk('intimidation') && t && !stunImmune(t) && !hasEff(t, 'stun')) {
      const r = R('intimidation'); use(st, h, 'intimidation');
      addEffect(t, { kind: 'stun', sec: stunSecs(t, r.stun, 'trigger'), src: pet.id, name: SKILLS.intimidation.name, icon: SKILLS.intimidation.icon });
      addThreat(t, pet, r.threat); refreshAggro(st, t); emit(st, { t: 'debuff', tgt: t.id }); log(st, pet.name + ' устрашает ' + t.name, 'skill'); return;
    }
    if (petUp && sk('bwrath') && foes.some(function (e) { return e.boss || pct(e) > 0.5; })) {
      const r = R('bwrath'); use(st, h, 'bwrath'); pet.effects = pet.effects.filter(function (f) { return ['stun', 'root', 'slow'].indexOf(f.kind) === -1; });
      addEffect(pet, { kind: 'bwrath', amt: r.pct / 100, sec: r.secs, src: h.id, name: SKILLS.bwrath.name, icon: SKILLS.bwrath.icon }); emit(st, { t: 'buff', tgt: pet.id }); return;
    }
    /* Свои беды. Притвориться мёртвым: бьют охотника, здоровья меньше половины и есть кому держать (питомец или отряд). */
    const keeper = petUp || alive(st.heroes).some(function (x) { return x !== h && !x.pet && !x.dummy; });
    if (attackers.length && pct(h) < HUNTER_CLASSIC.feignPct && keeper && sk('feign')) {
      /* Каждый враг может раскусить притворство — бросок сопротивления Classic; Улучшенная симуляция смерти (19286, 19287) −2% за ранг. */
      use(st, h, 'feign'); const seen = foes.filter(function (e) { return !skillLands(st, h, e, 'magic', 'feign', 0.02 * (T.impfeign || 0)); });
      foes.forEach(function (e) { if (seen.indexOf(e) !== -1) return; if (e.threat) e.threat[h.id] = 0; refreshAggro(st, e); });
      emit(st, { t: 'buff', tgt: h.id }); log(st, h.name + ': «' + SKILLS.feign.name + '» — ' + (seen.length ? 'раскусили: ' + seen.map(function (e) { return e.name; }).join(', ') : 'враги теряют его из виду'), 'skill'); return;
    }
    if (attackers.length && pct(h) < HUNTER_CLASSIC.deterPct && sk('deterrence') && !hasEff(h, 'deter')) {
      const r = R('deterrence'); use(st, h, 'deterrence');
      addEffect(h, { kind: 'deter', dodge: r.dodge / 100, parry: r.parry / 100, sec: r.secs, src: h.id, name: SKILLS.deterrence.name, icon: SKILLS.deterrence.icon }); emit(st, { t: 'buff', tgt: h.id }); return;
    }
    /* Отрыв: враг вплотную бьёт охотника, а рядом есть танк или питомец — угроза охотника у него меньше на число ранга. */
    if (close.length && keeper && sk('disengage')) {
      const r = R('disengage'), e = close[0]; use(st, h, 'disengage');
      e.threat[h.id] = Math.max(0, (e.threat[h.id] || 0) + r.threat); refreshAggro(st, e); emit(st, { t: 'eskill', src: h.id, id: 'disengage', name: SKILLS.disengage.name, icon: SKILLS.disengage.icon }); return;
    }
    /* Отход стреляющего охотника от врага вплотную (обычного, не босса): Подрезать крылья (вплотную), Дезориентирующий выстрел, Шокирующий выстрел. */
    /* Шокирующий выстрел по врагу, который идёт к охотнику: замедление растягивает подход (модель дистанции, 160) — как в Classic, где
       охотник встречает бегущего врага выстрелами. */
    const coming = h.classic.shoots ? foes.filter(function (e) { return e.aggro === h.id && (e.near !== h.id || e.approach > 0) && APPROACH.skipAi.indexOf(e.ai) === -1 && !e.boss && !heldByHeroes(e); }).sort(function (a, b) { return b.atk - a.atk; })[0] : null; /* агро на охотнике, а враг не вплотную — следующим ходом он идёт к охотнику (enemyApproach, 160) */
    if (coming && sk('steady')) { const r = R('steady'); use(st, h, 'steady'); if (move(coming, 'steady', r.secs) && T.impconcussive && st.rnd() < 0.04 * T.impconcussive) addEffect(coming, { kind: 'stun', sec: stunSecs(coming, 3, 'trigger'), src: h.id, name: 'Улучшенный контузящий выстрел', icon: SKILLS.steady.icon }); return; }
    const kite = h.classic.shoots ? close.filter(function (e) { return !e.boss && !heldByHeroes(e); }).sort(function (a, b) { return b.atk - a.atk; })[0] : null;
    if (kite) {
      if (sk('wingclip')) { const r = R('wingclip'); use(st, h, 'wingclip'); if (strike('wingclip', kite) > 0 && kite.hp > 0) { move(kite, 'wingclip', r.secs); if (T.impwingclip && st.rnd() < 0.04 * T.impwingclip) addEffect(kite, { kind: 'root', sec: 5, src: h.id, name: 'Улучшенная подрезка крыльев', icon: SKILLS.wingclip.icon }); } return; }
      if (sk('scatter')) { const r = R('scatter'); use(st, h, 'scatter'); if (shot('scatter', kite, r.pct / 100) > 0 && kite.hp > 0) { addEffect(kite, { kind: 'stun', brk: true, sec: r.secs, src: h.id, name: SKILLS.scatter.name, icon: SKILLS.scatter.icon }); emit(st, { t: 'debuff', tgt: kite.id }); } return; }
      if (sk('steady')) { const r = R('steady'); use(st, h, 'steady'); if (move(kite, 'steady', r.secs) && T.impconcussive && st.rnd() < 0.04 * T.impconcussive) addEffect(kite, { kind: 'stun', sec: stunSecs(kite, 3, 'trigger'), src: h.id, name: 'Улучшенный контузящий выстрел', icon: SKILLS.steady.icon }); return; }
    }
    /* Отвлекающий выстрел (владелец 2026-12-17): враг бьёт лекаря или другого не-танка (не охотника, не питомца) — угроза ранга на охотника;
       врага, которого держит танк, не трогает (правило Рыка). Дальше врага забирает Рык питомца. */
    const pulled = h.classic.shoots ? foes.filter(function (e) { const a = e.aggro && byId(st, e.aggro); return a && a !== h && !a.pet && a.role !== 'tank' && a.hp > 0; }).sort(function (a, b) { return b.atk - a.atk; })[0] : null;
    if (pulled && sk('distract')) {
      const r = R('distract'), was = byId(st, pulled.aggro); use(st, h, 'distract'); addThreat(pulled, h, r.threat); refreshAggro(st, pulled);
      emit(st, { t: 'debuff', tgt: pulled.id }); log(st, h.name + ': «' + SKILLS.distract.name + '» — ' + pulled.name + ' отвлекается от ' + was.name, 'skill'); return;
    }
    /* Отпугивание зверя: второй зверь (не цель отряда, не босс, без ДоТов героев — Х28, как Превращение и Сковывание) убегает; урон снимает. */
    const beast = foes.length >= 2 ? foes.filter(function (e) { return e !== t && !e.boss && creatureOf(e) === 'beast' && !heldOff(e) && !hasEff(e, 'stun') && !heroDotted(e); }).sort(function (a, b) { return b.atk - a.atk; })[0] : null;
    if (beast && sk('scarebeast') && !foes.some(function (e) { return e.effects.some(function (f) { return f.src === h.id && f.scare; }); })) {
      const r = R('scarebeast'); use(st, h, 'scarebeast'); if (!skillLands(st, h, beast, 'magic', 'scarebeast')) return;
      addEffect(beast, { kind: 'stun', fear: true, scare: true, brk: true, sec: r.secs, src: h.id, name: SKILLS.scarebeast.name, icon: SKILLS.scarebeast.icon }); emit(st, { t: 'debuff', tgt: beast.id }); return;
    }
    if (!t) return;
    const big = t.boss || foes.length >= 2 || pct(t) > 0.5;
    if (h.classic.shoots && big && sk('rapidfire') && !hasEff(h, 'rhaste')) {
      const r = R('rapidfire'); use(st, h, 'rapidfire');
      addEffect(h, { kind: 'rhaste', amt: r.haste / 100, sec: r.secs, src: h.id, name: SKILLS.rapidfire.name, icon: SKILLS.rapidfire.icon }); emit(st, { t: 'buff', tgt: h.id }); return;
    }
    /* Метка охотника: на цель, которая проживёт ещё несколько выстрелов; одна метка на охотника (Classic). */
    if (sk('huntersmark') && !hasEff(t, 'hmark') && (t.boss || t.hp > h.atkBase * HUNTER_CLASSIC.markHits || foes.length >= 2)) {
      const r = R('huntersmark'); use(st, h, 'huntersmark'); if (!skillLands(st, h, t, 'magic', 'huntersmark')) return;
      foes.forEach(function (e) { e.effects = e.effects.filter(function (f) { return !(f.kind === 'hmark' && f.src === h.id); }); });
      addEffect(t, { kind: 'hmark', rap: Math.round(r.rap * (1 + 0.03 * (T.impmark || 0))), sec: r.secs, src: h.id, name: SKILLS.huntersmark.name, icon: SKILLS.huntersmark.icon }); emit(st, { t: 'debuff', tgt: t.id }); return;
    }
    /* Жало скорпида (3043…): босс, который бьёт вплотную; на остальных Укус змеи даёт больше. Сила −N — это −2N к силе атаки (demoShare, 220); Улучшенное жало скорпида —
       ещё и выносливость, 10/20/30% от этого числа, по 10 здоровья за единицу, раз на врага. Одно жало охотника на враге (Classic). */
    if (sk('scorpid') && t.boss && t.meleeAP > 0 && !enemyCaster(t) && !hasEff(t, 'scorpid') && pct(t) > 0.25) {
      const r = R('scorpid'); use(st, h, 'scorpid'); if (!skillLands(st, h, t, 'phys', 'scorpid')) return;
      t.effects = t.effects.filter(function (f) { return !(f.kind === 'dot' && f.src === h.id && f.skill === 'serpent'); });
      addEffect(t, { kind: 'scorpid', ap: 2 * r.stat, sec: r.secs, src: h.id, name: SKILLS.scorpid.name, icon: SKILLS.scorpid.icon, desc: '−' + 2 * r.stat + ' к силе атаки' }); emit(st, { t: 'debuff', tgt: t.id });
      if (T.impscorpid && !t.staLost) { t.staLost = Math.min(t.hp - 1, Math.round(r.stat * 0.10 * T.impscorpid) * 10); t.maxHp -= t.staLost; t.hp -= t.staLost; }
      return;
    }
    /* Укус змеи: мультидот (dotTarget), не на почти мёртвую цель. */
    let sting = sk('serpent') ? dotTarget(st, h, SKILLS.serpent.name, 3 * ROUND_TURNS) : null;
    if (sting && sting.effects.some(function (f) { return f.kind === 'scorpid' && f.src === h.id; })) sting = null;
    if (sting && pct(sting) > 0.25) {
      const r = R('serpent') || CLASSIC.spellRank(CLASSIC_SPELLS.serpent.ranks, h.level); use(st, h, 'serpent'); if (!skillLands(st, h, sting, 'phys', 'serpent')) return;
      addEffect(sting, { kind: 'dot', mult: 1, sec: r.dur, dur: r.dur, src: h.id, skill: 'serpent', name: SKILLS.serpent.name, icon: SKILLS.serpent.icon }); emit(st, { t: 'debuff', tgt: sting.id }); return;
    }
    /* Вплотную (охотник без дальнего оружия): Контратака, Укус мангуста, Удар ящера; стреляющему в мёртвой зоне — тоже. */
    const inMelee = !h.classic.shoots || close.length > 0, mt = close.indexOf(t) !== -1 || !h.classic.shoots ? t : close[0]; /* вплотную бьёт того, кто рядом */
    if (h.counterAt > 0 && sk('counterattack')) { const r = R('counterattack'), x = close[0] || t; use(st, h, 'counterattack'); h.counterAt = 0; if (strike('counterattack', x) > 0 && x.hp > 0) addEffect(x, { kind: 'root', sec: r.secs, src: h.id, name: SKILLS.counterattack.name, icon: SKILLS.counterattack.icon }); return; }
    if (h.mongooseAt > 0 && sk('mongoose')) { use(st, h, 'mongoose'); h.mongooseAt = 0; strike('mongoose', close[0] || t); return; }
    if (inMelee && sk('raptor')) { use(st, h, 'raptor'); strike('raptor', mt); return; }
    if (inMelee && !h.classic.shoots) {
      if (sk('wingclip') && !t.boss && !t.effects.some(function (f) { return f.move && f.src === h.id; })) { const r = R('wingclip'); use(st, h, 'wingclip'); if (strike('wingclip', t) > 0 && t.hp > 0) move(t, 'wingclip', r.secs); return; }
    }
    /* Выстрелы (оружие дальнего боя есть и у Выживания): Град стрел при трёх врагах, Залп при двух и больше, Прицельный, Чародейский. */
    if (foes.length >= 3 && !shackleUp(st) && sk('volley')) {
      const r = R('volley'); use(st, h, 'volley');
      channel(st, h, 'volley', function () { if (!alive(st.enemies).length) return false; alive(st.enemies).forEach(function (e) { damage(st, h, e, 1, { type: 'magic', skill: 'volley', flat: r.tick, noCrit: true }); }); });
      return;
    }
    if (sk('multishot') && !(foes.length >= 2 && shackleUp(st))) { use(st, h, 'multishot'); [t].concat(foes.filter(function (e) { return e !== t && !heldOff(e); })).slice(0, 3).forEach(function (e) { shot('multishot', e); }); return; }
    if (sk('aimed') && (t.boss || pct(t) > 0.3)) { use(st, h, 'aimed'); shot('aimed', t); return; }
    /* В отряде с Прицельным выстрелом Чародейский не нужен (ротация Classic: автовыстрел, Прицельный, Залп, Укус змеи) — мана идёт на них. */
    if (sk('arcshot') && h.mana > h.maxMana * HUNTER_CLASSIC.arcMana && !(has('aimed') && alive(st.heroes).some(function (x) { return x !== h && !x.pet && !x.dummy; }))) { use(st, h, 'arcshot'); shot('arcshot', t, 1.2, { type: 'magic' }); if (T.imparcane) cdCut(h, 'arcshot', 0.2 * T.imparcane); return; }
  }
  /* Узы духа (талант, Classic): пока питомец жив, он и охотник раз в 10 с восстанавливают 1% здоровья за ранг. Зовёт startTurn (120). */
  function hunterSpiritBond(st, u) {
    const h = u.pet ? byId(st, u.owner) : u; if (!h || h.cls !== 'hunter' || !(h.wt && h.wt.spiritbond)) return;
    const pet = hunterPet(st, h); if (!pet || pet.hp <= 0) return;
    u.bondSec = (u.bondSec || 0) + CLASSIC.TURN_SECONDS; if (u.bondSec < 10) return;
    u.bondSec = 0;
    if (u.hp > 0 && u.hp < u.maxHp) heal(st, h, u, u.maxHp * 0.01 * h.wt.spiritbond, { hot: true, noCrit: true, fx: 'Узы духа' });
  }
