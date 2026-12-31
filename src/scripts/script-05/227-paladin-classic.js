  /* Паладин по Classic 1.12 целиком (владелец 2026-12-05: «паладин целиком … без полумер», «делаем пала до 60»). Образец — жрец (225).
     Умения тренера одинаковы у всех спеков и до 10 (уровни — warcraft.wiki.gg «Paladin abilities (Classic)», 2026-12-05).
     Не переносятся: Искупление (воскрешение — только у легендарных героев), Чувство нежити, призыв коней, Божественное вмешательство,
     латы (40) и «великие» благословения (в автобое не отличаются от обычных).
     Адаптации к автобою (ход ≈ 6 с Classic):
     — ауры: у паладина одна, весь бой, на весь отряд; одинаковые ауры двух паладинов не складываются. Свою ауру главному герою выбирает
       игрок (поле сохранения aura), остальным — ИИ по роли без повтора ауры другого паладина; с гибелью паладина его аура пропадает;
     — благословения: первый ход паладина, видимый каст без траты хода (как Стойкость жреца, В23), по одному от каждого паладина на союзника:
       Могущество — ближнему бою и охотникам, Мудрость — лекарям и заклинателям; второй паладин даёт другое (Короли, Спасение, Свет);
     — печати: одна на паладине, 5 ходов; Правосудие (в Classic вне общего восстановления) хода не тратит: снимает печать и обрушивает её силу;
     — каст Света небес, Вспышки Света, Молота гнева, Гнева небес и Изгнания нежити сбивается ударом вплотную (как у дальних заклинателей). */
  /* Ауры в набор не входят (владелец 2026-12-06: «как у вара стойки»): аура — состояние спека на весь бой, см. PALADIN_AURA_LEVEL. */
  const PALADIN_TRAINER = [["holylight", 1], ["crusader", 1], ["judgement", 4], ["bmight", 4], ["divprot", 6], ["sealcrusader", 6], ["hoj", 8], ["purify", 8],
    ["layhands", 10], ["bprot", 10], ["bwisdom", 14], ["rf", 16], ["bfreedom", 18], ["exorcism", 20], ["flash", 20], ["sealjustice", 22],
    ["turnundead", 24], ["bsalv", 26], ["seallight", 30], ["divshield", 34], ["sealwisdom", 38], ["blight", 40],
    ["cleanse", 42], ["hammer", 44], ["bsacrifice", 46], ["holywrath", 50]];
  /* Владелец 2026-12-06: Возложение рук, Божественная защита и щит — не каждый бой, а заряжаются боями (как час перезарядки в Classic ≈ раз за подземелье).
     Сколько боёв нужно после применения; счётчик ведёт интерфейс (запись персонажа), в бой приходит party[i].fightCharges. */
  const PALADIN_FIGHT_CHARGE = Object.freeze({ layhands: 5, divprot: 2, divshield: 2 });
  const PALADIN_CLASSIC = {
    heal: { tank: 0.3, other: 0.2, big: 0.95, spare: 0.3, look: 4, dps: 0.85 }, /* tankNeedy (150) */
    parry: 0.05, parryLevel: 8, block: 0.05,
    /* Числа Ауры благочестия и воздаяния, благословений, печатей, Правосудий и Святого щита — ранги Classic (CLASSIC_SPELLS, build_classic_data.py). */
    conc: 0.35, sanct: 0.10,
    /* Ауры сопротивления (владелец 2026-12-06): по одной на спек в паузе тренера 50–60 — Свет: Тьма 52, Воздаяние: лёд 55, Защита: огонь 58;
       бафф перед каждым боем как крик воина; одинаковые от двух паладинов не складываются. Ранги: +45, с 60 +60 (Classic до 60). */
    resAuras: { shadowaura: { school: 'shadow', level: 52, spec: 'holy' }, frostaura: { school: 'frost', level: 55, spec: 'ret' }, fireaura: { school: 'fire', level: 58, spec: 'prot' } }, resRanks: [[52, 45], [60, 60]],
    /* Благословения Classic держатся 5 мин = 50 кругов по 6 с (владелец 2026-12-13: короткие, в долгом бою их обновляют). */
    blessTurns: 50,
    /* Длительности Classic, секунды (VMaNGOS spell_template 1.12 и SpellDuration): Молот правосудия 853/5588/5589/10308, Изгнание нежити
       2878/5627/10326, Покаяние 20066, оглушение Печати справедливости 20170, Отмщение 20050, Возмездие 67, Непоколебимость 20128,
       Улучшенное возложение рук 20233 (броня предметов +15/30%), Благословение свободы 1044, Благосклонность защитника +3 с за ранг. */
    secs: Object.freeze({ hoj: [[8, 3], [24, 4], [40, 5], [54, 6]], turnundead: [[24, 10], [38, 15], [52, 20]], repentance: 6, sealjustice: 2, vengeance: 8, vindication: 10, redoubt: 10, layhands: 120, freedom: 10, freedomRank: 3, seal: 30 }),
    salv: 0.7,
    /* Печать — 30 с = 5 ходов; срабатываний в минуту (spell_proc_event MaNGOS): Повиновение 7, Свет и Мудрость 20 (не чаще раза в 3 с), Справедливость 5.
       Урон Праведности за удар (подсказка ранга «от X до Y»): X — одноручное 1,5 с, Y — двуручное 4 с, между ними — по скорости. Правосудие — 10 с,
       удары паладина его продлевают. */
    jor: 1.0, socPpm: 7, vindPpm: 3, /* 9452: spell_proc_event VMaNGOS, ppmRate 3 */ solPpm: 20, sojPpm: 5, sorFast: 1.5, sorSlow: 4, judgeSecs: 10,
    holylight: 1.6, flash: 0.85, exorcism: 2.2, hammer: 2.0, holywrath: 1.2, hshockHeal: 1.3, hshockDmg: 1.4, 
    forbear: 10, bopTurns: 2, offHealGap: 2 * ROUND_TURNS,
    undead: ['undead', 'demon'], cast: ['holylight', 'flash', 'hammer', 'holywrath', 'turnundead'] };
  /* Ауры (владелец 2026-12-06): работает та, что больше всего подходит спеку; ауры сопротивления убраны. Уровни тренера Classic;
     Аура святости — талант Воздаяния. Второй паладин в отряде берёт следующую по списку своего спека: одинаковые не складываются. */
  const PALADIN_AURA_IDS = ['devotion', 'retaura', 'concaura', 'sanctaura'];
  const PALADIN_AURA_LEVEL = { devotion: 1, retaura: 16, concaura: 22 };
  const PALADIN_AURA_PREF = { holy: ['concaura', 'devotion', 'retaura'], prot: ['devotion', 'retaura', 'concaura'], ret: ['sanctaura', 'retaura', 'devotion', 'concaura'] };
  const PALADIN_SEAL_IDS = ['crusader', 'sealcrusader', 'sealjustice', 'seallight', 'sealwisdom', 'seal'];
  const PALADIN_BLESS_IDS = ['bmight', 'bwisdom', 'bsalv', 'blight', 'bkings', 'bsanct'];
  const PALADIN_PERMANENT = [
    { id: 'parry', kind: 'passive', name: 'Парирование', icon: '🤺', level: PALADIN_CLASSIC.parryLevel, desc: '5% шанс парировать удар ближнего боя' }];
  function rankAt(ranks, level) { let v = 0; ranks.forEach(function (r) { if (level >= r[0]) v = r[1]; }); return v; }
  function paladinAuraKnownAt(level, T) { return PALADIN_AURA_IDS.filter(function (id) { return id === 'sanctaura' ? !!(T && T.sanctaura) : level >= PALADIN_AURA_LEVEL[id]; }); }
  function paladinAuraKnown(h) { return paladinAuraKnownAt(h.level, h.neutralTraining ? null : h.wt); }
  function paladinAuraPrefOf(spec) { return PALADIN_AURA_PREF[spec] || ['devotion', 'retaura', 'concaura']; }
  /* Сила ауры паладина h (с талантами). */
  function paladinAuraValue(h, id) {
    const T = h.wt || {};
    if (id === 'devotion') return Math.round(classicRankOf(h, 'devotion').armor * (1 + 0.05 * (T.impdevotion || 0)));
    if (id === 'retaura') return classicRankOf(h, 'retaura').dmg * (1 + 0.25 * (T.impretaura || 0));
    if (id === 'concaura') return PALADIN_CLASSIC.conc + 0.05 * (T.impconc || 0);
    if (id === 'sanctaura') return PALADIN_CLASSIC.sanct;
    return 0;
  }
  function paladinAuraDesc(id, v) {
    if (id === 'devotion') return 'Броня отряда +' + v + ' на весь бой';
    if (id === 'retaura') return 'Враг, ударивший героя отряда вплотную, получает ' + Math.round(v) + ' урона Светом за удар';
    if (id === 'concaura') return 'Удары по отряду сбивают касты на ' + Math.round(v * 100) + '% реже';
    if (id === 'sanctaura') return 'Урон Светом всего отряда +' + Math.round(v * 100) + '%';
    return '';
  }
  /* Аура паладина: выбор игрока до боя (prep.aura, владелец 2026-12-23), если она выучена и не занята; иначе первая выученная по списку спека,
     не занятая другим паладином. */
  function paladinAuraPick(st, h, taken) {
    const known = paladinAuraKnown(h), pick = h.prep && h.prep.aura;
    if (known.indexOf(pick) !== -1 && !taken[pick]) return pick;
    return paladinAuraPrefOf(h.neutralTraining ? null : h.spec).find(function (id) { return known.indexOf(id) !== -1 && !taken[id]; }) || null;
  }
  /* Для окна героя и книги (как стойки воина): аура спека сейчас и следующая лучшая с её уровнем (серой до него). */
  function paladinAuraList(spec, training, level, talents, pick) { /* pick — выбор игрока до боя */
    const lv = Number.isInteger(level) ? level : 1, T = training ? null : talents || null, pref = paladinAuraPrefOf(training ? null : spec);
    const known = paladinAuraKnownAt(lv, T), now = pref.find(function (id) { return known.indexOf(id) !== -1; });
    const best = training ? now : pref.find(function (id) { return id !== 'sanctaura' || (T && T.sanctaura); });
    const item = function (id) { const v = paladinAuraValue({ level: Math.max(lv, PALADIN_AURA_LEVEL[id] || lv), wt: T || {} }, id);
      return { id: id, kind: 'aura', name: SKILLS[id].name, icon: SKILLS[id].icon, level: PALADIN_AURA_LEVEL[id] || TALENT_CFG.specLevel, desc: paladinAuraDesc(id, v) }; };
    if (PALADIN_AURA_IDS.indexOf(pick) !== -1 && (pick === 'sanctaura' || known.indexOf(pick) !== -1)) return [item(pick)];
    const out = [item(now)]; if (best && best !== now) out.push(item(best));
    return out;
  }
  function paladinApplyAura(st, h, id) {
    const v = paladinAuraValue(h, id), sk = SKILLS[id];
    h.auraNow = id;
    st.heroes.forEach(function (x) {
      if (x.dummy || x.hp <= 0) return;
      const f = { kind: 'aura', aura: id, amt: v, turns: 999, src: h.id, name: sk.name, icon: sk.icon, permanent: true, desc: paladinAuraDesc(id, v) };
      if (id === 'devotion') { x.armorValue = (x.armorValue || 0) + v; f.armorAdd = v; }
      x.effects.push(f);
    });
    log(st, h.name + ': «' + sk.name + '»', 'skill');
  }
  /* Паладин погиб — его аура пропадает (Classic). Благословения остаются до конца боя. */
  function paladinDown(st, h) {
    if (!h.auraNow && !h.resAuraOn) return;
    st.heroes.forEach(function (x) {
      x.effects = x.effects.filter(function (f) {
        if ((f.kind !== 'aura' && f.kind !== 'resaura') || f.src !== h.id) return true;
        if (f.armorAdd) x.armorValue = Math.max(0, (x.armorValue || 0) - f.armorAdd);
        if (f.resAdd && x.resist) f.schools.forEach(function (sc) { x.resist[sc] = Math.max(0, (x.resist[sc] || 0) - f.resAdd); });
        return false;
      });
    });
    h.auraNow = null; h.resAuraOn = false;
  }
  /* Аура сопротивления своего спека: первый ход паладина, хода не тратит; если такую же уже держит другой паладин — не повторяет. */
  function paladinResAura(st, h) {
    const A = PALADIN_CLASSIC.resAuras, taken = {};
    st.heroes.forEach(function (x) { x.effects.forEach(function (f) { if (f.kind === 'resaura') taken[f.aura] = true; }); });
    const known = Object.keys(A).filter(function (id) { return h.skills.indexOf(id) !== -1 && h.level >= A[id].level && !taken[id]; });
    if (!known.length) return;
    const id = known[0];
    const v = rankAt(PALADIN_CLASSIC.resRanks, h.level), sk = SKILLS[id], sc = A[id].school;
    h.resAuraOn = true;
    st.heroes.forEach(function (x) {
      if (x.dummy || x.hp <= 0) return;
      x.resist = Object.assign({}, x.resist || {}); x.resist[sc] = (x.resist[sc] || 0) + v;
      x.effects.push({ kind: 'resaura', aura: id, resAdd: v, schools: [sc], turns: 999, src: h.id, name: sk.name, icon: sk.icon, permanent: true, desc: 'Сопротивление: ' + MAGIC_SCHOOLS[sc].toLowerCase() + ' +' + v + ' до конца боя' });
    });
    emit(st, { t: 'skill', src: h.id, skill: id }); emit(st, { t: 'buff', tgt: h.id });
    log(st, h.name + ': «' + sk.name + '»', 'skill');
  }
  function auraOn(u, id) { return u && u.effects && u.effects.find(function (f) { return f.kind === 'aura' && f.aura === id; }); }
  function paladinClassicSetup(st, opts) {
    const pals = st.heroes.filter(function (h) { return h.cls === 'paladin' && !h.pet && !h.dummy; });
    if (!pals.length) return;
    st.pal = true;
    pals.forEach(function (h) {
      const p = opts.party[st.heroes.indexOf(h)] || {};
      if (h.level >= PALADIN_CLASSIC.parryLevel) h.parryBase = (h.parryBase || 0) + PALADIN_CLASSIC.parry;
      if (h.ai === 'paladin_prot') h.shieldBlock = hasShield(h); /* Classic: блок — только со щитом */
      /* Сила лечения у Защиты, Воздаяния и учебного набора — от силы лечения Света ×0,7 (как у жреца Тьмы). */
      if (!h.healPow) h.healPow = heroStats('paladin', 'holy', h.level, p.statBonuses).rawHeal * OFF_HEAL.ddHeal * (h.primaryMultiplier || 1);
      if (h.role === 'tank' && h.skills.indexOf('rf') !== -1) {
        const T = h.wt || {}; h.rfMul = 1 + 0.6 * (1 + [0, 0.16, 0.33, 0.5][T.imprf || 0]);
        h.effects.push({ kind: 'rf', turns: 999, src: h.id, name: SKILLS.rf.name, icon: SKILLS.rf.icon, permanent: true, desc: 'Угроза паладина ×' + (Math.round(h.rfMul * 100) / 100) });
      }
      /* Classic: печать накладывают до боя, первый удар уже с ней. Лекарь — мудрость или свет, иначе праведность. */
      const s0 = (h.role === 'heal' ? ['sealwisdom', 'seallight', 'crusader'] : ['crusader']).find(function (id) { return h.skills.indexOf(id) !== -1; });
      if (s0) h.effects.push({ kind: 'pseal', seal: s0, sec: PALADIN_CLASSIC.secs.seal, src: h.id, name: SKILLS[s0].name, icon: SKILLS[s0].icon });
    });
    /* Ауры: сначала у кого аура выбрана игроком, дальше по порядку героев в отряде, каждый паладин — лучшую свободную для своего спека; одинаковые не складываются. */
    const taken = {}, chose = function (h) { return !!(h.prep && h.prep.aura); };
    pals.filter(chose).concat(pals.filter(function (h) { return !chose(h); })).forEach(function (h) {
      const id = paladinAuraPick(st, h, taken); if (!id) return; taken[id] = true; paladinApplyAura(st, h, id);
    });
  }
  /* Благословения: кому что (по роли), по одному от паладина на союзника, одинаковые от двух паладинов не складываются. */
  function paladinBlessRole(x) {
    if (x.role === 'heal') return 'mana';
    if (x.cls === 'mage' || x.cls === 'warlock' || x.cls === 'priest' || x.cls === 'hunter') return 'mana'; /* охотник: Могущество Classic — только сила атаки ближнего боя */
    if (x.cls === 'druid' && !x.beast) return 'mana';
    return 'phys';
  }
  function paladinBlessFor(st, h, x) {
    const has = function (id) { return h.skills.indexOf(id) !== -1; };
    const own = function (id) { return x.effects.some(function (f) { return f.kind === 'bless' && f.bless === id; }); };
    const tank = st.heroes.some(function (y) { return y.role === 'tank' && y.hp > 0 && !y.pet && !y.dummy; });
    const main = paladinBlessRole(x) === 'mana' ? 'bwisdom' : 'bmight';
    /* Самое сильное из известных: танку — неприкосновенность, короли, могущество; бойцу — могущество (сила атаки ранга больше, чем дают +10%
       характеристик), короли; лекарю — мудрость, короли; заклинателю — короли, мудрость. Второй паладин даёт следующее по списку (спасение не танкам, если в отряде есть танк; свет). */
    const order = x.role === 'tank' ? ['bsanct', 'bkings', 'bmight', 'blight'] : main === 'bmight' ? ['bmight', 'bkings', tank ? 'bsalv' : null, 'blight'] : x.role === 'heal' ? ['bwisdom', 'bkings', tank ? 'bsalv' : null, 'blight'] : ['bkings', 'bwisdom', tank ? 'bsalv' : null, 'blight'];
    return order.find(function (id) { return id && has(id) && !own(id); }) || null;
  }
  function paladinBlessValue(h, id) {
    const T = h.wt || {};
    if (id === 'bsalv') return PALADIN_CLASSIC.salv;
    const r = classicRankOf(h, id);
    if (id === 'bmight') return Math.round(r.ap * (1 + 0.04 * (T.impmight || 0)));
    if (id === 'bwisdom') return Math.round(r.mp5 * (1 + 0.10 * (T.impwisdom || 0)));
    return id === 'bkings' ? r.pct / 100 : id === 'bsanct' ? r.reduce : r.hl;
  }
  function paladinBlessDesc(h, id, v) {
    const r = classicRankOf(h, id) || {};
    return { bmight: 'Сила атаки ближнего боя +' + v, bwisdom: '+' + v + ' маны каждые 5 с', bsalv: 'Угроза ×' + v, blight: 'Свет небес лечит на ' + r.hl + ' больше, Вспышка Света — на ' + r.fl,
      bkings: 'Все характеристики +' + Math.round(v * 100) + '%', bsanct: 'Урон каждого удара −' + v + '; блок наносит врагу ' + r.block + ' урона Светом' }[id];
  }
  function paladinBless(st, h, x, id) {
    const v = paladinBlessValue(h, id), sk = SKILLS[id];
    const f = { kind: 'bless', bless: id, amt: v, turns: PALADIN_CLASSIC.blessTurns, src: h.id, name: sk.name, icon: sk.icon, desc: paladinBlessDesc(h, id, v) + ' (5 мин)' };
    x.effects.push(f);
    const r = classicRankOf(h, id);
    if (id === 'bmight') { if (x.classic) x.classic.ap += v; }
    else if (id === 'bwisdom') { f.add = v * TURN_SEC / 5 * (x.manaUnit || 1); x.palWisdom = (x.palWisdom || 0) + f.add; } /* маны за ход в единицах маны героя */
    else if (id === 'bsalv') x.threatMult = (x.threatMult || 1) * v;
    else if (id === 'blight') x.palLight = { holylight: r.hl, flash: r.fl };
    else if (id === 'bkings') paladinKings(x, v);
    else if (id === 'bsanct') { x.palSanct = v; x.palSanctBlock = r.block; }
  }
  /* Благословение королей: все характеристики ×1,1, и всё, что добавлено потом, — тоже (heroAddStats, 223); v = 0 — снято. */
  function paladinKings(x, v) {
    const s = x.classic && x.classic.stats, k = (1 + v) / (1 + (x.palKings || 0)) - 1; x.palKings = 0;
    if (s) heroAddStats(x, { str: s.str * k, agi: s.agi * k, sta: s.sta * k, int: (s.int || 0) * k, spi: s.spi * k }, true);
    x.palKings = v;
  }
  /* Благословение истекло (120, startTurn): его прибавки снимаются. */
  function paladinUnbless(x, f) {
    const id = f.bless, v = f.amt;
    if (id === 'bmight') { if (x.classic) x.classic.ap -= v; }
    else if (id === 'bwisdom') x.palWisdom = Math.max(0, x.palWisdom - f.add);
    else if (id === 'bsalv') x.threatMult /= v;
    else if (id === 'blight') x.palLight = null;
    else if (id === 'bkings') paladinKings(x, 0);
    else if (id === 'bsanct') x.palSanct = 0;
  }
  /* Первый ход паладина: благословения отряду, ход не тратится; мана — средняя цена одного (владелец 2026-12-13: в отличие от долгих баффов
     других классов благословения не бесплатны — они короткие, в долгом бою паладин обновляет их, paladinTurn). Владелец 2026-12-13, карточка Б:
     в начале боя благословения времени хода не тратят (бафф отряда — часть игры паладина, белые удары идут); обновление в бою — ГКД (use). */
  function paladinBlessAll(st, h) {
    h.blessDone = true;
    const given = {};
    st.heroes.forEach(function (x) { if (x.dummy || x.pet || x.hp <= 0) return; const id = paladinBlessFor(st, h, x); if (id) { paladinBless(st, h, x, id); (given[id] = given[id] || []).push(x); } });
    const ids = Object.keys(given); if (!ids.length) return;
    const c = ids.reduce(function (a, id) { return a + (manaCostOf(h, id) || 0); }, 0) / ids.length;
    if (h.maxMana) h.mana = Math.max(0, h.mana - Math.round(c));
    ids.forEach(function (id) { emit(st, { t: 'skill', src: h.id, skill: id }); });
    emit(st, { t: 'buff', tgt: h.id });
    log(st, h.name + ': благословения на отряд', 'skill');
  }
  /* Цена маны: Благословение (Benediction) удешевляет печати и Правосудие. */
  function paladinManaCost(h, skill) {
    const c = manaCostOf(h, skill); if (!c || !h || h.cls !== 'paladin') return c;
    const T = h.wt || {};
    if (T.benediction && (skill === 'judgement' || PALADIN_SEAL_IDS.indexOf(skill) !== -1)) return c * (1 - 0.03 * T.benediction);
    return c;
  }
  function paladinHealMul(T, s) { return s === 'holylight' || s === 'flash' ? 1 + 0.04 * (T.healinglight || 0) : 1; } /* одно в бою и после него (mendSpell, 180) */
  function sealOf(h) { return h.effects.find(function (f) { return f.kind === 'pseal'; }); }
  function paladinUndead(e) { return PALADIN_CLASSIC.undead.indexOf(creatureOf(e)) !== -1; }
  function forbearance(x) { return x.effects.some(function (f) { return f.kind === 'forbear'; }); }
  /* Невосприимчивость: Божественная защита и щит — ко всему урону, Благословение защиты — к физическому. */
  function paladinImmune(tgt, type) {
    return tgt.effects.some(function (f) { return (f.kind === 'divine') || (f.kind === 'bop' && type !== 'magic'); });
  }
  function paladinNoAttack(u) { return u.effects && u.effects.some(function (f) { return f.noAttack; }); }
  /* Удары оружием в событии автоатаки паладина за его секунды и печать на них. */
  function paladinSwings(h, opt) { return (opt.secs === undefined ? TURN_SEC : opt.secs) / (mainSpeed(h) * swingSlowOf(h)); }
  /* Урон Печати праведности за одно событие: удары × урон ранга при скорости оружия. */
  function paladinSorDmg(h, opt) {
    const C = PALADIN_CLASSIC, r = classicRankOf(h, 'crusader').swing, w = h.classic && h.classic.main, sp = mainSpeed(h), two = w && w.type === 'twoHand';
    return paladinSwings(h, opt) * (two ? CLASSIC.rankAmount(r.max, h.level) * sp / C.sorSlow : CLASSIC.rankAmount(r.min, h.level) * sp / C.sorFast);
  }
  /* Печать воина Света: сила атаки ранга (Улучшенная +5% за ранг). «На 40% быстрее, но слабее» — урон в секунду от скорости не меняется. */
  function paladinSealAP(h) { const s = sealOf(h); return s && s.seal === 'sealcrusader' ? CLASSIC.rankAmount(classicRankOf(h, 'sealcrusader').ap, h.level) * (1 + 0.05 * ((h.wt && h.wt.impsotc) || 0)) : 0; }
  /* Правосудие воина Света: «урон Светом до +N» — по коэффициенту заклинания (spellCoef, 060); удар печати — 0,1 за удар, как сила заклинаний. */
  function paladinHolyTaken(src, opt) {
    if (opt.refl) return 0;
    if (opt.seal) return opt.sealHits || 0.29; /* Праведность — 0,1 за удар; Повиновение — 0,29 */
    const s = opt.skill || src.curSkill, d = CLASSIC_SPELLS[s], r = d && CLASSIC.spellRank(d.ranks, src.level), c = r ? spellCoef(s, r).d : 0;
    return c || 1.5 / 3.5;
  }
  /* Урон: благословения, ауры, печати и таланты паладина (только в бою с паладином, st.pal). */
  function paladinDmgMod(st, src, tgt, opt, type, school, amt) {
    let m = 1;
    if (src.side === 'hero') {
      if (school === 'holy') {
        const sa = auraOn(src, 'sanctaura'); if (sa) m *= 1 + sa.amt;
        const jc = tgt.effects.find(function (f) { return f.kind === 'jotc'; }); if (jc && !opt.dot) amt += jc.amt * paladinHolyTaken(src, opt);
      }
      if (src.cls === 'paladin' && !opt.refl) {
        const T = src.wt || {};
        const vg = src.effects.find(function (f) { return f.kind === 'pveng'; }); if (vg && (type !== 'magic' || school === 'holy')) m *= 1 + vg.amt;
        if (opt.auto && type !== 'magic') {
          if (T.onehand && !holdsTwoHand(src)) m *= 1 + 0.02 * T.onehand;
          if (T.twohand && holdsTwoHand(src)) m *= 1 + 0.02 * T.twohand;
        }
      }
    }
    if (src.side === 'enemy') { const vd = src.effects.find(function (f) { return f.kind === 'vind'; }); if (vd) m *= 1 - vd.amt; }
    amt *= m;
    /* Благословение неприкосновенности: −N с каждого удара (белые удары старых врагов за ход — по скорости их оружия). */
    if (tgt.side === 'hero' && tgt.palSanct && src.side === 'enemy' && !opt.dot) amt = Math.max(0, amt - tgt.palSanct * (opt.blow || type === 'magic' ? 1 : atkSwings(src)));
    return amt;
  }
  /* Лечение: Благословение света на цели — число ранга к Свету небес и Вспышке Света. */
  function paladinHealMod(st, src, tgt, opt, amt) { return amt + (opt.palLight && tgt.palLight ? tgt.palLight[opt.palLight] || 0 : 0); }
  /* Прямой урон без формулы (Око за око, Благословение жертвенности). */
  function paladinFixedHit(st, src, tgt, amt, fx) {
    if (!tgt || tgt.hp <= 0) return 0;
    amt = Math.max(0, Math.min(tgt.hp, Math.round(amt))); if (!amt) return 0;
    tgt.hp -= amt;
    if (src.side === 'hero') src.stats.dmg += amt; if (tgt.side === 'hero') tgt.stats.taken += amt;
    if (src.side === 'hero' && tgt.side === 'enemy') addThreat(tgt, src, amt * (src.threatMult || 1));
    emit(st, { t: 'dmg', src: src.id, tgt: tgt.id, amt: amt, absorbed: 0, crit: false, dot: false, auto: false, fx: fx });
    if (tgt.hp <= 0) { if (tgt.cls === 'paladin') paladinDown(st, tgt); kill(st, tgt); }
    return amt;
  }
  /* Благословение жертвенности: число ранга с каждого удара по союзнику берёт паладин. Возвращает урон, оставшийся союзнику. */
  function paladinSacrifice(st, src, tgt, amt) {
    const f = tgt.effects.find(function (x) { return x.kind === 'bsac'; }); if (!f) return amt;
    const pal = byId(st, f.src); if (!pal || pal.hp <= 0 || pal === tgt || paladinImmune(pal, 'phys')) return amt;
    const take = Math.min(amt, f.amt); if (!take) return amt;
    paladinFixedHit(st, src, pal, Math.min(take, pal.hp - 1), SKILLS.bsacrifice.name);
    return amt - take;
  }
  /* Блок щитом паладина-танка: базовый шанс, Святой щит, Непоколебимость (Redoubt), Предчувствие. */
  function paladinBlockChance(tgt) {
    let c = PALADIN_CLASSIC.block + (tgt.blockBonus || 0);
    tgt.effects.forEach(function (f) { if (f.kind === 'hshield' || f.kind === 'redoubt') c += f.amt; });
    return c;
  }
  function paladinBlocked(st, tgt, src) {
    const hs = tgt.effects.find(function (f) { return f.kind === 'hshield'; });
    if (hs) { if (src.hp > 0) damage(st, tgt, src, 1, { flat: classicRankOf(tgt, 'holyshield').dmg, type: 'magic', school: 'holy', refl: true, noCrit: true, threatBonus: 1.2, fx: SKILLS.holyshield.name }); if (--hs.charges <= 0) tgt.effects = tgt.effects.filter(function (f) { return f !== hs; }); }
    const rd = tgt.effects.find(function (f) { return f.kind === 'redoubt'; }); if (rd && --rd.charges <= 0) tgt.effects = tgt.effects.filter(function (f) { return f !== rd; });
    if (tgt.palSanct && src.hp > 0) { const b = tgt.effects.find(function (f) { return f.kind === 'bless' && f.bless === 'bsanct'; }); const pal = b && byId(st, b.src); if (pal && pal.hp > 0) damage(st, tgt, src, 1, { flat: tgt.palSanctBlock, type: 'magic', school: 'holy', refl: true, noCrit: true, fx: SKILLS.bsanct.name }); }
  }
  /* После удара: печати (удар оружием паладина), Правосудия на цели (удары отряда), Аура воздаяния, Око за око, Месть, Возмездие. */
  function paladinAfterHit(st, src, tgt, opt, type, crit, dealt) {
    if (dealt > 0 && tgt.hp > 0 && tgt.effects.some(function (f) { return f.wake; })) tgt.effects = tgt.effects.filter(function (f) { return !f.wake; }); /* Покаяние: урон будит */
    if (opt.refl || opt.dot) return;
    if (src.side === 'hero' && tgt.side === 'enemy' && tgt.hp > 0 && opt.auto) {
      const jl = tgt.effects.find(function (f) { return f.kind === 'jol'; }); if (jl && src.hp > 0) { const pal = byId(st, jl.src); if (pal) heal(st, pal, src, jl.amt, { noCrit: true, exact: true, fx: 'Правосудие Света' }); }
      const jw = tgt.effects.find(function (f) { return f.kind === 'jow'; }); if (jw && src.maxMana) src.mana = Math.min(src.maxMana, src.mana + jw.amt * (src.manaUnit || 1));
    }
    if (src.cls === 'paladin' && src.side === 'hero' && tgt.side === 'enemy') {
      const T = src.wt || {};
      if (crit && T.vengeance) addEffect(src, { kind: 'pveng', amt: 0.03 * T.vengeance, sec: PALADIN_CLASSIC.secs.vengeance, src: src.id, name: 'Отмщение', icon: '😠' });
      if ((opt.auto || opt.weapon) && type !== 'magic' && !opt.seal && tgt.hp > 0) {
        const ppm = function (n) { return n * (opt.secs === undefined ? TURN_SEC : opt.secs) / 60; }; /* срабатываний за секунды удара */
        if (T.vindication && st.rnd() < ppm(PALADIN_CLASSIC.vindPpm)) addEffect(tgt, { kind: 'vind', amt: 0.03 * T.vindication, sec: PALADIN_CLASSIC.secs.vindication, src: src.id, name: 'Возмездие', icon: '⚖️' });
        const sl = sealOf(src); tgt.effects.forEach(function (f) { if ((f.kind === 'jotc' || f.kind === 'jol' || f.kind === 'jow') && f.src === src.id) f.sec = Math.max(f.sec, f.full); }); /* Classic: удары паладина продлевают его Правосудие */
        if (sl) {
          if (sl.seal === 'crusader') damage(st, src, tgt, 1 + 0.03 * (T.impsor || 0), { flat: paladinSorDmg(src, opt), sealHits: 0.1 * paladinSwings(src, opt), type: 'magic', school: 'holy', seal: true, noCrit: true, fx: SKILLS.crusader.name });
          else if (sl.seal === 'seal' && st.rnd() < ppm(PALADIN_CLASSIC.socPpm)) damage(st, src, tgt, classicRankOf(src, 'seal').pct / 100 * (1 + 0.02 * (holdsTwoHand(src) && T.twohand || 0)), { flat: classicHit(st, src, { real: true }, tgt), type: 'magic', school: 'holy', seal: true, fx: SKILLS.seal.name });
          else if (sl.seal === 'sealjustice' && !stunImmune(tgt) && st.rnd() < ppm(PALADIN_CLASSIC.sojPpm)) { addEffect(tgt, { kind: 'stun', sec: stunSecs(tgt, PALADIN_CLASSIC.secs.sealjustice, 'trigger'), src: src.id, name: SKILLS.sealjustice.name, icon: SKILLS.sealjustice.icon }); emit(st, { t: 'debuff', tgt: tgt.id }); }
          else if (sl.seal === 'seallight') heal(st, src, src, classicRankOf(src, 'seallight').heal * Math.min(paladinSwings(src, opt), ppm(PALADIN_CLASSIC.solPpm)), { noCrit: true, exact: true, fx: SKILLS.seallight.name });
          else if (sl.seal === 'sealwisdom' && src.maxMana) src.mana = Math.min(src.maxMana, src.mana + classicRankOf(src, 'sealwisdom').gain * Math.min(paladinSwings(src, opt), ppm(PALADIN_CLASSIC.solPpm)) * (src.manaUnit || 1));
        }
      }
    }
    if (tgt.side === 'hero' && src.side === 'enemy' && src.hp > 0) {
      if (type !== 'magic') { const ra = auraOn(tgt, 'retaura'); const pal = ra && byId(st, ra.src); if (pal && pal.hp > 0) damage(st, pal, src, opt.blow ? 1 : atkSwings(src), { flat: ra.amt, type: 'magic', school: 'holy', refl: true, noCrit: true, fx: SKILLS.retaura.name }); }
      if (crit && type === 'magic' && tgt.cls === 'paladin' && tgt.wt && tgt.wt.eyeforaneye && dealt > 0) paladinFixedHit(st, tgt, src, Math.min(dealt * 0.15 * tgt.wt.eyeforaneye, tgt.maxHp * 0.5), 'Око за око');
    }
  }
  /* Полученный критический удар: Расплата (лишняя автоатака) и Непоколебимость (блок). */
  function paladinCritTaken(st, h) {
    const T = h.wt || {};
    if (T.reckoning && st.rnd() < 0.2 * T.reckoning) h.extraAuto = true;
    if (T.redoubt) addEffect(h, { kind: 'redoubt', amt: 0.06 * T.redoubt, charges: 5, sec: PALADIN_CLASSIC.secs.redoubt, src: h.id, name: 'Непоколебимость', icon: '🛡️' });
  }
  /* Концентрация: аура сосредоточенности бережёт каст от сбития. */
  /* Улучшенная аура сосредоточенности (20254…): союзники под аурой ещё и противятся немоте — 5% за ранг. */
  function paladinSilenceWard(st, u) { const a = auraOn(u, 'concaura'), p = a && byId(st, a.src); return p ? 0.05 * specTalentRank(p, 'impconc') : 0; }
  function paladinKeepCast(st, tgt) { const a = auraOn(tgt, 'concaura'); return !!a && st.rnd() < a.amt; }

  /* Один ИИ на всех паладинов: Свет (лекарь), Защита (танк), Воздаяние и учебный набор до 10 (боец, лечит себя и подлечивает отряд). */
  function paladinTurn(st, h) {
    const foes = alive(st.enemies); if (!foes.length) return; if (!h.turnStep) h.paTurn = (h.paTurn || 0) + 1;
    const T = h.wt || {}, C = PALADIN_CLASSIC, healer = !h.neutralTraining && h.role === 'heal', tank = !h.neutralTraining && h.role === 'tank';
    const has = function (s) { return h.skills.indexOf(s) !== -1; };
    const sk = function (s) {
      if (!has(s) || h.cd[s] || castElse(h, s)) return false;
      const c = paladinManaCost(h, s);
      if (c && h.maxMana && h.mana < c) { h.oomHit = true; return false; }
      return true;
    };
    const pushed = h.pushNow;
    const go = function (s) { h.pushNow = C.cast.indexOf(s) !== -1 ? pushed && !(T.spiritualfocus && (s === 'holylight' || s === 'flash') && st.rnd() < 0.14 * T.spiritualfocus) : false; return !!use(st, h, s); };
    const done = function () { h.pushNow = false; };
    const allies = alive(st.heroes).filter(function (x) { return !x.dummy; }), people = allies.filter(function (x) { return !x.pet; });
    const low = people.slice().sort(function (a, b) { return pct(a) - pct(b); })[0];
    const others = people.filter(function (x) { return x !== h; });
    const attackers = foes.filter(function (e) { return e.aggro === h.id; });
    const t = tank ? tankTarget(st, h) : focusEnemy(st);
    const holyCrit = 0.01 * (T.holypower || 0);
    const healMul = function (s) { return paladinHealMul(T, s); };
    const healCast = function (s, x, mult) {
      const ev = st.events.length;
      heal(st, h, x, h.healPow * mult * healMul(s), { critBonus: holyCrit, palLight: s });
      const e = st.events.slice(ev).find(function (q) { return q.t === 'heal' && q.src === h.id; });
      if (e && e.crit && T.illumination && h.maxMana && st.rnd() < 0.2 * T.illumination) h.mana = Math.min(h.maxMana, h.mana + (manaCostOf(h, s) || 0)); /* Просветление */
    };
    /* Освящение (26573…20924): весь урон ранга — за 8 с, пока враги стоят на земле. */
    const consecrate = function () { const d = classicRankOf(h, 'pconsecrate').dur; foes.forEach(function (e) { addEffect(e, { kind: 'dot', mult: CLASSIC_SPELL_PARTS.pconsecrate.o, sec: d, dur: d, threatBonus: h.role === 'tank' ? 1.5 : 1, src: h.id, name: SKILLS.pconsecrate.name, icon: SKILLS.pconsecrate.icon, skill: 'pconsecrate' }); emit(st, { t: 'debuff', tgt: e.id }); }); };
    const holyHit = function (s, x, mult, opt) { return damage(st, h, x, mult, Object.assign({ type: 'magic', school: 'holy', skill: s, critBonus: holyCrit }, opt || {})); };
    /* Первый ход: благословения отряду, хода не тратят. */
    if (!h.blessDone) { paladinBlessAll(st, h); paladinResAura(st, h); }
    /* Невосприимчивость себе: Божественный щит (34), Божественная защита (6). */
    if (attackers.length && pct(h) < 0.3 && !forbearance(h)) {
      const id = sk('divshield') ? 'divshield' : sk('divprot') ? 'divprot' : null;
      if (id) { go(id); addEffect(h, { kind: 'divine', noAttack: true, turns: id === 'divshield' ? 2 : 1, src: h.id, name: SKILLS[id].name, icon: SKILLS[id].icon }); addEffect(h, { kind: 'forbear', turns: C.forbear, src: h.id, name: 'Воздержанность', icon: '⏳' }); emit(st, { t: 'buff', tgt: h.id }); log(st, h.name + ': «' + SKILLS[id].name + '»', 'skill'); return done(); }
    }
    /* Возложение рук: союзник (или сам паладин) ниже 20% ХП. */
    /* Лекарь при живом танке бережёт его для танка и себя: раз за бой и вся мана (владелец 2026-12-30: «танка держать главное»). */
    const guard = healer && tankOf(people), dying = guard ? [guard, h].find(function (a) { return pct(a) < 0.2; }) : low && pct(low) < 0.2 ? low : null;
    if (sk('layhands') && dying) {
      go('layhands'); heal(st, h, dying, h.maxHp, { noCrit: true, exact: true }); if (h.maxMana) h.mana = 0; /* Classic: вся мана паладина */
      if (T.implayhands) addEffect(dying, { kind: 'armorup', items: true, amt: 0.15 * T.implayhands, sec: C.secs.layhands, src: h.id, name: 'Улучшенное возложение рук', icon: '🤲' });
      log(st, h.name + ': «Возложение рук» — ' + dying.name + ' здоров', 'skill'); return done();
    }
    /* Благословение защиты: не танку ниже 30% ХП, которого бьют физически. */
    if (sk('bprot')) {
      const x = others.concat([h]).filter(function (a) { return a.role !== 'tank' && pct(a) < 0.3 && !forbearance(a) && foes.some(function (e) { return e.aggro === a.id && e.type !== 'magic'; }); }).sort(function (a, b) { return pct(a) - pct(b); })[0];
      if (x) { go('bprot'); if (T.guardiansfavor) cdCut(h, 'bprot', 60 * T.guardiansfavor); addEffect(x, { kind: 'bop', noAttack: true, turns: C.bopTurns + (h.level >= 38 ? 1 : 0), src: h.id, name: SKILLS.bprot.name, icon: SKILLS.bprot.icon }); addEffect(x, { kind: 'forbear', turns: C.forbear, src: h.id, name: 'Воздержанность', icon: '⏳' }); emit(st, { t: 'buff', tgt: x.id }); return done(); }
    }
    /* Благословение свободы: союзник ближнего боя в корнях или замедлен. */
    if (sk('bfreedom')) {
      const x = people.find(function (a) { return a.effects.some(function (f) { return (f.kind === 'root' || f.kind === 'slow') && String(f.src || '').charAt(0) !== 'h'; }); });
      if (x) { go('bfreedom'); x.effects = x.effects.filter(function (f) { return !((f.kind === 'root' || f.kind === 'slow') && String(f.src || '').charAt(0) !== 'h'); }); addEffect(x, { kind: 'freedom', sec: C.secs.freedom + C.secs.freedomRank * (T.guardiansfavor || 0), src: h.id, name: SKILLS.bfreedom.name, icon: SKILLS.bfreedom.icon }); emit(st, { t: 'buff', tgt: x.id }); return done(); }
    }
    /* Очищение: яд и болезнь (с 42 — и магия). */
    const cleanseOf = function (x) { return x.effects.find(function (f) { return (f.poison || f.disease || (f.magic && worthDispel(f) && has('cleanse'))) && String(f.src || '').charAt(0) !== 'h'; }); };
    const dirty = people.find(function (x) { return cleanseOf(x); });
    if (dirty) { const id = has('cleanse') ? 'cleanse' : 'purify'; if (sk(id)) { go(id); const f = cleanseOf(dirty); dirty.effects = dirty.effects.filter(function (q) { return q !== f; }); emit(st, { t: 'buff', tgt: dirty.id }); log(st, h.name + ': «' + SKILLS[id].name + '» снимает «' + f.name + '» с ' + dirty.name, 'skill'); return done(); } }
    /* Божественное одобрение — хода не тратит, перед большим лечением. */
    if (healer && sk('divinefavor') && !hasEff(h, 'favor') && low && pct(low) < 0.5) { use(st, h, 'divinefavor'); addEffect(h, { kind: 'favor', sec: null, src: h.id, name: SKILLS.divinefavor.name, icon: SKILLS.divinefavor.icon }); emit(st, { t: 'buff', tgt: h.id }); }
    /* Правосудие хода не тратит (Classic: вне общего восстановления): снимает печать и обрушивает её силу. */
    const judge = function (x) {
      const sl = sealOf(h); if (!sl || !x || x.hp <= 0 || !sk('judgement')) return false;
      if (sl.seal === 'sealjustice') return false; /* Правосудие справедливости в автобое ничего не даёт */
      const saved = h.pushNow; h.pushNow = false; use(st, h, 'judgement'); h.pushNow = saved;
      if (T.impjudgement) cdCut(h, 'judgement', T.impjudgement);
      h.effects = h.effects.filter(function (f) { return f !== sl; });
      const mk = function (kind, secs, extra) { addEffect(x, Object.assign({ kind: kind, sec: secs, full: secs, src: h.id, name: 'Правосудие: ' + SKILLS[sl.seal].name.replace('Печать ', ''), icon: SKILLS.judgement.icon }, extra)); emit(st, { t: 'debuff', tgt: x.id }); };
      if (sl.seal === 'crusader') holyHit('judgement', x, C.jor * (1 + 0.03 * (T.impsor || 0)), { threatBonus: tank ? 1.5 : 1 });
      else if (sl.seal === 'seal') { const r = classicRankOf(h, 'seal'), a = spellAvg(x.effects.some(function (f) { return f.kind === 'stun'; }) ? r.judgeStun : r.judge, h.level); holyHit('judgement', x, 1, { flat: a.avg * (1 + a.spread * (2 * st.rnd() - 1)) }); }
      else if (sl.seal === 'sealcrusader') mk('jotc', C.judgeSecs, { amt: classicRankOf(h, 'sealcrusader').jholy * (1 + 0.05 * (T.impsotc || 0)) });
      else if (sl.seal === 'seallight') mk('jol', C.judgeSecs + 10 * (T.lastingjudgement || 0), { amt: classicRankOf(h, 'seallight').jheal });
      else if (sl.seal === 'sealwisdom') mk('jow', C.judgeSecs + 10 * (T.lastingjudgement || 0), { amt: classicRankOf(h, 'sealwisdom').jmana });
      return true;
    };
    const sealUp = function (id) { if (!sk(id)) return false; go(id); h.effects = h.effects.filter(function (f) { return f.kind !== 'pseal'; }); addEffect(h, { kind: 'pseal', seal: id, sec: C.secs.seal, src: h.id, name: SKILLS[id].name, icon: SKILLS[id].icon }); emit(st, { t: 'buff', tgt: h.id }); return true; };
    const jotcOn = function (x) { return x && x.effects.some(function (f) { return f.kind === 'jotc'; }); };
    const mainSeal = function () {
      if (healer) return ['sealwisdom', 'seallight', 'crusader'].find(function (s) { return has(s); });
      return has('seal') ? 'seal' : 'crusader';
    };
    /* Лечение: лекарь — по ранам; остальные подлечивают союзника ниже 40% ХП (не чаще раза в 2 хода), себя — ниже 35% (раз в 3 хода). */
    const bestHeal = function (x, urgent) {
      if (h.maxMana && h.mana < h.maxMana * 0.3 && sk('flash')) { go('flash'); healCast('flash', x, C.flash); return true; }
      if (!urgent && sk('flash') && pct(x) > 0.5) { go('flash'); healCast('flash', x, C.flash); return true; }
      if (sk('holylight')) { go('holylight'); healCast('holylight', x, C.holylight); return true; }
      if (sk('flash')) { go('flash'); healCast('flash', x, C.flash); return true; }
      return false;
    };
    if (healer) {
      /* Владелец 2026-12-09/10: лечит, если по прогнозу до следующего хода паладина кто-то окажется ниже 50% ХП (healNeedy, 150), иначе бьёт и контролит. */
      const need = tankOf(people) ? tankNeedy(st, h, people, C.heal) : healNeedy(st, h, people), x = need.length ? need[0].x : null, after = need.length ? need[0].after : 1;
      if (x && sk('hshock') && after < 0.35) { go('hshock'); healCast('hshock', x, C.hshockHeal); return done(); }
      if (x && bestHeal(x, after < 0.35)) return done();
      if (sk('pconsecrate') && foes.length >= 2 && !shackleUp(st) && h.maxMana && h.mana >= h.maxMana * (others.length ? C.heal.dps : 0.5) && !paladinNoAttack(h)) { go('pconsecrate'); consecrate(); return done(); }
    } else if (hasEff(h, 'divine') || !h.offHealAt || h.offHealAt <= h.paTurn - C.offHealGap) {
      const x = people.filter(function (a) { return a !== h; }).sort(function (a, b) { return pct(a) - pct(b); })[0];
      if (x && pct(x) < OFF_HEAL.pct && bestHeal(x, true)) { h.offHealAt = h.paTurn; return done(); }
      /* Под Божественным щитом бить нельзя — лечится, пока щит держит. */
      if ((hasEff(h, 'divine') ? pct(h) < 0.8 : pct(h) < 0.35 && !(h.selfHealAt > h.paTurn - 3 * ROUND_TURNS)) && bestHeal(h, true)) { h.selfHealAt = h.paTurn; h.offHealAt = h.paTurn; return done(); }
    }
    /* Благословение истекло (50 ходов) — паладин обновляет его за ману в свой ход, одно за ход. */
    const rebless = people.map(function (x) { return x.effects.some(function (f) { return f.kind === 'bless' && f.src === h.id; }) ? null : [x, paladinBlessFor(st, h, x)]; }).find(function (r) { return r && r[1] && sk(r[1]); });
    if (rebless) { go(rebless[1]); paladinBless(st, h, rebless[0], rebless[1]); emit(st, { t: 'buff', tgt: rebless[0].id }); return done(); }
    /* Под щитом или защитой паладин не бьёт: только лечение выше. */
    if (paladinNoAttack(h)) return done();
    /* Святой щит у танка, которого бьют. */
    if (tank && hasShield(h) && sk('holyshield') && attackers.length && !hasEff(h, 'hshield')) { go('holyshield'); const hr = classicRankOf(h, 'holyshield'); addEffect(h, { kind: 'hshield', amt: hr.chance / 100, charges: hr.charges, sec: hr.secs, src: h.id, name: SKILLS.holyshield.name, icon: SKILLS.holyshield.icon }); emit(st, { t: 'buff', tgt: h.id }); return done(); }
    /* Контроль: Молот правосудия, Покаяние (гуманоид), Изгнание нежити — враг, который бьёт не танка, или самый сильный; босса — только Молот. */
    const free = function (e) { return !e.boss && !e.effects.some(function (f) { return f.kind === 'stun'; }); };
    const stunnable = function (e) { return !stunImmune(e) && !hasEff(e, 'stun'); };
    const loose = foes.filter(function (e) { const v = byId(st, e.aggro); return stunnable(e) && v && v.side === 'hero' && v.role !== 'tank' && v !== h; }).sort(function (a, b) { return b.atk - a.atk; });
    const strongest = foes.filter(stunnable).sort(function (a, b) { return b.atk - a.atk; })[0];
    const ctl = loose[0] || (healer ? (low && pct(low) < 0.9 ? strongest : null) : strongest);
    if (sk('turnundead')) { const u = loose.filter(free).concat(foes.filter(free)).find(function (e) { return creatureOf(e) === 'undead' && e !== t; }); if (u && foes.length >= 2) { go('turnundead'); addEffect(u, { kind: 'stun', fear: true, turn: true, sec: rankAt(C.secs.turnundead, h.level), src: h.id, name: SKILLS.turnundead.name, icon: SKILLS.turnundead.icon }); emit(st, { t: 'debuff', tgt: u.id }); log(st, h.name + ': «Изгнание нежити» — ' + u.name + ' бежит', 'skill'); return done(); } }
    if (sk('repentance')) { const r = loose.filter(free).concat(foes.filter(free)).find(function (e) { return creatureOf(e) === 'humanoid' && e !== t; }); if (r && foes.length >= 2) { go('repentance'); addEffect(r, { kind: 'stun', wake: true, sec: C.secs.repentance, src: h.id, name: SKILLS.repentance.name, icon: SKILLS.repentance.icon }); emit(st, { t: 'debuff', tgt: r.id }); return done(); } }
    /* Молот: один — бегуну (не приведёт подмогу) или чтобы пережить раны ниже 50% ХП, а не первым ударом боя. */
    const hammer = others.length ? ctl : foes.find(function (e) { return foeFleeing(e) && stunnable(e); }) || (pct(h) < 0.5 ? ctl : null);
    if (sk('hoj') && hammer) { go('hoj'); if (T.imphoj) cdCut(h, 'hoj', 5 * T.imphoj); addEffect(hammer, { kind: 'stun', sec: stunSecs(hammer, rankAt(C.secs.hoj, h.level), 'control'), src: h.id, name: SKILLS.hoj.name, icon: SKILLS.hoj.icon }); emit(st, { t: 'debuff', tgt: hammer.id }); return done(); }
    /* Благословение жертвенности: союзник ниже 50% ХП под ударами, паладин здоров. */
    if (sk('bsacrifice') && pct(h) > 0.7) { const x = others.filter(function (a) { return pct(a) < 0.5 && !hasEff(a, 'bsac') && foes.some(function (e) { return e.aggro === a.id; }); })[0]; if (x) { go('bsacrifice'); const br = classicRankOf(h, 'bsacrifice'); addEffect(x, { kind: 'bsac', amt: br.share, sec: br.secs, src: h.id, name: SKILLS.bsacrifice.name, icon: SKILLS.bsacrifice.icon }); emit(st, { t: 'buff', tgt: x.id }); return done(); } }
    if (healer && h.maxMana && h.mana < h.maxMana * C.heal.dps && others.length) return done(); /* владелец 2026-12-10: бьёт, когда лечить не нужно; в отряде — только с почти полной маной */
    /* Урон Светом: Экзорцизм и Гнев небес по нежити и демонам, Молот гнева — добивание. */
    const undeadFoes = foes.filter(paladinUndead);
    if (sk('holywrath') && undeadFoes.length >= 2 && !shackleUp(st)) { go('holywrath'); undeadFoes.forEach(function (e) { holyHit('holywrath', e, C.holywrath, { threatBonus: tank ? 1.5 : 1 }); }); return done(); }
    const exT = paladinUndead(t) ? t : undeadFoes[0];
    if (sk('exorcism') && exT) { go('exorcism'); holyHit('exorcism', exT, C.exorcism, { threatBonus: tank ? 1.5 : 1 }); return done(); }
    if (sk('hammer') && t && pct(t) < 0.2) { go('hammer'); holyHit('hammer', t, C.hammer); return done(); }
    if (sk('pconsecrate') && foes.length >= 2 && !shackleUp(st)) { go('pconsecrate'); consecrate(); return done(); }
    if (healer && sk('hshock') && t) { go('hshock'); holyHit('hshock', t, C.hshockDmg); return done(); }
    /* Печать справедливости: враг (не босс) бьёт не танка, а Молот правосудия перезаряжается — удары паладина с шансом оглушают. */
    if (!healer && has('sealjustice') && loose.length && h.cd.hoj && !(sealOf(h) && sealOf(h).seal === 'sealjustice') && sealUp('sealjustice')) return done();
    /* Печать и Правосудие. Воздаяние держит на крепкой цели Правосудие воина Света (цель уязвима к Свету), затем — основная печать. */
    const ms = mainSeal(), sl = sealOf(h);
    if (sl && sl.seal === 'sealjustice' && !loose.length && ms && sealUp(ms)) return done();
    if (!healer && !tank && has('sealcrusader') && t && !jotcOn(t) && pct(t) > 0.4) {
      if (sl && sl.seal === 'sealcrusader') { if (judge(t) && ms) sealUp(ms); return done(); }
      if (sl && !h.cd.judgement) judge(t);
      if (sealUp('sealcrusader')) return done();
    }
    if (sl && sl.seal === 'sealcrusader' && jotcOn(t) && ms && sealUp(ms)) return done();
    if (sl && sl.seal !== 'sealcrusader' && !h.cd.judgement && judge(t)) { if (ms) sealUp(ms); return done(); }
    if (!sealOf(h) && ms && sealUp(ms)) return done();
    return done();
  }
