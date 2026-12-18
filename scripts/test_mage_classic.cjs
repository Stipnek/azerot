'use strict';
// Э7 (owner 2026-12-18): the mage on Classic 1.12, part 1 — trainer list and ranks to 60, three talent trees, one AI with durations in
// seconds; Frost/Ice/Mage Armor and Arcane Intellect the whole fight, channels by the 130 rules (Arcane Missiles roll to hit once, X25),
// slows only on running, Ice Block and Evocation once per fight or per dungeon run, Frost Nova and Blink by the owner's order.
// Expected numbers come from src/generated/classic-spells.json and the talent snapshot (scripts/data/classic-mage-talents.json), not from the AI.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const B = require('./lib_engine_load.cjs')();
const M = B.mageClassic, C = B.classic, SP = B.CLASSIC_SPELLS;
let n = 0; const ok = (name, f) => { f(); n++; console.log('ok', name); };
B.ENCOUNTERS.__mg = { name: 'mg', place: 'mg', type: 'solo', size: 1, level: 20, enemies: ['riverpawRunt', 'riverpawRunt'] };
const battle = (party, seed, enemies) => { B.ENCOUNTERS.__mg.level = party[0].level; B.ENCOUNTERS.__mg.enemies = enemies || ['riverpawRunt', 'riverpawRunt']; return B.createBattle({ encounter: '__mg', level: party[0].level, main: party[0].cls, seed: seed || 7, party }); };
const mage = (level, extra) => Object.assign({ cls: 'mage', spec: 'fire', level, main: true, race: 'human' }, extra || {});
const rank = (k, l) => C.spellRank(SP[k].ranks, l);
const plainOf = x => JSON.parse(JSON.stringify(x));
const snap = JSON.parse(fs.readFileSync(path.join(__dirname, 'data/classic-mage-talents.json'), 'utf8'));
const turn = (st, h) => { st.heroes.forEach(x => { x.tm = x === h ? 2000 : 0; }); st.enemies.forEach(e => { e.tm = 0; }); return B.step(st); };

ok('trainer list: Classic levels (MaNGOS npc_trainer), the same for every spec; talent abilities only from talents', () => {
  const want = { fireball: 1, frostarmor: 1, arcint: 1, frostbolt: 4, fireblast: 6, missiles: 8, frostnova: 10, arcexplosion: 14, flamestrike: 16,
    blizzard: 20, blink: 20, evocation: 20, scorch: 22, cone: 26, icearmor: 30, magearmor: 34 };
  assert.deepEqual(Object.fromEntries(plainOf(M.TRAINER)), want);
  for (const spec of ['fire', 'arcane', 'frost']) assert.deepEqual([...B.CLASSES.mage.specs[spec].skills], Object.keys(want), spec);
  for (const id of ['pyroblast', 'blastwave', 'combustion', 'pom', 'arcpower', 'icebarrier', 'coldsnap', 'iceblock']) assert.ok(!(id in want), id + ' is a talent');
  for (const id of Object.keys(want)) assert.ok(B.SKILLS[id].name.length > 0, id);
  assert.equal(B.SKILLS.missiles.name, 'Чародейские снаряды'); assert.equal(B.SKILLS.arcexplosion.name, 'Чародейский взрыв'); assert.equal(B.SKILLS.arcpower.name, 'Мощь тайной магии');
});

ok('ranks: Frost Nova 8 s, Frostbolt slows running 40% 5 s, Cone of Cold 50% 8 s, Blizzard 8 s channel, Evocation 1500% 8 s, Ice Block 10 s', () => {
  const fn = rank('frostnova', 10), fbo = rank('frostbolt', 4), cone = rank('cone', 26), bz = rank('blizzard', 20), ev = rank('evocation', 20), ib = rank('iceblock', 30);
  assert.equal(fn.secs, 8); assert.equal(fn.cd, 25); assert.equal(fbo.slow, 40); assert.equal(fbo.secs, 5); assert.equal(cone.slow, 50); assert.equal(cone.secs, 8);
  assert.ok(bz.channel && bz.dur === 8 && bz.over.ticks === 8); assert.equal(ev.pct, 1500); assert.equal(ev.secs, 8); assert.equal(ev.cd, 480); assert.equal(ib.secs, 10);
  assert.equal(C.rankAmount(rank('arcint', 1).int, 1), 2); assert.equal(C.rankAmount(rank('arcint', 60).int, 60), 31);
  assert.equal(C.rankAmount(rank('frostarmor', 1).armor, 1), 30); assert.equal(C.rankAmount(rank('icearmor', 30).armor, 30), 290); assert.equal(rank('magearmor', 34).castRegen, 30);
  const am = rank('missiles', 8); assert.ok(am.channel && am.over.ticks === 3 && am.dur === 3);
});

