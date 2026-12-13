'use strict';
// Paladin 1.12 (owner 2026-12-05): trainer kit to 60 for every spec, one aura per paladin (same aura from two paladins does not stack;
// owner 2026-12-06: the aura is the spec's state like a warrior stance, no player choice, no resistance auras), blessings by role without stacking, the seal before the pull,
// Exorcism / Turn Undead only against undead and demons, Purify removes a poison, three talent trees with tier 7 at 40.
// Synthetic battles only (no saves).
const assert = require('node:assert/strict');
const B = require('./lib_engine_load.cjs')();
const plain = x => JSON.parse(JSON.stringify(x));
let n = 0; const ok = (name, f) => { f(); n++; console.log('ok', name); };
const PC = B.paladinClassic;
const battle = (party, enc, seed) => B.createBattle({ encounter: enc || 'gnolls', level: party[0].level, seed: seed || 7, party });
const firstTurns = (st, k) => { const ev = []; for (let i = 0; i < k && !st.over; i++) { B.step(st); ev.push(...st.events); st.events.length = 0; } return ev; };
const auras = h => plain(h.effects.filter(f => f.kind === 'aura').map(f => f.aura)).sort();
const blessings = h => plain(h.effects.filter(f => f.kind === 'bless').map(f => f.bless)).sort();
const withCap = f => { B.setTestCap(60); try { f(); } finally { B.setTestCap(0); } };

ok('trainer kit: the same Classic schedule for all three specs, the training kit and the book', () => {
  const want = Object.fromEntries(PC.TRAINER);
  assert.equal(PC.TRAINER.length, 26); assert.equal(Math.max(...PC.TRAINER.map(r => r[1])), 50);
  for (const spec of ['holy', 'prot', 'ret']) {
    const kit = Object.assign({}, want, { holy: { shadowaura: 52 }, ret: { frostaura: 55 }, prot: { fireaura: 58 } }[spec]); /* owner 2026-12-06: one resistance aura per spec in the 50-60 gap */
    assert.deepEqual(plain(B.ABILITY_UNLOCKS['paladin:' + spec]), kit, spec);
    assert.deepEqual(plain(B.CLASSES.paladin.specs[spec].skills).sort(), Object.keys(kit).sort(), spec + ' kit = trainer list');
  }
  assert.deepEqual(plain(B.neutralTraining.slots('paladin', 9).map(r => [r.id, r.unlockLevel])), plain(PC.TRAINER), 'training slots show the trainer plan');
  assert.deepEqual(plain(B.neutralTraining.active('paladin', 1)), ['holylight', 'crusader']);
  for (const id of ['devotion', 'retaura', 'concaura']) assert.ok(!(id in want), 'auras are spec states, not kit abilities: ' + id);
  for (const id of Object.keys(want)) assert.ok(B.SKILLS[id] && B.skillBook.DATA.paladin[id] && B.skillBook.DATA.paladin[id].classic, 'skill, book entry and Classic note: ' + id);
  for (const id of ['hshock', 'divinefavor', 'pconsecrate', 'holyshield', 'seal', 'repentance', 'bkings', 'bsanct']) assert.ok(B.skillBook.DATA.paladin[id], 'talent ability in the book: ' + id);
});

ok('auras: one per paladin, two paladins never share an aura, every hero gets each aura once', () => {
  const st = battle([{ cls: 'paladin', spec: 'prot', level: 25, main: true }, { cls: 'paladin', spec: 'ret', level: 25 }, { cls: 'mage', spec: 'fire', level: 25 }]);
  const [a, b] = st.heroes.filter(h => h.cls === 'paladin').map(h => h.auraNow);
  assert.ok(a && b && a !== b, 'different auras: ' + a + ' / ' + b);
  assert.equal(a, 'devotion', 'Protection: Devotion Aura'); assert.equal(b, 'retaura', 'Retribution: Retribution Aura');
  st.heroes.filter(h => !h.pet).forEach(h => assert.deepEqual(auras(h), [a, b].sort(), h.cls + ' has each aura once'));
});

