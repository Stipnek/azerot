'use strict';
// Э7 (owner 2026-12-17): the hunter on Classic 1.12 — trainer list and ranks to 60, three talent trees, one AI, durations in seconds, and the
// hunter pet: Growl (Classic threat ranks) only on an enemy that does not hit the tank, Revive Pet instead of the pet coming back by itself,
// the Beast Mastery talents on the pet (1.12 has no pet talents). Expected numbers come from src/generated/classic-spells.json and the
// talent snapshot (scripts/data/classic-hunter-talents.json), not from the AI.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const B = require('./lib_engine_load.cjs')();
const H = B.hunterClassic, C = B.classic, SP = B.CLASSIC_SPELLS;
let n = 0; const ok = (name, f) => { f(); n++; console.log('ok', name); };
const bow = { dmg: [6, 12], speed: 2.8, weaponType: 'bow', twoHand: false };
B.ENCOUNTERS.__hu = { name: 'hu', place: 'hu', type: 'solo', size: 1, level: 20, enemies: ['riverpawRunt', 'riverpawRunt'] };
const battle = (party, seed, enemies) => { B.ENCOUNTERS.__hu.level = party[0].level; if (enemies) B.ENCOUNTERS.__hu.enemies = enemies; return B.createBattle({ encounter: '__hu', level: party[0].level, main: party[0].cls, seed: seed || 7, party }); };
const hunter = (level, extra) => Object.assign({ cls: 'hunter', spec: 'mm', level, main: true, race: 'dwarf', pet: 'wolf', weapons: { ranged: bow } }, extra || {});
const rank = (k, l) => C.spellRank(SP[k].ranks, l);
const plainOf = x => JSON.parse(JSON.stringify(x)); /* arrays from the engine's context: compare as plain data */

ok('trainer list: Classic levels (MaNGOS npc_trainer), the same for every spec; talent abilities only from talents', () => {
  const want = { raptor: 1, serpent: 4, monkey: 4, arcshot: 6, huntersmark: 6, steady: 8, hawk: 10, revivepet: 10, mendpet: 12, wingclip: 12, distract: 12,
    scarebeast: 14, mongoose: 16, immotrap: 16, multishot: 18, disengage: 20, freezetrap: 20, cheetah: 20, scorpid: 22, rapidfire: 26, frosttrap: 28, feign: 30,
    explotrap: 34, volley: 40, wild: 46 };
  assert.deepEqual(Object.fromEntries(H.TRAINER), want);
  for (const spec of ['mm', 'bm', 'surv']) assert.deepEqual([...B.CLASSES.hunter.specs[spec].skills], Object.keys(want), spec);
  for (const id of ['aimed', 'scatter', 'trueshot', 'intimidation', 'bwrath', 'deterrence', 'counterattack', 'wyvern']) assert.ok(!(id in want), id);
  const st = battle([hunter(40, { main: false })]), h = st.heroes[0];
  assert.ok(['aimed', 'scatter', 'trueshot'].every(id => h.skills.includes(id)), 'Marksmanship companion line at 40');
  for (const id of Object.keys(want)) assert.equal(B.SKILLS[id].name.length > 0, true);
  assert.equal(B.SKILLS.steady.name, 'Шокирующий выстрел'); assert.equal(B.SKILLS.wyvern.name, 'Жало виверны'); /* ruRU Classic (Wowhead locale 7) */
});

