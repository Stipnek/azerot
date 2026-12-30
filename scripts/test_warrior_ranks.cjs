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
  const L = 30, st = B.createBattle({ encounter: '__wr', level: L, main: 'warrior', seed: 7, party: [{ cls: 'warrior', spec: 'fury', level: L, main: true, weapons: { main: { dmg: [40, 60], speed: 2.6, type: 'sword2h', hand: 'two', twoHand: true } } }] });
  st.test = true; st.series = []; st.hlog = []; st.rnd = () => 0.5; /* test mode: no miss */
  const h = st.heroes[0], e = st.enemies[0]; e.hp = e.maxHp = 1e9; e.effects = []; h.effects = [];
  const hit = (skill, extra) => B.creatureSchools.damage(st, h, e, 1, Object.assign({ weapon: true, skill, noCrit: true }, extra || {}));
  const blow = B.classicHit(st, h, {}), plainHit = hit('whirlwind'), k = plainHit / blow; /* Whirlwind: normalized weapon damage, no rank number */
  const real = B.classicHit(st, h, { real: true }); /* E4b: the weapon's own speed (2.6 s) for effect 17 */
  assert.ok(blow > 0 && k > 0 && real < blow, 'a 2.6 s two-hander hits less at its own speed than normalized 3.3 s');
  const r = s => B.resourceRank(s, L);
  near(hit('heroicstrike'), (real + num(r('heroicstrike').bonus)) * k, 'Heroic Strike: real speed');
  near(hit('slam'), (real + num(r('slam').bonus)) * k, 'Slam: real speed');
  near(hit('cleave'), (real + num(r('cleave').bonus)) * k, 'Cleave: real speed');
  near(hit('mortal'), (blow + num(r('mortal').bonus)) * k, 'Mortal Strike: normalized');
  near(hit('overpower', { noDodge: true }), (blow + num(r('overpower').bonus)) * k, 'Overpower: normalized');
  near(hit('revenge'), (num(r('revenge').hit.min) + num(r('revenge').hit.max)) / 2 * k, 'Revenge');
  near(hit('thunder'), num(r('thunder').hit.min) * k, 'Thunder Clap');
  near(hit('bloodthirst'), h.classic.ap * 0.45 * k, 'Bloodthirst');
  near(hit('execute', { extraRage: 20 }), (num(r('execute').base) + 20 * num(r('execute').perRage)) * k, 'Execute');
  const bleed = skill => B.creatureSchools.damage(st, h, e, 1 / 6, Object.assign({ type: 'phys', dot: true, pure: true }, skill ? { skill } : {}));
  const k2 = bleed() * 6 / blow; /* a bleed without a rank (Deep Wounds): the blow times its share, armor ignored */
  near(bleed('rend') * 6, num(r('rend').over) * k2, 'Rend: the rank over 6 ticks');
});

/* ---- E4b: the warrior's effects and durations as in Classic (docs/warrior-classic-spec.md §3-6) ---- */
const MISC = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/data/classic-warrior-spell-misc.json'), 'utf8')).spells;
const STATS = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/generated/classic-stats.json'), 'utf8'));
const ppl = (n, L) => n.from ? Math.ceil(n.base + n.perLevel * (Math.min(Math.max(L, n.from), n.to) - n.from)) : n.base;
const arena = (L, enemies, party, seed) => {
  B.ENCOUNTERS.__e4b = { name: 'e4b', place: 'e4b', type: party.length > 1 ? 'group' : 'solo', size: party.length, level: L, enemies };
  return B.createBattle({ encounter: '__e4b', level: L, seed: seed || 7, party });
};
const W = (spec, L, extra) => Object.assign({ cls: 'warrior', spec, level: L, main: true, weapons: { main: { dmg: [40, 60], speed: 2.6, type: 'sword2h', hand: 'two', twoHand: true } } }, extra || {});
/* the enemy acts next (largest time meter) */
const enemyTurn = (st, e) => { [...st.heroes, ...st.enemies].forEach(u => { u.tm = 0; }); e.tm = 1e9; e.cd = { smash: 99 }; return B.step(st); };
/* a round of 6 s: three turns of 2 s in a row, the events on one clock (short turns, owner 2026-12-25) */
const enemyRound = (st, e) => { const all = []; let base; for (let i = 0; i < B.ROUND_SEC / B.TURN_SEC; i++) { const ev = enemyTurn(st, e), at = ev.find(x => x.t === 'turn').at; if (base === undefined) base = at; ev.forEach(x => { x.at += base + i * B.TURN_SEC - at; }); all.push(...ev); } return all; }; /* plain swings: the brute's Smash held on cooldown */