ok('auras: the spec aura works by itself, like a warrior stance (owner 2026-12-06), no player choice', () => {
  const at = (spec, level, talents) => battle([{ cls: 'paladin', spec, level, main: true, talents }]).heroes[0].auraNow;
  assert.equal(at('holy', 21), 'devotion'); assert.equal(at('holy', 22), 'concaura', 'Holy: Concentration from 22');
  assert.equal(at('prot', 30), 'devotion', 'Protection: Devotion');
  assert.equal(at('ret', 15), 'devotion'); assert.equal(at('ret', 16), 'retaura', 'Retribution: Retribution Aura from 16');
  const R = B.specTalents.rules('paladin', 'ret');
  withCap(() => { const line = plain(R.line(40)); assert.equal(line.sanctaura, 1); assert.equal(at('ret', 40, line), 'sanctaura', 'Sanctity Aura talent replaces it'); });
  assert.equal(battle([{ cls: 'paladin', spec: 'ret', level: 25, main: true, aura: 'concaura' }]).heroes[0].auraNow, 'retaura', 'party entry aura is ignored');
  assert.equal(battle([{ cls: 'paladin', spec: 'ret', level: 5, main: true, neutralTraining: true }]).heroes[0].auraNow, 'devotion', 'before 10: Devotion');
  const two = battle([{ cls: 'paladin', spec: 'holy', level: 25, main: true }, { cls: 'paladin', spec: 'holy', level: 25 }]);
  assert.deepEqual(plain(two.heroes.map(h => h.auraNow)), ['concaura', 'devotion'], 'second Holy paladin: next aura of the spec');
  assert.deepEqual(plain(PC.auraList('ret', false, 10).map(e => [e.id, e.level])), [['devotion', 1], ['retaura', 16]], 'hero view: aura now and the next one greyed');
  assert.deepEqual(plain(PC.auraList('ret', false, 20).map(e => e.id)), ['retaura']);
  assert.deepEqual(plain(PC.auraList('prot', false, 30).map(e => e.id)), ['devotion']);
  assert.deepEqual(plain(PC.auraList('holy', true, 9).map(e => e.id)), ['devotion'], 'before 10 only Devotion');
  assert.ok(plain(B.permanentEffects('paladin', 'holy', false, 30)).some(e => e.id === 'concaura' && e.kind === 'aura'), 'shown with the permanent effects');
});

ok('resistance auras: one per spec (Holy Shadow 52, Retribution Frost 55, Protection Fire 58), first turn of every fight like a shout, no stacking, gone with the paladin', () => {
  const RA = ['shadowaura', 'frostaura', 'fireaura'];
  const run = party => { const st = battle(party); st.enemies.forEach(e => { e.hp = e.maxHp = 1e6; }); /* the fight outlasts every paladin's first turn */ let g = 0; const cast = []; const pals = st.heroes.filter(h => h.cls === 'paladin');
    while (!st.over && g++ < 40 && !pals.every(h => h.blessDone)) { B.step(st); st.events.forEach(e => { if (e.t === 'skill' && RA.includes(e.skill)) cast.push(e.skill); }); st.events.length = 0; } return { st, cast }; };
  withCap(() => {
    assert.deepEqual(plain(run([{ cls: 'paladin', spec: 'holy', level: 51, main: true }]).cast), [], 'not before 52');
    const ref = battle([{ cls: 'mage', spec: 'fire', level: 52, main: true }, { cls: 'warrior', spec: 'arms', level: 52 }]).heroes[1];
    const a = run([{ cls: 'paladin', spec: 'holy', level: 52, main: true }, { cls: 'warrior', spec: 'arms', level: 52 }]);
    assert.deepEqual(plain(a.cast), ['shadowaura'], 'Holy: Shadow at 52');
    const w = a.st.heroes[1];
    assert.equal(w.resist.shadow || 0, ((ref.resist && ref.resist.shadow) || 0) + 45, 'shadow +45');
    assert.equal(w.resist.fire || 0, (ref.resist && ref.resist.fire) || 0, 'only its school');
    assert.deepEqual(plain(run([{ cls: 'paladin', spec: 'ret', level: 54, main: true }]).cast), [], 'Retribution not before 55');
    assert.deepEqual(plain(run([{ cls: 'paladin', spec: 'ret', level: 55, main: true }]).cast), ['frostaura'], 'Retribution: Frost at 55');
    assert.deepEqual(plain(run([{ cls: 'paladin', spec: 'prot', level: 58, main: true }]).cast), ['fireaura'], 'Protection: Fire at 58');
    const r60 = run([{ cls: 'paladin', spec: 'holy', level: 60, main: true }]).st;
    assert.equal(r60.heroes[0].effects.find(f => f.kind === 'resaura').resAdd, 60, '+60 at 60');
    const two = run([{ cls: 'paladin', spec: 'holy', level: 60, main: true }, { cls: 'paladin', spec: 'holy', level: 60 }]);
    assert.deepEqual(plain(two.cast), ['shadowaura'], 'two Holy paladins: no stacking');
    const mix = run([{ cls: 'paladin', spec: 'holy', level: 60, main: true }, { cls: 'paladin', spec: 'prot', level: 60 }]);
    assert.deepEqual(plain(mix.cast).sort(), ['fireaura', 'shadowaura'], 'different specs: both auras');
    const p = a.st.heroes[0]; p.hp = 1; p.armor = 0; p.parryBase = 0; p.dodgeBase = 0; p.effects = p.effects.filter(f => f.kind !== 'divine' && f.kind !== 'bop');
    a.st.encLevel = p.level; for (let i = 0; i < 40 && p.hp > 0; i++) B.creatureSchools.damage(a.st, a.st.enemies[0], p, 9999, { type: 'phys', noMiss: true });
    assert.ok(p.hp <= 0); assert.equal(w.resist.shadow || 0, (ref.resist && ref.resist.shadow) || 0, 'resistance back when the paladin dies');
  });
});

