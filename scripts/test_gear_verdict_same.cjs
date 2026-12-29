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
// A caster gets no strength from the weapon's damage, but with nothing lost the harder hitting one is better (owner 2026-12-27: the militia staff of a level 4 druid had no arrow); in the forms of the beast the weapon gives nothing.
{ const { c, run } = now, fresh = run('gearItems').find(i => i.name === 'Окованный посох ополчения'), old = Object.assign({}, fresh, { id: 3661, name: 'Посох ручной работы', dmg: [3, 5], speed: 2.9 }); run('gearItems').push(old);
  const mark = (cls, spec, level, worn, item) => { c.spec = spec; const hero = c.S.hero = { id: cls + spec + 'staff', cls, level, items: { [old.id]: 1, [fresh.id]: 1 }, gear: { mainhand: worn.id } }; return run('gearMark')(hero, item); };
  for (const [cls, spec, level] of [['druid', 'balance', 4], ['druid', 'balance', 45], ['mage', 'frost', 4], ['priest', 'holy', 20]]) assert.deepEqual([mark(cls, spec, level, old, fresh), mark(cls, spec, level, fresh, old)], ['up', 'down'], cls + ' ' + level);
  assert.equal(mark('druid', 'bear', 20, old, fresh), ''); }
// The forecast sees the buffs, so what is remembered lives only while they are the same (owner 2026-12-28: a second belt, the same as the worn one, had a green arrow after a scroll).
{ const { c, run } = now, belt = run('gearItems').find(i => i.id === 6147), scroll = { id: 1180, name: 'Свиток выносливости', left: 3, use: { type: 'buff', group: 'scroll:sta', stats: { sta: 4 } } };
  for (const [first, second] of [[[], [scroll]], [[scroll], []]]) {
    c.spec = 'balance'; c.liveBuffs = () => first; const hero = c.S.hero = { id: 'belts' + first.length, cls: 'druid', level: 9, items: { [belt.id]: 2 }, gear: { waist: belt.id } };
    assert.equal(run('gearMark')(hero, belt), ''); c.liveBuffs = () => second; assert.equal(run('gearMark')(hero, belt), '', 'the same thing is not better when a buff ' + (second.length ? 'comes' : 'ends'));
    const other = run('gearItems').filter(i => i.slot === 'waist' && i.id !== belt.id && (i.requiredLevel || 0) <= 9 && run('canEquipQuestGear')(hero, i)); assert.ok(other.length);
    const got = other.map(i => run('gearMark')(hero, i)); hero.id += 'new'; assert.deepEqual(got, other.map(i => run('gearMark')(hero, i))); }
  // His next report: a bear with an armor scroll, and the merchant marked everything as better — the same boots, an equal belt, weaker boots.
  const armor = { id: 3013, name: 'Охранный свиток', left: 3, use: { type: 'buff', group: 'scroll:armor', stats: { armor: 60 } } }, by = id => run('gearItems').find(i => i.id === id);
  c.spec = 'bear'; c.liveBuffs = () => []; const bear = c.S.hero = { id: 'bear', cls: 'druid', level: 10, items: { 796: 1, 6147: 1, 1840: 1 }, gear: { feet: 796, waist: 6147, wrists: 1840 } }, ask = () => [796, 1839, 2123].map(id => run('gearMark')(bear, by(id)));
  run('gearMark')(bear, by(1840)); /* before the scroll another thing was asked about */ c.liveBuffs = () => [armor]; const marks = ask(); assert.deepEqual(marks, ['', '', 'down'], JSON.stringify(marks)); assert.equal(run('gearBetterKeys')(bear, by(796)).length, 0, 'the filter of the merchant: the worn boots are not better than themselves');
  c.liveBuffs = () => []; }
// A thing that gives about as much as it takes says so (owner 2026-12-29: gloves with health for strength had no arrow, as if it were broken); the same thing has no mark.
{ const { c, run } = now, by = id => run('gearItems').find(i => i.id === id), hero = c.S.hero = { id: 'even', cls: 'druid', level: 16, items: { 2036: 2, 2976: 1 }, gear: { hands: 2036 } }; c.spec = 'bear';
  assert.equal(run('gearMark')(hero, by(2976)), 'even'); assert.equal(run('gearVerdict')(hero, by(2976), 'hands').even, 'больше живучести, меньше урона'); assert.equal(run('gearMark')(hero, by(2036)), ''); }
console.log('Gear verdict: ' + n + ' comparisons, the same with and without what is remembered', JSON.stringify(kinds));
