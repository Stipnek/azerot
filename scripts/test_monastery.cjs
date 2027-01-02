'use strict';
// The Scarlet Monastery (owner 2027-01-02, docs/evidence/monastery-2027-01-02/README.md): one entrance and its wings, rooms, Classic levels, the scripted bosses, loot, faces and sounds.
// Numbers: VMaNGOS 1.12 (boss_interrogator_vishas.cpp, boss_houndmaster_loksey.cpp, boss_arcanist_doan.cpp, creature_template, creature_spells). Balance is a report, not a check.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const L = require('./lib_engine_load.cjs'), B = L(), SK = B.enemySkills, SPELLS = SK.DATA.spells;
const WINGS = ['monastery_graveyard', 'monastery_library', 'monastery_armory', 'monastery_cathedral'], roomsOf = k => [...B.DUNGEONS[k].rooms, ...(B.DUNGEONS[k].optional || [])], all = WINGS.flatMap(roomsOf), foes = k => B.ENCOUNTERS[k].enemies;
const party = () => [['warrior', 'prot'], ['priest', 'holy'], ['mage', 'fire'], ['rogue', 'combat'], ['hunter', 'mm']].map(([cls, spec], i) => ({ cls, spec, level: 38, main: !i, race: 'human' }));
const fight = (room, seed) => { const st = B.createBattle({ encounter: room, level: 38, main: 'warrior', seed: seed || 5, party: party() }); st.heroes.forEach(h => { h.hp = h.maxHp = 1e6; }); return st; };
const run = (st, until, limit) => { let n = 0; while (!st.over && !until(st) && n++ < (limit || 20000)) B.step(st); return until(st); };

// one entrance, four cards in the order of the levels; an open card leads to a run with the same entrance
const group = B.DUNGEON_WINGS.monastery; assert.deepEqual(group.wings.map(w => w.art), ['graveyard', 'library', 'armory', 'cathedral']); assert.deepEqual(group.wings.map(w => w.dk).filter(Boolean), WINGS);
for (const k of WINGS) { const D = B.DUNGEONS[k]; assert.equal(D.wing, 'monastery'); assert.equal(D.at, group.at); assert.equal(D.minLevel, 20); }
for (const [k, D] of Object.entries(B.DUNGEONS)) assert.equal(!!D.wing, WINGS.includes(k), k);
const zone = require('../src/quests/zones/tirisfal.json'); assert.ok(zone.places[group.at]); assert.ok(zone.roads.some(r => r.includes(group.at)), 'the road from Brill');

// rooms and bosses; each rare of the Graveyard stands in 14% of the runs, by itself
assert.deepEqual(WINGS.map(k => B.DUNGEONS[k].rooms.length), [6, 7, 7, 7]); assert.deepEqual(all.filter(k => B.DUNGEON_LOOT[k]), ['smg_vishas', 'smg_thalnos', 'smg_ironspine', 'smg_azshir', 'smg_fallen', 'sml_loksey', 'sml_doan', 'sma_herod', 'smc_mograine', 'smc_fairbanks']);
const N = 4000, seen = {}; for (let s = 1; s <= N; s++) for (const k of B.newRun('monastery_graveyard', party(), 'warrior', 38, s * 7919 + 13).found) seen[k] = (seen[k] || 0) + 1;
for (const k of B.DUNGEONS.monastery_graveyard.optional) assert.ok(Math.abs(seen[k] - N * 0.14) < 5 * Math.sqrt(N * 0.14 * 0.86), k + ' in ' + seen[k] + ' of ' + N);
const LEVEL = { smScryer: [30, 31], smTorturer: [30, 31], vishas: [32, 32], smSpirit: [31, 32], smDead: [32, 33], smPhantasm: [32, 33], thalnos: [34, 34], smFallen: [33, 33], ironspine: [33, 33], azshir: [33, 33],
  smGallant: [33, 34], smAdept: [33, 34], smBeastmaster: [34, 35], smHound: [33, 34], loksey: [34, 34], smChaplain: [34, 36], smMonk: [35, 36], smDiviner: [34, 35], doan: [37, 37],
  smConjuror: [35, 36], smElemental: [35, 36], smSoldier: [35, 36], smGuardsman: [36, 37], smProtector: [36, 37], smEvoker: [36, 37], smDefender: [37, 38], smMyrmidon: [37, 38], herod: [40, 40],
  smSorcerer: [37, 38], smCenturion: [38, 39], smWizard: [38, 39], smChampion: [39, 40], smAbbot: [39, 40], mograine: [42, 42], fairbanks: [40, 40] };
const met = new Set(); for (const room of all) for (let s = 1; s < 5; s++) for (const e of fight(room, s).enemies) { met.add(e.key); const [low, high] = LEVEL[e.key]; assert.ok(e.level >= low && e.level <= high, room + ' ' + e.key + ' ' + e.level); }
assert.deepEqual([...met].sort(), Object.keys(LEVEL).sort());

