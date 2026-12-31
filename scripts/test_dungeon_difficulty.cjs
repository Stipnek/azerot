'use strict';
// The difficulty of the dungeons stays where it was measured (owner 2026-12-31: «по балансу можно как-то взять сложность классики»; numbers: docs/evidence/companion-strength-2026-12-31).
// The hero in what quests and vendors give, grey companions of one star, whole runs with rests. Too early is hard, the level of the dungeon is passable.
// The seeds are fixed, so a run repeats exactly; the bounds are wide: a red test means the balance moved, not bad luck. Then measure again and show the owner before changing a bound.
const assert = require('node:assert/strict');
const B = require('./lib_engine_load.cjs')(), G = require('./lib_reference_gear.cjs')(B), P = require('./lib_sim_party.cjs')(B);
const HEROES = [['warrior', 'prot'], ['priest', 'holy'], ['mage', 'fire'], ['rogue', 'combat']], RUNS = 2;
const CELLS = [ // dungeon, level, cleared runs of 8: at least, at most
  ['deadmines', 17, 0, 1], ['deadmines', 21, 7, 8], ['stockade', 19, 0, 4], ['stockade', 25, 7, 8], ['gnomeregan', 25, 0, 4], ['gnomeregan', 29, 7, 8],
];
const wrong = [];
for (const [dungeon, level, least, most] of CELLS) {
  let cleared = 0, kills = 0;
  for (const [cls, spec] of HEROES) for (let s = 0; s < RUNS; s++) { const run = B.newRun(dungeon, JSON.parse(JSON.stringify(P.party(cls, spec, level, 5, G, 0))), cls, level, s * 7919 + 13), r = B.simulateRun(run); cleared += r.state === 'cleared'; kills += r.kills; }
  const n = HEROES.length * RUNS, row = `${dungeon} ${level}: ${cleared} of ${n} cleared, ${(kills / n).toFixed(1)} rooms of ${B.DUNGEONS[dungeon].rooms.length} (${least}-${most})`;
  console.log(row); if (cleared < least || cleared > most) wrong.push(row);
}
assert.deepEqual(wrong, [], 'the difficulty of a dungeon moved');
console.log('Dungeon difficulty passed.');
