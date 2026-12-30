'use strict';
// Э7 (owner 2026-12-17): the warlock on Classic 1.12 — trainer list and ranks to 60, three talent trees, one AI with durations in seconds,
// Demon Skin / Demon Armor the whole fight, curses one per enemy, fear holding its seconds, drains rolling to hit once, demon talents on the demon.
// Expected numbers come from src/generated/classic-spells.json and the talent snapshot (scripts/data/classic-warlock-talents.json), not from the AI.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const B = require('./lib_engine_load.cjs')();
const W = B.warlockClassic, C = B.classic, SP = B.CLASSIC_SPELLS;
let n = 0; const ok = (name, f) => { f(); n++; console.log('ok', name); };
B.ENCOUNTERS.__wl = { name: 'wl', place: 'wl', type: 'solo', size: 1, level: 20, enemies: ['riverpawRunt', 'riverpawRunt'] };
const battle = (party, seed, enemies) => { B.ENCOUNTERS.__wl.level = party[0].level; B.ENCOUNTERS.__wl.enemies = enemies || ['riverpawRunt', 'riverpawRunt']; return B.createBattle({ encounter: '__wl', level: party[0].level, main: party[0].cls, seed: seed || 7, party }); };
const warlock = (level, extra) => Object.assign({ cls: 'warlock', spec: 'aff', level, main: true, race: 'human', pet: 'imp' }, extra || {});
const rank = (k, l) => C.spellRank(SP[k].ranks, l);
const plainOf = x => JSON.parse(JSON.stringify(x));
const snap = JSON.parse(fs.readFileSync(path.join(__dirname, 'data/classic-warlock-talents.json'), 'utf8'));
const ROUND = B.ROUND_SEC / B.TURN_SEC; /* a round of 6 s — three turns of 2 s (short turns, owner 2026-12-25) */
const run = (st, turns) => { const ev = []; for (let i = 0; i < turns && !st.over; i++) { B.step(st); ev.push(...st.events); st.events.length = 0; } return ev; };

ok('trainer list: Classic levels (MaNGOS npc_trainer), the same for every spec; talent abilities only from talents', () => {
  const want = { shadowbolt: 1, demonskin: 1, immolate: 1, corruption: 4, weakness: 4, lifetap: 6, agony: 8, fear: 8, drainsoul: 10, healthstone: 10, healthfunnel: 12,
    creckless: 14, drainlife: 14, searing: 18, soulstone: 18, demonarmor: 20, rainfire: 20, drainmana: 24, banish: 28, firestone: 28, hellfire: 30, elements: 32, shadowward: 32, spellstone: 36,
    howl: 40, deathcoil: 42, cshadow: 44, soulfire: 48, doom: 60 };
  assert.deepEqual(Object.fromEntries(plainOf(W.TRAINER)), want);
  for (const spec of ['aff', 'demo', 'destro']) assert.deepEqual([...B.CLASSES.warlock.specs[spec].skills], Object.keys(want), spec);
  for (const id of ['amplify', 'siphon', 'darkpact', 'shadowburn', 'conflag', 'exhaustion', 'feldom', 'sacrifice', 'soullink']) assert.ok(!(id in want), id);
  const aff = battle([warlock(40, { main: false })]).heroes[0], destro = battle([warlock(41, { main: false, spec: 'destro' })]).heroes[0];
  assert.ok(['amplify', 'siphon', 'darkpact'].every(id => aff.skills.includes(id)), 'Affliction companion line at 40');
  assert.ok(['shadowburn', 'conflag'].every(id => destro.skills.includes(id)), 'Destruction companion line at 41');
  for (const id of Object.keys(want)) assert.ok(B.SKILLS[id].name.length > 0, id);
});

ok('ranks: Fear 10/15/20 s, Demon Skin 40 armor and 3 health a 5 s, Demon Armor at 20 with shadow resistance, Life Tap per level', () => {
  assert.deepEqual([8, 32, 56].map(l => rank('fear', l).secs), [10, 15, 20]);
  const ds = rank('demonskin', 1), da = rank('demonarmor', 20);
  assert.equal(ds.armor.base, 40); assert.equal(ds.regen.base, 3); assert.equal(da.armor.base, 210); assert.equal(da.shadowRes.base, 3);
  assert.equal(C.rankAmount(rank('lifetap', 6).tap, 6), 20); assert.equal(C.rankAmount(rank('lifetap', 15).tap, 15), 29); assert.equal(rank('lifetap', 16).rank, 2);
  assert.equal(rank('corruption', 4).dur, 12); assert.equal(rank('agony', 8).dur, 24); assert.equal(rank('doom', 60).delay, 60);
});

ok('Demon Skin below 20, Demon Armor from 20: the whole fight, armor and regeneration of the rank; the hero tab shows both', () => {
  const low = battle([warlock(10)]).heroes[0], high = battle([warlock(20)]).heroes[0];
  const skin = low.effects.find(f => f.name === B.SKILLS.demonskin.name), armor = high.effects.find(f => f.name === B.SKILLS.demonarmor.name);
  assert.ok(skin && skin.permanent && skin.turns === 999); assert.ok(armor && !high.effects.some(f => f.name === B.SKILLS.demonskin.name));
  assert.ok(Math.abs(armor.amt - 7 * 6 / 5) < 1e-9, '7 health a 5 s in a 6 s turn');
  assert.ok((high.resist || {}).shadow >= 3);
  const tab = plainOf(W.permanent(20)); assert.deepEqual(tab.map(e => [e.id, e.level]), [['demonskin', 1], ['demonarmor', 20]]);
  assert.ok(tab[1].desc.includes('+210'));
});

ok('talent trees: the 50 nodes of the snapshot with their tiers, ranks and prerequisites; 1.12 name of Improved Succubus', () => {
  const ids = {};
  for (const spec of ['aff', 'demo', 'destro']) {
    const R = B.specTalents.rules('warlock', spec); assert.ok(R, spec);
    const rows = snap.talents.filter(t => t.tree === spec);
    assert.equal(R.TREE.length, rows.length, spec + ' size');
    rows.forEach(t => { const nd = R.TREE.find(x => x.en === (t.name === 'Improved Sayaad' ? 'Improved Succubus' : t.name)); assert.ok(nd, t.name); assert.equal(nd.tier, t.tier, t.name); assert.equal(nd.max, t.ranks.length, t.name); ids[t.id] = nd.id; });
    rows.forEach(t => { const nd = R.TREE.find(x => ids[t.id] === x.id); assert.equal(nd.req || null, t.prereq.length ? ids[t.prereq[0].talent] : null, t.name + ' prerequisite'); });
    for (let l = 10; l <= 60; l++) assert.ok(R.validate(R.line(l), l).ok, spec + ' line at ' + l);
  }
  assert.equal(B.specTalents.rules('warlock', 'demo').TREE.find(x => x.id === 'impsuccubus').ru, 'Улучшенный суккуб');
});

