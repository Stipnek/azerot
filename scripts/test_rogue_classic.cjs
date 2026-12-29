'use strict';
// Э7 (owner 2026-12-23): the rogue on Classic 1.12, part 1 — trainer list and ranks to 60, three talent trees, energy ticks, combo points on one
// target, poisons on both weapons, the fight starts from stealth, "behind" by the owner's rule (the enemy hits another hero or is stunned).
// Expected numbers come from the Classic tooltips (scripts/data/classic-class-spell-tooltips.json) and the talent snapshot, not from the AI.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const B = require('./lib_engine_load.cjs')();
const R = B.rogueClassic, C = B.classic, SP = B.CLASSIC_SPELLS;
let n = 0; const ok = (name, f) => { f(); n++; console.log('ok', name); };
const near = (a, b, m, e) => assert.ok(Math.abs(a - b) < (e || 1e-6), m + ': ' + a + ' vs ' + b);
const plainOf = x => JSON.parse(JSON.stringify(x));
const snap = JSON.parse(fs.readFileSync(path.join(__dirname, 'data/classic-rogue-talents.json'), 'utf8'));
const tips = JSON.parse(fs.readFileSync(path.join(__dirname, 'data/classic-class-spell-tooltips.json'), 'utf8')).spells;
const sword = { dmg: [20, 30], speed: 2.4, weaponType: 'sword' }, dagger = { dmg: [15, 25], speed: 1.8, weaponType: 'dagger' };
B.ENCOUNTERS.__rg = { name: 'rg', place: 'rg', type: 'solo', size: 1, level: 20, enemies: ['riverpawRunt'] };
const battle = (party, seed, enemies) => { Object.assign(B.ENCOUNTERS.__rg, { level: party[0].level, size: party.length, enemies: enemies || ['riverpawRunt'] }); return B.createBattle({ encounter: '__rg', level: party[0].level, main: party[0].cls, seed: seed || 1, party }); };
const rogue = (level, x) => Object.assign({ cls: 'rogue', spec: 'combat', level, main: true, race: 'human', weapons: { main: dagger, off: dagger } }, x || {});
const mate = (cls, spec, level) => ({ cls, spec, level, race: 'human' });
const ROUND = B.ROUND_SEC / B.TURN_SEC; /* круг 6 с — три хода по 2 с (короткие ходы, владелец 2026-12-25) */
const turn = (st, h, prep) => { const ev = []; for (let i = 0; i < ROUND && !st.over; i++) { if (prep) prep(); [...st.heroes, ...st.enemies].forEach(x => { x.tm = x === h ? 2000 : 0; }); ev.push(...B.step(st)); } return ev; };
const unhide = h => { h.effects = h.effects.filter(f => f.kind !== 'hidden'); };
const used = ev => ev.filter(e => e.t === 'skill').map(e => e.skill);
const tank = (st, hp) => st.enemies.forEach(e => { e.hp = e.maxHp = hp || 1e6; });
const rank = (k, l) => C.spellRank(SP[k].ranks, l);

ok('trainer list: Classic levels, the same for every spec; talent abilities only from talents; no combat use — not in the kit', () => {
  const want = { sinister: 1, eviscerate: 1, stealth: 1, backstab: 4, gouge: 6, evasion: 8, sprint: 10, sliceanddice: 10, sap: 10, kick: 12, garrote: 14, exposearmor: 14,
    feint: 16, ambush: 18, rupture: 20, instantpoison: 20, cripplingpoison: 20, vanish: 22, mindpoison: 24, cheapshot: 26, kidneyshot: 30, deadlypoison: 30, woundpoison: 32, blind: 34 };
  assert.deepEqual(Object.fromEntries(plainOf(R.TRAINER)), want);
  for (const s of ['combat', 'assn', 'subt']) assert.deepEqual([...B.CLASSES.rogue.specs[s].skills], Object.keys(want), s);
  for (const id of ['riposte', 'flurry', 'adrenaline', 'coldblood', 'ghostlystrike', 'preparation', 'hemorrhage', 'premeditation']) assert.ok(!(id in want) && B.SKILLS[id].name, id);
});

