'use strict';
// STAT-01 Э7 step K2: pets on Classic 1.12 bodies and spell ranks (docs/evidence/stat-01-pets-2026-12-16.md).
// Expected numbers are copied from MaNGOS Zero pet_levelstats at commit 325948a and worked out by hand from Pet.cpp
// InitStatsForLevel and StatSystem.cpp Pet::Update* at b7fface; spell numbers from the snapshots in scripts/data/.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const load = require('./lib_engine_load.cjs');
const B = load();

const root = path.resolve(__dirname, '..');
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');
const data = JSON.parse(read('src/generated/classic-pets.json'));
const C = vm.runInThisContext(read('src/core/classic-stats.js'), { filename: 'src/core/classic-stats.js' })(
  JSON.parse(read('src/generated/classic-stats.json')), JSON.parse(read('src/generated/classic-creatures.json')), data);
const near = (a, e, m, eps = 1e-6) => assert.ok(Math.abs(a - e) < eps, `${m}: ${a} != ${e}`);
let n = 0; const ok = (name, f) => { f(); n++; console.log('ok', name); };

ok('data: one line, pinned source, five pets with 60 levels', () => {
  assert.equal(read('src/generated/classic-pets.json').includes('\n'), false);
  assert.match(data.source.commit, /^325948a7/);
  assert.deepEqual(Object.fromEntries(Object.entries(data.pets).map(([k, p]) => [k, [p.entry, p.creature, p.levels.length, p.attackTime]])),
    { imp: [416, 416, 60, 2], voidwalker: [1860, 1860, 60, 2], succubus: [1863, 1863, 60, 2], felhunter: [417, 417, 60, 2],
      turtle: [1, 3461, 60, 2], cat: [1, 2031, 60, 2], wolf: [1, 69, 60, 2], owl: [1, 1995, 60, 2] }); // hunter families: one body, own creature (2026-12-17)
});

ok('data: pet_levelstats rows as the database gives them (dips kept)', () => {
  // (creature_entry, level, hp, mana, armor, str, agi, sta, inte, spi)
  assert.deepEqual(data.pets.imp.levels[0], [140, 48, 20, 20, 5, 20, 24, 23]);          // (416,1,...)
  assert.deepEqual(data.pets.imp.levels[1], [149, 59, 20, 21, 5, 2, 25, 24]);           // (416,2,...): stamina 20 -> 2 in the source
  assert.deepEqual(data.pets.voidwalker.levels[9], [260, 147, 694, 29, 25, 29, 22, 26]); // (1860,10,...)
  assert.deepEqual(data.pets.succubus.levels[32].slice(0, 1), [728]);                   // (1863,33): 728, then 661 at 34
  assert.deepEqual(data.pets.succubus.levels[33].slice(0, 1), [661]);
  assert.deepEqual(data.pets.wolf.levels[59], [3052, 1, 3814, 136, 100, 256, 50, 80]);   // (1,60,...)
});

ok('formulas: armor + 2 x agility, attack power, swing = level +- level/4 + AP / 14 x 2.0', () => {
  const w = C.pet('wolf', 60);
  assert.equal(w.health, 3052); assert.equal(w.armor, Math.round((3814 + 200) * 1.05)); /* wolf family +5% armor (1.12, classic-pet-families.json) */ assert.equal(w.attackPower, 2 * 136 - 20);
  near(w.minDamage, (60 - 15 + 252 / 14 * 2) * 1.25, 'wolf 60 min, happy x1.25'); near(w.maxDamage, (60 + 15 + 252 / 14 * 2) * 1.25, 'wolf 60 max, happy x1.25');
  near(w.perTurn, (w.minDamage + w.maxDamage) / 2 * C.TURN_SECONDS / 2, 'one 2.0 s swing a turn');
  const i = C.pet('imp', 13), r = data.pets.imp.levels[12];
  assert.equal(i.attackPower, r[3] - 10, 'imp: strength - 10');
  assert.equal(i.armor, r[2] + 2 * r[4]); assert.equal(i.mana, r[1]);
  near(C.pet('voidwalker', 7).minDamage, 7 - 1 + Math.max(0, 2 * data.pets.voidwalker.levels[6][3] - 20) / 14 * 2, 'integer level / 4');
  near(C.petManaPerTurn(40), (40 / 5 + 17) * C.TURN_SECONDS / 4, 'mana every 4 s'); near(C.petFocusPerTurn(), 24 * C.TURN_SECONDS / 4, 'focus 24 every 4 s');
});