ok('cast time and mana: Improved Corruption −0.4 s a rank, Bane, Shadow Trance makes Shadow Bolt instant; Cataclysm −1% on Destruction', () => {
  const h = battle([warlock(30, { spec: 'destro', talents: { impshadowbolt: 5, cataclysm: 5, bane: 5 } })]).heroes[0];
  assert.ok(Math.abs(B.castSeconds(h, 'shadowbolt') - (rank('shadowbolt', 30).cast - 0.5)) < 1e-9);
  assert.ok(Math.abs(W.manaCost(h, 'shadowbolt') - B.manaCostOf(h, 'shadowbolt') * 0.95) < 1e-9);
  assert.equal(W.manaCost(h, 'corruption'), B.manaCostOf(h, 'corruption'), 'Corruption is Affliction');
  const a = battle([warlock(30, { talents: { impcorruption: 5 } })]).heroes[0];
  assert.equal(B.castSeconds(a, 'corruption'), 0);
  a.effects.push({ kind: 'trance', sec: 10 }); assert.equal(B.castSeconds(a, 'shadowbolt'), 0);
});

ok('fear holds its seconds: damage does not break it (one rule for fears, like Intimidating Shout); one Fear at a time', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const st = battle([warlock(20)], seed); st.enemies.forEach(e => { e.near = st.heroes[0].id; e.aggro = st.heroes[0].id; e.approach = 0; });
    const ev = run(st, 12 / B.TURN_SEC); /* the turns of all three fighters: 4 s */
    if (!ev.some(e => e.t === 'skill' && e.skill === 'fear')) continue;
    const feared = st.enemies.filter(e => e.effects.some(f => f.warlockFear));
    assert.ok(feared.length <= 1, 'one fear at a time');
    feared.forEach(e => { const f = e.effects.find(x => x.warlockFear); assert.ok(f.fear && f.sec > 0 && !f.brk, 'fear has seconds and no break flag'); });
    return;
  }
  assert.fail('no fear in 20 seeds');
});

ok('Drain Life rolls to hit once at application; its ticks never miss', () => {
  let drained = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const st = battle([warlock(20)], seed), h = st.heroes[0];
    st.enemies.forEach(e => { e.near = h.id; e.aggro = h.id; e.approach = 0; }); h.hp = Math.round(h.maxHp * 0.4); h.cd.fear = 9; h.cd.deathcoil = 9;
    const ev = run(st, 4);
    /* hits of the warlock after a Drain Life cast up to its next skill: a miss only as the single roll at application, never among the ticks */
    let chan = null; const runs = [];
    ev.forEach(e => { if (e.t === 'skill' && e.src === h.id) { chan = e.skill === 'drainlife' ? [] : null; if (chan) runs.push(chan); } else if (chan && e.t === 'dmg' && e.src === h.id && e.tgt !== h.id) chan.push(e); });
    runs.forEach(r => { drained++; if (r.length && r[0].miss) assert.equal(r.length, 1, 'a missed Drain Life has no ticks'); else assert.ok(!r.some(e => e.miss), 'no missed Drain Life tick'); });
  }
  assert.ok(drained > 0, 'Drain Life cast');
});

ok('Fel Concentration: Drain Life, Mana and Soul keep 14% a rank against blows, also blows during the channel (17783…17787); Intensity 35% a rank', () => {
  const K = W.keepChance;
  for (const d of ['drainlife', 'drainmana', 'drainsoul']) { assert.equal(K({ wt: { felconc: 5 } }, d), 0.7, d); assert.equal(K({ wt: {} }, d), 0, d); }
  assert.equal(K({ wt: { felconc: 5 } }, 'healthfunnel'), 0, 'Health Funnel is not a drain');
  for (const d of ['rainfire', 'hellfire', 'soulfire']) assert.equal(K({ wt: { intensity: 2 } }, d), 0.7, d);
  /* hits shorten a channel (c.hits counts them); with a sure keep chance no blow shortens Drain Life */
  const cut = keep => { let shortened = 0, chans = 0;
    for (let seed = 1; seed <= 30; seed++) {
      const st = battle([warlock(20)], seed), h = st.heroes[0];
      if (keep) h.wt = Object.assign({}, h.wt, { felconc: 8 }); /* 8 × 14% > 1: every blow kept */
      st.enemies.forEach(e => { e.near = h.id; e.aggro = h.id; e.approach = 0; }); h.hp = Math.round(h.maxHp * 0.4); h.cd.fear = 9; h.cd.deathcoil = 9;
      /* a channel ends inside a step (each step starts a new st.events): look at it when its chanEnd is emitted */
      let evs = st.events; Object.defineProperty(st, 'events', { get: () => evs, set: a => { evs = a; const push = a.push;
        a.push = function (e) { if (e.t === 'chanEnd' && e.id === h.id && h.chan && h.chan.skill === 'drainlife') { chans++; if (h.chan.hits) shortened++; } return push.apply(this, arguments); }; } });
      for (let i = 0; i < 12 * ROUND && !st.over; i++) { h.hp = Math.round(h.maxHp * 0.4); B.step(st); }
    }
    return [chans, shortened]; };
  const [c0, s0] = cut(false), [c1, s1] = cut(true);
  assert.ok(c0 > 0 && c1 > 0, 'Drain Life channels seen'); assert.ok(s0 > 0, 'without the talent blows shorten the channel'); assert.equal(s1, 0, 'with a sure keep chance nothing shortens it');
});
ok('curses: one per enemy from the warlock; Curse of Weakness until Curse of Agony is learned; agony ramps (MaNGOS: shares sum to the whole)', () => {
  const st = battle([warlock(20)], 3), h = st.heroes[0];
  run(st, 6 * ROUND);
  st.enemies.forEach(e => assert.ok(e.effects.filter(f => f.curse && f.src === h.id).length <= 1));
  const low = battle([warlock(6)], 3), lh = low.heroes[0]; run(low, 4 * ROUND);
  assert.ok(low.enemies.some(e => e.effects.some(f => f.kind === 'cweak' && f.src === lh.id)) || low.over, 'Curse of Weakness at 6');
  let s = 0; const T = B.TURN_SEC, N = 24 / T; for (let t = 0; t < N; t++) s += W.agonyShare({ dur: 24, sec: 24 - t * T, cover: 1 }); assert.ok(W.agonyShare({ dur: 24, sec: 24, cover: 1 }) < 1 / N && W.agonyShare({ dur: 24, sec: T, cover: 1 }) > 1 / N, 'ramps up');
  assert.ok(Math.abs(s - 1) < 1e-9, 'agony shares');
});

