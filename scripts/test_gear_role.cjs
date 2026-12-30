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
h.prep = { me: { gear: 'heal' } }; assert.equal(run('gearRole()'), 'resto'); assert.equal(mark(h, by(RING)), 'up', 'a healer does'); assert.equal(run("specKey('me')"), 'bear', 'the specialization itself is the same');
h.prep = { me: { gear: 'now' } }; assert.equal(mark(h, by(RING)), 'down'); h.prep = { me: { gear: 'tank' } }; assert.equal(run('gearRole()'), '', 'the present one is no other role');
// what is already collected in the bag counts: two better rings wait there
h = wear(hero({}, 'heal')); h.items[990003] = 2; assert.equal(mark(h, by(RING)), 'down'); assert.equal(mark(h, wise), 'up'); h.items[990003] = 1; assert.equal(mark(h, by(RING)), 'up', 'one of two fingers is still free');
// «Надеть» is for the role the hero plays
h.items[RING] = 1; assert.equal(run('gearWearKey')(h, by(RING)), null); h.items[990005] = 1; const more = thing(990005, { strength: 9 }); assert.ok(run('gearWearKey')(h, more), 'what is better now may be worn');
// junk: what helps either role stays
h = wear(hero({}, 'heal')); h.items[990004] = 1; h.items[990005] = 1; assert.deepEqual(Array.from(run('junkItems')(h), j => j.item.id), []); h.prep = {}; assert.deepEqual(Array.from(run('junkItems')(h), j => j.item.id), [990004], 'without the role the grey ring of intellect is junk');
// the choice: roles, not talent trees; the damage of a druid is of two kinds, melee before the cat form is counted as the bear he fights as
const roles = () => JSON.parse(JSON.stringify(run('gearRoles()'))), ALL = { tank: 'bear', melee: 'cat', ranged: 'balance', heal: 'resto' };
h = hero(); assert.deepEqual(roles(), ALL); assert.deepEqual(Object.keys(ALL).map(k => run("gearRoleName('" + ALL[k] + "')")), ['Танк', 'Боец вблизи', 'Боец издали', 'Лекарь']);
h = wear(hero({}, 'melee')); assert.equal(run('gearRole()'), 'cat'); assert.equal(mark(h, by(RING)), 'down'); h.prep = { me: { gear: 'ranged' } }; assert.equal(run('gearRole()'), 'balance'); assert.equal(mark(h, by(RING)), 'up');
c.bear = false; h.prep = { me: { gear: 'tank' } }; c.spec = 'balance'; assert.deepEqual(roles(), { ranged: 'balance', heal: 'resto' }); assert.equal(run('gearRole()'), '', 'the bear is not learnt'); c.bear = true;
h = hero({ level: 9 }, 'heal'); assert.deepEqual(roles(), {}); h.prep = { me: { gear: 'toString' } }; h.level = 18; assert.equal(run('gearRole()'), ''); h.prep = 5; assert.equal(run('gearRole()'), '');
const want = { warrior: ['tank', 'dd'], paladin: ['tank', 'dd', 'heal'], priest: ['dd', 'heal'], druid: Object.keys(ALL) };
for (const cls of Object.keys(B.CLASSES)) { c.S.hero = { id: cls, cls, level: 30, gear: {}, items: {}, prep: {} }; assert.deepEqual(Object.keys(roles()), want[cls] || ['dd'], cls); }
c.S.hero = { id: 'fury', cls: 'warrior', level: 30, gear: {}, items: {}, prep: { me: { gear: 'dd' } } }; c.spec = 'fury'; assert.equal(run('gearRole()'), '', 'the present specialization has this role: it is the one counted'); c.spec = 'prot'; assert.equal(run('gearRole()'), 'arms');
// a fighter collects damage, a tank — life (owner 2026-12-30: «ставлю подбор на кошку, всё равно плохо показывает»): Smith's Trousers against stamina and spirit; the line says why
{ const own = thing(990006, { slot: 'legs', armorType: 'leather', armorFlat: 69, stamina: 5, spirit: 4 }), rest = thing(990007, { slot: 'chest', armorType: 'leather', armorFlat: 500, stamina: 25, strength: 10 }) /* the rest of his clothes */, smith = by(1310), wearing = gear => hero({ level: 29, gear: { legs: own.id, chest: rest.id }, items: { [own.id]: 1, [rest.id]: 1 } }, gear), line = h => run('gearMarkLine')(h, smith, mark(h, smith)).join('|');
  h = wearing('melee'); assert.equal(mark(h, smith), 'up'); assert.equal(line(h), 'Лучше надетого · Боец вблизи: больше урона, меньше живучести|g');
  h = wearing('tank'); assert.equal(mark(h, smith), 'down'); assert.equal(line(h), 'Хуже надетого: больше урона, меньше живучести|r'); }
// the button never argues with the arrow (owner 2026-12-30: «шмотка хуже, но предлагает надеть»): armour for the bear he plays, damage for the cat he collects for
{ const worn = thing(990008, { slot: 'wrist', armorType: 'leather', agility: 8 }), plate = thing(990009, { slot: 'wrist', armorType: 'leather', armorFlat: 90, stamina: 2 });
  const has = gear => { h = hero({ level: 29, gear: { wrist: worn.id, chest: 990007 }, items: { 990007: 1, [worn.id]: 1, [plate.id]: 1 } }, gear); return [mark(h, plate), run('gearWearKey')(h, plate)]; };
  assert.deepEqual(has('tank'), ['up', 'wrist']); assert.deepEqual(has('melee'), ['down', null]); }
console.log('Gear role: the arrows, the bag, «Надеть» and the junk follow the role the player collects for.');
