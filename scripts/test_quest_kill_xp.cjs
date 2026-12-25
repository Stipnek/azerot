'use strict';
// Owner 2026-12-10: every enemy killed in a quest fight gives Classic mob XP, also enemies pulled beyond the quest goals («гриндить пуллом»).
const assert = require('node:assert/strict');
const vm = require('node:vm');
const load = require('./lib_engine_load.cjs');
const B = load(), source = load.source('src/scripts/script-06.txt');
function fn(name) {
  const start = source.indexOf('  function ' + name + '(');
  assert.ok(start >= 0, 'function ' + name);
  let depth = 0;
  for (let i = source.indexOf('{', start); i < source.length; i++) { if (source[i] === '{') depth++; if (source[i] === '}' && --depth === 0) return source.slice(start, i + 1); }
  throw new Error('Unclosed ' + name);
}
const names = ['isDungeon', 'questGoalFoes', 'questGoalCarries', 'questGoalDrop', 'questGoalFoe', 'questGoalHits', 'questFoesLeft', 'questProgress', 'questKillsDone', 'questGoalsDone', 'questAllKills', 'questKillRec', 'questKillEnc', 'questSyncKills', 'questFinishKills', 'recordQuestVictory'];
function ctx(quest) {
  const given = [];
  const c = vm.createContext({ B, S: { hero: { qprog: {} } }, QUESTS: [quest], qIdx: () => 0, given, GATHER: {}, elwynnGatherHave: () => 0,
    giveXp: e => { given.push(B.xpFor(10, e)); return { main: 0 }; }, syncLevel: () => {}, save: () => true });
  vm.runInContext(names.map(fn).join('\n'), c);
  return c;
}
const quest = { k: 'wf_pie', goals: [{ enemy: 'youngGoretusk', count: 2, label: 'x', kind: 'kill' }] };
const lvl = B.ENCOUNTERS.wf_pie.level, one = Math.round(B.mobXp(10, lvl, false) * B.XP_GAIN);
{ // escort waves and guards (an exact list) fight at their own Classic levels, a random road ambush at the hero's level
  const e = own => ({ room: true, type: 'solo', size: 1, level: 50, ownLevels: own, enemies: ['ar_raider', 'ar_sorceress'] });
  assert.deepEqual(e(true).enemies.map(k => B.foeLevel(e(true), k)), [39, 40]);
  assert.deepEqual(e(false).enemies.map(k => B.foeLevel(e(false), k)), [50, 50]);
}
{ // a fight and a pick-up in one quest (204, 604): the quest is done only when both are
  const c = ctx(quest), dead = () => ({ questK: 'wf_pie', enemies: [{ key: 'youngGoretusk', hp: 0 }, { key: 'youngGoretusk', hp: 0 }] });
  Object.assign(c, { GATHER: { wf_pie: { count: 1 } }, state: dead() });
  assert.equal(vm.runInContext('questFinishKills(state)', c), false, 'the item is still missing');
  assert.equal(vm.runInContext('questKillsDone(QUESTS[0])', c), true, 'the fights are over');
  c.elwynnGatherHave = () => 1;
  assert.equal(vm.runInContext('questGoalsDone(QUESTS[0])', c), true);
}
{ // pull path (questK): 2 goal kills + 1 pulled extra, all give XP; goal progress stops at the count
  const c = ctx(quest);
  const state = { questK: 'wf_pie', enemies: [{ key: 'youngGoretusk', hp: 0 }, { key: 'youngGoretusk', hp: 0 }, { key: 'youngGoretusk', hp: 0, pulled: true }, { key: 'youngGoretusk', hp: 5 }, { key: 'dummy_src', hp: 0, ghost: true }] };
  assert.equal(vm.runInContext('questFinishKills(state)', Object.assign(c, { state })), true);
  assert.deepEqual([...c.given], [3 * one], 'three kills, the ghost and the living enemy give nothing');
  assert.deepEqual([...c.S.hero.qprog.wf_pie], [2]);
  vm.runInContext('questFinishKills(state)', c); assert.equal(c.given.length, 1, 'counted once');
}
{ // an item drops with its Classic chance: a kill without it gives experience but no progress; two items of one enemy roll apart
  const two = { k: 'wf_pie', goals: [{ enemy: 'youngGoretusk', count: 5, label: 'a', kind: 'collect', drop: 40 }, { enemy: 'youngGoretusk', count: 6, label: 'b', kind: 'collect', drop: 80 }] };
  const c = ctx(two), rolls = [0.39, 0.5, 0.41, 0.81]; c.Math = Object.assign(Object.create(Math), { random: () => rolls.shift() });
  c.state = { questK: 'wf_pie', enemies: [{ key: 'youngGoretusk', hp: 0 }, { key: 'youngGoretusk', hp: 0 }] };
  assert.equal(vm.runInContext('questFinishKills(state)', c), false);
  assert.deepEqual([...c.S.hero.qprog.wf_pie].map(x => x || 0), [1, 1]); assert.deepEqual([...c.given], [2 * one]);
  assert.equal(vm.runInContext('questFoesLeft(QUESTS[0].goals[0],1)', c), 10, 'four more at 40%: ten enemies on average');
  assert.equal(vm.runInContext('questFoesLeft({enemy:"youngGoretusk",count:3},1)', c), 2);
}
{ // one item, several kinds of enemies (470): any kind counts with its own chance
  const c = ctx({ k: 'wf_pie', goals: [{ enemy: 'youngGoretusk', also: ['fleshripper'], count: 1, label: 'a', kind: 'collect', drops: { youngGoretusk: 2, fleshripper: 10 } }] });
  c.Math = Object.assign(Object.create(Math), { random: () => 0.05 });
  const hits = key => [...vm.runInContext('questGoalHits(QUESTS[0],[],"' + key + '")', c)];
  assert.deepEqual([hits('youngGoretusk'), hits('fleshripper'), hits('murloc')], [[], [0], []]);
  assert.equal(vm.runInContext('questFoesLeft(QUESTS[0].goals[0],0)', c), 17, 'the average chance of 6%');
}
{ // the item is also carried inside a dungeon (214): those enemies count, but never join the fight outside
  const c = ctx({ k: 'wf_silk', goals: [{ enemy: 'defiasHenchman', inside: ['dmOverseer'], count: 10, label: 'a', kind: 'collect', drops: { defiasHenchman: 80, dmOverseer: 80 } }] });
  c.Math = Object.assign(Object.create(Math), { random: () => 0.79 });
  assert.deepEqual([...vm.runInContext('questGoalHits(QUESTS[0],[],"dmOverseer")', c)], [0]); assert.deepEqual([...vm.runInContext('questGoalFoes(QUESTS[0].goals[0])', c)], ['defiasHenchman']);
  c.Math = Object.assign(Object.create(Math), { random: () => 0.81 }); assert.deepEqual([...vm.runInContext('questGoalHits(QUESTS[0],[],"dmOverseer")', c)], []);
}
{ // quest already complete: extra pulled kills still give XP
  const c = ctx(quest); c.S.hero.qprog.wf_pie = [2];
  c.state = { questK: 'wf_pie', enemies: [{ key: 'youngGoretusk', hp: 0 }] };
  vm.runInContext('questFinishKills(state)', c);
  assert.deepEqual([...c.given], [one]);
}
{ // victory path without questK, quest without goals: every kill gives XP
  const c = ctx({ k: 'wf_pie' });
  c.state = { enemies: [{ key: 'youngGoretusk', hp: 0 }, { key: 'youngGoretusk', hp: 0 }] };
  assert.equal(vm.runInContext("recordQuestVictory('wf_pie', state)", c), true);
  assert.deepEqual([...c.given], [2 * one]);
}
{ // the Deadmines quest (its last room won): the rooms have already paid for the kills; there is no fight 'dungeon:deadmines' in the engine, and a second count gave NaN to the whole party
  assert.equal(B.ENCOUNTERS['dungeon:deadmines'], undefined);
  const c = ctx({ k: 'dungeon:deadmines' });
  c.state = { enemies: [{ key: 'vancleef', hp: 0 }] };
  assert.equal(vm.runInContext("recordQuestVictory('dungeon:deadmines', state)", c), true, 'the quest is done');
  assert.deepEqual([...c.given], [], 'no second experience');
}
console.log('Quest-fight kills give Classic mob XP, pulled extras included, once per fight');
