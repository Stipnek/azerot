'use strict';
// Enemy skills from Classic data (PLAN «Сейчас» п. 1, Slice 1 step 5; review docs/enemy-skills-2026-12-19.md; engine
// src/scripts/script-05/165-enemy-skills.js; data src/generated/classic-creature-spells.json from scripts/build_creature_spells.py).
// Checks: every enemy of Elwynn, Westfall and Redridge runs on its VMaNGOS skills (no invented skill, a turn of 6 s), white swings come one by one on the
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
const ROUND = B.ROUND_SEC / B.TURN_SEC; /* a round of 6 s = three turns of 2 s (short turns, owner 2026-12-25) */
const t0 = ev => ev.find(x => x.t === 'turn').at;
const oneTurn = (st, u) => { [...st.heroes, ...st.enemies].forEach(x => { x.tm = 0; }); u.tm = 1e9; return B.step(st); };
/* The turns of a round follow one another: the seconds of the events are put on one clock from the first turn (nobody else acts between). */
const round = (st, u) => {
  const all = []; let base;
  for (let i = 0; i < ROUND && !st.over; i++) {
    const ev = oneTurn(st, u), at = t0(ev); if (base === undefined) base = at;
    const by = base + i * B.TURN_SEC - at; ev.forEach(x => { if (x.at !== undefined) x.at += by; if (x.end !== undefined) x.end += by; }); all.push(...ev);
  }
  return all;
};
const enemyTurn = round, heroTurn = round;
const sturdy = st => { st.heroes.forEach(h => { h.hp = h.maxHp = 1e9; }); st.enemies.forEach(e => { e.hp = e.maxHp = 1e9; }); };

ok('every enemy of Elwynn, Westfall, Redridge and Duskwood has its Classic entry; the data names its VMaNGOS source', () => {
  assert.deepEqual(j(DATA.zones), ['elwynn', 'westfall', 'lochmodan', 'redridge', 'duskwood', 'wetlands_route', 'hillsbrad', 'alterac', 'arathi', 'stranglethorn', 'dunmorogh', 'badlands', 'teldrassil', 'darkshore', 'moonglade', 'swampofsorrows']);
  assert.match(DATA.source.world.repo, /brotalnia\/database/); assert.match(DATA.source.core.repo, /vmangos\/core/); assert.match(DATA.source.core.commit, /^[0-9a-f]{7,40}$/);
  for (const k of ['defiasBandit', 'defiasThug', 'garrick', 'goldtooth', 'hogger', 'koboldMiner', 'morgan', 'murloc', 'princess', 'riverpawOutrunner', 'riverpawRunt', 'stonetuskBoar', 'timberWolf'])
    assert.ok(ES.classicFoe(k), k);
  for (const k of ['pillager', 'murlocNetter', 'murlocOracle', 'murlocTidehunter', 'trapper', 'looter', 'defiasSmuggler', 'defiasHenchman', 'fleshripper', 'oldMurkEye', 'courier', 'youngGoretusk'])
    assert.ok(ES.classicFoe(k), k);
  for (const k of ['blackrockGrunt', 'blackrockSentry', 'blackrockShadowcaster', 'fangore', 'gathIlzogg', 'morganth', 'murlocFlesheater', 'murlocNightcrawler',
    'murlocShorestriker', 'redridgeBrute', 'redridgeMongrel', 'redridgeMystic', 'redridgePoacher', 'rr_bchampion', 'rr_bellygrub', 'shadowServant', 'shadowhideBrute',
    'shadowhideGnoll', 'shadowhideWarrior', 'tarantula', 'tharilzun', 'whelp', 'yowler', 'morganthMinion', 'morganthSuccubus'])
    assert.ok(ES.classicFoe(k), k);
  for (const k of ['blackRavager', 'carrionRecluse', 'dw_morladim', 'eliza', 'fleshEater', 'insaneGhoul', 'morbentFel', 'nightbaneRunner', 'nightbaneTainted',
    'nightbaneVileFang', 'nightbaneWeaver', 'plagueSpreader', 'pygmyVenomSpider', 'skeletalFiend', 'skeletalHealer', 'skeletalHorror', 'skeletalMage', 'skeletalRaider',
    'skeletalWarder', 'skeletalWarrior', 'splinterFistWarrior', 'stalvan', 'starvingDireWolf', 'zzarcVul', 'elizaGuard'])
    assert.ok(ES.classicFoe(k), k);
  for (const k of ['hb_coastrunner', 'hb_muckdweller', 'hb_oracle', 'hb_shorehunter', 'hb_siren', 'hb_snapjaw', 'hb_tidehunter'])
    assert.ok(ES.classicFoe(k), k);
  /* Every enemy a player can meet: the quest fights, the quest goals (they go into the fight, script-06/030), escort waves, gather guards, the dungeon rooms. */
  const seen = new Set(Object.values(B.ENCOUNTERS).filter(e => e.type === 'dungeon').flatMap(e => j(e.enemies)));
  const fights = require('../src/generated/quest-fights.json').fights;
  for (const [k, v] of Object.entries(require('../src/generated/quest-data.json').quests)) {
    ((fights[k] && fights[k].enc.enemies) || []).forEach(e => seen.add(e)); (v.quest.goals || []).forEach(g => [g.enemy, ...(g.also || [])].forEach(e => e && seen.add(e)));
    ((v.escort && v.escort.waves) || []).flat().forEach(e => seen.add(e)); ((v.gather && v.gather.guard) || []).forEach(e => seen.add(e));
  }
  seen.delete('trainingDummy');
  assert.ok(seen.size > 130, String(seen.size));
  assert.deepEqual([...seen].filter(k => !ES.classicFoe(k)), [], 'no old enemy on the quest path or in the dungeon');
});

ok('no dead invented fields: a Classic enemy whose every clone is Classic has no old ai, spd, skills or phases in its zone file (ESK2)', () => {
  const clones = require('../src/generated/quest-fights.json').enemies, own = {};
  for (const [k, v] of Object.entries(clones)) if (v.base) (own[v.base] = own[v.base] || []).push(k);
  let n = 0;
  for (const k of Object.keys(DATA.enemies)) {
    const d = B.ENEMIES[k]; if (!d || (clones[k] && clones[k].base) || !(own[k] || []).every(c => DATA.enemies[c])) continue; /* a base of old enemies elsewhere keeps them */
    for (const f of ['ai', 'spd', 'skills', 'phases']) assert.equal(d[f], undefined, k + '.' + f);
    n++;
  }
  assert.ok(n >= 11, String(n));
});

