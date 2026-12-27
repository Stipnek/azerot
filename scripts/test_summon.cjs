'use strict';
// The tavern's summon (src/core/summon.js): a legend at the latest on the 50th summon and a new one until all are there, no hero past his limit.
const assert = require('node:assert/strict');
const load = require('./lib_engine_load.cjs'), B = load(), source = load.source('src/scripts/script-06.txt');
const SUMMON = eval(require('node:fs').readFileSync(require('node:path').resolve(__dirname, '../src/core/summon.js'), 'utf8'));
const LEG = JSON.parse(source.match(/HERO_NAMES_LEG=(\[.*?\]);/)[1]);
const W = [...source.slice(source.indexOf('const RAR = ['), source.indexOf('];', source.indexOf('const RAR = ['))).matchAll(/w: (\d+)/g)].map(m => +m[1]);
const all = SUMMON.lines(B.CLASSES, LEG), key = l => l.cls + l.sp + l.br;
assert.equal(W.reduce((a, b) => a + b), 100); assert.equal(all.length, 108);
for (let r = 0; r < 5; r++) assert.ok(Math.abs(all.filter(l => l.br === r).reduce((s, l) => s + l.p, 0) - 1) < 1e-9, 'shares inside a rarity');
let seed = 1; const random = () => { let t = seed += 0x6D2B79F5; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// The game's own step (tavPullResolved): a star, after the fifth a new rarity.
function add(have, l) { const g = have[key(l)]; if (!g) have[key(l)] = { r: l.br, k: 0 }; else if (g.k >= 5 && g.r < 4) { g.r++; g.k = 1; } else g.k++; }
const owned = have => l => have[key(l)] || null;

for (let game = 0; game < 20; game++) {
  const have = {}; let since = 0, legends = 0, pulls = 0, last = 0;
  while (all.some(l => !SUMMON.full(have[key(l)]))) {
    const l = SUMMON.roll(W, all, owned(have), since, random); pulls++;
    assert.ok(!SUMMON.full(have[key(l)]), 'a hero at the limit does not come again');
    if (l.br === 4) {
      if (legends < LEG.length) { assert.ok(!have[key(l)], 'a new legend until all are there'); legends++; }
      since = 0; last = pulls;
    } else { since = SUMMON.clean(since + 1); if (all.some(x => x.br === 4 && !SUMMON.full(have[key(x)]))) assert.ok(pulls - last < SUMMON.SURE, 'a legend at the latest on the 50th summon'); }
    add(have, l);
    if (pulls === LEG.length * SUMMON.SURE) assert.equal(legends, LEG.length, 'all eight in 400 summons at the worst');
  }
  assert.equal(pulls, 1898, 'the whole collection without a wasted summon');
}
// The first summon keeps the chances of the game.
const n = [0, 0, 0, 0, 0]; for (let i = 0; i < 100000; i++) n[SUMMON.roll(W, all, () => null, 0, random).br]++;
W.forEach((w, r) => assert.ok(Math.abs(n[r] / 1000 - w) < 0.6, 'rarity ' + r + ': ' + n[r] / 1000));
// Everything is collected: somebody still comes (the stones are given back), and nothing is promised.
const done = { r: 4, k: 5 };
assert.ok(SUMMON.roll(W, all, () => done, 49, random)); assert.equal(SUMMON.left(all, () => done, 10), 0);
assert.equal(SUMMON.left(all, () => null, 0), 50); assert.equal(SUMMON.left(all, () => null, 49), 1);
for (const [raw, want] of [[undefined, 0], [-3, 0], ['7', 0], [NaN, 0], [2.5, 0], [12, 12], [49, 49], [500, 49]]) assert.equal(SUMMON.clean(raw), want);
console.log('Summon passed: 20 whole collections of 1898 summons, legends, limits, chances, the saved counter');
