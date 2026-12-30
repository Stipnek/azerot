'use strict';
// Owner 2026-12-30: every Classic talent works; one stays closed only while its ability is missing from the game or waits for the owner's
// adaptation, and the player reads why. Numbers: Wowhead Classic tooltips. Range talents lengthen the enemy's run (APPROACH, 160).
const assert = require('node:assert/strict');
const B = require('./lib_engine_load.cjs')();
let n = 0; const ok = (name, f) => { f(); n++; console.log('ok', name); };
const near = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-6, (m || '') + ' ' + a + ' != ' + b);
B.ENCOUNTERS.__tc = { name: 'tc', place: 'tc', type: 'solo', size: 1, level: 30, enemies: ['riverpawRunt'] };
const battle = (party, seed, enemies) => { B.ENCOUNTERS.__tc.level = party[0].level; B.ENCOUNTERS.__tc.enemies = enemies || ['riverpawRunt']; return B.createBattle({ encounter: '__tc', level: party[0].level, main: party[0].cls, seed: seed || 7, party }); };
const bow = { ranged: { dmg: [6, 12], speed: 2.8, weaponType: 'bow', twoHand: false } };
const hero = (cls, spec, level, talents, extra) => Object.assign({ cls, spec, level, main: true, talents }, extra || {});

/* Waiting for the owner's adaptation (questions of 2026-12-30): shrink this list, never grow it silently. */
const CLOSED = { 'priest:disc': ['impmanaburn'], 'hunter:bm': ['impeyes', 'bestialswift'], 'hunter:mm': ['impscorpid'], 'hunter:surv': ['impfeign'],
  'warlock:demo': ['impsubjugate', 'impfirestone', 'impspellstone'], 'rogue:combat': ['impsprint'], 'rogue:subt': ['deception'] };
ok('only the listed talents are closed, each with a reason; every other has a text', () => {
  for (const cls in B.CLASSES) for (const spec in B.CLASSES[cls].specs) {
    const R = B.specTalents.rules(cls, spec); if (!R) continue;
    assert.deepEqual([...R.TREE.filter(x => x.unavailable).map(x => x.id)], CLOSED[cls + ':' + spec] || [], cls + ':' + spec);
    for (const x of R.TREE) assert.ok(x.unavailable ? x.note : x.text, cls + ':' + spec + ':' + x.id);
  }
});

ok('range talents: the enemy runs farther to the caster', () => {
  const run = p => { const st = battle([p]); for (let i = 0; i < 60 && !st.enemies[0].run; i++) B.step(st); return st.enemies[0].run; };
  for (const [cls, spec, full, extra] of [
    ['mage', 'fire', { impfireball: 5, flamethrowing: 2 }, 6], ['mage', 'frost', { impfrostbolt: 5, elemprecision: 3, frostbite: 3, impfrostnova: 2, permafrost: 2, arcticreach: 2 }, 6],
    ['warlock', 'aff', { impcorruption: 5, impdrainlife: 5, impagony: 3, amplify: 1, felconc: 1, grimreach: 2 }, 6], ['warlock', 'destro', { impshadowbolt: 5, bane: 5, shadowburn: 1, devastation: 5, destreach: 2 }, 6],
    ['hunter', 'mm', { efficiency: 5, lethalshots: 5, hawkeye: 3 }, 6]]) {
    const x = cls === 'hunter' ? { weapons: bow, race: 'dwarf' } : cls === 'warlock' ? { pet: 'imp' } : {};
    const st = battle([hero(cls, spec, 40, full, x)]); near(st.heroes[0].reach, extra / 30, cls + ':' + spec + ' reach');
    if (cls === 'hunter') continue; /* the pet holds the enemy at the start */
    near(run(hero(cls, spec, 40, full, x)) - run(hero(cls, spec, 40, {}, x)), extra / 8, cls + ':' + spec + ' seconds of running');
  }
});

