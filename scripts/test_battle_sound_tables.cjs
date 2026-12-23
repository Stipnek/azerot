'use strict';
// Weapon blows, ambience and zone music of Classic (PLAN item 7): what the build puts into the game (scripts/core_sources.py) is the table of
// scripts/data, with every file; what the enemies hold agrees with the engine (VMaNGOS says who is armed, MaNGOS Zero with what).
const assert = require('node:assert/strict');
const L = require('./lib_engine_load.cjs'), D = require('./data/classic-battle-sounds.json'), W = require('./data/classic-creature-weapons.json').creatures;
const table = (src, name) => JSON.parse(new RegExp('const ' + name + ' ?= ?(\\{.*?\\})[;,](?:$|BATTLE_MUSIC)', 'm').exec(src)[1]);
const battle = table(L.source('src/scripts/script-06.txt'), 'BATTLE_SOUND'), place = table(L.source('src/scripts/script-03.txt'), 'PLACE');
const EV = ['swing', 'swingCrit', 'flesh', 'chain', 'plate', 'fleshCrit', 'chainCrit', 'plateCrit', 'blockMetal', 'parryMetal', 'parryWood'];
for (const [kind, w] of Object.entries(D.weapons)) for (const e of EV) { assert.deepEqual(battle.weapons[kind][e], w[e], kind + ' ' + e); assert.ok(w[e].length, kind + ' ' + e); w[e].forEach(f => assert.match(battle.files[f], /^data:audio\/ogg;base64,T2dnU/)); }
for (const s of [D.shots.bow.load, D.shots.bow.fire, D.shots.bow.impact, D.shots.gun.load, D.shots.gun.fire, ...Object.values(D.shots.wand)]) s.forEach(f => assert.ok(battle.files[f], f));
for (const [z, d] of Object.entries(D.zones)) { assert.ok(place.files[place.zones[z].day] && place.files[place.zones[z].night], z); assert.equal(place.zones[z].day, d.day[0]); assert.equal(place.zones[z].night, d.night[0]); }
for (const z of ['duskwood', 'stormwind', 'wetlands_route', 'deadmines']) for (const t of ['day', 'night']) { const m = place.music[place.zones[z].music][t]; assert.ok(m.length, z + ' ' + t); m.forEach(f => assert.match(place.files[f], /^data:audio\/mpeg;base64,/)); }
const B = L(), foes = B.enemySkills.DATA.enemies, KIND = new Set([...Object.keys(D.weapons), 'shield', 'bow', 'gun', 'crossbow', 'thrown', 'wand']); let armed = 0;
for (const [k, v] of Object.entries(W)) { assert.ok(B.ENEMIES[k], k); Object.values(v).forEach(x => assert.ok(KIND.has(x), k + ' ' + x)); if (v.main && foes[k]) { assert.ok(foes[k].weapon, k + ' holds a ' + v.main + ', the engine thinks it is unarmed'); armed++; } }
console.log('Battle sound tables: ' + Object.keys(battle.weapons).length + ' weapon kinds, ' + Object.keys(place.zones).length + ' places, ' + armed + ' armed enemies agree with the engine.');
