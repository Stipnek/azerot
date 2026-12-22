'use strict';
// TALENT-03 warrior: Fury/Protection rules (Classic 5-point tiers from 10, step 3b; lines, ability talents) and the reworked Last Stand (owner 2026-11-27:
// triggers by itself on a lethal hit, leaves 1 HP, immortal until the warrior's next turn, once per fight).
const assert = require('node:assert/strict');
const B = require('./lib_engine_load.cjs')();
const plain = x => JSON.parse(JSON.stringify(x));
for (const spec of ['fury', 'prot']) {
  const R = B.specTalents.rules('warrior', spec);
  assert.ok(R && R.CONFIG.perTier === 5 && R.CONFIG.specLevel === 10, spec + ' rules with 5-point tiers from 10');
  B.setTestCap(60);
  for (let l = 1; l <= 60; l++) assert.ok(R.validate(R.line(l), l).ok, spec + ' line valid at ' + l);
  B.setTestCap(0);
  for (const n of R.TREE) if (n.active) assert.ok(B.SKILLS[n.active], 'skill for ' + n.id);
  assert.ok(!B.CLASSES.warrior.specs[spec].skills.some(id => R.TREE.some(n => n.active === id)), spec + ' kit has no talent abilities');
}
const F = B.specTalents.rules('warrior', 'fury'), P = B.specTalents.rules('warrior', 'prot');
assert.equal(F.line(29).deathwish, undefined); assert.equal(F.line(30).deathwish, 1); assert.equal(P.line(29).concussion, undefined); assert.equal(P.line(30).concussion, 1);
assert.equal(F.line(39).bloodthirst, undefined); assert.equal(F.line(40).bloodthirst, 1, 'tier 7 at 40 (Classic)');
assert.equal(P.line(39).shieldslam, undefined); assert.equal(P.line(40).shieldslam, 1);
assert.equal(P.points(9), 0); assert.equal(P.points(10), 1);
assert.equal(P.validate({ shieldspec: 4, toughness: 1 }, 15).ok, false, 'tier 2 needs 5 points');
assert.equal(P.validate({ shieldspec: 5, toughness: 1 }, 15).ok, true);
assert.equal(P.validate({ ironwill: 1, shieldspec: 3 }, 20).ok, false, 'closed node');
assert.equal(P.validate(P.line(30), 29).ok, false, 'budget');
// Last Stand as in Classic (12975 -> 12976, STAT-01 E4b): health and its maximum +30% for 20 s, then the same lost (never below 1); the AI presses it under 40% health, once per fight
B.ENCOUNTERS.__lst = { name: 'lst', place: 'lst', type: 'solo', size: 1, level: 28, enemies: ['pygmyVenomSpider', 'skeletalHorror', 'starvingDireWolf'] };
let triggered = 0;
for (let s = 0; s < 30; s++) {
  const st = B.createBattle({ encounter: '__lst', level: 28, main: 'warrior', seed: s * 7919 + 13, party: [{ cls: 'warrior', spec: 'prot', level: 28, main: true, talents: plain(P.line(28)) }] });
  const h = st.heroes[0]; assert.ok(h.skills.includes('laststand'));
  const base = h.maxHp; let n = 0, g = 0;
  while (!st.over && g++ < 8000) {
    const hp0 = h.hp, ev = B.step(st);
    if (ev.some(e => e.t === 'skill' && e.skill === 'laststand' && e.src === h.id)) {
      n++; const f = h.effects.find(x => x.kind === 'laststand');
      /* health at the press, not at the start of the turn: Bloodrage costs health in the same turn before it (220) */
      const k = ev.findIndex(e => e.t === 'skill' && e.skill === 'laststand' && e.src === h.id), after = ev.slice(k + 1).reduce((a, e) => a + (e.tgt === h.id ? (e.t === 'dmg' ? e.amt || 0 : e.t === 'heal' ? -(e.amt || 0) : 0) : 0), 0);
      const atPress = h.hp - f.amt + after; assert.ok(atPress < base * 0.4 && atPress <= hp0, 'pressed under 40% health: ' + atPress + ' of ' + base); assert.equal(f.amt, Math.round(base * 0.3)); assert.equal(h.maxHp, base + f.amt);
    }
  }
  assert.ok(n <= 1, 'once per fight'); if (n) triggered++;
  assert.ok(!h.effects.some(x => x.kind === 'laststand') || h.maxHp > base, 'the bonus lives with the effect');
}
assert.ok(triggered >= 10, 'Last Stand is pressed in hard fights: ' + triggered);
{ // the end of the effect: health loses the bonus, never below 1; a dead warrior loses nothing more
  const st = B.createBattle({ encounter: '__lst', level: 28, main: 'warrior', seed: 13, party: [{ cls: 'warrior', spec: 'prot', level: 28, main: true, talents: plain(P.line(28)) }] });
  const h = st.heroes[0], base = h.maxHp, bonus = Math.round(base * 0.3);
  const end = hp => { h.maxHp = base + bonus; h.hp = hp; h.effects = [{ kind: 'laststand', amt: bonus, sec: 6 }]; B.effectsEnd(st, h); return [h.hp, h.maxHp, h.effects.length]; };
  assert.deepEqual(end(bonus + 50), [50, base, 0]);
  assert.deepEqual(end(bonus - 5), [1, base, 0]);
  assert.deepEqual(end(0), [0, base, 0]);
}
console.log('warrior talents ok; Last Stand pressed in', triggered, 'of 30 hard fights');
{ // owner 2026-11-27: in a dungeon Last Stand is carried between rooms; a rest refreshes it, and the Deadmines run has one rest
  const run = B.newRun('deadmines', [{ cls: 'warrior', spec: 'prot', level: 28, main: true, talents: plain(P.line(28)) }], 'warrior', 28, 7);
  const st = B.createBattle({ party: run.party, main: run.main, encounter: B.roomKey(run), level: 28, seed: 1, carry: [{ hp: 100, maxHp: 1e9, mana: 0, maxMana: 0, lastStandUsed: true }] });
  assert.equal(st.heroes[0].lastStandUsed, true, 'carried flag applies');
  run.carry = [{ hp: 10, maxHp: 100, mana: 0, maxMana: 0, lastStandUsed: true }]; B.restRun(run);
  assert.equal(run.carry[0].lastStandUsed, false, 'owner 2026-11-27: a rest refreshes Last Stand');
  assert.equal(B.DUNGEONS.deadmines.rests, 1, 'one rest per Deadmines run for now');
  const src = require('./lib_engine_load.cjs').source('src/scripts/script-05.txt');
  assert.ok(/lastStandUsed: !!h\.lastStandUsed/.test(src), 'room end carries the flag');
}
console.log('Last Stand once per dungeon run ok');