ok('weapon speed of each blow from the client effect: 17 real speed, 121 normalized (spec §4)', () => {
  for (const [skill, d] of Object.entries(RANKS)) for (const r of d.ranks) {
    const eff = MISC[r.spell].effects.map(e => e[0]);
    const want = eff.includes(121) ? 'normalized' : eff.includes(17) ? 'real' : undefined;
    assert.equal(r.weapon, want, skill + ' rank ' + r.rank);
  }
  assert.deepEqual(['heroicstrike', 'cleave', 'slam', 'mortal', 'overpower', 'whirlwind'].map(x => RANKS[x].ranks[0].weapon), ['real', 'real', 'real', 'normalized', 'normalized', 'normalized']);
});

ok('Battle Shout: the rank\'s melee attack power by level (Classic 15→20, 35→40, 55→60, 85→94, 130→139, 185→193)', () => {
  const at = L => B.battleShoutAp({ level: L, wt: null });
  assert.deepEqual([1, 11, 12, 21, 22, 31, 32, 41, 42, 51, 52, 60].map(at), [15, 20, 35, 40, 55, 60, 85, 94, 130, 139, 185, 193]);
  const st = arena(20, ['riverpawRunt'], [W('fury', 20), { cls: 'priest', spec: 'holy', level: 20 }]);
  st.heroes.forEach(x => { const f = x.effects.filter(e => e.kind === 'bshout'); assert.equal(f.length, 1); assert.equal(f[0].ap, ppl(RANKS.battleshout.ranks[1].ap, 20)); assert.equal(f[0].ap, 39, '35 at 12 + 0.5 a level'); assert.equal(f[0].sec, RANKS.battleshout.ranks[1].secs); });
  assert.equal(st.heroes[0].rage, 0, 'shouted for no rage');
});

ok('Demoralizing Shout: enemy damage −min(X, its attack power) × seconds of the turn / 14, the strongest shout only', () => {
  const L = 30, st = arena(L, ['riverpawRunt', 'riverpawRunt'], [W('fury', L)]);
  st.test = true; st.series = []; st.hlog = []; st.rnd = () => 0.5;
  const h = st.heroes[0], e = st.enemies[0]; h.hp = h.maxHp = 1e9; h.effects = []; h.parryBase = 0; h.dodgeBase = 0;
  assert.ok(e.meleeAP > 0 && e.atk > 0, 'the creature carries its attack power');
  const hitH = () => B.creatureSchools.damage(st, e, h, 1, {});
  const plainD = hitH(), x = ppl(B.resourceRank('demoshout', L).ap, L);
  e.effects.push({ kind: 'demo', ap: x, sec: 30 });
  const cut = Math.min(x, e.meleeAP) * B.TURN_SEC / 14;
  near(B.demoShare(e), 1 - cut / e.atk, 'share'); near(hitH(), plainD * (1 - cut / e.atk), 'damage');
  e.effects[0].ap = 1e6; near(B.demoShare(e), 1 - e.meleeAP * B.TURN_SEC / 14 / e.atk, 'not below the creature\'s attack power');
  /* the AI's shout: the rank, 30 s; a weaker shout does not replace it */
  let seen = null;
  for (let s = 0; s < 10 && !seen; s++) {
    const b = arena(L, ['riverpawRunt', 'riverpawRunt', 'riverpawRunt'], [W('fury', L)], s * 7919 + 13); b.enemies.forEach(u => { u.maxHp *= 30; u.hp = u.maxHp; });
    for (let g = 0; g < 400 && !b.over && !seen; g++) { B.step(b); const f = b.enemies.map(u => u.effects.find(q => q.kind === 'demo')).find(Boolean); if (f) seen = f; }
  }
  assert.ok(seen, 'the warrior shouts'); assert.equal(seen.ap, x); assert.ok(seen.sec > 24 && seen.sec <= 30, String(seen.sec));
});