ok('spells: ranks by level, none below the first rank, numbers from the effect', () => {
  assert.equal(C.petSpellRank('pfireball', 7).spell, 3110); assert.equal(C.petSpellRank('pfireball', 8).spell, 7799);
  assert.equal(C.petSpellRank('pfireshield', 13), null); assert.equal(C.petSpellRank('pfireshield', 14).min.base, 5);
  assert.equal(C.petSpellRank('ptorment', 60).threat, 395); assert.equal(C.petSpellRank('ptorment', 9), null);
  assert.equal(C.petSpellRank('pspelllock', 35), null); assert.equal(C.petSpellRank('pspelllock', 36).silence, 3);
  assert.equal(C.petSpellRank('pseduction', 26).costPct, 24); assert.equal(C.petSpellRank('pseduction', 26).secs, 15);
  const bite = C.petSpellRank('pbite', 1);
  assert.deepEqual([bite.min.base, bite.max.base, bite.cost, bite.power, bite.cd], [7, 9, 35, 'focus', 10]);
  assert.equal(C.petSpellRank('plash', 60).min.base, 99); assert.equal(C.petSpellRank('pconsume', 18).total.base, 310);
  assert.equal(C.rankAmount(C.petSpellRank('pfireball', 60).max, 60), 96, 'Firebolt rank 7 at 60: 85-96 as Wowhead shows');
});

ok('engine carries the module and the data', () => {
  assert.match(read('scripts/core_sources.py'), /'CLASSIC_PETS': 'classic-pets\.json'/);
  assert.ok(load.source().includes(read('src/core/classic-stats.js').trim()));
  assert.equal(B.classic.pet('wolf', 60).health, 3052);
});

const battle = (cls, pet, L, enemies) => {
  B.ENCOUNTERS.__pets = { name: 'pets', place: 'pets', type: 'solo', size: 1, level: L, enemies: enemies || ['defiasThug'] };
  return B.createBattle({ encounter: '__pets', level: L, main: cls, seed: 11, party: [{ cls, spec: B.CLASSES[cls].def, level: L, main: true, pet, neutralTraining: L < 10 }] });
};

ok('engine: the pet body is the Classic one at the owner level, no old multipliers', () => {
  const st = battle('hunter', 'wolf', 10), p = st.pets[0], b = C.pet('wolf', 10);
  assert.equal(p.maxHp, b.health); assert.equal(p.armorValue, b.armor); assert.equal(p.armor, 0); near(p.atk, b.perTurn, 'atk');
  assert.equal(p.crit, 0.05); assert.equal(p.dodgeBase, 0.05); assert.equal(p.pwType, 'focus'); assert.equal(p.pw, 100);
  const imp = battle('warlock', 'imp', 5).pets[0];
  assert.equal(imp.maxHp, C.pet('imp', 5).health, 'no x0.33 of the training kit'); assert.deepEqual([...imp.skills], ['pfireball', 'pbloodpact'], 'Blood Pact from 4');
  assert.deepEqual([...battle('warlock', 'felhunter', 31).pets[0].skills], [], 'Tainted Blood from 32, Spell Lock from 36');
  assert.deepEqual([...battle('warlock', 'felhunter', 36).pets[0].skills], ['ptainted', 'pspelllock']);
  assert.deepEqual(Object.fromEntries(Object.entries(B.PETS).map(([k, d]) => [k, d.level])), { imp: 1, voidwalker: 10, felhunter: 30, succubus: 20, turtle: 15, cat: 10, wolf: 10, owl: 10 }, 'pets from their class quests; a turtle from 15 (Oasis Snapjaw, the lowest tameable turtle)');
});