ok('demon talents act on the demon: Fel Stamina health, Improved Imp Firebolt, Improved Lash of Pain cooldown −3 s a rank', () => {
  const base = battle([warlock(30, { spec: 'demo', pet: 'succubus' })]), tal = battle([warlock(30, { spec: 'demo', pet: 'succubus', talents: { impimp: 3, demonicembrace: 2, felintellect: 5, felstamina: 5 } })]);
  const p0 = base.pets[0], p1 = tal.pets[0];
  assert.equal(p1.maxHp, Math.round(p0.maxHp * 1.15)); assert.equal(p1.maxPw, Math.round(p0.maxPw * 1.15));
  const lash = battle([warlock(30, { spec: 'destro', pet: 'succubus', talents: { impshadowbolt: 5, bane: 5, impfirebolt: 2, implash: 2 } })]); assert.deepEqual(lash.talentErrors, undefined); assert.equal(lash.pets[0].cdCut.plash, 6);
  const imp = battle([warlock(30, { spec: 'demo', talents: { impimp: 3 } })]).pets[0]; assert.ok(Math.abs(imp.skillMul.pfireball - 1.3) < 1e-9);
});

// ---- Part 2 (owner 2026-12-17): stones, demon summoned in combat, Demonology talents, Banish, Drain Mana, Curses of Recklessness and Exhaustion, Shadow Ward ----
const quiet = st => st.enemies.forEach(e => { e.atk = 0; });
ok('ranks of part 2 from the snapshots: stones, Banish, Curse of Recklessness, Shadow Ward, Drain Mana, summons; Shadow Ward 4 is a Grimoire rank', () => {
  assert.deepEqual([10, 22, 34, 46, 58].map(l => rank('healthstone', l).heal), [100, 250, 500, 800, 1200]);
  assert.deepEqual([18, 30, 40, 50, 60].map(l => [rank('soulstone', l).hp, rank('soulstone', l).resMana]), [[400, 700], [750, 1200], [1100, 1700], [1600, 2200], [2200, 2800]]);
  assert.deepEqual([28, 48].map(l => rank('banish', l).secs), [20, 30]);
  assert.deepEqual([14, 28, 42, 56].map(l => [rank('creckless', l).ap, rank('creckless', l).armor]), [[20, 140], [45, 290], [65, 465], [90, 640]]);
  assert.deepEqual(plainOf(SP.shadowward.ranks.map(r => [r.level, r.ward])), [[32, 290], [42, 470], [52, 675]]);
  assert.equal(rank('drainmana', 24).over.ticks, 5); assert.equal(C.rankAmount(rank('drainmana', 60).over, 60), 140);
  assert.deepEqual(['summonimp', 'summonvoid', 'summonsuccubus', 'summonfelhunter'].map(k => [rank(k, 60).level, rank(k, 60).manaPct, rank(k, 60).cast]), [[1, 80, 10], [10, 100, 10], [20, 100, 10], [30, 100, 10]]);
  const sl = rank('soullink', 60), ds = rank('sacrifice', 60);
  assert.deepEqual([sl.share, sl.dmg, sl.manaPct], [30, 3, 20]); assert.deepEqual([ds.fire, ds.shadow, ds.hpRegen, ds.manaRegen, ds.period], [15, 15, 3, 2, 4]);
});

ok('healthstone: every hero of the party gets one (Improved Healthstone +10% a rank), used once below 35% health without a turn', () => {
  const st = battle([warlock(34, { spec: 'demo', talents: { imphealthstone: 2 } }), { cls: 'warrior', spec: 'prot', level: 34, race: 'human' }], 4);
  st.heroes.forEach(x => assert.equal(x.healthstone, 600, x.cls));
  assert.ok(!st.pets.some(p => p.healthstone), 'not on the demon');
  const w = st.heroes[1]; quiet(st); w.hp = Math.round(w.maxHp * 0.3); const hp0 = w.hp;
  let ev = []; for (let i = 0; i < 12 && !ev.some(e => e.fx === 'Камень здоровья'); i++) ev = ev.concat(run(st, 1));
  const use = ev.find(e => e.fx === 'Камень здоровья' && e.tgt === w.id); assert.ok(use, 'used'); assert.equal(use.amt, Math.min(600, w.maxHp - hp0));
  assert.equal(w.healthstone, 0, 'once a fight');
  assert.equal(battle([warlock(9)]).heroes[0].healthstone, undefined, 'none before 10');
});

ok('soulstone: on the healer (alone: on the warlock); the dead hero rises at the end of the step with the rank health and mana; once', () => {
  const st = battle([warlock(30), { cls: 'priest', spec: 'holy', level: 30, race: 'human' }], 5), pr = st.heroes[1];
  assert.ok(pr.soulstone && !st.heroes[0].soulstone); assert.ok(pr.effects.some(f => f.kind === 'soulstone'));
  quiet(st); pr.hp = 1; st.enemies[0].effects.push({ kind: 'dot', flat: 50, mult: 1, sec: 30, dur: 30, src: st.enemies[0].id, name: 'test' });
  pr.effects.push({ kind: 'dot', flat: 9999, mult: 1, turns: 1, src: st.enemies[0].id, name: 'Тест' });
  let ev = []; for (let i = 0; i < 10 && !ev.some(e => e.t === 'revive' && e.id === pr.id); i++) ev = ev.concat(run(st, 1));
  assert.ok(ev.some(e => e.t === 'death' && e.id === pr.id) && ev.some(e => e.t === 'revive' && e.id === pr.id));
  assert.equal(pr.hp, Math.min(pr.maxHp, rank('soulstone', 30).hp)); assert.ok(Math.abs(pr.mana - Math.min(pr.maxMana, 1200 * pr.manaUnit)) < 1e-6);
  assert.equal(pr.soulstone, null); assert.equal(st.heroes[0].soulstoneUsed, true);
  const solo = battle([warlock(18)]); assert.ok(solo.heroes[0].soulstone, 'alone: on himself');
  assert.equal(battle([warlock(17)]).heroes[0].soulstone, undefined, 'none before 18');
});

