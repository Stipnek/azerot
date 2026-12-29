'use strict';
// The hearthstone (owner 2026-12-26): src/core/hearth.js in the built engine and the places that may be a home. A 10 second cast as in Classic, once in 15 minutes (Classic: an hour; owner 2026-12-28), the time runs
// with the game closed, the home is set at an innkeeper. Sources: docs/evidence/hearthstone-2026-12-26/README.md.
const assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm');
const B = require('./lib_engine_load.cjs')(), H = B.hearth, WAIT = 900000, T = 1.7e12;
const read = p => fs.readFileSync(__dirname + '/../' + p, 'utf8');
let n = 0; const ok = (name, fn) => { fn(); n++; console.log('ok ' + name); };
ok('10 seconds and 15 minutes', () => { assert.equal(H.CAST, 10000); assert.equal(H.COOLDOWN, WAIT); });
ok('once in 15 minutes: a new stone is ready, a used one waits', () => {
  const h = H.clean(null); assert.equal(H.left(h, T), 0); assert.ok(H.use(h, T)); assert.equal(H.left(h, T), WAIT); assert.ok(!H.use(h, T + WAIT - 1)); assert.equal(h.used, T); assert.ok(H.use(h, T + WAIT));
});
ok('the clock back: 15 minutes from now at most, never a longer wait', () => {
  const h = { home: null, used: T }; assert.equal(H.left(h, T - 500 * WAIT), WAIT); assert.equal(H.left(h, T - 499 * WAIT), 0);
});
ok('the clock forward: one use however far it went, and back again 15 minutes', () => {
  const h = { home: null, used: T }; assert.ok(H.use(h, T + 900 * WAIT)); assert.ok(!H.use(h, T + 900 * WAIT)); assert.ok(!H.use(h, T + 1000)); assert.equal(H.left(h, T + 1000), WAIT);
});
ok('an old or a broken save: no home yet, the stone is ready', () => {
  for (const bad of [undefined, null, 5, 'x', [], {}, { home: 7, used: NaN }, { home: null, used: -3 }, { used: '1' }]) assert.deepEqual({ ...H.clean(bad) }, { home: null, used: 0 });
  assert.deepEqual({ ...H.clean({ home: 'goldshire', used: T, extra: 1 }) }, { home: 'goldshire', used: T });
});
const WORLD = JSON.parse(read('src/generated/quest-data.json')), box = {
  B, S: {}, PLACES: WORLD.places, ZONES: Object.fromEntries(WORLD.zones.map(z => [z.key, z])), document: { addEventListener() {} }, setInterval() {}, heroZone: () => box.S.hero.zone,
  heroStart: race => ({ zone: race === 'dwarf' ? 'dunmorogh' : 'elwynn' }) };
vm.runInNewContext(read('src/scripts/script-06/189-hearth.js') + '\nthis.place = hearthPlace; this.home = hearthHome; this.nameOf = hearthName;', box);
ok('a home is where Classic has an innkeeper: Alliance inns, Stormwind, Ironforge; not the prison, not the land of the Horde', () => {
  assert.equal(Object.keys(WORLD.places).filter(box.place).sort().join(), 'ds_auberdine,dun_ironforge,dun_kharanos,dw_town,ew_stormwind,goldshire,hb_southshore,lakeshire,lm_thelsamar,sentinel,st_booty,td_darnassus,td_dolanaar,wt_inn');
  assert.equal(box.nameOf('ew_stormwind'), 'Штормград');
});
ok('the first home: the inn of the start zone; an old save — the inn where the hero stands or the known inn of the zone', () => {
  const home = h => { box.S.hero = { race: 'human', zone: 'elwynn', at: null, explored: {}, ...h }; return box.home(); };
  assert.equal(home({ at: 'goldshire' }), 'goldshire'); assert.equal(home({ race: 'dwarf', zone: 'dunmorogh', at: 'dun_coldridge' }), 'dun_kharanos');
  assert.equal(home({ zone: 'redridge', at: 'corners' }), 'goldshire', 'has not been to Lakeshire'); assert.equal(home({ zone: 'redridge', at: 'corners', explored: { lakeshire: 1 } }), 'lakeshire');
  assert.equal(home({ zone: 'alterac', at: 'al_gallows' }), 'goldshire', 'no inn in the zone'); assert.equal(home({ zone: 'westfall', at: 'sentinel' }), 'sentinel');
  assert.equal(home({ zone: 'tirisfal', at: 'tg_brill', explored: { tg_brill: 1 } }), 'goldshire'); assert.equal(home({ hearth: { home: 'gone', used: 5 }, at: 'dw_town', zone: 'duskwood' }), 'dw_town'); assert.equal(box.S.hero.hearth.used, 5);
  assert.equal(home({ hearth: { home: 'lakeshire', used: 0 }, at: 'goldshire' }), 'lakeshire', 'a chosen home stays');
});
ok('the stone is not an item: not in the bag, not in the shop, not in the starting kit', () => {
  for (const f of ['quest-data', 'start-outfits', 'vendor-goods', 'world-loot']) assert.ok(!/"id": ?6948\b|"6948":/.test(read('src/generated/' + f + '.json')), f);
});
console.log(n + ' hearthstone rules passed');
