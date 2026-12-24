'use strict';
// Experience of a dungeon run (docs/evidence/dungeons-2026-12-24.md, part 5): node docs/evidence/dungeons-2026-12-24/xp-runs.cjs
// Classic: every enemy of xp.json at the hero's level L (mean boss level - 2, as our Deadmines: 18), elite x2.5, a boss x2 more (xp_multiplier), five players x1.4 / 5.
// Ours: elite x2, not divided. The route is the one of scripts/sim_zone_balance.cjs with dungeons that do not exist yet: N elite enemies a run, RUNS runs, quests once.
const R=require('node:path').resolve(__dirname,'../../..')+'/';
const B=require(R+'scripts/lib_engine_load.cjs')(),G=require(R+'scripts/fixtures/quest-graph.json'),W=require(R+'src/generated/quest-data.json'),X=require(R+'docs/evidence/dungeons-2026-12-24/xp.json');
const RK={1:1,2:1,3:1};
// per person, full clear, Classic
const factor=(h,m)=>B.mobXp(h,m,false);
const LV=k=>Math.max(...X[k].stone&&[0])||Math.round(X[k].bossMean)-2;
const classic=(k,L)=>X[k].foes.reduce((s,[a,b,r,m,n])=>s+factor(L,(a+b)/2)*(RK[r]?2.5:1)*m*n*1.4/5,0);
const EK=Object.keys(X).filter(k=>X[k].name&&!X[k].kalimdor);
console.log('per-run');
for(const k of Object.keys(X).filter(k=>X[k].name)){const L=Math.min(59,LV(k)),need=B.xpNeed(L),c=classic(k,L),trash=X[k].foes.filter(f=>f[3]<2),n=trash.reduce((s,f)=>s+f[4],0),ml=trash.reduce((s,f)=>s+f[4]*(f[0]+f[1])/2,0)/n;
 const one=B.mobXp(L,Math.round(ml),true); const q=['our','city'].map(t=>X[k].quests[t].filter(a=>a[1]<=L+6).reduce((s,a)=>s+B.xpFor(L,{level:a[1],classicXp:a[3]}),0));
 console.log([k,X[k].name,'L',L,'need',need,'classic',Math.round(c),(100*c/need).toFixed(0)+'%','one',one,'eq',(c/one).toFixed(0),'11=',(100*11*one/need).toFixed(0)+'%','x3',(300*c/need).toFixed(0)+'%','ours3',(300*11*one/need).toFixed(0)+'%','q our/city',q.join('/'),(100*q[0]/need).toFixed(0)+'%',(100*q[1]/need).toFixed(0)+'%'].join(' | '));}