ok('durations on the fight clock: a stun takes its seconds from the enemy\'s round', () => {
  const L = 30, st = arena(L, ['riverpawRunt'], [W('fury', L)]);
  st.test = true; st.series = []; st.hlog = []; st.rnd = () => 0.5;
  const h = st.heroes[0], e = st.enemies[0]; h.hp = h.maxHp = 1e9; h.effects = []; h.parryBase = 0; h.dodgeBase = 0; e.hp = e.maxHp = 1e9;
  const dealt = ev => ev.filter(x => x.t === 'dmg' && x.src === e.id).reduce((a, x) => a + x.amt, 0);
  /* A Classic enemy (165) swings blow by blow on its attack time: the stun takes the first seconds of its turn, the swings start after it. */
  const first = ev => { const t0 = ev.find(x => x.t === 'turn').at, d = ev.find(x => x.t === 'dmg' && x.src === e.id); return d ? d.at - t0 : null; };
  const swings = from => Math.ceil((6 - from) / e.attackTime - 1e-9), one = ev => dealt(ev) / ev.filter(x => x.t === 'dmg' && x.src === e.id).length;
  assert.ok(e.foe, 'riverpawRunt is a Classic enemy of Elwynn');
  const ev0 = enemyRound(st, e), full = dealt(ev0), blow = one(ev0);
  near(full, blow * swings(0), 'a whole round: 6 s / attack time swings');
  e.effects.push({ kind: 'stun', sec: 1, src: h.id, name: 'Рывок' });
  const ev1 = enemyRound(st, e);
  near(first(ev1), 1, 'Charge stun 1 s: the first swing at second 1'); near(dealt(ev1), blow * swings(1), 'the swings of the 5 s left');
  assert.ok(!e.effects.some(f => f.kind === 'stun'), 'gone after the turn');
  e.effects.push({ kind: 'stun', sec: 8, fear: true, src: h.id, name: 'Устрашающий крик' });
  assert.equal(dealt(enemyRound(st, e)), 0, 'fear 8 s: the whole first round');
  const ev2 = enemyRound(st, e);
  near(first(ev2), 2, 'and 2 s of the next: the first swing at second 2'); near(dealt(ev2), blow * swings(2), 'the swings of the 4 s left');
  assert.equal(B.effTimeText({ kind: 'stun', sec: 7.2 }), '8\u00a0с'); assert.equal(B.effTimeText({ kind: 'stun', turns: 2 }), '12\u00a0с', 'an effect counted in rounds of 6 s');
  e.effects.push({ kind: 'stun', turns: 2, src: 'h9', name: 'old' });
  assert.equal(dealt(enemyRound(st, e)), 0, 'a stun in turns still skips the turn');
});

ok('diminishing returns of stuns against creatures: full, 50%, 25%, immune; reset 15 s after the last ends', () => {
  const u = {};
  assert.deepEqual([5, 5, 5, 5].map(x => B.stunSecs(u, x, 'control')), [5, 2.5, 1.25, 0]);
  assert.equal(B.stunSecs(u, 1, 'trigger'), 1, 'another group counts apart');
  const v = {}; B.stunSecs(v, 3, 'control'); v.dr.control.sec = 0; assert.equal(B.stunSecs(v, 3, 'control'), 3, 'reset');
});

ok('Bloodthirst heals the rank on each of 5 melee hits; white swings of a turn count one by one', () => {
  const L = 50, st = arena(L, ['riverpawRunt'], [W('fury', L)]);
  st.test = true; st.series = []; st.hlog = []; st.rnd = () => 0.5;
  const h = st.heroes[0], e = st.enemies[0]; e.hp = e.maxHp = 1e9; h.effects = [];
  const amt = num(B.resourceRank('bloodthirst', L).heals.amount); assert.equal(amt, 13, 'rank 2 at 48');
  h.effects.push({ kind: 'btheal', charges: 5, amt, sec: 8 }); h.hp = h.maxHp - 500;
  B.creatureSchools.damage(st, h, e, 1, { auto: true, type: 'phys', secs: 6 });
  const swings = Math.round(6 / 2.6); assert.equal(h.hp, h.maxHp - 500 + amt * swings); assert.equal(h.effects[0].charges, 5 - swings);
});

