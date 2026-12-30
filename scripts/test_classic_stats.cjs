'use strict';
// STAT-01 stage E1 (docs/stat-01-design-2026-12-12.md): Classic 1.12 data (scripts/build_classic_data.py from MaNGOS Zero) and
// the formulas in src/core/classic-stats.js. Expected numbers are copied from the emulator's database at commit 325948a
// (player_levelstats, player_classlevelstats, creature_template, creature_template_classlevelstats) and worked out by hand
// from its code at b7fface; a line cites its source.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const load = require('./lib_engine_load.cjs');

const root = path.resolve(__dirname, '..');
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');
const stats = JSON.parse(read('src/generated/classic-stats.json'));
const creatures = JSON.parse(read('src/generated/classic-creatures.json'));
const mapping = JSON.parse(read('scripts/data/classic-creatures.json'));
const C = vm.runInThisContext(read('src/core/classic-stats.js'), { filename: 'src/core/classic-stats.js' })(stats, creatures);
const near = (actual, expected, message, eps = 1e-6) => assert.ok(Math.abs(actual - expected) < eps, `${message}: ${actual} != ${expected}`);

// 1. Data: one line each (the form core_sources.py inlines), pinned source, full level tables.
for (const file of ['classic-stats.json', 'classic-creatures.json']) {
  const text = read('src/generated/' + file);
  assert.equal(text.trimEnd().includes('\n'), false, file + ' is one line');
  assert.match(JSON.parse(text).source.commit, /^325948a7/, file + ' names the pinned MaNGOS Zero commit');
}
assert.equal(Object.keys(stats.levelStats).length, 40, 'every race and class pair of Classic 1.12');
for (const race of ['human', 'dwarf', 'gnome', 'nelf']) assert.ok(Object.keys(stats.levelStats).some(k => k.startsWith(race + '.')), 'game race ' + race);
for (const [key, rows] of Object.entries(stats.levelStats)) assert.equal(rows.length, 60, key + ': levels 1-60');

// 2. Base stats (player_levelstats rows race,class,level,str,agi,sta,inte,spi).
assert.deepEqual(C.baseStats('human', 'warrior', 1), { str: 23, agi: 20, sta: 22, int: 20, spi: 21 }); // (1,1,1,23,20,22,20,21)
assert.deepEqual(C.baseStats('human', 'warrior', 10), { str: 33, agi: 26, sta: 31, int: 21, spi: 24 }); // (1,1,10,...)
assert.deepEqual(C.baseStats('human', 'warrior', 60), { str: 120, agi: 80, sta: 110, int: 30, spi: 47 }); // (1,1,60,...)
assert.deepEqual(C.baseStats('human', 'paladin', 60), { str: 105, agi: 65, sta: 100, int: 70, spi: 78 }); // (1,2,60,...)
assert.deepEqual(C.baseStats('human', 'priest', 60), { str: 35, agi: 40, sta: 50, int: 120, spi: 131 }); // (1,5,60,...)
assert.deepEqual(C.baseStats('dwarf', 'hunter', 60), { str: 57, agi: 121, sta: 93, int: 64, spi: 69 }); // (3,3,60,...)
assert.deepEqual(C.baseStats('nelf', 'druid', 60), { str: 62, agi: 65, sta: 69, int: 100, spi: 110 }); // (4,11,60,...)
assert.deepEqual(C.baseStats('gnome', 'mage', 1), { str: 15, agi: 23, sta: 19, int: 26, spi: 22 }); // (7,8,1,...)
assert.equal(C.baseStats('human', 'druid', 10), null, 'no human druid in Classic');
assert.throws(() => C.baseStats('human', 'warrior', 61), /1-60/);