ok('talent trees: the 1.12 snapshot (49 talents in three trees) — tiers, ranks and prerequisites; the companion line is legal at every level', () => {
  assert.equal(snap.talents.length, 49);
  const ids = {};
  for (const spec of ['arcane', 'fire', 'frost']) {
    const R = B.specTalents.rules('mage', spec); assert.ok(R, spec);
    const rows = snap.talents.filter(t => t.tree === spec); assert.ok(rows.length > 0, spec);
    assert.equal(R.TREE.length, rows.length, spec + ' size');
    rows.forEach(t => { const nd = R.TREE.find(x => x.en === t.name); assert.ok(nd, t.name); assert.equal(nd.tier, t.tier, t.name); assert.equal(nd.max, t.ranks.length, t.name); ids[t.id] = nd.id; });
    rows.forEach(t => { const nd = R.TREE.find(x => ids[t.id] === x.id); assert.equal(nd.req || null, t.prereq.length ? ids[t.prereq[0].talent] : null, t.name + ' prerequisite'); });
    for (let l = 10; l <= 60; l++) assert.ok(R.validate(R.line(l), l).ok, spec + ' line at ' + l);
  }
});

ok('armor and Arcane Intellect the whole fight: Frost Armor, Ice Armor from 30, Mage Armor from 34 for Fire and Arcane; the party gets the highest Intellect', () => {
  const party = [mage(34, { spec: 'arcane' }), { cls: 'warrior', spec: 'prot', level: 34, race: 'human' }, mage(31, { spec: 'frost', main: false })];
  const st = battle(party), [a, w, f] = st.heroes;
  assert.equal(a.effects.find(e => e.kind === 'armor').name, B.SKILLS.magearmor.name);
  assert.equal(f.effects.find(e => e.kind === 'armor').name, B.SKILLS.icearmor.name);
  const want = C.rankAmount(rank('arcint', 34).int, 34);
  for (const x of [a, w, f]) { const e = x.effects.filter(z => z.kind === 'arcint'); assert.equal(e.length, 1, x.cls); assert.equal(e[0].amt, want); assert.ok(e[0].permanent && e[0].desc); }
  assert.ok(a.castRegen >= 0.3 - 1e-9, 'Mage Armor: 30% regeneration while casting');
  assert.deepEqual(plainOf(B.permanentEffects('mage', 'fire', false, 34).map(e => e.id)), ['magearmor', 'arcint']);
  assert.deepEqual(plainOf(B.permanentEffects('mage', 'frost', false, 34).map(e => e.id)), ['icearmor', 'arcint']);
  assert.deepEqual(plainOf(B.permanentEffects('mage', null, true, 5).map(e => e.id)), ['frostarmor', 'arcint']);
});

ok('Arcane Missiles (X25): one hit roll at application — the missiles themselves never miss', () => {
  let miss = 0, tickMiss = 0, casts = 0;
  for (let s = 1; s <= 30; s++) {
    const st = battle([mage(24, { spec: 'arcane' })], s, ['murlocOracle']), h = st.heroes[0]; /* at 24 rank 3 (5 missiles) outruns Fireball per second */
    h.maxMana = h.mana = 1e5; st.enemies[0].hp = st.enemies[0].maxHp = 1e6; st.enemies[0].defBonus = 0.3; /* more misses to see */
    let g = 0, inChan = false;
    while (!st.over && g++ < 60) for (const e of B.step(st)) {
      if (e.t === 'skill' && e.src === h.id && e.skill === 'missiles') casts++;
      if (e.t === 'chan' && e.id === h.id && e.skill === 'missiles') inChan = true; /* a miss at application opens no channel */
      if (e.t === 'chanEnd' && e.id === h.id) inChan = false;
      if (e.t === 'dmg' && e.src === h.id && e.miss) { if (e.chan === 'missiles') tickMiss++; else if (inChan) tickMiss++; else miss++; }
    }
  }
  assert.ok(casts > 20, 'casts ' + casts); assert.equal(tickMiss, 0, 'no miss on a missile'); assert.ok(miss > 0, 'the application itself can miss: ' + miss);
});

