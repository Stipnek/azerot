'use strict';
// STAT-01 Э2а step 3 (owner 2026-12-12): a companion wears no items and fights as if in a full set of its own quality and level,
// made of real Classic items (scripts/build_classic_data.py from MaNGOS Zero item_template; the items: docs/evidence/classic-outfits.md).
// Base: the best green items of the level; each quality = the base times its measured ratio (owner 2026-12-12: «просто характеристики
// такие», legendary «максимум чуть сильнее, чем игрок»). Item choice is checked by build_classic_data.py --check (same bytes).
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const load = require('./lib_engine_load.cjs');
const B = load();
const O = B.CLASSIC_OUTFITS, C = B.classic;
let n = 0; const ok = (name, f) => { f(); n++; console.log('ok', name); };
const plain = x => JSON.parse(JSON.stringify(x));
const dps = w => (w.dmg[0] + w.dmg[1]) / 2 / w.speed;
/* The green set as things of the hero: its spell power is a bonus of the things. */
const greens = (cls, spec, l) => { const o = B.companionOutfit(cls, spec, l, 1); return Object.assign({}, o.bonuses, o.power ? { spellDamage: { all: o.power.dmg }, healing: o.power.heal } : {}); };
const stats = (o) => o.bonuses.strength + o.bonuses.agility + o.bonuses.stamina + o.bonuses.intellect + o.bonuses.spirit;
B.ENCOUNTERS.__co = { name: 'co', place: 'co', type: 'solo', size: 1, level: 30, enemies: ['riverpawRunt'] };

ok('data: five rarities (grey, green, blue, epic, legendary -> item quality 0, 2, 3, 4, 5), 60 levels, the stat profile of every class and spec', () => {
  assert.deepEqual(plain(O.rarityQuality), [0, 2, 3, 4, 5]);
  for (const cls of Object.keys(B.CLASSES)) for (const spec of Object.keys(B.CLASSES[cls].specs)) {
    const key = cls + '.' + B.primaryKey(cls, spec);
    assert.ok(O.armor[key], 'profile ' + key); assert.equal(O.armor[key].length, 5); O.armor[key].forEach(q => assert.equal(q.length, 60));
  }
  assert.deepEqual(plain(O.shieldClasses), ['warrior', 'paladin']);
  assert.deepEqual(plain(O.dualWield), { rogue: 10, warrior: 20, hunter: 20 }, 'read from script-06/020 CLASSIC_DUAL_WIELD');
});

ok('every class and spec has a weapon at every level and rarity; the weapon fits the spec', () => {
  for (const cls of Object.keys(B.CLASSES)) for (const spec of Object.keys(B.CLASSES[cls].specs)) for (let q = 0; q < 5; q++) for (let l = 1; l <= 60; l++) {
    const o = B.companionOutfit(cls, spec, l, q), w = o.weapons, where = cls + ' ' + spec + ' q' + q + ' L' + l;
    assert.ok(w.main && w.main.speed > 0 && w.main.dmg[1] >= w.main.dmg[0], where + ' main');
    if (cls === 'hunter') assert.ok(w.ranged, where + ' ranged'); else if (['mage', 'priest', 'warlock'].includes(cls)) assert.ok(w.ranged === null || w.ranged.weaponType === 'wand', where + ' wand'); else assert.equal(w.ranged, null, where);
    if ((cls === 'warrior' && spec === 'prot') || (cls === 'paladin' && (spec === 'prot' || spec === 'holy'))) assert.equal(w.main.twoHand, false, where + ' one hand and shield');
    if (cls === 'rogue') assert.equal(w.main.twoHand, false, where);
    if (cls === 'rogue' && l >= 10) assert.ok(w.off, where + ' dual wield from 10'); else if (cls === 'rogue') assert.equal(w.off, null, where);
    if (cls === 'warrior' && spec === 'fury') assert.equal(!!w.off, l >= 20, where + ' dual wield from 20');
    if (['mage', 'priest', 'warlock', 'druid'].includes(cls)) assert.equal(w.main.weaponType === 'staff' || w.main.weaponType === 'mace', true, where + ' ' + w.main.weaponType);
  }
});

