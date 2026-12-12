'use strict';
// Road ambush (owner 2026-12-12): 1-3 enemies of the zone, like the start of a solo quest fight; an exact list
// (escort waves, guarded gather nodes: 1-3 keys, checked by build_quest_data.py) is kept whole.
const assert = require('node:assert/strict');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const source = require('./lib_engine_load.cjs').source(path.join(root, 'src/scripts/script-06.txt'));

const i = source.indexOf('  function ambush(resume, opts) {'), j = source.indexOf('\n  }\n', i);
assert.ok(i >= 0 && j > i, 'ambush found');
const code = source.slice(i, j + 4);
assert.ok(!code.includes('SOLO_MAX_ENEMIES'), 'no old two-enemy cap');

const ui = { querySelector: () => null, insertAdjacentHTML: () => {} };
const ctx = vm.createContext({
  B: { XPC: { cap: 60 }, ENCOUNTERS: {} }, S: { level: 10 }, ZONES: { elwynn: { name: 'Элвиннский лес' } },
  mePos: () => ({ x: 50, y: 50 }), heroZone: () => 'elwynn', ambushZonePool: () => [],
  $: () => ui, setTimeout: () => {}, beginBattle: () => {}, run: null, lines: [], Math
});
vm.runInContext(code, ctx);
const sizes = {};
for (let r = 0; r < 300; r++) {
  vm.runInContext('ambush(function () {})', ctx);
  const e = ctx.B.ENCOUNTERS.ambush;
  assert.equal(e.enemies.length, e.cnt);
  assert.ok(new Set(e.enemies).size === 1, 'one kind of enemy');
  sizes[e.enemies.length] = true;
}
assert.deepEqual(Object.keys(sizes).sort(), ['1', '2', '3'], 'an ambush has 1, 2 or 3 enemies');
vm.runInContext("ambush(function () {}, { enemies: ['wolf', 'kobold', 'thief'] })", ctx);
assert.deepEqual(Array.from(ctx.B.ENCOUNTERS.ambush.enemies), ['wolf', 'kobold', 'thief'], 'an exact list of three is kept');
console.log('ambush size: ok');
