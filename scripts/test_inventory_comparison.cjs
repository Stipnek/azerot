'use strict';
const vm=require('node:vm'),assert=require('node:assert/strict');
let source=require('./lib_engine_load.cjs').source('src/scripts/script-06.txt');
new vm.Script(source);
/* SLOT-01: the item tooltip (GameTooltip style) of non-Classic items and the short stat line under worn item names. The old
   «При замене» rows (azGearStatRows) left with the list window; the tooltip compares with the item in the target slot. */
const pick=(name,end)=>{const a=source.indexOf('  function '+name+'('),b=source.indexOf(end,a);assert.ok(a>=0&&b>a,name);return source.slice(a,b);};
const ctx={B:{WEAPON_TYPES:{sword:'Меч'}},canEquipQuestGear:(h,i)=>!i.allowedClasses||i.allowedClasses.includes(h.cls),classicHeroLevel:h=>h.level,questLootLines:()=>[['classic','']]};
vm.createContext(ctx);vm.runInContext(pick('azGearShortStats','\n')+pick('azGearTipLines','  function renderGearPanel('),ctx);
const lines=(h,i)=>JSON.parse(JSON.stringify(ctx.azGearTipLines(h,i)));
assert.equal(ctx.azGearShortStats({armorFlat:23,stamina:7}),'23 брон. · +7 вын.');assert.equal(ctx.azGearShortStats({}),'');
let l=lines({cls:'mage',level:5},{label:'Грудь',armorType:'cloth',armorFlat:12,stamina:2,requiredLevel:5});
assert.deepEqual(l,[['Грудь\tТкань',''],['Броня: 12',''],['+2 к выносливости',''],['Требуется уровень 5','']]);
l=lines({cls:'mage',level:4},{label:'Правая рука',weaponType:'sword',strength:2,requiredLevel:5,allowedClasses:['warrior']});
assert.deepEqual(l,[['Правая рука\tМеч','r'],['+2 к силе',''],['Требуется уровень 5','r'],['Не подходит вашему классу.','r']]);
assert.deepEqual(lines({cls:'mage',level:4},{classic:true}),[['classic','']]);
assert.ok(source.includes("line('По сравнению с надетым «'+old.name+'»:','cmp')"));
console.log('Inventory comparison passed: tooltip lines (slot and material, armour, stats, level and class in red), Classic items via questLootLines, short stat line. Browser appearance not covered.');