ok('engine: imp casts Firebolt for the turn (2 s casts), pays mana, buffs the owner with Fire Shield', () => {
  const st = battle('warlock', 'imp', 20, ['defiasThug', 'defiasThug']), p = st.pets[0], o = st.heroes[0];
  const r = C.petSpellRank('pfireball', 20), mana = p.pw;
  st.events = []; const TURNS = 8 / C.TURN_SECONDS; for (let i = 0; i < TURNS; i++) B.petAct(st, p); /* 8 s */
  const casts = st.events.filter(e => e.t === 'skill' && e.skill === 'pfireball').length;
  assert.equal(casts, Math.floor((8 - r.cast - 1.5) / r.cast) + 1, 'the first cast time passes before the first blow, Fire Shield takes 1.5 s, then a Firebolt every cast time');
  assert.equal(st.events.some(e => e.t === 'auto'), false, 'the imp does not melee');
  const shield = o.effects.find(f => f.kind === 'reflect' && f.src === p.id);
  assert.equal(shield.flat, C.rankAmount(C.petSpellRank('pfireshield', 20).min, 20)); assert.equal(shield.school, 'fire'); assert.equal(shield.sec, 180);
  assert.ok(p.pw <= mana - C.petSpellRank('pfireshield', 20).cost - casts * r.cost + TURNS * C.petManaPerTurn(p.body.stats.spi) + 1e-9 && p.pw < mana, 'mana paid');
  const e = st.enemies[0], before = e.hp; st.rnd = () => 0.5; e.resist = null; o.hp = o.maxHp;
  B.creatureSchools.damage(st, e, o, 1, { noCrit: true, blow: true });
  assert.equal(before - e.hp, shield.flat, 'Fire Shield: its rank for each blow of the enemy');
});

ok('engine: Furious Howl adds its rank to the next physical blow only', () => {
  const st = battle('hunter', 'wolf', 24), p = st.pets[0], h = st.heroes[0];
  for (let i = 0; i < 2 / C.TURN_SECONDS && !h.effects.some(x => x.kind === 'howl'); i++) B.petAct(st, p); /* 2 s */
  const f = h.effects.find(x => x.kind === 'howl'), r = C.petSpellRank('phowl', 24);
  assert.ok(f && f.amt >= C.rankAmount(r.min, 24) && f.amt <= C.rankAmount(r.max, 24) && f.sec === 10);
  const e = st.enemies[0]; e.hp = e.maxHp = 1e6; st.rnd = () => 0.5;
  B.creatureSchools.damage(st, h, e, 1, { type: 'magic', noCrit: true, flat: 100 });
  assert.ok(h.effects.some(x => x.kind === 'howl'), 'a spell does not spend it');
  B.creatureSchools.damage(st, h, e, 1, { type: 'phys', noCrit: true, flat: 100 });
  assert.equal(h.effects.some(x => x.kind === 'howl'), false, 'the next physical blow spends it');
});

ok('engine: Torment and Suffering take enemies off the warlock, never off a tank (owner 2026-12-17)', () => {
  const st = battle('warlock', 'voidwalker', 24, ['defiasThug', 'defiasThug', 'defiasThug']), p = st.pets[0], h = st.heroes[0], su = C.petSpellRank('psuffering', 24), tr = C.petSpellRank('ptorment', 24);
  st.enemies.forEach(e => { e.threat = { [h.id]: 10 }; e.aggro = h.id; }); p.pw = p.maxPw;
  B.petAct(st, p);
  assert.ok(st.enemies.every(e => e.threat[p.id] >= su.threat), 'every enemy got the Suffering rank');
  assert.ok(st.enemies.every(e => e.aggro === p.id), 'all three now on the voidwalker');
  assert.equal(st.enemies.some(e => e.threat[p.id] >= su.threat + tr.threat), false, 'no Torment left to use: all are on the pet');
  B.ENCOUNTERS.__pets2 = { name: 'pets', place: 'pets', type: 'group', size: 2, level: 24, enemies: ['defiasThug', 'defiasThug'] };
  const g = B.createBattle({ encounter: '__pets2', level: 24, main: 'warlock', seed: 11, party: [{ cls: 'warlock', spec: B.CLASSES.warlock.def, level: 24, main: true, pet: 'voidwalker' }, { cls: 'warrior', spec: 'prot', level: 24 }] });
  const gp = g.pets[0], tank = g.heroes.find(x => x.role === 'tank'), wl = g.heroes.find(x => x.cls === 'warlock');
  g.enemies[0].threat = { [tank.id]: 100 }; g.enemies[0].aggro = tank.id; g.enemies[1].threat = { [wl.id]: 10 }; g.enemies[1].aggro = wl.id; gp.pw = gp.maxPw; g.events = [];
  B.petAct(g, gp);
  assert.equal(g.events.filter(e => e.t === 'debuff' && e.tgt === g.enemies[0].id).length, 0, 'no Torment or Suffering on the enemy the tank holds');
  assert.equal(g.enemies[0].aggro, tank.id, 'the tank keeps it (the pet only strikes it)');
  assert.ok(g.enemies[1].threat[gp.id] >= tr.threat && g.enemies[1].threat[gp.id] < su.threat, 'one loose enemy: Torment, not Suffering');
});

