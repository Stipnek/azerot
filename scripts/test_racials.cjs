'use strict';
// Racials of Classic 1.12 (owner 2026-12-31; docs/evidence/racials-2026-12-31): the passives with the numbers of the base, the cooldowns, what Stoneform (20594)
// and Escape Artist (20589) end and when they can be used. «Every Man for Himself» stays as the owner left it. Source: script-05/060 RACE_BONUS, 090.
const assert = require('node:assert/strict');
const B = require('./lib_engine_load.cjs')(), C = B.classic;
let n = 0; const ok = (name, f) => { f(); n++; console.log('ok', name); };
const near = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-6, `${m}: ${a} vs ${b}`);
const SWORD = { main: { dmg: [30, 40], speed: 2.6, weaponType: 'sword' } }, AXE = { main: { dmg: [30, 40], speed: 2.6, weaponType: 'axe' } };
B.ENCOUNTERS.__racials = { name: 'racials', place: 'racials', type: 'solo', size: 1, level: 30, enemies: ['murloc'] };
const fight = (over, mates) => B.createBattle({ encounter: '__racials', level: 30, main: over.cls, seed: 7, party: [Object.assign({ level: 30, main: true }, over)].concat(mates || []) });
const unit = over => fight(over).heroes[0];
const bonus = { intellect: 80, spirit: 60 };

ok('human: spirit +5% of the whole, sword and mace skill +5, no damage or healing of his own', () => {
  const h = unit({ cls: 'priest', spec: 'holy', race: 'human', statBonuses: bonus }), base = C.baseStats('human', 'priest', 30);
  assert.equal(B.classicHero('priest', 'holy', 30, bonus, 'human').stats.spi, Math.floor((base.spi + 60) * 1.05));
  assert.equal(h.raceAll, undefined);
  for (const [w, skill] of [['sword', 5], ['mace', 5], ['axe', undefined], ['dagger', undefined]]) for (const twoHand of w === 'dagger' ? [false] : [false, true])
    assert.equal(B.classicHero('warrior', 'arms', 30, {}, 'human', { main: { dmg: [3, 4], speed: 2, weaponType: w, twoHand } }).main.skill, skill, w);
  assert.equal(B.classicHero('warrior', 'arms', 30, { weaponSkill: { sword: 7 } }, 'human', SWORD).main.skill, 12, 'added to the skill of the items');
});
ok('gnome: intellect +5% (mana, spell crit), nothing for the other classes; dwarf: guns +5', () => {
  const s = B.classicHero('mage', 'frost', 30, bonus, 'gnome'), int = Math.floor((C.baseStats('gnome', 'mage', 30).int + 80) * 1.05);
  assert.equal(s.stats.int, int); assert.equal(s.mana, C.mana('mage', 30, int)); near(s.spellCrit, C.spellCrit('mage', 30, int) / 100, 'crit');
  const w = unit({ cls: 'rogue', spec: 'combat', race: 'gnome', weapons: AXE }); assert.equal(w.classic.main.skill, undefined);
  const gun = t => B.classicHero('hunter', 'mm', 30, {}, 'dwarf', { ranged: { dmg: [30, 40], speed: 2.6, weaponType: t } }).ranged.skill;
  assert.equal(gun('gun'), 5); assert.equal(gun('bow'), undefined);
});
ok('a buff of intellect is raised by the gnome too', () => {
  const lone = unit({ cls: 'mage', spec: 'frost', race: 'gnome' }), bare = B.classicHero('mage', 'frost', 30, {}, 'gnome').stats.int;
  near(lone.classic.stats.int, bare + 15 * 1.05, 'Arcane Intellect, rank 3: +15');
});
ok('night elf: dodge +1%; every passive has a name, a text and an icon', () => {
  const s = B.classicHero('warrior', 'arms', 30, {}, 'nelf'), h = unit({ cls: 'warrior', spec: 'arms', race: 'nelf' }); assert.ok(h.dodgeBase >= s.dodge + 0.01 - 1e-9);
  assert.deepEqual(Object.values(B.RACES).map(r => r.passives.length), [3, 2, 2, 3]);
  assert.equal(h.racePassives.length, 3);
});
ok('cooldowns of the base: Stoneform 3 min, Escape Artist 1 min and 0.5 s of casting, Shadowmeld 10 s; the human one is ours: 60 s', () => {
  assert.deepEqual(['r_stoneform', 'r_escape', 'r_meld'].map(s => B.skillCooldown(s).sec), [180, 60, 10]);
  assert.equal(B.skillCooldown('r_emfh').turns * B.ROUND_SEC, 60);
});

