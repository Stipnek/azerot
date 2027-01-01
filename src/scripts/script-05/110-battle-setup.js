  /* Типы оружия Classic (владелец 2026-12-04: «у нас будет такой же лут как в вове»). Тип надетого оружия главного героя приходит
     из предмета (party[i].weapon); спутники без снаряжения бьют оружием стартового комплекта своего класса (адаптация). */
  const WEAPON_TYPES = Object.freeze({ sword: 'Меч', axe: 'Топор', mace: 'Дробящее', dagger: 'Кинжал', fist: 'Кистевое', polearm: 'Древковое', staff: 'Посох', bow: 'Лук', gun: 'Огнестрельное', crossbow: 'Арбалет', wand: 'Жезл', thrown: 'Метательное' });
  const HERO_WEAPON = Object.freeze({ warrior: 'sword', paladin: 'mace', druid: 'staff', priest: 'mace', mage: 'staff', hunter: 'bow', rogue: 'dagger', warlock: 'dagger' });
  /* Бюджет хода 6 с (владелец 2026-12-13, «активность по Classic»): ход любого героя — те же 6 с Classic, поэтому скорость хода у всех героев
     одна; быстрее героя делают правила Classic (ГКД 1 с у энергии, скорость оружия, таланты) и эффекты ускорения и замедления. */
  const HERO_SPEED = 100;
  /* Целей на полигоне: одна, три или пять, как группа в подземелье (владелец 2026-12-27). */
  function testTargets(T) { return T.count >= 5 ? 5 : T.count >= 3 ? 3 : 1; }
  function createBattle(opts) {
    opts.party.forEach(isNeutralTraining);
    if (opts.test) { ENCOUNTERS.test.level = opts.test.level; ENCOUNTERS.test.size = opts.test.mode === 'dps' ? testTargets(opts.test) : 1; }
    const rnd = makeRng(opts.seed || ((Date.now() ^ (Math.random() * 1e9)) >>> 0));
    const mainCls = opts.main && CLASSES[opts.main] ? opts.main : null;
    const lvl = opts.level || ENCOUNTERS[opts.encounter].level;
    const en = ENCOUNTERS[opts.encounter].enrage || null;
    const st = { morbentsBane: opts.party.some(function(p){return !!p.morbentsBane;}), rnd, mainCls, enrage: enrageRule(en), enrageStacks: 0, level: lvl, lvlDiff: ENCOUNTERS[opts.encounter].level - lvl, encLevel: ENCOUNTERS[opts.encounter].level, actions: 0, over: false, result: null, log: [], events: [], heroes: [], enemies: [], uid: 0, encounter: opts.encounter, pets: [], petTargets: opts.party.length === 1 };
    opts.party.forEach(function (p) {
      const c = CLASSES[p.cls];
      const specKey = c.specs[p.spec] ? p.spec : c.def;
      const s = c.specs[specKey];
      const hl = p.level || lvl, f = lvlFactor(hl), hs = heroStats(p.cls, specKey, hl, p.statBonuses);
      /* Э2б: сила заклинаний и лечения — опорные заклинания Classic (heroStats); ХП и физический урон — числа Classic (applyClassicHero). */
      const rb = p.outfit !== undefined && p.outfit !== null ? 0 : p.rb || 0; /* владелец 2026-12-13: редкость спутника — его комплект (сила заклинаний в нём), бонус таверны не прибавляется */
      const maxHp = hs.hp;
      st.heroes.push({
        id: 'h' + (st.uid++), side: 'hero', level: hl, cls: p.cls, spec: specKey, ai: p.cls + '_' + specKey, name: p.nm || c.name, specName: s.name, icon: c.icon, role: s.role,
        maxHp, hp: maxHp, shadowform: !!s.shadowform && hl >= KEY_TALENT_LEVEL, atk: hs.rawAtk * (1 + rb + (s.role === 'heal' ? 0 : protoAcc(opts, p))), armor: hs.armor, spd: HERO_SPEED, crit: s.crit, threatMult: s.threat, type: s.type, healPow: hs.rawHeal * (1 + rb + (s.role === 'heal' ? protoAcc(opts, p) : 0)),
        skills: abilityProgression.active(p.cls, specKey, hl), cd: {}, effects: [], weapon: WEAPON_TYPES[p.weapon] ? p.weapon : p.weapon === null ? null : HERO_WEAPON[p.cls] || null, /* null — без оружия */ trapPick: p.trap, poisonPick: p.poisons, seen: p.seen === true, prep: p.prep && typeof p.prep === 'object' ? p.prep : {}, /* выбор игрока до боя: mc — жрец (225), style — воин (060), backup и form — друид (221) */ /* разбойник: яды по выбору игрока; заметили при краже — бой не из незаметности (224) */ sacrificePick: p.sacrifice === true, /* Демоническое жертвоприношение до боя — выбор игрока (229) */ /* ловушка, выбранная игроком до боя (охотник, 228) */ tm: rnd() * TM_ROLL, isMain: p.main !== undefined ? !!p.main : p.cls === mainCls,
        primary: hs.primary, primaryMultiplier: 1 + rb, resource: hs.resource, beast: druidBeast(p.cls, specKey, hl), maxEnergy: hs.resource === 'energy' ? ENERGY_CFG.max : 0, energy: hs.resource === 'energy' ? ENERGY_CFG.start : 0, maxRage: hs.resource === 'rage' ? RAGE_CFG.max : 0, rage: RAGE_CFG.start, rageTakenThisTurn: 0, maxMana: Math.round(hs.mana * (1 + rb)), mana: Math.round(hs.mana * (1 + rb)), oom: false, oomHit: false, maxCp: s.combo || 0, cp: 0,
        stats: { dmg: 0, heal: 0, taken: 0 },
      });
    });
    /* Спутники одеты как главный герой (companionOutfit, 060): его вещи против зелёных его уровня. */
    const mi = st.heroes.findIndex(function (h) { return h.isMain; }), mp = mi >= 0 ? opts.party[mi] : null, mh = mi >= 0 ? st.heroes[mi] : null;
    const heroRatio = mp && (mp.outfit === undefined || mp.outfit === null) ? gearRatio(mp.cls, mh.spec, mh.level, mp.statBonuses) : null;
    opts.party.forEach(function (p,i) { applyNeutralTraining(st.heroes[i],p); applyClassicHero(st.heroes[i],p,heroRatio); });
    /* Заряд боями (владелец 2026-12-06): незаряженное умение в этом бою недоступно; pkey — ключ героя для счётчика после боя. */
    opts.party.forEach(function (p, i) { const h = st.heroes[i]; if (p.key !== undefined) h.pkey = p.key; if (p.legend) h.legend = true; /* ульта (237) */ const fc = p.fightCharges; if (!fc || typeof fc !== 'object') return;
      Object.keys(fc).forEach(function (id) { const c = fc[id]; if (!SKILLS[id] || !c || !(c.need > c.have)) return; h.cd[id] = 999; (h.charging = h.charging || {})[id] = { have: c.have, need: c.need }; }); });
    opts.party.forEach(function (p, i) {
      const rc = RACES[p.race]; if (!rc) return; const h = st.heroes[i];
      h.race = p.race; h.racial = rc.active || null; h.racePassives = rc.passives;
      if (RACE_RESIST[p.race]) { h.resist = Object.assign({}, h.resist || {}); Object.keys(RACE_RESIST[p.race]).forEach(function (s) { h.resist[s] = (h.resist[s] || 0) + RACE_RESIST[p.race][s]; }); } /* Classic: расовые сопротивления (205-creature-schools.js); у дворфа вместо «+2% сопротивления магии» */
      const add = h.primary && raceStat(p.race, 'int') - 1; if (add) h.primary = Object.assign({}, h.primary, { values: Object.assign({}, h.primary.values, { intellect: Math.floor(h.primary.values.intellect * (1 + add)) }) }); /* для окна героя; в бою интеллект — classicHero (060) */
    });
    st.heroes.forEach(function (h) {
      const sp = CLASSES[h.cls] && CLASSES[h.cls].specs[h.spec]; if (!sp || !sp.passives) return;
      h.pids = sp.passives.map(function (x) { return x.id; });
      sp.passives.forEach(function (p) { if (p.id === 'impwps') h.impwps = true; if (p.id === 'mortal') h.critMul = 1.65; });
    });
    /* Классовые инструменты Classic, которых не было в наборах (владелец, 27 ноября; аудит классов): действуют весь бой, по собственному уровню, не в учебном наборе.
       Защита паладина — «Праведное неистовство» (Classic 16: угроза ×1.6) и ответный урон Светом атакующим (как Аура воздаяния);
       Свет паладина — «Печать праведности» (Classic 1: удары с шансом добавляют урон Светом). Придуманный «Мана-щит» мага в начале боя убран (Э7, 226). */
    st.heroes.forEach(function (h) {
      if (h.neutralTraining || h.dummy) return;
      const t = CLASS_TOOLS[h.cls + ':' + h.spec]; if (!t || h.level < t.level) return;
      toolEffects(h.cls, h.spec).forEach(function (e) {
        const f = { kind: e.kind, turns: 999, src: h.id, name: e.name, icon: e.icon, permanent: true, desc: e.desc };
        if (e.kind === 'reflect') f.amt = t.reflect; else if (e.kind === 'shield') f.amt = Math.round(h.maxHp * t.shield);
        h.effects.push(f);
      });
    });
    opts.party.forEach(function (p, i) { specTalentSetup(st, st.heroes[i], p); }); /* TALENT-03 */
    opts.party.forEach(function (p, i) { consumablesSetup(st.heroes[i], p.consumables); }); /* свитки, еда и ячейки (235) */
    if (opts.experiment || opts.party.some(function (p) { return p.proto; })) protoSetupAll(st, opts);
    warriorClassicSetup(st);
    priestClassicSetup(st, opts); /* шаг 4 */
    paladinClassicSetup(st, opts); /* паладин 1.12: ауры, Парирование, Праведное неистовство танка */
    offHealSetup(st, opts); /* подлечивание не-лекарем, владелец 2026-12-05 */
    opts.party.forEach(function (p, i) {
      if (!p.pet) return;
      if (PETS[p.pet] && PETS[p.pet].hunter && st.heroes[i].level < CLASSIC.petSummonLevel(p.pet)) return; /* охотник приручает с 10, семейство — не ниже уровня зверя (владелец 2026-12-17) */
      if (warlockPreSacrifice(st, st.heroes[i], p.pet, !!(opts.carry && opts.carry[i] && opts.carry[i].sacrificed))) return; /* демон отдан в жертву до боя — в бой не выходит (229) */
      createPet(st, st.heroes[i], p.pet); /* Э7 К2: тело Classic уровня хозяина (090); таланты на демона — warlockClassicSetup (229) */
    });
    warlockClassicSetup(st); /* чернокнижник 1.12 (Э7, 229): Шкура демона / Демонический доспех, таланты на демона */
    hunterClassicSetup(st); /* охотник 1.12 (Э7, 228): Дух, Аура меткого выстрела, Парирование, таланты на питомца */
    mageClassicSetup(st); /* маг 1.12 (Э7, 226): Чародейский интеллект на отряд, доспех, таланты */
    rogueClassicSetup(st); /* разбойник 1.12 (Э7, 224): Незаметность, Парирование, яды */
    druidClassicSetup(st); /* друид 1.12 (Э7, 223): Знак дикой природы на отряд, Шипы, таланты, Облик лунного совуха */
    itemDefenseSetup(st); /* защита и блок от вещей — поверх талантов (236) */
    if (opts.carry) st.heroes.forEach(function (h, i) {
      const c = opts.carry[i]; if (!c) return;
      h.hp = Math.max(0, Math.min(h.maxHp, c.hp));
      if (c.lastStandUsed) { h.lastStandUsed = true; h.cd.laststand = 99; } /* «Ни шагу назад» — раз за подземелье */
      if (c.soulstoneUsed) h.soulstoneUsed = true; /* камень души — раз за заход (229) */
      if (c.massRaiseUsed) h.massRaiseUsed = true; /* Утер уже поднял весь отряд — раз за поход (237) */
      if (c.felDomUsed) h.felDomUsed = true; /* Господство Скверны — раз за заход (229) */
      if (c.iceBlockUsed) h.iceBlockUsed = true; /* Ледяная глыба — раз за заход (226) */
      if (c.evocUsed) h.evocUsed = true; /* Прилив сил — раз за заход (226) */
      if (c.longUsed && c.longUsed.length) { h.longUsed = {}; c.longUsed.forEach(function (s) { h.longUsed[s] = true; h.cd[s] = 99 * ROUND_TURNS; }); } /* перезарядки 5–10 мин разбойника и друида — раз за заход (224, 223) */
      if (h.maxMana) h.mana = Math.max(0, Math.min(h.maxMana, Number.isFinite(c.mana) ? c.mana : h.maxMana));
      if (c.drink && h.maxMana && h.hp > 0) h.effects.push({ kind: 'drink', src: h.id, name: c.drink.name, icon: '💧', meal: c.drink.id, per: c.drink.per, sec: c.drink.left * CLASSIC.TICK_SECONDS, desc: '+' + Math.max(1, Math.round(c.drink.per * (h.manaUnit || 1))) + ' маны каждые ' + CLASSIC.TICK_SECONDS + ' с' }); /* начатая до боя вода допивается в бою (владелец 2026-12-27, 186) */
    });
    warlockStones(st); /* камни чернокнижника до боя — после здоровья из прошлой комнаты (229) */
    (opts.enemies || ENCOUNTERS[opts.encounter].enemies).forEach(function (key) { spawnEnemy(st, key).first = true; }); /* enemies — кто остался в комнате подземелья, где отряд уже погибал (180) */
    if (opts.enemies) st.fallen = DUNGEON_RUN.fallen(ENCOUNTERS[opts.encounter].enemies, opts.enemies);
    meldSetup(st); /* Слияние с тенью ночных эльфов (090) */
    warlockHeldStone(st); /* камень огня или чар — по врагам начала боя (229) */
    mageMagicSetup(st); /* Ослабление и Усиление магии — по врагам начала боя (226) */
    if (opts.test) setupTest(st, opts.test);
    st.enemies.forEach(function (e) { tankMeets(st, e); });
    tanksFirst(st); /* танк начинает бой (120) */
    st.enemies.forEach(function (e) { refreshAggro(st, e); });
    stealthSpotted(st); /* враг может заметить незаметного (222) */
    hiddenFirst(st); /* бой из незаметности: один разбойник (или Ошеломление) ходит первым (224) */
    return st;
  }

  /* STAT-01 Э2а (design section 14): the hero's health, armor, melee crit, dodge and weapon blows are Classic 1.12 (classicHero, 060).
     armorValue — Classic armor, reduced by the attacker's level in damage(); armor — shares added by wards, auras and buffs
     (until their ranks); crit — physical crit from agility (talents add to it), spellCrit — the spec's crit for spells and heals
     until Э2б. weapons: { main, off, ranged } — numbers of the equipped items (party arg); without them the hero fights unarmed.
     outfit: a companion's rarity (party arg) — the companion wears its Classic full set (companionOutfit, 060) instead of items;
     stars — its stars in the rarity; heroRatio — the main hero's items against the greens of its level (gearRatio): the companion is dressed like him. */
  function applyClassicHero(h, p, heroRatio) {
    const spec = h.neutralTraining ? NEUTRAL_BASE_SPEC[p.cls] : h.spec, outfit = p.outfit !== undefined && p.outfit !== null ? companionOutfit(p.cls, spec, h.level, p.outfit, p.stars, heroRatio, h.prep.style) : null;
    const ch = classicHero(p.cls, h.beast ? null : spec /* облик друида — druidFormOn (223) */, h.level, outfit ? outfit.bonuses : p.statBonuses, p.race, outfit ? outfit.weapons : p.weapons);
    const a = autoOf(h.cls, h.neutralTraining ? null : h.spec);
    h.maxHp = h.hp = ch.hp; h.armorValue = ch.armor; h.armor = 0; h.spellCrit = ch.spellCrit; h.crit = ch.crit; h.dodgeBase = ch.dodge + ((RACE_BONUS[p.race] || {}).dodge || 0); /* Расторопность ночного эльфа */
    /* Э2б: запас маны Classic (интеллект с вещами или комплекта) и мана от духа за ход — в единицах цены игры (classicSpells). */
    const role = h.neutralTraining ? CLASSES[p.cls].specs[spec].role : h.role, power = outfit ? outfit.power : null, own = outfit ? null : p.statBonuses || {};
    const sp = h.maxMana ? classicSpells(p.cls, role, h.level, power || ITEM_BONUSES.spellPower(own)) : null; /* вещи героя: h.atk и h.healPow уже с ними (heroStats) */
    if (sp && power) { const bare = classicSpells(p.cls, role, h.level); h.atk *= sp.dmg.ref / bare.dmg.ref; if (sp.heal) h.healPow *= sp.heal.ref / bare.heal.ref; } /* сила заклинаний комплекта */
    h.spellPow = power || ITEM_BONUSES.spellPower(own); /* для камня огня (229) */
    if (sp) { h.maxMana = h.mana = Math.round(ch.mana * sp.manaUnit * (h.primaryMultiplier || 1)); h.spiritMana = ch.spiritMana * sp.manaUnit; h.spellSpread = sp.dmg.spread; h.healSpread = sp.heal ? sp.heal.spread : 0;
      h.spellBook = sp.book; h.manaUnit = sp.manaUnit; h.atkBase = sp.dmg.ref; h.healBase = sp.heal ? sp.heal.ref : 0; } /* раздел 18: ранг каждого заклинания */
    h.classic = { ap: ch.meleeAP, rap: ch.rangedAP, main: ch.main, off: ch.off, ranged: ch.ranged, form: ch.form, itemArmor: ch.armor - CLASSIC.armorFromAgility(ch.stats.agi), shoots: !!a.ranged && a.type === 'phys', stats: ch.stats, race: ch.race, shield: ch.shield, blockValue: ch.blockValue, gear: own || {} };
    if (own && own.resist) h.resist = Object.assign({}, own.resist);
    if (own && own.manaPer5 && sp) h.itemMana = own.manaPer5 * CLASSIC.TURN_SECONDS / 5 * sp.manaUnit; /* мана за 5 с от вещей: за ход, и при чтении заклинаний (manaRegenOf, 225) */
  }
  function setupTest(st, T) {
    st.test = T; st.mainTurns = 0; st.series = []; st.hlog = []; st.dummyDeaths = 0; st.enrage = null;
    const lv = T.level, armor = Math.min(0.75, 0.05 + 0.0075 * lv);
    const mk = function (key, name) { const e = spawnEnemy(st, key); e.name = name; e.armor = armor; e.dummyInf = true; e.crit = 0; return e; };
    if (T.mode === 'dps') { const n = testTargets(T); for (let i = 0; i < n; i++) mk('dummy_dps', n > 1 ? 'Манекен ' + (i + 1) : 'Манекен'); }
    else if (T.mode === 'tank') {
      const tk = st.heroes.find(function (h) { return h.role === 'tank'; }) || st.heroes[0], tl = tk.level;
      const e = mk('dummy_tank', 'Боевой манекен'); e.atk = ENEMIES.dummy_tank.atk * lvlFactor(tl) * Math.max(0.05, Math.min(200, Math.pow(18, (lv - tl) / 10)));
    }
    else {
      const maxHp = Math.round(1800 * lvlFactor(lv));
      const dm = { id: 'h' + (st.uid++), side: 'hero', dummy: true, level: lv, cls: 'dummy', spec: 'dummy', ai: 'dummy', name: 'Раненый манекен', specName: 'мишень для лекарей', icon: '💚', role: 'dd', maxHp, hp: maxHp, atk: 0, armor: 0, spd: 4, crit: 0, threatMult: 0, type: 'phys', healPow: 0, skills: [], cd: {}, effects: [], tm: 0, isMain: false, maxMana: 0, mana: 0, oom: false, oomHit: false, maxCp: 0, cp: 0, stats: { dmg: 0, heal: 0, taken: 0, turns: 0 } };
      st.heroes.push(dm);
      const e = mk('dummy_src', 'Источник урона'); e.flags.targetId = dm.id; e.flags.pattern = T.pattern || 'steady'; e.flags.n = 0; e.ghost = true; e.boss = false;
    }
  }
  function directHit(st, src, tgt, amt) {
    amt = Math.max(1, Math.round(amt)); tgt.hp -= amt; tgt.stats.taken += amt;
    emit(st, { t: 'dmg', src: src.id, tgt: tgt.id, amt: amt, absorbed: 0, crit: false, dot: false, auto: false });
    if (tgt.hp <= 0) { st.dummyDeaths++; tgt.hp = tgt.maxHp; tgt.effects = []; log(st, tgt.name + ' погибает и сразу воскресает', 'info'); }
  }
  /* Пулл (владелец 2026-12-05): в одиночном квесте игрок притягивает ещё одного врага посреди боя. Новый враг встаёт в бой как обычный
     (подход к дальникам — по правилам дистанции), таймер ярости врагов сбрасывается: он нужен против затягивания боя, а не против пулла. */
  function pullEnemy(st, key) {
    if (st.over || !ENEMIES[key]) return null;
    const e = spawnEnemy(st, key); e.pulled = true;
    const base = ENCOUNTERS[st.encounter].enrage;
    if (st.enrage && base) { st.enrage = Object.assign({}, st.enrage, { after: st.actions + base.after * ROUND_TURNS }); st.enrageStacks = 0; }
    tankMeets(st, e);
    refreshAggro(st, e);
    log(st, 'Пулл: ' + e.name, 'yell');
    emit(st, { t: 'pull', id: e.id });
    return e;
  }
  /* STAT-01 Э3: враг — существо Classic на уровне боя (CLASSIC.creatureInFight: ХП базы класса × множитель, урон и броня шаблона,
     на чужом уровне — по базе класса; решение 2 к Э3). atk — средний урон ближнего боя за ход (удары за 6 с), от него множители
     умений врага; armorValue — броня Classic (снижение по уровню атакующего в damage()). Манекены обучения — прежние числа. */
  /* Уровень врага: в бою задания — его уровень Classic, ближайший к уровню задания; засада на дороге (уровень героя) и комната подземелья — уровень боя. */
  function foeLevel(enc, key) { return !enc.ownLevels && (enc.classicXp == null || enc.room || enc.type === 'dungeon') ? enc.level : CLASSIC.creatureLevel(key, enc.level); }
  function spawnEnemy(st, key) {
    const d = ENEMIES[key];
    const elvl = foeLevel(ENCOUNTERS[st.encounter], key), dummy = ENEMY_KIND.isTrainingTarget(d) || d.hp >= 1e8;
    const cr = dummy ? null : CLASSIC.creatureInFight(key, elvl), ef = lvlFactor(elvl);
    const hp = cr ? cr.health : Math.round(d.hp * ef * 1.08);
    const cf = cr && cr.real ? classicFoe(key) : null; /* враг Classic: умения и удары Classic, ход 6 с (165) */
    const e = {
      id: 'e' + (st.uid++), side: 'enemy', key, name: d.name, icon: d.icon, boss: !!d.boss, creature: d.creature, resist: d.resist ? Object.assign({}, d.resist) : null, immune: d.immune ? Object.assign({}, d.immune) : null,
      maxHp: hp, hp: hp, atk: cr ? cr.perTurn : d.atk * ef * 1.06, armor: cr ? 0 : d.armor, armorValue: cr ? cr.armor : 0, meleeAP: cr ? cr.meleeAP : 0, mana: cr ? cr.mana : 0, maxMana: cr ? cr.mana : 0 /* мана существа Classic: её тратят умения врага Classic (165) и забирает Похищение маны (229) */, attackTime: cr ? cr.attackTime : 2, swingSpread: cr ? [2 * cr.minDamage / (cr.minDamage + cr.maxDamage), 2 * cr.maxDamage / (cr.minDamage + cr.maxDamage)] : null /* разброс удара Classic вокруг среднего (165) */,
      spd: cf ? HERO_SPEED : d.spd, crit: 0.05, ai: cf ? 'classic' : d.ai, level: elvl,
      eskills: cf ? [] : d.skills || [], phases: cf ? foePhases(cf) : [],
      cd: {}, effects: [], tm: st.rnd() * TM_ROLL, threat: {}, aggro: null, flags: {},
    };
    if(key==='morbentFel' && st.morbentsBane){e.armor=.12;}
    st.enemies.push(e);
    if (cf) { e.healSpread = 0; foeState(st, e, cf); e.eskills = foeSkillList(e); } /* лечение врага Classic — число его заклинания, без разброса: Волна исцеления, тики Обновления (165) */
    return e;
  }