ok('auras: Devotion adds armor; the aura goes when the paladin dies', () => {
  const ref = battle([{ cls: 'mage', spec: 'fire', level: 10, main: true }, { cls: 'warrior', spec: 'arms', level: 10 }]);
  const st = battle([{ cls: 'paladin', spec: 'ret', level: 10, main: true }, { cls: 'warrior', spec: 'arms', level: 10 }]);
  assert.ok(st.heroes[1].armor > ref.heroes[1].armor, 'Devotion Aura: more armor');
  const p = st.heroes[0]; p.hp = 1; p.armor = 0; p.parryBase = 0; p.dodgeBase = 0; for (let i = 0; i < 20 && p.hp > 0; i++) B.creatureSchools.damage(st, st.enemies[0], p, 999, { type: 'phys', noMiss: true });
  assert.ok(p.hp <= 0, 'paladin down');
  assert.deepEqual(auras(st.heroes[1]), [], 'aura removed when the paladin dies');
  assert.ok(Math.abs(st.heroes[1].armor - ref.heroes[1].armor) < 1e-9, 'armor back');
});

ok('blessings by role on the first paladin turn, no stacking from two paladins', () => {
  const st = battle([{ cls: 'paladin', spec: 'ret', level: 20, main: true }, { cls: 'warrior', spec: 'prot', level: 20 }, { cls: 'mage', spec: 'fire', level: 20 }, { cls: 'priest', spec: 'holy', level: 20 }, { cls: 'hunter', spec: 'mm', level: 20 }]);
  st.enemies.forEach(e => { e.hp = e.maxHp = 1e6; }); /* the fight must last until the paladin's first turn (6 s turns, owner 2026-12-13) */
  firstTurns(st, 12);
  const by = Object.fromEntries(st.heroes.filter(h => !h.pet).map(h => [h.cls, blessings(h)]));
  assert.deepEqual(by.warrior, ['bmight'], 'tank without Kings/Sanctuary: Might');
  assert.deepEqual(by.hunter, ['bmight'], 'hunter: Might');
  assert.deepEqual(by.paladin, ['bmight'], 'Retribution paladin: Might');
  assert.deepEqual(by.mage, ['bwisdom'], 'caster: Wisdom');
  assert.deepEqual(by.priest, ['bwisdom'], 'healer: Wisdom');
  const two = battle([{ cls: 'paladin', spec: 'ret', level: 30, main: true }, { cls: 'paladin', spec: 'holy', level: 30 }, { cls: 'warrior', spec: 'prot', level: 30 }, { cls: 'rogue', spec: 'combat', level: 30 }]);
  two.enemies.forEach(e => { e.hp = e.maxHp = 1e6; });
  firstTurns(two, 16);
  two.heroes.filter(h => !h.pet).forEach(h => { const b = blessings(h); assert.equal(new Set(b).size, b.length, h.cls + ' no duplicate blessing: ' + b); assert.equal(b.length, h.role === 'tank' ? 1 : 2, h.cls + ' one blessing from each paladin (no Salvation on the tank, Light only from 40): ' + b); });
  assert.ok(blessings(two.heroes[3]).includes('bsalv'), 'second paladin: Salvation for a damage dealer when there is a tank');
});

