'use strict';
// Classic spell sounds for PLAN item 7 (scripts/build_classic_spell_sounds.py): every ability has a sound or is listed as silent, every file is there.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const B = require('./lib_engine_load.cjs')();
const D = require('./data/classic-spell-sounds.json'), dir = path.join(__dirname, '../src/assets/audio/spells');
Object.keys(B.SKILLS).forEach(k => assert.ok(D.skills[k] || D.silent.includes(k), k + ': no sound and not listed as silent (run scripts/build_classic_spell_sounds.py)'));
const EV = ['precast', 'cast', 'missile', 'impact', 'aura', 'channel', 'area', 'flap', 'glide', 'paper', 'queue', 'bell', 'reveal0', 'reveal1', 'reveal2', 'reveal3', 'reveal4', 'star', 'coin', 'item', 'play', 'take', 'put'], used = new Set();
// every item used up in a battle (consumable slots, STAT-01 Э9)
Object.values(JSON.parse(require('node:fs').readFileSync(require('node:path').join(__dirname, '../src/generated/quest-data.json'), 'utf8')).items).filter(i => i.consumable && i.consumable.type !== 'buff').forEach(i => assert.ok(D.items[i.id] && Object.keys(D.items[i.id].sounds).length, i.name + ': no sound'));
[...Object.values(D.skills).map(x => x.sounds), ...Object.values(D.items).map(x => x.sounds), ...Object.values(D.creatures), ...Object.values(D.mounts).map(x => x.sounds), ...Object.values(D.moments).map(x => x.sounds), ...Object.values(D.things).map(x => x.sounds), ...Object.values(D.ui).map(play => ({ play })), D.summon, D.mail].forEach(s => Object.entries(s).forEach(([e, v]) => { assert.ok(EV.includes(e), e); assert.ok(v.length); v.forEach(f => used.add(String(f))); }));
// every thing of the game sounds in the hand, taken and put down, and has one set; the windows use only the names of the table, and every name is used (script-06/176)
const held = Object.values(D.things).flatMap(x => { assert.deepEqual(Object.keys(x.sounds), ['take', 'put']); return x.items; }), all = Object.keys(JSON.parse(fs.readFileSync(path.join(__dirname, '../src/generated/quest-data.json'), 'utf8')).items).map(Number);
assert.equal(new Set(held).size, held.length); assert.deepEqual(all.filter(i => !held.includes(i)), [], 'no sound for these items: run scripts/build_classic_spell_sounds.py');
const L = require('./lib_engine_load.cjs'), game = L.source('src/scripts/script-06.txt') + L.source('src/scripts/script-16.txt'); Object.keys(D.ui).forEach(k => assert.ok(game.includes("'" + k + "'"), k + ' is used nowhere'));
[...game.matchAll(/(?:uiSound|windowSound)\(([^()]*)\)/gi)].forEach(m => [...m[1].matchAll(/'(\w+)'/g)].forEach(n => assert.ok(D.ui[n[1]], n[1])));
const disk = fs.readdirSync(dir).map(f => f.replace('.ogg', '')).sort();
assert.deepEqual(disk, [...used].sort(), 'files on disk are exactly the used ones'); assert.deepEqual(Object.keys(D.files).sort(), disk);
disk.forEach(f => { assert.equal(fs.readFileSync(path.join(dir, f + '.ogg')).subarray(0, 4).toString(), 'OggS', f); assert.ok(D.files[f] > 0, f); });
assert.deepEqual(D.skills.holylight.sounds.impact, [569383], 'Holy Light: the file the game already plays');
// the map: the hearthstone sounds from the reading to the arrival; every sound event of the gryphon's flight has files and lies inside its animation
assert.deepEqual(Object.keys(D.items[6948].sounds).sort(), ['cast', 'impact', 'precast']); assert.equal(D.items[6948].spell, 8690);
D.mounts.gryphon.fly.forEach(x => ['flap', 'glide'].forEach(e => (x[e] || []).forEach(ms => { assert.ok(ms < x.ms); assert.ok(D.mounts.gryphon.sounds[e].length, e); })));
// the summon in the tavern: a sound of its own for every moment and rarity, used by nothing else in the game
assert.equal(Object.keys(D.summon).length, 10); const other = JSON.stringify([D.skills, D.items, D.mounts, D.creatures]); Object.values(D.summon).flat().forEach(f => assert.ok(!other.includes(String(f)), f + ': also a spell'));
// a letter taken from the mail: coins and a thing into the bag
assert.deepEqual(D.mail, { coin: [567428], item: [567559] });
// every moment is played somewhere: the Battle Shout and the poison of a rogue were not heard at all (2027-01-02)
Object.keys(D.moments).forEach(k => assert.ok(new RegExp("spellSound\\('(?:moment|outside):" + k).test(game) || game.includes("'moment:" + k + "'"), k + ' is played nowhere'));
// every moment has its loudness: without it the player throws and the sound is never heard (the item of a letter, 2027-01-01)
{ const gain = /const SOUND_GAIN = (\{[\s\S]*?\}), SOUND_MAX/.exec(require('./lib_engine_load.cjs').source('src/scripts/script-06.txt'))[1], G = require('node:vm').runInNewContext('(' + gain + ')');
  const groups = [['skills', x => x.sounds], ['items', x => x.sounds], ['mounts', x => x.sounds], ['creatures', x => x]].flatMap(([g, f]) => Object.values(D[g]).map(x => [g, f(x)])).concat([['summon', D.summon], ['mail', D.mail]]);
  groups.forEach(([k, s]) => Object.keys(s || {}).forEach(e => assert.ok((G[k + ':' + e] || G[e]) > 0, 'no loudness: ' + k + ' ' + e))); }
// Blood Pact and Sacrifice of the demons and the eight ultimates sound by themselves (PLAN Х49; owner 2026-12-31)
assert.deepEqual([D.skills.pbloodpact.spell, D.skills.psacrifice.spell], [6307, 7812]);
const own = k => JSON.stringify(D.skills[k].sounds); [['ultstorm', 'blizzard'], ['ultshade', 'ambush'], ['ultstars', 'starshards'], ['ultgrove', 'entangle'], ['ultinfernal', 'rainfire'], ['ulthunt', 'pgrowl'], ['ultraise', 'layhands']].forEach(([u, k]) => assert.notEqual(own(u), own(k), u + ' sounds like ' + k));
assert.deepEqual(D.skills.ultavatar, { spell: 107574, sounds: { cast: [620872] } }, 'the Avatar of the warrior, the owner 2026-12-31');
console.log('Spell sounds: ' + Object.keys(D.skills).length + ' abilities, ' + D.silent.length + ' silent, ' + Object.keys(D.creatures).length + ' creature spells, ' + disk.length + ' files.');