ok('every quality is the green set times its ratio at every level: blue > green, epic > blue, legendary only a little over epic', () => {
  const r = O.ratio;
  for (const k of ['armor', 'stats', 'dps']) {
    assert.equal(r.uncommon[k], 1); assert.ok(r.poor[k] < 1, 'grey ' + k); assert.ok(r.rare[k] > 1 && r.epic[k] > r.rare[k] && r.legendary[k] > r.epic[k], k);
    assert.ok(r.legendary[k] / r.epic[k] <= 1.1, 'owner: legendary at most a little stronger than a player in full epic: ' + k + ' ' + r.legendary[k] / r.epic[k]);
  }
  for (const cls of Object.keys(B.CLASSES)) for (const spec of Object.keys(B.CLASSES[cls].specs)) for (const l of [5, 10, 20, 40, 60]) {
    const o = [0, 1, 2, 3, 4].map(q => B.companionOutfit(cls, spec, l, q)), where = cls + ' ' + spec + ' L' + l;
    for (let q = 2; q < 5; q++) {
      assert.ok(dps(o[q].weapons.main) > dps(o[q - 1].weapons.main), where + ' weapon q' + q);
      assert.ok(o[q].bonuses.armorFlat >= o[q - 1].bonuses.armorFlat && stats(o[q]) >= stats(o[q - 1]), where + ' set q' + q);
    }
    assert.ok(dps(o[1].weapons.main) > dps(o[0].weapons.main) && stats(o[0]) === 0, where + ' grey: weaker weapon, no stats');
  }
  const g = B.companionOutfit('warrior', 'arms', 10, 1), b = B.companionOutfit('warrior', 'arms', 10, 2);
  assert.ok(stats(b) > stats(g), 'blue is stronger than green even at 10, where Classic has no blue set');
});

ok('in a fight: a companion (party arg outfit) has the set; the main hero keeps its own items; no outfit = no items', () => {
  const st = B.createBattle({ encounter: '__co', level: 30, main: 'warrior', seed: 3, party: [
    { cls: 'warrior', spec: 'arms', level: 30, race: 'human', main: true, statBonuses: { strength: 40, stamina: 40 } },
    { cls: 'warrior', spec: 'arms', level: 30, race: 'human', outfit: 2 },
    { cls: 'warrior', spec: 'arms', level: 30, race: 'human' }] });
  const [me, mate, bare] = st.heroes, o = B.companionOutfit('warrior', 'arms', 30, 2, 1, B.gearRatio('warrior', 'arms', 30, { strength: 40, stamina: 40 })), base = C.baseStats('human', 'warrior', 30);
  assert.equal(me.maxHp, C.health('warrior', 30, base.sta + 40)); assert.equal(me.classic.main, null, 'main hero: own (no) weapon');
  assert.equal(mate.maxHp, C.health('warrior', 30, base.sta + o.bonuses.stamina), 'companion: stamina of the set');
  assert.equal(mate.armorValue, o.bonuses.armorFlat + 2 * (base.agi + o.bonuses.agility), 'companion: armor of the set');
  assert.equal(mate.classic.main.min, o.weapons.main.dmg[0]); assert.equal(mate.classic.main.type, 'twoHand');
  assert.ok(mate.maxHp > bare.maxHp && bare.classic.main === null, 'no outfit: naked');
});

