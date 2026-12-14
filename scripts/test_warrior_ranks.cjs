'use strict';
// STAT-01 Э4: the warrior's rage abilities on Classic 1.12 trainer ranks (scripts/build_classic_data.py: MaNGOS Zero npc_trainer,
// the teaching spells of scripts/data/classic-trainer-teach.json, Wowhead Classic tooltips of scripts/data/classic-resource-tooltips.json).
// The hero uses the highest rank of its level; a rank's number replaces the old game multiplier (rankHit, script-05 120).
// Expected values are computed here from the rank data and the tooltips, not read back from the engine.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const B = require('./lib_engine_load.cjs')();
const ROOT = path.join(__dirname, '..');
const RANKS = B.CLASSIC_RESOURCE_RANKS, RAGE = B.RAGE_COST;
const TIPS = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/data/classic-resource-tooltips.json'), 'utf8')).spells;
const COOLDOWNS = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/generated/classic-cooldowns.json'), 'utf8'));
const TEACH = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/data/classic-trainer-teach.json'), 'utf8')).teach;
let n = 0; const ok = (name, f) => { f(); n++; console.log('ok', name); };
const near = (a, b, msg) => assert.ok(Math.abs(a - b) <= 1 + 0.01 * b, msg + ': ' + a + ' vs ' + b); /* the battle rounds damage to whole points */
const j = x => JSON.parse(JSON.stringify(x)); /* vm objects have a foreign prototype */
const num = x => x.base; /* warrior numbers are constants (no points per level) */
const plain = t => t.replace(/\[\s*S03 - [^\]]*\]/g, '').replace(/<!--[^>]*-->/g, '');

ok('rank data: chains in level order, rank 1 is the ability of the cooldown table, higher ranks are taught by the trainer', () => {
  const taught = new Set(Object.values(TEACH));
  for (const [skill, d] of Object.entries(RANKS)) {
    assert.ok(B.SKILLS[skill] || skill === 'battleshout', skill + ' is a game skill'); /* Battle Shout: a permanent warrior ability (220 WARRIOR_PERMANENT), not a book skill */
    assert.equal(d.ranks[0].spell, COOLDOWNS[skill].spell, skill + ' rank 1');
    d.ranks.forEach((r, i) => {
      assert.equal(r.rank, i + 1, skill + ' rank numbers');
      if (i) { assert.ok(r.level > d.ranks[i - 1].level, skill + ' levels rise'); assert.ok(taught.has(r.spell), skill + ' rank ' + r.rank + ' is taught'); }
      assert.equal(TIPS[r.spell].name, d.name, skill + ' rank ' + r.rank + ' is the same spell');
    });
  }
  /* Known Classic values (Wowhead Classic): Heroic Strike +11…+138 at 1…56, Execute 600 + 15 per rage at 56, Sunder 90…450 */
  assert.deepEqual(j(RANKS.heroicstrike.ranks.map(r => [r.level, num(r.bonus)])), [[1, 11], [8, 21], [16, 32], [24, 44], [32, 58], [40, 80], [48, 111], [56, 138]]);
  assert.deepEqual(j(RANKS.execute.ranks.map(r => [r.level, num(r.base), num(r.perRage)])), [[24, 125, 3], [32, 200, 6], [40, 325, 9], [48, 450, 12], [56, 600, 15]]);
  assert.deepEqual(j(RANKS.sunder.ranks.map(r => [r.level, num(r.armor)])), [[10, 90], [22, 180], [34, 270], [46, 360], [58, 450]]);
  assert.deepEqual(j(RANKS.charge.ranks.map(r => num(r.gain))), [9, 12, 15]);
  /* E4b data: shouts in attack power (ppl: base at the rank's level, +perLevel up to its top), durations from the client tables */
  assert.deepEqual(j(RANKS.battleshout.ranks.map(r => [r.level, r.ap.base, r.ap.perLevel, r.ap.to, r.secs])), [[1, 15, 0.5, 11, 120], [12, 35, 0.5, 21, 120], [22, 55, 0.5, 31, 120], [32, 85, 1, 41, 120], [42, 130, 1, 51, 120], [52, 185, 1, 61, 120]]);
  assert.deepEqual(j(RANKS.demoshout.ranks.map(r => [r.level, r.ap.base, r.secs])), [[14, 35, 30], [24, 55, 30], [34, 70, 30], [44, 105, 30], [54, 140, 30]]);
  assert.deepEqual(j(RANKS.rend.ranks.map(r => r.secs)), [9, 12, 15, 18, 21, 21, 21]);
  assert.deepEqual(j(RANKS.thunder.ranks.map(r => r.secs)), [10, 14, 18, 22, 26, 30]);
  assert.deepEqual(j([RANKS.charge.ranks[0].secs, RANKS.taunt.ranks[0].secs, RANKS.mortal.ranks[0].secs, RANKS.wall.ranks[0].secs, RANKS.laststand.ranks[0].secs, RANKS.bloodrage.ranks[0].secs]), [1, 3, 10, 10, 20, 10]);
  assert.deepEqual(j(RANKS.bloodthirst.ranks.map(r => [r.heals.hits, r.heals.amount.base, r.secs])), [[5, 10, 8], [5, 13, 8], [5, 17, 8], [5, 20, 8]]);
});

