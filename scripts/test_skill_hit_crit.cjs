'use strict';
// Hit and crit rules of Classic 1.12 (docs/evidence/battle-fixes-2026-12-23.md): periodic damage and healing never crit, a skill without
// damage of its own can miss and then leaves no effect, a blocked white blow never crits, the undead do not fear, Cleave spends the rage
// of a warrior against two free enemies.
const assert = require('node:assert/strict');
const B = require('./lib_engine_load.cjs')();
const { green } = require('./lib_green_outfit.cjs');
const CREATURES = require('../src/generated/classic-creatures.json');
let n = 0; const ok = (name, f) => { B.setTestCap(60); try { f(); } finally { B.setTestCap(0); } n++; console.log('ok', name); };
const battle = (party, enemies, level, seed) => { B.ENCOUNTERS.__hc = { name: 'hc', place: 'hc', type: 'solo', size: party.length, level, enemies }; return B.createBattle({ encounter: '__hc', level, main: party[0].cls, seed: seed * 7919 + 13, party: green(party.map((p, i) => Object.assign({ level, main: !i }, p))) }); };
const rich = st => { const step = st; Object.defineProperty(step.heroes[0], 'rage', { get: () => 100, set: () => {} }); return step; }; /* rage never runs out: the choice of the AI, not the income */
const run = (st, each, max) => { let g = 0; while (!st.over && g++ < (max || 400)) { const ev = B.step(st); each(ev, st); } return st; };
const long = (st, k) => { st.enemies.forEach(e => { e.hp = e.maxHp = Math.round(e.hp * k); }); return st; };

