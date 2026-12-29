'use strict';
/* SLOT-01 (owner 2026-12-11, «как в WoW»): the equipment window is the 1.12 CharacterFrame with the ContainerFrame bag.
   Replaces the 2026-11 full-bag slot-tab test (the slot tabs are gone). Checks the layout numbers against 1.12 FrameXML
   (PaperDollFrame.xml, ContainerFrame.lua) and the dialog decoration; geometry and clicks: scripts/test_equipment_browser.py. */
const vm=require('node:vm'),assert=require('node:assert/strict');
const load=require('./lib_engine_load.cjs');
const ui=load.source('src/scripts/script-06.txt'),win=load.source('src/scripts/script-16.txt');
new vm.Script(ui);new vm.Script(win);
// slot positions: left x 21, right x 305, from y 74 every 41 px (37 + 4); weapons x 122/164/206 at 512-127
const a=ui.indexOf('  const CF_SLOTS='),b=ui.indexOf('  /* Масштаб: рамка героя',a);assert.ok(a>=0&&b>a);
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
for(const s of c.CF)assert.ok(F['ps'+s.tex],s.tex);for(const k of ['cfTL','cfTR','cfBL','cfBR','bagHead','bagRow','bagFoot','bagIcon','itemBorder','statBox','lookPrev','lookNext'])assert.ok(F[k].startsWith('data:image/webp;base64,'),k);
// the bag (owner 2026-12-24): 8 cells in a row, as many cells as things, the count of 80; the last row ends in empty slots (owner 2026-12-25)
const g=ui.indexOf('  const BAG_CELLS='),e8=ui.indexOf('  /* Красная ячейка',g);assert.ok(g>=0&&e8>g);
const el=()=>({classList:{add(){}},style:{set:{},setProperty(k,v){this.set[k]=v;}},dataset:{},attrs:{},kids:[],innerHTML:'',setAttribute(k,v){this.attrs[k]=v;},insertAdjacentHTML(_,h){this.innerHTML+=h;},append(x){this.kids.push(x);},querySelector(){return this.grid=this.grid||el();}});
const bag={document:{createElement:el},esc:String,azItemIconHtml:()=>'<img>'};vm.createContext(bag);vm.runInContext(ui.slice(g,e8)+';this.bagFrame=bagFrame;',bag);
const things=n=>Array.from({length:n},(_,k)=>({item:{id:k+1,name:'Вещь '+k},count:k?1:3}));
for(const [n,rows,word] of [[0,1,'0 вещей'],[1,1,'1 вещь'],[8,1,'8 вещей'],[11,2,'11 вещей'],[80,10,'80 вещей']]){
  const w=bag.bagFrame(things(n),()=>{}),cells=w.grid.kids;
  assert.equal(cells.length,n);assert.equal(w.attrs['aria-label'],'Сумка: '+word+' из 80');assert.ok(w.innerHTML.includes('>'+n+' / 80<')&&w.innerHTML.includes('--rows:'+rows));
  assert.ok(!w.innerHTML.includes('az-cb-blank'),'nothing covers the empty slots');
  if(n>8)assert.deepEqual([cells[8].style.set['--x'],cells[8].style.set['--y']],[0,1]);
}
// decoration: classes, scroll lock released on close, one listener per dialog
const s=win.indexOf('function azDecorate('),e=win.indexOf('window.AzerotEquipmentWindow=',s);assert.ok(s>=0&&e>s);
const cls=()=>{const set=new Set();return {add:x=>set.add(x),remove:x=>set.delete(x),has:x=>set.has(x),toggle:(x,on)=>on?set.add(x):set.delete(x)};};
const html={classList:cls()};let open=null;const d={classList:cls(),listeners:[],addEventListener(t,fn){this.listeners.push([t,fn]);}},root={classList:cls()};
for(const pc of [false,true]){const ctx={matchMedia:()=>({matches:pc,addEventListener(){},removeEventListener(){}}),document:{documentElement:html,getElementById:()=>({}),querySelector:()=>open,head:{append(){}},createElement:()=>({})}};vm.createContext(ctx);vm.runInContext(win.slice(s,e),ctx);
ctx.azDecorate(d,root);ctx.azDecorate(d,root);assert.equal(d.classList.has('ui-win'),pc);assert.equal(d.classList.has('az-full-black'),!pc);
assert.ok(d.classList.has('az-full-gear')&&root.classList.has('az-full-body')&&html.classList.has('az-gear-lock'));assert.equal(d.listeners.length,1);
d.listeners[0][1]();assert.ok(!html.classList.has('az-gear-lock'));d._gearLock=0;d.listeners.length=0;}
assert.ok(win.includes("root.dataset.closeLabel='Назад к герою'"),'the frame close button is the only way back (PLAY-05)');
console.log('Equipment window (SLOT-01): CharacterFrame 1.12 slot positions and pictures, 8-column bag of the taken cells, dialog decoration and scroll lock. Clicks and geometry: test_equipment_browser.py.');
