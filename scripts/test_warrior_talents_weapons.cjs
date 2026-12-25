'use strict';
// 2026-12-04 (owner: «всё что можно сделать уже делай», «сделать типы оружия»): warrior talents on mechanics the game already has,
// weapon types on heroes and the Classic weapon specializations of the Arms tree.
const assert = require('node:assert/strict');
const B = require('./lib_engine_load.cjs')();
const { green } = require('./lib_green_outfit.cjs');
const plain = x => JSON.parse(JSON.stringify(x));
let n = 0; const ok = (name, f) => { f(); n++; console.log('ok', name); };
const battle = (party, enc, seed) => B.createBattle({ encounter: enc || 'gnolls', level: party[0].level, seed: seed || 7, party: green(party) });
const run = (st, f) => { let g = 0; while (!st.over && g++ < 4000) { B.step(st); if (f) f(st.events); st.events.length = 0; } };

ok('no closed warrior node left among the talents with a mechanic in the game', () => {
  assert.deepEqual(plain(B.armsIntegrated.CONFIG.unavailable), []);
  const closed = ['fury', 'prot'].flatMap(s => B.specTalents.rules('warrior', s).TREE.filter(x => x.unavailable).map(x => x.id)).sort();
  assert.deepEqual(closed, ['ironwill'], 'only Iron Will waits for its mechanic (Improved Berserker Rage opened with Berserker Rage 32, owner 2026-12-10)');
});
ok('Improved Sunder Armor: −1/2/3 rage', () => {
  const t = { shieldspec: 5, toughness: 5, defiance: 5, impsunder: 3 };
  const h = battle([{ cls: 'warrior', spec: 'prot', level: 30, main: true, talents: t }]).heroes[0];
  h.rage = 100; assert.equal(B.rageCost(h, 'sunder'), B.RAGE_COST.sunder - 3);
});
ok('Battle Shout (E4b, owner 2026-12-14): every warrior shouts at the start of the fight for no rage; the party keeps the strongest shout, melee attack power of the rank x (1 + 5% per Improved Battle Shout rank)', () => {
  const t = { boomingvoice: 5, impdemo: 5, impbattleshout: 5 };
  const st = battle([{ cls: 'warrior', spec: 'prot', level: 30 }, { cls: 'warrior', spec: 'fury', level: 30, main: true, talents: t }, { cls: 'mage', spec: 'fire', level: 30 }]);
  const r = B.resourceRank('battleshout', 30), base = Math.ceil(r.ap.base + r.ap.perLevel * (Math.min(30, r.ap.to) - r.ap.from)); /* rank 3: 55 at 22, +0.5 a level */
  assert.equal(base, 59); const ap = Math.floor(base * 1.25);
  st.heroes.forEach(h => { const f = h.effects.filter(x => x.kind === 'bshout'); assert.equal(f.length, 1, h.cls); assert.equal(f[0].ap, ap); assert.equal(f[0].src, st.heroes[1].id, 'the talented warrior\'s shout'); assert.equal(f[0].sec, 120 * 1.5, 'Booming Voice: +50%'); assert.equal(h.rage || 0, 0, 'no rage spent'); });
  const w = st.heroes[0]; assert.equal(B.meleeAP(w), w.classic.ap + ap, 'shout attack power goes into the blow');
  const solo = battle([{ cls: 'warrior', spec: 'fury', level: 30, main: true }]).heroes[0].effects.find(x => x.kind === 'bshout');
  assert.ok(solo && solo.ap === base && solo.sec === 120, 'a warrior alone shouts too');
});
ok('Booming Voice + Improved Demoralizing Shout: attack power reduction x1.4 and 30 s x1.5 at 5/5', () => {
  const t = { boomingvoice: 5, impdemo: 5 }; let seen = 0;
  const r = B.resourceRank('demoshout', 20), x = Math.floor(Math.ceil(r.ap.base + r.ap.perLevel * (20 - r.ap.from)) * 1.4);
  for (let s = 0; s < 12 && !seen; s++) {
    B.ENCOUNTERS.__ds = { name: 'ds', place: 'ds', type: 'solo', size: 1, level: 20, enemies: ['riverpawRunt', 'riverpawRunt', 'riverpawRunt'] };
    const st = battle([{ cls: 'warrior', spec: 'fury', level: 20, main: true, talents: t }], '__ds', s * 7919 + 13);
    run(st, ev => { if (ev.some(e => e.t === 'skill' && e.skill === 'demoshout')) st.enemies.forEach(e => { const w = e.effects.find(f => f.kind === 'demo'); if (w && w.sec === 45) { seen++; assert.equal(w.ap, x); assert.ok(!e.effects.some(f => f.kind === 'weak'), 'not the paladin weakness'); } }); });
  }
  assert.ok(seen > 0, 'demoralizing shout with the talents seen');
});
ok('weapon types: class starter weapon by default, the main hero\'s equipped type, null without a weapon', () => {
  assert.deepEqual(Object.keys(plain(B.HERO_WEAPON)).sort(), Object.keys(plain(B.CLASSES)).sort());
  const st = battle([{ cls: 'warrior', spec: 'arms', level: 20, main: true, weapon: 'axe' }, { cls: 'priest', spec: 'holy', level: 20 }, { cls: 'mage', spec: 'fire', level: 20, weapon: null }]);
  assert.deepEqual(plain(st.heroes.map(h => h.weapon)), ['axe', 'mace', null]);
  assert.equal(battle([{ cls: 'rogue', spec: 'combat', level: 20, main: true, weapon: 'laser' }]).heroes[0].weapon, 'dagger', 'unknown type falls back');
});
const arms = (weapon, extra, seed, L) => {
  const t = Object.assign({ ihs: 3, deflection: 5, imprend: 3, tactical: 5, deepwounds: 3, impoverpower: 2 }, extra);
  B.ENCOUNTERS.__wp = { name: 'wp', place: 'wp', type: 'solo', size: 1, level: L || 35, enemies: ['riverpawRunt', 'riverpawRunt'] };
  const st = battle([{ cls: 'warrior', spec: 'arms', level: L || 35, main: true, proto: 'arms', integratedArms: true, talents: t, weapon }], '__wp', seed);
  assert.equal(st.protoErrors, undefined); return st;
};
ok('Axe and Polearm Specialization: +1% crit per rank only with that weapon', () => {
  B.setTestCap(60);
  try {
    const base = arms('axe', {}).heroes[0].crit;
    assert.ok(Math.abs(arms('axe', { axe: 5 }).heroes[0].crit - base - 0.05) < 1e-9);
    assert.equal(arms('sword', { axe: 5 }).heroes[0].crit, arms('sword', {}).heroes[0].crit);
  } finally { B.setTestCap(0); }
});
ok('Sword Specialization: extra swings with a sword only; Mace Specialization: stuns with a mace only', () => {
  B.setTestCap(60);
  try {
    const count = (weapon, tal, proc) => { let c = 0; for (let s = 0; s < 40; s++) { const st = arms(weapon, tal, s * 7919 + 13); run(st, ev => { c += ev.filter(e => e.t === 'proc' && e.proc === proc).length; }); } return c; };
    assert.ok(count('sword', { sword: 5 }, 'swordspec') > 0); assert.equal(count('axe', { sword: 5 }, 'swordspec'), 0);
    assert.ok(count('mace', { mace: 5 }, 'macespec') > 0); assert.equal(count('sword', { mace: 5 }, 'macespec'), 0);
  } finally { B.setTestCap(0); }
});
ok('Improved Overpower: more Overpower crits', () => {
  B.setTestCap(60);
  try {
    const crits = tal => { let c = 0, all = 0; for (let s = 0; s < 100; s++) { const st = arms('sword', tal, s * 7919 + 13); const id = st.heroes[0].id; let op = false; run(st, ev => { ev.forEach(e => { if (e.t === 'skill' && e.skill === 'overpower' && e.src === id) op = true; else if (op && e.t === 'dmg' && e.src === id) { all++; c += e.crit ? 1 : 0; op = false; } }); }); } return [c, all]; };
    // 100 fights: Battle Shout in combat (owner 2026-12-13) takes one warrior turn, Overpower comes a little less often.
    const [c0, a0] = crits({ impoverpower: 0 }), [c2, a2] = crits({});
    assert.ok(a0 > 20 && a2 > 20, a0 + '/' + a2);
    assert.ok(c2 / a2 > c0 / a0 + 0.2, c0 + '/' + a0 + ' vs ' + c2 + '/' + a2);
  } finally { B.setTestCap(0); }
});
ok('Improved Hamstring roots; Disarm weakens an armed enemy; Shield Bash locks the school for 6 s, Improved adds 3 s of silence', () => {
  B.setTestCap(60);
  try {
    let roots = 0;
    for (let s = 0; s < 400; s++) { const st = arms('sword', { imphamstring: 3, twohand: 4 }, s * 7919 + 13, 37); st.heroes[0].skills = st.heroes[0].skills.filter(x => !['whirlwind', 'heroicstrike', 'thunder', 'slam'].includes(x)); /* Э4б: сухожилия — дешёвый удар после Мощного удара; Вихрь (36) против двух врагов, а в зелёном комплекте (ярость от 50) Удар героя и Удар грома вытесняют Подрезать сухожилия; проверяем только талант */ run(st, () => { st.enemies.forEach(e => { if (e.effects.some(f => f.kind === 'root' && f.name === B.SKILLS.hamstring.name && f.sec === 5)) roots++; }); }); }
    assert.ok(roots > 0, 'root from Improved Hamstring');
  } finally { B.setTestCap(0); }
  const t = { shieldspec: 5, toughness: 5, defiance: 5, impdisarm: 3, imptaunt: 2, concussion: 1, impshieldbash: 2 };
  let disarms = 0, sil6 = 0, sil9 = 0; /* owner 2026-12-23: the silence of the talent begins after the lock of the school */
  for (let s = 0; s < 40; s++) {
    B.ENCOUNTERS.__pb = { name: 'pb', place: 'pb', type: 'solo', size: 1, level: 32, enemies: ['skeletalHorror', 'skeletalHorror', 'starvingDireWolf'] };
    const st = battle([{ cls: 'warrior', spec: 'prot', level: 32, main: true, talents: t }], '__pb', s * 7919 + 13);
    st.enemies[0].ai = 'mystic';
    run(st, ev => { if (ev.some(e => e.t === 'skill' && e.skill === 'disarm')) disarms++;
      if (ev.some(e => e.t === 'skill' && e.skill === 'shieldbash')) st.enemies.forEach(e => { const f = e.effects.find(x => x.kind === 'silence'); if (f && f.sec === 6) sil6++; if (f && f.sec === 9) sil9++; }); });
  }
  assert.ok(disarms > 0, 'the armed skeletons are disarmed'); assert.ok(sil9 > 0 && sil6 === 0, 'lock 6 s + silence 3 s: ' + [sil6, sil9]);
  { // an armed enemy: Disarm 10 + 3 s, its main hand hits for 40%, its weapon skills are locked
    const SP = require('../src/generated/classic-creature-spells.json').enemies;
    assert.ok(SP.pillager.weapon || SP.looter.weapon, 'armed enemies in the data'); assert.ok(!SP.youngGoretusk.weapon, 'a boar holds nothing');
    B.ENCOUNTERS.__pb = { name: 'pb', place: 'pb', type: 'solo', size: 1, level: 32, enemies: ['looter', 'looter'] };
    let seen = 0; const hits = { on: [], off: [] };
    for (let s = 0; s < 30; s++) {
      const st = battle([{ cls: 'warrior', spec: 'prot', level: 32, main: true, talents: t }], '__pb', s * 7919 + 13); st.enemies.forEach(e => { e.maxHp *= 20; e.hp = e.maxHp; }); let g = 0;
      const h = st.heroes[0]; h.hp = h.maxHp *= 20;
      while (!st.over && g++ < 120 / B.TURN_SEC) { const was = st.enemies.map(e => e.effects.some(f => f.kind === 'disarm')); const ev = B.step(st);
        if (ev.some(e => e.t === 'skill' && e.skill === 'disarm')) { if (ev.some(e => e.t === 'dmg' && !e.auto && (e.miss || e.dodge))) continue; /* Disarm needs a hit, as in Classic */ seen++; assert.ok(st.enemies.some(e => e.effects.some(f => f.kind === 'disarm' && f.sec >= 13 - 1e-9)), 'Improved Disarm: 13 s'); }
        ev.filter(e => e.t === 'dmg' && e.auto && !e.crit && !e.blocked && e.amt > 0).forEach(e => { const i = st.enemies.findIndex(x => x.id === e.src); if (i >= 0) hits[was[i] ? 'on' : 'off'].push(e.amt); }); }
    }
    const avg = a => a.reduce((x, y) => x + y, 0) / a.length, k = avg(hits.on) / avg(hits.off);
    assert.ok(seen > 0 && hits.on.length > 40, 'Disarm used: ' + seen); assert.ok(Math.abs(k - 0.4) < 0.06, 'a disarmed enemy hits for 40%: ' + k.toFixed(2));
  }
});
ok('Intercept (Classic 30): charge an enemy on a healer or ranged ally, stun it for 3 s, not before 30, never a boss', () => {
  assert.ok(!battle([{ cls: 'warrior', spec: 'fury', level: 29, main: true }]).heroes[0].skills.includes('intercept'));
  for (const spec of ['arms', 'fury', 'prot']) assert.ok(battle([{ cls: 'warrior', spec, level: 30, main: true }]).heroes[0].skills.includes('intercept'), spec);
  let casts = 0;
  for (let s = 0; s < 30; s++) {
    B.ENCOUNTERS.__ic = { name: 'ic', place: 'ic', type: 'group', size: 3, level: 30, enemies: ['skeletalHorror', 'skeletalHorror', 'starvingDireWolf', 'starvingDireWolf'] };
    const st = battle([{ cls: 'warrior', spec: 'fury', level: 30, main: true }, { cls: 'priest', spec: 'holy', level: 30 }, { cls: 'mage', spec: 'fire', level: 30 }], '__ic', s * 7919 + 13);
    const w = st.heroes[0];
    run(st, ev => { ev.filter(e => e.t === 'skill' && e.skill === 'intercept' && e.src === w.id).forEach(() => { casts++;
      const hit = st.enemies.filter(e => e.effects.some(f => f.kind === 'stun' && f.name === B.SKILLS.intercept.name));
      assert.ok(hit.length <= 1 && hit.every(e => !e.boss)); }); });
  }
  assert.ok(casts > 0, 'Intercept used');
});
console.log('warrior talents and weapons passed: ' + n);
