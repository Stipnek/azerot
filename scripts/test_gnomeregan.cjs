'use strict';
// Gnomeregan (owner 2026-12-31, docs/evidence/dungeons-2026-12-24/gnomeregan-plan.md): rooms, Classic levels, the bombs of Thermaplugg, the skills that came with it, loot, faces and sounds.
// Numbers: VMaNGOS 1.12 (boss_thermaplugg.cpp, instance_gnomeregan.cpp, creature_template). Balance is a report: docs/evidence/gnomeregan-2026-12-31/README.md.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const L = require('./lib_engine_load.cjs'), B = L(), D = B.DUNGEONS.gnomeregan, SK = B.enemySkills, SPELLS = SK.DATA.spells;
const all = [...D.rooms, ...D.optional], foes = k => B.ENCOUNTERS[k].enemies;
const party = () => [['warrior', 'prot'], ['priest', 'holy'], ['mage', 'fire'], ['rogue', 'combat'], ['hunter', 'mm']].map(([cls, spec], i) => ({ cls, spec, level: 32, main: !i, race: 'human' }));
const fight = (room, seed) => { const st = B.createBattle({ encounter: room, level: 32, main: 'warrior', seed: seed || 5, party: party() }); st.heroes.forEach(h => { h.hp = h.maxHp = 1e6; }); return st; };
const run = (st, until, limit) => { let n = 0; while (!st.over && !until(st) && n++ < (limit || 20000)) B.step(st); return until(st); };

// twelve rooms, five with a boss; the Ambassador in 30% of the runs, the answer kept for the whole run
assert.equal(D.rooms.length, 12); assert.equal(D.minLevel, 15);
assert.deepEqual(D.rooms.filter(k => B.DUNGEON_LOOT[k]), ['gn_grubbis', 'gn_fallout', 'gn_electro', 'gn_pummeler', 'gn_thermaplugg']);
let seen = 0; const N = 4000; for (let s = 1; s <= N; s++) seen += B.newRun('gnomeregan', party(), 'warrior', 32, s * 7919 + 13).found.length;
assert.ok(Math.abs(seen - N * 0.3) < 5 * Math.sqrt(N * 0.21), 'the Ambassador in ' + seen + ' of ' + N);
const LEVEL = { gn_caverns: [25, 27], gn_dormitory: [25, 28], gn_quarters: [28, 30], gn_electro: [32, 32], gn_court: [31, 33], gn_thermaplugg: [34, 34], gn_ambassador: [31, 33] };
for (const [room, [low, high]] of Object.entries(LEVEL)) for (const e of fight(room).enemies) assert.ok(e.level >= low && e.level <= high, room + ' ' + e.key + ' ' + e.level);
assert.equal(fight('gn_thermaplugg').enemies[0].maxHp, 9304); assert.equal(fight('gn_electro').enemies[0].maxHp, 5285);

// Thermaplugg: the faces drop walking bombs, five enemies at most stand in the fight, a bomb blows up by itself and goes, his death takes the bombs and ends the fight
{ const st = fight('gn_thermaplugg'), boss = st.enemies[0]; boss.hp = boss.maxHp = 1e7; let most = 0, bombs = new Set(), blown = 0;
  run(st, s => { const a = s.enemies.filter(e => e.hp > 0); most = Math.max(most, a.length); a.filter(e => e.key === 'gnBomb').forEach(e => bombs.add(e.id)); return (s.turn || 0) > 1e9; }, 6000);
  blown = [...bombs].filter(id => !st.enemies.some(e => e.id === id && e.hp > 0)).length;
  assert.ok(bombs.size > 3 && blown > 1, 'bombs ' + bombs.size + ', gone ' + blown); assert.ok(most > 1 && most <= 5, 'at once ' + most);
  assert.ok(boss.foe.faces.length >= 1 && boss.foe.faces.length <= 6 && new Set(boss.foe.faces.map(f => f.n)).size === boss.foe.faces.length); }
{ const st = fight('gn_thermaplugg', 9), boss = st.enemies[0]; boss.hp = boss.maxHp = 1e7; assert.ok(run(st, s => s.enemies.some(e => e.key === 'gnBomb' && e.hp > 0))); boss.hp = 1; assert.ok(run(st, s => s.over)); assert.equal(st.result, 'win'); }
assert.equal(SPELLS[11504].effects[0].bp + 1, 200); /* 200–300 */

// Knock Away drops the threat of its target; Pacify leaves spells and stops blows; Mass Nullify lifts the party's magic from its own
{ const st = fight('gn_thermaplugg'), e = st.enemies[0], t = st.heroes[0]; e.threat[t.id] = 5000; st.rnd = () => 0.5; SK.apply(st, e, SPELLS[10101], t, 10101); assert.ok(!(e.threat[t.id] > 1000), 'threat ' + e.threat[t.id]); }
{ const st = fight('gn_workshops'), e = st.enemies[3], [war, , mage] = st.heroes; st.rnd = () => 0.5; for (const h of [war, mage]) SK.apply(st, e, SPELLS[10730], h, 10730);
  for (const h of [war, mage]) assert.ok(h.effects.some(f => f.kind === 'fpacify'), h.cls); assert.ok(!(mage.cd.fireball > 0)); assert.ok(Object.keys(war.cd).some(k => war.cd[k] > 0)); }
{ const st = fight('gn_court'), e = st.enemies[2], a = st.enemies[0]; a.effects.push({ kind: 'dot', src: st.heroes[2].id, magic: true, sec: 9 }, { kind: 'own', src: a.id, magic: true, sec: 9 });
  SK.apply(st, e, SPELLS[10832], a, 10832); assert.ok(!a.effects.some(f => f.kind === 'dot')); assert.ok(a.effects.some(f => f.kind === 'own')); }

