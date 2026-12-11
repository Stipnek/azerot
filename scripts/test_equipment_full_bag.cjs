'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
let source=require('./lib_engine_load.cjs').source('src/scripts/script-16.txt');
new vm.Script(source);
assert.ok(source.includes('.az-slot-tabs button[aria-pressed=true]{outline:2px solid #e8bd68;outline-offset:-2px;background:#493b24;border-color:#e8bd68;color:#fff2dc}')); // bug hunt 1.3: readable pressed slot
const start=source.indexOf('function azDecorate('),end=source.indexOf('window.AzerotEquipmentWindow=',start);assert.ok(start>=0&&end>start);
function node(){return {dataset:{},style:{},children:[],attrs:{},classList:{add(){},remove(){},toggle(){}},append(...x){this.children.push(...x);},setAttribute(k,v){this.attrs[k]=String(v);},getAttribute(k){return this.attrs[k]??null;},querySelectorAll(s){assert.equal(s,'button');const out=[];const walk=n=>{for(const c of n.children||[]){if(c.dataset&&c.dataset.slot)out.push(c);else walk(c);}};walk(this);return out;}};}
function fixture(){
 const d=node();d.events={};d.addEventListener=(k,fn)=>{d.events[k]=fn;};
 const root=node(),footer={textContent:''},clicks=[];let bag=[],equipped=[];
 root.before=(...x)=>{root.beforeNodes=x;};
 root.querySelectorAll=s=>s==='.az573-cell'?[...equipped,...bag]:s==='.az573-equip .az573-cell'?equipped:s==='.az573-bag .az573-cell'?bag:assert.fail(s);
 root.querySelector=s=>{assert.equal(s,'.az-gear-footer');return footer;};
 function cell(slot,disabled=false){const b=node();b.dataset.gearSlot=slot;b.disabled=disabled;b.parentElement={hidden:false};b.setAttribute('aria-label','Предмет: '+slot);b.click=()=>{[...equipped,...bag].forEach(x=>x.setAttribute('aria-pressed','false'));b.setAttribute('aria-pressed','true');clicks.push(slot);};return b;}
 bag=[cell('head'),cell('chest'),cell('legs'),cell('',true)];equipped=[cell('chest')];
 const c={document:{documentElement:node(),getElementById:()=>({}),querySelector:()=>null,createElement:()=>node()},MutationObserver:class{constructor(fn){this.fn=fn;}observe(){}disconnect(){}}};
 vm.createContext(c);vm.runInContext(source.slice(start,end),c);c.azDecorate(d,root);
 return {d,root,footer,clicks,cell,bag:()=>bag,setBag:x=>{bag=x;},setWorn:x=>{equipped=x;},nav:()=>root.beforeNodes[0],reopen:()=>c.azDecorate(d,root)};
}
const f=fixture(),slots=()=>f.nav().querySelectorAll('button'),button=key=>slots().find(b=>b.dataset.slot===key);
const noneSelected=()=>slots().every(b=>b.getAttribute('aria-pressed')==='false');
const visibility=()=>f.bag().map(b=>b.parentElement.hidden);
/* SLOT-01, D4: 17 Classic slots in three groups (left 6, right 8, weapons 3) */assert.equal(slots().length,17);assert.deepEqual(f.nav().children.map(c=>c.children.length),[6,8,3]);assert.deepEqual(slots().map(b=>b.dataset.slot),['head','neck','shoulder','back','chest','wrist','hands','waist','legs','feet','finger1','finger2','trinket1','trinket2','mainhand','offhand','ranged']);assert.equal(button('all'),undefined);assert.ok(noneSelected());assert.deepEqual(visibility(),[false,false,false,true]);
assert.equal(f.root.beforeNodes[1].textContent,'Надето: chest'); // bug hunt 1.3: the all-items view names what is wornassert.equal(f.clicks.length,1);
f.d._gearObserver.fn();assert.equal(f.clicks.length,1,'Observer must not repeatedly auto-select in all mode');
button('head').onclick();assert.deepEqual(visibility(),[false,true,true,true]);assert.equal(button('head').getAttribute('aria-pressed'),'true');
button('head').onclick();assert.deepEqual(visibility(),[false,false,false,true]);assert.ok(noneSelected());
button('chest').onclick();assert.deepEqual(visibility(),[true,false,true,true]);assert.equal(button('chest').getAttribute('aria-pressed'),'true');
button('head').onclick();assert.deepEqual(visibility(),[false,true,true,true]);assert.equal(button('head').getAttribute('aria-pressed'),'true');assert.equal(button('chest').getAttribute('aria-pressed'),'false');
button('offhand').onclick();assert.ok(f.bag().every(b=>b.parentElement.hidden));assert.equal(f.footer.textContent,'В этом слоте пока нет предметов.');
button('offhand').onclick();assert.deepEqual(visibility(),[false,false,false,true]);assert.ok(noneSelected());
button('head').onclick();const nav=f.nav();f.reopen();assert.equal(f.nav(),nav);assert.ok(noneSelected());assert.deepEqual(visibility(),[false,false,false,true]);
f.setBag([f.cell('feet'),f.cell('',true)]);f.d._gearObserver.fn();assert.deepEqual(visibility(),[false,true]);
/* SLOT-01: a ring in the bag shows under both finger slots */f.setBag([f.cell('finger1 finger2'),f.cell('',true)]);button('finger2').onclick();assert.deepEqual(visibility(),[false,true]);{const n=f.clicks.length;f.d._gearObserver.fn();f.d._gearObserver.fn();assert.equal(f.clicks.length,n,'a selected ring must not be re-clicked on every rerender (render loop)');}button('finger1').onclick();assert.deepEqual(visibility(),[false,true]);button('finger1').onclick();
f.setBag([f.cell('',true)]);f.d._gearObserver.fn();assert.equal(f.clicks[f.clicks.length-1],'chest','bug hunt 1.3: empty bag opens the worn item, not "no items"');
f.setWorn([]);f.reopen();assert.equal(f.root.beforeNodes[1].textContent,'Надето: ничего');assert.equal(f.footer.textContent,'В сумке пока нет предметов.');
console.log('Full-bag toggle tests passed: 17-slot doll (SLOT-01), rings under both finger slots, default all, no extra button, repeat-click reset, switching slots, pressed states, highlight CSS, reopen, empty bag and rerender observer. Mock DOM/source only; browser layout and equip/save acceptance remain required.');
