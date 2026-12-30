'use strict';
// A thing of a consumable slot ran out: the best of the same kind from the bag takes the slot for good (owner 2026-12-30: «у меня 25 дынного сока было, он просто заменил молоком»).
const vm=require('node:vm'),assert=require('node:assert/strict'),load=require('./lib_engine_load.cjs'),B=load(),source=load.source('src/scripts/script-06.txt');
const section=(start,end)=>{const a=source.indexOf(start),b=source.indexOf(end,a);assert.ok(a>=0&&b>a,start);return source.slice(a,b);};
const code="const MEAL_KINDS=B.recovery.KINDS;"+section('  const gearItems=','  function hasMorbentsBane(')+section('  function consumableItem(','  /* Когда вещь сработает')+section('  function liveBuffs(','\n')+section('  function mealItem(','\n');
const MILK=1179,JUICE=1205,BREAD=4541;
function hero(items,slots,more={}){const c={B,S:{hero:{cls:'mage',level:20,items,slots,gear:{},...more}},hLevel:()=>20};vm.createContext(c);vm.runInContext(code,c);c.row=()=>JSON.parse(JSON.stringify(vm.runInContext('heroSlots()',c)));return c;}
let c=hero({[JUICE]:25},[MILK,BREAD,0,0,0,0]);
assert.deepEqual(c.row(),[JUICE,BREAD,0,0,0,0],'the milk is gone: the juice takes its place');
c.S.hero.items[MILK]=2;assert.deepEqual(c.row(),[JUICE,BREAD,0,0,0,0],'found milk does not drive the juice out');assert.equal(c.S.hero.slots[0],JUICE);
delete c.S.hero.items[JUICE];assert.deepEqual(c.row(),[MILK,BREAD,0,0,0,0],'the juice is drunk: the milk');
c=hero({[JUICE]:1,[MILK]:9},[MILK,0,0,0,0,0]);assert.deepEqual(c.row(),[MILK,0,0,0,0,0],'the choice of the player stays while there is any');
c=hero({[MILK]:3},[JUICE,MILK,0,0,0,0]);assert.deepEqual(c.row(),[JUICE,MILK,0,0,0,0],'a thing of another slot is not taken');
c=hero({},[JUICE,0,0,0,0,0]);assert.deepEqual(c.row(),[JUICE,0,0,0,0,0],'nothing to put: the slot waits');c.S.hero.items[JUICE]=5;assert.deepEqual(c.row(),[JUICE,0,0,0,0,0]);
console.log('PASS test_consumable_refill');
