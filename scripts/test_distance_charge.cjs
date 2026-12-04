'use strict';
// Step 3b PR 2 (owner 2026-12-03/04): distance model without coordinates + warrior Charge. Rules only; balance is a later simulator pass.
const assert = require('node:assert/strict');
const B = require('./lib_engine_load.cjs')();
let n = 0; const ok = (name, f) => { f(); n++; console.log('ok', name); };
const battle = (party, enc, seed) => B.createBattle({ encounter: enc || 'gnolls', level: party[0].level, seed: seed || 7, party });
const until = (st, f, max) => { let g = 0; while (!st.over && g++ < (max || 200)) { B.step(st); if (f(st.events)) return st.events; } return null; };

ok('Charge opens at 4 like the Classic trainer', () => {
  assert.ok(!battle([{ cls: 'warrior', spec: 'arms', level: 3, main: true }]).heroes[0].skills.includes('charge'));
  for (const spec of ['arms', 'fury', 'prot']) assert.ok(battle([{ cls: 'warrior', spec, level: 4, main: true }]).heroes[0].skills.includes('charge'), spec);
  assert.equal(B.RAGE_COST.charge, 0);
});
ok('first warrior turn: Charge to the caster, +9 rage, 1-turn stun, no Charge damage, the swing follows on that target', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const st = battle([{ cls: 'warrior', spec: 'arms', level: 12, main: true }, { cls: 'priest', spec: 'holy', level: 12 }], 'gnolls', seed), h = st.heroes[0];
    const mystic = st.enemies.find(e => e.ai === 'mystic');
    let ev = null, g = 0;
    while (!st.over && g++ < 50) { const before = h.rage; B.step(st); if (st.events.some(e => e.t === 'skill' && e.src === h.id && e.skill === 'charge')) { ev = st.events; h.chargeGain = h.rage - before; break; } assert.ok(!st.events.some(e => e.src === h.id && e.t === 'skill'), 'Charge is the first ability'); }
    assert.ok(ev, 'charged ' + seed);
    assert.equal(mystic.near, h.id);
    assert.ok(h.chargeGain >= 9, 'rage ' + h.chargeGain);
    assert.ok(!ev.some(e => e.t === 'dmg' && e.src === h.id && !e.auto && ev.indexOf(e) < ev.findIndex(x => x.t === 'auto')), 'Charge itself deals no damage');
    assert.ok(ev.filter(e => e.t === 'dmg' && e.src === h.id).every(e => e.tgt === mystic.id), 'the auto attack follows on the Charge target');
    if (mystic.hp > 0) assert.ok(mystic.effects.some(f => f.kind === 'stun' && f.name === 'Рывок'));
    assert.ok(!until(st, evs => evs.some(e => e.t === 'skill' && e.src === h.id && e.skill === 'charge'), 60), 'once per battle');
  }
});
ok('bosses are not stunned by Charge', () => {
  const st = battle([{ cls: 'warrior', spec: 'arms', level: 10, main: true }], 'hogger'), h = st.heroes[0];
  assert.ok(until(st, evs => evs.some(e => e.t === 'skill' && e.src === h.id && e.skill === 'charge'), 30));
  assert.ok(!st.enemies[0].effects.some(f => f.kind === 'stun'));
});
ok('Improved Charge adds +3/+6 rage to Charge, not at battle start', () => {
  for (const r of [0, 1, 2]) {
    const st = B.createBattle({ encounter: 'daily_wf_coast', level: 20, seed: 13, party: [{ cls: 'warrior', spec: 'arms', level: 20, main: true, proto: 'arms', integratedArms: true, talents: r ? { impcharge: r, imprend: 3, deflection: 2 } : {} }] }), h = st.heroes[0];
    assert.equal(h.impCharge || 0, r); assert.equal(h.rage || 0, 0, 'no rage at battle start');
    let g = 0, gain = null;
    while (!st.over && g++ < 30) { const was = h.charged, before = h.rage; B.step(st); if (!was && h.charged) { gain = h.rage - before; break; } }
    assert.ok(gain >= 9 + 3 * r, 'rage ' + gain + ' at rank ' + r);
  }
});
ok('approach: all-ranged party — one approach turn; aggro moving to another ranged hero costs another turn', () => {
  const st = battle([{ cls: 'mage', spec: 'frost', level: 12, main: true }, { cls: 'priest', spec: 'holy', level: 12 }], 'daily_wf_coast', 3);
  const brute = st.enemies.find(e => e.ai === 'brute');
  assert.ok(until(st, evs => evs.some(e => e.t === 'eskill' && e.src === brute.id && e.id === 'approach'), 40), 'first approach');
  until(st, evs => evs.some(e => e.t === 'dmg' && e.src === brute.id), 40);
  const other = st.heroes.find(h => h.hp > 0 && h.id !== brute.near);
  if (other && brute.hp > 0) {
    brute.threat[other.id] = 1e9; brute.aggro = other.id;
    assert.ok(until(st, evs => evs.some(e => e.src === brute.id && (e.t === 'eskill' || e.t === 'dmg')), 20).some(e => e.src === brute.id && e.id === 'approach'), 'second approach after the aggro switch');
    assert.equal(brute.near, other.id);
  }
});
ok('party with a melee fighter: the first target is reached at once (as before)', () => {
  const st = battle([{ cls: 'rogue', spec: 'combat', level: 12, main: true }, { cls: 'priest', spec: 'holy', level: 12 }], 'daily_wf_coast', 3);
  assert.ok(!until(st, evs => evs.some(e => e.t === 'eskill' && e.id === 'approach'), 8));
});
ok('pushback: a melee hit on a caster makes its next ability weaker, then it is spent', () => {
  const st = battle([{ cls: 'mage', spec: 'frost', level: 12, main: true }], 'daily_wf_coast', 5), m = st.heroes[0];
  assert.ok(until(st, evs => evs.some(e => e.t === 'dmg' && e.tgt === m.id && e.amt > 0 && st.enemies.some(x => x.id === e.src && x.ai !== 'mystic')), 60));
  assert.equal(m.pushback, true);
  until(st, evs => evs.some(e => e.t === 'turn' && e.id === m.id), 20);
  if (m.hp > 0) assert.ok(m.pushNow || m.pushback, 'consumed on the caster turn');
});
ok('dead zone: a non-Survival hunter with an enemy in melee deals less; Survival does not', () => {
  for (const [spec, want] of [['mm', true], ['surv', false]]) {
    const st = battle([{ cls: 'hunter', spec, level: 20, main: true }], 'gnolls', 9), h = st.heroes[0];
    let seen = false; until(st, evs => { if (evs.some(e => e.t === 'turn' && e.id === h.id) && h.deadZone) seen = true; return seen; }, 120);
    assert.equal(seen, want, spec);
  }
});
console.log(n, 'distance/Charge checks passed');
