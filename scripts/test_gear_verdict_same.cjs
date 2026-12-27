'use strict';
// The comparison of things (gearVerdict, script-06/020) is remembered and indexed for speed only: for every class and specialization, in several sets, the answer for every thing must be
// the one of a game that remembers nothing — the spell numbers counted anew each time and every thing looked up through the whole list.
// Run: node scripts/test_gear_verdict_same.cjs
const assert = require('node:assert/strict'), vm = require('node:vm'), L = require('./lib_engine_load.cjs');
const swap = (s, a, b) => { assert.equal(s.split(a).length, 2, 'the source has changed: ' + a); return s.replace(a, () => b); };
const engine = L.source('src/scripts/script-05.txt'), game = L.source('src/scripts/script-06.txt'), at = game.indexOf('  const gearItems='), gear = game.slice(at, game.indexOf('  function hasMorbentsBane(', at));
function load(plain) {
  const m = { exports: {} }, c = { S: { hero: null, money: 0 }, esc: String, vendorSavePending: false };
  vm.runInNewContext(plain ? swap(engine, 'if (known === undefined) {', 'if (true) {') : engine, { module: m, console, Math, JSON, Object, Array, Number, String, Set, Map, Date });
  const B = require('./lib_hero_preview.cjs')(m.exports, c).B; c.specKey = () => c.spec; vm.createContext(c);
  vm.runInContext(plain ? swap(gear, 'item=id==null?null:gearById(id)', 'item=id==null?null:gearItems.find(i=>i.id===id)').replace('const i=gearById(S.hero.gear?.mainhand)', 'const i=gearItems.find(x=>x.id===S.hero.gear?.mainhand)') : gear, c);
  return { B, c, run: s => vm.runInContext(s, c) };
}
const now = load(false), plain = load(true), R = require('./lib_reference_gear.cjs')(now.B); let n = 0; const kinds = {};
for (const cls of Object.keys(now.B.CLASSES)) for (const spec of Object.keys(now.B.CLASSES[cls].specs)) for (const [k, level] of [18, 31].entries()) {
  const set = R.set(cls, spec, level), ask = G => {
    const { c, run } = G, hero = c.S.hero = { id: cls + spec + level, cls, level, items: {}, gear: {} }, out = []; c.spec = spec;
    set.forEach((r, i) => { if ((i + k) % 4) { hero.gear[r.key] = r.id; hero.items[r.id] = 1; } });
    const fit = run('gearItems').filter(i => i.slot && (i.requiredLevel || 0) <= level && (i.requiredLevel || 0) >= level - 6 && run('canEquipQuestGear')(hero, i)), step = Math.max(1, Math.floor(fit.length / 24));
    fit.filter((x, i) => i % step === k).forEach(i => { run('gearEquipKeys')(hero, i).forEach(key => out.push([i.id, key, run('gearVerdict')(hero, i, key)])); out.push([i.id, run('gearBetterKeys')(hero, i, true), run('gearMark')(hero, i), run('gearWearKey')(Object.assign({}, hero, { items: Object.assign({}, hero.items, { [i.id]: 1 }) }), i)]); });
    return JSON.parse(JSON.stringify(out));
  };
  const a = ask(now), b = ask(plain); assert.deepEqual(a, b, cls + ' ' + spec + ' ' + level); a.forEach(x => { if (x[2] && x[2].is !== undefined) { n++; kinds[x[2].is] = (kinds[x[2].is] || 0) + 1; } });
}
assert.ok(n > 1000 && kinds.better && kinds.worse && kinds[''], 'things of every kind are compared: ' + JSON.stringify(kinds));
console.log('Gear verdict: ' + n + ' comparisons, the same with and without what is remembered', JSON.stringify(kinds));
