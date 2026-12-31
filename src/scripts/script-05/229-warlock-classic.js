  /* Чернокнижник по Classic 1.12 (Э7, владелец 2026-12-17: «набор умений и ранги тренера Classic до 60, таланты, ИИ, длительности в секундах»).
     Образец — жрец (225) и охотник (228): умения тренера одинаковы у всех спеков и до 10 ур. без спека (WARLOCK_TRAINER, 010), один ИИ на всех.
     Числа — ранги Classic (src/generated/classic-spells.json, SPELL_CHAINS и warlock_numbers в scripts/build_classic_data.py): урон, мана, каст,
     перезарядка, длительность (dur, secs). Таланты — 240 (WARLOCK_AFF/DEMO/DESTRO), их действие — здесь.
     Адаптации к автобою (правило 15 плана, раздел «Адаптации Classic»; решения владельца 2026-12-17):
     — осколков души нет (рутина «а»): Ожог Тьмы и Огонь души стоят только ману и перезарядку Classic; Похищение души — добивание;
     — Шкура демона / Демонический доспех — весь бой с начала, без маны и хода (перебаф «а»);
     — Страх и Вой ужаса держат свои секунды, урон их не снимает — как Устрашающий крик воина (одно правило для страхов, правило 13);
     — проклятие одно на врага от одного чернокнижника (Classic).
     Часть 2 (решения владельца 2026-12-17):
     — камень здоровья — каждому герою отряда до боя, раз за бой, без хода (предмет), когда здоровья меньше 35% (рутина «а», таймер «в»);
     — камень души — до боя на лекаря отряда (без лекаря — на самого чернокнижника, как в Classic в одиночку): погибнув, герой встаёт
       со здоровьем и маной ранга в конце того же хода; раз за бой, в подземелье — раз за заход (таймер «в»);
     — погибший демон призывается заново в бою: каст 10 с (эффект сразу, время — в долг хода, как Воскрешение питомца охотника, правило 13),
       Господство Скверны (перезарядка 15 мин — раз за бой) и Мастер призыва укорачивают каст и цену;
     — Связка души — с начала боя без маны и хода, как Шкура демона (перебаф «а»); после призыва — заново, по цене Classic;
     — Демоническое жертвоприношение — когда демон почти погиб (меньше 20% здоровья): бафф на 30 мин — до конца боя (таймер «в»). */
  const WARLOCK_CLASSIC = {
    tapMana: 0.35, tapHp: 0.5, drainHp: 0.5, drainTalent: 3, drainFull: 0.9, funnelPet: 0.4, funnelHp: 0.5, coilHp: 0.6, hellfireHp: 0.7, aoe: 3, alsoCurseHp: 0.4, curseHits: 4, amplSlow: 20, /* 18288, второй эффект */
    /* Ветки школ Classic: таланты «Колдовства» и «Разрушения» действуют на заклинания своей ветки. */
    affliction: ['corruption', 'agony', 'weakness', 'elements', 'cshadow', 'doom', 'drainlife', 'drainsoul', 'siphon', 'deathcoil', 'fear', 'howl', 'lifetap', 'darkpact', 'amplify'],
    destruction: ['shadowbolt', 'immolate', 'searing', 'rainfire', 'hellfire', 'soulfire', 'shadowburn', 'conflag'],
    curses: ['agony', 'weakness', 'elements', 'cshadow', 'doom', 'creckless', 'exhaustion'],
    stoneHp: 0.35, recklessPhys: 2, givePet: 0.2, giveOwner: 0.35,
    summon: { imp: 'summonimp', voidwalker: 'summonvoid', succubus: 'summonsuccubus', felhunter: 'summonfelhunter' },
    curseSchools: { elements: ['fire', 'frost'], cshadow: ['shadow', 'arcane'] } };
  function warlockRank(h, s) { const d = CLASSIC_SPELLS[s]; return d ? CLASSIC.spellRank(d.ranks, h.level) : null; }
  function warlockNum(h, x) { return CLASSIC.rankAmount(x, h.level); }
  function warlockSchool(s) { return WARLOCK_CLASSIC.affliction.indexOf(s) !== -1 ? 'aff' : WARLOCK_CLASSIC.destruction.indexOf(s) !== -1 ? 'destro' : null; }
  /* Цена с талантами: Катаклизм — заклинания Разрушения −1% за ранг. */
  function warlockManaCost(h, skill) {
    const c = manaCostOf(h, skill); if (!c || !h || h.cls !== 'warlock') return c;
    const T = h.wt || {};
    if (warlockSummonSkill(skill)) return c * (1 - 0.20 * (T.mastersummoner || 0)) * (h.felDomNow ? 0.5 : 1); /* Мастер призыва −20% за ранг, Господство Скверны −50% */
    return T.cataclysm && warlockSchool(skill) === 'destro' ? c * (1 - 0.01 * T.cataclysm) : c;
  }
  function warlockSummonSkill(s) { return s === 'summonimp' || s === 'summonvoid' || s === 'summonsuccubus' || s === 'summonfelhunter'; }
  /* Время чтения с талантами (castSeconds, 130): Улучшенная порча −0,4 с за ранг, Погибель — Стрела Тьмы и Жертвенный огонь −0,1 с, Огонь души
     −0,4 с за ранг; Транс Тьмы (Сумерки) — следующая Стрела Тьмы мгновенно. */
  function warlockCast(h, skill, c) {
    if (!h || h.cls !== 'warlock' || !(c > 0)) return c;
    const T = h.wt || {};
    if (skill === 'corruption' && T.impcorruption) c -= 0.4 * T.impcorruption;
    if ((skill === 'shadowbolt' || skill === 'immolate') && T.bane) c -= 0.1 * T.bane;
    if (skill === 'soulfire' && T.bane) c -= 0.4 * T.bane;
    if (warlockSummonSkill(skill)) c -= 2 * (T.mastersummoner || 0) + (h.felDomNow ? 5.5 : 0); /* Мастер призыва −2 с за ранг, Господство Скверны −5,5 с */
    if (skill === 'shadowbolt' && h.effects && h.effects.some(function (f) { return f.kind === 'trance'; })) c = 0;
    return Math.max(0, c);
  }
  /* Урон от талантов (talentDmgMul, 240): Власть над Тенями (Тьма и похищения), Бушующее пламя (огонь), Улучшенное проклятие агонии,
     Улучшенное похищение жизни, Улучшенный жертвенный огонь (только прямой урон). Связка души — во втором PR. */
  function warlockDmgMul(src, opt) {
    const T = src.wt || {}, s = opt.skill, link = src.soulLink ? 1 + src.soulLink.dmg / 100 : 1; /* Связка души: +3% ко всему урону, пока демон жив */
    if (!s || opt.auto || opt.refl) return link;
    const school = SKILL_SCHOOL[s];
    let m = link;
    const sac = warlockSacrificeOf(src); if (sac && sac.school === school) m *= 1 + sac.pct / 100; /* Демоническое жертвоприношение: бес — огонь, суккуб — Тьма */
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
  /* Проклятие слабости на враге: каждый удар врага слабее на число ранга (удар — раз в время атаки существа). */
  function warlockWeakened(src, amt, opt, type) {
    if (opt.dot || opt.refl || !src.effects) return amt;
    /* Проклятие безрассудства: сила атаки ближнего боя +N — удар сильнее на N / 14 за секунду атаки (Creature::UpdateDamagePhysical). */
    const rk = src.effects.find(function (f) { return f.kind === 'creckless'; });
    if (rk && type !== 'magic' && src.atk > 0) amt *= 1 + rk.ap * atkSecs(src) / 14 / src.atk;
    const w = src.effects.find(function (f) { return f.kind === 'cweak'; }); if (!w) return amt;
    const blows = opt.blow ? 1 : atkSwings(src) * (src.turnFrac !== undefined ? src.turnFrac : 1); /* blow — один удар врага Classic (165) */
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
  function warlockPet(st, h) { return (st.pets || []).find(function (p) { return p.owner === h.id && !p.gone && !p.called; }) || null; } /* called — инфернал ульты (237) */
  /* Камни до боя (часть 2). Камень здоровья (Create Healthstone, ранг уровня): каждому герою отряда, число ранга × Улучшенный камень
     здоровья (+10% за ранг, 18692…); у нескольких чернокнижников — лучший. Камень души (Create Soulstone): на лекаря, без лекаря — на себя;
     в подземелье — раз за заход (soulstoneUsed в carry, 180), как «Ни шагу назад». */
  function warlockStones(st) {
    const party = st.heroes.filter(function (x) { return !x.pet && !x.dummy && x.hp > 0; });
    party.forEach(function (h) {
      if (h.cls !== 'warlock' || h.neutralTraining) return;
      const T = h.wt || {}, hs = h.skills.indexOf('healthstone') !== -1 && warlockRank(h, 'healthstone');
      if (hs) { const amt = Math.round(hs.heal * (1 + 0.10 * (T.imphealthstone || 0))); party.forEach(function (x) { if (!(x.healthstone >= amt)) x.healthstone = amt; }); }
      const ss = h.skills.indexOf('soulstone') !== -1 && !h.soulstoneUsed && warlockRank(h, 'soulstone');
      if (ss) {
        const x = party.find(function (u) { return u.role === 'heal' && !u.soulstone; }) || (h.soulstone ? null : h); if (!x) return;
        x.soulstone = { hp: ss.hp, mana: ss.resMana, src: h.id };
        x.effects.push({ kind: 'soulstone', permanent: true, turns: 999, src: h.id, name: 'Воскрешение камнем души', icon: SKILLS.soulstone.icon, desc: 'Погибнув, встаёт с ' + ss.hp + ' здоровья и ' + ss.resMana + ' маны' });
      }
    });
  }
  /* Камень здоровья в ход героя (step, 170): здоровья меньше 35% — восстанавливает число ранга; раз за бой, хода не тратит (предмет). */
  function warlockStoneUse(st, u) {
    if (!(u.healthstone > 0) || u.hp <= 0 || stunned(u) || pct(u) >= WARLOCK_CLASSIC.stoneHp || !alive(st.enemies).length) return;
    const eff = Math.min(Math.round(u.healthstone), u.maxHp - u.hp); u.healthstone = 0; u.hp += eff;
    if (u.stats) u.stats.heal += eff;
    emit(st, { t: 'heal', src: u.id, tgt: u.id, amt: eff, crit: false, hot: false, fx: 'Камень здоровья' }); log(st, u.name + ': «Камень здоровья» — +' + eff + ' здоровья', 'good');
  }
  /* Камень в левой руке (Classic: держать можно один): камень чар — если среди врагов есть заклинатель или спек Колдовство, иначе камень огня.
     Камень огня (6366…): +N к урону заклинаний огня — как сила заклинаний вещей; камень чар (2362…): +1% крита заклинаний и раз за бой
     применение (warlockSpellstoneUse). Таланты — +15% за ранг (18767, 18768; 18774, 18775). */
  function warlockHeldStone(st) {
    st.heroes.forEach(function (h) {
      if (h.cls !== 'warlock' || h.pet || h.dummy || h.neutralTraining || h.hp <= 0) return;
      const T = h.wt || {}, has = function (s) { return h.skills.indexOf(s) !== -1; }, eff = function (s, desc) { h.stoneEff = { kind: 'stone', permanent: true, turns: 999, src: h.id, name: SKILLS[s].name, icon: SKILLS[s].icon, desc: desc }; h.effects.push(h.stoneEff); };
      if (has('spellstone') && (!has('firestone') || h.spec === 'aff' || alive(st.enemies).some(enemyCaster))) {
        const r = warlockRank(h, 'spellstone'); h.spellCrit = (h.spellCrit || 0) + r.crit / 100; h.spellstone = Math.round(r.absorb * (1 + 0.15 * (T.impspellstone || 0)));
        eff('spellstone', '+' + r.crit + '% к критическому удару заклинаний; раз за бой поглощает ' + h.spellstone + ' урона магией');
      } else if (has('firestone')) {
        const n = Math.round(warlockRank(h, 'firestone').fire * (1 + 0.15 * (T.impfirestone || 0))), pw = h.spellPow || {}, school = Object.assign({}, pw.school);
        school.fire = (school.fire || 0) + n; h.spellBook = classicSpells(h.cls, h.role, h.level, Object.assign({}, pw, { school: school })).book;
        eff('firestone', '+' + n + ' к урону от заклинаний огня');
      }
    });
  }
  /* Применение камня чар в ход героя (step, 170; предмет, хода не тратит): снимает вредную магию и минуту поглощает урон магией. */
  function warlockSpellstoneUse(st, u) {
    if (!(u.spellstone > 0) || u.hp <= 0 || stunned(u)) return;
    const bad = function (f) { return f.magic && !f.disease && String(f.src || '').charAt(0) !== 'h'; };
    if (!u.effects.some(bad) && !(pct(u) < 0.7 && alive(st.enemies).some(function (e) { return e.aggro === u.id && enemyCaster(e); }))) return;
    u.effects = u.effects.filter(function (f) { return !bad(f); });
    addEffect(u, { kind: 'shield', school: 'magic', amt: u.spellstone, sec: warlockRank(u, 'spellstone').secs, src: u.id, name: 'Камень чар', icon: SKILLS.spellstone.icon, desc: 'Поглощает урон магией' }); u.spellstone = 0;
    emit(st, { t: 'buff', tgt: u.id }); log(st, u.name + ': «Камень чар»', 'good');
  }
  /* Камень души: погибший герой встаёт в конце хода, в котором погиб (step, 170) — здоровье и мана ранга (мана — в единицах игры героя).
     Погибли все — враги ушли, бой проигран, камень цел: встать с ним или отпустить дух, игрок решает в итогах (187; владелец 2026-12-26). */
  function warlockSoulstones(st) {
    if (!st.heroes.some(function (u) { return u.hp > 0 && !u.pet && !u.dummy; })) return;
    st.heroes.forEach(function (u) {
      const ss = u.soulstone; if (!ss || u.hp > 0 || u.pet || u.dummy) return;
      u.soulstone = null; raiseHero(st, u, ss.hp, ss.mana * (u.manaUnit || 1));
      const w = byId(st, ss.src); if (w) w.soulstoneUsed = true;
      log(st, u.name + ': «Камень души» — снова в бою', 'good');
    });
  }
  /* Павший встаёт посреди боя (Камень души; «Воскрешение» Утера, 237): угроза и эффекты прежней жизни сняты. */
  function raiseHero(st, u, hp, mana) {
    if (u.chan) chanStop(st, u, true); /* смерть обрывает канал (Classic): поднятый герой его не продолжает */
    u.hp = Math.min(u.maxHp, hp); u.effects = []; u.cd = u.cd || {};
    if (u.cls === 'warlock') warlockRevived(st, u);
    if (u.maxMana) u.mana = Math.min(u.maxMana, mana);
    st.enemies.forEach(function (e) { if (e.threat) delete e.threat[u.id]; });
    emit(st, { t: 'revive', id: u.id });
  }
  /* Чернокнижник встал после камня души. Баффы Classic смерть снимает: Связка души и Демоническое жертвоприношение — заново обычным
     порядком (связь ИИ ставит действием, жертвенный демон не возвращается); Шкура демона / Демонический доспех — снова на весь бой
     (перебаф «а», как в начале боя: броня и сопротивление уже в герое, возвращается восстановление здоровья). */
  function warlockRevived(st, h) {
    const p = warlockPet(st, h); if (h.soulLink) warlockUnlink(h, p); /* бафф жертвы ушёл с эффектами (kill) */
    const id = h.skills.indexOf('demonarmor') !== -1 ? 'demonarmor' : h.skills.indexOf('demonskin') !== -1 ? 'demonskin' : null;
    if (id) h.effects.push(warlockArmorEffect(h, id));
    if (h.stoneEff) h.effects.push(h.stoneEff);
  }
  function warlockArmorEffect(h, id) {
    const r = warlockRank(h, id), armor = warlockNum(h, r.armor), regen = warlockNum(h, r.regen);
    return { kind: 'hot', amt: regen * CLASSIC.ROUND_SECONDS / 5, turns: 999, permanent: true, src: h.id, name: SKILLS[id].name, icon: SKILLS[id].icon, desc: '+' + armor + ' к броне, ' + regen + ' здоровья раз в 5 с' };
  }
  /* Связка души (19028): доля урона врага по чернокнижнику уходит демону, пока демон жив; демон не умирает от неё раньше, чем мог бы
     (весь остаток — ему, если доля больше его здоровья, демон гибнет). Возвращает урон, оставшийся чернокнижнику. */
  function warlockSoulLink(st, src, tgt, amt) {
    const l = tgt.soulLink, p = l && warlockPet(st, tgt); if (!p || p.hp <= 0 || !(amt > 0)) return amt;
    const take = Math.min(p.hp, Math.round(amt * l.share / 100)); if (!take) return amt;
    p.hp -= take; if (p.stats) p.stats.taken += take;
    emit(st, { t: 'dmg', src: src.id, tgt: p.id, amt: take, absorbed: 0, crit: false, dot: false, auto: false, fx: SKILLS.soullink.name });
    if (p.hp <= 0) kill(st, p); /* kill (120) рвёт связь */
    return amt - take;
  }
  function warlockUnlink(h, p) { h.soulLink = null; if (p) p.petDmg = undefined; h.effects = h.effects.filter(function (f) { return f.kind !== 'soullink'; }); }
  function warlockLink(h, p) {
    const r = warlockRank(h, 'soullink'); h.soulLink = { share: r.share, dmg: r.dmg }; p.petDmg = 1 + r.dmg / 100;
    h.effects = h.effects.filter(function (f) { return f.kind !== 'soullink'; });
    h.effects.push({ kind: 'soullink', permanent: true, turns: 999, src: h.id, name: SKILLS.soullink.name, icon: SKILLS.soullink.icon, desc: r.share + '% урона по чернокнижнику берёт демон, оба наносят на ' + r.dmg + '% больше' });
  }
  /* Снижение брони цели Проклятием безрассудства (armorAfterSunder, 220). */
  function warlockArmorCut(t) { const f = t.effects && t.effects.find(function (x) { return x.kind === 'creckless'; }); return f ? f.armor : 0; }
  /* Изгнание: цель неуязвима (damage, 120). */
  function banished(u) { return !!(u.effects && u.effects.some(function (f) { return f.banish; })); }
  /* Доля хода под Изгнанием — как у оглушения (stunCover, 120): враг действует 1 − доля хода, и урон по нему проходит в той же доле
     (владелец 2026-12-18: «изгнание подгони»). До хода цели — по оставшимся секундам. */
  function banishCover(u) { return (u.effects || []).reduce(function (a, f) { return f.banish ? Math.max(a, f.cover !== undefined ? f.cover : Math.min(1, Math.max(0, f.sec) / CLASSIC.TURN_SECONDS)) : a; }, 0); }
  /* Начало боя (после питомцев, 110): Шкура демона / Демонический доспех, Демоническое облачение, таланты на демона, Мастер-демонолог. */
  function warlockClassicSetup(st) {
    st.heroes.forEach(function (h) {
      if (h.cls !== 'warlock' || h.pet || h.dummy) return;
      const T = h.wt || {}, id = h.skills.indexOf('demonarmor') !== -1 ? 'demonarmor' : h.skills.indexOf('demonskin') !== -1 ? 'demonskin' : null;
      if (T.demonicembrace && h.classic) { const add = Math.round(h.classic.stats.sta * 0.03 * T.demonicembrace) * 10; h.maxHp += add; h.hp += add; if (h.spiritMana) h.spiritMana *= 1 - 0.01 * T.demonicembrace; } /* выносливость ×10 здоровья (Classic) */
      h.effects.forEach(function (f) { if (f.sacrifice && f.sacrifice.hp) f.amt = h.maxHp * f.sacrifice.hp; }); /* жертва демона Бездны до боя: % здоровья с облачением */
      if (id) {
        const r = warlockRank(h, id), armor = warlockNum(h, r.armor);
        h.armorValue = (h.armorValue || 0) + armor;
        if (r.shadowRes) { h.resist = Object.assign({}, h.resist); h.resist.shadow = (h.resist.shadow || 0) + warlockNum(h, r.shadowRes); }
        h.effects.push(warlockArmorEffect(h, id));
      }
      const p = warlockPet(st, h); if (!p || h.neutralTraining) return;
      if (T.felstamina) p.maxHp = p.hp = Math.round(p.maxHp * (1 + 0.03 * T.felstamina));
      if (T.felintellect) p.maxPw = p.pw = Math.round(p.maxPw * (1 + 0.03 * T.felintellect));
      if (T.impsubjugate) p.haste = 0.02 * T.impsubjugate; /* Улучшенное порабощение демона — «Адаптации Classic» (владелец 2026-12-30): демон быстрее бьёт и читает заклинания */
      if (T.unholypower && p.spec !== 'imp') p.meleeMul = 1 + 0.04 * T.unholypower;
      const mul = {}, cast = {}, cd = {};
      if (T.impimp) mul.pfireball = mul.pfireshield = mul.pbloodpact = 1 + 0.10 * T.impimp;
      if (T.impfirebolt) cast.pfireball = 0.5 * T.impfirebolt;
      if (T.impvoidwalker) mul.ptorment = mul.psuffering = mul.pconsume = mul.psacrifice = 1 + 0.10 * T.impvoidwalker;
      if (T.impsuccubus) { mul.plash = 1 + 0.10 * T.impsuccubus; mul.pseduction = 1 + 0.10 * T.impsuccubus; } /* Улучшенный суккуб: Плеть боли +10% за ранг, Соблазн дольше на 10% за ранг (090: длительность) */
      if (T.implash) cd.plash = 3 * T.implash;
      p.skillMul = mul; p.castCut = cast; p.cdCut = cd;
      if (T.soullink && h.skills.indexOf('soullink') !== -1) warlockLink(h, p); /* Связка души — с начала боя (перебаф «а») */
      /* Мастер-демонолог (Classic 23785…): и чернокнижнику, и демону, пока демон жив. */
      if (T.masterdemo) [h, p].forEach(function (u) {
        if (p.spec === 'imp') u.threatMult = (u.threatMult || 1) * (1 - 0.04 * T.masterdemo);
        if (p.spec === 'voidwalker') u.mdTaken = 0.02 * T.masterdemo;
        if (p.spec === 'succubus') u.mdAll = (u.mdAll || 0) + 0.02 * T.masterdemo;
        if (p.spec === 'felhunter') { u.resist = Object.assign({}, u.resist); RESIST_SCHOOLS.forEach(function (s) { u.resist[s] = (u.resist[s] || 0) + Math.round(0.2 * T.masterdemo * h.level); }); }
      });
    });
    bloodPact(st, true);
  }
  /* Кровавый договор беса (6307…): выносливость каждому герою отряда, пока бес жив; у двух бесов действует сильнейший. Мана и ход не нужны — в Classic
     это аура демона. fresh — до боя: здоровье полное; в бою призванный бес поднимает только запас, а гибель беса его снимает. Павшему выносливость тоже
     считается: воскреснет — здоровье верное. */
  function bloodPact(st, fresh) {
    let best = 0, from = null;
    (st.pets || []).forEach(function (p) {
      if (p.hp <= 0 || p.gone || p.skills.indexOf('pbloodpact') === -1) return;
      const n = Math.round(CLASSIC.rankAmount(CLASSIC.petSpellRank('pbloodpact', p.level).sta, p.level) * ((p.skillMul && p.skillMul.pbloodpact) || 1)); if (n > best) { best = n; from = p; }
    });
    st.heroes.forEach(function (x) {
      const d = best - (x.bloodPact || 0); if (!d || x.dummy) return;
      const hp = x.hp; heroAddStats(x, { sta: d }); x.bloodPact = best; if (!fresh) x.hp = Math.min(hp, x.maxHp);
      x.effects = x.effects.filter(function (f) { return f.kind !== 'bloodpact'; });
      if (best && x.hp > 0) x.effects.push({ kind: 'bloodpact', permanent: true, turns: 999, src: from.id, name: SKILLS.pbloodpact.name, icon: SKILLS.pbloodpact.icon, desc: '+' + best + ' к выносливости, пока жив ' + from.name.toLowerCase() });
    });
  }
  /* Жертвоприношение демона Бездны (7812…): демон гибнет, хозяину — щит ранга. Когда — наше: демон и так вот-вот погибнет или хозяина бьют, а здоровья мало. */
  function warlockGive(st, h, p, r) {
    if (!h || h.hp <= 0 || h.effects.some(function (f) { return f.keepCast; })) return false;
    const struck = function (u) { return alive(st.enemies).some(function (e) { return e.aggro === u.id; }); };
    if (!(pct(p) < WARLOCK_CLASSIC.givePet && struck(p)) && !(pct(h) < WARLOCK_CLASSIC.giveOwner && struck(h))) return false;
    const n = Math.round(CLASSIC.rankAmount(r.absorb, p.level) * ((p.skillMul && p.skillMul.psacrifice) || 1));
    emit(st, { t: 'skill', src: p.id, skill: 'psacrifice' }); log(st, p.name + ': «' + SKILLS.psacrifice.name + '» — ' + h.name + ' под щитом на ' + n + ' урона', 'skill');
    kill(st, p); p.dead = true;
    addEffect(h, { kind: 'shield', keepCast: true, amt: n, sec: r.secs, src: h.id, name: SKILLS.psacrifice.name, icon: SKILLS.psacrifice.icon }); emit(st, { t: 'buff', tgt: h.id });
    return true;
  }
  /* Демоническое жертвоприношение (18788): демон уходит, чернокнижнику — бафф демона на время Classic (30 мин, secs ранга; новый призыв
     его снимает). Бес — огонь +15%, суккуб — Тьма +15%, демон Бездны — 3% здоровья, охотник Скверны — 2% маны за 4 с. Бафф — эффект
     с полем sacrifice: смерть (kill) и конец срока снимают его вместе с действием.
     Когда — решает игрок (владелец 2026-12-18: «как ловушки у охотника, зависит от геймплея»): блок «Жертвоприношение» в «Отряде»
     (sacrifice в party, 110). Как в Classic перед пуллом: выбранный демон не выходит в бой, чернокнижник начинает с его баффом. ИИ в бою
     демона не отдаёт. Без таланта или демона, который чернокнижнику ещё не доступен, выбор не действует. */
  function warlockSacrificeOf(u) { const f = u.effects && u.effects.find(function (x) { return x.sacrifice; }); return f ? f.sacrifice : null; }
  function warlockPreSacrifice(st, h, spec, carried) {
    if (!h || h.cls !== 'warlock' || !h.sacrificePick || h.neutralTraining || !(h.wt && h.wt.sacrifice) || h.skills.indexOf('sacrifice') === -1) return false;
    if (!PETS[spec] || PETS[spec].hunter || h.level < CLASSIC.petSummonLevel(spec)) return false;
    const eff = Object.assign(warlockSacrificeBuff(spec, h.level), { src: h.id });
    if (eff.sacrifice.hp) eff.amt = h.maxHp * eff.sacrifice.hp; /* от здоровья после Демонического облачения — warlockClassicSetup */
    h.effects.push(eff);
    log(st, carried ? h.name + ': «' + eff.name + '» держится с начала захода' : h.name + ': «' + SKILLS.sacrifice.name + '» до боя — ' + PETS[spec].name + ' отдан в жертву', 'skill'); /* в подземелье — один раз за заход, бафф на весь заход (владелец 2026-12-18; sacrificed в carry, 180) */
    return true;
  }
  /* Бафф жертвы демона (18788; имена 1.12 — 18789…18792, ruRU): эффект боя и подпись в «Отряде» (script-06, api.warlockClassic.sacrificeBuff). */
  function warlockSacrificeBuff(spec, level) {
    const r = warlockRank({ level: level }, 'sacrifice'), per = CLASSIC.TURN_SECONDS / r.period, names = { imp: 'Горящее желание', voidwalker: 'Выносливость скверны', succubus: 'Прикосновение Тени', felhunter: 'Энергия Скверны' };
    const s = spec === 'imp' ? { school: 'fire', pct: r.fire } : spec === 'succubus' ? { school: 'shadow', pct: r.shadow } : spec === 'felhunter' ? { mana: r.manaRegen / 100 * per } : { hp: r.hpRegen / 100 * CLASSIC.ROUND_SECONDS / r.period };
    const desc = s.hp ? r.hpRegen + '% здоровья раз в ' + r.period + ' с' : s.mana ? r.manaRegen + '% маны раз в ' + r.period + ' с' : (s.school === 'fire' ? 'Урон огнём' : 'Урон Тьмой') + ' +' + s.pct + '%';
    return { kind: s.hp ? 'hot' : 'sacrifice', amt: 0, sec: r.secs, name: names[spec] || SKILLS.sacrifice.name, icon: SKILLS.sacrifice.icon, sacrifice: s, desc: desc };
  }
  /* Призыв в бою: демон возвращается с полным здоровьем и маной (новый демон Classic), угроза к нему — с нуля. */
  function warlockSummoned(st, h, p) {
    p.hp = p.maxHp; p.pw = p.maxPw; p.dead = false; p.effects = []; p.cd = {}; delete p.channel;
    st.enemies.forEach(function (e) { if (e.threat) delete e.threat[p.id]; });
    bloodPact(st); emit(st, { t: 'revive', id: p.id }); log(st, h.name + ': «' + SKILLS[WARLOCK_CLASSIC.summon[p.spec]].name + '» — ' + p.name + ' снова в бою', 'good');
  }
  /* Один ИИ чернокнижника. Порядок: свои беды (Лик смерти, Похищение жизни, Вой ужаса, Страх по врагу вплотную) → мана (Жизнеотвод, Тёмный союз)
     → демон (Канал здоровья) → по площади (Огненный ливень, Адское пламя) → добивание (Ожог Тьмы, Похищение души) → проклятие → ДоТы
     (Жертвенный огонь, Порча, Вытягивание жизни) → Поджигание, Огонь души → Стрела Тьмы или Жгучая боль. */
  /* Шанс, что урон не собьёт каст или канал: Сосредоточение Скверны — Похищение жизни, маны и души, 14% за ранг (17783…17787);
     Напряжение — Огненный ливень, Адское пламя, Ожог души, 35% за ранг (18135, 18136). Тексты 1.12: «while channeling» у обоих. */
  function warlockKeepChance(h, s) {
    const T = h.wt || {};
    if (T.felconc && (s === 'drainlife' || s === 'drainmana' || s === 'drainsoul')) return 14 * T.felconc / 100;
    if (T.intensity && (s === 'rainfire' || s === 'hellfire' || s === 'soulfire')) return 35 * T.intensity / 100;
    return 0;
  }
  function warlockTurn(st, h) {
    const foes = alive(st.enemies); if (!foes.length) return;
    const T = h.wt || {}, t = focusEnemy(st), pet = warlockPet(st, h), petUp = pet && pet.hp > 0, P = CLASSIC_SPELL_PARTS;
    const has = function (s) { return h.skills.indexOf(s) !== -1; };
    const sk = function (s) {
      if (!has(s) || h.cd[s] || castElse(h, s)) return false;
      const c = warlockManaCost(h, s);
      if (c && h.maxMana && h.mana < c) { h.oomHit = true; return false; }
      return true;
    };
    const R = function (s) { return warlockRank(h, s); };
    /* Удары до каста: шанс не сбиться (warlockKeepChance); удары во время канала — chanHits (130). */
    const go = function (s) {
      const keep = h.pushNow ? warlockKeepChance(h, s) : 0;
      if (keep && st.rnd() < keep) h.pushNow = 0;
      if (s === 'shadowbolt') { const tr = h.effects.find(function (f) { return f.kind === 'trance'; }); if (!use(st, h, s)) return false; if (tr) h.effects = h.effects.filter(function (f) { return f !== tr; }); return true; }
      return !!use(st, h, s);
    };
    const hit = function (s, x, mult, opt) {
      const o = Object.assign({ type: 'magic', skill: s, critBonus: warlockCritBonus(h, s) }, opt || {});
      if (T.suppression && warlockSchool(s) === 'aff') o.hitBonus = 0.02 * T.suppression;
      const before = st.events.length, r = damage(st, h, x, mult, o);
      /* Последствия (18119…): удар Разрушения с шансом 2% за ранг вдвое замедляет бег на 5 с. */
      if (T.aftermath && r > 0 && x.hp > 0 && !x.boss && !o.dot && warlockSchool(s) === 'destro' && st.rnd() < 0.02 * T.aftermath) { addEffect(x, { kind: 'slow', amt: 0, move: true, slowPct: 50, sec: 5, src: h.id, name: 'Последствия', icon: SKILLS.exhaustion.icon, desc: 'Бег медленнее на 50%' }); emit(st, { t: 'debuff', tgt: x.id }); }
      /* Улучшенная стрела Тьмы: крит Стрелы Тьмы — цель получает +4% урона Тьмой за ранг от 4 следующих прямых ударов Тьмой, 12 с. */
      if (s === 'shadowbolt' && T.impshadowbolt && x.hp > 0 && st.events.slice(before).some(function (e) { return e.t === 'dmg' && e.src === h.id && e.crit; })) addEffect(x, { kind: 'isb', amt: 0.04 * T.impshadowbolt, charges: 4, sec: 12, src: h.id, name: 'Тень', icon: SKILLS.shadowbolt.icon });
      return r;
    };
    /* Похищения — ауры Classic: попадание проверяется один раз при наложении (промах — канала нет, ход потрачен), тики не промахиваются. */
    const landed = function (s, x) { return skillLands(st, h, x, 'magic', s, s === 'banish' ? 0 : 0.02 * (T.suppression || 0)); }; /* Подавление — Колдовство: всё, кроме Изгнания */
    const dotOn = function (s, x) { const r = R(s); addEffect(x, { kind: 'dot', mult: (P[s] && P[s].o) || 1, sec: r.dur, dur: r.dur, src: h.id, skill: s, name: SKILLS[s].name, icon: SKILLS[s].icon, agony: s === 'agony' || undefined }); emit(st, { t: 'debuff', tgt: x.id }); };
    const attackers = foes.filter(function (e) { return e.aggro === h.id; });
    const close = attackers.filter(function (e) { return e.near === h.id && !(e.approach > 0); });
    const others = alive(st.heroes).filter(function (x) { return x !== h && !x.pet && !x.dummy; });
    const scareable = function (e) { return !e.boss && !fearImmune(e) && !hasEff(e, 'stun') && !heldOff(e); }; /* нежить не боится (205 fearImmune) */
    const myCurse = function (x) { return x.effects.find(function (f) { return f.src === h.id && f.curse; }); };
    const tap = function () { const r = R('lifetap'); return warlockNum(h, r.tap) * (1 + 0.10 * (T.implifetap || 0)) * (h.manaUnit || 1); };
    const lifeTap = function () {
      if (!sk('lifetap') || pct(h) <= WARLOCK_CLASSIC.tapHp) return false;
      const r = R('lifetap'), n = warlockNum(h, r.tap); go('lifetap'); h.hp = Math.max(1, h.hp - n); h.mana = Math.min(h.maxMana, h.mana + tap()); emit(st, { t: 'buff', tgt: h.id }); log(st, h.name + ': «' + SKILLS.lifetap.name + '» — ' + n + ' здоровья в ману', 'skill'); return true;
    };
    /* Свои беды. Лик смерти: здоровья мало — урон, лечение на весь урон, враг (не босс) в ужасе 3 с. */
    if (sk('deathcoil') && pct(h) < WARLOCK_CLASSIC.coilHp && attackers.length) {
      const x = close[0] || attackers[0], r = R('deathcoil'); go('deathcoil');
      const d = hit('deathcoil', x, P.deathcoil.d); if (d > 0) heal(st, h, h, d, { noCrit: true });
      if (d > 0 && x.hp > 0 && !x.boss && !fearImmune(x)) { addEffect(x, { kind: 'stun', fear: true, sec: r.secs, src: h.id, name: SKILLS.deathcoil.name, icon: SKILLS.deathcoil.icon }); emit(st, { t: 'debuff', tgt: x.id }); }
      return;
    }
    /* Вой ужаса: два и больше обычных врага вплотную; Страх — один враг вплотную, чернокнижник отходит (модель дистанции 160). */
    const near = close.filter(scareable);
    if (near.length >= 2 && sk('howl')) {
      const r = R('howl'); go('howl');
      const got = near.slice(0, r.count).filter(function (e) { return landed('howl', e); }); if (!got.length) return;
      got.forEach(function (e) { addEffect(e, { kind: 'stun', fear: true, sec: r.secs, src: h.id, name: SKILLS.howl.name, icon: SKILLS.howl.icon }); });
      emit(st, { t: 'debuff', tgt: got[0].id }); log(st, h.name + ': «' + SKILLS.howl.name + '» — враги в страхе', 'skill'); return;
    }
    if (near.length && sk('fear') && pct(near[0]) > 0.3 && !foes.some(function (e) { return e.effects.some(function (f) { return f.src === h.id && f.warlockFear; }); })) {
      const e = near[0], r = R('fear'); go('fear'); if (!landed('fear', e)) return;
      addEffect(e, { kind: 'stun', fear: true, warlockFear: true, sec: r.secs, src: h.id, name: SKILLS.fear.name, icon: SKILLS.fear.icon }); emit(st, { t: 'debuff', tgt: e.id }); log(st, e.name + ' в страхе убегает', 'skill'); return;
    }
    /* Защита от темной магии: чернокнижника бьёт враг с уроном Тьмой (школа врага, 205), щита ещё нет. */
    if (sk('shadowward') && !h.effects.some(function (f) { return f.kind === 'shield' && f.school === 'shadow'; }) && attackers.some(function (e) { return ENEMIES[e.key] && ENEMIES[e.key].school === 'shadow'; })) {
      const r = R('shadowward'); go('shadowward'); addEffect(h, { kind: 'shield', school: 'shadow', amt: r.ward, sec: r.secs, src: h.id, name: SKILLS.shadowward.name, icon: SKILLS.shadowward.icon }); emit(st, { t: 'buff', tgt: h.id }); return;
    }
    /* Изгнание: второй враг — демон или элементаль (не босс, не цель отряда); одно изгнание за раз (Classic). */
    const ban = sk('banish') && foes.length >= 2 && !foes.some(banished) ? foes.filter(function (e) { return !e.boss && e !== t && (creatureOf(e) === 'demon' || creatureOf(e) === 'elemental') && !heldOff(e); }).sort(function (a, b) { return b.atk - a.atk; })[0] : null;
    if (ban) { const r = R('banish'); go('banish'); if (!landed('banish', ban)) return; addEffect(ban, { kind: 'stun', banish: true, sec: r.secs, src: h.id, name: SKILLS.banish.name, icon: SKILLS.banish.icon }); emit(st, { t: 'debuff', tgt: ban.id }); log(st, h.name + ': «' + SKILLS.banish.name + '» — ' + ban.name + ' изгнан', 'skill'); return; }
    /* Похищение жизни: чернокнижника бьют, здоровья меньше половины. */
    const drainLife = function (x) {
      go('drainlife'); if (!landed('drainlife', x)) return;
      channel(st, h, 'drainlife', function (f) { if (x.hp <= 0) return false; const d = hit('drainlife', x, P.drainlife.d * f, { noCrit: true, noMiss: true }); if (d > 0) heal(st, h, h, d, { noCrit: true, fx: SKILLS.drainlife.name }); /* Улучшенное похищение жизни — в уроне (warlockDmgMul): лечение равно урону */ if (T.nightfall) warlockNightfall(st, h); });
    };
    if (attackers.length && pct(h) < WARLOCK_CLASSIC.drainHp && sk('drainlife') && !h.chan) { drainLife(close.concat(attackers).find(function (e) { return !heldOff(e); }) || attackers[0]); return; }
    /* Мана: Тёмный союз (мана демона), Жизнеотвод (здоровье в ману, пока здоровья больше половины). */
    if (h.maxMana && h.mana < h.maxMana * WARLOCK_CLASSIC.tapMana) {
      if (petUp && sk('darkpact') && pet.pw >= warlockNum(h, R('darkpact').drain)) { const n = warlockNum(h, R('darkpact').drain); go('darkpact'); pet.pw -= n; h.mana = Math.min(h.maxMana, h.mana + n * (h.manaUnit || 1)); emit(st, { t: 'buff', tgt: h.id }); return; }
      /* Похищение маны: враг с маной Classic (creature mana, 110) и чернокнижника не бьют вплотную — мана без здоровья; иначе Жизнеотвод. */
      const dm = R('drainmana'), mt = dm && sk('drainmana') && !h.chan && !close.length ? foes.filter(function (e) { return e.mana >= warlockNum(h, dm.over) * dm.over.ticks && !heldOff(e); }).sort(function (a, b) { return b.mana - a.mana; })[0] : null;
      if (mt) {
        go('drainmana'); if (!landed('drainmana', mt)) return;
        channel(st, h, 'drainmana', function () {
          if (mt.hp <= 0 || !(mt.mana > 0)) return false;
          const n = Math.min(mt.mana, warlockNum(h, dm.over)); mt.mana -= n; h.mana = Math.min(h.maxMana, h.mana + n * (h.manaUnit || 1));
          if (T.impdrainmana) damage(st, h, mt, 1, { type: 'magic', skill: 'drainmana', flat: n * 0.15 * T.impdrainmana, noCrit: true, noMiss: true }); /* Улучшенное похищение маны: 15% за ранг */
        });
        return;
      }
      if (lifeTap()) return;
    }
    /* Демоническое жертвоприношение — выбор игрока до боя (warlockPreSacrifice); в бою ИИ демона не отдаёт. */
    /* Погибший демон: призыв в бою (каст 10 с — эффект сразу, время в долг хода); Господство Скверны — раз за бой. */
    const sum = pet && !petUp ? WARLOCK_CLASSIC.summon[pet.spec] : null; /* после жертвы до боя демона нет — не призывает */
    /* Господство Скверны — один быстрый призыв (владелец 2026-12-18): раз за бой, в подземелье — раз за заход (felDomUsed в carry, 180;
       как «Ни шагу назад»); остальные призывы — полный каст. */
    if (sum && !castElse(h, sum)) { /* дочитывает начатое — призыв после */
      if (has('feldom') && !h.cd.feldom && !h.felDomUsed && !h.felDomNow && !h.castReady) { use(st, h, 'feldom'); h.felDomNow = true; h.felDomUsed = true; }
      const c = warlockManaCost(h, sum);
      if (!(c && h.maxMana && h.mana < c)) { go(sum); h.felDomNow = false; warlockSummoned(st, h, pet); return; }
      if (lifeTap()) return; /* маны на призыв мало — Жизнеотвод, пока здоровья больше половины */
      h.oomHit = true;
    }
    if (petUp && !h.soulLink && T.soullink && sk('soullink')) { go('soullink'); warlockLink(h, pet); emit(st, { t: 'buff', tgt: h.id }); return; }
    /* Канал здоровья: демон ниже 40%, у чернокнижника больше половины; здоровье — цена Classic (сразу и за секунду). */
    if (petUp && pct(pet) < WARLOCK_CLASSIC.funnelPet && pct(h) > WARLOCK_CLASSIC.funnelHp && sk('healthfunnel') && !h.chan) {
      const r = R('healthfunnel'), per = warlockNum(h, r.heal) * (1 + 0.10 * (T.imphealthfunnel || 0)); go('healthfunnel'); h.hp = Math.max(1, h.hp - r.cost);
      channel(st, h, 'healthfunnel', function (f) { if (pet.hp <= 0 || h.hp <= r.costPer) return false; const secs = f * r.secs; h.hp -= r.costPer * secs; heal(st, h, pet, per * secs, { hot: true, noCrit: true, fx: SKILLS.healthfunnel.name }); });
      return;
    }
    if (!t) return;
    /* По площади: Огненный ливень (три и больше врага), Адское пламя (трое вплотную, здоровья много: жжёт и чернокнижника). */
    const pyro = function (x) { if (T.pyroclasm && x.hp > 0 && !stunImmune(x) && st.rnd() < 0.13 * T.pyroclasm) addEffect(x, { kind: 'stun', sec: stunSecs(x, 3, 'trigger'), src: h.id, name: 'Огнесдвиг', icon: SKILLS.rainfire.icon }); };
    if (foes.length >= WARLOCK_CLASSIC.aoe && !shackleUp(st) && sk('hellfire') && close.length >= WARLOCK_CLASSIC.aoe && pct(h) > WARLOCK_CLASSIC.hellfireHp && !h.chan) {
      const r = R('hellfire'); go('hellfire');
      channel(st, h, 'hellfire', function (f) { if (h.hp <= 0) return false; alive(st.enemies).forEach(function (e) { hit('hellfire', e, P.hellfire.d * f, { noCrit: true }); pyro(e); }); damage(st, h, h, 1, { type: 'magic', school: 'fire', dot: true, flat: warlockNum(h, r.self) * f * r.over.ticks, fx: SKILLS.hellfire.name }); });
      return;
    }
    if (foes.length >= WARLOCK_CLASSIC.aoe && others.length && attackers.length < foes.length / 2 && !shackleUp(st) && sk('rainfire') && !h.chan) {
      go('rainfire');
      channel(st, h, 'rainfire', function (f) { const l = alive(st.enemies).filter(function (e) { return !heldOff(e); }); if (!l.length) return false; l.forEach(function (e) { hit('rainfire', e, P.rainfire.d * f, { noCrit: true }); pyro(e); }); });
      return;
    }
    /* Добивание: Ожог Тьмы (цель умрёт от удара), Похищение души (не босс, канал её добьёт). */
    const burn = R('shadowburn');
    if (sk('shadowburn') && burn && (pct(t) < 0.2 || t.hp < warlockNum(h, burn.direct.max) * 1.1)) { go('shadowburn'); hit('shadowburn', t, P.shadowburn.d); return; }
    const soul = R('drainsoul');
    if (sk('drainsoul') && !t.boss && !h.chan && t.hp < warlockNum(h, soul.over) * 0.5 && pct(t) < 0.25) {
      go('drainsoul'); if (!landed('drainsoul', t)) return;
      channel(st, h, 'drainsoul', function (f) {
        if (t.hp <= 0) return false; hit('drainsoul', t, P.drainsoul.d * f, { noCrit: true, noMiss: true });
        if (t.hp <= 0 && T.impdrainsoul && st.rnd() < 0.5 * T.impdrainsoul) addEffect(h, { kind: 'soulregen', sec: 10, src: h.id, name: SKILLS.drainsoul.name, icon: SKILLS.drainsoul.icon }); /* Улучшенное похищение души: 18371, 10 с */
      });
      return;
    }
    /* Проклятие — одно на врага от чернокнижника. Босс: Проклятие рока (60 ур.), Тьмы или стихий — по школе чернокнижника (Разрушение — огонь);
       иначе Проклятие агонии (Слабость — пока агонии нет), если враг проживёт ещё несколько ударов; Усиление проклятия — перед агонией или слабостью. */
    /* Проклятие изнеможения: обычный враг идёт к чернокнижнику — подойдёт на ход позже (замедление, 160); проклятие на нём одно. */
    const slowMe = sk('exhaustion') ? foes.find(function (e) { return approachComing(st, e, h) && !myCurse(e) && !heldOff(e) && !heldByHeroes(e); }) : null;
    if (slowMe) {
      /* Замедляет только бег (amt 0, move — как Подрезать крылья охотника, 228): скорость действий врага не меняется. */
      const r = R('exhaustion'), pc = r.slow + 5 * (T.impexhaustion || 0) + (h.amplNow ? WARLOCK_CLASSIC.amplSlow : 0); h.amplNow = false; go('exhaustion'); if (!landed('exhaustion', slowMe)) return;
      addEffect(slowMe, { kind: 'slow', amt: 0, move: true, slowPct: pc, curse: true, sec: r.secs, src: h.id, name: SKILLS.exhaustion.name, icon: SKILLS.exhaustion.icon, desc: 'Бег медленнее на ' + pc + '%' }); emit(st, { t: 'debuff', tgt: slowMe.id }); return;
    }
    /* Без отряда — Агония на каждого (в отряде она уводит врагов у танка): на главной цели проклятие уже есть — следующему врагу, который проживёт ещё долго и не выключен контролем. */
    const alsoCurse = !others.length && sk('agony') && myCurse(t) && !t.boss ? dotTarget(st, h, SKILLS.agony.name, 4 * ROUND_TURNS) : null;
    if (alsoCurse && alsoCurse !== t && !myCurse(alsoCurse) && pct(alsoCurse) > WARLOCK_CLASSIC.alsoCurseHp) {
      go('agony'); if (!landed('agony', alsoCurse)) return;
      dotOn('agony', alsoCurse); alsoCurse.effects[alsoCurse.effects.length - 1].curse = true; return;
    }
    const lives = t.boss || foes.length >= 2 || t.hp > h.atkBase * WARLOCK_CLASSIC.curseHits;
    if (lives && !myCurse(t)) {
      const fire = h.spec === 'destro';
      /* Проклятие безрассудства на босса — когда в отряде два и больше физических бойца (броня ниже, Classic: проклятие для группы с оружием). */
      const phys = others.filter(function (x) { return x.type === 'phys' && x.role !== 'heal'; }).length >= WARLOCK_CLASSIC.recklessPhys;
      const doomR = R('doom'), bossCurse = t.boss ? (sk('doom') && t.hp > warlockNum(h, doomR.direct.max) * 2 ? 'doom' : phys && sk('creckless') ? 'creckless' : fire && sk('elements') ? 'elements' : !fire && sk('cshadow') ? 'cshadow' : null) : null;
      const c = bossCurse || (sk('agony') ? 'agony' : has('agony') ? null : sk('weakness') ? 'weakness' : null);
      if (c) {
        if ((c === 'agony' || c === 'weakness') && sk('amplify')) { go('amplify'); h.amplNow = true; return; } /* Усиление проклятия хода не тратит в Classic — здесь 1,5 с общей перезарядки */
        const r = R(c), amp = h.amplNow ? 1 + R('amplify').pct / 100 : 1; h.amplNow = false; go(c); if (!landed(c, t)) return;
        if (c === 'agony') { dotOn('agony', t); const f = t.effects[t.effects.length - 1]; f.curse = true; f.mult *= amp; }
        else if (c === 'weakness') { addEffect(t, { kind: 'cweak', curse: true, flat: warlockNum(h, r.reduce) * amp * (1 + [0, 0.06, 0.13, 0.20][T.impweakness || 0]), sec: r.secs, src: h.id, name: SKILLS.weakness.name, icon: SKILLS.weakness.icon }); emit(st, { t: 'debuff', tgt: t.id }); }
        else if (c === 'creckless') { addEffect(t, { kind: 'creckless', curse: true, ap: r.ap, armor: r.armor, sec: r.secs, src: h.id, name: SKILLS.creckless.name, icon: SKILLS.creckless.icon }); t.effects = t.effects.filter(function (f) { return !(f.kind === 'stun' && f.fear); }); emit(st, { t: 'debuff', tgt: t.id }); }
        else if (c === 'doom') { addEffect(t, { kind: 'dot', doom: true, curse: true, mult: 0, sec: r.delay, dur: r.delay, src: h.id, skill: 'doom', name: SKILLS.doom.name, icon: SKILLS.doom.icon }); emit(st, { t: 'debuff', tgt: t.id }); }
        else { addEffect(t, { kind: 'cschool', curse: true, schools: WARLOCK_CLASSIC.curseSchools[c], pct: r.pct, resist: warlockNum(h, r.resist), sec: r.secs, src: h.id, name: SKILLS[c].name, icon: SKILLS[c].icon }); emit(st, { t: 'debuff', tgt: t.id }); }
        return;
      }
    }
    /* ДоТы — мультидот (dotTarget, 130): Жертвенный огонь (прямой удар и горение), Порча, Вытягивание жизни (лечит чернокнижника). */
    const imo = sk('immolate') ? dotTarget(st, h, SKILLS.immolate.name, 3 * ROUND_TURNS) : null;
    if (imo && pct(imo) > 0.2) { go('immolate'); if (hit('immolate', imo, P.immolate.d) > 0 && imo.hp > 0) dotOn('immolate', imo); return; }
    const cor = sk('corruption') ? dotTarget(st, h, SKILLS.corruption.name, 3 * ROUND_TURNS) : null;
    if (cor && pct(cor) > 0.2) { go('corruption'); if (landed('corruption', cor)) dotOn('corruption', cor); return; }
    const sip = sk('siphon') ? dotTarget(st, h, SKILLS.siphon.name, 3 * ROUND_TURNS) : null;
    if (sip && pct(sip) > 0.2) { go('siphon'); if (!landed('siphon', sip)) return; dotOn('siphon', sip); sip.effects[sip.effects.length - 1].drain = true; return; }
    /* Поджигание — сжигает свой Жертвенный огонь на цели; Огонь души — цель проживёт долгий каст. */
    const myImo = t.effects.find(function (f) { return f.kind === 'dot' && f.skill === 'immolate' && f.src === h.id; });
    if (myImo && sk('conflag')) { go('conflag'); t.effects = t.effects.filter(function (f) { return f !== myImo; }); hit('conflag', t, P.conflag.d); return; }
    const sf = R('soulfire');
    if (sk('soulfire') && sf && t.hp > warlockNum(h, sf.direct.max) * 1.5) { go('soulfire'); hit('soulfire', t, P.soulfire.d); pyro(t); return; }
    /* Основное заклинание — Стрела Тьмы. Жгучая боль — только по цели, невосприимчивой к Тьме: в Classic она слабее и собирает угрозу (владелец 2026-12-30). */
    if (sk('searing') && (!has('shadowbolt') || immuneTo(t, 'shadow'))) { go('searing'); hit('searing', t, P.searing.d); return; } /* «Causes a high amount of threat»: числа нет ни в spell_threat MaNGOS Zero, ни в SpellEffect клиента — угроза обычная (вопрос владельцу) */
    /* «Улучшенное похищение жизни» взято — под ударами вместо Стрелы Тьмы тянет жизнь (drain tank Classic); Транс Тьмы — всегда Стрела. */
    if (T.impdrainlife >= WARLOCK_CLASSIC.drainTalent && attackers.length && pct(h) < WARLOCK_CLASSIC.drainFull && !hasEff(h, 'trance') && sk('drainlife') && !h.chan) { drainLife(t); return; }
    if (sk('shadowbolt')) { go('shadowbolt'); hit('shadowbolt', t, P.shadowbolt.d); }
  }
