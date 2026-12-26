'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
let source=require('./lib_engine_load.cjs').source('src/scripts/script-06.txt');
new vm.Script(source);
const engine={module:{exports:{}}};vm.runInNewContext(require('./lib_engine_load.cjs').source('src/scripts/script-05.txt'),engine,{timeout:15000});const B=engine.module.exports;
const begin=source.indexOf('  function questItemReceipt('),end=source.indexOf('  function navOff()',begin);
const catalogStart=source.indexOf('  const gearItems='),inventoryEnd=source.indexOf('  function equipmentStats(',catalogStart),statsEnd=source.indexOf('  function hasMorbentsBane(',inventoryEnd);
assert.ok(catalogStart>=0&&inventoryEnd>catalogStart&&statsEnd>inventoryEnd&&begin>=0&&end>begin);
const code=source.slice(catalogStart,statsEnd)+source.slice(begin,end);
function fixture(key='kobold_camp',options={}){
 const q={k:key,goalGate:options.goalGate!==false,rep:!!options.rep};
 const hero={cls:options.cls,level:8,items:Object.assign({},options.items),gear:Object.assign({},options.gear),q:{[key]:options.state??2},dly:{},rep:{}};
 const events={xp:0,sounds:0,toasts:[],saved:null,journal:0};
 const tv={st:0},node={textContent:'',classList:{remove(){}}};
 const c={B,isDungeon:key=>key.startsWith('dungeon:'),S:{hero,money:0,specs:{me:options.spec}},QUESTS:[q],DAY:86400000,PULL_COST:50,
 gameIcon:k=>'<i>'+k+'</i>',esc:s=>String(s).replace(/[&<>"]/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[x])),
 qIdx:k=>k===key?0:-1,qState:k=>hero.q[k]||0,questKillsDone:()=>options.goals!==false,
 runQuestAction:()=>false,elwynnGatherCfg:()=>({key:'ef_bundle'}),questSound(){events.sounds++;},
 encOf:()=>({res:0}),qMoney:()=>40,giveXp:()=>{events.xp++;return {main:100,mainUp:0};},
 qStones:()=>6,tavOf:()=>tv,setQ:(k,v)=>{hero.q[k]=v;},qRepN:k=>hero.rep[k]||0,
 syncLevel(){},save:()=>{events.saved=JSON.stringify(hero);return options.save!==false;},
 qVisible:()=>false,renderHead(){},renderMap(){},renderJournal(){events.journal++;},$:()=>node,moneyHtml:n=>'<span>'+n+'</span>',
 tvToast:(html,duration,acts)=>events.toasts.push({html,duration,acts}),azItemIconHtml:()=>'<svg></svg>'};
 c.window=c;c.matchMedia=()=>({matches:false,addEventListener(){}});
 require('./lib_hero_preview.cjs')(B,c,options.spec);vm.createContext(c);vm.runInContext(code,c);c.key=key;
 return {c,hero,tv,events,turn(){vm.runInContext('turnIn(key)',c);}};
}
const D=JSON.parse(JSON.stringify(vm.runInContext('QUEST_DATA',fixture().c)));
let f=fixture();f.turn();assert.equal(f.events.xp,1,'kobold_camp (Classic 7) has no item reward and is turned in');assert.deepEqual({...f.hero.items},{});assert.ok(!f.events.toasts[0].html.includes('Получено в сумку'));assert.equal(f.events.toasts[0].duration,4200);
f.turn();assert.equal(f.events.xp,1);assert.equal(f.c.S.money,40);assert.equal(f.tv.st,6);assert.equal(f.events.toasts.length,1);
// LOOT-01: Morbent Fel (Classic 55) — choice of three, plus a fixed Torch of Holy Flame; the old automatic Night Watch Pantaloons are gone.
f=fixture('cl_sven15',{cls:'priest',spec:'holy'});assert.deepEqual(D.quests.cl_sven15.loot,{choice:[2954,2953,1282],fixed:[[7344,1]]});
f.turn();assert.equal(f.events.xp,0,'a choice is required');assert.equal(f.c.S.qsel,'cl_sven15','an automatic hand-in opens the quest card for the choice');assert.equal(f.c.S.qopen,true);f.turn();assert.equal(f.events.journal,1,'with the card open the journal is redrawn');assert.equal(f.hero.q.cl_sven15,2);assert.deepEqual({...f.hero.items},{});
assert.equal(vm.runInContext('selectQuestGear(S.hero,key,2954)',f.c),true);f.turn();assert.equal(f.events.xp,1);assert.equal(f.hero.items[2954],1);assert.equal(f.hero.items[7344],1);assert.equal(f.hero.items[2953],undefined);
assert.ok(f.events.toasts[0].html.includes('Кюлоты Ночного Дозора'));assert.ok(f.events.toasts[0].html.includes('Факел Божественного пламени'));assert.ok(f.events.toasts[0].html.includes('Ячейка пуста')&&f.events.toasts[0].html.includes('data-loot-wear'),'the pants go to an empty slot: the button is in the notice');assert.equal(JSON.parse(f.events.saved).items[7344],1);
for(const state of [0,1,3]){f=fixture('cl_kabobs',{state});f.turn();assert.equal(f.events.xp,0);assert.equal(f.events.toasts.length,0);assert.deepEqual({...f.hero.items},{});}
f=fixture('cl_kabobs',{goals:false});f.turn();assert.equal(f.events.xp,0);assert.deepEqual({...f.hero.items},{});
// several fixed rewards with counts (food ×4 and its recipe) go to the bag together
f=fixture('cl_kabobs');f.turn();assert.equal(f.events.xp,1);assert.equal(f.hero.items[1017],4);assert.equal(f.hero.items[2701],1);assert.equal(f.events.toasts[0].duration,6500);assert.deepEqual([...f.events.toasts[0].acts],[],'a notice with items catches the touches');
// overflow of one reward: nothing is granted, the quest is not turned in
f=fixture('cl_sven15',{cls:'warrior',spec:'prot',items:{7344:Number.MAX_SAFE_INTEGER}});vm.runInContext('selectQuestGear(S.hero,key,2953)',f.c);f.turn();
assert.equal(f.events.xp,0);assert.equal(f.hero.q.cl_sven15,2);assert.deepEqual({...f.hero.items},{7344:Number.MAX_SAFE_INTEGER});assert.equal(f.c.S.money,0);assert.ok(f.events.toasts[0].html.includes('Квест не сдан'));
f=fixture('ordinary',{goalGate:false});f.turn();f.turn();assert.equal(f.events.xp,1);assert.equal(f.events.toasts.length,1);
// no daily quests (owner 2026-12-12: none in Classic): turn-in has no daily branch
assert.ok(!/\.daily\b|\bdly\[/.test(code),'turn-in code has no daily branch');
f=fixture('repeatable',{rep:true});f.turn();f.turn();assert.equal(f.events.xp,1);assert.equal(f.hero.rep.repeatable,1);
f=fixture('cl_kabobs',{save:false});f.turn();assert.ok(f.events.toasts[0].html.includes('Не удалось сохранить'));
vm.runInContext("gearItems.find(i=>i.id===1017).name='<img src=x onerror=alert(1)>'",f.c);f.c.before={};f.c.after={1017:1};assert.ok(vm.runInContext('lootBoxHtml([{items:questItemReceipt(before,after),saved:true}])',f.c).includes('&lt;img'));
// Hogger: every Classic choice for every class (no class filter); what the class cannot wear is still selectable (sold to a vendor)
let classes=0;
for(const [cls,spec] of [['warrior','prot'],['paladin','holy'],['druid','balance'],['rogue','combat'],['hunter','mm'],['mage','fire'],['priest','holy'],['warlock','aff']]){
 f=fixture('hogger',{cls,spec});const options=vm.runInContext('questGearOptions(S.hero,key)',f.c);assert.deepEqual([...options.map(i=>i.id)],[6085,6084,6215]);
 f.turn();assert.equal(f.events.xp,0);assert.equal(f.hero.q.hogger,2);
 const wear=options.map(i=>vm.runInContext('canEquipQuestGear(S.hero,gearItems.find(x=>x.id==='+i.id+'))',f.c));
 f.c.choice=options.find((i,n)=>!wear[n])?.id||options[0].id;assert.equal(vm.runInContext('selectQuestGear(S.hero,key,choice)',f.c),true);f.turn();assert.equal(f.events.xp,1);assert.equal(f.hero.items[f.c.choice],1);assert.equal(Object.keys(f.hero.items).length,1);classes++;
}
f=fixture('hogger',{cls:'mage',spec:'fire'});f.c.other={cls:'mage'};assert.equal(vm.runInContext('selectQuestGear(other,key,6215)',f.c),false,'only the active hero chooses');assert.equal(vm.runInContext('selectQuestGear(S.hero,key,2953)',f.c),false,'a reward of another quest is not a Hogger option');
// Classic 1.12 proficiencies
const wear=(cls,id,level=20)=>{const g=fixture('hogger',{cls});g.hero.level=level;g.c.id=id;return vm.runInContext('canEquipQuestGear(S.hero,gearItems.find(x=>x.id===id))',g.c);};
assert.equal(wear('mage',6085),false,'leather on a mage');assert.equal(wear('rogue',6085),true);assert.equal(wear('warrior',2954),true,'warriors wear cloth in Classic');
assert.equal(wear('mage',6215),true,'two-hand staff');assert.equal(wear('paladin',6215),false,'paladins have no staves');assert.equal(wear('rogue',5579),false,'no two-hand maces for rogues');
assert.equal(wear('priest',2953),true,'a cloak fits anyone');assert.equal(wear('priest',2916),false,'priests carry no shields');assert.equal(wear('warrior',2916),true);
const twoHand=D.items['6215'],cloak=D.items['2953'];assert.equal(twoHand.twoHand,true);assert.equal(twoHand.slot,'mainhand');assert.equal(cloak.slot,'back');
// SLOT-01: the back slot exists and its stats count; a two-hand weapon frees the off hand
f=fixture('hogger',{cls:'mage',spec:'fire',items:{2953:1,6215:1,932011:1},gear:{back:2953,mainhand:6215,offhand:932011}});
assert.deepEqual({...vm.runInContext('cleanGear(S.hero)',f.c)},{back:2953,mainhand:6215});assert.equal(vm.runInContext("equipmentStats('me').stamina",f.c),2+(cloak.stamina||0));
// the catalogue: every reward item is in gearItems with a vendored icon name; cut kinds are absent
const ids=Object.keys(D.items).map(Number);assert.ok(ids.length>100);
for(const id of ids){const item=vm.runInContext('gearItems.find(i=>i.id==='+id+')',f.c);assert.ok(item&&item.classic&&/^[a-z0-9_]+$/.test(item.icon),id);assert.ok(fs.existsSync(require('node:path').join(__dirname,'..','src/assets/icons',item.icon+'.jpg')),item.icon);if(item.kind==='gear')assert.ok(item.slot&&item.label,id);}
// potions are back for the two consumable slots (owner 2026-12-12, STAT-01 decision 16)
assert.deepEqual([D.quests.ef_escape.loot.fixed,D.quests.wt_goods1.loot.fixed],[[[118,5]],[[929,5]]]);
for(const cut of [2575,3342])assert.equal(D.items[cut],undefined,'cut by the owner: '+cut);
for(const q of Object.values(D.quests))if(q.loot){assert.ok(q.loot.choice.length!==1);for(const id of q.loot.choice.concat(q.loot.fixed.map(x=>x[0])))assert.ok(D.items[id],id);}
assert.ok(source.includes('    renderQuestGear(k);'));assert.ok(/blocked=[^;]*\|\|!canEquipQuestGear\(h,item\)[^;]*;\s*if\(blocked\)for\(const b of buttons\)b\.disabled=true;/.test(source),'a thing of another class cannot be put on');assert.ok(source.includes("if(item.kind==='gear'&&!canEquipQuestGear(hero,item))out.push(['Не для вашего класса','r']);"));
console.log('Quest receipts (LOOT-01): Classic choice and fixed rewards, all-or-nothing grants, '+classes+' classes with Hogger choices, Classic proficiencies, all Classic slots and two-hand rules, catalogue of '+ids.length+' items. DOM clicks and real saves still need browser checks.');
