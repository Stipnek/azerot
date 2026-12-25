'use strict';
// Class features between dungeon rooms (owner 2026-12-08, 2026-12-23): the mage's water (+1 rest), Redemption and Resurrection by the
// Classic ranks for the caster's mana, whom nobody raised comes back by himself with half health and mana, a living priest, druid or paladin heals the living to 100%; without a mage the second rest is
// the food and water of the bag (owner 2026-12-23). Numbers come from the snapshot of
// Wowhead Classic (scripts/data/classic-out-of-combat-spells.json), not from the engine.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const B = require('./lib_engine_load.cjs')();
const RAW = JSON.parse(fs.readFileSync(path.join(__dirname, 'data/classic-out-of-combat-spells.json'), 'utf8')).spells;
const SPEC = { warrior: 'prot', priest: 'holy', paladin: 'ret', mage: 'fire', rogue: 'combat', druid: 'cat' };
const mk = (cls, level) => ({ cls, spec: SPEC[cls], level, race: 'human', main: false });
const party = (level, ...cls) => cls.map((c, i) => Object.assign(mk(c, level), { main: i === 0 }));
const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-6, `${msg}: ${a} != ${b}`);
/* A won room: hp and mana are shares of the maximum at the end of the fight. */
function won(p, level, state) {
  const run = B.newRun('deadmines', p, p[0].cls, level, 5), st = B.startRoom(run);
  st.heroes.forEach((h, i) => { h.hp = h.maxHp * state[i][0]; h.mana = h.maxMana * state[i][1]; });
  st.result = 'win'; B.endRoom(run, st);
  return { run, h: st.heroes, c: run.carry };
}
const baseCost = (h, pct) => pct / 100 * B.classic.mana(h.cls, h.level, 0) * h.manaUnit;

// The generated ranks are the snapshot.
for (const k of ['redemption', 'resurrection']) {
  const g = B.CLASSIC_SPELLS[k];
  assert.equal(g.ru, RAW[k].ru);
  assert.deepEqual(JSON.parse(JSON.stringify(g.ranks.map(r => [r.level, r.spell, r.hp, r.resMana, r.manaPct]))), RAW[k].ranks.map(r => [r.level, r.spell, r.hp, r.resMana, RAW[k].manaPct]));
}
// Water: from the trainer level of Conjure Water (4), once however many mages.
assert.equal(B.newRun('deadmines', party(20, 'warrior', 'priest'), 'warrior', 20, 1).rests, 1);
assert.equal(B.newRun('deadmines', party(20, 'warrior', 'mage'), 'warrior', 20, 1).rests, 2);
assert.equal(B.newRun('deadmines', party(20, 'mage', 'mage'), 'mage', 20, 1).rests, 2, 'a second mage adds nothing');
assert.equal(B.newRun('deadmines', party(3, 'warrior', 'mage'), 'warrior', 3, 1).rests, 1, 'no water before 4');
{ const r = won(party(20, 'warrior', 'mage'), 20, [[0.1, 0], [0.1, 0.1]]).run;
  assert.equal(B.restRun(r), true); assert.equal(B.restRun(r), true); assert.equal(B.restRun(r), false); assert.equal(r.usedRest, 2); }
const back = (run, c, i) => { near(c[i].hp, c[i].maxHp * 0.5, 'half health'); near(c[i].mana, c[i].maxMana * 0.5, 'half mana'); assert.ok(run.aid.some(a => a.act === 'return' && a.target === i)); };
// Nobody to help: the fallen come back at 50%, the living get the usual recovery.
{ const { run, c } = won(party(20, 'warrior', 'rogue'), 20, [[0.1, 0], [0, 0]]);
  near(c[0].hp, c[0].maxHp * 0.5, 'recovery 40%'); back(run, c, 1); assert.equal(run.aid.length, 1); }
