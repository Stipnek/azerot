(function classicStatsCore(STATS, CREATURES, PETS) {
  /* Classic 1.12 numbers and formulas (STAT-01, docs/stat-01-design-2026-12-12.md, stage E1): the rules of the MaNGOS Zero
     emulator, one function per rule, on the data scripts/build_classic_data.py extracts from its database
     (STATS = src/generated/classic-stats.json, CREATURES = src/generated/classic-creatures.json).
     Formulas follow github.com/mangoszero/server at b7fface (src/game/Object): StatSystem.cpp (health, mana, attack power,
     weapon damage, armor), PlayerStats.cpp (crit, dodge and spell crit from stats, mana from spirit), Unit.cpp
     (GetAPMultiplier: normalization), UnitCombat.cpp (melee attack table, spell hit), UnitDamage.cpp (armor), CreatureLevel.cpp
     (creature health and damage). Skills are taken at the maximum for the level (5 x level), as for a trained hero.
     Inlined into the engine as CLASSIC (script-05/060) since stage E2; heroes use it from stage E2a, enemies from E3. */
  if (!STATS || !STATS.levelStats || !STATS.classLevel) throw new TypeError('Classic stats data required');
  if (!CREATURES || !CREATURES.creatures || !CREATURES.classLevel) throw new TypeError('Classic creature data required');
  if (PETS !== undefined && (!PETS || !PETS.pets || !PETS.spells)) throw new TypeError('Classic pet data must hold pets and spells');

  const MAX_LEVEL = 60;
  /* Owner decision 1 (2026-12-12): one turn is about 6 seconds of Classic time; a mana tick is 2 seconds. */
  const TURN_SECONDS = 0.5, ROUND_SECONDS = 6, TICK_SECONDS = 2;
  /* Owner decision 9 and MaNGOS Zero: a physical crit doubles, a spell or heal crit is x1.5. */
  const CRIT_MULTIPLIER = Object.freeze({ physical: 2, spell: 1.5 });
  /* Unit::GetAPMultiplier with normalized = true: the weapon speed instant attacks use instead of the real one. */
  const NORMALIZED_SPEED = Object.freeze({ dagger: 1.7, oneHand: 2.4, twoHand: 3.3, ranged: 2.8, unarmed: 2.4 });
  /* Unit.h: no weapon hits for 1-2 every 2.0 s. */
  const UNARMED = Object.freeze({ min: 1, max: 2, speed: 2 });
  /* Player::InitDataForForm: attack time in cat form 1.0 s, in bear form 2.5 s. */
  const FERAL_SPEED = Object.freeze({ cat: 1, bear: 2.5 });
  /* Player init (UNIT_MOD_DAMAGE_OFFHAND, TOTAL_PCT): the off hand deals half damage. */
  const OFF_HAND_DAMAGE = 0.5;
  /* Unit::GetUnitDodgeChance / ParryChance / BlockChance / CriticalChance for creatures: 5% each; only humanoids parry. */
  const CREATURE_AVOIDANCE = Object.freeze({ dodge: 5, parry: 5, block: 5, crit: 5 });

  /* PlayerStats.cpp: agility per 1% of melee crit and of dodge, interpolated from level 1 to level 60. */
  const AGILITY_RATE = Object.freeze({
    warrior: { crit: [3.9, 20], dodge: [3.9, 20] }, paladin: { crit: [4.6, 20], dodge: [4.6, 20] },
    shaman: { crit: [4.6, 20], dodge: [4.6, 20] }, druid: { crit: [4.6, 20], dodge: [4.6, 20] },
    mage: { crit: [12.9, 20], dodge: [12.9, 20] }, rogue: { crit: [2.2, 29], dodge: [1.1, 14.5] },
    hunter: { crit: [3.5, 53], dodge: [1.8, 26.5] }, priest: { crit: [11, 20], dodge: [11, 20] },
    warlock: { crit: [8.4, 20], dodge: [8.4, 20] }
  });
  /* PlayerStats.cpp GetSpellCritFromIntellect: base + intellect / (rate0 + rate1 x level). */
  const SPELL_CRIT = Object.freeze({
    warrior: [0, 0, 10], paladin: [3.7, 14.77, 0.65], hunter: [0, 0, 10], rogue: [0, 0, 10], priest: [2.97, 10.03, 0.82],
    shaman: [3.54, 11.51, 0.8], mage: [3.7, 14.77, 0.65], warlock: [3.18, 11.3, 0.82], druid: [3.33, 12.41, 0.79]
  });
  /* PlayerStats.cpp OCTRegenMPPerSpirit: mana per 2-second tick from spirit. Warriors and rogues have no mana. */
  const SPIRIT_MANA = Object.freeze({
    priest: [4, 12.5], mage: [4, 12.5], paladin: [5, 15], hunter: [5, 15], druid: [5, 15], warlock: [5, 15], shaman: [5, 17]
  });

  /* Unit::GetRegenHPPerSpirit (VMaNGOS; MaNGOS Zero OCTRegenHPPerSpirit has the same numbers): health per 2-second tick from spirit, outside battle. */
  const SPIRIT_HEALTH = Object.freeze({
    druid: [0.11, 1], hunter: [0.43, -5.5], mage: [0.11, 1], paladin: [0.25, 0], priest: [0.15, 1.4], rogue: [0.84, -13],
    shaman: [0.28, -3.6], warlock: [0.12, 1.5], warrior: [1.26, -22.6]
  });

  function own(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function level(l) {
    if (!Number.isInteger(l) || l < 1) throw new RangeError('Level must be a positive integer: ' + l);
    return l;
  }
  function heroLevel(l) {
    if (level(l) > MAX_LEVEL) throw new RangeError('Hero level must be 1-' + MAX_LEVEL + ': ' + l);
    return l;
  }
  function classRow(cls, l) {
    if (!own(STATS.classLevel, cls)) throw new Error('Unknown Classic class: ' + cls);
    return STATS.classLevel[cls][heroLevel(l) - 1];
  }

  /* player_levelstats: a naked hero's strength, agility, stamina, intellect and spirit; null for a race and class Classic lacks. */
  function baseStats(race, cls, l) {
    const key = race + '.' + cls;
    if (!own(STATS.levelStats, key)) return null;
    const s = STATS.levelStats[key][heroLevel(l) - 1];
    return { str: s[0], agi: s[1], sta: s[2], int: s[3], spi: s[4] };
  }
  /* Player::GetHealthBonusFromStamina / GetManaBonusFromIntellect: the first 20 points give 1 each, every further point 10 or 15. */
  function healthFromStamina(sta) { const base = Math.min(sta, 20); return base + (sta - base) * 10; }
  function manaFromIntellect(int) { const base = Math.min(int, 20); return base + (int - base) * 15; }
  /* Player::UpdateMaxHealth / UpdateMaxPower (player_classlevelstats base). A class without base mana gets no mana from intellect. */
  function health(cls, l, sta) { return Math.trunc(classRow(cls, l)[0] + healthFromStamina(sta)); }
  /* Player::GetCreateHealth: the class base health of the level without stamina (Bloodrage costs 20% of it). */
  function baseHealth(cls, l) { return classRow(cls, l)[0]; }
  /* Shield block value of a player (cmangos-classic Player::GetShieldBlockValue): the shield's block + Strength / 20 - 1, never below 0;
     a block takes this much off the hit, Shield Slam adds it to its damage. (MaNGOS Zero has Strength / 0.5 - 10 there — taken as a slip.) */
  function shieldBlockValue(block, str) { return Math.max(0, Math.floor((Number(block) || 0) + (Number(str) || 0) / 20 - 1)); }
  function mana(cls, l, int) { const base = classRow(cls, l)[1]; return base > 0 ? Math.trunc(base + manaFromIntellect(int)) : 0; }

  /* Player::UpdateAttackPowerAndDamage. form: 'cat', 'bear' or 'moonkin' for a druid; predatory: Predatory Strikes level
     multiplier (0, 0.5, 1 or 1.5 for 0-3 talent points). */
  function meleeAttackPower(cls, l, str, agi, form, predatory) {
    const lv = heroLevel(l), p = predatory || 0;
    switch (cls) {
      case 'warrior': case 'paladin': return lv * 3 + str * 2 - 20;
      case 'rogue': case 'hunter': return lv * 2 + str + agi - 20;
      case 'shaman': return lv * 2 + str * 2 - 20;
      case 'druid':
        if (form === 'cat') return lv * p + str * 2 + agi - 20;
        if (form === 'bear') return lv * p + str * 2 - 20;
        if (form === 'moonkin') return lv * (p + 1.5) + str * 2 - 20;
        return str * 2 - 20;
      case 'mage': case 'priest': case 'warlock': return str - 10;
      default: throw new Error('Unknown Classic class: ' + cls);
    }
  }
  function rangedAttackPower(cls, l, agi, form) {
    const lv = heroLevel(l);
    if (cls === 'hunter') return lv * 2 + agi * 2 - 10;
    if (cls === 'rogue' || cls === 'warrior') return lv + agi - 10;
    if (cls === 'druid' && (form === 'cat' || form === 'bear')) return 0;
    if (!own(AGILITY_RATE, cls)) throw new Error('Unknown Classic class: ' + cls);
    return agi - 10;
  }

  /* Player::CalculateMinMaxDamage: one hit = weapon damage + attack power / 14 x speed. weapon: { min, max, speed (s), type }
     (type: dagger, oneHand, twoHand, ranged); no weapon = unarmed. normalized: an instant attack, which uses the normalized
     speed of the weapon type instead of its real speed (patch 1.8). Feral forms and ammo are left to the caller. */
  function weaponHit(weapon, attackPower, normalized) {
    const w = weapon || UNARMED, type = weapon ? weapon.type : 'unarmed';
    if (normalized && !own(NORMALIZED_SPEED, type)) throw new Error('Unknown weapon type: ' + type);
    const speed = normalized ? NORMALIZED_SPEED[type] : w.speed;
    const bonus = attackPower / 14 * speed;
    return { min: w.min + bonus, max: w.max + bonus };
  }

  /* Player::CalculateMinMaxDamage in cat or bear form: the weapon's own damage is replaced by level x 0.85 ... level x 1.25 per
     second of the form's attack time (or of the normalized speed for an instant attack); attack power as for any weapon.
     normalizedSpeed: NORMALIZED_SPEED of the equipped weapon type, for an instant attack. */
  function feralHit(l, form, attackPower, normalizedSpeed) {
    if (!own(FERAL_SPEED, form)) throw new Error('Unknown feral form: ' + form);
    const lv = Math.min(MAX_LEVEL, level(l)), speed = normalizedSpeed || FERAL_SPEED[form], bonus = attackPower / 14 * speed;
    return { min: lv * 0.85 * speed + bonus, max: lv * 1.25 * speed + bonus };
  }
  /* White swings of one weapon in one turn (TURN_SECONDS): a 2.0 s weapon swings three times. */
  function swingsPerTurn(speed) {
    if (!(speed > 0)) throw new RangeError('Weapon speed must be positive: ' + speed);
    return TURN_SECONDS / speed;
  }

  function agilityRate(cls, l, kind) {
    if (!own(AGILITY_RATE, cls)) throw new Error('Unknown Classic class: ' + cls);
    const r = AGILITY_RATE[cls][kind], lv = heroLevel(l);
    return r[0] * (60 - lv) / 59 + r[1] * (lv - 1) / 59;
  }
  /* Player::GetMeleeCritFromAgility / GetDodgeFromAgility, in percent (no flat base in MaNGOS Zero). */
  function meleeCrit(cls, l, agi) { return agi / agilityRate(cls, l, 'crit'); }
  function dodge(cls, l, agi) { return agi / agilityRate(cls, l, 'dodge'); }
  /* Player::GetSpellCritFromIntellect, in percent. */
  function spellCrit(cls, l, int) {
    if (!own(SPELL_CRIT, cls)) throw new Error('Unknown Classic class: ' + cls);
    const c = SPELL_CRIT[cls];
    return Math.max(0, c[0] + int / (c[1] + c[2] * heroLevel(l)));
  }
  /* Player::UpdateArmor: 2 armor per point of agility. */
  function armorFromAgility(agi) { return agi * 2; }
  /* Player::OCTRegenMPPerSpirit: mana from spirit per 2-second tick, outside the five-second rule. Per turn: TURN_SECONDS / TICK_SECONDS ticks. */
  function spiritManaPerTick(cls, spi) {
    if (!own(SPIRIT_MANA, cls)) return 0;
    const r = SPIRIT_MANA[cls];
    return spi / r[0] + r[1];
  }
  function spiritHealthPerTick(cls, spi) {
    if (!own(SPIRIT_HEALTH, cls)) throw new Error('Unknown Classic class: ' + cls);
    const r = SPIRIT_HEALTH[cls];
    return Math.max(0, spi * r[0] + r[1]);
  }
  function spiritManaPerTurn(cls, spi) { return spiritManaPerTick(cls, spi) * TURN_SECONDS / TICK_SECONDS; }

  /* Spell ranks (src/generated/classic-spells.json, scripts/build_classic_data.py): a hero casts the highest trainer rank of
     its level; below the first rank's level the first rank stands in. A rank's amount grows by perLevel from its level `from`
     up to `to` (SpellEntry realPointsPerLevel and maxLevel, as Wowhead's tooltip gives them); a constant has from 0. The top of a
     range rounds up (`up`), the bottom down, as Wowhead shows them. */
  function spellRank(ranks, l) {
    const lv = heroLevel(l);
    let r = ranks[0];
    ranks.forEach(function (x) { if (x.level <= lv && x.level >= r.level) r = x; });
    return r;
  }
  function rankAmount(n, l) {
    if (!n.from) return n.base;
    const v = n.base + n.perLevel * (Math.min(Math.max(heroLevel(l), n.from), n.to) - n.from), r = Math.round(v * 1e6) / 1e6;
    return n.up ? Math.ceil(r) : Math.floor(r);
  }

  /* Unit::CalcArmorReducedDamage: the share of physical damage armor removes, by the attacker's level, at most 75%. */
  function armorReduction(armor, attackerLevel) {
    const x = 0.1 * Math.max(0, armor) / (8.5 * level(attackerLevel) + 40), r = x / (1 + x);
    return Math.min(0.75, Math.max(0, r));
  }

  /* Unit::MeleeMissChanceCalc, in percent. o: { victimIsPlayer, dualWield (a white swing with an off-hand weapon: +19),
     hitBonus (percent from talents) }. */
  function meleeMissChance(attackerLevel, victimLevel, o) {
    const opt = o || {}, skillDiff = 5 * level(attackerLevel) - 5 * level(victimLevel);
    let miss = 5 + (opt.dualWield ? 19 : 0);
    if (opt.victimIsPlayer) miss -= skillDiff * 0.04;
    else if (skillDiff < -10) miss -= (skillDiff + 10) * 0.4 - 2;
    else miss -= skillDiff * 0.1;
    miss -= opt.hitBonus || 0;
    return Math.min(60, Math.max(0, miss));
  }
  /* Unit::MagicSpellHitResult, in percent: 96 at equal level, -1 per level up to +2, then -11 per level (-7 against a player);
     always 1-99. Holy spells were never resisted in 1.12. */
  function spellHitChance(attackerLevel, victimLevel, o) {
    const opt = o || {};
    if (opt.school === 'holy') return 100;
    const dif = level(victimLevel) - level(attackerLevel), per = opt.victimIsPlayer ? 7 : 11;
    const hit = (dif < 3 ? 96 - dif : 94 - (dif - 2) * per) + (opt.hitBonus || 0);
    return Math.min(99, Math.max(1, hit));
  }

  /* Unit::RollMeleeOutcomeAgainst: one roll on the attack table, from the front. Returns the probability of each outcome
     (they add up to 1). a = { level, isPlayer, crit (percent before level difference; creatures 5), hitBonus, dualWield },
     v = { level, isPlayer, dodge, parry, block (percent; creatures 5/5/5, only humanoids parry, a hero blocks only with a
     shield) }, o = { ranged, special (an ability, not a white swing: no glancing or crushing) }. Chances are cut to hundredths
     of a percent, as the emulator does. */
  function meleeTable(a, v, o) {
    const opt = o || {}, al = level(a.level), vl = level(v.level);
    const skillBonus = 4 * (5 * al - 5 * vl);
    const hundredths = function (p) { return Math.trunc((p || 0) * 100); };
    const miss = hundredths(meleeMissChance(al, vl, { victimIsPlayer: v.isPlayer, dualWield: a.dualWield && !opt.ranged && !opt.special, hitBonus: a.hitBonus }));
    const crit = hundredths(Math.max(0, (a.isPlayer ? (a.crit || 0) : (a.crit === undefined ? CREATURE_AVOIDANCE.crit : a.crit)) + (5 * al - 5 * vl) * 0.04));
    const rows = [['miss', miss]];
    const avoid = function (p) { const t = hundredths(p); return t > 0 ? Math.max(0, t - skillBonus) : 0; };
    rows.push(['dodge', avoid(v.dodge)]);
    rows.push(['parry', avoid(v.parry)]);
    if (!opt.ranged && !opt.special && a.isPlayer && !v.isPlayer && al < vl) rows.push(['glancing', Math.min(4000, (10 + 2 * (5 * vl - 5 * al)) * 100)]);
    rows.push(['block', avoid(v.block)]);
    rows.push(['crit', crit]);
    if (!a.isPlayer && !opt.special && 5 * al - 5 * vl >= 15) rows.push(['crushing', (5 * al - 5 * vl) * 200 - 1500]);
    const out = { miss: 0, dodge: 0, parry: 0, glancing: 0, block: 0, crit: 0, crushing: 0, hit: 0 };
    let left = 10000;
    rows.forEach(function (r) { const p = Math.min(left, Math.max(0, r[1])); out[r[0]] = p / 10000; left -= p; });
    out.hit = left / 10000;
    return out;
  }

  /* Creature::SelectLevel at a given level (default: the lowest of its Classic range): health and mana = the base of its unit
     class at that level x its multipliers, cut to whole numbers; damage = its template damage x DamageMultiplier; armor and
     attack time from the template. At a level outside its Classic range the emulator keeps template damage and armor. */
  function creature(key) { return own(CREATURES.creatures, key) ? CREATURES.creatures[key] : null; }
  function creatureAt(key, lvl) {
    const c = creature(key);
    if (!c) return null;
    const l = lvl === undefined ? c.minLevel : level(lvl), table = CREATURES.classLevel[String(c.unitClass)];
    if (!table || !table[l - 1]) throw new RangeError('No Classic creature base numbers for class ' + c.unitClass + ' at level ' + l);
    const base = table[l - 1], body = c.levels && c.levels[l]; /* VMaNGOS: its own row for every level of the creature */
    if (body) return { key: key, entry: c.entry, level: l, rank: c.rank, type: c.type, school: c.school, health: body.health, mana: body.mana,
      minDamage: body.minDamage, maxDamage: body.maxDamage, attackTime: c.attackTime / 1000, armor: body.armor, meleeAP: body.meleeAP, resist: Object.assign({}, c.resist || {}) };
    return {
      key: key, entry: c.entry, level: l, rank: c.rank, type: c.type, school: c.school,
      health: Math.max(1, Math.trunc(base[0] * c.healthMultiplier)), mana: Math.trunc(base[1] * c.powerMultiplier),
      minDamage: c.minMeleeDmg * c.damageMultiplier, maxDamage: c.maxMeleeDmg * c.damageMultiplier, attackTime: c.attackTime / 1000,
      armor: c.armor, resist: Object.assign({}, c.resist || {})
    };
  }

  /* The level of an enemy in the fight of a quest: the fight's level kept inside the Classic range of the creature (owner 2026-12-24: the quests
     by the database — a quest is often higher than its enemies). An enemy without a Classic creature stands at the fight's level. */
  function creatureLevel(key, lvl) { const c = creature(key); return c ? Math.max(c.minLevel, Math.min(c.maxLevel, level(lvl))) : level(lvl); }

  /* An enemy of the game at the level of its fight (STAT-01 E3, owner decision 2 to E3): health as the emulator (base of its unit
     class at the level x multiplier); outside its Classic level range damage and armor follow the base of the class from its
     nearest Classic level to the fight level (creature_template_classlevelstats: damage = (BaseDamage + BaseMeleeAttackPower / 14)
     x attack time, armor = BaseArmor) — the emulator keeps template numbers there. A key without a Classic creature gets the plain
     warrior-class creature of the level (DamageMultiplier 1, 2 s, max = 1.5 x min) until it is replaced by a real one (E3 step 2).
     perTurn — the average melee damage of one turn (TURN_SECONDS / attack time swings); meleeAP — the attack power that damage holds
     (template MeleeAttackPower, or BaseMeleeAttackPower of the class level where the damage comes from the class base): lowering the
     attack power by X lowers each swing by min(X, meleeAP) / 14 x attack time (Creature::UpdateDamagePhysical, attack power not below 0). */
  function classDamage(table, l, attackTime) { const r = table[l - 1]; return (r[4] + r[3] / 14) * attackTime; }
  function creatureInFight(key, lvl) {
    const l = level(lvl), c = creature(key);
    if (!c) {
      const t = CREATURES.classLevel['1'], r = t[l - 1], min = classDamage(t, l, 2);
      return { key: key, entry: null, level: l, rank: 'normal', health: r[0], minDamage: min, maxDamage: min * 1.5, attackTime: 2, armor: r[2],
        perTurn: min * 1.25 * TURN_SECONDS / 2, meleeAP: r[3], real: false };
    }
    const a = creatureAt(key, l), table = CREATURES.classLevel[String(c.unitClass)], near = Math.max(c.minLevel, Math.min(c.maxLevel, l));
    /* meleeFromClassBase: the template melee is a placeholder (scripts/data/classic-creatures.json says which and why) —
       the average hit is the class-level formula x DamageMultiplier at the fight level, the template min/max spread kept. */
    const dmg = c.meleeFromClassBase ? classDamage(table, l, a.attackTime) * c.damageMultiplier / ((a.minDamage + a.maxDamage) / 2)
      : near === l ? 1 : classDamage(table, l, a.attackTime) / classDamage(table, near, a.attackTime);
    const arm = near === l || !table[near - 1][2] ? 1 : table[l - 1][2] / table[near - 1][2];
    return Object.assign(a, { minDamage: a.minDamage * dmg, maxDamage: a.maxDamage * dmg, armor: Math.round(a.armor * arm),
      perTurn: (a.minDamage + a.maxDamage) / 2 * dmg * TURN_SECONDS / a.attackTime, meleeAP: a.meleeAP !== undefined ? a.meleeAP : c.meleeFromClassBase || near !== l ? table[l - 1][3] : c.meleeAttackPower, real: true });
  }

  /* Unit::CalculateSpellDamage (Unit.cpp): the amount of a creature's spell effect at the caster's level — the level clamped to the
     spell's BaseLevel..MaxLevel (MaxLevel 0: no cap), minus its SpellLevel, times RealPointsPerLevel (truncated, as the server's
     int cast), added to BasePoints; then 1 (DieSides 0 or 1) or 1..DieSides on top. e = { bp, die, perLevel }, levels =
     [BaseLevel, SpellLevel, MaxLevel] (src/generated/classic-creature-spells.json, scripts/build_creature_spells.py). */
  function creatureSpellPoints(e, levels, lvl) {
    let l = level(lvl);
    if (levels[2] > 0 && l > levels[2]) l = levels[2]; else if (l < levels[0]) l = levels[0];
    const bp = e.bp + Math.trunc((l - levels[1]) * e.perLevel);
    return e.die > 1 ? { min: bp + 1, max: bp + e.die } : { min: bp + 1, max: bp + 1 };
  }

  /* Pets (STAT-01 E7 step K2; PETS = src/generated/classic-pets.json): a warlock demon or the hunter pet at its owner's level.
     Pet::InitStatsForLevel (Pet.cpp): health, mana, armor and stats are the pet_levelstats row of the level; base weapon damage
     level - level/4 ... level + level/4 (integer division). StatSystem.cpp: Pet::UpdateArmor adds 2 x agility; Pet::UpdateMaxHealth
     and UpdateMaxPower add nothing without buffs (stamina and intellect above the row's own); Pet::UpdateAttackPowerAndDamage:
     attack power 2 x strength - 20, the imp (entry 416) strength - 10 (Unit::GetTotalAttackPowerValue: not below 0);
     Pet::UpdateDamagePhysical: a swing = weapon damage + attack power / 14 x attack time; a hunter pet's damage x1.25 happy
     (x1 content, x0.75 unhappy; warcraft.wiki.gg «Happiness»: all its damage — swings here, its spells in 090; demons have no happiness) — the game has no feeding, the hunter pet is always happy (owner 2026-12-16). summonLevel: the level
     of the class quest that gives the pet (quest_template; a hunter family: not below its tameable creature's level). mods: a hunter
     family's health, armor and damage percent of 1.12 (scripts/data/classic-pet-families.json, warcraft.wiki.gg). Pet crit and dodge: 5% as any creature
     (CREATURE_AVOIDANCE). perTurn: the average white damage of one turn (TURN_SECONDS / attack time swings), as an enemy's. */
  const PET_STATS = Object.freeze(['hp', 'mana', 'armor', 'str', 'agi', 'sta', 'int', 'spi']);
  const IMP_ENTRY = 416, HUNTER_PET_ENTRY = 1, HUNTER_PET_HAPPY = 1.25;
  /* Creature::RegeneratePower (Creature.cpp) every 4 s (Pet::RegenerateAll): mana spirit / 5 + 17 for a pet in combat (no
     five-second rule for creatures), focus 24; a hunter pet's focus is at most 100. */
  const PET_REGEN = Object.freeze({ seconds: 4, focus: 24, focusMax: 100 });
  function petSummonLevel(key) { return petData(key).level; }
  function petData(key) {
    if (!PETS) throw new Error('Classic pet data not loaded');
    if (!own(PETS.pets, key)) throw new Error('Unknown Classic pet: ' + key);
    return PETS.pets[key];
  }
  function pet(key, lvl) {
    const d = petData(key), l = heroLevel(lvl), r = d.levels[l - 1], s = {};
    PET_STATS.forEach(function (k, i) { s[k] = r[i]; });
    const ap = Math.max(0, d.entry === IMP_ENTRY ? s.str - 10 : 2 * s.str - 20), bonus = ap / 14 * d.attackTime, q = Math.floor(l / 4);
    const m = d.mods || { hp: 0, armor: 0, dmg: 0 }, happy = (d.entry === HUNTER_PET_ENTRY ? HUNTER_PET_HAPPY : 1) * (1 + m.dmg / 100);
    const min = (l - q + bonus) * happy, max = (l + q + bonus) * happy;
    return { key: key, entry: d.entry, creature: d.creature, level: l, summonLevel: d.level, health: Math.round(s.hp * (1 + m.hp / 100)), mana: s.mana,
      armor: Math.round((s.armor + armorFromAgility(s.agi)) * (1 + m.armor / 100)), mods: m,
      stats: { str: s.str, agi: s.agi, sta: s.sta, int: s['int'], spi: s.spi }, attackPower: ap, minDamage: min, maxDamage: max,
      attackTime: d.attackTime, school: d.school, perTurn: (min + max) / 2 * TURN_SECONDS / d.attackTime };
  }
  /* Mana a demon gets back in one turn, focus a hunter pet gets back in one turn. */
  function petManaPerTurn(spi) { return (spi / 5 + 17) * TURN_SECONDS / PET_REGEN.seconds; }
  function petFocusPerTurn() { return PET_REGEN.focus * TURN_SECONDS / PET_REGEN.seconds; }
  /* The rank of a pet spell the pet knows at this level: the highest rank whose level it has reached; below the first rank's
     level the pet does not have the spell (null), as in Classic. */
  function petSpellRank(skill, lvl) {
    if (!PETS) throw new Error('Classic pet data not loaded');
    const d = own(PETS.spells, skill) ? PETS.spells[skill] : null, l = heroLevel(lvl);
    if (!d) return null;
    let r = null;
    d.ranks.forEach(function (x) { if (x.level <= l) r = x; });
    return r;
  }

  return Object.freeze({
    MAX_LEVEL: MAX_LEVEL, TURN_SECONDS: TURN_SECONDS, ROUND_SECONDS: ROUND_SECONDS, TICK_SECONDS: TICK_SECONDS, CRIT_MULTIPLIER: CRIT_MULTIPLIER,
    NORMALIZED_SPEED: NORMALIZED_SPEED, UNARMED: UNARMED, FERAL_SPEED: FERAL_SPEED, OFF_HAND_DAMAGE: OFF_HAND_DAMAGE, CREATURE_AVOIDANCE: CREATURE_AVOIDANCE,
    baseStats: baseStats, healthFromStamina: healthFromStamina, manaFromIntellect: manaFromIntellect, health: health, baseHealth: baseHealth, shieldBlockValue: shieldBlockValue, mana: mana,
    meleeAttackPower: meleeAttackPower, rangedAttackPower: rangedAttackPower, weaponHit: weaponHit, feralHit: feralHit, swingsPerTurn: swingsPerTurn,
    meleeCrit: meleeCrit, dodge: dodge, spellCrit: spellCrit, armorFromAgility: armorFromAgility,
    spiritHealthPerTick: spiritHealthPerTick, spiritManaPerTick: spiritManaPerTick, spiritManaPerTurn: spiritManaPerTurn, spellRank: spellRank, rankAmount: rankAmount,
    armorReduction: armorReduction, meleeMissChance: meleeMissChance, spellHitChance: spellHitChance, meleeTable: meleeTable,
    creature: creature, creatureAt: creatureAt, creatureInFight: creatureInFight, creatureLevel: creatureLevel, creatureSpellPoints: creatureSpellPoints,
    PET_REGEN: PET_REGEN, HUNTER_PET_HAPPY: HUNTER_PET_HAPPY, pet: pet, petSummonLevel: petSummonLevel, petManaPerTurn: petManaPerTurn, petFocusPerTurn: petFocusPerTurn, petSpellRank: petSpellRank
  });
})
