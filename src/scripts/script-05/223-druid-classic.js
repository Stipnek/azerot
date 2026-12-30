  /* Друид по Classic 1.12 (Э7), основа, Баланс и Исцеление. Образцы — маг (226) и жрец (225): умения тренера одинаковы у всех спеков и до
     10 ур. без спека (DRUID_TRAINER, 010), числа — ранги Classic (src/generated/classic-spells.json, SPELL_CHAINS и druid_numbers в
     scripts/build_classic_data.py), таланты — 240 (DRUID_BALANCE, DRUID_RESTO), их действие — здесь. Источники и список умений без применения —
     docs/evidence/stat-01-druid-2026-12-23.md. Медведь и кошка — 221-druid-feral.js.
     Адаптации к автобою (правило 15 плана, раздел «Адаптации Classic»):
     — Знак дикой природы на отряд и Шипы на танка (танка нет — на себя) — весь бой с начала, без маны и хода (перебаф «а», как Чародейский
       интеллект); Знаки двух друидов не складываются (Classic);
     — Гнев деревьев держит по правилу корней игры (160), прямой урон их снимает (brkHit, как Кольцо льда), тики — нет; друид отходит;
     — Спячка — как Превращение мага (226): врагов 2–3, второй враг — животное или дракон (Classic 2637), одно за раз;
     — Озарение (6 мин) и Спокойствие (5 мин) — раз за бой, в подземелье — раз за заход (longUsed, 180);
     — Облик лунного совуха — с начала боя (вход до боя, бесплатно) и весь бой: в нём только заклинания Баланса (Classic). Выходит (бесплатно, как
       в Classic), чтобы подлечить, только если лекаря в отряде нет; возвращается за ману облика, когда все целы. */
  const DRUID_CLASSIC = {
    aoe: 3, rootHp: 0.3, barkHp: 0.5, urgent: 0.25, innerSelf: 0.4, innerAlly: 0.5, tranq: 3, heal: { tank: 0.3, other: 0.2, hot: 0.9, first: 0.4, big: 0.6, spare: 0.3, look: 4, dps: 0.85 }, formMana: 0.6, formHp: 0.7, selfHot: 0.8,
    once: ['innervate', 'tranq'], /* перезарядка 5–6 мин Classic */
    sleep: ['beast', 'dragonkin'], /* Спячка: «Forces the enemy target… Only works on Beasts and Dragonkin» */
    /* Доступны в Облике лунного совуха (клиент 1.15.9, SpellShapeshift: бит облика 31 в маске; Гнев деревьев — нет запрета) */
    moonkin: ['wrath', 'moonfire', 'starfire', 'hurricane', 'entangle', 'hibernate', 'faeriefire', 'thorns', 'natgrasp'],
    omenPpm: 2, /* Знамение ясности 16864: MaNGOS Zero spell_proc_event, ppmRate 2 */
    nature: ['wrath', 'entangle', 'hibernate', 'htouch', 'regrowth'], /* Природная стремительность 17116: заклинания природы с чтением меньше 10 с */
    moonglow: ['moonfire', 'starfire', 'wrath', 'htouch', 'regrowth', 'rejuv'], vengeance: ['starfire', 'moonfire', 'wrath'] };
  function druidClassic(h) { return !!h && h.cls === 'druid' && !h.pet && !h.dummy; }
  function druidRank(h, s) { return classicRankOf(h, s); }
  function druidEff(h, kind) { return h.effects && h.effects.find(function (f) { return f.kind === kind && f.src === h.id; }); }
  /* Цена с талантами: Ясность мысли — бесплатно, Лунное сияние −3% за ранг, Мирный дух −2%, Прирожденный оборотень −10% (облик). */
  function druidManaCost(h, skill) {
    const c = manaCostOf(h, skill); if (!c || !h || h.cls !== 'druid') return c;
    if (druidEff(h, 'clearcast')) return 0;
    const T = h.wt || {}; let m = 1;
    if (T.moonglow && DRUID_CLASSIC.moonglow.indexOf(skill) !== -1) m -= 0.03 * T.moonglow;
    if (T.tranqspirit && (skill === 'htouch' || skill === 'tranq')) m -= 0.02 * T.tranqspirit;
    if (T.natshape && DRUID_FORMS[skill]) m -= 0.10 * T.natshape;
    return c * m;
  }
  /* Время чтения (castSeconds, 130): Улучшенный гнев, звездный огонь и целительное прикосновение −0,1 с за ранг; Благоволение природы −0,5 с
     следующему; Природная стремительность — сразу; под Дубовой кожей — на 1 с дольше. */
  function druidCast(h, skill, c, r) {
    if (!h || h.cls !== 'druid' || !(c > 0) || (r && r.channel)) return c;
    const T = h.wt || {}, bark = druidEff(h, 'wall');
    if (skill === 'wrath') c -= 0.1 * (T.impwrath || 0);
    if (skill === 'starfire') c -= 0.1 * (T.impstarfire || 0);
    if (skill === 'htouch') c -= 0.1 * (T.imphtouch || 0);
    if (druidEff(h, 'natgrace')) c -= 0.5;
    if (bark && bark.slower) c += bark.slower;
    if (druidEff(h, 'natswift') && DRUID_CLASSIC.nature.indexOf(skill) !== -1) c = 0;
    return Math.max(0, c);
  }
  /* Урон от талантов (talentDmgMul, 240): Лунное неистовство +2% за ранг, Улучшенный лунный огонь +2%, Природное оружие — удары +2%. */
  function druidDmgMul(src, opt) {
    const T = src.wt || {}, s = opt.skill;
    if (opt.refl) return 1;
    if (opt.auto) return 1 + 0.02 * (T.natweapons || 0);
    if (FERAL_CLASSIC.savage.indexOf(s) !== -1) return 1 + 0.10 * (T.savagefury || 0); /* Бешеное неистовство */
    if (s === 'bite') return 1 + 0.03 * (T.feralaggr || 0); /* Звериная агрессия */
    return (T.moonfury && DRUID_CLASSIC.vengeance.indexOf(s) !== -1 ? 1 + 0.02 * T.moonfury : 1) * (s === 'moonfire' ? 1 + 0.02 * (T.impmoonfire || 0) : 1);
  }
  /* Отмщение: бонус крита Звездного огня, Лунного огня и Гнева +20% за ранг (×1,5 → до ×2). */
  function druidCritMul(src, opt) { return src.wt && src.wt.vengeance && DRUID_CLASSIC.vengeance.indexOf(opt.skill) !== -1 ? (1 + 0.5 * (1 + 0.2 * src.wt.vengeance)) / 1.5 : 1; }
  function druidCritBonus(h, s) { const T = h.wt || {}; return s === 'moonfire' ? 0.02 * (T.impmoonfire || 0) : s === 'regrowth' ? 0.10 * (T.impregrowth || 0) : 0; }
  /* Шанс, что урон не собьёт чтение или канал: Средоточие Природы 14% за ранг (лечение), Улучшенный гнев деревьев 40/70/100%. */
  function druidKeepChance(h, s) {
    const T = h.wt || {};
    if (s === 'htouch' || s === 'regrowth' || s === 'tranq') return 0.14 * (T.natfocus || 0);
    return s === 'entangle' ? [0, 0.40, 0.70, 1][T.improots || 0] : 0;
  }
  /* Характеристики героя +d ({ str, agi, sta, int, spi }: Знак дикой природы, Стойкость, Божественный дух, Чародейский интеллект, Благословение
     королей): здоровье, мана и крит заклинаний, сила атаки, крит, уклонение, броня, мана от духа — по тем же формулам Classic, что при расчёте
     героя (classicHero, 060; applyClassicHero, 110). Под Благословением королей (palKings, 227) прибавка тоже +10%. У питомца — 10 здоровья за выносливость. */
  function heroAddStats(x, d) {
    const c = x.classic, k = 1 + (x.palKings || 0), n = function (s) { return (d[s] || 0) * k; };
    if (!c || !c.stats) { const add = Math.round(n('sta') * 10); x.maxHp += add; x.hp = Math.max(1, x.hp + add); return; }
    const s = c.stats, l = x.level, C = CLASSIC, unit = (x.manaUnit || 0) * (x.primaryMultiplier || 1);
    const str = s.str + n('str'), agi = s.agi + n('agi'), sta = s.sta + n('sta'), spi = s.spi + n('spi');
    const hp = Math.round(C.health(x.cls, l, sta)) - Math.round(C.health(x.cls, l, s.sta)); x.maxHp += hp; x.hp = Math.max(1, Math.min(x.maxHp, x.hp + Math.max(0, hp)));
    c.ap += Math.max(0, C.meleeAttackPower(x.cls, l, str, agi, c.form, 0)) - Math.max(0, C.meleeAttackPower(x.cls, l, s.str, s.agi, c.form, 0));
    c.rap += Math.max(0, C.rangedAttackPower(x.cls, l, agi, c.form)) - Math.max(0, C.rangedAttackPower(x.cls, l, s.agi, c.form));
    x.crit += (C.meleeCrit(x.cls, l, agi) - C.meleeCrit(x.cls, l, s.agi)) / 100;
    x.dodgeBase = (x.dodgeBase || 0) + (C.dodge(x.cls, l, agi) - C.dodge(x.cls, l, s.agi)) / 100;
    x.armorValue = (x.armorValue || 0) + C.armorFromAgility(agi) - C.armorFromAgility(s.agi);
    if (x.spiritMana !== undefined && unit) x.spiritMana += (C.spiritManaPerTurn(x.cls, spi) - C.spiritManaPerTurn(x.cls, s.spi)) * unit;
    if (n('int')) mageAddInt(x, n('int')); /* интеллект (226) */
    c.stats = Object.assign({}, c.stats, { str: str, agi: agi, sta: sta, spi: spi });
  }
  function heroAddAllStats(x, n) { heroAddStats(x, { str: n, agi: n, sta: n, int: n, spi: n }); }
  /* Знак дикой природы ранга: броня, с 10 — все характеристики, с 30 — все сопротивления; Улучшенный знак +7% за ранг. */
  function druidMark(h) { const r = druidRank(h, 'motw'), m = 1 + 0.07 * ((h.wt && h.wt.impmotw) || 0), n = function (v) { return Math.round((v || 0) * m); }; return { armor: n(r.armor), stats: n(r.stats), resist: n(r.resist) }; }
  function druidMarkText(k) { return '+' + k.armor + ' к броне' + (k.stats ? ', +' + k.stats + ' ко всем характеристикам' : '') + (k.resist ? ', +' + k.resist + ' ко всем сопротивлениям' : ''); }
  function druidThorns(h) { return druidRank(h, 'thorns').thorns * (1 + 0.25 * ((h.wt && h.wt.impthorns) || 0)); } /* Улучшенные шипы +25% за ранг */
  /* Вкладка героя (permanentEffects, 100): эффекты на весь бой, числа ранга уровня героя. */
  function druidPermanent(spec, level) {
    const lv = Number.isInteger(level) ? level : 1, h = { level: lv, wt: {} };
    return [['motw', 'motw', function () { return druidMarkText(druidMark(h)) + ' отряду на весь бой.'; }], ['thorns', 'reflect', function () { return 'Ударивший танка (без танка — друида) получает ' + druidThorns(h) + ' урона силами природы за удар.'; }]]
      .map(function (x) { return { id: x[0], kind: x[1], name: SKILLS[x[0]].name, icon: SKILLS[x[0]].icon, level: DRUID_TRAINER.find(function (r) { return r[0] === x[0]; })[1], desc: x[2]() }; }).filter(function (e) { return e.level <= lv; });
  }
  /* Облики (механика, общая для всех обликов): h.form — облик, эффект 'form' — значок. Облик лунного совуха 24858: броня вещей +360%, крит
     заклинаний отряда +3% (аура 24907). Выход бесплатен (Classic). */
  function druidFormOn(st, h, form) {
    if (form !== 'moonkin') return beastFormOn(st, h, form); /* медведь и кошка (221) */
    const r = druidRank(h, form), add = Math.round((h.classic && h.classic.itemArmor || 0) * (r.itemArmor || 0) / 100);
    h.form = form; h.armorValue = (h.armorValue || 0) + add;
    addEffect(h, { kind: 'form', form: form, armor: add, turns: 999, permanent: true, src: h.id, name: SKILLS[form].name, icon: SKILLS[form].icon, desc: 'броня вещей +' + r.itemArmor + '%, доступны только заклинания Баланса' });
    st.heroes.forEach(function (x) { if (!x.pet && !x.dummy && !hasEff(x, 'spellcrit')) x.effects.push({ kind: 'spellcrit', amt: r.crit / 100, turns: 999, permanent: true, src: h.id, name: 'Аура лунного совуха', icon: SKILLS[form].icon, desc: 'крит заклинаний +' + r.crit + '%' }); });
  }
  function druidFormOff(st, h) {
    const f = druidEff(h, 'form'); if (!h.form || !f) return;
    h.armorValue -= f.armor; h.form = null; if (f.mods) { beastFormOff(h, f); beastPackOff(st, h); } h.effects = h.effects.filter(function (x) { return x !== f; });
    st.heroes.forEach(function (x) { x.effects = x.effects.filter(function (y) { return !(y.kind === 'spellcrit' && y.src === h.id); }); });
    emit(st, { t: 'buff', tgt: h.id, formOff: true /* показ, 06/155 */ }); log(st, h.name + ' выходит из облика: «' + f.name + '»', 'info');
  }
  /* Начало боя (после талантов, 110): Знак дикой природы на отряд (один — высший ранг с талантом), Шипы, лечение, таланты, облик. */
  function druidClassicSetup(st) {
    const druids = st.heroes.filter(druidClassic); if (!druids.length) return;
    const party = st.heroes.filter(function (x) { return !x.pet && !x.dummy; });
    druids.forEach(function (h) {
      const T = h.wt || {};
      if (h.role !== 'heal') h.healPow = (h.healBase || 0) * (h.primaryMultiplier || 1); /* лечит любой друид вне облика рангом своего уровня (Classic), без множителя подлечивания */
      if (T.giftnature) h.healPow *= 1 + 0.02 * T.giftnature;
      if (T.reflection) h.castRegen = (h.castRegen || 0) + 0.05 * T.reflection;
      if (T.subtlety) h.healThreat = 1 - 0.04 * T.subtlety;
      if (T.natreach) h.reach = 0.10 * T.natreach;
    });
    const mk = druids.map(function (h) { return { h: h, k: druidMark(h) }; }).sort(function (a, b) { return b.k.armor - a.k.armor; })[0], s = SKILLS.motw;
    party.forEach(function (x) {
      if (!x.classic || !x.classic.stats) return;
      x.armorValue = (x.armorValue || 0) + mk.k.armor;
      if (mk.k.stats) heroAddAllStats(x, mk.k.stats);
      if (mk.k.resist) { x.resist = Object.assign({}, x.resist); RESIST_SCHOOLS.forEach(function (q) { x.resist[q] = (x.resist[q] || 0) + mk.k.resist; }); }
      x.effects.push({ kind: 'motw', turns: 999, permanent: true, src: mk.h.id, name: s.name, icon: s.icon, desc: druidMarkText(mk.k) });
    });
    const th = druids.filter(function (h) { return h.skills.indexOf('thorns') !== -1; }).sort(function (a, b) { return druidThorns(b) - druidThorns(a); })[0];
    if (th) {
      const on = party.find(function (x) { return x.role === 'tank'; }) || th, n = druidThorns(th);
      on.effects.push({ kind: 'reflect', meleeOnly: true, flat: n, school: 'nature', turns: 999, permanent: true, src: th.id, name: SKILLS.thorns.name, icon: SKILLS.thorns.icon, desc: 'ударивший получает ' + n + ' урона силами природы за удар' });
    }
    druids.forEach(function (h) { feralSetup(st, h); if (h.skills.indexOf('moonkin') !== -1) druidFormOn(st, h, 'moonkin'); });
  }
  /* Гнев деревьев на враге: корни и урон ранга r (у Природного захвата — его ранг); босса корни не держат (addEffect), урон идёт. */
  function druidRoots(st, h, e, r) {
    const s = SKILLS.entangle, own = druidRank(h, 'entangle');
    addEffect(e, { kind: 'dot', mult: CLASSIC_SPELL_PARTS.entangle.o * CLASSIC.rankAmount(r.over, h.level) / CLASSIC.rankAmount(own.over, h.level), sec: r.dur, dur: r.dur, src: h.id, skill: 'entangle', name: s.name, icon: s.icon });
    addEffect(e, { kind: 'root', brkHit: true, leave: true, sec: r.dur, src: h.id, name: s.name, icon: s.icon });
    emit(st, { t: 'debuff', tgt: e.id });
  }
  /* Удар врага вплотную по друиду под Природным захватом (damage, 120): шанс 35% (Улучшенный — +15/30/45/65%) опутать его, 1 заряд. */
  function druidStruck(st, h, e, opt) {
    const f = h.effects.find(function (x) { return x.kind === 'natgrasp'; }); if (!f || e.boss) return;
    const n = opt.blow ? 1 : Math.max(1, Math.round(atkSwings(e)));
    if (st.rnd() >= 1 - Math.pow(1 - f.chance, n)) return;
    h.effects = h.effects.filter(function (x) { return x !== f; });
    druidRoots(st, h, e, f.roots); log(st, h.name + ': «' + f.name + '» опутывает — ' + e.name, 'skill');
  }
  /* Знамение ясности: удар оружием — Ясность мысли (16870, 15 с), 2 срабатывания в минуту времени ударов. */
  function druidSwing(st, h, opt) {
    if (!h.wt || !h.wt.omen || !opt.auto || st.rnd() >= DRUID_CLASSIC.omenPpm * (opt.secs === undefined ? TURN_SEC : opt.secs) / 60) return;
    addEffect(h, { kind: 'clearcast', sec: 15, src: h.id, name: 'Ясность мысли', icon: SKILLS.natgrasp.icon }); emit(st, { t: 'buff', tgt: h.id });
  }
  /* Урон силы заклинания в секунду — выбор между Гневом и Звездным огнём (общий расчёт, 226). */
  function druidSpellRate(h, s) { return spellPerSecond(h, s, druidDmgMul(h, { skill: s }), druidCritBonus(h, s), druidCritMul(h, { skill: s })); }
  /* Один ИИ друида-заклинателя: Исцеление — лекарь, Баланс и друид до 10 ур. — боец. Порядок: Дубовая кожа (бьют, здоровья мало) → лечение (лекарь — по
     прогнозу healNeedy; боец — союзник ниже 40%) → снятие яда и проклятия → Озарение → враг вплотную (Гнев деревьев, Природный захват) → Спячка →
     урон: Волшебный огонь, Гроза (трое и больше), Рой насекомых, Лунный огонь, затем Гнев или Звездный огонь — что сильнее за секунду чтения. */
  function druidTurn(st, h) {
    const foes = alive(st.enemies); if (!foes.length) return; if (!h.turnStep && !h.beast) h.drTurn = (h.drTurn || 0) + 1;
    const T = h.wt || {}, healer = !h.neutralTraining && h.role === 'heal', t = focusEnemy(st), P = CLASSIC_SPELL_PARTS;
    const allies = alive(st.heroes).filter(function (x) { return !x.dummy || healer; }), others = allies.filter(function (x) { return x !== h && !x.pet && !x.dummy; });
    const has = function (s) { return h.skills.indexOf(s) !== -1 && (!h.beast || FERAL_CLASSIC.human.indexOf(s) !== -1); }, R = function (s) { return druidRank(h, s); };
    const know = function (s) {
      if (!has(s) || h.cd[s] || castElse(h, s)) return false;
      const c = druidManaCost(h, s); if (c && h.maxMana && h.mana < c) { h.oomHit = true; return false; }
      return true;
    };
    const sk = function (s) { return !(h.form && DRUID_CLASSIC.moonkin.indexOf(s) === -1) && know(s); };
    /* Ясность мысли, Благоволение природы и Природная стремительность тратятся первым заклинанием, которому помогли. */
    const go = function (s) {
      const keep = h.pushNow ? druidKeepChance(h, s) : 0, r = R(s), casts = r && r.cast > 0 && !r.channel;
      if (keep && st.rnd() < keep) h.pushNow = 0;
      const cc = manaCostOf(h, s) > 0 && druidEff(h, 'clearcast'), ng = casts && druidEff(h, 'natgrace'), ns = casts && DRUID_CLASSIC.nature.indexOf(s) !== -1 && druidEff(h, 'natswift');
      if (!use(st, h, s)) return false;
      if (cc || ng || ns) h.effects = h.effects.filter(function (f) { return f !== cc && f !== ng && f !== ns; });
      if (DRUID_CLASSIC.once.indexOf(s) !== -1) (h.longUsed = h.longUsed || {})[s] = true;
      return true;
    };
    const buff = function (x, s, eff) { addEffect(x, Object.assign({ src: h.id, name: SKILLS[s].name, icon: SKILLS[s].icon }, eff)); emit(st, { t: 'buff', tgt: x.id }); };
    const crit = function () { if (T.natgrace) buff(h, 'natgrasp', { kind: 'natgrace', sec: 15, name: 'Благоволение природы', desc: 'следующее заклинание читается на 0,5 с быстрее' }); };
    let hitOk = false;
    const hit = function (s, x, mult, opt) {
      const n = st.events.length; damage(st, h, x, mult, Object.assign({ type: 'magic', skill: s, critBonus: druidCritBonus(h, s) }, opt || {}));
      const ev = st.events.slice(n).find(function (e) { return e.t === 'dmg' && e.src === h.id && e.tgt === x.id; });
      hitOk = !!ev && !ev.miss && !ev.immune; if (hitOk && ev.crit) crit();
    };
    const dotOn = function (s, x) { const r = R(s); if (x.hp <= 0 || !hitOk) return; addEffect(x, { kind: 'dot', mult: P[s].o, sec: r.dur, dur: r.dur, src: h.id, skill: s, name: SKILLS[s].name, icon: SKILLS[s].icon }); emit(st, { t: 'debuff', tgt: x.id }); };
    /* Попадание заклинания без прямого урона (Рой насекомых, Гнев деревьев, Спячка, Волшебный огонь). */
    const lands = function (s, x) { hitOk = skillLands(st, h, x, 'magic', s); return hitOk; };
    /* Лечение: Дар природы — в силе лечения (setup), Улучшенное омоложение +5% за ранг. Лечение по времени — секунды Classic, без критов. */
    const healOut = function (s, x, raw, opt) { const n = st.events.length; heal(st, h, x, raw, Object.assign({ critBonus: druidCritBonus(h, s) }, opt || {})); if (st.events.slice(n).some(function (e) { return e.t === 'heal' && e.src === h.id && e.crit; })) crit(); };
    const hotOn = function (s, x) { const r = R(s), all = h.healPow * spellPart(h, { skill: s }, 'o').ref / h.healBase * P[s].o * (s === 'rejuv' ? 1 + 0.05 * (T.imprejuv || 0) : 1); addEffect(x, { kind: 'hot', perSec: all / r.dur, sec: r.dur, src: h.id, skill: s, name: SKILLS[s].name, icon: SKILLS[s].icon }); emit(st, { t: 'buff', tgt: x.id }); };
    const myHot = function (x, s) { return x.effects.find(function (f) { return f.kind === 'hot' && f.src === h.id && f.skill === s; }); };
    const directOf = function (s) { const p = spellPart(h, { skill: s }, 'h'); return h.healPow * p.ref / h.healBase * P[s].h; };
    const cast = function (s, x) { if (!go(s)) return false; if (s === 'rejuv') { hotOn('rejuv', x); return true; } healOut(s, x, h.healPow * P[s].h); if (s === 'regrowth') hotOn('regrowth', x); return true; };
    /* Прямое лечение по ране: из закрывающих её до 80% ХП — срочно самое быстрое, без спешки самое дешёвое за единицу; рана больше любого — самое большое. */
    const bestHeal = function (x, urgent, deficit) {
      const list = ['htouch', 'regrowth'].filter(sk).map(function (s) { return { s: s, amt: directOf(s), sec: castSeconds(h, s), mana: druidManaCost(h, s) }; }); if (!list.length) return false;
      const need = deficit !== undefined ? deficit : Math.max(0, (0.8 - pct(x)) * x.maxHp), fit = list.filter(function (o) { return o.amt >= need; });
      const pick = fit.length ? fit.sort(function (a, b) { return urgent ? a.sec - b.sec || a.mana - b.mana : a.mana / a.amt - b.mana / b.amt; })[0] : list.sort(function (a, b) { return b.amt - a.amt; })[0];
      return cast(pick.s, x);
    };
    const attackers = foes.filter(function (e) { return e.aggro === h.id && !heldOff(e); });
    const close = attackers.filter(function (e) { return !e.boss && atCaster(e, h) && !pinned(e); }).sort(function (a, b) { return b.atk - a.atk; });
    /* Дубовая кожа 22812: бьют вплотную, здоровья меньше половины — физический урон −20%, чтение дольше на 1 с, удары реже на 25%, 15 с. */
    if (sk('barkskin') && pct(h) < DRUID_CLASSIC.barkHp && attackers.some(function (e) { return atCaster(e, h) && e.type !== 'magic'; })) { const r = R('barkskin'); go('barkskin'); buff(h, 'barkskin', { kind: 'wall', phys: true, mult: 1 - r.reduce / 100, slower: r.slower, swingSlow: 0.25, sec: r.secs }); return; }
    /* Лекарь (владелец 2026-12-30: «раскидывать хотки, сначала смотреть, как идёт отхил», «танка держать главное… потерять дд — терпимо»). Танк жив: на раненом
       танке сначала Омоложение (здоровья не меньше HEAL.first); большое лечение — когда здоровье уже ниже HEAL.big, а прогноз вместе с идущим лечением по времени
       ниже порога: танк и сам лекарь — HEAL.tank, остальные — HEAL.other и только при запасе маны HEAL.spare. Танка нет — всем поровну по healNeedy. */
    const HEAL = DRUID_CLASSIC.heal, tank = healer && allies.find(function (a) { return a.role === 'tank' && !a.pet && !a.dummy; });
    if (tank && pct(tank) < HEAL.hot && pct(tank) >= HEAL.first && !myHot(tank, 'rejuv') && sk('rejuv')) { cast('rejuv', tank); return; }
    const tankNeedy = function () {
      const inc = healForecast(st, h), main = function (x) { return x === tank ? 2 : x === h ? 1 : 0; };
      const soon = function (x) { return healAfter(x, inc) + x.effects.reduce(function (a, f) { return a + (f.kind === 'hot' ? f.perSec * Math.min(f.sec, HEAL.look) : 0); }, 0) / x.maxHp; };
      return allies.filter(function (x) { return pct(x) < HEAL.big && (main(x) || h.mana > h.maxMana * HEAL.spare); }).map(function (x) { return { x: x, after: soon(x) }; })
        .filter(function (n) { return n.after < (main(n.x) ? HEAL.tank : HEAL.other); }).sort(function (a, b) { return main(b.x) - main(a.x) || a.after - b.after; });
    };
    const need = !healer ? [] : tank ? tankNeedy() : healNeedy(st, h, allies);
    if (need.length) {
      const x = need[0].x, after = need[0].after, wound = Math.max(0, (0.8 - after) * x.maxHp);
      if (after < DRUID_CLASSIC.urgent) {
        /* Срочно: Быстрое восстановление (съедает Омоложение или Восстановление — 12 или 18 с их лечения), Природная стремительность + Целительное прикосновение. */
        const r = has('swiftmend') && R('swiftmend'), eat = r && ['rejuv', 'regrowth'].map(function (s) { const f = myHot(x, s); return f && { f: f, amt: f.perSec * r[s] }; }).filter(Boolean).sort(function (a, b) { return b.amt - a.amt; })[0];
        if (eat && sk('swiftmend')) { go('swiftmend'); x.effects = x.effects.filter(function (f) { return f !== eat.f; }); healOut('swiftmend', x, eat.amt, { exact: true }); return; }
        if (sk('natswift') && sk('htouch') && !druidEff(h, 'natswift')) { go('natswift'); buff(h, 'natswift', { kind: 'natswift', turns: 999, permanent: true, desc: 'следующее заклинание природы — мгновенно' }); cast('htouch', x); return; }
        if (tank && pct(x) < HEAL.first && !myHot(x, 'regrowth') && sk('regrowth')) { cast('regrowth', x); return; } /* быстрее Целительного прикосновения и лечит дальше само */
        if (bestHeal(x, true, wound)) return;
      }
      /* Спокойствие: трое и больше в беде — канал 10 с, 5 тиков на отряд; угроза −50/100% (Улучшенное спокойствие). */
      if (need.length >= DRUID_CLASSIC.tranq && !h.chan && sk('tranq')) { go('tranq'); channel(st, h, 'tranq', function (f) { allies.filter(function (a) { return a.hp > 0; }).forEach(function (a) { heal(st, h, a, h.healPow * P.tranq.h * f, { noCrit: true, skill: 'tranq', threat: 1 - 0.5 * (T.imptranq || 0) }); }); }); return; }
    }
    /* Снятие недугов: яд — Устранение яда (26; яды 8 с снимаются сами) или Выведение яда (14), проклятие — Снятие проклятья (24). */
    const foul = function (x, k) { return x.effects.find(function (f) { return f[k] && String(f.src || '').charAt(0) !== 'h'; }); };
    const cure = has('abolishpoison') ? 'abolishpoison' : 'curepoison', sick = [['poison', cure], ['curse', 'decurse']].map(function (q) { const x = sk(q[1]) && allies.find(function (a) { return !a.dummy && foul(a, q[0]); }); return x && { x: x, f: foul(x, q[0]), s: q[1] }; }).find(Boolean);
    if (sick) {
      go(sick.s); sick.x.effects = sick.x.effects.filter(function (f) { return f !== sick.f; }); emit(st, { t: 'buff', tgt: sick.x.id });
      if (sick.s === 'abolishpoison') buff(sick.x, 'abolishpoison', { kind: 'abolishpoison', sec: R('abolishpoison').secs });
      log(st, h.name + ': «' + SKILLS[sick.s].name + '» снимает «' + sick.f.name + '» с ' + sick.x.name, 'skill'); return;
    }
    if (need.length) {
      const x = need[0].x, after = need[0].after;
      if (after >= 0.4 && !myHot(x, 'rejuv') && sk('rejuv')) { cast('rejuv', x); return; }
      if (!tank && after < 0.4 && !myHot(x, 'regrowth') && sk('regrowth')) { cast('regrowth', x); return; }
      if (pct(x) < 0.9 && bestHeal(x, after < 0.35, Math.max(0, (0.8 - after) * x.maxHp))) return; /* почти целому прямое лечение не в прок */
    }
    if (!healer) {
      /* Боец лечит (союзник или сам ниже 40% ХП, не чаще раза в 2 хода); облик совуха ради этого снимает, только если лекаря в отряде нет. */
      const low = allies.filter(function (a) { return !a.pet; }).sort(function (a, b) { return pct(a) - pct(b); })[0], free = !h.form || !others.some(function (x) { return x.role === 'heal'; });
      if (low && free && pct(low) < OFF_HEAL.pct && !(h.offHealAt > h.drTurn - 2 * ROUND_TURNS) && (know('htouch') || know('regrowth'))) { druidFormOff(st, h); if (bestHeal(low, true)) { h.offHealAt = h.drTurn; return; } }
      if (attackers.length && pct(h) < DRUID_CLASSIC.selfHot && !myHot(h, 'rejuv') && sk('rejuv')) { cast('rejuv', h); return; }
    }
    /* Озарение 29166: мана от духа +400% и при чтении, 20 с — кому маны нужнее. */
    const dry = sk('innervate') && allies.filter(function (x) { return x.maxMana && x.spiritMana; }).sort(function (a, b) { return a.mana / a.maxMana - b.mana / b.maxMana; })[0];
    if (dry && dry.mana / dry.maxMana < (dry === h ? DRUID_CLASSIC.innerSelf : DRUID_CLASSIC.innerAlly)) { const r = R('innervate'); go('innervate'); buff(dry, 'innervate', { kind: 'innervate', pct: r.pct / 100, sec: r.secs }); return; }
    /* Обратно в облик совуха: все целы, мана есть. */
    if (!h.form && has('moonkin') && know('moonkin') && h.mana > h.maxMana * DRUID_CLASSIC.formMana && allies.every(function (a) { return a.pet || pct(a) > DRUID_CLASSIC.formHp; })) { go('moonkin'); druidFormOn(st, h, 'moonkin'); return; }
    if (!t) return;
    /* Враг вплотную, ничем не удержан: Гнев деревьев (сильнейший, лучше не цель отряда) — друид отходит; Природный захват — пока бьют. */
    const root = sk('entangle') ? close.filter(function (e) { return pct(e) > DRUID_CLASSIC.rootHp && !immuneTo(e, 'nature'); }).sort(function (a, b) { return (a === t) - (b === t); })[0] : null;
    if (close.length && sk('natgrasp') && !druidEff(h, 'natgrasp')) { const r = R('natgrasp'); go('natgrasp'); buff(h, 'natgrasp', { kind: 'natgrasp', chance: Math.min(1, r.chance / 100 + [0, 0.15, 0.30, 0.45, 0.65][T.impnatgrasp || 0]), roots: CLASSIC_SPELLS.entangle.ranks[r.roots - 1], sec: r.secs }); return; }
    if (root) { go('entangle'); if (lands('entangle', root)) { druidRoots(st, h, root, R('entangle')); } return; }
    /* Спячка 2637 — как Превращение (226). */
    const zz = sk('hibernate') ? ccTarget(foes, t, DRUID_CLASSIC.sleep, function (f) { return f.sleep && f.src === h.id; }) : null;
    if (zz) { const r = R('hibernate'); go('hibernate'); if (lands('hibernate', zz)) { addEffect(zz, { kind: 'stun', brk: true, sleep: true, sec: r.secs, src: h.id, name: SKILLS.hibernate.name, icon: SKILLS.hibernate.icon }); emit(st, { t: 'debuff', tgt: zz.id }); log(st, h.name + ': «' + SKILLS.hibernate.name + '» — ' + zz.name + ' спит', 'skill'); } return; }
    if (healer) { /* как жрец (225): бережёт ману на лечение и не обгоняет угрозу танка */
      const tank = st.heroes.find(function (x) { return x.role === 'tank' && x.hp > 0 && !x.pet; }), th = function (x) { return (t.threat && t.threat[x.id]) || 0; };
      if (others.length && h.mana < h.maxMana * HEAL.dps) return;
      if (tank && (t.aggro !== tank.id || th(h) >= 0.5 * th(tank))) return;
    }
    const lives = t.boss || foes.length >= 2 || t.hp > h.atkBase * 4;
    /* Волшебный огонь: в отряде бьют оружием, цель проживёт — броня −N на 40 с. */
    if (lives && sk('faeriefire') && !hasEff(t, 'faeriefire') && others.some(function (x) { return x.role !== 'heal' && !spellCaster(x); })) { const r = R('faeriefire'); go('faeriefire'); if (lands('faeriefire', t)) { addEffect(t, { kind: 'faeriefire', amt: r.armor, sec: r.secs, src: h.id, name: SKILLS.faeriefire.name, icon: SKILLS.faeriefire.icon }); emit(st, { t: 'debuff', tgt: t.id }); } return; }
    /* Гроза: трое и больше — канал 10 тиков по всем, их удары реже на 25%, пока идёт (Оковы и сон — не по площади). */
    if (!healer && foes.length >= DRUID_CLASSIC.aoe && !shackleUp(st) && !h.chan && sk('hurricane')) {
      const r = R('hurricane'); go('hurricane');
      channel(st, h, 'hurricane', function (f) { const l = alive(st.enemies).filter(function (e) { return !heldOff(e); }); if (!l.length) return false; l.forEach(function (e) { hit('hurricane', e, P.hurricane.d * f, { noCrit: true, periodic: true }); if (hitOk && e.hp > 0) addEffect(e, { kind: 'atkslow', amt: r.haste / 100, sec: r.dur / r.over.ticks, src: h.id, name: SKILLS.hurricane.name, icon: SKILLS.hurricane.icon }); }); });
      return;
    }
    /* ДоТы — по цели отряда и мультидотом (dotTarget, 130). */
    const swarm = sk('insectswarm') ? dotTarget(st, h, SKILLS.insectswarm.name, R('insectswarm').dur / TURN_SEC) : null;
    if (swarm && !immuneTo(swarm, 'nature') && (lives || swarm !== t)) { const r = R('insectswarm'); go('insectswarm'); if (lands('insectswarm', swarm)) { dotOn('insectswarm', swarm); addEffect(swarm, { kind: 'miss', amt: r.miss / 100, sec: r.dur, src: h.id, name: SKILLS.insectswarm.name, icon: SKILLS.insectswarm.icon }); } return; }
    const burn = sk('moonfire') ? dotTarget(st, h, SKILLS.moonfire.name, R('moonfire').dur / TURN_SEC) : null;
    const freed = burn && burn !== t && burn.effects.some(function (f) { return f.kind === 'root' && f.brkHit; }); /* прямой урон снял бы корни со второго врага */
    if (burn && !freed && !immuneTo(burn, 'arcane')) { go('moonfire'); hit('moonfire', burn, P.moonfire.d); dotOn('moonfire', burn); return; }
    /* Основное заклинание: сильнейшее за секунду чтения; если друида не бьют, а маны на добивание цели им не хватит — самое дешёвое за единицу урона. */
    const nukes = ['wrath', 'starfire'].filter(function (s) { return sk(s) && !immuneTo(t, SKILL_SCHOOL[s]); }).map(function (s) { const rate = druidSpellRate(h, s); return { s: s, rate: rate, perMana: rate * Math.max(1.5, castSeconds(h, s)) / Math.max(0.01, druidManaCost(h, s)) }; }).sort(function (a, b) { return b.rate - a.rate; });
    if (nukes.length > 1 && !attackers.length && t.hp > h.mana * nukes[0].perMana) nukes.sort(function (a, b) { return b.perMana - a.perMana; });
    const main = nukes.length ? nukes[0].s : null;
    if (!main) return;
    go(main); hit(main, t, P[main].d);
    if (main === 'starfire' && T.impstarfire && hitOk && t.hp > 0 && !t.boss && st.rnd() < 0.03 * T.impstarfire) addEffect(t, { kind: 'stun', sec: stunSecs(t, 3, 'trigger'), src: h.id, name: 'Улучшенный звездный огонь', icon: SKILLS.starfire.icon }); /* 16922: 3 с */
  }