ok('spell power of a caster set (owner 2026-12-13): casters only, higher rarity never weaker, healers wear healing; it raises the spell and the tavern bonus is gone', () => {
  const D = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src/generated/classic-outfits.json'), 'utf8')).spellPower;
  assert.equal(B.companionOutfit('warrior', 'arms', 60, 3).power, null, 'warrior: no spell power');
  assert.equal(B.companionOutfit('paladin', 'ret', 60, 3).power, null, 'Retribution: strength set');
  const mage = B.companionOutfit('mage', 'fire', 60, 3).power, priest = B.companionOutfit('priest', 'holy', 60, 3).power;
  assert.deepEqual([mage.dmg, mage.heal], [D.dmg[3][59], D.dmg[3][59]]);
  assert.deepEqual([priest.dmg, priest.heal], [D.healDmg[3][59], D.heal[3][59]]);
  for (const key of ['dmg', 'heal']) for (let l = 1; l <= 60; l++) for (let q = 1; q < 5; q++) assert.ok(D[key][q][l - 1] >= D[key][q - 1][l - 1], key + ' rarity order at ' + l);
  assert.ok(D.dmg[3][59] > 300 && D.dmg[3][59] < 700, 'epic set at 60 in Classic raid range: ' + D.dmg[3][59]);
  const st = B.createBattle({ encounter: '__co', level: 60, main: 'mage', seed: 3, party: [
    { cls: 'mage', spec: 'fire', level: 60, race: 'human', main: true, statBonuses: B.companionOutfit('mage', 'fire', 60, 4).bonuses },
    { cls: 'mage', spec: 'fire', level: 60, race: 'human', outfit: 3, rb: 0.5 },
    { cls: 'mage', spec: 'fire', level: 60, race: 'human', outfit: 0, rb: 0.5 }] });
  const [me, mate, grey] = st.heroes, bare = B.spellParts('mage', 'fireball', 60), dressed = B.spellParts('mage', 'fireball', 60, B.companionOutfit('mage', 'fire', 60, 3, 1, B.gearRatio('mage', 'fire', 60, B.companionOutfit('mage', 'fire', 60, 4).bonuses)).power);
  assert.ok(Math.abs(mate.spellBook.fireball.d.ref - dressed.d.ref) < 1e-9 && dressed.d.ref > bare.d.ref, 'set power in the fireball rank');
  assert.ok(Math.abs(mate.atk / mate.atkBase - 1) < 1e-9 && Math.abs(grey.atk / grey.atkBase - 1) < 1e-9, 'no tavern bonus over the set');
  assert.ok(Math.abs(me.spellBook.fireball.d.ref - bare.d.ref) < 1e-9, 'the main hero: no set');
});

ok('a companion is dressed like the main hero; rarity and stars add per cent on top (owner 2026-12-30): every star +1%, the legendary too (2027-01-01)', () => {
  const pc = [0, 1, 2, 3, 4].map(q => [1, 2, 3, 4, 5].map(k => Math.round(B.companionBonus(q, k) * 100)));
  assert.deepEqual(pc, [[1, 2, 3, 4, 5], [6, 7, 8, 9, 10], [11, 12, 13, 14, 15], [16, 17, 18, 19, 20], [21, 22, 23, 24, 25]]);
  assert.equal(B.companionBonus(1), 0.06, 'a record without stars has one');
  const score = b => 2 * b.intellect + b.spirit + b.stamina, set = q => score(B.companionOutfit('mage', 'fire', 60, q).bonuses), S = q => O.ratio[['poor', 'uncommon', 'rare', 'epic', 'legendary'][q]].stats;
  for (const [ratio, name] of [[1, 'greens'], [S(2), 'blue'], [S(3), 'epics']]) for (let q = 0; q < 5; q++) for (const k of [1, 5]) {
    const o = B.companionOutfit('mage', 'fire', 60, q, k, ratio), want = set(1) * ratio * (1 + B.companionBonus(q, k));
    assert.ok(Math.abs(score(o.bonuses) / want - 1) < 0.02, `hero in ${name}, rarity ${q}, ${k} stars: ${score(o.bonuses)} of ${want}`);
  }
  for (const cls of Object.keys(B.CLASSES)) for (const spec of Object.keys(B.CLASSES[cls].specs)) for (const l of [10, 30, 60]) for (const ratio of [0, 0.7, 1, 1.79]) { let was = null;
    for (let q = 0; q < 5; q++) for (let k = 1; k <= 5; k++) { const o = B.companionOutfit(cls, spec, l, q, k, ratio), at = `${cls} ${spec} L${l} x${ratio} q${q} k${k}`;
      if (was) { assert.ok(dps(o.weapons.main) > dps(was.weapons.main), at + ' weapon'); assert.ok(o.bonuses.armorFlat >= was.bonuses.armorFlat && stats(o) >= stats(was), at + ' stats'); if (o.power) assert.ok(o.power.dmg >= was.power.dmg, at + ' power'); }
      was = o; } }
  const naked = B.companionOutfit('mage', 'fire', 60, 0, 1, 0);
  assert.ok(Math.abs(score(naked.bonuses) / set(1) - 0.303) < 0.01, 'a naked hero has the floor, 0.3 of a green set');
  const st = B.createBattle({ encounter: '__co', level: 60, main: 'mage', seed: 3, party: [
    { cls: 'mage', spec: 'fire', level: 60, race: 'human', main: true, statBonuses: greens('mage', 'fire', 60) },
    { cls: 'mage', spec: 'fire', level: 60, race: 'human', outfit: 4, stars: 5 }] });
  const legend = B.companionOutfit('mage', 'fire', 60, 4, 5, 1);
  /* Э7 mage 1.12: Arcane Intellect of the party's mage adds its Classic rank to everyone's Intellect (31 at 60, spell 10157). */
  const ai = st.heroes[1].effects.find(e => e.kind === 'arcint');
  assert.equal(ai && ai.amt, 31, 'Arcane Intellect rank 5');
  assert.equal(st.heroes[1].classic.stats.int, C.baseStats('human', 'mage', 60).int + legend.bonuses.intellect + ai.amt, 'in a fight: the set of the hero +25%');
});

