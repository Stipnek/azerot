'use strict';
// Enemy skills from Classic data (PLAN «Сейчас» п. 1, Slice 1 step 5; review docs/enemy-skills-2026-12-19.md; engine
// src/scripts/script-05/165-enemy-skills.js; data src/generated/classic-creature-spells.json from scripts/build_creature_spells.py).
// Checks: every enemy of Elwynn runs on its MaNGOS Zero skills (no invented skill, a turn of 6 s), white swings come one by one on the
// attack time, a skill fires on its creature_spells delays (first delay, repeat, chance; a failed chance resets the repeat), on-next-swing
// spells replace a swing, a stun takes its Classic seconds from the hero's next turn, Pierce Armor halves armor, Poisonous Stab slows
// the hero's swings, flee at the health threshold brings the same enemy back unless the enemy is caught, a melee hero cannot reach it.
const assert = require('node:assert/strict');
const B = require('./lib_engine_load.cjs')();
const { green } = require('./lib_green_outfit.cjs');
let n = 0; const ok = (name, f) => { f(); n++; console.log('ok', name); };
const ES = B.enemySkills, DATA = ES.DATA, C = B.classic;
const j = x => JSON.parse(JSON.stringify(x)); /* vm objects have a foreign prototype */
const near = (a, b, m, eps) => assert.ok(Math.abs(a - b) <= (eps || 1e-3), m + ': ' + a + ' vs ' + b);

/* An arena: the given enemies against one hero (or a party) at level L. */
let seq = 0;
function arena(enemies, L, party, seed) {
  const key = '__esk' + (seq++);
  B.ENCOUNTERS[key] = { name: 'esk', place: 'esk', type: 'solo', size: 1, level: L, enemies };
  const st = B.createBattle({ encounter: key, level: L, seed: seed || 7, party: green(party || [{ cls: 'warrior', spec: 'arms', level: L, main: true, race: 'human' }]) });
  return st;
}
/* The enemy acts next; returns its events (with the hero's turn after it when asked). */
const enemyTurn = (st, e) => { [...st.heroes, ...st.enemies].forEach(u => { u.tm = 0; }); e.tm = 1e9; return B.step(st); };
const heroTurn = (st, h) => { [...st.heroes, ...st.enemies].forEach(u => { u.tm = 0; }); h.tm = 1e9; return B.step(st); };
const sturdy = st => { st.heroes.forEach(h => { h.hp = h.maxHp = 1e9; }); st.enemies.forEach(e => { e.hp = e.maxHp = 1e9; }); };
const t0 = ev => ev.find(x => x.t === 'turn').at;

ok('every enemy of Elwynn has its Classic entry; the data names its MaNGOS Zero source', () => {
  assert.deepEqual(j(DATA.zones), ['elwynn']);
  assert.match(DATA.source.repo, /mangoszero\/database/); assert.match(DATA.source.commit, /^[0-9a-f]{40}$/);
  for (const k of ['defiasBandit', 'defiasThug', 'garrick', 'goldtooth', 'hogger', 'koboldMiner', 'morgan', 'murloc', 'princess', 'riverpawOutrunner', 'riverpawRunt', 'stonetuskBoar', 'timberWolf'])
    assert.ok(ES.classicFoe(k), k);
  assert.equal(ES.classicFoe('pillager'), null, 'Westfall stays on the old skills until its PR');
});

ok('a Classic enemy: turn of 6 s, no invented skill, its bar lists only Classic skills', () => {
  const st = arena(['hogger', 'defiasThug', 'riverpawRunt'], 7);
  for (const e of st.enemies) {
    assert.ok(e.foe, e.key); assert.equal(e.spd, 100, 'speed of a hero: one turn per 6 s'); assert.equal(e.ai, 'classic');
    for (const s of e.eskills) assert.ok(/^cs\d+$/.test(s.id) || s.id === 'flee', e.key + ' ' + s.id);
  }
  assert.deepEqual(j(st.enemies.find(e => e.key === 'hogger').eskills.map(s => s.name)), ['Пронзенная броня', 'Удар головой', 'Стремительный напор']);
  assert.deepEqual(j(st.enemies.find(e => e.key === 'defiasThug').eskills), [], 'no skills in Classic: only white swings');
  const old = arena(['pillager'], 14).enemies[0]; assert.ok(!old.foe && old.eskills.length > 0, 'a Westfall enemy keeps its skills');
});

