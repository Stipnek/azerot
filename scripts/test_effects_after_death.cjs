'use strict';
// Owner 2026-12-04: effects applied before the caster's death stay and keep ticking until they expire (damage and healing over time).
const assert = require('node:assert/strict');
const B = require('./lib_engine_load.cjs')();
const st = B.createBattle({ encounter: 'garrick', level: 10, seed: 3, party: [{ cls: 'priest', spec: 'holy', level: 10, main: true }, { cls: 'warrior', spec: 'prot', level: 10 }, { cls: 'warlock', spec: 'aff', level: 10 }] });
const pr = st.heroes.find(h => h.cls === 'priest'), wa = st.heroes.find(h => h.cls === 'warrior'), wl = st.heroes.find(h => h.cls === 'warlock'), boss = st.enemies.find(e => e.boss);
wa.hp = Math.round(wa.maxHp / 2);
wa.effects.push({ kind: 'hot', amt: 50, turns: 4, src: pr.id, name: 'Обновление', icon: '💚' });
boss.effects.push({ kind: 'dot', mult: 0.3, turns: 4, src: wl.id, name: 'Порча', icon: '☠️' });
pr.hp = 0; pr.effects = []; wl.hp = 0; wl.effects = []; // both casters dead before their effects tick
let healTick = false, dotTick = false, g = 0;
while (!st.over && g++ < 120 / B.TURN_SEC && !(healTick && dotTick)) {
  const ev = B.step(st);
  if (ev.some(e => e.t === 'heal' && e.hot && e.src === pr.id && e.tgt === wa.id)) healTick = true;
  if (ev.some(e => e.t === 'dmg' && e.dot && e.src === wl.id && e.tgt === boss.id)) dotTick = true;
}
assert.ok(healTick, 'healing over time from a dead priest keeps ticking');
assert.ok(dotTick, 'damage over time from a dead warlock keeps ticking');
console.log('Effects after death: dead casters\' heal and damage over time keep ticking.');