ok('soulstone after a wipe (owner 2026-12-26, as in Classic): nobody is left standing, the fight is lost and the stone stays for the choice in the results', () => {
  for (const party of [[warlock(30)], [warlock(30), { cls: 'priest', spec: 'holy', level: 30, race: 'human' }]]) {
    const st = battle(party, 5), who = st.heroes[party.length - 1]; assert.ok(who.soulstone);
    st.heroes.forEach(h => B.creatureSchools.damage(st, st.enemies[0], h, 1, { type: 'phys', flat: 1e6, noCrit: true, noMiss: true, pure: true }));
    const ev = run(st, 2);
    assert.ok(st.over && st.result === 'lose' && !ev.some(e => e.t === 'revive')); assert.equal(who.soulstone.hp, rank('soulstone', 30).hp); assert.ok(!st.heroes[0].soulstoneUsed);
  }
});

ok('soulstone in a dungeon: once a run, carried between rooms and through a rest (owner 2026-12-30)', () => {
  const party = [warlock(30, { main: true }), { cls: 'priest', spec: 'holy', level: 30, race: 'human' }];
  const run0 = B.newRun('deadmines', party, 'warlock', 30, 11), st = B.startRoom(run0);
  assert.ok(st.heroes[1].soulstone); st.heroes[0].soulstoneUsed = true; st.result = 'win'; st.enemies.forEach(e => { e.hp = 0; });
  B.endRoom(run0, st); assert.equal(run0.carry[0].soulstoneUsed, true);
  const st2 = B.startRoom(run0); assert.ok(!st2.heroes[1].soulstone, 'used this run');
  B.restRun(run0); assert.ok(!B.startRoom(run0).heroes[1].soulstone, 'a rest does not renew it');
});

ok('dead demon: summoned again in combat at full health (a 10 s cast over the turns); Fel Domination −5.5 s and half the mana once a fight; Master Summoner', () => {
  const st = battle([warlock(40, { spec: 'demo', pet: 'voidwalker' })], 2), h = st.heroes[0], p = st.pets[0];
  h.mana = h.maxMana; run(st, 1); p.hp = 0;
  let ev = []; for (let i = 0; i < 12 * ROUND && !ev.some(e => e.t === 'revive' && e.id === p.id); i++) ev = ev.concat(run(st, 1));
  assert.ok(ev.some(e => e.t === 'skill' && e.skill === 'summonvoid' && e.src === h.id)); assert.equal(p.hp, p.maxHp); assert.equal(p.pw, p.maxPw);
  assert.ok(!st.log.some(l => /вернётся через/.test(l.text)), 'no invented 3-turn return');
  const t = battle([warlock(40, { spec: 'demo', pet: 'voidwalker', talents: { impimp: 3, demonicembrace: 5, felintellect: 5, felstamina: 5, unholypower: 5, impsuccubus: 3, feldom: 1, mastersummoner: 2, imphealthstone: 2 } })], 2).heroes[0];
  assert.ok(t.skills.includes('feldom'));
  const full = B.manaCostOf(t, 'summonvoid');
  assert.ok(Math.abs(B.castSeconds(t, 'summonvoid') - 6) < 1e-9 && Math.abs(W.manaCost(t, 'summonvoid') - full * 0.6) < 1e-9, 'Master Summoner 2: −4 s, −40%');
  t.felDomNow = true; assert.ok(Math.abs(B.castSeconds(t, 'summonvoid') - 0.5) < 1e-9 && Math.abs(W.manaCost(t, 'summonvoid') - full * 0.3) < 1e-9, 'with Fel Domination');
  assert.equal(rank('feldom', 60).cd, 900, 'Fel Domination: 15 min — once a fight');
});

const demoDS = { impimp: 3, demonicembrace: 5, felintellect: 5, felstamina: 5, unholypower: 5, impsuccubus: 3, feldom: 1, mastersummoner: 2, masterdemo: 3, sacrifice: 1, soullink: 1 };
ok('Soul Link: from the start of the fight 30% of an enemy blow on the warlock goes to the demon; both deal 3% more; cast again after a summon', () => {
  const st = battle([warlock(50, { spec: 'demo', pet: 'voidwalker', talents: demoDS })], 3), h = st.heroes[0], p = st.pets[0];
  assert.deepEqual(st.talentErrors, undefined); assert.ok(h.soulLink && h.effects.some(f => f.kind === 'soullink')); assert.ok(Math.abs(p.petDmg - 1.03) < 1e-9);
  const e = st.enemies[0], h0 = h.hp, p0 = p.hp; h.effects = h.effects.filter(f => f.kind !== 'shield');
  B.creatureSchools.damage(st, e, h, 1, { type: 'magic', flat: 1000, noCrit: true, noMiss: true, pure: true });
  assert.equal(p0 - p.hp, 300); assert.equal(h0 - h.hp, 700);
  p.hp = 0; B.creatureSchools.damage(st, e, h, 1, { type: 'magic', flat: 100, noCrit: true, noMiss: true, pure: true }); assert.equal(p.hp, 0, 'a dead demon takes no share');
  const ev = []; for (let i = 0; i < 12 * ROUND && !ev.some(x => x.t === 'skill' && x.skill === 'soullink'); i++) { B.step(st); ev.push(...st.events); }
  assert.ok(st.log.some(l => l.text === p.name + ' погиб'), 'the demon died');
  const sk = ev.filter(x => x.t === 'skill' && x.src === h.id).map(x => x.skill); assert.ok(sk.indexOf('summonvoid') < sk.indexOf('soullink'), 'summoned, then linked again at the Classic price');
  assert.ok(h.soulLink && p.hp > 0);
});