ok('slows touch only running: Frostbolt on an enemy walking up — amt 0, move, the Classic percent; the enemy attack speed is untouched', () => {
  const st = battle([mage(12, { spec: 'frost' })], 3), h = st.heroes[0];
  let slowed = null, g = 0;
  while (!st.over && g++ < 40 && !slowed) { B.step(st); slowed = st.enemies.find(e => e.effects.some(f => f.kind === 'slow' && f.src === h.id)); }
  assert.ok(slowed, 'Frostbolt slowed an enemy');
  const f = slowed.effects.find(x => x.kind === 'slow' && x.src === h.id);
  assert.equal(f.amt, 0); assert.equal(f.move, true); assert.equal(f.slowPct, rank('frostbolt', 12).slow); assert.ok(f.sec > 0);
});

ok('Frost Nova roots the enemies in melee with the mage for the rank seconds, the mage steps out at once; Blink only once the nova is on cooldown', () => {
  const st = battle([mage(20, { spec: 'frost' })], 4), h = st.heroes[0], [e1, e2] = st.enemies;
  for (const e of [e1, e2]) { e.near = h.id; e.approach = 0; e.aggro = h.id; e.threat[h.id] = 1e9; e.effects = []; }
  let ev = turn(st, h);
  assert.ok(ev.some(x => x.t === 'skill' && x.skill === 'frostnova'));
  assert.ok(ev.some(x => x.t === 'eskill' && x.id === 'retreat' && x.src === h.id), 'the mage walks out of melee right after the nova (during its GCD)');
  const ni = ev.findIndex(x => x.t === 'skill' && x.skill === 'frostnova');
  for (const e of [e1, e2]) assert.ok(ev.slice(ni).some(x => x.t === 'debuff' && x.tgt === e.id), 'rooted');
  assert.ok(!ev.some(x => x.t === 'skill' && x.skill === 'blink'), 'no Blink while the nova helped');
  const s2 = battle([mage(20, { spec: 'frost' })], 4), m = s2.heroes[0], x = s2.enemies[0];
  x.near = m.id; x.approach = 0; x.aggro = m.id; x.threat[m.id] = 1e9; x.effects = []; m.cd.frostnova = 10;
  ev = turn(s2, m); assert.ok(ev.some(y => y.t === 'skill' && y.skill === 'blink')); assert.equal(x.near, null, 'the enemy must walk up again');
});

ok('Frost Nova roots break on direct damage only (Classic 122: «Damage caused may interrupt the effect»); DoT ticks, Blizzard and Frostbite do not; not a control the party avoids', () => {
  const st = battle([mage(20, { spec: 'frost' })], 4), h = st.heroes[0], [e1, e2] = st.enemies;
  for (const e of [e1, e2]) { e.near = h.id; e.approach = 0; e.aggro = h.id; e.threat[h.id] = 1e9; e.effects = []; e.hp = e.maxHp = 1e6; }
  turn(st, h);
  const rooted = e => e.effects.some(f => f.kind === 'root' && f.brkHit);
  assert.ok(st.enemies.some(rooted), 'the nova roots with brkHit');
  for (const e of [e1, e2]) e.effects = [{ kind: 'root', frozen: true, brkHit: true, sec: 8, src: h.id, name: 'Кольцо льда' }];
  assert.ok(!st.enemies.some(e => e.effects.some(f => f.brk)), 'no brk: heldOff/shackleUp (130) keep the party hitting and area spells allowed');
  B.creatureSchools.damage(st, h, e1, 1, { type: 'magic', flat: 10, dot: true, noMiss: true, pure: true }); assert.ok(rooted(e1), 'a DoT tick keeps the root');
  B.creatureSchools.damage(st, h, e1, 1, { type: 'magic', flat: 10, periodic: true, noMiss: true, pure: true }); assert.ok(rooted(e1), 'a Blizzard tick keeps the root');
  B.creatureSchools.damage(st, h, e1, 1, { type: 'magic', flat: 10, noMiss: true, pure: true }); assert.ok(!rooted(e1), 'a direct hit breaks the root');
  assert.ok(rooted(e2), 'the other enemy stays rooted');
  e2.effects = [{ kind: 'root', frozen: true, sec: 5, src: h.id, name: 'Обморожение' }];
  B.creatureSchools.damage(st, h, e2, 1, { type: 'magic', flat: 10, noMiss: true, pure: true }); assert.ok(e2.effects.some(f => f.kind === 'root'), 'Frostbite has no damage clause in Classic');
});