// Vishas: Shadow Word: Pain at the fifth second
{ const st = fight('smg_vishas'), b = st.enemies[0]; b.hp = b.maxHp = 1e7; assert.ok(run(st, s => s.events.some(x => x.t === 'eskill' && x.id === 'cs2767'))); assert.ok(b.foe.t >= 4 && b.foe.t <= 7, 'at ' + b.foe.t); assert.ok(run(st, s => s.heroes.some(h => h.effects.some(f => f.spell === 2767)))); }
// the Phantasm calls its double, of its own level; five at most stand in the fight
{ const st = fight('smg_alley'), p = st.enemies.find(e => e.key === 'smPhantasm'); st.enemies.forEach(e => { e.hp = e.maxHp = 1e7; }); let most = 0; const came = run(st, s => { most = Math.max(most, s.enemies.filter(e => e.hp > 0).length); return s.enemies.some(e => e.key === 'smIllusion'); }, 4000);
  assert.ok(came); assert.equal(st.enemies.find(e => e.key === 'smIllusion').level, p.level); assert.ok(most <= 5, 'at once ' + most); }
// Loksey calls one hound of his level as he is met, and Bloodlust at the twentieth second
{ const st = fight('sml_loksey'), b = st.enemies[0]; b.hp = b.maxHp = 1e7; assert.ok(run(st, s => s.enemies.some(e => e.key === 'smWarHound'))); assert.ok(b.foe.t <= 3, 'at ' + b.foe.t); assert.equal(st.enemies.find(e => e.key === 'smWarHound').level, 34);
  assert.ok(run(st, () => b.effects.some(f => f.spell === 6742))); assert.ok(b.foe.t >= 18 && b.foe.t <= 24, 'Bloodlust at ' + b.foe.t); assert.equal(st.enemies.filter(e => e.key === 'smWarHound').length, 1); }
// Doan: once below half his health the bubble lets nothing in, no blow and no spell, he strikes nobody and reads the blast; the other spells wait
{ const st = fight('sml_doan'), b = st.enemies[0]; b.hp = b.maxHp = 1e6; run(st, () => b.foe.t >= 12); assert.ok(!b.effects.some(f => f.kind === 'fimmune'), 'no bubble above half'); b.hp = 4e5;
  const names = []; let bubble = false, kept = 0, blast = 0, polymorph = false, silence = false, n0 = st.events.length;
  run(st, s => { const on = b.effects.some(f => f.kind === 'fimmune'); if (on && !bubble) { bubble = true; kept = b.hp; } if (on) assert.ok(b.hp >= kept, 'hurt in the bubble');
    for (const ev of s.events.slice(n0)) { if (ev.t === 'eskill' && ev.src === b.id) names.push(ev.id); if (ev.t === 'dmg' && ev.src === b.id && ev.amt > 400) blast++; if (on && ev.src === b.id) assert.ok(!ev.auto, 'he strikes in the bubble'); } n0 = s.events.length;
    polymorph = polymorph || s.heroes.some(h => h.effects.some(f => f.spell === 13323)); silence = silence || s.heroes.some(h => h.effects.some(f => f.spell === 8988)); return b.foe.t > 75; }, 20000);
  assert.ok(bubble, 'the bubble'); assert.equal(names.filter(x => x === 'cs9438').length, 1, 'one bubble'); const after = names[names.indexOf('cs9438') + 1]; assert.equal(after, 'cs9435', 'the blast comes next: ' + names); assert.ok(blast >= 2, 'the blast hits who stands at him: ' + blast); assert.ok(polymorph && silence); }
assert.deepEqual(SPELLS[9438].effects.map(x => x.type), ['schoolImmune', 'pacify']); assert.equal(SPELLS[9438].effects[0].schools.length, 7); assert.deepEqual([SPELLS[9435].cast, SPELLS[9435].effects[0].bp + 1, SPELLS[9435].effects[0].bp + SPELLS[9435].effects[0].die], [5, 638, 862]);

// Herod: the Whirlwind, in which he strikes nobody else; Enrage at half health; twenty trainees of level 30 come after him, five at a time
{ const st = fight('sma_herod'), b = st.enemies[0]; b.hp = b.maxHp = 1e7; let spin = 0; run(st, s => { if (b.effects.some(f => f.spell === 8989)) { spin++; for (const ev of s.events) if (ev.t === 'dmg' && ev.src === b.id) assert.ok(!ev.auto, 'a plain blow in the Whirlwind'); } return b.foe.t > 70; });
  assert.ok(spin > 0, 'the Whirlwind'); assert.ok(!b.effects.some(f => f.spell === 8269), 'Enrage too early'); b.hp = 4e6; assert.ok(run(st, () => b.effects.some(f => f.spell === 8269)), 'Enrage');
  b.hp = 1; let most = 0; assert.ok(run(st, s => { most = Math.max(most, s.enemies.filter(e => e.hp > 0).length); return s.over; })); const came = st.enemies.filter(e => e.key === 'smTrainee');
  assert.equal(st.result, 'win'); assert.equal(came.length, 20); assert.ok(came.every(e => e.level === 30)); assert.ok(most <= 5, 'at once ' + most); }