ok('ranks: shots are the weapon blow + the rank number (Raptor 8 ranks, Aimed 6); Aspect of the Hawk and Hunter\'s Mark add ranged attack power', () => {
  assert.equal(SP.raptor.ranks.length, 8); assert.equal(SP.aimed.ranks.length, 6); assert.equal(rank('raptor', 60).bonus.base, SP.raptor.ranks[7].bonus.base);
  assert.equal(rank('hawk', 20).rap, 35); assert.equal(rank('huntersmark', 6).rap, 20); assert.equal(rank('revivepet', 10).health, 15);
  const st = battle([hunter(20)]), h = st.heroes[0], e = st.enemies[0];
  const hawk = h.effects.find(f => f.kind === 'aspect'); assert.equal(hawk.rap, 35);
  assert.equal(H.rank(h, 'serpent'), null, 'Serpent Sting is a spell rank (spellBook), not a hunter rank');
  const blow = tgt => B.classicHit({ rnd: () => 0 }, h, {}, tgt);
  const ap = h.classic.rap + 35, plainT = { effects: [] }, marked = { effects: [{ kind: 'hmark', rap: 20, sec: 120, src: h.id }] };
  assert.ok(Math.abs(blow(plainT) - (6 + ap / 14 * 2.8)) < 1e-9, 'normalized bow 2.8 with Aspect of the Hawk');
  assert.ok(Math.abs(blow(marked) - blow(plainT) - 20 / 14 * 2.8) < 1e-9, 'Hunter\'s Mark: +20 ranged attack power against the marked target');
});

ok('mana: Efficiency −2% a rank on shots and stings, Improved Revive Pet −20% a rank (talent snapshot)', () => {
  const st = battle([hunter(30, { spec: 'mm', talents: { efficiency: 5 } })]), h = st.heroes[0];
  const base = B.manaCostOf(h, 'arcshot'); assert.ok(base > 0);
  assert.ok(Math.abs(H.manaCost(h, 'arcshot') - base * 0.9) < 1e-9);
  assert.equal(H.manaCost(h, 'mendpet'), B.manaCostOf(h, 'mendpet'), 'Mend Pet is not a shot');
});

ok('Growl: Classic threat ranks 50/65/110/170/240/320/415, never on an enemy the tank holds; without a tank the pet is the tank', () => {
  const pets = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src/generated/classic-pets.json'), 'utf8')).spells;
  assert.deepEqual(pets.pgrowl.ranks.map(r => r.threat), [50, 65, 110, 170, 240, 320, 415]);
  assert.deepEqual(pets.pgrowl.ranks.map(r => r.level), [1, 10, 20, 30, 40, 50, 60]);
  for (let seed = 1; seed <= 12; seed++) {
    const st = battle([{ cls: 'warrior', spec: 'prot', level: 20, main: true }, hunter(20, { main: false })], seed), tank = st.heroes[0], pet = st.pets[0];
    let g = 0;
    while (!st.over && g++ < 120 / B.TURN_SEC) {
      const before = Object.fromEntries(st.enemies.map(e => [e.id, e.aggro]));
      B.step(st);
      for (const ev of st.events) if (ev.t === 'debuff' && st.current === pet.id && st.events.some(x => x.t === 'skill' && x.skill === 'pgrowl')) assert.notEqual(before[ev.tgt], tank.id, 'growled an enemy held by the tank');
    }
  }
  const solo = battle([hunter(20)], 3); let growls = 0, g = 0;
  while (!solo.over && g++ < 120 / B.TURN_SEC) { B.step(solo); growls += solo.events.filter(x => x.t === 'skill' && x.skill === 'pgrowl').length; }
  assert.ok(growls > 0, 'solo: the pet growls');
});