// Priest at 22: rank 2 of Resurrection, mana paid, then everybody alive at 100%.
{ const { run, h, c } = won(party(22, 'warrior', 'priest', 'mage'), 22, [[0.1, 0], [0.3, 0.2], [0, 0.5]]);
  assert.deepEqual(JSON.parse(JSON.stringify(run.aid)), [{ act: 'raise', spell: 'Воскрешение', by: 1, target: 2 }, { act: 'heal', by: 1 }]);
  c.forEach(x => assert.equal(x.hp, x.maxHp));
  near(c[1].mana, h[1].maxMana - baseCost(h[1], 75), '75% of base mana');
  near(c[2].mana, Math.min(h[2].maxMana, 300 * h[2].manaUnit + 0.8 * h[2].maxMana), 'mana of rank 2 and the recovery of the living'); assert.ok(c[2].mana > c[2].maxMana * 0.8, 'better than coming back alone'); }
// Paladin at 24: rank 2 of Redemption, then he heals too (owner 2026-12-23).
{ const { run, h, c } = won(party(24, 'warrior', 'paladin'), 24, [[0, 0], [0.2, 0.5]]);
  assert.deepEqual(JSON.parse(JSON.stringify(run.aid)), [{ act: 'raise', spell: 'Искупление', by: 1, target: 0 }, { act: 'heal', by: 1 }]);
  c.forEach(x => assert.equal(x.hp, x.maxHp)); assert.equal(c[0].mana, 0, 'a warrior has no mana');
  near(c[1].mana, h[1].maxMana - baseCost(h[1], 80), '80% of base mana'); }
// Levels: Redemption from 12, Resurrection from 10.
for (const [cls, from] of [['paladin', 12], ['priest', 10]]) for (const l of [from - 1, from]) assert.equal(won(party(l, 'warrior', cls), l, [[0, 0], [1, 1]]).run.aid.some(a => a.act === 'raise'), l === from, cls + ' ' + l);
// A druid heals the living and raises nobody; a dead one does nothing.
{ const { run, c } = won(party(20, 'warrior', 'druid', 'rogue'), 20, [[0.1, 0], [0.5, 0.5], [0, 0]]);
  assert.deepEqual(JSON.parse(JSON.stringify(run.aid)), [{ act: 'heal', by: 1 }, { act: 'return', target: 2 }]); assert.equal(c[0].hp, c[0].maxHp); back(run, c, 2);
  assert.equal(won(party(20, 'warrior', 'druid'), 20, [[0.1, 0], [0, 0.5]]).run.aid.map(a => a.act).join(), 'return'); }
// Food and water of the bag: one more rest, never on top of the mage's; the bag is touched last and only when that rest is taken.
{ const s = () => ({ items: [[422, 2]] }), noMage = party(20, 'warrior', 'rogue');
  const r = B.newRun('deadmines', noMage, 'warrior', 20, 1, s()); assert.equal(r.rests, 2); r.carry = [{ hp: 1, maxHp: 2, mana: 0, maxMana: 0 }];
  B.restRun(r); assert.ok(!r.supplies.used, 'the usual rest comes first'); B.restRun(r); assert.equal(r.supplies.used, true); assert.equal(B.restRun(r), false);
  const m = B.newRun('deadmines', party(20, 'warrior', 'mage'), 'warrior', 20, 1, s()); assert.equal(m.rests, 2); assert.equal(m.supplies, null, 'the mage feeds the party for free');
  assert.deepEqual(JSON.parse(JSON.stringify(B.dungeonMeals(party(20, 'warrior', 'rogue', 'priest', 'druid')))), { food: 4, water: 2 }); }
// Old food (owner 2026-12-25): a piece gives its Classic number, the best piece goes to the hero who lacks most; null is the best tier: everything.
{ const r = B.newRun('deadmines', party(20, 'warrior', 'priest'), 'warrior', 20, 1, { items: [], give: { health: [null, 243.6], mana: [436.8] } }), hurt = () => [{ hp: 100, maxHp: 900, mana: 0, maxMana: 0, unit: 1 }, { hp: 200, maxHp: 600, mana: 5, maxMana: 100, unit: 0.1 }];
  r.carry = hurt(); B.restRun(r); assert.deepEqual([r.carry[0].hp, r.carry[1].hp, r.carry[1].mana], [900, 600, 100], 'the usual rest is full');
  r.carry = hurt(); B.restRun(r); assert.equal(r.carry[0].hp, 900); assert.ok(Math.abs(r.carry[1].hp - 443.6) < 1e-6); assert.ok(Math.abs(r.carry[1].mana - 48.68) < 1e-6); assert.equal(r.carry[0].mana, 0); }