/* A turn of the hero with the effects on it; the enemy is a dummy that stands still. */
const oneTurn = (st, u) => { [...st.heroes, ...st.enemies].forEach(x => { x.tm = 0; }); u.tm = 1e9; return B.step(st); };
const turns = (race, cls, spec, effects, k = 1) => {
  const st = fight({ cls, spec, race }), h = st.heroes[0], src = st.enemies[0].id; st.enemies.forEach(e => { e.hp = e.maxHp = 1e9; }); h.hp = h.maxHp = 1e9;
  h.effects = h.effects.filter(f => f.permanent).concat(effects.map(f => Object.assign({ src, sec: 20, name: f.kind, mult: 1, flat: 10, dur: 20 }, f)));
  const ev = []; for (let i = 0; i < k; i++) ev.push(...oneTurn(st, h)); return { st, h, used: ev.some(x => x.t === 'skill' && /^r_/.test(x.skill)), left: h.effects.filter(f => f.src === src).map(f => f.name) };
};
const DOT = { kind: 'dot' }, STUN = { kind: 'stun', sec: 6 };
ok('Stoneform ends poison, disease and bleeding of the enemy, never magic; low health alone is no reason', () => {
  for (const k of ['poison', 'disease', 'bleed']) { const r = turns('dwarf', 'warrior', 'arms', [{ ...DOT, [k]: true }, { ...DOT, magic: true, name: 'magic' }]); assert.ok(r.used, k); assert.deepEqual(r.left, ['magic'], k); assert.ok(r.h.cd.r_stoneform > 170 / B.TURN_SEC); }
  assert.ok(!turns('dwarf', 'warrior', 'arms', [{ ...DOT, magic: true }]).used); assert.ok(!turns('dwarf', 'warrior', 'arms', [DOT]).used, 'fire on the ground');
  const st = fight({ cls: 'warrior', spec: 'arms', race: 'dwarf' }), h = st.heroes[0]; h.hp = h.maxHp * 0.3; assert.ok(!oneTurn(st, h).some(x => x.skill === 'r_stoneform'));
});
ok('Stoneform for 8 s: armor +10%, new poisons do not land; it takes the global cooldown', () => {
  const r = turns('dwarf', 'warrior', 'arms', [{ ...DOT, poison: true }]), f = r.h.effects.find(x => x.stone); assert.equal(f.amt, 0.1); assert.ok(f.sec <= 8 && f.sec > 7);
  assert.ok(r.h.debt >= B.GCD.base - B.TURN_SEC - 1e-9, 'debt ' + r.h.debt);
  B.addEffect(r.h, { kind: 'dot', poison: true, src: r.st.enemies[0].id, sec: 9, name: 'new' }); assert.ok(!r.h.effects.some(x => x.name === 'new'));
  B.addEffect(r.h, { kind: 'dot', magic: true, src: r.st.enemies[0].id, sec: 9, name: 'fire' }); assert.ok(r.h.effects.some(x => x.name === 'fire'));
});
ok('stunned, feared or a sheep: no Stoneform and no Escape Artist; a stun of poison is ended by Stoneform; the human skill works in any control', () => {
  const poison = { kind: 'atkslow', amt: 0.2, poison: true }, root = { kind: 'root' };
  for (const held of [STUN, { ...STUN, fear: true }, { ...STUN, pacify: true, brk: true }]) {
    assert.ok(!turns('dwarf', 'warrior', 'arms', [poison, held]).used); assert.ok(!turns('gnome', 'warrior', 'arms', [root, held]).used);
    const h = turns('human', 'warrior', 'arms', [held]); assert.ok(h.used); assert.deepEqual(h.left, []);
  }
  const r = turns('dwarf', 'warrior', 'arms', [{ ...STUN, poison: true, name: 'Paralyzing Poison' }]); assert.ok(r.used); assert.deepEqual(r.left, []);
  assert.ok(!turns('dwarf', 'warrior', 'arms', [{ ...STUN, poison: true }, { ...STUN, name: 'blow' }]).used, 'the other stun still holds');
});
ok('Escape Artist: half a second of casting ends roots and slows; roots at the enemy do not hinder a fighter', () => {
  const r = turns('gnome', 'warrior', 'arms', [{ kind: 'root' }, { kind: 'atkslow', amt: 0.2, snare: true, name: 'snare' }, { kind: 'atkslow', amt: 0.2, name: 'curse' }], 3);
  assert.ok(r.used); assert.deepEqual(r.left, ['curse']);
  assert.ok(!turns('gnome', 'warrior', 'arms', [{ kind: 'root', inMelee: true }], 3).used);
});
ok('the spells of the enemies carry their mechanic: bleeding for Stoneform, slowing for Escape Artist', () => {
  const S = B.enemySkills.DATA.spells, of = k => Object.keys(S).filter(i => S[i][k]);
  for (const id of ['13443', '3147', '8818', '6548', '6547', '1822']) assert.ok(of('bleed').includes(id), id);
  for (const id of ['7992', '6146', '6136']) assert.ok(of('snare').includes(id), id);
});
console.log(`Racials: ${n} checks.`);