// 3. Health and mana (player_classlevelstats class,level,basehp,basemana; StatSystem.cpp stamina and intellect bonus).
assert.equal(C.healthFromStamina(22), 40); // 20 + 2 x 10
assert.equal(C.manaFromIntellect(22), 50); // 20 + 2 x 15
assert.equal(C.health('warrior', 1, 22), 60); // (1,1,20,0): 20 + 40
assert.equal(C.health('warrior', 60, 110), 2609); // (1,60,1689,0): 1689 + 20 + 90 x 10
assert.equal(C.mana('warrior', 60, 30), 0, 'no base mana, no mana from intellect');
assert.equal(C.health('priest', 1, 20), 51); // (5,1,31,110)
assert.equal(C.mana('priest', 1, 22), 160); // 110 + 20 + 2 x 15
assert.equal(C.mana('priest', 60, 120), 2956); // (5,60,1387,1436): 1436 + 20 + 100 x 15
assert.equal(C.mana('paladin', 1, 20), 79); // (2,1,28,59)
assert.equal(C.mana('mage', 60, 120), 2793); // (8,60,1360,1273)

// 4. Attack power (Player::UpdateAttackPowerAndDamage) and weapon hits (CalculateMinMaxDamage, GetAPMultiplier).
assert.equal(C.meleeAttackPower('warrior', 60, 120, 80), 400); // 3 x 60 + 2 x 120 - 20
assert.equal(C.meleeAttackPower('paladin', 60, 105, 65), 370);
assert.equal(C.meleeAttackPower('hunter', 60, 57, 121), 278); // 2 x 60 + 57 + 121 - 20
assert.equal(C.meleeAttackPower('rogue', 10, 30, 40), 70);
assert.equal(C.meleeAttackPower('priest', 60, 35, 40), 25); // str - 10
assert.equal(C.meleeAttackPower('druid', 60, 62, 65), 104); // caster form: 2 x str - 20
assert.equal(C.meleeAttackPower('druid', 60, 62, 65, 'cat', 1.5), 259); // 60 x 1.5 + 124 + 65 - 20
assert.equal(C.rangedAttackPower('hunter', 60, 121), 352); // 2 x 60 + 2 x 121 - 10
assert.equal(C.rangedAttackPower('warrior', 60, 80), 130); // 60 + 80 - 10
assert.equal(C.rangedAttackPower('mage', 60, 30), 20);
const sword = { min: 2, max: 4, speed: 1.9, type: 'oneHand' }; // any one-hand weapon
near(C.weaponHit(sword, 140).min, 2 + 140 / 14 * 1.9, 'white hit uses the real speed');
near(C.weaponHit(sword, 140, true).max, 4 + 140 / 14 * 2.4, 'an instant attack uses the normalized one-hand speed 2.4');
near(C.weaponHit({ min: 50, max: 70, speed: 3.6, type: 'twoHand' }, 140, true).min, 50 + 33, 'two-hand normalized 3.3');
near(C.weaponHit({ min: 20, max: 30, speed: 1.8, type: 'dagger' }, 140, true).min, 37, 'dagger normalized 1.7');
assert.deepEqual(C.weaponHit(null, 0), { min: 1, max: 2 }, 'unarmed 1-2');
assert.throws(() => C.weaponHit({ min: 1, max: 2, speed: 2, type: 'spoon' }, 0, true), /Unknown weapon type/);

// 5. Crit, dodge, spell crit, armor, spirit (PlayerStats.cpp, StatSystem.cpp).
near(C.meleeCrit('warrior', 60, 80), 4, 'warrior 60: 20 agility per 1%');
near(C.meleeCrit('warrior', 1, 39), 10, 'warrior 1: 3.9 agility per 1%');
near(C.meleeCrit('hunter', 60, 106), 2, 'hunter 60: 53 agility per 1%');
near(C.dodge('rogue', 60, 29), 2, 'rogue 60: 14.5 agility per 1% dodge');
near(C.dodge('warrior', 1, 3.9), 1, 'warrior 1: 3.9 agility per 1% dodge');
near(C.spellCrit('priest', 60, 120), 2.97 + 120 / (10.03 + 0.82 * 60), 'priest spell crit');
near(C.spellCrit('mage', 60, 120), 3.7 + 120 / (14.77 + 0.65 * 60), 'mage spell crit');
assert.equal(C.armorFromAgility(80), 160);
assert.equal(C.spiritManaPerTick('priest', 131), 131 / 4 + 12.5);
assert.equal(C.spiritManaPerTick('paladin', 78), 78 / 5 + 15);
assert.equal(C.spiritManaPerTick('warrior', 47), 0, 'warriors have no mana');
assert.equal(C.spiritManaPerTurn('priest', 50), (50 / 4 + 12.5) * C.TURN_SECONDS / 2, 'a turn is its share of the 2-second tick');
assert.deepEqual({ ...C.CRIT_MULTIPLIER }, { physical: 2, spell: 1.5 });

