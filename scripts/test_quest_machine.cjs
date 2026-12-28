'use strict';
// Quest machine (owner 2026-12-10, docs/quests/MACHINE.md): zone files -> generated quest data; the engine and the game read only that.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const load = require('./lib_engine_load.cjs');
const ROOT = path.resolve(__dirname, '..');
const run = spawnSync('python3', [path.join(ROOT, 'scripts/build_quest_data.py'), '--check'], { encoding: 'utf8' });
assert.equal(run.status, 0, 'generator checks and up-to-date data: ' + run.stdout + run.stderr);
const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/generated/quest-data.json'), 'utf8'));
const xp = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/generated/quest-xp.json'), 'utf8'));
const fightData = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/generated/quest-fights.json'), 'utf8'));
const B = load();
assert.deepEqual(JSON.parse(JSON.stringify(B.CLASSIC_QUEST_XP)), xp, 'engine Classic XP is the generated table');
for (const [k, v] of Object.entries(xp)) if (B.ENCOUNTERS[k]) assert.equal(B.ENCOUNTERS[k].classicXp, v, 'encounter ' + k + ' carries its Classic XP');
// Owner 2026-12-24 «вернём как в Classic всё»: counts and drop chances of the goals come from the 1.12 database, no cap of 10 (the generator checks every count).
// One item carried by several kinds of enemies: any of them counts, each with its own chance (470).
assert.deepEqual(data.quests.wt_ooze.quest.goals[0].drops, { wt_ooze: 2, wt_ooze_crimson: 10, wt_ooze_monstrous: 5 });
const goalOf = (k, i = 0) => data.quests[k].quest.goals[i];
assert.equal(goalOf('wf_killing').count, 20); assert.equal('drop' in goalOf('wf_killing'), false, 'a kill always counts');
assert.deepEqual([goalOf('hb_proof1').count, { ...goalOf('hb_proof1').drops }], [10, { hb_muckdweller: 20, hb_coastrunner: 20 }], 'Proof of Demise: 10 heads at 20% from either murloc');
for (const [k, v] of Object.entries(data.quests)) for (const g of v.quest.goals || []) if ('drop' in g) assert.ok(g.kind === 'collect' && g.drop > 0 && g.drop < 100, k + ': a drop chance belongs to an item');
// Revision fixes now live in the zone files (Б1, Б2, Б4, Б6).
const q = data.quests;
for (const k of ['wf_pie', 'wf_heirloom', 'wf_militia1', 'wf_stew2']) { assert.ok(!q[k].need.includes('hogger'), k + ' not behind Hogger'); assert.equal(q[k].minLevel, 9); }
// Б2 freed db3 from the removed Stormwind steps; since the import it follows the restored Wiley step (Classic 132 -> 135/141 cut -> 142).
assert.deepEqual(q.db3.need, ['db2']); assert.equal(q.db3.minLevel, 14); assert.deepEqual(q.db2.need, ['db1']);
assert.deepEqual(q.wolves.need, ['ef_eagan']);
assert.equal(q.rr_morganth.minLevel, 20); assert.equal(q.rr_shadow.minLevel, 18);
// ЧИСТКА-1 (2026-12-11): every game quest carries its full record in the zone file; the game builds QUESTS from data.order only.
const s06 = load.source('src/scripts/script-06.txt');
assert.ok(s06.includes('var QUEST_DATA = {"v":1'), 'script-06 inlines the generated quest data');
assert.deepEqual([...data.order].sort(), Object.keys(q).sort(), 'order lists every quest once');
for (const [k, v] of Object.entries(q)) assert.ok(v.quest && v.quest.t && v.quest.d && !('restore' in v), k + ': full quest record, no restore');
assert.ok(s06.includes('const QUESTS = QUEST_DATA.order.map('), 'QUESTS comes from the quest machine');
// New quests carry their record and fight; gather quests their items and nodes; enemy clones name a base the engine has.
// Fights and enemy clones are built by the engine (script-05/245-quest-fights.js): engine-only loads see the game's fights.
for (const [k, v] of Object.entries(fightData.enemies)) assert.ok(B.ENEMIES[v.base] && v.set.name && B.ENEMIES[k] && B.ENEMIES[k].name === v.set.name, 'enemy ' + k + ' clones ' + v.base + ' in the engine');
assert.equal(B.QUEST_FIGHTS_REJECTED.join(), '', 'every new quest fight is built (no engine key taken, every enemy known)');
const known = new Set(Object.keys(B.ENEMIES));
for (const [k, v] of Object.entries(q)) {
  if (v.new) {
    const f = fightData.fights[k];
    assert.ok(v.quest.t && v.quest.d && v.quest.npc && f && f.new && f.enc.name && f.enc.type, k + ': new quest record and fight');
    assert.equal(B.ENCOUNTERS[k].name, f.enc.name, k + ': the engine builds the new fight');
    for (const id of f.enc.enemies.concat((v.quest.goals || []).flatMap(g => [g.enemy, ...(g.also || [])]))) assert.ok(known.has(id), k + ': enemy ' + id + ' exists');
  }
  if (v.gather) {
    /* bl_caps: 12 mushrooms, the database has 8 places (they grow again): when all are used, elwynnGatherNodes offers them anew */
    assert.ok(v.gather.count <= v.gather.originalCount && (v.gather.nodes.length >= v.gather.count || k === 'bl_caps' && v.gather.nodes.length === 8), k + ': gather counts and nodes');
    assert.ok(fs.existsSync(path.join(ROOT, 'src/assets/icons', v.gather.icon + '.jpg')), k + ': gather icon ' + v.gather.icon + ' is vendored');
  }
}
for (const k of ['ef_milly2', 'wf_blanchy']) assert.ok(q[k].gather && q[k].quest.gather, k + ' is a gather quest');
console.log('Quest machine: generator checks, generated data in engine and game, revision fixes in zone files:', Object.keys(q).length, 'quests,', Object.keys(xp).length, 'XP values');
