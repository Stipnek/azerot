'use strict';
// Quest revision 2026-12-10: read-only dump of runtime QUESTS/ENCOUNTERS/V57 layers. Run after: python3 scripts/build_combined_preview.py
// Usage: node docs/evidence/quest-revision-2026-12-10/dump_runtime_quests.cjs [out.json] (default: OS temp dir). Not a test.
// Read-only dump of runtime quests from preview/combined.html (in-memory copy, isolated context, no saves).
const fs=require('fs'),path=require('path'),os=require('os');const {chromium}=require('playwright');
const root='/home/user/azerot';const A='for(const q of QUESTS){const old=V57_OLD_QUESTS.get(q.k);';
let html=fs.readFileSync(path.join(root,'preview/combined.html'),'utf8');
if(html.split(A).length!==2)throw new Error('anchor');
html=html.replace(A,'window.__dbg={QUESTS:QUESTS,PLACES:PLACES,ZONES:ZONES,encOf:encOf,OLD:V57_OLD_QUESTS,REM:V57_REMOVED,RET:V56_RETIRED};'+A);
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'azq-'));const file=path.join(tmp,'g.html');fs.writeFileSync(file,html);
(async()=>{const b=await chromium.launch();const p=await (await b.newContext()).newPage();
const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.goto('file://'+file);await p.waitForFunction(()=>window.__dbg,null,{timeout:60000});await p.waitForTimeout(3000);
const out=await p.evaluate(()=>{const D=window.__dbg,B=window.Battle;const clean=o=>JSON.parse(JSON.stringify(o,(k,v)=>typeof v==='function'?undefined:v));
return {zones:clean(D.ZONES),places:clean(D.PLACES),quests:D.QUESTS.map(q=>{let e=null;try{e=D.encOf(q.k)}catch(x){}
 let xp=null;try{xp=e?B.xpFor(1,e):null}catch(x){}
 return {q:clean(q),enc:e?clean(e):null,xp,enemyLv:e&&e.enemies?e.enemies.map(id=>(B.ENEMIES[id]||{}).name):null}}),
 xpTable:B.XP_TABLE,old:[...D.OLD.values()].map(clean),removed:[...D.REM],retired:D.RET,oldEnc:[...D.OLD.keys()].map(k=>{let e=null;try{e=D.encOf(k)}catch(x){};return [k,e?{type:e.type,size:e.size,level:e.level,name:e.name,enemies:e.enemies,elite:e.elite}:null]}),enemies:clean(B.ENEMIES)}});
out.errors=errs;fs.writeFileSync(process.argv[2]||path.join(os.tmpdir(),'azerot-runtime-quests.json'),JSON.stringify(out,null,1));
console.log('quests',out.quests.length,'errors',errs.length);await b.close();fs.rmSync(tmp,{recursive:true,force:true});})().catch(e=>{console.error(e);process.exit(1)});
