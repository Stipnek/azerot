'use strict';
// «Надеть» at the loot (owner 2026-12-26): which slot the button takes (gearWearKey, script-06/020), what a row of the list shows (lootRowHtml, 310) and what a touch does (lootTap, 360).
const vm = require('node:vm'), assert = require('node:assert/strict'), load = require('./lib_engine_load.cjs'), heroPreview = require('./lib_hero_preview.cjs');
const source = load.source('src/scripts/script-06.txt'), B = load();
function section(a, b) { const x = source.indexOf(a), y = source.indexOf(b, x); assert.ok(x >= 0 && y > x, a); return source.slice(x, y); }
const code = section('  const gearItems=', '  function hasMorbentsBane(') + section('  function lootStacks(', '  function questRewardEncounter(') + section('  function gearClosed(', "  if(typeof document!=='undefined'&&document.addEventListener){document.addEventListener('click',lootTap)");
const gear = (id, slot, more) => Object.assign({ id, name: 'Вещь ' + id, slot, label: slot, kind: 'gear', classic: true, price: 1, color: '#ffffff' }, more);
const blade = (id, dps, more) => gear(id, 'mainhand', Object.assign({ hand: 'Одноручное', weaponType: 'sword', dmg: [dps * 2, dps * 2], speed: 2 }, more));
const THINGS = [blade(1, 5), blade(2, 3), blade(3, 6), blade(4, 9, { hand: 'Двуручное', twoHand: true }), blade(5, 4, { slot: 'offhand', hand: 'Левая рука' }), gear(6, 'offhand', { shield: true, armorFlat: 100 }),
  gear(7, 'chest', { armorType: 'mail', armorFlat: 50, strength: 3 }), gear(8, 'chest', { armorType: 'mail', armorFlat: 110, strength: 2 }), gear(9, 'chest', { armorType: 'plate', armorFlat: 200 }), gear(10, 'chest', { armorType: 'mail', armorFlat: 90, requiredLevel: 30 }),
  gear(15, 'mainhand', { hand: 'Двуручное', twoHand: true, weaponType: 'staff', dmg: [10, 14], speed: 3, intellect: 6 }), blade(16, 12, { weaponType: 'sword' }), blade(17, 4, { weaponType: 'sword', intellect: 9 }),
  gear(18, 'ranged', { weaponType: 'bow', dmg: [10, 14], speed: 2 }), gear(19, 'ranged', { weaponType: 'gun', dmg: [16, 20], speed: 2 }), blade(20, 5, { agility: 6 }), blade(21, 12), gear(22, 'ranged', { weaponType: 'wand', dmg: [10, 14], speed: 2 }), gear(23, 'ranged', { weaponType: 'wand', dmg: [16, 20], speed: 2 }),
  gear(24, 'mainhand', { hand: 'Двуручное', twoHand: true, weaponType: 'mace', dmg: [30, 40], speed: 3 }), gear(25, 'mainhand', { hand: 'Двуручное', twoHand: true, weaponType: 'mace', dmg: [60, 80], speed: 3 }), gear(26, 'mainhand', { hand: 'Двуручное', twoHand: true, weaponType: 'mace', dmg: [20, 30], speed: 3, strength: 12, agility: 12, stamina: 6 }),
  gear(27, 'chest', { armorType: 'cloth', armorFlat: 40, intellect: 6 }), gear(28, 'chest', { armorType: 'cloth', armorFlat: 60 }), gear(29, 'chest', { armorType: 'cloth', armorFlat: 38, intellect: 9 }), gear(30, 'finger', { spirit: 20 }), gear(31, 'finger', { intellect: 4 }), gear(32, 'finger', { intellect: 7 }), gear(33, 'back', { armorFlat: 10, stamina: 1 }), gear(34, 'back', { armorFlat: 9, stamina: 5 }),
  blade(35, 6, { weaponType: 'dagger' }), blade(36, 8), blade(37, 8, { weaponType: 'dagger' }), gear(38, 'mainhand', { hand: 'Одноручное', weaponType: 'mace', dmg: [6, 10], speed: 2 }), gear(39, 'mainhand', { hand: 'Одноручное', weaponType: 'mace', dmg: [16, 24], speed: 2 }), gear(40, 'chest', { armorType: 'cloth', armorFlat: 45, intellect: 6 }),
  gear(41, 'mainhand', { hand: 'Двуручное', twoHand: true, weaponType: 'mace', dmg: [38, 38], speed: 1.9 }), gear(42, 'mainhand', { hand: 'Двуручное', twoHand: true, weaponType: 'mace', dmg: [76, 76], speed: 3.8 }),
  gear(11, 'finger', { stamina: 1 }), gear(12, 'finger', { stamina: 2 }), gear(13, 'finger', { stamina: 9 }), blade(14, 4, { hand: 'Правая рука' })];
