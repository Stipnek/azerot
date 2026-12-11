'use strict';
/* SLOT-01 (owner 2026-12-11, «как в WoW»): the equipment window is the 1.12 CharacterFrame with the ContainerFrame bag.
   Replaces the 2026-11 full-bag slot-tab test (the slot tabs are gone). Checks the layout numbers against 1.12 FrameXML
   (PaperDollFrame.xml, ContainerFrame.lua) and the dialog decoration; geometry and clicks: scripts/test_equipment_browser.py. */
const vm=require('node:vm'),assert=require('node:assert/strict');
const load=require('./lib_engine_load.cjs');
const ui=load.source('src/scripts/script-06.txt'),win=load.source('src/scripts/script-16.txt');
new vm.Script(ui);new vm.Script(win);
// slot positions: left x 21, right x 305, from y 74 every 41 px (37 + 4); weapons x 122/164/206 at 512-127
const a=ui.indexOf('  const CF_SLOTS='),b=ui.indexOf('  function azGearCss(',a);assert.ok(a>=0&&b>a);
const c={};vm.createContext(c);vm.runInContext(ui.slice(a,b)+';this.CF=JSON.stringify(CF_SLOTS);',c);c.CF=JSON.parse(c.CF);
const at=k=>c.CF.find(s=>s.key===k);
assert.equal(c.CF.length,17,'17 game slots; shirt and tabard frames removed (owner 2026-12-11)');
assert.deepEqual(c.CF.filter(s=>s.side==='l').map(s=>s.key),['head','neck','shoulder','back','chest','wrist']);
assert.deepEqual(c.CF.filter(s=>s.side==='r').map(s=>s.key),['hands','waist','legs','feet','finger1','finger2','trinket1','trinket2']);
assert.deepEqual([at('head').x,at('head').y,at('wrist').y,at('hands').x,at('trinket2').y],[21,74,74+41*5,305,74+41*7]);
assert.deepEqual(['mainhand','offhand','ranged'].map(k=>[at(k).x,at(k).y]),[[122,385],[164,385],[206,385]]);
assert.equal(at('back').tex,'Chest','1.12 back slot uses the chest picture');assert.equal(at('finger2').tex,'RFinger');
// every slot picture is in the generated texture set
const F=JSON.parse(require('node:fs').readFileSync(require('node:path').join(__dirname,'..','src/generated/elite-frame.json'),'utf8'));
for(const s of c.CF)assert.ok(F['ps'+s.tex],s.tex);for(const k of ['cfTL','cfTR','cfBL','cfBR','bag','bagIcon','itemBorder'])assert.ok(F[k].startsWith('data:image/png;base64,'),k);
// bag height as ContainerFrame_GenerateFrame: top 94 + (rows-1)*41-9 + bottom 10
assert.ok(ui.includes("bagH=94+((rows-1)*41-9)+10"));assert.ok(ui.includes("bg(0,94,2);let y=94,left=rows-1;while(left>0){const r=Math.min(6,left),hgt=r===left?r*41-9:r*41;bg(y,hgt,181);y+=hgt;left-=r;}bg(y,10,169);"));
for(const rows of [4,7,8,13]){let y=94,left=rows-1;while(left>0){const r=Math.min(6,left),h=r===left?r*41-9:r*41;y+=h;left-=r;}assert.equal(y+10,94+((rows-1)*41-9)+10,rows);}
// decoration: classes, scroll lock released on close, one listener per dialog
const s=win.indexOf('function azDecorate('),e=win.indexOf('window.AzerotEquipmentWindow=',s);assert.ok(s>=0&&e>s);
const cls=()=>{const set=new Set();return {add:x=>set.add(x),remove:x=>set.delete(x),has:x=>set.has(x)};};
const html={classList:cls()};let open=null;const d={classList:cls(),listeners:[],addEventListener(t,fn){this.listeners.push([t,fn]);}},root={classList:cls()};
const ctx={document:{documentElement:html,getElementById:()=>({}),querySelector:()=>open,head:{append(){}},createElement:()=>({})}};vm.createContext(ctx);vm.runInContext(win.slice(s,e),ctx);
ctx.azDecorate(d,root);ctx.azDecorate(d,root);
assert.ok(d.classList.has('az-full-gear')&&root.classList.has('az-full-body')&&html.classList.has('az-gear-lock'));assert.equal(d.listeners.length,1);
d.listeners[0][1]();assert.ok(!html.classList.has('az-gear-lock'));
assert.ok(win.includes("root.dataset.closeLabel='Назад к герою'"),'the frame close button is the only way back (PLAY-05)');
console.log('Equipment window (SLOT-01): CharacterFrame 1.12 slot positions and pictures, ContainerFrame bag heights, dialog decoration and scroll lock. Clicks and geometry: test_equipment_browser.py.');
