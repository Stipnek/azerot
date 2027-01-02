  /* Шаг 4, CLASS-01 (владелец 2026-11-28 «как в классике», 2026-12-04 «хочу как в wow classic»): жрец учит умения тренера Classic по своему
     уровню, одинаково во всех спеках и в учебном наборе до 10 (на 10 ничего не пропадает). Уровни сверены с warcraft.wiki.gg «Priest abilities (Classic)».
     Не переносятся (нет механики в автобое): Воскрешение (10), Умиротворение, Видение (20–22), Сожжение маны (24: у врагов нет маны; шаг 5),
     Защита от тёмной магии (30, владелец 2026-12-10 не выбрал), Левитация (34), «Молитвы» стойкости, духа и защиты (48–60).
     Владелец 2026-12-10: Контроль над разумом (30) — сейчас, решает ИИ, выключатель — в «Отряде»; Излечение болезни (14), Рассеивание заклинаний (18), Сковывание нежити (20), Устранение болезни (32), Великое исцеление (40).
     «Слово силы: Стойкость» — первый ход жреца в бою (В23: баффы на отряд — видимый каст, бафф всем, не складывается);
     «Внутренний огонь» (12) — бафф на себя на весь бой без хода (адаптация: в Classic его вешают до боя). */
  const PRIEST_TRAINER = [["lesserheal", 1], ["smiteh", 1], ["pwf", 1], ["swp", 4], ["pws", 6], ["renew", 8], ["fade", 8], ["mindblast", 10], ["curedisease", 14], ["pscream", 14], ["pheal", 16], ["dispelmagic", 18], ["flashheal", 20], ["holyfire", 20], ["shackle", 20], ["prayer", 30], ["mindcontrol", 30], ["abolishdisease", 32], ["greatheal", 40]];
  const PRIEST_CLASSIC = { heal: { tank: 0.5, other: 0.2, big: 0.7, spare: 0.3, look: 4, dps: 0.85, flash: 0.5, dying: 0.65 }, innerFireLevel: 12, fade: 0.4, renew: 0.55, shield: 1.9, ddHeal: 0.7, spiritTapCast: 0.5,
    /* Расовые заклинания жреца Альянса (Classic, раздел 3а CLASS-01): Отчаянная молитва — человек и дварф, 10; Звёздные осколки — ночной эльф, 10;
       Благодать Элуны — ночной эльф, 20. Ответная реакция (человек 20) и Защита от страха (дварф 20) — нет: у врагов нет маны и страха. */
    racial: { desperate: { races: ['human', 'dwarf'], level: 10 }, starshards: { races: ['nelf'], level: 10 }, elunegrace: { races: ['nelf'], level: 20 } },
    holy: ['smiteh', 'holyfire', 'holynova', 'lesserheal', 'pheal', 'flashheal', 'prayer', 'renew', 'greatheal'],
    shadow: ['swp', 'mindblast', 'mindflay', 'vampembrace'], fury: ['smiteh', 'holyfire', 'pheal', 'greatheal'],
    instant: ['pws', 'renew', 'swp', 'holynova', 'pscream', 'fade', 'pwf', 'powerinf', 'divinespirit', 'vampembrace', 'psilence'] };
  /* Длительности Classic, секунды (VMaNGOS spell_template 1.12 и SpellDuration): Затмение 15269, Плетение теней 15258, Благодать Элуны 2651,
     Ментальный крик 8122, Слово силы: Щит 17, Ослабленная душа 6788, Устранение болезни 552, Безмолвие 15487, Сковывание нежити 9484/9485/10955. */
  const PRIEST_SECS = Object.freeze({ blackout: 3, shadowWeaving: 15, elunegrace: 15, pscream: 8, fade: 10, pws: 30, weakened: 15, abolish: 20, psilence: 5, shackle: [[20, 30], [40, 40], [60, 50]] });
  const VAMP_EMBRACE = 0.20; /* Объятия вампира (15286): 20% урона Тьмой — отряду, 60 с; Улучшенные +5% за ранг (27839, 27840) */
  /* Баффы жреца — числа ранга Classic (CLASSIC_SPELLS, build_classic_data.py): Внутренний огонь — броня, Стойкость — выносливость,
     Божественный дух — дух. Таланты: Улучшенный внутренний огонь +10% за ранг, Улучшенная Стойкость +15% за ранг. */
  function priestInnerFire(h) { return Math.round(classicRankOf(h, 'innerfire').armor * (1 + 0.10 * ((h.wt && h.wt.impinnerfire) || 0))); }
  function priestFortitude(h) { return Math.round(classicRankOf(h, 'pwf').sta * (1 + 0.15 * ((h.wt && h.wt.impfort) || 0))); }
  /* Вкладка героя (permanentEffects, 100): Внутренний огонь ранга уровня героя. */
  function priestPermanent(level) { const lv = Number.isInteger(level) ? level : 1; return [{ id: 'innerfire', kind: 'innerfire', name: 'Внутренний огонь', icon: '🔥', level: PRIEST_CLASSIC.innerFireLevel, desc: '+' + priestInnerFire({ level: lv }) + ' к броне жреца на весь бой.' }]; }
  /* Цена маны с талантами: Внутреннее сосредоточение (следующее заклинание бесплатно), Ментальная ловкость, Улучшенное исцеление, Улучшенная Молитва исцеления. */
  function priestManaCost(h, skill) {
    const c = manaCostOf(h, skill); if (!c || !h || h.cls !== 'priest') return c;
    if (skill !== 'innerfocus' && h.effects && h.effects.some(function (f) { return f.kind === 'innerfocus'; })) return 0;
    const T = h.wt || {};
    let m = 1;
    if (T.mentalagility && PRIEST_CLASSIC.instant.indexOf(skill) !== -1) m -= 0.02 * T.mentalagility;
    if (T.impheal && (skill === 'lesserheal' || skill === 'pheal' || skill === 'greatheal')) m -= 0.05 * T.impheal; /* Classic: Малое, Исцеление и Великое исцеление */
    if (T.impprayer && skill === 'prayer') m -= 0.10 * T.impprayer;
    return c * m;
  }
  /* Лечение от талантов: одно в бою и после него (mendSpell, 180). */
  function priestHealMul(T) { return 1 + 0.02 * (T.spiritualhealing || 0); }
  /* Божественная ярость (18530…): Кара, Священный огонь, Исцеление и Великое исцеление читаются на 0,1 с быстрее за ранг. */
  function priestCast(h, skill, sec) { const n = h.cls === 'priest' && h.wt && h.wt.divinefury; return n && PRIEST_CLASSIC.fury.indexOf(skill) !== -1 ? Math.max(0, sec - 0.1 * n) : sec; }
  /* Духовное наставление (14901…): сила заклинаний и лечения +5% духа за ранг. Дух вырос в бою (Божественный дух, Знак дикой природы) — считается заново (heroAddStats, 223). */
  function priestGuidance(h) {
    const n = h.wt && h.wt.spiritualguidance; if (!n || !h.spellBook || !h.classic) return;
    const add = Math.floor(0.05 * n * h.classic.stats.spi), pw = h.spellPow || {}, sp = classicSpells(h.cls, h.role, h.level, Object.assign({}, pw, { dmg: (pw.dmg || 0) + add, heal: (pw.heal || 0) + add }));
    h.spellBook = sp.book; h.atk *= sp.dmg.ref / h.atkBase; h.atkBase = sp.dmg.ref;
    if (sp.heal && h.healBase) { h.healPow *= sp.heal.ref / h.healBase; h.healBase = sp.heal.ref; }
  }
  /* Внутреннее сосредоточение расходуется следующим платным заклинанием: оно бесплатно и критует на 25% чаще (ifNow до конца хода). */
  function priestSpend(h, skill) {
    if (h.cls !== 'priest' || skill === 'innerfocus' || !manaCostOf(h, skill)) return;
    const f = h.effects.find(function (x) { return x.kind === 'innerfocus'; });
    if (f) { h.effects = h.effects.filter(function (x) { return x !== f; }); h.ifNow = true; }
  }
  /* Восстановление маны перед ходом (решение 8 STAT-01, правило пяти секунд Classic в ходах): мана от духа (spiritMana,
     CLASSIC.spiritManaPerTurn в единицах цены игры) идёт полностью, если в свой прошлый ход герой ману не тратил; иначе — только
     доля, что продолжается при чтении заклинаний (castRegen: Медитация 5/10/15%; Захват духа Classic — 50%).
     Захват духа удваивает дух (×2); Божественный дух — в самом духе героя (heroAddStats, 223); Благословение мудрости — мана за 5 с,
     не зависит от духа и идёт и при чтении (palWisdom — маны за ход). */
  /* Вода, начатая до боя (186): сколько маны даст за этот ход — тики по 2 с Classic, пока порция не кончилась. */
  function drinkMana(u) { return (u.effects || []).reduce(function (a, f) { return f.kind === 'drink' ? a + f.per * (u.manaUnit || 1) * Math.min(CLASSIC.TURN_SECONDS, f.sec) / CLASSIC.TICK_SECONDS : a; }, 0); }
  function manaRegenOf(u) {
    let m = u.regenMul || 1, cast = u.castRegen || 0;
    if (u.effects && u.effects.some(function (f) { return f.kind === 'spirittap'; })) { m *= 2; cast = Math.max(cast, PRIEST_CLASSIC.spiritTapCast); }
    const inn = u.effects && u.effects.find(function (f) { return f.kind === 'innervate'; }); if (inn) { const k = Math.min(1, inn.sec / CLASSIC.TURN_SECONDS); m *= 1 + inn.pct * k; cast = Math.max(cast, k); } /* Озарение друида (223): +400% и при чтении */
    if (u.effects && u.effects.some(function (f) { return f.kind === 'soulregen'; })) { m *= 2; cast = Math.max(cast, 0.5); } /* Улучшенное похищение души (18371: +100%, при чтении — 50%; 229) */
    const sac = u.cls === 'warlock' ? warlockSacrificeOf(u) : null, flat = (sac && sac.mana ? u.maxMana * sac.mana : 0) + (u.palWisdom || 0) + (u.itemMana || 0) + drinkMana(u); /* Благословение мудрости паладина (227), мана за 5 с от вещей (110); */ /* Демоническое жертвоприношение охотника Скверны: % маны за ход (229) */
    if (u.spiritMana === undefined) return MANA_CFG.regen * m + flat;
    const full = u.manaAgo === undefined ? 1 : Math.min(1, Math.max(0, (u.manaAgo - 5) / CLASSIC.TURN_SECONDS)); /* доля прошлого хода после пяти секунд без трат (manaAgo — use, 130) */
    return u.spiritMana * m * (full + (1 - full) * cast) + flat;
  }
  function priestClassicSetup(st, opts) {
    st.heroes.forEach(function (h, i) {
      if (h.cls !== 'priest' || h.pet || h.dummy) return;
      const p = opts.party[i] || {};
      /* У Тьмы и учебного набора нет силы лечения спека: самолечение жреца — от силы лечения Света ×0,7 (в Classic лечит любой жрец). */
      if (!h.healPow) h.healPow = heroStats('priest', 'holy', h.level, p.statBonuses).rawHeal * PRIEST_CLASSIC.ddHeal * (h.primaryMultiplier || 1);
      if (h.level >= PRIEST_CLASSIC.innerFireLevel) {
        const b = priestPermanent(h.level)[0], amt = priestInnerFire(h);
        h.armorValue = (h.armorValue || 0) + amt;
        h.effects.push({ kind: 'innerfire', turns: 999, src: h.id, name: b.name, icon: b.icon, permanent: true, desc: '+' + amt + ' к броне' });
      }
      Object.keys(PRIEST_CLASSIC.racial).forEach(function (id) { const r = PRIEST_CLASSIC.racial[id]; if (h.race && r.races.indexOf(h.race) !== -1 && h.level >= r.level && h.skills.indexOf(id) === -1) h.skills.push(id); });
    });
  }
  /* Дух воздаяния (20711): погибший жрец 10 с остаётся духом — не цель и не двигается, заклинания лечения для него бесплатны. Он читает их одно
     за другим, каждое — своё время чтения Classic (spiritsHeal, в начале каждого шага боя: 170). Погиб последним — лечить некого, бой кончается. */
  const REDEMPTION = Object.freeze({ secs: 10, gcd: 1.5, full: 0.95 });
  function priestRedemption(st, h) {
    if (!h.spiritRedemption || h.sorUsed || st.test) return;
    h.sorUsed = true; const now = battleSec(st);
    (st.spirits || (st.spirits = [])).push({ id: h.id, now: now, until: now + REDEMPTION.secs });
    log(st, h.name + ': «Дух воздаяния» — ' + REDEMPTION.secs + ' с лечит как дух', 'skill');
  }
  function spiritsHeal(st, now) {
    if (!st.spirits || !st.spirits.length) return;
    st.spirits = st.spirits.filter(function (s) {
      const h = byId(st, s.id); if (!h || h.hp > 0) return false; /* воскрешён */
      for (let n = 0; n < 20; n++) {
        if (!s.cast) { s.cast = spiritSpell(st, h); if (!s.cast) { s.now = Math.max(s.now, now); break; } s.done = s.now + s.cast.sec; }
        if (s.done > now || s.done > s.until) break;
        const x = byId(st, s.cast.to); s.now = s.done;
        if (x && x.hp > 0) { emit(st, { t: 'skill', src: h.id, skill: s.cast.skill }); heal(st, h, x, h.healPow * s.cast.mult * priestHealMul(h.wt || {}), { fx: SKILLS[s.cast.skill].name, critBonus: 0.01 * ((h.wt || {}).holyspec || 0), insp: true, threat: 0, skill: s.cast.skill }); }
        s.cast = null;
      }
      return now < s.until;
    });
  }
  /* Самому раненому — то лечение, что вернёт больше здоровья за секунду чтения. */
  function spiritSpell(st, h) {
    const x = alive(st.heroes).filter(function (a) { return !a.dummy && pct(a) < REDEMPTION.full; }).sort(function (a, b) { return pct(a) - pct(b); })[0]; if (!x) return null;
    return [['lesserheal', 0.7], ['flashheal', 0.9], ['pheal', 1.2], ['greatheal', 1.6]].filter(function (s) { return h.skills.indexOf(s[0]) !== -1; }).map(function (s) {
      const p = h.spellBook && h.spellBook[s[0]] && h.spellBook[s[0]].h, sec = Math.max(REDEMPTION.gcd, castSeconds(h, s[0])), raw = p ? h.healPow * s[1] * p.ref / h.healBase : h.healPow * s[1];
      return { skill: s[0], mult: s[1], sec: sec, to: x.id, rate: Math.min(raw, x.maxHp - x.hp) / sec };
    }).sort(function (a, b) { return b.rate - a.rate; })[0] || null;
  }
  /* После удара заклинанием Тьмы: Затмение (оглушение), Плетение теней (уязвимость к Тьме). */
  /* Улучшенное сожжение маны — «Адаптации Classic» (владелец 2026-12-30): отдельного каста нет, урон заклинанием с шансом 5% за ранг сжигает
     врагу ману — число ранга Сожжения маны (8129…), 0,5 урона Тьмой за единицу. У кого маны нет, того не касается. */
  function priestManaBurn(st, h, x) {
    if (!(x.mana > 0) || x.hp <= 0 || st.rnd() >= 0.05 * h.wt.impmanaburn) return;
    const r = CLASSIC.spellRank(CLASSIC_SPELLS.manaburn.ranks, h.level).drain, lo = CLASSIC.rankAmount(r.min, h.level), hi = CLASSIC.rankAmount(r.max, h.level);
    const gone = Math.min(Math.floor(x.mana), Math.round(lo + st.rnd() * (hi - lo))); if (!gone) return;
    x.mana -= gone; log(st, h.name + ': «Сожжение маны» — ' + x.name + ' теряет ' + gone + ' маны', 'skill');
    damage(st, h, x, 1, { type: 'magic', school: 'shadow', flat: gone * 0.5, noCrit: true, noMiss: true, fx: 'Сожжение маны' });
  }
  function priestShadowHit(st, h, t) {
    const T = h.wt || {};
    if (!t || t.hp <= 0) return;
    if (T.blackout && !stunImmune(t) && st.rnd() < 0.02 * T.blackout) { addEffect(t, { kind: 'stun', sec: stunSecs(t, PRIEST_SECS.blackout, 'trigger'), src: h.id, name: 'Затмение', icon: '🌑' }); emit(st, { t: 'debuff', tgt: t.id }); }
    if (T.shadowweaving && st.rnd() < 0.2 * T.shadowweaving) {
      const w = t.effects.find(function (f) { return f.kind === 'shweave'; });
      if (w) { w.stacks = Math.min(5, w.stacks + 1); w.sec = PRIEST_SECS.shadowWeaving; } else addEffect(t, { kind: 'shweave', amt: 0.03, stacks: 1, sec: PRIEST_SECS.shadowWeaving, src: h.id, name: 'Плетение теней', icon: '🕸️' });
    }
  }
  /* Контроль над разумом (Classic 30; владелец 2026-12-08/10, 2026-12-23): гуманоид не выше уровня жреца и не босс дерётся за отряд, пока жрец
     держит контроль; жрец в это время сам не действует (Classic: поддерживаемое заклинание). Подконтрольный действует как герой отряда — своими
     умениями Classic (165): лекарь лечит отряд, заклинатель бьёт заклинаниями, боец — оружием, белые удары на 25% реже. Отряд его не бьёт; враг,
     которого он задел, бьёт его, а не отряд (charmRival). Жрец отпускает контроль: через 4 своих хода (Classic: до 60 с), когда бить больше
     некого, жреца оглушили, у него меньше 35% ХП или лекарю надо срочно лечить. После контроля враг дерётся как прежде. */
  const MIND_CONTROL = { turns: 4 * ROUND_TURNS, selfPct: 0.35, urgent: 0.25, swingSlow: 0.25, hard: 1.5 };
  function charmOf(u) { return u.side === 'enemy' && u.effects ? u.effects.find(function (f) { return f.kind === 'mc'; }) || null : null; }
  /* За кого существо сейчас: подконтрольный — за отряд. */
  function sideNow(u) { return charmOf(u) ? 'hero' : u.side; }
  /* Враги подконтрольного: остальные, кроме овец, скованных и изгнанных (heldOff, 130). */
  function charmFoes(st, e) { return alive(st.enemies).filter(function (x) { return x !== e && !heldOff(x); }); }
  /* Подконтрольный, который задел врага e: враг бьёт его, пока держится контроль (Classic: отвечает тому, кто его бьёт). */
  function charmRival(st, e) {
    if (!e.mcAgg) return null;
    const m = byId(st, e.mcAgg); if (m && m.hp > 0 && charmOf(m)) return m;
    e.mcAgg = null; return null;
  }
  /* Кого бьёт подконтрольный: сначала того, кого ещё не отвлёк на себя, — с героя-не-танка, потом самого сильного; отвлёк всех — добивает слабейшего. */
  function charmVictim(st, e) {
    const a = charmFoes(st, e), free = a.filter(function (x) { return x.mcAgg !== e.id; });
    if (!free.length) return a.sort(function (x, y) { return x.hp - y.hp; })[0] || null;
    const soft = function (x) { const t = x.aggro ? byId(st, x.aggro) : null; return t && t.side === 'hero' && t.role !== 'tank' ? 1 : 0; };
    return free.sort(function (x, y) { return soft(y) - soft(x) || y.atk - x.atk; })[0];
  }
  /* Кого взять: лекарь врагов (не лечит их, лечит нас), потом заклинатель, потом самый сильный. */
  function charmWorth(e) {
    const heals = !!e.foe && e.foe.cf.skills.some(function (k) { const sp = k.target === 'friendInjured' && foeSpell(k.spell); return !!sp && sp.effects.some(function (x) { return x.type === 'heal' || x.type === 'hot'; }); });
    return heals ? 2 : enemyCaster(e) ? 1 : 0;
  }
  function charmStart(st, h, e) {
    addEffect(e, { kind: 'mc', turns: 99, left: MIND_CONTROL.turns, swingSlow: MIND_CONTROL.swingSlow, src: h.id, name: SKILLS.mindcontrol.name, icon: SKILLS.mindcontrol.icon });
    e.effects = e.effects.filter(function (f) { return f.kind !== 'taunt'; }); e.mcAgg = null; e.approach = 0;
    if (e.foe) { e.foe.cast = null; e.foe.queued = null; e.foe.timers.forEach(function (x) { if (x.s.via === 'list' && !x.done) x.next = Math.min(x.next === null ? Infinity : x.next, e.foe.t); }); } /* умения — в руках жреца: готовы сразу */
    h.mcHold = e.id; h.mcTurns = 0;
  }
  /* Тяжёлый ли бой (владелец 2026-12-23: контроль не должен затягивать лёгкий бой): сколько ходов отряду убивать врагов, делить на то, сколько
     ходов врагам убивать отряд (урон врага хранится за ход, героя — за круг в 6 с). От hard контроль спасает отряд, ниже — только тянет время (замеры — docs/evidence/battle-fixes-2026-12-23.md). */
  function fightHardness(st) {
    const hs = alive(st.heroes).filter(function (x) { return !x.dummy; }), foes = alive(st.enemies), sum = function (l, k) { return l.reduce(function (a, x) { return a + (x[k] || 0); }, 0); };
    return sum(foes, 'hp') * sum(foes, 'atk') * ROUND_TURNS / Math.max(1, sum(hs, 'atk') * sum(hs, 'hp'));
  }
  function mcRelease(st, h, why) {
    const e = h.mcHold ? byId(st, h.mcHold) : null; h.mcHold = null; h.mcTurns = 0;
    if (e) { e.effects = e.effects.filter(function (f) { return !(f.kind === 'mc' && f.src === h.id); }); st.enemies.forEach(function (x) { if (x.mcAgg === e.id) x.mcAgg = null; }); if (e.hp > 0) log(st, h.name + ': контроль снят — ' + e.name + (why ? ' (' + why + ')' : ''), 'info'); }
  }
  /* Ход жреца, который держит контроль: true — держит и пропускает ход, false — отпустил и ходит как обычно. */
  function priestMcHold(st, h) {
    if (!h.mcHold) return false;
    const e = byId(st, h.mcHold), others = e ? charmFoes(st, e) : [];
    let why = '';
    if (!e || e.hp <= 0 || !e.effects.some(function (f) { return f.kind === 'mc' && f.src === h.id; })) why = 'цели нет';
    else if (!others.length) why = 'врагов больше нет';
    else if (h.effects.some(function (f) { return f.kind === 'stun'; })) why = 'жрец оглушён';
    else if (pct(h) < MIND_CONTROL.selfPct) why = 'жрец ранен';
    else if (h.mcTurns >= MIND_CONTROL.turns) why = 'время вышло';
    else if (h.role === 'heal' && !h.neutralTraining) { const need = healNeedy(st, h, alive(st.heroes)); if (need.length && need[0].after < MIND_CONTROL.urgent) why = 'надо лечить'; }
    if (why) { mcRelease(st, h, why); return false; }
    h.mcTurns++; charmOf(e).left = MIND_CONTROL.turns - h.mcTurns;
    emit(st, { t: 'eskill', src: h.id, id: 'mc', name: SKILLS.mindcontrol.name, icon: SKILLS.mindcontrol.icon });
    log(st, h.name + ' держит контроль: ' + e.name, 'info');
    return true;
  }
  /* Ход врага под контролем (170): true — дерётся за отряд; контроль некому держать или бить некого — спадает, враг ходит сам. */
  function charmAct(st, e) {
    const f = charmOf(e); if (!f) return false;
    const h = byId(st, f.src), up = !!h && h.hp > 0;
    if (!up || !charmFoes(st, e).length) { if (h && h.mcHold === e.id) mcRelease(st, h, up ? 'врагов больше нет' : 'жрец пал'); else e.effects = e.effects.filter(function (x) { return x !== f; }); return false; }
    emit(st, { t: 'eskill', src: e.id, id: 'mcact', name: 'Под контролем', icon: SKILLS.mindcontrol.icon });
    log(st, e.name + ' под контролем дерётся за отряд', 'skill');
    if (e.foe) foeTurn(st, e); else { const o = charmVictim(st, e); damage(st, e, o, 1 / (1 + MIND_CONTROL.swingSlow)); } /* без умений Classic — простой удар */
    return true;
  }
  /* Стоит ли снимать магию: короткое замедление (Окоченение от Морозного доспеха врага, 5 с) ложится снова с каждым ударом — на него мана не тратится. */
  function worthDispel(f) { return !((f.kind === 'atkslow' || f.kind === 'slow') && effectSecs(f) && f.sec <= TURN_SEC); }
  /* Один ИИ на всех жрецов (Свет и Послушание — лекарь, Тьма и учебный набор — боец, который лечит себя сам). */
  function priestTurn(st, h) {
    const foes = alive(st.enemies); if (!foes.length) return; if (!h.turnStep) h.prTurn = (h.prTurn || 0) + 1; /* счёт ходов, не действий */
    const T = h.wt || {}, healer = !h.neutralTraining && h.role === 'heal', sf = !!h.shadowform;
    const t = focusEnemy(st), multi = foes.length >= 2, low = lowestAlly(st), allies = alive(st.heroes).filter(function (x) { return !x.dummy || healer; });
    const has = function (s) { return h.skills.indexOf(s) !== -1; };
    const holySpell = function (s) { return PRIEST_CLASSIC.holy.indexOf(s) !== -1; };
    const sk = function (s) {
      if (!has(s) || h.cd[s] || castElse(h, s)) return false;
      if (sf && holySpell(s)) return false; /* Облик Тьмы: заклинания Света недоступны (Classic) */
      const c = priestManaCost(h, s);
      if (c && h.maxMana && h.mana < c) { h.oomHit = true; return false; }
      return true;
    };
    const healSpell = function (s) { return ['lesserheal', 'pheal', 'greatheal', 'flashheal', 'prayer', 'renew', 'holynova'].indexOf(s) !== -1; };
    const go = function (s) { if (h.pushNow && T.healfocus && healSpell(s) && st.rnd() < 0.35 * T.healfocus) h.pushNow = 0; return !!use(st, h, s); }; /* Сосредоточенное исцеление: шанс, что удары не задержат лечение */ /* use(): цена с учётом Внутреннего сосредоточения, затем priestSpend снимает эффект */
    const crit = function (s) { return (T.holyspec && holySpell(s) ? 0.01 * T.holyspec : 0) + (T.forceofwill && s !== 'renew' && ['lesserheal', 'pheal', 'flashheal', 'prayer', 'greatheal'].indexOf(s) === -1 ? 0.01 * T.forceofwill : 0) + (h.ifNow ? 0.25 : 0); };
    const healMul = function (s) { return priestHealMul(T, s); };
    /* Заклинания лечения: Сосредоточенное исцеление с шансом спасает от сбитого каста. */
    const healCast = function (s, x, mult, opt) {
      const r = heal(st, h, x, h.healPow * mult * healMul(s), Object.assign({ critBonus: crit(s), insp: s === 'flashheal' || s === 'pheal' || s === 'prayer' || s === 'greatheal' }, opt || {}));
      return r;
    };
    const focus = function (s) { return SKILL_SCHOOL[s] === 'shadow' ? 0.02 * (T.shadowfocus || 0) : 0; }; /* Средоточие тьмы (15260…): заклинание Тьмы реже не попадает */
    const hit = function (s, x, mult, opt) {
      const r = damage(st, h, x, mult, Object.assign({ type: 'magic', skill: s, critBonus: crit(s), hitBonus: focus(s), threatBonus: PRIEST_CLASSIC.shadow.indexOf(s) !== -1 && T.shadowaffinity ? 1 - [0.08, 0.16, 0.25][T.shadowaffinity - 1] : 1 }, opt || {}));
      if (PRIEST_CLASSIC.shadow.indexOf(s) !== -1) priestShadowHit(st, h, x);
      if (r > 0 && T.impmanaburn && s !== 'starshards') priestManaBurn(st, h, x);
      return r;
    };
    const lands = function (s, x) { return skillLands(st, h, x, 'magic', s, focus(s)); };
    const myDot = function (x, name) { return x.effects.some(function (f) { return f.kind === 'dot' && f.src === h.id && f.name === name && !f.gear; }); };
    const attackers = foes.filter(function (e) { return e.aggro === h.id; });
    const others = allies.filter(function (x) { return x !== h && !x.pet && !x.dummy; });
    const fearable = function (list) { return list.filter(function (e) { return !e.boss && !fearImmune(e) && !e.effects.some(function (f) { return f.kind === 'stun'; }); }); };
    const finish = function () { h.ifNow = false; };
    if (h.pushNow && hasEff(h, 'focused')) h.pushNow = false; /* талант «Мученичество» */
    /* Слово силы: Стойкость — первый ход боя: видимый каст, бафф всему отряду, у двух жрецов не складывается (В23).
       Адаптация (владелец 2026-12-13): в Classic долгие баффы вешают до боя — здесь бафф с первого хода, без маны и без траты хода. */
    const firstTurn = !h.fortDone;
    if (firstTurn && h.skills.indexOf('pwf') !== -1) {
      if (!allies.some(function (x) { return x.effects.some(function (f) { return f.kind === 'fort'; }); })) {
        emit(st, { t: 'skill', src: h.id, skill: 'pwf' }); /* показ каста; маны не стоит (наложен «до боя») */
        const sta = priestFortitude(h), b = SKILLS.pwf;
        st.heroes.forEach(function (x) { if (x.dummy || x.hp <= 0) return; heroAddStats(x, { sta: overScroll(x, 'sta', sta) }); x.effects.push({ kind: 'fort', turns: 999, src: h.id, name: b.name, icon: b.icon, permanent: true, desc: '+' + sta + ' к выносливости до конца боя' }); });
        emit(st, { t: 'buff', tgt: h.id });
        log(st, h.name + ': «Слово силы: Стойкость» на весь отряд', 'skill');
      }
    }
    /* Божественный дух (Classic: талант Послушания, 30 мин) — лекарь, так же «до боя»: всем союзникам с маной, без маны и хода (владелец 2026-12-13). */
    if (firstTurn && healer && h.skills.indexOf('divinespirit') !== -1) {
      const ds = allies.filter(function (a) { return a.maxMana && !hasEff(a, 'dspirit'); });
      if (ds.length) {
        emit(st, { t: 'skill', src: h.id, skill: 'divinespirit' });
        const spi = classicRankOf(h, 'divinespirit').spi;
        ds.forEach(function (a) { heroAddStats(a, { spi: overScroll(a, 'spi', spi) }); a.effects.push({ kind: 'dspirit', turns: 999, src: h.id, name: SKILLS.divinespirit.name, icon: SKILLS.divinespirit.icon, permanent: true, desc: '+' + spi + ' к духу до конца боя' }); emit(st, { t: 'buff', tgt: a.id }); });
      }
    }
    h.fortDone = true;
    /* Внутреннее сосредоточение хода не тратит: перед большим лечением или Взрывом разума. */
    if (sk('innerfocus') && !hasEff(h, 'innerfocus') && ((healer && low && pct(low) < 0.65) || (!healer && sk('mindblast')))) { use(st, h, 'innerfocus'); addEffect(h, { kind: 'innerfocus', sec: null, src: h.id, name: SKILLS.innerfocus.name, icon: SKILLS.innerfocus.icon }); emit(st, { t: 'buff', tgt: h.id }); }
    /* Свои беды: Отчаянная молитва, Благодать Элуны, Уход в тень, Ментальный крик, щит на себя. */
    if (sk('desperate') && pct(h) < 0.55) { go('desperate'); heal(st, h, h, h.healPow * healMul('desperate'), { critBonus: crit('desperate') }); return finish(); } /* число ранга (13908…19243) */
    if (sk('elunegrace') && pct(h) < 0.7 && attackers.some(function (e) { return e.type !== 'magic'; })) { go('elunegrace'); addEffect(h, { kind: 'dodge', amt: 0.10, sec: PRIEST_SECS.elunegrace, src: h.id, name: SKILLS.elunegrace.name, icon: SKILLS.elunegrace.icon }); emit(st, { t: 'buff', tgt: h.id }); return finish(); }
    const scareMe = fearable(attackers);
    const scareAll = fearable(foes);
    const nearMe = scareMe.filter(function (e) { return e.near === h.id && !(e.approach > 0) && !pinned(e); });
    if (sk('pscream') && (scareMe.length >= 2 || (nearMe.length && pct(h) < 0.75) || (healer && low && pct(low) < 0.6 && scareAll.length >= 2))) {
      go('pscream'); if (T.imppscream) cdCut(h, 'pscream', 2 * T.imppscream);
      /* Classic: ранг 1 (14 ур.) пугает 2 врагов, ранг 2 (28) — 3; сначала тех, кто бьёт жреца, затем самых сильных. */
      const scared = scareMe.concat(scareAll.filter(function (e) { return scareMe.indexOf(e) === -1; }).sort(function (a, b) { return b.atk - a.atk; })).slice(0, h.level >= 28 ? 3 : 2)
        .filter(function (e) { return lands('pscream', e); });
      if (!scared.length) return finish();
      scared.forEach(function (e) { addEffect(e, { kind: 'stun', fear: true, sec: PRIEST_SECS.pscream, src: h.id, name: SKILLS.pscream.name, icon: SKILLS.pscream.icon }); });
      emit(st, { t: 'debuff', tgt: scared[0].id }); log(st, h.name + ': «Ментальный крик» — враги в страхе', 'skill'); return finish();
    }
    /* Уход в тень — когда враг бьёт жреца или угроза жреца у врага близка к верхней (вот-вот сорвёт), а рядом есть кому держать. */
    const nearTop = foes.some(function (e) { if (!e.threat || e.aggro === h.id) return false; const mine = e.threat[h.id] || 0, top = Math.max.apply(null, Object.keys(e.threat).map(function (k) { return e.threat[k]; }).concat([0])); return mine > 0 && mine >= top * 0.7; });
    if (sk('fade') && (attackers.length || nearTop) && others.length) {
      go('fade'); if (T.impfade) cdCut(h, 'fade', 3 * T.impfade);
      foes.forEach(function (e) { if (e.threat && e.threat[h.id]) e.threat[h.id] *= PRIEST_CLASSIC.fade; });
      /* Только для глаз: 10 с, как в Classic (586), жрец полупрозрачный и со значком; угроза уже убавлена выше. */
      addEffect(h, { kind: 'faded', sec: PRIEST_SECS.fade, src: h.id, name: SKILLS.fade.name, icon: SKILLS.fade.icon, desc: 'Враги меньше хотят его атаковать' });
      emit(st, { t: 'buff', tgt: h.id }); return finish();
    }
    const shieldOn = function (x) { if (!sk('pws') || !x || hasEff(x, 'shield') || hasEff(x, 'weakened')) return false; go('pws'); addEffect(x, { kind: 'shield', amt: absorbOf(h, 'pws', Math.round(h.healPow * PRIEST_CLASSIC.shield * (1 + 0.05 * (T.imppws || 0)))), sec: PRIEST_SECS.pws, src: h.id, name: 'Щит', icon: '🔵' }); addEffect(x, { kind: 'weakened', sec: PRIEST_SECS.weakened, src: h.id, name: 'Ослабленная душа', icon: '💤' }); emit(st, { t: 'buff', tgt: x.id }); return true; };
    const bestHeal = function (x, urgent, deficit) {
      /* Владелец 2026-12-13 («как в WoW»): самое экономное лечение, которое закрывает рану до безопасных 80% ХП: срочно — Быстрое
         исцеление, Исцеление, Великое исцеление; без спешки — Малое исцеление, Исцеление, Великое (Быстрое дороже за единицу лечения).
         Рана больше любого — самое большое, даже срочно; на что не хватает маны, того нет в выборе (sk). */
      const need = deficit != null ? deficit : Math.max(0, (0.8 - pct(x)) * x.maxHp);
      const list = (urgent ? [['flashheal', 0.9], ['pheal', 1.2], ['greatheal', 1.6]] : [['lesserheal', 0.7], ['pheal', 1.2], ['greatheal', 1.6]]).filter(function (s) { return sk(s[0]); });
      if (!list.length && sk('lesserheal')) list.push(['lesserheal', 0.7]);
      if (!list.length) return false;
      const pick = list.find(function (s) { return h.healPow * s[1] * healMul(s[0]) >= need; }) || list[list.length - 1];
      go(pick[0]); healCast(pick[0], x, pick[1]); return true;
    };
    /* Один против 1–2 врагов щит — сразу (Classic: щит до боя); против трёх его пробивают раньше, чем он окупится, — ниже 60% ХП. */
    if (attackers.length && (pct(h) < 0.6 || (!others.length && foes.length < 3)) && shieldOn(h)) return finish();
    /* Снятие недугов (владелец 2026-12-10): болезнь — Излечение (14), с 32 — Устранение (ещё 3 хода болезни не ложатся); магия — Рассеивание (18). */
    /* Лекарь в отряде не тратит ману на замедления (Окоченение и т. п.), пока её меньше HEAL.dps. */
    const dirtyOf = function (x) { return x.effects.find(function (f) { return String(f.src || '').charAt(0) !== 'h' && ((f.disease && (has('curedisease') || has('abolishdisease'))) || (f.magic && !f.disease && worthDispel(f) && !(healer && others.length && (f.kind === 'slow' || f.kind === 'atkslow') && h.mana < h.maxMana * PRIEST_CLASSIC.heal.dps) && has('dispelmagic'))); }); };
    const cleanse = function () {
      const x = allies.find(function (a) { return !a.dummy && dirtyOf(a); }); if (!x) return false;
      const f = dirtyOf(x), id = f.disease ? (has('abolishdisease') ? 'abolishdisease' : 'curedisease') : 'dispelmagic';
      if (!sk(id)) return false;
      go(id); x.effects = x.effects.filter(function (q) { return q !== f; });
      if (id === 'abolishdisease') addEffect(x, { kind: 'abolish', sec: PRIEST_SECS.abolish, src: h.id, name: SKILLS.abolishdisease.name, icon: SKILLS.abolishdisease.icon });
      emit(st, { t: 'buff', tgt: x.id }); log(st, h.name + ': «' + SKILLS[id].name + '» снимает «' + f.name + '» с ' + x.name, 'skill'); return true;
    };
    /* Подлечивание не-лекарем в отряде (владелец 2026-12-05: «прист … видит, что кто-то проседает, накидывает на него хил»): союзник ниже 40% ХП —
       щит или лечение, не чаще раза в 2 хода; в одиночку жрец по-прежнему лечит только себя. */
    if (!healer && others.length && !(h.offHealAt > h.prTurn - 2 * ROUND_TURNS)) {
      const x = allies.filter(function (a) { return !a.pet && !a.dummy; }).sort(function (a, b) { return pct(a) - pct(b); })[0];
      if (x && pct(x) < OFF_HEAL.pct && (shieldOn(x) || bestHeal(x, true))) { h.offHealAt = h.prTurn; return finish(); }
    }
    /* Боец лечит себя прямым лечением только в крайнем случае (ниже 35% ХП, не чаще раза в 3 хода): иначе лечение меньше входящего урона и бой не кончается. */
    if (!healer && pct(h) < 0.35 && !(h.selfHealAt > h.prTurn - 3 * ROUND_TURNS) && bestHeal(h, true)) { h.selfHealAt = h.prTurn; return finish(); }
    if (!healer && attackers.length && pct(h) < 0.8 && sk('renew') && !hasEff(h, 'hot', h.id)) { go('renew'); hot(st, h, h, 'renew', h.healPow * PRIEST_CLASSIC.renew * (1 + 0.05 * (T.imprenew || 0)) * healMul('renew'), 3, classicRankOf(h, 'renew').dur); emit(st, { t: 'buff', tgt: h.id }); return finish(); }
    if (healer) {
      /* Владелец 2026-12-09/10: лечит, если по прогнозу до следующего хода жреца кто-то окажется ниже 50% ХП (healNeedy, 150);
         иначе — баффы, контроль и урон. Танк жив — tankNeedy (150): сначала он; Обновление первым жрецу не в прок (замер 2026-12-30). Самому слабому по прогнозу: ниже 25% — щит или быстрое лечение, групповое — когда в беде двое-трое. */
      const HEAL = PRIEST_CLASSIC.heal, tank = tankOf(allies);
      const need = tank ? tankNeedy(st, h, allies, HEAL) : healNeedy(st, h, allies), n = need.length, x = n ? need[0].x : null, after = n ? need[0].after : 1;
      if (tank && n && (pct(x) < HEAL.flash || after <= 0 && pct(x) < HEAL.dying) && sk('flashheal')) { go('flashheal'); healCast('flashheal', x, 0.9); return finish(); } /* на грани или по прогнозу умрёт до конца долгого лечения */
      if (n && after < 0.25 && (shieldOn(x) || bestHeal(x, true, tank ? Math.max(0, (0.8 - after) * x.maxHp) : null))) return finish();
      if (cleanse()) return finish();
      if (n) {
        if (sk('prayer') && n >= 3) { go('prayer'); allies.forEach(function (a) { healCast('prayer', a, 0.65); }); return finish(); }
        if (sk('prayer') && n >= 2 && allies.filter(function (a) { return pct(a) < 0.75; }).length >= 3) { go('prayer'); allies.forEach(function (a) { healCast('prayer', a, 0.65); }); return finish(); }
        if (sk('holynova') && n >= 2 && !shackleUp(st)) { go('holynova'); allies.forEach(function (a) { healCast('holynova', a, 0.4); }); alive(st.enemies).forEach(function (e) { hit('holynova', e, 0.5, { threatBonus: 0.5 }); }); return finish(); }
        if (sk('lightwell') && n >= 2) { go('lightwell'); const lw = classicRankOf(h, 'lightwell'); need.slice(0, 5).forEach(function (o) { addEffect(o.x, { kind: 'hot', perSec: lw.ward * healMul('lightwell') / lw.secs, sec: lw.secs, src: h.id, name: SKILLS.lightwell.name, icon: SKILLS.lightwell.icon }); }); /* 724…27871: 800/1165/1600 за 10 с, 5 зарядов */ emit(st, { t: 'buff', tgt: h.id }); return finish(); }
        if (need[0].inc > 0 && shieldOn(x)) return finish();
        if (after >= 0.4 && sk('renew') && !hasEff(x, 'hot', h.id)) { go('renew'); hot(st, h, x, 'renew', h.healPow * PRIEST_CLASSIC.renew * (1 + 0.05 * (T.imprenew || 0)) * healMul('renew'), 3, classicRankOf(h, 'renew').dur); emit(st, { t: 'buff', tgt: x.id }); return finish(); }
        if (bestHeal(x, after < 0.35 || need[0].inc >= x.maxHp * 0.25, Math.max(0, (0.8 - after) * x.maxHp))) return finish(); /* срочно: ниже 35% по прогнозу или удары на четверть ХП; заклинание — по ране (bestHeal) */
      }
      if (sk('powerinf')) { const al = allies.filter(function (a) { return a !== h && a.role === 'dd' && a.type === 'magic'; }).sort(function (a, b) { return b.atk - a.atk; })[0] || h; if (al && !hasEff(al, 'pi')) { go('powerinf'); addEffect(al, { kind: 'pi', sec: classicRankOf(h, 'powerinf').secs, src: h.id, name: SKILLS.powerinf.name, icon: SKILLS.powerinf.icon }); emit(st, { t: 'buff', tgt: al.id }); return finish(); } }
      /* В отряде урон — только с почти полной маной: остальное для лечения. */
      if (h.maxMana && h.mana < h.maxMana * HEAL.dps && others.length) return finish();
    }
    if (!healer && cleanse()) return finish();
    /* Контроль над разумом (владелец 2026-12-10: «может работать, если имеет смысл»): самый полезный гуманоид (charmWorth; не босс, не выше уровня жреца).
       Врагов двое — они дерутся между собой; больше — только если остальных держит отряд и на жреца никто не идёт (иначе третий бьёт жреца,
       лучше разбираться самому). ХП жреца от 50%, лекарю по прогнозу лечить некого. Один подконтрольный на отряд и только в тяжёлом бою (fightHardness). */
    const mcC = foes.length >= 2 && foes.length <= 3 && !foes.some(function (e) { return hasEff(e, 'mc'); }) && (h.castReady === 'mindcontrol' || fightHardness(st) >= MIND_CONTROL.hard && pct(h) >= 0.5 && !(healer && healNeedy(st, h, allies).length)) ? foes.filter(function (e) { return !e.boss && creatureOf(e) === 'humanoid' && (e.level || 0) <= h.level && !hasEff(e, 'stun') && !heldOff(e) && charmFoes(st, e).length > 0 /* остальные — овцы: драться подконтрольному не с кем */; }).sort(function (a, b) { return charmWorth(b) - charmWorth(a) || b.atk - a.atk; })[0] : null;
    const mcT = mcC && (foes.length === 2 || foes.every(function (e) { return e === mcC || (e.aggro && e.aggro !== h.id); })) ? mcC : null;
    if (mcT && (!h.prep || h.prep.mc !== false) /* выключатель игрока */ && sk('mindcontrol')) { go('mindcontrol'); if (!lands('mindcontrol', mcT)) return finish(); charmStart(st, h, mcT); emit(st, { t: 'debuff', tgt: mcT.id }); log(st, h.name + ': «Контроль над разумом» — ' + mcT.name + ' дерётся за отряд', 'skill'); return finish(); }
    /* Сковывание нежити (20): вторая нежить (не босс, не цель отряда, без ДоТов героев — Х26, heroDotted 130) — до 3 ходов в оковах; урон их снимает,
       отряд её не бьёт, пока есть другие. Одна за раз (Classic). */
    /* Владелец 2026-12-10: контроль — при 2–3 врагах; при 4 и больше отряд заливает площадью, жрец не сковывает. */
    const shk = ccTarget(foes, t, ['undead'], function (f) { return f.shackle && f.src === h.id; });
    if (shk && sk('shackle')) { go('shackle'); addEffect(shk, { kind: 'stun', brk: true, shackle: true, sec: rankAt(PRIEST_SECS.shackle, h.level), src: h.id, name: SKILLS.shackle.name, icon: SKILLS.shackle.icon }); emit(st, { t: 'debuff', tgt: shk.id }); log(st, h.name + ': «Сковывание нежити» — ' + shk.name + ' в оковах', 'skill'); return finish(); }
    const caster = foes.filter(function (e) { return !e.boss && enemyCaster(e) && !hasEff(e, 'silence') && !hasEff(e, 'stun'); }).sort(function (a, b) { return b.atk - a.atk; })[0];
    if (caster && sk('psilence')) { go('psilence'); if (!lands('psilence', caster)) return finish(); addEffect(caster, { kind: 'silence', sec: PRIEST_SECS.psilence, src: h.id, name: SKILLS.psilence.name, icon: SKILLS.psilence.icon }); emit(st, { t: 'debuff', tgt: caster.id }); return finish(); }
    if (sk('vampembrace') && !hasEff(h, 'vemb')) { go('vampembrace'); addEffect(h, { kind: 'vemb', sec: 60, desc: 'отряд лечится на ' + Math.round((h.vembPct || VAMP_EMBRACE) * 100) + '% урона Тьмой, который наносит жрец', src: h.id, name: SKILLS.vampembrace.name, icon: SKILLS.vampembrace.icon }); emit(st, { t: 'buff', tgt: h.id }); return finish(); }
    const swp = function () { const full = classicRankOf(h, 'swp').dur, d = full + 3 * (T.impswp || 0), x = sk('swp') ? dotTarget(st, h, SKILLS.swp.name, d / TURN_SEC) : null; if (!x || pct(x) <= 0.25) return false; go('swp'); if (!lands('swp', x)) return true; addEffect(x, { kind: 'dot', mult: CLASSIC_SPELL_PARTS.swp.o * d / full, sec: d, dur: d, src: h.id, name: SKILLS.swp.name, icon: SKILLS.swp.icon, skill: 'swp' }); emit(st, { t: 'debuff', tgt: x.id }); /* мультидот (dotTarget, 130) */ return true; };
    const holyFire = function () { if (!sk('holyfire') || myDot(t, SKILLS.holyfire.name)) return false; go('holyfire'); if (hit('holyfire', t, 2.0) > 0 && t.hp > 0) { const d = classicRankOf(h, 'holyfire').dur; addEffect(t, { kind: 'dot', mult: CLASSIC_SPELL_PARTS.holyfire.o, sec: d, dur: d, src: h.id, name: SKILLS.holyfire.name, icon: SKILLS.holyfire.icon, skill: 'holyfire' }); } return true; };
    const smite = function () { if (!sk('smiteh')) return false; go('smiteh'); hit('smiteh', t, 1.2); return true; };
    /* Лекарь бьёт Светом (Священный огонь, Кара) и вешает Слово Тьмы: Боль; Взрыв разума и Пытка разума — у бойца. */
    /* Как в Classic: лекарь не бьёт цель живого танка, пока его угроза не ниже половины
       угрозы танка (иначе цель уходит на лекаря). */
    const tankUp = st.heroes.find(function (x) { return x.role === 'tank' && x.hp > 0 && !x.pet; });
    const th = function (x) { return (t.threat && t.threat[x.id]) || 0; };
    if (healer) { if (tankUp && (t.aggro !== tankUp.id || th(h) >= 0.5 * th(tankUp))) return finish(); if (swp() || holyFire() || smite()) return finish(); return finish(); }
    if (swp()) return finish();
    if (sk('mindblast')) { go('mindblast'); hit('mindblast', t, 1.7); if (T.impmindblast) cdCut(h, 'mindblast', 0.5 * T.impmindblast); /* Classic: −0,5 с за ранг (из 8 с) */ return finish(); }
    if (sk('mindflay')) { go('mindflay'); if (!lands('mindflay', t)) return finish(); addEffect(t, { kind: 'slow', amt: 0, move: true, slowPct: 50, sec: classicRankOf(h, 'mindflay').dur, src: h.id, name: SKILLS.mindflay.name, icon: SKILLS.mindflay.icon, desc: 'Бег медленнее на 50%' }); channel(st, h, 'mindflay', function (f) { if (t.hp <= 0) return false; hit('mindflay', t, 1.2 * f, { noCrit: true, noMiss: true }); }); return finish(); } /* канал по тикам (130): попадание — один раз при наложении, тики без критов, замедление — с начала канала, как в Classic */
    if (holyFire()) return finish();
    if (sk('starshards')) { go('starshards'); if (!lands('starshards', t)) return finish(); channel(st, h, 'starshards', function (f) { if (t.hp <= 0) return false; hit('starshards', t, 1.5 * f, { noCrit: true, noMiss: true }); }); return finish(); }
    if (smite()) return finish();
    return finish();
  }
