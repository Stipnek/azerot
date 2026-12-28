'use strict';
// Health and mana outside battle (owner 2026-12-25): the shared module src/core/recovery.js in the built engine, Classic numbers and our rules of eating on the move.
const assert = require('node:assert/strict'), fs = require('node:fs');
const B = require('./lib_engine_load.cjs')();
const R = B.recovery, ITEMS = JSON.parse(fs.readFileSync(__dirname + '/../src/generated/quest-data.json', 'utf8')).items;
const man = o => Object.assign({ level: 20, hp: 100, maxHp: 1000, mana: 0, maxMana: 0, unit: 1, hpTick: 0, manaTick: 0, meal: {} }, o);
const bag = (health, mana, stock) => [(m, kind) => { const i = ITEMS[kind === 'health' ? health : mana]; return i ? { id: i.id, amount: i.meal[0], secs: i.meal[1], level: i.requiredLevel || 1, count: stock[i.id] || 0 } : null; }, id => { stock[id]--; }];
let n = 0; const ok = (name, fn) => { fn(); n++; console.log('ok ' + name); };
ok('Classic regeneration by spirit (GameObjects OCTRegenHPPerSpt / OCTRegenMPPerSpt), never negative', () => {
  for (const cls of Object.keys(B.CLASSES)) { const a = B.classic.spiritHealthPerTick(cls, 20), b = B.classic.spiritHealthPerTick(cls, 60); assert.ok(a >= 0 && b > a, cls); assert.ok(B.classic.spiritHealthPerTick(cls, 0) >= 0, cls); }
  assert.ok(B.classic.spiritHealthPerTick('warrior', 40) > B.classic.spiritHealthPerTick('priest', 40), 'a warrior grows health faster than a priest');
});
ok('food ticks every 2 seconds in real time; one piece gives the number written on it and only one is charged', () => {
  const stock = { 422: 5 }, m = man({ maxHp: 700 }), [amount, secs] = ITEMS[422].meal, [p, e] = bag(422, 0, stock);
  assert.equal(R.pass([m], 0, p, e), 0); assert.equal(m.hp, 100, 'nothing at once'); assert.equal(stock[422], 4); assert.equal(m.meal.health.id, 422);
  R.pass([m], 7, p, e); assert.ok(Math.abs(m.hp - 100 - 3 * amount / Math.round(secs / 2)) < 1e-6, 'three ticks in 7 s'); assert.equal(R.pass([m], 7, p, e), 6, 'the odd second waits for the next time');
  const one = man({ maxHp: 100 + amount }); const s1 = { 422: 1 }; R.pass([one], 600, ...bag(422, 0, s1)); assert.ok(Math.abs(one.hp - one.maxHp) < 1e-6); assert.equal(s1[422], 0);
});
ok('the next piece only when at least half of it is missing; the rest grows by spirit; full — nothing is eaten', () => {
  const amount = ITEMS[422].meal[0];
  for (const [lack, eaten] of [[amount * 0.49, 0], [amount * 0.5, 1], [0, 0], [amount * 1.6, 2], [amount * 1.4, 1]]) { const stock = { 422: 9 }, m = man({ hp: 2000 - lack, maxHp: 2000 }); R.pass([m], 600, ...bag(422, 0, stock)); assert.equal(9 - stock[422], eaten, 'lack ' + lack); }
  const m = man({ hp: 990, hpTick: 3 }); R.pass([m], 8, () => null); assert.equal(m.hp, 1000);
});
ok('stops at the end of the stock; the level of the food holds; mana is counted in the units of Classic', () => {
  const s = { 422: 2 }, m = man({ maxHp: 9000 }); R.pass([m], 3600, ...bag(422, 0, s)); assert.equal(s[422], 0); assert.ok(Math.abs(m.hp - 100 - 2 * ITEMS[422].meal[0]) < 1e-6);
  const low = man({ level: 14 }), s2 = { 422: 2 }; R.pass([low], 600, ...bag(422, 0, s2)); assert.equal(s2[422], 2); assert.equal(low.hp, 100);
  const w = man({ hp: 1000, maxMana: 500, unit: 0.1 }), s3 = { 1205: 1 }; R.pass([w], 600, ...bag(0, 1205, s3)); assert.ok(Math.abs(w.mana - ITEMS[1205].meal[0] * 0.1) < 1e-6);
});
ok('a closed game: hours pass at once and end full', () => {
  const m = man({ hpTick: 1, maxMana: 100, manaTick: 0.5 }), t = Date.now(); R.pass([m], 86400 * 365, () => null); assert.ok(R.full(m)); assert.ok(Date.now() - t < 200);
  assert.equal(R.pass([man()], -50, () => null), 0, 'a clock turned back gives nothing');
});
ok('the mage of the party: water from 4, food from 6, the best rank the eater may take', () => {
  assert.equal(R.conjured(3, 'mana', 3), null); assert.equal(R.conjured(4, 'mana', 4).from, 4); assert.equal(R.conjured(5, 'health', 5), null); assert.equal(R.conjured(6, 'health', 6).from, 6);
  assert.ok(R.conjured(20, 'mana', 20).amount > R.conjured(20, 'mana', 4).amount, 'a low companion drinks a lower rank');
});
ok('a new hero: 4 food, casters 2 water more, warriors and rogues food only; every item exists in the game', () => {
  const kinds = (race, cls) => R.starter(race, cls).map(x => (assert.ok(ITEMS[x[0]] && ITEMS[x[0]].meal, race + ' ' + cls + ' ' + x[0]), ITEMS[x[0]].restores + x[1])).join();
  assert.equal(kinds('human', 'warrior'), 'health4'); assert.equal(kinds('human', 'rogue'), 'health4'); assert.equal(kinds('human', 'mage'), 'health4,mana2');
});
ok('partyAid gives no free healing in the world, between the rooms of a dungeon a healer heals; the dead get up with half', () => {
  const H = (cls, role) => ({ cls, role, level: 20, manaUnit: 1 }), C = (hp, mana) => ({ hp, maxHp: 100, mana, maxMana: 100 });
  let c = [C(10, 40), C(30, 100)]; const team = [H('warrior', 'dps'), H('priest', 'healer')]; assert.equal(B.partyAid(team, c).length, 0); assert.deepEqual([c[0].hp, c[1].hp, c[1].mana], [10, 30, 100]);
  B.partyAid(team, c, true); assert.equal(c[0].hp, 100); assert.equal(c[0].mana, 40);
  c = [C(0, 0)]; B.partyAid([H('rogue', 'dps')], c); assert.deepEqual([c[0].hp, c[0].mana], [50, 50]);
});
ok('water begun before the battle goes on in it (owner 2026-12-27): the numbers of the item, only its own seconds, nothing for those without mana', () => {
  const [amount, secs] = ITEMS[159].meal, ticks = secs / 2, drink = { id: 159, name: 'вода', left: ticks, per: amount / ticks };
  const start = (cls, d) => B.createBattle({ party: [{ cls, level: 10 }], main: cls, encounter: 'hogger', level: 10, seed: 3, carry: [{ hp: 100, mana: 0, drink: d }] }), m = start('mage', drink).heroes[0], dry = start('mage').heroes[0], w = start('warrior', drink).heroes[0];
  const f = m.effects.find(x => x.kind === 'drink'); assert.ok(f && f.sec === secs); assert.ok(Math.abs(B.manaRegenOf(m) - B.manaRegenOf(dry) - amount / ticks * m.manaUnit * B.classic.TURN_SECONDS / 2) < 1e-6, 'its share of a turn');
  f.sec = 0; assert.equal(B.manaRegenOf(m), B.manaRegenOf(dry), 'drunk up'); assert.ok(!w.effects.some(x => x.kind === 'drink'));
  const run = d => { const st = start('mage', d); let most = 0; for (let i = 0; i < 40 && !st.over; i++) { B.step(st); most = Math.max(most, st.heroes[0].mana); } return [most, st.heroes[0].effects.some(x => x.kind === 'drink')]; }; assert.ok(run(drink)[0] > run()[0], 'more mana in the battle');
});
// Healing after a fight (owner 2026-12-28)
const run = (who, secs, still = 0, eats = () => null) => { const clock = { at: 0, casts: {}, free: {}, spent: {} }, log = []; let last = '';
  for (let now = 0; now <= secs * 1000; now += 500) { R.mend(who, clock, now, typeof still === 'function' ? still(now) : still, s => R.pass(who, s, eats, () => {})); const c = JSON.stringify(clock.casts); if (c !== last) log.push([now, JSON.parse(c)]); last = c; } return { clock, log }; };
