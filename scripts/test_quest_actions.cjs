'use strict';
// Quest actions (PLAN.md «Очередь» 2.1): a talk quest done in a game window (tavern, party) is marked by quest.action in its zone
// file and run by QUEST_ACTIONS (260-world-content.js); the «go» (290) and turn-in (310) code has no conditions on quest keys.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const source = require('./lib_engine_load.cjs').source(path.join(root, 'src/scripts/script-06.txt'));
const data = JSON.parse(fs.readFileSync(path.join(root, 'src/generated/quest-data.json'), 'utf8'));

const actions = {};
for (const k of data.order) if (data.quests[k].quest && data.quests[k].quest.action) actions[k] = data.quests[k].quest.action;
assert.deepEqual(actions, { tutorial_hire: 'tavern', tutorial_party: 'party' }, 'quest actions come from the zone files');
function body(name) {
  const i = source.indexOf('  function ' + name + '('), j = source.indexOf('\n  }\n', i);
  assert.ok(i >= 0 && j > i, name);
  return source.slice(i, j);
}
for (const name of ['legacyElwynnGoDo', 'legacyGatherTurnIn']) {
  const code = body(name);
  assert.ok(code.includes('runQuestAction(k, '), name + ' runs quest actions');
  for (const k of Object.keys(actions)) assert.ok(!code.includes("'" + k + "'"), name + ': no condition on the quest key ' + k);
}

const a = source.indexOf('  const QUEST_ACTIONS = {'), b = source.indexOf('\n', source.indexOf('  function runQuestAction(', a));
assert.ok(a >= 0 && b > a, 'QUEST_ACTIONS and runQuestAction in one place');
function run(k, onTurnIn, done) {
  const calls = [];
  const ctx = {
    QUESTS: data.order.map(key => Object.assign({ k: key }, data.quests[key].quest)),
    tavOpen: () => calls.push('tavern'), completeTutorialParty: () => calls.push('complete'),
    showWorld: tab => calls.push('show:' + tab), qDone: () => done
  };
  ctx.qIdx = key => ctx.QUESTS.findIndex(q => q.k === key);
  vm.createContext(ctx);
  vm.runInContext(source.slice(a, b) + '\nthis.result = runQuestAction(' + JSON.stringify(k) + ', ' + onTurnIn + ');', ctx);
  return { result: ctx.result, calls };
}
// Same behaviour as the former key conditions in 290 (go) and 310 (turn-in).
assert.deepEqual(run('tutorial_hire', false, false), { result: true, calls: ['tavern'] });
assert.deepEqual(run('tutorial_hire', true, false), { result: true, calls: ['tavern'] });
assert.deepEqual(run('tutorial_party', false, true), { result: true, calls: ['complete', 'show:party'] });
assert.deepEqual(run('tutorial_party', true, false), { result: true, calls: ['complete', 'show:party'] });
assert.deepEqual(run('tutorial_party', true, true), { result: true, calls: ['complete'] }, 'turn-in: the party window stays closed once done');
assert.deepEqual(run('tutorial_train', false, false), { result: false, calls: [] }, 'a quest without action goes its usual way');
assert.deepEqual(run('no_such_quest', true, false), { result: false, calls: [] });
console.log('quest actions: ' + Object.keys(actions).length + ' quests, data-driven');
