'use strict';
/* Owner 2026-12-06: the merchant sells white gear for all six slots to every class; the equipment window shows worn items as icon cells. */
const vm=require('node:vm'),assert=require('node:assert/strict');
const source=require('./lib_engine_load.cjs').source('src/scripts/script-06.txt');
function section(start,end){const a=source.indexOf(start),b=source.indexOf(end,a);assert.ok(a>=0&&b>a,start);return source.slice(a,b);}
const dm=section('  function dmCatalogue(){','  function dmGrant(');
const code=dm+section('  const gearItems=','  function equipmentStats(')+section('  var vendorSavePending','  function vendorSaleRender(');
const h={cls:'warrior',money:100000,items:{},gear:{},tav:{st:0}},c={h,S:{hero:h},B:{primaryKey:()=>'strength',CLASSES:{}},tavOf:()=>h.tav,save:()=>true,qState:()=>0};
Object.defineProperty(c.S,'money',{get:()=>h.money,set:n=>{h.money=n;}});
vm.createContext(c);vm.runInContext(code+';this.gearItems=gearItems;',c);
const items=c.gearItems,vend=items.filter(i=>i.vendorGear);
assert.equal(new Set(items.map(i=>i.id)).size,items.length,'unique ids');
assert.equal(vend.length,3*(12+10+3),'3 tiers × (4 armor slots × 3 armor types + 10 weapons + 3 off-hands)');
assert.ok(vend.every(i=>i.id>=930000&&i.id<933000&&i.color==='#ffffff'&&[5,15,25].includes(i.requiredLevel)&&i.vendorPrice>0&&i.price>0&&i.price<i.vendorPrice&&i.iconPath&&i.allowedClasses.length),'fields');
/* Review 2026-12-14 (К5): the generated weapons have no Classic damage numbers — worn, they leave the hero unarmed. They stay defined (bags, saves,
   selling) but are not for sale until the Classic merchant (LOOT-04): every main-hand weapon and the off-hand dagger; armour, shields and orbs are sold. */
const noDmg=vend.filter(i=>i.noDamage);
assert.equal(noDmg.length,3*(10+1),'3 tiers × (10 weapons + off-hand dagger) without damage');
assert.ok(vend.filter(i=>i.slot==='mainhand').every(i=>i.noDamage&&!Array.isArray(i.dmg)),'every generated weapon is marked');
for(const i of noDmg)assert.equal(vm.runInContext('vendorItemPrice('+i.id+')',c),0,'not for sale: '+i.name);
const SLOTS=['head','chest','legs','feet','offhand'];
for(const cls of ['warrior','paladin','hunter','rogue','priest','mage','warlock','druid'])
  for(const slot of SLOTS)for(const lvl of [5,15,25])assert.ok(vend.some(i=>i.slot===slot&&i.requiredLevel===lvl&&i.allowedClasses.includes(cls)),cls+' '+slot+' '+lvl);
for(const cls of ['warrior','paladin','hunter','rogue','priest','mage','warlock','druid'])for(const slot of ['head','chest','legs','feet'])for(const lvl of [5,15,25])
  assert.ok(vend.some(i=>i.slot===slot&&i.requiredLevel===lvl&&i.allowedClasses.includes(cls)&&vm.runInContext('vendorItemPrice('+i.id+')',c)>0),'armour for sale: '+cls+' '+slot+' '+lvl);
const armorOf={warrior:'mail',paladin:'mail',hunter:'leather',rogue:'leather',druid:'leather',mage:'cloth',priest:'cloth',warlock:'cloth'};
for(const i of vend.filter(i=>i.armorType))assert.ok(i.allowedClasses.every(k=>armorOf[k]===i.armorType),'armor type by class '+i.name);
assert.ok(vend.filter(i=>i.slot==='mainhand').every(i=>i.weaponType&&(i.strength||i.agility||i.intellect)&&i.stamina),'weapons carry type and stats');
assert.ok(vend.filter(i=>['head','chest','legs','feet'].includes(i.slot)).every(i=>i.armorFlat>0&&!i.stamina&&!i.strength&&!i.agility&&!i.intellect),'white armor: armor only');
/* tiers grow */
const chest=t=>vend.find(i=>i.slot==='chest'&&i.armorType==='mail'&&i.requiredLevel===t).armorFlat;assert.ok(chest(5)<chest(15)&&chest(15)<chest(25));
/* buying: price from the item, class check, old fixed prices kept */
assert.equal(vm.runInContext('vendorItemPrice(1433)',c),120);
const sword=vend.find(i=>i.weaponType==='sword'&&i.strength&&i.requiredLevel===5),mail=vend.find(i=>i.slot==='chest'&&i.armorType==='mail'&&i.requiredLevel===5),robe=vend.find(i=>i.slot==='chest'&&i.armorType==='cloth'&&i.requiredLevel===5);
assert.equal(vm.runInContext('vendorItemPrice('+mail.id+')',c),mail.vendorPrice);
let r=vm.runInContext('buyVendorItem(h,'+mail.id+')',c);assert.equal(r.ok,true);assert.equal(h.items[mail.id],1);assert.equal(h.money,100000-mail.vendorPrice);
r=vm.runInContext('buyVendorItem(h,'+sword.id+')',c);assert.equal(r.ok,false,'a weapon without damage is not sold');assert.equal(h.items[sword.id],undefined);assert.equal(h.money,100000-mail.vendorPrice);
r=vm.runInContext('buyVendorItem(h,'+robe.id+')',c);assert.equal(r.ok,false,'warrior cannot buy a cloth robe');assert.equal(h.items[robe.id],undefined);
assert.equal(vm.runInContext('vendorItemPrice(2954)',c),0,'quest reward is not for sale');
/* equipment window (SLOT-01): worn items show their icon in the CharacterFrame slot, empty slots the 1.12 slot picture */
assert.ok(source.includes("if(worn){b.innerHTML=azItemIconHtml(worn);")&&source.includes("b.style.backgroundImage='url('+F['ps'+s.tex]+')';"),'slot icons');
console.log('Vendor gear tests passed: '+vend.length+' generated white items, unique ids, all 8 classes × 5 slots × 3 tiers, armor type by class, weapon types and stats, weapons without damage not for sale, prices, class-checked purchase, slot icon cells. Rendering is covered by the browser screenshots.');
