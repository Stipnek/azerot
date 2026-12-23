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
    parry: 0.05, parryLevel: 8, block: 0.05,
    /* Аура благочестия: ранги Classic на 1, 10, 20, 30, 40, 50, 60 — броня +3…6% (адаптация брони Classic 55…735). */
    devotion: [[1, 0.03], [10, 0.035], [20, 0.04], [30, 0.045], [40, 0.05], [50, 0.055], [60, 0.06]],
    retaura: 0.10, conc: 0.35, sanct: 0.10,
    /* Ауры сопротивления (владелец 2026-12-06): по одной на спек в паузе тренера 50–60 — Свет: Тьма 52, Воздаяние: лёд 55, Защита: огонь 58;
       бафф перед каждым боем как крик воина; одинаковые от двух паладинов не складываются. Ранги: +45, с 60 +60 (Classic до 60). */
    resAuras: { shadowaura: { school: 'shadow', level: 52, spec: 'holy' }, frostaura: { school: 'frost', level: 55, spec: 'ret' }, fireaura: { school: 'fire', level: 58, spec: 'prot' } }, resRanks: [[52, 45], [60, 60]],
    /* Благословения Classic держатся 5 мин = 50 ходов по 6 с (владелец 2026-12-13: короткие, в долгом бою их обновляют). */
    blessTurns: 50,
    might: 0.06, wisdom: 0.30, salv: 0.7, light: 0.10, kings: 0.06, sanctuary: 0.04, sanctBlock: 0.3,
    sealTurns: 5, sor: 0.4, jor: 1.0, sotc: 0.10, jotc: 0.10, jotcTurns: 4, soj: 0.10, sol: 0.3, solHeal: 0.4, jolHeal: 0.12, sow: 0.3, sowMana: 4, jowMana: 2, jlTurns: 3,
    soc: 0.3, socMul: 1.4, joc: 0.9,
    holylight: 1.6, flash: 0.85, exorcism: 2.2, hammer: 2.0, holywrath: 1.2, hshockHeal: 1.3, hshockDmg: 1.4, consec: 0.45, consecDot: 0.2,
    forbear: 10, bopTurns: 2, freeTurns: 2, sacrifice: 0.2, sacrificeTurns: 3, holyShield: 0.3, holyShieldDmg: 0.4, offHealGap: 2,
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
    if (id === 'devotion') return rankAt(PALADIN_CLASSIC.devotion, h.level) * (1 + 0.05 * (T.impdevotion || 0));
    if (id === 'retaura') return PALADIN_CLASSIC.retaura * (1 + 0.25 * (T.impretaura || 0));
    if (id === 'concaura') return PALADIN_CLASSIC.conc + 0.05 * (T.impconc || 0);
    if (id === 'sanctaura') return PALADIN_CLASSIC.sanct;
    return 0;
  }
  function paladinAuraDesc(id, v) {
    if (id === 'devotion') return 'Броня отряда +' + (Math.round(v * 1000) / 10) + '% на весь бой';
    if (id === 'retaura') return 'Враг, ударивший героя отряда вплотную, получает ' + Math.round(v * 100) + '% атаки паладина уроном Светом';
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
      if (id === 'devotion') { const add = Math.max(0, Math.min(0.75, (x.armor || 0) + v) - (x.armor || 0)); x.armor = (x.armor || 0) + add; f.armorAdd = add; }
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
        if (f.armorAdd) x.armor = Math.max(0, (x.armor || 0) - f.armorAdd);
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
      if (h.ai === 'paladin_prot') h.shieldBlock = true; /* Classic: щит у паладина-танка */
      /* Сила лечения у Защиты, Воздаяния и учебного набора — от силы лечения Света ×0,7 (как у жреца Тьмы). */
      if (!h.healPow) h.healPow = heroStats('paladin', 'holy', h.level, p.statBonuses).rawHeal * OFF_HEAL.ddHeal * (h.primaryMultiplier || 1);
      if (h.role === 'tank' && h.skills.indexOf('rf') !== -1) {
        const T = h.wt || {}; h.rfMul = 1 + 0.6 * (1 + [0, 0.16, 0.33, 0.5][T.imprf || 0]);
        h.effects.push({ kind: 'rf', turns: 999, src: h.id, name: SKILLS.rf.name, icon: SKILLS.rf.icon, permanent: true, desc: 'Угроза паладина ×' + (Math.round(h.rfMul * 100) / 100) });
      }
      /* Classic: печать накладывают до боя, первый удар уже с ней. Лекарь — мудрость или свет, иначе праведность. */
      const s0 = (h.role === 'heal' ? ['sealwisdom', 'seallight', 'crusader'] : ['crusader']).find(function (id) { return h.skills.indexOf(id) !== -1; });
      if (s0) h.effects.push({ kind: 'pseal', seal: s0, turns: PALADIN_CLASSIC.sealTurns + 1, src: h.id, name: SKILLS[s0].name, icon: SKILLS[s0].icon });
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
    if (x.cls === 'mage' || x.cls === 'warlock' || x.cls === 'priest') return 'mana';
    if (x.cls === 'druid' && !x.beast) return 'mana';
    return 'phys';
  }
  function paladinBlessFor(st, h, x) {
    const has = function (id) { return h.skills.indexOf(id) !== -1; };
    const own = function (id) { return x.effects.some(function (f) { return f.kind === 'bless' && f.bless === id; }); };
    const tank = st.heroes.some(function (y) { return y.role === 'tank' && y.hp > 0 && !y.pet && !y.dummy; });
    const main = paladinBlessRole(x) === 'mana' ? 'bwisdom' : 'bmight';
    /* Самое сильное из известных: танку — неприкосновенность, короли, могущество; бойцу — короли (они шире могущества), могущество;
       лекарю — мудрость, короли; заклинателю — короли, мудрость. Второй паладин даёт следующее по списку (спасение не танкам, если в отряде есть танк; свет). */
    const order = x.role === 'tank' ? ['bsanct', 'bkings', 'bmight', 'blight'] : main === 'bmight' ? ['bkings', 'bmight', tank ? 'bsalv' : null, 'blight'] : x.role === 'healer' ? ['bwisdom', 'bkings', tank ? 'bsalv' : null, 'blight'] : ['bkings', 'bwisdom', tank ? 'bsalv' : null, 'blight'];
    return order.find(function (id) { return id && has(id) && !own(id); }) || null;
  }
  function paladinBlessValue(h, id) {
    const T = h.wt || {};
    if (id === 'bmight') return PALADIN_CLASSIC.might * (1 + 0.04 * (T.impmight || 0));
    if (id === 'bwisdom') return PALADIN_CLASSIC.wisdom * (1 + 0.10 * (T.impwisdom || 0));
    return PALADIN_CLASSIC[{ bsalv: 'salv', blight: 'light', bkings: 'kings', bsanct: 'sanctuary' }[id]];
  }
  function paladinBlessDesc(id, v) {
    const p = Math.round(v * 1000) / 10;
    return { bmight: 'Физический урон +' + p + '%', bwisdom: 'Мана восстанавливается на ' + p + '% быстрее', bsalv: 'Угроза ×' + v, blight: 'Свет небес и Вспышка Света лечат на ' + p + '% сильнее',
      bkings: 'Максимум ХП, урон и лечение +' + p + '%', bsanct: 'Получаемый урон −' + p + '%; блок бьёт врага Светом' }[id];
  }
  function paladinBless(st, h, x, id) {
    const v = paladinBlessValue(h, id), sk = SKILLS[id];
    const f = { kind: 'bless', bless: id, amt: v, turns: PALADIN_CLASSIC.blessTurns, src: h.id, name: sk.name, icon: sk.icon, desc: paladinBlessDesc(id, v) + ' (5 мин)' };
    x.effects.push(f);
    if (id === 'bmight') x.palMight = (x.palMight || 0) + v;
    else if (id === 'bwisdom') x.palWisdom = (x.palWisdom || 0) + v;
    else if (id === 'bsalv') x.threatMult = (x.threatMult || 1) * v;
    else if (id === 'blight') x.palLight = (x.palLight || 0) + v;
    else if (id === 'bkings') { const add = Math.round(x.maxHp * v); x.maxHp += add; x.hp += add; x.palKings = (x.palKings || 0) + v; f.add = add; }
    else if (id === 'bsanct') x.palSanct = (x.palSanct || 0) + v;
  }
  /* Благословение истекло (120, startTurn): его прибавки снимаются. */
  function paladinUnbless(x, f) {
    const id = f.bless, v = f.amt;
    if (id === 'bmight') x.palMight -= v;
    else if (id === 'bwisdom') x.palWisdom -= v;
    else if (id === 'bsalv') x.threatMult /= v;
    else if (id === 'blight') x.palLight -= v;
    else if (id === 'bkings') { x.maxHp -= f.add || 0; x.hp = Math.min(x.hp, x.maxHp); x.palKings -= v; }
    else if (id === 'bsanct') x.palSanct -= v;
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
  function sealOf(h) { return h.effects.find(function (f) { return f.kind === 'pseal'; }); }
  function paladinUndead(e) { return PALADIN_CLASSIC.undead.indexOf(creatureOf(e)) !== -1; }
  function forbearance(x) { return x.effects.some(function (f) { return f.kind === 'forbear'; }); }
  /* Невосприимчивость: Божественная защита и щит — ко всему урону, Благословение защиты — к физическому. */
  function paladinImmune(tgt, type) {
    return tgt.effects.some(function (f) { return (f.kind === 'divine') || (f.kind === 'bop' && type !== 'magic'); });
  }
  function paladinNoAttack(u) { return u.effects && u.effects.some(function (f) { return f.noAttack; }); }
  /* Урон: благословения, ауры, печати и таланты паладина (только в бою с паладином, st.pal). */
  function paladinDmgMod(st, src, tgt, opt, type, school) {
    let m = 1;
    if (src.side === 'hero') {
      if (src.palMight && type !== 'magic') m *= 1 + src.palMight;
      if (src.palKings) m *= 1 + src.palKings;
      if (school === 'holy') {
        const sa = auraOn(src, 'sanctaura'); if (sa) m *= 1 + sa.amt;
        const jc = tgt.effects.find(function (f) { return f.kind === 'jotc'; }); if (jc) m *= 1 + jc.amt;
      }
      if (src.cls === 'paladin' && !opt.refl) {
        const T = src.wt || {};
        const vg = src.effects.find(function (f) { return f.kind === 'pveng'; }); if (vg && (type !== 'magic' || school === 'holy')) m *= 1 + vg.amt;
        if (opt.auto && type !== 'magic') {
          const sl = sealOf(src); if (sl && sl.seal === 'sealcrusader') m *= 1 + PALADIN_CLASSIC.sotc * (1 + 0.05 * (T.impsotc || 0));
          if (T.onehand) m *= 1 + 0.02 * T.onehand;
          if (T.twohand) m *= 1 + 0.02 * T.twohand;
        }
      }
    }
    if (tgt.side === 'hero' && tgt.palSanct) m *= 1 - tgt.palSanct;
    if (src.side === 'enemy') { const vd = src.effects.find(function (f) { return f.kind === 'vind'; }); if (vd) m *= 1 - vd.amt; }
    return m;
  }
  /* Лечение: Короли (лекарю), Благословение света (цели Света небес и Вспышки), Свет исцеления (талант). */
  function paladinHealMod(st, src, tgt, opt) {
    let m = 1;
    if (src.palKings) m *= 1 + src.palKings;
    if (opt.palLight && tgt.palLight) m *= 1 + tgt.palLight;
    return m;
  }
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
  /* Благословение жертвенности: часть урона по союзнику берёт паладин. Возвращает урон, оставшийся союзнику. */
  function paladinSacrifice(st, src, tgt, amt) {
    const f = tgt.effects.find(function (x) { return x.kind === 'bsac'; }); if (!f) return amt;
    const pal = byId(st, f.src); if (!pal || pal.hp <= 0 || pal === tgt || paladinImmune(pal, 'phys')) return amt;
    const take = Math.round(amt * PALADIN_CLASSIC.sacrifice); if (!take) return amt;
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
    if (hs) { if (src.hp > 0) damage(st, tgt, src, PALADIN_CLASSIC.holyShieldDmg, { type: 'magic', school: 'holy', refl: true, noCrit: true, threatBonus: 1.2, fx: SKILLS.holyshield.name }); if (--hs.charges <= 0) tgt.effects = tgt.effects.filter(function (f) { return f !== hs; }); }
    const rd = tgt.effects.find(function (f) { return f.kind === 'redoubt'; }); if (rd && --rd.charges <= 0) tgt.effects = tgt.effects.filter(function (f) { return f !== rd; });
    if (tgt.palSanct && src.hp > 0) { const b = tgt.effects.find(function (f) { return f.kind === 'bless' && f.bless === 'bsanct'; }); const pal = b && byId(st, b.src); if (pal && pal.hp > 0) damage(st, pal, src, PALADIN_CLASSIC.sanctBlock, { type: 'magic', school: 'holy', refl: true, noCrit: true, fx: SKILLS.bsanct.name }); }
  }
  /* После удара: печати (удар оружием паладина), Правосудия на цели (удары отряда), Аура воздаяния, Око за око, Месть, Возмездие. */
  function paladinAfterHit(st, src, tgt, opt, type, crit, dealt) {
    if (dealt > 0 && tgt.hp > 0 && tgt.effects.some(function (f) { return f.wake; })) tgt.effects = tgt.effects.filter(function (f) { return !f.wake; }); /* Покаяние: урон будит */
    if (opt.refl || opt.dot) return;
    if (src.side === 'hero' && tgt.side === 'enemy' && tgt.hp > 0 && opt.auto) {
      const jl = tgt.effects.find(function (f) { return f.kind === 'jol'; }); if (jl && src.hp > 0) { const pal = byId(st, jl.src); if (pal) heal(st, pal, src, jl.amt, { noCrit: true, fx: 'Правосудие Света' }); }
      const jw = tgt.effects.find(function (f) { return f.kind === 'jow'; }); if (jw && src.maxMana) src.mana = Math.min(src.maxMana, src.mana + PALADIN_CLASSIC.jowMana);
    }
    if (src.cls === 'paladin' && src.side === 'hero' && tgt.side === 'enemy') {
      const T = src.wt || {};
      if (crit && T.vengeance) addEffect(src, { kind: 'pveng', amt: 0.03 * T.vengeance, turns: 2, src: src.id, name: 'Отмщение', icon: '😠' });
      if ((opt.auto || opt.weapon) && type !== 'magic' && !opt.seal && tgt.hp > 0) {
        if (T.vindication && st.rnd() < 0.2) addEffect(tgt, { kind: 'vind', amt: 0.03 * T.vindication, turns: 2, src: src.id, name: 'Возмездие', icon: '⚖️' });
        const sl = sealOf(src); const jc = tgt.effects.find(function (f) { return f.kind === 'jotc' && f.src === src.id; }); if (jc) jc.turns = Math.max(jc.turns, 2); /* Classic: удары паладина продлевают Правосудие воина Света */
        if (sl) {
          if (sl.seal === 'crusader') damage(st, src, tgt, PALADIN_CLASSIC.sor * (1 + 0.03 * (T.impsor || 0)), { type: 'magic', school: 'holy', seal: true, noCrit: true, fx: SKILLS.crusader.name });
          else if (sl.seal === 'seal' && st.rnd() < PALADIN_CLASSIC.soc) damage(st, src, tgt, PALADIN_CLASSIC.socMul, { type: 'magic', school: 'holy', seal: true, fx: SKILLS.seal.name });
          else if (sl.seal === 'sealjustice' && !tgt.boss && st.rnd() < PALADIN_CLASSIC.soj) { addEffect(tgt, { kind: 'stun', turns: 2, src: src.id, name: SKILLS.sealjustice.name, icon: SKILLS.sealjustice.icon }); emit(st, { t: 'debuff', tgt: tgt.id }); }
          else if (sl.seal === 'seallight' && st.rnd() < PALADIN_CLASSIC.sol) heal(st, src, src, src.healPow * PALADIN_CLASSIC.solHeal, { noCrit: true, fx: SKILLS.seallight.name });
          else if (sl.seal === 'sealwisdom' && st.rnd() < PALADIN_CLASSIC.sow && src.maxMana) src.mana = Math.min(src.maxMana, src.mana + PALADIN_CLASSIC.sowMana);
        }
      }
    }
    if (tgt.side === 'hero' && src.side === 'enemy' && src.hp > 0) {
      if (type !== 'magic') { const ra = auraOn(tgt, 'retaura'); const pal = ra && byId(st, ra.src); if (pal && pal.hp > 0) damage(st, pal, src, ra.amt, { type: 'magic', school: 'holy', refl: true, noCrit: true, fx: SKILLS.retaura.name }); }
      if (crit && type === 'magic' && tgt.cls === 'paladin' && tgt.wt && tgt.wt.eyeforaneye && dealt > 0) paladinFixedHit(st, tgt, src, Math.min(dealt * 0.15 * tgt.wt.eyeforaneye, tgt.maxHp * 0.5), 'Око за око');
    }
  }
  /* Полученный критический удар: Расплата (лишняя автоатака) и Непоколебимость (блок). */
  function paladinCritTaken(st, h) {
    const T = h.wt || {};
    if (T.reckoning && st.rnd() < 0.2 * T.reckoning) h.extraAuto = true;
    if (T.redoubt) addEffect(h, { kind: 'redoubt', amt: 0.06 * T.redoubt, charges: 5, turns: 2, src: h.id, name: 'Непоколебимость', icon: '🛡️' });
  }
  /* Концентрация: аура сосредоточенности бережёт каст от сбития. */
  function paladinKeepCast(st, tgt) { const a = auraOn(tgt, 'concaura'); return !!a && st.rnd() < a.amt; }

  /* Один ИИ на всех паладинов: Свет (лекарь), Защита (танк), Воздаяние и учебный набор до 10 (боец, лечит себя и подлечивает отряд). */
  function paladinTurn(st, h) {
    const foes = alive(st.enemies); if (!foes.length) return; if (!h.turnStep) h.paTurn = (h.paTurn || 0) + 1;
    const T = h.wt || {}, C = PALADIN_CLASSIC, healer = !h.neutralTraining && h.role === 'heal', tank = !h.neutralTraining && h.role === 'tank';
    const has = function (s) { return h.skills.indexOf(s) !== -1; };
    const sk = function (s) {
      if (!has(s) || h.cd[s]) return false;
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
    const healMul = function (s) { return (s === 'holylight' || s === 'flash' ? 1 + 0.04 * (T.healinglight || 0) : 1); };
    const healCast = function (s, x, mult) {
      const ev = st.events.length;
      heal(st, h, x, h.healPow * mult * healMul(s), { critBonus: holyCrit, palLight: s === 'holylight' || s === 'flash' });
      const e = st.events.slice(ev).find(function (q) { return q.t === 'heal' && q.src === h.id; });
      if (e && e.crit && T.illumination && h.maxMana && st.rnd() < 0.2 * T.illumination) h.mana = Math.min(h.maxMana, h.mana + (manaCostOf(h, s) || 0)); /* Просветление */
    };
    const holyHit = function (s, x, mult, opt) { return damage(st, h, x, mult, Object.assign({ type: 'magic', school: 'holy', skill: s, critBonus: holyCrit }, opt || {})); };
    /* Первый ход: благословения отряду, хода не тратят. */
    if (!h.blessDone) { paladinBlessAll(st, h); paladinResAura(st, h); }
    /* Невосприимчивость себе: Божественный щит (34), Божественная защита (6). */
    if (attackers.length && pct(h) < 0.3 && !forbearance(h)) {
      const id = sk('divshield') ? 'divshield' : sk('divprot') ? 'divprot' : null;
      if (id) { go(id); addEffect(h, { kind: 'divine', noAttack: true, turns: id === 'divshield' ? 2 : 1, src: h.id, name: SKILLS[id].name, icon: SKILLS[id].icon }); addEffect(h, { kind: 'forbear', turns: C.forbear, src: h.id, name: 'Воздержанность', icon: '⏳' }); emit(st, { t: 'buff', tgt: h.id }); log(st, h.name + ': «' + SKILLS[id].name + '»', 'skill'); return done(); }
    }
    /* Возложение рук: союзник (или сам паладин) ниже 20% ХП. */
    if (sk('layhands') && low && pct(low) < 0.2) {
      go('layhands'); heal(st, h, low, low.maxHp * 3, { noCrit: true }); if (h.maxMana) h.mana = 0; /* Classic: вся мана паладина */
      if (T.implayhands) addEffect(low, { kind: 'armorup', amt: 0.05 * T.implayhands, turns: 4, src: h.id, name: 'Улучшенное возложение рук', icon: '🤲' });
      log(st, h.name + ': «Возложение рук» — ' + low.name + ' здоров', 'skill'); return done();
    }
    /* Благословение защиты: не танку ниже 30% ХП, которого бьют физически. */
    if (sk('bprot')) {
      const x = others.concat([h]).filter(function (a) { return a.role !== 'tank' && pct(a) < 0.3 && !forbearance(a) && foes.some(function (e) { return e.aggro === a.id && e.type !== 'magic'; }); }).sort(function (a, b) { return pct(a) - pct(b); })[0];
      if (x) { go('bprot'); if (T.guardiansfavor) cdCut(h, 'bprot', 60 * T.guardiansfavor); addEffect(x, { kind: 'bop', noAttack: true, turns: C.bopTurns + (h.level >= 38 ? 1 : 0), src: h.id, name: SKILLS.bprot.name, icon: SKILLS.bprot.icon }); addEffect(x, { kind: 'forbear', turns: C.forbear, src: h.id, name: 'Воздержанность', icon: '⏳' }); emit(st, { t: 'buff', tgt: x.id }); return done(); }
    }
    /* Благословение свободы: союзник ближнего боя в корнях или замедлен. */
    if (sk('bfreedom')) {
      const x = people.find(function (a) { return a.effects.some(function (f) { return (f.kind === 'root' || f.kind === 'slow') && String(f.src || '').charAt(0) !== 'h'; }); });
      if (x) { go('bfreedom'); x.effects = x.effects.filter(function (f) { return !((f.kind === 'root' || f.kind === 'slow') && String(f.src || '').charAt(0) !== 'h'); }); addEffect(x, { kind: 'freedom', turns: C.freeTurns + (T.guardiansfavor === 2 ? 1 : 0), src: h.id, name: SKILLS.bfreedom.name, icon: SKILLS.bfreedom.icon }); emit(st, { t: 'buff', tgt: x.id }); return done(); }
    }
    /* Очищение: яд и болезнь (с 42 — и магия). */
    const cleanseOf = function (x) { return x.effects.find(function (f) { return (f.poison || f.disease || (f.magic && has('cleanse'))) && String(f.src || '').charAt(0) !== 'h'; }); };
    const dirty = people.find(function (x) { return cleanseOf(x); });
    if (dirty) { const id = has('cleanse') ? 'cleanse' : 'purify'; if (sk(id)) { go(id); const f = cleanseOf(dirty); dirty.effects = dirty.effects.filter(function (q) { return q !== f; }); emit(st, { t: 'buff', tgt: dirty.id }); log(st, h.name + ': «' + SKILLS[id].name + '» снимает «' + f.name + '» с ' + dirty.name, 'skill'); return done(); } }
    /* Божественное одобрение — хода не тратит, перед большим лечением. */
    if (healer && sk('divinefavor') && !hasEff(h, 'favor') && low && pct(low) < 0.5) { use(st, h, 'divinefavor'); addEffect(h, { kind: 'favor', turns: 4, src: h.id, name: SKILLS.divinefavor.name, icon: SKILLS.divinefavor.icon }); emit(st, { t: 'buff', tgt: h.id }); }
    /* Правосудие хода не тратит (Classic: вне общего восстановления): снимает печать и обрушивает её силу. */
    const judge = function (x) {
      const sl = sealOf(h); if (!sl || !x || x.hp <= 0 || !sk('judgement')) return false;
      if (sl.seal === 'sealjustice') return false; /* Правосудие справедливости в автобое ничего не даёт */
      const saved = h.pushNow; h.pushNow = false; use(st, h, 'judgement'); h.pushNow = saved;
      if (T.impjudgement) cdCut(h, 'judgement', T.impjudgement);
      h.effects = h.effects.filter(function (f) { return f !== sl; });
      const mk = function (kind, turns, extra) { addEffect(x, Object.assign({ kind: kind, turns: turns, src: h.id, name: 'Правосудие: ' + SKILLS[sl.seal].name.replace('Печать ', ''), icon: SKILLS.judgement.icon }, extra)); emit(st, { t: 'debuff', tgt: x.id }); };
      if (sl.seal === 'crusader') holyHit('judgement', x, C.jor * (1 + 0.03 * (T.impsor || 0)), { threatBonus: tank ? 1.5 : 1 });
      else if (sl.seal === 'seal') holyHit('judgement', x, C.joc * (x.effects.some(function (f) { return f.kind === 'stun'; }) ? 2 : 1));
      else if (sl.seal === 'sealcrusader') mk('jotc', C.jotcTurns, { amt: C.jotc * (1 + 0.05 * (T.impsotc || 0)) });
      else if (sl.seal === 'seallight') mk('jol', C.jlTurns + 2 * (T.lastingjudgement || 0), { amt: h.healPow * C.jolHeal });
      else if (sl.seal === 'sealwisdom') mk('jow', C.jlTurns + 2 * (T.lastingjudgement || 0), {});
      return true;
    };
    const sealUp = function (id) { if (!sk(id)) return false; go(id); h.effects = h.effects.filter(function (f) { return f.kind !== 'pseal'; }); addEffect(h, { kind: 'pseal', seal: id, turns: C.sealTurns + 1, src: h.id, name: SKILLS[id].name, icon: SKILLS[id].icon }); emit(st, { t: 'buff', tgt: h.id }); return true; };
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
      const need = healNeedy(st, h, people), x = need.length ? need[0].x : null, after = need.length ? need[0].after : 1;
      if (x && sk('hshock') && after < 0.35) { go('hshock'); healCast('hshock', x, C.hshockHeal); return done(); }
      if (x && bestHeal(x, after < 0.35)) return done();
      if (sk('pconsecrate') && foes.length >= 2 && !shackleUp(st) && h.maxMana && h.mana >= h.maxMana * 0.5 && !paladinNoAttack(h)) { go('pconsecrate'); foes.forEach(function (e) { holyHit('pconsecrate', e, C.consec); if (e.hp > 0) addEffect(e, { kind: 'dot', mult: C.consecDot, turns: 2, src: h.id, name: SKILLS.pconsecrate.name, icon: SKILLS.pconsecrate.icon, skill: 'pconsecrate' }); }); return done(); }
    } else if (!h.offHealAt || h.offHealAt <= h.paTurn - C.offHealGap) {
      const x = people.filter(function (a) { return a !== h; }).sort(function (a, b) { return pct(a) - pct(b); })[0];
      if (x && pct(x) < OFF_HEAL.pct && bestHeal(x, true)) { h.offHealAt = h.paTurn; return done(); }
      if (pct(h) < 0.35 && !(h.selfHealAt > h.paTurn - 3) && bestHeal(h, true)) { h.selfHealAt = h.paTurn; h.offHealAt = h.paTurn; return done(); }
    }
    /* Благословение истекло (50 ходов) — паладин обновляет его за ману в свой ход, одно за ход. */
    const rebless = people.map(function (x) { return x.effects.some(function (f) { return f.kind === 'bless' && f.src === h.id; }) ? null : [x, paladinBlessFor(st, h, x)]; }).find(function (r) { return r && r[1] && sk(r[1]); });
    if (rebless) { go(rebless[1]); paladinBless(st, h, rebless[0], rebless[1]); emit(st, { t: 'buff', tgt: rebless[0].id }); return done(); }
    /* Под щитом или защитой паладин не бьёт: только лечение выше. */
    if (paladinNoAttack(h)) return done();
    /* Святой щит у танка, которого бьют. */
    if (tank && sk('holyshield') && attackers.length && !hasEff(h, 'hshield')) { go('holyshield'); addEffect(h, { kind: 'hshield', amt: C.holyShield, charges: 4, turns: 3, src: h.id, name: SKILLS.holyshield.name, icon: SKILLS.holyshield.icon }); emit(st, { t: 'buff', tgt: h.id }); return done(); }
    /* Контроль: Молот правосудия, Покаяние (гуманоид), Изгнание нежити — враг (не босс), который бьёт не танка или самый сильный. */
    const free = function (e) { return !e.boss && !e.effects.some(function (f) { return f.kind === 'stun'; }); };
    const loose = foes.filter(function (e) { const v = byId(st, e.aggro); return free(e) && v && v.role !== 'tank' && v !== h; }).sort(function (a, b) { return b.atk - a.atk; });
    const strongest = foes.filter(free).sort(function (a, b) { return b.atk - a.atk; })[0];
    const ctl = loose[0] || (healer ? (low && pct(low) < 0.9 ? strongest : null) : strongest);
    if (sk('turnundead')) { const u = loose.concat(foes.filter(free)).find(function (e) { return creatureOf(e) === 'undead' && e !== t; }); if (u && foes.length >= 2) { go('turnundead'); addEffect(u, { kind: 'stun', fear: true, turns: 3, src: h.id, name: SKILLS.turnundead.name, icon: SKILLS.turnundead.icon }); emit(st, { t: 'debuff', tgt: u.id }); log(st, h.name + ': «Изгнание нежити» — ' + u.name + ' бежит', 'skill'); return done(); } }
    if (sk('repentance')) { const r = loose.concat(foes.filter(free)).find(function (e) { return creatureOf(e) === 'humanoid' && e !== t; }); if (r && foes.length >= 2) { go('repentance'); addEffect(r, { kind: 'stun', wake: true, turns: 3, src: h.id, name: SKILLS.repentance.name, icon: SKILLS.repentance.icon }); emit(st, { t: 'debuff', tgt: r.id }); return done(); } }
    if (sk('hoj') && ctl) { go('hoj'); if (T.imphoj) cdCut(h, 'hoj', 5 * T.imphoj); addEffect(ctl, { kind: 'stun', turns: 2, src: h.id, name: SKILLS.hoj.name, icon: SKILLS.hoj.icon }); emit(st, { t: 'debuff', tgt: ctl.id }); return done(); }
    /* Благословение жертвенности: союзник ниже 50% ХП под ударами, паладин здоров. */
    if (sk('bsacrifice') && pct(h) > 0.7) { const x = others.filter(function (a) { return pct(a) < 0.5 && !hasEff(a, 'bsac') && foes.some(function (e) { return e.aggro === a.id; }); })[0]; if (x) { go('bsacrifice'); addEffect(x, { kind: 'bsac', turns: C.sacrificeTurns, src: h.id, name: SKILLS.bsacrifice.name, icon: SKILLS.bsacrifice.icon }); emit(st, { t: 'buff', tgt: x.id }); return done(); } }
    if (healer && h.maxMana && h.mana < h.maxMana * HEAL_AI.dpsMana && others.length) return done(); /* владелец 2026-12-10: бьёт, когда лечить не нужно (прогноз выше); маны меньше трети в отряде — бережёт */
    /* Урон Светом: Экзорцизм и Гнев небес по нежити и демонам, Молот гнева — добивание. */
    const undeadFoes = foes.filter(paladinUndead);
    if (sk('holywrath') && undeadFoes.length >= 2 && !shackleUp(st)) { go('holywrath'); undeadFoes.forEach(function (e) { holyHit('holywrath', e, C.holywrath, { threatBonus: tank ? 1.5 : 1 }); }); return done(); }
    const exT = paladinUndead(t) ? t : undeadFoes[0];
    if (sk('exorcism') && exT) { go('exorcism'); holyHit('exorcism', exT, C.exorcism, { threatBonus: tank ? 1.5 : 1 }); return done(); }
    if (sk('hammer') && t && pct(t) < 0.2) { go('hammer'); holyHit('hammer', t, C.hammer); return done(); }
    if (sk('pconsecrate') && foes.length >= 2 && !shackleUp(st)) { go('pconsecrate'); foes.forEach(function (e) { holyHit('pconsecrate', e, C.consec, { threatBonus: tank ? 1.5 : 1 }); if (e.hp > 0) addEffect(e, { kind: 'dot', mult: C.consecDot, turns: 2, src: h.id, name: SKILLS.pconsecrate.name, icon: SKILLS.pconsecrate.icon, skill: 'pconsecrate' }); }); return done(); }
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
