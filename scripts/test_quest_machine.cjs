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
const B = load();
assert.deepEqual(JSON.parse(JSON.stringify(B.CLASSIC_QUEST_XP)), xp, 'engine Classic XP is the generated table');
for (const [k, v] of Object.entries(xp)) if (B.ENCOUNTERS[k]) assert.equal(B.ENCOUNTERS[k].classicXp, v, 'encounter ' + k + ' carries its Classic XP');
assert.equal(data.killCap, 10, 'owner rule В62: at most 10 per kill goal');
// Revision fixes now live in the zone files (Б1, Б2, Б4, Б6).
const q = data.quests;
for (const k of ['wf_pie', 'wf_heirloom', 'wf_militia1', 'wf_stew2']) { assert.ok(!q[k].need.includes('hogger'), k + ' not behind Hogger'); assert.equal(q[k].minLevel, 9); }
assert.deepEqual(q.db3.need, []); assert.equal(q.db3.minLevel, 14);
assert.deepEqual(q.wolves.need, ['ef_eagan']);
assert.equal(q.rr_morganth.minLevel, 20); assert.equal(q.rr_shadow.minLevel, 18);
// Every restored quest is a pre-V57 record the game can bring back.
const s06 = load.source('src/scripts/script-06.txt');
assert.ok(s06.includes('const QUEST_DATA = {"v":1'), 'script-06 inlines the generated quest data');
for (const [k, v] of Object.entries(q)) if (v.restore) assert.ok(new RegExp("\\bk:\\s*'" + k + "'|\"k\":\"" + k + '"').test(s06), 'restored quest ' + k + ' has an original record in script-06');
console.log('Quest machine: generator checks, generated data in engine and game, revision fixes in zone files:', Object.keys(q).length, 'quests,', Object.keys(xp).length, 'XP values');
