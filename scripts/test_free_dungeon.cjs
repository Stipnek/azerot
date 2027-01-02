'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
let source=require('./lib_engine_load.cjs').source('src/scripts/script-06.txt');
new vm.Script(source);
const engine={module:{exports:{}}};vm.runInNewContext(require('./lib_engine_load.cjs').source('src/scripts/script-05.txt'),engine,{timeout:15000});const B=engine.module.exports;
function section(start,end){const a=source.indexOf(start),b=source.indexOf(end,a);assert.ok(a>=0&&b>a,start);return source.slice(a,b);}
const code=section('  const gearItems=','  function equipmentStats(')+section('  const dungeonRoomReceipts','  function beginBattle(')+section('  function giveXp(','  /* Новый уровень')+section('  function questRewardEncounter(','  function turnIn(');
function fixture(status=3){
 const key='dungeon:deadmines',hero={q:{[key]:status},hxp:{me:B.xpAt(20),g1:0,g2:B.xpAt(30)}},events={begins:[],travel:[],saved:[],buttons:[]},nodes={battle:{hidden:true}};
 const q={k:key,d:'deadm',rep:true};
 const c={B,S:{hero,chars:[hero],party:['me','g1'],main:'warrior',level:20,enc:'hogger',auto:false,amb:null,walk:null},run:null,st:null,playing:false,tavBusy:null,autoTimer:null,lines:[],QUESTS:[q],PLACES:{deadm:{z:'westfall'}},ZONES:{},
 document:{getElementById:id=>id==='hero-services'?{append:b=>events.buttons.push(b)}:null},
 gearButton:(text,fn)=>({textContent:text,onclick:fn}),$:id=>nodes[id],travel:(place,fn)=>{events.travel.push(place);fn();},wingsLoading:(dk,fn)=>fn(),vitalsLevelUp(){},restSpend:()=>0,clearTimeout(){},setTimeout(){},partyArg:()=>[],
 isDungeon:key=>key.startsWith('dungeon:'),questDungeonSync:()=>[],beginBattle:(key,carry)=>events.begins.push({key,carry}),rosterKeys:()=>['g1','g2'],tavRec:k=>c.mates[k]||null,mates:{},toPrep(){events.back=1;},tvToast:x=>{events.toast=x;},learnedSkillIds:()=>null,bookNew:{},hLevel:key=>B.levelOf(hero.hxp[key]||0),
 syncLevel:()=>{c.S.level=B.levelOf(hero.hxp.me);},save:()=>{events.saved.push(JSON.stringify(hero));return true;},encOf:key=>key==='dungeon:deadmines'?B.DUNGEONS.deadmines:B.ENCOUNTERS.hogger};
 vm.createContext(c);vm.runInContext(code,c);return {c,hero,events,q,nodes};
}
for(const status of [0,1,2,3]){const f=fixture(status);assert.equal(vm.runInContext("enterDungeon('deadmines')",f.c),true);assert.equal(f.c.run.idx,0);assert.equal(f.c.run.carry,null);assert.deepEqual(f.events.travel,['deadm']);assert.equal(f.events.begins[0].key,B.DUNGEONS.deadmines.rooms[0]);assert.equal(f.hero.q['dungeon:deadmines'],status);}
let f=fixture();vm.runInContext('settleRepeatedDungeonQuests();settleRepeatedDungeonQuests()',f.c);assert.equal(f.events.buttons.length,0);assert.equal(f.q.rep,undefined);
f.hero.rep={'dungeon:deadmines':2};f.hero.q['dungeon:deadmines']=0;vm.runInContext('settleRepeatedDungeonQuests()',f.c);assert.equal(f.hero.q['dungeon:deadmines'],3);
f=fixture();vm.runInContext("enterDungeon('deadmines')",f.c);const first=f.c.run,initial=f.hero.hxp.me;
for(const key of B.DUNGEONS.deadmines.rooms){f.c.room={encounter:key,result:'win',heroes:[{hp:100,maxHp:100,mana:50,maxMana:50}]};vm.runInContext('settleDungeonRoom(room)',f.c);const idx=f.c.run.idx,xp=f.hero.hxp.me;vm.runInContext('settleDungeonRoom(room)',f.c);assert.equal(f.c.run.idx,idx);assert.equal(f.hero.hxp.me,xp);}
assert.equal(f.c.run.state,'cleared');assert.equal(f.hero.hxp.me-initial,B.dungeonXp(20,'deadmines'));assert.ok(f.hero.hxp.g1>0);assert.equal(f.hero.hxp.g2,B.xpAt(30),'Classic XP (2026-12-10): Deadmines mobs are gray for a level-30 companion');
f.c.run=null;assert.equal(vm.runInContext("enterDungeon('deadmines')",f.c),true);assert.notEqual(f.c.run,first);assert.equal(f.c.run.idx,0);assert.equal(f.c.run.kills,0);assert.equal(f.c.run.xp,0);assert.equal(f.c.run.carry,null);
f.c.room={encounter:B.roomKey(f.c.run),result:'lose',heroes:[]};const before=f.hero.hxp.me;vm.runInContext('settleDungeonRoom(room)',f.c);assert.equal(f.c.run.state,'wipe');assert.equal(f.hero.hxp.me,before);
for(const auto of [false,true]){f=fixture();f.c.S.auto=!auto;vm.runInContext("enterDungeon('deadmines',"+auto+")",f.c);assert.equal(f.c.S.auto,auto,'«Авто» of the lobby leads the run, a run by hand does not');}
f=fixture();f.c.S.walk={};assert.equal(vm.runInContext("enterDungeon('deadmines')",f.c),false);f.c.S.walk=null;f.nodes.battle.hidden=false;assert.equal(vm.runInContext("enterDungeon('deadmines')",f.c),false);
f=fixture();const bonus=vm.runInContext("questRewardEncounter('dungeon:deadmines')",f.c);assert.equal(bonus.rooms,null);assert.equal(B.xpFor(20,bonus),Math.round(2600*B.XP_GAIN),'Deadmines quest turn-in gives the Classic 2600 XP and the owner\'s 10%');
assert.ok(source.includes('  settleRepeatedDungeonQuests();'));assert.ok(source.includes('id="again">Новый забег'));
/* the next dungeon is a row of DUNGEONS: its own place, rooms and quest key, the same code */
B.DUNGEONS.second=Object.assign({},B.DUNGEONS.deadmines,{at:'gate',rooms:['dm_rhahk']});f=fixture();f.c.PLACES.gate={z:'elwynn'};assert.equal(vm.runInContext("enterDungeon('second')",f.c),true);assert.deepEqual(f.events.travel,['gate']);assert.equal(f.c.S.enc,'dungeon:second');assert.equal(f.c.run.dk,'second');assert.deepEqual([...f.c.run.rooms],['dm_rhahk']);
for(const file of fs.readdirSync('src/scripts/script-06'))assert.equal(/deadmines/i.test(fs.readFileSync('src/scripts/script-06/'+file,'utf8')),false,'the interface names no dungeon by its key: '+file);
f=fixture();assert.equal(vm.runInContext("enterDungeon('nowhere')",f.c),false);
// one named legend in a dungeon (owner 2027-01-01); a hero raised to legendary is not one; a new run after an old one asks the same
f=fixture();f.c.S.party=['me','g1','g2'];f.c.mates={g1:{r:4,br:4},g2:{r:4,br:0}};assert.equal(vm.runInContext("enterDungeon('deadmines')",f.c),true);
f=fixture();f.c.S.party=['me','g1','g2'];f.c.mates={g1:{r:4,br:4},g2:{r:4,br:4}};assert.equal(vm.runInContext("enterDungeon('deadmines')",f.c),false);assert.deepEqual(f.events.travel,[]);
f.c.S.enc='dungeon:deadmines';vm.runInContext('startBattle()',f.c);assert.equal(f.events.begins.length,0);assert.equal(f.events.back,1);assert.match(f.events.toast,/легенд/);
/* minLevel: the door is closed below it, as in Classic (the Stockade: 15) */
B.DUNGEONS.second.minLevel=61;f=fixture();f.c.PLACES.gate={z:'elwynn'};assert.equal(vm.runInContext("enterDungeon('second')",f.c),false);B.DUNGEONS.second.minLevel=1;assert.equal(vm.runInContext("enterDungeon('second')",f.c),true);
for(const [key,d] of Object.entries(B.DUNGEONS))for(const room of d.optional||[])assert.ok(d.detours[room]?.button&&d.detours[room].name,key+': words for the optional room '+room);
console.log('Free Deadmines entry, migration, room XP, repeat guards and fresh runs passed. Service instant-start button is absent. Lobby clicks are checked separately in Chromium.');
