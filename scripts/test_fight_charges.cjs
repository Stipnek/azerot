'use strict';
/* Owner 2026-12-06: Lay on Hands, Divine Protection and Divine Shield recharge by fights (5 / 2 / 2), not every fight.
   Engine: an uncharged skill is unavailable for the whole fight. UI: the per-character counter (fightCharges) is cleaned on load and settled after each non-training fight. Synthetic data only. */
const vm = require('node:vm'), assert = require('node:assert/strict');
const load = require('./lib_engine_load.cjs'), B = load();
const plain = x => JSON.parse(JSON.stringify(x));
assert.deepEqual(plain(B.paladinClassic.FIGHT_CHARGE), { layhands: 5, divprot: 2, divshield: 2 });
B.setTestCap(60);
try {
  const party = fc => [{ key: 'me', cls: 'paladin', spec: 'holy', level: 40, main: true, fightCharges: fc }, { key: 'g1', cls: 'warrior', spec: 'prot', level: 40 }];
  let st = B.createBattle({ encounter: 'gnolls', level: 40, seed: 3, party: party({ layhands: { have: 2, need: 5 } }) });
  const p = st.heroes[0];
  assert.equal(p.pkey, 'me'); assert.equal(st.heroes[1].pkey, 'g1');
  assert.ok(p.skills.includes('layhands') && p.cd.layhands >= 900, 'uncharged Lay on Hands is on a fight-long cooldown');
  assert.deepEqual(plain(p.charging), { layhands: { have: 2, need: 5 } });
  assert.ok(!p.cd.divprot && !p.cd.divshield, 'charged skills stay ready');
  /* the AI does not cast it: friend below 20% */
  const w = st.heroes[1]; w.hp = Math.round(w.maxHp * 0.1); const hpBefore = w.hp;
  for (let i = 0; i < 12 / B.TURN_SEC && !st.over; i++) { B.step(st); if (st.events.some(e => e.t === 'skill' && e.skill === 'layhands')) assert.fail('cast while charging'); st.events.length = 0; }
  st = B.createBattle({ encounter: 'gnolls', level: 40, seed: 3, party: party(undefined) });
  assert.ok(!st.heroes[0].cd.layhands && !st.heroes[0].charging, 'no counter: ready');
} finally { B.setTestCap(0); }
/* UI helpers */
const src = load.source('src/scripts/script-06.txt');
const a = src.indexOf('  function fightChargeCfg()'), b = src.indexOf('  function fightChargeText(', a);
assert.ok(a > 0 && b > a, 'fight charge helpers');
const c = { B: { FIGHT_CHARGE: B.FIGHT_CHARGE, ultimate: B.ultimate }, S: { hero: {} } }; vm.createContext(c); vm.runInContext(src.slice(a, b) + src.slice(src.indexOf('  function fightChargeRule('), src.indexOf('  function fightChargeStyle(')), c);
const run = x => vm.runInContext(x, c);
assert.deepEqual(plain(run("cleanFightCharges({me:{layhands:2,divprot:5,x:1},g:{divshield:-1},bad:[1],h:{divshield:1.5}})")), { me: { layhands: 2 } }, 'clean keeps valid partial counts only');
assert.deepEqual(plain(run("cleanFightCharges(null)")), {});
c.S.hero.fightCharges = { me: { layhands: 2 } };
assert.deepEqual(plain(run("fightCharge('me','layhands')")), { have: 2, need: 5 });
assert.deepEqual(plain(run("fightCharge('g1','divprot')")), { have: 2, need: 2 });
assert.deepEqual(plain(run("fightChargesArg('me')")), { layhands: { have: 2, need: 5 } });
assert.equal(run("fightChargesArg('g1')"), undefined);
assert.equal(run("fightChargeRule('layhands')"), 'раз в 5 боёв'); assert.equal(run("fightChargeRule('divprot')"), 'раз в 2 боя'); assert.equal(run("fightChargeRule('holylight')"), '');
const hero = (cd, charging, skills = ['layhands', 'divprot']) => ({ pkey: 'me', skills, cd, charging });
const settle = (st, fc) => { c.S.hero.fightCharges = fc; c.st = st; const changed = run('settleFightCharges(st)'); return [changed, plain(c.S.hero.fightCharges)]; };
assert.deepEqual(settle({ heroes: [hero({ layhands: 95 }, undefined)] }, {}), [true, { me: { layhands: 0 } }], 'used: counter restarts');
assert.deepEqual(settle({ heroes: [hero({ layhands: 990 }, { layhands: { have: 2, need: 5 } })] }, { me: { layhands: 2 } }), [true, { me: { layhands: 3 } }], 'charging: +1 per fight');
assert.deepEqual(settle({ heroes: [hero({ layhands: 990 }, { layhands: { have: 4, need: 5 } })] }, { me: { layhands: 4 } }), [true, {}], 'fifth fight: charged, record removed');
assert.deepEqual(settle({ heroes: [hero({ divprot: 97, layhands: 990 }, { layhands: { have: 3, need: 5 } })] }, { me: { layhands: 3 } }), [true, { me: { layhands: 4, divprot: 0 } }], 'each skill counts on its own');
assert.deepEqual(settle({ heroes: [hero({}, undefined, ['holylight'])] }, { me: { layhands: 3 } }), [false, { me: { layhands: 3 } }], 'a hero below the unlock level keeps the counter');
/* The ultimates of the named legends (owner 2027-01-01): once in five fights, all eight */
for (const [cls, spec, id] of [['paladin', 'holy', 'ultraise'], ['hunter', 'mm', 'ulthunt'], ['mage', 'frost', 'ultstorm'], ['priest', 'holy', 'ultstars'], ['warlock', 'destro', 'ultinfernal'], ['warrior', 'prot', 'ultavatar'], ['rogue', 'subt', 'ultshade'], ['druid', 'balance', 'ultgrove']]) {
  const leg = more => ({ heroes: [Object.assign({ pkey: 'g1', cls, spec, legend: true, skills: [], cd: {} }, more)] });
  assert.equal(run("fightChargeRule('" + id + "')"), 'раз в 5 боёв', id);
  assert.deepEqual(settle(leg({ ultUsed: true }), {}), [true, { g1: { [id]: 0 } }], id + ' used: charges again'); assert.deepEqual(settle(leg({}), {}), [false, {}], id + ' not used: stays ready');
  assert.deepEqual(settle(leg({ charging: { [id]: { have: 4, need: 5 } } }), { g1: { [id]: 4 } }), [true, {}], id + ' the fifth fight charges it'); assert.deepEqual(settle(leg({ legend: false, ultUsed: true }), {}), [false, {}], 'an ordinary hero has none');
}
assert.deepEqual(settle({ test: true, heroes: [hero({ layhands: 95 }, undefined)] }, {}), [false, {}], 'training fights do not count');
assert.ok(src.includes('fightCharges: typeof cleanFightCharges === \'function\' ? cleanFightCharges(h.fightCharges) : {}'), 'saved field cleaned on load');
assert.ok(src.includes('fightCharges: typeof fightChargesArg === \'function\' ? fightChargesArg(k) : undefined }'), 'battle party carries the charges');
assert.ok(src.includes("if (typeof settleFightCharges === 'function' && settleFightCharges(st)) { try { save(); } catch (_) {} }"), 'settled after every non-training fight');
console.log('Fight charge tests passed: config 5/2/2, engine fight-long cooldown and no cast while charging, ready without a counter, save cleaning, per-fight settle (use, +1, charged, per skill, locked, training). Browser screenshots cover the icons.');
