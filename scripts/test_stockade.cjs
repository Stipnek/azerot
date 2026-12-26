'use strict';
// The Stockade (owner 2026-12-24, docs/evidence/dungeons-2026-12-24/stockade-plan.md): rooms, Classic levels and skills, Bruegal's 20%, loot from the shared tables,
// pictures, music and portraits. Numbers: VMaNGOS 1.12 as listed in 06-stockade.md. Loot rolls, the bag and the stones of a room: test_deadmines_loot.cjs, test_stone_drop.cjs.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const L = require('./lib_engine_load.cjs'), B = L(), D = B.DUNGEONS.stockade, SK = B.enemySkills, SPELLS = SK.DATA.spells, j = x => JSON.parse(JSON.stringify(x));
const all = [...D.rooms, ...D.optional], N = 4000;
const party = () => [['warrior', 'prot'], ['priest', 'holy'], ['mage', 'fire'], ['rogue', 'combat'], ['hunter', 'mm']].map(([cls, spec], i) => ({ cls, spec, level: 25, main: !i, race: 'human' }));
const fight = (room, seed) => B.createBattle({ encounter: room, level: 25, main: 'warrior', seed: seed || 5, party: party() });

// five bosses, each with his two Classic neighbours, and before every one of them a room of four ordinary enemies (owner 2026-12-26: «треш между боями с боссами», as in the Deadmines);
// four, not five: docs/evidence/stockade-trash-2026-12-26/README.md. Every enemy at its own Classic level
const foes = k => B.ENCOUNTERS[k].enemies, bossRoom = k => foes(k).some(e => B.ENEMIES[e].boss);
assert.equal(D.rooms.length, 10); D.rooms.forEach((k, i) => { assert.equal(bossRoom(k), i % 2 === 1, k); assert.equal(foes(k).length, i % 2 ? 3 : 4, k); });
// the kinds of each part of the Stockade as in Classic (06-stockade.md, stockade-plan.md section 1), and never more of a kind than stand there
const HALL = ['stockPrisoner', 'stockCaptive'], NORTH = [...HALL, 'stockInmate'], SOUTH = ['stockInsurgent', 'stockInmate', 'stockConvict'];
for (const [k, kinds] of Object.entries({ stock_hall: HALL, stock_north: NORTH, stock_south: SOUTH, stock_passage: SOUTH, stock_cells: SOUTH })) assert.ok(foes(k).every(e => kinds.includes(e)), k);
const count = {}; D.rooms.flatMap(foes).forEach(e => { count[e] = (count[e] || 0) + 1; }); for (const [k, n] of Object.entries({ stockPrisoner: 22, stockCaptive: 21, stockInmate: 20, stockConvict: 8, stockInsurgent: 16 })) assert.ok(count[k] <= n, k + ' ' + count[k]);
// «Подавление бунта» (387: 10 Prisoners, 8 Convicts, 8 Insurgents) still takes two runs
assert.ok(2 * count.stockPrisoner >= 10 && 2 * count.stockConvict >= 8 && 2 * count.stockInsurgent >= 8); assert.equal(D.minLevel, 15);
const LEVELS = { stockPrisoner: [23, 24], stockCaptive: [23, 24], stockInmate: [24, 25], stockConvict: [24, 25], stockInsurgent: [25, 26], targorr: [24, 24], dextrenWard: [26, 26], kamDeepfury: [27, 27], hamhock: [28, 28], bazilThredd: [29, 29], bruegal: [26, 26] };
const HEALTH = { targorr: 1953, dextrenWard: 2250, kamDeepfury: 2400, hamhock: 2196, bazilThredd: 2715, bruegal: 2250 };
const met = new Set();
for (const room of all) for (const e of fight(room).enemies) {
  met.add(e.key); const [low, high] = LEVELS[e.key]; assert.ok(e.level >= low && e.level <= high, room + ' ' + e.key + ' ' + e.level); assert.equal(B.foeLevel(B.ENCOUNTERS[room], e.key), e.level);
  if (HEALTH[e.key]) { assert.equal(e.maxHp, HEALTH[e.key], e.key); assert.ok(e.boss); } else assert.ok(e.maxHp >= 1815 && e.maxHp <= 2250 && !e.boss, e.key + ' ' + e.maxHp);
}
assert.deepEqual([...met].sort(), Object.keys(LEVELS).sort());

// Bruegal: in 20% of the runs, the same answer for the whole run; an optional room without a chance is always there
let seen = 0; for (let s = 1; s <= N; s++) { const r = B.newRun('stockade', party(), 'warrior', 25, s * 7919 + 13); seen += r.found.length; assert.equal(r.rooms.length, 10); }
assert.ok(Math.abs(seen - N * 0.2) < 5 * Math.sqrt(N * 0.16), 'Bruegal in ' + seen + ' of ' + N); assert.deepEqual(j(B.newRun('deadmines', party(), 'warrior', 25, 3).found), ['dm_cookie']);

