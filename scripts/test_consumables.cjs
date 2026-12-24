'use strict';
/* STAT-01 Э9 (owner 2026-12-12, decisions 15 and 16): health and mana potions in the two slots of the hero. The hero drinks below 35%, for free,
   with the Classic numbers of the item and one shared cooldown of 2 minutes of the battle clock. */
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const B = require('./lib_engine_load.cjs')();
const items = Object.values(JSON.parse(fs.readFileSync(path.join(__dirname, '../src/generated/quest-data.json'), 'utf8')).items), item = id => items.find(i => i.id === id);
const arg = (id, count = 5) => ({ id, name: item(id).name, count, health: item(id).potion.health, mana: item(id).potion.mana });
const fight = (potions, seed, cls = 'mage', spec = 'fire', enc = 'wf_flame') => B.createBattle({ encounter: enc, level: 15, main: cls, seed, party: [{ cls, spec, level: 15, main: true, potions }] });
const run = st => { const out = []; let g = 0; while (!st.over && g++ < 9000) { const evs = B.step(st); out.push(...evs.filter(e => e.t === 'potion').map(e => ({ ...e, sec: st.sec, hp: st.heroes[0].hp }))); } return out; };

// Classic numbers (Wowhead Classic): Minor, Lesser, plain and Greater Healing, Minor, Lesser and plain Mana Potion.
for (const [id, kind, range, level] of [[118, 'health', [70, 90], undefined], [858, 'health', [140, 180], 3], [929, 'health', [280, 360], 12], [1710, 'health', [455, 585], 21], [2455, 'mana', [140, 180], 5], [3385, 'mana', [280, 360], 14], [3827, 'mana', [455, 585], 22]]) {
  assert.deepEqual([item(id).kind, item(id).potion, item(id).requiredLevel], ['potion', { [kind]: range }, level], item(id).name);
}
// Enemies drop them.
{ let n = 0, seed = 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 4000; i++) n += B.rollEnemyLoot('koboldMiner', rnd).filter(l => l[0] === 118).length; assert.ok(n > 40 && n < 140, 'Kobold Miner: Minor Healing Potion 2.1%: ' + n); }
// No slots — the same fight as before; the potion is drunk only below 35%, helps, and the count goes down.
const sum = st => { run(st); return [st.result, st.actions, Math.round(st.heroes[0].hp)].join(); };
let wins = [0, 0], drunk = 0;
for (let s = 0; s < 40; s++) {
  assert.equal(sum(fight(undefined, s * 7919 + 13)), sum(fight([], s * 7919 + 13)));
  const bare = fight([], s * 7919 + 13), full = fight([arg(858), arg(3385)], s * 7919 + 13); run(bare); const evs = run(full);
  wins[0] += bare.result === 'win'; wins[1] += full.result === 'win'; drunk += evs.length;
  assert.equal(full.heroes[0].potions.reduce((a, p) => a + p.count, 0), 10 - evs.length);
  for (let i = 1; i < evs.length; i++) assert.ok(evs[i].sec - evs[i - 1].sec >= 120, 'one cooldown for all potions');
}
assert.ok(drunk > 0 && wins[1] > wins[0], 'potions help: ' + wins);
// One potion heals its Classic range and does not cost the turn.
{ let seen = 0;
  for (let s = 0; s < 60 && !seen; s++) { const st = fight([arg(118, 1)], s * 7919 + 13); let g = 0;
    while (!st.over && g++ < 9000) { const evs = B.step(st), i = evs.findIndex(e => e.t === 'potion'); if (i === -1) continue; seen++;
      const heal = evs.find(e => e.t === 'heal' && e.fx === item(118).name); assert.ok(heal.amt >= 70 && heal.amt <= 90, heal.amt); assert.equal(st.heroes[0].potions[0].count, 0); } }
  assert.ok(seen, 'the potion was drunk'); }
// A warrior has no mana: a mana potion stays in the bag. Two slots at most.
for (let s = 0; s < 10; s++) assert.equal(run(fight([arg(3385)], s, 'warrior', 'fury')).length, 0);
assert.equal(fight([arg(118), arg(858), arg(3385)], 1).heroes[0].potions.length, 2);
console.log(`Consumables passed: Classic potions drop, two slots, below 35%, 2 min shared cooldown; mage 15 wins ${wins.join(' -> ')} of 40.`);
