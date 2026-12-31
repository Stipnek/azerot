'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
let source=require('./lib_engine_load.cjs').source('src/scripts/script-06.txt');
new vm.Script(source);
const begin=source.indexOf('  const stoneDropReceipts'),end=source.indexOf('  function creditBattleCoins(',begin);
const cleanStart=source.indexOf('  function cleanTav('),cleanEnd=source.indexOf('  function migrateTav(',cleanStart);
assert.ok(begin>=0&&end>begin&&cleanStart>=0&&cleanEnd>cleanStart);
const helper=source.slice(cleanStart,cleanEnd)+source.slice(begin,end);
const SUMMON=require('./lib_engine_load.cjs').core('summon');
function fixture(){
 const h={tav:{st:10,coll:{}}},env={roll:0,saved:[]},math=Object.create(Math);math.random=()=>env.roll;
 const c={h,env,Math:math,SUMMON,S:{hero:h},tavOf:()=>h.tav,
 B:{DUNGEON_LOOT:{boss:[{}]},ENCOUNTERS:{boss:{level:20,enemies:['ogre','bandit']},low:{level:2,enemies:['timberWolf']},pair:{level:2,enemies:['timberWolf','timberWolf']},room:{level:20,enemies:['bandit']},first:{level:1,enemies:['timberWolf']},dummy:{level:2,enemies:['trainingDummy']},tutorial_team:{level:2,enemies:['timberWolf']}}},
 save:()=>{env.saved.push(JSON.stringify(h));return true;}};
 vm.createContext(c);vm.runInContext(helper,c);return c;
}
function battle(encounter='low',enemies=[{key:'timberWolf',hp:0}]){return {result:'win',encounter,enemies};}
function roll(c,state,value=0){c.state=state;c.value=value;return vm.runInContext('rollStoneDrop(state,()=>value)',c);}
function credit(c,state){c.state=state;return vm.runInContext('creditStoneDrop(state)',c);}
let c=fixture();assert.equal(roll(c,battle()),1);assert.equal(roll(c,battle(),0.015),0);assert.equal(roll(c,battle('pair',[{key:'timberWolf',hp:0},{key:'timberWolf',hp:0}]),0.015),1);
assert.equal(roll(c,battle('room',[{key:'bandit',hp:0}])),1);
for(const key of ['first','dummy','tutorial_team','missing'])assert.equal(roll(c,battle(key,[{key:key==='dummy'?'trainingDummy':'timberWolf',hp:0}])),0);
let s=battle();s.result='lose';assert.equal(roll(c,s),0);s=battle();s.test=true;assert.equal(roll(c,s),0);
assert.equal(roll(c,battle('low',[{key:'timberWolf',hp:1}])),0);assert.equal(roll(c,battle('low',[{key:'summoned',hp:0}])),0);
assert.equal(roll(c,battle('low',[{key:'timberWolf',hp:0},{key:'timberWolf',hp:0}]),0.015),0);
for(const value of [-1,1,NaN,Infinity])assert.equal(roll(c,battle(),value),0);
c=fixture();s=battle();let r=credit(c,s);assert.equal(r.stones,1);assert.equal(c.h.tav.st,11);assert.equal(c.env.saved.length,1);assert.equal(credit(c,s),r);assert.equal(c.h.tav.st,11);assert.equal(c.env.saved.length,1);
c.savedWallet=JSON.parse(c.env.saved[0]).tav;assert.equal(vm.runInContext('cleanTav(savedWallet).st',c),11);
c.h.tav.st+=6;credit(c,battle());assert.equal(c.h.tav.st,18);
c=fixture();c.env.roll=0.9;s=battle();assert.equal(credit(c,s).stones,0);c.env.roll=0;assert.equal(credit(c,s).stones,0);assert.equal(c.h.tav.st,10);assert.equal(c.env.saved.length,0);
c=fixture();c.save=()=>false;r=credit(c,battle());assert.equal(r.saved,false);assert.equal(c.h.tav.st,11);c.receipt=r;assert.ok(vm.runInContext('stoneDropHtml(receipt)',c).includes('Не удалось сохранить'));
c=fixture();c.save=()=>{throw Error('storage');};assert.equal(credit(c,battle()).saved,false);
c=fixture();c.h.tav.st=Number.MAX_SAFE_INTEGER;r=credit(c,battle());assert.equal(r.failed,true);assert.equal(r.stones,0);assert.equal(c.h.tav.st,Number.MAX_SAFE_INTEGER);
c=fixture();c.h.tav=null;assert.equal(credit(c,battle()).failed,true);
c=fixture();c.S.hero=null;assert.equal(credit(c,battle()),null);
c=fixture();r=credit(c,battle());c.receipt=r;assert.ok(vm.runInContext('stoneDropHtml(receipt)',c).includes('<b>+1</b>'));assert.equal(vm.runInContext('stoneDropHtml(null)',c),'');
/* a dungeon boss: ten stones every run (owner 2026-12-24), the 1% of every kill on top; a lost fight and a second settlement give nothing */
c=fixture();c.env.roll=0.9;s=battle('boss',[{key:'ogre',hp:0},{key:'bandit',hp:0}]);assert.equal(credit(c,s).stones,10);assert.equal(credit(c,s).stones,10);assert.equal(c.h.tav.st,20);
c.env.roll=0;assert.equal(credit(c,battle('boss',[{key:'ogre',hp:0},{key:'bandit',hp:0}])).stones,11);s=battle('boss');s.result='lose';assert.equal(credit(c,s),null);assert.equal(c.h.tav.st,31);
/* a whole dungeon run (owner 2026-12-27): 100 stones together with the bosses on the way, 50 on top where the bosses alone give 100; only by the last room of a cleared run */
{ const real=require('./lib_engine_load.cjs')(),long=Array.from({length:12},(_,i)=>'b'+i);c=fixture();c.B.DUNGEONS=Object.assign({long:{rooms:long}},real.DUNGEONS);
  Object.assign(c.B.DUNGEON_LOOT,real.DUNGEON_LOOT);long.forEach(k=>{c.B.DUNGEON_LOOT[k]=[{}];});
  const stones=dk=>vm.runInContext('clearStones("'+dk+'")',c),bosses=dk=>c.B.DUNGEONS[dk].rooms.filter(k=>c.B.DUNGEON_LOOT[k]).length*10;
  for(const dk in real.DUNGEONS)assert.equal(stones(dk)+bosses(dk),100,dk);assert.equal(stones('deadmines'),40);assert.equal(stones('stockade'),50);assert.equal(stones('gnomeregan'),50);assert.equal(stones('long'),50);
  const last=(run,encounter)=>{c.run=run;c.state={encounter};return vm.runInContext('runStones(state)',c);},rooms=real.DUNGEONS.stockade.rooms;
  assert.equal(last({state:'cleared',dk:'stockade',rooms},'stock_thredd'),50);assert.equal(last({state:'between',dk:'stockade',rooms},'stock_thredd'),0);
  assert.equal(last({state:'wipe',dk:'stockade',rooms},'stock_thredd'),0);assert.equal(last({state:'cleared',dk:'stockade',rooms},'low'),0);assert.equal(last(null,'low'),0);
  { const D=real.DUNGEONS.gnomeregan;assert.equal(last({state:'cleared',dk:'gnomeregan',rooms:D.rooms.filter(k=>!D.jump.skips.includes(k))},'gn_thermaplugg'),50); } /* a jumped run is a full one, the skipped boss is not made up for */
  c.env.roll=0.9;const s=battle('boss',[{key:'ogre',hp:0}]);c.state=s;const get=()=>vm.runInContext('creditStoneDrop(state,50)',c);r=get();assert.equal(r.stones,60);assert.equal(get(),r);assert.equal(c.h.tav.st,70);
  c.receipt=r;assert.ok(vm.runInContext('stoneDropHtml(receipt)',c).includes('<b>+60</b>, за прохождение 50')); }
assert.ok(source.includes('const stoneDrop = creditStoneDrop(st, runStones(st));'));assert.ok(source.includes('stoneDropHtml(stoneDrop)'));
console.log('Stone drop tests passed: combined syntax, original-enemy eligibility, training exclusions, capped probability, existing wallet credit, no rerolls or double grants, actual cleanTav reload normalization, save errors and rendering. Not a full browser gameplay test.');