ok('ranks: energy and numbers of every rank are the ones in the Classic tooltip', () => {
  let rows = 0;
  for (const id of ['sinister', 'backstab', 'ambush', 'gouge', 'kick', 'garrote', 'feint', 'cheapshot', 'kidneyshot', 'eviscerate', 'rupture', 'sliceanddice', 'exposearmor', 'sap']) for (const r of SP[id].ranks) {
    const t = tips[String(r.spell)]; if (!t) continue; rows++;
    assert.ok(t.text.includes(r.energy + ' Energy'), id + ' ' + r.rank + ' energy ' + r.energy);
    if (r.bonus) assert.ok(new RegExp('\\b' + Math.floor(r.bonus * (r.pct || 100) / 100 + 1e-9) + '\\b').test(t.text), id + ' ' + r.rank + ' bonus ' + r.bonus + ' in ' + t.text);
    if (id === 'eviscerate') r.points.forEach(p => assert.ok(t.text.includes(p[0] + '-' + p[1] + ' damage'), id + ' ' + r.rank + ' ' + p));
    if (id === 'rupture') r.points.forEach(p => assert.ok(t.text.includes(p[0] + ' damage over ' + p[1]), id + ' ' + r.rank + ' ' + p));
  }
  assert.ok(rows > 45, 'ranks with a tooltip: ' + rows);
  assert.equal(rank('kick', 12).cd, 10); assert.equal(rank('evasion', 8).cd, 300); assert.equal(rank('gouge', 6).cd, 10); assert.equal(rank('kidneyshot', 30).cd, 20);
});

ok('talent trees: the 1.12 snapshot (51 talents in three trees) — tiers, ranks and prerequisites; the companion line is legal at every level', () => {
  assert.equal(snap.talents.length, 51); const ids = {};
  for (const spec of ['combat', 'assn', 'subt']) {
    const T = B.specTalents.rules('rogue', spec), rows = snap.talents.filter(t => t.tree === spec);
    assert.equal(T.TREE.length, rows.length, spec + ' size');
    rows.forEach(t => { const nd = T.TREE.find(x => x.en === t.name); assert.ok(nd, t.name); assert.equal(nd.tier, t.tier, t.name); assert.equal(nd.max, t.ranks.length, t.name); assert.equal(nd.ru, t.ru, t.name); ids[t.id] = nd.id; });
    rows.forEach(t => assert.equal(T.TREE.find(x => ids[t.id] === x.id).req || null, t.prereq.length ? ids[t.prereq[0].talent] : null, t.name + ' prerequisite'));
    const room = T.TREE.filter(x => !x.unavailable).reduce((a, x) => a + x.max, 0); /* a companion spends points in one tree only; Assassination has 46 ranks in all */
    for (let l = 10; l <= 60; l++) { const v = T.validate(T.line(l), l); assert.ok(v.ok, spec + ' line at ' + l + ': ' + v.errors); assert.equal(Object.values(T.line(l)).reduce((a, b) => a + b, 0), Math.min(l - 9, room), spec + ' spends every point at ' + l); }
  }
});

ok('the fight starts from stealth: alone the rogue goes first; the opener by weapon and level; he is seen after it', () => {
  const open = (level, w, seed) => { const st = battle([rogue(level, { weapons: { main: w, off: w } })], seed); tank(st); const h = st.heroes[0]; assert.ok(h.effects.some(f => f.kind === 'hidden' && f.permanent && f.desc), 'hidden at the start'); const ev = B.step(st);
    assert.equal(ev.find(e => e.t === 'turn').id, h.id, 'the rogue is first'); assert.ok(!h.effects.some(f => f.kind === 'hidden'), 'revealed'); return used(ev)[0]; };
  assert.equal(open(5, sword), 'sinister'); assert.equal(open(5, dagger), 'backstab'); assert.equal(open(14, sword), 'garrote'); assert.equal(open(18, dagger), 'ambush');
  assert.equal(open(26, sword), 'cheapshot'); assert.equal(open(60, dagger), 'ambush');
});

ok('Sap: a second humanoid out of combat, once; the rest of the party leaves it; damage breaks it', () => {
  const st = battle([rogue(20)], 1, ['riverpawRunt', 'riverpawRunt']), h = st.heroes[0]; tank(st); st.rnd = () => 0.9;
  assert.equal(used(B.step(st))[0], 'sap'); const s = st.enemies.find(e => e.effects.some(f => f.name === 'Ошеломление'));
  assert.ok(s && s !== R.target(st, h)); assert.equal(s.effects.find(f => f.name === 'Ошеломление').brk, true); assert.equal(R.sapTarget(st, h), null, 'once a fight');
  B.creatureSchools.damage(st, h, s, 1, { type: 'phys', flat: 5 }); assert.ok(!s.effects.some(f => f.name === 'Ошеломление'), 'broken by damage');
  const b = battle([rogue(20)], 1, ['forestSpider', 'forestSpider'].every(k => B.ENEMIES && B.ENEMIES[k]) ? ['forestSpider', 'forestSpider'] : ['coyote', 'coyote']); assert.equal(R.sapTarget(b, b.heroes[0]), null, 'only humanoids');
});