ok('Demonic Sacrifice is the player\'s choice before the fight (owner 2026-12-18): the chosen demon stays out, the warlock starts with its 30 min buff; the AI never sacrifices', () => {
  const sac = h => (h.effects.find(f => f.sacrifice) || {}).sacrifice || {}, noLink = Object.assign({}, demoDS); delete noLink.soullink;
  for (const [pet, check] of [['imp', h => sac(h).school === 'fire' && sac(h).pct === 15], ['succubus', h => sac(h).school === 'shadow' && sac(h).pct === 15],
    ['voidwalker', h => h.effects.some(f => f.kind === 'hot' && f.name === 'Выносливость скверны' && Math.abs(f.amt - h.maxHp * 0.03 * 1.5) < 1e-6)], ['felhunter', h => sac(h).mana > 0]]) {
    const st = battle([warlock(50, { spec: 'demo', pet, talents: noLink, sacrifice: true })], 3), h = st.heroes[0];
    assert.equal(st.pets.length, 0, pet + ': the demon does not come into the fight'); assert.ok(check(h), pet);
    const f = h.effects.find(x => x.sacrifice); assert.ok(f && !f.permanent && f.sec === 1800, pet + ': 30 min buff');
    const ev = run(st, 6); assert.ok(!ev.some(e => e.t === 'skill' && /^summon/.test(e.skill)), pet + ': no summon');
  }
  assert.equal(B.effTimeText({ sec: 1800 }), '30\u00a0мин', 'shown in minutes, as in WoW');
  const noTal = battle([warlock(50, { spec: 'demo', pet: 'imp', sacrifice: true })], 3); assert.equal(noTal.pets.length, 1, 'without the talent the choice does nothing');
  const st = battle([warlock(50, { spec: 'demo', pet: 'voidwalker', talents: noLink })], 3), p = st.pets[0];
  p.hp = Math.round(p.maxHp * 0.1); const ev = run(st, 6); assert.ok(!ev.some(e => e.t === 'skill' && e.skill === 'sacrifice'), 'no sacrifice in the fight');
});

ok('Demonic Sacrifice in a dungeon: the buff holds the whole run (owner 2026-12-18) — next rooms keep it, rest does not take it', () => {
  const noLink = Object.assign({}, demoDS); delete noLink.soullink;
  const r = B.newRun('deadmines', [warlock(50, { spec: 'demo', pet: 'succubus', talents: noLink, sacrifice: true })], 'warlock', 50, 4);
  const st = B.startRoom(r); assert.ok(st.heroes[0].effects.some(f => f.sacrifice)); st.result = 'win'; B.endRoom(r, st);
  assert.equal(r.carry[0].sacrificed, true, 'carried');
  const st2 = B.startRoom(r); assert.equal(st2.pets.length, 0); assert.ok(st2.heroes[0].effects.some(f => f.sacrifice && f.sec === 1800));
  assert.ok(st2.log.some(l => /держится с начала захода/.test(l.text || l)), 'no new sacrifice in the log');
  B.restRun(r); assert.equal(r.carry[0].sacrificed, true, 'rest keeps it');
});

ok('Fel Domination: one fast summon — the next summons in the fight take the full cast; in a dungeon once a run (carry), a rest does not renew it', () => {
  const tal = { impimp: 3, demonicembrace: 5, felintellect: 5, felstamina: 5, unholypower: 5, impsuccubus: 3, feldom: 1, mastersummoner: 2, imphealthstone: 2 };
  const st = battle([warlock(40, { spec: 'demo', pet: 'voidwalker', talents: tal })], 2), h = st.heroes[0], p = st.pets[0];
  const sk = []; for (let k = 0; k < 2; k++) { p.hp = 0; p.dead = true; h.mana = h.maxMana; for (let i = 0; i < 12 * ROUND && p.hp <= 0; i++) sk.push(...run(st, 1).filter(e => e.t === 'skill' && e.src === h.id).map(e => e.skill)); assert.ok(p.hp > 0, 'summoned ' + k); }
  assert.equal(sk.filter(x => x === 'feldom').length, 1); assert.equal(sk.filter(x => x === 'summonvoid').length, 2); assert.ok(h.felDomUsed);
  const run2 = B.newRun('deadmines', [warlock(40, { spec: 'demo', pet: 'voidwalker', talents: tal })], 'warlock', 40, 1);
  run2.carry = [{ hp: 1e6, maxHp: 1e6, mana: 1e6, maxMana: 1e6, felDomUsed: true }];
  assert.ok(B.startRoom(run2).heroes[0].felDomUsed, 'carried to the next room');
  B.restRun(run2); assert.equal(run2.carry[0].felDomUsed, true);
});

ok('Banish: a demon or elemental (not the party target) acts no more and takes no damage; one at a time', () => {
  const st = battle([warlock(40, { pet: 'imp' })], 1, ['riverpawRunt', 'wt_fen']), h = st.heroes[0];
  st.enemies[0].hp = 500; /* the runt is the party target (lowest health) */
  let ev = []; for (let i = 0; i < 12 / B.TURN_SEC && !ev.some(e => e.t === 'skill' && e.skill === 'banish'); i++) ev = ev.concat(run(st, 1));
  const fen = st.enemies.find(e => e.key === 'wt_fen'); assert.ok(ev.some(e => e.t === 'skill' && e.skill === 'banish'));
  assert.ok(fen.effects.some(f => f.banish && f.kind === 'stun' && f.sec > 0));
  const hp = fen.hp; assert.equal(B.creatureSchools.damage(st, h, fen, 1, { type: 'magic', skill: 'shadowbolt' }), 0); assert.equal(fen.hp, hp);
});

ok('Banish ending inside a turn: the enemy acts that part of the turn and damage gets through in the same part (owner 2026-12-18)', () => {
  const st = battle([warlock(40, { pet: 'imp' })], 1, ['riverpawRunt', 'wt_fen']), h = st.heroes[0], fen = st.enemies.find(e => e.key === 'wt_fen');
  const hit = () => { st.rng = () => 0.5; return B.creatureSchools.damage(st, h, fen, 1, { type: 'phys', noCrit: true }); };
  B.addEffect(fen, { kind: 'stun', banish: true, sec: B.TURN_SEC / 2, src: h.id, name: 'Изгнание' }); const d = hit();
  fen.effects = fen.effects.filter(f => !f.banish); const d1 = hit();
  assert.ok(d > 0 && d1 > 0 && Math.abs(d / d1 - 0.5) < 0.05, 'half the turn banished, half the damage: ' + d + ' / ' + d1);
  B.addEffect(fen, { kind: 'stun', banish: true, sec: 20, src: h.id, name: 'Изгнание' }); assert.equal(B.creatureSchools.damage(st, h, fen, 1, { type: 'phys' }), 0, 'whole turn: immune');
});

