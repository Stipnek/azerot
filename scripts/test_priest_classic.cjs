'use strict';
// Step 4 (CLASS-01): priest by the Classic trainer — kit and levels for every spec, Fortitude as a first-turn party buff that does not stack,
// Inner Fire from 12, Alliance racial priest spells, Shadowform only as a tier-7 talent, Inner Focus makes the next spell free, Psychic Scream targets.
const assert = require('node:assert/strict');
const B = require('./lib_engine_load.cjs')();
const { green } = require('./lib_green_outfit.cjs');
const plain = x => JSON.parse(JSON.stringify(x));
let n = 0; const ok = (name, f) => { f(); n++; console.log('ok', name); };
const PC = B.priestClassic;
const run = (st, f) => { let g = 0; while (!st.over && g++ < 4000) { B.step(st); if (f) f(st.events); st.events.length = 0; } };
const battle = (party, enc, seed) => B.createBattle({ encounter: enc || 'gnolls', level: party[0].level, seed: seed || 7, party: green(party) });

ok('trainer kit: same Classic schedule for all three specs and the training kit', () => {
  const want = Object.fromEntries(PC.TRAINER);
  for (const spec of ['holy', 'disc', 'shadow']) {
    assert.deepEqual(plain(B.ABILITY_UNLOCKS['priest:' + spec]), want, spec);
    assert.deepEqual(plain(B.CLASSES.priest.specs[spec].skills).sort(), Object.keys(want).sort(), spec + ' kit = trainer list');
  }
  assert.deepEqual(plain(B.neutralTraining.slots('priest', 9).map(r => [r.id, r.unlockLevel])), plain(PC.TRAINER), 'training slots show the trainer plan');
  assert.deepEqual(plain(B.neutralTraining.active('priest', 9)), plain(PC.TRAINER.filter(r => r[1] <= 9).map(r => r[0])));
  assert.deepEqual(plain(battle([{ cls: 'priest', spec: 'shadow', level: 1, main: true, neutralTraining: true }]).heroes[0].skills).sort(), ['lesserheal', 'pwf', 'smiteh']);
  for (const id of Object.keys(want)) assert.ok(B.SKILLS[id] && B.skillBook.DATA.priest[id], 'skill and book entry: ' + id);
});
ok('Fortitude: visible cast on the first priest turn, Stamina of the Classic rank to the party, two priests do not stack', () => {
  const st = battle([{ cls: 'priest', spec: 'holy', level: 12, main: true }, { cls: 'priest', spec: 'disc', level: 12 }, { cls: 'mage', spec: 'fire', level: 12 }]);
  const base = st.heroes.map(h => h.maxHp), sta = st.heroes.map(h => h.classic.stats.sta); let casts = 0, g = 0;
  while (!st.heroes.every(h => h.cls !== 'priest' || h.fortDone) && g++ < 400 / B.TURN_SEC) { B.step(st); casts += st.events.filter(e => e.t === 'skill' && e.skill === 'pwf').length; st.events.length = 0; }
  assert.equal(casts, 1, 'one cast for two priests');
  st.heroes.forEach((h, i) => { assert.equal(h.effects.filter(f => f.kind === 'fort').length, 1, h.cls); assert.equal(h.classic.stats.sta, sta[i] + PC.fortitude(st.heroes[0]), h.cls); assert.equal(h.maxHp, base[i] + 10 * PC.fortitude(st.heroes[0]), h.cls + ': 10 health a point'); });
  assert.deepEqual([1, 12, 24, 36, 48, 60].map(l => PC.fortitude({ level: l })), [3, 8, 20, 32, 43, 54]); assert.equal(PC.fortitude({ level: 60, wt: { impfort: 2 } }), 70, 'Improved Fortitude +30%');
});
ok('Inner Fire: armor and a whole-fight effect from 12, not before', () => {
  const at = L => battle([{ cls: 'priest', spec: 'shadow', level: L, main: true }]).heroes[0];
  const a11 = at(11), a12 = at(12);
  assert.ok(!a11.effects.some(f => f.kind === 'innerfire') && a12.effects.some(f => f.kind === 'innerfire' && f.permanent));
  assert.ok(a12.armorValue - a11.armorValue >= 315, 'at least the 315 armor of rank 1');
  assert.deepEqual([12, 20, 30, 40, 50, 60].map(l => PC.innerFire({ level: l })), [315, 495, 720, 945, 1170, 1395]); assert.equal(PC.innerFire({ level: 60, wt: { impinnerfire: 3 } }), 1814, 'Improved Inner Fire +30%');
});
ok('Alliance racial priest spells: Desperate Prayer (human, dwarf 10), Starshards (night elf 10), Elune\'s Grace (night elf 20)', () => {
  assert.deepEqual(plain(PC.racials('human', 9)), []); assert.deepEqual(plain(PC.racials('human', 10)), ['desperate']);
  assert.deepEqual(plain(PC.racials('dwarf', 30)), ['desperate']); assert.deepEqual(plain(PC.racials('gnome', 30)), []);
  assert.deepEqual(plain(PC.racials('nelf', 10)), ['starshards']); assert.deepEqual(plain(PC.racials('nelf', 20)), ['starshards', 'elunegrace']);
  const h = battle([{ cls: 'priest', spec: 'holy', level: 20, main: true, race: 'nelf' }]).heroes[0];
  assert.ok(h.skills.includes('starshards') && h.skills.includes('elunegrace') && !h.skills.includes('desperate'));
});
ok('Shadowform: tier-7 talent only (not before 40 on the line), it marks the hero; every tier-7 talent of the companion lines at 40', () => {
  const R = B.specTalents.rules('priest', 'shadow'), sf = R.TREE.find(x => x.id === 'shadowform');
  assert.equal(sf.tier, 7); assert.equal(sf.req, 'vampembrace');
  B.setTestCap(60);
  try {
    assert.equal(R.line(39).shadowform, undefined); assert.equal(R.line(40).shadowform, 1);
    const no = battle([{ cls: 'priest', spec: 'shadow', level: 39, main: true, talents: plain(R.line(39)) }]).heroes[0];
    const yes = battle([{ cls: 'priest', spec: 'shadow', level: 40, main: true, talents: plain(R.line(40)) }]).heroes[0];
    assert.ok(!no.shadowform && yes.shadowform);
  } finally { B.setTestCap(0); }
  B.setTestCap(60);
  try { for (const spec of ['holy', 'disc', 'shadow']) { const Q = B.specTalents.rules('priest', spec), t7 = Q.TREE.find(x => x.tier === 7).id; assert.equal(Q.line(39)[t7], undefined, spec); assert.equal(Q.line(40)[t7], 1, spec + ': 31-point talent at 40 (Classic)'); } } finally { B.setTestCap(0); }
  for (const spec of ['holy', 'disc', 'shadow']) { const Q = B.specTalents.rules('priest', spec); B.setTestCap(60); for (let l = 1; l <= 60; l++) assert.ok(Q.validate(Q.line(l), l).ok, spec + ' line ' + l); B.setTestCap(0); }
});
ok('Inner Focus: the spell cast with it costs no mana (a bug before the fix: the effect was taken off before the price)', () => {
  const D = B.specTalents.rules('priest', 'disc'); let seen = 0;
  B.ENCOUNTERS.__if = { name: 'if', place: 'if', type: 'group', size: 3, level: 24, enemies: ['skeletalHorror', 'skeletalHorror', 'starvingDireWolf', 'starvingDireWolf'] };
  for (let s = 0; s < 30; s++) {
    const st = battle([{ cls: 'mage', spec: 'fire', level: 22, main: true }, { cls: 'warrior', spec: 'prot', level: 22 }, { cls: 'priest', spec: 'disc', level: 22, talents: plain(D.line(22)) }], '__if', s * 7919 + 13);
    const p = st.heroes.find(h => h.cls === 'priest'); assert.ok(p.skills.includes('innerfocus'));
    st.enemies.forEach(e => { e.atk *= 7; }); /* in the green set nobody drops below 65% against these enemies: no Inner Focus at all */
    let g = 0;
    while (!st.over && g++ < 6000 / B.TURN_SEC) {
      const before = p.mana, held = p.effects.some(f => f.kind === 'innerfocus'); B.step(st);
      const mine = st.events.filter(e => e.t === 'skill' && e.src === p.id).map(e => e.skill);
      /* 2 s turns: the spell after Inner Focus may come in the same step or, after its cast, in a later one; it costs nothing */
      const i = held ? -1 : mine.indexOf('innerfocus');
      if ((held || i !== -1) && i + 1 < mine.length) {
        seen++; const paid = mine.reduce((a, x, j) => a + (j === i + 1 ? 0 : B.manaCostOf(p, x)), 0);
        assert.ok(before - p.mana <= paid + 1e-9, mine.join(',') + ': ' + before + ' -> ' + p.mana + ', paid without the focused spell ' + paid);
        assert.ok(!p.effects.some(f => f.kind === 'innerfocus'), 'Inner Focus is spent by the next spell');
      }
      st.events.length = 0;
    }
  }
  assert.ok(seen >= 3, 'Inner Focus used with a spell: ' + seen);
});
ok('Psychic Scream: 2 targets before 28, 3 from 28', () => {
  for (const [L, max] of [[20, 2], [28, 3]]) {
    let casts = 0;
    for (let s = 0; s < 20; s++) {
      B.ENCOUNTERS.__ps = { name: 'ps', place: 'ps', type: 'solo', size: 1, level: L, enemies: ['riverpawRunt', 'riverpawRunt', 'riverpawRunt', 'riverpawRunt'] };
      const st = battle([{ cls: 'priest', spec: 'shadow', level: L, main: true }], '__ps', s * 7919 + 13); let g = 0;
      while (!st.over && g++ < 6000 / B.TURN_SEC) {
        const feared = () => st.enemies.filter(e => e.effects.some(f => f.fear && f.name === B.SKILLS.pscream.name)).length;
        const pre = feared(); B.step(st);
        if (st.events.some(e => e.t === 'skill' && e.skill === 'pscream')) { casts++; assert.ok(feared() <= max && feared() - pre <= max, L + ': ' + feared()); }
        st.events.length = 0;
      }
    }
    assert.ok(casts > 0, 'scream used at ' + L);
  }
});
ok('Holy and Shadow Reach (owner 2026-12-04): an enemy needs an extra turn to reach the priest, by the Classic range bonus', () => {
  for (const [spec, id, max, want] of [['holy', 'holyreach', 2, 0.2], ['shadow', 'shadowreach', 3, 0.2]]) {
    const Q = B.specTalents.rules('priest', spec), base = plain(Q.line(30 - max)); assert.equal(base[id], undefined);
    const tal = Object.assign({}, base, { [id]: max }); assert.ok(Q.validate(tal, 30).ok, spec + ': ' + Q.validate(tal, 30).errors);
    const appr = t => { let n = 0; for (let s = 0; s < 40; s++) { B.ENCOUNTERS.__re = { name: 're', place: 're', type: 'solo', size: 1, level: 30, enemies: ['starvingDireWolf', 'starvingDireWolf'] };
      const st = battle([{ cls: 'priest', spec, level: 30, main: true, talents: t }], '__re', s * 7919 + 13); run(st, () => { for (const e of st.enemies) if (e.approach > 0) n++; }); } return n; };
    const h = battle([{ cls: 'priest', spec, level: 30, main: true, talents: tal }]).heroes[0]; assert.ok(Math.abs(h.reach - want) < 1e-9, spec);
    assert.ok(appr(tal) > appr(base), spec + ': more approach turns');
  }
});
ok('Power Word: Shield on self alone: at once against one or two, below 60% health against three and in a party', () => {
  const first = (spec, foes, mates) => { B.ENCOUNTERS.__sh = { name: 's', place: 's', type: mates ? 'group' : 'solo', size: mates ? 2 : 1, level: 24, enemies: Array(foes).fill('riverpawRunt') };
    const st = battle([{ cls: 'priest', spec, level: 24, main: true }].concat(mates ? [{ cls: 'mage', spec: 'fire', level: 24 }] : []), '__sh', 5), h = st.heroes[0]; let k = 0;
    st.enemies.forEach(e => { e.hp = e.maxHp = 1e6; e.atk = 0.01; }); for (let i = 0; i < 24 / B.TURN_SEC; i++) { h.hp = h.maxHp; st.heroes.forEach(x => { x.hp = x.maxHp; }); h.cd.pscream = 999; h.mana = h.maxMana; st.enemies.forEach(e => { e.aggro = h.id; }); for (const x of B.step(st)) if (x.t === 'skill' && x.src === h.id && x.skill === 'pws') k++; } return k; };
  for (const spec of ['disc', 'holy', 'shadow']) { assert.ok(first(spec, 1) > 0, spec + ' x1'); assert.ok(first(spec, 2) > 0, spec + ' x2'); assert.equal(first(spec, 3), 0, spec + ' x3'); }
  assert.equal(first('shadow', 2, true), 0, 'party');
});
console.log('priest classic checks passed: ' + n);
