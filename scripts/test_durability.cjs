'use strict';
// Durability and repair as in Classic (owner 2026-12-27 «делаем прочность», 2026-12-30 «ремонт делай тоже»): src/core/durability.js, src/generated/durability.json, hero.wear.
// A death in a fight takes a tenth of the full durability of what is worn, a broken thing does not act, the merchant repairs for the Classic price.
const vm=require('node:vm'),assert=require('node:assert/strict');
const load=require('./lib_engine_load.cjs'),{source:read}=load,B=load(),heroPreview=require('./lib_hero_preview.cjs'),source=read('src/scripts/script-06.txt'),items=require('../src/generated/quest-data.json').items;
const section=(start,end)=>{const a=source.indexOf(start),b=source.indexOf(end,a);assert.ok(a>=0&&b>a,start);return source.slice(a,b);};
const code=section('  const gearItems=','  function hasMorbentsBane(')+section('  function battleWear(','  function finish(');
function fixture(gear,more={}){const own={};Object.values(gear).forEach(i=>{own[i]=(own[i]||0)+1;});const h={cls:'warrior',level:30,money:0,items:own,gear,...more},c={h,B,S:{hero:h},saves:0,save(){c.saves++;return true;}};
  Object.defineProperty(c.S,'money',{get:()=>h.money,set:n=>{h.money=n;}});heroPreview(B,c);vm.createContext(c);vm.runInContext(code,c);c.run=x=>vm.runInContext(x,c);return c;}
const plain=x=>x===undefined?x:JSON.parse(JSON.stringify(x)),D=B.durability,SWORD=5194,CHEST=2041; // Taskmaster Axe (80, blue two-handed axe of level 20), Tunic of Westfall (90, blue leather of level 24)

/* the numbers of Classic: MaxDurability, DurabilityCosts x DurabilityQuality */
assert.equal(D.max(items[SWORD]),80);assert.equal(D.max(items[CHEST]),90);
assert.equal(D.price(items[SWORD],8),90);assert.equal(D.price(items[SWORD],80),900);   // 9 x 1.25 a point
assert.equal(D.price(items[CHEST],9),68);assert.equal(D.price(items[CHEST],0),0);      // 6 x 1.25 a point: 67.5 is rounded up
assert.equal(D.price(items[1433],1),1);                                                // grey, 0.6: not less than a copper
for(const i of Object.values(items).filter(i=>i.kind==='gear'))assert.equal(D.max(i)>0,!!D.price(i,1),i.englishName);
for(const i of Object.values(items).filter(i=>i.kind==='gear'&&['finger','neck','trinket'].includes(i.slot)))assert.equal(D.max(i),0,i.englishName);
assert.equal(D.fall(items[SWORD],0,1),8);assert.equal(D.fall(items[SWORD],0,2),16);assert.equal(D.fall(items[SWORD],76,1),80);assert.equal(D.broken(items[SWORD],79),false);assert.equal(D.broken(items[SWORD],80),true);

/* the fight counts the deaths of a hero; the wear is taken once and saved */
{ const st=B.createBattle({party:[{key:'me',cls:'warrior',spec:'arms',level:5}],main:'warrior',encounter:'hogger',level:5,seed:3});let n=0;while(!st.over&&n++<20000)B.step(st);
  assert.equal(st.result,'lose');assert.equal(st.heroes[0].falls,1);
  const run=B.newRun('deadmines',[{key:'me',cls:'warrior',spec:'arms',level:12}],'warrior',12,5);B.simulateRun(run);assert.deepEqual(plain(run.falls),[1]); }
let c=fixture({mainhand:SWORD,chest:CHEST,back:Object.values(items).find(i=>i.slot==='back').id},{money:1000});
c.st={heroes:[{pkey:'x',falls:3},{pkey:'me',falls:1}]};
const said=c.run('battleWear(st)');assert.match(said,/потеряли 10% прочности/);assert.doesNotMatch(said,/Сломано/);
assert.deepEqual(plain(c.h.wear),{[CHEST]:9,[SWORD]:8});assert.equal(c.saves,1);
assert.equal(c.run('battleWear(st)'),'');assert.equal(c.run('battleWear({test:true,heroes:[{pkey:"me",falls:1}]})'),'');assert.deepEqual(plain(c.h.wear),{[CHEST]:9,[SWORD]:8},'once, and never in a test fight');

