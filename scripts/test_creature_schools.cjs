'use strict';
// Owner 2026-12-05: Classic 1.12 creature types and magic schools with resistances (src/scripts/script-05/205-creature-schools.js).
const assert = require('node:assert/strict'), B = require('./lib_engine_load.cjs')(), C = B.creatureSchools;
// Every enemy has a Classic creature type.
for (const [k, e] of Object.entries(B.ENEMIES)) assert.ok(C.TYPES[e.creature], k + ' has a creature type');
assert.equal(B.ENEMIES.skeletalWarrior.creature, 'undead'); assert.equal(B.ENEMIES.timberWolf.creature, 'beast'); assert.equal(B.ENEMIES.harvester.creature, 'mechanical'); assert.equal(B.ENEMIES.whelp.creature, 'dragonkin');
// Spell schools of hero skills (Classic): Moonfire is arcane, Holy Fire is holy, Shadow Bolt is shadow.
assert.equal(C.SKILL_SCHOOL.moonfire, 'arcane'); assert.equal(C.SKILL_SCHOOL.holyfire, 'holy'); assert.equal(C.SKILL_SCHOOL.shadowbolt, 'shadow'); assert.equal(C.SKILL_SCHOOL.fireball, 'fire');
for (const s of Object.values(C.SKILL_SCHOOL)) assert.ok(C.SCHOOLS[s]);
B.ENCOUNTERS.__cs = { name: 'cs', place: 'cs', type: 'solo', size: 1, level: 10, enemies: ['koboldVermin'] };
function battle(cls, spec, enemies, seed) { B.ENCOUNTERS.__cs.enemies = enemies; return B.createBattle({ encounter: '__cs', level: 10, main: cls, seed: seed || 7, party: [{ cls, spec, level: 10, main: true, race: 'human' }] }); }
// Units carry the type; an enemy's spell school comes from its data, a hero's from the skill or spec.
{ const st = battle('mage', 'fire', ['murlocTidecaller']), e = st.enemies[0], h = st.heroes[0];
  assert.equal(e.creature, 'humanoid'); assert.equal(C.schoolOf(e, {}), 'nature');
  assert.equal(C.schoolOf(h, { skill: 'frostbolt' }), 'frost'); assert.equal(C.schoolOf(h, {}), 'fire');
  assert.equal(C.schoolOf(h, { dot: true, fx: 'Слово Тьмы: Боль' }), 'shadow'); }
// Resistance (Classic): a rating; average share = 0.75 * R / (5 * attacker level), capped at 75%; each hit resists 0/25/50/75%.
assert.equal(C.resistAvg(0, 10), 0); assert.equal(C.resistAvg(25, 10), 0.375); assert.equal(C.resistAvg(500, 10), 0.75);
{ const hit = (res, imm) => { const st = battle('mage', 'fire', ['koboldVermin'], 11), h = st.heroes[0], e = st.enemies[0]; e.hp = e.maxHp = 1e7; e.resist = res; e.immune = imm || null;
    let sum = 0, steps = new Set(); for (let i = 0; i < 400; i++) { sum += C.damage(st, h, e, 1, { type: 'magic', skill: 'fireball', noCrit: true }); }
    for (const x of st.events || []) if (x.resisted) steps.add(x.resisted); return { sum, st }; };
  const base = hit(null).sum, half = hit({ fire: 25 }).sum, other = hit({ frost: 25 }).sum, imm = hit(null, { fire: true });
  const ratio = half / base; assert.ok(ratio > 0.55 && ratio < 0.7, 'fire resistance 25 vs level 10 resists about 37.5%: ' + ratio);
  assert.ok(Math.abs(other - base) / base < 0.05, 'frost resistance does not lower fire damage');
  assert.equal(imm.sum, 0); assert.ok(imm.st.log.some(l => /невосприимчивость/.test(l.text || l)), 'immune is logged'); }
// Racial resistances (Classic 1.12): dwarf frost 10, night elf nature 10, gnome arcane 10, human none.
{ B.ENCOUNTERS.__cs.enemies = ['koboldVermin'];
  const race = r => B.createBattle({ encounter: '__cs', level: 10, main: 'warrior', seed: 3, party: [{ cls: 'warrior', spec: 'prot', level: 10, main: true, race: r }] }).heroes[0].resist; const J = x => JSON.stringify(x);
  assert.equal(JSON.stringify(race('dwarf')), '{"frost":10}'); assert.equal(JSON.stringify(race('nelf')), '{"nature":10}'); assert.equal(JSON.stringify(race('gnome')), '{"arcane":10}'); assert.ok(!race('human'));
  assert.equal(C.heroResist('dwarf').frost.value, 10); assert.equal(C.heroResist('human').fire.value, 0); }
// Bleeds do not stick to mechanicals (Classic): the warrior does not waste Rend on the Harvest Watcher.
{ assert.equal(C.bleedImmune({ side: 'enemy', key: 'harvester' }), true); assert.equal(C.bleedImmune({ side: 'enemy', key: 'timberWolf' }), false);
  const st = battle('warrior', 'prot', ['harvester'], 5); let g = 0, rendOnMech = false;
  while (!st.over && g++ < 4000) { B.step(st); if (st.enemies.some(e => e.effects.some(f => f.bleed))) rendOnMech = true; }
  assert.equal(rendOnMech, false, 'no bleed on a mechanical'); }
{ /* owner 2026-12-24: every enemy with a Classic creature has its Classic type (CreatureType of MaNGOS Zero) */
  const classic = require('../src/generated/classic-creatures.json').creatures, E = require('./lib_engine_load.cjs')().ENEMIES;
  assert.deepEqual(Object.keys(E).filter(k => classic[k] && E[k].creature !== classic[k].type).map(k => k + ': ' + E[k].creature + ', Classic ' + classic[k].type), []);
}
console.log('creature types and magic schools: ok');
