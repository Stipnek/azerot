'use strict';
// Owner 2026-12-05: Classic 1.12 creature types and magic schools with resistances (src/scripts/script-05/205-creature-schools.js).
const assert = require('node:assert/strict'), B = require('./lib_engine_load.cjs')(), C = B.creatureSchools;
// Every enemy has a Classic creature type.
for (const [k, e] of Object.entries(B.ENEMIES)) assert.ok(C.TYPES[e.creature], k + ' has a creature type');
assert.equal(B.ENEMIES.v56_skw.creature, 'undead'); assert.equal(B.ENEMIES.wolf.creature, 'beast'); assert.equal(B.ENEMIES.harvester.creature, 'mechanical'); assert.equal(B.ENEMIES.whelp.creature, 'dragonkin');
// Spell schools of hero skills (Classic): Moonfire is arcane, Holy Fire is holy, Shadow Bolt is shadow.
assert.equal(C.SKILL_SCHOOL.moonfire, 'arcane'); assert.equal(C.SKILL_SCHOOL.holyfire, 'holy'); assert.equal(C.SKILL_SCHOOL.shadowbolt, 'shadow'); assert.equal(C.SKILL_SCHOOL.fireball, 'fire');
for (const s of Object.values(C.SKILL_SCHOOL)) assert.ok(C.SCHOOLS[s]);
B.ENCOUNTERS.__cs = { name: 'cs', place: 'cs', type: 'solo', size: 1, level: 10, enemies: ['kobold'] };
function battle(cls, spec, enemies, seed) { B.ENCOUNTERS.__cs.enemies = enemies; return B.createBattle({ encounter: '__cs', level: 10, main: cls, seed: seed || 7, party: [{ cls, spec, level: 10, main: true, race: 'human' }] }); }
// Units carry the type; an enemy's spell school comes from its data, a hero's from the skill or spec.
{ const st = battle('mage', 'fire', ['murlocShaman']), e = st.enemies[0], h = st.heroes[0];
  assert.equal(e.creature, 'humanoid'); assert.equal(C.schoolOf(e, {}), 'nature');
  assert.equal(C.schoolOf(h, { skill: 'frostbolt' }), 'frost'); assert.equal(C.schoolOf(h, {}), 'fire');
  assert.equal(C.schoolOf(h, { dot: true, fx: 'Слово Тьмы: Боль' }), 'shadow'); }
// Resistance: a school resistance lowers the hit, 1 means immune (0 damage, an immune event).
{ const hit = (res) => { const st = battle('mage', 'fire', ['kobold'], 11), h = st.heroes[0], e = st.enemies[0]; e.hp = e.maxHp = 1e7; e.resist = res;
    let sum = 0; for (let i = 0; i < 200; i++) sum += C.damage(st, h, e, 1, { type: 'magic', skill: 'fireball', noCrit: true }); return { sum, st }; };
  const base = hit(null).sum, half = hit({ fire: 0.5 }).sum, other = hit({ frost: 0.5 }).sum, imm = hit({ fire: 1 });
  assert.ok(half < base * 0.75 && half > base * 0.3, 'fire resistance lowers fire damage ' + half + ' vs ' + base);
  assert.ok(Math.abs(other - base) / base < 0.05, 'frost resistance does not lower fire damage');
  assert.equal(imm.sum, 0); assert.ok(imm.st.log.some(l => /невосприимчивость/.test(l.text || l)), 'immune is logged'); }
// Bleeds do not stick to mechanicals (Classic): the warrior does not waste Rend on the Harvest Watcher.
{ assert.equal(C.bleedImmune({ side: 'enemy', key: 'harvester' }), true); assert.equal(C.bleedImmune({ side: 'enemy', key: 'wolf' }), false);
  const st = battle('warrior', 'prot', ['harvester'], 5); let g = 0, rendOnMech = false;
  while (!st.over && g++ < 4000) { B.step(st); if (st.enemies.some(e => e.effects.some(f => f.bleed))) rendOnMech = true; }
  assert.equal(rendOnMech, false, 'no bleed on a mechanical'); }
console.log('creature types and magic schools: ok');