ok('Retaliation answers each melee swing of the enemy\'s turn with a weapon blow, at most 30', () => {
  const L = 30, st = arena(L, ['riverpawRunt'], [W('arms', L)]);
  st.test = true; st.series = []; st.hlog = []; st.rnd = () => 0.5;
  const h = st.heroes[0], e = st.enemies[0]; h.hp = h.maxHp = 1e9; h.parryBase = 0; h.dodgeBase = 0; e.hp = e.maxHp = 1e9; h.effects = [{ kind: 'retaliation', charges: 30, sec: 15, name: 'Возмездие' }];
  const before = st.events.length; B.creatureSchools.damage(st, e, h, 1, {});
  const back = st.events.slice(before).filter(x => x.t === 'dmg' && x.src === h.id && x.tgt === e.id).length, n = Math.max(1, Math.round(B.TURN_SEC / e.attackTime));
  assert.equal(back, n); assert.equal(h.effects[0].charges, 30 - n);
});

ok('Death Wish lowers the warrior\'s armor by 20% instead of +5% damage taken', () => {
  const L = 30, st = arena(L, ['riverpawRunt'], [W('fury', L)]);
  st.test = true; st.series = []; st.hlog = []; st.rnd = () => 0.5;
  const h = st.heroes[0], e = st.enemies[0]; h.hp = h.maxHp = 1e9; h.effects = []; h.parryBase = 0; h.dodgeBase = 0; h.armorValue = 1500; h.armor = 0;
  const a = B.creatureSchools.damage(st, e, h, 1, {}); h.effects.push({ kind: 'deathwish', sec: 30 }); const b = B.creatureSchools.damage(st, e, h, 1, {});
  const red = arm => arm / (arm + 400 + 85 * e.level); /* Classic armor formula below level 60 */
  near(b, a / (1 - red(1500)) * (1 - red(1200)), 'armor 1500 → 1200');
});

