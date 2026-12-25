'use strict';
// STAT-01 Э2в, decision 5 (docs/stat-01-design-2026-12-12.md section 21): as in Classic a mage, priest or warlock has a ranged
// auto-attack only with a wand. With a wand (turn budget, owner 2026-12-13): shots fill the time of the turn not spent on spells —
// secs / wand speed shots of the wand's Classic damage (no attack power), magic, crit x1.5. Without a wand: a staff swing at close range, only on a turn without a spell. Caster companion sets carry
// the Classic wand of the level (none before the first wand exists).
const assert = require('node:assert/strict');
const load = require('./lib_engine_load.cjs');
const B = load();
let n = 0; const ok = (name, f) => { f(); n++; console.log('ok', name); };
B.ENCOUNTERS.__wand = { name: 'w', place: 'w', type: 'solo', size: 1, level: 30, enemies: ['dummy_dps'] };
const fight = (mage, steps = 200) => {
  const st = B.createBattle({ encounter: '__wand', level: 30, main: 'mage', seed: 11, party: [Object.assign({ cls: 'mage', spec: 'fire', level: 30, race: 'human', main: true }, mage)] });
  const ev = []; for (let i = 0; i < steps && !st.over; i++) ev.push(...B.step(st));
  return { st, ev, h: st.heroes[0] };
};

ok('caster sets carry a Classic wand; fighters and level 1 none', () => {
  for (const cls of ['mage', 'priest', 'warlock']) {
    assert.equal(B.companionOutfit(cls, B.CLASSES[cls].def, 1, 1).weapons.ranged, null, cls + ' at 1: Classic has no wand yet');
    assert.equal(B.companionOutfit(cls, B.CLASSES[cls].def, 30, 1).weapons.ranged.weaponType, 'wand', cls + ' at 30');
  }
  assert.equal(B.companionOutfit('druid', 'balance', 30, 1).weapons.ranged, null, 'druids use no wands');
});

ok('with a wand (owner 2026-12-13): shots fill the free time of the turn — the whole turn without mana, the tail when the wand pays more per second', () => {
  const wand = { weaponType: 'wand', dmg: [40, 76], speed: 2 };
  /* no mana: the whole turn is wand time — 2 s / 2.0 s = one shot of Classic wand damage (no attack power) */
  let { st, h } = fight({ weapons: { ranged: wand } }, 0); h.mana = 0; h.spiritMana = 0; h.manaGem = null; /* без самоцвета маны (Э7 маг ч. 2: Агат маны с 28) */
  let shots = [];
  for (let i = 0; i < 120 / B.TURN_SEC && !st.over; i++) { const ev = B.step(st); h.mana = 0; shots.push(...ev.filter(e => e.t === 'dmg' && e.src === h.id && e.auto && e.amt > 0 && !e.crit)); }
  assert.ok(shots.length > 5, 'wand shots');
  for (const e of shots.slice(0, 4)) assert.ok(e.amt >= 40 * 0.9 && e.amt <= 76 * 1.25, 'a whole shot of the wand (a fire vulnerability may stack): ' + e.amt);
  /* a wand that pays more than the spells: the mage casts, then shoots the tail and ends the turn at exactly 6 s (no debt) */
  ({ st, h } = fight({ weapons: { ranged: Object.assign({}, wand, { dmg: [4000, 4000] }) } }, 0));
  let tails = 0;
  for (let i = 0; i < 240 / B.TURN_SEC && !st.over; i++) {
    const ev = B.step(st), mine = ev.filter(e => e.src === h.id && (e.t === 'skill' || e.t === 'auto'));
    if (mine.length > 1 && mine[mine.length - 1].t === 'auto' && mine.some(e => e.t === 'skill')) { tails++; assert.equal(h.debt || 0, 0, 'the wand tail ends the turn at 6 s'); }
  }
  assert.ok(tails >= 3, 'turns with spells and a wand tail: ' + tails);
  /* an ordinary wand pays less than Fireball: no tail, the next spell goes into debt instead */
  ({ st, h } = fight({ weapons: { ranged: wand } }, 0));
  let debt = 0; for (let i = 0; i < 240 / B.TURN_SEC && !st.over; i++) { B.step(st); if ((h.debt || 0) > 0) debt++; }
  assert.ok(debt >= 3, 'casts carried into the next turn: ' + debt);
});

ok('without a wand: no ranged shot, the staff only on a turn without a spell', () => {
  const { ev, h } = fight({});
  assert.ok(!ev.some(e => e.t === 'auto' && e.src === h.id && /жезл/i.test(e.name)), 'no wand shot');
  assert.ok(ev.some(e => e.t === 'skill' && e.src === h.id), 'casts');
});

delete B.ENCOUNTERS.__wand;
console.log('Wand rules passed:', n, 'groups');