ok('Revive Pet: no coming back by itself; the hunter casts it (10 s, all base mana), the pet returns with 15% (+15% a rank of Improved Revive Pet)', () => {
  for (const [imp, pct] of [[0, 15], [2, 45]]) {
    const st = battle([hunter(30, { spec: 'bm', talents: imp ? { endurance: 5, imprevive: 2 } : {} })], 5), h = st.heroes[0], pet = st.pets[0];
    st.enemies.forEach(e => { e.maxHp = e.hp = 1e6; });
    pet.hp = 0; let g = 0, revived = false;
    while (!st.over && g++ < 80 / B.TURN_SEC && !revived) { B.step(st); if (st.events.some(x => x.t === 'skill' && x.src === h.id && x.skill === 'revivepet')) revived = true; else if (st.current !== h.id) assert.ok(pet.hp <= 0 || revived, 'no auto-revive'); }
    assert.ok(revived, 'cast'); assert.equal(pet.hp > 0, true);
    const again = battle([hunter(30, { spec: 'bm', talents: imp ? { endurance: 5, imprevive: 2 } : {} })], 5), h2 = again.heroes[0], p2 = again.pets[0];
    p2.hp = 0; p2.dead = true; h2.mana = h2.maxMana; const m0 = h2.mana;
    assert.ok(H.revive(again, h2, p2)); assert.equal(p2.hp, Math.round(p2.maxHp * pct / 100), 'returns with ' + pct + '%');
    assert.ok(Math.abs(m0 - h2.mana - B.manaCostOf(h2, 'revivepet') * (1 - 0.2 * imp)) < 1e-6, 'mana: all base mana, −20% a rank');
  }
  assert.equal(battle([hunter(9)], 5).pets.length, 0, 'no pet before 10: Tame Beast is the level-10 class quest (owner 2026-12-17)');
});

ok('Beast Mastery talents on the pet: Endurance Training +3% health, Thick Hide +10% armor, Unleashed Fury +4% damage, Ferocity +3% crit, Bestial Discipline +10% focus a rank', () => {
  const plain = battle([hunter(40, { spec: 'bm' })]).pets[0];
  const t = battle([hunter(40, { spec: 'bm', talents: { endurance: 5, thickhide: 3, imprevive: 2, unleashedfury: 5, ferocity: 5, bestialdisc: 2 } })]).pets[0];
  assert.equal(t.maxHp, Math.round(plain.maxHp * 1.15)); assert.equal(t.armorValue, Math.round(plain.armorValue * 1.3));
  assert.ok(Math.abs(t.petDmg - 1.2) < 1e-9); assert.ok(Math.abs(t.crit - plain.crit - 0.15) < 1e-9); assert.ok(Math.abs(t.focusMul - 1.2) < 1e-9);
});

ok('before the fight (first turn, free): Wyvern Sting puts a second enemy to sleep, damage wakes it, the wake poison is the rank number over its seconds', () => {
  const st = battle([hunter(40, { spec: 'surv', main: false })], 9), h = st.heroes[0];
  assert.ok(h.skills.includes('wyvern'));
  let g = 0;
  while (!st.over && g++ < 20 / B.TURN_SEC && !h.openerDone) B.step(st);
  const slept = st.enemies.find(e => e.effects.some(f => f.sleep));
  assert.ok(slept, 'a second enemy sleeps'); {
    const r = rank('wyvern', 40); const f = slept.effects.find(x => x.sleep);
    assert.equal(f.sec, r.secs); assert.equal(f.wake.flat, r.over.base);
    B.creatureSchools.damage(st, h, slept, 1, { flat: 1, type: 'magic', skill: 'arcshot' });
    assert.ok(!slept.effects.some(x => x.sleep), 'damage wakes'); assert.ok(slept.hp <= 0 || slept.effects.some(x => x.kind === 'dot' && x.skill === 'wyvern' && x.flat === r.over.base));
  }
  assert.ok(st.enemies.some(e => e.effects.some(f => f.src === h.id)) || st.over, 'a trap or a sting landed');
});

ok('Deterrence: +25% dodge and parry (19263) for 10 s; Counterattack opens after a parry, Mongoose Bite after a dodge', () => {
  const r = rank('deterrence', 30); assert.equal(r.dodge, 25); assert.equal(r.parry, 25); assert.equal(r.secs, 10);
  const st = battle([hunter(30, { spec: 'surv', talents: { humanoidslaying: 3, monsterslaying: 2, savagestrikes: 2, impwingclip: 3, survivalist: 5, deterrence: 1, clevertraps: 2, surefooted: 2, counterattack: 1 } })]), h = st.heroes[0];
  assert.ok(h.skills.includes('deterrence') && h.skills.includes('counterattack') && h.skills.includes('mongoose'));
  const e = st.enemies[0]; h.dodgeBase = 0; h.parryBase = 1; h.classic.main = { type: 'sword1', speed: 2, min: 10, max: 20 }; /* parry needs a weapon in hand (Classic) */
  st.test = true; B.creatureSchools.damage(st, e, h, 1, {}); assert.equal(h.counterAt, 5);
  h.parryBase = 0; h.dodgeBase = 1; B.creatureSchools.damage(st, e, h, 1, {}); assert.equal(h.mongooseAt, 5);
});

