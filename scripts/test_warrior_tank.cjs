'use strict';
// Protection warrior as a tank you can level with (owner 2026-12-09/10, as Classic 1.12). Simulator report: scripts/sim_tank.cjs.
const assert = require('node:assert/strict');
const B = require('./lib_engine_load.cjs')();
const { green } = require('./lib_green_outfit.cjs');
let n = 0; const ok = (name, f) => { f(); n++; console.log('ok', name); };
B.ENCOUNTERS.__tank = { name: 'sim', place: 'sim', type: 'solo', size: 1, level: 12, enemies: ['looter', 'looter'] };
const solo = (spec, level, seed) => { B.ENCOUNTERS.__tank.level = level; return B.createBattle({ encounter: '__tank', level, main: 'warrior', seed: seed || 17, party: green([{ cls: 'warrior', spec, level, race: 'human' }]) }); };

ok('Defensive Stance (Protection from 10): damage taken −10%, own damage −10%, threat ×1.3 — as Classic', () => {
  const h = solo('prot', 10).heroes[0];
  assert.equal(h.stanceTaken, 0.9); assert.equal(h.stanceDealt, 0.9);
  const f = h.effects.find(x => x.kind === 'stance'); assert.equal(f.name, 'Оборонительная стойка'); assert.match(f.desc, /Получаемый урон −10%/);
  const h9 = solo('prot', 9).heroes[0]; assert.equal(h9.stanceTaken, 1); assert.equal(h9.stanceDealt, 1);
  assert.equal(solo('prot', 20).heroes[0].parryBase, 0.05);
  for (const spec of ['arms', 'fury']) assert.equal(solo(spec, 20).heroes[0].stanceTaken, 1, spec);
});
ok('an enemy hit on a Defensive Stance warrior is 10% lower than the same hit without the stance', () => {
  const take = (taken) => { let sum = 0; for (let seed = 1; seed <= 20; seed++) { const st = solo('prot', 12, seed), h = st.heroes[0]; h.stanceTaken = taken; h.maxHp = h.hp = 1e7; st.enemies.forEach(e => { e.maxHp = e.hp = 1e7; }); /* looters run on Classic skills (Disarm, flee at 15%): both fights the same length; 20 seeds — one fight of 60 steps is noisier than 10% */ let g = 0; while (!st.over && g++ < 120 / B.TURN_SEC) for (const x of B.step(st)) if (x.t === 'dmg' && x.tgt === h.id) sum += x.amt; } return sum; };
  const a = take(1), b = take(0.9); assert.ok(b < a * 0.94 && b > a * 0.84, a + ' ' + b);
});
const skillsOf = (st, h, max) => { const out = []; let g = 0; while (!st.over && g++ < (max || 600 / B.TURN_SEC)) for (const x of B.step(st)) if (x.t === 'skill' && x.src === h.id) out.push(x.skill); return out; };
ok('tank AI alone (owner 2026-12-09): Rend on its target, no Sunder stacking (no threat to hold), Heroic Strike spends rage', () => {
  let rend = 0, sunder = 0, hs = 0;
  for (let seed = 1; seed <= 20; seed++) { const st = solo('prot', 14, seed), h = st.heroes[0]; const s = skillsOf(st, h); rend += s.filter(x => x === 'rend').length; sunder += s.filter(x => x === 'sunder').length; hs += s.filter(x => x === 'heroicstrike').length; }
  assert.ok(rend >= 3, 'rend ' + rend); assert.equal(sunder, 0); assert.ok(hs >= 5, 'heroic strike ' + hs); /* Х16: Revenge and Shield Block on Classic 5 s cooldowns take part of the rage (20 seeds: 16); since Westfall runs on Classic skills the looters disarm the tank (Disarm 6 s, ~33 in 20 fights: bare hands, less rage) — 8 */
});
ok('Shield Block alone waits for spare rage (blows come first); in a party the attacked tank keeps it up as before', () => {
  const party = () => B.createBattle({ encounter: '__tank', level: 20, main: 'warrior', seed: 3, party: green([{ cls: 'warrior', spec: 'prot', level: 20, race: 'human' }, { cls: 'priest', spec: 'holy', level: 20 }]) });
  const used = (st, rage) => { /* the rage is held at the given number before every step, nobody dies */
    st.heroes.concat(st.enemies).forEach(u => { u.maxHp = u.hp = 1e6; }); const h = st.heroes[0]; h.classic.shield = true; h.classic.blockValue = 9; h.cd.bloodrage = 999;
    let n = 0; for (let g = 0; g < 240 / B.TURN_SEC; g++) { h.rage = rage; h.cd.disarm = h.cd.shieldbash = 999; if (B.step(st).some(x => x.t === 'skill' && x.src === h.id && x.skill === 'shieldblock')) n++; } return n; };
  assert.equal(used(solo('prot', 20, 3), 10), 0); assert.ok(used(solo('prot', 20, 3), 100) > 3); assert.ok(used(party(), 20) > 3);
});
ok('tank AI in a party still stacks Sunder Armor for threat', () => {
  let sunder = 0;
  // Ten fights: the tank is short of rage until the Classic rage formula (6-second turn budget, owner 2026-12-13), Sunder comes 0-2 times a fight.
  for (let seed = 1; seed <= 10; seed++) { const st = B.createBattle({ encounter: 'vancleef', level: 19, main: 'warrior', seed, party: green([{ cls: 'warrior', spec: 'prot', level: 19, race: 'human' }, { cls: 'mage', spec: 'fire', level: 19 }, { cls: 'priest', spec: 'holy', level: 19 }]) }); sunder += skillsOf(st, st.heroes[0], 6000 / B.TURN_SEC).filter(x => x === 'sunder').length; }
  assert.ok(sunder >= 3, 'sunder ' + sunder);
});
ok('tank AI: at 60+ rage alone Heroic Strike is used after the main threat abilities, never Sunder Armor', () => {
  const st = solo('prot', 14, 3), h = st.heroes[0];
  let g = 0, seen = 0;
  while (!st.over && g++ < 600 / B.TURN_SEC) { h.rage = 70; for (const x of B.step(st)) if (x.t === 'skill' && x.src === h.id && x.skill !== 'charge') { assert.notEqual(x.skill, 'sunder'); if (x.skill === 'heroicstrike') seen++; } }
  assert.ok(seen > 0);
});
ok('Protection attack is about 65% of Arms (Classic: same strength, one-hander and shield instead of a two-hander)', () => {
  const W = B.CLASSES.warrior.specs, r = W.prot.atk / W.arms.atk; assert.ok(r >= 0.6 && r <= 0.7, String(r));
});
/* STAT-01 Э3: the green Classic set of the level (lib_green_outfit.cjs) instead of the SLOT-01 reference gear, which gives stats and no
   weapon; at 14 Defias Looter (Classic 13–14) — Murloc Warrior is a 15–16 creature and hits 30% above the level. */