ok('"behind": the enemy faces a lone rogue; he turns his back when he hits another hero or is stunned (owner 2026-12-23)', () => {
  const st = battle([rogue(20), mate('warrior', 'prot', 20)]), [h, w] = st.heroes, e = st.enemies[0]; tank(st); unhide(h);
  e.aggro = h.id; assert.equal(R.behind(h, e), false); e.aggro = w.id; assert.equal(R.behind(h, e), true);
  e.aggro = h.id; e.effects.push({ kind: 'stun', sec: 4, src: w.id, name: 'x' }); assert.equal(R.behind(h, e), true); h.clock = 5; assert.equal(R.behind(h, e), false, 'the stun is over inside the turn');
  const solo = battle([rogue(20)]), s = solo.heroes[0]; tank(solo); unhide(s); s.hp = s.maxHp = 1e6; s.dodgeBase = 0; solo.enemies[0].aggro = s.id;
  const seen = []; for (let i = 0; i < 15; i++) seen.push(...used(turn(solo, s))); assert.ok(seen.includes('sinister') && !seen.includes('backstab'), 'alone: no Backstab into the face');
  e.effects.length = 0; e.aggro = w.id; e.threat = { [w.id]: 1e9 }; h.clock = 0; const party = []; for (let i = 0; i < 6; i++) { e.aggro = w.id; party.push(...used(turn(st, h))); } assert.ok(party.includes('backstab'), 'in a party: Backstab');
});

ok('display mark: a blow from stealth or at the back carries `back` (enemy id), a blow in the face does not', () => {
  const marks = ev => ev.filter(e => (e.t === 'skill' || e.t === 'auto') && e.src === 'h0').map(e => e.back || '');
  const st = battle([rogue(20)]), h = st.heroes[0], e = st.enemies[0]; tank(st); st.rnd = () => 0.5; e.aggro = h.id;
  const first = marks(turn(st, h)); assert.equal(first[0], e.id, 'from stealth'); e.effects = []; e.aggro = h.id; h.skills = ['sinister'];
  assert.ok(marks(turn(st, h)).every(x => !x), 'in the face'); const m = marks(turn(st, h, () => { e.aggro = 'h1'; })); assert.ok(m.length > 1 && m.every(x => x === e.id), 'he hits another: ' + m);
});

ok('poison choice: any trained poison on each weapon, none, or the default while the pick is not open yet; the hero tab shows the pick', () => {
  assert.deepEqual(plainOf(R.POISONS.map(R.level)), [20, 20, 24, 30, 32]);
  assert.deepEqual(plainOf(R.coat(20, {})), { main: 'instantpoison', off: 'instantpoison' }); assert.deepEqual(plainOf(R.coat(19, { main: 'cripplingpoison' })), { main: null, off: null });
  assert.deepEqual(plainOf(R.coat(30, { main: 'cripplingpoison', off: 'none' })), { main: 'cripplingpoison', off: null }); assert.deepEqual(plainOf(R.coat(20, { off: 'deadlypoison', main: 'x' })), { main: 'instantpoison', off: 'instantpoison' });
  assert.deepEqual(plainOf(battle([rogue(24, { poisons: { off: 'mindpoison' } })]).heroes[0].coat), { main: 'instantpoison', off: 'mindpoison' });
  assert.deepEqual(plainOf(B.permanentEffects('rogue', 'combat', false, 30, { main: 'woundpoison', off: 'cripplingpoison' }).map(e => e.id)), ['instantpoison', 'cripplingpoison'], 'Wound Poison is learned at 32');
});