ok('shots and stings need a ranged weapon (Classic «Requires Ranged Weapon»): without one the hunter never casts them', () => {
  const st = battle([hunter(20, { weapons: {} })], 4), h = st.heroes[0]; let g = 0;
  while (!st.over && g++ < 120 / B.TURN_SEC) { B.step(st); for (const ev of st.events) if (ev.t === 'skill' && ev.src === h.id) assert.ok(!H.CONFIG.needRanged.includes(ev.skill), ev.skill); }
});

ok('every spec shoots (Classic: no hunter fights in melee by choice); Aspect of the Hawk for each of them', () => {
  for (const spec of ['mm', 'bm', 'surv']) { const h = battle([hunter(20, { spec })]).heroes[0]; assert.ok(h.classic.shoots, spec); assert.ok(h.effects.some(f => f.kind === 'aspect' && f.rap === 35), spec); }
});

ok('Deterrence of a shooting Survival hunter: when an enemy beats him below half of the health', () => {
  const st = battle([hunter(30, { spec: 'surv', pet: null, talents: { humanoidslaying: 3, monsterslaying: 2, savagestrikes: 2, impwingclip: 3, survivalist: 5, deterrence: 1 } })]), h = st.heroes[0]; let used = false, g = 0;
  st.enemies.forEach(e => { e.maxHp = e.hp = 1e6; });
  while (!st.over && g++ < 40 / B.TURN_SEC && !used) { h.hp = Math.round(h.maxHp * 0.45); B.step(st); used = st.events.some(ev => ev.t === 'skill' && ev.src === h.id && ev.skill === 'deterrence'); st.events.length = 0; }
  assert.ok(used);
});

ok('Scorpid Sting only on a boss, Serpent Sting on the others; Arcane Shot only above half of the mana', () => {
  const used = (prep, key) => { const st = battle([hunter(24)], 5), h = st.heroes[0], seen = new Set(); h.maxHp = h.hp = 1e7; st.enemies.forEach(e => { e.maxHp = e.hp = 1e6; }); let g = 0;
    while (!st.over && g++ < 40 / B.TURN_SEC) { prep(st, h); B.step(st); for (const ev of st.events) if (ev.t === 'skill' && ev.src === h.id) seen.add(ev.skill); st.events.length = 0; } return key.map(k => seen.has(k)); };
  const full = h => { h.mana = h.maxMana; }, keys = ['scorpid', 'serpent', 'arcshot'];
  assert.deepEqual(used((st, h) => full(h), keys), [false, true, true], 'ordinary enemies');
  assert.equal(used((st, h) => { full(h); st.enemies.forEach(e => { e.boss = true; }); }, keys)[0], true, 'a boss');
  assert.equal(used((st, h) => { h.mana = Math.round(h.maxMana * 0.45); }, keys)[2], false, 'the mana is kept for the stings and Multi-Shot');
});

ok('talent trees: the three Classic tabs, companion lines valid at every level', () => {
  const snap = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'classic-hunter-talents.json'), 'utf8'));
  for (const spec of ['bm', 'mm', 'surv']) {
    const R = B.specTalents.rules('hunter', spec), mine = snap.talents.filter(t => t.tree === spec);
    assert.equal(R.TREE.length, mine.length, spec);
    for (const t of mine) { const node = R.TREE.find(x => x.en === t.name); assert.ok(node, t.name); assert.equal(node.tier, t.tier); assert.equal(node.max, t.ranks.length, t.name); assert.equal(node.ru, t.ru, t.name); }
    assert.ok(R.validate(R.line(60), 60).ok);
  }
});