ok('levelling (sim_tank.cjs pass): Protection alone in the green set of its level beats two enemies of its level at 10 and 20 in at least 70% of fights, at 14 (Defias Looters disarm it) in at least 45%; it parries 5% as Classic', () => {
  for (const [L, mob, min] of [[10, 'youngGoretusk', 21], [14, 'looter', 14], [20, 'fleshEater', 21]]) { /* owner 2026-12-23: parry 10% → 5% («все как в Classic»); 200 fights at 14: 66% → 61% */
    B.ENCOUNTERS.__tank.level = L; B.ENCOUNTERS.__tank.enemies = [mob, mob]; let w = 0;
    for (let s = 0; s < 30; s++) { const st = B.createBattle({ encounter: '__tank', level: L, main: 'warrior', seed: s * 7919 + 17, party: green([{ cls: 'warrior', spec: 'prot', level: L, race: 'human' }]) }); let g = 0; while (!st.over && g++ < 8000) B.step(st); w += st.result === 'win'; }
    assert.ok(w >= min, L + ': ' + w + '/30');
  }
  B.ENCOUNTERS.__tank.enemies = ['looter', 'looter'];
});
const crowd = (spec, foes, f, party) => { B.ENCOUNTERS.__tank.level = 24; B.ENCOUNTERS.__tank.enemies = Array(foes).fill('looter'); const st = B.createBattle({ encounter: '__tank', level: 24, main: 'warrior', seed: 5, party: green([{ cls: 'warrior', spec, level: 24, race: 'human' }].concat(party || [])) }), h = st.heroes[0], out = [];
  st.enemies.forEach(e => { e.hp = e.maxHp = 1e6; e.atk = 0.01; }); for (let i = 0; i < 12 / B.TURN_SEC; i++) { h.rage = 100; if (f) f(st, h); for (const x of B.step(st)) if (x.t === 'skill' && x.src === h.id) out.push(x.skill); } B.ENCOUNTERS.__tank.enemies = ['looter', 'looter']; return out; };
ok('Retaliation at once when three hit the lone warrior, no Intimidating Shout while it lasts; two attackers — below half health', () => {
  for (const spec of ['arms', 'fury', 'prot']) { const s = crowd(spec, 3, (st, h) => { h.hp = h.maxHp; }); assert.ok(s.includes('retaliation'), spec + ': ' + s); assert.ok(!s.includes('intimshout'), spec + ': ' + s);
    assert.ok(!crowd(spec, 2, (st, h) => { h.hp = h.maxHp; }).includes('retaliation'), spec + ' two, healthy'); assert.ok(crowd(spec, 2, (st, h) => { h.hp = Math.round(h.maxHp * 0.45); }).includes('retaliation'), spec + ' two, hurt'); }
  assert.ok(!crowd('prot', 3, (st, h) => { h.hp = h.maxHp; }, [{ cls: 'priest', spec: 'holy', level: 24 }]).includes('retaliation'), 'a healthy tank in a party keeps it: the opening goes to threat');
});
ok('Protection alone hamstrings an enemy about to run for help; in a party it does not', () => {
  const near = (st, h) => { h.hp = h.maxHp; const e = st.enemies[0]; e.maxHp = 1e6; e.hp = Math.round(e.maxHp * (e.foe.cf.flee.hp + 2) / 100); };
  assert.ok(crowd('prot', 1, near).includes('hamstring'), 'alone'); assert.ok(!crowd('prot', 1, near, [{ cls: 'priest', spec: 'holy', level: 24 }]).includes('hamstring'), 'party');
});
console.log(n + ' tests passed');
