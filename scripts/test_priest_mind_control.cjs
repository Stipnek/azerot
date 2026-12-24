'use strict';
// Mind Control (priest 30; owner 2026-12-08 «Фишки классов», 2026-12-10: now, the AI decides; the toggle comes later with the «Бой» tab).
// A humanoid, not a boss, not above the priest's level, fights its own side while the priest holds control and does not act.
const assert = require('node:assert/strict');
const B = require('./lib_engine_load.cjs')();
const { green } = require('./lib_green_outfit.cjs');
let n = 0; const ok = (name, f) => { B.setTestCap(60); try { f(); } finally { B.setTestCap(0); } n++; console.log('ok', name); };
const enc = (level, enemies) => { B.ENCOUNTERS.__mc = { name: 'mc', place: 'mc', type: 'solo', size: 1, level, enemies }; return '__mc'; };
const battle = (party, level, enemies, seed) => B.createBattle({ encounter: enc(level, enemies), level, main: party[0].cls, seed: seed || 17, party: green(party) });
const solo = (lv, enemies, seed, spec) => battle([{ cls: 'priest', spec: spec || 'shadow', level: lv, race: 'human' }], lv, enemies, seed);
const mcCasts = st => { let c = 0, g = 0; while (!st.over && g++ < 4000) for (const x of B.step(st)) if (x.t === 'skill' && x.skill === 'mindcontrol') c++; return c; };