ok('the AI applies the Classic effects and durations (spec §3)', () => {
  B.setTestCap(60);
  const seen = {};
  const look = st => [...st.heroes, ...st.enemies].forEach(u => u.effects.forEach(f => { if (f.sec !== undefined && (!seen[f.kind] || f.sec > seen[f.kind].sec)) seen[f.kind] = JSON.parse(JSON.stringify(f)); }));
  try {
    const kit = { arms: { proto: 'arms', integratedArms: true, talents: B.armsIntegrated.line(50) }, fury: { talents: B.specTalents.rules('warrior', 'fury').line(50) }, prot: { talents: B.specTalents.rules('warrior', 'prot').line(50), statBonuses: { shield: 1, block: 20 } } }; /* the tank wears a shield: Shield Block, Shield Slam */
    for (const spec of ['arms', 'fury', 'prot']) for (let s = 0; s < 6; s++) {
      const st = arena(50, s < 3 ? ['riverpawRunt', 'riverpawRunt', 'riverpawRunt'] : ['riverpawRunt'], [W(spec, 50, kit[spec])].concat(spec === 'prot' ? [{ cls: 'priest', spec: 'holy', level: 50 }] : []), s * 7919 + 13); if (spec === 'prot' && (s === 2 || s === 5)) Object.defineProperty(st.heroes[0], 'rage', { get: () => 60, set: () => {} }); /* the tank sunders in a group, with rage over Shield Slam; against three it shouts (Demoralizing Shout) */
      st.enemies.forEach(u => { u.maxHp *= 40; u.hp = u.maxHp; }); const w = st.heroes[0]; w.maxHp *= 50; w.hp = Math.round(w.maxHp * (s < 3 ? 0.35 : 1)); /* hurt: Shield Wall, Retaliation (Bloodrage needs 40%+); long fight: every effect; blows taken give rage */
      if (spec === 'fury' && s >= 3) w.rage = 100; /* Death Wish needs 10 + Bloodthirst 30 rage: with blows taken one by one (Classic enemies, 165) the fury warrior spends on Revenge and rarely pools 40 */
      for (let g = 0; g < 3600 / B.TURN_SEC && !st.over; g++) { B.step(st); look(st); }
    }
  } finally { B.setTestCap(0); }
  const secs = s => B.rankSecs(s, 50);
  assert.equal(seen.healred && seen.healred.amt, 0.5, 'Mortal Strike −50% healing'); assert.equal(seen.healred.sec, 10);
  /* a buff the warrior puts on itself counts from its moment in the turn: Classic seconds + the turn clock then, minus the turn's 2 s at its end */
  const self = (f, x) => f && f.sec > x - 2 * B.TURN_SEC && f.sec <= x + 1.5; /* seen after the step: the turn's end took its 2 s back; the seconds count from the end of the 1.5 s global cooldown, which may run past the turn */
  if (process.env.E4B_DEBUG) console.log(seen);
  assert.ok(seen.btheal && seen.btheal.charges <= 5 && seen.btheal.amt === 13 && self(seen.btheal, 8), 'Bloodthirst');
  assert.ok(self(seen.deathwish, 30), 'Death Wish 30 s');
  assert.ok(seen.sunder && seen.sunder.sec === secs('sunder'), 'Sunder 30 s');
  assert.ok(seen.dot && seen.dot.sec === secs('rend') && seen.dot.dur === secs('rend'), 'Rend: the rank\'s seconds');
  assert.ok(seen.atkslow && seen.atkslow.sec === secs('thunder') && seen.atkslow.amt === 0.1, 'Thunder Clap −10% attack speed for the rank\'s seconds');
  assert.ok(seen.wall && seen.wall.mult === 0.25 && self(seen.wall, 10 + 5), 'Shield Wall −75%, 10 s + 5 s of Improved Shield Wall 2/2');
  assert.ok(seen.ragegen && seen.ragegen.per === 1 && self(seen.ragegen, 10), 'Bloodrage +1 rage a second for 10 s');
  assert.ok(seen.retaliation && seen.retaliation.charges <= 30 && self(seen.retaliation, 15), 'Retaliation 15 s');
  assert.ok(seen.demo, 'Demoralizing Shout');
  assert.ok(seen.disarm && seen.disarm.sec >= 10 && seen.disarm.sec <= 13, 'Disarm 10 s, Improved Disarm up to +3 s');
  assert.ok(seen.sblock && seen.sblock.charges <= 2 && self(seen.sblock, 5 + 2), 'Shield Block 5 s, Improved Shield Block 3/3: +1 attack and +2 s');
});

ok('Bloodrage costs 20% of the base health (no stamina), Hamstring and Piercing Howl slow no attacks', () => {
  const base = STATS.classLevel.warrior[29][0];
  const st = arena(30, ['riverpawRunt'], [W('arms', 30)]); const h = st.heroes[0]; h.rage = 0; h.cd = {};
  const e = st.enemies[0]; e.hp = e.maxHp = 1e9; e.atk = 0;
  let cost = null;
  for (let g = 0; g < 200 && cost === null; g++) { const hp0 = h.hp; const ev = B.step(st); if (ev.some(x => x.t === 'skill' && x.skill === 'bloodrage' && x.src === h.id)) cost = hp0 - h.hp; }
  assert.equal(cost, Math.round(base * 0.2));
  const src = fs.readFileSync(path.join(ROOT, 'src/scripts/script-05/220-warrior-classic.js'), 'utf8');
  assert.ok(!/kind: 'slow', amt: 0\.2/.test(src), 'no attack slow from Hamstring or Piercing Howl');
});

