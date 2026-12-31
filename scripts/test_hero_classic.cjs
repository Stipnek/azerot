'use strict';
// STAT-01 Э2а (docs/stat-01-design-2026-12-12.md, section 14): a hero's own combat numbers are Classic 1.12 — health, armor,
// physical crit and dodge from race, class, level and item stats; white swings of a turn and normalized ability blows from the
// weapon's numbers; the Classic attack table for misses (a melee miss shows as the enemy's dodge, decision 11). Expected values
// are computed here from the emulator rules written out (MaNGOS Zero, server b7fface), not read back from the engine.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const load = require('./lib_engine_load.cjs');
const B = load();
const C = B.classic;
let n = 0; const ok = (name, f) => { f(); n++; console.log('ok', name); };
const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-9, msg + ': ' + a + ' vs ' + b);
B.ENCOUNTERS.__hc = { name: 'hc', place: 'hc', type: 'solo', size: 1, level: 10, enemies: ['riverpawRunt'] };
const battle = (hero, level, seed) => (B.ENCOUNTERS.__hc.level = level || hero.level, B.createBattle({ encounter: '__hc', level: level || hero.level, main: hero.cls, seed: seed || 7, party: [hero] }));
const mace = { dmg: [8, 16], speed: 2.7, weaponType: 'mace', twoHand: false };   // Solid Metal Club (Wowhead 1158)
const dagger = { dmg: [3, 7], speed: 1.8, weaponType: 'dagger', twoHand: false };
const bow = { dmg: [6, 12], speed: 2.8, weaponType: 'bow', twoHand: false };
const staff = { dmg: [6, 9], speed: 2.8, weaponType: 'staff', twoHand: true };   // Militia Quarterstaff (Wowhead 1159)

ok('health, armor, crit and dodge: race and class stats of the level plus items (player_levelstats, StatSystem.cpp)', () => {
  const st = battle({ cls: 'warrior', spec: 'arms', level: 10, race: 'human', statBonuses: { stamina: 9, agility: 4, armorFlat: 50 } }), h = st.heroes[0];
  const b = C.baseStats('human', 'warrior', 10), sta = b.sta + 9, agi = b.agi + 4;
  assert.equal(h.maxHp, C.health('warrior', 10, sta)); assert.equal(h.hp, h.maxHp);
  assert.equal(h.maxHp, Math.trunc(STATS_ROW('warrior', 10)[0] + Math.min(sta, 20) + Math.max(0, sta - 20) * 10), 'health = class base + stamina (20 by 1, then by 10)');
  assert.equal(h.armorValue, 50 + 2 * agi, 'armor = items + 2 per agility'); assert.equal(h.armor, 0, 'no share from effects');
  near(h.crit, agi / (3.9 * 50 / 59 + 20 * 9 / 59) / 100, 'warrior melee crit from agility');
  near(h.dodgeBase, agi / (3.9 * 50 / 59 + 20 * 9 / 59) / 100, 'warrior dodge from agility');
  assert.equal(h.classic.ap, 10 * 3 + (b.str) * 2 - 20, 'warrior attack power 3 x level + 2 x strength - 20');
  near(B.armorShare(h), (0.1 * h.armorValue / (8.5 * 10 + 40)) / (1 + 0.1 * h.armorValue / (8.5 * 10 + 40)), 'armor share against the own level');
});

ok('race: a companion without one, or a race Classic lacks for the class, takes the first Alliance race that has it', () => {
  assert.equal(battle({ cls: 'priest', spec: 'holy', level: 12 }).heroes[0].classic.race, 'human');
  assert.equal(battle({ cls: 'druid', spec: 'bear', level: 12 }).heroes[0].classic.race, 'nelf');
  assert.equal(battle({ cls: 'hunter', spec: 'bm', level: 12, race: 'human' }).heroes[0].classic.race, 'dwarf');
  assert.equal(battle({ cls: 'mage', spec: 'fire', level: 12, race: 'gnome' }).heroes[0].classic.race, 'gnome');
  for (const cls of Object.keys(B.CLASSES)) for (const lv of [1, 30, 60]) assert.ok(battle({ cls, spec: B.CLASSES[cls].def, level: lv }, lv).heroes[0].maxHp > 0, cls + ' ' + lv);
});

