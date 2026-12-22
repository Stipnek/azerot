'use strict';
// PLAY-19 (owner decision 2026-11-27): approach turn for melee enemies against an all-ranged party (no pets), extended once by a hero's slow;
// Classic protective spells in the training kit.
const assert = require('node:assert/strict');
const B = require('./lib_engine_load.cjs')();
B.ENCOUNTERS.__range_t = { name: 't', place: 't', type: 'solo', size: 1, level: 5, enemies: ['koboldVermin'] };
function firstEnemyActs(cls, extra, enemies) {
  B.ENCOUNTERS.__range_t.enemies = enemies || ['koboldVermin'];
  const st = B.createBattle({ encounter: '__range_t', level: 5, main: cls, seed: 4242, party: [Object.assign({ cls, spec: B.CLASSES[cls].def, level: 5, main: true, neutralTraining: true, race: 'human' }, extra || {})] });
  const e = st.enemies[0], acts = []; let g = 0, cur = false;
  while (!st.over && acts.length < 3 && g++ < 4000) for (const x of B.step(st)) {
    if (x.t === 'act') cur = x.id === e.id;
    if (cur && x.t === 'eskill' && x.src === e.id) acts.push(x.id);
    if (cur && x.t === 'dmg' && x.src === e.id && !acts.length) acts.push('hit');
  }
  return { acts, st };
}
const mage = firstEnemyActs('mage');
assert.equal(mage.acts[0], 'approach', 'a melee enemy first approaches a mage: ' + mage.acts);
const warrior = firstEnemyActs('warrior');
assert.notEqual(warrior.acts[0], 'approach', 'no approach against a melee hero');
const hunter = firstEnemyActs('hunter', { level: 12, pet: 'wolf' });
assert.ok(!hunter.acts.includes('approach'), 'a pet holds the enemy: no approach');
const shaman = firstEnemyActs('mage', {}, ['skeletalMage']); /* Frostbolt of the Classic list from range (165 foeKeepsRange) */
assert.ok(!shaman.acts.includes('approach'), 'enemy casters do not approach');
// Wards: training kit only.
const W = B.neutralTraining.wards;
// Э7 (owner 2026-12-17): the warlock has no ward — Demon Skin (a Classic trainer spell at 1) the whole fight instead.
// Э7 (owner 2026-12-18): the mage neither — Frost Armor and Arcane Intellect (Classic trainer spells at 1) the whole fight.
for (const cls of ['druid']) {
  B.ENCOUNTERS.__range_t.enemies = ['koboldVermin'];
  const st = B.createBattle({ encounter: '__range_t', level: 5, main: cls, seed: 1, party: [{ cls, spec: B.CLASSES[cls].def, level: 5, main: true, neutralTraining: true, race: 'human' }] });
  assert.ok(st.heroes[0].effects.some(f => f.name === W[cls].name), cls + ' ward');
}
{ B.ENCOUNTERS.__range_t.enemies = ['koboldVermin'];
  const w = B.createBattle({ encounter: '__range_t', level: 5, main: 'warlock', seed: 1, party: [{ cls: 'warlock', spec: 'aff', level: 5, main: true, neutralTraining: true, race: 'human' }] }).heroes[0];
  assert.ok(!W.warlock && w.effects.some(f => f.name === B.SKILLS.demonskin.name), 'warlock: Demon Skin, no ward'); }
{ B.ENCOUNTERS.__range_t.enemies = ['koboldVermin'];
  const m = B.createBattle({ encounter: '__range_t', level: 5, main: 'mage', seed: 1, party: [{ cls: 'mage', spec: 'fire', level: 5, main: true, neutralTraining: true, race: 'human' }] }).heroes[0];
  assert.ok(!W.mage && m.effects.some(f => f.name === B.SKILLS.frostarmor.name) && m.effects.some(f => f.name === B.SKILLS.arcint.name), 'mage: Frost Armor and Arcane Intellect, no ward'); }
const pr = l => B.createBattle({ encounter: '__range_t', level: l, main: 'priest', seed: 1, party: [{ cls: 'priest', spec: 'shadow', level: l, main: true, neutralTraining: true, race: 'human' }] }).heroes[0];
// Step 4 (CLASS-01): the priest has no ward; Power Word: Shield is a trainer spell from 6 (cast by the priest AI, not a battle-start shield).
assert.ok(!pr(6).effects.some(f => f.kind === 'shield'), 'no priest ward at battle start');
assert.ok(!pr(5).skills.includes('pws') && pr(6).skills.includes('pws'), 'Power Word: Shield learned at 6');
assert.ok(!W.priest, 'no priest training ward');
const spec = B.createBattle({ encounter: '__range_t', level: 16, main: 'druid', seed: 1, party: [{ cls: 'druid', spec: 'balance', level: 16, main: true, race: 'human' }] }).heroes[0];
assert.ok(!spec.effects.some(f => f.name === W.druid.name), 'wards are training-kit only');
delete B.ENCOUNTERS.__range_t;
console.log('caster range: ok');
