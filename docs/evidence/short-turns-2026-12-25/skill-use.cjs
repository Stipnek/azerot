const root=process.argv[2],cls=process.argv[3];process.chdir(root);const B=require(root+'/scripts/lib_engine_load.cjs')(),G=require(root+'/scripts/lib_reference_gear.cjs')(B);
const out={};const PET={hunter:'wolf',warlock:'imp'},RACE={druid:'nelf',hunter:'dwarf'};
const tal=(c,s,L)=>c==='warrior'&&s==='arms'?{proto:'arms',integratedArms:true,talents:B.armsIntegrated.line(L)}:(r=>r?{talents:r.line(L)}:{})(B.specTalents.rules(c,s));
const defs=[[20,['looter','looter'],1],[30,['looter','looter'],1],[40,['looter','looter','looter'],1],[40,['looter'],1],[40,['skeletalHorror','skeletalHorror','starvingDireWolf','starvingDireWolf'],3]];
for(const spec of Object.keys(B.CLASSES[cls].specs))for(const [L,en,size] of defs){B.ENCOUNTERS.__x={name:'x',place:'x',type:size>1?'group':'solo',size,level:L,enemies:en};
 for(let s=0;s<14;s++){const p=[Object.assign({cls,spec,level:L,main:true,race:RACE[cls]||'human',pet:PET[cls],statBonuses:G.bonuses(cls,spec,L),weapons:G.weapons(cls,spec,L)},tal(cls,spec,L))];if(size>1){p.push({cls:'warrior',spec:'prot',level:L,outfit:0,race:'human'},{cls:'priest',spec:'holy',level:L,outfit:0,race:'human'})}
 const st=B.createBattle({encounter:'__x',level:L,main:cls,seed:s*7919+13,party:p});for(const e of st.enemies){e.hp=e.maxHp=Math.round(e.maxHp*(size>1?1.5:1.2))}let g=0;while(!st.over&&g++<6000){for(const e of B.step(st))if(e.t==='skill'&&e.src==='h0'){const k=spec+' '+e.skill;out[k]=(out[k]||0)+1}}}}
console.log(JSON.stringify(out));
