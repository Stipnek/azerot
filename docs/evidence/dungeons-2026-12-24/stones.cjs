'use strict';
// Summons and stones (docs/evidence/dungeons-2026-12-24.md, part 7): node docs/evidence/dungeons-2026-12-24/stones.cjs. Rates, price and doubles are those of script-06/010 and 190 (tavPullResolved).
const R=require('node:path').resolve(__dirname,'../../..')+'/';const B=require(R+'scripts/lib_engine_load.cjs')(),G=require(R+'scripts/fixtures/quest-graph.json');
const fs=require('fs');const src=fs.readFileSync(R+'src/scripts/script-06/010-state-records.js','utf8');
const LEG=JSON.parse(src.match(/HERO_NAMES_LEG=(\[.*?\]);/)[1]);console.log('leg',LEG.length,LEG.map(l=>l.cls+'/'+l.sp+' '+l.n).join(', '));
const lines=Object.keys(B.CLASSES).flatMap(c=>Object.keys(B.CLASSES[c].specs).map(s=>[c,s]));console.log('specs',lines.length);
let by={},tot=0;for(const q of G.quests){const e=B.ENCOUNTERS[q.k];if(!e)continue;const s=Math.round((5+e.level)*(e.size>=3?1.5:1)),b=Math.min(60,Math.ceil(e.level/10)*10);by[b]=(by[b]||0)+s;tot+=s;}console.log('quest stones by level',by,tot,'quests',G.quests.length);
const W=[55,25,13,6,1];
function run(P){const coll={};let back=0;for(let i=0;i<P;i++){let r=Math.random()*100,rar=0;for(let a=0;rar<5;rar++){a+=W[rar];if(r<a)break;}const p=rar===4?[LEG[Math.floor(Math.random()*LEG.length)]].map(l=>[l.cls,l.sp])[0]:lines[0]&&(()=>{const cs=Object.keys(B.CLASSES),c=cs[Math.floor(Math.random()*cs.length)],s=Object.keys(B.CLASSES[c].specs);return[c,s[Math.floor(Math.random()*s.length)]]})();
 const id=p.join()+rar,g=coll[id];if(!g)coll[id]={r:rar,k:0,b:rar};else if(g.r>=4&&g.k>=5)back+=.5;else if(g.k>=5){g.r++;g.k=1;}else g.k++;}
 const v=Object.values(coll);return{leg:v.filter(g=>g.b===4).length,anyleg:v.filter(g=>g.r===4).length,epic:v.filter(g=>g.r===3).length,up:v.filter(g=>g.r>g.b).length,all:v.length,back};}
for(const P of [50,100,150,200,300,400,600,800,1000,1500,2000,2500]){const n=2000,s={leg:0,anyleg:0,epic:0,up:0,all:0,back:0};let full=0;for(let i=0;i<n;i++){const r=run(P);for(const k in s)s[k]+=r[k]/n;full+=r.leg===LEG.length;}console.log(P,'stones',P*50,Object.entries(s).map(([k,v])=>k+' '+v.toFixed(1)).join(' '),'all8 '+(100*full/n).toFixed(0)+'%');}
// a guarantee after `pity` summons without a legendary; "new only": no doubles of a legendary until all eight are there
function go(P,pity,uniq){let have=new Set(),since=0;for(let i=0;i<P;i++){since++;if(Math.random()<.01||(pity&&since>=pity)){since=0;let l;do l=Math.floor(Math.random()*8);while(uniq&&have.size<8&&have.has(l));have.add(l);}}return have.size;}
for(const [p,u] of [[0,0],[0,1],[100,1],[60,1],[50,1],[40,1]])console.log('pity',p,'new only',u,[150,224,260,300,350,400,500].map(P=>{let s=0,f=0;for(let i=0;i<20000;i++){const h=go(P,p,u);s+=h;f+=h===8;}return P+': '+(s/20000).toFixed(1)+' ('+(f/200).toFixed(0)+'%)';}).join('  '));