// The paladin raises the priest first; the priest then heals the living.
{ const { run, c } = won(party(20, 'warrior', 'paladin', 'priest'), 20, [[0, 0], [0.5, 1], [0, 0]]);
  assert.equal(run.aid[0].by, 1); assert.equal(run.aid[0].target, 2); assert.equal(run.aid[run.aid.length - 1].act, 'heal'); assert.equal(c[2].hp, c[2].maxHp); }
// A dead priest neither raises nor heals.
{ const { run, c } = won(party(20, 'warrior', 'priest'), 20, [[0.1, 0], [0, 0.9]]);
  assert.equal(run.aid.length, 1); back(run, c, 1); assert.ok(c[0].hp < c[0].maxHp); }
// Mana is the limit: as many as the caster can pay for, the rest come back alone.
{ const p = party(20, 'priest', 'warrior', 'warrior', 'warrior', 'warrior'), { run, h, c } = won(p, 20, [[1, 1], [0, 0], [0, 0], [0, 0], [0, 0]]);
  const can = Math.min(4, Math.floor(h[0].maxMana / baseCost(h[0], 75)));
  assert.equal(run.aid.filter(a => a.act === 'raise').length, can); assert.equal(run.aid.filter(a => a.act === 'return').length, 4 - can); c.forEach((x, i) => { if (run.aid.some(a => a.act === 'return' && a.target === i)) back(run, c, i); else assert.equal(x.hp, x.maxHp); }); assert.ok(c[0].mana >= 0); }
// What is used once a run stays used after a resurrection.
{ const run = B.newRun('deadmines', party(22, 'mage', 'priest'), 'mage', 22, 5), st = B.startRoom(run);
  st.heroes[0].hp = 0; st.heroes[0].evocUsed = true; st.result = 'win'; B.endRoom(run, st);
  assert.ok(run.carry[0].hp > 0); assert.equal(run.carry[0].evocUsed, true); assert.ok(B.startRoom(run).heroes[0].hp > 0, 'the raised one fights the next room'); }
// After the last room there is nothing to prepare for.
{ const p = party(22, 'warrior', 'priest'), run = B.newRun('deadmines', p, 'warrior', 22, 5); run.idx = run.rooms.length - 1;
  const st = B.startRoom(run); st.heroes[0].hp = 0; st.result = 'win'; B.endRoom(run, st); assert.equal(run.state, 'cleared'); assert.equal(run.aid.length, 0); }
// A manual run and simulateRun take the same steps.
for (let seed = 1; seed <= 4; seed++) {
  const p = () => party(22, 'paladin', 'warrior', 'priest', 'mage', 'rogue'), a = B.newRun('deadmines', p(), 'paladin', 22, seed), b = B.newRun('deadmines', p(), 'paladin', 22, seed);
  B.simulateRun(a);
  while (b.state === 'room' || b.state === 'between') {
    if (b.state === 'between') { const d = B.autoDecide(b); if (d === 'rest') B.restRun(b); else if (d === 'exit') { b.state = 'exit'; break; } b.state = 'room'; continue; }
    const st = B.startRoom(b); while (!st.over) B.step(st); B.endRoom(b, st);
  }
  assert.deepEqual([a.state, a.kills, a.usedRest, JSON.stringify(a.carry)], [b.state, b.kills, b.usedRest, JSON.stringify(b.carry)]);
}
console.log('Dungeon aid: water, Redemption, Resurrection, priest healing, mana, order and manual = simulated runs passed.');
