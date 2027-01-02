  applyClassicQuestXp(); /* 2026-12-10: опыт квеста Classic на бой квеста (040-xp) */
  const api = { foeLevel: foeLevel, foeKill: foeKill, exploreXp: exploreXp, XP_GAIN: XP_GAIN, killXp: killXp, rest: REST, hearth: HEARTH, rares: RARE_DATA.rares, rareMinions: RARE_DATA.minions, rareSpawns: RARE_SPAWNS, spirit: SPIRIT, durability: DURABILITY, dungeonRun: DUNGEON_RUN, flightPaths: FLIGHT_PATHS, flights: FLIGHTS, travel: TRAVEL, auctionGoods: AUCTION_GOODS, auction: AUCTION, armsProto: { CONFIG: ARMS_PROTO, TREE: ARMS_TREE, LINE: ARMS_LINE, BUILD_B: ARMS_BUILD_B, ACC_SCALES: ACC_SCALES, ACC_TIERS: ACC_TIERS, points: armsPoints, validate: armsValidate, change: armsChange, line: armsLine, buildAt: armsFromOrder, kit: armsKit, critMul: protoCritMul, migrateSave: armsMigrateSave, load: armsLoad, save: armsSave }, PROT_CFG, ENERGY_COST, canPayEnergy, ENERGY_CFG, RAGE_COST, rageCostText, canPayRage, rageCost, RAGE_CFG, rageConversion, gainRage, PRIMARY_NAMES, primaryKey, primaryStats, resourceType, AUTO, AUTO_MULT, AUTO_DEFAULT, AUTO_NAME, autoOf, casterStaff, permanentEffects, effSpd, DUNGEONS, DUNGEON_WINGS, DUNGEON_LOOT, WORLD_LOOT, rollEnemyCoins, rollEnemyLoot, rollSuffix, rollLootTable, rollRoomLoot, dungeonXp, newRun, roomKey, startRoom, endRoom, runStatus, restRun, restStep, restMore, restStart, restNeed, restReady, restUnit, RETURN, partyAid, mendSpell, scrollTarget, recovery: RECOVERY_WORLD, autoDecide, simulateRun, MANA_CFG, MANA_COST, enrageIn, LVL, lvlFactor, ABILITY_UNLOCKS, KEY_TALENT_LEVEL, CLASS_TOOLS, heroStats, levelColor, xpFor, xpShares, catchUp, catchUp, xpNeed, XP_TABLE, XP_CURVE, xpReward, mobXp: mobXp, questXpAt: questXpAt, CLASSIC_QUEST_XP: CLASSIC_QUEST_XP, QUEST_FIGHTS_REJECTED: QUEST_FIGHTS_REJECTED, questsPerLevel, xpAt, levelOf, levelProgress, XPC, TYPE_NAMES, ROLE_NAMES, CLASSES, SKILLS, PETS, RACES, ENEMIES, ENCOUNTERS, specOf, createBattle, HEAL_AI, healForecast, healNeedy, addEffect, pullEnemy, step, turnOrder, byId, pct, alive };
  api.abilityProgression = abilityProgression;
  api.enemyKind = ENEMY_KIND;
  api.questFoes = QUEST_FOES;
  api.classic = CLASSIC; /* STAT-01: Classic 1.12 numbers and formulas (src/core/classic-stats.js) */
  Object.assign(api, { petAct: petAct, createPet: createPet, creatureOf: creatureOf }); /* Э7 К2: питомцы на телах Classic (090), для тестов */
  Object.assign(api, { BATTLE_TICK_SEC: BATTLE_TICK_SEC, chanTicks: chanTicks, autoSwingSec: autoSwingSec }); /* секунда боя (125), тики канала (130) */
  api.enemySkills = Object.freeze({ DATA: CREATURE_SPELLS, CHECK: FOE_CHECK, classicFoe: classicFoe, skillList: foeSkillList, armorPctOf: armorPctOf, swingSlowOf: swingSlowOf, outOfReach: foeOutOfReach, enemyCaster: enemyCaster, armorFlatOf: armorFlatOf, resistOf: foeResistOf, apFlat: foeApFlat, takenFlat: foeTakenFlat, dmgUp: foeDmgUp, statSync: foeStatSync, statAP: foeStatAP, apply: foeApply, land: foeLand, inMelee: foeMelee }); /* умения врагов Classic (165), для тестов */
  Object.assign(api, { autoAttackText: autoAttackText, use: use, TURN_SEC: TURN_SEC, ROUND_SEC: CLASSIC.ROUND_SECONDS, GCD: GCD, NEXT_SWING: NEXT_SWING, OFF_GCD: OFF_GCD, heldOff: heldOff, shackleUp: shackleUp, heroDotted: heroDotted, pushbackDelay: pushbackDelay, castSeconds: castSeconds, actionSeconds: actionSeconds, cdTurns: cdTurns, skillCooldown: skillCooldown, cdWait: cdWait, cdCut, dotTarget: dotTarget, channel: channel, chanState: chanState, isChannel: isChannel, chanGap: chanGap, heroClockStart: heroClockStart, heroClockEnd: heroClockEnd });
  Object.assign(api, { legendLimit: legendLimit, offHandMul: offHandMul, classicHero: classicHero, itemBonuses: ITEM_BONUSES, itemProcDps: itemProcDps, companionOutfit: companionOutfit, warriorStyle: warriorStyle, DRUID_BACKUP: DRUID_BACKUP, druidBackup: druidBackup, gearRatio: gearRatio, companionBonus: companionBonus, ultimate: ultimateOf, classicSpells: classicSpells, spellParts: spellParts, manaCostOf: manaCostOf, CLASSIC_SPELL_PARTS: CLASSIC_SPELL_PARTS, manaRegenOf: manaRegenOf, CLASSIC_SPELLS: CLASSIC_SPELLS, CLASSIC_SPELL_ANCHORS: CLASSIC_SPELL_ANCHORS, CLASSIC_OUTFITS: CLASSIC_OUTFITS, classicWeapon: classicWeapon, missChance: missChance, classicHit: classicHit, CLASSIC_RESOURCE_RANKS: CLASSIC_RESOURCE_RANKS, resourceRank: resourceRank, sunderArmor: sunderArmor, effTimeText: effTimeText, meleeAP: meleeAP, demoShare: demoShare, stunned: stunned, stunSecs: stunSecs, battleShoutAp: battleShoutAp, rankSecs: rankSecs, blockValue: blockValue, hasShield: hasShield, effectsEnd: effectsEnd, armorShare: armorShare, spellCritOf: spellCritOf }); /* STAT-01 Э2а */
  api.WEAPON_TYPES = WEAPON_TYPES; api.HERO_WEAPON = HERO_WEAPON; api.WEAPON_SPEC = WEAPON_SPEC; api.WARRIOR_TALENT_FX = WARRIOR_TALENT_FX;
  /* Шаг 3б: тестовые уровни 40–60 (0 — выключено). Только тесты и симуляторы. С потолком 60 (2026-12-10) ничего не меняет, оставлен для совместимости тестов. */
  api.setTestCap = function (n) { n = Number(n) || 0; if (n !== 0 && (!Number.isInteger(n) || n < 1 || n > LEVEL_MAX)) throw new RangeError('Test cap must be 0 or 1..' + LEVEL_MAX); LEVEL_TEST_CAP = n; return ownLevelCap(); };
  api.levelCap = ownLevelCap;
  api.specTalents = Object.freeze({ CONFIG: TALENT_CFG, RULES: SPEC_TALENTS, points: talentPoints, tierLevel: talentTierLevel, rules: function (cls, spec) { return SPEC_TALENTS[cls + ':' + spec] || null; } });
  api.SHIELD_BLOCK = SHIELD_BLOCK;
  /* Типы существ и школы магии (205-creature-schools.js). */
  api.creatureSchools = Object.freeze({ TYPES: CREATURE_TYPES, SCHOOLS: MAGIC_SCHOOLS, SKILL_SCHOOL: SKILL_SCHOOL, BLEED_IMMUNE: BLEED_IMMUNE_TYPES, schoolOf: schoolOf, bleedImmune: bleedImmune, damage: damage, RACE_RESIST: RACE_RESIST, RESIST_SCHOOLS: RESIST_SCHOOLS, resistAvg: resistAvg, heroResist: heroResist });
  /* Шаг 4: тренер жреца, расовые заклинания и бафф на весь бой — для интерфейса и тестов. */
  api.PRIEST_TRAINER = PRIEST_TRAINER;
  api.CONSUMABLES = CONSUMABLES; api.consumableStats = consumableStats;
  api.priestClassic = Object.freeze({ TRAINER: PRIEST_TRAINER, CONFIG: PRIEST_CLASSIC, permanent: priestPermanent, innerFire: priestInnerFire, fortitude: priestFortitude, racials: function (race, level) { return Object.keys(PRIEST_CLASSIC.racial).filter(function (id) { const r = PRIEST_CLASSIC.racial[id]; return r.races.indexOf(race) !== -1 && level >= r.level; }); } });
  /* Паладин 1.12: тренер, ауры, благословения, печати — для интерфейса и тестов. */
  api.mageClassic = Object.freeze({ TRAINER: MAGE_TRAINER, CONFIG: MAGE_CLASSIC, rank: mageRank, manaCost: mageManaCost, cast: mageCast, turn: mageTurn, permanent: magePermanent, keepChance: mageKeepChance, critBonus: mageCritBonus, critMul: mageCritMul, armorOf: mageArmorOf, setup: mageClassicSetup, gemUse: mageGemUse, magicTaken: mageMagicTaken, magicHeal: mageMagicHeal });
  api.warlockClassic = Object.freeze({ TRAINER: WARLOCK_TRAINER, CONFIG: WARLOCK_CLASSIC, rank: warlockRank, manaCost: warlockManaCost, turn: warlockTurn, permanent: warlockPermanent, agonyShare: warlockAgonyShare, keepChance: warlockKeepChance, sacrificeBuff: function (spec, level) { const b = warlockSacrificeBuff(spec, level); return { name: b.name, desc: b.desc, secs: b.sec }; } });
  api.druidClassic = Object.freeze({ TRAINER: DRUID_TRAINER, CONFIG: DRUID_CLASSIC, uses: druidClassic, manaCost: druidManaCost, dmgMul: druidDmgMul, critMul: druidCritMul, keepChance: druidKeepChance, mark: druidMark, thorns: druidThorns, turn: druidTurn, formOff: druidFormOff, FERAL: FERAL_CLASSIC, beast: druidBeast, formMods: druidFormMods, bear: bearTurn, cat: catTurn, feral: feralTurn, specUses: druidSpecUses, energyCost: energyCost }); /* друид 1.12 (Э7, 223) */
  api.rogueClassic = Object.freeze({ TRAINER: ROGUE_TRAINER, POISONS: POISONS, level: rogueLevel, coat: rogueCoat, poisonText: roguePoisonText, stealthSpeed: stealthSpeed, pickPocket: pickPocket, hasPockets: hasPockets, CONFIG: ROGUE_CLASSIC, rank: rogueRank, energyCost: rogueEnergyCost, turn: rogueTurn, permanent: roguePermanent, behind: behindFoe, target: comboTarget, sapTarget: rogueSapTarget, strikes: rogueStrikes, haste: rogueHaste, poison: roguePoison, combo: comboAdd, dmgMul: rogueDmgMul, critMul: rogueCritMul, avoided: rogueAvoided, armorAfter: armorAfterSunder }); /* Э7 (224) */
  api.hunterClassic = Object.freeze({ TRAINER: HUNTER_TRAINER, CONFIG: HUNTER_CLASSIC, rank: hunterRank, manaCost: hunterManaCost, turn: hunterTurn, revive: hunterRevive, TRAPS: HUNTER_TRAPS }); /* Э7 (228) */
  api.FIGHT_CHARGE = Object.freeze(Object.assign({}, PALADIN_FIGHT_CHARGE, ULT_CHARGE)); /* что заряжается боями (06/215) */
  api.paladinClassic = Object.freeze({ bless: paladinBless, unbless: paladinUnbless, FIGHT_CHARGE: PALADIN_FIGHT_CHARGE, TRAINER: PALADIN_TRAINER, CONFIG: PALADIN_CLASSIC, PERMANENT: PALADIN_PERMANENT, AURA_IDS: PALADIN_AURA_IDS, SEALS: PALADIN_SEAL_IDS, BLESSINGS: PALADIN_BLESS_IDS, AURA_LEVEL: PALADIN_AURA_LEVEL, AURA_PREF: PALADIN_AURA_PREF, auraValue: paladinAuraValue, auraKnown: paladinAuraKnownAt, auraDesc: paladinAuraDesc, auraList: paladinAuraList });
  api.skillBook = Object.freeze({ DATA: SKILL_BOOK, entry: skillBookEntry, when: skillWhen, OUTSIDE: SKILL_OUTSIDE, outside: skillsOutside });
  api.armsIntegrated = (function () {
    /* TALENT-03 (владелец, 27 ноября): Оружие по Classic. Смертельный удар — только талант 7 ряда (как в Classic), Размашистые удары — талант 5 ряда;
       спутники берут оба по своей линии. Ряды сжаты до 3 очков (решение B). Удар героя остаётся в наборе (умение тренера), «Улучшенный удар героя» снова удешевляет его;
       «Глубокие раны» — снова талант Classic (20/40/60% среднего удара оружием за 12 с), а не базовая пассивка с 15. «Улучшенный рывок» — +3/+6 ярости к Рывку (шаг 3б: Рывок — первый ход воина). */
    const P = api.armsProto;
    const base = WARRIOR_TRAINER.slice();
    const CONFIG = Object.freeze(Object.assign({}, P.CONFIG, { perTier: TALENT_CFG.perTier, unavailable: Object.freeze([]) }));
    const TREE = Object.freeze(P.TREE.map(n => Object.freeze(Object.assign({}, n, { unavailable: CONFIG.unavailable.indexOf(n.id) !== -1 }))));
    const known = new Set(TREE.map(n => n.id));
    /* Шаг 3б: 5 очков на ряд, очки с 10 — Размашистые удары на 30, Смертельный удар на 40 (как в Classic). */
    const LINE = Object.freeze(['imprend', 'imprend', 'imprend', 'deflection', 'deflection', 'tactical', 'tactical', 'tactical', 'tactical', 'tactical',
      'deepwounds', 'deepwounds', 'deepwounds', 'anger', 'impthunder', 'impale', 'impale', 'twohand', 'twohand', 'twohand', 'sweeping',
      'twohand', 'twohand', 'deflection', 'deflection', 'deflection', 'impthunder', 'impthunder', 'ihs', 'ihs', 'mortal',
      'ihs', 'impcharge', 'impcharge']);
    const points = talentPoints;
    function levelCheck(level) { if (!Number.isInteger(level) || level < 1 || level > ownLevelCap()) throw new RangeError('Integrated Arms requires own level within the current cap'); }
    function validate(raw, level) {
      levelCheck(level);
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {ok:false,errors:['Некорректный формат талантов'],spent:0,budget:points(level)};
      if (Object.keys(raw).some(id => !known.has(id))) return {ok:false,errors:['Неизвестный узел талантов'],spent:0,budget:points(level)};
      return talentValidate(TREE, raw, level);
    }
    function change(raw, id, delta, level) {
      if (!known.has(id) || CONFIG.unavailable.includes(id) || ![1,-1].includes(delta)) return {ok:false,alloc:Object.assign({},raw),errors:['Узел недоступен']};
      const next = Object.assign({}, raw); next[id] = (next[id] || 0) + delta; if (!next[id]) delete next[id];
      const v = validate(next, level);
      return {ok:v.ok,alloc:v.ok?next:Object.assign({},raw),errors:v.errors};
    }
    function line(level) { levelCheck(level); const a = {}; LINE.slice(0, points(level)).forEach(id => { a[id] = (a[id] || 0) + 1; }); return a; }
    for (let l = 1; l <= LEVEL_MAX; l++) { const v = talentValidate(TREE, (function () { const a = {}; LINE.slice(0, points(l)).forEach(id => { a[id] = (a[id] || 0) + 1; }); return a; })(), l); if (!v.ok) throw new Error('Invalid Arms line at ' + l + ': ' + v.errors.join('; ')); }
    function rank(a, id, max) { const r = a && a[id]; return Number.isInteger(r) && r >= 1 && r <= max ? r : 0; }
    function cost(id, a) {
      if (id === 'sweeping') return P.CONFIG.sweeping.rage;
      if (id === 'heroicstrike') { const r = rank(a, 'ihs', 3); return Math.max(0, RAGE_COST.heroicstrike - (r ? P.CONFIG.ihs[r-1] : 0)); }
      if (id === 'thunder') { const r = rank(a, 'impthunder', 3); return Math.max(0, RAGE_COST.thunder - (r ? P.CONFIG.impThunder[r-1] : 0)); }
      return RAGE_COST[id];
    }
    function bleed(level, a) {
      levelCheck(level); const r = rank(a, 'deepwounds', 3);
      return {ofHit:level < TALENT_CFG.specLevel || !r ? 0 : P.CONFIG.deepWounds.ofHit[r-1],secs:P.CONFIG.deepWounds.secs};
    }
    function slots(level, raw, isMain) {
      levelCheck(level);
      const a = isMain ? (validate(raw || {},level).ok ? raw || {} : {}) : line(level);
      const rows = base.map(x => ({id:x[0],unlockLevel:x[1],source:'level',available:level>=x[1]}));
      rows.push({id:'sweeping',unlockLevel:talentTierLevel(5),source:'talent',available:level>=TALENT_CFG.specLevel && !!a.sweeping});
      rows.push({id:'mortal',unlockLevel:talentTierLevel(7),source:'talent',available:level>=TALENT_CFG.specLevel && !!a.mortal});
      return rows.map(row => Object.freeze(Object.assign({},row,{name:SKILLS[row.id].name,description:SKILLS[row.id].text,rage:cost(row.id,a),cd:SKILLS[row.id].cd})));
    }
    function kit(level, a, isMain) { return slots(level,a,isMain !== false).filter(x => x.available).map(x => x.id); }
    function passives(level, a) {
      const b = bleed(level,a);
      return !b.ofHit ? [] : [{id:'deepwounds',name:'Глубокие раны',azIconKey:'passive:warrior:arms:0',text:'Крит оружием вызывает кровотечение: '+Math.round(b.ofHit*100)+'% среднего удара за '+b.secs+' с (не от урона по времени и Размашистых ударов).'}];
    }
    function describe(id) {
      if (id === 'ihs') return 'Удар героя требует на 1/2/3 ярости меньше (Classic).';
      if (id === 'deepwounds') return 'Крит оружием вызывает кровотечение: 20/40/60% удара оружием за 12 с (Classic).';
      if (id === 'sweeping') return 'Умение-талант: оружейные удары дополнительно поражают вторую цель.';
      if (id === 'mortal') return 'Умение-талант: 180% урона цели, лечение цели −50% на 10 с.';
      if (id === 'impcharge') return 'Рывок даёт ещё +3/+6 ярости (Classic).';
      if (id === 'impoverpower') return 'Шанс крита Превосходства +25/50% (Classic).';
      if (id === 'imphamstring') return 'Подрезание сухожилий с шансом 5/10/15% обездвиживает не-босса на 5 с (Classic).';
      if (id === 'sword' || id === 'axe' || id === 'mace' || id === 'polearm') return 'Специализация на оружии: действует только с оружием этого типа.';
      return 'Эффект по Classic, адаптирован к автобою; баланс тестовый.';
    }
    return Object.freeze({CONFIG,TREE,LINE,validate,change,line,cost,bleed,slots,kit,passives,describe,points:points,tierLevel:talentTierLevel});
  })();
  api.neutralTraining = (function () {
    const ids = {
      warrior: WARRIOR_TRAINER.map(function (r) { return r[0]; }),
      paladin: PALADIN_TRAINER.map(function (r) { return r[0]; }),
      druid: DRUID_TRAINER.map(function (r) { return r[0]; }),
      priest: PRIEST_TRAINER.map(function (r) { return r[0]; }),
      mage: MAGE_TRAINER.map(function (r) { return r[0]; }),
      hunter: HUNTER_TRAINER.map(function (r) { return r[0]; }),
      rogue: ROGUE_TRAINER.map(function (r) { return r[0]; }),
      warlock: WARLOCK_TRAINER.map(function (r) { return r[0]; })
    };
    /* PLAY-11 (владелец, 27 ноября, вариант А): умение 1 уровня из Classic с 1 уровня, остальные — на уровнях тренера Classic. */
    const levels = {warrior: WARRIOR_TRAINER.map(function (r) { return r[1]; }), paladin: PALADIN_TRAINER.map(function (r) { return r[1]; }), druid: DRUID_TRAINER.map(function (r) { return r[1]; }), priest: PRIEST_TRAINER.map(function (r) { return r[1]; }), mage: MAGE_TRAINER.map(function (r) { return r[1]; }), hunter: HUNTER_TRAINER.map(function (r) { return r[1]; }), rogue: ROGUE_TRAINER.map(function (r) { return r[1]; }), warlock: WARLOCK_TRAINER.map(function (r) { return r[1]; })}, catalog = Object.create(null);
    Object.keys(ids).forEach(function (cls) {
      if (!Object.prototype.hasOwnProperty.call(CLASSES, cls)) throw new Error('Unknown training class: ' + cls);
      catalog[cls] = Object.freeze(ids[cls].map(function (id, i) {
        if (!Object.prototype.hasOwnProperty.call(SKILLS, id)) throw new Error('Missing training skill: ' + id);
        return Object.freeze({id: id, unlockLevel: levels[cls][i]});
      }));
    });
    function slots(cls, level) {
      if (!Object.prototype.hasOwnProperty.call(catalog, cls)) throw new Error('Unknown training class: ' + cls);
      if (!Number.isInteger(level) || level < 1 || level >= TALENT_CFG.specLevel) throw new RangeError('Training requires own level 1..9; select a specialization kit from 10');
      return catalog[cls].map(function (row) {
        const skill = SKILLS[row.id];
        return Object.freeze({id: row.id, name: skill.name, icon: skill.icon, description: skill.text,
          unlockLevel: row.unlockLevel, source: 'training', available: level >= row.unlockLevel});
      });
    }
    function active(cls, level) { return slots(cls, level).filter(function (row) { return row.available; }).map(function (row) { return row.id; }); }
    return Object.freeze({classes: Object.freeze(Object.keys(catalog)), specLevel: TALENT_CFG.specLevel, slots: slots, active: active, shape: TRAINING_SHAPE, approach: APPROACH});
  })();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Battle = api;
})(this);
