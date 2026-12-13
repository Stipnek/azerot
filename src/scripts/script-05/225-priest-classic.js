  /* Шаг 4, CLASS-01 (владелец 2026-11-28 «как в классике», 2026-12-04 «хочу как в wow classic»): жрец учит умения тренера Classic по своему
     уровню, одинаково во всех спеках и в учебном наборе до 10 (на 10 ничего не пропадает). Уровни сверены с warcraft.wiki.gg «Priest abilities (Classic)».
     Не переносятся (нет механики в автобое): Воскрешение (10), Умиротворение, Видение (20–22), Сожжение маны (24: у врагов нет маны; шаг 5),
     Защита от тёмной магии (30, владелец 2026-12-10 не выбрал), Левитация (34), «Молитвы» стойкости, духа и защиты (48–60).
     Владелец 2026-12-10: Контроль над разумом (30) — сейчас, решает ИИ (тумблер — позже, во вкладке «Бой»); Излечение болезни (14), Рассеивание заклинаний (18), Сковывание нежити (20), Устранение болезни (32), Великое исцеление (40).
     «Слово силы: Стойкость» — первый ход жреца в бою (В23: баффы на отряд — видимый каст, бафф всем, не складывается);
     «Внутренний огонь» (12) — бафф на себя на весь бой без хода (адаптация: в Classic его вешают до боя). */
  const PRIEST_TRAINER = [["lesserheal", 1], ["smiteh", 1], ["pwf", 1], ["swp", 4], ["pws", 6], ["renew", 8], ["fade", 8], ["mindblast", 10], ["curedisease", 14], ["pscream", 14], ["pheal", 16], ["dispelmagic", 18], ["flashheal", 20], ["holyfire", 20], ["shackle", 20], ["prayer", 30], ["mindcontrol", 30], ["abolishdisease", 32], ["greatheal", 40]];
  const PRIEST_CLASSIC = { fort: 0.08, innerFire: 0.05, innerFireLevel: 12, fade: 0.4, renew: 0.55, shield: 1.9, ddHeal: 0.7, spiritTapCast: 0.5,
    /* Расовые заклинания жреца Альянса (Classic, раздел 3а CLASS-01): Отчаянная молитва — человек и дварф, 10; Звёздные осколки — ночной эльф, 10;
       Благодать Элуны — ночной эльф, 20. Ответная реакция (человек 20) и Защита от страха (дварф 20) — нет: у врагов нет маны и страха. */
    racial: { desperate: { races: ['human', 'dwarf'], level: 10 }, starshards: { races: ['nelf'], level: 10 }, elunegrace: { races: ['nelf'], level: 20 } },
    holy: ['smiteh', 'holyfire', 'holynova', 'lesserheal', 'pheal', 'flashheal', 'prayer', 'renew', 'greatheal'],
    shadow: ['swp', 'mindblast', 'mindflay', 'vampembrace'],
    instant: ['pws', 'renew', 'swp', 'holynova', 'pscream', 'fade', 'pwf', 'powerinf', 'divinespirit', 'vampembrace', 'psilence'] };
  const PRIEST_PERMANENT = [
    { id: 'innerfire', kind: 'innerfire', name: 'Внутренний огонь', icon: '🔥', level: PRIEST_CLASSIC.innerFireLevel, desc: '+5% брони жреца на весь бой.' }];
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
  /* Внутреннее сосредоточение расходуется следующим платным заклинанием: оно бесплатно и критует на 25% чаще (ifNow до конца хода). */
  function priestSpend(h, skill) {
    if (h.cls !== 'priest' || skill === 'innerfocus' || !manaCostOf(h, skill)) return;
    const f = h.effects.find(function (x) { return x.kind === 'innerfocus'; });
    if (f) { h.effects = h.effects.filter(function (x) { return x !== f; }); h.ifNow = true; }
  }
  /* Восстановление маны перед ходом (решение 8 STAT-01, правило пяти секунд Classic в ходах): мана от духа (spiritMana,
     CLASSIC.spiritManaPerTurn в единицах цены игры) идёт полностью, если в свой прошлый ход герой ману не тратил; иначе — только
     доля, что продолжается при чтении заклинаний (castRegen: Медитация 5/10/15%; Захват духа Classic — 50%).
     Захват духа удваивает дух (×2), Божественный дух — ×1,3, Благословение мудрости — palWisdom (мосты до рангов). */
  function manaRegenOf(u) {
    let m = u.regenMul || 1, cast = u.castRegen || 0;
    if (u.effects && u.effects.some(function (f) { return f.kind === 'spirittap'; })) { m *= 2; cast = Math.max(cast, PRIEST_CLASSIC.spiritTapCast); }
    if (u.effects && u.effects.some(function (f) { return f.kind === 'dspirit'; })) m *= 1.3;
    if (u.palWisdom) m *= 1 + u.palWisdom; /* Благословение мудрости паладина (227) */
    if (u.spiritMana === undefined) return MANA_CFG.regen * m;
    const spent = u.manaMark !== undefined && u.mana < u.manaMark;
    return u.spiritMana * m * (spent ? cast : 1);
  }
  function priestClassicSetup(st, opts) {
    st.heroes.forEach(function (h, i) {
      if (h.cls !== 'priest' || h.pet || h.dummy) return;
      const p = opts.party[i] || {};
      /* У Тьмы и учебного набора нет силы лечения спека: самолечение жреца — от силы лечения Света ×0,7 (в Classic лечит любой жрец). */
      if (!h.healPow) h.healPow = heroStats('priest', 'holy', h.level, p.statBonuses).rawHeal * PRIEST_CLASSIC.ddHeal * (h.primaryMultiplier || 1);
      if (h.level >= PRIEST_CLASSIC.innerFireLevel) {
        const b = PRIEST_PERMANENT[0], amt = PRIEST_CLASSIC.innerFire * (1 + 0.10 * ((h.wt && h.wt.impinnerfire) || 0));
        h.armor = Math.min(0.75, (h.armor || 0) + amt);
        h.effects.push({ kind: 'innerfire', turns: 999, src: h.id, name: b.name, icon: b.icon, permanent: true, desc: b.desc });
      }
      Object.keys(PRIEST_CLASSIC.racial).forEach(function (id) { const r = PRIEST_CLASSIC.racial[id]; if (h.race && r.races.indexOf(h.race) !== -1 && h.level >= r.level && h.skills.indexOf(id) === -1) h.skills.push(id); });
    });
  }
  /* Талант «Дух воздаяния» (адаптация): в Classic жрец после смерти 10 с лечит бесплатно; в автобое — два бесплатных лечения самым раненым союзникам в момент смерти. */
  function priestRedemption(st, h) {
    if (!h.spiritRedemption || h.sorUsed) return;
    h.sorUsed = true;
    emit(st, { t: 'skill', src: h.id, skill: 'pheal' });
    log(st, h.name + ': «Дух воздаяния» — последнее лечение', 'skill');
    alive(st.heroes).filter(function (x) { return x !== h && !x.dummy; }).sort(function (a, b) { return pct(a) - pct(b); }).slice(0, 2).forEach(function (x) { heal(st, h, x, h.healPow * 1.2, { noCrit: true }); });
  }
  /* После удара заклинанием Тьмы: Затмение (оглушение), Плетение теней (уязвимость к Тьме). */
  function priestShadowHit(st, h, t) {
    const T = h.wt || {};
    if (!t || t.hp <= 0) return;
    if (T.blackout && !t.boss && st.rnd() < 0.02 * T.blackout) { addEffect(t, { kind: 'stun', turns: 2, src: h.id, name: 'Затмение', icon: '🌑' }); emit(st, { t: 'debuff', tgt: t.id }); }
    if (T.shadowweaving && st.rnd() < 0.2 * T.shadowweaving) {
      const w = t.effects.find(function (f) { return f.kind === 'shweave'; });
      if (w) { w.stacks = Math.min(5, w.stacks + 1); w.turns = 5; } else addEffect(t, { kind: 'shweave', amt: 0.03, stacks: 1, turns: 5, src: h.id, name: 'Плетение теней', icon: '🕸️' });
    }
  }
  /* Контроль над разумом (Classic 30; владелец 2026-12-08/10): гуманоид не выше уровня жреца и не босс бьёт своих, пока жрец держит контроль;
     жрец в это время сам не действует (Classic: поддерживаемое заклинание). Отряд подконтрольного не бьёт; враг, которого он ударил, отвечает ему (как в Classic).
     Жрец отпускает контроль: через 4 своих хода (Classic: до 60 с), когда врагов кроме подконтрольного не осталось, жреца оглушили,
     у него меньше 35% ХП или лекарю надо срочно лечить. После контроля враг дерётся как прежде. */
  const MIND_CONTROL = { turns: 4, selfPct: 0.35, urgent: 0.25, dmg: 0.8 };
  function mcRelease(st, h, why) {
    const e = h.mcHold ? byId(st, h.mcHold) : null; h.mcHold = null; h.mcTurns = 0;
    if (e) { e.effects = e.effects.filter(function (f) { return !(f.kind === 'mc' && f.src === h.id); }); st.enemies.forEach(function (x) { if (x.mcAgg === e.id) x.mcAgg = null; }); if (e.hp > 0) log(st, h.name + ': контроль снят — ' + e.name + (why ? ' (' + why + ')' : ''), 'info'); }
  }
  /* Ход жреца, который держит контроль: true — держит и пропускает ход, false — отпустил и ходит как обычно. */
  function priestMcHold(st, h) {
    if (!h.mcHold) return false;
    const e = byId(st, h.mcHold), others = alive(st.enemies).filter(function (x) { return x !== e; });
    let why = '';
    if (!e || e.hp <= 0 || !e.effects.some(function (f) { return f.kind === 'mc' && f.src === h.id; })) why = 'цели нет';
    else if (!others.length) why = 'врагов больше нет';
    else if (h.effects.some(function (f) { return f.kind === 'stun'; })) why = 'жрец оглушён';
    else if (pct(h) < MIND_CONTROL.selfPct) why = 'жрец ранен';
    else if (h.mcTurns >= MIND_CONTROL.turns) why = 'время вышло';
    else if (h.role === 'heal' && !h.neutralTraining) { const need = healNeedy(st, h, alive(st.heroes)); if (need.length && need[0].after < MIND_CONTROL.urgent) why = 'надо лечить'; }
    if (why) { mcRelease(st, h, why); return false; }
    h.mcTurns++;
    emit(st, { t: 'eskill', src: h.id, id: 'mc', name: SKILLS.mindcontrol.name, icon: SKILLS.mindcontrol.icon });
    log(st, h.name + ' держит контроль: ' + e.name, 'info');
    return true;
  }
  /* Ход врага под контролем: бьёт своего — того, кого добивает отряд (меньше всего ХП). Своих не осталось — контроль спадает, враг ходит сам. */
  function mcEnemyAct(st, e) {
    const f = e.effects.find(function (x) { return x.kind === 'mc'; }); if (!f) return false;
    const o = alive(st.enemies).filter(function (x) { return x !== e; }).sort(function (a, b) { return a.hp - b.hp; })[0];
    const h = byId(st, f.src);
    if (!o || !h || h.hp <= 0) { if (h && h.mcHold === e.id) mcRelease(st, h, o ? 'жрец пал' : 'врагов больше нет'); else e.effects = e.effects.filter(function (x) { return x !== f; }); return false; }
    emit(st, { t: 'eskill', src: e.id, id: 'mcact', name: 'Под контролем', icon: SKILLS.mindcontrol.icon });
    log(st, e.name + ' (под контролем) бьёт: ' + o.name, 'skill');
    damage(st, e, o, MIND_CONTROL.dmg); /* Classic: под контролем атакует на 25% реже */
    if (o.hp > 0) o.mcAgg = e.id; /* Classic: враг отвечает тому, кто его бьёт */
    return true;
  }
  /* Ход врага, которого бьёт подконтрольный: отвечает ему простым ударом, пока контроль держится (адаптация: без своих приёмов). */
  function mcRetaliate(st, e) {
    if (!e.mcAgg) return false;
    const m = byId(st, e.mcAgg);
    if (!m || m.hp <= 0 || !m.effects.some(function (f) { return f.kind === 'mc'; })) { e.mcAgg = null; return false; }
    log(st, e.name + ' отвечает: ' + m.name, 'info');
    damage(st, e, m, 1.0);
    return true;
  }
  /* Один ИИ на всех жрецов (Свет и Послушание — лекарь, Тьма и учебный набор — боец, который лечит себя сам). */
  function priestTurn(st, h) {
    const foes = alive(st.enemies); if (!foes.length) return; h.prTurn = (h.prTurn || 0) + 1;
    const T = h.wt || {}, healer = !h.neutralTraining && h.role === 'heal', sf = !!h.shadowform;
    const t = focusEnemy(st), multi = foes.length >= 2, low = lowestAlly(st), allies = alive(st.heroes).filter(function (x) { return !x.dummy || healer; });
    const has = function (s) { return h.skills.indexOf(s) !== -1; };
    const holySpell = function (s) { return PRIEST_CLASSIC.holy.indexOf(s) !== -1; };
    const sk = function (s) {
      if (!has(s) || h.cd[s]) return false;
      if (sf && holySpell(s)) return false; /* Облик Тьмы: заклинания Света недоступны (Classic) */
      const c = priestManaCost(h, s);
      if (c && h.maxMana && h.mana < c) { h.oomHit = true; return false; }
      return true;
    };
    const go = function (s) { return !!use(st, h, s); }; /* use(): цена с учётом Внутреннего сосредоточения, затем priestSpend снимает эффект */
    const crit = function (s) { return (T.holyspec && holySpell(s) ? 0.01 * T.holyspec : 0) + (T.forceofwill && s !== 'renew' && ['lesserheal', 'pheal', 'flashheal', 'prayer', 'greatheal'].indexOf(s) === -1 ? 0.01 * T.forceofwill : 0) + (h.ifNow ? 0.25 : 0); };
    const healMul = function (s) { return (1 + 0.02 * (T.spiritualhealing || 0)) * (1 + 0.01 * (T.spiritualguidance || 0)) * (s === 'pheal' || s === 'greatheal' ? 1 + 0.02 * (T.divinefury || 0) : 1); };
    /* Заклинания лечения: Сосредоточенное исцеление с шансом спасает от сбитого каста. */
    const healCast = function (s, x, mult, opt) {
      const saved = h.pushNow; if (saved && T.healfocus && st.rnd() < 0.35 * T.healfocus) h.pushNow = false;
      const r = heal(st, h, x, h.healPow * mult * healMul(s), Object.assign({ critBonus: crit(s), insp: s === 'flashheal' || s === 'pheal' || s === 'prayer' || s === 'greatheal' }, opt || {}));
      h.pushNow = saved; return r;
    };
    const hit = function (s, x, mult, opt) {
      const r = damage(st, h, x, mult, Object.assign({ type: 'magic', skill: s, critBonus: crit(s), threatBonus: PRIEST_CLASSIC.shadow.indexOf(s) !== -1 && T.shadowaffinity ? 1 - [0.08, 0.16, 0.25][T.shadowaffinity - 1] : 1 }, opt || {}));
      if (PRIEST_CLASSIC.shadow.indexOf(s) !== -1) priestShadowHit(st, h, x);
      return r;
    };
    const myDot = function (x, name) { return x.effects.some(function (f) { return f.kind === 'dot' && f.src === h.id && f.name === name; }); };
    const attackers = foes.filter(function (e) { return e.aggro === h.id; });
    const others = allies.filter(function (x) { return x !== h && !x.pet && !x.dummy; });
    const fearable = function (list) { return list.filter(function (e) { return !e.boss && !e.effects.some(function (f) { return f.kind === 'stun'; }); }); };
    const finish = function () { h.ifNow = false; };
    if (h.pushNow && hasEff(h, 'focused')) h.pushNow = false; /* талант «Мученичество» */
    /* Слово силы: Стойкость — первый ход боя: видимый каст, бафф всему отряду, у двух жрецов не складывается (В23).
       Адаптация: каст хода не тратит — как Боевой крик воина сейчас (В7–В8); в Classic баффы вешают до боя. */
    if (!h.fortDone && sk('pwf')) {
      h.fortDone = true;
      if (!allies.some(function (x) { return x.effects.some(function (f) { return f.kind === 'fort'; }); })) {
        go('pwf');
        const amt = PRIEST_CLASSIC.fort * (1 + 0.15 * (T.impfort || 0)), b = SKILLS.pwf;
        st.heroes.forEach(function (x) { if (x.dummy || x.hp <= 0) return; const add = Math.round(x.maxHp * amt); x.maxHp += add; x.hp += add; x.effects.push({ kind: 'fort', turns: 999, src: h.id, name: b.name, icon: b.icon, permanent: true, desc: '+' + Math.round(amt * 100) + '% к максимуму ХП до конца боя' }); });
        emit(st, { t: 'buff', tgt: h.id });
        log(st, h.name + ': «Слово силы: Стойкость» на весь отряд', 'skill');
      }
    }
    h.fortDone = true;
    /* Внутреннее сосредоточение хода не тратит: перед большим лечением или Взрывом разума. */
    if (sk('innerfocus') && !hasEff(h, 'innerfocus') && ((healer && low && pct(low) < 0.65) || (!healer && sk('mindblast')))) { use(st, h, 'innerfocus'); addEffect(h, { kind: 'innerfocus', turns: 3, src: h.id, name: SKILLS.innerfocus.name, icon: SKILLS.innerfocus.icon }); emit(st, { t: 'buff', tgt: h.id }); }
    /* Свои беды: Отчаянная молитва, Благодать Элуны, Уход в тень, Ментальный крик, щит на себя. */
    if (sk('desperate') && pct(h) < 0.55) { go('desperate'); heal(st, h, h, h.maxHp * 0.35, { noCrit: true }); return finish(); }
    if (sk('elunegrace') && pct(h) < 0.7 && attackers.some(function (e) { return e.type !== 'magic'; })) { go('elunegrace'); addEffect(h, { kind: 'dodge', amt: 0.10, turns: 3, src: h.id, name: SKILLS.elunegrace.name, icon: SKILLS.elunegrace.icon }); emit(st, { t: 'buff', tgt: h.id }); return finish(); }
    const scareMe = fearable(attackers);
    const scareAll = fearable(foes);
    const nearMe = scareMe.filter(function (e) { return e.near === h.id && !(e.approach > 0) && !heldByHeroes(e); });
    if (sk('pscream') && (scareMe.length >= 2 || (nearMe.length && pct(h) < 0.75) || (healer && low && pct(low) < 0.6 && scareAll.length >= 2))) {
      go('pscream'); if (T.imppscream) h.cd.pscream = Math.max(1, h.cd.pscream - T.imppscream);
      /* Classic: ранг 1 (14 ур.) пугает 2 врагов, ранг 2 (28) — 3; сначала тех, кто бьёт жреца, затем самых сильных. */
      const scared = scareMe.concat(scareAll.filter(function (e) { return scareMe.indexOf(e) === -1; }).sort(function (a, b) { return b.atk - a.atk; })).slice(0, h.level >= 28 ? 3 : 2);
      scared.forEach(function (e) { addEffect(e, { kind: 'stun', fear: true, turns: 2, src: h.id, name: SKILLS.pscream.name, icon: SKILLS.pscream.icon }); });
      emit(st, { t: 'debuff', tgt: scared[0].id }); log(st, h.name + ': «Ментальный крик» — враги в страхе', 'skill'); return finish();
    }
    /* Уход в тень — когда враг бьёт жреца или угроза жреца у врага близка к верхней (вот-вот сорвёт), а рядом есть кому держать. */
    const nearTop = foes.some(function (e) { if (!e.threat || e.aggro === h.id) return false; const mine = e.threat[h.id] || 0, top = Math.max.apply(null, Object.keys(e.threat).map(function (k) { return e.threat[k]; }).concat([0])); return mine > 0 && mine >= top * 0.7; });
    if (sk('fade') && (attackers.length || nearTop) && others.length) {
      go('fade'); if (T.impfade) h.cd.fade = Math.max(1, h.cd.fade - T.impfade);
      foes.forEach(function (e) { if (e.threat && e.threat[h.id]) e.threat[h.id] *= PRIEST_CLASSIC.fade; });
      emit(st, { t: 'buff', tgt: h.id }); return finish();
    }
    const shieldOn = function (x) { if (!sk('pws') || !x || hasEff(x, 'shield') || hasEff(x, 'weakened')) return false; go('pws'); addEffect(x, { kind: 'shield', amt: absorbOf(h, 'pws', Math.round(h.healPow * PRIEST_CLASSIC.shield * (1 + 0.05 * (T.imppws || 0)))), turns: 3, src: h.id, name: 'Щит', icon: '🔵' }); addEffect(x, { kind: 'weakened', turns: 3, src: h.id, name: 'Ослабленная душа', icon: '💤' }); emit(st, { t: 'buff', tgt: x.id }); return true; };
    const bestHeal = function (x, urgent, deficit) {
      /* Мало маны (меньше 35%) — Малое исцеление дешевле (как понижение ранга в Classic). Владелец 2026-12-10 (прогноз лекаря): если до
         безопасных 80% ХП не хватает меньше, чем даёт Малое исцеление, — оно (как выбор ранга по ране в Classic). */
      if (h.maxMana && h.mana < h.maxMana * 0.35 && sk('lesserheal')) { go('lesserheal'); healCast('lesserheal', x, 0.7); return true; }
      if (!urgent && deficit != null && deficit <= h.healPow * 0.7 * healMul('lesserheal') && sk('lesserheal')) { go('lesserheal'); healCast('lesserheal', x, 0.7); return true; }
      /* Великое исцеление (40): большая рана без спешки — когда до 80% не хватает больше, чем даёт Исцеление. */
      if (!urgent && deficit != null && deficit > h.healPow * 1.2 * healMul('pheal') && sk('greatheal')) { go('greatheal'); healCast('greatheal', x, 1.6); return true; }
      if (urgent && sk('flashheal')) { go('flashheal'); healCast('flashheal', x, 0.9); return true; }
      if (sk('pheal')) { go('pheal'); healCast('pheal', x, 1.2); return true; }
      if (sk('lesserheal')) { go('lesserheal'); healCast('lesserheal', x, 0.7); return true; }
      return false;
    };
    if (attackers.length && pct(h) < 0.6 && shieldOn(h)) return finish();
    /* Снятие недугов (владелец 2026-12-10): болезнь — Излечение (14), с 32 — Устранение (ещё 3 хода болезни не ложатся); магия — Рассеивание (18). */
    const dirtyOf = function (x) { return x.effects.find(function (f) { return String(f.src || '').charAt(0) !== 'h' && ((f.disease && (has('curedisease') || has('abolishdisease'))) || (f.magic && !f.disease && has('dispelmagic'))); }); };
    const cleanse = function () {
      const x = allies.find(function (a) { return !a.dummy && dirtyOf(a); }); if (!x) return false;
      const f = dirtyOf(x), id = f.disease ? (has('abolishdisease') ? 'abolishdisease' : 'curedisease') : 'dispelmagic';
      if (!sk(id)) return false;
      go(id); x.effects = x.effects.filter(function (q) { return q !== f; });
      if (id === 'abolishdisease') addEffect(x, { kind: 'abolish', turns: 3, src: h.id, name: SKILLS.abolishdisease.name, icon: SKILLS.abolishdisease.icon });
      emit(st, { t: 'buff', tgt: x.id }); log(st, h.name + ': «' + SKILLS[id].name + '» снимает «' + f.name + '» с ' + x.name, 'skill'); return true;
    };
    /* Подлечивание не-лекарем в отряде (владелец 2026-12-05: «прист … видит, что кто-то проседает, накидывает на него хил»): союзник ниже 40% ХП —
       щит или лечение, не чаще раза в 2 хода; в одиночку жрец по-прежнему лечит только себя. */
    if (!healer && others.length && !(h.offHealAt > h.prTurn - 2)) {
      const x = allies.filter(function (a) { return !a.pet && !a.dummy; }).sort(function (a, b) { return pct(a) - pct(b); })[0];
      if (x && pct(x) < OFF_HEAL.pct && (shieldOn(x) || bestHeal(x, true))) { h.offHealAt = h.prTurn; return finish(); }
    }
    /* Боец лечит себя прямым лечением только в крайнем случае (ниже 35% ХП, не чаще раза в 3 хода): иначе лечение меньше входящего урона и бой не кончается. */
    if (!healer && pct(h) < 0.35 && !(h.selfHealAt > h.prTurn - 3) && bestHeal(h, true)) { h.selfHealAt = h.prTurn; return finish(); }
    if (!healer && attackers.length && pct(h) < 0.8 && sk('renew') && !hasEff(h, 'hot', h.id)) { go('renew'); hot(st, h, h, 'renew', h.healPow * PRIEST_CLASSIC.renew * (1 + 0.05 * (T.imprenew || 0)) * healMul('renew'), 3); emit(st, { t: 'buff', tgt: h.id }); return finish(); }
    if (healer) {
      /* Владелец 2026-12-09/10: лечит, если по прогнозу до следующего хода жреца кто-то окажется ниже 50% ХП (healNeedy, 150);
         иначе — баффы, контроль и урон. Самому слабому по прогнозу: ниже 25% — щит или быстрое лечение, групповое — когда в беде двое-трое. */
      const need = healNeedy(st, h, allies), n = need.length, x = n ? need[0].x : null, after = n ? need[0].after : 1;
      if (n && after < 0.25 && (shieldOn(x) || bestHeal(x, true))) return finish();
      if (cleanse()) return finish();
      if (n) {
        if (sk('prayer') && n >= 3) { go('prayer'); allies.forEach(function (a) { healCast('prayer', a, 0.65); }); return finish(); }
        if (sk('prayer') && n >= 2 && allies.filter(function (a) { return pct(a) < 0.75; }).length >= 3) { go('prayer'); allies.forEach(function (a) { healCast('prayer', a, 0.65); }); return finish(); }
        if (sk('holynova') && n >= 2 && !shackleUp(st)) { go('holynova'); allies.forEach(function (a) { healCast('holynova', a, 0.4); }); alive(st.enemies).forEach(function (e) { hit('holynova', e, 0.5, { threatBonus: 0.5 }); }); return finish(); }
        if (sk('lightwell') && n >= 2) { go('lightwell'); need.slice(0, 3).forEach(function (o) { hot(st, h, o.x, 'lightwell', h.healPow * 0.35 * healMul('lightwell'), 3); }); emit(st, { t: 'buff', tgt: h.id }); return finish(); }
        /* Великое исцеление (владелец 2026-12-10): дорогое, когда цель резко проседает — по ней бьют на 15% ХП за круг или по прогнозу
           ниже 40%, но время на долгий каст есть (не ниже 35%) и маны от 35%. */
        if (sk('greatheal') && after >= 0.35 && (need[0].inc >= x.maxHp * 0.15 || after < 0.4) && (0.8 - after) * x.maxHp > h.healPow * 1.2 * healMul('pheal') && (!h.maxMana || h.mana >= h.maxMana * 0.35)) { go('greatheal'); healCast('greatheal', x, 1.6); return finish(); }
        if (need[0].inc > 0 && shieldOn(x)) return finish();
        if (after >= 0.4 && sk('renew') && !hasEff(x, 'hot', h.id)) { go('renew'); hot(st, h, x, 'renew', h.healPow * PRIEST_CLASSIC.renew * (1 + 0.05 * (T.imprenew || 0)) * healMul('renew'), 3); emit(st, { t: 'buff', tgt: x.id }); return finish(); }
        if (bestHeal(x, after < 0.35 || need[0].inc >= x.maxHp * 0.25, Math.max(0, (0.8 - after) * x.maxHp))) return finish(); /* срочно: ниже 35% по прогнозу или удары на четверть ХП — Быстрое исцеление */
      }
      if (sk('divinespirit')) { const ds = allies.filter(function (a) { return a.maxMana && !hasEff(a, 'dspirit'); }).sort(function (a, b) { return (b.role === 'heal') - (a.role === 'heal'); })[0]; if (ds) { go('divinespirit'); ds.effects.push({ kind: 'dspirit', turns: 999, src: h.id, name: SKILLS.divinespirit.name, icon: SKILLS.divinespirit.icon, permanent: true, desc: 'мана восстанавливается на 30% быстрее' }); emit(st, { t: 'buff', tgt: ds.id }); return finish(); } }
      if (sk('powerinf')) { const al = allies.filter(function (a) { return a !== h && a.role === 'dd'; }).sort(function (a, b) { return b.atk - a.atk; })[0]; if (al && !hasEff(al, 'pi')) { go('powerinf'); addEffect(al, { kind: 'pi', turns: 3, src: h.id, name: SKILLS.powerinf.name, icon: SKILLS.powerinf.icon }); emit(st, { t: 'buff', tgt: al.id }); return finish(); } }
      /* Маны меньше трети в отряде — жрец бережёт её для лечения. */
      if (h.maxMana && h.mana < h.maxMana * HEAL_AI.dpsMana && others.length) return finish();
    }
    if (!healer && cleanse()) return finish();
    /* Контроль над разумом (владелец 2026-12-10: «может работать, если имеет смысл»): самый сильный гуманоид (не босс, не выше уровня жреца).
       Врагов двое — они дерутся между собой; больше — только если остальных держит отряд и на жреца никто не идёт (иначе третий бьёт жреца,
       лучше разбираться самому). ХП жреца от 50%, лекарю по прогнозу лечить некого. */
    const mcC = foes.length >= 2 && foes.length <= 3 && !h.mcHold && pct(h) >= 0.5 && !(healer && healNeedy(st, h, allies).length) ? foes.filter(function (e) { return !e.boss && creatureOf(e) === 'humanoid' && (e.level || 0) <= h.level && !hasEff(e, 'stun') && !heldOff(e); }).sort(function (a, b) { return b.atk - a.atk; })[0] : null;
    const mcT = mcC && (foes.length === 2 || foes.every(function (e) { return e === mcC || (e.aggro && e.aggro !== h.id); })) ? mcC : null;
    if (mcT && sk('mindcontrol')) { go('mindcontrol'); addEffect(mcT, { kind: 'mc', turns: 99, src: h.id, name: SKILLS.mindcontrol.name, icon: SKILLS.mindcontrol.icon }); h.mcHold = mcT.id; h.mcTurns = 0; emit(st, { t: 'debuff', tgt: mcT.id }); log(st, h.name + ': «Контроль над разумом» — ' + mcT.name + ' бьёт своих', 'skill'); return finish(); }
    /* Сковывание нежити (20): вторая нежить (не босс, не цель отряда) — до 3 ходов в оковах; урон их снимает, отряд её не бьёт, пока есть другие. Одна за раз (Classic). */
    /* Владелец 2026-12-10: контроль — при 2–3 врагах; при 4 и больше отряд заливает площадью, жрец не сковывает. */
    const shk = foes.length >= 2 && foes.length <= 3 && !foes.some(function (e) { return e.effects.some(function (f) { return f.shackle && f.src === h.id; }); }) ? foes.filter(function (e) { return !e.boss && e !== t && creatureOf(e) === 'undead' && !hasEff(e, 'stun') && !heldOff(e); }).sort(function (a, b) { return b.atk - a.atk; })[0] : null;
    if (shk && sk('shackle')) { go('shackle'); addEffect(shk, { kind: 'stun', brk: true, shackle: true, turns: 3, src: h.id, name: SKILLS.shackle.name, icon: SKILLS.shackle.icon }); emit(st, { t: 'debuff', tgt: shk.id }); log(st, h.name + ': «Сковывание нежити» — ' + shk.name + ' в оковах', 'skill'); return finish(); }
    const caster = foes.filter(function (e) { return !e.boss && WARRIOR_CLASSIC.casters.indexOf(e.ai) !== -1 && !hasEff(e, 'silence') && !hasEff(e, 'stun'); }).sort(function (a, b) { return b.atk - a.atk; })[0];
    if (caster && sk('psilence')) { go('psilence'); addEffect(caster, { kind: 'silence', turns: 2, src: h.id, name: SKILLS.psilence.name, icon: SKILLS.psilence.icon }); emit(st, { t: 'debuff', tgt: caster.id }); return finish(); }
    if (sk('vampembrace') && !hasEff(h, 'vemb')) { go('vampembrace'); addEffect(h, { kind: 'vemb', turns: 4, src: h.id, name: SKILLS.vampembrace.name, icon: SKILLS.vampembrace.icon }); emit(st, { t: 'buff', tgt: h.id }); return finish(); }
    const swp = function () { if (!sk('swp') || myDot(t, SKILLS.swp.name) || pct(t) <= 0.25) return false; go('swp'); addEffect(t, { kind: 'dot', mult: 0.5, turns: 3 + (T.impswp || 0), src: h.id, name: SKILLS.swp.name, icon: SKILLS.swp.icon, skill: 'swp' }); emit(st, { t: 'debuff', tgt: t.id }); return true; };
    const holyFire = function () { if (!sk('holyfire') || myDot(t, SKILLS.holyfire.name)) return false; go('holyfire'); hit('holyfire', t, 2.0); if (t.hp > 0) addEffect(t, { kind: 'dot', mult: 0.8, turns: 3, src: h.id, name: SKILLS.holyfire.name, icon: SKILLS.holyfire.icon, skill: 'holyfire' }); return true; };
    const smite = function () { if (!sk('smiteh')) return false; go('smiteh'); hit('smiteh', t, 1.2); return true; };
    /* Лекарь бьёт Светом (Священный огонь, Кара) и вешает Слово Тьмы: Боль; Взрыв разума и Пытка разума — у бойца. */
    if (healer) { if (swp() || holyFire() || smite()) return finish(); return finish(); }
    if (swp()) return finish();
    if (sk('mindblast')) { go('mindblast'); hit('mindblast', t, 1.7); if (T.impmindblast && h.cd.mindblast > 1 && st.rnd() < 0.15 * T.impmindblast) h.cd.mindblast--; return finish(); }
    if (sk('mindflay')) { go('mindflay'); for (let i = 0; i < 3 && t.hp > 0; i++) hit('mindflay', t, 0.4); if (t.hp > 0) addEffect(t, { kind: 'slow', amt: 0.3, turns: 2, src: h.id, name: SKILLS.mindflay.name, icon: SKILLS.mindflay.icon }); return finish(); }
    if (holyFire()) return finish();
    if (sk('starshards')) { go('starshards'); for (let i = 0; i < 3 && t.hp > 0; i++) hit('starshards', t, 0.5); return finish(); }
    if (smite()) return finish();
    return finish();
  }