// loot: the tables shared with the world are named and exist; a suffix is rolled as for an ordinary enemy
for (const room of all) for (const boss of B.DUNGEON_LOOT[room] || []) for (const [, , ref] of boss.loot.refs || []) if (typeof ref === 'string') assert.ok(B.WORLD_LOOT.shared[ref], boss.enemy + ' ' + ref);
let rs = 20261225; const rnd = () => { rs = rs + 0x6D2B79F5 | 0; let t = Math.imul(rs ^ rs >>> 15, 1 | rs); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }, got = {}; let suffixed = 0;
for (let i = 0; i < 40000; i++) for (const [id, n, suffix] of B.rollRoomLoot('stock_hamhock', rnd).items) { got[id] = (got[id] || 0) + n; if (suffix) { suffixed++; assert.ok(B.WORLD_LOOT.random[id] && B.WORLD_LOOT.suffixes[suffix]); } }
assert.ok(suffixed > 400, 'suffixes of Hamhock: ' + suffixed);
const blues = [2941, 2942, 3228], drops = {}; for (let i = 0; i < N; i++) { const l = B.rollRoomLoot('stock_bruegal', rnd).items.filter(x => blues.includes(x[0])); assert.equal(l.length, 1, 'Bruegal: one of three'); drops[l[0][0]] = (drops[l[0][0]] || 0) + 1; }
blues.forEach(id => assert.ok(Math.abs(drops[id] - N / 3) < 5 * Math.sqrt(N * 2 / 9), id + ' ' + drops[id]));

// Intimidating Shout: the target cowers where it stands, everyone else in melee is feared, nobody at range
{ const st = fight('stock_ward'), e = st.enemies[0]; e.near = '*'; e.approach = 0; const tank = st.heroes[0]; st.heroes.forEach(h => { h.hp = h.maxHp = 1e6; h.effects = []; });
  const near = st.heroes.filter(h => h !== tank && SK.inMelee(e, h)), far = st.heroes.filter(h => !SK.inMelee(e, h)); assert.ok(near.length && far.length || near.length === 4, 'melee and range');
  st.rnd = () => 0.5; SK.land(st, e, SPELLS[19134], tank, 19134); const held = h => h.effects.filter(f => f.kind === 'stun');
  assert.ok(held(tank).length); near.forEach(h => assert.ok(held(h).some(f => f.fear), h.cls)); far.forEach(h => assert.equal(held(h).length, 0, h.cls)); }

// Chain Lightning: three targets, each next one takes 70% of the last (dmgMultiplier 0.7)
assert.equal(SPELLS[421].effects[0].chain, 3); assert.equal(SPELLS[421].effects[0].chainMult, 0.7);
{ const st = fight('stock_hamhock'), e = st.enemies[0]; st.heroes.forEach(h => { h.hp = h.maxHp = 1e6; h.crit = h.dodgeBase = h.parryBase = 0; h.effects = []; }); st.rnd = () => 0.5; e.near = '*'; const from = st.events.length;
  SK.land(st, e, SPELLS[421], st.heroes[0], 421); const hits = st.events.slice(from).filter(x => x.t === 'dmg' && x.src === e.id); assert.ok(hits.length >= 2 && hits.length <= 3 && new Set(hits.map(x => x.tgt)).size === hits.length, 'targets ' + hits.length);
  /* each target against its own full bolt: heroes take magic differently */
  hits.forEach((x, i) => { const h = st.heroes.find(h => h.id === x.tgt), n = st.events.length; h.effects = []; SK.apply(st, e, SPELLS[421], h, 421); const full = st.events.slice(n).find(y => y.t === 'dmg' && y.tgt === h.id).amt;
    assert.ok(Math.abs(x.amt / full - Math.pow(0.7, i)) < 0.02, i + ': ' + x.amt + ' of ' + full); }); }

// pictures: every room has a phone and a PC picture, two of them the picture of a room of the same wing (ENCOUNTERS art), never twice in a row; faces from the models with their sharp copies
const file = f => fs.statSync(path.join(__dirname, '..', f)).size, script = L.source('src/scripts/script-06.txt'), art = JSON.parse(/const ROOM_ART = (\{.*?\});/.exec(script)[1]);
const artOf = k => B.ENCOUNTERS[k].art || k; assert.deepEqual(all.filter(k => artOf(k) !== k), ['stock_passage', 'stock_cells']); D.rooms.forEach((k, i) => assert.ok(!i || artOf(k) !== artOf(D.rooms[i - 1]), k));
all.map(artOf).forEach(k => assert.ok(/^data:image\/webp/.test(art[k].phone) && /^data:image\/webp/.test(art[k].pc), k));
for (const k of Object.keys(LEVELS)) { const icon = new RegExp(k + ": '(creature_\\d+)'").exec(script); assert.ok(icon, k + ' has its own face'); assert.ok(file('src/assets/icons/' + icon[1] + '.jpg') && file('src/assets/icons/sharp/' + icon[1] + '.webp')); }
// music of the client's building: four boss rooms have their own
const zones = require('./data/classic-battle-sounds.json').zones, mood = k => zones[k].music;
assert.deepEqual(['stockade', 'stock_targorr', 'stock_ward', 'stock_hamhock', 'stock_thredd'].map(mood), ['Moment-WarriorTerrace', 'Moment-Battle05', 'Moment-Battle02', 'Moment-Battle06', 'Moment-Battle06']); assert.ok(!zones.stock_kam && !zones.stock_bruegal);
console.log('The Stockade: ' + D.rooms.flatMap(foes).length + ' enemies at Classic levels, Bruegal in ' + (seen / N * 100).toFixed(1) + '% of runs, shared loot with suffixes, Intimidating Shout, Chain Lightning, pictures and music.');
