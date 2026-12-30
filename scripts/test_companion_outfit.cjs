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
    { cls: 'warrior', spec: 'arms', level: 30, race: 'human', main: true, gearLevel: 20, statBonuses: { stamina: 5 } },
    { cls: 'warrior', spec: 'arms', level: 30, race: 'human', outfit: 2 },
    { cls: 'warrior', spec: 'arms', level: 30, race: 'human' }] });
  const [me, mate, bare] = st.heroes, o = B.companionOutfit('warrior', 'arms', 30, 2, 1, B.gearRatio(30, 20)), base = C.baseStats('human', 'warrior', 30);
  assert.equal(me.maxHp, C.health('warrior', 30, base.sta + 5)); assert.equal(me.classic.main, null, 'main hero: own (no) weapon');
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
    { cls: 'mage', spec: 'fire', level: 60, race: 'human', main: true, gearLevel: 120, statBonuses: B.companionOutfit('mage', 'fire', 60, 4).bonuses },
    { cls: 'mage', spec: 'fire', level: 60, race: 'human', outfit: 3, rb: 0.5 },
    { cls: 'mage', spec: 'fire', level: 60, race: 'human', outfit: 0, rb: 0.5 }] });
  const [me, mate, grey] = st.heroes, bare = B.spellParts('mage', 'fireball', 60), dressed = B.spellParts('mage', 'fireball', 60, mage);
  assert.ok(Math.abs(mate.spellBook.fireball.d.ref - dressed.d.ref) < 1e-9 && dressed.d.ref > bare.d.ref, 'set power in the fireball rank');
  assert.ok(Math.abs(mate.atk / mate.atkBase - 1) < 1e-9 && Math.abs(grey.atk / grey.atkBase - 1) < 1e-9, 'no tavern bonus over the set');
  assert.ok(Math.abs(me.spellBook.fireball.d.ref - bare.d.ref) < 1e-9, 'the main hero: no set');
});

ok('stars and the cap (owner 2026-12-13): +1% per star after the first; never stronger than the main hero\'s items x the cap of the rarity', () => {
  const score = b => 2 * b.intellect + b.spirit + b.stamina, green = score(B.companionOutfit('mage', 'fire', 60, 1).bonuses);
  const one = B.companionOutfit('mage', 'fire', 60, 2, 1), five = B.companionOutfit('mage', 'fire', 60, 2, 5);
  assert.equal(five.scale, 1.04); assert.equal(five.bonuses.intellect, Math.round(one.bonuses.intellect * 1.04)); assert.equal(five.power.dmg, Math.round(one.power.dmg * 1.04));
  assert.ok(Math.abs(five.weapons.main.dmg[1] - one.weapons.main.dmg[1] * 1.04) < 1e-9, 'stars on the weapon too');
  for (let q = 1; q <= 4; q++) {
    const c = B.companionOutfit('mage', 'fire', 60, q, 5, 1);
    assert.ok(score(c.bonuses) <= green * B.COMPANION_CAP[q] + 3, 'hero in greens: rarity ' + q + ' at most ' + B.COMPANION_CAP[q] + ' of greens');
  }
  const epic = B.companionOutfit('mage', 'fire', 60, 3, 1, 2);
  assert.equal(epic.scale, 1, 'a hero in better items than the set: no cap');
  const naked = B.companionOutfit('mage', 'fire', 60, 4, 1, 0);
  assert.ok(Math.abs(score(naked.bonuses) - green * 1.05 * 0.5) < 3, 'a naked hero counts as half a green set');
  const st = B.createBattle({ encounter: '__co', level: 60, main: 'mage', seed: 3, party: [
    { cls: 'mage', spec: 'fire', level: 60, race: 'human', main: true, gearLevel: 65, statBonuses: B.companionOutfit('mage', 'fire', 60, 1).bonuses },
    { cls: 'mage', spec: 'fire', level: 60, race: 'human', outfit: 4, stars: 5 }] });
  const cap = B.companionOutfit('mage', 'fire', 60, 4, 5, 1);
  /* Э7 mage 1.12: Arcane Intellect of the party's mage adds its Classic rank to everyone's Intellect (31 at 60, spell 10157). */
  const ai = st.heroes[1].effects.find(e => e.kind === 'arcint');
  assert.equal(ai && ai.amt, 31, 'Arcane Intellect rank 5');
  assert.equal(st.heroes[1].classic.stats.int, C.baseStats('human', 'mage', 60).int + cap.bonuses.intellect + ai.amt, 'in a fight: the capped set');
});

ok('the hero\'s gear is measured by the average Classic item level of what he wears (owner 2026-12-30), whatever the stats are and however many slots are empty', () => {
  const level = require('../src/generated/item-levels.json'), ids = [872, 3400];
  assert.deepEqual(ids.map(id => level[id]), [21, 25], 'Rockslicer and Lucine Longsword, item_template');
  assert.equal(B.gearLevel(ids.map(id => ({ id }))), 23); assert.equal(B.gearLevel([{ id: 5000000872, baseId: 872 }]), 21, 'a thing with a random property'); assert.equal(B.gearLevel([]), 0);
  assert.equal(B.gearRatio(20, 25), 1, 'the greens of 20 are of level 25'); assert.equal(B.gearRatio(20), 0, 'nothing worn');
  const mate = statBonuses => B.createBattle({ encounter: '__co', level: 30, main: 'druid', seed: 3, party: [
    { cls: 'druid', spec: 'resto', level: 30, race: 'nelf', main: true, gearLevel: 35, statBonuses }, { cls: 'warrior', spec: 'prot', level: 30, race: 'human', outfit: 1 }] }).heroes[1];
  const own = mate(B.companionOutfit('druid', 'resto', 30, 1).bonuses), bear = mate(B.companionOutfit('druid', 'bear', 30, 1).bonuses);
  assert.equal(bear.maxHp, own.maxHp, 'a healer in the leather of a bear does not undress the party'); assert.equal(bear.armorValue, own.armorValue);
});

ok('a capped set never has worse armor or weapons than the grey one', () => {
  for (const cls of Object.keys(B.CLASSES)) for (const spec of Object.keys(B.CLASSES[cls].specs)) for (const l of [5, 10, 19, 30, 45, 60]) for (const ratio of [0, 0.5, 0.75, 1]) {
    const grey = B.companionOutfit(cls, spec, l, 0, 1, ratio);
    for (let q = 1; q < 5; q++) { const o = B.companionOutfit(cls, spec, l, q, 1, ratio), where = cls + ' ' + spec + ' L' + l + ' q' + q + ' x' + ratio;
      assert.ok(o.bonuses.armorFlat >= grey.bonuses.armorFlat, where + ' armor'); assert.ok(!grey.bonuses.block || o.bonuses.block >= grey.bonuses.block, where + ' block');
      for (const hand of ['main', 'off', 'ranged']) if (grey.weapons[hand] && o.weapons[hand]) assert.ok(dps(o.weapons[hand]) >= dps(grey.weapons[hand]) - 1e-9, where + ' ' + hand); }
  }
});

ok('game: companions get their rarity, the main hero none (script-06 companionRarity in both party args)', () => {
  const src = load.source('src/scripts/script-06.txt');
  assert.match(src, /function companionRarity\(k\)\{if\(!S\.hero\|\|k==='me'\)return undefined;/);
  assert.equal((src.match(/outfit: ?companionRarity\(/g) || []).length, 2, 'prep roster and battle start');
  assert.equal((src.match(/gearLevel: ?equippedLevel\(/g) || []).length, 2, 'and the item level of what the hero wears');
});

console.log('Companion outfit passed:', n, 'groups');
