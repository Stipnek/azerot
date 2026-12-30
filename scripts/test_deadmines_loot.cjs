'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
let source=require('./lib_engine_load.cjs').source('src/scripts/script-06.txt');
new vm.Script(source);
const engine={module:{exports:{}}};vm.runInNewContext(require('./lib_engine_load.cjs').source('src/scripts/script-05.txt'),engine,{timeout:15000});const B=engine.module.exports;
function section(a,b){const x=source.indexOf(a),y=source.indexOf(b,x);assert.ok(x>=0&&y>x,a);return source.slice(x,y);}
const code=section('  const gearItems=','  function equipmentStats(')+section('  const dungeonRoomReceipts','  function beginBattle(')+section('  let dungeonGearDialog','  function bindTail(')+section('  function runNext()','  function runRest(');
function fixture(cls='warrior',spec='prot'){const hero={cls,items:{},gear:{}},events={saves:0,xp:0,begins:[]},nodes={result:{hidden:false},rdetour:{},rnext:{},runstat:{}};const c={B,esc:s=>String(s),S:{hero,main:cls,specs:{me:spec},auto:true},run:null,autoTimer:null,Map,Math,clearTimeout(){},$:id=>nodes[id],save:()=>{events.saves++;return true;},syncLevel(){},questDungeonSync:()=>[],giveXp:()=>{events.xp++;return {main:10};},statusLine:()=>'',roomLeave(){},renderRoom(){},renderGearPanel:(h,s,fn)=>{events.refresh=fn;},gearButton:(text,fn)=>({textContent:text,onclick:fn}),beginBattle:(key,carry)=>events.begins.push({key,carry}),document:{body:{append(){}},createElement:()=>({open:false,parts:{},setAttribute(){},querySelector(k){return this.parts[k]||(this.parts[k]={append(){},textContent:''});},showModal(){this.open=true;},close(){this.open=false;}})}};vm.createContext(c);vm.runInContext(code,c);return {c,hero,events,exec:s=>vm.runInContext(s,c)};}
function room(f,key){f.c.run=B.newRun('deadmines',[],f.c.S.main,20,123);f.c.run.rooms=[key];f.c.state={encounter:key,result:'win',heroes:[{hp:100,maxHp:100,mana:50,maxMana:50}]};}
let scenarios=0;
const ROOMS=B.DUNGEONS.deadmines.rooms.concat(B.DUNGEONS.deadmines.optional),plain=x=>JSON.parse(JSON.stringify(x));
/* The Classic tables (VMaNGOS): one item of each boss group; ids and chances written out here as the owner's prompt gives them. */
const GROUPS={dm_rhahk:[{5187:95,872:5}],dm_sneed:[{2169:90,1937:10},{5195:65,5194:35}],dm_gilnid:[{5199:55,1156:45}],dm_smite:[{5192:40,5196:40,7230:20}],
 dm_green:[{5201:40,10403:30,5200:30}],vancleef:[{5193:30,5202:30,5191:20,10399:20}],dm_cookie:[{5197:65,5198:35}],dm_johnson:[{5444:65,5443:35}]};
const HALLS=B.DUNGEONS.deadmines.rooms.filter(k=>!GROUPS[k]);assert.deepEqual(plain(HALLS),['dm_mine','dm_mast','dm_tunnel','dm_deck'],'four rooms have no boss');assert.deepEqual(plain(ROOMS.filter(k=>!HALLS.includes(k))).sort(),Object.keys(GROUPS).sort());
for(const dungeon of Object.values(B.DUNGEONS))for(const key of dungeon.rooms.concat(dungeon.optional||[])){const bosses=B.ENCOUNTERS[key].enemies.filter(k=>B.ENEMIES[k].boss);assert.ok(bosses.every(k=>(B.DUNGEON_LOOT[key]||[]).some(b=>b.enemy===k)),'every boss of a dungeon has a loot table: '+key);}
const N=10000,rnd=B.makeRng?B.makeRng(20261223):(()=>{let x=20261223;return ()=>{x=(x*1664525+1013904223)>>>0;return x/4294967296;};})();
const near=(hits,chance,what)=>{const p=chance/100;assert.ok(Math.abs(hits-N*p)<=5*Math.sqrt(N*p*(1-p))+1,what+': '+hits+' of '+N+', expected '+chance+'%');};
for(const key of Object.keys(GROUPS))B.DUNGEON_LOOT[key].forEach((boss,b)=>{
 const hits={},group=GROUPS[key][b];
 for(let n=0;n<N;n++){const drop=B.rollLootTable(boss.loot,rnd);assert.equal(drop.filter(([id])=>group[id]).length,1,'one item of the group');for(const [id,count] of drop){(hits[id]||=[]).push(count);}}
 for(const [id,chance] of Object.entries(group))near((hits[id]||[]).length,chance,key+' '+id);
 for(const [id,chance,min,max] of boss.loot.rows){const got=hits[id]||[];near(got.length,chance,key+' '+id);if(chance>5)assert.deepEqual([Math.min(...got),Math.max(...got)],[min,max],key+' count of '+id);}
 assert.equal(Object.keys(hits).every(id=>group[id]||boss.loot.rows.some(row=>row[0]===+id)),true);scenarios++;
});
/* the roller itself: a group below 100% may give nothing, a reference repeats, its own chance counts */
assert.deepEqual(plain(B.rollLootTable({groups:[[[1,40,1,1]]]},()=>0.5)),[]);assert.deepEqual(plain(B.rollLootTable({refs:[[100,2,{rows:[[7,100,2,2]]}]]},()=>0.5)),[[7,2],[7,2]]);
assert.deepEqual(plain(B.rollLootTable({refs:[[40,1,{rows:[[7,100,1,1]]}]]},()=>0.5)),[]);scenarios++;
const gold={dm_rhahk:[108,298],dm_sneed:[173,406],dm_gilnid:[76,217],dm_smite:[69,267],dm_green:[76,212],vancleef:[51,421],dm_cookie:[58,212],dm_johnson:[128,172]};
/* the room: whatever the class, everything goes to the bag; a second settlement gives nothing */
for(const key of Object.keys(GROUPS))for(const [cls,spec] of [['warrior','prot'],['rogue','combat'],['mage','frost']]){
 const f=fixture(cls,spec);room(f,key);const r=f.exec('settleDungeonRoom(state)');
 assert.equal(r.loot.failed,false);assert.equal(r.loot.items.filter(x=>GROUPS[key].some(g=>g[x.item.id])).length,GROUPS[key].length);
 const bag=plain(f.hero.items);for(const {item,count} of r.loot.items)assert.ok(item.classic&&bag[item.id]>=count);
 assert.deepEqual(plain(f.c.run.loot).map(l=>[l.room,l.itemId,l.count]),plain(r.loot.items.map(x=>[key,x.item.id,x.count])));
 assert.ok(r.money>=gold[key][0]&&r.money<=gold[key][1],key+' money '+r.money);
 assert.equal(f.exec('settleDungeonRoom(state)'),r);assert.deepEqual(plain(f.hero.items),bag);assert.equal(f.events.xp,1);assert.equal(f.events.saves,1);
 for(const {item} of r.loot.items)assert.ok(f.exec('dmReceipt(state)').items.some(x=>x.item===item));scenarios++;}