// 6. Armor and hit (UnitDamage.cpp, UnitCombat.cpp).
near(C.armorReduction(3000, 60), 3000 / (3000 + 85 * 60 + 400), 'armor / (armor + 85 x level + 400)');
assert.equal(C.armorReduction(1e9, 1), 0.75, 'armor removes at most 75%');
assert.equal(C.armorReduction(-50, 10), 0);
assert.deepEqual([0, 1, 2, 3, 4].map(d => C.meleeMissChance(20, 20 + d)), [5, 5.5, 6, 9, 11], 'melee miss against a creature 0..+4 levels');
assert.equal(C.meleeMissChance(20, 20, { dualWield: true }), 24, 'dual wield white swings +19');
assert.equal(C.meleeMissChance(20, 20, { hitBonus: 3 }), 2, 'Precision 3/3 lowers the base 5%');
assert.equal(C.meleeMissChance(25, 20), 2.5, 'lower target: -0.1 per skill point');
assert.equal(C.meleeMissChance(20, 22, { victimIsPlayer: true }), 5.4, 'against a player: 0.04 per skill point');
assert.deepEqual([0, 1, 2, 3, 4, 5].map(d => C.spellHitChance(30, 30 + d)), [96, 95, 94, 83, 72, 61], 'spell hit 0..+5 levels');
assert.equal(C.spellHitChance(30, 33, { victimIsPlayer: true }), 87, 'against a player -7 per level from +3');
assert.equal(C.spellHitChance(30, 20), 99, 'at most 99');
assert.equal(C.spellHitChance(30, 60, { school: 'holy' }), 100, 'holy is never resisted in 1.12');

// 7. Attack table: one roll, outcomes add up to 1.
const sum = t => Object.values(t).reduce((a, b) => a + b, 0);
const even = C.meleeTable({ level: 20, isPlayer: true, crit: 5 }, { level: 20, isPlayer: false, dodge: 5, parry: 5, block: 5 });
near(sum(even), 1, 'outcomes add up to 1');
assert.deepEqual({ ...even, hit: Math.round(even.hit * 1e4) / 1e4 }, { miss: 0.05, dodge: 0.05, parry: 0.05, glancing: 0, block: 0.05, crit: 0.05, crushing: 0, hit: 0.75 });
const boss = C.meleeTable({ level: 60, isPlayer: true, crit: 5 }, { level: 63, isPlayer: false, dodge: 5, parry: 5, block: 0 });
assert.equal(boss.miss, 0.09); // MeleeMissChanceCalc +3 levels
assert.equal(boss.dodge, 0.056); // 5% - 4 x (300 - 315) hundredths
assert.equal(boss.glancing, 0.4); // (10 + 2 x 15)%, at most 40%
near(boss.crit, 0.044, 'crit 5% - 15 x 0.04%');
near(sum(boss), 1, 'boss table adds up to 1');
const special = C.meleeTable({ level: 60, isPlayer: true, crit: 5 }, { level: 63, isPlayer: false, dodge: 5 }, { special: true });
assert.equal(special.glancing, 0, 'abilities never glance');
const ogre = C.meleeTable({ level: 24, isPlayer: false }, { level: 20, isPlayer: true, dodge: 5, parry: 0, block: 0 });
near(ogre.miss, 0.042, 'creature 4 levels above a hero: 5% - 20 x 0.04%');
near(ogre.dodge, 0.042, 'dodge 5% - 4 x 20 hundredths');
near(ogre.crit, 0.058, 'creature crit 5% + 20 x 0.04%');
assert.equal(ogre.crushing, 0.25, 'crushing from a 15-point skill gap: 2 x 20 - 15 = 25%');
near(sum(ogre), 1, 'creature table adds up to 1');
assert.equal(C.meleeTable({ level: 22, isPlayer: false }, { level: 20, isPlayer: true }).crushing, 0, 'no crushing below a 15-point gap');
assert.equal(C.meleeTable({ level: 23, isPlayer: false }, { level: 20, isPlayer: true }).crushing, 0.15, '3 levels above: 2 x 15 - 15 = 15%');

