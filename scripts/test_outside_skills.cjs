'use strict';
// Spells used outside the fight (class features, «Карта»): the skill book's numbers are Classic (scripts/data/classic-out-of-combat-spells.json),
// the resurrections show the rank of the hero's level, and none of the seven is a battle ability.
const assert = require('node:assert/strict');
const B = require('./lib_engine_load.cjs')();
const D = require('./data/classic-out-of-combat-spells.json').spells, O = B.skillBook.OUTSIDE;
assert.deepEqual(Object.keys(O).sort(), ['redemption', 'resurrection', 'teleportdarnassus', 'teleportironforge', 'teleportmoonglade', 'teleportstormwind', 'travelform']);
for (const id of Object.keys(O)) {
  assert.equal(O[id].level, D[id].ranks[0].level, id + ' level'); assert.equal(O[id].cls, D[id].class, id + ' class'); assert.equal(O[id].name, D[id].ru, id + ' name');
  assert.ok(O[id].classic.includes((D[id].mana ? D[id].mana + ' маны' : D[id].manaPct + '% базовой маны')), id + ' mana'); assert.ok(!B.SKILLS[id], id + ' is not a battle ability');
}
assert.equal(O.travelform.speedPct, D.travelform.speedPct);
for (const id of ['redemption', 'resurrection']) for (const [i, r] of D[id].ranks.entries()) {
  const e = B.skillBook.outside(D[id].class, r.level).find(x => x.id === id);
  assert.equal(e.rank, i + 1); assert.ok(e.text.includes(r.hp + ' здоровья') && e.text.includes(r.resMana + ' маны'), id + ' rank ' + (i + 1));
}
assert.deepEqual([...B.skillBook.outside('warrior', 60)], []);
console.log('Spells outside the fight: levels, names, mana, speed and resurrection ranks are Classic.');