ok('engine: Consume Shadows in a fight below half health: 10 s channel, a tick every 2 s, Classic rank (owner 2026-12-16)', () => {
  const st = battle('warlock', 'voidwalker', 26), p = st.pets[0], r = C.petSpellRank('pconsume', 26), e = st.enemies[0];
  p.hp = Math.round(p.maxHp * 0.6); B.petAct(st, p);
  assert.equal(p.channel, undefined, 'not above half health');
  p.debt = p.castDebt = 0; p.hp = Math.round(p.maxHp * 0.3); p.pw = p.maxPw; const pw0 = p.pw, low = p.hp, ehp = e.hp;
  const act = secs => { for (let i = 0; i < secs / C.TURN_SECONDS; i++) B.petAct(st, p); };
  st.events = []; B.petAct(st, p); assert.ok(p.pw <= pw0 - r.cost + C.petManaPerTurn(p.body.stats.spi), 'mana once at the start'); act(2 - C.TURN_SECONDS);
  assert.equal(p.hp, Math.min(p.maxHp, low + r.tick), 'a tick every 2 s');
  assert.equal(p.channel.ticks, 4); assert.equal(e.hp, ehp, 'no blow while channelling');
  act(8);
  assert.equal(p.channel, undefined); assert.ok(p.pw >= pw0 - r.cost, 'no second cost');
  assert.equal(p.hp, Math.min(p.maxHp, low + 5 * r.tick), 'five ticks');
});

ok('engine: Seduction only on a humanoid that is not the focus, broken by damage', () => {
  const st = battle('warlock', 'succubus', 30, ['defiasThug', 'defiasThug']), p = st.pets[0];
  st.enemies[0].hp -= 1; // the focus: the lowest health
  B.petAct(st, p);
  const sed = e => e.effects.find(f => f.name === B.SKILLS.pseduction.name);
  assert.deepEqual(JSON.stringify(st.enemies.map(e => !!sed(e))), '[false,true]', 'the other humanoid, not the focus');
  const s = sed(st.enemies[1]); assert.equal(s.kind, 'stun'); assert.equal(s.brk, true); assert.equal(s.sec, 15);
  st.rnd = () => 0.5; B.creatureSchools.damage(st, st.heroes[0], st.enemies[1], 1, { type: 'magic', noCrit: true, flat: 10 });
  assert.equal(!!sed(st.enemies[1]), false, 'damage breaks it');
  const st2 = battle('warlock', 'succubus', 30, ['timberWolf', 'timberWolf']); B.petAct(st2, st2.pets[0]);
  assert.equal(st2.enemies.some(e => e.effects.some(f => f.name === B.SKILLS.pseduction.name)), false, 'beasts are not seduced');
  const st3 = battle('warlock', 'succubus', 30, ['defiasThug', 'defiasThug']); st3.enemies[0].hp -= 1;
  st3.enemies[1].effects.push({ kind: 'dot', mult: 1, sec: 18, dur: 18, src: st3.heroes[0].id, skill: 'corruption', name: 'Порча' });
  B.petAct(st3, st3.pets[0]); assert.equal(st3.enemies[1].effects.some(f => f.name === B.SKILLS.pseduction.name), false, 'X28: not on a humanoid with a hero DoT (as Polymorph, X26)');
});

