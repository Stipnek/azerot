'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
let source=require('./lib_engine_load.cjs').source('src/scripts/script-06.txt');
new vm.Script(source);
/* Slot icons of non-Classic items (SVG paths); the type counter of the old list bag left with SLOT-01 (the bag is the WoW ContainerFrame). */
const a=source.indexOf('  function azGearSlotIcon('),b=source.indexOf('\n',a);assert.ok(a>=0&&b>a);const c={};vm.createContext(c);vm.runInContext(source.slice(a,b),c);
assert.equal(c.azGearSlotIcon({slot:'legs'}),'M7 5h18v22h-7l-2-13-2 13H7z');assert.notEqual(c.azGearSlotIcon({slot:'legs'}),c.azGearSlotIcon({slot:'chest'}));assert.notEqual(c.azGearSlotIcon({slot:'feet'}),c.azGearSlotIcon({slot:'chest'}));assert.equal(c.azGearSlotIcon({slot:'legs',iconPath:'custom'}),'custom');
// SLOT-01: four bag columns as ContainerFrame 1.12 (x 81/123/165/207 of the texture = 17 + 42·col inside the 192 px frame), rows from the bottom
assert.ok(source.includes("b.style.left=(17+42*col)+'px';b.style.top=(bagH-9-37-41*(rows-1-row))+'px';"));
assert.ok(source.includes('const BAG_CELLS=80;')&&source.includes('const rows=Math.max(BAG_CELLS/4,Math.ceil(cells.length/4))'),'at least 80 slots (owner 2026-12-24)');
assert.equal(source.split("const group=host.querySelector('#rnext')?.parentElement||host.querySelector('.btns')||host;group.append(b);").length-1,2);
console.log('Inventory layout source regressions passed: slot icons, ContainerFrame bag columns and rows. Browser geometry and appearance require separate verification.');
