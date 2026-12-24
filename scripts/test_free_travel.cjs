'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
let source=require('./lib_engine_load.cjs').source('src/scripts/script-06.txt');
new vm.Script(source);
function section(start,end){const a=source.indexOf(start),b=source.indexOf(end,a);assert.ok(a>=0&&b>a,start);return source.slice(a,b);}
const code=section('  function wmOpen() {','  (function () {\n    const vp = $(\'wm-vp\')')+section('  function zoneSync() {','  function polyBtn() {')+section('  function crossZone(place, next) {','  /* Цепочка «Рыбья опасность»');
const places={},zones={},keys=['elwynn','westfall','redridge','duskwood'];
for(const [index,key] of keys.entries()){const entry=key+'-entry';places[entry]={z:key,x:10+index,y:20+index};zones[key]={name:key,entry,lv:['1–10','10–20','15–25','20–30'][index],wm:[40,60]};}
zones.future={name:'Future',entry:'missing',lv:'30–40'};
const h={zone:'elwynn',q:{story:0},hxp:{me:0}},nodes={};
for(const id of ['wm-map','qsheet','wmsheet','map','mapv','mapui'])nodes[id]={innerHTML:'',hidden:true,dataset:{},classList:{add(){},remove(){}},setAttribute(){},insertAdjacentHTML(){}};nodes['wm-vp']={clientWidth:400,clientHeight:600};
const events={saved:[],rendered:[],next:0},c={S:{hero:h,level:1,view:null,mapZ:'elwynn'},ZONES:zones,PLACES:places,QUESTS:[],WM_ZONES:[],
 $:id=>nodes[id],heroZone:()=>h.zone,viewZone:()=>c.S.view||h.zone,qVisible:()=>false,qZone:()=>'',zoneHas:key=>key==='elwynn',
 esc:s=>String(s).replace(/[&<>"]/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[x])),
 document:{body:{classList:{add(){}}}},wmFocus(){},window:{AzerothAudio:{world(){}}},
 spot:entry=>({x:places[entry].x,y:places[entry].y}),clearTimeout(){},setTimeout:fn=>{fn();return 0;},
 soundPlace:()=>h.zone,sideCrest:()=>'',mapZoomZone(){},save:()=>{events.saved.push(JSON.stringify(h));return true;},renderMap:()=>events.rendered.push(h.zone),zoneIntro(){},exploreHere(place){events.explored=place;},placeTraining(){events.training=h.zone;}};
vm.createContext(c);vm.runInContext(code,c);vm.runInContext('wmOpen()',c);
const html=nodes['wm-map'].innerHTML,buttons=Array.from(html.matchAll(/<button\b[^>]*data-wmz="([^"]+)"[^>]*>/g));assert.equal(buttons.length,5);
for(const key of keys){const button=buttons.find(match=>match[1]===key);assert.ok(button,key);assert.ok(!/\sdisabled(?:\s|>)/.test(button[0]),key);}
assert.ok(/\sdisabled(?:\s|>)/.test(buttons.find(match=>match[1]==='future')[0]));assert.ok(html.includes('опасно для текущего уровня, посещение разрешено'));
const questBefore=JSON.stringify(h.q);
for(const key of keys){c.place=key+'-entry';vm.runInContext('crossZone(place,()=>{})',c);assert.equal(h.zone,key);assert.equal(h.at,zones[key].entry);assert.equal(events.explored,h.at);assert.equal(events.training,key);assert.equal(c.S.view,key);assert.equal(JSON.stringify(h.q),questBefore);assert.equal(h.hxp.me,0);}
c.S.view=null;c.S.mapZ=null;h.zone='duskwood';assert.equal(vm.runInContext('zoneSync()',c),'duskwood');assert.equal(nodes.map.dataset.zone,'duskwood');
assert.ok(!source.includes('const lock = !n && !zoneHas(z)'));
/* Walking between zones on the real map (src/quests/zone-links.json): every zone is reached from every other by crossings that follow one another. */
const data=JSON.parse(fs.readFileSync('src/generated/quest-data.json','utf8')),Z={},hero={};data.zones.forEach(z=>{Z[z.key]=z;});
/* Training: one set of quests, met in the zone the hero is in (map.training), else in Goldshire; new dwarves and gnomes begin in Coldridge Valley. */
const tq=Object.keys(data.quests).filter(k=>data.quests[k].quest.tutorial),E={};tq.forEach(k=>{E[k]={name:k,place:'Златоземье',text:k};});assert.equal(tq.length,4);
const tr={ZONES:Z,PLACES:data.places,B:{ENCOUNTERS:E},QUESTS:tq.map(k=>Object.assign({k},data.quests[k].quest)),S:{hero},heroZone:()=>hero.zone,spot:k=>({x:data.places[k].x,y:data.places[k].y})};
vm.createContext(tr);vm.runInContext(section("  const START_AT = 'goldshire'",'  function qDoneFor(c,k)'),tr);
for(const [zone,at] of [['elwynn','goldshire'],['dunmorogh','dun_coldridge'],['lochmodan','lm_thelsamar'],['westfall','goldshire'],['dunmorogh','dun_coldridge'],['elwynn','goldshire']]){hero.zone=zone;vm.runInContext('placeTraining()',tr);for(const q of tr.QUESTS){assert.deepEqual([q.t,q.d,q.e],[at,at,at],zone);assert.equal(E[q.k].place,data.places[at].name);}}
for(const [race,at] of [['dwarf','dun_coldridge'],['gnome','dun_coldridge'],['human','goldshire'],['nelf','goldshire']]){tr.race=race;assert.equal(vm.runInContext('heroStart(race).at',tr),at);}
const w={ZONES:Z,PLACES:data.places,LINKS:data.links,ROADS:data.roads.map(r=>[r[0],r[1],r[2]||[]]),S:{hero},heroZone:()=>hero.zone,ELWYNN_YARDS:3470};
vm.createContext(w);vm.runInContext(section('  function pdist(a, b) {','  const ELWYNN_ALIGNED')+'function mePos(){return S.hero.pos;}'+section('  function routeTo(pl) {','  /* Кружок мейна идёт')+section('  function zoneYards(z) {','  /* Любое перемещение героя'),w);
const route=(from,to)=>{hero.zone=from;hero.at=Z[from].entry;hero.pos={x:data.places[hero.at].x,y:data.places[hero.at].y};w.goal=Z[to].entry;return vm.runInContext('worldRoute(goal)',w);};
const all=Object.keys(Z);let pairs=0;
for(const from of all)for(const to of all){const legs=route(from,to);assert.ok(legs,from+' - '+to);let at=from;for(const l of legs){assert.equal(data.places[l.from].z,at);at=data.places[l.to].z;assert.equal(l.link.way?1:0,l.link.name?1:0);}assert.equal(at,to);assert.equal(legs.length===0,from===to);assert.equal(new Set(legs.map(l=>data.places[l.to].z)).size,legs.length,'no zone twice: '+from+' - '+to);pairs++;}
const zonesOf=(a,b)=>Array.from(route(a,b),l=>data.places[l.to].z);
assert.deepEqual(zonesOf('elwynn','westfall'),['westfall']);assert.deepEqual(zonesOf('westfall','redridge').length,2);
assert.deepEqual(zonesOf('elwynn','alterac'),['dunmorogh','lochmodan','wetlands_route','arathi','hillsbrad','alterac']);assert.deepEqual(zonesOf('alterac','elwynn'),['hillsbrad','arathi','wetlands_route','lochmodan','dunmorogh','elwynn']);
console.log('Free travel tests passed: actual world-map renderer, all four implemented-zone buttons for a level-one hero with no available quests, unavailable-entry guard, actual crossZone transitions, preserved quest/XP state, no automatic map redirection; '+pairs+' zone pairs joined by road crossings.');
