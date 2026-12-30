'use strict';
const assert = require('node:assert/strict');
const vm = require('node:vm');
const load = require('./lib_engine_load.cjs');
const B = load(), source = load.source('src/scripts/script-06.txt');
const plain = x => JSON.parse(JSON.stringify(x));
const limitMatch = source.match(/^  const LIMIT = (\d+);$/m);
assert.ok(limitMatch, 'load actual party limit from assembled source');
const LIMIT = Number(limitMatch[1]);
function fn(name) {
  const start = source.indexOf('  function ' + name + '(');
  assert.ok(start >= 0, 'function ' + name);
  let depth = 0, quote = null, escaped = false;
  const brace = source.indexOf('{', start);
  for (let i = brace; i < source.length; i++) {
    const c = source[i];
    if (quote) { if (escaped) escaped = false; else if (c === '\\') escaped = true; else if (c === quote) quote = null; continue; }
    if (c === '"' || c === "'") { quote = c; continue; }
    if (c === '{') depth++;
    if (c === '}' && --depth === 0) return source.slice(start, i + 1);
  }
  throw new Error('Unclosed function: ' + name);
}
const names = ['specPickNeeded','hLevel','selectedSpec','canSpecialize','startSpec','effectiveSpec','ddSpec','syncLevel','specKey','save','cleanChar','cleanSpecs','cleanHxp','legacyXpToV2','cleanNames','cleanQuestProgress','inventoryCount','worldQuestItems','gearById','suffixItem','cleanInventory','canEquipQuestGear','gearSlotReady','gearSlotKeysFor','canDualWield','classicHeroLevel','gearKeyFits','gearTwin','gearUnique','gearKeyAllowed','cleanGear','cleanTav','migrateTav','isGid','cleanParty','startParty','clsOf','tavRec','armsHeroData','specTalentData','specTalentsClean','feralTalents','armsLoadout','partyArg','petFree'];
/* SLOT-01: the slot list is a constant next to the gear helpers. */
const slotConsts = source.slice(source.indexOf('  const GEAR_SLOTS='), source.indexOf('  function canDualWield('));
assert.ok(slotConsts.includes('GEAR_SLOT_KEYS'), 'slot constants');
const suffixConst = source.match(/  const SUFFIX_ID = \d+;\n/)[0];
const gearIndexConst = source.match(/  const gearIndex=.*;\n/)[0]; /* the index of gearById */
const formsConst = source.match(/  const FERAL_FORMS = .*;\n/)[0]; /* one talent build for both forms of the druid */
const code = formsConst + slotConsts + suffixConst + gearIndexConst + names.map(fn).join('\n');
const S = {main:'warrior',specs:{me:'fury'},level:9,party:['me','g_low'],allSpecs:false,chars:[],cur:'hero'};
const values = new Map();
const sandbox = {SUMMON:require('./lib_engine_load.cjs').core('summon'),B,S,LIMIT,SPEC_LEVEL:10,TALENTS_V:2,setTimeout:()=>0,PET_SELECTION_LEVEL:10,KEY:'isolated-test',
  HERO_NAMES:{},ZONE_KEYS:['elwynn'],RACES:{human:{classes:['warrior','paladin','rogue','priest','mage','warlock']},dwarf:{classes:['warrior','paladin','hunter','rogue','priest']},nelf:{classes:['warrior','hunter','rogue','priest','druid']}},
  gearItems:[{id:57001,slot:'chest',armorFlat:1}],
  heroNameFor:()=>null,raceOk:()=>true,pickRace:()=> 'human',newId:()=> 'generated',
  applyDailyLevels(){},petFor:()=>null,trapFor:()=>undefined,poisonsFor:()=>undefined,consumablesArg:()=>undefined,prepArg:()=>undefined,sacFor:()=>false,heroName:k=>k,equipmentStats:()=>({}),equippedWeapon:()=>undefined,equippedWeapons:()=>undefined,equippedLevel:()=>undefined,companionRarity:()=>undefined,hasMorbentsBane:()=>false,tavBonus:()=>0,
  beastOpen:()=>true,battleParty:()=>S.party,esc:x=>String(x),
  localStorage:{getItem:k=>values.has(k)?values.get(k):null,setItem:(k,v)=>values.set(k,String(v))}
};
const context = vm.createContext(sandbox);vm.runInContext("const ITEM_BINDS={unique:[]};let gearTrialSpec='';"+code,context);
const call = expr => vm.runInContext(expr,context);
assert.deepEqual(plain(call("cleanInventory({57001:'3',999:8})")),{'57001':3},'real inventory normalization, not a stub');
function character(level,spec) {
  return {id:'hero',name:'Hero',cls:'warrior',race:'human',level,xpCurve:2,hxp:{me:B.xpAt(level),g_low:B.xpAt(9)},specs:{warrior:'prot',me:spec,g_low:'prot'},party:['me','g_low'],money:12345,items:{57001:3},gear:{chest:57001},tav:{st:0,coll:{g_low:{cls:'warrior',sp:'prot',br:0,r:0,k:1,n:'Companion',race:'human'}}}};
}
function install(raw) {context.raw=raw;S.hero=call('cleanChar(raw)');assert.ok(S.hero);S.chars=[S.hero];S.main=S.hero.cls;S.specs=plain(S.hero.specs);S.level=S.hero.level;call('syncLevel()');}
// Step 3b (owner 2026-12-03): spec and talents from 10 (was 15).
for (const spec of ['prot','arms','fury']) for (let level=5;level<=9;level++) {
  install(character(level,spec));
  assert.equal(S.specs.me,spec,'preserve chosen path');assert.equal(call("selectedSpec('me')"),spec);
  assert.equal(call("specKey('me')"),'arms','shared warrior training profile');
  assert.equal(call("canSpecialize('me')"),false);assert.equal(call('effectiveSpec(S.hero)'),null);
  const state=B.createBattle({encounter:'daily_wf_coast',level:30,main:'warrior',party:plain(call('partyArg()')),seed:13});
  assert.deepEqual(plain(state.heroes[0].skills),plain(B.armsIntegrated.kit(level,{},true))); // CLASS-01: Classic trainer list
  assert.deepEqual(plain(state.heroes[0].pids),[]);assert.deepEqual(plain(state.heroes[0].tal),{});
  assert.equal(state.heroes[0].parryBase,level>=6?0.05:0);assert.equal(state.aura,undefined); // CLASS-01: Classic Parry from 6, no talents
  assert.equal(call('typeof runtimeLeaderAura'),'undefined'); // step 4a: leader auras removed
  assert.equal(call('save()'),true);
  const saved=JSON.parse(values.get('isolated-test')).chars[0];install(saved);
  assert.equal(S.specs.me,spec);assert.equal(S.hero.hxp.me,B.xpAt(level));assert.equal(S.hero.money,12345);
  assert.deepEqual(plain(S.hero.items),{'57001':3});assert.deepEqual(plain(S.hero.gear),{chest:57001});
  S.hero.hxp.me=B.xpAt(10);call('syncLevel()');
  assert.equal(call("canSpecialize('me')"),true);assert.equal(call("specKey('me')"),spec);
  assert.equal(call("canSpecialize('g_low')"),false);assert.equal(call("specKey('g_low')"),'prot','PLAY-02: companions use their shown spec from level 1');
  S.hero.hxp.g_low=B.xpAt(10);assert.equal(call("specKey('g_low')"),'prot');
}
let preservedProfiles=0;
for (const [cls,definition] of Object.entries(B.CLASSES)) for (const spec of Object.keys(definition.specs)) {
  const raw=character(9,spec);raw.cls=cls;raw.race=cls==='druid'?'nelf':cls==='hunter'?'dwarf':'human';raw.specs[cls]=definition.def;
  install(raw);assert.equal(S.specs.me,spec);assert.equal(call('effectiveSpec(S.hero)'),null);
  assert.equal(call('save()'),true);install(JSON.parse(values.get('isolated-test')).chars[0]);
  assert.equal(S.specs.me,spec);S.hero.hxp.me=B.xpAt(10);call('syncLevel()');
  assert.equal(call("specKey('me')"),spec);preservedProfiles++;
}
install(character(9,'fury'));S.allSpecs=true;
assert.equal(call("canSpecialize('me')"),false,'debug switch cannot leak future spec in integration');
assert.equal(call("specKey('me')"),'arms');assert.equal(S.specs.me,'fury');
S.hero.hxp.g_low=B.xpAt(10);assert.equal(call("petFree('g_low')"),true,'pet threshold remains 10');
S.allSpecs=false;
assert.ok(source.includes("if (!canSpecialize('me') || !B.CLASSES[S.main].specs[b.dataset.hspec]) return;"));
assert.ok(source.includes('!canSpecialize(spB.dataset.cls)'));
console.log('Spec-10 warrior transition passed (step 3b): real inventory/character cleaner/save, 5..9 migration, 9/10 own-level units, no pre-10 aura/passives, item quantities/equipment/XP preservation');