const SHIELDS = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/data/classic-shield-block.json'), 'utf8')).shields;
ok('shield block value (spec §5): items carry the Classic block; hero value = block + Str / 20 − 1; companions\' shields too', () => {
  assert.equal(B.classic.shieldBlockValue(10, 100), 14); assert.equal(B.classic.shieldBlockValue(0, 10), 0); assert.equal(B.classic.shieldBlockValue(1, 19), 0); assert.equal(B.classic.shieldBlockValue(1, 40), 2);
  const QD = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/generated/quest-data.json'), 'utf8')), SO = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/generated/start-outfits.json'), 'utf8'));
  const shields = Object.values(QD.items).filter(i => i.shield).concat(Object.values(SO).flatMap(r => Object.values(r).flat()).filter(i => i.shield));
  assert.ok(shields.length >= 8, 'quest and starting shields');
  for (const i of shields) assert.equal(i.block, SHIELDS[i.id].block, i.name + ' block from item_template');
  const o = B.companionOutfit('warrior', 'prot', 20, 1);
  assert.equal(o.bonuses.shield, 1); assert.equal(o.bonuses.block, B.CLASSIC_OUTFITS.shield[1][19][6]); assert.ok(o.bonuses.block > 0);
  assert.ok(!B.companionOutfit('warrior', 'arms', 20, 1).bonuses.shield, 'Arms wears a two-hander');
  const st = arena(30, ['riverpawRunt'], [W('prot', 30, { statBonuses: { shield: 1, block: 14, strength: 40 } })]), h = st.heroes[0];
  assert.equal(h.classic.blockValue, B.classic.shieldBlockValue(14, h.classic.stats.str));
});

ok('a block takes the block value off the hit (all of it when the value is larger); no shield — no block', () => {
  const L = 30, st = arena(L, ['riverpawRunt'], [W('prot', L, { statBonuses: { shield: 1, block: 14 } }), W('prot', L, { main: false })]);
  st.test = true; st.series = []; st.hlog = []; st.rnd = () => 0.5; /* 0.5: no plain block (5%), a block under Shield Block (+75%) */
  const [h, bare] = st.heroes, e = st.enemies[0]; e.atk *= 10;
  for (const u of st.heroes) { u.hp = u.maxHp = 1e9; u.parryBase = 0; u.dodgeBase = 0; u.effects = []; }
  const a = B.creatureSchools.damage(st, e, h, 1, {});
  h.effects = [{ kind: 'sblock', charges: 1, sec: 5 }];
  const b = B.creatureSchools.damage(st, e, h, 1, {});
  near(b, a - h.classic.blockValue, 'block value ' + h.classic.blockValue); assert.equal(h.effects.length, 0, 'the charge is spent');
  h.effects = [{ kind: 'sblock', charges: 1, sec: 5 }]; h.classic.blockValue = 1e6;
  const n0 = st.events.length, c = B.creatureSchools.damage(st, e, h, 1, {}), ev = st.events.slice(n0).find(x => x.t === 'dmg');
  assert.equal(c, 0); assert.ok(ev.blocked > 0 && ev.amt === 0, 'a full block: no damage, shown as a block');
  bare.effects = [{ kind: 'sblock', charges: 1, sec: 5 }];
  assert.equal(B.creatureSchools.damage(st, e, bare, 1, {}), a, 'no shield: no block'); assert.ok(!B.hasShield(bare));
});

