'use strict';
/* Owner 2026-12-23 («Удали все ненастоящие вещи», PLAN rule 14): every item of the game is a Classic item. The 117 invented ones (the old vest, the Elwynn
   profile gear, the merchant's white gear, the old Deadmines loot) are gone: a save that holds them loads without them and keeps everything else. */
const vm=require('node:vm'),assert=require('node:assert/strict');
const source=require('./lib_engine_load.cjs').source('src/scripts/script-06.txt');
function section(start,end){const a=source.indexOf(start),b=source.indexOf(end,a);assert.ok(a>=0&&b>a,start);return source.slice(a,b);}
const code=section('  const gearItems=','  function equipmentStats(')+section('  const START_OUTFITS','  function starterKitItems(')+section('  var vendorSavePending','  function vendorSaleRender(');
const h={cls:'warrior',level:20,money:100000,items:{},gear:{},tav:{st:0}},c={h,B:require('./lib_engine_load.cjs')(),S:{hero:h},tavOf:()=>h.tav,save:()=>true,qState:()=>0};
Object.defineProperty(c.S,'money',{get:()=>h.money,set:n=>{h.money=n;}});
vm.createContext(c);vm.runInContext(code+';this.gearItems=gearItems;',c);
const items=c.gearItems;
assert.equal(new Set(items.map(i=>i.id)).size,items.length,'unique ids');
for(const i of items)assert.ok(Number.isInteger(i.id)&&i.id>0&&i.id<25000&&i.origin!=='azerot'&&(i.classic||/classicdb/.test(i.source)),'a Classic item: '+i.id+' '+i.name); // 1.12 ids end below 25000
for(const i of items)assert.ok(i.icon&&require('node:fs').existsSync(require('node:path').join(__dirname,'../src/assets/icons',i.icon+'.jpg')),'icon in the game: '+i.icon+' of '+i.name);
/* a save with invented items, in the bag and worn */
const invented=[57001,910001,910044,921000,921062,930001,930233,931021,932011];
h.items=Object.fromEntries(invented.map(id=>[id,2]).concat([[1433,1],[6085,1]]));h.gear={head:930001,chest:1433,legs:921000,mainhand:931021,offhand:932011};
assert.deepEqual({...vm.runInContext('cleanInventory(h.items)',c)},{1433:1,6085:1});assert.deepEqual({...vm.runInContext('cleanGear(h)',c)},{chest:1433});
/* LOOT-04: the merchant sells the white goods of the Classic vendors (scripts/build_vendor_goods.py), food and water; grey drops are not sold */
const goods=require('../src/generated/vendor-goods.json');
const sold=items.filter(i=>vm.runInContext('vendorItemPrice('+i.id+')',c)>0);assert.deepEqual([...sold.map(i=>i.id)].sort((a,b)=>a-b),Object.keys(goods).map(Number).concat([159,422,1179,1205,1645,1707,1708,3927,4541,4656,8766]).sort((a,b)=>a-b));
for(const i of sold)if(!i.buy)assert.ok(i.color==='#ffffff'&&(i.armorFlat||i.dmg)&&i.price>0&&i.price<goods[i.id],'a white piece that sells for less than it costs: '+i.id+' '+i.name);
for(const id of invented.concat(2954,1433))assert.equal(vm.runInContext('buyVendorItem(h,'+id+')',c).ok,false,'not for sale: '+id);
assert.equal(vm.runInContext('buyVendorItem(h,847)',c).ok,true);assert.equal(h.money,98251);
/* equipment window (SLOT-01): worn items show their icon in the CharacterFrame slot, empty slots the 1.12 slot picture */
assert.ok(source.includes("if(worn){b.innerHTML=azItemIconHtml(worn);")&&source.includes("b.style.backgroundImage='url('+F['ps'+s.tex]+')';"),'slot icons');
console.log('Item catalogue passed: '+items.length+' items, all Classic; invented items leave the bag and the slots of an old save; the merchant sells Classic items only.');