// 8. Creatures (CreatureLevel.cpp SelectLevel: class-level base x multiplier, cut to a whole number; template damage and armor).
const hogger = C.creatureAt('hogger');
assert.equal(hogger.level, 11);
assert.equal(hogger.health, 666); // VMaNGOS 1.12: (11,1,222,...) x 3
assert.deepEqual([hogger.minDamage, hogger.maxDamage, hogger.attackTime, hogger.armor, hogger.rank, hogger.type], [25.14, 33.33, 2, 518, 'elite', 'humanoid']); // 17.199 x 1.7 -+ 14%
const rhahk = C.creatureAt('rhahkzor');
assert.equal(rhahk.health, 4490); // VMaNGOS 1.12: (19,1,449,...) x 10
assert.equal(rhahk.minDamage, 119.68, 'damage of the VMaNGOS snapshot (vmangos-creature-body.json)');
assert.equal(rhahk.attackTime, 3.5);
assert.equal(C.creatureAt('wt_bluegill', 21).health, Math.trunc(creatures.classLevel['1'][20][0] * creatures.creatures.wt_bluegill.healthMultiplier));
assert.equal(C.creatureAt('al_warmonger', 40).health, 1524 * 3); // VMaNGOS 1.12: (40,1,1524,...) x 3
assert.equal(C.creatureAt('noSuchEnemy'), null);
assert.deepEqual(creatures.classLevel['1'][59], [3052, 0, 3750, 252, 33.6577]); // (60,1,3052,0,33.6577,252,26,3750)
assert.deepEqual(creatures.classLevel['8'][29], [737, 2175, 984, 44, 11.9607]); // (30,8,737,2175,11.9607,44,16,984)

// 9. Mapping: every enemy of the game is either a Classic creature or listed as unmapped with its reason (scripts/data/classic-creatures.json);
//    a mapped creature's Classic level range covers every level the enemy is fought at, within levelTolerance (one rule for all).
const B = load();
const enemies = Object.keys(B.ENEMIES).filter(k => !B.enemyKind.isTrainingTarget(B.ENEMIES[k]));
assert.deepEqual(Object.keys(creatures.creatures).sort(), Object.keys({ ...mapping.creatures, ...mapping.called }).sort(), 'generated creatures = mapped enemies (rerun scripts/build_classic_data.py)');
const rares = require('../src/generated/rare-enemies.json').creatures; // the rare enemies of the maps have their own list and generator (scripts/build_rare_enemies.py)
const listed = new Set([...Object.keys(mapping.creatures), ...Object.keys(mapping.unmapped), ...Object.keys(rares)]);
assert.deepEqual(enemies.filter(k => !listed.has(k)), [], 'new enemies need a line in scripts/data/classic-creatures.json (creatures or unmapped)');
assert.deepEqual([...listed].filter(k => !B.ENEMIES[k]), [], 'no lines for enemies the game no longer has');
const fought = {};
for (const fight of Object.values(B.ENCOUNTERS)) for (const e of fight.enemies || []) { const k = typeof e === 'string' ? e : e && e.key; if (k) (fought[k] = fought[k] || new Set()).add(B.foeLevel(fight, k)); }
const tol = mapping.levelTolerance, far = [];
for (const [key, c] of Object.entries(creatures.creatures)) {
  for (const l of fought[key] || []) if (l < c.minLevel - tol || l > c.maxLevel + tol) far.push(`${key} fought at ${l}, ${c.name} is ${c.minLevel}-${c.maxLevel}`);
  assert.ok(c.nameRu || c.basis !== 'name', key + ': a name match has a Russian name');
}
assert.deepEqual(far, [], 'mapped creatures fought far from their Classic levels (move them to unmapped)');
for (const reason of Object.values(mapping.unmapped)) assert.ok(typeof reason === 'string' && reason.length > 10, 'an unmapped enemy states why');