ok('pet families (owner 2026-12-17, PET-01): Turtle, Cat, Wolf, Owl on one body with the 1.12 family modifiers and their own Classic skills', () => {
  const fam = { turtle: [0, 13, -10], cat: [-2, 0, 10], wolf: [0, 5, 0], owl: [0, 0, 7] }; /* scripts/data/classic-pet-families.json (warcraft.wiki.gg) */
  for (const [k, [hp, ar, dm]] of Object.entries(fam)) {
    const p = C.pet(k, 40);
    assert.deepEqual([p.mods.hp, p.mods.armor, p.mods.dmg], [hp, ar, dm], k);
    assert.equal(p.entry, 1, k + ': pet_levelstats entry 1');
  }
  assert.ok(C.pet('turtle', 40).armor > C.pet('cat', 40).armor && C.pet('cat', 40).maxDamage > C.pet('turtle', 40).maxDamage, 'turtle armor, cat damage');
  assert.deepEqual(Object.fromEntries(['turtle', 'cat', 'wolf', 'owl'].map(k => [k, [...B.PETS[k].skills]])),
    { turtle: ['pgrowl', 'pbite', 'pshell'], cat: ['pgrowl', 'pbite', 'pclaw', 'pprowl'], wolf: ['pgrowl', 'pbite', 'phowl'], owl: ['pgrowl', 'pclaw', 'pscreech'] });
  assert.equal(battle([hunter(14, { pet: 'turtle' })], 5).pets.length, 0, 'a turtle from 15 (Oasis Snapjaw)');
  const sh = C.petSpellRank('pshell', 20), pr = C.petSpellRank('pprowl', 50), sc = C.petSpellRank('pscreech', 24);
  assert.deepEqual([sh.taken, sh.slower, sh.secs, sh.cd, pr.pct, sc.ap, sc.secs], [50, 43, 12, 180, 50, 50, 4], 'Shell Shield 26064, Prowl 24453, Screech 24577');
  /* Shell Shield below half health: damage taken x0.5; Prowl: the first attack +%; Screech: −attack power of the enemies near the owl */
  const t = battle([hunter(20, { pet: 'turtle' })], 5), tp = t.pets[0]; tp.hp = Math.round(tp.maxHp * 0.4); for (let i = 0; i < 2 / B.TURN_SEC; i++) B.petAct(t, tp); /* 2 s */
  assert.ok(tp.effects.some(f => f.kind === 'wall' && f.mult === 0.5 && f.shell === 1.43 && f.sec === 12), 'Shell Shield');
  const c = battle([hunter(50, { pet: 'cat' })], 5); assert.equal(c.pets[0].prowl, 50, 'Prowl on before the fight');
  B.petAct(c, c.pets[0]); assert.equal(c.pets[0].prowl, undefined, 'spent on the first attack');
  const o = battle([hunter(24, { pet: 'owl' })], 5), op = o.pets[0]; o.enemies.forEach(e => { e.aggro = op.id; }); B.petAct(o, op);
  assert.ok(o.enemies.every(e => e.effects.some(f => f.kind === 'taint' && f.screech && f.ap === 50)), 'Screech on the enemies the owl holds');
});

