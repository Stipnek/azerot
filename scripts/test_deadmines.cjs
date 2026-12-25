'use strict';
// The Deadmines (owner 2026-12-25, docs/evidence/deadmines-2026-12-25/README.md): four rooms of five elites and six bosses with those who join them in Classic, Classic levels and health (VMaNGOS 1.12), Miner Johnson's 20%, Pirozhok always there,
// the skills of the new enemies, music and portraits. Loot of the bosses and the bag: test_deadmines_loot.cjs; boss skills: test_enemy_skills_classic.cjs.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const L = require('./lib_engine_load.cjs'), B = L(), D = B.DUNGEONS.deadmines, SK = B.enemySkills, SPELLS = SK.DATA.spells, j = x => JSON.parse(JSON.stringify(x));
const all = [...D.rooms, ...D.optional], N = 4000;
const party = () => [['warrior', 'prot'], ['priest', 'holy'], ['mage', 'fire'], ['rogue', 'combat'], ['hunter', 'mm']].map(([cls, spec], i) => ({ cls, spec, level: 19, main: !i, race: 'human' }));
const fight = (room, seed) => B.createBattle({ encounter: room, level: 19, main: 'warrior', seed: seed || 5, party: party() });

// four rooms of five elites; a boss comes with those who join his fight in Classic (creature_groups of VMaNGOS; Rhahk'Zor and VanCleef: who stands beside them); every enemy at its own Classic level and health
assert.deepEqual(j(D.rooms), ['dm_mine', 'dm_rhahk', 'dm_sneed', 'dm_mast', 'dm_gilnid', 'dm_tunnel', 'dm_deck', 'dm_smite', 'dm_green', 'vancleef']);
for (const k of ['dm_mine', 'dm_mast', 'dm_tunnel', 'dm_deck']) { const E = B.ENCOUNTERS[k]; assert.equal(E.enemies.length, 5, k); E.enemies.forEach(e => assert.equal(B.foeKill(E, e).elite, true, k + ' ' + e)); }
assert.deepEqual(j(['dm_rhahk', 'dm_sneed', 'dm_gilnid', 'dm_smite', 'dm_green', 'vancleef'].map(k => B.ENCOUNTERS[k].enemies.slice(1))), [['watchman', 'watchman'], [], ['dmCraftsman'], ['vcBlackguard', 'vcBlackguard'], ['pirate', 'dmSquallshaper'], ['vcBlackguard', 'vcBlackguard']]);
assert.equal(D.minLevel, 10, 'areatrigger_teleport 78'); assert.equal(B.ENCOUNTERS.dm_cookie.enemies.length, 1);
const LEVELS = { dmMiner: [17, 18], dmOverseer: [17, 18], dmEvoker: [17, 18], rhahkzor: [19, 19], watchman: [16, 17], shredder: [20, 20], dmWoodcarver: [18, 19], gilnid: [20, 20], dmCraftsman: [18, 19], dmShipbuilder: [19, 20],
  dmTaskmaster: [18, 19], dmWizard: [18, 19], smite: [20, 20], pirate: [19, 20], pirateCompanion: [1, 60], dmSquallshaper: [19, 20], greenskin: [20, 20], vancleef: [21, 21], vcBlackguard: [19, 20], minerJohnson: [19, 19], cookie: [20, 20] };
const HEALTH = { rhahkzor: 4490, shredder: 3872, gilnid: 2904, smite: 3872, vancleef: 4168, cookie: 2904 }, met = new Set();
for (const room of all) for (const e of fight(room).enemies) {
  met.add(e.key); const [low, high] = LEVELS[e.key]; assert.ok(e.level >= low && e.level <= high, room + ' ' + e.key + ' ' + e.level);
  if (HEALTH[e.key]) assert.equal(e.maxHp, HEALTH[e.key], e.key);
}
met.add('pirateCompanion'); assert.deepEqual([...met].sort(), Object.keys(LEVELS).sort()); // the parrot is there in 70% of the fights
assert.equal(B.foeKill(B.ENCOUNTERS.dm_johnson, 'dmMiner').elite, false, 'the Defias Miner is not elite in Classic');

// Miner Johnson in 20% of the runs, the same answer for the whole run; Pirozhok always
let seen = 0; for (let s = 1; s <= N; s++) { const f = j(B.newRun('deadmines', party(), 'warrior', 19, s * 7919 + 13).found); assert.ok(f.includes('dm_cookie')); seen += f.includes('dm_johnson'); }
assert.ok(Math.abs(seen - N * 0.2) < 5 * Math.sqrt(N * 0.16), 'Johnson in ' + seen + ' of ' + N);

