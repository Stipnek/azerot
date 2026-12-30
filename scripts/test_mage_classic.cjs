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
const pulled = st => { const t = st.heroes.find(x => x.role === 'tank'); if (t) st.enemies.forEach(e => { e.threat[t.id] = 100; }); }; /* the tank has hit them: damage dealers do not wait (120 waitsForTank) */
const ROUND = B.ROUND_SEC / B.TURN_SEC; /* круг 6 с — три хода по 2 с (короткие ходы, владелец 2026-12-25) */
const turn = (st, h) => { const ev = []; for (let i = 0; i < ROUND && !st.over; i++) { [...st.heroes, ...st.enemies].forEach(x => { x.tm = x === h ? 2000 : 0; }); ev.push(...B.step(st)); } return ev; };

ok('trainer list: Classic levels (MaNGOS npc_trainer), the same for every spec; talent abilities only from talents', () => {
  const want = { fireball: 1, frostarmor: 1, arcint: 1, frostbolt: 4, conjurewater: 4, fireblast: 6, conjurefood: 6, missiles: 8, polymorph: 8, frostnova: 10,
    dampenmagic: 12, slowfall: 12, arcexplosion: 14, flamestrike: 16, detectmagic: 16, amplifymagic: 18, removecurse: 18, blizzard: 20, blink: 20,
    evocation: 20, manashield: 20, fireward: 20, scorch: 22, frostward: 22, counterspell: 24, cone: 26, manaagate: 28, icearmor: 30, magearmor: 34,
    manajade: 38, manacitrine: 48, manaruby: 58 }; /* часть 2 (владелец 2026-12-18): остальной тренер, без телепортов и порталов */
  assert.deepEqual(Object.fromEntries(plainOf(M.TRAINER)), want);
  for (const spec of ['fire', 'arcane', 'frost']) assert.deepEqual([...B.CLASSES.mage.specs[spec].skills], Object.keys(want), spec);
  for (const id of ['pyroblast', 'blastwave', 'combustion', 'pom', 'arcpower', 'icebarrier', 'coldsnap', 'iceblock']) assert.ok(!(id in want), id + ' is a talent');
  for (const id of Object.keys(want)) assert.ok(B.SKILLS[id].name.length > 0, id);
  assert.equal(B.SKILLS.missiles.name, 'Чародейские снаряды'); assert.equal(B.SKILLS.arcexplosion.name, 'Чародейский взрыв'); assert.equal(B.SKILLS.arcpower.name, 'Мощь тайной магии');
  /* ruRU Wowhead Classic (locale 7) */
  const ru = { polymorph: 'Превращение', counterspell: 'Антимагия', manaagate: 'Сотворение агата маны', manajade: 'Сотворение нефрита маны', manacitrine: 'Сотворение цитрина маны',
    manaruby: 'Сотворение рубина маны', conjurewater: 'Сотворение воды', conjurefood: 'Сотворение пищи', manashield: 'Щит маны', fireward: 'Защита от огня',
    frostward: 'Защита от магии льда', amplifymagic: 'Усиление магии', dampenmagic: 'Ослабление магии', removecurse: 'Снятие малого проклятия', slowfall: 'Замедленное падение', detectmagic: 'Распознавание магии' };
  for (const [id, name] of Object.entries(ru)) assert.equal(B.SKILLS[id].name, name, id);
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
    while (!st.over && g++ < 120 / B.TURN_SEC) for (const e of B.step(st)) {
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
  while (!st.over && g++ < 80 / B.TURN_SEC && !slowed) { B.step(st); slowed = st.enemies.find(e => e.effects.some(f => f.kind === 'slow' && f.src === h.id)); }
  assert.ok(slowed, 'Frostbolt slowed an enemy');
  const f = slowed.effects.find(x => x.kind === 'slow' && x.src === h.id);
  assert.equal(f.amt, 0); assert.equal(f.move, true); assert.equal(f.slowPct, rank('frostbolt', 12).slow); assert.ok(f.sec > 0);
});

ok('Frost Nova roots the enemies in melee with the mage for the rank seconds, the mage steps out at once; Blink only from a slowed enemy, once the nova is on cooldown', () => {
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
  ev = turn(s2, m); assert.ok(!ev.some(y => y.t === 'skill' && y.skill === 'blink'), 'not from an enemy that runs at full speed: it is back at once');
  x.near = m.id; x.approach = 0; m.cd.frostnova = 10; m.cd.blink = 0; x.effects = [{ kind: 'slow', amt: 0, move: true, slowPct: 40, sec: 8, src: m.id, name: 'slow', icon: '' }];
  ev = turn(s2, m); assert.ok(ev.some(y => y.t === 'skill' && y.skill === 'blink'), 'from a slowed one'); assert.equal(x.near, null, 'the enemy must walk up again');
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
  B.creatureSchools.damage(st, h, e1, 1, { type: 'magic', flat: 10, refl: true, noMiss: true, pure: true }); assert.ok(rooted(e1), 'nor the damage of a shield (Thorns)');
  { /* the chance of VMaNGOS: damage / (25 x level - 150) */ const max = 25 * e1.level - 150; let free = 0; for (let k = 0; k < 2000; k++) { e1.effects = [{ kind: 'root', brkHit: true, sec: 8, src: h.id, name: 'Кольцо льда' }]; B.creatureSchools.damage(st, h, e1, 1, { type: 'magic', flat: max * 0.3, noCrit: true, noMiss: true, pure: true }); free += !rooted(e1); } assert.ok(Math.abs(free / 2000 - .3) < .05, 'three tenths of the limit: ' + free / 2000);
    e1.effects = [{ kind: 'root', brkHit: true, sec: 8, src: h.id, name: 'Кольцо льда' }]; B.creatureSchools.damage(st, h, e1, 1, { type: 'magic', flat: max * 1.2, noMiss: true, pure: true }); assert.ok(!rooted(e1), 'a hit over the limit always breaks the root'); }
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
  assert.equal(run.carry[0].iceBlockUsed, true); assert.equal(run.carry[0].evocUsed, true, 'a rest does not renew them'); assert.equal(run.carry[0].mana, 100, 'he drank');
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

ok('Fire Blast only finishes; a Frost mage casts Frostbolt even where Fireball is stronger per second (owner 2026-12-23), at 13 with no talents', () => {
  const st = battle([mage(13, { spec: 'frost', talents: {} })], 8, ['riverpawRunt']), h = st.heroes[0], t = st.enemies[0];
  t.hp = t.maxHp = 1e6; t.near = null; t.approach = 0; t.aggro = 'x';
  const ev = turn(st, h), cast = ev.filter(x => x.t === 'skill' && x.src === h.id).map(x => x.skill);
  assert.ok(!cast.includes('fireblast'), 'no Fire Blast on a full enemy');
  assert.ok(cast.includes('frostbolt') && !cast.includes('fireball'), 'its own school at 13: ' + cast);
  assert.ok(M.CONFIG && !('fireBlastMana' in M.CONFIG));
});

ok('effects carry the Classic ruRU names and their Classic icons in the battle card (book texts: test_book_texts.cjs)', () => {
  const src = fs.readFileSync(path.join(__dirname, '../src/scripts/script-05/226-mage-classic.js'), 'utf8');
  for (const name of ['Ясность мысли', 'Воспламенение', 'Сотрясение', 'Зимняя стужа', 'Уязвимость к огню', 'Обморожение', 'Окоченение']) assert.ok(src.includes("'" + name + "'"), name);
  const cards = fs.readFileSync(path.join(__dirname, '../src/scripts/script-06/230-battle-cards.js'), 'utf8');
  for (const name of ['Ясность мысли', 'Воспламенение', 'Сотрясение', 'Зимняя стужа', 'Уязвимость к огню', 'Обморожение', 'Окоченение']) assert.ok(cards.includes("'" + name + "'"), 'icon of ' + name);
});

ok('part 2 ranks from the generator: Polymorph 20/30/40/50 s, Counterspell 10 s lockout and 30 s cooldown, mana gems, Mana Shield, the wards, Amplify and Dampen Magic', () => {
  assert.deepEqual([8, 20, 40, 60].map(l => rank('polymorph', l).secs), [20, 30, 40, 50]); assert.equal(rank('polymorph', 8).cast, 1.5); assert.equal(rank('polymorph', 8).mana, 60);
  const cs = rank('counterspell', 24); assert.equal(cs.secs, 10); assert.equal(cs.cd, 30); assert.equal(cs.mana, 100);
  const gem = (k, l) => { const r = rank(k, l).restore; return [C.rankAmount(r.min, l), C.rankAmount(r.max, l)]; };
  assert.deepEqual(gem('manaagate', 28), [375, 425]); assert.deepEqual(gem('manajade', 38), [550, 650]); assert.deepEqual(gem('manacitrine', 48), [775, 925]); assert.deepEqual(gem('manaruby', 58), [1000, 1200]);
  const ms = rank('manashield', 20); assert.equal(C.rankAmount(ms.absorb, 20), 120); assert.equal(ms.drain, 2); assert.equal(ms.secs, 60); assert.equal(ms.school, 'phys');
  assert.equal(C.rankAmount(rank('manashield', 60).absorb, 60), 570);
  for (const [k, sc, l] of [['fireward', 'fire', 20], ['frostward', 'frost', 22]]) { const r = rank(k, l); assert.equal(C.rankAmount(r.absorb, l), 165); assert.equal(r.school, sc); assert.equal(r.secs, 30); assert.equal(r.cd, 30); }
  assert.equal(SP.frostward.ranks.length, 4, 'Frost Ward V is a book rank (not taught by the trainer)');
  assert.equal(C.rankAmount(rank('amplifymagic', 18).taken, 18), 15); assert.equal(C.rankAmount(rank('amplifymagic', 18).heal, 18), 30);
  assert.equal(C.rankAmount(rank('dampenmagic', 12).taken, 12), 10); assert.equal(C.rankAmount(rank('dampenmagic', 12).heal, 12), 20);
  assert.equal(rank('removecurse', 18).manaPct, 10);
});

ok('Polymorph — like Shackle Undead: the second beast or humanoid (not the focus, not a boss) is out for the rank seconds; brk: the party leaves it, no area, damage frees it', () => {
  const st = battle([mage(20, { spec: 'frost' })], 9), h = st.heroes[0], [a, b] = st.enemies;
  for (const e of [a, b]) { e.near = null; e.approach = 2; e.hp = e.maxHp = 5000; }
  a.hp = 4000; /* focus: lowest health */
  const ev = turn(st, h);
  assert.ok(ev.some(x => x.t === 'skill' && x.skill === 'polymorph'));
  const f = b.effects.find(x => x.poly); assert.ok(f, 'the second enemy is polymorphed'); assert.ok(f.brk && f.kind === 'stun'); assert.equal(f.sec, 30); assert.equal(f.name, 'Превращение');
  assert.ok(!a.effects.some(x => x.poly), 'not the focus target');
  assert.ok(B.heldOff(b) && B.shackleUp(st), 'the party leaves it and casts no area');
  const ev2 = turn(st, h); assert.ok(!ev2.some(x => x.t === 'skill' && x.skill === 'polymorph'), 'one at a time');
  assert.ok(!ev2.some(x => x.t === 'skill' && ['blizzard', 'cone', 'frostnova', 'arcexplosion', 'flamestrike'].includes(x.skill)), 'no area spell while it holds');
  assert.ok(!ev2.some(x => x.t === 'dmg' && x.src === h.id && x.tgt === b.id), 'the mage does not hit the sheep');
  B.creatureSchools.damage(st, h, b, 1, { type: 'magic', flat: 10, noMiss: true, pure: true }); assert.ok(!b.effects.some(x => x.poly), 'damage frees it (DB2 118: AuraInterruptFlags 0x2)');
  /* boss and undead: no */
  const s2 = battle([mage(20, { spec: 'frost' })], 9, ['riverpawRunt', 'skeletalMage']); s2.enemies.forEach(e => { e.near = null; e.approach = 2; }); s2.enemies[0].hp = 1;
  assert.ok(!turn(s2, s2.heroes[0]).some(x => x.t === 'skill' && x.skill === 'polymorph'), 'an undead cannot be polymorphed (Classic: beasts, humanoids, critters)');
  const s3 = battle([mage(20, { spec: 'frost' })], 9); s3.enemies.forEach(e => { e.near = null; e.approach = 2; }); s3.enemies[0].hp = 1; s3.enemies[1].boss = true;
  assert.ok(!turn(s3, s3.heroes[0]).some(x => x.t === 'skill' && x.skill === 'polymorph'), 'not a boss');
});

ok('X26: control that damage breaks goes on a target without hero DoTs — Polymorph and the priest Shackle skip a burning enemy', () => {
  const st = battle([mage(20, { spec: 'frost' })], 9), h = st.heroes[0], [a, b] = st.enemies;
  for (const e of [a, b]) { e.near = null; e.approach = 2; e.hp = e.maxHp = 5000; } a.hp = 4000;
  b.effects.push({ kind: 'dot', mult: 1, sec: 8, dur: 8, src: h.id, skill: 'flamestrike', name: 'Огненный столб' });
  assert.ok(B.heroDotted(b) && !B.heroDotted(a));
  assert.ok(!turn(st, h).some(x => x.t === 'skill' && x.skill === 'polymorph'), 'no Polymorph on the burning enemy');
  const pr = battle([{ cls: 'priest', spec: 'shadow', level: 30, main: true, race: 'human' }], 9, ['skeletalHealer', 'skeletalHealer']), p = pr.heroes[0], [u1, u2] = pr.enemies;
  for (const e of [u1, u2]) { e.near = null; e.approach = 2; e.hp = e.maxHp = 5000; } u1.hp = 4000;
  u2.effects.push({ kind: 'dot', mult: 0.5, turns: 3, src: 'h9', name: 'Слово Тьмы: Боль' });
  assert.ok(!turn(pr, p).some(x => x.t === 'skill' && x.skill === 'shackle'), 'no Shackle on an undead with a hero DoT');
  u2.effects = [];
  const pr2 = battle([{ cls: 'priest', spec: 'shadow', level: 30, main: true, race: 'human' }], 9, ['skeletalHealer', 'skeletalHealer']); pr2.enemies.forEach(e => { e.near = null; e.approach = 2; e.hp = e.maxHp = 5000; }); pr2.enemies[0].hp = 4000;
  assert.ok(turn(pr2, pr2.heroes[0]).some(x => x.t === 'skill' && x.skill === 'shackle'), 'without a DoT the priest shackles as before');
});

ok('Counterspell — like Shield Bash and Pummel: an enemy caster (not a boss) is locked out for the rank seconds; off the global cooldown', () => {
  const st = battle([mage(24, { spec: 'fire' })], 3, ['murlocOracle']), h = st.heroes[0], o = st.enemies[0];
  o.near = null; o.approach = 2; o.hp = o.maxHp = 1e5;
  st.heroes.forEach(x => { x.tm = 2000; }); st.enemies.forEach(e => { e.tm = 0; }); h.inTurn = false;
  const ev = B.step(st), i = ev.findIndex(x => x.t === 'skill' && x.skill === 'counterspell');
  assert.ok(i >= 0, 'Counterspell cast');
  const f = o.effects.find(x => x.kind === 'silence'); assert.ok(f && f.name === 'Антимагия'); assert.ok(f.sec >= 10 - 1e-9);
  assert.ok(!('end' in ev[i]), 'instant'); assert.ok(B.OFF_GCD.includes('counterspell'), 'StartRecoveryCategory 0');
  assert.ok(ev.slice(i + 1).some(x => (x.t === 'skill' && x.src === h.id || x.t === 'cast' && x.id === h.id) && x.at === ev[i].at), 'the mage casts on in the same second');
  const s2 = battle([mage(24, { spec: 'fire' })], 3, ['murlocOracle']); s2.enemies[0].boss = true; s2.enemies[0].near = null; s2.enemies[0].approach = 2;
  assert.ok(!turn(s2, s2.heroes[0]).some(x => x.t === 'skill' && x.skill === 'counterspell'), 'not on a boss (as Shield Bash)');
});

ok('mana gem — like the healthstone: the best gem from the start, only the mage; below 35% mana eaten by itself, no turn time, once a fight', () => {
  const party = [mage(30, { spec: 'fire' }), { cls: 'priest', spec: 'holy', level: 30, race: 'human' }];
  const st = battle(party, 5), h = st.heroes[0];
  assert.deepEqual(plainOf(h.manaGem), { id: 'manaagate', name: 'Агат маны', min: 375, max: 425 });
  assert.equal(st.heroes[1].manaGem, undefined, 'BoP and Unique: only the mage itself');
  h.mana = Math.floor(h.maxMana * 0.30); const m0 = h.mana;
  B.mageClassic.gemUse(st, h); assert.equal(h.manaGem, null, 'eaten');
  assert.ok(h.mana >= m0 + Math.round(375 * h.manaUnit) - 1 && h.mana <= Math.min(h.maxMana, m0 + Math.round(425 * h.manaUnit)) + 1, 'the rank mana in game units: ' + (h.mana - m0));
  const s1 = battle(party, 6), h1 = s1.heroes[0]; h1.mana = Math.floor(h1.maxMana * 0.30);
  const ev1 = turn(s1, h1); assert.equal(h1.manaGem, null, 'eaten at the start of the own turn'); assert.ok(ev1.some(x => x.t === 'buff' && x.tgt === h1.id && x.fx === 'Агат маны'));
  h.mana = Math.floor(h.maxMana * 0.1); const before = h.mana; B.mageClassic.gemUse(st, h); assert.equal(h.mana, before, 'once a fight');
  const s2 = battle([mage(58, { spec: 'fire' })], 5); assert.equal(s2.heroes[0].manaGem.id, 'manaruby');
  const s3 = battle([mage(30, { spec: 'fire' })], 5), m3 = s3.heroes[0]; m3.mana = Math.floor(m3.maxMana * 0.5); B.mageClassic.gemUse(s3, m3); assert.ok(m3.manaGem, 'not above 35%');
  assert.equal(battle([mage(27)], 5).heroes[0].manaGem, undefined, 'no gem before 28');
});

ok('Mana Shield: in melee under blows with more than half mana; it absorbs physical damage only, 2 mana a point (Improved Mana Shield −10% a rank)', () => {
  const st = battle([mage(20, { spec: 'frost' })], 4, ['riverpawRunt']), h = st.heroes[0], e = st.enemies[0];
  e.near = h.id; e.approach = 0; e.aggro = h.id; e.threat[h.id] = 1e9; h.cd.frostnova = 20; h.cd.blink = 10; h.cd.polymorph = 0;
  const ev = turn(st, h); assert.ok(ev.some(x => x.t === 'skill' && x.skill === 'manashield'));
  const sh = h.effects.find(f => f.kind === 'shield' && f.drain); assert.ok(sh); assert.equal(sh.school, 'phys'); assert.equal(sh.drain, 2 * h.manaUnit);
  const hp = h.hp, mana = h.mana, amt = sh.amt;
  B.creatureSchools.damage(st, e, h, 1, { flat: 30, noMiss: true }); assert.equal(h.hp, hp, 'physical blow absorbed'); assert.ok(h.mana < mana, 'mana drained');
  assert.ok(Math.abs((mana - h.mana) - (amt - sh.amt) * sh.drain) < 1e-6);
  B.creatureSchools.damage(st, e, h, 1, { type: 'magic', flat: 30, noMiss: true, pure: true }); assert.ok(h.hp < hp, 'magic is not absorbed');
  const t2 = battle([mage(30, { spec: 'arcane', talents: { arcfocus: 5, impmissiles: 5, arcconc: 5, impmanashield: 2 } })], 4, ['riverpawRunt']); assert.deepEqual(t2.talentErrors, undefined);
  const m2 = t2.heroes[0], e2 = t2.enemies[0]; e2.near = m2.id; e2.approach = 0; e2.aggro = m2.id; e2.threat[m2.id] = 1e9; m2.cd.frostnova = 20; m2.cd.blink = 10; m2.cd.cone = 10;
  turn(t2, m2); const s2 = m2.effects.find(f => f.drain); assert.ok(s2, 'shield up'); assert.ok(Math.abs(s2.drain - 2 * 0.8 * m2.manaUnit) < 1e-9, 'Improved Mana Shield 2/2');
  const lo = battle([mage(20, { spec: 'frost' })], 4, ['riverpawRunt']), m3 = lo.heroes[0], e3 = lo.enemies[0];
  e3.near = m3.id; e3.approach = 0; e3.aggro = m3.id; e3.threat[m3.id] = 1e9; m3.cd.frostnova = 20; m3.cd.blink = 10; m3.mana = Math.floor(m3.maxMana * 0.4); m3.manaGem = null;
  assert.ok(!turn(lo, m3).some(x => x.t === 'skill' && x.skill === 'manashield'), 'not at half mana or less');
});

ok('Fire Ward and Frost Ward — like Shadow Ward: an enemy of that school hits the mage; shared cooldown; Improved Fire Ward / Frost Warding reflect', () => {
  const st = battle([mage(22, { spec: 'arcane' })], 4, ['skeletalMage']), h = st.heroes[0], e = st.enemies[0];
  e.near = null; e.approach = 0; e.aggro = h.id; e.threat[h.id] = 1e9; e.hp = e.maxHp = 1e5;
  const ev = turn(st, h); assert.ok(ev.some(x => x.t === 'skill' && x.skill === 'frostward'));
  const w = h.effects.find(f => f.kind === 'shield' && f.school === 'frost'); assert.ok(w); assert.equal(w.name, 'Защита от магии льда');
  assert.ok(h.cd.fireward > 0 && Math.abs(h.cd.fireward - h.cd.frostward) < 1e-9, 'one cooldown for both wards');
  const hp = h.hp; B.creatureSchools.damage(st, e, h, 1, { type: 'magic', flat: 40, noMiss: true, pure: true, school: 'frost' }); assert.equal(h.hp, hp, 'frost absorbed');
  B.creatureSchools.damage(st, e, h, 1, { flat: 40, noMiss: true }); assert.ok(h.hp < hp, 'a physical blow is not');
  w.reflect = 1; w.amt = 1000; const ehp = e.hp, hp2 = h.hp;
  B.creatureSchools.damage(st, e, h, 1, { type: 'magic', flat: 40, noMiss: true, school: 'frost' }); assert.equal(h.hp, hp2); assert.ok(e.hp < ehp, 'reflected to the caster');
  const t = battle([mage(30, { spec: 'frost', talents: { frostwarding: 2 } })], 4, ['skeletalMage']), m = t.heroes[0], x = t.enemies[0];
  x.near = null; x.approach = 0; x.aggro = m.id; x.threat[m.id] = 1e9; turn(t, m);
  const w2 = m.effects.find(f => f.kind === 'shield' && f.school === 'frost'); assert.ok(w2 && Math.abs(w2.reflect - 0.2) < 1e-9, 'Frost Warding 2/2: 20%');
  const none = battle([mage(22, { spec: 'arcane' })], 4, ['riverpawRunt']); none.enemies[0].aggro = none.heroes[0].id;
  assert.ok(!turn(none, none.heroes[0]).some(y => y.t === 'skill' && /ward$/.test(y.skill)), 'no ward against an enemy without that school');
});

ok('Remove Lesser Curse: an enemy curse on an ally comes off; the book-only spells never appear in a fight', () => {
  const st = battle([mage(20, { spec: 'fire' }), { cls: 'warrior', spec: 'prot', level: 20, race: 'human' }], 4), h = st.heroes[0], w = st.heroes[1];
  w.effects.push({ kind: 'dot', curse: true, mult: 0.3, sec: 10, src: st.enemies[0].id, name: 'Проклятие' });
  pulled(st);
  const ev = turn(st, h); assert.ok(ev.some(x => x.t === 'skill' && x.skill === 'removecurse')); assert.ok(!w.effects.some(f => f.curse));
  const quiet = ['conjurewater', 'conjurefood', 'slowfall', 'detectmagic', 'amplifymagic', 'dampenmagic', 'manaagate', 'manajade', 'manacitrine', 'manaruby'];
  for (const lv of [20, 40, 60]) for (const spec of ['fire', 'arcane', 'frost']) {
    const b = battle([mage(lv, { spec })], lv, ['riverpawRunt', 'riverpawRunt']); let g = 0, cast = new Set();
    while (!b.over && g++ < 800 / B.TURN_SEC) B.step(b).forEach(x => { if (x.t === 'skill') cast.add(x.skill); });
    for (const q of quiet) assert.ok(!cast.has(q), q + ' cast in a fight');
  }
});

ok('Dampen and Amplify Magic (owner 2026-12-19): before the fight by its make-up, as Classic advised; rank numbers, Magic Attunement, direct spells and heals only', () => {
  const party = (lv, extra) => [mage(lv, extra), { cls: 'priest', spec: 'holy', level: lv, race: 'human' }, { cls: 'warrior', spec: 'prot', level: lv, race: 'human' }];
  const mods = st => plainOf(st.heroes.filter(x => !x.pet && !x.dummy).map(x => { const f = x.effects.find(e => e.kind === "magicmod"); return f ? [f.name, f.taken, f.heal] : null; }));
  const amp30 = ['Усиление магии', 30, 60], damp30 = ['Ослабление магии', -20, -40];
  assert.deepEqual(mods(battle(party(30), 3)), [amp30, amp30, amp30], 'physical enemies and a healer: Amplify on everyone');
  assert.deepEqual(mods(battle(party(30), 3, ['murlocOracle', 'riverpawRunt'])), [damp30, damp30, amp30], 'a caster: Dampen, the tank with a healer — Amplify');
  const duo = lv => [mage(lv), { cls: 'warrior', spec: 'prot', level: lv, race: 'human' }];
  assert.deepEqual(mods(battle(duo(30), 3)), [null, null], 'no healer, physical enemies: nothing');
  assert.deepEqual(mods(battle(duo(30), 3, ['murlocOracle', 'riverpawRunt'])), [damp30, damp30], 'no healer: Dampen on the tank too');
  assert.deepEqual(mods(battle(party(15), 3)), [null, null, null], 'Amplify from 18');
  assert.deepEqual(mods(battle(party(15), 3, ['murlocOracle', 'riverpawRunt'])), [['Ослабление магии', -10, -20], ['Ослабление магии', -10, -20], null]);
  const att = battle(party(30, { spec: 'arcane', talents: { arcfocus: 5, arcconc: 5, magicattune: 2 } }), 3, ['murlocOracle', 'riverpawRunt']);
  assert.deepEqual(att.talentErrors, undefined); assert.deepEqual(mods(att)[0], ['Ослабление магии', -30, -60], 'Magic Attunement +50%');
  const st = battle(party(30), 3, ['murlocOracle', 'riverpawRunt']), [h, p, w] = st.heroes, o = st.enemies[0];
  st.rnd = () => 0.99; for (const x of [h, w]) { x.resist = {}; x.hp = x.maxHp = 1e5; x.effects = x.effects.filter(f => f.kind !== 'shield'); }
  const hit = (x, opt) => { const hp = x.hp; B.creatureSchools.damage(st, o, x, 1, Object.assign({ type: 'magic', noCrit: true, flat: 100, school: 'nature' }, opt)); return hp - x.hp; };
  assert.equal(hit(h), 80, 'Dampen: a direct spell −20'); assert.equal(hit(w), Math.round(130 * (w.stanceTaken || 1)), 'Amplify: +30 (before the stance)');
  assert.equal(hit(h, { dot: true }), 100, 'DoT ticks unchanged');
  assert.equal(M.magicHeal(p, h, {}), -40); assert.equal(M.magicHeal(p, w, {}), 60);
  assert.equal(M.magicHeal(p, w, { hot: true }), 0, 'HoT ticks unchanged'); assert.equal(M.magicHeal(p, w, { noCrit: true }), 0, 'leech and self-heals unchanged');
  assert.equal(M.magicHeal(o, w, {}), 0, 'enemy heals unchanged');
  assert.ok(B.SKILLS.amplifymagic.text.length <= 100 && B.SKILLS.dampenmagic.text.length <= 100);
});

delete B.ENCOUNTERS.__mg;
ok('the main spell stays in the school of the spec; an immune target gets another; Improved Counterspell adds 4 s after the lock', () => {
  B.ENCOUNTERS.__mg = { name: 'mg', place: 'mg', type: 'solo', size: 1, level: 20, enemies: [] };
  const casts = (spec, level, tune) => { const k = {}; for (let s = 1; s <= 4; s++) { const st = battle([mage(level, { spec })], s, ['skeletalHorror']), h = st.heroes[0], e = st.enemies[0]; e.maxHp *= 6; e.hp = e.maxHp; h.maxHp *= 20; h.hp = h.maxHp; if (tune) tune(st, h, e);
    let g = 0; while (!st.over && g++ < 120 / B.TURN_SEC) { h.mana = h.maxMana; B.step(st).forEach(x => { if (x.t === 'skill' && x.src === h.id) k[x.skill] = (k[x.skill] || 0) + 1; }); } } return k; };
  for (const L of [12, 24, 30]) { const k = casts('frost', L); assert.ok(k.frostbolt > 10, L + ': ' + JSON.stringify(k)); assert.ok(!k.fireball && !k.scorch, L + ': ' + JSON.stringify(k)); }
  const a = casts('arcane', 24); assert.ok(a.missiles > (a.fireball || 0) + (a.frostbolt || 0), JSON.stringify(a));
  const im = casts('frost', 24, (st, h, e) => { e.immune = { frost: true }; }); assert.ok((im.fireball || im.missiles) > 10 && !im.frostbolt, JSON.stringify(im));
  const lock = rank => { const st = battle([mage(30, { spec: 'arcane' })], 3, ['pillager']), h = st.heroes[0], e = st.enemies[0]; h.wt = { impcounter: rank }; h.hp = h.maxHp *= 20; e.hp = e.maxHp *= 20; let g = 0;
    while (g++ < 80 / B.TURN_SEC) { const ev = B.step(st); if (ev.some(x => x.t === 'skill' && x.skill === 'counterspell')) return Math.round(e.effects.find(f => f.kind === 'silence').sec); } return null; };
  assert.equal(lock(2) - lock(0), 4);
});
ok('a pack of three or more with Blizzard learned: Blizzard at once, no Polymorph and no Frostbolt at each one that comes (owner 2026-12-28); two enemies and level 19 as before', () => {
  const seen = (spec, level, n) => { const c = {}; let first = null; for (let seed = 1; seed <= 6; seed++) { const st = battle([mage(level, { spec })], seed, Array(n).fill('riverpawRunt')), h = st.heroes[0]; h.hp = h.maxHp *= 20; st.enemies.forEach(e => { e.hp = e.maxHp *= 20; }); let g = 0;
    while (g++ < 10 * ROUND && !st.over) for (const x of B.step(st)) if (x.t === 'skill' && x.src === h.id) { c[x.skill] = (c[x.skill] || 0) + 1; first = first || x.skill; } } return { c, first }; };
  for (const spec of ['frost', 'fire', 'arcane']) for (const size of [3, 5]) { const r = seen(spec, 24, size), at = spec + ' x' + size + ' ' + JSON.stringify(r); assert.ok(r.c.blizzard >= 6, at); assert.ok(!r.c.polymorph, at); assert.notEqual(r.first, 'frostbolt', at); }
  assert.ok(seen('frost', 24, 2).c.polymorph > 0, 'two enemies: one is polymorphed'); assert.ok(!seen('frost', 24, 2).c.blizzard);
  assert.ok(seen('frost', 19, 3).c.polymorph > 0, 'no Blizzard before level 20: Polymorph stays');
});
ok('a polymorphed enemy does not forbid Frost Nova: it freezes the attacker and leaves the sheep alone', () => {
  const st = battle([mage(18)], 3), h = st.heroes[0], [a, b] = st.enemies; st.enemies.forEach(e => { e.hp = e.maxHp = 1e6; e.approach = 0; e.near = h.id; e.aggro = h.id; e.atk = 0.01; });
  b.effects.push({ kind: 'stun', brk: true, poly: true, sec: 60, src: h.id, name: 'x', icon: 'x' }); h.hp = h.maxHp = 1e6; h.mana = h.maxMana;
  let nova = false; for (let i = 0; i < 6 * ROUND && !nova; i++) nova = B.step(st).some(x => x.t === 'skill' && x.skill === 'frostnova');
  assert.ok(nova, 'cast'); assert.ok(a.effects.some(f => f.kind === 'root'), 'the attacker is frozen'); assert.ok(b.effects.some(f => f.poly) && !b.effects.some(f => f.kind === 'root'), 'the sheep stays');
});
ok('in a party the tank takes three enemies first and only then comes Blizzard; four enemies or Improved Blizzard: at once', () => {
  const run = (size, held, talent) => { const st = battle([mage(30, { spec: 'frost' }), { cls: 'warrior', spec: 'prot', level: 30, race: 'human' }], 3, Array(size).fill('riverpawRunt')), [h, tank] = st.heroes, seen = {};
    st.heroes.concat(st.enemies).forEach(x => { x.hp = x.maxHp = 1e6; }); h.wt = Object.assign({}, h.wt, { impblizzard: talent || 0 });
    for (let i = 0; (st.sec || 0) < 30 && i < 5000; i++) { h.mana = h.maxMana; st.enemies.forEach(e => { e.threat = { [h.id]: held ? 0 : 6e5, [tank.id]: 1e6 }; e.aggro = tank.id; });
      B.step(st).forEach(x => { if (x.t === 'skill' && x.src === h.id) seen[x.skill] = (seen[x.skill] || 0) + 1; }); } return seen; };
  const loose = run(3), held = run(3, true), four = run(4), slow = run(3, false, 3);
  assert.ok(!loose.blizzard, 'the tank does not lead by half: ' + JSON.stringify(loose)); assert.ok(held.blizzard > 0, 'held: ' + JSON.stringify(held));
  assert.ok(four.blizzard > 0, 'four: ' + JSON.stringify(four)); assert.ok(slow.blizzard > 0, 'Improved Blizzard: ' + JSON.stringify(slow));
});
ok('Scorch: the stacks of Improved Scorch on a boss, alone on any long target; in a party Fireball on the others, Scorch only finishes', () => {
  const run = (boss, alone, hp) => { const party = [mage(30, { spec: 'fire' })].concat(alone ? [] : [{ cls: 'warrior', spec: 'prot', level: 30, race: 'human' }]), st = battle(party, 3), h = st.heroes[0], seen = {};
    h.wt = Object.assign({}, h.wt, { impscorch: 3 }); h.skills = h.skills.filter(s => !['fireblast', 'polymorph', 'frostnova', 'pyroblast'].includes(s)); st.heroes.forEach(x => { x.hp = x.maxHp = 1e6; }); st.enemies.forEach(e => { e.boss = boss; e.maxHp = 1e6; });
    for (let i = 0; (st.sec || 0) < 20 && i < 5000 && !st.over; i++) { h.mana = h.maxMana; st.enemies.forEach(e => { e.hp = hp; }); B.step(st).forEach(x => { if (x.t === 'skill' && x.src === h.id) seen[x.skill] = (seen[x.skill] || 0) + 1; }); } return seen; };
  const trash = run(false, false, 1e6), boss = run(true, false, 1e6), solo = run(false, true, 1e6), low = run(false, false, 20);
  assert.ok(!trash.scorch && trash.fireball > 2, 'party: ' + JSON.stringify(trash)); assert.ok(boss.scorch >= 5 && boss.fireball > 0, 'boss: ' + JSON.stringify(boss));
  assert.ok(solo.scorch >= 3, 'alone: ' + JSON.stringify(solo)); assert.ok(low.scorch > 0 && !low.fireball, 'finishes: ' + JSON.stringify(low));
});
console.log('mage classic passed: ' + n);
