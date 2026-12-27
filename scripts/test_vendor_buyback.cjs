'use strict';
// The merchant buys all junk at once and sells the last twelve things back, as in Classic (VMaNGOS BUYBACK_SLOT 69-81); bags are out of the game: a quest pays their Classic price, an old save gets it too.
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const load=require('./lib_engine_load.cjs'),{source:read}=load,B=load(),heroPreview=require('./lib_hero_preview.cjs'),source=read('src/scripts/script-06.txt'),data=require('../src/generated/quest-data.json');
const section=(start,end)=>{const a=source.indexOf(start),b=source.indexOf(end,a);assert.ok(a>=0&&b>a,start);return source.slice(a,b);};
const code=section('  const gearItems=','  function hasMorbentsBane(');
function fixture(items={},more={},spec){const h={cls:'warrior',level:20,money:1000,items,gear:{},...more},c={h,S:{hero:h},saves:0,toasts:[],save(){c.saves++;return true;},tvToast:t=>c.toasts.push(t),moneyHtml:n=>n+' м'};
  Object.defineProperty(c.S,'money',{get:()=>h.money,set:n=>{h.money=n;}});heroPreview(B,c,spec);vm.createContext(c);vm.runInContext(code,c);c.run=x=>vm.runInContext(x,c);return c;}
const plain=x=>JSON.parse(JSON.stringify(x));

/* junk: grey with a price, recipes and raw materials (owner 2026-12-26, no professions yet); worn copies, things in the slots and quest things stay */
const grey=Object.values(data.items).filter(i=>i.color==='#9d9d9d'&&i.price>0),misc=grey.filter(i=>i.kind==='misc'&&!i.craft);
const raw={2589:'Linen Cloth',2770:'Copper Ore',2592:'Wool Cloth'};
for(const id in raw)assert.ok(data.items[id].englishName===raw[id]&&data.items[id].color==='#ffffff'&&data.items[id].craft,'raw material: '+raw[id]);
let c=fixture({1433:3,2589:20,2770:5,2592:7,2954:1,'quest:ef_bundle:wood':4,[misc[0].id]:6,[misc[1].id]:2},{gear:{chest:1433},slots:[misc[1].id,2770,0,0],meals:[0,0]});
const byId=l=>l.sort((a,b)=>a[0]-b[0]),sold0=[[1433,2],[misc[0].id,6],[2589,20],[2592,7]];
assert.deepEqual(byId(plain(c.run('junkItems(h).map(j=>[j.item.id,j.count])'))),byId([...sold0]));
const paid=sold0.reduce((sum,[id,n])=>sum+data.items[id].price*n,0);
assert.deepEqual(plain(c.run('sellJunk(h)')),{count:35,price:paid});assert.equal(c.h.money,1000+paid);
assert.deepEqual(c.h.items,{1433:1,2770:5,2954:1,'quest:ef_bundle:wood':4,[misc[1].id]:2});
assert.deepEqual(plain(c.run('sellJunk(h)')),{count:0,price:0},'nothing left');
/* and back, for the same price */
assert.equal(c.run('buybackList(h).length'),4);while(c.run('buybackList(h).length'))assert.equal(c.run('buyBackItem(h,buybackList(h)[0])'),true);
assert.equal(c.h.money,1000);assert.equal(c.h.items[1433],3);assert.equal(c.h.items[2589],20);assert.equal(c.h.items[misc[0].id],6);

/* which things are recipes and raw materials: the class of item_template 1.12, not the name; what is used, eaten, drunk or worn is neither */
{ const classes=require('./data/classic-item-classes.json').classes,cls={};for(const k in classes)for(const id of classes[k])cls[id]=+k.split(':')[0];
  const items=Object.values(data.items),used=i=>(i.effects||[]).some(e=>e.kind==='use');
  for(const i of items)assert.equal(!!i.craft,i.kind!=='gear'&&(cls[i.id]===9||!!cls[i.id]&&!used(i)),i.englishName);
  assert.deepEqual([...new Set(items.filter(i=>i.craft).map(i=>i.kind))].sort(),['misc','recipe']);assert.ok(items.filter(i=>i.kind==='recipe').every(i=>i.craft&&i.price>0),'every recipe');
  assert.equal(items.some(i=>i.craft&&i.consumable),false);
  const all=fixture(Object.fromEntries(items.filter(i=>i.kind!=='gear').map(i=>[i.id,1])),{q:Object.fromEntries(Object.keys(data.quests).map(k=>[k,3]))});
  const gone=new Set(plain(all.run('junkItems(h).map(j=>j.item.id)')));
  for(const i of items.filter(i=>i.kind!=='gear'))assert.equal(gone.has(i.id),i.price>0&&(i.color==='#9d9d9d'||!!i.craft),i.englishName);
  for(const id of [2863,4405,2725,4632,1127])assert.ok(data.items[id]&&!gone.has(id),data.items[id].englishName+' stays'); }