ok('a companion is never dressed better than the hero (owner 2026-12-31): everything his things give against the full green set of the level, an empty slot is nothing', () => {
  for (const cls of Object.keys(B.CLASSES)) for (const spec of Object.keys(B.CLASSES[cls].specs)) for (const l of [5, 10, 19, 30, 45, 60]) assert.ok(Math.abs(B.gearRatio(cls, spec, l, greens(cls, spec, l)) - 1) < 1e-9, cls + ' ' + spec + ' L' + l);
  const r = b => B.gearRatio('warrior', 'arms', 30, b), full = stats(B.companionOutfit('warrior', 'arms', 30, 1)), near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + ' ' + b);
  assert.equal(r(undefined), 0); assert.equal(r({ armorFlat: 900, block: 9 }), 0, 'white things have no stats');
  near(r({ strength: 20, intellect: 10 }), 30 / full); near(r({ attackPower: 20, rangedAttackPower: 20 }), 10 / full); near(r({ healing: 20 }), 9 / full); near(r({ spellDamage: { fire: 10 } }), 7 / full); near(r({ spellDamage: { all: 10 }, healing: 10 }), 7 / full);
  /* The prices are those of Classic itself: one thing rolls either +N to a stat or +M to a power (the lists of random properties, 1.12). */
  const D = require('../src/generated/world-loot.json'), seen = { attackPower: [], healing: [], spellDamage: [] }, mean = a => a.reduce((x, y) => x + y, 0) / a.length, FIVE = ['strength', 'agility', 'stamina', 'intellect', 'spirit'];
  for (const list of Object.values(D.lists)) {
    const got = { stat: [], attackPower: [], healing: [], spellDamage: [] };
    for (const [e] of list) { const s = D.suffixes[e], keys = Object.keys(s).filter(k => k !== 'name' && k !== 'effects'), b = s.bonus || {}, bk = Object.keys(b); if (keys.length !== 1) continue;
      if (FIVE.includes(keys[0])) got.stat.push(s[keys[0]]); else if (keys[0] === 'bonus' && b.attackPower) got.attackPower.push(b.attackPower); else if (bk.length === 1 && b.healing) got.healing.push(b.healing); else if (bk.length === 1 && b.spellDamage && Object.keys(b.spellDamage).length === 1) got.spellDamage.push(Object.values(b.spellDamage)[0]); }
    if (got.stat.length) for (const k of Object.keys(seen)) if (got[k].length) seen[k].push(mean(got.stat) / mean(got[k]));
  }
  for (const [k, want] of [['attackPower', .5], ['healing', .45], ['spellDamage', .7]]) { const a = seen[k].sort((x, y) => x - y); assert.ok(a.length > 100 && Math.abs(a[a.length >> 1] - want) < .02, k + ' ' + a[a.length >> 1]); }
  /* What quests and vendors give: the companions of the fight have the share of the hero and the per cent of the table, the floor for a badly dressed one. */
  const G = require('./lib_reference_gear.cjs')(B), P = require('./lib_sim_party.cjs')(B);
  for (const [cls, spec, l] of [['warrior', 'prot', 19], ['mage', 'fire', 29], ['priest', 'holy', 33], ['rogue', 'combat', 38]]) for (const rar of [0, 1, 3]) {
    const own = G.bonuses(cls, spec, l), share = Math.max(.3, B.gearRatio(cls, spec, l, own)), mates = P.party(cls, spec, l, 5, G, rar), st = B.createBattle({ encounter: '__co', level: l, main: cls, seed: 3, party: mates });
    assert.ok(share < .8, 'things of quests are not a green set ' + share);
    st.heroes.slice(1, 5).filter(h => !h.pet).forEach(h => { const o = B.companionOutfit(h.cls, h.spec, l, rar, 1, share), want = stats(B.companionOutfit(h.cls, h.spec, l, 1)) * share * (1 + B.companionBonus(rar, 1)); assert.ok(Math.abs(stats(o) - want) <= 3, `${cls} ${l}, ${h.cls} of rarity ${rar}: ${stats(o)} of ${want}`); assert.equal(h.maxHp, C.health(h.cls, l, C.baseStats(h.race, h.cls, l).sta + o.bonuses.stamina + (h.effects.filter(e => e.kind === 'fort').reduce((a, e) => a + (e.amt || 0), 0))), h.cls); });
  }
  const mate = statBonuses => B.createBattle({ encounter: '__co', level: 30, main: 'druid', seed: 3, party: [
    { cls: 'druid', spec: 'resto', level: 30, race: 'nelf', main: true, statBonuses }, { cls: 'warrior', spec: 'prot', level: 30, race: 'human', outfit: 1 }] }).heroes[1];
  const own = mate(greens('druid', 'resto', 30)), bear = mate(B.companionOutfit('druid', 'bear', 30, 1).bonuses);
  assert.ok(bear.maxHp / own.maxHp > .9, `a healer in the leather of a bear does not undress the party: ${bear.maxHp} of ${own.maxHp}`);
});