// 10. Since stage E2 the engine carries the module and its data (core_sources.py), the same as the standalone module.
assert.match(read('scripts/core_sources.py'), /'CLASSIC_STATS': 'classic-stats\.json'/);
assert.ok(load.source().includes(read('src/core/classic-stats.js').trim()), 'engine includes the actual Classic module source');
assert.deepEqual(JSON.parse(JSON.stringify(B.classic.baseStats('dwarf', 'hunter', 60))), C.baseStats('dwarf', 'hunter', 60));
assert.equal(B.classic.creatureAt('hogger').health, 666);
// Э3: enemy in a fight — Classic creature numbers; outside its Classic level range damage and armor follow the class base (decision 2).
{
  const h = C.creatureInFight('hogger', 11), raw = C.creatureAt('hogger', 11);
  assert.equal(h.health, raw.health); assert.equal(h.real, true);
  assert.ok(Math.abs(h.perTurn - (raw.minDamage + raw.maxDamage) / 2 * C.TURN_SECONDS / raw.attackTime) < 1e-6, 'damage per turn = average hit × seconds of the turn / attack time');
  const u = C.creatureInFight('trainingDummy', 30), base = creatures.classLevel['1'][29];
  assert.equal(u.real, false); assert.equal(u.health, base[0]); assert.equal(u.armor, base[2]);
  assert.ok(Math.abs(u.minDamage - (base[4] + base[3] / 14) * 2) < 1e-6, 'class base damage: (BaseDamage + AP/14) × attack time');
  assert.ok(C.creatureInFight('hogger', 30).perTurn > h.perTurn * 2, 'Hogger pulled up to 30 hits like a level-30 creature');
}
// Elites, group enemies and what they summon stand on VMaNGOS (creature_template x creature_classlevelstats; docs/evidence/elite-damage-2026-12-26).
{
  const vm = k => { const c = C.creatureAt(k); return [c.level, c.health, c.minDamage, c.maxDamage, c.attackTime, c.armor]; };
  const plain = Object.entries(creatures.creatures).filter(([, c]) => c.rank !== 'normal' && !c.levels).map(([k]) => k);
  assert.deepEqual(plain, [], 'every elite has body: vmangos');
  assert.deepEqual(vm('eliza'), [31, 2310, 55.64, 73.76, 2, 583], 'Eliza: no placeholder melee');
  assert.deepEqual(vm('lm_brute'), [19, 1347, 102.29, 135.59, 3, 789], "Mo'grosh Brute");
  // SPELL_EFFECT_SUMMON_PET: the pet has its master's level (SpellEffects.cpp EffectSummonPet), not its own 47 and 40.
  assert.deepEqual(vm('wt_balgarasVoid').slice(0, 2), [C.creatureAt('wt_balgaras').level, 930], "Balgaras's voidwalker");
  assert.deepEqual(vm('morganthSuccubus').slice(0, 2), [C.creatureAt('morganth').level, 483], "Morganth's succubus");
}
console.log(`Classic stats: ${Object.keys(stats.levelStats).length} race/class tables, ${Object.keys(creatures.creatures).length} creatures mapped, ${Object.keys(mapping.unmapped).length} unmapped; formulas match MaNGOS Zero.`);
