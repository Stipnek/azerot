'use strict';
// Road ambush (owner 2026-12-12): 1-3 enemies of the hero's level, like the start of a solo quest fight; a lost ambush costs nothing.
// Escort waves and guarded gather nodes fight as an ambush with an exact list; build_quest_data.py keeps them within the same AMBUSH_MAX.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const source = require('./lib_engine_load.cjs').source(path.join(root, 'src/scripts/script-06.txt'));

const m = source.match(/\n  const AMBUSH_MAX = (\d+);/);
assert.ok(m, 'AMBUSH_MAX in 300');
assert.equal(+m[1], 3, 'an ambush has at most three enemies');
const gen = fs.readFileSync(path.join(root, 'scripts/build_quest_data.py'), 'utf8').match(/\nAMBUSH_MAX = (\d+)/);
assert.ok(gen && +gen[1] === +m[1], 'the quest generator checks waves and guards against the same AMBUSH_MAX');

const i = source.indexOf('  function ambushFoes() {'), j = source.indexOf('\n  }\n', source.indexOf('  function ambush(resume, opts) {', i));
assert.ok(i >= 0 && j > i, 'ambush found');
assert.ok(!source.slice(i, j).includes('SOLO_MAX_ENEMIES'), 'no old solo cap');
const ui = { querySelector: () => null, insertAdjacentHTML: () => {} };
const ctx = vm.createContext({
  B: { XPC: { cap: 60 }, ENCOUNTERS: {} }, S: { level: 10 }, ZONES: { elwynn: { name: 'Элвиннский лес' } },
  mePos: () => ({ x: 50, y: 50 }), heroZone: () => 'elwynn', ambushZonePool: () => [],
  esc: String, gameIcon: k => '<i>' + k + '</i>', $: () => ui, setTimeout: () => {}, beginBattle: () => {}, run: null, lines: [], Math
});
const pack = source.match(/\n  const SOLO_PACK=3,SOLO_PACK_CAREFUL=2;\n  function soloPack\(\)\{[^\n]+/); /* 030: the same size rule as a solo quest fight */
assert.ok(pack, 'soloPack in 030');
vm.runInContext(pack[0], ctx);
vm.runInContext('const AMBUSH_MAX = ' + m[1] + ';\n' + source.slice(i, j + 4), ctx);
const sizes = { 1: 0, 2: 0, 3: 0 };
for (let r = 0; r < 600; r++) {
  vm.runInContext('ambush(function () {})', ctx);
  const e = ctx.B.ENCOUNTERS.ambush;
  assert.ok(e.enemies.length >= 1 && e.enemies.length <= 3, 'an ambush has 1-3 enemies');
  assert.equal(e.enemies.length, e.cnt);
  assert.equal(new Set(e.enemies).size, 1, 'one kind of enemy');
  sizes[e.enemies.length]++;
}
for (const n of [1, 2, 3]) assert.ok(sizes[n] > 120 && sizes[n] < 280, n + ' enemies in about a third of ambushes: ' + sizes[n] + '/600');
vm.runInContext("ambush(function () {}, { enemies: ['timberWolf', 'koboldVermin', 'defiasThug'] })", ctx);
assert.deepEqual(Array.from(ctx.B.ENCOUNTERS.ambush.enemies), ['timberWolf', 'koboldVermin', 'defiasThug'], 'an exact list is kept');
// «Аккуратная игра» (owner 2026-12-23): 1-2 enemies, the exact list of a wave or a guard does not change.
ctx.S.careful = true;
const careful = { 1: 0, 2: 0, 3: 0 };
for (let r = 0; r < 600; r++) { vm.runInContext('ambush(function () {})', ctx); careful[ctx.B.ENCOUNTERS.ambush.enemies.length]++; }
assert.equal(careful[3], 0); assert.ok(careful[1] > 240 && careful[2] > 240, 'half and half: ' + JSON.stringify(careful));
vm.runInContext("ambush(function () {}, { enemies: ['timberWolf', 'koboldVermin', 'defiasThug'] })", ctx);
assert.equal(ctx.B.ENCOUNTERS.ambush.enemies.length, 3, 'an exact list is kept in the careful game');
console.log('ambush size: ok', JSON.stringify(sizes));
