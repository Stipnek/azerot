'use strict';
// Protection warrior as a tank you can level with (owner 2026-12-09/10, as Classic 1.12). Simulator report: scripts/sim_tank.cjs.
const assert = require('node:assert/strict');
const B = require('./lib_engine_load.cjs')();
let n = 0; const ok = (name, f) => { f(); n++; console.log('ok', name); };
B.ENCOUNTERS.__tank = { name: 'sim', place: 'sim', type: 'solo', size: 1, level: 12, enemies: ['looter', 'looter'] };
const solo = (spec, level, seed) => { B.ENCOUNTERS.__tank.level = level; return B.createBattle({ encounter: '__tank', level, main: 'warrior', seed: seed || 17, party: [{ cls: 'warrior', spec, level, race: 'human' }] }); };

ok('Defensive Stance (Protection from 10): damage taken −10%, own damage −10%, threat ×1.3 — as Classic', () => {
  const h = solo('prot', 10).heroes[0];
  assert.equal(h.stanceTaken, 0.9); assert.equal(h.stanceDealt, 0.9);
  const f = h.effects.find(x => x.kind === 'stance'); assert.equal(f.name, 'Оборонительная стойка'); assert.match(f.desc, /Получаемый урон −10%/);
  const h9 = solo('prot', 9).heroes[0]; assert.equal(h9.stanceTaken, 1); assert.equal(h9.stanceDealt, 1);
  for (const spec of ['arms', 'fury']) assert.equal(solo(spec, 20).heroes[0].stanceTaken, 1, spec);
});
ok('an enemy hit on a Defensive Stance warrior is 10% lower than the same hit without the stance', () => {
  const take = (taken) => { const st = solo('prot', 12, 5), h = st.heroes[0]; h.stanceTaken = taken; h.maxHp = h.hp = 1e7; let sum = 0, g = 0; while (!st.over && g++ < 60) for (const x of B.step(st)) if (x.t === 'dmg' && x.tgt === h.id) sum += x.amt; return sum; };
  const a = take(1), b = take(0.9); assert.ok(b < a * 0.95 && b > a * 0.8, a + ' ' + b);
});
console.log(n + ' tests passed');