ok('every rank number is the one its tooltip shows', () => {
  for (const [skill, d] of Object.entries(RANKS)) for (const r of d.ranks) {
    const t = plain(TIPS[r.spell].text), has = s => assert.ok(t.includes(s), skill + ' rank ' + r.rank + ': «' + s + '» in ' + t.slice(0, 200));
    if (r.bonus) has(' ' + num(r.bonus) + (/weapon damage plus/.test(t) ? '' : ' and'));
    if (r.hit) has(num(r.hit.min) === num(r.hit.max) ? num(r.hit.min) + ' damage' : num(r.hit.min) + ' to ' + num(r.hit.max));
    if (r.over) has(num(r.over) + ' damage over ' + r.dur + ' sec');
    if (r.base) has('causing ' + num(r.base) + ' damage and converting each extra point of rage into ' + num(r.perRage));
    if (r.apPct) has(num(r.apPct) + '% of your attack power');
    if (r.armor) has('reducing it by ' + num(r.armor));
    if (r.gain) has('generate ' + num(r.gain) + ' rage');
    if (r.rage) has(r.rage + ' Rage');
  }
});

ok('the engine pays the Classic rage of every rank', () => {
  for (const [skill, d] of Object.entries(RANKS)) if (Object.prototype.hasOwnProperty.call(RAGE, skill)) for (const r of d.ranks) assert.equal(RAGE[skill], r.rage, skill + ' rank ' + r.rank);
});

ok('highest rank of the level; the skill book and the level-up notice see the rank', () => {
  assert.equal(B.resourceRank('heroicstrike', 7).rank, 1); assert.equal(B.resourceRank('heroicstrike', 8).rank, 2); assert.equal(B.resourceRank('heroicstrike', 60).rank, 8);
  assert.equal(B.resourceRank('execute', 10).rank, 1, 'below the first rank level the first rank stands in');
  assert.equal(B.spellParts('warrior', 'rend', 20).rank, 3);
  assert.equal(B.sunderArmor(21), 90); assert.equal(B.sunderArmor(22), 180); assert.equal(B.sunderArmor(60), 450);
});

ok('in battle: weapon + N, N without the weapon, 45% of attack power, Execute N + M per extra rage, Rend the rank over its ticks', () => {
  B.ENCOUNTERS.__wr = { name: 'wr', place: 'wr', type: 'solo', size: 1, level: 30, enemies: ['riverpawRunt'] };
  const L = 30, st = B.createBattle({ encounter: '__wr', level: L, main: 'warrior', seed: 7, party: [{ cls: 'warrior', spec: 'fury', level: L, main: true, weapons: { main: { dmg: [40, 60], speed: 2.6, type: 'sword2h', hand: 'two' } } }] });
  st.test = true; st.series = []; st.rnd = () => 0.5; /* test mode: no miss */
  const h = st.heroes[0], e = st.enemies[0]; e.hp = e.maxHp = 1e9; e.effects = []; h.effects = [];
  const hit = (skill, extra) => B.creatureSchools.damage(st, h, e, 1, Object.assign({ weapon: true, skill, noCrit: true }, extra || {}));
  const blow = B.classicHit(st, h, {}), plainHit = hit('whirlwind'), k = plainHit / blow; /* Whirlwind: weapon damage, no rank number */
  assert.ok(blow > 0 && k > 0);
  const r = s => B.resourceRank(s, L);
  near(hit('heroicstrike'), (blow + num(r('heroicstrike').bonus)) * k, 'Heroic Strike');
  near(hit('slam'), (blow + num(r('slam').bonus)) * k, 'Slam');
  near(hit('revenge'), (num(r('revenge').hit.min) + num(r('revenge').hit.max)) / 2 * k, 'Revenge');
  near(hit('thunder'), num(r('thunder').hit.min) * k, 'Thunder Clap');
  near(hit('bloodthirst'), h.classic.ap * 0.45 * k, 'Bloodthirst');
  near(hit('execute', { extraRage: 20 }), (num(r('execute').base) + 20 * num(r('execute').perRage)) * k, 'Execute');
  const bleed = skill => B.creatureSchools.damage(st, h, e, 1 / 6, Object.assign({ type: 'phys', dot: true, pure: true }, skill ? { skill } : {}));
  const k2 = bleed() * 6 / blow; /* a bleed without a rank (Deep Wounds): the blow times its share, armor ignored */
  near(bleed('rend') * 6, num(r('rend').over) * k2, 'Rend: the rank over 6 ticks');
});

console.log(`warrior ranks: ${n} groups passed`);