/* rnd stubbed to 0 (weapon minimum) and to 1 (maximum) */
const hit = (h, opt, r) => B.classicHit({ rnd: () => r }, h, opt);
ok('white swings of a turn: weapon damage + AP/14 x speed, times the seconds of a turn / speed; ability: one blow at the normalized speed', () => {
  const h = battle({ cls: 'warrior', spec: 'arms', level: 10, race: 'human', weapons: { main: mace } }).heroes[0], ap = B.meleeAP(h); /* E4b: + Battle Shout from the fight's start */
  assert.equal(ap, h.classic.ap + B.battleShoutAp(h));
  assert.deepEqual(JSON.parse(JSON.stringify(h.classic.main)), { min: 8, max: 16, speed: 2.7, type: 'oneHand', kind: 'mace', skill: 5 });
  near(hit(h, { auto: true }, 0), (8 + ap / 14 * 2.7) * C.TURN_SECONDS / 2.7, 'auto at the minimum');
  near(hit(h, { auto: true }, 1), (16 + ap / 14 * 2.7) * C.TURN_SECONDS / 2.7, 'auto at the maximum');
  near(hit(h, {}, 0), 8 + ap / 14 * 2.4, 'ability: one-hand normalized 2.4');
  const t = battle({ cls: 'warrior', spec: 'arms', level: 10, race: 'human', weapons: { main: staff } }).heroes[0];
  near(hit(t, {}, 1), 9 + B.meleeAP(t) / 14 * 3.3, 'ability: two-hand normalized 3.3');
  const u = battle({ cls: 'warrior', spec: 'arms', level: 10, race: 'human' }).heroes[0];
  near(hit(u, { auto: true }, 0), (1 + B.meleeAP(u) / 14 * 2) * C.TURN_SECONDS / 2, 'no weapon: 1-2 every 2.0 s');
  near(hit(u, {}, 0), 1 + B.meleeAP(u) / 14 * 2.4, 'no weapon ability: 2.4');
});

ok('dual wield: the off hand swings at half damage; a white swing misses 19% more (24% at equal level)', () => {
  const h = battle({ cls: 'rogue', spec: 'combat', level: 20, race: 'human', weapons: { main: dagger, off: dagger } }).heroes[0], ap = h.classic.ap;
  const one = (3 + ap / 14 * 1.8) * C.TURN_SECONDS / 1.8;
  near(hit(h, { auto: true }, 0), one * 1.5, 'main + half off');
  near(hit(h, {}, 0), 3 + ap / 14 * 1.7, 'ability: main hand only, dagger 1.7');
  const e = { side: 'enemy', level: 20 };
  near(h.hitBonus, 0.05, 'Precision 5/5 of the combat line'); h.hitBonus = 0;
  near(B.missChance(h, e, 'phys', { auto: true }), 0.24, 'white swing'); near(B.missChance(h, e, 'phys', {}), 0.05, 'ability');
});

ok('hunter: shoots with the ranged weapon and ranged attack power (2 x level + 2 x agility - 10), normalized 2.8', () => {
  const h = battle({ cls: 'hunter', spec: 'bm', level: 20, race: 'dwarf', weapons: { main: dagger, ranged: bow } }).heroes[0];
  const agi = C.baseStats('dwarf', 'hunter', 20).agi, rap = 2 * 20 + 2 * agi - 10;
  assert.equal(h.classic.rap, rap); assert.equal(h.classic.shoots, true);
  /* Э7: Aspect of the Hawk is on the whole fight from 10 (rank 2, level 18: +35 ranged attack power, spell 14318) */
  const hawk = h.effects.find(f => f.kind === 'aspect'); assert.equal(hawk.rap, 35); const shot = rap + 35;
  near(hit(h, { auto: true }, 0), (6 + shot / 14 * 2.8) * C.TURN_SECONDS / 2.8, 'shots of a turn');
  near(hit(h, {}, 1), 12 + shot / 14 * 2.8, 'aimed blow');
});

ok('cat and bear: weapon damage replaced by level x 0.85-1.25 per second of the form speed (CalculateMinMaxDamage)', () => {
  const c = battle({ cls: 'druid', spec: 'cat', level: 30, race: 'nelf' }).heroes[0], ap = c.classic.ap;
  assert.equal(ap, c.classic.stats.str * 2 + c.classic.stats.agi - 20 + C.rankAmount(B.CLASSIC_SPELLS.catform.ranks[0].ap, 30) + 1.5 * 30, 'cat AP: strength, agility, the bonus of Cat Form and Predatory Strikes 3/3 of the companion line');
  near(hit(c, { auto: true }, 0), (30 * 0.85 + ap / 14) * C.TURN_SECONDS, 'cat: speed 1.0, a swing a second');
  near(hit(c, {}, 1), 30 * 1.25 * 2.4 + ap / 14 * 2.4, 'cat ability: normalized unarmed 2.4');
  const b = battle({ cls: 'druid', spec: 'bear', level: 30, race: 'nelf' }).heroes[0];
  near(hit(b, { auto: true }, 1), (30 * 1.25 * 2.5 + b.classic.ap / 14 * 2.5) * C.TURN_SECONDS / 2.5, 'bear: speed 2.5');
});