/* a raw material a quest asks for in Classic (quest_template ReqItemId): stays until every such quest is turned in */
{ const numbers=require('./data/classic-quest-numbers.json').quests,boar=769;assert.deepEqual([...data.items[boar].quests].sort(),['dun_jetsteam','pie']);
  for(const i of Object.values(data.items))for(const k of i.quests||[])assert.ok(i.craft&&data.quests[k],i.englishName);
  for(const [id,k] of [[723,'wf_pie'],[732,'wf_stew2'],[3712,'hb_turtle']])assert.deepEqual(data.items[id].quests,[k]);
  assert.ok(numbers[22].needs.some(n=>n.item===723));
  const left=q=>fixture({[boar]:4},{q}).run('junkItems(h).length');
  assert.deepEqual([undefined,{},{pie:1},{pie:2,dun_jetsteam:3},{pie:3},{pie:3,dun_jetsteam:3}].map(left),[0,0,0,0,0,1],'not taken, taken, done, one of two turned in, both'); }

/* grey gear better than the worn stays (owner 2026-12-26), and what only the player can weigh: by the forecast of the fight for his class; as many as there are cells; by hand it sells */
{ const add=[[90001,{slot:'mainhand',weaponType:'axe',hand:'Одноручное',dmg:[10,20],speed:2}],[90002,{slot:'mainhand',weaponType:'axe',hand:'Одноручное',dmg:[2,4],speed:2}],[90003,{slot:'chest',armorType:'cloth',armorFlat:50}],
    [90004,{slot:'chest',armorType:'cloth',armorFlat:5}],[90005,{slot:'finger'}],[90006,{slot:'offhand',shield:true,armorFlat:90}],[90007,{slot:'mainhand',weaponType:'sword',twoHand:true,hand:'Двуручное',dmg:[16,24],speed:4}],
    [90008,{slot:'feet',armorType:'plate',armorFlat:200}],[90009,{slot:'feet',armorType:'cloth',armorFlat:9,requiredLevel:21}],[90010,{slot:'mainhand',weaponType:'mace',hand:'Одноручное',dmg:[6,10],speed:2}],
    [90011,{slot:'mainhand',weaponType:'staff',twoHand:true,hand:'Двуручное',dmg:[8,12],speed:3,intellect:5}],[90012,{slot:'mainhand',weaponType:'mace',twoHand:true,hand:'Двуручное',dmg:[40,60],speed:3}],[90013,{slot:'finger',stamina:2}],[90014,{slot:'finger',spirit:9}],[90015,{slot:'chest',armorType:'cloth',armorFlat:20,intellect:5}],
    [90016,{slot:'mainhand',weaponType:'mace',twoHand:true,hand:'Двуручное',dmg:[20,30],speed:3}],[90017,{slot:'ranged',weaponType:'bow',dmg:[10,14],speed:2}],[90018,{slot:'ranged',weaponType:'gun',dmg:[16,20],speed:2}],[90019,{slot:'mainhand',weaponType:'staff',twoHand:true,hand:'Двуручное',dmg:[40,60],speed:3}]];
  const junk=(items,gear,more)=>{const {spec,...rest}=more||{},f=fixture(Object.assign({},items),{gear,level:19,...rest},spec);for(const id of Object.values(gear))f.h.items[id]=(f.h.items[id]||0)+1;f.add=add.map(([id,x])=>({id,name:'g'+id,kind:'gear',classic:true,color:'#9d9d9d',price:10,...x}));
    f.run('gearItems.push(...add)');f.list=()=>Object.fromEntries(plain(f.run('junkItems(h).map(j=>[j.item.id,j.count])')));return f;};
  assert.deepEqual(junk({90001:2,90002:1},{mainhand:90010}).list(),{90001:1,90002:1},'dps 7.5 against 4 stays once, 1.5 goes');
  assert.deepEqual(junk({90001:3},{mainhand:90010},{level:20}).list(),{90001:1},'two hands from level 20: two stay');
  assert.deepEqual(junk({90001:1,90010:2},{mainhand:90007},{level:20}).list(),{90010:2},'against the two-hander (5): 7.5 stays, 4 goes though the off hand is empty');
  assert.deepEqual(junk({90003:2,90004:1},{chest:1433}).list(),{90003:1,90004:1},'armour 50 and 5 against 13');
  assert.deepEqual(junk({90004:2},{}).list(),{90004:1},'an empty cell');
  assert.deepEqual(junk({90005:3},{}).list(),{90005:1},'two fingers');assert.deepEqual(junk({90005:3},{finger1:90005}).list(),{90005:2},'one finger is taken');
  assert.deepEqual(junk({90006:2},{mainhand:90007}).list(),{90006:1},'a shield for the empty hand under a two-hander');assert.deepEqual(junk({90006:1},{mainhand:90010,offhand:90001},{level:20}).list(),{},'a shield or a second weapon: the player decides, nothing is sold');
  assert.deepEqual(junk({90008:1,90009:1},{}).list(),{90008:1,90009:1},'not for the class or the level');
  /* by the class: what the fight counts for him */
  for(const [cls,spec] of [['mage','fire'],['priest','holy'],['druid','balance']]){const o={cls,spec};
    assert.deepEqual(junk({90019:1},{mainhand:90011},o).list(),{90019:1},cls+': the damage of a staff is nothing to a caster');assert.deepEqual(junk({90011:1},{mainhand:90019},o).list(),{},cls+': intellect');
    assert.deepEqual(junk({90003:1},{chest:90015},o).list(),{},cls+': armour against intellect is for the player');}
  assert.deepEqual(junk({90012:1},{mainhand:90016},{cls:'paladin',spec:'ret'}).list(),{});assert.deepEqual(junk({90012:1},{mainhand:90016},{cls:'paladin',spec:'holy'}).list(),{},'Holy swings between the spells too');
  assert.deepEqual(junk({90012:1},{mainhand:90016},{cls:'druid',spec:'bear'}).list(),{90012:1},'a bear does not swing it');
  assert.deepEqual(junk({90018:1,90019:1},{ranged:90017,mainhand:90011},{cls:'hunter',spec:'mm'}).list(),{90019:1},'the gun shoots, the staff in the hands does not');
  assert.deepEqual(junk({90013:1,90014:1},{finger1:90005,finger2:90005},{cls:'warrior',spec:'arms'}).list(),{},'stamina stays, and so does spirit: it brings health back between the fights');
  const f=junk({90001:2,90003:1,90004:1},{mainhand:90010,chest:1433}),sum=f.run('junkItems(h).reduce((s,j)=>s+j.price,0)');assert.deepEqual([plain(f.run('sellJunk(h)')),f.h.money],[{count:2,price:sum},1000+sum],'the button names what is paid');
  assert.deepEqual([f.h.items[90001],f.h.items[90003],f.h.items[90004]],[1,1,undefined]);assert.equal(f.run('junkItems(h).length'),0);assert.equal(f.run('sellInventoryItem(h,90001)'),true,'by hand'); }