/* a broken thing does not act: no weapon, no armour; whole again after the repair */
const armour=()=>c.run('equipmentStats("me").armorFlat||0'),whole=armour();assert.ok(whole>0);assert.ok(c.run('equippedWeapons("me").main'));
assert.match(c.run('gearFall(h,9)'),/Сломано и не действует.*торговец/);assert.equal(c.run('gearFall(h,1)'),'','nothing left to lose');
assert.equal(c.run('equippedWeapon("me")'),null);assert.ok(!c.run('equippedWeapons("me").main'));assert.ok(armour()<whole);
assert.deepEqual(plain(c.run('gearWearLine(h,gearById('+SWORD+'))')),['Прочность: 0 / 80','r']);
const list=plain(c.run('repairList(h).map(x=>[x.item.id,x.price])'));assert.deepEqual(list.sort((a,b)=>a[0]-b[0]),[[CHEST,675],[SWORD,900]]);
assert.equal(c.run('repairGear(h,repairList(h))'),false,'1575 copper of 1000: nothing is repaired');assert.equal(c.h.money,1000);
assert.equal(c.run('repairGear(h,repairList(h).filter(x=>x.item.id==='+SWORD+'))'),true);assert.equal(c.h.money,100);assert.deepEqual(plain(c.h.wear),{[CHEST]:90});assert.ok(c.run('equippedWeapons("me").main'));
c.h.money=675;assert.equal(c.run('repairGear(h,repairList(h))'),true);assert.equal(c.h.money,0);assert.equal(armour(),whole);assert.deepEqual(plain(c.run('repairList(h)')),[]);
assert.equal(c.run('repairGear(h,[])'),false);

/* the wear goes with the thing: selling and buying back does not repair it, a worn-out thing is not traded; two equal weapons cost twice */
c=fixture({},{items:{[SWORD]:1},wear:{[SWORD]:40}});
assert.equal(c.run('sellInventoryItem(h,'+SWORD+',1)'),true);assert.deepEqual(plain(c.h.wear),{});assert.equal(c.run('buyBackItem(h,buybackList(h)[0])'),true);assert.deepEqual(plain(c.h.wear),{[SWORD]:40});
const white=Object.values(items).find(i=>i.color==='#ffffff'&&i.kind==='gear'&&D.max(i)&&i.price>0&&fixture({},{items:{[i.id]:1}}).run('tradeBag(h).length')).id;c=fixture({},{items:{[white]:1}});
assert.equal(c.run('tradeBag(h).length'),1);c.h.wear={[white]:1};assert.equal(c.run('tradeBag(h).length'),0);
{ const axe=Object.values(items).find(i=>i.slot==='mainhand'&&i.weaponType&&!i.twoHand&&D.max(i)&&(i.requiredLevel||0)<20).id;c=fixture({mainhand:axe,offhand:axe},{wear:{[axe]:4}});
  assert.equal(c.run('repairList(h)[0].price'),2*D.price(items[axe],4)); }

/* a broken thing is compared as a whole one: the merchant does not call everything better than a weapon that costs a few coins to repair */
{ const low=Object.values(items).find(i=>i.slot==='mainhand'&&i.twoHand&&i.weaponType==='axe'&&i.dmg&&(i.requiredLevel||0)<10&&i.color==='#ffffff').id;
  for(const wear of [{},{[SWORD]:80}]){c=fixture({mainhand:SWORD},{wear});assert.equal(c.run('gearVerdict(h,gearById('+low+'),"mainhand").is'),'worse');assert.deepEqual(plain(c.h.wear),wear);} }

/* a save: only the player's own things that wear out, never more than they have; an old save has none */
c=fixture({mainhand:SWORD});const clean=wear=>{c.raw={...c.h,wear};return plain(c.run('cleanWear(raw)'));};
assert.deepEqual(clean({[SWORD]:8}),{[SWORD]:8});assert.deepEqual(clean({[SWORD]:999}),{[SWORD]:80});
for(const bad of [undefined,null,[],'x',{[SWORD]:-1},{[SWORD]:1.5},{[SWORD]:'8'},{[CHEST]:5},{nonsense:4}])assert.equal(clean(bad),undefined);
console.log('PASS test_durability');