ok('traps before the fight: the player\'s choice (Отряд), Frost Trap 28 slows every enemy but a boss; no choice — the automatic pick', () => {
  assert.deepEqual([...H.TRAPS], ['immotrap', 'freezetrap', 'frosttrap', 'explotrap']);
  const fr = rank('frosttrap', 28); assert.deepEqual([fr.spell, fr.secs, fr.slow, fr.mana], [13809, 30, 60, 60]);
  const run = (trap, lv) => { const st = battle([hunter(lv || 34, { trap })], 5); let g = 0; while (!st.heroes[0].openerDone && g++ < 100 / B.TURN_SEC) B.step(st); return st; };
  const f = run('frosttrap'); assert.ok(f.enemies.every(e => e.effects.some(x => x.kind === 'slow' && x.move && x.slowPct === 60 && x.name === B.SKILLS.frosttrap.name)), 'Frost Trap');
  const z = run('freezetrap'); assert.equal(z.enemies.filter(e => e.effects.some(x => x.freeze)).length, 1, 'Freezing Trap: one enemy');
  const i = run('immotrap'); assert.ok(i.enemies.some(e => e.effects.some(x => x.skill === 'immotrap')), 'Immolation Trap');
  const traps = H.TRAPS.map(t => B.SKILLS[t].name), none = run('none'); assert.ok(none.enemies.every(e => !e.effects.some(x => traps.includes(x.name))), 'no trap');
  const early = run('explotrap', 20); assert.ok(early.enemies.every(e => !e.effects.some(x => x.skill === 'explotrap')), 'not before 34');
});

ok('owner 2026-12-17: Distracting Shot pulls an enemy off a healer, never off the tank; Aspect of the Wild against a nature boss; Scorpid Sting and Cheetah ranks', () => {
  assert.deepEqual(plainOf(SP.distract.ranks).map(r => [r.level, r.threat, r.cd]), [[12, 110, 8], [20, 160, 8], [30, 250, 8], [40, 350, 8], [50, 465, 8], [60, 600, 8]]);
  assert.deepEqual(plainOf(SP.scorpid.ranks).map(r => [r.level, r.stat, r.secs]), [[22, 20, 20], [32, 29, 20], [42, 45, 20], [52, 68, 20]]);
  assert.deepEqual(plainOf(SP.wild.ranks).map(r => [r.level, r.resist]), [[46, 45], [56, 60]]);
  assert.deepEqual(plainOf(SP.cheetah.ranks).map(r => [r.level, r.speed]), [[20, 30]]);
  const pull = (holder) => {
    const st = battle([{ cls: holder.cls, spec: holder.spec, level: 20, main: true }, hunter(20, { main: false, pet: null })], 3), x = st.heroes[0], h = st.heroes.find(u => u.cls === 'hunter');
    h.openerDone = true; const e = st.enemies[0]; st.enemies.slice(1).forEach(f => { f.hp = 0; });
    e.threat = { [x.id]: 50 }; e.aggro = x.id; e.near = x.id; H.turn(st, h);
    return { used: !!h.cd.distract, threat: e.threat[h.id] || 0 };
  };
  const healer = pull({ cls: 'priest', spec: 'holy' }); assert.ok(healer.used, 'shot at the enemy hitting the priest'); assert.equal(healer.threat, 160);
  const tank = pull({ cls: 'warrior', spec: 'prot' }); assert.ok(!tank.used, 'the tank\'s enemy is left alone');
  B.ENEMIES.__natureBoss = Object.assign({}, B.ENEMIES.murlocOracle, { boss: true, school: 'nature' });
  const w = battle([hunter(46), { cls: 'priest', spec: 'holy', level: 46, main: false }], 1, ['__natureBoss']);
  const hu = w.heroes[0], pr = w.heroes[1];
  assert.ok(hu.effects.some(f => f.name === B.SKILLS.wild.name) && !hu.effects.some(f => f.name === B.SKILLS.hawk.name), 'Wild instead of Hawk');
  assert.equal(pr.resist.nature, 45, 'party nature resistance + rank');
  const plain = battle([hunter(46)], 1, ['riverpawRunt']); assert.ok(plain.heroes[0].effects.some(f => f.name === B.SKILLS.hawk.name), 'Hawk otherwise');
  delete B.ENEMIES.__natureBoss; B.ENCOUNTERS.__hu.enemies = ['riverpawRunt', 'riverpawRunt'];
});

