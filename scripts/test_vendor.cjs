'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
let source=require('./lib_engine_load.cjs').source('src/scripts/script-06.txt');
new vm.Script(source);
function section(start,end){const a=source.indexOf(start),b=source.indexOf(end,a);assert.ok(a>=0&&b>a,start);return source.slice(a,b);}
const code=section('  const gearItems=','  function equipmentStats(')+section('  var vendorSavePending','  function vendorSaleRender(');
function fixture(money=10000){const h={cls:'warrior',level:20,money,items:{},gear:{},tav:{st:5,coll:{}}},env={fail:false,saved:[]},c={h,env,S:{hero:h},tavOf:()=>h.tav,save:()=>{env.saved.push(JSON.stringify(h));return !env.fail;}};Object.defineProperty(c.S,'money',{get:()=>h.money,set:n=>{h.money=n;}});vm.createContext(c);vm.runInContext(code,c);return c;}
function call(c,expression){return vm.runInContext(expression,c);}
let c=fixture();let r=call(c,'buyVendorItem(h,847)');assert.equal(r.ok,true);assert.equal(r.saved,true);assert.equal(c.h.money,8251);assert.equal(c.h.items[847],1);assert.equal(c.h.gear.chest,undefined);let stored=JSON.parse(c.env.saved[0]);assert.equal(stored.money,8251);assert.equal(stored.items[847],1);
r=call(c,'buyVendorStones(h,10)');assert.equal(r.ok,true);assert.equal(c.h.money,7251);assert.equal(c.h.tav.st,15);stored=JSON.parse(c.env.saved.at(-1));assert.equal(stored.money,7251);assert.equal(stored.tav.st,15);
c=fixture(71);assert.equal(call(c,'buyVendorStones(h,1)').ok,false);assert.equal(c.h.money,71);assert.equal(c.h.tav.st,5);assert.equal(c.env.saved.length,0);assert.equal(call(c,'buyVendorItem(h,847)').ok,false);
c=fixture();for(const id of [2954,1433,999,-1])assert.equal(call(c,'buyVendorItem(h,'+id+')').ok,false);for(const quantity of [0,-1,2,1.5])assert.equal(call(c,'buyVendorStones(h,'+quantity+')').ok,false);
c.other={items:{},gear:{},tav:{st:0}};assert.equal(call(c,'buyVendorItem(other,847)').ok,false);assert.equal(call(c,'buyVendorStones(other,1)').ok,false);
c=fixture();c.h.items[847]=Number.MAX_SAFE_INTEGER;assert.equal(call(c,'buyVendorItem(h,847)').ok,false);assert.equal(c.h.money,10000);
c=fixture();c.h.tav.st=Number.MAX_SAFE_INTEGER;assert.equal(call(c,'buyVendorStones(h,1)').ok,false);assert.equal(c.h.money,10000);
c=fixture();c.env.fail=true;r=call(c,'buyVendorStones(h,10)');assert.equal(r.ok,true);assert.equal(r.saved,false);assert.equal(c.h.money,9000);assert.equal(c.h.tav.st,15);assert.equal(c.vendorSavePending,true);
assert.equal(call(c,'buyVendorStones(h,1)').ok,false);assert.equal(call(c,'buyVendorItem(h,847)').ok,false);c.h.items[847]=2;assert.equal(call(c,'sellInventoryItem(h,847)'),false);
assert.equal(call(c,'retryVendorSave()'),false);assert.equal(c.h.money,9000);assert.equal(c.h.tav.st,15);c.env.fail=false;assert.equal(call(c,'retryVendorSave()'),true);assert.equal(c.vendorSavePending,false);assert.equal(c.h.money,9000);assert.equal(c.h.tav.st,15);assert.equal(call(c,'sellInventoryItem(h,847)'),true);assert.equal(c.h.items[847],1);
c=fixture();c.save=()=>{throw Error('storage');};assert.equal(call(c,'buyVendorItem(h,847)').saved,false);assert.equal(c.vendorSavePending,true);
assert.ok(source.includes("['equipment','Снаряжение'],['food','Провизия'],['sale','Продажа'],['buyback','Выкуп']"));assert.ok(source.includes('vendorSavePending=!saved'));
// LOOT-04: the shop shows a class only what it wears: two best pieces of every kind for the level, then the next ones it has not grown to.
{ const f=fixture(1e6);f.hLevel=()=>f.h.level;const show=(cls,level)=>{f.h.cls=cls;f.h.level=level;return JSON.parse(call(f,'JSON.stringify(vendorGoods(h).map(i=>[i.id,i.slot,i.requiredLevel||1,i.armorType||i.weaponType]))'));};
  const kinds=(rows,l)=>{const n={};for(const r of rows)if(r[2]<=l)n[r[1]+r[3]]=(n[r[1]+r[3]]||0)+1;return n;};
  const war=show('warrior',16);assert.ok(war.some(r=>r[0]===2024),'Espadon at 16');assert.equal(war[0][1],'mainhand','weapons first');assert.ok(war.length<70,'a short list: '+war.length);
  const locked=war.findIndex(r=>r[2]>16);assert.ok(locked>0&&war.slice(locked).every(r=>r[2]>16),'what is too early goes last');
  assert.ok(kinds(war,16).chestmail<=2);const mage=show('mage',16);assert.ok(mage.length&&!mage.some(r=>['mail','leather','plate','axe'].includes(r[3])),'a mage sees no mail');
  assert.equal(call(f,'buyVendorItem(h,2024)').ok,false,'a mage buys no sword for two hands'); }
