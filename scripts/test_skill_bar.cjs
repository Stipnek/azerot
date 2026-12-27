'use strict';
/* Slice 1 step 3 sector 3 (D6): the battle bar's selection rules, on the real assembled code (script-06 SLICE1_SKILL_BAR block).
   6 main skills by use over the last 10 battles; a non-main skill replaces the rarest one only if used more than 20% more often and takes
   its place; others keep their cells; skills no longer known drop out; the save field is cleaned. Engine-free fixtures. */
const assert = require('node:assert/strict');
const vm = require('node:vm');
const load = require('./lib_engine_load.cjs');
const B = load();
const src = load.source('src/scripts/script-06.txt');
const a = src.indexOf('/* SLICE1_SKILL_BAR_BEGIN'), z = src.indexOf('/* SLICE1_SKILL_BAR_END */');
assert.ok(a > 0 && z > a, 'skill bar block present');
const code = src.slice(a, z) + src.slice(z).split('\n').slice(1).join('\n').split('  function renderSkillBar()')[0];
const ctx = vm.createContext({ B, S: { hero: null }, save() {}, st: null, console });
vm.runInContext(code + '\nthis.api={barUpdate,barRank,cleanSkillBars,barSimSteps,BAR_SIZE,BAR_HIST};', ctx);
const { barUpdate, barRank, cleanSkillBars, BAR_SIZE, BAR_HIST } = ctx.api;
assert.equal(BAR_SIZE, 6); assert.equal(BAR_HIST, 10);
const ids = ['heroicstrike', 'rend', 'thunder', 'hamstring', 'sunder', 'overpower', 'cleave', 'execute'];
assert.deepEqual(Array.from(barRank(ids, { cleave: 5, rend: 5, thunder: 9 })).slice(0, 3), ['thunder', 'rend', 'cleave'], 'by count, ties by kit order');
const fresh = () => ({ sig: 'x', bar: ['heroicstrike', 'rend', 'thunder', 'hamstring', 'sunder', 'overpower'], hist: [] });
// Not enough: cleave 12 vs the rarest main skill 10 (= +20%, not more) — no change.
let r = fresh(); barUpdate(r, ids, { heroicstrike: 20, rend: 15, thunder: 14, hamstring: 13, sunder: 11, overpower: 10, cleave: 12 });
assert.deepEqual(Array.from(r.bar), ['heroicstrike', 'rend', 'thunder', 'hamstring', 'sunder', 'overpower'], '+20% exactly does not replace');
// More than 20%: cleave 13 vs overpower 10 — takes overpower's cell, the rest stay.
r = fresh(); barUpdate(r, ids, { heroicstrike: 20, rend: 15, thunder: 14, hamstring: 13, sunder: 11, overpower: 10, cleave: 13 });
assert.deepEqual(Array.from(r.bar), ['heroicstrike', 'rend', 'thunder', 'hamstring', 'sunder', 'cleave'], 'replaces the rarest in place');
// Totals over the history: one big battle does not flip a skill that is rare overall.
r = fresh(); for (let i = 0; i < 9; i++) barUpdate(r, ids, { heroicstrike: 5, rend: 5, thunder: 5, hamstring: 5, sunder: 5, overpower: 5 });
barUpdate(r, ids, { execute: 40 });
assert.equal(r.hist.length, 10);
assert.ok(!r.bar.includes('execute'), 'execute 40 in one battle vs 45 per main skill over ten: stays out');
r = fresh(); for (let i = 0; i < 12; i++) barUpdate(r, ids, { heroicstrike: 1 });
assert.equal(r.hist.length, 10, 'keeps the last 10 battles');
// A skill no longer known drops out; free cells fill with the most used.
r = fresh(); barUpdate(r, ids.filter(id => id !== 'rend'), { cleave: 1 });
assert.ok(!r.bar.includes('rend') && r.bar.includes('cleave') && r.bar.length === 6, JSON.stringify(r.bar));
// Save cleaning.
const clean = cleanSkillBars({ me: { arms: { sig: 's', bar: ['rend', 'rend', 'nope', 1, 'thunder'], hist: [{ rend: 2, nope: 3, thunder: -1, sunder: 1.5 }, 'x'] } }, bad: 5, g1: { prot: { sig: 1 } } });
assert.deepEqual(JSON.parse(JSON.stringify(clean)), { me: { arms: { sig: 's', bar: ['rend', 'thunder'], hist: [{ rend: 2 }] } } });
assert.deepEqual(JSON.parse(JSON.stringify(cleanSkillBars(null))), {});
// The bars of the companions are reckoned while the first fight goes on (barCompanions): a trial battle between its steps changes nothing in either of them.
const fighter = (cls, spec, more) => Object.assign({ cls, spec, level: 25, race: 'human' }, more || {});
const real = (between) => { const s = B.createBattle({ party: [fighter('mage', 'fire', { main: true }), fighter('warrior', 'prot'), fighter('priest', 'holy')], main: 'mage', level: 25, encounter: 'stock_hall', seed: 777 }), out = []; let n = 0;
  while (!s.over && n++ < 4000) { out.push(B.step(s)); between(); } return JSON.stringify([out, s.heroes.map(h => h.hp), s.log]); };
const trial = arg => ctx.api.barSimSteps(arg), whole = arg => { const g = trial(arg); let r; do r = g.next(); while (!r.done); return JSON.stringify(r.value); };
const alone = real(() => {}); assert.ok(alone.length > 20000, 'a fight of some length');
for (const arg of [fighter('warrior', 'prot'), fighter('priest', 'holy'), fighter('hunter', 'bm', { pet: 'wolf' })]) {
  const g = trial(arg); let r = { done: false }; assert.equal(real(() => { for (let i = 0; i < 9 && !r.done; i++) r = g.next(); }), alone, 'the fight is the same beside a trial of ' + arg.cls);
  while (!r.done) r = g.next(); assert.equal(JSON.stringify(r.value), whole(arg), 'the trial is the same beside a fight: ' + arg.cls); assert.ok(Object.keys(r.value).length > 1);
}
console.log('Skill bar rules passed: 6 by use, +20% to replace in place, last 10 battles, unknown skills drop, save cleaning.');
