'use strict';
// Weapon blows, ambience and zone music of Classic (PLAN item 7): what the build puts into the game (scripts/core_sources.py) is the table of
// scripts/data, with every file; every zone and every dungeon of the game has ambience and music by day and by night; what the enemies hold agrees with the engine (VMaNGOS says who is armed, MaNGOS Zero with what).
const assert = require('node:assert/strict');
const L = require('./lib_engine_load.cjs'), D = require('./data/classic-battle-sounds.json'), W = { ...require('./data/classic-creature-weapons.json').creatures, ...require('../src/generated/rare-enemies.json').weapons };
const table = (src, name) => JSON.parse(new RegExp('const ' + name + ' ?= ?(\\{.*?\\})[;,](?:$|BATTLE_MUSIC)', 'm').exec(src)[1]);
const battle = table(L.source('src/scripts/script-06.txt'), 'BATTLE_SOUND'), place = table(L.source('src/scripts/script-03.txt'), 'PLACE');
const EV = ['swing', 'swingCrit', 'flesh', 'chain', 'plate', 'fleshCrit', 'chainCrit', 'plateCrit', 'blockMetal', 'parryMetal', 'parryWood'];
for (const [kind, w] of Object.entries(D.weapons)) for (const e of EV) { assert.deepEqual(battle.weapons[kind][e], w[e], kind + ' ' + e); assert.ok(w[e].length, kind + ' ' + e); w[e].forEach(f => assert.match(battle.files[f], /^data:audio\/ogg;base64,T2dnU/)); }
for (const s of [D.shots.bow.load, D.shots.bow.fire, D.shots.bow.impact, D.shots.gun.load, D.shots.gun.fire, ...Object.values(D.shots.wand)]) s.forEach(f => assert.ok(battle.files[f], f));
for (const [z, d] of Object.entries(D.zones).filter(([z]) => z !== 'spirit')) { assert.ok(place.files[place.zones[z].day] && place.files[place.zones[z].night], z); assert.equal(place.zones[z].day, d.day[0]); assert.equal(place.zones[z].night, d.night[0]); }
// Every place of the game sounds (owner 2026-12-24): a new zone or dungeon without its row of AREA (scripts/build_classic_battle_sounds.py) fails here.
const fs = require('node:fs'), path = require('node:path'), audio = L.source('src/scripts/script-03.txt'), html = L.source('src/template.html');
const literal = name => new Function('return ' + new RegExp('const ' + name + '=(\\{.*?\\});', 'm').exec(audio)[1])(), own = literal('OWN_MUSIC'), names = literal('zoneNames');
const tag = i => { const m = new RegExp('id="az-a' + i + '"[^>]*src="data:audio/mpeg;base64,__AZEROT_HTML_ASSET_(\\w{64})__"').exec(html); return !!m && fs.statSync(path.join(__dirname, '../src/html-assets', m[1] + '.b64')).size > 1e5; };
const B = L(), places = [...require('../src/generated/quest-data.json').zones.map(z => z.key), ...Object.keys(B.DUNGEONS), 'stormwind'];
// The spirit runs to its body to the music of the client's records 3820 and 3821 (ZoneMusic 36, one track by day and by night); the ambience stays the zone's.
assert.deepEqual(place.zones.spirit, { music: 'GhostMusic' }); assert.deepEqual(place.music.GhostMusic, { day: [53519], night: [53519] }); assert.match(place.files[53519], /^data:audio\/mpeg;base64,/);
for (const z of places) {
  const row = place.zones[z]; assert.ok(row, z + ': no ambience and music. Add it to AREA of scripts/build_classic_battle_sounds.py and run it (docs/PLAN.md, rule 12)'); assert.ok(names[z], z + ': no name in zoneNames of script-03');
  for (const t of ['day', 'night']) {
    assert.match(place.files[row[t]] || '', /^data:audio\/ogg;base64,T2dnU/, z + ': no ambience, ' + t);
    if (own[row.music]) { assert.ok(own[row.music][t].length && own[row.music][t].every(tag), z + ': no music, ' + t); continue; }
    const m = (place.music[row.music] || {})[t] || []; assert.ok(m.length, z + ': no music, ' + t); m.forEach(f => assert.match(place.files[f] || '', /^data:audio\/mpeg;base64,/, z + ' ' + f));
  }
}
// No pause between tracks (owner 2026-12-29): every track has its audible start and end (scripts/build_track_edges.py), long enough for the crossing.
for (const k of [...Object.keys(place.files), ...Object.values(own).flatMap(m => [...m.day, ...m.night]).map(i => 'az-a' + i), 'az-a0']) { const e = place.edges[k]; assert.ok(e && e[0] >= 0 && e[1] - e[0] > 20, k + ': run python3 scripts/build_track_edges.py'); }
const foes = B.enemySkills.DATA.enemies, KIND = new Set([...Object.keys(D.weapons), 'shield', 'bow', 'gun', 'crossbow', 'thrown', 'wand']); let armed = 0;
for (const [k, v] of Object.entries(W)) { assert.ok(B.ENEMIES[k], k); const { steps, ...hands } = v; [hands, ...Object.values(steps || {})].forEach(h => Object.values(h).forEach(x => assert.ok(KIND.has(x), k + ' ' + x))); if (v.main && foes[k]) { assert.ok(foes[k].weapon, k + ' holds a ' + v.main + ', the engine thinks it is unarmed'); armed++; } }
// and back: whoever the engine arms has a weapon to hear (Cookie, Sneed and five more were lost once)
for (const [k, f] of Object.entries(foes)) if (f.weapon) assert.ok((W[k] || {}).main, k + ' is armed in the engine, its weapon is not in classic-creature-weapons.json');
for (const [mood, m] of Object.entries(D.music)) assert.deepEqual([...(own[mood] ? m.all : m.files)].sort(), [...m.all].sort(), mood + ': every Classic track (owner 2026-12-24)');
// Mr. Smite: the scimitar, two axes, the hammer — the steps of the table are the steps the engine goes through, two weapons exactly when it fights with two
const swaps = foes.smite.skills.filter(s => s.event === 'swap'); assert.equal(W.smite.main, 'sword'); assert.equal(Object.keys(W.smite.steps).join(), swaps.map(s => s.step).join());
swaps.forEach(s => assert.equal(!!W.smite.steps[s.step].off, !!s.offhand, 'Smite, step ' + s.step));
const arms = new Function('BATTLE_SOUND', 'return ' + /function foeArms\(u\) \{.*\}$/m.exec(L.source('src/scripts/script-06.txt'))[0])(battle);
assert.deepEqual([null, 1, 2].map(step => arms({ key: 'smite', foe: { step } }).main), ['sword', 'axe', 'mace2h']); assert.equal(arms({ key: 'cookie', foe: {} }).main, 'mace');
// Voices of the fighters (owner 2027-01-01): every enemy, every race and sex of a hero, every form and pet has its record of the client; whoever is silent there is named here,
// so a new enemy without a voice fails (run scripts/build_classic_battle_sounds.py).
const voiced = Object.fromEntries(Object.entries(battle.who).map(([k, v]) => [k, battle.voices[v]])), VOICE = ['aggro', 'attack', 'attackCrit', 'hurt', 'hurtCrit', 'death'];
const lack = (k, e) => assert.ok((voiced[k] || {})[e], k + ': no ' + e);
const MUTE = { 'creature:gnMine': VOICE, 'creature:rare_siegegolem': VOICE, 'pet:imp': VOICE, 'creature:dun_dupebug': ['attack', 'hurt'], 'creature:gnBomb': ['attack', 'hurt'] }; // the client has nothing for them
const fighters = [...Object.keys(B.ENEMIES).filter(k => !/^dummy_|^trainingDummy$/.test(k)).map(k => 'creature:' + k), ...[...Object.keys(B.RACES), 'orc'].flatMap(r => ['male', 'female'].map(s => 'hero:' + r + '-' + s)), 'form:bear', 'form:cat', 'form:moonkin', ...Object.keys(B.PETS).map(k => 'pet:' + k)];
for (const k of fighters) for (const e of ['attack', 'hurt', 'death']) { if ((MUTE[k] || []).includes(e)) assert.ok(voiced[k] && !voiced[k][e], k + ': ' + e + ' is there now'); else lack(k, e); }
for (const [v, row] of Object.entries(battle.voices)) { assert.deepEqual(row, D.voices[v]); for (const [e, l] of Object.entries(row)) { assert.ok(VOICE.includes(e) && l.length, v + ' ' + e); l.forEach(f => assert.match(battle.files[f], /^data:audio\/ogg;base64,T2dnU/, v + ' ' + e)); } }
const voices = new Set(Object.values(D.voices).flatMap(v => Object.values(v).flat()).map(String)), folder = fs.readdirSync(path.join(__dirname, '../src/assets/audio/voices')).map(f => f.replace('.ogg', ''));
assert.deepEqual(folder.sort(), Object.keys(D.files).filter(f => D.files[f][0] === 'voices').sort(), 'files on disk are exactly the used ones'); folder.forEach(f => assert.ok(voices.has(f), f));
// «Not enough mana» in Russian and in English for every race and sex of a hero, three records each (owner 2027-01-01); the files on disk are exactly these.
const spoken = [...Object.keys(B.RACES), 'orc'].flatMap(r => ['male', 'female'].map(s => r + '-' + s)); assert.deepEqual(Object.keys(D.speech).sort(), [...new Set(spoken)].sort()); assert.deepEqual(battle.speech, D.speech);
for (const [k, v] of Object.entries(D.speech)) for (const lang of ['ru', 'en']) { assert.equal(v[lang].length, 3, k + ' ' + lang); v[lang].forEach(f => { assert.ok(f.startsWith(lang), f); assert.match(battle.files[f] || '', /^data:audio\/ogg;base64,T2dnU/, f); }); }
assert.deepEqual(fs.readdirSync(path.join(__dirname, '../src/assets/audio/speech')).map(f => f.replace('.ogg', '')).sort(), Object.values(D.speech).flatMap(v => [...v.ru, ...v.en]).sort());
console.log('Battle voices: ' + fighters.length + ' fighters, ' + Object.keys(D.voices).length + ' voices, ' + folder.length + ' files; silent in Classic: ' + Object.keys(MUTE).join(', ') + '.');
console.log('Battle sound tables: ' + Object.keys(battle.weapons).length + ' weapon kinds, ' + places.length + ' places of the game sound by day and by night, ' + armed + ' armed enemies agree with the engine.');
