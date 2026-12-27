'use strict';
// Reuse the existing real cleaner/save fixture and all of its baseline assertions.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {createRequire}=require('node:module');
const fixturePath=path.resolve(__dirname,'test_spec15_transition.cjs');
const extra=`
// Step 3b (owner 2026-12-03): no random spec any more. At 10 the player picks any spec in a window (specPickNeeded / specPickDone);
// on rollout every hero's talents are reset once (talentsV 2), the chosen spec stays.
sandbox.ARMS_HERO_MODE=true;sandbox.SPEC_LEVEL=10;sandbox.$=()=>null;sandbox.specCastSound=()=>{};sandbox.specRefresh=()=>{};sandbox.hardcoreHint=()=>{};sandbox.specPickShow=()=>{};
vm.runInContext(fn('specPickDone'),context);
let autoCases=0;
for(const [cls,definition] of Object.entries(B.CLASSES)) {
 for(const pick of Object.keys(definition.specs)) {
  const raw=character(9,definition.def);raw.cls=cls;raw.race=cls==='druid'?'nelf':cls==='hunter'?'dwarf':'human';raw.specs[cls]=definition.def;
  raw.autoSpec15={version:1,roll:0.5,chosen:null};install(raw);
  assert.equal(S.hero.autoSpec15.chosen,null);assert.equal(S.specs.me,definition.def);assert.equal(call('specPickNeeded()'),false,'no window before 10');
  assert.equal(call('save()'),true);install(JSON.parse(values.get('isolated-test')).chars[0]);
  S.hero.hxp.me=B.xpAt(10);call('syncLevel()');
  assert.equal(S.hero.autoSpec15.chosen,null,'no random spec');assert.equal(S.specs.me,definition.def);assert.equal(call('specPickNeeded()'),true,'window at 10');
  call("specPickDone('nope')");assert.equal(S.hero.autoSpec15.chosen,null);
  call('specPickDone('+JSON.stringify(pick)+')');
  assert.equal(S.specs.me,pick);assert.equal(S.hero.autoSpec15.chosen,pick);assert.equal(call('specPickNeeded()'),false);
  for(let i=0;i<3;i++){call('syncLevel()');assert.equal(S.specs.me,pick);}
  assert.equal(call('save()'),true);install(JSON.parse(values.get('isolated-test')).chars[0]);
  assert.equal(S.specs.me,pick);assert.equal(S.hero.autoSpec15.chosen,pick,'any spec, tanks and healers too');
  assert.equal(S.hero.hxp.me,B.xpAt(10));assert.equal(S.hero.money,12345);
  assert.deepEqual(plain(S.hero.items),{'57001':3});assert.deepEqual(plain(S.hero.gear),{chest:57001});
  autoCases++;
 }
}
// Old heroes 10-14 without a spec (random roll happened at 15): the window, not a random spec.
for(let level=10;level<=14;level++){const raw=character(level,'prot');raw.autoSpec15={version:1,roll:0,chosen:null};install(raw);assert.equal(call('specPickNeeded()'),true);assert.equal(S.hero.autoSpec15.chosen,null);}
// Old heroes 15+ keep the spec they got.
{const raw=character(20,'fury');raw.autoSpec15={version:1,roll:0,chosen:'fury'};install(raw);assert.equal(call('specPickNeeded()'),false);assert.equal(S.specs.me,'fury');assert.equal(S.hero.autoSpec15.chosen,'fury');}
for(const marker of [{version:1,roll:-1,chosen:null},{version:1,roll:1,chosen:null},{version:1,roll:'0.5',chosen:null},{version:1,roll:NaN,chosen:null},{version:2,roll:0,chosen:null},{version:1,roll:0,chosen:'nope'}]) {
 const raw=character(9,'prot');raw.autoSpec15=marker;install(raw);assert.equal(S.hero.autoSpec15,undefined);
 S.hero.hxp.me=B.xpAt(10);call('syncLevel()');assert.equal(S.specs.me,'prot');assert.equal(call('specPickNeeded()'),false);
}
install(character(9,'prot'));S.hero.hxp.me=B.xpAt(10);call('syncLevel()');assert.equal(S.specs.me,'prot');assert.equal(S.hero.autoSpec15,undefined);
// Rollout: talents reset once for every hero, the spec stays; afterwards builds are kept.
{const R=B.specTalents.rules('warrior','prot');
 const raw=character(30,'prot');raw.armsTalents={imprend:3,tactical:1};raw.specTalents={prot:plain(R.line(30))};install(raw);
 assert.equal(S.hero.talentsV,2);assert.deepEqual(plain(S.hero.armsTalents),{});assert.deepEqual(plain(S.hero.specTalents),{});assert.equal(S.specs.me,'prot');
 S.hero.specTalents={prot:plain(R.line(30))};S.hero.armsTalents=plain(B.armsIntegrated.line(30));assert.equal(call('save()'),true);
 install(JSON.parse(values.get('isolated-test')).chars[0]);
 assert.deepEqual(plain(S.hero.specTalents),{prot:plain(R.line(30))},'new build kept after the reset');assert.deepEqual(plain(S.hero.armsTalents),plain(B.armsIntegrated.line(30)));}
sandbox.ARMS_HERO_MODE=false;sandbox.SPEC_LEVEL=10;
const legacy=character(9,'prot');legacy.autoSpec15={version:1,roll:0,chosen:null};install(legacy);
assert.equal(S.hero.autoSpec15,undefined);assert.equal(S.hero.talentsV,undefined);S.hero.hxp.me=B.xpAt(15);call('syncLevel()');assert.equal(S.specs.me,'arms','the old mode too: no warrior starts as Protection (owner 2026-12-27)');
assert.ok(source.includes('autoSpec15: { version: 1, roll: Math.random(), chosen: null }, talentsV: TALENTS_V'));
console.log('Spec pick at 10 passed:',autoCases,'class/spec cases; actual character cleaner/save, 9/10 boundary, old heroes 10-14 and 15+, invalid markers, one-time talent reset and ordinary mode. Window clicks are covered by the browser test.');
`;
vm.runInNewContext(fs.readFileSync(fixturePath,'utf8')+'\n'+extra,{require:createRequire(fixturePath),console},{filename:fixturePath,timeout:30000});