ok('X28: Scare Beast — like Polymorph and Shackle (X26), never on a beast with a hero DoT (damage would break it at once)', () => {
  const run = dot => { const st = battle([hunter(20)], 7, ['timberWolf', 'timberWolf']), h = st.heroes[0], [a, b] = st.enemies;
    for (const e of [a, b]) { e.near = null; e.approach = 2; e.hp = e.maxHp = 5000; } a.hp = 4000;
    if (dot) b.effects.push({ kind: 'dot', mult: 1, sec: 15, dur: 15, src: h.id, skill: 'serpent', name: 'Укус змеи' });
    h.openerDone = true; const ev = [];
    for (let i = 0; i < 2 / B.TURN_SEC; i++) { st.heroes.forEach(x => { x.tm = x === h ? 2000 : 0; }); (st.pets || []).forEach(x => { x.tm = 0; }); st.enemies.forEach(e => { e.tm = 0; }); ev.push(...B.step(st)); } /* 2 s: the 1.5 s cast */
    return ev.filter(x => (x.t === 'skill' || x.t === 'cast') && (x.src || x.id) === h.id).map(x => x.skill); };
  assert.ok(run(false).includes('scarebeast'), 'without a DoT the hunter scares the second beast as before');
  assert.ok(!run(true).includes('scarebeast'), 'no Scare Beast on a beast with a hero DoT');
});

ok('Spirit Bond: every 10 s the hunter and the pet get 1% of their health a rank back, only while the pet lives (talent snapshot)', () => {
  const healed = (rank, alive) => { const st = battle([hunter(40, { spec: 'bm', talents: Object.assign({ endurance: 5, thickhide: 3, imprevive: 2, unleashedfury: 5, ferocity: 5 }, rank ? { spiritbond: rank } : {}) })], 7, ['timberWolf']), h = st.heroes[0], pet = st.pets[0], out = {};
    st.enemies.forEach(e => { e.hp = e.maxHp = 1e6; e.atk = 0; }); h.maxHp = 10000; h.hp = 3000; if (alive) { pet.maxHp = 10000; pet.hp = 3000; }
    for (let i = 0; i < 400; i++) { if (!alive) pet.hp = 0; for (const e of B.step(st)) if (e.t === 'heal' && e.fx === 'Узы духа') (out[e.tgt] = out[e.tgt] || []).push(e.amt); }
    return { out, me: h.id, pet: pet.id }; };
  const two = healed(2, true); assert.deepEqual([two.out[two.me][0], two.out[two.pet][0]], [200, 200], JSON.stringify(two));
  const one = healed(1, true); assert.equal(one.out[one.me][0], 100);
  assert.deepEqual(healed(0, true).out, {}, 'not learned'); assert.deepEqual(healed(2, false).out, {}, 'the pet is dead');
});

ok('in a party a hunter with Aimed Shot leaves Arcane Shot out: Aimed, Multi-Shot, Serpent Sting (Classic rotation); alone Arcane Shot stays', () => {
  const run = party => { const seen = {}, st = battle(party, 3, ['riverpawRunt']), h = st.heroes[0], tank = st.heroes.find(x => x.role === 'tank'); st.heroes.concat(st.enemies).forEach(x => { x.hp = x.maxHp = 1e6; });
    for (let i = 0; (st.sec || 0) < 60 && i < 5000; i++) { h.mana = h.maxMana; if (tank) st.enemies.forEach(e => { e.threat[tank.id] = 1e7; }); B.step(st).forEach(x => { if (x.t === 'skill' && x.src === h.id) seen[x.skill] = (seen[x.skill] || 0) + 1; }); } return seen; };
  const mm = hunter(30, { main: false }), group = run([mm, { cls: 'warrior', spec: 'prot', level: 30, race: 'human' }]), alone = run([mm]);
  assert.ok(group.aimed > 2 && group.multishot > 2 && group.serpent > 0 && !group.arcshot, JSON.stringify(group)); assert.ok(alone.arcshot > 0, JSON.stringify(alone));
});
console.log('Hunter Classic passed:', n, 'groups');
