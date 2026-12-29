'use strict';
// «Подбирать вещи для» (owner 2026-12-29): the arrows are counted for the role the player collects for (hero.prep.me.gear; gearRole, script-06/020), «Надеть» — for the present specialization.
// Run: node scripts/test_gear_role.cjs
const vm = require('node:vm'), assert = require('node:assert/strict'), L = require('./lib_engine_load.cjs'), B = L(), source = L.source('src/scripts/script-06.txt');
const cut = (a, b) => { const i = source.indexOf(a), j = source.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return source.slice(i, j); };
const c = { S: { hero: null, money: 0 }, esc: String, vendorSavePending: false, bear: true, FERAL_FORMS: { bear: 'Медведь', cat: 'Кошка' }, CAT_FORM_LEVEL: 20 };
require('./lib_hero_preview.cjs')(B, c);
Object.assign(c, { hLevel: () => c.S.hero.level, canSpecialize: () => c.S.hero.level >= 10, beastOpen: () => c.bear, specTreeOrder: () => c.S.hero.cls === 'druid' ? ['balance', 'bear', 'cat', 'resto'] : [], clsOf: () => c.S.hero.cls, startSpec: () => 'balance', selectedSpec: () => c.spec });
vm.createContext(c); vm.runInContext(cut('  const gearItems=', '  function hasMorbentsBane(') + cut('  function specKey(k) {', '  /* New-player gate'), c); // the real specKey
const run = s => vm.runInContext(s, c), by = id => run('gearItems').find(i => i.id === id), RING = 1156 /* +2 agility, +6 intellect */;
const thing = (id, more) => { const i = Object.assign({ id, name: 'Кольцо ' + id, slot: 'finger', label: 'Палец', kind: 'gear', classic: true, price: 1, color: '#9d9d9d', requiredLevel: 1 }, more); run('gearItems').push(i); return i; };
const str = thing(990001, { strength: 4 }), str2 = thing(990002, { strength: 4 }), wise = thing(990003, { intellect: 12 }), weak = thing(990004, { intellect: 1 });
const hero = (o, gear) => { c.spec = 'bear'; c.bear = true; const h = c.S.hero = Object.assign({ id: 'role', cls: 'druid', level: 18, gear: { finger1: 990001, finger2: 990002 }, items: { 990001: 1, 990002: 1 }, prep: gear ? { me: { gear } } : {} }, o); return h; };
const KEYS = Array.from(run('GEAR_SLOT_KEYS')).filter(k => /finger/.test(k)); const wear = h => { h.gear = { [KEYS[0]]: 990001, [KEYS[1]]: 990002 }; return h; }, mark = (h, i) => run('gearMark')(h, i);
let h = wear(hero()); assert.equal(KEYS.length, 2); assert.equal(mark(h, by(RING)), 'down', 'a bear needs no intellect'); assert.equal(run('gearRole()'), '');
h.prep = { me: { gear: 'resto' } }; assert.equal(run('gearRole()'), 'resto'); assert.equal(mark(h, by(RING)), 'up', 'a healer does'); assert.equal(run("specKey('me')"), 'bear', 'the specialization itself is the same');
h.prep = { me: { gear: 'now' } }; assert.equal(mark(h, by(RING)), 'down'); h.prep = { me: { gear: 'bear' } }; assert.equal(run('gearRole()'), '', 'the present one is no other role');
// what is already collected in the bag counts: two better rings wait there
h = wear(hero({}, 'resto')); h.items[990003] = 2; assert.equal(mark(h, by(RING)), 'down'); assert.equal(mark(h, wise), 'up'); h.items[990003] = 1; assert.equal(mark(h, by(RING)), 'up', 'one of two fingers is still free');
// «Надеть» is for the role the hero plays
h.items[RING] = 1; assert.equal(run('gearWearKey')(h, by(RING)), null); h.items[990005] = 1; const more = thing(990005, { strength: 9 }); assert.ok(run('gearWearKey')(h, more), 'what is better now may be worn');
// junk: what helps either role stays
h = wear(hero({}, 'resto')); h.items[990004] = 1; h.items[990005] = 1; assert.deepEqual(Array.from(run('junkItems')(h), j => j.item.id), []); h.prep = {}; assert.deepEqual(Array.from(run('junkItems')(h), j => j.item.id), [990004], 'without the role the grey ring of intellect is junk');
// the choice: only what is open
h = hero(); assert.deepEqual(Array.from(run('gearRoles()')), ['balance', 'bear', 'resto'], 'no cat before 20'); h.level = 20; assert.deepEqual(Array.from(run('gearRoles()')), ['balance', 'bear', 'cat', 'resto']); assert.equal(run("gearRoleName('cat')"), 'Кошка');
c.bear = false; h.level = 18; h.prep = { me: { gear: 'bear' } }; c.spec = 'balance'; assert.deepEqual(Array.from(run('gearRoles()')), ['balance', 'resto']); assert.equal(run('gearRole()'), '', 'the bear is not learnt');
h = hero({ level: 9 }, 'resto'); assert.deepEqual(Array.from(run('gearRoles()')), []); h.prep = { me: { gear: 'toString' } }; h.level = 18; assert.equal(run('gearRole()'), ''); h.prep = 5; assert.equal(run('gearRole()'), '');
for (const cls of Object.keys(B.CLASSES)) { c.S.hero = { id: cls, cls, level: 30, gear: {}, items: {}, prep: {} }; assert.equal(run('gearRoles()').length, Object.keys(B.CLASSES[cls].specs).length, cls); }
console.log('Gear role: the arrows, the bag, «Надеть» and the junk follow the role the player collects for.');
