'use strict';
// Between dungeon rooms (owner 2026-12-08, 2026-12-23, 2026-12-30): what is left after a fight stays; Redemption and Resurrection by the Classic ranks for the caster's mana,
// whom nobody raised comes back by himself with half health and mana; healers heal for mana; the rest has no limit, everybody eats and drinks his own piece until full. Numbers of the
// spells come from the snapshot of Wowhead Classic (scripts/data/classic-out-of-combat-spells.json), not from the engine.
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
// The rest: water and food of the pantry, each his own, until full; as often as one likes; nobody eats without it.
{ const FOOD = { health: { id: 'bread', amount: 552, secs: 24, level: 15 }, mana: { id: 'juice', amount: 835, secs: 24, level: 15 } }, eat = []; let left = 99;
  const pantry = (m, kind) => ({ ...FOOD[kind], count: left }), bite = id => { eat.push(id); left--; };
  const { run, h, c } = won(party(20, 'warrior', 'mage', 'rogue'), 20, [[0.1, 0], [0.1, 0.1], [1, 0]]);
  h.forEach((x, i) => { near(c[i].hp, x.hp, 'nothing free: health'); near(c[i].mana, x.mana, 'nothing free: mana'); });
  B.restStep(run, 4, null); assert.equal(eat.length, 0); assert.ok(c[1].mana > h[1].mana && c[1].mana < h[1].maxMana / 2, 'the spirit alone is slow');
  const secs = B.restRun(run, pantry, bite); assert.ok(secs >= 8 && secs <= 90, secs + ' s'); c.forEach(x => { assert.equal(x.hp, x.maxHp); assert.equal(x.mana, x.maxMana); });
  const n = k => eat.filter(x => x === k).length; assert.equal(n('juice'), Math.ceil(n('juice'))); assert.ok(n('juice') >= 1 && n('juice') <= 3 && n('bread') >= 2, eat.join());
  const was = eat.length; assert.equal(B.restRun(run, pantry, bite), 0, 'all are full'); assert.equal(eat.length, was); assert.equal(run.usedRest, 1);
  for (let i = 2; i < 6; i++) { c[1].mana = 0; assert.ok(B.restRun(run, pantry, bite) > 0); assert.equal(run.usedRest, i, 'no limit'); }
  c[1].mana = 0; left = 0; assert.equal(B.restRun(run, pantry, bite), 0, 'the bag is empty'); assert.equal(c[1].mana, 0); assert.equal(B.autoDecide(run), 'next', 'the automatic run does not ask twice'); }
// A healer heals for mana and food is not touched while he can.
{ const { run, c } = won(party(20, 'warrior', 'priest'), 20, [[0.5, 0], [1, 1]]), full = c[1].mana, eat = [];
  B.restRun(run, (m, kind) => kind === 'health' ? { id: 'bread', amount: 552, secs: 24, level: 15, count: 9 } : null, id => eat.push(id)); assert.equal(c[0].hp, c[0].maxHp); assert.ok(c[1].mana < full); assert.equal(eat.length, 0, 'food'); }
const back = (run, c, i) => { near(c[i].hp, c[i].maxHp * 0.5, 'half health'); near(c[i].mana, c[i].maxMana * 0.5, 'half mana'); assert.ok(run.aid.some(a => a.act === 'return' && a.target === i)); };
// Nobody to help: the fallen come back at 50%, the living keep what they have.
{ const { run, c } = won(party(20, 'warrior', 'rogue'), 20, [[0.1, 0], [0, 0]]);
  near(c[0].hp, c[0].maxHp * 0.1, 'as he was'); back(run, c, 1); assert.equal(run.aid.length, 1); }
// Priest at 22: rank 2 of Resurrection, mana paid; a half and the numbers of the rank for the raised.
{ const { run, h, c } = won(party(22, 'warrior', 'priest', 'mage'), 22, [[0.1, 0], [0.3, 1], [0, 0.5]]);
  assert.deepEqual(JSON.parse(JSON.stringify(run.aid)), [{ act: 'raise', spell: 'Воскрешение', by: 1, target: 2 }]);
  near(c[0].hp, h[0].hp, 'no free healing'); assert.ok(c[2].hp > c[2].maxHp / 2);
  near(c[1].mana, h[1].maxMana - baseCost(h[1], 75), '75% of base mana');
  near(c[2].mana, Math.min(h[2].maxMana, 300 * h[2].manaUnit + 0.5 * h[2].maxMana), 'mana of rank 2 over the half'); assert.ok(c[2].mana > c[2].maxMana * 0.5, 'better than coming back alone'); }
// Paladin at 24: rank 2 of Redemption.
{ const { run, h, c } = won(party(24, 'warrior', 'paladin'), 24, [[0, 0], [0.2, 1]]);
  assert.deepEqual(JSON.parse(JSON.stringify(run.aid)), [{ act: 'raise', spell: 'Искупление', by: 1, target: 0 }]);
  assert.ok(c[0].hp > c[0].maxHp / 2); assert.equal(c[0].mana, 0, 'a warrior has no mana');
  near(c[1].mana, h[1].maxMana - baseCost(h[1], 80), '80% of base mana'); }
// Levels: Redemption from 12, Resurrection from 10.
for (const [cls, from] of [['paladin', 12], ['priest', 10]]) for (const l of [from - 1, from]) assert.equal(won(party(l, 'warrior', cls), l, [[0, 0], [1, 1]]).run.aid.some(a => a.act === 'raise'), l === from, cls + ' ' + l);
// A druid raises nobody.
{ const { run, c } = won(party(20, 'warrior', 'druid', 'rogue'), 20, [[0.1, 0], [0.5, 0.5], [0, 0]]);
  assert.deepEqual(JSON.parse(JSON.stringify(run.aid)), [{ act: 'return', target: 2 }]); back(run, c, 2); }
// The paladin raises the priest first.
{ const { run, c } = won(party(20, 'warrior', 'paladin', 'priest'), 20, [[0, 0], [0.5, 1], [0, 0]]);
  assert.equal(run.aid[0].by, 1); assert.equal(run.aid[0].target, 2); assert.ok(c[2].hp > c[2].maxHp / 2); }
// A dead priest raises nobody.
{ const { run, c } = won(party(20, 'warrior', 'priest'), 20, [[0.1, 0], [0, 0.9]]);
  assert.equal(run.aid.length, 1); back(run, c, 1); assert.ok(c[0].hp < c[0].maxHp); }
// Mana is the limit: as many as the caster can pay for, the rest come back alone.
{ const p = party(20, 'priest', 'warrior', 'warrior', 'warrior', 'warrior'), { run, h, c } = won(p, 20, [[1, 1], [0, 0], [0, 0], [0, 0], [0, 0]]);
  const can = Math.min(4, Math.floor(h[0].maxMana / baseCost(h[0], 75)));
  assert.equal(run.aid.filter(a => a.act === 'raise').length, can); assert.equal(run.aid.filter(a => a.act === 'return').length, 4 - can); c.forEach((x, i) => { if (run.aid.some(a => a.act === 'return' && a.target === i)) back(run, c, i); else assert.ok(i === 0 || x.hp > x.maxHp / 2); }); assert.ok(c[0].mana >= 0); }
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
console.log('Dungeon aid: the rest without a limit, Redemption, Resurrection, healing for mana, order and manual = simulated runs passed.');