ok('Unit::CalculateSpellDamage: points at the caster level, clamped to the spell levels', () => {
  const sp = DATA.spells, pts = (id, i, L) => j(C.creatureSpellPoints(sp[id].effects[i], sp[id].levels, L));
  assert.deepEqual(pts(8646, 1, 7), { min: 14, max: 14 }, 'Snap Kick at 7: 1 + 2 x 6 + 1');
  assert.deepEqual(pts(6268, 0, 6), { min: 25, max: 25 }, 'Rushing Charge at 6: 9 + 3 x 5 + 1');
  assert.deepEqual(pts(6268, 0, 70), pts(6268, 0, 60), 'MaxLevel 60 caps it');
  assert.deepEqual(pts(6016, 0, 7), { min: -50, max: -50 }, 'Pierce Armor: armor -50%');
});

ok('white swings one by one: a whole turn = 6 s / attack time swings, each from the creature min..max damage', () => {
  const st = arena(['defiasThug'], 7); sturdy(st); const e = st.enemies[0], h = st.heroes[0];
  h.parryBase = h.dodgeBase = 0; h.armorValue = 0; h.armor = 0; st.rnd = () => 0.5; e.crit = 0;
  const cr = C.creatureInFight('defiasThug', 7), ev = enemyTurn(st, e), hits = ev.filter(x => x.t === 'dmg' && x.src === e.id);
  assert.equal(hits.length, Math.ceil(6 / e.attackTime - 1e-9));
  hits.forEach((x, i) => near(x.at - t0(ev), i * e.attackTime, 'swing ' + i + ' at its second'));
  for (const x of hits) assert.equal(x.amt, Math.round((cr.minDamage + cr.maxDamage) / 2), 'rnd 0.5: the middle of the swing range');
});

ok('Snap Kick (creature_spells 65%, first delay 4 s, repeat 5-9 s): replaces the next swing, stuns the hero 2 s', () => {
  const st = arena(['defiasBandit'], 7); sturdy(st); const e = st.enemies[0], h = st.heroes[0];
  h.parryBase = h.dodgeBase = 0; st.rnd = () => 0.3;
  /* the list is checked every 1.2 s: the first check at or after 4 s is 4.8 s; the kick waits for the next swing (attack time 2 s: second 6,
     the first second of the next turn) */
  const ev1 = enemyTurn(st, e); assert.ok(!ev1.some(x => x.t === 'eskill'), 'queued in the first turn, not yet kicked');
  assert.equal(ev1.filter(x => x.t === 'dmg' && x.src === e.id).length, Math.ceil(6 / e.attackTime - 1e-9));
  const own = Math.ceil(4.8 / e.attackTime - 1e-9) * e.attackTime - 6;
  const ev = enemyTurn(st, e), kick = ev.find(x => x.t === 'eskill' && x.id === 'cs8646');
  assert.ok(kick, 'kicked on the swing after 4.8 s'); near(kick.at - t0(ev), own, 'at its swing second');
  const hit = ev.find(x => x.t === 'dmg' && x.src === e.id && x.fx === 'Пинок'); assert.ok(hit && hit.amt > 0, 'the kick deals its points');
  assert.equal(ev.filter(x => x.t === 'dmg' && x.src === e.id && !x.fx).length, Math.ceil(6 / e.attackTime - 1e-9) - 1, 'one white swing less');
  const stun = h.effects.find(f => f.kind === 'stun'); assert.ok(stun && stun.sec === 2 && stun.name === 'Пинок');
  const tm = e.foe.timers[0]; assert.ok(tm.next >= 4.8 + 5 - 1e-9 && tm.next <= 4.8 + 9 + 1e-9, 'repeat 5-9 s after the cast: ' + tm.next);
  /* the hero's next turn starts 2 s late */
  const hv = heroTurn(st, h), first = hv.find(x => x.src === h.id && (x.t === 'auto' || x.t === 'skill'));
  assert.ok(first && first.at - t0(hv) >= 2 - 1e-6, 'stunned 2 s of its turn: ' + (first && first.at - t0(hv)));
  assert.ok(st.log.some(l => /оглушение отнимает 2 с хода/.test(l.text)));
});

ok('a failed chance resets the repeat delay (SPELL_FAILED_TRY_AGAIN); a stun shortens on repeats (diminishing returns)', () => {
  const st = arena(['defiasBandit'], 7); sturdy(st); const e = st.enemies[0], h = st.heroes[0];
  st.rnd = () => 0.9; enemyTurn(st, e);
  assert.ok(!h.effects.some(f => f.kind === 'stun'), '65% failed: no kick');
  const tm = e.foe.timers[0]; assert.ok(tm.next >= 4.8 + 5 - 1e-9 && tm.next <= 4.8 + 9 + 1e-9, 'next try 5-9 s after the failed check: ' + tm.next);
  const st2 = arena(['defiasBandit'], 7); sturdy(st2); const e2 = st2.enemies[0], h2 = st2.heroes[0]; h2.parryBase = h2.dodgeBase = 0; st2.rnd = () => 0.3;
  const secs = []; for (let i = 0; i < 6; i++) { h2.effects = h2.effects.filter(f => f.kind !== 'stun'); enemyTurn(st2, e2); const s = h2.effects.find(f => f.kind === 'stun'); if (s) secs.push(s.sec); }
  assert.deepEqual(secs.slice(0, 2), [2, 1], 'the second kick within 15 s: half');
});

