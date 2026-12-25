'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
let source=require('./lib_engine_load.cjs').source('src/scripts/script-06.txt');
new vm.Script(source);
/* Slot icons of non-Classic items (SVG paths); the type counter of the old list bag left with SLOT-01 (the bag is the WoW ContainerFrame). */
const a=source.indexOf('  function azGearSlotIcon('),b=source.indexOf('\n',a);assert.ok(a>=0&&b>a);const c={};vm.createContext(c);vm.runInContext(source.slice(a,b),c);
assert.equal(c.azGearSlotIcon({slot:'legs'}),'M7 5h18v22h-7l-2-13-2 13H7z');assert.notEqual(c.azGearSlotIcon({slot:'legs'}),c.azGearSlotIcon({slot:'chest'}));assert.notEqual(c.azGearSlotIcon({slot:'feet'}),c.azGearSlotIcon({slot:'chest'}));assert.equal(c.azGearSlotIcon({slot:'legs',iconPath:'custom'}),'custom');
// SLOT-01: the cells of ContainerFrame 1.12 (17 + 42·col, 41 px a row) on the frame of 8 cells; the bag itself — test_equipment_full_bag.cjs
const css=fs.readFileSync(require('node:path').join(__dirname,'..','src/styles-29.css'),'utf8');
assert.ok(css.includes('.az-cb-slot{left:calc((17 + 42*var(--x))*var(--u));top:calc((1 + 41*var(--y))*var(--u));width:calc(36*var(--u));height:calc(36*var(--u))}'));
/* both dungeon buttons (bag, optional room) go through one helper into the group of «next» */
assert.ok(source.includes("(host.querySelector('#rnext')?.parentElement||host.querySelector('.btns')||host).append(b);"));for(const id of ['rgear','rdetour'])assert.ok(source.includes("put('"+id+"',"));
console.log('Inventory layout source regressions passed: slot icons, ContainerFrame bag columns and rows. Browser geometry and appearance require separate verification.');
