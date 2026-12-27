'use strict';
// Synthetic fixture only: no actual game unlock schedule is enabled by this test.
const assert = require('node:assert/strict');
const vm = require('node:vm');
const load = require('./lib_engine_load.cjs');
const B = load();
const source = load.source('src/scripts/script-06.txt');
const start = source.indexOf('  function skillsHtml(');
const end = source.indexOf('  function pagerHtml(', start);
assert.ok(start >= 0 && end > start, 'locate the real assembled renderer');
const passiveHelper = source.match(/  function passivesOf\(sp\) \{[^\n]*\}/);
assert.ok(passiveHelper, 'load the real passive helper used by skillsHtml');
// Every skills view must pass the displayed character's own level; a new view must be added here explicitly.
const callers = [
  'skillsHtml(cls, sp, c, isMain, lv, poisonsFor(k) || prepArg(k))', // skill book (slice 1 step 3): lv = hLevel(k) of the hero whose book it is
  "skillsHtml(ck, sp, c, k === 'me', hLevel(k), poisonsFor(k) || prepArg(k))",
  'skillsHtml(x.cls,B.specOf(x.cls,x.sp),B.CLASSES[x.cls],false,1)'
];
for (const call of callers) assert.equal(source.split(call).length - 1, 1, 'caller wired once: ' + call);
assert.equal((source.match(/\bskillsHtml\s*\(/g) || []).length, callers.length + 1, 'audit every caller when adding another skills view');
const esc = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function renderer(progression) {
  const cdHelper = source.match(/  function cdTxt\(cd, brief\) \{[^\n]*\n[\s\S]*?  function skillHasCd\(id\) \{[^\n]*\n/); assert.ok(cdHelper, 'cooldown text helpers'); /* 2026-12-06: cd 99 reads «раз за бой»; 2026-12-13: hero skills read B.skillCooldown */
  return vm.runInNewContext(passiveHelper[0] + '\n' + cdHelper[0] + '\n(' + source.slice(start, end).trim() + ')', {
    B: { ...B, abilityProgression: progression }, openSk: {}, esc, S: { main: null, hero: null }, SPEC_LEVEL: 10,
    wowIcon() { return '<i class="test-icon"></i>'; }
  });
}
function row(html, id) {
  const found = html.match(new RegExp('<li[^>]*data-skill="' + id + '"[^>]*>'));
  assert.ok(found, 'missing row: ' + id);
  return found[0];
}
const profile = B.abilityProgression.create({ 'warrior:prot': Object.assign(Object.fromEntries(B.CLASSES.warrior.specs.prot.skills.map(id => [id, 1])), {
  heroicstrike: 1, taunt: 1, thunder: 5, shieldblock: 15, revenge: 20, wall: 30
}) }); // CLASS-01: the fixture covers the whole Classic Protection kit
const render = renderer(profile), c = B.CLASSES.warrior, sp = c.specs.prot;
const low = render('warrior', sp, c, false, 1);
const high = render('warrior', sp, c, true, 30);
assert.match(row(low, 'shieldblock'), /data-available="false"/);
assert.match(row(low, 'shieldblock'), /az-ability-locked/);
assert.match(row(low, 'shieldblock'), /data-own-level="1"/);
assert.match(low, /Откроется на 15 уровне/);
assert.match(row(high, 'shieldblock'), /data-available="true"/);
assert.doesNotMatch(row(high, 'shieldblock'), /az-ability-locked/);
assert.match(row(high, 'shieldblock'), /data-own-level="30"/);
assert.match(row(low, 'heroicstrike'), /data-available="true"/);
for (const level of [14, 15, 29, 30]) {
  const html = render('warrior', sp, c, false, level);
  const slots = profile.slots('warrior', 'prot', level);
  for (const slot of slots) assert.ok(row(html, slot.id).includes('data-available="' + slot.available + '"'));
}
const legacyRender = renderer(B.abilityProgression);
let profiles = 0;
for (const [cls, clsDef] of Object.entries(B.CLASSES)) {
  for (const [spec, specDef] of Object.entries(clsDef.specs)) {
    if (cls === 'warrior' && spec === 'arms') continue; // Arms has its own list: integratedSkillsHtml, test_arms_integrated_rules
    profiles++;
    const html = legacyRender(cls, specDef, clsDef, false, cls === 'paladin' || cls === 'warrior' || cls === 'priest' || cls === 'hunter' || cls === 'warlock' || cls === 'mage' || cls === 'rogue' || cls === 'druid' ? 60 : 30); /* воин, жрец, паладин, охотник, чернокнижник и маг 1.12 — тренер до 60 (владелец 2026-12-05) */
    for (const id of specDef.skills) assert.match(row(html, id), /data-available="true"/);
    assert.doesNotMatch(html, /Откроется на/);
    const low = legacyRender(cls, specDef, clsDef, false, 1), plan = B.ABILITY_UNLOCKS[cls + ':' + spec];
    for (const id of specDef.skills) assert.match(row(low, id), plan[id] <= 1 ? /data-available="true"/ : /data-available="false"/);
    assert.ok(html.includes('автоатака'));
    for (const passive of specDef.passives || (specDef.passive ? [specDef.passive] : [])) {
      assert.ok(html.includes(esc(passive.name)), 'passive rendered: ' + cls + ':' + spec);
    }
  }
}
const hostile = renderer({ slots(...args) {
  return B.abilityProgression.slots(...args).map(s => ({ ...s, name: '<unsafe-name>', description: '<unsafe-description>' }));
} });
const safe = hostile('warrior', sp, c, false, 1);
assert.ok(safe.includes('&lt;unsafe-name&gt;') && safe.includes('&lt;unsafe-description&gt;'));
assert.ok(!safe.includes('<unsafe-name>') && !safe.includes('<unsafe-description>'));
assert.throws(() => render('warrior', sp, c, false));
console.log('Shared skill UI passed: own-level boundaries, legacy profiles, caller coverage, real passive helper and escaping;', profiles, 'profiles');