ok('a set is never worse than half way from grey to green in armor and weapons, and a legendary beyond the best set grows by its share', () => {
  for (const cls of Object.keys(B.CLASSES)) for (const spec of Object.keys(B.CLASSES[cls].specs)) for (const l of [5, 10, 19, 30, 45, 60]) {
    const grey = B.companionOutfit(cls, spec, l, 0), o = B.companionOutfit(cls, spec, l, 0, 1, 0), where = cls + ' ' + spec + ' L' + l;
    assert.ok(o.bonuses.armorFlat >= grey.bonuses.armorFlat, where + ' armor'); assert.ok(!grey.bonuses.block || o.bonuses.block >= grey.bonuses.block && o.bonuses.shield === 1, where + ' block');
    for (const hand of ['main', 'off', 'ranged']) { assert.equal(!!o.weapons[hand], !!B.companionOutfit(cls, spec, l, 1).weapons[hand], where + ' ' + hand); if (grey.weapons[hand] && o.weapons[hand]) assert.ok(dps(o.weapons[hand]) >= dps(grey.weapons[hand]) - 1e-9, where + ' ' + hand); }
  }
  const top = B.companionOutfit('warrior', 'arms', 60, 4), big = B.companionOutfit('warrior', 'arms', 60, 4, 5, O.ratio.epic.stats), grow = O.ratio.epic.stats * 1.25 / O.ratio.legendary.stats;
  assert.ok(Math.abs(big.bonuses.strength / top.bonuses.strength - grow) < 0.01); const w = dps(big.weapons.main) / dps(top.weapons.main); assert.ok(w > 1.1 && w < grow, 'weapon ' + w);
});

ok('game: companions get their rarity, the main hero none (script-06 companionRarity in both party args)', () => {
  const src = load.source('src/scripts/script-06.txt');
  assert.match(src, /function companionRarity\(k\)\{if\(!S\.hero\|\|k==='me'\)return undefined;/);
  assert.equal((src.match(/outfit: ?companionRarity\(/g) || []).length, 2, 'prep roster and battle start');
});

console.log('Companion outfit passed:', n, 'groups');
