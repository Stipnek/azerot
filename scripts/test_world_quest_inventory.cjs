'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
let source=require('./lib_engine_load.cjs').source('src/scripts/script-06.txt');
new vm.Script(source);
const gs=source.indexOf('  const gearItems='),start=source.indexOf('  function inventoryCount('),end=source.indexOf('  function equipmentStats(',start);
assert.ok(gs>=0&&start>gs&&end>start,'Inventory dependency slices');
const code=source.slice(gs,start)+source.slice(start,end);
const id='quest:ef_bundle:wood';
const B={durability:vm.runInThisContext(fs.readFileSync('src/core/durability.js','utf8'))(require('../src/generated/durability.json'))};
function fixture(items={},gear={}){
  const h={cls:'warrior',level:20,items,gear,money:100},context={S:{hero:h},h,B};
  Object.defineProperty(context.S,'money',{get:()=>h.money,set:n=>{h.money=n;}});
  vm.createContext(context);vm.runInContext(code,context);return context;
}
let c=fixture({[id]:4,1433:2,unknown:9},{chest:1433,feet:id});
let clean=vm.runInContext('cleanInventory(h.items)',c);
assert.equal(clean[id],4);assert.equal(clean[1433],2);assert.equal(clean.unknown,undefined);
c.h.items=JSON.parse(JSON.stringify(clean));
assert.equal(vm.runInContext('cleanInventory(h.items)["quest:ef_bundle:wood"]',c),4);
assert.equal(vm.runInContext('cleanGear(h).feet',c),undefined);
assert.equal(vm.runInContext('cleanGear(h).chest',c),1433);
assert.equal(vm.runInContext('sellInventoryItem(h,"quest:ef_bundle:wood")',c),false);
assert.equal(c.h.items[id],4);assert.equal(c.h.money,100);
assert.equal(vm.runInContext('addInventoryItem(h,"quest:ef_bundle:wood",1)',c),false,'Equipment grant API must not grant quest objects');
assert.equal(vm.runInContext('gearItems.some(i=>i.id==="quest:ef_bundle:wood")',c),false,'Quest item must not enter equipment/drop catalogue');
assert.equal(vm.runInContext('sellInventoryItem(h,1433)',c),true);
assert.equal(c.h.items[1433],1);assert.equal(c.h.money,114);
for(const bad of [-1,1.5,null,false,{},'invalid',Infinity,NaN]){
  c=fixture({[id]:bad});assert.equal(vm.runInContext('cleanInventory(h.items)["quest:ef_bundle:wood"]',c),undefined);
}
c=fixture({[id]:'4'});assert.equal(vm.runInContext('cleanInventory(h.items)["quest:ef_bundle:wood"]',c),4);
c=fixture();assert.equal(vm.runInContext('cleanInventory(h.items)["quest:ef_bundle:wood"]',c),undefined);
assert.ok(source.includes('questCells=questBag(h)')&&source.includes('concat(questCells)')); // SLOT-01: quest items are cells of the WoW bag
console.log('Quest inventory helpers passed: combined patch syntax, known-item save round-trip, quantity validation, no equipment/vendor/drop catalogue entry and unchanged ordinary sales. Bag rendering and collection gameplay require separate browser tests.');