// Mograine falls, Whitemane comes; she cannot die before she has raised him; Deep Sleep takes the party, he stands up once with full health
{ const st = fight('smc_mograine'), m = st.enemies[0]; m.hp = 1; assert.ok(run(st, () => st.enemies.length === 2)); const w = st.enemies[1]; assert.equal(w.key, 'whitemane'); assert.equal(m.hp, 0); assert.ok(!st.over, 'the fight goes on');
  w.hp = 2; let low = 1e9, slept = 0; assert.ok(run(st, s => { low = Math.min(low, w.hp); slept = Math.max(slept, s.heroes.filter(h => h.effects.some(f => f.spell === 9256)).length); return m.hp > 0; }), 'he is raised');
  assert.ok(low >= 1, 'she lives'); assert.ok(slept >= 4, 'asleep: ' + slept); assert.equal(m.hp, m.maxHp); assert.ok(run(st, () => st.over)); assert.equal(st.result, 'win'); assert.equal(st.enemies.length, 2, 'he is raised once'); }

// every fight ends, nobody hangs
for (const room of all) for (let s = 1; s <= 3; s++) { const st = B.createBattle({ encounter: room, level: 38, main: 'warrior', seed: s * 7919 + 13, party: party() }); assert.ok(run(st, x => x.over), room); }

// loot: what the bosses are known for is in their tables, the things of quests that are not in the game are not
const drops = k => { const ids = new Set(); const walk = t => { for (const r of [...(t.rows || []), ...(t.groups || []).flat()]) ids.add(r[0]); for (const r of t.refs || []) if (typeof r[2] !== 'string') walk(r[2]); }; B.DUNGEON_LOOT[k].forEach(b => walk(b.loot)); return ids; };
for (const [room, items] of Object.entries({ smg_vishas: [7682, 7683], smg_thalnos: [7684, 7685], sml_loksey: [3456, 7710, 7756], sml_doan: [7711, 7712, 7713, 7714], sma_herod: [7717, 7718, 7719, 10330], smc_mograine: [7720, 7721, 7722, 7723, 7724, 7726, 10330], smc_fairbanks: [19507, 19508, 19509] })) for (const id of items) assert.ok(drops(room).has(id), room + ' ' + id);
for (const k of ['smg_vishas', 'sml_loksey', 'sml_doan']) assert.ok(!drops(k).has(5805));

// faces with their sharp copies, pictures of the rooms and the wings, music and the background sound of the client's buildings
const script = L.source('src/scripts/script-06.txt'), size = f => fs.statSync(path.join(__dirname, '..', f)).size;
for (const k of [...met, 'smIllusion', 'smWarHound', 'smTrainee', 'whitemane']) { const icon = new RegExp('\\b' + k + ": '(creature_\\d+)'").exec(script); assert.ok(icon, k); assert.ok(size('src/assets/icons/' + icon[1] + '.jpg') && size('src/assets/icons/sharp/' + icon[1] + '.webp')); }
const art = JSON.parse(/const ROOM_ART = (\{.*?\});/.exec(script)[1]); for (const room of all) { const a = art[B.ENCOUNTERS[room].art || room]; assert.ok(a && /^data:image\/webp/.test(a.phone) && /^data:image\/webp/.test(a.pc), room + ' has a phone and a PC picture'); }
const wingArt = JSON.parse(/const WING_ART = (\{.*?\});/.exec(script)[1]); for (const k of [...group.wings.map(w => w.art), 'loading', 'bar-border', 'bar-fill']) assert.ok(/^data:image\/webp/.test(wingArt[k]), k);
const sounds = require('./data/classic-battle-sounds.json').zones; assert.equal(sounds.monastery_graveyard.music, 'Monestery'); assert.equal(sounds.smg_crypt.name, "Honor's Tomb"); assert.equal(sounds.sml_doan.name, 'Athenaeum'); assert.equal(sounds.sma_herod.name, 'Hall of Champions'); assert.equal(sounds.smc_mograine.name, "Crusader's Chapel"); for (const k of WINGS) assert.ok(sounds[k].day.length && sounds[k].night.length);
console.log('Scarlet Monastery: ' + WINGS.map(k => B.DUNGEONS[k].rooms.flatMap(foes).length).join(' and ') + ' enemies in 6, 7, 7 and 7 rooms at Classic levels, the rares in ' + B.DUNGEONS.monastery_graveyard.optional.map(k => (seen[k] / N * 100).toFixed(1) + '%').join(', ') + ' of the runs, the bosses as their scripts, loot, faces and sounds.');