const unit = (key, o) => Object.assign(man({ hpTick: 0, manaGear: 0, manaRest: 0 }), { key }, o);
ok('a healer heals himself first, then the most wounded; each cast takes its time and mana; the end — all full or no mana', () => {
  const h = unit('me', { hp: 700, mana: 100, maxMana: 100, mend: { sec: 2, cost: 10, amount: 200 } }), a = unit('a', { hp: 500 }), b = unit('b', { hp: 900 }), r = run([h, a, b], 30);
  assert.deepEqual([h.hp, a.hp, b.hp], [1000, 1000, 1000]); assert.equal(h.mana, 100 - 10 * (2 + 3 + 1)); assert.deepEqual(r.log.filter(x => x[1].me).map(x => x[1].me.target), ['me', 'me', 'a', 'a', 'a', 'b']);
  assert.deepEqual(r.log.filter(x => x[1].me).map(x => x[1].me.start), [0, 2000, 4000, 6000, 8000, 10000]);
  const dry = unit('me', { hp: 100, mana: 25, maxMana: 100, mend: { sec: 2, cost: 10, amount: 100 } }); run([dry], 60); assert.equal(dry.hp, 300); assert.equal(dry.mana, 5);
});
ok('no casting on the way; he starts when he stops; nobody outside the team is healed', () => {
  const mk = () => unit('me', { hp: 800, mana: 100, maxMana: 100, mend: { sec: 2, cost: 10, amount: 200 } }), w = mk(); run([w], 60, null); assert.equal(w.hp, 800);
  const s = mk(), r = run([s], 20, now => now < 5000 ? null : 5000); assert.equal(r.log.find(x => x[1].me)[1].me.start, 5000); assert.equal(s.hp, 1000);
  const out = unit('x', { hp: 10, away: true }); run([unit('me', { hp: 1000, mana: 100, maxMana: 100, mend: { sec: 2, cost: 10, amount: 200 } }), out], 60); assert.equal(out.hp, 10);
});
ok('two healers do not heal the same wound twice; the spirit is silent for 5 s after a cast, the gear is not', () => {
  const mk = k => unit(k, { mana: 100, maxMana: 100, hp: 1000, mend: { sec: 2, cost: 10, amount: 500 } }), a = mk('a'), b = mk('b'), w = unit('w', { hp: 600 }); run([a, b, w], 10); assert.equal(w.hp, 1000); assert.equal(a.mana + b.mana, 190);
  const h = unit('me', { hp: 900, mana: 50, maxMana: 100, manaRest: 5, manaGear: 1, mend: { sec: 2, cost: 10, amount: 100 } }), other = unit('w', { hp: 1 }); run([h, unit('w', { hp: 999.5, hpTick: 0.01 })], 0); assert.equal(h.mana, 50);
  const c = { at: 0, casts: {}, free: {}, spent: { me: 0 } }; const q = unit('me', { hp: 1000, mana: 50, maxMana: 100, manaRest: 5, manaGear: 1, mend: { sec: 2, cost: 200, amount: 100 } }); c.spent.me = 1; c.at = 2; R.mend([q, unit('w', { hp: 1 })], c, 10002, 0, s => R.pass([q], s, () => null, () => {})); assert.equal(q.mana, 50 + 1 * 3 + 5 * 2);
});
ok('a healer who left the party in the middle of a cast: the cast is gone, the wound stays', () => { const p = unit('priest', { mana: 100, maxMana: 100, mend: { sec: 2, cost: 10, amount: 50 } }), h = unit('me', { hp: 40, hpTick: 0 }), c = { at: 0, casts: {}, free: {}, spent: {} }, go = now => R.mend([h, p], c, now, 0, s => R.pass([h, p], s, () => null, () => {})); go(1000); assert.ok(c.casts.priest); p.mend = null; go(1500); assert.deepEqual(c.casts, {}); go(9000); assert.equal(h.hp, 40); });
ok('a closed game with a healer: a year passes at once', () => { let calls = 0; const h = unit('me', { hp: 1, hpTick: 0.001, mana: 5, maxMana: 100, manaRest: 0.001, mend: { sec: 2, cost: 10, amount: 1 } }), c = { at: 0, casts: {}, free: {}, spent: {} }; R.mend([h], c, 86400e3 * 365, 0, s => { calls++; return R.pass([h], s, () => null, () => {}); }); assert.ok(R.full(h) && calls <= 2001, String(calls)); });
ok('the spell of the healer is his own rank of Classic: cost, seconds, amount', () => {
  for (const [cls, spec, spell] of [['druid', 'bear', 'htouch'], ['paladin', 'ret', 'holylight'], ['priest', 'shadow', 'pheal']]) {

    const h = B.createBattle({ party: [{ cls, spec, level: 20 }], main: cls, encounter: 'hogger', level: 20, seed: 1, preview: true }).heroes[0], m = B.mendSpell(h), r = B.classic.spellRank(B.CLASSIC_SPELLS[spell].ranks, 20);
    assert.equal(m.skill, spell); assert.equal(m.sec, r.cast); assert.ok(Math.abs(m.cost / h.manaUnit - r.mana) < 1, cls + ' cost ' + m.cost / h.manaUnit + ' ' + r.mana);
    const avg = (B.classic.rankAmount(r.direct.min, 20) + B.classic.rankAmount(r.direct.max, 20)) / 2; assert.ok(m.amount >= avg - 1 && m.amount < avg * 1.35, cls + ' ' + m.amount + ' ' + avg);
  }
  const w = B.createBattle({ party: [{ cls: 'mage', level: 20 }], main: 'mage', encounter: 'hogger', level: 20, seed: 1, preview: true }).heroes[0]; assert.equal(B.mendSpell(w), null);
});
console.log(n + ' recovery rules passed');