ok('seal: put on before the pull, so the first weapon swing already procs it', () => {
  const st = battle([{ cls: 'paladin', spec: 'ret', level: 2, main: true }], 'gnolls', 3);
  assert.equal(st.heroes[0].effects.find(f => f.kind === 'pseal').seal, 'crusader');
  withCap(() => assert.equal(battle([{ cls: 'paladin', spec: 'holy', level: 40, main: true }]).heroes[0].effects.find(f => f.kind === 'pseal').seal, 'sealwisdom', 'healer: Seal of Wisdom'));
});

ok('Exorcism, Turn Undead, Holy Wrath: only against undead and demons', () => {
  B.ENCOUNTERS.__pal_u = { name: 'u', place: 'u', type: 'group', size: 3, level: 25, enemies: ['skeletalHorror', 'skeletalHorror', 'skeletalHorror'] };
  B.ENCOUNTERS.__pal_h = { name: 'h', place: 'h', type: 'group', size: 3, level: 25, enemies: ['koboldVermin', 'koboldVermin', 'koboldVermin'] };
  const count = (enc, ids) => { const c = {}; for (let s = 1; s <= 6; s++) { const st = battle([{ cls: 'paladin', spec: 'ret', level: 25, main: true }, { cls: 'warrior', spec: 'prot', level: 25 }, { cls: 'priest', spec: 'holy', level: 25 }], enc, s); let g = 0; while (!st.over && g++ < 3000) { B.step(st); st.events.forEach(e => { if (e.t === 'skill' && e.src === st.heroes[0].id && ids.includes(e.skill)) c[e.skill] = (c[e.skill] || 0) + 1; }); st.events.length = 0; } } return c; };
  try {
    const u = count('__pal_u', ['exorcism', 'turnundead']), h = count('__pal_h', ['exorcism', 'turnundead']);
    assert.ok(u.exorcism > 0, 'Exorcism against skeletons: ' + JSON.stringify(u));
    assert.ok(u.turnundead > 0, 'Turn Undead against several skeletons: ' + JSON.stringify(u));
    assert.deepEqual(h, {}, 'never against humanoids');
  } finally { delete B.ENCOUNTERS.__pal_u; delete B.ENCOUNTERS.__pal_h; }
});

ok('Purify removes an enemy poison from an ally (synthetic poison, step 5 brings real ones)', () => {
  const st = battle([{ cls: 'paladin', spec: 'holy', level: 10, main: true }, { cls: 'warrior', spec: 'arms', level: 10 }]);
  const w = st.heroes[1], foe = st.enemies[0];
  w.effects.push({ kind: 'dot', poison: true, mult: 0.1, turns: 5, src: foe.id, name: 'Синтетический яд', icon: '☠' });
  let removed = false, g = 0;
  while (!st.over && g++ < 40 && !removed) { B.step(st); removed = st.events.some(e => e.t === 'skill' && e.skill === 'purify' && e.src === st.heroes[0].id); st.events.length = 0; }
  assert.ok(removed, 'Purify cast'); assert.ok(!w.effects.some(f => f.poison), 'poison gone');
});

ok('talents: three trees, tier 7 opens at 40 on the companion lines, lines valid to 60; unavailable talents are never taken', () => {
  for (const spec of ['holy', 'prot', 'ret']) {
    const R = B.specTalents.rules('paladin', spec), t7 = R.TREE.find(x => x.tier === 7);
    assert.ok(t7 && t7.active, spec + ': tier-7 ability talent');
    withCap(() => {
      assert.equal(R.line(39)[t7.id], undefined, spec); assert.equal(R.line(40)[t7.id], 1, spec + ': 31-point talent at 40');
      for (let l = 1; l <= 60; l++) assert.ok(R.validate(R.line(l), l).ok, spec + ' line ' + l);
      for (const x of R.TREE.filter(t => t.unavailable)) assert.equal(R.line(60)[x.id], undefined, 'unavailable: ' + x.id);
    });
  }
  assert.equal(B.specTalents.rules('paladin', 'holy').TREE.find(x => x.id === 'hshock').req, 'divinefavor');
  assert.equal(B.specTalents.rules('paladin', 'prot').TREE.find(x => x.id === 'holyshield').req, 'bsanct');
});

ok('battles without a paladin do not switch the paladin hooks on', () => {
  assert.ok(!battle([{ cls: 'warrior', spec: 'arms', level: 20, main: true }, { cls: 'priest', spec: 'holy', level: 20 }]).pal);
  assert.ok(battle([{ cls: 'paladin', spec: 'ret', level: 20, main: true }]).pal);
});

console.log('paladin classic: ' + n + ' checks ok');