ok('engine: Tainted Blood takes attack power from each strike of the attacker, up to 5 stacks', () => {
  const st = battle('warlock', 'felhunter', 40), p = st.pets[0], e = st.enemies[0];
  for (let i = 0; i < 3 / C.TURN_SECONDS && !p.effects.length; i++) B.petAct(st, p); /* Spell Lock may take the first global cooldown */
  const tb = p.effects.find(f => f.kind === 'tainted'); assert.equal(tb.ap, 23); assert.equal(tb.sec, 60);
  st.rnd = () => 0.5; p.hp = p.maxHp; const share0 = B.demoShare(e);
  B.creatureSchools.damage(st, e, p, 1, { noCrit: true });
  const f = e.effects.find(x => x.kind === 'taint'); assert.equal(f.stacks, 1, 'one 2.0 s strike a turn'); assert.equal(f.sec, 10);
  for (let i = 0; i < 6; i++) B.creatureSchools.damage(st, e, p, 1, { noCrit: true }); assert.equal(f.stacks, 5, 'at most 5');
  near(B.demoShare(e), Math.max(0, 1 - Math.min(e.meleeAP, 23 * 5) * C.TURN_SECONDS / 14 / e.atk), 'minus attack power / 14 per second'); assert.equal(share0, 1);
});

ok('engine: whole fights end for every pet at 1-60', () => {
  for (const [cls, pet] of [['hunter', 'turtle'], ['hunter', 'cat'], ['hunter', 'wolf'], ['hunter', 'owl'], ['warlock', 'imp'], ['warlock', 'voidwalker'], ['warlock', 'succubus'], ['warlock', 'felhunter']])
    for (const L of [1, 10, 26, 36, 60]) {
      const st = battle(cls, pet, L, ['defiasThug', 'defiasThug']); let g = 0;
      while (!st.over && g++ < 20000) B.step(st);
      const own = L >= B.PETS[pet].level || cls === 'warlock'; /* the hunter's pet only from its taming level */
      assert.ok(st.over, `${pet} ${L}: fight ends`); assert.equal(st.pets.length, own ? 1 : 0, `${pet} ${L}`); if (own) assert.ok(Number.isFinite(st.pets[0].stats.dmg));
    }
});

ok('a pet stunned, feared or turned into a sheep by an enemy neither strikes nor casts nor taunts; it acts again from the second the control ends', () => {
  for (const [cls, spec, pet] of [['hunter', 'bm', 'wolf'], ['warlock', 'demo', 'voidwalker'], ['warlock', 'demo', 'imp']]) for (const kind of [{}, { fear: true }, { pacify: true }]) {
    const st = B.createBattle({ encounter: 'hogger', level: 20, main: cls, seed: 5, party: [{ cls, spec, level: 20, main: true, race: 'human', pet }] }), p = st.pets[0], T = B.TURN_SEC;
    [...st.heroes, ...st.enemies, p].forEach(u => { u.hp = u.maxHp = 1e7; }); st.enemies.forEach(e => { e.atk = 0; });
    const turn = () => { [...st.heroes, ...st.enemies, p].forEach(u => { u.tm = 0; }); p.tm = 1e9; return B.step(st); }, own = ev => ev.filter(x => x.src === p.id && ['dmg', 'auto', 'skill'].includes(x.t));
    let free = 0; for (let i = 0; i < 6 / T; i++) free += own(turn()).length; assert.ok(free > 0, pet + ' acts when free');
    p.effects.push({ kind: 'stun', sec: 6, src: st.enemies[0].id, name: 'x', ...kind }); const pw = p.pw;
    for (let i = 0; i < 6 / T; i++) { const ev = turn(); assert.equal(own(ev).length, 0, pet + ' held'); assert.ok(ev.some(x => x.t === 'eskill' && x.src === p.id && x.id === 'stun')); }
    assert.ok(p.pw >= pw, 'nothing spent'); let after = 0; for (let i = 0; i < 6 / T; i++) after += own(turn()).length; assert.ok(after > 0, pet + ' acts again');
    p.effects.push({ kind: 'stun', sec: T / 2, src: st.enemies[0].id, name: 'x', ...kind }); p.swingIn = 0; const at = turn().filter(x => x.t === 'auto' && x.src === p.id); if (pet !== 'imp') assert.equal(at.length, 1, 'half a turn: the ready swing comes in its second half'); assert.ok(!p.effects.some(f => f.kind === 'stun'));
  }
});

console.log(`Classic pets: ${n} checks passed.`);
