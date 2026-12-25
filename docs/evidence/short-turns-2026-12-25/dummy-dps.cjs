// DPS on one long-lived ordinary target: node dummy.cjs [levels] (run from the worktree)
const path=require('path'),R=process.cwd();const B=require(R+'/scripts/lib_engine_load.cjs')(),lib=require(R+'/scripts/lib_reference_gear.cjs')(B);
const RACE={druid:'nelf',hunter:'dwarf'},PET={hunter:'wolf',warlock:'imp'},S10=B.specTalents.CONFIG.specLevel;
const tal=(c,s,L)=>c==='warrior'&&s==='arms'?{proto:'arms',integratedArms:true,talents:B.armsIntegrated.line(L)}:(r=>r?{talents:r.line(L)}:{})(B.specTalents.rules(c,s));
const Ls=(process.argv[2]||'5,20,40').split(',').map(Number),SECS=+(process.argv[3]||60),N=+(process.argv[4]||20),out={};
for(const cls of Object.keys(B.CLASSES))for(const s0 of Object.keys(B.CLASSES[cls].specs))for(const L of Ls){if(L<S10&&s0!==B.CLASSES[cls].def)continue;
 let dmg=0,sec=0,lost=0,pet=0;for(let s=0;s<N;s++){const h=Object.assign({cls,spec:s0,level:L,main:true,race:RACE[cls]||'human',pet:PET[cls],statBonuses:lib.bonuses(cls,s0,L),weapons:lib.weapons(cls,s0,L)},L<S10?{neutralTraining:true}:tal(cls,s0,L));
 const st=B.createBattle({encounter:'daily_wf_coast',level:L,main:cls,seed:s*7919+13,party:[h]});st.enrage=null;
 st.enemies.length=1;const e=st.enemies[0],me=st.heroes[0];e.level=L;e.foe=undefined;e.ai='dummy';e.atk=0;e.maxHp=e.hp=1e7;e.effects=[];e.creature='humanoid';let T=0,g=0;
 while(!st.over&&g++<9000&&T<SECS){if(process.env.MANA&&me.maxMana)me.mana=me.maxMana;for(const v of B.step(st))T=Math.max(T,v.t==='turn'?v.at:0);}
 dmg+=1e7-e.hp;sec+=T;lost+=me.stats.castLost||0;}
 out[cls+'/'+s0+'/'+L]=[dmg/sec,lost/N];}
console.log(JSON.stringify(out));