// Filters of the gear (owner 2026-12-26): wearable at once, what is better than the worn first (gearBetterKeys decides), a slot; food and stones on their own tab.
{ const f=fixture(1e6);f.hLevel=()=>16;f.better=new Set();const pick=o=>{f.o=o;return JSON.parse(call(f,'Object.assign(vendorFilter,o);JSON.stringify(vendorPicked(h,vendorGoods(h)).map(x=>[x.item.id,x.item.slot,x.item.requiredLevel||1,x.better]))'));};
  vm.runInContext('gearBetterKeys=(hero,i)=>better.has(i.id)?[i.slot]:[]',f);const goods=JSON.parse(call(f,'JSON.stringify(vendorGoods(h).map(i=>[i.id,i.slot,i.requiredLevel||1,false]))'));
  assert.equal(call(f,'JSON.stringify(vendorFilter)'),'{"wear":false,"better":false,"slot":""}');assert.deepEqual(pick({wear:false}),goods,'without the filters: the whole shop in its order');
  const can=goods.filter(r=>r[2]<=16);assert.ok(can.length<goods.length);assert.deepEqual(pick({wear:true}),can);
  const up=[can.at(-1)[0],can[3][0]];up.forEach(id=>f.better.add(id));assert.deepEqual(pick({}).slice(0,3).map(r=>r[0]),[up[1],up[0],can[0][0]],'the better first, the order kept');assert.deepEqual(pick({better:true}).map(r=>r[0]),[up[1],up[0]]);
  assert.deepEqual(pick({better:false,slot:'chest'}).map(r=>r[0]).sort(),can.filter(r=>r[1]==='chest').map(r=>r[0]).sort());
  const slots=JSON.parse(call(f,'JSON.stringify(vendorSlots(vendorGoods(h)))'));assert.ok(slots.some(s=>s[0]==='chest'&&s[1]==='Грудь'));assert.deepEqual(slots.map(s=>s[0]),[...new Set(slots.map(s=>s[0]))]);
  call(f,"vendorFilter.slot='neck';vendorSlots(vendorGoods(h))");assert.equal(call(f,'vendorFilter.slot'),'','a slot the shop has nothing for is let go'); }
// Food and water (owner 2026-12-23): packs of five at the Classic price (MaNGOS item_template), the best tier of the hero's level; a rest in the dungeon takes one per hero.
{ const {source:_s,...raw}=JSON.parse(fs.readFileSync('src/quests/vendor-food.json','utf8'));assert.deepEqual([raw.food,raw.water],[{4656:[5,25],4541:[5,125],422:[5,500],1707:[5,1000],3927:[5,2000]},{159:[5,25],1179:[5,125],1205:[5,500],1708:[5,1000],1645:[5,2000],8766:[5,4000]}]);
  const meals=(food,water)=>({dungeonMeals:()=>({food,water})}),make=(level,food,water)=>{const f=fixture();f.hLevel=()=>level;f.B=meals(food,water);f.run=null;vm.runInContext(section('  function mealGoods(','  function newDungeonRun('),f);return f;};
  const best=l=>{const f=make(l,1,1);return call(f,"[mealBest('health').id,mealBest('mana').id].join()");};assert.deepEqual([1,5,14,15,25,35,45,60].map(best),['4656,159','4541,1179','4541,1179','422,1205','1707,1708','3927,1645','3927,8766','3927,8766']);
  let f=make(20,5,3);assert.equal(call(f,'dungeonSupplies([1])'),null,'an empty bag');
  let b=call(f,'buyVendorItem(h,422)');assert.equal(b.ok,true);assert.equal(f.h.items[422],5);assert.equal(f.h.money,9500);assert.equal(call(f,'dungeonSupplies([1])'),null,'food without water');
  call(f,'buyVendorItem(h,1205)');assert.equal(f.h.money,9000);assert.equal(JSON.stringify(call(f,'dungeonSupplies([1])').items),'[[422,5],[1205,3]]');
  f.run={supplies:call(f,'dungeonSupplies([1])')};call(f,'paySupplies()');assert.equal(f.h.items[422],5,'not eaten yet');f.run.supplies.used=true;call(f,'paySupplies();paySupplies()');assert.equal(f.h.items[422],undefined);assert.equal(f.h.items[1205],2);
  f=make(20,3,0);f.h.items={4541:50};assert.equal(JSON.stringify(call(f,'dungeonSupplies([1])')),'{"items":[[4541,3]],"give":{"health":[243.6,243.6,243.6],"mana":[]},"weak":true}','old food gives its own number');f.h.items={422:2,4541:50};assert.equal(JSON.stringify(call(f,'dungeonSupplies([1])')),'{"items":[[422,2],[4541,1]],"give":{"health":[null,null,243.6],"mana":[]},"weak":true}','the best first');f.h.items={422:1,3728:2};assert.equal(call(f,'dungeonSupplies([1])'),null,'food with a buff is kept for the buff (STAT-01 decision 17)');f.h.items={422:1,4606:2};assert.equal(JSON.stringify(call(f,'dungeonSupplies([1])').items),'[[422,1],[4606,2]]','any food of the tier counts');
  f=make(4,1,0);assert.equal(call(f,'buyVendorItem(h,422)').ok,false,'level'); }
console.log('Merchant tests passed: complete patched UI syntax, server-independent price lookup, item and stone purchases, single serialized balances, inventory overflow, insufficient money, active-character checks, unsaved trade lock and non-purchasing save retries. Tab interactions and real browser storage are not covered.');