ok('attack table: melee 5% at equal level, 11% four levels up; spells 96% hit; talents lower the base miss', () => {
  const h = battle({ cls: 'paladin', spec: 'ret', level: 10, race: 'human' }).heroes[0];
  near(B.missChance(h, { side: 'enemy', level: 10 }, 'phys', {}), 0.05, 'equal');
  near(B.missChance(h, { side: 'enemy', level: 13 }, 'phys', {}), 0.09, '+3: skill gap 15 > 10: 5 - (-5 x 0.4 - 2)');
  near(B.missChance(h, { side: 'enemy', level: 14 }, 'phys', {}), 0.11, '+4: skill gap over 10');
  near(B.missChance(h, { side: 'enemy', level: 10 }, 'magic', { school: 'fire' }), 0.04, 'spell at equal level');
  near(B.missChance(h, { side: 'enemy', level: 13 }, 'magic', { school: 'fire' }), 0.17, 'spell +3');
  assert.equal(B.missChance(h, { side: 'enemy', level: 15 }, 'magic', { school: 'holy' }), 0, 'Holy is never resisted');
  h.hitBonus = 0.03; near(B.missChance(h, { side: 'enemy', level: 10 }, 'phys', {}), 0.02, 'Precision 3/3: 2% at equal level (decision 12)');
  near(B.missChance({ side: 'enemy', level: 10 }, h, 'phys', {}), 0.05, 'creature against a hero of its level');
});

ok('in a fight: a warrior\'s melee miss is the enemy\'s dodge (and opens Overpower), a hunter\'s miss stays a miss', () => {
  let dodge = 0, miss = 0, op = 0, shotMiss = 0, shotDodge = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const st = battle({ cls: 'warrior', spec: 'arms', level: 20, race: 'human', weapons: { main: staff } }, 20, seed), h = st.heroes[0];
    h.maxHp = h.hp = 1e6; st.enemies.forEach(e => { e.maxHp = e.hp = 1e7; });
    for (let g = 0; g < 50 / B.TURN_SEC && !st.over; g++) { const evs = B.step(st), opNow = evs.some(e => e.t === 'skill' && e.src === h.id && e.skill === 'overpower'); for (const e of evs) {
      if (e.t === 'dmg' && e.src === h.id && e.dodge) dodge++; if (e.t === 'dmg' && e.src === h.id && e.miss && !opNow) miss++; /* Overpower cannot be dodged: it misses */
      if (e.t === 'skill' && e.src === h.id && e.skill === 'overpower') op++;
    } }
    const sh = battle({ cls: 'hunter', spec: 'mm', level: 20, race: 'dwarf', weapons: { ranged: bow } }, 20, seed), u = sh.heroes[0];
    u.maxHp = u.hp = 1e6; sh.enemies.forEach(e => { e.maxHp = e.hp = 1e7; });
    for (let g = 0; g < 25 && !sh.over; g++) for (const e of B.step(sh)) if (e.t === 'dmg' && e.src === u.id && !e.dot) { if (e.miss) shotMiss++; if (e.dodge) shotDodge++; }
  }
  assert.ok(dodge > 10, 'warrior misses shown as dodges: ' + dodge); assert.equal(miss, 0, 'no plain miss for melee');
  assert.ok(op > 0, 'Overpower after a dodge: ' + op);
  assert.ok(shotMiss > 0, 'hunter misses: ' + shotMiss); assert.equal(shotDodge, 0, 'the enemy does not dodge a shot');
});

ok('removed game-only rules: no role multipliers on health, no level penalty on hero damage, no warrior-only dodge', () => {
  const src = load.source('src/scripts/script-05.txt');
  for (const gone of ['roleHp', 'heroDmgMod', 'lvlMiss', 'LVL_MISS', 'enemyDodge']) assert.ok(!src.includes(gone), gone + ' gone');
  const tank = battle({ cls: 'warrior', spec: 'prot', level: 30, race: 'human' }).heroes[0], dd = battle({ cls: 'warrior', spec: 'fury', level: 30, race: 'human' }).heroes[0];
  assert.equal(tank.maxHp, dd.maxHp, 'same health for every spec of a class');
});

function STATS_ROW(cls, lv) { return JSON.parse(fs.readFileSync(path.join(__dirname, '../src/generated/classic-stats.json'), 'utf8')).classLevel[cls][lv - 1]; }
console.log('Hero Classic numbers passed:', n, 'groups');
