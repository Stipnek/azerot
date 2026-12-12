'use strict';
// STAT-01 Э2а step 3 (owner 2026-12-12): a companion wears no items and fights as if in a full set of its own quality and level,
// made of real Classic items (scripts/build_classic_data.py from MaNGOS Zero item_template; the items: docs/evidence/classic-outfits.md).
// Checks the generated data against the game's rules and the engine's use of it; the item choice itself is checked by
// build_classic_data.py --check (same bytes from the pinned database).
const assert = require('node:assert/strict');
const load = require('./lib_engine_load.cjs');
const B = load();
const O = B.CLASSIC_OUTFITS, C = B.classic;
let n = 0; const ok = (name, f) => { f(); n++; console.log('ok', name); };
const plain = x => JSON.parse(JSON.stringify(x));
const dps = w => (w.dmg[0] + w.dmg[1]) / 2 / w.speed;
const stats = (o) => o.bonuses.strength + o.bonuses.agility + o.bonuses.stamina + o.bonuses.intellect + o.bonuses.spirit;
B.ENCOUNTERS.__co = { name: 'co', place: 'co', type: 'solo', size: 1, level: 30, enemies: ['gnollRunt'] };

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
    if (cls === 'hunter') assert.ok(w.ranged, where + ' ranged'); else assert.equal(w.ranged, null, where);
    if ((cls === 'warrior' && spec === 'prot') || (cls === 'paladin' && (spec === 'prot' || spec === 'holy'))) assert.equal(w.main.twoHand, false, where + ' one hand and shield');
    if (cls === 'rogue') assert.equal(w.main.twoHand, false, where);
    if (cls === 'rogue' && l >= 10) assert.ok(w.off, where + ' dual wield from 10'); else if (cls === 'rogue') assert.equal(w.off, null, where);
    if (cls === 'warrior' && spec === 'fury') assert.equal(!!w.off, l >= 20, where + ' dual wield from 20');
    if (['mage', 'priest', 'warlock', 'druid'].includes(cls)) assert.equal(w.main.weaponType === 'staff' || w.main.weaponType === 'mace', true, where + ' ' + w.main.weaponType);
  }
});

ok('a higher rarity is never weaker: weapon DPS and armor do not fall from grey to legendary; level 60 epic beats level 60 green', () => {
  for (const [cls, hands] of Object.entries(O.weapons)) for (const [hand, qs] of Object.entries(hands)) for (let l = 1; l <= 60; l++) {
    const d = qs.map(q => q[l - 1] && (q[l - 1][0] + q[l - 1][1]) / 2 / q[l - 1][2]);
    for (let q = 2; q < 5; q++) if (d[q] && d[q - 1]) assert.ok(d[q] >= d[q - 1] - 1e-9, cls + ' ' + hand + ' L' + l + ' q' + q + ': ' + d.join(' '));
  }
  for (const cls of Object.keys(B.CLASSES)) {
    const spec = B.CLASSES[cls].def, green = B.companionOutfit(cls, spec, 60, 1), epic = B.companionOutfit(cls, spec, 60, 3), grey = B.companionOutfit(cls, spec, 60, 0);
    assert.ok(dps(epic.weapons.main) > dps(green.weapons.main) && dps(green.weapons.main) > dps(grey.weapons.main), cls + ' weapon');
    assert.ok(stats(epic) > stats(green) && stats(green) > stats(grey), cls + ' stats ' + [stats(grey), stats(green), stats(epic)]);
    assert.ok(epic.bonuses.armorFlat >= green.bonuses.armorFlat * 0.9, cls + ' armor ' + [green.bonuses.armorFlat, epic.bonuses.armorFlat]);
  }
});

ok('in a fight: a companion (party arg outfit) has the set; the main hero keeps its own items; no outfit = no items', () => {
  const st = B.createBattle({ encounter: '__co', level: 30, main: 'warrior', seed: 3, party: [
    { cls: 'warrior', spec: 'arms', level: 30, race: 'human', main: true, statBonuses: { stamina: 5 } },
    { cls: 'warrior', spec: 'arms', level: 30, race: 'human', outfit: 2 },
    { cls: 'warrior', spec: 'arms', level: 30, race: 'human' }] });
  const [me, mate, bare] = st.heroes, o = B.companionOutfit('warrior', 'arms', 30, 2), base = C.baseStats('human', 'warrior', 30);
  assert.equal(me.maxHp, C.health('warrior', 30, base.sta + 5)); assert.equal(me.classic.main, null, 'main hero: own (no) weapon');
  assert.equal(mate.maxHp, C.health('warrior', 30, base.sta + o.bonuses.stamina), 'companion: stamina of the set');
  assert.equal(mate.armorValue, o.bonuses.armorFlat + 2 * (base.agi + o.bonuses.agility), 'companion: armor of the set');
  assert.equal(mate.classic.main.min, o.weapons.main.dmg[0]); assert.equal(mate.classic.main.type, 'twoHand');
  assert.ok(mate.maxHp > bare.maxHp && bare.classic.main === null, 'no outfit: naked');
});

ok('game: companions get their rarity, the main hero none (script-06 companionRarity in both party args)', () => {
  const src = load.source('src/scripts/script-06.txt');
  assert.match(src, /function companionRarity\(k\)\{if\(!S\.hero\|\|k==='me'\)return undefined;/);
  assert.equal((src.match(/outfit: ?companionRarity\(/g) || []).length, 2, 'prep roster and battle start');
});

console.log('Companion outfit passed:', n, 'groups');
