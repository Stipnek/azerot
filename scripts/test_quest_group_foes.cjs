'use strict';
// Who stands at the start of a group quest fight (src/core/quest-foes.js, script-06/030 prepareQuestEnemies; owner 2026-12-26: «можно сделать 3 на 5, если легко»):
// the goals that are still needed and their neighbours, never more than five; the same enemies again up to the number of the list («просто добавь таких же врагов»).
const assert = require('node:assert/strict'), vm = require('node:vm');
const load = require('./lib_engine_load.cjs'), B = load(), G = require('./fixtures/quest-graph.json');
const DATA = require('../src/generated/quest-data.json').quests;
let n = 0; const ok = (name, f) => { f(); n++; console.log('ok', name); };
const first = kinds => kinds[0], group = (enc, list, goals, left) => [...B.questFoes.group(enc, list, goals, left, first)];

ok('an elite quest: as many goal enemies as the list holds, the rest of the list stands by in every fight', () => {
  const boss = { elite: true }, list = ['boss', 'guard', 'guard', 'mage'];
  assert.deepEqual(group(boss, list, [['boss']], [1]), list);
  assert.deepEqual(group(boss, ['ogre', 'ogre', 'brute'], [['ogre']], [9]), ['ogre', 'ogre', 'brute']);
  assert.deepEqual(group(boss, ['ogre', 'ogre', 'brute'], [['ogre']], [1]), ['ogre', 'ogre', 'brute'], 'one is needed, the same enemies stand there');
  assert.deepEqual(group(boss, ['a', 'b', 'x'], [['a'], ['b']], [5, 5]), ['a', 'a', 'x'], 'the goals in their order');
  assert.deepEqual(group(boss, ['a', 'b', 'x'], [['a'], ['b']], [0, 5]), ['b', 'b', 'x']);
  assert.deepEqual(group(boss, ['x', 'a2'], [['a', 'a2']], [3]), ['a', 'x'], 'every kind that carries the thing is a goal');
  assert.deepEqual(group(boss, ['a'], [['a']], [0]), [], 'nothing is needed: the neighbours alone are no fight');
});
ok('an ordinary quest: goal enemies up to five together with the neighbours', () => {
  assert.deepEqual(group({}, ['a'], [['a']], [9]), Array(5).fill('a'));
  assert.deepEqual(group({}, ['boss', 'x', 'x', 'y', 'y'], [['boss']], [1]), ['boss', 'x', 'x', 'y', 'y']);
  assert.deepEqual(group({}, ['a', 'x', 'x'], [['a']], [9]), ['a', 'a', 'a', 'x', 'x']);
  assert.deepEqual(group({}, ['a', 'a', 'a', 'a', 'a'], [['a']], [1]), Array(5).fill('a'), 'one is needed, five stand there');
  assert.deepEqual(group({}, ['boss', 'x'], [['boss']], [1]), ['boss', 'x'], 'a named enemy has no twin');
});

/* the game itself: prepareQuestEnemies from the source */
const src = load.source('src/scripts/script-06.txt'), at = src.indexOf('  function questGoalFoes(g)'), end = src.indexOf('  function recordQuestVictory(', at); assert.ok(at > 0 && end > at);
const c = vm.createContext({ B, S: { hero: { qprog: {} } }, Math: Object.assign(Object.create(Math), { random: () => 0 }), console });
vm.runInContext(src.slice(at, end) + src.match(/ {2}function questSoloEnc\(.*\n/)[0] + src.match(/ {2}function questGroupEnc\(.*\n/)[0], c);
const start = (k, prog) => { c.q = Object.assign({ k }, DATA[k].quest); c.S.hero.qprog = prog ? { [k]: prog } : {}; vm.runInContext('prepareQuestEnemies(q)', c); return [...B.ENCOUNTERS[k].enemies]; };
const groups = G.quests.map(q => q.k).filter(k => { const e = B.ENCOUNTERS[k]; return e && e.size > 1 && e.type === 'group' && !e.enemies.some(x => B.enemyKind.isDummy(B.ENEMIES[x])); });
const lists = Object.fromEntries(groups.map(k => [k, [...B.ENCOUNTERS[k].enemies]]));

ok('no fight of a group quest starts with more than five, and the list of the zone file survives the fights', () => {
  for (const k of groups) { const goals = (DATA[k].quest.goals || []);
    for (let i = 0; i < 3; i++) { const foes = start(k); assert.ok(foes.length >= 1 && foes.length <= 5, k + ': ' + foes);
      if (goals.length) for (const x of B.questFoes.neighbours(lists[k], goals.map(g => [g.enemy, ...(g.also || [])]))) assert.ok(foes.includes(x), k + ': ' + x + ' stands in every fight'); }
    if (goals.length) assert.deepEqual([...B.ENCOUNTERS[k].list], lists[k], k); }
});
ok('what is done is not fought again', () => {
  const k = 'wt_ironwar', goals = DATA[k].quest.goals, foes = start(k, goals.map((g, i) => i ? 0 : g.count));
  assert.ok(!foes.includes(goals[0].enemy), 'the dwarves are done: ' + foes);
});
ok('group quests of 2026-12-26: five ordinary enemies or three elite ones; the named enemy is one', () => {
  const five = ['goldtooth', 'hogger', 'rr_fangore', 'rr_morganth', 'rr_howler', 'wf_coast2', 'cl_stars3', 'wt_nekrosh', 'st_kurzenhead'], three = ['rr_shadow', 'wf_silk', 'lm_choksul', 'lm_mercs', 'wt_grim', 'wt_ironwar', 'al_warmongers', 'ar_badges', 'ar_marez', 'ar_agate', 'ar_keystone', 'st_panther4', 'st_raptor4', 'st_king', 'st_mind', 'st_foot'];
  for (const [ks, size] of [[five, 5], [three, 3]]) for (const k of ks) assert.equal(start(k).length, size, k + ': ' + start(k));
  for (const k of ['hogger', 'goldtooth', 'rr_fangore', 'rr_morganth', 'rr_howler', 'wf_coast2', 'lm_choksul', 'wt_nekrosh', 'ar_marez', 'st_panther4', 'st_raptor4', 'st_king', 'st_mind', 'st_kurzenhead']) assert.equal(lists[k].filter(x => x === lists[k][0]).length, 1, k);
});
console.log(n + ' passed');