ok('Iron Will, Unbreakable Will, Unyielding Faith: the enemy\'s control fails with the Classic chance; other mechanics do not', () => {
  const S = B.enemySkills.DATA.spells;
  const share = (p, id) => { let hit = 0; const N = 1500; const st = battle([p], 11, ['riverpawRunt']), h = st.heroes[0], e = st.enemies[0];
    for (let i = 0; i < N; i++) { h.effects = h.effects.filter(f => f.kind !== 'stun' && f.kind !== 'fsilence'); h.dr = {}; h.hp = h.maxHp; h.missProbe = 0; B.enemySkills.apply(st, e, Object.assign({}, S[id], { effects: S[id].effects.filter(x => ['stun', 'fear', 'silence'].includes(x.type)) }), h, id); if (h.effects.some(f => f.kind === 'stun' || f.kind === 'fsilence')) hit++; }
    return hit / N; };
  const cases = [['warrior', 'prot', { shieldspec: 5, ironwill: 5 }, 8646, 0.85], ['priest', 'disc', { unbreakable: 5 }, 8646, 0.85], ['priest', 'disc', { unbreakable: 5 }, 7399, 0.85],
    ['priest', 'disc', { unbreakable: 5 }, 6726, 0.85], ['paladin', 'holy', { divintellect: 5, spiritualfocus: 5, unyieldingfaith: 2 }, 7399, 0.90], ['warrior', 'prot', { shieldspec: 5, ironwill: 5 }, 7399, 1], ['priest', 'disc', { unbreakable: 5 }, 700, 1]];
  for (const [cls, spec, T, id, k] of cases) { const a = share(hero(cls, spec, 30, T), id), b = share(hero(cls, spec, 30, {}), id); assert.ok(Math.abs(a / b - k) < 0.035, cls + ' ' + id + ': ' + a + ' / ' + b); }
});

ok('Furor and Improved Enrage: a healer who turns bear gets 10 rage, Enrage adds 10 at once', () => {
  const T = { furor: 5, impenrage: 2 };
  const go = talents => { const st = battle([hero('druid', 'resto', 30, talents, { prep: { backup: 'tank' } }), { cls: 'warrior', spec: 'prot', level: 30 }]), h = st.heroes[0]; st.heroes[1].hp = 0; h.inTurn = false; assert.ok(B.druidBackup(st, h), 'turned bear'); return h.rage; };
  near(go(T), 10, 'Furor 5/5'); near(go({}), 0, 'without it');
  const enrage = talents => { const st = battle([hero('druid', 'resto', 30, talents, { prep: { backup: 'tank' } }), { cls: 'warrior', spec: 'prot', level: 30 }]), h = st.heroes[0]; st.heroes[1].hp = 0; B.druidBackup(st, h);
    for (let i = 0; i < 40; i++) { B.step(st); if (h.effects.some(f => f.kind === 'ragegen')) return h.rage; } return NaN; };
  const more = enrage(T) - enrage({ furor: 5, impmotw: 5 }); assert.ok(Math.abs(more - 10) < 0.5, 'Improved Enrage 2/2: ' + more); /* the blow of the same turn differs a little with the attributes of Mark of the Wild */
});

ok('Improved Kick: 2 s of silence after the lock', () => {
  const secs = T => { for (let s = 1; s < 40; s++) { const st = battle([hero('rogue', 'combat', 40, T)], s, ['murlocOracle']); for (let i = 0; i < 80; i++) { B.step(st); const f = st.enemies[0].effects.find(x => x.kind === 'silence'); if (f) return f.sec; } } return 0; };
  const a = secs({ impgouge: 3, impsinister: 2, precision: 5, deflection: 5, impkick: 2 }), b = secs({}); assert.ok(b > 0 && a - b > 1.5, a + ' vs ' + b);
});

ok('Aftermath: Destruction spells sometimes halve the run for 5 s', () => {
  let seen = null;
  for (let s = 1; s < 60 && !seen; s++) { const st = battle([hero('warlock', 'destro', 30, { impshadowbolt: 5, aftermath: 5 }, { pet: 'imp' })], s); for (let i = 0; i < 60 && !seen; i++) { B.step(st); seen = st.enemies[0].effects.find(x => x.name === 'Последствия'); } }
  assert.ok(seen && seen.slowPct === 50 && seen.move && seen.amt === 0);
});
console.log('Talent coverage tests passed: ' + n);
