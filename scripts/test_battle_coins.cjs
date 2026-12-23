'use strict';
const vm = require('node:vm');
const assert = require('node:assert/strict');
const source = require('./lib_engine_load.cjs').source('src/scripts/script-06.txt');
new vm.Script(source);
// The helper as the game runs it: the receipt map and creditBattleCoins / battleCoinsHtml (everything up to finish()).
function slice(start, end) { const a = source.indexOf(start), b = source.indexOf(end, a); assert.ok(a >= 0 && b > a && source.indexOf(start, a + 1) < 0, start); return source.slice(a, b); }
const helper = slice('  const battleCoinReceipts = new WeakMap();', '\n') + '\n' + slice('  function creditBattleCoins(state, dungeon) {', '  function finish() {');
function fixture() {
  const context = {S:{hero:{},money:100,amb:null},B:{ENCOUNTERS:{ordinary:{level:1},room:{level:10}}},save:()=>true,moneyHtml:n=>String(n)};
  vm.createContext(context);
  vm.runInContext(helper, context);
  return context;
}
function battle(key='ordinary', count=2) {
  return {result:'win',encounter:key,enemies:Array.from({length:count},()=>({hp:0}))};
}
function credit(context, state) {
  context.state=state;
  return vm.runInContext('creditBattleCoins(state)',context);
}
let c=fixture(), s=battle(), r=credit(c,s);
assert.equal(r.money,20);assert.equal(r.saved,true);assert.equal(c.S.money,120);
assert.equal(credit(c,s),r);assert.equal(c.S.money,120);
c=fixture();s=battle();s.result='lose';assert.equal(credit(c,s),null);assert.equal(c.S.money,100);
c=fixture();s=battle();s.test=true;assert.equal(credit(c,s),null);assert.equal(c.S.money,100);
c=fixture();c.S.amb={};assert.equal(credit(c,battle()),null);assert.equal(c.S.money,100);
c=fixture();c.S.hero=null;assert.equal(credit(c,battle()),null);
c=fixture();assert.equal(credit(c,battle('unknown')),null);
c=fixture();assert.equal(credit(c,battle('ordinary',0)),null);
c=fixture();s=battle();s.enemies.forEach(e=>e.hp=1);assert.equal(credit(c,s),null);
c=fixture();r=credit(c,battle('room',3));assert.equal(r.money,44);assert.equal(c.S.money,144);
credit(c,battle('room',3));assert.equal(c.S.money,188);
c=fixture();c.save=()=>false;s=battle();r=credit(c,s);assert.equal(r.saved,false);credit(c,s);assert.equal(c.S.money,120);
c.receipt=r;assert.ok(vm.runInContext('battleCoinsHtml(receipt)',c).includes('Не закрывайте'));
c=fixture();c.save=()=>{throw Error('storage denied');};r=credit(c,battle());assert.equal(r.saved,false);
assert.equal(vm.runInContext('battleCoinsHtml(null)',c),'');
c=fixture();r=credit(c,battle());c.receipt=r;assert.ok(vm.runInContext('battleCoinsHtml(receipt)',c).includes('Получено: 20'));
/* LOOT-03: a dungeon room pays the Classic money of its bosses, the other enemies as in any fight; without the room's result nothing changes. */
c=fixture();c.B.DUNGEON_LOOT={room:[{enemy:'boss'}]};s=battle('room',3);s.enemies[0].key='boss';c.state=s;c.d={money:200};
r=vm.runInContext('creditBattleCoins(state,d)',c);assert.equal(r.money,200+29);assert.equal(vm.runInContext('creditBattleCoins(state,d)',c),r);assert.equal(c.S.money,329);
c=fixture();c.B.DUNGEON_LOOT={room:[{enemy:'boss'}]};s=battle('room',1);s.enemies[0].key='boss';c.state=s;c.d={money:51};assert.equal(vm.runInContext('creditBattleCoins(state,d)',c).money,51);
console.log('Battle coin tests passed: syntax, source anchors, win/loss/test/ambush, defeated enemies, room scaling, repeat guard, save errors and receipt rendering. Not a browser gameplay test.');
