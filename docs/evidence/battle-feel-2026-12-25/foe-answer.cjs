// How many swings of its own a monster delivers before it dies (docs/evidence/battle-feel-2026-12-25.md). From the repository root:
//   node docs/evidence/battle-feel-2026-12-25/foe-answer.cjs 0 --cls mage,priest
// Reuses the heroes and fights of scripts/sim_zone_balance.cjs (its part above the route).
const ROOT=require('path').resolve(__dirname,'../../..');process.chdir(ROOT);const fs=require('fs');let src=fs.readFileSync('scripts/sim_zone_balance.cjs','utf8');
src=src.slice(0,src.indexOf('// Route: levels on arrival')).replace(/require\('\.\//g,"require('"+ROOT+"/scripts/").replace(/^'use strict';/,'');
eval(src+`
for(const cls of CLS)for(const [a,b] of [[1,3],[4,7],[8,12],[13,19],[20,30]]){const spec=B.CLASSES[cls].def;let need=0,got=0,lost=0,raw=0,n=0,zero=0,sec=0;
 for(const q of quests){const e=B.ENCOUNTERS[q.k];if(!q.goals||e.level<a||e.level>b||e.type==='dungeon')continue;const L=e.level;
 for(const x of new Set(q.goals.map(g=>g.enemy))){if(B.ENEMIES[x].elite||B.ENEMIES[x].boss)continue;const sv=e.enemies;e.enemies=[x];try{for(let s=0;s<4;s++){const st=B.createBattle({encounter:q.k,level:L,main:cls,seed:s*7919+13,party:[hero(cls,spec,L,GEAR)]});const me=st.heroes[0],f=st.enemies[0],at=f.attackTime||2;let g=0,T=0,h=0,d=0;
 while(!st.over&&g++<9000)for(const v of B.step(st)||[]){if(v.t!=='dmg')continue;T=Math.max(T,v.at||0);if(v.src===f.id&&v.tgt===me.id&&!v.dot&&!v.fx)h++;if(v.tgt===me.id)d+=v.amt}
 if(st.result!=='win')continue;need+=T/at;got+=h;raw+=T;zero+=d===0;lost+=1-me.hp/me.maxHp;n++;sec+=T}}finally{e.enemies=sv}}}
 console.log(cls.padEnd(8),'L'+a+'-'+b,'fights',n,'| sec',(sec/n).toFixed(0),'| mob swings due',(need/n).toFixed(1),'got',(got/n).toFixed(1),'=',(100*got/need).toFixed(0)+'%','| hp lost',(100*lost/n).toFixed(0)+'%','| no scratch',(100*zero/n).toFixed(0)+'%')}`);
