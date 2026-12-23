'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
let source=require('./lib_engine_load.cjs').source('src/scripts/script-06.txt');
new vm.Script(source);
function section(start,end){const a=source.indexOf(start),b=source.indexOf(end,a);assert.ok(a>=0&&b>a,start);return source.slice(a,b);}
const code=section('  const gearItems=','  function equipmentStats(')+section('  var vendorSavePending','  function vendorSaleRender(');
function fixture(money=10000){const h={cls:'warrior',level:20,money,items:{},gear:{},tav:{st:5,coll:{}}},env={fail:false,saved:[]},c={h,env,S:{hero:h},tavOf:()=>h.tav,save:()=>{env.saved.push(JSON.stringify(h));return !env.fail;}};Object.defineProperty(c.S,'money',{get:()=>h.money,set:n=>{h.money=n;}});vm.createContext(c);vm.runInContext(code,c);return c;}
function call(c,expression){return vm.runInContext(expression,c);}
let c=fixture();let r=call(c,'buyVendorItem(h,1433)');assert.equal(r.ok,true);assert.equal(r.saved,true);assert.equal(c.h.money,9928);assert.equal(c.h.items[1433],1);assert.equal(c.h.gear.chest,undefined);let stored=JSON.parse(c.env.saved[0]);assert.equal(stored.money,9928);assert.equal(stored.items[1433],1);
r=call(c,'buyVendorStones(h,10)');assert.equal(r.ok,true);assert.equal(c.h.money,8928);assert.equal(c.h.tav.st,15);stored=JSON.parse(c.env.saved.at(-1));assert.equal(stored.money,8928);assert.equal(stored.tav.st,15);
c=fixture(71);assert.equal(call(c,'buyVendorStones(h,1)').ok,false);assert.equal(c.h.money,71);assert.equal(c.h.tav.st,5);assert.equal(c.env.saved.length,0);assert.equal(call(c,'buyVendorItem(h,1433)').ok,false);
c=fixture();for(const id of [2954,999,-1])assert.equal(call(c,'buyVendorItem(h,'+id+')').ok,false);for(const quantity of [0,-1,2,1.5])assert.equal(call(c,'buyVendorStones(h,'+quantity+')').ok,false);
c.other={items:{},gear:{},tav:{st:0}};assert.equal(call(c,'buyVendorItem(other,1433)').ok,false);assert.equal(call(c,'buyVendorStones(other,1)').ok,false);
c=fixture();c.h.items[1433]=Number.MAX_SAFE_INTEGER;assert.equal(call(c,'buyVendorItem(h,1433)').ok,false);assert.equal(c.h.money,10000);
c=fixture();c.h.tav.st=Number.MAX_SAFE_INTEGER;assert.equal(call(c,'buyVendorStones(h,1)').ok,false);assert.equal(c.h.money,10000);
c=fixture();c.env.fail=true;r=call(c,'buyVendorStones(h,10)');assert.equal(r.ok,true);assert.equal(r.saved,false);assert.equal(c.h.money,9000);assert.equal(c.h.tav.st,15);assert.equal(c.vendorSavePending,true);
assert.equal(call(c,'buyVendorStones(h,1)').ok,false);assert.equal(call(c,'buyVendorItem(h,1433)').ok,false);c.h.items[1433]=2;assert.equal(call(c,'sellInventoryItem(h,1433)'),false);
assert.equal(call(c,'retryVendorSave()'),false);assert.equal(c.h.money,9000);assert.equal(c.h.tav.st,15);c.env.fail=false;assert.equal(call(c,'retryVendorSave()'),true);assert.equal(c.vendorSavePending,false);assert.equal(c.h.money,9000);assert.equal(c.h.tav.st,15);assert.equal(call(c,'sellInventoryItem(h,1433)'),true);assert.equal(c.h.items[1433],1);
c=fixture();c.save=()=>{throw Error('storage');};assert.equal(call(c,'buyVendorItem(h,1433)').saved,false);assert.equal(c.vendorSavePending,true);
assert.ok(source.includes("['equipment','Товары'],['stones','Камни призыва'],['sale','Продажа']"));assert.ok(source.includes('vendorSavePending=!saved'));
// Food and water (owner 2026-12-23): packs of five at the Classic price (MaNGOS item_template), the best tier of the hero's level; a rest in the dungeon takes one per hero.
{ const {source:_s,...raw}=JSON.parse(fs.readFileSync('src/quests/vendor-food.json','utf8'));assert.deepEqual([raw.food,raw.water],[{4656:[5,25],4541:[5,125],422:[5,500]},{159:[5,25],1179:[5,125]}]);
  const meals=(food,water)=>({dungeonMeals:()=>({food,water})}),make=(level,food,water)=>{const f=fixture();f.hLevel=()=>level;f.B=meals(food,water);f.run=null;vm.runInContext(section('  function mealGoods(','  function newDungeonRun('),f);return f;};
  const best=l=>{const f=make(l,1,1);return call(f,"[mealBest('health').id,mealBest('mana').id].join()");};assert.deepEqual([1,5,14,15,60].map(best),['4656,159','4541,1179','4541,1179','422,1179','422,1179']);
  let f=make(20,5,3);assert.equal(call(f,'dungeonSupplies([1])'),null,'an empty bag');
  let b=call(f,'buyVendorItem(h,422)');assert.equal(b.ok,true);assert.equal(f.h.items[422],5);assert.equal(f.h.money,9500);assert.equal(call(f,'dungeonSupplies([1])'),null,'food without water');
  call(f,'buyVendorItem(h,1179)');assert.equal(f.h.money,9375);assert.equal(JSON.stringify(call(f,'dungeonSupplies([1])').items),'[[422,5],[1179,3]]');
  f.run={supplies:call(f,'dungeonSupplies([1])')};call(f,'paySupplies()');assert.equal(f.h.items[422],5,'not eaten yet');f.run.supplies.used=true;call(f,'paySupplies();paySupplies()');assert.equal(f.h.items[422],undefined);assert.equal(f.h.items[1179],2);
  f=make(20,3,0);f.h.items={4541:50};assert.equal(call(f,'dungeonSupplies([1])'),null,'food below the tier');f.h.items={422:1,3728:2};assert.equal(call(f,'dungeonSupplies([1])'),null,'food with a buff is kept for the buff (STAT-01 decision 17)');f.h.items={422:1,4606:2};assert.equal(JSON.stringify(call(f,'dungeonSupplies([1])').items),'[[422,1],[4606,2]]','any food of the tier counts');
  f=make(4,1,0);assert.equal(call(f,'buyVendorItem(h,422)').ok,false,'level'); }
console.log('Merchant tests passed: complete patched UI syntax, server-independent price lookup, item and stone purchases, single serialized balances, inventory overflow, insufficient money, active-character checks, unsaved trade lock and non-purchasing save retries. Tab interactions and real browser storage are not covered.');
