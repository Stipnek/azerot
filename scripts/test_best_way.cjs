'use strict';
// The fastest way by itself (owner 2026-12-29): roads, ships, known flights for money, the teleports of the hero, the hearthstone — src/core/travel.js and bestWay (script-06/280) on the real map.
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict'), L = require('./lib_engine_load.cjs'), B = L(), source = L.source('src/scripts/script-06.txt');
const cut = (a, b) => { const i = source.indexOf(a), j = source.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return source.slice(i, j); };
// the rules alone
const G = { a: [{ at: 'b', len: 5 }, { at: 'c', len: 1, cost: 10, leg: 'fly' }], b: [{ end: true, len: 5 }], c: [{ end: true, len: 1 }] }, F = (purse, worth = 0) => B.travel.fastest({ at: 'a' }, n => G[n.at].map(s => s.cost ? { ...s, worth } : s), purse);
assert.deepEqual(F(10), { len: 2, cost: 10, legs: ['fly'] }); assert.deepEqual(F(9), { len: 10, cost: 0, legs: [] }, 'no money'); assert.equal(F(10, 7).cost, 10); assert.equal(F(10, 9).cost, 0, 'not worth it'); assert.equal(B.travel.fastest({ at: 'x' }, () => [], 0), null);
// the map
const data = JSON.parse(fs.readFileSync('src/generated/quest-data.json', 'utf8')), P = data.places, Z = Object.fromEntries(data.zones.map(z => [z.key, z])), hero = {};
const w = { B, ZONES: Z, PLACES: P, LINKS: data.links, ROADS: data.roads.map(r => r[2] === 'portal' ? [r[0], r[1], [], true] : [r[0], r[1], r[2] || []]), S: { hero }, heroZone: () => hero.zone, ELWYNN_YARDS: 3470, WALK: 20, spells: [], known: {}, wait: 0, home: 'goldshire', esc: String, moneyHtml: c => c + 'c',
  outsideSkill: () => null, teleportCities: () => w.spells.filter(k => k !== hero.at), flightKnown: () => w.known, hearthLeft: () => w.wait, hearthHome: () => w.home, hearthName: k => P[k].name, teleportName: k => P[k].name, walkMul: () => 1, mePos: () => hero.pos };