/* twelve cells, the newest first, the oldest leaves */
c=fixture(Object.fromEntries(misc.slice(0,14).map(i=>[i.id,1])));
for(const i of misc.slice(0,14))assert.equal(c.run('sellInventoryItem(h,'+i.id+')'),true);
assert.deepEqual(plain(c.run('buybackList(h).map(x=>x.id)')),misc.slice(2,14).reverse().map(i=>i.id));
/* more kinds of junk than cells: the dearest can be bought back */
c=fixture(Object.fromEntries(misc.map(i=>[i.id,1])));c.run('sellJunk(h)');
const kept=plain(c.run('buybackList(h).map(x=>x.price)')),prices=misc.map(i=>i.price).sort((a,b)=>b-a);assert.deepEqual(kept,prices.slice(0,12));

/* a sale of a part of a stack comes back as that part; the same entry cannot be bought twice; no money, no other hero, no unsaved trade */
c=fixture({2589:10});c.run('sellInventoryItem(h,2589,4)');c.sold=c.run('buybackList(h)[0]');assert.equal(c.sold.price,data.items[2589].price*4);
c.h.money=c.sold.price-1;assert.equal(c.run('buyBackItem(h,sold)'),false);c.h.money=c.sold.price;
c.other={items:{},gear:{}};assert.equal(c.run('buyBackItem(other,sold)'),false);assert.equal(c.run('buybackList(other).length'),0);
c.vendorSavePending=true;assert.equal(c.run('buyBackItem(h,sold)'),false);c.vendorSavePending=false;
assert.equal(c.run('buyBackItem(h,sold)'),true);assert.equal(c.h.money,0);assert.equal(c.h.items[2589],10);c.h.money=1e6;assert.equal(c.run('buyBackItem(h,sold)'),false);assert.equal(c.h.items[2589],10);
assert.ok(!JSON.stringify(c.h).includes('sold'),'the buyback is not written into the save');

