'use strict';
const vm=require('node:vm'),assert=require('node:assert/strict');
let source=require('./lib_engine_load.cjs').source('src/scripts/script-06.txt');
new vm.Script(source);
/* SLOT-01: the item tooltip (GameTooltip style) of non-Classic items (the names and stats beside the slots left the window, owner 2026-12-24). The old
   «При замене» rows (azGearStatRows) left with the list window; the tooltip compares with the item in the target slot. */
const pick=(name,end)=>{const a=source.indexOf('  function '+name+'('),b=source.indexOf(end,a);assert.ok(a>=0&&b>a,name);return source.slice(a,b);};
const ctx={B:{WEAPON_TYPES:{sword:'Меч'}},canEquipQuestGear:(h,i)=>!i.allowedClasses||i.allowedClasses.includes(h.cls),classicHeroLevel:h=>h.level,questLootLines:()=>[['Пояс · Ткань',''],['+2 · +3','g']],gearBinds:i=>!!i.binds,gearUnique:()=>false,gearWearLine:(h,i)=>i.worn?['Прочность: '+i.worn,'']:null,inventoryCount:(items,id)=>items&&items[id]||0,boundCount:(h,i)=>h.bound&&h.bound[i.id]||0};
ctx.ITEM_BINDS={pickup:[8]};vm.createContext(ctx);vm.runInContext(pick('azGearTipLines','  function renderGearPanel(')+pick('gearBindLine','  function boundCount('),ctx);
const lines=(h,i)=>JSON.parse(JSON.stringify(ctx.azGearTipLines(h,i)));
let l=lines({cls:'mage',level:5},{label:'Грудь',armorType:'cloth',armorFlat:12,stamina:2,requiredLevel:5});
assert.deepEqual(l,[['Грудь\tТкань',''],['Броня: 12',''],['+2 к выносливости',''],['Требуется уровень 5','']]);
l=lines({cls:'mage',level:4},{label:'Правая рука',weaponType:'sword',strength:2,requiredLevel:5,allowedClasses:['warrior']});
assert.deepEqual(l,[['Правая рука\tМеч','r'],['+2 к силе',''],['Требуется уровень 5','r'],['Не для вашего класса','r']]);
assert.deepEqual(lines({cls:'mage',level:4},{classic:true}),[['Пояс\tТкань',''],['+2 · +3','g']],'slot and material stand at both edges, as in WoW');
assert.deepEqual(lines({cls:'mage',level:4,items:{9:1}},{id:9,classic:true,worn:'4 / 5'})[2],['Прочность: 4 / 5','']);assert.equal(lines({cls:'mage',level:4,items:{}},{id:9,classic:true,worn:'4 / 5'}).length,2,'only of a thing he has');
const first=(items,bound)=>lines({cls:'mage',level:4,items,bound},{id:7,classic:true,binds:true})[0][0];
assert.deepEqual([first({7:1}),first({7:1},{7:1}),first({7:2},{7:1}),first({})],['Становится персональным при надевании','Персональный предмет','Становится персональным при надевании','Становится персональным при надевании'],'the binding, the words of 1.12');
assert.deepEqual([{8:1},{}].map(items=>lines({cls:'mage',level:4,items},{id:8,classic:true})[0][0]),['Персональный предмет','Становится персональным при получении'],'bound when picked up (owner 2026-12-30)');
assert.ok(source.includes("line('Вместо «'+old.name+'»:','cmp')"));
console.log('Inventory comparison passed: tooltip lines (slot and material, armour, stats, level and class in red), Classic items via questLootLines. Browser appearance not covered.');
