'use strict';
const assert=require('node:assert/strict');
const B=require('./lib_engine_load.cjs')();
const T=B.neutralTraining,plain=x=>JSON.parse(JSON.stringify(x));
const expected={warrior:['heroicstrike','rend','charge','thunder','hamstring','bloodrage','taunt','sunder','overpower','demoshout','revenge','mockingblow','disarm','cleave','retaliation','intimshout','execute','challshout','slam','intercept','berserkerrage','whirlwind','pummel','recklessness'],paladin:['holylight','crusader','judgement','bmight','divprot','sealcrusader','hoj','purify','layhands','bprot','bwisdom','rf','bfreedom','exorcism','flash','sealjustice','turnundead','bsalv','seallight','divshield','sealwisdom','blight','cleanse','hammer','bsacrifice','holywrath'],druid:['wrath','moonfire','htouch','entangle'],priest:['lesserheal','smiteh','pwf','swp','pws','renew','fade','mindblast','curedisease','pscream','pheal','dispelmagic','flashheal','holyfire','shackle','prayer','mindcontrol','abolishdisease','greatheal'],mage:['fireball','frostarmor','arcint','frostbolt','conjurewater','fireblast','conjurefood','missiles','polymorph','frostnova','dampenmagic','slowfall','arcexplosion','flamestrike','detectmagic','amplifymagic','removecurse','blizzard','blink','evocation','manashield','fireward','scorch','frostward','counterspell','cone','manaagate','icearmor','magearmor','manajade','manacitrine','manaruby'],hunter:['raptor','serpent','monkey','arcshot','huntersmark','steady','hawk','revivepet','mendpet','wingclip','distract','scarebeast','mongoose','immotrap','multishot','disengage','freezetrap','cheetah','scorpid','rapidfire','frosttrap','feign','explotrap','volley','wild'],rogue:['sinister','eviscerate','stealth','backstab','gouge','evasion','sprint','sliceanddice','sap','kick','garrote','exposearmor','feint','ambush','rupture','instantpoison','cripplingpoison','vanish','mindpoison','cheapshot','kidneyshot','deadlypoison','woundpoison','blind'],warlock:['shadowbolt','demonskin','immolate','corruption','weakness','lifetap','agony','fear','drainsoul','healthstone','healthfunnel','creckless','drainlife','searing','soulstone','demonarmor','rainfire','drainmana','banish','hellfire','elements','shadowward','howl','deathcoil','cshadow','soulfire','doom']};
const LEVELS={warrior:[1,4,4,6,8,10,10,10,12,14,14,16,18,20,20,22,24,26,30,30,32,36,38,50],paladin:[1,1,4,4,6,6,8,8,10,10,14,16,18,20,20,22,24,26,30,34,38,40,42,44,46,50],druid:[1,4,1,8],priest:[1,1,1,4,6,8,8,10,14,14,16,18,20,20,20,30,30,32,40],mage:[1,1,1,4,4,6,6,8,8,10,12,12,14,16,16,18,18,20,20,20,20,20,22,22,24,26,28,30,34,38,48,58],hunter:[1,4,4,6,6,8,10,10,12,12,12,14,16,16,18,20,20,20,22,26,28,30,34,40,46],rogue:[1,1,1,4,6,8,10,10,10,12,14,14,16,18,20,20,20,22,24,26,30,30,32,34],warlock:[1,1,1,4,4,6,8,8,10,10,12,14,14,18,18,20,20,24,28,30,32,32,40,42,44,48,60]}; // PLAY-11 (owner 2026-11-27, option A): Classic trainer levels; warrior: CLASS-01 full Classic trainer list (owner 2026-11-28)
assert.ok(T&&Object.isFrozen(T));assert.equal(T.specLevel,10); // step 3b: training kit until 10assert.ok(Object.isFrozen(T.classes));
assert.deepEqual(plain(T.classes).sort(),Object.keys(expected).sort());
assert.deepEqual(Object.keys(B.CLASSES).sort(),Object.keys(expected).sort());
let cases=0;
for(const [cls,ids] of Object.entries(expected)){
 for(let level=1;level<10;level++){
  const slots=T.slots(cls,level),active=T.active(cls,level);
  assert.deepEqual(plain(slots.map(s=>s.id)),ids);
  assert.deepEqual(plain(slots.map(s=>s.unlockLevel)),LEVELS[cls]);
  assert.deepEqual(plain(active),ids.filter((id,i)=>level>=LEVELS[cls][i]));
  for(const row of slots){assert.ok(Object.isFrozen(row));assert.equal(row.source,'training');assert.equal(row.name,B.SKILLS[row.id].name);assert.equal(row.description,B.SKILLS[row.id].text);assert.equal(row.available,level>=row.unlockLevel);}
  slots.length=0;active.length=0;assert.equal(T.slots(cls,level).length,expected[cls].length);
  cases++;
 }
 for(const level of [0,10,15,30,60,1.5,'2',null,undefined,NaN,Infinity])assert.throws(()=>T.slots(cls,level),/Training requires own level/);
}
for(const cls of ['missing','constructor','__proto__'])assert.throws(()=>T.active(cls,2),/Unknown training class/);
assert.equal(B.abilityProgression.configuredProfiles.length,Object.keys(B.ABILITY_UNLOCKS).length); // owner 2026-11-27: production unlock schedule
for(const [cls,c] of Object.entries(B.CLASSES))for(const [spec,def]of Object.entries(c.specs))assert.deepEqual(plain(B.abilityProgression.active(cls,spec,cls==='paladin'||cls==='warrior'||cls==='priest'||cls==='hunter'||cls==='warlock'||cls==='mage'||cls==='rogue'?60:30)),plain(def.skills)); // hunter and warlock 1.12 (Э7); paladin 1.12 (owner 2026-12-05): whole trainer kit by 60
console.log('Approved neutral training registry passed:',cases,'class/level cases, Classic trainer-level boundaries, source metadata, immutable rows, input guards and unchanged legacy progression. Registry only: combat, AI, resource setup, UI and transition wiring are not covered.');
