'use strict';
// «Надеть» at the loot (owner 2026-12-26): which slot the button takes (gearWearKey, script-06/020), what a row of the list shows (lootRowHtml, 310) and what a touch does (lootTap, 360).
const vm = require('node:vm'), assert = require('node:assert/strict'), load = require('./lib_engine_load.cjs');
const source = load.source('src/scripts/script-06.txt'), B = load();
function section(a, b) { const x = source.indexOf(a), y = source.indexOf(b, x); assert.ok(x >= 0 && y > x, a); return source.slice(x, y); }
const code = section('  const gearItems=', '  function equipmentStats(') + section('  function azItemReceiptHtml(', '  function questRewardEncounter(') + section('  function gearClosed(', "  if(typeof document!=='undefined'&&document.addEventListener){document.addEventListener('click',lootTap)");
const gear = (id, slot, more) => Object.assign({ id, name: 'Вещь ' + id, slot, label: slot, kind: 'gear', classic: true, price: 1, color: '#ffffff' }, more);
const blade = (id, dps, more) => gear(id, 'mainhand', Object.assign({ hand: 'Одноручное', weaponType: 'sword', dmg: [dps * 2, dps * 2], speed: 2 }, more));
const THINGS = [blade(1, 5), blade(2, 3), blade(3, 6), blade(4, 9, { hand: 'Двуручное', twoHand: true }), blade(5, 4, { slot: 'offhand', hand: 'Левая рука' }), gear(6, 'offhand', { shield: true, armorFlat: 100 }),
  gear(7, 'chest', { armorType: 'mail', armorFlat: 50, strength: 3 }), gear(8, 'chest', { armorType: 'mail', armorFlat: 60 }), gear(9, 'chest', { armorType: 'plate', armorFlat: 200 }), gear(10, 'chest', { armorType: 'mail', armorFlat: 90, requiredLevel: 30 }),
  gear(11, 'finger', { stamina: 1 }), gear(12, 'finger', { stamina: 2 }), gear(13, 'finger', { stamina: 9 }), blade(14, 4, { hand: 'Правая рука' })];
function fixture(worn, bag, o) {
  const hero = { cls: 'warrior', level: 25, gear: Object.assign({}, worn), items: {} }, log = [];
  for (const id of Object.values(worn).concat(bag)) hero.items[id] = (hero.items[id] || 0) + 1;
  const nodes = { battle: { hidden: true }, result: { hidden: true } };
  const c = Object.assign({ B, S: { hero, tab: 'map', money: 0 }, vendorSavePending: false, esc: String, azItemIconHtml: () => '', moneyHtml: String, $: id => nodes[id], tvToast: t => log.push('toast ' + t), renderHero() {}, dmGearPause: () => log.push('pause'),
    save: () => { log.push('save'); return true; }, retryVendorSave: () => true, document: { querySelectorAll: () => [] } }, o);
  c.window = c; vm.createContext(c); vm.runInContext(code, c); c.THINGS = THINGS; vm.runInContext('gearItems.push(...THINGS)', c);
  const item = id => THINGS.find(i => i.id === id), run = (s, id) => { c.item = item(id); return vm.runInContext(s, c); };
  return { hero, c, log, nodes, key: id => run('gearWearKey(S.hero, item)', id), row: id => run('lootRowHtml(item, 1)', id), wear: id => run('lootWear(item)', id), closed: () => vm.runInContext('gearClosed()', c) };
}
let n = 0; const ok = (name, fn) => { fn(); n++; console.log('ok ' + name); };
ok('two hands: the empty one, then the one with the worse weapon', () => {
  assert.equal(fixture({ mainhand: 1, offhand: 2 }, [3]).key(3), 'offhand'); assert.equal(fixture({ mainhand: 2, offhand: 1 }, [3]).key(3), 'mainhand');
  assert.equal(fixture({ mainhand: 3 }, [1]).key(1), 'offhand'); assert.equal(fixture({}, [1]).key(1), 'mainhand'); assert.equal(fixture({ mainhand: 3, offhand: 1 }, [2]).key(2), null);
});
ok('two rings: only an empty finger, their stats are not compared', () => { assert.equal(fixture({ finger1: 11 }, [13]).key(13), 'finger2'); assert.equal(fixture({ finger1: 11, finger2: 12 }, [13]).key(13), null); });
ok('one touch never takes off a second thing', () => {
  assert.equal(fixture({ mainhand: 1, offhand: 6 }, [4]).key(4), null, 'a two-hander and the shield'); assert.equal(fixture({ mainhand: 1, offhand: 2 }, [4]).key(4), null);
  assert.equal(fixture({ mainhand: 1 }, [4]).key(4), 'mainhand'); assert.equal(fixture({ mainhand: 4 }, [6]).key(6), null, 'a shield and the two-hander'); assert.equal(fixture({ mainhand: 4 }, [5]).key(5), null);
  const f = fixture({ mainhand: 14 }, [6]); assert.equal(f.key(6), 'offhand');
});
ok('no button: another class or level, not better, not in the bag', () => {
  const f = fixture({ chest: 7 }, [8, 10]); assert.equal(f.key(8), 'chest'); assert.equal(f.key(10), null, 'level 30'); assert.equal(f.key(9), null, 'not in the bag');
  assert.equal(fixture({ chest: 7 }, [9]).key(9), null, 'plate before level 40'); assert.equal(fixture({ chest: 8 }, [7]).key(7), null);
});
ok('a row: what changes and the button, «Надето» after it, the old thing gets no button', () => {
  const f = fixture({ chest: 7 }, [8]); assert.ok(f.row(8).includes('Броня +10 · Сила -3') && f.row(8).includes('data-loot-wear')); assert.equal(f.wear(8), ''); assert.equal(f.hero.gear.chest, 8);
  assert.deepEqual(f.log, ['pause', 'save']); assert.ok(f.row(8).includes('Надето') && !f.row(8).includes('data-loot-wear')); assert.ok(!f.row(7).includes('data-loot-wear')); assert.equal(f.hero.items[7], 1, 'the old one is in the bag');
  const two = fixture({ mainhand: 1 }, [1]); assert.ok(two.row(1).includes('data-loot-wear') && !two.row(1).includes('Надето'), 'a second copy of a worn sword');
});
ok('saving: an unsaved trade first, a failure is told', () => {
  const f = fixture({ chest: 7 }, [8], { retryVendorSave: () => false }); assert.ok(f.wear(8).includes('Не удалось сохранить')); assert.equal(f.hero.gear.chest, 7); assert.deepEqual(f.log, []);
  const g = fixture({ chest: 7 }, [8], { save: () => false }); assert.ok(g.wear(8).includes('не сохранено')); assert.equal(g.hero.gear.chest, 8, 'as from the bag');
});
ok('closed in a fight and on the road, open on the map and in the results', () => {
  const f = fixture({}, []); assert.equal(f.closed(), false); f.c.S.walk = {}; assert.equal(f.closed(), true); f.c.S.walk = null; f.c.S.amb = {}; assert.equal(f.closed(), true);
  f.nodes.battle.hidden = false; assert.equal(f.closed(), true, 'the fight goes on'); f.nodes.result.hidden = false; assert.equal(f.closed(), false, 'results of an ambush');
});
console.log(n + ' passed');
