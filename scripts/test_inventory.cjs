'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
let source=require('./lib_engine_load.cjs').source('src/scripts/script-06.txt');
new vm.Script(source);
const start=source.indexOf('  function inventoryCount('),end=source.indexOf('  function equipmentStats(',start);assert.ok(start>=0&&end>start);
const catalog=source.slice(source.indexOf('  const gearItems='),start),helper=source.slice(start,end);
const B={durability:vm.runInThisContext(fs.readFileSync('src/core/durability.js','utf8'))(require('../src/generated/durability.json'))};
function fixture(items={},gear={}){const h={items,gear,money:100},c={S:{hero:h},h,B};Object.defineProperty(c.S,'money',{get:()=>h.money,set:n=>{h.money=n;}});vm.createContext(c);vm.runInContext(catalog+helper,c);return c;}
let c=fixture({1433:3,2954:1});
let clean=vm.runInContext('cleanInventory(h.items)',c);assert.equal(clean[1433],3);assert.equal(clean[2954],1);
c.h.items=JSON.parse(JSON.stringify(clean));assert.equal(vm.runInContext('cleanInventory(h.items)[1433]',c),3);
c=fixture({1433:true,2954:'2',999:4});clean=vm.runInContext('cleanInventory(h.items)',c);assert.equal(clean[1433],1);assert.equal(clean[2954],2);assert.equal(clean[999],undefined);
for(const bad of [-1,1.5,NaN,Infinity,{},'no',false]){c=fixture({1433:bad},{chest:1433});assert.equal(vm.runInContext('inventoryCount(h.items,1433)',c),0);assert.equal(vm.runInContext('cleanGear(h).chest',c),undefined);}
c=fixture({1433:3},{chest:1433});assert.equal(vm.runInContext('bagItemCount(h,gearItems.find(i=>i.id===1433))',c),2);
assert.equal(vm.runInContext('sellInventoryItem(h,1433)',c),true);assert.equal(c.h.items[1433],2);assert.equal(c.h.money,114);
assert.equal(vm.runInContext('sellInventoryItem(h,1433)',c),true);assert.equal(c.h.items[1433],1);assert.equal(c.h.money,128);
assert.equal(vm.runInContext('sellInventoryItem(h,1433)',c),false);assert.equal(c.h.gear.chest,1433);assert.equal(c.h.items[1433],1);
c=fixture({1433:1});assert.equal(vm.runInContext('sellInventoryItem(h,1433)',c),true);assert.equal(c.h.items[1433],undefined);assert.equal(c.h.money,114);
/* LOOT-01: Кюлоты Ночного Дозора (2954) — награда Classic с ценой продажи Classic; торговец берёт их, как в Classic. */
c=fixture({2954:1});const pantsPrice=vm.runInContext('gearItems.find(i=>i.id===2954).price',c);assert.ok(pantsPrice>0);assert.equal(vm.runInContext('sellInventoryItem(h,2954)',c),true);assert.equal(c.h.items[2954],undefined);
// owner 2026-12-12: a stack sells several at once; worn copies and more than the bag holds are refused.
c=fixture({1433:6},{chest:1433});assert.equal(vm.runInContext('sellInventoryItem(h,1433,6)',c),false);assert.equal(vm.runInContext('sellInventoryItem(h,1433,0)',c),false);assert.equal(vm.runInContext('sellInventoryItem(h,1433,1.5)',c),false);assert.equal(c.h.items[1433],6);
assert.equal(vm.runInContext('sellInventoryItem(h,1433,4)',c),true);assert.equal(c.h.items[1433],2);assert.equal(c.h.money,156);assert.equal(vm.runInContext('sellInventoryItem(h,1433,1)',c),true);assert.equal(c.h.items[1433],1);assert.equal(c.h.gear.chest,1433);
c=fixture({1433:2});c.other={items:{1433:2},gear:{}};assert.equal(vm.runInContext('sellInventoryItem(other,1433)',c),false);
assert.equal(vm.runInContext('addInventoryItem(h,1433,1)',c),true);assert.equal(c.h.items[1433],3);
assert.equal(vm.runInContext('addInventoryItem(h,999,1)',c),false);assert.equal(vm.runInContext('addInventoryItem(h,1433,-1)',c),false);
c=fixture({1433:Number.MAX_SAFE_INTEGER});assert.equal(vm.runInContext('addInventoryItem(h,1433,1)',c),false);assert.equal(c.h.items[1433],Number.MAX_SAFE_INTEGER);
c=fixture();vm.runInContext("gearItems.push({id:90001,slot:'feet',label:'Ступни',name:'Test',price:1})",c);assert.equal(vm.runInContext('addInventoryItem(h,90001,4)',c),true);assert.equal(vm.runInContext('cleanInventory(h.items)[90001]',c),4);
assert.ok(source.includes('const BAG_CELLS=80,BAG_COLS=8;')); // the bag of 80, laid out in test_equipment_full_bag.cjsassert.ok(source.includes('items:cleanInventory(h.items)'));
console.log('Inventory tests passed: combined UI syntax, quantities, legacy values, JSON round-trip, worn-copy reservation, single-copy sales, character isolation, overflow and catalogue extension. Full browser inventory interaction is not covered.');