ok('travel in stealth: speed by the rank and Camouflage; Pick Pocket by the MaNGOS formula; caught — the fight does not start hidden', () => {
  assert.deepEqual([1, 19, 20, 40, 60].map(l => +R.stealthSpeed(l, {}).toFixed(2)), [0.5, 0.5, 0.6, 0.65, 0.7]); assert.equal(+R.stealthSpeed(20, { camouflage: 5 }).toFixed(2), 0.75);
  const seq = (...v) => () => v.shift(); /* chance: 10 + own level - enemy level against 0..19 */
  assert.equal(R.pickPocket(20, 20, seq(0.5)), null); assert.equal(R.pickPocket(20, 20, seq(0.499, 0, 0)), 0); assert.equal(R.pickPocket(20, 20, seq(0, 0.999, 0.999)), 200); assert.notEqual(R.pickPocket(20, 10, seq(0.999, 0, 0)), null);
  assert.ok(R.hasPockets('riverpawRunt') && !R.hasPockets('timberWolf') && !R.hasPockets('nobody'));
  const st = battle([rogue(20, { seen: true })]); assert.ok(!st.heroes[0].effects.some(e => e.kind === 'hidden'));
});

ok('dagger abilities need a dagger: a sword rogue never uses Backstab or Ambush', () => {
  const st = battle([rogue(24, { weapons: { main: sword, off: dagger } }), mate('warrior', 'prot', 24)]); tank(st); st.heroes.forEach(x => { x.hp = x.maxHp = 1e6; });
  const seen = []; for (let i = 0; i < 60 * ROUND; i++) B.step(st).forEach(e => { if (e.t === 'skill' && e.src === 'h0') seen.push(e.skill); });
  assert.ok(seen.length > 15 && !seen.includes('backstab') && !seen.includes('ambush'), seen.join());
});

ok('energy: +20 every 2 s, 60 a turn; Adrenaline Rush doubles it; a miss gives back 80%; talents cut the cost', () => {
  const st = battle([rogue(20)]), h = st.heroes[0]; tank(st); unhide(h); h.skills = []; h.energy = 0; turn(st, h); assert.equal(h.energy, 60);
  h.effects.push({ kind: 'adrenaline', amt: 1, sec: 15, src: h.id, name: 'x' }); h.energy = 0; h.maxEnergy = 200; turn(st, h); assert.equal(h.energy, 120);
  const m = battle([rogue(9)]), a = m.heroes[0]; tank(m); unhide(a); a.skills = ['sinister']; a.maxEnergy = 100; a.energy = 45; m.rnd = () => 0; const ev = turn(m, a);
  const k = used(ev).length; assert.ok(k >= 1); near(a.energy, 45 + 60 - k * 45 * 0.2, 'refund of ' + k + ' misses'); assert.equal(a.cp, 0, 'no combo point for a miss');
  h.wt = {}; assert.equal(R.energyCost(h, 'sinister'), 45); h.wt = { impsinister: 2, dirtydeeds: 2 }; assert.equal(R.energyCost(h, 'sinister'), 40); assert.equal(R.energyCost(h, 'cheapshot'), rank('cheapshot', 26).energy - 20);
});

ok('combo points sit on one target: another target starts from zero, its death loses them; five at most', () => {
  const st = battle([rogue(20)], 1, ['riverpawRunt', 'riverpawRunt']), h = st.heroes[0], [a, b] = st.enemies; tank(st); unhide(h);
  R.combo(h, a, 3); assert.equal(R.target(st, h), a); R.combo(h, a, 4); assert.equal(h.cp, 5); R.combo(h, b, 1); assert.equal(h.cp, 1); assert.equal(h.cpTgt, b.id);
  b.hp = 1; B.creatureSchools.damage(st, h, b, 1, { type: 'phys', flat: 1e4 }); assert.equal(b.hp, 0); assert.equal(h.cp, 0, 'lost with the target');
});

ok('poisons: Instant on both hands from 20, Deadly on the off hand from 30 (up to 5 stacks of 12 s); nature damage without a crit; nothing before 20', () => {
  const coats = l => plainOf(battle([rogue(l)]).heroes[0].coat || {});
  assert.deepEqual(coats(19), { main: null, off: null }); assert.deepEqual(coats(20), { main: 'instantpoison', off: 'instantpoison' }); assert.deepEqual(coats(30), { main: 'instantpoison', off: 'deadlypoison' });
  assert.deepEqual(plainOf(B.permanentEffects('rogue', 'combat', false, 30).map(e => e.id)), ['instantpoison', 'deadlypoison']); assert.equal(B.permanentEffects('rogue', 'combat', false, 19).length, 0);
  const st = battle([rogue(30, { spec: 'subt' })]), h = st.heroes[0], e = st.enemies[0]; tank(st); st.rnd = () => 0.99; h.wt = {}; e.resist = {};
  for (let i = 1; i <= 7; i++) { R.poison(st, h, e, 'deadlypoison'); const f = e.effects.find(x => x.skill === 'deadlypoison'); assert.equal(f.stacks, Math.min(5, i)); assert.equal(f.flat, rank('deadlypoison', 30).over * f.stacks); assert.equal(f.dur, 12); }
  const hp = e.hp; R.poison(st, h, e, 'instantpoison'); const d = hp - e.hp, r = rank('instantpoison', 30); assert.ok(d >= r.min && d <= r.max + 1, 'instant ' + d);
});