ok('learned at 30 by all three specs', () => {
  for (const spec of ['holy', 'disc', 'shadow']) {
    assert.equal(B.ABILITY_UNLOCKS['priest:' + spec].mindcontrol, 30);
    assert.ok(!solo(29, ['looter'], 1, spec).heroes[0].skills.includes('mindcontrol'));
    assert.ok(solo(30, ['looter'], 1, spec).heroes[0].skills.includes('mindcontrol'));
  }
});
ok('the controlled enemy hits only its own side, the party never hits it, the priest skips its turns while holding (at most 4)', () => {
  let casts = 0, mcHits = 0, wins = 0;
  for (let s = 1; s <= 12; s++) {
    const st = solo(30, ['looter', 'looter'], s), p = st.heroes[0]; let g = 0, run = 0;
    while (!st.over && g++ < 4000) {
      const held = st.enemies.find(e => e.effects.some(f => f.kind === 'mc'));
      const ev = B.step(st);
      // the priest may release control in its own turn (wounded, time, ...) and then act as usual: only a step that ends still holding counts
      const stillHeld = !!held && held.effects.some(e => e.kind === 'mc');
      // a held enemy released at the priest's turn start (time out) is free until Mind Control is cast again in the same turn: the
      // wand shot that opens a caster's turn (owner decision 5) may hit it then
      const recast = ev.findIndex(x => x.t === 'skill' && x.skill === 'mindcontrol');
      for (const [i, x] of ev.entries()) {
        if (x.t === 'skill' && x.skill === 'mindcontrol') casts++;
        if (held && stillHeld && !(recast > i) && x.t === 'dmg' && x.tgt === held.id && x.amt > 0) assert.equal(st.enemies.some(e => e.id === x.src), true, 'only enemies hit the controlled one');
        if (held && stillHeld && x.t === 'dmg' && x.src === held.id && x.amt > 0) { mcHits++; /* control may wear off at the start of its own turn */ assert.ok(st.enemies.some(e => e.id === x.tgt), 'it hits its own side'); }
      }
      if (ev.some(x => x.t === 'eskill' && x.id === 'mc' && x.src === p.id)) { run++; assert.ok(!ev.some(x => x.src === p.id && !x.hot && !x.dot && (x.t === 'skill' || x.t === 'dmg' || x.t === 'heal')), 'the priest does not act while holding'); /* a tick of an earlier Renew or DoT is not an action */ assert.ok(run <= 4, 'held ' + run); }
      else if (ev.some(x => x.t === 'turn' && x.id === p.id)) run = 0;
    }
    if (st.result === 'win') wins++;
  }
  assert.ok(casts >= 10, 'casts ' + casts); assert.ok(mcHits >= casts, 'hits by the controlled ' + mcHits); assert.equal(wins, 12);
});
ok('never on undead, beasts, bosses or an enemy above the priest; never with a single enemy', () => {
  for (const [lv, en] of [[30, ['skeletalHorror', 'skeletalHorror']], [30, ['starvingDireWolf', 'starvingDireWolf']], [30, ['looter']]]) for (let s = 1; s <= 4; s++) assert.equal(mcCasts(solo(lv, en, s)), 0, en.join());
  for (let s = 1; s <= 4; s++) { const st = solo(30, ['looter', 'looter'], s); st.enemies.forEach(e => { e.level = 31; }); assert.equal(mcCasts(st), 0, 'above the priest'); }
  for (let s = 1; s <= 4; s++) { const st = solo(30, ['looter', 'looter'], s); st.enemies.forEach(e => { e.boss = true; }); assert.equal(mcCasts(st), 0, 'boss'); }
});
ok('control ends when no other enemy is left, and the fight still ends', () => {
  for (let s = 1; s <= 6; s++) {
    const st = solo(30, ['looter', 'looter'], s); let g = 0;
    while (!st.over && g++ < 4000) { B.step(st); const alive = st.enemies.filter(e => e.hp > 0); if (alive.length === 1 && !st.heroes[0].mcHold) assert.ok(!alive[0].effects.some(f => f.kind === 'mc')); }
    assert.equal(st.result, 'win');
  }
});
ok('a healer lets go to heal when an ally is about to fall', () => {
  let released = 0;
  for (let s = 1; s <= 8; s++) {
    const st = battle([{ cls: 'warrior', spec: 'prot', level: 30 }, { cls: 'priest', spec: 'holy', level: 30 }], 30, ['looter', 'looter', 'looter'], s), w = st.heroes[0], p = st.heroes[1];
    st.enemies.forEach(e => { e.maxHp = e.hp = e.hp * 4; });
    let g = 0; while (!st.over && g++ < 4000 && !p.mcHold) B.step(st);
    if (!p.mcHold) continue;
    w.hp = Math.round(w.maxHp * 0.08);
    g = 0; let healed = false; while (!st.over && g++ < 40 && !healed) for (const x of B.step(st)) if (x.src === p.id && x.t === 'skill' && x.skill !== 'mindcontrol') healed = true;
    if (healed && !p.mcHold) released++;
  }
  assert.ok(released >= 3, 'released ' + released);
});
ok('three enemies (owner 2026-12-10): alone — not while three are up (the third would beat the priest); in a party with a tank holding them — yes', () => {
  let solo3 = 0, party3 = 0;
  for (let s = 1; s <= 8; s++) {
    const st = solo(30, ['looter', 'looter', 'looter'], s); let g = 0;
    /* 6 s turn (owner 2026-12-13): the priest may kill an enemy earlier in the same turn — count those up at the cast itself */
    const upAt = (u, ev, i) => u - ev.slice(0, i).filter(x => x.t === 'death' && x.id[0] === 'e').length;
    while (!st.over && g++ < 4000) { const up = st.enemies.filter(e => e.hp > 0).length, ev = B.step(st); ev.forEach((x, i) => { if (x.t === 'skill' && x.skill === 'mindcontrol' && upAt(up, ev, i) >= 3) solo3++; }); }
    const sp = battle([{ cls: 'warrior', spec: 'prot', level: 30 }, { cls: 'mage', spec: 'fire', level: 30 }, { cls: 'priest', spec: 'shadow', level: 30 }], 30, ['looter', 'looter', 'looter'], s);
    sp.enemies.forEach(e => { e.maxHp = e.hp = e.hp * 3; }); g = 0;
    while (!sp.over && g++ < 4000) { const up = sp.enemies.filter(e => e.hp > 0).length; for (const x of B.step(sp)) if (x.t === 'skill' && x.skill === 'mindcontrol' && up >= 3) party3++; }
  }
  assert.equal(solo3, 0); assert.ok(party3 >= 3, 'party ' + party3);
});
ok('only in a hard fight and one controlled enemy per party (owner 2026-12-23): two priests do not stretch an easy fight', () => {
  const party = [{ cls: 'warrior', spec: 'prot', level: 40 }, { cls: 'priest', spec: 'shadow', level: 40 }, { cls: 'priest', spec: 'holy', level: 40 }];
  let easy = 0, hard = 0, both = 0;
  for (let s = 1; s <= 8; s++) for (const k of [1, 3]) {
    const st = battle(party, 40, ['nightbaneRunner', 'nightbaneRunner', 'nightbaneRunner'], s); let g = 0;
    st.enemies.forEach(e => { e.maxHp = e.hp = Math.round(e.hp * k); e.atk *= k === 1 ? 1 : 2; });
    while (!st.over && g++ < 4000) { for (const x of B.step(st)) if (x.t === 'skill' && x.skill === 'mindcontrol') { if (k === 1) easy++; else hard++; } if (st.enemies.filter(e => e.hp > 0 && e.effects.some(f => f.kind === 'mc')).length > 1) both++; }
  }
  assert.equal(easy, 0, 'easy fight'); assert.ok(hard >= 4, 'hard fight ' + hard); assert.equal(both, 0, 'two controlled at once');
});
console.log('priest mind control passed:', n);
