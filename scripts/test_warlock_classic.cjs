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
const run = (st, turns) => { const ev = []; for (let i = 0; i < turns && !st.over; i++) { B.step(st); ev.push(...st.events); st.events.length = 0; } return ev; };

ok('trainer list: Classic levels (MaNGOS npc_trainer), the same for every spec; talent abilities only from talents', () => {
  const want = { shadowbolt: 1, demonskin: 1, immolate: 1, corruption: 4, weakness: 4, lifetap: 6, agony: 8, fear: 8, drainsoul: 10, healthfunnel: 12,
    drainlife: 14, searing: 18, demonarmor: 20, rainfire: 20, hellfire: 30, elements: 32, howl: 40, deathcoil: 42, cshadow: 44, soulfire: 48, doom: 60 };
  assert.deepEqual(Object.fromEntries(plainOf(W.TRAINER)), want);
  for (const spec of ['aff', 'demo', 'destro']) assert.deepEqual([...B.CLASSES.warlock.specs[spec].skills], Object.keys(want), spec);
  for (const id of ['amplify', 'siphon', 'darkpact', 'shadowburn', 'conflag']) assert.ok(!(id in want), id);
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
    const ev = run(st, 3);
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

ok('curses: one per enemy from the warlock; Curse of Weakness until Curse of Agony is learned; agony ramps (MaNGOS: shares sum to the whole)', () => {
  const st = battle([warlock(20)], 3), h = st.heroes[0];
  run(st, 6);
  st.enemies.forEach(e => assert.ok(e.effects.filter(f => f.curse && f.src === h.id).length <= 1));
  const low = battle([warlock(6)], 3), lh = low.heroes[0]; run(low, 4);
  assert.ok(low.enemies.some(e => e.effects.some(f => f.kind === 'cweak' && f.src === lh.id)) || low.over, 'Curse of Weakness at 6');
  let s = 0; for (let t = 0; t < 4; t++) s += W.agonyShare({ dur: 24, sec: 24 - t * 6, cover: 1 }); assert.ok(W.agonyShare({ dur: 24, sec: 24, cover: 1 }) < 0.25 && W.agonyShare({ dur: 24, sec: 6, cover: 1 }) > 0.25, 'ramps up');
  assert.ok(Math.abs(s - 1) < 1e-9, 'agony shares');
});

ok('demon talents act on the demon: Fel Stamina health, Improved Imp Firebolt, Improved Lash of Pain cooldown −3 s a rank', () => {
  const base = battle([warlock(30, { spec: 'demo', pet: 'succubus' })]), tal = battle([warlock(30, { spec: 'demo', pet: 'succubus', talents: { impimp: 3, demonicembrace: 2, felintellect: 5, felstamina: 5 } })]);
  const p0 = base.pets[0], p1 = tal.pets[0];
  assert.equal(p1.maxHp, Math.round(p0.maxHp * 1.15)); assert.equal(p1.maxPw, Math.round(p0.maxPw * 1.15));
  const lash = battle([warlock(30, { spec: 'destro', pet: 'succubus', talents: { impshadowbolt: 5, bane: 5, impfirebolt: 2, implash: 2 } })]); assert.deepEqual(lash.talentErrors, undefined); assert.equal(lash.pets[0].cdCut.plash, 6);
  const imp = battle([warlock(30, { spec: 'demo', talents: { impimp: 3 } })]).pets[0]; assert.ok(Math.abs(imp.skillMul.pfireball - 1.3) < 1e-9);
});

console.log('warlock Classic passed:', n);