// every fight ends, nobody hangs
for (const room of all) for (let s = 1; s <= 3; s++) { const st = B.createBattle({ encounter: room, level: 32, main: 'warrior', seed: s * 7919 + 13, party: party() }); assert.ok(run(st, x => x.over), room); }

// loot: Thermaplugg always gives one of four, things without a use in the game are left out
const rnd = (() => { let r = 7; return () => { r = r + 0x6D2B79F5 | 0; let t = Math.imul(r ^ r >>> 15, 1 | r); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })();
const blues = [9458, 9459, 9461, 9492]; let suffixed = 0;
for (let i = 0; i < 2000; i++) { const items = B.rollRoomLoot('gn_thermaplugg', rnd).items; assert.equal(items.filter(x => blues.includes(x[0])).length, 1); if (items.some(x => x[0] === 9461 && x[2])) suffixed++; assert.ok(!items.some(x => [9308, 6893, 9327].includes(x[0]))); }
assert.ok(suffixed > 350, 'Charged Gear with a suffix ' + suffixed);

// faces with their sharp copies, music and the background sound of the client's building
const script = L.source('src/scripts/script-06.txt'), size = f => fs.statSync(path.join(__dirname, '..', f)).size;
for (const k of new Set(all.flatMap(foes).concat('gnBomb'))) { const icon = new RegExp('\\b' + k + ": '(creature_\\d+)'").exec(script); assert.ok(icon, k); assert.ok(size('src/assets/icons/' + icon[1] + '.jpg') && size('src/assets/icons/sharp/' + icon[1] + '.webp')); }
const zone = require('./data/classic-battle-sounds.json').zones.gnomeregan; assert.equal(zone.music, 'Gnomeragon'); assert.ok(zone.day.length && zone.night.length);
const art = JSON.parse(/const ROOM_ART = (\{.*?\});/.exec(script)[1]); all.forEach(k => assert.ok(/^data:image\/webp/.test(art[k].phone) && /^data:image\/webp/.test(art[k].pc), k + ' has a phone and a PC picture'));

// the jump onto the gear: after the first room two rooms can be left behind; the shortened run is kept after a wipe, another set of rooms is not a run
{ const R = B.dungeonRun, J = D.jump, short = D.rooms.filter(k => !J.skips.includes(k)); assert.deepEqual(D.rooms.slice(0, 3), [J.after, ...J.skips]); assert.equal(short.length, 10);
  const kept = rooms => { const r = B.newRun('gnomeregan', party(), 'warrior', 32, 5); r.rooms = rooms; r.idx = 1; return R.clean(R.keep(r), B.DUNGEONS, B.ENEMIES, B.SKILLS); };
  assert.equal(kept(short).rooms.length, 10); assert.equal(kept([...short.slice(0, -1), 'gn_ambassador', 'gn_thermaplugg']).rooms.length, 11); assert.equal(kept(D.rooms.slice()).rooms.length, 12);
  assert.equal(kept(D.rooms.filter(k => k !== J.skips[0])), null); assert.equal(kept(short.filter(k => k !== 'gn_electro')), null); }

// the quests: taken in Brewnall next to the entrance, done in the rooms; what the jump leaves behind is only the fallout of the pillagers
const zoneFile = require('../src/quests/zones/dun-morogh.json'), quests = zoneFile.game.filter(g => g.quest.dungeon === 'gnomeregan'), inside = new Set(all.flatMap(foes));
assert.equal(quests.length, 8); assert.equal(D.at, 'dun_gnomeregan'); assert.ok(zoneFile.places[D.at]);
for (const g of quests) { assert.equal(g.quest.t, 'dun_brewnall'); assert.equal(g.quest.d, D.at); for (const x of g.quest.goals) for (const k of [x.enemy, ...(x.also || [])]) assert.ok(inside.has(k), g.k + ' ' + k); }
{ const left = new Set(D.rooms.filter(k => !D.jump.skips.includes(k)).flatMap(foes)); assert.deepEqual(quests.filter(g => g.quest.goals.some(x => ![x.enemy, ...(x.also || [])].some(k => left.has(k)))).map(g => g.k), ['dun_gnogaine']); }

// Techbot at the gate: his Lag stuns seven seconds later if nobody lifts it, and he calls his bug
for (const healer of [true, false]) { const st = B.createBattle({ encounter: 'dun_techbot', level: 26, main: 'warrior', seed: 3, party: party().filter(p => healer || p.cls !== 'priest') }), e = st.enemies[0]; assert.equal(e.key, 'dun_techbot'); assert.equal(e.level, 26); e.hp = e.maxHp = 1e7; st.heroes.forEach(h => { h.hp = h.maxHp = 1e6; });
  const late = SPELLS[10855].effects.find(x => x.type === 'late'); assert.deepEqual([late.spell, late.after], [10856, 7]); let marked = false, stunned = false, bug = false;
  run(st, s => { s.heroes.forEach(h => h.effects.forEach(f => { marked = marked || f.kind === 'flate'; stunned = stunned || f.kind === 'stun' && f.spell === 10856; })); bug = bug || s.enemies.some(x => x.key === 'dun_dupebug'); return marked && stunned && bug; }, 6000);
  assert.deepEqual([marked, stunned, bug], [true, !healer, true], 'the priest lifts the Lag in time, without one it stuns'); }
console.log('Gnomeregan: ' + D.rooms.flatMap(foes).length + ' enemies in 12 rooms at Classic levels, the Ambassador in ' + (seen / N * 100).toFixed(1) + '% of runs, walking bombs, new skills, loot, faces and sounds.');
