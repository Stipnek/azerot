'use strict';
const vm = require('node:vm');
const assert = require('node:assert/strict');
const source = require('./lib_engine_load.cjs').source('src/scripts/script-06.txt');
new vm.Script(source);
// The helper as the game runs it: the receipt map and creditBattleCoins / battleCoinsHtml (everything up to finish()).
function slice(start, end) { const a = source.indexOf(start), b = source.indexOf(end, a); assert.ok(a >= 0 && b > a && source.indexOf(start, a + 1) < 0, start); return source.slice(a, b); }
const helper = slice('  const battleCoinReceipts = new WeakMap();', '\n') + '\n' + slice('  function lootedEnemies(', '  /* LOOT-05') + slice('  function creditBattleCoins(state, dungeon) {', '  function finish() {');
function fixture() {
  const context = {S:{hero:{},money:100,amb:null},B:{ENCOUNTERS:{ordinary:{level:1,enemies:['thug','thug']},room:{level:10,enemies:['thug','thug','thug']},wolves:{level:1,enemies:['wolf']}},rollEnemyCoins:key=>({thug:10,boss:999})[key]||0},save:()=>true,moneyHtml:n=>String(n)};
  vm.createContext(context);
  vm.runInContext(helper, context);
  return context;
}
function battle(key='ordinary', count=2) {
  return {result:'win',encounter:key,enemies:Array.from({length:count},()=>({key:'thug',hp:0}))};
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
c=fixture();r=credit(c,battle('room',3));assert.equal(r.money,30);assert.equal(c.S.money,130);
credit(c,battle('room',3));assert.equal(c.S.money,160);
/* LOOT-04: Classic coins of each enemy: a beast has none, a summoned enemy pays nothing */
c=fixture();s=battle('wolves',1);s.enemies[0].key='wolf';assert.equal(credit(c,s),null);assert.equal(c.S.money,100);
c=fixture();assert.equal(credit(c,battle('ordinary',5)).money,20);
c=fixture();c.save=()=>false;s=battle();r=credit(c,s);assert.equal(r.saved,false);credit(c,s);assert.equal(c.S.money,120);
c.receipt=r;assert.ok(vm.runInContext('battleCoinsHtml(receipt)',c).includes('Не закрывайте'));
c=fixture();c.save=()=>{throw Error('storage denied');};r=credit(c,battle());assert.equal(r.saved,false);
assert.equal(vm.runInContext('battleCoinsHtml(null)',c),'');
c=fixture();r=credit(c,battle());c.receipt=r;assert.ok(vm.runInContext('battleCoinsHtml(receipt)',c).includes('Получено: 20'));
/* LOOT-03: a dungeon room pays the Classic money of its bosses, the other enemies as in any fight; without the room's result nothing changes. */
c=fixture();c.B.DUNGEON_LOOT={room:[{enemy:'boss'}]};c.B.ENCOUNTERS.room.enemies=['boss','thug','thug'];s=battle('room',3);s.enemies[0].key='boss';c.state=s;c.d={money:200};
r=vm.runInContext('creditBattleCoins(state,d)',c);assert.equal(r.money,200+20);assert.equal(vm.runInContext('creditBattleCoins(state,d)',c),r);assert.equal(c.S.money,320);
c=fixture();c.B.DUNGEON_LOOT={room:[{enemy:'boss'}]};c.B.ENCOUNTERS.room.enemies=['boss','thug','thug'];s=battle('room',1);s.enemies[0].key='boss';c.state=s;c.d={money:51};assert.equal(vm.runInContext('creditBattleCoins(state,d)',c).money,51);
{ const B=require('./lib_engine_load.cjs')();for(const [key,[lo,hi]] of Object.entries(B.WORLD_LOOT.coins)){assert.equal(B.rollEnemyCoins(key,()=>0),lo);assert.equal(B.rollEnemyCoins(key,()=>0.999999),hi);}
  assert.deepEqual([...B.WORLD_LOOT.coins.koboldVermin],[1,4]);assert.equal(B.rollEnemyCoins('timberWolf',Math.random),0);
  const q=require('../src/generated/quest-data.json').quests;assert.equal(q.kobold_camp.money,25,'Kobold Camp Cleanup, quest_template 1.12');
  const c={QUEST_DATA:{quests:q},encOf:()=>({level:1,type:'talk'})};vm.createContext(c);vm.runInContext(slice('  function qMoney(k) {','  function moneyParts('),c);
  for(const k in q)assert.equal(vm.runInContext('qMoney('+JSON.stringify(k)+')',c),q[k].money===undefined?24:q[k].money,k); }
console.log('Battle coin tests passed: syntax, source anchors, win/loss/test/ambush, defeated enemies, room scaling, repeat guard, save errors and receipt rendering. Not a browser gameplay test.');
