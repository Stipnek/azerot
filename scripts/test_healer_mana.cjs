'use strict';
// Healers keep the mana for the tank (owner 2026-12-30): tankNeedy and tankOf of script-05/150, the numbers `heal` of every class (223, 225, 227).
// While the tank lives: no heal for a tank that is nearly whole, the tank before a fighter, a fighter only with mana to spare, damage only with nearly full mana.
const assert = require('node:assert/strict');
const B = require('./lib_engine_load.cjs')();
const { green } = require('./lib_green_outfit.cjs');
const L = 18, HEALS = ['htouch', 'regrowth', 'flashheal', 'pheal', 'lesserheal', 'greatheal', 'holylight', 'flash', 'hshock', 'layhands']; // the big heals
// What the healer did in the first seconds and who got better.
function first(cls, spec, race, hp, mana, seed) {
  const st = B.createBattle({ encounter: 'dm_smite', level: L, main: cls, seed, party: green([{ cls, spec, level: L, race, main: true }, { cls: 'warrior', spec: 'prot', level: L }, { cls: 'rogue', spec: 'combat', level: L }]) });
  const [h, tank, rogue] = st.heroes; st.enemies.forEach(e => { e.atk = 0; e.aggro = tank.id; });
  tank.hp = Math.round(tank.maxHp * hp[0]); rogue.hp = Math.round(rogue.maxHp * hp[1]); const did = [];
  for (let i = 0; i < 60 && !st.over; i++) { h.mana = Math.min(h.mana, h.maxMana * mana); B.step(st); for (const x of st.events) if ((x.t === 'skill' && x.src === h.id) || (x.t === 'cast' && x.id === h.id)) did.push(x.skill); st.events.length = 0; }
  return { did, healed: did.some(s => HEALS.includes(s)), tank: tank.hp / tank.maxHp > hp[0] + 0.2, rogue: rogue.hp / rogue.maxHp > hp[1] + 0.2 }; // Power Word: Fortitude alone gives about 0.12
}
for (const [cls, spec, race] of [['druid', 'resto', 'nelf'], ['priest', 'holy', 'human'], ['paladin', 'holy', 'human']]) for (const seed of [3, 11]) {
  const say = r => cls + ' ' + seed + ': ' + JSON.stringify(r);
  let r = first(cls, spec, race, [0.95, 1], 1, seed); assert.ok(!r.healed, 'a scratch needs no big heal, ' + say(r));
  r = first(cls, spec, race, [0.2, 0.15], 0.25, seed); assert.ok(r.tank && !r.rogue, 'short of mana: the tank only, ' + say(r));
  r = first(cls, spec, race, [1, 0.12], 1, seed); assert.ok(r.rogue || r.did.some(s => ['pws', 'renew', 'rejuv'].includes(s)), 'mana to spare: a dying fighter is cared for before any damage, ' + say(r));
  r = first(cls, spec, race, [1, 0.12], 0.25, seed); assert.ok(!r.rogue, 'the last mana waits for the tank, ' + say(r));
  r = first(cls, spec, race, [1, 1], 0.7, seed); assert.ok(!r.did.some(s => ['wrath', 'moonfire', 'starfire', 'smiteh', 'holyfire', 'swp', 'pconsecrate', 'exorcism'].includes(s)), 'no damage spells below 85% of the mana, ' + say(r));
}
console.log('Healer mana tests passed: druid, priest and paladin keep the mana for the tank.');
