'use strict';
// XP curve: Classic 1.12 table to 60, Classic quest and mob XP (owner 2026-12-10), legacy save conversion.
const assert = require('node:assert/strict');
const vm = require('node:vm');
const load = require('./lib_engine_load.cjs');
const B = load(), source = load.source('src/scripts/script-06.txt');
assert.equal(B.XP_CURVE.version, 2);
assert.equal(B.xpNeed(1), 400, 'level 1 -> 2 needs 400 XP like Classic');
assert.equal(B.xpNeed(10), 7600);
for (let l = 1; l < B.XPC.cap - 1; l++) assert.ok(B.xpNeed(l + 1) > B.xpNeed(l), 'need grows at ' + l);
assert.equal(B.levelOf(B.xpAt(2) - 1), 1); assert.equal(B.levelOf(B.xpAt(2)), 2); assert.equal(B.levelOf(1e12), B.XPC.cap);
// Classic XP (owner 2026-12-10): table to 60, quest XP from Classic cards, over-level reduction, Classic mob XP, no group/elite multipliers.
assert.equal(B.XPC.cap, 60); assert.equal(B.xpNeed(30), 47400); assert.equal(B.xpNeed(59), 209800); assert.equal(B.xpAt(60), 4084700, 'Classic 1->60 total');
assert.equal(B.XP_GAIN, 1, 'owner 2026-12-24: experience is 100% of Classic');
const gain = x => Math.round(x * B.XP_GAIN);
const solo = l => B.xpFor(l, { level: l, type: 'solo', size: 1 });
assert.equal(solo(1), gain(100)); assert.equal(solo(10), gain(840)); assert.equal(solo(20), gain(1550));
assert.equal(B.xpFor(5, { level: 5, type: 'group', size: 3 }), solo(5), 'group quests: no x2');
assert.equal(B.xpFor(5, { level: 5, type: 'group', size: 3, elite: true, xpMult: 1.7 }), solo(5), 'elite and xpMult do not change quest XP');
assert.equal(B.xpFor(1, B.ENCOUNTERS.wolves), gain(170), 'Classic card: Wolves Across the Border');
assert.equal(B.xpFor(7, B.ENCOUNTERS.hogger), gain(880), 'quest_template 1.12: Hogger');
const q10 = { level: 10, type: 'solo', size: 1, classicXp: 1000 };
assert.deepEqual([15, 16, 17, 18, 19, 20, 25].map(l => B.xpFor(l, q10)), [1000, 800, 600, 400, 200, 100, 100].map(gain), 'over-level reduction like Classic');
assert.equal(B.mobXp(10, 10, false), 95); assert.equal(B.mobXp(10, 10, true), 190); assert.equal(B.mobXp(10, 12, false), 105);
assert.equal(B.mobXp(10, 3, false), 0, 'gray mob'); assert.equal(B.mobXp(20, 18, false), Math.round(145 * (1 - 2 / 11)));
assert.equal(B.xpFor(10, Object.assign({}, B.ENCOUNTERS.wf_pie, { kills: [{ elite: false }, { elite: true }] })), gain(B.mobXp(10, 12, false)) + gain(B.mobXp(10, 12, true)), 'quest-fight kills give mob XP');
assert.equal(B.xpFor(19, B.ENCOUNTERS.dm_rhahk), gain(B.mobXp(19, 19, true)) + 2 * gain(B.mobXp(19, B.foeLevel(B.ENCOUNTERS.dm_rhahk, 'watchman'), true)), 'Deadmines room: elite mob XP, every enemy at its own Classic level');
assert.equal(B.xpFor(18, B.ENCOUNTERS.dm_mine), B.ENCOUNTERS.dm_mine.enemies.reduce((a, k) => a + gain(B.mobXp(18, B.foeLevel(B.ENCOUNTERS.dm_mine, k), true)), 0), 'five elites');
assert.equal(B.xpFor(18, B.ENCOUNTERS.dm_johnson), ['minerJohnson', 'dmMiner', 'dmMiner'].reduce((a, k) => a + gain(B.mobXp(18, B.foeLevel(B.ENCOUNTERS.dm_johnson, k), k !== 'dmMiner')), 0), 'the Defias Miner is not elite in Classic: no x2 for him');
// An enemy of a quest: x2 by the Classic rank of the creature, not by the game's «boss» mark (owner 2026-12-24: experience «как в классике»)
{ const e = B.ENCOUNTERS.al_warmongers, one = key => B.xpFor(34, Object.assign({}, e, { kills: [B.foeKill(e, key)] }));
  assert.equal(B.ENEMIES.al_warmonger.boss || false, false); assert.deepEqual(JSON.parse(JSON.stringify(B.foeKill(e, 'al_warmonger'))), { level: 40, elite: true });
  assert.equal(one('al_warmonger'), gain(B.mobXp(34, 40, true)), 'an ordinary elite of an elite quest');
  assert.equal(B.ENEMIES.garrick.boss, true); assert.equal(B.foeKill(B.ENCOUNTERS.garrick, 'garrick').elite, false, 'a named enemy that is not elite in Classic'); }
