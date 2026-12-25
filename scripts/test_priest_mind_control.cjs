'use strict';
// Mind Control (priest 30; owner 2026-12-08 «Фишки классов», 2026-12-10: now, the AI decides; the toggle comes later with the «Бой» tab).
// A humanoid, not a boss, not above the priest's level, fights for the party with its own Classic abilities while the priest holds control and does not act
// (owner 2026-12-23): a healer heals the party, a caster casts, the enemies it hurt turn on it with all they have.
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
ok('the controlled enemy hits only its own side, the party never hits it, the priest skips its turns while holding (at most 24 s: 12 turns)', () => {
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
      if (ev.some(x => x.t === 'eskill' && x.id === 'mc' && x.src === p.id)) { run++; assert.ok(!ev.some(x => x.src === p.id && !x.hot && !x.dot && (x.t === 'skill' || x.t === 'dmg' || x.t === 'heal')), 'the priest does not act while holding'); /* a tick of an earlier Renew or DoT is not an action */ assert.ok(run <= 24 / B.TURN_SEC, 'held ' + run); }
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
    g = 0; let healed = false; while (!st.over && g++ < 80 / B.TURN_SEC && !healed) for (const x of B.step(st)) if (x.src === p.id && x.t === 'skill' && x.skill !== 'mindcontrol') healed = true;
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
const charmed = e => e.effects.some(f => f.kind === 'mc'), trio = [{ cls: 'warrior', spec: 'prot', level: 40 }, { cls: 'priest', spec: 'shadow', level: 40 }, { cls: 'priest', spec: 'holy', level: 40 }];
const hardFight = (enemies, seed, party) => { const st = battle(party || trio, 40, enemies, seed); st.enemies.forEach(e => { e.maxHp = e.hp = e.hp * 4; e.atk *= 2; e.level = Math.min(e.level, 40); }); return st; };
const taken = st => { let g = 0; while (!st.over && g++ < 4000) { B.step(st); const e = st.enemies.find(charmed); if (e) return e; } return null; };
ok('whom the priest takes: the healer of the enemies, then a caster, then the strongest', () => {
  let took = 0;
  for (const [en, want] of [[['nightbaneRunner', 'nightbaneWeaver', 'redridgeMystic'], 'redridgeMystic'], [['nightbaneRunner', 'nightbaneWeaver', 'nightbaneRunner'], 'nightbaneWeaver']])
    for (let s = 1; s <= 6; s++) { const st = hardFight(en, s); st.enemies.forEach(e => { if (e.key === 'nightbaneRunner') e.atk *= 1.5; }); const e = taken(st), w = st.enemies.find(x => x.key === want); if (e && !w.effects.some(f => f.kind === 'stun') /* a stunned one is not taken */) { assert.equal(e.key, want); took++; } }
  for (let s = 1; s <= 6; s++) { const st = hardFight(['nightbaneRunner', 'nightbaneRunner', 'nightbaneRunner'], s); st.enemies[1].atk *= 1.5; const e = taken(st); if (e && st.enemies[1].hp > 0 && !(st.enemies[1] !== e && st.enemies[1].effects.some(f => f.kind === 'stun'))) { assert.equal(e, st.enemies[1]); took++; } }
  assert.ok(took >= 8, 'took ' + took);
});
ok('it fights with its own abilities: a healer heals the wounded of the party and not the enemies, a caster casts at them', () => {
  let healed = 0, casts = 0, own = 0;
  for (let s = 1; s <= 10; s++) for (const en of [['redridgeMystic', 'nightbaneRunner', 'nightbaneRunner'], ['nightbaneWeaver', 'nightbaneRunner', 'nightbaneRunner']]) {
    const st = hardFight(en, s); if (!taken(st)) continue; const w = st.heroes[0]; let g = 0;
    while (!st.over && g++ < 120 / B.TURN_SEC) {
      const e = st.enemies.find(charmed); if (!e) break; w.hp = Math.min(w.hp, Math.round(w.maxHp * 0.3)); st.enemies.forEach(x => { if (x !== e && x.hp > 0) x.hp = Math.max(1, Math.min(x.hp, Math.round(x.maxHp * 0.6))); });
      for (const x of B.step(st)) if (x.src === e.id && charmed(e)) { if (x.t === 'heal' && x.amt > 0) { if (x.tgt[0] === 'h') healed++; else if (x.tgt !== e.id) own++; } if (x.t === 'eskill' && x.id !== 'mcact') casts++; }
    }
  }
  assert.ok(healed >= 3, 'heals of the party ' + healed); assert.equal(own, 0, 'heals of the enemies'); assert.ok(casts >= 10, 'abilities ' + casts);
});
ok('the enemies it hurt fight it, not the party, with their abilities; after the control they go back to the party', () => {
  let skills = 0, back = 0, seen = 0;
  for (let s = 1; s <= 12; s++) {
    const st = hardFight(['nightbaneRunner', 'nightbaneWeaver', 'nightbaneWeaver'], s); let g = 0, was = null;
    while (!st.over && g++ < 4000) {
      const e = st.enemies.find(charmed), hurt = e ? st.enemies.filter(x => x.hp > 0 && x.mcAgg === e.id).map(x => x.id) : [], ev = B.step(st);
      if (e && charmed(e) && e.hp > 0) for (const x of ev) if (hurt.includes(x.src) && x.t === 'dmg' && !x.dot && x.amt > 0 && !ev.some(y => y.t === 'eskill' && y.held && y.src === x.src) /* a cast begun before keeps its target */) { seen++; assert.equal(x.tgt, e.id, 'a rival leaves the controlled one'); if (!x.auto) skills++; }
      if (was && !charmed(was) && was.hp > 0) for (const x of ev) if (x.t === 'dmg' && !x.dot && x.tgt === was.id && x.src[0] === 'e' && x.src !== was.id) assert.fail('hit by its own side after the control');
      if (was && !charmed(was)) { back += st.enemies.every(x => !x.mcAgg) ? 1 : 0; was = null; } if (e && charmed(e)) was = e;
    }
  }
  assert.ok(seen >= 10, 'hits ' + seen); assert.ok(skills >= 3, 'abilities at the controlled ' + skills); assert.ok(back >= 3, 'control ended ' + back);
});
ok('it leaves the sheep alone; with only sheep left nobody is taken', () => {
  let polys = 0, hits = 0;
  for (let s = 1; s <= 12; s++) {
    const st = hardFight(['nightbaneRunner', 'nightbaneRunner', 'nightbaneRunner'], s, [{ cls: 'warrior', spec: 'prot', level: 40 }, { cls: 'mage', spec: 'frost', level: 40 }, { cls: 'priest', spec: 'holy', level: 40 }]); let g = 0;
    while (!st.over && g++ < 4000) {
      const sheep = st.enemies.filter(e => e.hp > 0 && e.effects.some(f => f.brk)), e = st.enemies.find(charmed); if (sheep.length) polys++;
      for (const x of B.step(st)) { if (e && x.src === e.id && x.t === 'dmg' && !x.dot && sheep.some(q => q.id === x.tgt && q.effects.some(f => f.brk))) hits++; if (x.t === 'skill' && x.skill === 'mindcontrol') assert.ok(sheep.length < st.enemies.filter(q => q.hp > 0).length - 1, 'a free enemy is left to fight'); }
    }
  }
  assert.ok(polys > 0); assert.equal(hits, 0);
});
ok('under control its white hits come 25% slower (Classic)', () => { const e = taken(hardFight(['nightbaneRunner', 'nightbaneRunner', 'nightbaneRunner'], 1)); assert.equal(e.effects.find(f => f.kind === 'mc').swingSlow, 0.25); });
ok('the icon shows how many seconds the priest still holds', () => {
  const st = hardFight(['nightbaneRunner', 'nightbaneRunner', 'nightbaneRunner'], 1), e = taken(st), f = e.effects.find(x => x.kind === 'mc'); let g = 0; assert.equal(B.effTimeText(f), '24\u00a0с');
  while (!st.over && g++ < 400 / B.TURN_SEC && charmed(e)) { const ev = B.step(st), p = st.heroes.find(h => h.id === f.src); if (charmed(e) && ev.some(x => x.t === 'eskill' && x.id === 'mc')) assert.equal(B.effTimeText(f), p.mcTurns < 24 / B.TURN_SEC ? Math.ceil(24 - B.TURN_SEC * p.mcTurns) + '\u00a0с' : ''); }
});
console.log('priest mind control passed:', n);
