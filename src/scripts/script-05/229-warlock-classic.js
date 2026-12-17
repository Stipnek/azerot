  /* Чернокнижник по Classic 1.12 (Э7, владелец 2026-12-17: «набор умений и ранги тренера Classic до 60, таланты, ИИ, длительности в секундах»).
     Образец — жрец (225) и охотник (228): умения тренера одинаковы у всех спеков и до 10 ур. без спека (WARLOCK_TRAINER, 010), один ИИ на всех.
     Числа — ранги Classic (src/generated/classic-spells.json, SPELL_CHAINS и warlock_numbers в scripts/build_classic_data.py): урон, мана, каст,
     перезарядка, длительность (dur, secs). Таланты — 240 (WARLOCK_AFF/DEMO/DESTRO), их действие — здесь.
     Адаптации к автобою (правило 15 плана, раздел «Адаптации Classic»; решения владельца 2026-12-17):
     — осколков души нет (рутина «а»): Ожог Тьмы и Огонь души стоят только ману и перезарядку Classic; Похищение души — добивание;
     — Шкура демона / Демонический доспех — весь бой с начала, без маны и хода (перебаф «а»);
     — Страх и Вой ужаса держат свои секунды, урон их не снимает — как Устрашающий крик воина (одно правило для страхов, правило 13);
     — проклятие одно на врага от одного чернокнижника (Classic). */
  const WARLOCK_CLASSIC = {
    tapMana: 0.35, tapHp: 0.5, drainHp: 0.5, funnelPet: 0.4, funnelHp: 0.5, coilHp: 0.6, hellfireHp: 0.7, aoe: 3, curseHits: 4,
    /* Ветки школ Classic: таланты «Колдовства» и «Разрушения» действуют на заклинания своей ветки. */
    affliction: ['corruption', 'agony', 'weakness', 'elements', 'cshadow', 'doom', 'drainlife', 'drainsoul', 'siphon', 'deathcoil', 'fear', 'howl', 'lifetap', 'darkpact', 'amplify'],
    destruction: ['shadowbolt', 'immolate', 'searing', 'rainfire', 'hellfire', 'soulfire', 'shadowburn', 'conflag'],
    curses: ['agony', 'weakness', 'elements', 'cshadow', 'doom'],
    curseSchools: { elements: ['fire', 'frost'], cshadow: ['shadow', 'arcane'] } };
  function warlockRank(h, s) { const d = CLASSIC_SPELLS[s]; return d ? CLASSIC.spellRank(d.ranks, h.level) : null; }
  function warlockNum(h, x) { return CLASSIC.rankAmount(x, h.level); }
  function warlockSchool(s) { return WARLOCK_CLASSIC.affliction.indexOf(s) !== -1 ? 'aff' : WARLOCK_CLASSIC.destruction.indexOf(s) !== -1 ? 'destro' : null; }
  /* Цена с талантами: Катаклизм — заклинания Разрушения −1% за ранг. */
  function warlockManaCost(h, skill) {
    const c = manaCostOf(h, skill); if (!c || !h || h.cls !== 'warlock') return c;
    const T = h.wt || {};
    return T.cataclysm && warlockSchool(skill) === 'destro' ? c * (1 - 0.01 * T.cataclysm) : c;
  }
  /* Время чтения с талантами (castSeconds, 130): Улучшенная порча −0,4 с за ранг, Погибель — Стрела Тьмы и Жертвенный огонь −0,1 с, Огонь души
     −0,4 с за ранг; Транс Тьмы (Сумерки) — следующая Стрела Тьмы мгновенно. */
  function warlockCast(h, skill, c) {
    if (!h || h.cls !== 'warlock' || !(c > 0)) return c;
    const T = h.wt || {};
    if (skill === 'corruption' && T.impcorruption) c -= 0.4 * T.impcorruption;
    if ((skill === 'shadowbolt' || skill === 'immolate') && T.bane) c -= 0.1 * T.bane;
    if (skill === 'soulfire' && T.bane) c -= 0.4 * T.bane;
    if (skill === 'shadowbolt' && h.effects && h.effects.some(function (f) { return f.kind === 'trance'; })) c = 0;
    return Math.max(0, c);
  }
  /* Урон от талантов (talentDmgMul, 240): Власть над Тенями (Тьма и похищения), Бушующее пламя (огонь), Улучшенное проклятие агонии,
     Улучшенное похищение жизни, Улучшенный жертвенный огонь (только прямой урон). Связка души — во втором PR. */
  function warlockDmgMul(src, opt) {
    const T = src.wt || {}, s = opt.skill; if (!s || opt.auto || opt.refl) return 1;
    const school = SKILL_SCHOOL[s];
    let m = 1;
    if (T.shadowmastery && school === 'shadow') m *= 1 + 0.02 * T.shadowmastery;
    if (T.emberstorm && school === 'fire') m *= 1 + 0.02 * T.emberstorm;
    if (T.impagony && s === 'agony') m *= 1 + 0.02 * T.impagony;
    if (T.impdrainlife && s === 'drainlife') m *= 1 + 0.02 * T.impdrainlife;
    if (T.impimmolate && s === 'immolate' && !opt.dot) m *= 1 + 0.05 * T.impimmolate;
    return m;
  }
  /* Множитель крита: Разгром — бонус крита заклинаний Разрушения +100% (×2 вместо ×1,5, Classic). */
  function warlockCritMul(src, opt) { return src.cls === 'warlock' && src.wt && src.wt.ruin && warlockSchool(opt.skill) === 'destro' ? 2 / 1.5 : 1; }
  /* Шанс крита от талантов: Разоритель (Разрушение) +1% за ранг, Улучшенная жгучая боль +2% за ранг. */
  function warlockCritBonus(h, s) {
    const T = h.wt || {};
    return (T.devastation && warlockSchool(s) === 'destro' ? 0.01 * T.devastation : 0) + (T.impsearing && s === 'searing' ? 0.02 * T.impsearing : 0);
  }
  /* Получаемый урон врага от проклятий отряда: Проклятие стихий и Тьмы (+% урона своих школ), Улучшенная стрела Тьмы (+4% Тьмы за ранг,
     4 прямых удара Тьмой, 12 с). Любой герой отряда — как в Classic, где проклятие работает на всю группу. */
  function warlockTakenMul(src, tgt, opt, type) {
    if (type !== 'magic' || !tgt.effects || !tgt.effects.length || src.side === tgt.side) return 1;
    const school = schoolOf(src, opt);
    let m = 1;
    tgt.effects.forEach(function (f) { if (f.kind === 'cschool' && f.schools.indexOf(school) !== -1) m *= 1 + f.pct / 100; });
    if (school === 'shadow' && !opt.dot) {
      const isb = tgt.effects.find(function (f) { return f.kind === 'isb'; });
      if (isb) { m *= 1 + isb.amt; if (--isb.charges <= 0) tgt.effects = tgt.effects.filter(function (f) { return f !== isb; }); }
    }
    return m;
  }
  /* Проклятие слабости на враге: каждый удар врага слабее на число ранга (удар за ход — 6 с / время атаки существа). */
  function warlockWeakened(src, amt, opt) {
    if (opt.dot || opt.refl || !src.effects) return amt;
    const w = src.effects.find(function (f) { return f.kind === 'cweak'; }); if (!w) return amt;
    const blows = CLASSIC.TURN_SECONDS / (src.attackTime || 2) * (src.turnFrac !== undefined ? src.turnFrac : 1);
    return Math.max(0, amt - w.flat * blows);
  }
  /* Снижение сопротивления от проклятий стихий и Тьмы (resistOf, 205). */
  function warlockResistCut(u, school) { return (u.effects || []).reduce(function (a, f) { return f.kind === 'cschool' && f.schools.indexOf(school) !== -1 ? a + f.resist : a; }, 0); }
  /* Тик эффекта на враге (120): Проклятие агонии — урон растёт (MaNGOS Zero Aura::PeriodicTick: тики 1–4 — половина, 9–12 — полтора среднего);
     Проклятие рока — весь урон в конце; Порча и Похищение жизни с Сумерками — шанс Транса Тьмы. */
  function warlockAgonyShare(f) {
    const w = function (x) { return x <= 8 ? 0.5 * x : x <= 16 ? 4 + (x - 8) : 12 + 1.5 * (x - 16); }; /* доля урона к x секундам, всего 24 */
    const a = Math.max(0, f.dur - f.sec), b = Math.min(f.dur, a + f.cover * CLASSIC.TURN_SECONDS);
    return (w(b * 24 / f.dur) - w(a * 24 / f.dur)) / 24;
  }
  function warlockTick(st, src, u, f) {
    if (f.doom) { if (f.sec <= f.cover * CLASSIC.TURN_SECONDS + 1e-9) damage(st, src, u, 1, { type: 'magic', skill: 'doom', fx: f.name }); return true; }
    if (f.skill === 'corruption' && src.wt && src.wt.nightfall) warlockNightfall(st, src);
    return false;
  }
  function warlockNightfall(st, h) {
    if (st.rnd() < 0.02 * h.wt.nightfall) addEffect(h, { kind: 'trance', sec: 10, src: h.id, name: 'Транс Тьмы', icon: SKILLS.shadowbolt.icon }); /* 17941: 10 с */
  }
  /* Вкладка героя (permanentEffects, 100): Шкура демона с 1 ур., Демонический доспех с 20 — на весь бой, числа ранга уровня героя. */
  function warlockPermanent(level) {
    const lv = Number.isInteger(level) ? level : 1;
    return ['demonskin', 'demonarmor'].map(function (id) {
      const at = (WARLOCK_TRAINER.find(function (x) { return x[0] === id; }) || [id, 1])[1], h = { level: Math.max(lv, at) }, r = warlockRank(h, id);
      const armor = r ? warlockNum(h, r.armor) : 0, regen = r ? warlockNum(h, r.regen) : 0;
      return { id: id, kind: 'armor', name: SKILLS[id].name, icon: SKILLS[id].icon, level: at, desc: '+' + armor + ' к броне, ' + regen + ' здоровья раз в 5 с на весь бой.' };
    });
  }
  function warlockPet(st, h) { return (st.pets || []).find(function (p) { return p.owner === h.id && !p.gone; }) || null; }
  /* Начало боя (после питомцев, 110): Шкура демона / Демонический доспех, Демоническое облачение, таланты на демона, Мастер-демонолог. */
  function warlockClassicSetup(st) {
    st.heroes.forEach(function (h) {
      if (h.cls !== 'warlock' || h.pet || h.dummy) return;
      const T = h.wt || {}, id = h.skills.indexOf('demonarmor') !== -1 ? 'demonarmor' : h.skills.indexOf('demonskin') !== -1 ? 'demonskin' : null;
      if (T.demonicembrace && h.classic) { const add = Math.round(h.classic.stats.sta * 0.03 * T.demonicembrace) * 10; h.maxHp += add; h.hp += add; if (h.spiritMana) h.spiritMana *= 1 - 0.01 * T.demonicembrace; } /* выносливость ×10 здоровья (Classic) */
      if (id) {
        const r = warlockRank(h, id), armor = warlockNum(h, r.armor), regen = warlockNum(h, r.regen);
        h.armorValue = (h.armorValue || 0) + armor;
        if (r.shadowRes) { h.resist = Object.assign({}, h.resist); h.resist.shadow = (h.resist.shadow || 0) + warlockNum(h, r.shadowRes); }
        h.effects.push({ kind: 'hot', amt: regen * CLASSIC.TURN_SECONDS / 5, turns: 999, permanent: true, src: h.id, name: SKILLS[id].name, icon: SKILLS[id].icon, desc: '+' + armor + ' к броне, ' + regen + ' здоровья раз в 5 с' });
      }
      const p = warlockPet(st, h); if (!p || h.neutralTraining) return;
      if (T.felstamina) p.maxHp = p.hp = Math.round(p.maxHp * (1 + 0.03 * T.felstamina));
      if (T.felintellect) p.maxPw = p.pw = Math.round(p.maxPw * (1 + 0.03 * T.felintellect));
      if (T.unholypower && p.spec !== 'imp') p.meleeMul = 1 + 0.04 * T.unholypower;
      const mul = {}, cast = {}, cd = {};
      if (T.impimp) mul.pfireball = mul.pfireshield = 1 + 0.10 * T.impimp;
      if (T.impfirebolt) cast.pfireball = 0.5 * T.impfirebolt;
      if (T.impvoidwalker) mul.ptorment = mul.psuffering = mul.pconsume = 1 + 0.10 * T.impvoidwalker;
      if (T.impsuccubus) { mul.plash = 1 + 0.10 * T.impsuccubus; mul.pseduction = 1 + 0.10 * T.impsuccubus; } /* Улучшенный суккуб: Плеть боли +10% за ранг, Соблазн дольше на 10% за ранг (090: длительность) */
      if (T.implash) cd.plash = 3 * T.implash;
      p.skillMul = mul; p.castCut = cast; p.cdCut = cd;
      /* Мастер-демонолог (Classic 23785…): и чернокнижнику, и демону, пока демон жив. */
      if (T.masterdemo) [h, p].forEach(function (u) {
        if (p.spec === 'imp') u.threatMult = (u.threatMult || 1) * (1 - 0.04 * T.masterdemo);
        if (p.spec === 'voidwalker') u.mdTaken = 0.02 * T.masterdemo;
        if (p.spec === 'succubus') u.mdAll = (u.mdAll || 0) + 0.02 * T.masterdemo;
        if (p.spec === 'felhunter') { u.resist = Object.assign({}, u.resist); RESIST_SCHOOLS.forEach(function (s) { u.resist[s] = (u.resist[s] || 0) + Math.round(0.2 * T.masterdemo * h.level); }); }
      });
    });
  }
  /* Один ИИ чернокнижника. Порядок: свои беды (Лик смерти, Похищение жизни, Вой ужаса, Страх по врагу вплотную) → мана (Жизнеотвод, Тёмный союз)
     → демон (Канал здоровья) → по площади (Огненный ливень, Адское пламя) → добивание (Ожог Тьмы, Похищение души) → проклятие → ДоТы
     (Жертвенный огонь, Порча, Вытягивание жизни) → Поджигание, Огонь души → Стрела Тьмы или Жгучая боль. */
  function warlockTurn(st, h) {
    const foes = alive(st.enemies); if (!foes.length) return;
    const T = h.wt || {}, t = focusEnemy(st), pet = warlockPet(st, h), petUp = pet && pet.hp > 0, P = CLASSIC_SPELL_PARTS;
    const has = function (s) { return h.skills.indexOf(s) !== -1; };
    const sk = function (s) {
      if (!has(s) || h.cd[s]) return false;
      const c = warlockManaCost(h, s);
      if (c && h.maxMana && h.mana < c) { h.oomHit = true; return false; }
      return true;
    };
    const R = function (s) { return warlockRank(h, s); };
    /* Сосредоточение Скверны (похищения) и Напряжение (Огненный ливень, Адское пламя, Огонь души): шанс, что удары не собьют каст. */
    const go = function (s) {
      if (h.pushNow && ((T.felconc && (s === 'drainlife' || s === 'drainsoul')) || (T.intensity && (s === 'rainfire' || s === 'hellfire' || s === 'soulfire')))) {
        if (st.rnd() < (s === 'drainlife' || s === 'drainsoul' ? 0.14 * T.felconc : 0.35 * T.intensity)) h.pushNow = 0;
      }
      if (s === 'shadowbolt') { const tr = h.effects.find(function (f) { return f.kind === 'trance'; }); if (!use(st, h, s)) return false; if (tr) h.effects = h.effects.filter(function (f) { return f !== tr; }); return true; }
      return !!use(st, h, s);
    };
    const hit = function (s, x, mult, opt) {
      const o = Object.assign({ type: 'magic', skill: s, critBonus: warlockCritBonus(h, s) }, opt || {});
      if (T.suppression && warlockSchool(s) === 'aff') o.hitBonus = 0.02 * T.suppression;
      const before = st.events.length, r = damage(st, h, x, mult, o);
      /* Улучшенная стрела Тьмы: крит Стрелы Тьмы — цель получает +4% урона Тьмой за ранг от 4 следующих прямых ударов Тьмой, 12 с. */
      if (s === 'shadowbolt' && T.impshadowbolt && x.hp > 0 && st.events.slice(before).some(function (e) { return e.t === 'dmg' && e.src === h.id && e.crit; })) addEffect(x, { kind: 'isb', amt: 0.04 * T.impshadowbolt, charges: 4, sec: 12, src: h.id, name: 'Тень', icon: SKILLS.shadowbolt.icon });
      return r;
    };
    /* Похищения — ауры Classic: попадание проверяется один раз при наложении (промах — канала нет, ход потрачен), тики не промахиваются. */
    const landed = function (s, x) {
      const o = { type: 'magic', skill: s, hitBonus: T.suppression ? 0.02 * T.suppression : 0 };
      if (st.test || st.rnd() >= missChance(h, x, 'magic', o)) return true;
      emit(st, { t: 'dmg', src: h.id, tgt: x.id, amt: 0, absorbed: 0, crit: false, dot: false, auto: false, miss: true }); return false;
    };
    const dotOn = function (s, x) { const r = R(s); addEffect(x, { kind: 'dot', mult: (P[s] && P[s].o) || 1, sec: r.dur, dur: r.dur, src: h.id, skill: s, name: SKILLS[s].name, icon: SKILLS[s].icon, agony: s === 'agony' || undefined }); emit(st, { t: 'debuff', tgt: x.id }); };
    const attackers = foes.filter(function (e) { return e.aggro === h.id; });
    const close = attackers.filter(function (e) { return e.near === h.id && !(e.approach > 0); });
    const others = alive(st.heroes).filter(function (x) { return x !== h && !x.pet && !x.dummy; });
    const scareable = function (e) { return !e.boss && !hasEff(e, 'stun') && !heldOff(e); };
    const myCurse = function (x) { return x.effects.find(function (f) { return f.src === h.id && f.curse; }); };
    const tap = function () { const r = R('lifetap'); return warlockNum(h, r.tap) * (1 + 0.10 * (T.implifetap || 0)) * (h.manaUnit || 1); };
    /* Свои беды. Лик смерти: здоровья мало — урон, лечение на весь урон, враг (не босс) в ужасе 3 с. */
    if (sk('deathcoil') && pct(h) < WARLOCK_CLASSIC.coilHp && attackers.length) {
      const x = close[0] || attackers[0], r = R('deathcoil'); go('deathcoil');
      const d = hit('deathcoil', x, P.deathcoil.d); if (d > 0) heal(st, h, h, d, { noCrit: true });
      if (x.hp > 0 && !x.boss) { addEffect(x, { kind: 'stun', fear: true, sec: r.secs, src: h.id, name: SKILLS.deathcoil.name, icon: SKILLS.deathcoil.icon }); emit(st, { t: 'debuff', tgt: x.id }); }
      return;
    }
    /* Вой ужаса: два и больше обычных врага вплотную; Страх — один враг вплотную, чернокнижник отходит (модель дистанции 160). */
    const near = close.filter(scareable);
    if (near.length >= 2 && sk('howl')) {
      const r = R('howl'); go('howl');
      near.slice(0, r.count).forEach(function (e) { addEffect(e, { kind: 'stun', fear: true, sec: r.secs, src: h.id, name: SKILLS.howl.name, icon: SKILLS.howl.icon }); });
      emit(st, { t: 'debuff', tgt: near[0].id }); log(st, h.name + ': «' + SKILLS.howl.name + '» — враги в страхе', 'skill'); return;
    }
    if (near.length && sk('fear') && pct(near[0]) > 0.3 && !foes.some(function (e) { return e.effects.some(function (f) { return f.src === h.id && f.warlockFear; }); })) {
      const e = near[0], r = R('fear'); go('fear');
      addEffect(e, { kind: 'stun', fear: true, warlockFear: true, sec: r.secs, src: h.id, name: SKILLS.fear.name, icon: SKILLS.fear.icon }); emit(st, { t: 'debuff', tgt: e.id }); log(st, e.name + ' в страхе убегает', 'skill'); return;
    }
    /* Похищение жизни: чернокнижника бьют, здоровья меньше половины. */
    if (attackers.length && pct(h) < WARLOCK_CLASSIC.drainHp && sk('drainlife') && !h.chan) {
      const x = close[0] || attackers[0]; go('drainlife'); if (!landed('drainlife', x)) return;
      channel(st, h, 'drainlife', function (f) { if (x.hp <= 0) return false; const d = hit('drainlife', x, P.drainlife.d * f, { noCrit: true, noMiss: true }); if (d > 0) heal(st, h, h, d, { noCrit: true, fx: SKILLS.drainlife.name }); /* Улучшенное похищение жизни — в уроне (warlockDmgMul): лечение равно урону */ if (T.nightfall) warlockNightfall(st, h); });
      return;
    }
    /* Мана: Тёмный союз (мана демона), Жизнеотвод (здоровье в ману, пока здоровья больше половины). */
    if (h.maxMana && h.mana < h.maxMana * WARLOCK_CLASSIC.tapMana) {
      if (petUp && sk('darkpact') && pet.pw >= warlockNum(h, R('darkpact').drain)) { const n = warlockNum(h, R('darkpact').drain); go('darkpact'); pet.pw -= n; h.mana = Math.min(h.maxMana, h.mana + n * (h.manaUnit || 1)); emit(st, { t: 'buff', tgt: h.id }); return; }
      if (sk('lifetap') && pct(h) > WARLOCK_CLASSIC.tapHp) { const r = R('lifetap'), n = warlockNum(h, r.tap); go('lifetap'); h.hp = Math.max(1, h.hp - n); h.mana = Math.min(h.maxMana, h.mana + tap()); emit(st, { t: 'buff', tgt: h.id }); log(st, h.name + ': «' + SKILLS.lifetap.name + '» — ' + n + ' здоровья в ману', 'skill'); return; }
    }
    /* Канал здоровья: демон ниже 40%, у чернокнижника больше половины; здоровье — цена Classic (сразу и за секунду). */
    if (petUp && pct(pet) < WARLOCK_CLASSIC.funnelPet && pct(h) > WARLOCK_CLASSIC.funnelHp && sk('healthfunnel') && !h.chan) {
      const r = R('healthfunnel'), per = warlockNum(h, r.heal) * (1 + 0.10 * (T.imphealthfunnel || 0)); go('healthfunnel'); h.hp = Math.max(1, h.hp - r.cost);
      channel(st, h, 'healthfunnel', function (f) { if (pet.hp <= 0 || h.hp <= r.costPer) return false; const secs = f * r.secs; h.hp -= r.costPer * secs; heal(st, h, pet, per * secs, { hot: true, noCrit: true, fx: SKILLS.healthfunnel.name }); });
      return;
    }
    if (!t) return;
    /* По площади: Огненный ливень (три и больше врага), Адское пламя (трое вплотную, здоровья много: жжёт и чернокнижника). */
    const pyro = function (x) { if (T.pyroclasm && x.hp > 0 && !x.boss && st.rnd() < 0.13 * T.pyroclasm) addEffect(x, { kind: 'stun', sec: stunSecs(x, 3, 'trigger'), src: h.id, name: 'Огнесдвиг', icon: SKILLS.rainfire.icon }); };
    if (foes.length >= WARLOCK_CLASSIC.aoe && !shackleUp(st) && sk('hellfire') && close.length >= WARLOCK_CLASSIC.aoe && pct(h) > WARLOCK_CLASSIC.hellfireHp && !h.chan) {
      const r = R('hellfire'); go('hellfire');
      channel(st, h, 'hellfire', function (f) { if (h.hp <= 0) return false; alive(st.enemies).forEach(function (e) { hit('hellfire', e, P.hellfire.d * f, { noCrit: true }); pyro(e); }); damage(st, h, h, 1, { type: 'magic', school: 'fire', dot: true, flat: warlockNum(h, r.self) * f * r.over.ticks, fx: SKILLS.hellfire.name }); });
      return;
    }
    if (foes.length >= WARLOCK_CLASSIC.aoe && !shackleUp(st) && sk('rainfire') && !h.chan) {
      go('rainfire');
      channel(st, h, 'rainfire', function (f) { const l = alive(st.enemies); if (!l.length) return false; l.forEach(function (e) { hit('rainfire', e, P.rainfire.d * f, { noCrit: true }); pyro(e); }); });
      return;
    }
    /* Добивание: Ожог Тьмы (цель умрёт от удара), Похищение души (не босс, канал её добьёт). */
    const burn = R('shadowburn');
    if (sk('shadowburn') && burn && (pct(t) < 0.2 || t.hp < warlockNum(h, burn.direct.max) * 1.1)) { go('shadowburn'); hit('shadowburn', t, P.shadowburn.d); return; }
    const soul = R('drainsoul');
    if (sk('drainsoul') && !t.boss && !h.chan && t.hp < warlockNum(h, soul.over) * 0.5 && pct(t) < 0.25) {
      go('drainsoul'); if (!landed('drainsoul', t)) return; channel(st, h, 'drainsoul', function (f) { if (t.hp <= 0) return false; hit('drainsoul', t, P.drainsoul.d * f, { noCrit: true, noMiss: true }); });
      return;
    }
    /* Проклятие — одно на врага от чернокнижника. Босс: Проклятие рока (60 ур.), Тьмы или стихий — по школе чернокнижника (Разрушение — огонь);
       иначе Проклятие агонии (Слабость — пока агонии нет), если враг проживёт ещё несколько ударов; Усиление проклятия — перед агонией или слабостью. */
    const lives = t.boss || foes.length >= 2 || t.hp > h.atkBase * WARLOCK_CLASSIC.curseHits;
    if (lives && !myCurse(t)) {
      const fire = h.spec === 'destro';
      const doomR = R('doom'), bossCurse = t.boss ? (sk('doom') && t.hp > warlockNum(h, doomR.direct.max) * 2 ? 'doom' : fire && sk('elements') ? 'elements' : !fire && sk('cshadow') ? 'cshadow' : null) : null;
      const c = bossCurse || (sk('agony') ? 'agony' : has('agony') ? null : sk('weakness') ? 'weakness' : null);
      if (c) {
        if ((c === 'agony' || c === 'weakness') && sk('amplify')) { go('amplify'); h.amplNow = true; return; } /* Усиление проклятия хода не тратит в Classic — здесь 1,5 с общей перезарядки */
        const r = R(c), amp = h.amplNow ? 1 + R('amplify').pct / 100 : 1; h.amplNow = false; go(c);
        if (c === 'agony') { dotOn('agony', t); const f = t.effects[t.effects.length - 1]; f.curse = true; f.mult *= amp; }
        else if (c === 'weakness') { addEffect(t, { kind: 'cweak', curse: true, flat: warlockNum(h, r.reduce) * amp * (1 + [0, 0.06, 0.13, 0.20][T.impweakness || 0]), sec: r.secs, src: h.id, name: SKILLS.weakness.name, icon: SKILLS.weakness.icon }); emit(st, { t: 'debuff', tgt: t.id }); }
        else if (c === 'doom') { addEffect(t, { kind: 'dot', doom: true, curse: true, mult: 0, sec: r.delay, dur: r.delay, src: h.id, skill: 'doom', name: SKILLS.doom.name, icon: SKILLS.doom.icon }); emit(st, { t: 'debuff', tgt: t.id }); }
        else { addEffect(t, { kind: 'cschool', curse: true, schools: WARLOCK_CLASSIC.curseSchools[c], pct: r.pct, resist: warlockNum(h, r.resist), sec: r.secs, src: h.id, name: SKILLS[c].name, icon: SKILLS[c].icon }); emit(st, { t: 'debuff', tgt: t.id }); }
        return;
      }
    }
    /* ДоТы — мультидот (dotTarget, 130): Жертвенный огонь (прямой удар и горение), Порча, Вытягивание жизни (лечит чернокнижника). */
    const imo = sk('immolate') ? dotTarget(st, h, SKILLS.immolate.name, 3) : null;
    if (imo && pct(imo) > 0.2) { go('immolate'); hit('immolate', imo, P.immolate.d); if (imo.hp > 0) dotOn('immolate', imo); return; }
    const cor = sk('corruption') ? dotTarget(st, h, SKILLS.corruption.name, 3) : null;
    if (cor && pct(cor) > 0.2) { go('corruption'); dotOn('corruption', cor); return; }
    const sip = sk('siphon') ? dotTarget(st, h, SKILLS.siphon.name, 3) : null;
    if (sip && pct(sip) > 0.2) { go('siphon'); dotOn('siphon', sip); sip.effects[sip.effects.length - 1].drain = true; return; }
    /* Поджигание — сжигает свой Жертвенный огонь на цели; Огонь души — цель проживёт долгий каст. */
    const myImo = t.effects.find(function (f) { return f.kind === 'dot' && f.skill === 'immolate' && f.src === h.id; });
    if (myImo && sk('conflag')) { go('conflag'); t.effects = t.effects.filter(function (f) { return f !== myImo; }); hit('conflag', t, P.conflag.d); return; }
    const sf = R('soulfire');
    if (sk('soulfire') && sf && t.hp > warlockNum(h, sf.direct.max) * 1.5) { go('soulfire'); hit('soulfire', t, P.soulfire.d); pyro(t); return; }
    /* Жгучая боль вместо Стрелы Тьмы: если до конца хода не успеть Стрелу или с Улучшенной жгучей болью от 3 рангов (Classic: критует чаще). */
    const sbCast = castSeconds(h, 'shadowbolt'), shortTurn = clocked(h) && turnLeft(h) < sbCast - 1e-9;
    if (sk('searing') && (shortTurn || (T.impsearing || 0) >= 3 || !has('shadowbolt'))) { go('searing'); hit('searing', t, P.searing.d); return; } /* «Causes a high amount of threat»: числа нет ни в spell_threat MaNGOS Zero, ни в SpellEffect клиента — угроза обычная (вопрос владельцу) */
    if (sk('shadowbolt')) { go('shadowbolt'); hit('shadowbolt', t, P.shadowbolt.d); }
  }