ok('a Classic enemy: turn of 6 s, no invented skill, its bar lists only Classic skills', () => {
  const st = arena(['hogger', 'defiasThug', 'riverpawRunt'], 7);
  for (const e of st.enemies) {
    assert.ok(e.foe, e.key); assert.equal(e.spd, 100, 'speed of a hero: one turn per 6 s'); assert.equal(e.ai, 'classic');
    for (const s of e.eskills) assert.ok(/^cs\d+$/.test(s.id) || s.id === 'flee', e.key + ' ' + s.id);
  }
  assert.deepEqual(j(st.enemies.find(e => e.key === 'hogger').eskills.map(s => s.name)), ['Пронзенная броня', 'Удар головой', 'Стремительный напор']);
  assert.deepEqual(j(st.enemies.find(e => e.key === 'defiasThug').eskills), [], 'no skills in Classic: only white swings');
  const old = arena(['nightbaneWorgen'], 25).enemies[0]; assert.ok(!old.foe && old.eskills.length > 0, 'an enemy of no quest (test fights only) keeps its skills');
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
  assert.ok(first && first.at - t0(hv) >= 2 - 1e-6, 'stunned for 2 s: ' + (first && first.at - t0(hv)));
  assert.ok(!oneTurn(st, h).some(x => x.t === 'eskill' && x.id === 'stun'), 'the stun is over');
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

ok('flee at 15%: the turn is spent running; melee cannot reach; it comes back with the same enemy 30% of the time (owner 2026-12-29)', () => {
  const st = arena(['riverpawRunt'], 8); const e = st.enemies[0], h = st.heroes[0]; h.hp = h.maxHp = 1e9;
  e.hp = Math.floor(e.maxHp * 0.15);
  const ev = enemyTurn(st, e);
  assert.ok(ev.some(x => x.t === 'eskill' && x.id === 'flee') && !ev.some(x => x.t === 'dmg' && x.src === e.id), 'runs, no swing');
  assert.ok(ES.outOfReach(h, e, {}, 'phys'), 'the warrior cannot reach it'); assert.equal(B.creatureSchools.damage(st, h, e, 1, {}), 0);
  const mage = arena(['riverpawRunt'], 8, [{ cls: 'mage', spec: 'frost', level: 8, main: true }]).heroes[0];
  assert.ok(!ES.outOfReach(mage, e, {}, 'magic'), 'spells reach it');
  st.rnd = () => 0.2; const ev2 = enemyTurn(st, e);
  assert.equal(st.enemies.length, 2, 'a second Riverpaw Runt (roll 0.2 < 0.3)'); assert.equal(st.enemies[1].key, 'riverpawRunt'); assert.equal(st.enemies[1].hp, st.enemies[1].maxHp);
  assert.ok(ev2.some(x => x.t === 'pull'), 'the help comes as a pull');
  assert.ok(!ES.outOfReach(h, e, {}, 'phys'), 'back in reach');
  e.hp = 1; assert.ok(!enemyTurn(st, e).some(x => x.id === 'flee'), 'flees once');
  const s2 = arena(['riverpawRunt'], 8); const e2 = s2.enemies[0]; s2.heroes[0].hp = s2.heroes[0].maxHp = 1e9;
  e2.hp = Math.floor(e2.maxHp * 0.15); enemyTurn(s2, e2); s2.rnd = () => 0.7; enemyTurn(s2, e2);
  assert.equal(s2.enemies.length, 1, 'roll 0.7: it comes back alone (VMaNGOS: panic without help)');
});

ok('flee: caught by a hero slow, root or stun — no help; a boss finds no help', () => {
  const st = arena(['riverpawRunt'], 8); const e = st.enemies[0], h = st.heroes[0]; h.hp = h.maxHp = 1e9;
  e.hp = Math.floor(e.maxHp * 0.1); enemyTurn(st, e);
  e.effects.push({ kind: 'slow', amt: 0.5, turns: 2, src: h.id, name: 'Подрезать сухожилия' });
  assert.ok(!ES.outOfReach(h, e, {}, 'phys'), 'caught: melee hits it again');
  enemyTurn(st, e); assert.equal(st.enemies.length, 1, 'no help');
  const sb = arena(['goldtooth'], 6); const g = sb.enemies[0]; sb.heroes[0].hp = sb.heroes[0].maxHp = 1e9; sb.rnd = () => 0.1;
  g.hp = Math.floor(g.maxHp * 0.2); assert.ok(enemyTurn(sb, g).some(x => x.id === 'flee'), 'Goldtooth flees at 20%');
  enemyTurn(sb, g); assert.equal(sb.enemies.length, 1, 'no second Goldtooth');
});

ok('Thrash of the Riverpaw Outrunner (VMaNGOS: no Thrash proc on spawn): one extra swing on its own delay; Defensive Stance of Garrick: -10% dealt and taken', () => {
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


/* Westfall (VMaNGOS creature_spells, EventAI, spell_template). */
const ev0 = (ev, id) => ev.find(x => x.t === 'eskill' && x.id === id);
const turnsUntil = (st, e, pred, max) => { for (let i = 0; i < (max || 8); i++) { const ev = enemyTurn(st, e); if (pred(ev)) return ev; } return null; };
const MAGE = [{ cls: 'mage', spec: 'frost', level: 14, main: true, race: 'human' }];

ok('Defias Pillager: Frost Armor already on, Fireball every 2 s with its 3 s cast and 90 mana, scaled to its level; no swings while it casts from range', () => {
  const st = arena(['pillager'], 14); sturdy(st); const e = st.enemies[0], h = st.heroes[0]; h.parryBase = h.dodgeBase = 0; st.rnd = () => 0.5;
  const fa = e.effects.find(f => f.kind === 'armorflat' && f.spell === 12544); assert.ok(fa && fa.amt === 11 + 1 + 12 * 13, 'Frost Armor at 14: +168 armor (timerOoc: on before the pull)');
  assert.ok(e.foe.procs.some(p => p.spell === 6136 && p.on === 'struck'), 'Chilled on whoever hits it in melee');
  const mana = e.mana, ev = enemyTurn(st, e), fb = ev.filter(x => x.t === 'eskill' && x.id === 'cs19816');
  assert.ok(fb.length >= 1, 'a Fireball'); near(fb[0].end - fb[0].at, 3, '3 s cast');
  const sp = DATA.spells[19816], m = DATA.warriorMeleeDamage, k = m[13] / m[19];
  const hit = ev.find(x => x.t === 'dmg' && x.fx === 'Огненный шар'); assert.ok(hit, 'it lands'); const landed = ev.filter(x => x.t === 'dmg' && x.fx === 'Огненный шар').length;
  const lo = Math.trunc((sp.effects[0].bp + 1) * k), hi = Math.trunc((sp.effects[0].bp + sp.effects[0].die) * k);
  assert.ok(hit.amt <= Math.round(hi * 1.5) && hit.amt > 0, 'damage x melee(14) / melee(20): ' + lo + '-' + hi + ', got ' + hit.amt);
  assert.ok(hi < sp.effects[0].bp + 1, 'scaled below the level-20 table');
  assert.equal(mana - e.mana, 90 * landed, '90 mana a Fireball, paid when the cast ends');
  assert.ok(!ev.some(x => x.t === 'dmg' && x.src === e.id && !x.fx), 'no white swing: its main spell is ranged (CF_MAIN_RANGED_SPELL)');
  e.mana = 0; const ev2 = turnsUntil(st, e, x => x.some(y => y.t === 'dmg' && y.src === e.id && !y.fx), 2);
  assert.ok(ev2, 'out of mana: it swings in melee');
});

ok('a cast longer than a turn goes on through the turns of the others and lands at its end; a stun or silence cuts it, and a cut cast costs no mana', () => {
  const pull = () => { const st = arena(['pillager'], 14); sturdy(st); st.rnd = () => 0.5; const e = st.enemies[0]; let ev = []; for (let i = 0; i < 8 / B.TURN_SEC && !e.foe.cast; i++) ev = oneTurn(st, e); return { st, e, ev }; };
  const a = pull(), start = a.ev.find(x => x.t === 'eskill' && x.id === 'cs19816'), end = start.end - t0(a.ev);
  assert.ok(end > B.TURN_SEC, 'a 3 s cast runs past the turn: ' + end); assert.ok(!a.ev.some(x => x.t === 'dmg' && x.fx === 'Огненный шар'), 'not landed yet');
  let ev, left = end - B.TURN_SEC; for (; left > B.TURN_SEC - 1e-6; left -= B.TURN_SEC) oneTurn(a.st, a.e);
  ev = oneTurn(a.st, a.e); const hit = ev.find(x => x.t === 'dmg' && x.fx === 'Огненный шар'); assert.ok(hit, 'lands in a later turn'); near(hit.at - t0(ev), left, 'at its end');
  assert.ok(ev.some(x => x.t === 'eskill' && x.id === 'cs19816' && x.held), 'the end of the cast has its event');
  for (const kind of ['stun', 'silence']) {
    const b = pull(), mana = b.e.mana; b.e.effects.push({ kind, sec: 4, src: 'h0', name: 'x' }); const cut = oneTurn(b.st, b.e);
    assert.ok(cut.some(x => x.t === 'castEnd' && x.id === b.e.id && x.cut) && !b.e.foe.cast, kind + ' cuts the cast'); assert.ok(b.e.mana >= mana, 'no mana spent');
  }
});

ok('Pillager against a ranged party: it does not walk in while it can cast; out of mana it walks in', () => {
  const st = arena(['pillager'], 14, MAGE); sturdy(st); const e = st.enemies[0]; st.rnd = () => 0.5;
  const ev = enemyTurn(st, e); assert.ok(!ev0(ev, 'approach') && ev0(ev, 'cs19816'), 'casts from range'); assert.equal(e.near, null);
  e.mana = 0; e.foe.ranged = false; const ev2 = enemyTurn(st, e); assert.ok(ev0(ev2, 'approach'), 'walks in');
});

ok('Frost Armor: a melee hit on the Pillager chills the hero (attack 25% slower); Counterspell blocks its fire school and breaks a cast', () => {
  const st = arena(['pillager'], 14); sturdy(st); const e = st.enemies[0], h = st.heroes[0]; st.rnd = () => 0.5;
  const base = B.autoSwingSec(h); B.creatureSchools.damage(st, h, e, 1, { flat: 10 });
  assert.ok(h.effects.some(f => f.kind === 'atkslow' && f.spell === 6136), 'Chilled'); near(B.autoSwingSec(h), base * 1.25, 'swings x1.25');
  assert.ok(ES.enemyCaster(e), 'a caster for Shield Bash, Pummel, Counterspell');
  B.addEffect(e, { kind: 'silence', sec: 10, src: h.id, name: 'Антимагия' }); assert.ok(e.lockQ, '«Прервано» over it (shown at the end of the turn, 170)');
  const ev = enemyTurn(st, e); assert.ok(ev.some(x => x.t === 'locked' && x.tgt === e.id), '«Прервано» event'); assert.ok(!ev0(ev, 'cs19816'), 'fire is locked');
  assert.ok(ev.some(x => x.t === 'dmg' && x.src === e.id && !x.fx), 'locked out of its main spell: it fights in melee');
});

ok('Murloc Netter: Sunder Armor every 5-9 s while in melee up to 5 stacks, then waits (EventAI phases); Net roots the hero, who still fights', () => {
  const st = arena(['murlocNetter'], 12); sturdy(st); const e = st.enemies[0], h = st.heroes[0]; h.parryBase = h.dodgeBase = 0; st.rnd = () => 0.2;
  enemyTurn(st, e); assert.equal(e.foe.phase, 1, 'aggro: phase 1');
  for (let i = 0; i < 12; i++) enemyTurn(st, e);
  const s = h.effects.find(f => f.kind === 'armorflat' && f.spell === 11971); assert.ok(s && s.stacks === 5, '5 stacks');
  assert.equal(s.amt, -1 + 1 - 8 * 11, 'armor -88 a stack at 12'); assert.equal(e.foe.phase, 2, 'phase 2: no more sunders');
  h.effects = h.effects.filter(f => f.kind !== 'root'); const net = turnsUntil(st, e, ev => !!ev0(ev, 'cs12024'), 8); assert.ok(net, 'Net every 20.5-33 s');
  const root = h.effects.find(f => f.kind === 'root'); assert.ok(root && root.inMelee && root.sec === 5);
  const hv = heroTurn(st, h); assert.ok(!hv.some(x => x.t === 'eskill' && x.id === 'root'), 'rooted next to it: no «Обездвижен», it swings');
});

ok('Defias Trapper: Backstab only when its target hits someone else (decision B10): (swing + 20) x 150%', () => {
  const st = arena(['trapper'], 14); sturdy(st); const e = st.enemies[0], h = st.heroes[0]; h.parryBase = h.dodgeBase = 0; h.armorValue = 0; st.rnd = () => 0.5; e.crit = 0;
  h.hitting = e.id; for (let i = 0; i < 4; i++) { const ev = enemyTurn(st, e); assert.ok(!ev.some(x => x.fx === 'Удар в спину'), 'face to face: no backstab'); }
  h.hitting = 'e999'; const ev = turnsUntil(st, e, x => x.some(y => y.fx === 'Удар в спину'), 4); assert.ok(ev, 'backstab when it hits another');
  const cr = C.creatureInFight('trapper', 14), b = ev.find(x => x.fx === 'Удар в спину');
  assert.equal(b.amt, Math.round(((cr.minDamage + cr.maxDamage) / 2 + 20) * 1.5));
});

ok('Defias Looter: Disarm 6 s — the hero swings bare-handed (2.0 s, 1-2 damage)', () => {
  const st = arena(['looter'], 14); sturdy(st); const e = st.enemies[0], h = st.heroes[0]; h.parryBase = h.dodgeBase = 0; st.rnd = () => 0.3;
  const ev = turnsUntil(st, e, x => !!ev0(x, 'cs6713'), 6); assert.ok(ev, 'Disarm in 2-6 s at 80%');
  const d = h.effects.find(f => f.kind === 'disarm'); assert.ok(d && d.sec === 6);
  assert.equal(B.autoSwingSec(h), C.UNARMED.speed);
});

ok('Defias Henchman: Shield Slam only at a casting hero; Improved Blocking blocks melee by level / 2', () => {
  const st = arena(['defiasHenchman'], 14); sturdy(st); const e = st.enemies[0], h = st.heroes[0]; h.parryBase = h.dodgeBase = 0; st.rnd = () => 0.3;
  for (let i = 0; i < 4; i++) assert.ok(!ev0(enemyTurn(st, e), 'cs8242'), 'a warrior does not cast: no Shield Slam');
  const sm = arena(['defiasHenchman'], 14, MAGE); sturdy(sm); const e2 = sm.enemies[0]; sm.rnd = () => 0.3;
  assert.ok(turnsUntil(sm, e2, x => !!ev0(x, 'cs8242'), 4), 'Shield Slam at the mage');
  e.effects.push({ kind: 'fblock', amt: 100, sec: 6, src: e.id, name: 'Улучшенное блокирование' }); h.hitBonus = 1;
  const before = st.events.length; const dealt = B.creatureSchools.damage(st, h, e, 1, { flat: 100, auto: true });
  assert.ok(st.events.slice(before).some(x => x.t === 'block'), 'blocked'); assert.ok(dealt < 100);
});

ok('Murloc Oracle: Renew only on an ally missing over 20% health, healing over 15 s', () => {
  const st = arena(['murlocOracle', 'murloc'], 14); sturdy(st); const o = st.enemies[0], m = st.enemies[1]; st.rnd = () => 0.95; /* Holy Smite repeats 2-3 s after its 2.5 s cast starts: a late repeat leaves a list check free */
  enemyTurn(st, o); assert.ok(!m.effects.some(f => f.kind === 'hot'), 'nobody hurt: no Renew');
  m.hp = m.maxHp * 0.5; o.foe.timers.find(x => x.s.spell === 6074).next = 0;
  const ev = turnsUntil(st, o, x => !!ev0(x, 'cs6074'), 6); assert.ok(ev, 'Renew (when Holy Smite leaves a list check free)'); const r = m.effects.find(f => f.kind === 'hot'); assert.ok(r && r.sec === 15);
  const hp = m.hp; [...st.heroes, ...st.enemies].forEach(u => { u.tm = 0; }); m.tm = 1e9; B.step(st); assert.ok(m.hp > hp, 'ticks heal');
});

ok('Murloc Tidehunter: Frost Nova roots every hero in melee; poison 15% on its swings (Poison Proc on spawn)', () => {
  const st = arena(['murlocTidehunter'], 14, [{ cls: 'warrior', spec: 'arms', level: 14, main: true, race: 'human' }, { cls: 'rogue', spec: 'combat', level: 14, race: 'human' }]); sturdy(st);
  const e = st.enemies[0]; st.heroes.forEach(h => { h.parryBase = h.dodgeBase = 0; }); st.rnd = () => 0.1;
  assert.ok(e.foe.procs.some(p => p.spell === 744 && p.chance === 15 && p.on === 'hit'));
  const ev = turnsUntil(st, e, x => !!ev0(x, 'cs11831'), 6); assert.ok(ev, 'Frost Nova in 2-7 s');
  for (const h of st.heroes.filter(x => !x.pet)) assert.ok(h.effects.some(f => f.kind === 'root' && f.magic), h.cls + ' rooted (magic)');
  assert.ok(st.heroes.some(h => h.effects.some(f => f.kind === 'dot' && f.poison && f.spell === 744)), 'poisoned by a swing (rnd 0.1 < 15%)');
});

ok('Old Murk-Eye: Volatile Infection (2 s cast) — a disease of 120 s every 15 s; not cast again while it is on the target', () => {
  const st = arena(['oldMurkEye'], 14); sturdy(st); const e = st.enemies[0], h = st.heroes[0]; st.rnd = () => 0.3;
  const ev = turnsUntil(st, e, x => !!ev0(x, 'cs3584'), 2); assert.ok(ev); near(ev0(ev, 'cs3584').end - ev0(ev, 'cs3584').at, 2, '2 s cast');
  const d = h.effects.find(f => f.kind === 'dot' && f.spell === 3584); assert.ok(d && d.disease && d.dur === 120);
  for (let i = 0; i < 3; i++) assert.ok(!ev0(enemyTurn(st, e), 'cs3584'), 'aura not present only');
});

ok('Fleshripper: Muscle Tear — strength -N for 5 s: a warrior loses 2 attack power a point', () => {
  const st = arena(['fleshripper'], 14); sturdy(st); const e = st.enemies[0], h = st.heroes[0]; h.parryBase = h.dodgeBase = 0; st.rnd = () => 0.1;
  const ap = B.meleeAP(h); const ev = turnsUntil(st, e, x => !!ev0(x, 'cs12166'), 4); assert.ok(ev);
  const f = h.effects.find(x => x.kind === 'statloss' && x.stat === 'str'); assert.ok(f && f.amt === 14, 'strength -14 at 14 (-7 + 1 - 1 x (14 - 6))'); assert.equal(ap - B.meleeAP(h), 2 * f.amt);
});

ok('Defias Smuggler: Throw at a ranged party from range; not at a target in melee (5 yd minimum)', () => {
  const st = arena(['defiasSmuggler'], 14, MAGE); sturdy(st); const e = st.enemies[0]; st.rnd = () => 0.5;
  assert.ok(turnsUntil(st, e, x => !!ev0(x, 'cs10277'), 2), 'throws at the mage'); assert.ok(e.foe.ranged);
  const sm = arena(['defiasSmuggler'], 14); sturdy(sm); const e2 = sm.enemies[0]; sm.rnd = () => 0.5;
  for (let i = 0; i < 3; i++) assert.ok(!ev0(enemyTurn(sm, e2), 'cs10277'), 'the warrior is in melee: no Throw');
});

ok('Young Goretusk: Rushing Charge at range 6-15 — one 50% roll at the start of the fight', () => {
  const st = arena(['youngGoretusk'], 12); sturdy(st); const e = st.enemies[0]; st.rnd = () => 0.3;
  assert.ok(ev0(enemyTurn(st, e), 'cs6268'), 'charged'); assert.ok(!ev0(enemyTurn(st, e), 'cs6268'), 'once');
  const s2 = arena(['youngGoretusk'], 12); sturdy(s2); s2.rnd = () => 0.7; assert.ok(!ev0(enemyTurn(s2, s2.enemies[0]), 'cs6268'), 'roll failed');
});

ok('a Classic enemy crits for x2 in melee', () => {
  const st = arena(['defiasThug'], 14); sturdy(st); const e = st.enemies[0], h = st.heroes[0]; h.parryBase = h.dodgeBase = 0; h.armorValue = 0; h.armor = 0;
  e.crit = 1; st.rnd = () => 0.5; const ev = enemyTurn(st, e), x = ev.find(y => y.t === 'dmg' && y.src === e.id && y.crit);
  const cr = C.creatureInFight('defiasThug', 14); assert.equal(x.amt, Math.round((cr.minDamage + cr.maxDamage) / 2 * 2));
});

/* Redridge (VMaNGOS creature_spells, EventAI, spell_template; owner 2026-12-20: Opening Cage left out, Morganth's summons as in Classic). */
const PARTY = L => [{ cls: 'warrior', spec: 'prot', level: L, main: true, race: 'human' }, { cls: 'priest', spec: 'holy', level: L, race: 'human' }];
const PALADIN = L => [{ cls: 'paladin', spec: 'holy', level: L, main: true, race: 'human' }];

ok("Gath'Ilzogg: the VMaNGOS data error is out (Opening Cage 11792 in his melee event), Defensive Stance and Infected Wound stay", () => {
  const cf = ES.classicFoe('gathIlzogg'), spells = cf.skills.map(k => k.spell);
  assert.ok(!spells.includes(11792), 'no Opening Cage'); assert.deepEqual(j(spells).sort(), [3427, 7164]);
  assert.ok(cf.flee && cf.flee.hp === 15);
});

ok('Infected Wound: every physical hit on the hero deals +N (Unit::MeleeDamageBonusTaken), spells do not', () => {
  const st = arena(['gathIlzogg'], 26); sturdy(st); const e = st.enemies[0], h = st.heroes[0]; h.parryBase = h.dodgeBase = 0; st.rnd = () => 0.3;
  const ev = turnsUntil(st, e, x => !!ev0(x, 'cs3427'), 4); assert.ok(ev, 'Infected Wound within 2-12 s');
  const f = h.effects.find(x => x.kind === 'takenflat' && x.spell === 3427); assert.ok(f, 'on the hero');
  assert.equal(f.amt, 2 + 1 + Math.trunc(0.25 * (26 - DATA.spells[3427].levels[1])), 'amount at 26'); assert.equal(f.sec, 300);
  assert.equal(ES.takenFlat(h), f.amt);
  const a = B.creatureSchools.damage(st, e, h, 1, { flat: 100, blow: true, noCrit: true }), m = B.creatureSchools.damage(st, e, h, 1, { flat: 100, type: 'magic', school: 'fire', blow: true, noCrit: true });
  assert.ok(a > 0 && m > 0);
  h.armorValue = 0; h.armor = 0; h.effects = h.effects.filter(x => x.kind !== 'fstance'); e.effects = e.effects.filter(x => x.kind !== 'fstance');
  assert.equal(B.creatureSchools.damage(st, e, h, 1, { flat: 100, blow: true, noCrit: true }), 100 + f.amt, 'physical: +N');
});

ok('Blackrock Shadowcaster: Demon Armor before the pull (+armor, +shadow resistance), Shadow Word: Pain on a random hero, Shadow Bolt from range', () => {
  const st = arena(['blackrockShadowcaster'], 23, PARTY(23)); sturdy(st); const e = st.enemies[0]; st.rnd = () => 0.3;
  const da = DATA.spells[13787], lv = (x) => Math.trunc(x.perLevel * (23 - da.levels[1]));
  const ar = e.effects.find(f => f.kind === 'armorflat' && f.spell === 13787); assert.ok(ar && ar.amt === 209 + 1 + lv(da.effects[0]), 'armor');
  assert.equal(ES.resistOf(e, 'shadow'), 2 + 1 + lv(da.effects[1]), 'shadow resistance'); assert.equal(ES.resistOf(e, 'fire'), 0);
  /* one aura on screen (owner 2026-12-20: «2 шкуры 2 бафа на морганте?»): the badges over the figure and the card group effects by caster and spell (script-06/230 effAuras) */
  const v6 = require('./lib_engine_load.cjs').source('src/scripts/script-06/230-battle-cards.js'), fa = v6.indexOf('  function effAuras('), fz = v6.indexOf('\n  }\n', fa);
  const effAuras = new Function(v6.slice(fa, fz + 4) + '\nreturn effAuras;')();
  const g = effAuras(e.effects).filter(x => x[0].spell === 13787); assert.equal(g.length, 1, 'Demon Armor: one badge'); assert.equal(g[0].length, 2, 'armor and resistance in it');
  const ev = turnsUntil(st, e, x => !!ev0(x, 'cs11639'), 4); assert.ok(ev, 'Shadow Word: Pain');
  assert.ok(st.heroes.some(h => h.effects.some(f => f.kind === 'dot' && f.spell === 11639)), 'on a hero');
  assert.ok(turnsUntil(st, e, x => x.some(y => y.t === 'dmg' && y.fx === 'Стрела Тьмы'), 3), 'Shadow Bolt (3 s cast)');
});

ok('Banish from the Shadowcaster: a random hero but its target, stunned 15 s and immune to all damage; a lone hero is never banished', () => {
  const st = arena(['blackrockShadowcaster'], 23, PARTY(23)); sturdy(st); const e = st.enemies[0]; st.rnd = () => 0.3;
  const ev = turnsUntil(st, e, x => !!ev0(x, 'cs8994'), 8); assert.ok(ev, 'Banish within 20-25 s (75%)');
  const tgt = e.aggro, ban = st.heroes.find(h => h.effects.some(f => f.banish && f.spell === 8994)); assert.ok(ban, 'a hero is banished');
  assert.notEqual(ban.id, tgt, 'not the enemy\'s own target (randomNotTop)');
  const f = ban.effects.find(x => x.banish); assert.equal(f.kind, 'stun'); near(f.sec, 15, '15 s (first of its diminishing group)');
  const hp = ban.hp; B.creatureSchools.damage(st, e, ban, 1, { flat: 500, type: 'magic', school: 'shadow', blow: true }); assert.equal(ban.hp, hp, 'immune while banished');
  const solo = arena(['blackrockShadowcaster'], 23); sturdy(solo); const e2 = solo.enemies[0]; solo.rnd = () => 0.3;
  for (let i = 0; i < 8; i++) assert.ok(!ev0(enemyTurn(solo, e2), 'cs8994'), 'no second hero: no Banish');
});

ok('Morganth: his Succubus is in the fight from the pull (summoned out of combat), the Minion joins at 50% health — both at the fight level', () => {
  const st = arena(['morganth'], 26, PARTY(26)); const e = st.enemies[0]; st.rnd = () => 0.5;
  const sc = st.enemies.find(x => x.key === 'morganthSuccubus'); assert.ok(sc && sc.foe && sc.level === 26, 'Succubus Minion at 26');
  assert.equal(st.enemies.length, 2);
  e.hp = Math.floor(e.maxHp * 0.6); enemyTurn(st, e); assert.ok(!st.enemies.some(x => x.key === 'morganthMinion'), 'not above 50%');
  e.hp = Math.floor(e.maxHp * 0.5); const ev = turnsUntil(st, e, x => !!ev0(x, 'cs3611'), 2); assert.ok(ev, 'Minion of Morganth: 2.5 s cast');
  const mn = st.enemies.filter(x => x.key === 'morganthMinion'); assert.equal(mn.length, 1, 'once'); assert.ok(mn[0].foe && mn[0].level === 26);
  assert.ok(ev.some(x => x.t === 'pull' && x.id === mn[0].id), 'joins the fight');
  for (let i = 0; i < 3; i++) enemyTurn(st, e); assert.equal(st.enemies.filter(x => x.key === 'morganthMinion').length, 1, 'not again');
});

ok('Servant of Ilgalar: Mana Burn takes mana and deals half of it as damage; a warrior (rage) loses nothing', () => {
  const st = arena(['shadowServant'], 24, PALADIN(24)); sturdy(st); const e = st.enemies[0], h = st.heroes[0]; st.rnd = () => 0.3; h.mana = h.maxMana = 2000;
  const ev = turnsUntil(st, e, x => x.some(y => y.t === 'dmg' && y.fx === 'Сожжение маны'), 8); assert.ok(ev, 'Mana Burn lands (3 s cast)');
  const sp = DATA.spells[8129], p = C.creatureSpellPoints(sp.effects[0], sp.levels, 24), gone = 2000 - h.mana;
  assert.ok(gone >= p.min && gone <= p.max, 'burned ' + gone + ' in ' + p.min + '-' + p.max);
  const f = arena(['shadowServant'], 24, PALADIN(24)); sturdy(f); const h3 = f.heroes[0]; f.rnd = () => 0.3; h3.maxMana = 2000; h3.mana = 30.6; h3.manaRegen = 0;
  assert.ok(turnsUntil(f, f.enemies[0], x => x.some(y => y.t === 'dmg' && y.fx === 'Сожжение маны'), 8)); const ln = f.log.filter(x => /теряет/.test(x.text)).map(x => x.text);
  assert.ok(ln.length && ln.every(x => /теряет \d+ маны$/.test(x)), 'whole mana in the log (it said 60.6585… маны): ' + ln);
  const w = arena(['shadowServant'], 24); sturdy(w); const e2 = w.enemies[0]; w.rnd = () => 0.3;
  const ev2 = turnsUntil(w, e2, x => !!ev0(x, 'cs8129'), 8); assert.ok(ev2); assert.ok(!ev2.some(x => x.t === 'dmg' && x.fx === 'Сожжение маны' && x.amt > 0), 'no mana: no damage');
});

ok('Redridge Mystic: Healing Wave on an ally missing more than 50% health; Lightning Bolt otherwise', () => {
  const st = arena(['redridgeMystic', 'redridgeBrute'], 20); sturdy(st); const [m, b] = st.enemies; st.rnd = () => 0.5;
  b.maxHp = 1000; b.hp = 400; const ev = turnsUntil(st, m, x => !!ev0(x, 'cs547'), 2); assert.ok(ev, 'heals the Brute');
  const hl = ev.find(x => x.t === 'heal' && x.tgt === b.id), p = C.creatureSpellPoints(DATA.spells[547].effects[0], DATA.spells[547].levels, 20);
  assert.ok(hl && (hl.amt >= p.min && hl.amt <= p.max || hl.amt >= p.min * 1.5), 'Healing Wave at 20: ' + p.min + '-' + p.max + ', got ' + (hl && hl.amt));
});

ok('Murloc Flesheater: Consume Flesh heals it for 150% of the damage dealt (Spell::EffectHealthLeech)', () => {
  const st = arena(['murlocFlesheater'], 20); sturdy(st); const e = st.enemies[0], h = st.heroes[0]; h.parryBase = h.dodgeBase = 0; st.rnd = () => 0.3;
  e.maxHp = 1e6; e.hp = 1000; const ev = turnsUntil(st, e, x => x.some(y => y.t === 'dmg' && y.fx === 'Пожирание плоти' && y.amt > 0), 4); assert.ok(ev);
  const d = ev.find(y => y.t === 'dmg' && y.fx === 'Пожирание плоти'), hl = ev.find(y => y.t === 'heal' && y.tgt === e.id && y.src === e.id);
  assert.ok(hl, 'heals itself'); assert.equal(hl.amt, Math.round(d.amt * 1.5));
});

ok('Blackrock Champion: Devotion Aura on itself, Demoralizing Shout lowers the attack power of heroes in melee, Enrage adds to every swing for 15 s', () => {
  const st = arena(['rr_bchampion'], 25); sturdy(st); const e = st.enemies[0], h = st.heroes[0]; h.parryBase = h.dodgeBase = 0; st.rnd = () => 0.05;
  const ap = B.meleeAP(h); let shout = null, aura = null, rage = null;
  for (let i = 0; i < 6 && !(shout && aura && rage); i++) { const ev = enemyTurn(st, e); shout = shout || ev0(ev, 'cs13730'); aura = aura || ev0(ev, 'cs8258'); rage = rage || ev0(ev, 'cs3019'); }
  assert.ok(aura && shout && rage, 'all three within 36 s');
  assert.ok(e.effects.some(f => f.kind === 'armorflat' && f.spell === 8258 && f.amt > 0), 'Devotion Aura: armor on itself (a party aura of a wild creature)');
  const sp = DATA.spells[13730], p = C.creatureSpellPoints(sp.effects[0], sp.levels, 25);
  assert.ok(h.effects.some(f => f.kind === 'apflat' && f.spell === 13730), 'the shout on the warrior in melee'); assert.equal(ap - B.meleeAP(h), -p.min, 'attack power ' + p.min);
  e.effects = e.effects.filter(f => f.kind !== 'dmgup'); B.addEffect(e, { kind: 'dmgup', amt: 7, sec: 15, spell: 3019 }); assert.equal(ES.dmgUp(e), 7);
  h.armorValue = 0; h.armor = 0; h.effects = h.effects.filter(f => f.kind !== 'takenflat'); e.effects = e.effects.filter(f => f.kind !== 'fstance');
  assert.equal(B.creatureSchools.damage(st, e, h, 1, { flat: 100, blow: true, noCrit: true }), 107, 'Enrage: +N to the swing'); assert.ok(e.effects.some(f => f.kind === 'dmgup'), 'kept for its 15 s (charges 0)');
});

ok("Tharil'zun: Battle Fury — attack time / 1.24; Murloc Nightcrawler: Slowing Poison — the hero's attack time x 1.26", () => {
  const st = arena(['tharilzun'], 25); sturdy(st); const e = st.enemies[0]; st.rnd = () => 0.5;
  const ev = turnsUntil(st, e, x => !!ev0(x, 'cs3631'), 4); assert.ok(ev, 'Battle Fury within 1-16 s'); near(ES.swingSlowOf(e), 1 / 1.25, 'bp 24 + 1 = 25%');
  const sn = arena(['murlocNightcrawler'], 21); sturdy(sn); const n2 = sn.enemies[0], h = sn.heroes[0]; h.parryBase = h.dodgeBase = 0; sn.rnd = () => 0.3;
  const base = B.autoSwingSec(h); assert.ok(turnsUntil(sn, n2, x => !!ev0(x, 'cs7992'), 4), 'Slowing Poison at 8 s');
  near(B.autoSwingSec(h), base * 1.25, 'swings x1.25 (bp -26 + 1)');
});

ok('Bellygrub: Trample hits every hero in melee with weapon damage +N', () => {
  const st = arena(['rr_bellygrub'], 24, [{ cls: 'warrior', spec: 'prot', level: 24, main: true, race: 'human' }, { cls: 'warrior', spec: 'arms', level: 24, race: 'human' }]);
  sturdy(st); const e = st.enemies[0]; st.heroes.forEach(h => { h.parryBase = h.dodgeBase = 0; }); st.rnd = () => 0.5;
  const ev = turnsUntil(st, e, x => !!ev0(x, 'cs5568'), 4); assert.ok(ev, 'Trample within 3-11 s');
  const hits = ev.filter(x => x.t === 'dmg' && x.fx === 'Топот'); assert.equal(new Set(hits.map(x => x.tgt)).size, 2, 'both warriors');
});

ok('Shadowhide Brute: Enrage at 30% health — swings 30% faster, once', () => {
  const st = arena(['shadowhideBrute'], 26); sturdy(st); const e = st.enemies[0]; st.rnd = () => 0.5;
  e.hp = e.maxHp * 0.3; const ev = enemyTurn(st, e); assert.ok(ev0(ev, 'cs8599')); near(ES.swingSlowOf(e), 1 / 1.3, 'bp 29 + 1 = 30%');
  assert.ok(!ev0(enemyTurn(st, e), 'cs8599'), 'once');
});

/* Duskwood (2026-12-22) */
const foesOnly = st => st.enemies.forEach(e => { e.hp = e.maxHp = 1e9; });
ok("Morbent Fel: Morbent's Bane takes the Unholy Shield off at the pull (owner 2026-12-22); no shield, no removal event in his skills", () => {
  const st = arena(['morbentFel'], 32, PARTY(32)), e = st.enemies[0];
  assert.ok(st.log.some(x => /Погибель Морбента снимает с .*«Щит нечестивости»/.test(x.text)), 'the bane in the log');
  assert.equal(ES.resistOf(e, 'fire'), 0); assert.ok(!e.effects.some(f => f.spell === 8909), 'no shield');
  assert.deepEqual(j(e.eskills.map(k => k.name)), ['Касание смерти', 'Явление смерти']);
});

ok("Eliza: Summon Eliza's Guard brings 3 guards (points 2 + 1) at the fight level, again only after 121 s", () => {
  const st = arena(['eliza'], 30, PARTY(30)); foesOnly(st); st.heroes.forEach(h => { h.hp = h.maxHp = 1e9; }); const e = st.enemies[0]; st.rnd = () => 0.3;
  assert.ok(turnsUntil(st, e, x => !!ev0(x, 'cs3107'), 4), 'summons within 13 s');
  const g = st.enemies.filter(x => x.key === 'elizaGuard'); assert.equal(g.length, 3); assert.ok(g.every(x => x.foe && x.level === 30 && x.hp > 0));
  for (let i = 0; i < 8; i++) assert.ok(!ev0(enemyTurn(st, e), 'cs3107'), 'not again before 121 s');
});

ok('Wandering Plague: stamina -3 (bp -4 + 1; health -30 at stamina > 20), +5 damage from every physical hit; no jump to a friend; cured — health back', () => {
  const st = arena(['plagueSpreader'], 24, PARTY(24)); foesOnly(st); const e = st.enemies[0]; st.rnd = () => 0.3;
  const hp0 = st.heroes.map(h => h.maxHp);
  assert.ok(turnsUntil(st, e, x => !!ev0(x, 'cs3436'), 4), 'cast');
  const ill = st.heroes.filter(h => h.effects.some(f => f.kind === 'statloss' && f.spell === 3436)); assert.equal(ill.length, 1, 'one hero, no jump');
  const h = ill[0], i = st.heroes.indexOf(h), f = h.effects.find(x => x.kind === 'statloss');
  assert.equal(f.stat, 'sta'); assert.equal(f.amt, 3); assert.equal(f.disease, true); assert.equal(h.maxHp, hp0[i] - 30);
  assert.equal(ES.takenFlat(h), 5);
  h.effects = h.effects.filter(x => x.spell !== 3436); ES.statSync(h); assert.equal(h.maxHp, hp0[i], 'health back');
  assert.ok(!(DATA.spells[3436].effects.some(x => x.type === 'proc')), 'the jump (proc of 3439) is left out');
});

ok('Curse of Stalvan: every stat -5 (bp -6 + 1) — attack power, health, mana, crit, dodge, armor by the Classic formulas; removed — all back', () => {
  const st = arena(['stalvan'], 30, PALADIN(30)); foesOnly(st); const e = st.enemies[0], h = st.heroes[0]; st.rnd = () => 0.3;
  const was = { hp: h.maxHp, mana: h.maxMana, crit: h.crit, dodge: h.dodgeBase, armor: h.armorValue, ap: B.meleeAP ? B.meleeAP(h) : null };
  assert.ok(turnsUntil(st, e, x => !!ev0(x, 'cs3105'), 6), 'cast');
  const f = h.effects.find(x => x.kind === 'statloss'); assert.equal(f.stat, 'all'); assert.equal(f.amt, 5); assert.equal(f.curse, true);
  const s = h.classic.stats;
  assert.equal(was.hp - h.maxHp, C.health('paladin', 30, s.sta) - C.health('paladin', 30, s.sta - 5));
  assert.equal(was.mana - h.maxMana, Math.round((C.mana('paladin', 30, s.int) - C.mana('paladin', 30, s.int - 5)) * h.manaUnit * (h.primaryMultiplier || 1)));
  near(was.crit - h.crit, (C.meleeCrit('paladin', 30, s.agi) - C.meleeCrit('paladin', 30, s.agi - 5)) / 100, 'crit');
  assert.equal(was.armor - h.armorValue, 10, 'armor 2 per agility');
  assert.equal(ES.statAP(h), 10, 'paladin: strength x 2');
  h.effects = h.effects.filter(x => x !== f); ES.statSync(h);
  assert.equal(h.maxHp, was.hp); assert.equal(h.maxMana, was.mana); near(h.crit, was.crit, 'crit back'); assert.equal(h.armorValue, was.armor); assert.equal(ES.statAP(h), 0);
});

ok('Skeletal Horror: Terrify — the hero is feared 4 s (no action, damage does not break it); repeats diminish on a player', () => {
  const st = arena(['skeletalHorror'], 24, PARTY(24)); foesOnly(st); const e = st.enemies[0]; st.rnd = () => 0.3;
  assert.ok(turnsUntil(st, e, x => !!ev0(x, 'cs7399'), 6), 'cast');
  const h = st.heroes.find(x => x.effects.some(f => f.fear && f.spell === 7399)), f = h.effects.find(x => x.fear);
  assert.equal(f.kind, 'stun'); near(f.sec - (h.clock || 0), 4, 'secs', 0.01);
  assert.ok(st.log.some(x => /страх 4 с/.test(x.text)));
});

ok('Skeletal Warder: Quick Flame Ward — immune to fire 10 s (the hero mage\'s Fireball does nothing), frost still hits', () => {
  const st = arena(['skeletalWarder'], 24, [{ cls: 'mage', spec: 'fire', level: 24, main: true, race: 'human' }]); foesOnly(st); const e = st.enemies[0], h = st.heroes[0]; st.rnd = () => 0;
  e.foe.timers.forEach(x => { if (x.s.spell === 4979) { x.next = 0; } }); let ev = null;
  for (let i = 0; i < 12 && !e.effects.some(f => f.kind === 'fimmune'); i++) ev = enemyTurn(st, e);
  const w = e.effects.find(f => f.kind === 'fimmune'); assert.ok(w, 'warded'); assert.deepEqual(j(w.schools), ['fire']);
  st.rnd = () => 0.5; const hp = e.hp; assert.equal(B.creatureSchools.damage(st, h, e, 1, { flat: 100, type: 'magic', school: 'fire' }), 0, 'fire: immune'); assert.equal(e.hp, hp);
  assert.ok(B.creatureSchools.damage(st, h, e, 1, { flat: 100, type: 'magic', school: 'frost' }) > 0, 'frost hits');
});

ok('Skeletal Warrior: Hamstring — weapon damage + level (WEAPON_DAMAGE_NOSCHOOL), physical', () => {
  const sp = DATA.spells[9080]; assert.equal(sp.effects[0].type, 'weapon'); assert.equal(sp.school, 'phys');
  const st = arena(['skeletalWarrior'], 24); foesOnly(st); st.heroes[0].hp = st.heroes[0].maxHp = 1e9; const e = st.enemies[0]; st.rnd = () => 0.5;
  const ev = turnsUntil(st, e, x => x.some(y => y.t === 'dmg' && y.fx === 'Подрезать сухожилия' && y.amt > 0), 8); assert.ok(ev, 'Hamstring lands');
});

ok('Skeletal Fiend: Fiend Fury at low health — +45 damage per hit and attacks 50% slower (SPELL_AURA_MOD_HASTE bp -51 + 1), the model change left out', () => {
  const sp = DATA.spells[3416]; assert.deepEqual(j(sp.effects.map(x => x.type)), ['dmgDone', 'atkSpeed']);
  const st = arena(['skeletalFiend'], 24); foesOnly(st); st.heroes[0].hp = st.heroes[0].maxHp = 1e9; const e = st.enemies[0]; st.rnd = () => 0.3;
  const k = e.foe.cf.skills.find(x => x.spell === 3416); e.hp = e.maxHp * (k.params ? k.params[1] / 100 : 0.3) - 1;
  for (let i = 0; i < 4 && !e.effects.some(f => f.spell === 3416); i++) enemyTurn(st, e);
  assert.ok(e.effects.some(f => f.kind === 'dmgup' && f.amt === 45), '+45'); near(ES.swingSlowOf(e), 1.5, 'slower');
});

/* Wetlands route (2026-12-22) */
ok('Mosshide Gnoll: Moss Hide at 30% health absorbs 20 physical damage 10 s; at 15% it is removed before the flee', () => {
  const st = arena(['wt_mgnoll'], 24, PARTY(24)); const e = st.enemies[0]; st.rnd = () => 0.3;
  e.hp = Math.floor(e.maxHp * 0.29); enemyTurn(st, e);
  const sh = e.effects.find(f => f.kind === 'shield' && f.spell === 3288); assert.ok(sh, 'moss hide'); assert.equal(sh.amt, 20); assert.equal(sh.school, 'phys');
  e.hp = Math.floor(e.maxHp * 0.14); enemyTurn(st, e);
  assert.ok(!e.effects.some(f => f.spell === 3288), 'removed at 15%');
});

ok('Dark Iron Saboteur: Sapper Explode at 15% — 5 s cast, fire damage to every hero in melee, the saboteur dies', () => {
  const sp = DATA.spells[3204]; assert.equal(sp.lands, 'area'); assert.equal(sp.school, 'fire'); assert.ok(sp.effects.some(x => x.type === 'suicide'));
  const st = arena(['wt_saboteur'], 26, PARTY(26)); st.heroes.forEach(h => { h.hp = h.maxHp = 1e9; }); const e = st.enemies[0]; st.rnd = () => 0.3;
  e.hp = Math.floor(e.maxHp * 0.14);
  assert.ok(turnsUntil(st, e, () => e.hp <= 0, 4), 'dies');
  assert.ok(st.log.some(x => /Подрыв.*погибает сам/.test(x.text)), 'log');
  assert.ok(st.heroes.some(h => h.hp < h.maxHp), 'the blast hit a hero');
});

ok('Curse of the Eye: its server script casts 10651 — physical damage -8 (bp -9 + 1) and casts 20% longer (bp -21 + 1), 2 min (curse)', () => {
  const sp = DATA.spells[3360]; assert.deepEqual(j(sp.effects), [{ type: 'trigger', spell: 10651 }]);
  const st = arena(['wt_sailor'], 24, [{ cls: 'mage', spec: 'frost', level: 24, main: true, race: 'human' }]); foesOnly(st); const e = st.enemies[0], h = st.heroes[0]; st.rnd = () => 0.3;
  const cast0 = B.castSeconds(h, 'frostbolt');
  assert.ok(turnsUntil(st, e, () => h.effects.some(f => f.spell === 10651), 8), 'cursed');
  assert.ok(h.effects.some(f => f.kind === 'dmgup' && f.amt === -8 && f.spell === 10651), '-8 damage');
  const c = h.effects.find(f => f.kind === 'castslow'); assert.equal(c.curse, true); near(c.amt, 0.2, 'slow');
  near(B.castSeconds(h, 'frostbolt'), cast0 * 1.2, 'frostbolt longer');
});

ok('Ward of the Eye: reflects every spell cast at Captain Halyndor 6 s (100%), the caster takes it', () => {
  assert.deepEqual(j(DATA.spells[3389].effects.map(x => x.type)), ['spellReflect']);
  const st = arena(['wt_halyndor'], 26, [{ cls: 'mage', spec: 'fire', level: 26, main: true, race: 'human' }]); foesOnly(st); const e = st.enemies[0], h = st.heroes[0]; h.hp = h.maxHp = 1e6;
  B.addEffect(e, { kind: 'spellreflect', chance: 1, sec: 6, spell: 3389, name: 'Оберег от сглаза' }); st.rnd = () => 0.5;
  const hp = e.hp; assert.equal(B.creatureSchools.damage(st, h, e, 1, { flat: 100, type: 'magic', school: 'fire' }), 0); assert.equal(e.hp, hp);
  assert.ok(h.hp < h.maxHp, 'back at the mage'); assert.ok(st.log.some(x => /отражает заклинание/.test(x.text)));
});

ok('Fire Shield II: burns those in melee every 3 s for 60 s (20 pulses of 3053), stunned or not; its bearer takes nothing', () => {
  assert.deepEqual(j(DATA.spells[184].effects), [{ type: 'pulse', spell: 3053, every: 3, secs: 60 }]);
  const st = arena(['rare_garneg'], 29, [{ cls: 'warrior', spec: 'arms', level: 29, main: true, race: 'human' }]); foesOnly(st); const e = st.enemies[0]; st.heroes.forEach(h => { h.hp = h.maxHp = 1e6; });
  st.rnd = () => 0.5; e.aggro = st.heroes[0].id; e.near = st.heroes[0].id; e.approach = 0; e.foe.timers = [];
  B.addEffect(e, { kind: 'fpulse', pulse: 3053, every: 3, dur: 60, sec: 60, src: e.id, spell: 184, magic: true, name: 'Огненный щит II' });
  B.addEffect(e, { kind: 'stun', sec: 10, src: st.heroes[0].id, name: 'Оглушение' });
  const hits = []; for (let i = 0; i < 40; i++) enemyTurn(st, e).filter(x => x.t === 'dmg' && /Эффект Огненного щита/.test(x.fx || '')).forEach(x => hits.push(x));
  assert.equal(hits.length, 20); assert.ok(hits.every(x => x.src === e.id && x.tgt === st.heroes[0].id), 'the hero in melee');
  assert.ok(!e.effects.some(f => f.kind === 'fpulse'), 'over after 60 s'); assert.equal(e.hp, e.maxHp, 'the bearer is not burnt');
});

ok('Dragonmaw Centurion: Shield Bash interrupts a channel and locks its school 6 s (cooldown of every skill of the school); no channel — damage only', () => {
  const bash = DATA.spells[1672]; assert.ok(bash.effects.some(x => x.type === 'interrupt' && x.secs === 6));
  const st = arena(['wt_dmcenturion'], 40, [{ cls: 'priest', spec: 'shadow', level: 40, main: true, race: 'human' }]); foesOnly(st); const e = st.enemies[0], h = st.heroes[0];
  h.inTurn = true; h.clock = 5; h.cd = {}; h.mana = h.maxMana; h.pushNow = 0; assert.notEqual(B.use(st, h, 'mindflay'), false); B.channel(st, h, 'mindflay', () => {}); h.cd = {};
  assert.ok(h.chan, 'channeling'); st.rnd = () => 0.5;
  ES.apply(st, e, bash, h, 1672);
  assert.equal(h.chan, null, 'channel cut'); assert.ok(st.log.some(x => /прерывает «[^»]+» \(.+\), школа заперта на 6 с/.test(x.text)));
  near(h.cd.mindblast, ROUND, 'shadow locked 6 s (three turns)'); near(h.cd.swp, ROUND, 'shadow word: pain too'); assert.ok(!(h.cd.lesserheal > 0), 'holy free');
  const st2 = arena(['wt_dmcenturion'], 40, PARTY(40)); foesOnly(st2); const h2 = st2.heroes[0]; h2.cd = {};
  ES.apply(st2, st2.enemies[0], bash, h2, 1672); assert.ok(!Object.values(h2.cd).some(v => v > 0), 'no channel: no lock');
});

ok('Shield Bash interrupts a cast that runs over the turns of the others (2 s turn), at once, and locks its school; a physical cast is not interrupted', () => {
  const bash = DATA.spells[1672], start = (cls, spec, skill) => {
    const st = arena(['wt_dmcenturion'], 40, [{ cls, spec, level: 40, main: true, race: 'human'}]); foesOnly(st); const h = st.heroes[0];
    h.inTurn = true; h.clock = 1.5; h.cd = {}; h.effects = []; h.mana = h.maxMana; h.rage = 100; h.pushNow = 0; h.casting = null;
    try { B.use(st, h, skill); } catch (x) { if (!x.castHold) throw x; }
    h.inTurn = false; st.rnd = () => 0.5; assert.equal(h.casting && h.casting.skill, skill, 'casting ' + skill); st.events.length = 0;
    ES.apply(st, st.enemies[0], bash, h, 1672); return { st, h };
  };
  const p = start('priest', 'shadow', 'mindblast');
  assert.equal(p.h.casting, null, 'the cast is cut'); assert.ok(p.st.events.some(x => x.t === 'castEnd' && x.cut && x.skill === 'mindblast'));
  near(p.h.cd.swp, ROUND, 'shadow locked 6 s'); assert.ok(p.st.log.some(x => /прерывает «Взрыв разума»/.test(x.text)));
  const w = start('warrior', 'fury', 'slam'); assert.equal(w.h.casting.skill, 'slam', 'Slam goes on'); assert.ok(!Object.values(w.h.cd).some(v => v > 1), 'no lock');
});

ok('Balgaras the Foul: his Voidwalker Minion (summoned out of the fight) is in the fight from the start', () => {
  const st = arena(['wt_balgaras'], 30, PARTY(30));
  assert.ok(st.enemies.some(x => x.key === 'wt_balgarasVoid' && x.foe && x.level === 30), 'voidwalker');
});

/* Alterac and the Deadmines (2026-12-22). */
const FIVE = L => [['warrior', 'prot'], ['priest', 'holy'], ['mage', 'fire'], ['rogue', 'combat'], ['hunter', 'mm']].map(([cls, spec], i) => ({ cls, spec, level: L, main: !i, race: cls === 'hunter' ? 'dwarf' : 'human' }));
const room = (key, seed) => { const st = B.createBattle({ encounter: key, level: 20, seed: seed || 7, party: green(FIVE(20)) }); st.heroes.forEach(h => { h.hp = h.maxHp = 1e9; }); return st; };
const hurt = (e, pct) => { e.maxHp = 1e9; e.hp = e.maxHp * pct / 100; };

ok('Argus Shadow Mage: at 30% his spell list is taken away (CREATURE_SPELLS without a list) — no more Shadow Bolts, he fights hand to hand', () => {
  const st = arena(['al_argus'], 38, PARTY(38)); foesOnly(st); st.heroes.forEach(h => { h.hp = h.maxHp = 1e9; }); const e = st.enemies[0];
  const bolt = DATA.enemies.al_argus.skills.find(s => s.via === 'list').spell;
  assert.ok(turnsUntil(st, e, ev => !!ev0(ev, 'cs' + bolt), 4), 'Shadow Bolt before 30%');
  hurt(e, 29); enemyTurn(st, e); assert.equal(e.foe.noList, true);
  let blows = 0; for (let i = 0; i < 6; i++) { const ev = enemyTurn(st, e); assert.ok(!ev0(ev, 'cs' + bolt), 'no bolt after 30%'); blows += ev.filter(x => x.t === 'dmg' && x.src === e.id && x.auto).length; }
  assert.ok(blows > 5, 'swings ' + blows);
});

ok('Crushridge Warmonger: an ogre of his fight dies (Crushridge Death 9144) — he goes into Enrage (8269) at once; a dead warmonger does not', () => {
  const st = arena(['al_ogre', 'al_warmonger'], 38, PARTY(38)), [o, w] = st.enemies;
  assert.ok(!w.effects.some(f => f.spell === 8269)); o.hp = 1; B.creatureSchools.damage(st, st.heroes[0], o, 1, { flat: 1e6, type: 'magic', school: 'holy' });
  assert.ok(o.hp <= 0, 'the ogre died'); assert.ok(w.effects.some(f => f.spell === 8269), 'Enrage');
});

ok('Syndicate Sentry: Shield Wall — 75% less damage for 10 s', () => {
  const st = arena(['al_sentry'], 36, PARTY(36)); foesOnly(st); const e = st.enemies[0], h = st.heroes[0]; st.rnd = () => 0.5;
  const hit = () => B.creatureSchools.damage(st, h, e, 1, { flat: 1000, type: 'magic', school: 'holy', noCrit: true }), a = hit();
  ES.apply(st, e, DATA.spells[15062], e, 15062); near(hit() / a, 0.25, 'shield wall', 0.01); assert.equal(e.effects.find(f => f.spell === 15062).sec, 10);
});

ok('Prowl: only the first blow of the fight is stronger, then it is gone', () => {
  const st = arena(['hb_lion'], 32); foesOnly(st); st.heroes[0].hp = st.heroes[0].maxHp = 1e9; const e = st.enemies[0]; st.rnd = () => 0.5;
  const f = e.effects.find(x => x.kind === 'fopener'); assert.ok(f && f.permanent, 'prowling at the pull');
  const ev = turnsUntil(st, e, x => x.filter(y => y.t === 'dmg' && y.src === e.id && y.auto && y.amt).length >= 2, 6), d = ev.filter(y => y.t === 'dmg' && y.src === e.id && y.auto && y.amt);
  near(d[0].amt / d[1].amt, 1 + f.amt, 'the first blow', 0.06); assert.ok(!e.effects.some(x => x.kind === 'fopener'));
});

ok('an aura without an end in Classic (duration -1) stays the whole fight: the Battle Stance of the Skeletal Warrior', () => {
  const st = arena(['skeletalWarrior'], 28); sturdy(st); const e = st.enemies[0];
  for (let i = 0; i < 5; i++) enemyTurn(st, e); assert.ok(e.effects.some(f => f.spell === 7165 && f.permanent));
});

ok("Sneed's Shredder: its death lets Sneed out (Eject Sneed), the fight goes on; Terrify is for a hero other than its target", () => {
  const st = room('dm_sneed'), e = st.enemies[0]; e.hp = 1; B.creatureSchools.damage(st, st.heroes[0], e, 1, { flat: 1e6, type: 'magic', school: 'holy' });
  assert.deepEqual(j(st.enemies.filter(x => x.hp > 0).map(x => x.key)), ['sneed']); assert.ok(!st.over); assert.ok(st.enemies.find(x => x.key === 'sneed').foe);
  assert.equal(DATA.enemies.shredder.skills.find(s => DATA.spells[s.spell].name === 'Terrify').target, 'randomNotTop');
});

ok('Mr. Smite (boss_mr_smite of VMaNGOS): below 66% Stomp stuns everybody 10 s, 13 s without a blow at the chest, then two axes; below 33% the hammer', () => {
  const st = room('dm_smite'), e = st.enemies[0]; e.maxHp = e.hp = 1e9; const blows = ev => ev.filter(x => x.t === 'dmg' && x.src === e.id && x.auto);
  enemyTurn(st, e); assert.ok(!e.foe.swap && !e.foe.offhand);
  hurt(e, 65); let ev = enemyTurn(st, e); assert.ok(ev0(ev, 'cs6432'), 'Stomp'); assert.equal(blows(ev).filter(x => x.at >= ev0(ev, 'cs6432').at).length, 0, 'no blow with the Stomp');
  assert.ok(st.heroes.every(h => h.effects.some(f => f.kind === 'stun' && f.sec === 10)), 'ranged heroes too (45 yd)');
  const bar = ev0(ev, 'chest'); assert.equal(bar.spell, 6440, 'the icon of the new weapon'); near(bar.end - bar.at, 13, 'the bar over him, for the player to see that he is busy', 0.11);
  const at = e.foe.swap.end; near(at - ev0(ev, 'cs6432').at + t0(ev) - (e.foe.t - (ROUND - 1) * B.TURN_SEC), 13, 'pause', 0.11);
  ev = enemyTurn(st, e); assert.equal(blows(ev).length, 0, 'at the chest'); assert.ok(turnsUntil(st, e, x => !!ev0(x, 'cs6440'), 3), 'two axes');
  assert.ok(e.foe.offhand && e.effects.some(f => f.spell === 6440 && f.amt === 10)); assert.equal(e.phases[0].flag, 'cs6440'); assert.ok(e.flags.cs6440 && !e.flags.cs6436);
  const two = blows(enemyTurn(st, e)).length; assert.ok(two >= 5, 'both hands in 6 s: ' + two);
  hurt(e, 32); assert.ok(turnsUntil(st, e, x => !!ev0(x, 'cs6436'), 5), 'hammer');
  assert.ok(!e.foe.offhand && !e.effects.some(f => f.spell === 6440) && e.effects.some(f => f.spell === 6436 && f.kind === 'dmgup' && f.amt === 50) && e.flags.cs6436);
  assert.ok(turnsUntil(st, e, x => !!ev0(x, 'cs6435'), 6), 'Smite Slam with the hammer');
  const s2 = room('dm_smite'), q = s2.enemies[0]; hurt(q, 20); assert.ok(turnsUntil(s2, q, x => !!ev0(x, 'cs6436'), 5), 'from 100% under 33%: the hammer at once'); assert.ok(!q.foe.offhand);
});

ok('A weapon in each hand (creature_equip_template of VMaNGOS): twenty enemies strike with both, half damage 0.2 s later, +19% miss; the Argus Shadow Mage never gets his second sword', () => {
  assert.deepEqual(Object.keys(DATA.enemies).filter(k => DATA.enemies[k].offhand && !B.rares[k] /* theirs: test_rare_enemies.cjs */).sort(), ['al_assassin', 'al_nagaz', 'ar_axe', 'ar_falconcrest', 'ar_mauler', 'ar_mercenary', 'bazilThredd', 'bl_mauler', 'bl_ruffian', 'loksey', 'redridgeDrudger', 'smMyrmidon', 'sneed', 'st_firallon', 'st_kurzen_boss', 'st_raider', 'stalvan', 'stockConvict', 'targorr', 'vancleef', 'vishas', 'wf_highwayman', 'wt_dmraider']);
  const st = arena(['redridgeDrudger'], 25); sturdy(st); const e = st.enemies[0]; assert.ok(e.foe.offhand && e.eskills.some(k => k.id === 'offhand'));
  let ev = []; for (let i = 0; i < 400; i++) ev = ev.concat(enemyTurn(st, e).filter(x => x.t === 'dmg' && x.src === e.id && x.auto));
  const main = ev.filter((x, i) => i % 2 === 0), off = ev.filter((x, i) => i % 2 === 1); assert.equal(main.length, off.length); off.forEach((x, i) => near(x.at - main[i].at, 0.2, 'delay', 1e-3));
  const clean = a => { const h = a.filter(x => x.amt > 0 && !x.crit && !x.block && !x.crush); return h.reduce((q, x) => q + x.amt, 0) / h.length; };
  near(clean(off) / clean(main), 0.5, 'half damage', 0.04); near(ev.filter(x => x.miss).length / ev.length, 0.24, '5% + 19% miss', 0.03);
});

ok('Captain Greenskin: Cleave hits his target and one more hero next to him; the harpoon poisons one minute', () => {
  const st = room('dm_green'), e = st.enemies[0]; foesOnly(st); st.heroes.forEach(h => { h.effects = h.effects.filter(f => f.kind !== 'hidden'); }); /* the rogue has opened (Э7) */ st.rnd = () => 0.5; e.near = '*'; e.approach = 0;
  const before = st.heroes.map(h => h.hp); ES.apply(st, e, DATA.spells[5532], B.byId(st, st.heroes[0].id), 5532); assert.equal(st.heroes.filter((h, i) => h.hp < before[i]).length, 1, 'one target of the effect itself');
  assert.equal(DATA.spells[5532].effects[0].chain, 2);
  const cut = turnsUntil(st, e, x => !!ev0(x, 'cs5532'), 12), hit = new Set(cut.filter(x => x.t === 'dmg' && x.src === e.id && x.fx === DATA.spells[5532].nameRu).map(x => x.tgt)); assert.equal(hit.size, 2, 'two targets');
  assert.ok(DATA.spells[5208].effects.some(x => x.type === 'dot' && x.secs === 60 && x.period === 10));
});

ok('Defias Pirate: his Companion may be there at the pull (70%) and gets his Attack (+50% attack speed, 15 s)', () => {
  let with_ = 0; for (let seed = 1; seed <= 30; seed++) with_ += room('dm_green', seed).enemies.filter(x => x.key === 'pirateCompanion').length; assert.ok(with_ > 13 && with_ < 29, '1 pirate × 30 × 70%: ' + with_);
  const st = room('dm_green', 7); foesOnly(st); const p = st.enemies.find(x => x.key === 'pirate' && st.enemies.some(y => y.summoner === x.id)), c = st.enemies.find(y => y.summoner === p.id);
  assert.ok(turnsUntil(st, p, () => c.effects.some(f => f.spell === 7389 && f.kind === 'atkslow' && f.amt < 0), 2), 'Attack on the pet'); assert.ok(!p.effects.some(f => f.spell === 7389));
});

ok('Edwin VanCleef: two Defias Blackguards beside him, two more at 50% once, no pirates and no Backstab', () => {
  const st = room('vancleef'), e = st.enemies[0]; e.maxHp = e.hp = 1e9; for (let i = 0; i < 3; i++) enemyTurn(st, e); assert.equal(st.enemies.length, 3);
  hurt(e, 49); for (let i = 0; i < 4; i++) enemyTurn(st, e); assert.deepEqual(j(st.enemies.slice(1).map(x => x.key)), ['vcBlackguard', 'vcBlackguard', 'vcBlackguard', 'vcBlackguard']); assert.ok(e.flags.cs5200);
});

ok('Totems of the Witherbark Witch Doctor and the Boulderfist Shaman: Healing Ward 3 s apart for 30 s, Magma Totem on everyone near every 2 s for 20 s, Searing Totem on the target; gone with the owner', () => {
  const st = arena(['ar_doctor', 'ar_axe'], 34); sturdy(st); const e = st.enemies[0], a = st.enemies[1], h = st.heroes[0]; e.foe.noList = true; e.near = '*'; e.approach = 0; h.dodgeBase = h.parryBase = 0;
  enemyTurn(st, e); a.hp = e.hp = 1e8; ES.apply(st, e, DATA.spells[5605], e, 5605); let healed = 0, ev = [];
  for (let i = 0; i < 6; i++) { const x = enemyTurn(st, e); healed += x.filter(y => y.t === 'heal' && y.tgt === a.id).length; } assert.equal(healed, 10, 'the ally: 30 s / 3 s'); assert.equal(e.foe.totems.length, 0);
  ES.apply(st, e, DATA.spells[8190], e, 8190); for (let i = 0; i < 5; i++) ev = ev.concat(enemyTurn(st, e)); const hits = ev.filter(x => x.t === 'dmg' && x.fx === DATA.spells[8187].nameRu); assert.equal(hits.length, 10, 'magma: 20 s / 2 s');
  ES.apply(st, e, DATA.spells[8190], e, 8190); ES.apply(st, e, DATA.spells[8190], e, 8190); assert.equal(e.foe.totems.length, 1, 'a new totem replaces the old one');
  assert.deepEqual(j(DATA.spells[6364].effects), [{ type: 'totem', spell: 6351, every: 2.2, secs: 40, hp: 5 }]); assert.equal(DATA.spells[6351].lands, 'target');
  const ward = () => alive(st).filter(u => u.totem), alive = s => s.enemies.filter(u => u.hp > 0);
  assert.equal(ward().length, 1, 'the totem is a target'); assert.deepEqual([ward()[0].hp, ward()[0].key], [5, null]); assert.ok(!B.turnOrder(st, 9).includes(ward()[0].id), 'a totem has no turn');
  const st2 = B.createBattle({ encounter: 'ar_gold', level: 60, seed: 3, party: green([{ cls: 'warrior', spec: 'arms', level: 60, main: true, race: 'human' }]) }), d = st2.enemies.find(u => u.key === 'ar_doctor') || st2.enemies[0];
  ES.apply(st2, d, DATA.spells[8190], d, 8190); const tm = st2.enemies.find(u => u.totem); let broke = false; for (let i = 0; i < 400 / B.TURN_SEC && !st2.over; i++) if (B.step(st2).some(x => x.t === 'death' && x.id === tm.id)) broke = true;
  assert.ok(broke, 'the hero breaks it or it falls with its owner'); assert.ok(st2.over && st2.result === 'win', 'a totem does not hold the battle');
  assert.ok(e.eskills.some(k => /тотем на 30 с, каждые 3 с: лечит .* всем своим/.test(k.text)), JSON.stringify(j(e.eskills)));
});

ok('Colonel Kurzen: Smoke Bomb stuns everyone near him for 3 s, out of Stealth he casts Garrote (18 s) once for every bomb; phases 1 and 2 follow each other', () => {
  const st = arena(['st_kurzen_boss'], 40); sturdy(st); const e = st.enemies[0], h = st.heroes[0]; e.near = '*'; e.approach = 0; h.dodgeBase = h.parryBase = 0; e.maxHp = e.hp = 1e8; let ev = [];
  for (let i = 0; i < 30; i++) ev = ev.concat(enemyTurn(st, e)); const n = id => ev.filter(x => x.t === 'eskill' && x.id === 'cs' + id).length;
  assert.ok(n(8817) >= 5 && n(8817) <= 10, 'every 18-25 s in 180 s: ' + n(8817)); assert.equal(n(8818), n(8817)); assert.deepEqual(j(DATA.spells[8817].effects), [{ type: 'stun', secs: 3, breakOnDamage: false }]); assert.equal(DATA.spells[8817].lands, 'area');
});

ok('Gazban below 90%: a heal of 1000 and Water Form (+300 health, armor, damage); Quick Frost Ward of the Skullsplitter Mystic goes to a friend without it; Whirlwind of the Kurzen Elite hits everyone near; the Skullsplitter Hunter brings his panther', () => {
  const st = arena(['st_gazban'], 40); sturdy(st); const e = st.enemies[0], m = e.maxHp; e.foe.noList = true; enemyTurn(st, e); assert.equal(e.maxHp, m); e.hp = Math.floor(m * 0.5); enemyTurn(st, e); enemyTurn(st, e); assert.equal(e.maxHp, m + 300); assert.ok(e.effects.some(f => f.kind === 'armorflat' && f.amt === 400));
  const s2 = arena(['st_mystic', 'st_skullwar'], 40); sturdy(s2); const a = s2.enemies[0], b = s2.enemies[1], k = DATA.enemies.st_mystic.skills.find(x => x.spell === 4980); assert.equal(k.target, 'friendMissingBuff');
  ES.apply(s2, a, DATA.spells[4980], a, 4980); for (let i = 0; i < 3; i++) enemyTurn(s2, a); assert.ok(b.effects.some(f => f.kind === 'fimmune' && f.schools[0] === 'frost'), 'the friend');
  const s3 = arena(['st_guard'], 40, [{ cls: 'warrior', spec: 'arms', level: 40, main: true, race: 'human' }, { cls: 'rogue', spec: 'combat', level: 40, race: 'human' }]); sturdy(s3); const g = s3.enemies[0]; g.near = '*'; g.approach = 0; s3.heroes.forEach(x => { x.dodgeBase = x.parryBase = 0; }); s3.rnd = () => 0.5; s3.events.length = 0;
  ES.apply(s3, g, DATA.spells[17207], g, 17207); assert.equal(new Set(s3.events.filter(x => x.t === 'dmg' && x.src === g.id).map(x => x.tgt)).size, 2);
  const s4 = arena(['st_skullhunter'], 40); enemyTurn(s4, s4.enemies[0]); assert.deepEqual(j(s4.enemies.map(x => x.id.replace(/[-_#:]?\d+$/, ''))).length, 2);
});

ok('Silence of the Witherbark Shadow Hunter: 6 s without spells of any school, physical skills stay; Lightning Shield of the Daggerspine Sorceress has 3 charges', () => {
  const st = arena(['ar_shadow'], 36, [{ cls: 'mage', spec: 'frost', level: 36, main: true, race: 'human' }]); sturdy(st); const h = st.heroes[0], e = st.enemies[0]; ES.apply(st, e, DATA.spells[6726], h, 6726);
  if (!h.effects.some(f => f.kind === 'fsilence')) { st.rnd = () => 0.99; ES.apply(st, e, DATA.spells[6726], h, 6726); } assert.ok(h.cd.frostbolt >= 1 && h.cd.fireball >= 1, 'every school'); assert.ok(h.effects.some(f => f.kind === 'fsilence' && f.sec === 6));
  e.foe.noList = true; const cast = heroTurn(st, h).filter(x => x.t === 'skill' && B.creatureSchools.SKILL_SCHOOL[x.id]); assert.equal(cast.length, 0, 'no spell in the silenced turn');
  const s2 = arena(['ar_sorceress'], 40), q = s2.enemies[0], w = s2.heroes[0]; sturdy(s2); s2.rnd = () => 0.5; ES.apply(s2, q, DATA.spells[8134], q, 8134); assert.deepEqual(j(q.foe.procs), [{ chance: 100, spell: 26369, on: 'struck', left: 3 }]);
  let ev = []; for (let i = 0; i < 6; i++) ev = ev.concat(heroTurn(s2, w)); assert.equal(ev.filter(x => x.t === 'dmg' && x.src === q.id && x.fx === DATA.spells[26369].nameRu).length, 3, 'three charges');
});

ok('Damage wakes the hero from Sleep, Crash of Waves, Presence of Death and Intimidating Shout (auraInterruptFlags 2), not from a plain stun; each counts in the group of its mechanic', () => {
  const stun = id => DATA.spells[id].effects.find(x => x.type === 'stun'), held = h => h.effects.some(f => f.kind === 'stun');
  for (const [id, group] of [[15970, 'sleep'], [5403, 'control'], [3109, 'fear'], [29544, 'fear'], [6253, null]]) {
    assert.equal(stun(id).breakOnDamage, !!group, id); assert.equal(stun(id).group || null, group, id);
    const st = arena(['ar_conjuror'], 36); sturdy(st); st.rnd = () => 0.5; const e = st.enemies[0], h = st.heroes[0];
    ES.apply(st, e, DATA.spells[id], h, id); assert.ok(held(h), id + ': lands, its own damage does not wake'); assert.ok(h.dr[group || 'control'], id + ': group');
    B.creatureSchools.damage(st, e, h, 1, { flat: 50, type: 'magic', school: 'fire' }); assert.equal(held(h), !group, id + ': after a blow');
  }
});

ok('Curse of Blood of three ghouls is one curse: the new one replaces the old (Unit::AddSpellAuraHolder of VMaNGOS; owner 2027-01-01)', () => {
  const st = arena(['insaneGhoul', 'insaneGhoul', 'insaneGhoul'], 26); sturdy(st); st.rnd = () => 0.5; const h = st.heroes[0], curses = () => h.effects.filter(f => f.spell === 8282);
  ES.apply(st, st.enemies[0], DATA.spells[8282], h, 8282); const one = ES.takenFlat(h); assert.ok(one > 0);
  st.enemies.slice(1).forEach(e => ES.apply(st, e, DATA.spells[8282], h, 8282)); assert.equal(curses().length, 1); assert.equal(curses()[0].src, st.enemies[2].id); assert.equal(ES.takenFlat(h), one);
  ES.apply(st, st.enemies[0], DATA.spells[3427], h, 3427); assert.ok(ES.takenFlat(h) > one, 'another spell adds');
});

ok('Badlands: Power Word: Shield takes any damage, Amplify Flames and Flame Buffet add to fire spells only, the shield of the exile strikes back, its element is random', () => {
  const st = arena(['bl_chanter', 'bl_darkweaver'], 40); sturdy(st); st.rnd = () => 0.5; const [e, a] = st.enemies, h = st.heroes[0], hit = (t, src, o) => { const hp = t.hp; B.creatureSchools.damage(st, src, t, 1, Object.assign({ noCrit: true, noDodge: true }, o)); return hp - t.hp; };
  ES.apply(st, e, DATA.spells[6066], e, 6066); const shield = e.effects.find(f => f.kind === 'shield'); assert.ok(shield.amt >= 381 && !shield.school); assert.equal(hit(e, h, { flat: 50, type: 'magic', school: 'fire' }), 0, 'a spell too');
  const cold = hit(h, a, { flat: 100, type: 'magic', school: 'fire' }), ice = hit(h, a, { flat: 100, type: 'magic', school: 'frost' }), blow = hit(h, a, { flat: 100, type: 'phys' });
  ES.apply(st, a, DATA.spells[9482], h, 9482); assert.equal(ES.takenFlat(h, 'fire'), 100); assert.equal(ES.takenFlat(h), 0); assert.ok(hit(h, a, { flat: 100, type: 'magic', school: 'fire' }) > cold * 1.5);
  near(hit(h, a, { flat: 100, type: 'magic', school: 'frost' }), ice, 'frost', 1); near(hit(h, a, { flat: 100, type: 'phys' }), blow, 'a blow', 1);
  h.effects = []; for (let i = 0; i < 7; i++) ES.apply(st, a, DATA.spells[9574], h, 9574); const buffet = h.effects.filter(f => f.spell === 9574 && f.kind === 'takenflat'); assert.equal(buffet.length, 1); assert.equal(buffet[0].stacks, 5); assert.equal(ES.takenFlat(h, 'fire'), buffet[0].amt * 5);
  const s2 = arena(['bl_exile'], 40); sturdy(s2); const x = s2.enemies[0], hero = s2.heroes[0]; x.foe.noList = true; ES.apply(s2, x, DATA.spells[12550], x, 12550); assert.equal(x.foe.procs[0].left, 3);
  let back = 0; for (let i = 0; i < 40; i++) back += heroTurn(s2, hero).filter(y => y.t === 'dmg' && y.src === x.id && y.tgt === hero.id && y.fx === DATA.spells[12550].nameRu).length; assert.equal(back, 3, 'three charges');
  const seen = new Set(); for (let seed = 1; seed <= 24; seed++) { const s = arena(['bl_exile'], 40, null, seed); sturdy(s); for (let i = 0; i < 3; i++) enemyTurn(s, s.enemies[0]); seen.add(s.enemies[0].foe.phase); } assert.deepEqual([...seen].filter(p => p).sort(), [1, 2, 3, 4]);
});

/* A tutorial dummy is a target only (owner 2026-12-26, «манекены дерутся»): it never strikes nor comes closer, and the fight is won; the tank's dummy of the training ground still strikes. */
{
  for (const k of ['tutorial_train', 'tutorial_team']) for (const cls of ['warrior', 'mage']) {
    const st = B.createBattle({ encounter: k, level: 1, main: cls, seed: 3, party: [{ cls, level: 1, main: true, race: 'human' }].concat(k === 'tutorial_team' ? [{ cls: 'priest', spec: 'holy', level: 1, race: 'human' }] : []) });
    let g = 0; while (!st.over && g++ < 20000) for (const x of B.step(st)) assert.ok(!(['auto', 'dmg', 'skill', 'eskill', 'miss', 'dodge', 'parry'].includes(x.t) && st.enemies.some(e => e.id === x.src)), k + ': a dummy acts: ' + x.t);
    assert.equal(st.result, 'win', k); assert.ok(st.heroes.every(h => h.hp === h.maxHp), k + ': nobody is hurt');
  }
}
console.log('enemy skills (Classic) passed: ' + n);