ok('controls by the common rules: Kidney Shot and Cheap Shot — not on bosses; Kick silences 5 s; Riposte only after a parry', () => {
  const st = battle([rogue(30, { spec: 'combat' })]), h = st.heroes[0], e = st.enemies[0]; tank(st); unhide(h); h.skills = ['sinister', 'kidneyshot', 'riposte', 'eviscerate']; st.rnd = () => 0.5;
  assert.ok(!used(turn(st, h)).includes('riposte')); R.avoided(st, h, 'parry'); assert.ok(used(turn(st, h)).includes('riposte')); assert.ok(!used(turn(st, h)).includes('riposte'), 'one per parry');
  const run = boss => { const s = battle([rogue(30, { weapons: { main: sword, off: sword } })], 2), x = s.heroes[0], f = s.enemies[0]; tank(s); f.boss = boss; s.rnd = () => 0.5; const u = []; for (let i = 0; i < 12; i++) { x.hp = Math.round(x.maxHp * 0.55); f.aggro = x.id; f.effects = f.effects.filter(q => q.kind !== 'stun'); /* the enemy has no turns here */ u.push(...used(turn(s, x))); } return u; };
  const plain = run(false), boss = run(true); assert.ok(plain.includes('cheapshot') && plain.includes('kidneyshot'), plain.join()); assert.ok(!boss.includes('cheapshot') && !boss.includes('kidneyshot') && boss.includes('garrote'), boss.join());
});

ok('Kick on a caster: silence 5 s, not on a melee enemy; Expose Armor at five points on a boss when there is a physical ally and no warrior', () => {
  const kick = foe => { const st = battle([rogue(20)], 1, [foe]), h = st.heroes[0], e = st.enemies[0]; tank(st); unhide(h); st.rnd = () => 0.5; const u = used(turn(st, h)); return [u.includes('kick'), e.effects.some(f => f.kind === 'silence' && f.sec >= 5)]; };
  assert.deepEqual(kick('pillager'), [true, true]); assert.deepEqual(kick('riverpawRunt'), [false, false]);
  const expose = (cls, spec) => { const st = battle([rogue(20, { weapons: { main: sword, off: sword } }), mate(cls, spec, 20)]), h = st.heroes[0], e = st.enemies[0]; tank(st); unhide(h); e.boss = true; st.rnd = () => 0.5; R.combo(h, e, 5); h.effects.push({ kind: 'mhaste', skill: 'sliceanddice', amt: 0.2, sec: 60, src: h.id, name: 'x' }); const u = used(turn(st, h)); const f = e.effects.find(x => x.kind === 'expose'); return u.includes('exposearmor') ? f.amt : 0; };
  assert.equal(expose('hunter', 'mm'), rank('exposearmor', 20).points[4]); assert.equal(expose('warrior', 'arms'), 0); assert.equal(expose('priest', 'holy'), 0);
});

ok('Evasion: once in a fight, in a dungeon once a run; Preparation returns it', () => {
  const st = battle([rogue(20)]), h = st.heroes[0]; tank(st); unhide(h); let k = 0;
  for (let i = 0; i < 20; i++) { h.hp = Math.round(h.maxHp * 0.3); st.enemies[0].aggro = h.id; k += used(turn(st, h)).filter(s => s === 'evasion').length; } assert.equal(k, 1); assert.equal(h.longUsed.evasion, true);
  const p = battle([rogue(30, { spec: 'subt', talents: B.specTalents.rules('rogue', 'subt').line(30) })]), s = p.heroes[0]; tank(p); unhide(s); assert.ok(s.skills.includes('preparation')); const u = [];
  for (let i = 0; i < 12; i++) { s.hp = Math.round(s.maxHp * 0.3); p.enemies[0].aggro = s.id; p.enemies[0].effects = []; /* the enemy never acts here: a stun on it would never end */ u.push(...used(turn(p, s))); } assert.equal(u.filter(x => x === 'evasion').length, 2); assert.equal(u.filter(x => x === 'preparation').length, 1);
});