ok('Head Butt and Pierce Armor of Hogger; Rushing Charge on aggro adds to the first swing', () => {
  const st = arena(['hogger'], 7); sturdy(st); const e = st.enemies[0], h = st.heroes[0];
  h.parryBase = h.dodgeBase = 0; st.rnd = () => 0.4;
  const ev = enemyTurn(st, e).concat(enemyTurn(st, e)); /* Pierce Armor waits for the swing after its check */
  assert.ok(ev.some(x => x.t === 'eskill' && x.id === 'cs6268'), 'Rushing Charge on aggro (100%)');
  assert.ok(ev.some(x => x.t === 'eskill' && x.id === 'cs6730'), 'Head Butt in 1-3 s');
  assert.ok(ev.some(x => x.t === 'eskill' && x.id === 'cs6016'), 'Pierce Armor: first delay 4-6 s, on the next swing');
  const pa = h.effects.find(f => f.kind === 'armorpct'); assert.ok(pa && pa.amt === -0.5 && pa.sec === 20);
  assert.equal(ES.armorPctOf(h), 0.5, 'armor halved');
  const ev2 = enemyTurn(st, e);
  assert.ok(!ev2.some(x => x.t === 'eskill' && (x.id === 'cs6268' || x.id === 'cs6016')), 'no repeat within 46 s, aggro once');
});

ok('Poisonous Stab: a nature poison over 15 s and the hero swings 25% slower', () => {
  const st = arena(['murloc'], 8); sturdy(st); const e = st.enemies[0], h = st.heroes[0];
  h.parryBase = h.dodgeBase = 0; st.rnd = () => 0.3;
  const base = B.autoSwingSec(h);
  let ev = []; for (let i = 0; i < 3 && !h.effects.some(f => f.kind === 'dot'); i++) ev = enemyTurn(st, e);
  const dot = h.effects.find(f => f.kind === 'dot'); assert.ok(dot && dot.poison && dot.school === 'nature' && dot.dur === 15);
  assert.equal(dot.flat, 5 * 5, 'five ticks of 5 at level 8 (4 + 0.2 x 1, truncated, + 1)');
  near(B.autoSwingSec(h), base * 1.25, 'attack time x1.25');
});

ok('Morgan the Collector: a warrior without energy still gouges (VMaNGOS Spell::CheckPower) — 1 s into the fight, then every 11-13 s', () => {
  const st = arena(['morgan'], 10); sturdy(st); const e = st.enemies[0], h = st.heroes[0]; st.rnd = () => 0.1;
  assert.deepEqual(j(e.eskills.map(x => x.id)), ['cs1776'], 'Gouge on the panel, no energy or mana cost shown');
  assert.ok(!/энерги|маны/.test(e.eskills[0].text), e.eskills[0].text);
  const ev = enemyTurn(st, e);
  assert.ok(ev.some(x => x.t === 'eskill' && x.id === 'cs1776'), 'Gouge in the first turn');
  const at = ev.find(x => x.t === 'eskill' && x.id === 'cs1776').at;
  assert.ok(ev.some(x => x.t === 'debuff' && x.tgt === h.id && x.at === at), 'the hero is gouged');
  assert.ok(!h.effects.some(x => x.kind === 'stun' && x.spell === 1776), 'damage breaks Gouge: Morgan\'s next swing ends it, as on the server');
});

ok('flee at 15%: the turn is spent running; melee cannot reach; it comes back with the same enemy', () => {
  const st = arena(['riverpawRunt'], 8); const e = st.enemies[0], h = st.heroes[0]; h.hp = h.maxHp = 1e9;
  e.hp = Math.floor(e.maxHp * 0.15);
  const ev = enemyTurn(st, e);
  assert.ok(ev.some(x => x.t === 'eskill' && x.id === 'flee') && !ev.some(x => x.t === 'dmg' && x.src === e.id), 'runs, no swing');
  assert.ok(ES.outOfReach(h, e, {}, 'phys'), 'the warrior cannot reach it'); assert.equal(B.creatureSchools.damage(st, h, e, 1, {}), 0);
  const mage = arena(['riverpawRunt'], 8, [{ cls: 'mage', spec: 'frost', level: 8, main: true }]).heroes[0];
  assert.ok(!ES.outOfReach(mage, e, {}, 'magic'), 'spells reach it');
  const ev2 = enemyTurn(st, e);
  assert.equal(st.enemies.length, 2, 'a second Riverpaw Runt'); assert.equal(st.enemies[1].key, 'riverpawRunt'); assert.equal(st.enemies[1].hp, st.enemies[1].maxHp);
  assert.ok(ev2.some(x => x.t === 'pull'), 'the help comes as a pull');
  assert.ok(!ES.outOfReach(h, e, {}, 'phys'), 'back in reach');
  e.hp = 1; assert.ok(!enemyTurn(st, e).some(x => x.id === 'flee'), 'flees once');
});