ok('Drain Mana: from an enemy with Classic creature mana, the warlock not under blows; mana to the warlock in its units', () => {
  const st = battle([warlock(30, { pet: 'voidwalker' })], 2, ['pillager', 'pillager']), h = st.heroes[0];
  assert.ok(st.enemies.every(e => e.mana > 0), 'creature mana');
  quiet(st); st.enemies.forEach(e => { e.near = null; e.approach = 9; }); h.mana = h.maxMana * 0.1; h.hp = Math.round(h.maxHp * 0.45);
  const m0 = st.enemies.reduce((a, e) => a + e.mana, 0); let ev = []; for (let i = 0; i < 8 / B.TURN_SEC && !ev.some(e => e.t === 'skill' && e.skill === 'drainmana'); i++) ev = ev.concat(run(st, 1)); run(st, 6 / B.TURN_SEC); /* the first ticks of the channel */
  assert.ok(ev.some(e => e.t === 'skill' && e.skill === 'drainmana')); assert.ok(st.enemies.reduce((a, e) => a + e.mana, 0) < m0);
});

ok('Curse of Recklessness on a boss with two physical fighters: armor lower by the rank, fear does not take; Curse of Exhaustion slows an enemy coming at the warlock', () => {
  B.ENEMIES.__boss = Object.assign({}, B.ENEMIES.hogger, { boss: true });
  const party = [warlock(42, { main: false }), { cls: 'warrior', spec: 'prot', level: 42, race: 'human', main: true }, { cls: 'paladin', spec: 'ret', level: 42, race: 'human' }];
  const st = battle(party, 3, ['hogger']), boss = st.enemies[0]; boss.boss = true; run(st, 6);
  const ck = boss.effects.find(f => f.kind === 'creckless'); assert.ok(ck && ck.armor === 465, 'Curse of Recklessness 3');
  B.addEffect(boss, { kind: 'stun', fear: true, sec: 5, src: 'x', name: 'Страх' }); assert.ok(!boss.effects.some(f => f.fear));
  const x = battle([warlock(40, { talents: { suppression: 5, impcorruption: 5, impdrainlife: 5, amplify: 1, impagony: 3, nightfall: 2, exhaustion: 1, impexhaustion: 4 } })], 1), w = x.heroes[0];
  assert.deepEqual(x.talentErrors, undefined); assert.ok(w.skills.includes('exhaustion'));
  const ev = []; for (let i = 0; i < 6 && !ev.some(e => e.t === 'skill' && e.src === w.id); i++) { x.enemies.forEach(e => { e.aggro = w.id; e.approach = 2; e.near = null; e.approachSlowed = false; }); B.step(x); ev.push(...x.events); } assert.ok(ev.some(e => e.t === 'skill' && e.skill === 'exhaustion')); const slowed = x.enemies.find(e => e.effects.some(f => f.kind === 'slow' && f.curse)); assert.ok(slowed); const cf = slowed.effects.find(f => f.curse && f.kind === 'slow');
  assert.ok(cf.move && cf.amt === 0 && cf.slowPct === 30, 'Curse of Exhaustion slows only running: 10% + 20% Improved, attack speed unchanged'); assert.equal(B.effSpd(slowed), slowed.spd, 'no slower turns');
});

ok('Shadow Ward against an enemy dealing Shadow: absorbs only Shadow damage', () => {
  const st = battle([warlock(32)], 2, ['morganth']), h = st.heroes[0], e = st.enemies[0]; e.aggro = h.id; e.near = h.id; e.approach = 0;
  let ev = []; for (let i = 0; i < 6 && !ev.some(x => x.t === 'skill' && x.skill === 'shadowward'); i++) ev = ev.concat(run(st, 1));
  const w = h.effects.find(f => f.kind === 'shield' && f.school === 'shadow'); assert.ok(w && w.amt <= 290);
  const amt = w.amt, hp = h.hp; B.creatureSchools.damage(st, e, h, 1, { type: 'phys', flat: 10, noCrit: true, noMiss: true, pure: true }); assert.equal(w.amt, amt, 'physical passes'); assert.ok(h.hp < hp);
});

ok('Demon Armor: only the Classic armor of its rank (no extra flat reduction)', () => {
  const hit = drop => { const st = battle([warlock(20)]), h = st.heroes[0], e = st.enemies[0]; h.hp = h.maxHp = 1e6; if (drop) h.effects = h.effects.filter(f => f.name !== B.SKILLS.demonarmor.name);
    st.rnd = () => 0.5; return B.creatureSchools.damage(st, e, h, 1, { type: 'phys', flat: 1000, noCrit: true, noMiss: true }); };
  assert.equal(hit(false), hit(true), 'the Demon Armor effect itself adds no reduction (its armor is in armorValue)');
});

// ---- Review fixes (2026-12-18): Curse of Exhaustion in a real fight, death ends a channel, Soul Link breaks when the demon dies ----
ok('Curse of Exhaustion in a real fight: an enemy coming at a solo warlock with an imp is cursed (no test-set approach)', () => {
  const tal = { suppression: 5, impcorruption: 5, impdrainlife: 5, amplify: 1, impagony: 3, nightfall: 2, exhaustion: 1, impexhaustion: 4 };
  let casts = 0;
  for (let seed = 1; seed <= 10; seed++) { const st = battle([warlock(40, { talents: tal })], seed); casts += run(st, 8).filter(e => e.t === 'skill' && e.skill === 'exhaustion').length; }
  assert.ok(casts > 0, 'cast at least once in 10 fights');
});