/* no bags in the game: items, quest rewards, drops */
const snapshot=require('../src/quests/classic/rewards.json').items;
assert.equal(Object.values(data.items).filter(i=>i.kind==='bag').length,0);
const drops=fs.readFileSync(require.resolve('../src/generated/world-loot.json'),'utf8')+fs.readFileSync(require.resolve('../src/generated/dungeon-loot.json'),'utf8');
for(const id in data.bags){assert.ok(!data.items[id]&&data.bags[id]>0,'bag '+id);assert.ok(!new RegExp('\\['+id+',[\\d.]+,\\d+,\\d+\\]').test(drops),'no drop of bag '+id);if(snapshot[id])assert.equal(data.bags[id],snapshot[id].sellPrice);}
/* money of the quest (1.12) + the sell price of its bag */
for(const [key,money,bag] of [['wf_blanchy',0,62],['wf_sander4',800,450],['wt_ooze',3500,1250],['cl_watch3',2500,500],['lm_sooty2',0,212]])assert.equal(data.quests[key].money,money+bag,key);
assert.deepEqual([data.quests.cl_watch3.loot,data.quests.lm_sooty2.loot,data.quests.wt_ooze.loot],[undefined,undefined,undefined],'nothing to choose');
assert.deepEqual([data.quests.wf_blanchy.loot.fixed,data.quests.wf_sander4.loot.fixed],[[[2165,1]],[[2842,1],[3344,1]]],'the other rewards stay');

/* an old save: bags become coins, the player is told once, a second loading pays nothing */
const old={money:100,items:{1537:1,804:2,2589:3}};
c=fixture(old.items,{money:100});c.raw=old;c.run('h.items=cleanInventory(h.items);sellOldBags(h,raw)');
assert.equal(c.h.money,100+62+5000);assert.deepEqual(plain(c.h.items),{2589:3});assert.deepEqual(plain(c.h.bagsSold),[3,5062]);
c.raw=plain(c.h);delete c.h.bagsSold;c.run('sellOldBags(h,raw)');assert.equal(c.h.money,5162,'paid once');assert.deepEqual(plain(c.h.bagsSold),[3,5062],'not told yet: the news stays');
c.run('bagsSoldNews(h)');assert.equal(c.toasts.length,1);assert.ok(/3 шт\., 5062 м/.test(c.toasts[0]),c.toasts[0]);assert.equal(c.h.bagsSold,undefined);assert.equal(c.saves,1);c.run('bagsSoldNews(h)');assert.equal(c.toasts.length,1);
for(const bad of [[1],'x',[1,-5],[1,'<b>'],{}]){c=fixture({},{money:7});c.raw={items:{},bagsSold:bad};c.run('sellOldBags(h,raw)');assert.equal(c.h.money,7);assert.equal(c.h.bagsSold,undefined);}
assert.ok(source.includes('loaded.forEach(function (raw, c) { sellOldBags(c, raw); })')&&source.includes('bagsSoldNews(c);'));

/* one comparison of two things for the quest reward, the bag and the merchant */
c=fixture();const diff=(a,b)=>plain(c.run('gearDiff(gearItems.find(i=>i.id==='+a+'),gearItems.find(i=>i.id==='+b+')).map(d=>[d.label,d.value,d.up])'));
assert.deepEqual(diff(1819,5194),[['Урон в секунду','-12,9',false],['Выносливость','-8',false],['Дух','-8',false]],'Miner\'s pick against the Taskmaster Axe: 6.7 and 19.6');
assert.deepEqual(diff(5194,1819)[0],['Урон в секунду','+12,9',true]);assert.equal(diff(1433,5194).some(d=>d[0]==='Урон в секунду'),false,'a vest is no weapon');
assert.equal(source.split('gearDiff(item').length-1,5,'the function, its three windows and the loot');
assert.equal(source.split('itemBonuses.diff(').length-1,2,'gearDiff and the receipt, no copies of the comparison');
console.log('Merchant buyback passed: junk, twelve cells, prices, old saves with bags, quest coins, one comparison.');