ok('Shield Slam adds the block value; without a shield the AI uses no shield ability', () => {
  const L = 50, kit = { talents: B.specTalents.rules('warrior', 'prot').line(50) };
  const st = arena(L, ['riverpawRunt'], [W('prot', L, Object.assign({ statBonuses: { shield: 1, block: 30 } }, kit))]);
  st.test = true; st.series = []; st.hlog = []; st.rnd = () => 0.999;
  const h = st.heroes[0], e = st.enemies[0]; e.hp = e.maxHp = 1e9;
  const r = B.resourceRank('shieldslam', L), hit = num(r.hit.min) + 0.999 * (num(r.hit.max) - num(r.hit.min));
  const withV = B.creatureSchools.damage(st, h, e, 1, { weapon: true, skill: 'shieldslam' }); const bv = h.classic.blockValue; h.classic.blockValue = 0;
  const without = B.creatureSchools.damage(st, h, e, 1, { weapon: true, skill: 'shieldslam' });
  near(withV, without * (hit + bv) / hit, 'Shield Slam ' + hit.toFixed(1) + ' + ' + bv);
  for (const shield of [true, false]) {
    const f = arena(L, ['riverpawRunt', 'riverpawRunt'], [W('prot', L, Object.assign(shield ? { statBonuses: { shield: 1, block: 30 } } : {}, kit)), { cls: 'priest', spec: 'holy', level: L }], 11);
    f.enemies.forEach(u => { u.maxHp *= 40; u.hp = u.maxHp; }); f.heroes[0].maxHp *= 50; f.heroes[0].hp = f.heroes[0].maxHp;
    const used = new Set(); for (let g = 0; g < 1200 && !f.over; g++) B.step(f).forEach(x => { if (x.t === 'skill' && x.src === f.heroes[0].id) used.add(x.skill); });
    if (shield) assert.ok(used.has('shieldslam'), 'Shield Slam with a shield'); /* Shield Block: the AI scan above */
    else for (const s of ['shieldblock', 'shieldslam', 'shieldbash']) assert.ok(!used.has(s), s + ' without a shield');
  }
});

ok('Sweeping Strikes as in Classic (12292): 30 rage, 30 s cooldown, the next 5 melee attacks, 20 s on the fight clock; no dead warrior AI', () => {
  const S = B.armsProto.CONFIG.sweeping, tal = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/data/classic-warrior-talents.json'), 'utf8'));
  const text = JSON.stringify(tal).match(/Sweeping Strikes Talent (\d+) Rage Instant cast (\d+) sec cooldown[^"]*next (\d+) melee attacks/);
  assert.ok(text, 'Sweeping Strikes tooltip');
  assert.deepEqual([S.rage, S.cd * B.ROUND_SEC, S.charges, S.secs], [+text[1], +text[2], +text[3], MISC['12292'].durationMs / 1000]);
  const st = arena(40, ['riverpawRunt', 'riverpawRunt'], [W('arms', 40)]), h = st.heroes[0];
  h.sweepCharges = 5; h.sweepSec = S.secs;
  for (let i = 0; i < S.secs / B.TURN_SEC - 1; i++) { B.effectsEnd(st, h); assert.equal(h.sweepCharges, 5, 'still on after ' + B.TURN_SEC * (i + 1) + ' s'); }
  B.effectsEnd(st, h); assert.equal(h.sweepCharges, 0, 'gone after 20 s');
  const ai = fs.readFileSync(path.join(ROOT, 'src/scripts/script-05/150-hero-ai.js'), 'utf8'), w = fs.readFileSync(path.join(ROOT, 'src/scripts/script-05/220-warrior-classic.js'), 'utf8');
  assert.ok(!/case 'warrior_/.test(ai) && !/armsProtoAct/.test(w), 'every warrior goes through warriorTurn (spec §7)');
});

ok('Improved Cleave raises only the bonus of Cleave, 40/80/120% (12329/12950/20496), not the weapon blow', () => {
  const L = 60, st = arena(L, ['riverpawRunt', 'riverpawRunt'], [W('fury', L, { talents: {} })]); st.test = true; st.series = []; st.hlog = []; st.rnd = () => 0.999;
  const h = st.heroes[0], e = st.enemies[0]; e.hp = e.maxHp = 1e9;
  const hit = r => { h.wt = Object.assign({}, h.wt, { impcleave: r }); return B.creatureSchools.damage(st, h, e, 1, { weapon: true, skill: 'cleave' }); };
  const d0 = hit(0), d1 = hit(1), d3 = hit(3), bonus = num(B.resourceRank('cleave', L).bonus);
  assert.equal(bonus, 50);
  assert.ok(Math.abs((d3 - d0) - 3 * (d1 - d0)) <= 3, 'linear in ranks: ' + [d0, d1, d3]);
  assert.ok(d1 > d0 && d3 / d0 < 1.3, 'only the bonus grows (the old rule gave the whole blow +30%): ' + d3 / d0);
});

console.log(`warrior ranks: ${n} groups passed`);