vm.createContext(w); vm.runInContext(cut('  function pdist(a, b) {', '  const ELWYNN_ALIGNED') + cut('  function routeTo(pl) {', '  /* Кружок мейна идёт') + cut('  function zoneYards(z) {', '  /* Любое перемещение героя') + '\nthis.best=bestWay;this.foot=worldWay;this.text=wayText;', w);
const at = (k, o = {}) => { Object.assign(w, { spells: [], known: {}, wait: 1, home: 'goldshire' }, o); w.S.money = o.money || 0; w.S.escort = null; hero.spirit = null; hero.zone = P[k].z; hero.at = k; hero.pos = { x: P[k].x, y: P[k].y }; };
const kinds = way => Array.from(way.legs, l => l.hearth ? 'hearth' : l.fly ? 'fly ' + l.from + ' ' + l.to : !l.from ? 'spell ' + l.to : l.link.sails ? 'ship' : 'foot');
const flown = { ew_stormwind: 1, sentinel: 1, dun_ironforge: 1, wt_inn: 1 };
at('sentinel'); let way = w.best('wt_inn'); const walk = way.sec; assert.ok(kinds(way).every(k => k === 'foot')); assert.equal(w.text(way).includes('полёт'), false);
assert.ok(Math.abs(walk - w.foot('wt_inn').len / 20) < 1e-6, 'nothing but the road: the same way as before');
at('sentinel', { known: flown, money: 1e5 }); way = w.best('wt_inn'); assert.deepEqual(kinds(way), ['fly sentinel wt_inn']); assert.ok(way.sec < walk - 5 && way.cost > 0, [way.sec, walk]); assert.match(w.text(way), /^полёт: .* \d+c$/); const price = way.cost;
at('sentinel', { known: flown, money: price - 1 }); assert.ok(w.best('wt_inn').cost < price, 'no more than there is');
at('sentinel', { known: { sentinel: 1 }, money: 1e5 }); assert.ok(kinds(w.best('wt_inn')).every(k => k === 'foot'), 'an unknown point');
at('sentinel', { spells: ['ew_stormwind', 'dun_ironforge', 'td_darnassus'] }); assert.equal(kinds(w.best('lm_thelsamar'))[0], 'spell dun_ironforge'); assert.deepEqual(kinds(w.best('td_darnassus')), ['spell td_darnassus'], 'to the other island at once');
at('wt_inn'); assert.ok(kinds(w.best('td_darnassus')).filter(k => k === 'ship').length === 2, 'without spells by ship');
at('wt_inn', { wait: 0 }); assert.equal(kinds(w.best('goldshire'))[0], 'hearth'); at('wt_inn', { wait: 5 }); assert.ok(!kinds(w.best('goldshire')).includes('hearth'), 'the stone is not ready');
at('abbey', { wait: 0 }); assert.deepEqual(kinds(w.best('goldshire')), [], 'not for a few steps');
at('wt_inn', { wait: 0, spells: ['ew_stormwind'], known: flown, money: 1e5 }); hero.spirit = {}; assert.ok(kinds(w.best('goldshire')).every(k => k === 'foot'), 'the spirit walks'); hero.spirit = null; w.S.escort = {}; assert.ok(kinds(w.best('goldshire')).every(k => k === 'foot'), 'so does an escort'); w.S.escort = null;
// Redridge (owner 2026-12-29: from Three Corners to the herbalist's wood the hero went over the bridge, through the town and around the lake): the south shore is walked straight
// owner 2026-12-30: from the Tower of Azora to Redridge the hero went through Goldshire; a road turns off where two roads meet
for (const [a, b, most] of [['azora', 'ew_redridge', 1.25], ['bpatch', 'azora', 2], ['corners', 'herb', 1.2], ['bridge', 'herb', 1.6], ['keep', 'rr_highway', 1.3], ['keep', 'orcs', 3]]) { at(a); const p = P[a], q = P[b], line = Math.hypot((p.x - q.x) * 4, (p.y - q.y) * 5); assert.ok(w.foot(b).len <= line * most, a + ' ' + b + ': ' + w.foot(b).len / line); }
// owner 2026-12-30: from the farms of Westfall to the auction the hero flies, not only when it is much faster; next to the border he walks
for (const k of ['saldean', 'furlbrow', 'jangolode', 'beach', 'jansen', 'moonbrook']) { at(k, { known: flown, money: 1e4 }); assert.deepEqual(kinds(w.best('ew_stormwind')), ['fly sentinel ew_stormwind'], k); }
at('lakeshire', { known: { ew_stormwind: 1 }, money: 1e4 }); way = w.best('ew_stormwind'); assert.deepEqual(kinds(way), ['fly lakeshire ew_stormwind']); assert.ok(way.sec > 5 && way.sec < 8 && w.foot('ew_stormwind').len / 20 > 3 * way.sec, 'a gryphon is three times faster than a walk: ' + way.sec);
at('wf_elwynn', { known: flown, money: 1e4 }); assert.ok(kinds(w.best('goldshire')).every(k => k === 'foot'));
// from every zone to every other: never slower than the road (a flight by 3 seconds at most), never more than the purse, the steps follow one another
let n = 0, gain = 0; const all = Object.keys(Z), points = Object.fromEntries(Object.keys(B.flightPaths.points).map(k => [k, 1])), t0 = Date.now();
for (const a of all) for (const b of all) {
  if (a === b) continue; at(Z[a].entry, { known: points, money: 500, wait: 0 }); const road = w.foot(Z[b].entry), best = w.best(Z[b].entry); if (!road) { assert.equal(best, null, a + ' ' + b); continue; }
  assert.ok(best.sec <= road.len / 20 + 3 * best.legs.filter(l => l.fly).length + 1e-6, a + ' ' + b); assert.ok(best.cost <= 500); let z = a; for (const l of best.legs) { if (l.from) assert.equal(P[l.from].z, z); z = P[l.to].z; } assert.equal(z, b); n++; gain += 1 - best.sec / (road.len / 20);
}
const ms = (Date.now() - t0) / n; assert.ok(ms < 60, 'a way takes ' + ms + ' ms');
console.log('Best way: ' + n + ' pairs of zones, with all flights, 5 silver and the stone ' + Math.round(gain / n * 100) + '% faster on average, ' + ms.toFixed(1) + ' ms a way.');