ok('soulstone: death ends the channel — the warlock raised by the stone does not go on draining', () => {
  const st = battle([warlock(44), { cls: 'warrior', spec: 'prot', level: 44, race: 'human' }], 5, ['riverpawRunt', 'riverpawRunt', 'riverpawRunt']), h = st.heroes[0], e = st.enemies[0];
  assert.ok(h.soulstone, 'no healer: the stone is on the warlock'); st.heroes[1].hp = st.heroes[1].maxHp = 1e12; /* кто-то остаётся жив — камень действует в бою */
  for (let i = 0; i < 12 && !h.chan; i++) run(st, 1); /* Огненный ливень 8 с — канал длиннее хода */
  assert.ok(h.chan, 'channelling'); const sk = h.chan.skill;
  /* смерть в ход врага, посреди канала — как в бою */
  st.heroes[1].atk = 0; st.heroes[1].skills = []; /* воин только стоит */
  st.enemies.forEach(x => { x.atk = 1e7; x.aggro = h.id; x.near = h.id; x.approach = 0; x.effects = []; x.threat = Object.assign({}, x.threat, { [h.id]: 1e12 }); });
  const ev = []; for (let i = 0; i < 6 && !ev.some(x => x.t === 'revive' && x.id === h.id); i++) ev.push(...run(st, 1));
  assert.ok(ev.some(x => x.t === 'revive' && x.id === h.id), 'raised'); assert.ok(!h.chan, 'the channel ended with death, before the stone');
  st.enemies.forEach(x => { x.atk = 1; }); ev.push(...run(st, 3));
  const after = ev.slice(ev.findIndex(x => x.t === 'revive' && x.id === h.id)), again = after.findIndex(x => x.t === 'chan' && x.id === h.id);
  assert.ok(!(again === -1 ? after : after.slice(0, again)).some(x => x.src === h.id && x.chan === sk), 'no tick of the old channel');
});

ok('soulstone on the warlock: Demon Armor is back for the rest of the fight; Soul Link and Demonic Sacrifice, lost with death, are not', () => {
  const st = battle([warlock(50, { spec: 'demo', pet: 'voidwalker', talents: demoDS }), { cls: 'warrior', spec: 'prot', level: 50, race: 'human' }], 3), h = st.heroes[0];
  assert.ok(h.soulLink); h.effects.push({ kind: 'sacrifice', sec: 1800, sacrifice: { school: 'shadow', pct: 15 }, name: 'Прикосновение Тени' });
  B.creatureSchools.damage(st, st.enemies[0], h, 1, { type: 'phys', flat: 1e6, noCrit: true, noMiss: true, pure: true }); assert.ok(h.hp <= 0);
  for (let i = 0; i < 4 && h.hp <= 0; i++) run(st, 1);
  assert.ok(h.hp > 0, 'raised'); assert.ok(h.effects.some(f => f.name === B.SKILLS.demonarmor.name && f.kind === 'hot'), 'Demon Armor regeneration');
  assert.equal(h.soulLink, null); assert.ok(!h.effects.some(f => f.sacrifice || f.kind === 'soullink'));
});

ok('Soul Link breaks the moment the demon dies (kill), not at the warlock\'s next turn', () => {
  const st = battle([warlock(50, { spec: 'demo', pet: 'voidwalker', talents: demoDS })], 3), h = st.heroes[0], p = st.pets[0];
  assert.ok(h.soulLink);
  B.creatureSchools.damage(st, st.enemies[0], p, 1, { type: 'phys', flat: 1e6, noCrit: true, noMiss: true, pure: true });
  assert.ok(p.hp <= 0); assert.equal(h.soulLink, null); assert.equal(p.petDmg, undefined);
});

ok('Destruction at 60: Shadow Bolt is the main spell with Improved Searing Pain too (no switch to Searing Pain), Searing Pain on a target immune to shadow', () => {
  B.setTestCap(60);
  const run = immune => { const k = {}; for (let s = 1; s <= 3; s++) { const st = battle([warlock(60, { spec: 'destro', talents: B.specTalents.rules('warlock', 'destro').line(60) })], s), h = st.heroes[0], e = st.enemies[0]; e.maxHp *= 60; e.hp = e.maxHp; h.hp = h.maxHp *= 30; if (immune) e.immune = { shadow: true };
    let g = 0; while (!st.over && g++ < 120 / B.TURN_SEC * ROUND) { h.mana = h.maxMana; B.step(st).forEach(x => { if (x.t === 'skill' && x.src === h.id) k[x.skill] = (k[x.skill] || 0) + 1; }); } } return k; };
  try { const a = run(false), b = run(true); assert.ok(!a.searing && a.shadowbolt > 10, 'Searing Pain only against an enemy immune to Shadow: ' + JSON.stringify(a)); assert.ok(b.searing > 0 && !b.shadowbolt, JSON.stringify(b)); } finally { B.setTestCap(0); }
});

ok('three enemies alone: no Rain of Fire under blows, Agony on each of them (in a party only on the main target); in a party rain when nobody hits the warlock; Seduction is not broken', () => {
  const three = Array(3).fill('riverpawRunt'), cast = (party, tune) => { const st = battle(party, 5, three), h = st.heroes[0], k = {}, agony = new Set(); st.enemies.forEach(e => { e.hp = e.maxHp = 1e6; e.atk = 0.01; }); let hitHeld = 0;
    for (let i = 0; i < 10 * ROUND; i++) { h.hp = h.maxHp; h.mana = h.maxMana; if (tune) tune(st, h); for (const x of B.step(st)) { if (x.t === 'skill' && x.src === h.id) k[x.skill] = (k[x.skill] || 0) + 1; if (x.t === 'dmg' && x.src === h.id && x.tgt === st.enemies[2].id && x.amt > 0) hitHeld++; } st.enemies.forEach(e => { if (e.effects.some(f => f.curse && f.src === h.id)) agony.add(e.id); }); } return { k, agony, hitHeld }; };
  for (const spec of ['aff', 'demo', 'destro']) { const r = cast([warlock(24, { spec })]); assert.ok(!r.k.rainfire, spec + ' ' + JSON.stringify(r.k)); assert.equal(r.agony.size, 3, spec + ' curses ' + r.agony.size); }
  const party = [warlock(24), { cls: 'warrior', spec: 'prot', level: 24, race: 'human' }], onTank = (st, h) => st.enemies.forEach(e => { e.threat = { [st.heroes[1].id]: 1e9 }; e.aggro = st.heroes[1].id; });
  assert.ok(cast(party, onTank).k.rainfire > 0, 'party');
  const held = cast([warlock(24, { pet: 'succubus' })], (st, h) => { const e = st.enemies[2]; if (!e.effects.some(f => f.brk)) e.effects.push({ kind: 'stun', brk: true, sec: 999, src: h.id, name: 'x', icon: 'x' }); h.hp = Math.round(h.maxHp * 0.45); h.cd.fear = 999; });
  assert.ok(held.k.drainlife > 0, JSON.stringify(held.k)); assert.equal(held.hitHeld, 0, 'the seduced enemy takes no damage');
});
ok('Improved Drain Life taken: under blows Affliction drains life instead of Shadow Bolt; without the talent — Shadow Bolt; nobody hits it — Shadow Bolt', () => {
  const line = B.specTalents.rules('warlock', 'aff').line(30), bare = Object.assign({}, line); delete bare.impdrainlife;
  const casts = (talents, near) => { const st = battle([warlock(30, { talents })], 5, ['riverpawRunt']), h = st.heroes[0], k = { drainlife: 0, shadowbolt: 0 }, e = st.enemies[0]; e.hp = e.maxHp = 1e6; e.atk = 0.01;
    for (let i = 0; i < 12 * ROUND; i++) { h.hp = Math.round(h.maxHp * 0.7); h.mana = h.maxMana; h.cd.fear = 999; h.effects = h.effects.filter(f => f.kind !== 'trance'); if (!near) { e.aggro = null; e.threat = { [st.pets[0].id]: 1e9 }; e.aggro = st.pets[0].id; } for (const x of B.step(st)) if (x.t === 'skill' && x.src === h.id && x.skill in k) k[x.skill]++; } return k; };
  assert.ok(line.impdrainlife >= 3); const on = casts(line, true), away = casts(line, false), off = casts(bare, true);
  assert.ok(on.drainlife > on.shadowbolt, 'talent ' + JSON.stringify(on)); assert.ok(off.shadowbolt > 0 && !off.drainlife, 'no talent ' + JSON.stringify(off)); assert.ok(away.shadowbolt > 0 && !away.drainlife, 'not hit ' + JSON.stringify(away));
});