// EventAI 16: Quick Flame Ward goes on a friend without it and stops fire; one roll of the Woodcarver decides the whole script (axe toss, weaker hands, no more Cleave)
const ward = SK.DATA.enemies.dmEvoker.skills.find(k => k.spell === 4979); assert.deepEqual([ward.target, ward.event, j(ward.repeat)], ['friendMissingBuff', 'timer', [25, 63.5]]); assert.deepEqual(j(SPELLS[4979].effects[0].schools), ['fire']);
let warded = 0, toss = 0, seenCarvers = 0;
for (let s = 1; s <= 200; s++) {
  const m = s > 40 ? { over: true, enemies: [] } : fight('dm_mine', s); for (let g = 0; g < 400 && !m.over && !m.enemies.some(e => e.effects.some(x => x.spell === 4979)); g++) B.step(m); warded += m.enemies.some(e => e.effects.some(x => x.spell === 4979));
  const c = fight('dm_mast', s * 7919 + 13); for (let g = 0; g < 400 && !c.over && c.enemies.some(e => e.key === 'dmWoodcarver' && e.foe.turns < 2 && e.hp > 0); g++) B.step(c);
  c.enemies.filter(e => e.key === 'dmWoodcarver' && e.foe.timers.some(x => x.s.spell === 6466 && x.done)).forEach /* the other is held by the party before its first act */(e => { seenCarvers++; toss += e.foe.phase === 1; assert.equal(!!e.foe.noList, e.foe.phase === 1, 'the axe and the list go together'); });
}
assert.ok(warded > 20, 'Quick Flame Ward in ' + warded + ' of 40 fights'); assert.ok(Math.abs(toss / seenCarvers - 0.3) < 0.16, 'axe toss ' + toss + ' of ' + seenCarvers);

// the undead at the entrance (quests 167, 168): Classic levels; the Foreman drains life below 30% health: what he takes heals him (Draw of Thistlenettle)
for (const [quest, key, low, high] of [['wf_memories', 'wf_undeadMiner', 17, 18], ['wf_memories', 'wf_undeadDynamiter', 17, 18], ['wf_brother', 'wf_foreman', 20, 20]]) { const E = B.ENCOUNTERS[quest], e = fight(quest).enemies.find(x => x.key === key); assert.ok(E.elite && e.level >= low && e.level <= high, key + ' ' + e.level); }
const draw = SPELLS[5219].effects.find(x => x.type === 'dot'); assert.deepEqual([draw.leech, draw.period, draw.secs], [true, 2, 8]);
const F = fight('wf_brother'), foreman = F.enemies[0]; foreman.hp = Math.round(foreman.maxHp * 0.25); F.heroes.forEach(h => { h.maxHp = h.hp = 1e6; h.atk = 1; });
let healed = 0; for (let g = 0; g < 300 && !F.over && !healed; g++) { healed = B.step(F).filter(x => x.t === 'heal' && x.tgt === foreman.id && x.src === foreman.id).length; } assert.ok(healed, 'the Foreman is healed by his drain');

// faces from the models with their sharp copies; music of the client's building: four bosses have their own, the mast room is Sneed's
const script = L.source('src/scripts/script-06.txt'), has = f => fs.statSync(path.join(__dirname, '..', 'src/assets/icons', f)).size;
for (const k of Object.keys(LEVELS)) { if (k === 'pirateCompanion') continue; const icon = new RegExp('\\b' + k + ": '(creature_\\d+)'").exec(script); assert.ok(icon, k + ' has its own face'); assert.ok(has(icon[1] + '.jpg') && has('sharp/' + icon[1] + '.webp')); }
const art = JSON.parse(/const ROOM_ART = (\{.*?\});/.exec(script)[1]); all.forEach(k => assert.ok(/^data:image\/webp/.test(art[k].phone) && /^data:image\/webp/.test(art[k].pc), k + ' has a phone and a PC picture'));
const zones = require('./data/classic-battle-sounds.json').zones; assert.deepEqual(all.filter(k => zones[k]), ['dm_rhahk', 'dm_sneed', 'dm_mast', 'dm_gilnid', 'vancleef']);
assert.equal(new Set(['deadmines', 'dm_rhahk', 'dm_sneed', 'dm_gilnid', 'vancleef'].map(k => zones[k].music)).size, 5, 'each has its own mood');
console.log('The Deadmines: ' + met.size + ' enemies at Classic levels, Johnson in ' + (seen / N * 100).toFixed(1) + '% of runs, ward ' + warded + '/40, axe toss ' + toss + '/' + seenCarvers + ', faces and music.');
