'use strict';
// The merchant buys all junk at once and sells the last twelve things back, as in Classic (VMaNGOS BUYBACK_SLOT 69-81); bags are out of the game: a quest pays their Classic price, an old save gets it too.
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const {source:read}=require('./lib_engine_load.cjs'),source=read('src/scripts/script-06.txt'),data=require('../src/generated/quest-data.json');
const section=(start,end)=>{const a=source.indexOf(start),b=source.indexOf(end,a);assert.ok(a>=0&&b>a,start);return source.slice(a,b);};
const code=section('  const gearItems=','  function equipmentStats(');
function fixture(items={},more={}){const h={cls:'warrior',level:20,money:1000,items,gear:{},...more},c={h,S:{hero:h},saves:0,toasts:[],save(){c.saves++;return true;},tvToast:t=>c.toasts.push(t),moneyHtml:n=>n+' м'};
  Object.defineProperty(c.S,'money',{get:()=>h.money,set:n=>{h.money=n;}});vm.createContext(c);vm.runInContext(code,c);c.run=x=>vm.runInContext(x,c);return c;}
const plain=x=>JSON.parse(JSON.stringify(x));

/* junk: grey with a price; worn copies, things in the slots, raw materials and quest things stay */
const grey=Object.values(data.items).filter(i=>i.color==='#9d9d9d'&&i.price>0),misc=grey.filter(i=>i.kind==='misc');
const raw={2589:'Льняная ткань',2770:'Медная руда',2592:'Шерсть'};
for(const id in raw)assert.ok(data.items[id]&&data.items[id].color==='#ffffff','white raw material: '+raw[id]);
let c=fixture({1433:3,2589:20,2770:5,2592:7,2954:1,'quest:ef_bundle:wood':4,[misc[0].id]:6,[misc[1].id]:2},{gear:{chest:1433},slots:[misc[1].id,0,0,0],meals:[0,0]});
assert.deepEqual(plain(c.run('junkItems(h).map(j=>[j.item.id,j.count])')).sort((a,b)=>a[0]-b[0]),[[1433,2],[misc[0].id,6]].sort((a,b)=>a[0]-b[0]));
const paid=14*2+misc[0].price*6;
assert.deepEqual(plain(c.run('sellJunk(h)')),{count:8,price:paid});assert.equal(c.h.money,1000+paid);
assert.deepEqual(c.h.items,{1433:1,2589:20,2770:5,2592:7,2954:1,'quest:ef_bundle:wood':4,[misc[1].id]:2});
assert.deepEqual(plain(c.run('sellJunk(h)')),{count:0,price:0},'nothing left');
/* and back, for the same price */
assert.equal(c.run('buybackList(h).length'),2);while(c.run('buybackList(h).length'))assert.equal(c.run('buyBackItem(h,buybackList(h)[0])'),true);
assert.equal(c.h.money,1000);assert.equal(c.h.items[1433],3);assert.equal(c.h.items[misc[0].id],6);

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
assert.deepEqual(diff(1819,5194),[['Урон в секунду','-12,9',false],['Выносливость','-8',false]],'Miner\'s pick against the Taskmaster Axe: 6.7 and 19.6');
assert.deepEqual(diff(5194,1819)[0],['Урон в секунду','+12,9',true]);assert.equal(diff(1433,5194).some(d=>d[0]==='Урон в секунду'),false,'a vest is no weapon');
assert.equal(source.split('gearDiff(item').length-1,4,'the function and its three windows');
assert.equal(source.split("['armorFlat','Броня'],['stamina','Выносливость'],['strength','Сила'],['agility','Ловкость'],['intellect','Интеллект']").length-1,2,'gearDiff and the receipt, no copies of the comparison');
console.log('Merchant buyback passed: junk, twelve cells, prices, old saves with bags, quest coins, one comparison.');