/* the lobby list reads the same tables */
{const f=fixture(),list=key=>plain(f.exec("dmLootList('"+key+"')"));
 for(const key of Object.keys(GROUPS)){const l=list(key),n=GROUPS[key].flatMap(Object.keys).length;for(const g of GROUPS[key])for(const [id,chance] of Object.entries(g))assert.ok(Math.abs(l.slice(0,n).find(x=>x.id===+id).chance*100-chance)<1e-9,key+' '+id);}
 assert.ok(Math.abs(list('dm_sneed').find(x=>x.id===2592).chance-(1-0.83*0.83))<1e-9,'wool from either of the two bosses');
 assert.equal(f.exec('dmChance(0.95)'),'95%');assert.equal(f.exec('dmChance(0.00222469)'),'0,22%');scenarios++;}
let f=fixture();room(f,'dm_rhahk');f.c.state.result='lose';assert.equal(f.exec('settleDungeonRoom(state)').loot,null);assert.equal(Object.keys(f.hero.items).length,0);assert.equal(f.events.xp,0);scenarios++;
f=fixture();room(f,'dm_rhahk');f.c.save=()=>false;assert.equal(f.exec('settleDungeonRoom(state)').saved,false);assert.ok(Object.keys(f.hero.items).length>=1);scenarios++;
/* a full stack of one item: the error is shown, the other boss's item still comes */
f=fixture();room(f,'dm_sneed');f.hero.items[2169]=f.hero.items[1937]=Number.MAX_SAFE_INTEGER;{const r=f.exec('settleDungeonRoom(state)');assert.equal(r.loot.failed,true);assert.equal(f.exec('dmReceipt(state)').failed,true);
 assert.equal(f.hero.items[2169],Number.MAX_SAFE_INTEGER);assert.ok(f.hero.items[5195]===1||f.hero.items[5194]===1);assert.ok(plain(f.c.run.loot).every(l=>![2169,1937].includes(l.itemId)));}scenarios++;
/* a new run may give the same item again */
f=fixture();for(let n=0;n<2;n++){room(f,'dm_rhahk');f.exec('settleDungeonRoom(state)');}assert.equal((f.hero.items[5187]||0)+(f.hero.items[872]||0),2);scenarios++;
f=fixture();room(f,'dm_green');f.c.run.rooms=['dm_green','vancleef'];f.exec('settleDungeonRoom(state)');const carry=JSON.stringify(f.c.run.carry),rests=f.c.run.rests;assert.equal(f.exec('dmOpenGear()'),true);f.exec('runNext()');assert.equal(f.events.begins.length,0);assert.equal(f.c.S.auto,true);assert.equal(JSON.stringify(f.c.run.carry),carry);scenarios++;
f.events.refresh(false);assert.ok(f.exec("dungeonGearDialog.querySelector('[role=status]').textContent").includes('Не удалось'));assert.equal(f.exec('dmAddDetour()'),false);f.exec('dungeonGearDialog.close()');assert.equal(f.exec('dmAddDetour()'),true);assert.equal(f.exec('dmAddDetour()'),false);assert.equal(f.c.run.rests,rests);assert.equal(JSON.stringify(f.c.run.carry),carry);f.exec('runNext()');assert.equal(f.events.begins[0].key,'dm_cookie');assert.equal(f.events.begins[0].carry,f.c.run.carry);scenarios++;
/* «Надеть» at the loot stops the automatic step as the bag does; after the run there is nothing to stop */
f=fixture();room(f,'dm_green');f.c.run.rooms=['dm_green','vancleef'];f.exec('dmGearPause()');assert.ok(!f.c.run.dmAutoPaused,'not in a fight');f.exec('settleDungeonRoom(state)');f.exec('dmGearPause()');assert.equal(f.c.run.dmAutoPaused,true);f.c.run={state:'wipe'};f.exec('dmGearPause()');assert.ok(!f.c.run.dmAutoPaused);scenarios++;
console.log(JSON.stringify({status:'passed',scenarios,scope:'Real Battle settlement; mocked DOM/save. Not a full browser playthrough.'}));