ok('Ice Block: below 20% health under blows — 10 s invulnerable, once a fight; carried through a dungeon run, a rest refreshes it', () => {
  const st = battle([mage(30, { spec: 'frost', talents: { impfrostbolt: 5, frostbite: 3, impfrostnova: 2, piercingice: 3, iceshards: 5, permafrost: 1, elemprecision: 1, iceblock: 1 } })], 5), h = st.heroes[0], e = st.enemies[0];
  assert.deepEqual(st.talentErrors, undefined); assert.ok(h.skills.includes('iceblock'));
  e.near = h.id; e.approach = 0; e.aggro = h.id; e.threat[h.id] = 1e9; h.cd.frostnova = 20; h.cd.cone = 10; h.cd.blink = 10;
  h.hp = Math.round(h.maxHp * 0.15);
  const ev = turn(st, h);
  assert.ok(ev.some(x => x.t === 'skill' && x.skill === 'iceblock')); assert.equal(h.iceBlockUsed, true);
  const before = h.hp; B.creatureSchools.damage(st, e, h, 3, {}); assert.equal(h.hp, before, 'invulnerable in the block');
  h.effects = h.effects.filter(f => f.kind !== 'iceblock'); h.cd.iceblock = 0; h.hp = Math.round(h.maxHp * 0.1);
  assert.ok(!turn(st, h).some(x => x.t === 'skill' && x.skill === 'iceblock'), 'once a fight');
  const run = B.newRun('deadmines', [mage(30, { spec: 'frost' })], 'mage', 30, 7);
  const r2 = B.createBattle({ party: run.party, main: run.main, encounter: B.roomKey(run), level: 30, seed: 1, carry: [{ hp: 100, maxHp: 1e9, mana: 10, maxMana: 100, iceBlockUsed: true, evocUsed: true }] });
  assert.equal(r2.heroes[0].iceBlockUsed, true); assert.equal(r2.heroes[0].evocUsed, true);
  run.carry = [{ hp: 10, maxHp: 100, mana: 0, maxMana: 100, iceBlockUsed: true, evocUsed: true }]; B.restRun(run);
  assert.equal(run.carry[0].iceBlockUsed, false); assert.equal(run.carry[0].evocUsed, false);
});

ok('Evocation: below 20% mana, nobody in melee — an 8 s channel at 1500% spirit regeneration, once a fight', () => {
  const st = battle([mage(20, { spec: 'arcane' })], 6), h = st.heroes[0];
  st.enemies.forEach(e => { e.hp = e.maxHp = 1e6; e.near = null; e.approach = 3; });
  h.mana = Math.floor(h.maxMana * 0.1); const m0 = h.mana;
  const ev = turn(st, h);
  assert.ok(ev.some(x => x.t === 'skill' && x.skill === 'evocation')); assert.equal(h.evocUsed, true);
  assert.ok(h.mana > m0, 'mana comes back');
  h.chan = null; h.mana = Math.floor(h.maxMana * 0.1); h.cd.evocation = 0;
  assert.ok(!turn(st, h).some(x => x.t === 'skill' && x.skill === 'evocation'), 'once a fight');
});

ok('Fire Blast only finishes; the main spell is the strongest per second of cast; Fireball, not Frostbolt, at 13 with no talents', () => {
  const st = battle([mage(13, { spec: 'frost', talents: {} })], 8, ['riverpawRunt']), h = st.heroes[0], t = st.enemies[0];
  t.hp = t.maxHp = 1e6; t.near = null; t.approach = 0; t.aggro = 'x';
  const ev = turn(st, h), cast = ev.filter(x => x.t === 'skill' && x.src === h.id).map(x => x.skill);
  assert.ok(!cast.includes('fireblast'), 'no Fire Blast on a full enemy');
  assert.ok(cast.includes('fireball') && !cast.includes('frostbolt'), 'Fireball rank 3 beats Frostbolt rank 2 per second at 13: ' + cast);
  assert.ok(M.CONFIG && !('fireBlastMana' in M.CONFIG));
});

ok('effects carry the Classic ruRU names and their Classic icons in the battle card (book texts: test_book_texts.cjs)', () => {
  const src = fs.readFileSync(path.join(__dirname, '../src/scripts/script-05/226-mage-classic.js'), 'utf8');
  for (const name of ['Ясность мысли', 'Воспламенение', 'Сотрясение', 'Зимняя стужа', 'Уязвимость к огню', 'Обморожение', 'Окоченение']) assert.ok(src.includes("'" + name + "'"), name);
  const cards = fs.readFileSync(path.join(__dirname, '../src/scripts/script-06/230-battle-cards.js'), 'utf8');
  for (const name of ['Ясность мысли', 'Воспламенение', 'Сотрясение', 'Зимняя стужа', 'Уязвимость к огню', 'Обморожение', 'Окоченение']) assert.ok(cards.includes("'" + name + "'"), 'icon of ' + name);
});

delete B.ENCOUNTERS.__mg;
console.log('mage classic passed: ' + n);
