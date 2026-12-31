'use strict';
// Swamp of Sorrows and Deadwind Pass (owner 2026-12-31: the swamp first; the pass between it and Duskwood with its explored map).
// Checks: the only way for the Alliance is Duskwood - the pass - the swamp; nobody waits by the road of the pass; the Earthgrab Totem of the Lost One Seer
// (a guardian with TotemAI) stands as a totem with the health of its creature and roots everybody around; who the road ambushes of the swamp are.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const B = require('./lib_engine_load.cjs')(), ROOT = path.join(__dirname, '..');
const json = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')), plain = x => JSON.parse(JSON.stringify(x));
const swamp = json('src/quests/zones/swamp-of-sorrows.json'), pass = json('src/quests/zones/deadwind-pass.json'), WORLD = json('src/generated/quest-data.json');

// The way
const links = json('src/quests/zone-links.json').links.map(l => (l.places || []).join('|'));
for (const pair of ['dw_deadwind|dp_duskwood', 'dp_swamp|sw_pass']) assert.ok(links.includes(pair), 'link ' + pair);
assert.equal(links.filter(l => /(^|\|)(sw|dp)_/.test(l)).length, 2, 'no other way into the two zones');
assert.equal(pass.game.length, 0, 'Classic has no quest there');

// Every quest that asks for another one finds it in the game
for (const q of swamp.game) for (const n of q.need) assert.ok(WORLD.quests[n], q.k + ' needs ' + n);

// Ambushes: the functions of the game over the game data
const src = fs.readFileSync(path.join(ROOT, 'src/scripts/script-06/300-ambush-quest-state-xp.js'), 'utf8');
const a = src.indexOf('  const AMBUSH_ZONE_POOL'), z = src.indexOf('\n  }\n', src.indexOf('  function ambushZonePool(hz) {')) + 4;
assert.ok(a >= 0 && z > a);
const QUESTS = Object.entries(WORLD.quests).filter(([k]) => B.ENCOUNTERS[k]).map(([k, q]) => Object.assign({ k }, q.quest));
const ctx = vm.createContext({ B, QUESTS, PLACES: WORLD.places }); vm.runInContext(src.slice(a, z), ctx);
assert.equal(vm.runInContext("ambushNobody('deadwind')", ctx), true, 'the pass: nobody');
for (const h of ['swampofsorrows', 'badlands', 'elwynn', 'duskwood']) assert.equal(vm.runInContext(`ambushNobody('${h}')`, ctx), false, h);
const pool = plain(vm.runInContext("ambushZonePool('swampofsorrows')", ctx)).sort();
assert.deepEqual(pool, ['sw_jaguar', 'sw_spinner', 'sw_youngcroc'], 'the beasts of the swamp, not Noboru');
assert.match(fs.readFileSync(path.join(ROOT, 'src/scripts/script-06/280-zones-travel.js'), 'utf8'), /function roadAmbush\(\) \{ return ambushNobody\(heroZone\(\)\) \? 0/);

// The totem
const DATA = B.enemySkills.DATA, seer = DATA.enemies.sw_seer.skills.map(s => s.spell);
assert.deepEqual(plain(seer), [8376, 4971]);
assert.deepEqual(plain(DATA.spells[8376].effects), [{ type: 'totem', spell: 8377, every: 5, secs: 30, hp: 22 }], '2215 health of level 50 x 0.01');
assert.deepEqual([DATA.spells[8376].lands, DATA.spells[8377].lands, plain(DATA.spells[8377].effects)], ['self', 'area', [{ type: 'root', secs: 4 }]]);
B.ENCOUNTERS.__swamp = { name: 'swamp', place: 'swamp', type: 'solo', size: 1, level: 37, enemies: ['sw_seer'] };
const st = B.createBattle({ encounter: '__swamp', level: 37, seed: 7, party: [{ cls: 'warrior', spec: 'arms', level: 37, main: true, race: 'human' }] }), e = st.enemies[0];
B.enemySkills.apply(st, e, DATA.spells[8376], e, 8376);
const totem = st.enemies.find(u => u.totem); assert.ok(totem && totem.hp === 22, 'a target of 22 health');
// The hero breaks a totem before its first pulse; here every one holds (the seer sets it anew).
let rooted = 0; for (let i = 0; i < 2000 && !st.over; i++) { for (const u of st.enemies) if (u.totem && u.hp > 0) u.hp = u.maxHp = 1e6; B.step(st); rooted += st.heroes[0].effects.some(x => x.kind === 'root'); }
assert.ok(st.over, 'the battle ends'); assert.ok(rooted > 0, 'the totem roots the hero');
// Every sound at once (owner 2026-12-31): the place, its music, the skills of ordinary and rare enemies; the three left out are silent in the client itself
const places = json('scripts/data/classic-battle-sounds.json'), spells = json('scripts/data/classic-spell-sounds.json').creatures, rare = json('src/generated/rare-enemies.json');
for (const h of ['swampofsorrows', 'deadwind']) assert.ok(places.zones[h].day.length && places.zones[h].night.length && places.music[places.zones[h].music].all.length, h);
const rares = Object.keys(rare.rares).filter(k => rare.rares[k].zone === 'swampofsorrows'); assert.equal(rares.length, 7);
const used = [...Object.keys(DATA.enemies).filter(k => k.startsWith('sw_')).map(k => DATA.enemies[k]), ...rares.map(k => rare.skills.enemies[k])].flatMap(x => x.skills.map(s => s.spell));
assert.deepEqual([...new Set(used)].filter(id => !spells[id]).sort((x, y) => x - y), [3391, 3616, 6660], 'Thrash, Poison Proc, Shoot');
console.log(`Swamp of Sorrows: ${swamp.game.length} quests, the way through the pass, nobody by its road, the Earthgrab Totem; rooted steps ${rooted}.`);