ok('Blood Pact: the stamina of the rank on the whole party while the imp lives, Improved Imp +10% a rank; one imp at a time counts', () => {
  const sta = C.rankAmount(C.petSpellRank('pbloodpact', 30).sta, 30), gain = (h, n) => C.health(h.cls, 30, h.classic.stats.sta + n) - C.health(h.cls, 30, h.classic.stats.sta), party = (pet, o) => [warlock(30, Object.assign({ pet }, o)), { cls: 'warrior', spec: 'arms', level: 30, race: 'human' }];
  const st = battle(party('imp')), bare = battle(party('succubus')), up = battle(party('imp', { spec: 'demo', talents: { impimp: 3 } }));
  st.heroes.forEach((h, i) => { assert.equal(h.maxHp - bare.heroes[i].maxHp, Math.round(gain(bare.heroes[i], Math.round(sta)))); assert.equal(h.hp, h.maxHp, 'starts at full health'); assert.ok(h.effects.some(f => f.kind === 'bloodpact')); });
  assert.equal(up.heroes[1].maxHp - bare.heroes[1].maxHp, Math.round(gain(bare.heroes[1], Math.round(sta * 1.3))));
  const two = battle(party('imp').concat([warlock(30, { main: false, spec: 'demo', talents: { impimp: 3 } })])); assert.equal(two.heroes[1].maxHp, up.heroes[1].maxHp, 'the strongest one, not the sum');
  const solo = battle([warlock(30, { pet: 'imp' })]), imp = solo.pets[0], h = solo.heroes[0];
  for (let i = 0; i < 60 && imp.hp > 0; i++) { imp.hp = 1; h.hp = h.maxHp; solo.enemies.forEach(e => { e.hp = e.maxHp; e.effects = []; e.threat = { [imp.id]: 1e6 }; e.aggro = imp.id; }); B.step(solo); }
  assert.equal(imp.hp, 0); assert.equal(h.maxHp, bare.heroes[0].maxHp, 'gone with the imp'); assert.ok(h.hp <= h.maxHp && !h.effects.some(f => f.kind === 'bloodpact'));
  assert.equal(C.petSpellRank('pbloodpact', 3), null);
});

ok('Sacrifice of the voidwalker: a dying demon or a beaten warlock — a 30 s shield of the rank, the demon is dead; a healthy pair keeps the demon', () => {
  const fight = (o) => { const st = battle([warlock(30, Object.assign({ pet: 'voidwalker' }, o))], 3), h = st.heroes[0], p = st.pets[0]; st.enemies.forEach(e => { e.threat = { [p.id]: 1e6 }; e.aggro = p.id; }); return { st, h, p }; };
  const want = Math.round(C.rankAmount(C.petSpellRank('psacrifice', 30).absorb, 30)), shield = h => h.effects.find(f => f.kind === 'shield' && f.keepCast);
  const a = fight(); B.petAct(a.st, a.p); assert.ok(a.p.hp > 0 && !shield(a.h));
  const b = fight(); b.p.hp = Math.round(b.p.maxHp * 0.15); B.petAct(b.st, b.p); assert.equal(b.p.hp, 0); assert.equal(shield(b.h).amt, want); assert.equal(shield(b.h).sec, 30);
  const c = fight({ spec: 'demo', talents: { demonicembrace: 5, impvoidwalker: 3 } }); c.h.hp = Math.round(c.h.maxHp * 0.3); c.st.enemies.forEach(e => { e.aggro = c.h.id; }); B.petAct(c.st, c.p); assert.equal(shield(c.h).amt, Math.round(C.rankAmount(C.petSpellRank('psacrifice', 30).absorb, 30) * 1.3));
  let blows = 0; c.h.pushback = 0; for (let i = 0; i < 40 && blows < 3; i++) { const f = shield(c.h); if (!f) break; f.amt = 1e4; c.st.enemies.forEach(e => { e.hp = e.maxHp; e.threat = { [c.h.id]: 1e6 }; e.aggro = c.h.id; }); B.step(c.st); if (shield(c.h) && shield(c.h).amt < 1e4) { blows++; assert.equal(c.h.pushback | 0, 0, 'under the shield a blow does not delay the cast'); } } assert.ok(blows, 'the shield was struck');
  const d = fight(); d.p.hp = 1; d.st.enemies.forEach(e => { e.aggro = null; }); B.petAct(d.st, d.p); assert.ok(d.p.hp > 0, 'nobody hits it: no need');
});

console.log('warlock Classic passed:', n);