ok('a tick of damage or healing over time never crits, a direct hit still does', () => {
  let ticks = 0, hots = 0, direct = 0;
  for (const party of [[{ cls: 'warlock', spec: 'aff', pet: 'voidwalker' }, { cls: 'priest', spec: 'holy' }], [{ cls: 'warrior', spec: 'arms' }, { cls: 'druid', spec: 'resto' }], [{ cls: 'rogue', spec: 'assn' }, { cls: 'priest', spec: 'shadow' }], [{ cls: 'hunter', spec: 'surv', pet: 'wolf' }, { cls: 'mage', spec: 'fire' }]])
    for (let s = 1; s <= 6; s++) run(long(battle(party, ['nightbaneRunner', 'nightbaneRunner'], 40, s), 3), ev => { for (const x of ev) {
      if (x.t === 'dmg' && x.dot) { ticks++; assert.ok(!x.crit, 'a damage tick crits: ' + JSON.stringify(x)); }
      if (x.t === 'heal' && x.hot) { hots++; assert.ok(!x.crit, 'a healing tick crits: ' + JSON.stringify(x)); }
      if (x.t === 'dmg' && !x.dot && x.crit && x.src[0] === 'h') direct++;
    } });
  assert.ok(ticks > 300, 'ticks ' + ticks); assert.ok(hots > 40, 'healing ticks ' + hots); assert.ok(direct > 40, 'direct crits ' + direct);
});
ok('a skill without damage misses sometimes and then leaves nothing on the target', () => {
  const seen = {}, IDS = { sunder: 'warrior', demoshout: 'warrior', rend: 'warrior', corruption: 'warlock', agony: 'warlock', swp: 'priest' };
  const names = e => e.effects.filter(f => f.src === 'h0').map(f => f.name);
  const fight = st => { let g = 0; while (!st.over && g++ < 800 / B.TURN_SEC) { const had = Object.fromEntries(st.enemies.map(e => [e.id, names(e)])), ev = B.step(st);
    ev.forEach((x, i) => { if (x.t !== 'skill' || x.src !== 'h0' || !IDS[x.skill]) return;
      const next = ev.findIndex((y, k) => k > i && y.t === 'skill' && y.src === 'h0'), mine = ev.slice(i + 1, next < 0 ? undefined : next), r = seen[x.skill] = seen[x.skill] || { casts: 0, miss: 0 }; r.casts++;
      const miss = mine.filter(y => y.t === 'dmg' && y.src === 'h0' && !y.auto && !y.dot && !(y.amt > 0) && (y.miss || y.dodge)); if (!miss.length) return; r.miss++;
      for (const y of miss) { const e = st.enemies.find(z => z.id === y.tgt), name = B.SKILLS[x.skill].name; if (!had[e.id].includes(name) && ev.filter(z => z.t === 'skill' && z.skill === x.skill).length === 1) assert.ok(!names(e).includes(name), x.skill + ' lands after a miss'); } }); } };
  for (let s = 1; s <= 80; s++) for (const party of [[{ cls: 'warrior', spec: 'prot' }, { cls: 'priest', spec: 'holy' }], [{ cls: 'warlock', spec: 'aff', pet: 'voidwalker' }], [{ cls: 'priest', spec: 'shadow' }]]) fight(long(battle(party, ['nightbaneRunner', 'nightbaneRunner'], 30, s), 3));
  for (const [id, r] of Object.entries(seen)) assert.ok(r.miss < r.casts * 0.25, id + ' misses ' + r.miss + ' of ' + r.casts);
  for (const id of ['demoshout', 'corruption', 'agony', 'swp']) assert.ok(seen[id] && seen[id].casts > 20 && seen[id].miss > 0, id + ' ' + JSON.stringify(seen[id]));
});
ok('a blocked white blow never crits (one roll table), an unblocked one does', () => {
  let blocked = 0, crits = 0;
  for (let s = 1; s <= 12; s++) { const st = long(battle([{ cls: 'warrior', spec: 'prot' }], ['nightbaneRunner', 'nightbaneRunner'], 30, s), 30 * 3); st.heroes[0].hp = st.heroes[0].maxHp = 1e9;
    run(st, ev => { for (const x of ev) if (x.t === 'dmg' && x.auto && x.src[0] === 'e' && x.tgt === 'h0') { if (x.blocked) { blocked++; assert.ok(!x.crit, 'a blocked blow crits'); } else if (x.crit) crits++; } }, 960 / B.TURN_SEC); }
  assert.ok(blocked > 80, 'blocked ' + blocked); assert.ok(crits > 10, 'crits ' + crits);
});
ok('the undead do not fear: every undead of the game by its Classic data, and nobody wastes a turn on it', () => {
  const c = CREATURES.creatures || CREATURES;
  let undead = 0; for (const k of Object.keys(B.ENEMIES)) if (c[k] && c[k].type === 'undead') { undead++; assert.ok((c[k].mechanicImmune || []).includes('fear'), k); }
  assert.ok(undead >= 20, 'undead ' + undead);
  const st = battle([{ cls: 'priest', spec: 'shadow' }], ['skeletalHorror', 'nightbaneRunner'], 30, 1), fear = () => ({ kind: 'stun', fear: true, sec: 8, src: 'h0', name: 'Страх' });
  B.addEffect(st.enemies[0], fear()); B.addEffect(st.enemies[1], fear()); assert.equal(st.enemies[0].effects.length, 0); assert.equal(st.enemies[1].effects.length, 1);
  B.addEffect(st.enemies[0], Object.assign(fear(), { turn: true })); assert.equal(st.enemies[0].effects.length, 1, 'Turn Undead works');
  const scares = (cls, spec, mob) => { let k = 0; for (let s = 1; s <= 8; s++) run(long(battle([{ cls, spec, pet: cls === 'warlock' ? 'voidwalker' : undefined }], [mob, mob, mob], 30, s), 2), ev => { k += ev.filter(x => x.t === 'skill' && ['pscream', 'fear', 'howl', 'intimshout'].includes(x.skill)).length; }); return k; };
  for (const [cls, spec] of [['priest', 'shadow'], ['warlock', 'aff'], ['warrior', 'arms']]) { assert.equal(scares(cls, spec, 'skeletalHorror'), 0, cls + ' scares the undead'); assert.ok(scares(cls, spec, 'nightbaneRunner') > 0, cls + ' scares the living'); }
});
ok('Cleave: against two free enemies instead of Heroic Strike and Slam, hits both; never next to a sheep', () => {
  let cleaves = 0, second = 0, single = 0;
  for (let s = 1; s <= 20; s++) run(rich(long(battle([{ cls: 'warrior', spec: 'arms' }, { cls: 'priest', spec: 'holy' }], ['nightbaneRunner', 'nightbaneRunner'], 24, s), 3)), (ev, st) => { ev.forEach((x, i) => { if (x.t !== 'skill' || x.src !== 'h0') return;
    if (x.skill === 'cleave') { cleaves++; if (new Set(ev.slice(i + 1).filter(y => y.t === 'dmg' && y.src === 'h0' && !y.auto && !y.dot).map(y => y.tgt)).size > 1) second++; }
    if (x.skill === 'heroicstrike' && st.enemies.filter(e => e.hp > 0).length > 1) single++; }); });
  assert.ok(cleaves >= 10, 'cleaves ' + cleaves); assert.ok(second >= cleaves * 0.8, 'both hit ' + second + ' of ' + cleaves); assert.equal(single, 0, 'Heroic Strike with two enemies');
  for (let s = 1; s <= 10; s++) { const st = battle([{ cls: 'warrior', spec: 'arms' }], ['nightbaneRunner', 'nightbaneRunner'], 24, s), sheep = st.enemies[1]; sheep.effects.push({ kind: 'stun', brk: true, sec: 1e6, src: 'h9', name: 'Превращение' });
    run(st, ev => { if (sheep.effects.some(f => f.brk)) assert.ok(!ev.some(x => x.t === 'skill' && x.skill === 'cleave') || st.enemies[0].hp <= 0, 'Cleave next to a sheep'); }, 60); }
});
console.log('skill hit and crit rules passed:', n);
