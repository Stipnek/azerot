  /* Маг по Classic 1.12 (Э7, владелец 2026-12-18: «как у воина, жреца, паладина, охотника и чернокнижника»). Образец — чернокнижник (229):
     умения тренера одинаковы у всех спеков и до 10 ур. без спека (MAGE_TRAINER, 010), один ИИ на всех. Числа — ранги Classic
     (src/generated/classic-spells.json, SPELL_CHAINS и mage_numbers в scripts/build_classic_data.py): урон, мана, каст, перезарядка,
     длительность (dur, secs), замедление (slow). Таланты — 240 (MAGE_ARCANE/FIRE/FROST), их действие — здесь.
     Адаптации к автобою (правило 15 плана, раздел «Адаптации Classic»; решения владельца 2026-12-18):
     — доспех (Морозный, Ледяной, Магический — по спеку и уровню) и Чародейский интеллект на отряд — весь бой с начала, без маны и хода
       (перебаф «а», как Шкура демона и Слово силы: Стойкость); бафф двух магов не складывается (Classic);
     — замедления (Ледяная стрела, Конус холода, Окоченение Снежной бури, Взрывная волна) — только бег (move, amt 0, как Подрезать крылья
       и Проклятие изнеможения); замедление ударов от Морозного доспеха не переносится — скорость ударов врага не трогаем;
     — Кольцо льда держит по правилу корней игры (160): враг не подходит, босса не держит; прямой урон снимает корни, тики — нет (brkHit,
       120; владелец 2026-12-18); Скачок — только если Кольцо не помогло (на перезарядке или нет маны);
     — Ледяная глыба — здоровья меньше 20% и мага бьют: 10 с неуязвимости, маг не действует; Прилив сил — маны меньше 20%, канал 8 с;
       оба раз за бой, в подземелье — раз за заход (iceBlockUsed, evocUsed в carry, 180), перезарядки Classic 5 и 8 мин;
     — Холодная хватка (10 мин) — раз за бой: когда враг снова вплотную, а Кольцо льда на перезарядке, или Ледяная преграда на перезарядке
       и здоровья меньше половины.
     Часть 2 (владелец 2026-12-18):
     — Превращение — как Сковывание нежити жреца (225): врагов 2–3, второй враг (зверь или гуманоид — Classic 118: «Only works on Beasts,
       Humanoids and Critters»; не босс, не цель отряда, без ДоТов героев — Х26) выключен на секунды ранга, одно за раз; контроль brk: отряд
       его не бьёт, пока есть другие, площадь не применяется, урон снимает (shackleUp/heldOff, 130; 120);
     — Антимагия — как Удар щитом и Зуботычина воина (220): заклинатель врага (не босс) — школа заблокирована на секунды ранга; без
       глобальной перезарядки (SpellCategories Classic Era: StartRecoveryCategory 0);
     — самоцвет маны — как камень здоровья (229): лучший из четырёх с начала боя, только у самого мага (Wowhead Classic 5514, 5513, 8007,
       8008: «Персональный при получении», «Уникальный»); маны меньше 35% — съедает сам в начале хода, хода не тратит, раз за бой;
     — Щит маны — мага бьют вплотную, щита нет, маны больше половины; Защита от огня и от магии льда — враг этой школы бьёт мага (как Защита
       от темной магии чернокнижника, 229), перезарядка общая (SpellCategories: Category 56); Снятие малого проклятия — проклятие врага на
       союзнике; Ослабление и Усиление магии — до боя по составу боя (mageMagicSetup); Сотворение воды и пищи, Замедленное падение,
       Распознавание магии — в книге, в бою не действуют. */
  const MAGE_OWN = Object.freeze({ fire: 'fireball', frost: 'frostbolt', arcane: 'missiles' }); /* основное заклинание спека */
  const MAGE_CLASSIC = {
    aoe: 3, nearAoe: 3, evocMana: 0.20, blockHp: 0.20, snapHp: 0.5, missilesMana: 0.5, pyroHp: 0.9, gemMana: 0.35, shieldMana: 0.5,
    /* Превращение (118): звери и гуманоиды (зверьков Classic — critter — в боях игры нет) */
    poly: ['humanoid', 'beast'],
    /* Самоцветы маны — от лучшего; имя эффекта — предмет Classic (ruRU Wowhead) */
    gems: [['manaruby', 'Рубин маны'], ['manacitrine', 'Цитрин маны'], ['manajade', 'Нефрит маны'], ['manaagate', 'Агат маны']],
    wards: ['fireward', 'frostward'],
    /* Заклинания льда — для Холодной хватки и талантов ветки Лёд (Classic: SpellFamily мага, школа льда). */
    frost: ['frostbolt', 'cone', 'frostnova', 'blizzard', 'icebarrier', 'iceblock', 'frostward'],
    /* Ветка «Огонь» и Пылающая душа, Сотрясение, Повелитель стихий — заклинания огня. */
    fire: ['fireball', 'fireblast', 'scorch', 'flamestrike', 'pyroblast', 'blastwave'],
    armors: ['frostarmor', 'icearmor', 'magearmor'] };
  function mageRank(h, s) { const d = CLASSIC_SPELLS[s]; return d ? CLASSIC.spellRank(d.ranks, h.level) : null; }
  function mageNum(h, x) { return CLASSIC.rankAmount(x, h.level); }
  function mageSchool(s) { return SKILL_SCHOOL[s] || null; }
  function mageEff(h, kind) { return h.effects && h.effects.find(function (f) { return f.kind === kind && f.src === h.id; }); }
  /* Цена с талантами и эффектами: Ясность мысли — бесплатно, Мощь тайной магии +30% (12042), Направленная сила льда −5% за ранг. */
  function mageManaCost(h, skill) {
    const c = manaCostOf(h, skill); if (!c || !h || h.cls !== 'mage') return c;
    if (mageEff(h, 'clearcast')) return 0;
    const T = h.wt || {}, ap = mageEff(h, 'arcpow');
    return c * (ap ? 1 + ap.pct / 100 : 1) * (T.frostchanneling && mageSchool(skill) === 'frost' ? 1 - 0.05 * T.frostchanneling : 1);
  }
  /* Время чтения с талантами (castSeconds, 130): Улучшенный огненный шар и Улучшенная ледяная стрела −0,1 с за ранг; Присутствие разума —
     следующее заклинание с чтением меньше 10 с мгновенно (каналы — нет: у них нет времени чтения). */
  function mageCast(h, skill, c, r) {
    if (!h || h.cls !== 'mage' || !(c > 0) || (r && r.channel)) return c;
    const T = h.wt || {};
    if (skill === 'fireball' && T.impfireball) c -= 0.1 * T.impfireball;
    if (skill === 'frostbolt' && T.impfrostbolt) c -= 0.1 * T.impfrostbolt;
    if (c < 10 && mageEff(h, 'pom')) c = 0;
    return Math.max(0, c);
  }
  /* Урон от талантов (talentDmgMul, 240): Магическая нестабильность (все заклинания), Мощь тайной магии (прямой урон), Сила огня, Пронзающий лед,
     Улучшенный конус холода; Специализация на жезлах — урон жезла. */
  function mageDmgMul(src, opt) {
    const T = src.wt || {}, s = opt.skill;
    if (opt.wand) return T.wandspec ? 1 + [0, 0.13, 0.25][T.wandspec] : 1;
    if (!s || opt.auto || opt.refl) return 1;
    const school = mageSchool(s), ap = !opt.dot && mageEff(src, 'arcpow');
    let m = 1 + 0.01 * (T.arcinstab || 0);
    if (ap) m *= 1 + ap.pct / 100;
    if (T.firepower && school === 'fire') m *= 1 + 0.02 * T.firepower;
    if (T.piercingice && school === 'frost') m *= 1 + 0.02 * T.piercingice;
    if (T.impcone && s === 'cone') m *= 1 + [0, 0.15, 0.25, 0.35][T.impcone];
    return m;
  }
  /* Бонус крита: Ледяные осколки — бонус крита заклинаний льда +20% за ранг (×1,5 → до ×2, Classic). */
  function mageCritMul(src, opt) { return src.wt && src.wt.iceshards && mageSchool(opt.skill) === 'frost' ? (1 + 0.5 * (1 + 0.2 * src.wt.iceshards)) / 1.5 : 1; }
  /* Шанс крита: Магическая нестабильность +1% за ранг, Улучшенный чародейский взрыв +2%, Испепеление (Огненный взрыв, Ожог) +2%,
     Улучшенный огненный столб +5%, Критическая масса (огонь) +2%, Возгорание (огонь, +10% за слой), Зимняя стужа на цели (лёд, +2% за слой),
     Обледенение — по замороженной цели +10% за ранг. */
  function mageCritBonus(h, s, tgt) {
    const T = h.wt || {}, school = mageSchool(s), cb = school === 'fire' && mageEff(h, 'combust');
    let c = 0.01 * (T.arcinstab || 0);
    if (s === 'arcexplosion') c += 0.02 * (T.impae || 0);
    if (s === 'fireblast' || s === 'scorch') c += 0.02 * (T.incinerate || 0);
    if (s === 'flamestrike') c += 0.05 * (T.impflamestrike || 0);
    if (school === 'fire') c += 0.02 * (T.critmass || 0) + (cb ? cb.pct / 100 * cb.stacks : 0);
    const wc = school === 'frost' && tgt && tgt.effects && tgt.effects.find(function (f) { return f.kind === 'wchill'; });
    if (wc) c += 0.02 * wc.stacks;
    if (T.shatter && tgt && mageFrozen(tgt)) c += 0.10 * T.shatter;
    return c;
  }
  /* Заморожен: корни Кольца льда или Обморожения (Обледенение, Classic «frozen»). */
  function mageFrozen(u) { return !!(u.effects && u.effects.some(function (f) { return (f.kind === 'root' || f.kind === 'stun') && f.frozen; })); } /* stun — «Ледяная буря» Джайны (237) */
  /* Получаемый урон врага: Уязвимость к огню (Улучшенный ожог, 22959) — урон огнём от любого героя +3% за слой (Classic: дебафф на цели). */
  function mageTakenMul(src, tgt, opt, type) {
    if (type !== 'magic' || src.side === tgt.side || !tgt.effects || !tgt.effects.length) return 1;
    const fv = tgt.effects.find(function (f) { return f.kind === 'firevuln'; });
    return fv && schoolOf(src, opt) === 'fire' ? 1 + fv.amt * fv.stacks : 1;
  }
  /* Ледяная глыба: невосприимчивость ко всему урону (damage, 120). */
  function mageBlocked(u) { return !!(u.effects && u.effects.some(function (f) { return f.kind === 'iceblock'; })); }
  /* Шанс, что урон не собьёт каст или канал: Улучшенный чародейский снаряд 20% за ранг, Пылающая душа (огонь) 35% за ранг, Ледяная преграда
     на маге — чтение не сбивается (Classic 11426: «While the shield holds, spells will not be interrupted»). */
  function mageKeepChance(h, s) {
    const T = h.wt || {};
    if (h.effects && h.effects.some(function (f) { return f.kind === 'shield' && f.barrier; })) return 1;
    if (s === 'missiles' && T.impmissiles) return 0.20 * T.impmissiles;
    if (T.burningsoul && mageSchool(s) === 'fire') return 0.35 * T.burningsoul;
    return 0;
  }
  /* Доспех мага по спеку и уровню (Classic-обычай): Огонь и Тайная магия — Магический доспех с 34 (мана при чтении), Лёд и до 34 —
     Ледяной с 30 (Защита от льда), иначе Морозный. */
  function mageArmorOf(h) {
    const has = function (s) { return h.skills.indexOf(s) !== -1; };
    if (has('magearmor') && h.spec !== 'frost' && h.spec) return 'magearmor';
    return has('icearmor') ? 'icearmor' : has('frostarmor') ? 'frostarmor' : null;
  }
  function mageArmorText(h, id) {
    const r = mageRank(h, id), fw = 1 + 0.15 * ((h.wt && h.wt.frostwarding) || 0);
    if (id === 'magearmor') return '+' + mageNum(h, r.resist) + ' ко всем сопротивлениям, ' + r.castRegen + '% восполнения маны при чтении';
    return '+' + Math.round(mageNum(h, r.armor) * fw) + ' к броне' + (r.frostRes ? ', +' + Math.round(mageNum(h, r.frostRes) * fw) + ' к сопротивлению льду' : '');
  }
  /* Вкладка героя (permanentEffects, 100): доспех и Чародейский интеллект на весь бой, числа ранга уровня героя. */
  function magePermanent(spec, level) {
    const lv = Number.isInteger(level) ? level : 1, h = { level: lv, spec: spec, wt: {}, skills: MAGE_TRAINER.filter(function (x) { return x[1] <= lv; }).map(function (x) { return x[0]; }) };
    const out = [], a = mageArmorOf(h);
    if (a) out.push({ id: a, kind: 'armor', name: SKILLS[a].name, icon: SKILLS[a].icon, level: MAGE_TRAINER.find(function (x) { return x[0] === a; })[1], desc: mageArmorText(h, a) + ' на весь бой.' });
    const r = mageRank(h, 'arcint');
    out.push({ id: 'arcint', kind: 'arcint', name: SKILLS.arcint.name, icon: SKILLS.arcint.icon, level: 1, desc: '+' + mageNum(h, r.int) + ' к интеллекту отряда на весь бой.' });
    return out;
  }
  /* Интеллект героя: запас маны и крит заклинаний Classic (CLASSIC.mana, CLASSIC.spellCrit) — как при расчёте героя (applyClassicHero, 110). */
  function mageAddInt(x, add) {
    const c = x.classic, int = c.stats.int || 0, lv = x.level;
    if (x.maxMana && x.manaUnit) { const m = Math.round((CLASSIC.mana(x.cls, lv, int + add) - CLASSIC.mana(x.cls, lv, int)) * x.manaUnit * (x.primaryMultiplier || 1)); x.maxMana += m; x.mana += m; }
    if (x.maxMana && x.spellCrit !== undefined) x.spellCrit += (CLASSIC.spellCrit(x.cls, lv, int + add) - CLASSIC.spellCrit(x.cls, lv, int)) / 100;
    c.stats = Object.assign({}, c.stats, { int: int + add });
  }
  /* Начало боя (после талантов, 110): Чародейский интеллект на отряд (один — высший ранг), доспех, таланты на запас маны, броню и восполнение. */
  function mageClassicSetup(st) {
    const mages = st.heroes.filter(function (h) { return h.cls === 'mage' && !h.pet && !h.dummy; }); if (!mages.length) return;
    const ai = mages.filter(function (h) { return h.skills.indexOf('arcint') !== -1; }).sort(function (a, b) { return b.level - a.level; })[0];
    if (ai) {
      const add = mageNum(ai, mageRank(ai, 'arcint').int);
      st.heroes.forEach(function (x) {
        if (x.pet || x.dummy || !x.classic || !x.classic.stats) return; /* весь отряд, как в Classic; у героев без маны интеллект ничего не меняет */
        mageAddInt(x, overScroll(x, 'int', add) * raceStat(x.race, 'int'));
        x.effects.push({ kind: 'arcint', turns: 999, permanent: true, src: ai.id, name: SKILLS.arcint.name, icon: SKILLS.arcint.icon, amt: add, desc: '+' + add + ' к интеллекту' });
      });
    }
    mages.forEach(function (h) {
      const T = h.wt || {}, id = mageArmorOf(h), all = function (n) { h.resist = Object.assign({}, h.resist); RESIST_SCHOOLS.forEach(function (s) { h.resist[s] = (h.resist[s] || 0) + n; }); };
      if (id) {
        const r = mageRank(h, id), fw = 1 + 0.15 * (T.frostwarding || 0);
        if (r.armor) h.armorValue = (h.armorValue || 0) + Math.round(mageNum(h, r.armor) * fw);
        if (r.frostRes) { h.resist = Object.assign({}, h.resist); h.resist.frost = (h.resist.frost || 0) + Math.round(mageNum(h, r.frostRes) * fw); }
        if (r.resist) all(mageNum(h, r.resist));
        if (r.castRegen) h.castRegen = (h.castRegen || 0) + r.castRegen / 100;
        h.effects.push({ kind: 'armor', turns: 999, permanent: true, src: h.id, name: SKILLS[id].name, icon: SKILLS[id].icon, desc: mageArmorText(h, id) });
      }
      if (T.arcresil && h.classic) h.armorValue = (h.armorValue || 0) + Math.round(h.classic.stats.int * 0.5); /* Чародейская стойкость: броня +50% интеллекта */
      if (T.arcmind && h.maxMana) { const m = Math.round(h.maxMana * 0.02 * T.arcmind); h.maxMana += m; h.mana += m; } /* Чародейский ум: запас маны +2% за ранг */
      if (T.arcmed) h.castRegen = (h.castRegen || 0) + 0.05 * T.arcmed; /* Чародейская медитация: 5% за ранг */
      if (T.magicabsorb) all(2 * T.magicabsorb); /* Магическое поглощение: все сопротивления +2 за ранг */
      /* Самоцвет маны: лучший из сотворённых до боя (ранг уровня — число Classic «restore X to Y mana»), раз за бой (mageGemUse). */
      const g = MAGE_CLASSIC.gems.find(function (x) { return h.skills.indexOf(x[0]) !== -1; });
      if (g) { const r = mageRank(h, g[0]); h.manaGem = { id: g[0], name: g[1], min: mageNum(h, r.restore.min), max: mageNum(h, r.restore.max) }; }
    });
  }
  /* Ослабление и Усиление магии (604, 1008; владелец 2026-12-19): баффы Classic на союзника на 10 мин, один из двух на герое — перебаф до
     боя (адаптация «а»), весь бой, бесплатно, как Чародейский интеллект. Выбор — по советам Classic (warcraft.wiki.gg, «Tips and tactics»):
     в бою есть враг со школой заклинаний (ENEMIES[k].school, 205) — Ослабление всем, кроме танка; танку — Усиление, если в отряде есть лекарь;
     все враги физические и есть лекарь — Усиление всем; иначе ничего. Ставит маг с умением, высший по уровню; Магическое созвучие +25% за
     ранг. Решение — по врагам начала боя (после spawnEnemy, 110), как перебаф до пулла. Числа ранга — «до N»: у заклинаний врагов игры нет времени каста, поэтому N целиком (mageMagicTaken, mageMagicHeal; 120). */
  function mageMagicSetup(st) {
    const mages = st.heroes.filter(function (h) { return h.cls === 'mage' && !h.pet && !h.dummy; }); if (!mages.length) return;
    const caster = function (id) { return mages.filter(function (h) { return h.skills.indexOf(id) !== -1; }).sort(function (a, b) { return b.level - a.level; })[0]; };
    const magic = st.enemies.some(function (e) { return ENEMIES[e.key] && ENEMIES[e.key].school; });
    const party = st.heroes.filter(function (x) { return !x.pet && !x.dummy; }), healer = party.some(function (x) { return x.role === 'heal'; });
    party.forEach(function (x) {
      const id = magic ? (x.role === 'tank' && healer ? 'amplifymagic' : 'dampenmagic') : healer ? 'amplifymagic' : null, m = id && caster(id);
      if (!m) return;
      const r = mageRank(m, id), k = (id === 'dampenmagic' ? -1 : 1) * (1 + 0.25 * ((m.wt && m.wt.magicattune) || 0));
      const taken = Math.round(mageNum(m, r.taken) * k), heal = Math.round(mageNum(m, r.heal) * k);
      x.effects.push({ kind: 'magicmod', turns: 999, permanent: true, src: m.id, name: SKILLS[id].name, icon: SKILLS[id].icon, taken: taken, heal: heal,
        desc: 'урон от заклинаний ' + (taken > 0 ? '+' : '') + taken + ', лечение ' + (heal > 0 ? '+' : '') + heal });
    });
  }
  /* Прибавка к удару заклинанием врага по герою (damage, 120): тики ДоТов и отражённое — без неё. */
  function mageMagicTaken(src, tgt, opt, type) {
    if (type !== 'magic' || src.side !== 'enemy' || tgt.side !== 'hero' || opt.dot || opt.refl || !tgt.effects) return 0;
    const f = tgt.effects.find(function (x) { return x.kind === 'magicmod'; }); return f ? f.taken : 0;
  }
  /* Прибавка к прямому лечению заклинанием героя (heal, 120): тики HoT и лечение без крита (вампиризм, самолечение талантов) — без неё. */
  function mageMagicHeal(src, tgt, opt) {
    if (src.side !== 'hero' || opt.hot || opt.noCrit || !tgt.effects) return 0;
    const f = tgt.effects.find(function (x) { return x.kind === 'magicmod'; }); return f ? f.heal : 0;
  }
  /* Самоцвет маны в ход мага (step, 170): маны меньше 35% — мана ранга (в единицах игры); раз за бой, хода не тратит (предмет, как камень
     здоровья 229). В Ледяной глыбе предметы не применяются (Classic). */
  function mageGemUse(st, u) {
    const g = u.manaGem;
    if (!g || u.hp <= 0 || !u.maxMana || stunned(u) || mageEff(u, 'iceblock') || u.mana >= u.maxMana * MAGE_CLASSIC.gemMana || !alive(st.enemies).length) return;
    const amt = Math.min(u.maxMana - u.mana, Math.round((g.min + st.rnd() * (g.max - g.min)) * (u.manaUnit || 1)));
    u.manaGem = null; u.mana += amt;
    emit(st, { t: 'buff', tgt: u.id, fx: g.name }); log(st, u.name + ': «' + g.name + '» — +' + amt + ' маны', 'good');
  }
  /* Один ИИ мага. Порядок: Ледяная глыба (почти погиб) → Ледяная преграда (мага бьют) → враг вплотную (Кольцо льда, Конус холода или Взрывная
     волна, Скачок; Холодная хватка) → Прилив сил (маны мало) → враг идёт к магу (Ледяная стрела замедляет) → Присутствие разума, Мощь тайной
     магии, Возгорание → по площади (Чародейский взрыв вплотную, Огненный столб, Снежная буря) → Огненный взрыв (добивание) → Ожог (Уязвимость к огню)
     → Огненная глыба → основное: сильнейшее за секунду чтения по числам рангов с талантами — Огненный шар, Ледяная стрела или Чародейские
     снаряды (Ясность мысли или маны больше половины); цель невосприимчива к школе — другая школа. */
  function mageTurn(st, h) {
    const foes = alive(st.enemies); if (!foes.length) return;
    const ib = mageEff(h, 'iceblock');
    if (ib) { /* в глыбе маг не действует; глыба кончается в этом ходу — остаток хода его */
      if (!clocked(h)) return;
      const d = Math.min(TURN_SEC, Math.max(0, ib.sec)) - h.clock;
      if (d > 0) { cdTick(h, d); h.clock += d; }
      if (ib.sec < TURN_SEC - 1e-9) h.effects = h.effects.filter(function (f) { return f !== ib; });
      return;
    }
    const T = h.wt || {}, t = focusEnemy(st), P = CLASSIC_SPELL_PARTS;
    const has = function (s) { return h.skills.indexOf(s) !== -1; };
    const sk = function (s) {
      if (!has(s) || h.cd[s] || castElse(h, s)) return false;
      const c = mageManaCost(h, s);
      if (c && h.maxMana && h.mana < c) { h.oomHit = true; return false; }
      return true;
    };
    const R = function (s) { return mageRank(h, s); };
    /* Удары до каста: шанс не сбиться (mageKeepChance); удары во время канала — chanHits (130). Ясность мысли и Присутствие разума тратятся
       первым заклинанием, которому они помогли. */
    const go = function (s) {
      const keep = h.pushNow ? mageKeepChance(h, s) : 0;
      if (keep && st.rnd() < keep) h.pushNow = 0;
      const cc = mageEff(h, 'clearcast'), free = cc && manaCostOf(h, s) > 0, pm = mageEff(h, 'pom'), inst = pm && castSeconds(h, s) === 0 && classicRankOf(h, s) && classicRankOf(h, s).cast > 0 && !isChannel(h, s);
      if (!use(st, h, s)) return false;
      if (free || inst) h.effects = h.effects.filter(function (f) { return !((free && f === cc) || (inst && f === pm)); });
      return true;
    };
    const chill = function (x, s, pc, secs, name) {
      if (x.hp <= 0 || x.boss) return; /* боссы невосприимчивы к замедлению (160) */
      const p = pc + [0, 4, 7, 10][T.permafrost || 0], sec = secs + (T.permafrost || 0); /* Вечная мерзлота: +1/2/3 с и +4/7/10% */
      addEffect(x, { kind: 'slow', amt: 0, move: true, slowPct: p, sec: sec, src: h.id, name: name || SKILLS[s].name, icon: SKILLS[s].icon, desc: 'Бег медленнее на ' + p + '%' });
      emit(st, { t: 'debuff', tgt: x.id });
      if (T.frostbite && st.rnd() < 0.05 * T.frostbite) freeze(x, 5, 'Обморожение', SKILLS.frostnova.icon); /* Обморожение 12494: 5 с */
    };
    const freeze = function (x, sec, name, icon, brkHit) { if (x.hp > 0) { addEffect(x, Object.assign({ kind: 'root', frozen: true, sec: sec, src: h.id, name: name, icon: icon }, brkHit ? { brkHit: true } : {})); emit(st, { t: 'debuff', tgt: x.id }); } };
    /* Попадание заклинанием: урон, затем срабатывания талантов по результату (крит, школа); hitOk — последнее попадание прошло (горение,
       замедление — только при попадании, Classic). */
    let hitOk = false;
    const hit = function (s, x, mult, opt) {
      const school = mageSchool(s), o = Object.assign({ type: 'magic', skill: s, critBonus: mageCritBonus(h, s, x) }, opt || {});
      o.hitBonus = (o.hitBonus || 0) + (school === 'arcane' ? 0.02 * (T.arcfocus || 0) : 0) + (school === 'fire' || school === 'frost' ? 0.02 * (T.elemprecision || 0) : 0);
      const before = st.events.length, r = damage(st, h, x, mult, o);
      const ev = st.events.slice(before).find(function (e) { return e.t === 'dmg' && e.src === h.id && e.tgt === x.id; });
      hitOk = !!ev && !ev.miss && !ev.immune;
      if (!hitOk) return r;
      landed(s, x, school, ev.crit, ev.amt + (ev.absorbed || 0));
      return r;
    };
    const landed = function (s, x, school, crit, amt) {
      if (T.arcconc && st.rnd() < 0.02 * T.arcconc) addEffect(h, { kind: 'clearcast', sec: 15, src: h.id, name: 'Ясность мысли', icon: SKILLS.arcexplosion.icon }); /* 12536: 15 с */
      if (school === 'fire') {
        const cb = mageEff(h, 'combust');
        if (cb) { if (crit && ++cb.crits >= cb.max) h.effects = h.effects.filter(function (f) { return f !== cb; }); else cb.stacks++; } /* 28682: +10% за попадание огнём, до 3 критов */
        if (T.impact && x.hp > 0 && !stunImmune(x) && st.rnd() < 0.02 * T.impact) addEffect(x, { kind: 'stun', sec: stunSecs(x, 2, 'trigger'), src: h.id, name: 'Сотрясение', icon: SKILLS.fireblast.icon }); /* 12355: 2 с */
        if (crit && T.ignite && x.hp > 0) { /* Воспламенение 12654: 8% урона крита за ранг за 4 с; новое добавляется к остатку */
          const old = x.effects.find(function (f) { return f.kind === 'dot' && f.ignite && f.src === h.id; }), left = old ? old.flat * Math.max(0, old.sec) / old.dur : 0;
          addEffect(x, { kind: 'dot', ignite: true, mult: 1, flat: left + amt * 0.08 * T.ignite, sec: 4, dur: 4, src: h.id, name: 'Воспламенение', icon: SKILLS.fireball.icon });
        }
      }
      if (school === 'frost' && T.winterschill && x.hp > 0 && st.rnd() < 0.2 * T.winterschill) { /* Зимняя стужа 12579: +2% крита льдом за слой, до 5, 15 с */
        const w = x.effects.find(function (f) { return f.kind === 'wchill'; });
        if (w) { w.stacks = Math.min(5, w.stacks + 1); w.sec = 15 + (x.inTurn ? x.clock || 0 : 0); } else addEffect(x, { kind: 'wchill', stacks: 1, sec: 15, src: h.id, name: 'Зимняя стужа', icon: SKILLS.frostbolt.icon });
      }
      if (crit && T.masterelements && (school === 'fire' || school === 'frost') && h.maxMana) h.mana = Math.min(h.maxMana, h.mana + manaCostOf(h, s) * 0.10 * T.masterelements); /* Повелитель стихий: 10% цены за ранг */
    };
    /* Чародейские снаряды — аура Classic (как Похищение жизни, 229): попадание проверяется один раз при наложении, снаряды не промахиваются. */
    const lands = function (s, x) { return skillLands(st, h, x, 'magic', s, 0.02 * (T.arcfocus || 0)); };
    const dotOn = function (s, x) { const r = R(s); if (!r.over || x.hp <= 0 || !hitOk) return; addEffect(x, { kind: 'dot', mult: (P[s] && P[s].o) || 1, sec: r.dur, dur: r.dur, src: h.id, skill: s, name: SKILLS[s].name, icon: SKILLS[s].icon }); emit(st, { t: 'debuff', tgt: x.id }); };
    const attackers = foes.filter(function (e) { return e.aggro === h.id && !heldOff(e); });
    const atMe = function (e) { return atCaster(e, h); }; /* рядом с магом (160) */
    const nearMe = foes.filter(function (e) { return atMe(e) && !heldOff(e); });
    const close = attackers.filter(function (e) { return !e.boss && atMe(e) && !pinned(e); }).sort(function (a, b) { return b.atk - a.atk; });
    /* Свои беды. Ледяная глыба: здоровья меньше 20% и мага бьют — 10 с неуязвимости; раз за бой, в подземелье — раз за заход. */
    if (pct(h) < MAGE_CLASSIC.blockHp && attackers.length && !h.iceBlockUsed && sk('iceblock')) {
      const r = R('iceblock'); go('iceblock'); h.iceBlockUsed = true; if (h.chan) chanStop(st, h, true);
      addEffect(h, { kind: 'iceblock', sec: r.secs, src: h.id, name: SKILLS.iceblock.name, icon: SKILLS.iceblock.icon }); emit(st, { t: 'buff', tgt: h.id });
      log(st, h.name + ': «' + SKILLS.iceblock.name + '» — неуязвим', 'skill');
      const d = TURN_SEC - h.clock; if (clocked(h) && d > 0) { cdTick(h, d); h.clock = TURN_SEC; }
      return;
    }
    /* Ледяная преграда: мага бьют, щита нет — поглощение ранга (с силой заклинаний), 1 мин. */
    if (attackers.length && sk('icebarrier') && !h.effects.some(function (f) { return f.kind === 'shield' && f.barrier; })) {
      const r = R('icebarrier'), a = h.spellBook && h.spellBook.icebarrier && h.spellBook.icebarrier.a; go('icebarrier');
      addEffect(h, { kind: 'shield', barrier: true, amt: Math.round(a ? a.ref : mageNum(h, r.absorb)), sec: 60, src: h.id, name: SKILLS.icebarrier.name, icon: SKILLS.icebarrier.icon }); emit(st, { t: 'buff', tgt: h.id }); return;
    }
    /* Антимагия (как Удар щитом и Зуботычина, 220): заклинатель врага (не босс, не молчит, не оглушён) — школа заблокирована на секунды
       ранга; без глобальной перезарядки. */
    const caster = sk('counterspell') ? foes.filter(function (e) { return !e.boss && enemyCaster(e) && !hasEff(e, 'silence') && !hasEff(e, 'stun') && !heldOff(e); }).sort(function (a, b) { return b.atk - a.atk; })[0] : null;
    if (caster) {
      const r = R('counterspell'); go('counterspell'); if (!lands('counterspell', caster)) return;
      addEffect(caster, { kind: 'silence', sec: r.secs, src: h.id, name: SKILLS.counterspell.name, icon: SKILLS.counterspell.icon }); emit(st, { t: 'debuff', tgt: caster.id });
      log(st, h.name + ': «' + SKILLS.counterspell.name + '» — ' + caster.name + ' не колдует', 'skill');
      lockSilence(st, h, caster, T.impcounter, r.secs, 4); /* Улучшенная Антимагия (11255): немота 4 с после запрета школы 10 с */
      return;
    }
    /* Враг вплотную (не босс, ничем не удержан): Кольцо льда — все враги рядом скованы (корни 160); Кольцо не помогло — Конус холода или
       Взрывная волна (замедление), по замедленным — Скачок (враги снова бегут 20 ярдов, замедленные — дольше). Холодная хватка — Кольцо снова. */
    if (close.length) {
      if (sk('frostnova')) {
        const r = R('frostnova'); go('frostnova');
        nearMe.forEach(function (e) { hit('frostnova', e, P.frostnova.d); if (!e.boss && hitOk) { freeze(e, r.secs, SKILLS.frostnova.name, SKILLS.frostnova.icon, true); e.near = h.id; } }); /* «Damage caused may interrupt the effect» (Classic 122): прямой урон снимает, тики — нет (владелец 2026-12-18) */ /* скованный у мага — маг отходит, глобальная перезарядка идёт на бегу (distanceTurn, 160) */
        log(st, h.name + ': «' + SKILLS.frostnova.name + '» сковывает врагов', 'skill');
        return;
      }
      if (has('frostnova') && h.cd.frostnova && T.coldsnap && sk('coldsnap')) { go('coldsnap'); MAGE_CLASSIC.frost.forEach(function (s) { if (s !== 'iceblock') h.cd[s] = 0; }); emit(st, { t: 'buff', tgt: h.id }); return; }
      const sl = close.some(function (e) { return !heldByHeroes(e); }) && (sk('cone') ? 'cone' : sk('blastwave') ? 'blastwave' : null);
      if (sl) { const r = R(sl); go(sl); nearMe.forEach(function (e) { hit(sl, e, P[sl].d); if (hitOk && !e.boss) { chill(e, sl, r.slow, r.secs); e.near = h.id; } }); return; }
      /* От незамедленного врага Скачок даёт пару секунд ценой маны — такого маг бьёт дальше (замеры: docs/evidence/class-battles-2026-12-30). */
      if (sk('blink') && close.every(function (e) { return e.effects.some(function (f) { return f.kind === 'slow'; }); })) { go('blink'); close.forEach(function (x) { x.near = null; x.walked = false; x.gap = APPROACH.blink; }); emit(st, { t: 'eskill', src: h.id, id: 'retreat', name: 'Отход', icon: '↩️', ids: close.map(function (x) { return x.id; }) }); log(st, h.name + ': «' + SKILLS.blink.name + '» — прочь от врагов', 'skill'); return; }
    }
    /* Пачка (владелец 2026-12-28: «в классике кач был аое на близзарде»): врагов MAGE_CLASSIC.aoe и больше, Снежная буря изучена — маг бьёт по площади:
       без Превращения (оно запрещает удары по площади) и без Ледяной стрелы по каждому, кто подходит, — сразу Снежная буря. */
    const mates = alive(st.heroes).some(function (x) { return x !== h && !x.pet && !x.dummy; }); /* в отряде троих сперва берёт танк (угроза мага ниже половины его угрозы): буря по свежей пачке срывает врагов; сразу — от четырёх врагов или с «Улучшенной снежной бурей», которая их замедляет */
    const tanked = function (e) { const a = byId(st, e.aggro), th = e.threat || {}; return !!a && a.role === 'tank' && (th[h.id] || 0) < 0.5 * (th[a.id] || 0); };
    const pack = foes.length >= MAGE_CLASSIC.aoe && has('blizzard') && (!mates || T.impblizzard > 0 || foes.length > MAGE_CLASSIC.aoe || foes.every(tanked));
    /* Превращение (как Сковывание нежити, 225): врагов 2–3 — второй зверь или гуманоид (не босс, не цель отряда, без ДоТов героев — Х26)
       выключен на секунды ранга; одно за раз (Classic: «Only one target can be polymorphed at a time»). После Кольца льда: урон Кольца
       снял бы превращение, поэтому сначала Кольцо (враги вплотную скованы, маг отходит), потом овца. */
    const poly = !pack && sk('polymorph') ? ccTarget(foes, t, MAGE_CLASSIC.poly, function (f) { return f.poly && f.src === h.id; }) : null;
    if (poly) {
      const r = R('polymorph'); go('polymorph');
      if (lands('polymorph', poly)) { addEffect(poly, { kind: 'stun', brk: true, poly: true, sec: r.secs, src: h.id, name: SKILLS.polymorph.name, icon: SKILLS.polymorph.icon }); emit(st, { t: 'debuff', tgt: poly.id }); log(st, h.name + ': «' + SKILLS.polymorph.name + '» — ' + poly.name + ' превращён', 'skill'); }
      return;
    }
    /* Щит маны: мага бьют вплотную, щита нет, маны больше половины — поглощает физический урон ранга ценой маны (Улучшенный щит маны −10%
       за ранг), 1 мин. */
    const hitMe = attackers.filter(atMe);
    if (hitMe.length && h.maxMana && h.mana > h.maxMana * MAGE_CLASSIC.shieldMana && sk('manashield') && !h.effects.some(function (f) { return f.kind === 'shield' && (f.barrier || f.drain); })) {
      const r = R('manashield'), a = h.spellBook && h.spellBook.manashield && h.spellBook.manashield.a; go('manashield');
      addEffect(h, { kind: 'shield', school: 'phys', drain: r.drain * (1 - 0.1 * (T.impmanashield || 0)) * (h.manaUnit || 1), amt: Math.round(a ? a.ref : mageNum(h, r.absorb)), sec: r.secs, src: h.id, name: SKILLS.manashield.name, icon: SKILLS.manashield.icon }); emit(st, { t: 'buff', tgt: h.id }); return;
    }
    /* Защита от огня и от магии льда: враг этой школы бьёт мага (как Защита от темной магии, 229); перезарядка общая (Classic: одна категория).
       Улучшенная защита от огня и Защита от льда: 10% за ранг — заклинание этой школы отражается (120). */
    const ward = MAGE_CLASSIC.wards.find(function (s) { return sk(s) && !h.effects.some(function (f) { return f.kind === 'shield' && f.school === mageSchool(s); }) && attackers.some(function (e) { return ENEMIES[e.key] && ENEMIES[e.key].school === mageSchool(s); }); });
    if (ward) {
      const r = R(ward), a = h.spellBook && h.spellBook[ward] && h.spellBook[ward].a; go(ward);
      MAGE_CLASSIC.wards.forEach(function (s) { if (s !== ward && has(s)) h.cd[s] = h.cd[ward]; });
      addEffect(h, { kind: 'shield', school: mageSchool(ward), reflect: 0.1 * ((ward === 'fireward' ? T.impfireward : T.frostwarding) || 0), amt: Math.round(a ? a.ref : mageNum(h, r.absorb)), sec: r.secs, src: h.id, name: SKILLS[ward].name, icon: SKILLS[ward].icon }); emit(st, { t: 'buff', tgt: h.id }); return;
    }
    /* Снятие малого проклятия: проклятие врага на союзнике — снять одно. */
    const cursed = sk('removecurse') ? alive(st.heroes).find(function (x) { return !x.dummy && x.effects.some(function (f) { return f.curse && String(f.src || '').charAt(0) !== 'h'; }); }) : null;
    if (cursed) {
      go('removecurse'); const c = cursed.effects.find(function (f) { return f.curse && String(f.src || '').charAt(0) !== 'h'; });
      cursed.effects = cursed.effects.filter(function (f) { return f !== c; }); emit(st, { t: 'buff', tgt: cursed.id }); log(st, h.name + ': «' + SKILLS.removecurse.name + '» — ' + cursed.name, 'skill'); return;
    }
    /* Холодная хватка: Ледяная преграда на перезарядке, здоровья меньше половины, мага бьют. */
    if (T.coldsnap && sk('coldsnap') && has('icebarrier') && h.cd.icebarrier && attackers.length && pct(h) < MAGE_CLASSIC.snapHp && !h.effects.some(function (f) { return f.kind === 'shield' && f.barrier; })) { go('coldsnap'); MAGE_CLASSIC.frost.forEach(function (s) { if (s !== 'iceblock') h.cd[s] = 0; }); emit(st, { t: 'buff', tgt: h.id }); return; }
    /* Прилив сил: маны меньше 20%, вплотную никого — канал 8 с, мана в 15 раз быстрее (12051: 1500% восполнения от духа). */
    if (h.maxMana && h.mana < h.maxMana * MAGE_CLASSIC.evocMana && !close.length && !h.evocUsed && !h.chan && sk('evocation')) {
      const r = R('evocation'), per = (h.spiritMana || 0) / TURN_SEC * r.secs * r.pct / 100; go('evocation'); h.evocUsed = true;
      channel(st, h, 'evocation', function (f) { h.mana = Math.min(h.maxMana, h.mana + per * f); });
      return;
    }
    if (!t) return;
    /* Враг идёт к магу: Ледяная стрела по нему — подойдёт позже (замедление бега, 160). */
    const coming = !(pack && h.mana >= mageManaCost(h, 'blizzard')) && sk('frostbolt') ? foes.find(function (e) { return approachComing(st, e, h) && !heldOff(e) && !heldByHeroes(e) && !immuneTo(e, 'frost'); }) : null;
    if (coming) { const r = R('frostbolt'); go('frostbolt'); hit('frostbolt', coming, P.frostbolt.d); if (hitOk) chill(coming, 'frostbolt', r.slow, r.secs); return; }
    const lives = t.boss || foes.length >= 2 || t.hp > h.atkBase * 4;
    /* Без глобальной перезарядки (Classic, SpellCategories: StartRecoveryCategory 0): Мощь тайной магии, Возгорание, Присутствие разума — на долгую цель. */
    if (lives && sk('arcpower') && !mageEff(h, 'arcpow')) { const r = R('arcpower'); go('arcpower'); addEffect(h, { kind: 'arcpow', pct: r.pct, sec: r.secs, src: h.id, name: SKILLS.arcpower.name, icon: SKILLS.arcpower.icon }); emit(st, { t: 'buff', tgt: h.id }); return; }
    if (lives && sk('combustion') && !mageEff(h, 'combust')) { const r = R('combustion'); go('combustion'); addEffect(h, { kind: 'combust', pct: r.pct, stacks: 1, crits: 0, max: r.crits, src: h.id, turns: 999, permanent: true, desc: 'каждое попадание огнём: шанс крита огнём +' + r.pct + '%; до ' + r.crits + ' критов огнём', name: SKILLS.combustion.name, icon: SKILLS.combustion.icon }); emit(st, { t: 'buff', tgt: h.id }); return; }
    if (lives && sk('pom') && !mageEff(h, 'pom') && (has('pyroblast') || has('fireball') || has('frostbolt'))) { go('pom'); addEffect(h, { kind: 'pom', turns: 999, permanent: true, desc: 'следующее заклинание со временем чтения — мгновенно', src: h.id, name: SKILLS.pom.name, icon: SKILLS.pom.icon }); emit(st, { t: 'buff', tgt: h.id }); return; }
    /* По площади (Оковы и Превращение — не по площади): Чародейский взрыв — трое врагов вплотную; Взрывная волна — двое; три и больше врага —
       Огненный столб (Огонь; горение на всех), Снежная буря (канал; с Улучшенной снежной бурей — Окоченение). */
    const aoeOk = !shackleUp(st);
    if (aoeOk && nearMe.length >= MAGE_CLASSIC.nearAoe && sk('arcexplosion')) { go('arcexplosion'); nearMe.forEach(function (e) { hit('arcexplosion', e, P.arcexplosion.d); }); return; }
    if (aoeOk && nearMe.length >= 2 && sk('blastwave')) { const r = R('blastwave'); go('blastwave'); nearMe.forEach(function (e) { hit('blastwave', e, P.blastwave.d); if (hitOk) chill(e, 'blastwave', r.slow, r.secs); }); return; }
    if (aoeOk && foes.length >= MAGE_CLASSIC.aoe && !h.chan) {
      const burning = foes.filter(function (e) { return e.effects.some(function (f) { return f.kind === 'dot' && f.skill === 'flamestrike' && f.src === h.id; }); }).length;
      if (h.spec === 'fire' && sk('flamestrike') && burning < foes.length / 2) { go('flamestrike'); alive(st.enemies).forEach(function (e) { if (heldOff(e)) return; hit('flamestrike', e, P.flamestrike.d); dotOn('flamestrike', e); }); return; }
      if (sk('blizzard')) {
        go('blizzard'); const ch = [0, 30, 50, 65][T.impblizzard || 0];
        channel(st, h, 'blizzard', function (f) { const l = alive(st.enemies).filter(function (e) { return !heldOff(e); }); if (!l.length) return false; l.forEach(function (e) { hit('blizzard', e, P.blizzard.d * f, { noCrit: true, periodic: true }); if (ch && hitOk) chill(e, 'blizzard', ch, 1.5, 'Окоченение'); }); });
        return;
      }
    }
    const fireOk = !immuneTo(t, 'fire');
    /* Огненный взрыв: добивание — цель умрёт от удара (мгновенный, перезарядка 8 с; по мане дороже Огненного шара). */
    const fb = R('fireblast');
    if (fireOk && sk('fireblast') && fb && t.hp < mageNum(h, fb.direct.max)) { go('fireblast'); hit('fireblast', t, P.fireblast.d); return; }
    /* Основное заклинание — своей школы (MAGE_OWN; владелец 2026-12-23: «держать свою школу»): Огненный шар, Ледяная стрела, Чародейские
       снаряды (маны больше половины или Ясность мысли). Цель невосприимчива к своей школе, маны на снаряды мало или заклинания
       ещё нет — сильнейшее за секунду чтения из остальных по числам рангов с талантами (mageSpellRate). */
    const main = ['fireball', 'frostbolt', 'missiles'].filter(function (s) {
      if (!sk(s) || immuneTo(t, mageSchool(s))) return false;
      return s !== 'missiles' || (!h.chan && (mageEff(h, 'clearcast') || h.mana > h.maxMana * MAGE_CLASSIC.missilesMana));
    }).map(function (s) { return { s: s, v: s === MAGE_OWN[h.spec] ? Infinity : mageSpellRate(h, s, t) }; }).sort(function (a, b) { return b.v - a.v; })[0];
    /* Ожог: Улучшенный ожог — Уязвимость к огню до 5 слоёв на боссе, а магу без отряда — и на долгой цели: в отряде обычный враг умирает раньше, чем слои окупятся (22959: +3% урона огнём за слой, 30 с); добить врага,
       которому хватит одного Ожога (1,5 с против 3–3,5 с Огненного шара; Icy Veins: Ожог слабее шара, годится добивать). */
    const fv = t.effects.find(function (f) { return f.kind === 'firevuln'; });
    const alone = !st.heroes.some(function (x) { return x !== h && !x.pet && !x.dummy; });
    const sc = R('scorch'), finish = sc && t.hp <= mageNum(h, sc.direct.min);
    if (fireOk && sk('scorch') && (h.castReady === 'scorch' || (T.impscorch && (t.boss || (lives && alone)) && (!fv || fv.stacks < 5 || fv.sec < 6)) || (finish && main && main.s === 'fireball'))) {
      go('scorch'); hit('scorch', t, P.scorch.d);
      if (T.impscorch && hitOk && t.hp > 0 && st.rnd() < [0, 0.33, 0.66, 1][T.impscorch]) { const v = t.effects.find(function (f) { return f.kind === 'firevuln'; }); if (v) { v.stacks = Math.min(5, v.stacks + 1); v.sec = 30 + (t.inTurn ? t.clock || 0 : 0); } else addEffect(t, { kind: 'firevuln', amt: 0.03, stacks: 1, sec: 30, src: h.id, name: 'Уязвимость к огню', icon: SKILLS.scorch.icon }); }
      return;
    }
    /* Огненная глыба: цель почти целая и проживёт долгий каст (с Присутствием разума — сразу), вплотную к магу никого. */
    const pb = R('pyroblast');
    if (fireOk && sk('pyroblast') && pb && pct(t) > MAGE_CLASSIC.pyroHp && !nearMe.length && t.hp > mageNum(h, pb.direct.max) * 1.5) { go('pyroblast'); hit('pyroblast', t, P.pyroblast.d); dotOn('pyroblast', t); return; }
    if (!main) return;
    if (main.s === 'missiles') { go('missiles'); if (!lands('missiles', t)) return; channel(st, h, 'missiles', function (f) { if (t.hp <= 0) return false; hit('missiles', t, P.missiles.d * f, { noMiss: true }); }); return; }
    if (main.s === 'frostbolt') { const r = R('frostbolt'); go('frostbolt'); hit('frostbolt', t, P.frostbolt.d); if (hitOk) chill(t, 'frostbolt', r.slow, r.secs); return; }
    go('fireball'); hit('fireball', t, P.fireball.d); dotOn('fireball', t);
  }
  /* Урон заклинания за секунду чтения: число ранга с силой заклинаний (книга героя, 060) и горением, таланты урона и крита (как в damage),
     время — чтение или канал, не меньше глобальной перезарядки. Для выбора основного заклинания ИИ (маг; друид, 223). */
  function spellPerSecond(h, s, dmgMul, critBonus, critMul) {
    const p = h.spellBook && h.spellBook[s], g = CLASSIC_SPELL_PARTS[s]; if (!p || !g) return 0;
    const dmg = (p.d ? p.d.ref * (g.d || 1) : 0) + (p.o ? p.o.ref * (g.o || 1) : 0);
    const crit = Math.min(1, spellCritOf(h) + critBonus), bonus = 1.5 * critMul - 1;
    return dmg * dmgMul * (1 + crit * bonus) / Math.max(1.5, castSeconds(h, s));
  }
  function mageSpellRate(h, s, t) { return spellPerSecond(h, s, mageDmgMul(h, { skill: s }), mageCritBonus(h, s, t), mageCritMul(h, { skill: s })); }