ok('flee: caught by a hero slow, root or stun — no help; a boss finds no help (MaNGOS: panic and return)', () => {
  const st = arena(['riverpawRunt'], 8); const e = st.enemies[0], h = st.heroes[0]; h.hp = h.maxHp = 1e9;
  e.hp = Math.floor(e.maxHp * 0.1); enemyTurn(st, e);
  e.effects.push({ kind: 'slow', amt: 0.5, turns: 2, src: h.id, name: 'Подрезать сухожилия' });
  assert.ok(!ES.outOfReach(h, e, {}, 'phys'), 'caught: melee hits it again');
  enemyTurn(st, e); assert.equal(st.enemies.length, 1, 'no help');
  const sb = arena(['goldtooth'], 6); const g = sb.enemies[0]; sb.heroes[0].hp = sb.heroes[0].maxHp = 1e9;
  g.hp = Math.floor(g.maxHp * 0.2); assert.ok(enemyTurn(sb, g).some(x => x.id === 'flee'), 'Goldtooth flees at 20%');
  enemyTurn(sb, g); assert.equal(sb.enemies.length, 1, 'no second Goldtooth');
});

ok('Thrash of the Riverpaw Outrunner: two extra swings on its own delay; Defensive Stance of Garrick: -10% dealt and taken', () => {
  const st = arena(['riverpawOutrunner'], 8); sturdy(st); const e = st.enemies[0], h = st.heroes[0]; h.parryBase = h.dodgeBase = 0; st.rnd = () => 0.99;
  let seen = null; for (let i = 0; i < 4 && !seen; i++) { const ev = enemyTurn(st, e); if (ev.some(x => x.t === 'eskill' && x.id === 'cs3391')) seen = ev; }
  assert.ok(seen, 'Thrash within 8-12 s');
  const k = seen.findIndex(x => x.t === 'eskill' && x.id === 'cs3391'), at = seen[k].at;
  assert.equal(seen.filter(x => x.t === 'dmg' && x.src === e.id && Math.abs(x.at - at) < 1e-6).length >= 2, true, 'two swings at the same second');
  const sg = arena(['garrick'], 3); sturdy(sg); const g = sg.enemies[0]; enemyTurn(sg, g);
  const f = g.effects.find(x => x.kind === 'fstance'); assert.ok(f && Math.abs(f.dealt - 0.9) < 1e-9 && Math.abs(f.taken - 0.9) < 1e-9);
});

ok('a cast with a cast time (none in Elwynn; the path Westfall casters take): eskill with end, the effect at the end, no swings while casting', () => {
  const st = arena(['defiasThug'], 7); sturdy(st); const e = st.enemies[0], h = st.heroes[0]; h.parryBase = h.dodgeBase = 0; st.rnd = () => 0.5;
  DATA.spells.__test = { name: 'Test Bolt', nameRu: 'Проба', cast: 3, school: 'fire', cost: { power: 'mana', amount: 0 }, range: [0, 30], levels: [1, 1, 0], dispel: null, melee: false, nextSwing: false,
    effects: [{ type: 'damage', bp: 99, die: 1, perLevel: 0 }] };
  try {
    e.foe.timers.push({ s: { spell: '__test', via: 'list', chance: 100, target: 'victim', flags: [], init: [1, 1], repeat: [30, 30] }, next: null, done: false });
    const ev = enemyTurn(st, e), c = ev.find(x => x.t === 'eskill' && x.id === 'cs__test');
    assert.ok(c, 'cast started'); near(c.at - t0(ev), 1.2, 'at the first list check after 1 s'); near(c.end - c.at, 3, 'end: 3 s later');
    const hit = ev.find(x => x.t === 'dmg' && x.src === e.id && x.fx === 'Проба'); assert.ok(hit, 'the bolt lands'); near(hit.at, c.end, 'at the end of the cast');
    assert.ok(!ev.some(x => x.t === 'dmg' && x.src === e.id && !x.fx && x.at > c.at + 1e-6 && x.at < c.end - 1e-6), 'no white swing while casting');
  } finally { delete DATA.spells.__test; }
});

console.log('enemy skills (Classic) passed: ' + n);