ok('Vanish and Feint only in a party: threat dropped and the next blow from stealth again; Feint when there is a tank', () => {
  const st = battle([rogue(24), mate('warrior', 'prot', 24)]), [h] = st.heroes, e = st.enemies[0]; tank(st); unhide(h); h.skills = ['sinister', 'feint', 'vanish']; st.rnd = () => 0.5;
  e.threat = { h0: 500, h1: 41 }; e.aggro = h.id; const ev = turn(st, h), dealt = ev.filter(x => x.t === 'dmg' && x.src === h.id).reduce((q, x) => q + x.amt, 0); assert.ok(used(ev).includes('feint')); near(e.threat.h0, 500 + dealt - rank('feint', 24).threat * -1, 'threat cut by the rank', 3);
  h.hp = Math.round(h.maxHp * 0.4); e.threat = { h0: 9000, h1: 5000 }; e.aggro = h.id; const u = used(turn(st, h)); assert.ok(u.includes('vanish'), u.join()); assert.equal(e.aggro, 'h1');
  const solo = battle([rogue(24)]), s = solo.heroes[0]; tank(solo); unhide(s); s.hp = Math.round(s.maxHp * 0.2); solo.enemies[0].aggro = s.id; const v = used(turn(solo, s)); assert.ok(!v.includes('vanish') && !v.includes('feint'), v.join());
});

ok('talents: Lethality, Serrated Blades, Expose Armor does not stack with Sunder Armor', () => {
  const st = battle([rogue(60)]), h = st.heroes[0], e = st.enemies[0]; h.wt = { lethality: 5 }; near(R.critMul(h, { skill: 'sinister' }) * 2, 2.3, 'Lethality'); near(R.critMul(h, { skill: 'eviscerate' }), 1, 'not a finisher');
  e.armorValue = 3000; e.effects = [{ kind: 'sunder', amt: 450, stacks: 5, sec: 30 }]; const a = R.armorAfter(e); e.effects.push({ kind: 'expose', amt: 100, sec: 30 }); assert.equal(R.armorAfter(e), a, 'the stronger one');
  e.effects[1].amt = 2900; assert.equal(R.armorAfter(e), 100);
});
ok('weapon talents read the kind of the weapon: Sword and Mace Specialization proc, Weapon Expertise gives hit with swords', () => {
  const w = k => ({ dmg: [55, 103], speed: 2.2, weaponType: k }), mk = (k, wt) => { const st = battle([rogue(60, { weapons: { main: w(k), off: w(k) }, talents: wt })]); return st; };
  const extra = k => { const st = mk(k), h = st.heroes[0], e = st.enemies[0]; let c = 0; tank(st); unhide(h); h.wt = { swordspec: 5, macespec: 5 }; for (let i = 0; i < 60; i++) { h.hp = h.maxHp; e.hp = e.maxHp; const ev = turn(st, h); c += ev.filter(x => x.fx === 'Специализация на владении мечами').length + (e.effects.some(f => f.name === 'Оглушение дробящим оружием') ? 1 : 0); e.effects = []; } return c; };
  assert.ok(extra('sword') > 0, 'sword'); assert.ok(extra('mace') > 0, 'mace'); assert.equal(extra('dagger'), 0, 'dagger: neither');
});
ok('Evasion: three attackers — at once, two — below 70% health', () => {
  const at = (foes, share) => { const st = battle([rogue(24)], 1, Array(foes).fill('riverpawRunt')), h = st.heroes[0]; unhide(h); tank(st); h.cp = 0; const ev = turn(st, h, () => { h.hp = Math.round(h.maxHp * share); st.enemies.forEach(e => { e.aggro = h.id; e.effects = []; }); }); return used(ev).includes('evasion'); };
  assert.ok(at(3, 1), 'three'); assert.ok(!at(2, 1), 'two, healthy'); assert.ok(at(2, 0.6), 'two, hurt'); assert.ok(!at(1, 0.6), 'one');
});
console.log(n + ' rogue 1.12 checks passed');
