'use strict';
// STAT-01 Э2в, decision 5 (docs/stat-01-design-2026-12-12.md section 21): as in Classic a mage, priest or warlock has a ranged
// auto-attack only with a wand. With a wand: one wand shot and a spell every turn; the shot is the wand's Classic damage (no attack
// power), magic, crit x1.5. Without a wand: a staff swing at close range, only on a turn without a spell. Caster companion sets carry
// the Classic wand of the level (none before the first wand exists).
const assert = require('node:assert/strict');
const load = require('./lib_engine_load.cjs');
const B = load();
let n = 0; const ok = (name, f) => { f(); n++; console.log('ok', name); };
B.ENCOUNTERS.__wand = { name: 'w', place: 'w', type: 'solo', size: 1, level: 30, enemies: ['dummy_dps'] };
const fight = (mage) => {
  const st = B.createBattle({ encounter: '__wand', level: 30, main: 'mage', seed: 11, party: [Object.assign({ cls: 'mage', spec: 'fire', level: 30, race: 'human', main: true }, mage)] });
  const ev = []; for (let i = 0; i < 200 && !st.over; i++) ev.push(...B.step(st));
  return { st, ev, h: st.heroes[0] };
};

ok('caster sets carry a Classic wand; fighters and level 1 none', () => {
  for (const cls of ['mage', 'priest', 'warlock']) {
    assert.equal(B.companionOutfit(cls, B.CLASSES[cls].def, 1, 1).weapons.ranged, null, cls + ' at 1: Classic has no wand yet');
    assert.equal(B.companionOutfit(cls, B.CLASSES[cls].def, 30, 1).weapons.ranged.weaponType, 'wand', cls + ' at 30');
  }
  assert.equal(B.companionOutfit('druid', 'balance', 30, 1).weapons.ranged, null, 'druids use no wands');
});

ok('with a wand: a shot before the spell every turn, the wand\'s Classic damage', () => {
  const wand = { weaponType: 'wand', dmg: [40, 76], speed: 2 };
  const { ev, h } = fight({ weapons: { ranged: wand } });
  const turns = ev.filter(e => e.t === 'auto' && e.src === h.id);
  assert.ok(turns.length > 5 && turns.every(e => /жезл/i.test(e.name)), 'wand shots');
  const hits = ev.filter(e => e.t === 'dmg' && e.src === h.id && e.auto && e.amt > 0);
  for (const e of hits.filter(x => !x.crit).slice(0, 4)) assert.ok(e.amt >= 40 * 0.9 && e.amt <= 76 * 1.1, 'a plain shot within the wand range (before fire debuffs stack): ' + e.amt);
  assert.ok(hits.some(e => e.amt > 76 * 0.75 && !e.crit), 'one shot, not a turn of shots');
  let both = 0, cur = null;
  for (const e of ev) { if (e.t === 'auto' && e.src === h.id) cur = 'shot'; else if (cur === 'shot' && e.t === 'skill' && e.src === h.id) { both++; cur = null; } }
  assert.ok(both >= 5, 'turns with a shot and a spell: ' + both);
});

ok('without a wand: no ranged shot, the staff only on a turn without a spell', () => {
  const { ev, h } = fight({});
  assert.ok(!ev.some(e => e.t === 'auto' && e.src === h.id && /жезл/i.test(e.name)), 'no wand shot');
  assert.ok(ev.some(e => e.t === 'skill' && e.src === h.id), 'casts');
});

delete B.ENCOUNTERS.__wand;
console.log('Wand rules passed:', n, 'groups');
