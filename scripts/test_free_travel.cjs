'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
let source=require('./lib_engine_load.cjs').source('src/scripts/script-06.txt');
new vm.Script(source);
function section(start,end){const a=source.indexOf(start),b=source.indexOf(end,a);assert.ok(a>=0&&b>a,start);return source.slice(a,b);}
const code=section('  function wmOpen(land, at) {','  (function () {\n    const vp = $(\'wm-vp\')')+section('  function zoneSync() {','  function polyBtn() {')+section('  function standAt(place) {','  /* Цепочка «Рыбья опасность»');
const places={},zones={},keys=['elwynn','westfall','redridge','duskwood'];
for(const [index,key] of keys.entries()){const entry=key+'-entry';places[entry]={z:key,x:10+index,y:20+index};zones[key]={name:key,entry,lv:['1–10','10–20','15–25','20–30'][index],wm:[40,60],land:'eastern-kingdoms'};}
zones.future={name:'Future',entry:'missing',lv:'30–40',land:'eastern-kingdoms'};zones.far={name:'Far',entry:'elwynn-entry',lv:'1–10',land:'kalimdor'}; // the other continent has a map of its own
const h={zone:'elwynn',q:{story:0},hxp:{me:0}},nodes={};
for(const id of ['wm-map','wm-lands','qsheet','wmsheet','map','mapv','mapui'])nodes[id]={innerHTML:'',hidden:true,dataset:{},classList:{add(){},remove(){}},setAttribute(){},insertAdjacentHTML(){}};nodes['wm-vp']={clientWidth:400,clientHeight:600};
const events={saved:[],rendered:[],next:0},c={S:{hero:h,level:1,view:null,mapZ:'elwynn'},ZONES:zones,PLACES:places,QUESTS:[],WM_ZONES:{'eastern-kingdoms':[],kalimdor:[]},WM_LANDS:[['eastern-kingdoms','Восточные королевства'],['kalimdor','Калимдор']],WM:{},
 $:id=>nodes[id],heroZone:()=>h.zone,viewZone:()=>c.S.view||h.zone,worldRoute:place=>c.sealed===places[place].z?null:[],qVisible:()=>false,qZone:()=>'',zoneHas:key=>key==='elwynn',
 esc:s=>String(s).replace(/[&<>"]/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[x])),
 document:{body:{classList:{add(){}}}},wmFocus(){},window:{AzerothAudio:{world(){}}},
 spot:entry=>({x:places[entry].x,y:places[entry].y}),clearTimeout(){},setTimeout:fn=>{fn();return 0;},
 soundPlace:()=>h.zone,sideCrest:()=>'',mapZoomZone(){},save:()=>{events.saved.push(JSON.stringify(h));return true;},renderMap:()=>events.rendered.push(h.zone),zoneIntro(){},exploreHere(place){events.explored=place;},placeTraining(){events.training=h.zone;}};
vm.createContext(c);vm.runInContext(code,c);vm.runInContext('wmOpen()',c);
const html=nodes['wm-map'].innerHTML,buttons=Array.from(html.matchAll(/<button\b[^>]*data-wmz="([^"]+)"[^>]*>/g));assert.equal(buttons.length,5);
for(const key of keys){const button=buttons.find(match=>match[1]===key);assert.ok(button,key);assert.ok(!/\sdisabled(?:\s|>)/.test(button[0]),key);}
assert.ok(/\sdisabled(?:\s|>)/.test(buttons.find(match=>match[1]==='future')[0]));assert.ok(html.includes('опасно для текущего уровня, посещение разрешено'));
c.sealed='westfall';vm.runInContext('wmOpen()',c);assert.match(nodes['wm-map'].innerHTML.match(/<button\b[^>]*data-wmz="westfall"[^>]*>/)[0],/\sdisabled/,'no way in');c.sealed=null;
vm.runInContext("wmOpen('kalimdor')",c);assert.deepEqual(Array.from(nodes['wm-map'].innerHTML.matchAll(/data-wmz="([^"]+)"/g),m=>m[1]),['far']);assert.equal(nodes['wm-map'].dataset.land,'kalimdor');assert.match(nodes['wm-lands'].innerHTML,/data-wmland="kalimdor" aria-selected="true"/);vm.runInContext('wmOpen()',c);assert.equal(nodes['wm-map'].dataset.land,'eastern-kingdoms','it opens on the continent of the hero');
const questBefore=JSON.stringify(h.q);
for(const key of keys){c.place=key+'-entry';vm.runInContext('crossZone(place,()=>{})',c);assert.equal(h.zone,key);assert.equal(h.at,zones[key].entry);assert.equal(events.explored,h.at);assert.equal(events.training,key);assert.equal(c.S.view,key);assert.equal(JSON.stringify(h.q),questBefore);assert.equal(h.hxp.me,0);}
c.S.view=null;c.S.mapZ=null;h.zone='duskwood';assert.equal(vm.runInContext('zoneSync()',c),'duskwood');assert.equal(nodes.map.dataset.zone,'duskwood');
assert.ok(!source.includes('const lock = !n && !zoneHas(z)'));
/* Walking between zones on the real map (src/quests/zone-links.json): every zone is reached from every other by crossings that follow one another. */
const data=JSON.parse(fs.readFileSync('src/generated/quest-data.json','utf8')),Z={},hero={};data.zones.forEach(z=>{Z[z.key]=z;});
/* Training: one set of quests, met where heroes begin: in Northshire and Coldridge Valley, from any other zone at the start of the race; new dwarves and gnomes begin in Coldridge Valley. */
const tq=Object.keys(data.quests).filter(k=>data.quests[k].quest.tutorial),E={};tq.forEach(k=>{E[k]={name:k,place:'Североземье',text:k};});assert.equal(tq.length,4);
const tr={ZONES:Z,PLACES:data.places,B:{ENCOUNTERS:E},QUESTS:tq.map(k=>Object.assign({k},data.quests[k].quest)),S:{hero},heroZone:()=>hero.zone,spot:k=>({x:data.places[k].x,y:data.places[k].y})};
vm.createContext(tr);vm.runInContext(section("  const START_AT = 'abbey'",'  function qDoneFor(c,k)'),tr);
for(const [zone,at,race] of [['elwynn','abbey','dwarf'],['dunmorogh','dun_coldridge','human'],['lochmodan','dun_coldridge','gnome'],['westfall','td_aldrassil','nelf'],['elwynn','abbey','nelf'],['dunmorogh','dun_coldridge','dwarf'],['lochmodan','abbey','human']]){hero.zone=zone;hero.race=race;vm.runInContext('placeTraining()',tr);for(const q of tr.QUESTS){assert.deepEqual([q.t,q.d,q.e],[at,at,at],zone);assert.equal(E[q.k].place,data.places[at].name);}}
for(const [race,at] of [['dwarf','dun_coldridge'],['gnome','dun_coldridge'],['human','abbey'],['nelf','td_aldrassil']]){tr.race=race;assert.equal(vm.runInContext('heroStart(race).at',tr),at);}
const w={B:require('./lib_engine_load.cjs')(),ZONES:Z,PLACES:data.places,LINKS:data.links,ROADS:data.roads.map(r=>r[2]==='portal'?[r[0],r[1],[],true]:[r[0],r[1],r[2]||[]]),S:{hero},heroZone:()=>hero.zone,ELWYNN_YARDS:3470};
vm.createContext(w);vm.runInContext(section('  function pdist(a, b) {','  const ELWYNN_ALIGNED')+'function mePos(){return S.hero.pos;}'+section('  function routeTo(pl) {','  /* Кружок мейна идёт')+section('  function zoneYards(z) {','  /* Любое перемещение героя'),w);
const route=(from,to)=>{hero.zone=from;hero.at=Z[from].entry;hero.pos={x:data.places[hero.at].x,y:data.places[hero.at].y};w.goal=Z[to].entry;return vm.runInContext('worldRoute(goal)',w);};w.outsideSkill=()=>null;
const all=Object.keys(Z).filter(z=>z!=='moonglade');let pairs=0;
for(const from of all)for(const to of all){const legs=route(from,to);assert.ok(legs,from+' - '+to);let at=from;for(const l of legs){assert.equal(data.places[l.from].z,at);at=data.places[l.to].z;assert.equal(l.link.way||l.link.sails?1:0,l.link.name?1:0);}assert.equal(at,to);assert.equal(legs.length===0,from===to);assert.equal(new Set(legs.map(l=>data.places[l.to].z)).size,legs.length,'no zone twice: '+from+' - '+to);pairs++;}
const zonesOf=(a,b)=>Array.from(route(a,b),l=>data.places[l.to].z);
assert.deepEqual(zonesOf('elwynn','westfall'),['westfall']);assert.deepEqual(zonesOf('westfall','redridge').length,2);
assert.deepEqual(zonesOf('elwynn','alterac'),['dunmorogh','lochmodan','wetlands_route','arathi','hillsbrad','alterac']);assert.deepEqual(zonesOf('alterac','elwynn'),['hillsbrad','arathi','wetlands_route','lochmodan','dunmorogh','elwynn']);
/* The ship: from the Eastern Kingdoms to Teldrassil and back only over Menethil, Auberdine and Rut'theran: two ships, as in Classic. */
{const there=route('elwynn','teldrassil'),back=route('teldrassil','elwynn'),last=Array.from(there).slice(-2),sea=last[0];assert.deepEqual(last.map(l=>[l.from,l.to,!!l.back]),[['wt_inn','ds_auberdine',false],['ds_auberdine','td_ruttheran',false]]);assert.ok(back[0].back&&back[1].back);assert.deepEqual(Array.from(last[1].link.sails,s=>s.land),['kalimdor']);
 assert.deepEqual(Array.from(sea.link.sails,s=>s.land),['eastern-kingdoms','kalimdor']);assert.equal(sea.link.yards,sea.link.sails.reduce((a,s)=>a+s.len[s.len.length-1],0));
 assert.ok(all.every(z=>Z[z].land===(['teldrassil','darkshore'].includes(z)?'kalimdor':'eastern-kingdoms')));}
/* Moonglade: no road leads in; the druid who learnt the spell of quest 5921 is there from anywhere at once, and Silva Fil'naveth flies him to Rut'theran. The spirit has no spells. */
{for(const z of all)assert.equal(route(z,'moonglade'),null,z);
 w.outsideSkill=id=>id==='teleportmoonglade'?{city:'mg_haven'}:null;for(const z of all)assert.deepEqual(Array.from(route(z,'moonglade'),l=>[l.from,l.to]),[[null,'mg_haven']],z);
 hero.spirit={};assert.equal(route('elwynn','moonglade'),null);delete hero.spirit;
 const out=Array.from(route('moonglade','elwynn'));assert.deepEqual([out[0].from,out[0].to,out[0].link.flight],['mg_haven','td_ruttheran',true]);assert.ok(route('teldrassil','elwynn').every(l=>l.to!=='mg_haven'));w.outsideSkill=()=>null;}
/* The portal Darnassus - Rut'theran: a step without a way; the road goes on from its other end. */
{hero.zone='teldrassil';hero.at='td_darnassus';hero.pos={x:data.places.td_darnassus.x,y:data.places.td_darnassus.y};w.goal='td_ruttheran';assert.equal(vm.runInContext('routeLen(goal)',w),0);
 hero.at='td_ruttheran';hero.pos={x:data.places.td_ruttheran.x,y:data.places.td_ruttheran.y};w.goal='td_dolanaar';const line=Array.from(vm.runInContext('routeTo(goal)',w));assert.equal(line.filter(p=>p.jump).length,1);assert.equal(line[1].x,data.places.td_darnassus.x);}
/* Off a place (at a rare enemy) the hero goes straight to the nearest road and along it: every spot of every rare enemy to every place of its zone. */
{const path=w.roadPath,seen={};w.roadPath=(a,b)=>seen[a+' '+b]=seen[a+' '+b]||path(a,b);}
const rares=JSON.parse(fs.readFileSync('src/generated/rare-enemies.json','utf8')).rares;let offRoad=0,direct=0;
const far=(a,b)=>w.pdist(a,b);
for(const key of Object.keys(rares)){const r=rares[key];hero.zone=r.zone;hero.at=null;for(const s of r.spots){hero.pos={x:s[0],y:s[1]};const road=w.nearRoad(r.zone,hero.pos);
 for(const goal of Object.keys(data.places).filter(k=>data.places[k].z===r.zone)){w.goal=goal;const line=Array.from(vm.runInContext('routeTo(goal)',w)),end=w.spot(goal),name=key+' - '+goal;
  assert.ok(line.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)),name);assert.ok(far(line[0],hero.pos)<.01&&far(line[line.length-1],end)<.01,name);
  if(line.length===2&&far(line[1],end)<.01&&far(hero.pos,end)<=far(hero.pos,road?road.foot:end)+.01){direct++;continue;}
  if(!data.roads.some(x=>x[0]===goal||x[1]===goal)){assert.equal(line.length,2);direct++;continue;}
  assert.ok(far(line[1],road.foot)<.01,name+': off to the nearest point of a road');offRoad++;
  for(let i=1;i<line.length-1;i++){if(line[i+1].jump)continue;const m={x:(line[i].x+line[i+1].x)/2,y:(line[i].y+line[i+1].y)/2};assert.ok(far(w.nearRoad(r.zone,m).foot,m)<.05,name+': along the road, part '+i);}
 }}}
assert.ok(offRoad>direct*5,offRoad+' by road, '+direct+' straight');
console.log('Free travel tests passed: actual world-map renderer, all four implemented-zone buttons for a level-one hero with no available quests, unavailable-entry guard, actual crossZone transitions, preserved quest/XP state, no automatic map redirection; '+pairs+' zone pairs joined by road crossings.');
