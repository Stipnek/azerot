'use strict';
const assert=require('node:assert/strict'),B=require('./lib_engine_load.cjs')(),plain=x=>JSON.parse(JSON.stringify(x));
const expected={warrior:['heroicstrike','rend','charge','thunder','hamstring','bloodrage','taunt','sunder','overpower','demoshout','revenge','mockingblow','disarm','cleave','retaliation','intimshout','execute','challshout','slam'],paladin:['holylight','crusader','judgement','bmight','divprot','sealcrusader','hoj','purify','layhands','bprot','bwisdom','rf','bfreedom','exorcism','flash','sealjustice','turnundead','bsalv','seallight','divshield','sealwisdom','blight','cleanse','hammer','bsacrifice','holywrath'],druid:['wrath','moonfire','htouch','entangle'],priest:['lesserheal','smiteh','pwf','swp','pws','renew','fade','mindblast','pscream','pheal','flashheal','holyfire','prayer'],mage:['fireball','frostbolt','missiles'],hunter:['raptor','serpent','monkey','arcshot','huntersmark','steady','hawk','revivepet','mendpet','wingclip','scarebeast','mongoose','immotrap','multishot','disengage','freezetrap','rapidfire','feign','explotrap','volley'],rogue:['sinister','eviscerate','sliceanddice'],warlock:['shadowbolt','immolate','corruption']};
const LEVELS={warrior:[1,4,4,6,8,10,10,10,12,14,14,16,18,20,20,22,24,26,30],paladin:[1,1,4,4,6,6,8,8,10,10,14,16,18,20,20,22,24,26,30,34,38,40,42,44,46,50],druid:[1,4,1,8],priest:[1,1,1,4,6,8,8,10,14,16,20,20,30],mage:[1,4,8],hunter:[1,4,4,6,6,8,10,10,12,12,14,16,16,18,20,20,26,30,34,40],rogue:[1,1,10],warlock:[1,1,4]}; // PLAY-11 (owner 2026-11-27, option A): Classic trainer levels; warrior: CLASS-01 full Classic trainer list (owner 2026-11-28)
const SHAPE=B.neutralTraining.shape;
function make(cls,spec,level,extra={}){return B.createBattle({party:[{cls,spec,level,main:true,neutralTraining:true,...extra}],main:cls,level,encounter:'test',seed:901,test:{mode:'dps',level,count:3,limit:100}});}
function turn(st){st.heroes[0].tm=2000;st.enemies.forEach(e=>{e.tm=0;});return B.step(st);}
function view(h){const keys=['spec','ai','role','maxHp','atk','armor','res','spd','crit','threatMult','type','healPow','fury','shadowform','pids','skills','primary','resource','maxEnergy','energy','maxRage','rage','maxMana','mana','maxCp','cp','effects'];return plain(Object.fromEntries(keys.map(k=>[k,h[k]])));}
let profiles=0;
for(const [cls,c]of Object.entries(B.CLASSES)){
 for(const level of [1,2,4,5,8,9]){ // step 3b: training until 10
  let first;
  for(const spec of Object.keys(c.specs)){
   const st=make(cls,spec,level),h=st.heroes[0],v=view(h);
   assert.equal(h.neutralTraining,true);assert.equal(h.spec,null);assert.equal(h.role,'training');assert.equal(h.ai,'neutral_training');
   assert.deepEqual(plain(h.skills),expected[cls].filter((id,i)=>level>=LEVELS[cls][i]));assert.deepEqual(plain(h.pids),[]);assert.deepEqual(plain(h.effects).filter(f=>!(B.neutralTraining.wards[cls]&&f.name===B.neutralTraining.wards[cls].name)&&f.kind!=='bshout'&&f.kind!=='stance'&&!(cls==='paladin'&&(f.kind==='aura'||f.kind==='pseal'))&&!(cls==='hunter'&&f.kind==='aspect')),[]); /* hunter (Э7): Aspect of the Monkey from 4, the whole fight */ /* PLAY-19: only the Classic training ward; paladin 1.12: Devotion Aura and the pre-pull seal */
   assert.equal(h.autoMul,SHAPE[cls].auto);assert.equal(h.trainSkill,undefined);for(const key of [...((cls==='warrior'&&level>=6)||(cls==='paladin'&&level>=8)||(cls==='hunter'&&level>=8)?[]:['parryBase']),'impwps','shatter','critMul','arcConc','mdAll','mdMagic','mdTaken'])assert.ok(!h[key],cls+' inherited '+key);assert.equal(h.dodgeBase,B.classic.dodge(cls,level,h.classic.stats.agi)/100+(cls==='hunter'&&level>=4?0.08:0),cls+': dodge from Classic agility only (STAT-01 Э2а), no spec passive');assert.equal(B.autoOf(cls,h.spec).hits||1,1);assert.equal(h.fury,false);assert.equal(h.shadowform,false);if(cls==='priest'||cls==='paladin'||cls==='druid')assert.ok(h.healPow>0,'step 4 and owner 2026-12-05: priest, paladin and druid can heal before 10');else assert.equal(h.healPow,0);assert.equal(h.threatMult,1);assert.equal(st.aura,undefined,'step 4a: no leader aura');
   if(first)assert.deepEqual(v,first);else first=v;
   assert.equal(h.resource,cls==='warrior'?'rage':cls==='rogue'?'energy':'mana');assert.equal(h.maxCp,cls==='rogue'?5:0);
   const ev=turn(st);if(level===1)assert.ok(ev.some(e=>(e.t==='skill'&&e.src===h.id&&expected[cls].includes(e.skill))||(e.t==='dmg'&&e.src===h.id&&e.fx&&expected[cls].some(id=>B.SKILLS[id].name===e.fx)))||st.heroes.some(x=>x.effects.some(f=>f.kind==='bshout'&&f.src===h.id))||cls==='hunter', /* hunter (Э7): the only Classic level-1 ability is Raptor Strike, in melee; against a dummy at range the first turn is Auto Shot */ /* warrior: Battle Shout (Classic 1) in combat, owner 2026-12-13 */ /* paladin: the seal is put on before the pull, its first proc counts */cls+': a Classic level-1 ability from level 1');profiles++;
  }
 }
 const base=Object.keys(c.specs)[0],st=make(cls,base,9,cls==='hunter'?{weapons:{ranged:{dmg:[6,12],speed:2.8,weaponType:'bow',twoHand:false}}}:{}),h=st.heroes[0],used=new Set();
 st.enemies.forEach(e=>{e.boss=false;});h.crit=1;
 for(let i=0;i<25;i++){if(i===12&&h.hp>0)h.hp=Math.round(h.maxHp*0.3); /* owner 2026-12-05: below 40% a paladin or druid heals (off-heal) */if(h.maxMana)h.mana=h.maxMana;if(h.maxEnergy)h.energy=h.maxEnergy;if(h.maxRage)h.rage=h.maxRage;
  for(const e of turn(st))if(e.t==='skill'&&e.src===h.id){assert.ok(expected[cls].includes(e.skill));used.add(e.skill);}
  assert.ok(h.mana>=0&&h.mana<=h.maxMana);assert.ok(h.energy>=0&&h.energy<=h.maxEnergy);assert.ok(h.rage>=0&&h.rage<=h.maxRage);assert.ok(h.cp>=0&&h.cp<=h.maxCp);assert.deepEqual(plain(h.pids),[]);
 }
 if(cls==='warrior')assert.ok(['heroicstrike','rend'].every(id=>used.has(id)),'warrior uses its trainer core; every trainer ability is checked by test_class_rules.cjs (CLASS-01)');
 else if(cls==='priest')assert.ok(['pwf','smiteh','swp'].every(id=>used.has(id)),'priest uses its trainer core (step 4); every trainer ability is checked by test_class_rules.cjs (CLASS-01)');
 else if(cls==='hunter')assert.ok(['serpent','arcshot','huntersmark'].every(id=>used.has(id)),'hunter 1.12 (Э7) uses its ranged trainer core; Raptor Strike needs an enemy in melee, Concussive Shot one walking up, Aspect of the Monkey is on the whole fight (test_class_rules.cjs)');
 else if(cls==='paladin')assert.ok(['crusader','judgement','holylight','hoj','bmight','sealcrusader'].every(id=>used.has(id)),'paladin 1.12 uses its trainer core; Divine Protection and Purify are situational (test_class_rules.cjs, PAL1/PAL5)');
 else assert.deepEqual([...used].sort(),expected[cls].filter((id,i)=>9>=LEVELS[cls][i]).sort(),cls+' must actually use every training active open at 9 (Mind Blast/level-10 skills come with the spec, step 3b)');
 assert.ok(!h.effects.some(f=>['veng','hidden','nfb'].includes(f.kind)));assert.ok(!st.enemies.some(e=>e.effects.some(f=>['Глубокие раны','Воспламенение'].includes(f.name))));
 const dry=make(cls,base,2),d=dry.heroes[0];d.mana=0;d.spiritMana=0;d.energy=0;if(d.maxEnergy)d.maxEnergy=40;d.rage=0;d.atk=0;if(d.classic&&d.resource==='rage'){d.classic.main=null;d.classic.ap=0;d.effects=d.effects.filter(f=>f.kind!=='bshout');} /* E4b: Battle Shout's attack power would make the white swings pay a Heroic Strike — the dry warrior fights unarmed; */ /* Э2б: дух Classic восстановил бы ману перед ходом; энергия Classic +60 за ход — потолок 40 ниже цены удара (45) */
 assert.ok(!turn(dry).some(e=>e.t==='skill'&&e.src===d.id&&e.skill!=='pwf'),cls+' must wait for its resource'); /* Fortitude is free, as if cast before the fight (owner 2026-12-13) */
 for(const spec of Object.keys(c.specs)){
  const normal=make(cls,spec,10,{neutralTraining:false}),boundary=make(cls,spec,10);
  assert.deepEqual(plain(boundary),plain(normal));assert.notEqual(boundary.heroes[0].neutralTraining,true);
  const off=make(cls,spec,9,{neutralTraining:false}),absent=make(cls,spec,9,{neutralTraining:undefined});assert.deepEqual(plain(off),plain(absent));
 }
}
assert.equal(B.leaderAura,undefined);assert.equal(B.AURAS,undefined); /* step 4a (owner 2026-12-04): leader auras removed */
for(const cls of ['paladin','druid']){const st=make(cls,B.CLASSES[cls].def,9);for(let i=0;i<8;i++){st.heroes[0].mana=st.heroes[0].maxMana;turn(st);}assert.ok(!st.enemies.some(e=>e.effects.some(f=>f.kind==='stun')));}
for(const spec of ['aff','demo','destro']){const st=make('warlock',spec,9,{pet:'imp'}),h=st.heroes[0],pet=st.pets[0];assert.ok(pet);assert.ok(!h.mdMagic&&!h.mdAll&&!h.mdTaken);assert.ok(!pet.frenzy);const ref=make('warlock','aff',9,{pet:'imp'}).pets[0];for(const k of ['atk','maxHp','crit','spd'])assert.equal(pet[k],ref[k]);}
for(const level of [undefined,0,-1,1.5,'2',NaN])assert.throws(()=>make('mage','fire',level),/explicit own level/);
assert.throws(()=>make('warrior','arms',9,{proto:'arms'}),/cannot use a specialization prototype/);
const trained={cls:'warrior',spec:'prot',main:true,level:9,neutralTraining:true},copy=JSON.stringify(trained);Object.freeze(trained);B.createBattle({party:[trained],level:9,encounter:'test',seed:901});assert.equal(JSON.stringify(trained),copy);
console.log('Neutral combat foundation passed:',profiles,'own-level/profile cases; every skill open at 9 cast, resource waits, no future passives/auras/pet bonuses, level-10 and opt-out boundaries. UI activation/save migration are intentionally not covered.');