function route(set,n,runs,mode){
 const arrive={},ground={},seen={},done=new Set(),all=G.quests.filter(q=>B.ENCOUNTERS[q.k]);let xp=0;const ds=set.slice();
 for(;;){
  for(const k of ds.filter(d=>B.levelOf(xp)>=LV(d))){
   ds.splice(ds.indexOf(k),1);const t=X[k].foes.filter(f=>f[3]<2),c=t.reduce((s,f)=>s+f[4],0),ml=Math.round(t.reduce((s,f)=>s+f[4]*(f[0]+f[1])/2,0)/c),bl=Math.round(X[k].bossMean),nb=X[k].bosses;
   for(let i=0;i<runs;i++){ if(k==='deadmines'&&n<=11){const D=B.DUNGEONS[k];for(const r of D.rooms.concat(D.optional||[]))xp+=B.xpFor(B.levelOf(xp),B.ENCOUNTERS[r]);}
    else for(let j=0;j<n;j++)xp+=B.mobXp(B.levelOf(xp),j<nb?bl:ml,true);}
   for(const m of mode)for(const a of X[k].quests[m]){if(!a[4]||k==='deadmines'&&0)xp+=B.xpFor(B.levelOf(xp),{level:a[1],classicXp:a[3]});}
   }
  const L=B.levelOf(xp),open=all.filter(q=>!done.has(q.k)&&q.need.every(n=>done.has(n)||!all.some(x=>x.k===n))&&(!q.minLevel||L>=q.minLevel)).sort((a,b)=>B.ENCOUNTERS[a.k].level-B.ENCOUNTERS[b.k].level||a.k.localeCompare(b.k));
  if(!open.length){const next=Math.min(...all.filter(q=>!done.has(q.k)&&q.need.every(n=>done.has(n)||!all.some(x=>x.k===n))).map(q=>q.minLevel||0));if(!Number.isFinite(next))break;while(B.levelOf(xp)<next){xp+=Math.round(B.mobXp(L,L)*B.XP_GAIN);ground[next]=(ground[next]||0)+1;}continue;}
  const q=open[0],e=B.ENCOUNTERS[q.k],w=W.quests[q.k].quest||{},give=enc=>{xp+=B.xpShares(enc,[{cls:'me',level:B.levelOf(xp),main:true,fights:true}])[0].xp;};
  for(const at of new Set([w.t,w.d,w.e||w.t])){const p=W.places[at];if(p&&p.explore&&!seen[at]){seen[at]=1;give({explore:p.explore});}}
  arrive[q.k]=L;if(q.goals)q.goals.forEach(g=>{for(let i=0;i<g.foes;i++)give(Object.assign({},e,{kills:[B.foeKill(e,g.enemy)]}));});
  give(e);done.add(q.k);}
 const lag=[[15,19],[20,24],[25,29],[30,34],[35,40]].map(([a,b])=>{const v=Object.keys(arrive).filter(k=>B.ENCOUNTERS[k].level>=a&&B.ENCOUNTERS[k].level<=b);return(v.reduce((s,k)=>s+arrive[k]-B.ENCOUNTERS[k].level,0)/v.length).toFixed(1);});
 return lag.join(' ')+' | missing '+(Object.entries(ground).filter(([l])=>+l<=40).reduce((s,[,n])=>s+n,0))+' '+JSON.stringify(ground);
}
const all5=['deadmines','shadowfang','stockade','gnomeregan','monastery'];
console.log('\nroute; base DM only x3',route(['deadmines'],11,3,[]));
console.log('+stock our',route(['deadmines','stockade'],11,3,['our']));console.log('+stock our+city',route(['deadmines','stockade'],11,3,['our','city']));
for(const m of [['our'],['our','city']])for(const n of [11,16,20,25,30,40,50,60,80])console.log(m.join('+'),n,route(all5,n,3,m));
for(const n of [20,30])console.log('5 runs',n,route(all5,n,5,['our','city']));
console.log('kalimdor too',route(['deadmines','wailing','shadowfang','blackfathom','stockade','gnomeregan','kraul','monastery','downs'],20,3,['our','city']));
console.log('\nMD');
for(const k of Object.keys(X).filter(k=>X[k].name)){const L=Math.min(59,LV(k)),need=B.xpNeed(L),c=classic(k,L),t=X[k].foes.filter(f=>f[3]<2),cnt=t.reduce((s,f)=>s+f[4],0),ml=Math.round(t.reduce((s,f)=>s+f[4]*(f[0]+f[1])/2,0)/cnt),bl=Math.round(X[k].bossMean),nb=X[k].bosses;
 const run=n=>{let s=0;for(let j=0;j<n;j++)s+=B.mobXp(L,j<nb?bl:ml,true);return s;};let eq=0;while(run(eq)<c)eq++;const p=v=>Math.round(100*v/need)+'%';
 const Q=(...m)=>m.flatMap(t=>X[k].quests[t]).filter(a=>a[1]<=L+6&&a[2]<=L+2).reduce((s,a)=>s+B.xpFor(L,{level:a[1],classicXp:a[3]}),0);
 console.log(`| ${X[k].name}${X[k].kalimdor?' (К)':''} | ${L} | ${X[k].mobs+X[k].bosses} | ${Math.round(c)} = ${p(c)} | ${p(run(11))} | ${p(run(24))} | ${eq} | ${p(Q('our'))} | ${p(Q('our','city'))} | ${p(3*c+Q('our','city'))} | ${p(3*run(11)+Q('our','city'))} | ${p(3*run(24)+Q('our','city'))} |`);}
for(const m of [['our'],['our','city']])console.log(m.join('+'),24,route(all5,24,3,m));
console.log('stock only 24',route(['deadmines','stockade'],24,3,['our','city']));