function fixture(worn, bag, o) {
  const hero = { cls: 'warrior', level: 25, ...(o && o.hero), gear: Object.assign({}, worn), items: {} }, log = [];
  for (const id of Object.values(worn).concat(bag)) hero.items[id] = (hero.items[id] || 0) + 1;
  const nodes = { battle: { hidden: true }, result: { hidden: true } };
  const c = Object.assign({ B, S: { hero, tab: 'map', money: 0 }, vendorSavePending: false, esc: String, azItemIconHtml: () => '', moneyHtml: String, $: id => nodes[id], tvToast: t => log.push('toast ' + t), renderHero() {}, dmGearPause: () => log.push('pause'), thingSound() {},
    save: () => { log.push('save'); return true; }, retryVendorSave: () => true, document: { querySelectorAll: () => [] } }, o);
  c.window = c; heroPreview(B, c, o && o.spec); vm.createContext(c); vm.runInContext(code, c); c.THINGS = THINGS; vm.runInContext('gearItems.push(...THINGS)', c);
  const item = id => THINGS.find(i => i.id === id) || vm.runInContext('gearItems', c).find(i => i.id === id), run = (s, id) => { c.item = item(id); return vm.runInContext(s, c); };
  return { hero, c, log, nodes, key: id => run('gearWearKey(S.hero, item)', id), row: id => run('lootRowHtml(item, 1)', id), wear: id => run('lootWear(item)', id), mark: id => run('gearMark(S.hero, item)', id), closed: () => vm.runInContext('gearClosed()', c) };
}
let n = 0; const ok = (name, fn) => { fn(); n++; console.log('ok ' + name); };
ok('two hands: the empty one, then the one with the worse weapon', () => {
  assert.equal(fixture({ mainhand: 1, offhand: 2 }, [3]).key(3), 'offhand'); assert.equal(fixture({ mainhand: 2, offhand: 1 }, [3]).key(3), 'mainhand');
  assert.equal(fixture({ mainhand: 3 }, [1]).key(1), 'offhand'); assert.equal(fixture({}, [1]).key(1), 'mainhand'); assert.equal(fixture({ mainhand: 3, offhand: 1 }, [2]).key(2), null);
});
ok('rings and cloaks: an empty finger, then the one worth less; what does not work in a fight is no gain', () => {
  assert.equal(fixture({ finger1: 11 }, [13]).key(13), 'finger2'); assert.equal(fixture({ finger1: 11, finger2: 12 }, [13]).key(13), 'finger1'); assert.equal(fixture({ finger1: 12, finger2: 11 }, [13]).key(13), 'finger2');
  assert.equal(fixture({ finger1: 13, finger2: 13 }, [11]).key(11), null); assert.equal(fixture({ finger1: 11, finger2: 12 }, [30]).key(30), 'finger1', '20 spirit brings more health back between the fights than 1 stamina holds'); assert.equal(fixture({ finger1: 11, finger2: 12 }, [31]).key(31), null, 'intellect for a warrior');
  const mage = { hero: { cls: 'mage' }, spec: 'frost' }; assert.equal(fixture({ finger1: 32, finger2: 31 }, [32], mage).key(32), 'finger2'); assert.equal(fixture({ finger1: 31, finger2: 31 }, [30], mage).key(30), 'finger1', '20 spirit gives a mage more mana than 4 intellect');
  assert.equal(fixture({ back: 33 }, [34]).key(34), 'back', 'less armour, more health'); assert.equal(fixture({ back: 34 }, [33]).key(33), null);
});
const who = (cls, spec) => ({ hero: { cls }, spec }), better = (o, worn, id) => fixture(worn, [id], o).key(id);
ok('casters: intellect decides, not the damage of the weapon; a wand by its shots', () => {
  for (const o of [who('mage', 'fire'), who('warlock', 'aff')]) { assert.equal(better(o, { mainhand: 15 }, 16), null, 'a sword for the staff'); assert.equal(better(o, { mainhand: 15 }, 17), 'mainhand'); assert.equal(better(o, { mainhand: 17 }, 15), null); }
  for (const o of [who('priest', 'holy'), who('priest', 'shadow'), who('druid', 'balance'), who('druid', 'resto')]) { assert.equal(better(o, { mainhand: 15 }, 39), null, 'a mace for the staff'); assert.equal(better(o, { mainhand: 39 }, 15), 'mainhand'); assert.equal(better(o, { mainhand: 38 }, 39), 'mainhand', 'only damage grew: nothing lost, so better (owner 2026-12-27)'); }
  const priest = who('priest', 'holy'); assert.equal(better(priest, { chest: 27 }, 28), null, 'armour for intellect: the player decides'); assert.equal(better(priest, { chest: 27 }, 29), 'chest', 'two armour less is not noticed'); assert.equal(better(priest, { chest: 27 }, 40), 'chest');
  assert.equal(better(priest, { ranged: 22 }, 23), 'ranged'); assert.equal(better(priest, { ranged: 23 }, 22), null);
});
ok('paladin and druid by the specialization', () => {
  assert.equal(better(who('paladin', 'ret'), { mainhand: 24 }, 25), 'mainhand'); assert.equal(better(who('paladin', 'prot'), { mainhand: 38 }, 39), 'mainhand'); assert.equal(better(who('paladin', 'holy'), { mainhand: 38 }, 39), 'mainhand', 'he swings between the spells: 13 points of wins alone'); assert.equal(better(who('paladin', 'holy'), { mainhand: 39 }, 17), 'mainhand');
  for (const s of ['bear', 'cat']) { assert.equal(better(who('druid', s), { mainhand: 24 }, 25), null, 'a beast does not swing the mace'); assert.equal(better(who('druid', s), { mainhand: 25 }, 26), 'mainhand'); assert.equal(better(who('druid', s), { finger1: 11, finger2: 11 }, 31), null, 'no intellect for a beast'); }
});
ok('hunter: the bow shoots, the blade gives stats; rogue and warrior: damage', () => {
  const h = who('hunter', 'mm'); assert.equal(better(h, { ranged: 18 }, 19), 'ranged'); assert.equal(better(h, { ranged: 19 }, 18), null); assert.equal(better(h, { ranged: 18, mainhand: 20, offhand: 20 }, 21), null, 'more melee damage, less agility'); assert.equal(better(h, { ranged: 18, mainhand: 21, offhand: 20 }, 20), 'mainhand');
  const r = who('rogue', 'combat'); assert.equal(better(r, { mainhand: 35, offhand: 37 }, 36), 'mainhand', 'a sword of 8 for the dagger of 6: Backstab does not repay it'); assert.equal(better(r, { mainhand: 35, offhand: 37 }, 37), 'mainhand');
  assert.equal(better(who('warrior', 'arms'), { mainhand: 21, offhand: 21 }, 17), null); assert.equal(better(who('warrior', 'arms'), { mainhand: 17, offhand: 17 }, 21), 'mainhand');
});
ok('the arrow: up for a better thing, down for a worse one, «≈» for the doubtful, none for the same, the worn, the unfit and a too high level', () => {
  const m = (worn, bag, id, o) => fixture(worn, bag, o).mark(id);
  assert.equal(m({ mainhand: 1, offhand: 2 }, [3], 3), 'up'); assert.equal(m({ mainhand: 3, offhand: 1 }, [2], 2), 'down'); assert.equal(m({ finger1: 13, finger2: 13 }, [11], 11), 'down'); assert.equal(m({}, [1], 1), 'up');
  assert.equal(m({ finger1: 12, finger2: 12 }, [12], 12), '', 'the same ring'); assert.equal(m({ finger1: 12 }, [12], 12), 'up', 'a second one for the empty finger'); assert.equal(m({ mainhand: 1 }, [], 1), '', 'worn');
  assert.equal(m({ chest: 27 }, [28], 28, who('priest', 'holy')), 'down', '20 armour for 6 intellect: fewer wins'); assert.equal(m({}, [7], 7, who('mage', 'fire')), '', 'mail for a mage');
  const high = Object.assign({}, THINGS.find(i => i.id === 13), { id: 99, requiredLevel: 60 }); THINGS.push(high); assert.equal(m({}, [99], 99), '', 'level 60'); THINGS.pop();
  const f = fixture({ mainhand: 1, offhand: 2 }, [3]); assert.match(f.row(3), /ui-cmp up.*▲/); assert.match(f.row(3), /, лучше надетого: открыть/); assert.match(fixture({ mainhand: 3, offhand: 1 }, [2]).row(2), /ui-cmp down.*▼/);
});
ok('the arrow stands where the thing helps in a fight: measured by the same fights (scripts/sim_gear_verdict.cjs)', () => {
  const m = (worn, id, o) => fixture(worn, [id], o).mark(id), at = (cls, spec, level) => ({ hero: { cls, level }, spec }), arms = at('warrior', 'arms', 16);
  assert.equal(m({ mainhand: 1 }, 11304, arms), '', 'Fine Longbow for a warrior without a bow: he does not shoot, no wins for 32 silver'); assert.equal(fixture({ mainhand: 1 }, [11304], arms).key(11304), null, 'and no button');
  assert.equal(m({ mainhand: 1 }, 18, at('rogue', 'combat', 25)), '', 'nor does a rogue'); assert.equal(m({ mainhand: 1 }, 18, at('hunter', 'mm', 25)), 'up', 'a hunter does');
  for (const level of [10, 25, 40]) assert.equal(m({ mainhand: 2024 }, 2504, at('hunter', 'mm', level)), 'up', 'the first bow of a hunter, the weakest one, with a strong two-hander in his hands');
  assert.equal(m({ mainhand: 6215 }, 2024, arms), 'up', 'Espadon for the staff of +2 agility and +2 stamina: 7 points of wins'); assert.equal(fixture({ mainhand: 6215 }, [2024], arms).key(2024), 'mainhand'); assert.equal(m({ mainhand: 2024 }, 6215, arms), 'down');
  assert.equal(m({ mainhand: 1 }, 6, arms), 'up', 'a shield for the empty hand'); assert.equal(m({ mainhand: 1 }, 6, at('rogue', 'combat', 25)), '', 'not for a rogue'); assert.equal(m({ mainhand: 4 }, 6, arms), 'down', 'a shield instead of the two-hander'); assert.equal(m({ mainhand: 1 }, 5, at('warrior', 'fury', 25)), 'up', 'a second weapon');
  assert.equal(m({ mainhand: 1 }, 5, arms), '', 'no second weapon before level 20');
  for (const o of [arms, at('mage', 'frost', 25), at('druid', 'bear', 25)]) assert.equal(m({}, 30, o), 'up', 'spirit alone: health and mana between the fights'); assert.equal(m({ finger1: 13, finger2: 13 }, 30, arms), 'even', '20 spirit for 9 stamina: the player decides');
  assert.equal(m({}, 31, arms), '', 'intellect alone for a warrior'); assert.equal(m({}, 31, at('mage', 'frost', 25)), 'up');
  assert.equal(m({}, 10, at('warrior', 'arms', 29)), '', 'a thing of level 30 at 29'); assert.equal(m({}, 10, at('warrior', 'arms', 30)), 'up');
});
ok('the damage of a weapon goes with its speed: a skill hits with the whole weapon', () => {
  const m = (worn, id, cls, spec, level) => fixture(worn, [id], { hero: { cls, level }, spec }).mark(id);
  for (const spec of ['arms', 'fury', 'prot']) { assert.equal(m({ mainhand: 41 }, 42, 'warrior', spec, 40), 'up', 'the same 20 damage a second, slow for quick: ' + spec); assert.equal(m({ mainhand: 42 }, 41, 'warrior', spec, 40), 'down', 'quick for slow: ' + spec); }
  assert.equal(m({ mainhand: 42 }, 41, 'mage', 'frost', 40), '', 'a mage does not swing it');
  const pike = fixture({ head: 7413, shoulder: 6597, wrist: 76514206, feet: 101915330, finger1: 135911968, finger2: 2039, mainhand: 2522, offhand: 2446, ranged: 15285 }, [3413], { hero: { level: 30 }, spec: 'prot' }), is = key => { pike.c.key = key; return vm.runInContext('gearVerdict(S.hero, item, key).is', pike.c); };
  assert.equal(pike.mark(3413), ''); assert.equal(is('mainhand'), 'worse', 'the dagger of 16.3 a second and speed 1.5 for the axe of 17.1 and 2.6: 13 points of wins less (600 fights)'); assert.equal(is('offhand'), '', 'the same dagger for the shield: 7 points more alone, but a tank keeps it');
});
ok('the forecast is counted once: many questions, no new heroes', () => {
  const f = fixture({ finger1: 11, finger2: 12, chest: 7, mainhand: 1, offhand: 2 }, [13, 8, 3]); [13, 8, 3].forEach(f.key); const n = f.c.previews; for (let i = 0; i < 50; i++) [13, 8, 3].forEach(f.row);
  assert.equal(f.c.previews, n); assert.ok(n <= 6, n + ' heroes'); f.wear(8); assert.equal(f.hero.gear.chest, 8); assert.equal(f.key(7), null); assert.ok(f.c.previews > n, 'another gear, another forecast');
});
ok('one touch never takes off a second thing', () => {
  assert.equal(fixture({ mainhand: 1, offhand: 6 }, [4]).key(4), null, 'a two-hander and the shield'); assert.equal(fixture({ mainhand: 1, offhand: 2 }, [4]).key(4), null);
  assert.equal(fixture({ mainhand: 1 }, [4], { spec: 'arms' }).key(4), 'mainhand'); assert.equal(fixture({ mainhand: 4 }, [6]).key(6), null, 'a shield and the two-hander'); assert.equal(fixture({ mainhand: 4 }, [5]).key(5), null);
  const f = fixture({ mainhand: 14 }, [6]); assert.equal(f.key(6), 'offhand');
});
ok('no button: another class or level, not better, not in the bag', () => {
  const f = fixture({ chest: 7 }, [8, 10]); assert.equal(f.key(8), 'chest'); assert.equal(f.key(10), null, 'level 30'); assert.equal(f.key(9), null, 'not in the bag');
  assert.equal(fixture({ chest: 7 }, [9]).key(9), null, 'plate before level 40'); assert.equal(fixture({ chest: 8 }, [7]).key(7), null);
});
ok('a row: what changes and the button, «Надето» after it, the old thing gets no button', () => {
  const f = fixture({ chest: 7 }, [8]); assert.ok(f.row(8).replace(/\u00a0/g, ' ').includes('Броня +60 · Сила -1') && f.row(8).includes('data-loot-wear')); assert.equal(f.wear(8), ''); assert.equal(f.hero.gear.chest, 8);
  assert.deepEqual(f.log, ['pause', 'save']); assert.ok(f.row(8).includes('Надето') && !f.row(8).includes('data-loot-wear')); assert.ok(!f.row(7).includes('data-loot-wear')); assert.equal(f.hero.items[7], 1, 'the old one is in the bag');
  assert.match(fixture({}, [1]).row(1).replace(/\u00a0/g, ' '), /Урон\/с \+\d/, 'an empty slot: the damage of the weapon itself');
  const two = fixture({ mainhand: 1 }, [1]); assert.ok(two.row(1).includes('data-loot-wear') && !two.row(1).includes('Надето'), 'a second copy of a worn sword');
});
ok('saving: an unsaved trade first, a failure is told', () => {
  const f = fixture({ chest: 7 }, [8], { retryVendorSave: () => false }); assert.ok(f.wear(8).includes('Не удалось сохранить')); assert.equal(f.hero.gear.chest, 7); assert.deepEqual(f.log, []);
  const g = fixture({ chest: 7 }, [8], { save: () => false }); assert.ok(g.wear(8).includes('не сохранено')); assert.equal(g.hero.gear.chest, 8, 'as from the bag');
});
ok('a tank keeps the shield: nothing that puts it away is better, alone in a fight it may be (owner 2026-12-27)', () => {
  const m = (worn, id, cls, spec) => fixture(worn, [id], { hero: { cls, level: 40 }, spec }).mark(id);
  for (const cls of ['warrior', 'paladin']) {
    assert.equal(m({ mainhand: 1, offhand: 6 }, 41, cls, 'prot'), '', 'a two-hander for the shield: ' + cls); assert.equal(m({ mainhand: 1 }, 41, cls, 'prot'), '', 'no shield yet: ' + cls);
    assert.equal(fixture({ mainhand: 1, offhand: 6 }, [41], { hero: { cls, level: 40 }, spec: 'prot' }).key(41), null, 'no button'); assert.equal(m({ mainhand: 1 }, 6, cls, 'prot'), 'up', 'a shield for the empty hand');
  }
  assert.equal(m({ mainhand: 1 }, 41, 'warrior', 'arms'), 'up'); assert.equal(m({ mainhand: 1 }, 41, 'paladin', 'ret'), 'up', 'the others fight with it');
});
ok('closed in a fight and on the road, open on the map and in the results', () => {
  const f = fixture({}, []); assert.equal(f.closed(), false); f.c.S.walk = {}; assert.equal(f.closed(), true); f.c.S.walk = null; f.c.S.amb = {}; assert.equal(f.closed(), true);
  f.nodes.battle.hidden = false; assert.equal(f.closed(), true, 'the fight goes on'); f.nodes.result.hidden = false; assert.equal(f.closed(), false, 'results of an ambush');
});
console.log(n + ' passed');
