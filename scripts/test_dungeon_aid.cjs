'use strict';
// Class features between dungeon rooms (owner 2026-12-08, 2026-12-23): the mage's water (+1 rest), Redemption and Resurrection by the
// Classic ranks for the caster's mana, the priest heals the living to 100%, the paladin does not. Numbers come from the snapshot of
// Wowhead Classic (scripts/data/classic-out-of-combat-spells.json), not from the engine.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const B = require('./lib_engine_load.cjs')();
const RAW = JSON.parse(fs.readFileSync(path.join(__dirname, 'data/classic-out-of-combat-spells.json'), 'utf8')).spells;
const SPEC = { warrior: 'prot', priest: 'holy', paladin: 'ret', mage: 'fire', rogue: 'combat' };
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
// Nobody to help: the fallen stay down, the living get the usual recovery.
{ const { run, c } = won(party(20, 'warrior', 'rogue'), 20, [[0.1, 0], [0, 0]]);
  near(c[0].hp, c[0].maxHp * 0.5, 'recovery 40%'); assert.equal(c[1].hp, 0); assert.equal(run.aid.length, 0); }
// Priest at 22: rank 2 of Resurrection, mana paid, then everybody alive at 100%.
{ const { run, h, c } = won(party(22, 'warrior', 'priest', 'mage'), 22, [[0.1, 0], [0.3, 0.2], [0, 0.5]]);
  assert.deepEqual(JSON.parse(JSON.stringify(run.aid)), [{ act: 'raise', spell: 'Воскрешение', by: 1, target: 2 }, { act: 'heal', by: 1 }]);
  c.forEach(x => assert.equal(x.hp, x.maxHp));
  near(c[1].mana, h[1].maxMana - baseCost(h[1], 75), '75% of base mana');
  near(c[2].mana, Math.min(h[2].maxMana, 300 * h[2].manaUnit), 'mana of rank 2'); }
// Paladin at 24: rank 2 of Redemption, no healing: the raised one has the health of the rank, the living their recovery.
{ const { run, h, c } = won(party(24, 'warrior', 'paladin'), 24, [[0, 0], [0.2, 0.5]]);
  assert.equal(run.aid.length, 1); assert.equal(run.aid[0].spell, 'Искупление');
  assert.equal(c[0].hp, 150); assert.equal(c[0].mana, 0, 'a warrior has no mana');
  near(c[1].hp, h[1].maxHp * 0.6, 'the paladin does not heal'); near(c[1].mana, h[1].maxMana - baseCost(h[1], 80), '80% of base mana'); }
// Levels: Redemption from 12, Resurrection from 10.
assert.equal(won(party(11, 'warrior', 'paladin'), 11, [[0, 0], [1, 1]]).c[0].hp, 0);
assert.equal(won(party(12, 'warrior', 'paladin'), 12, [[0, 0], [1, 1]]).c[0].hp, 65);
assert.equal(won(party(9, 'warrior', 'priest'), 9, [[0, 0], [1, 1]]).c[0].hp, 0);
assert.ok(won(party(10, 'warrior', 'priest'), 10, [[0, 0], [1, 1]]).c[0].hp > 0);
// The paladin raises the priest first; the priest then heals the living.
{ const { run, c } = won(party(20, 'warrior', 'paladin', 'priest'), 20, [[0, 0], [0.5, 1], [0, 0]]);
  assert.equal(run.aid[0].by, 1); assert.equal(run.aid[0].target, 2); assert.equal(run.aid[run.aid.length - 1].act, 'heal'); assert.equal(c[2].hp, c[2].maxHp); }
// A dead priest neither raises nor heals.
{ const { run, c } = won(party(20, 'warrior', 'priest'), 20, [[0.1, 0], [0, 0.9]]);
  assert.equal(run.aid.length, 0); assert.equal(c[1].hp, 0); assert.ok(c[0].hp < c[0].maxHp); }
// Mana is the limit: as many as the caster can pay for, the rest wait for a rest.
{ const p = party(20, 'priest', 'warrior', 'warrior', 'warrior', 'warrior'), { run, h, c } = won(p, 20, [[1, 1], [0, 0], [0, 0], [0, 0], [0, 0]]);
  const can = Math.min(4, Math.floor(h[0].maxMana / baseCost(h[0], 75)));
  assert.equal(run.aid.filter(a => a.act === 'raise').length, can); assert.equal(c.filter(x => x.hp <= 0).length, 4 - can); assert.ok(c[0].mana >= 0); }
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