// Discovering a place: exploration_basexp and Player::CheckAreaExploreAndOutdoor of VMaNGOS, once per place (area levels: scripts/data/classic-areas.json)
assert.equal(B.exploreXp(10, 10), 85); assert.equal(B.exploreXp(5, 10), 85); assert.equal(B.exploreXp(4, 10), 80, 'an area 6 levels above: as 5 above');
assert.equal(B.exploreXp(15, 10), 85); assert.equal(B.exploreXp(16, 10), Math.floor(85 * 0.95)); assert.equal(B.exploreXp(30, 10), Math.floor(85 * 0.25)); assert.equal(B.exploreXp(40, 10), 0);
assert.equal(B.xpFor(10, { explore: 10 }), gain(85));
{ const places = Object.values(require('../src/generated/quest-data.json').places), ex = places.filter(p => p.explore);
  assert.equal(ex.length, 186); assert.ok(ex.every(p => p.explore >= 4 && p.explore <= 60)); assert.ok(places.every(p => !('area' in p))); }
// Legacy conversion (real functions from the assembled interface source)
function fn(name) {
  const start = source.indexOf('  function ' + name + '(');
  assert.ok(start >= 0, 'function ' + name);
  let depth = 0;
  for (let i = source.indexOf('{', start); i < source.length; i++) { if (source[i] === '{') depth++; if (source[i] === '}' && --depth === 0) return source.slice(start, i + 1); }
  throw new Error('Unclosed ' + name);
}
const ctx = vm.createContext({ B, isGid: k => /^g/.test(k) });
vm.runInContext(fn('legacyXpToV2') + '\n' + fn('cleanHxp'), ctx);
const oldNeed = l => Math.round(350 * (1 + 0.1 * (l - 1)));
const oldAt = (l, frac) => { let s = 0; for (let i = 1; i < l; i++) s += oldNeed(i); return s + Math.floor(oldNeed(l) * frac); };
for (const [l, frac] of [[1, 0], [1, 0.5], [7, 0.25], [14, 0.9], [29, 0.5]]) {
  const v = vm.runInContext('legacyXpToV2(' + oldAt(l, frac) + ')', ctx), p = B.levelProgress(v);
  assert.equal(p.level, l, 'level kept for ' + l);
  assert.ok(Math.abs(p.cur / p.need - frac) < 0.01, 'progress kept for ' + l + ': ' + p.cur / p.need);
}
assert.equal(vm.runInContext('legacyXpToV2(1e9)', ctx), B.xpAt(30), 'legacy cap 30 stays 30');
const legacy = JSON.stringify({ level: 7, hxp: { me: oldAt(7, 0.25), g_a: oldAt(3, 0) } });
const conv = JSON.parse(JSON.stringify(vm.runInContext('cleanHxp(' + legacy + ')', ctx)));
assert.equal(B.levelOf(conv.me), 7); assert.equal(B.levelOf(conv.g_a), 3);
const current = vm.runInContext('cleanHxp({ level: 7, xpCurve: 2, hxp: { me: ' + B.xpAt(7) + ' } })', ctx);
assert.equal(current.me, B.xpAt(7), 'curve-v2 characters are not converted again');
// The character record keeps the flag and a rollback copy
assert.ok(source.includes("hxp: cleanHxp(h), xpCurve: 2,"), 'cleanChar marks curve v2');
assert.ok(source.includes("hxpLegacy: Object.assign({}, h.hxp)"), 'cleanChar keeps the legacy XP copy');
assert.ok(source.includes("hxp: cleanHxp({ level: 1, hxp: {}, xpCurve: 2 }), xpCurve: 2,"), 'new characters start on curve v2');
// A hero of the roster far behind catches up (owner 2026-12-31): +10% for every level, on the bench and in the fight, never for the main hero
[[0, 1], [1, 1.1], [4, 1.4], [5, 1.5], [10, 2], [29, 3.9]].forEach(([gap, k]) => assert.ok(Math.abs(B.catchUp(30 - gap, 30) - k) < 1e-9, gap + ' levels')); assert.equal(B.catchUp(35, 30), 1, 'ahead of the main hero');
{ const enc = { level: 30 }, share = (level, fights) => B.xpShares(enc, [{ cls: 'me', level: 30, main: true, fights: true }, { cls: 'c', level, fights }]).map(x => x.xp), full = B.xpFor(20, enc);
  assert.deepEqual(share(20, false), [B.xpFor(30, enc), full * 2]); assert.equal(share(20, true)[1], Math.round(full * 1.25 * 2)); assert.equal(share(29, false)[1], Math.round(B.xpFor(29, enc) * 1.1), 'one level behind'); assert.equal(share(30, false)[1], B.xpFor(30, enc), 'caught up'); }
console.log('Classic XP: table to 60, quest and mob XP, Deadmines and legacy conversion OK');
