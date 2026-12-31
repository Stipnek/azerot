'use strict';
// The hero walks along the roads and does not turn into places beside them (owner 2026-12-31): the road net of script-06/280 (roadNet) for every zone, a new one too, needs no list of zones.
// A way "comes back" when two of its points are close through the air (AIR) while the way between them is three times longer and at least MORE longer.
// A new zone fails here? Look at the spot: python3 scripts/draw_zone_roads.py <zone>. A fork of the Classic road or open ground — add the road with its points to src/quests/zones/<zone>.json;
// a mountain, water or a wall on the Classic map — add the spot to TURNS with the reason.
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict'), L = require('./lib_engine_load.cjs'), B = L(), source = L.source('src/scripts/script-06.txt');
const AIR = 12, MORE = 20; // in units of pdist: 3% and 5% of the width of the map
const TURNS = [
  ['dunmorogh', 43, 36, 'mountains between the Shimmer Ridge and the road to Ironforge'],
  ['dunmorogh', 71, 52, 'the way out of the quarry mine is through the quarry'],
  ['redridge', 55, 72, 'the road from Stonewatch goes round the end of the mountain'],
  ['alterac', 51, 73, 'a ridge between the foothills and the road to Hillsbrad'],
  ['hillsbrad', 70, 67, 'a hill between the fields and Dun Garok'],
  ['westfall', 64, 66, 'the road itself makes a loop there'],
  ['arathi', 26, 64, 'the cliff at Stromgarde'],
  ['stranglethorn', 30, 63, 'the lagoon'],
];
const cut = (a, b) => { const i = source.indexOf(a), j = source.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return source.slice(i, j); };
const code = cut('  function pdist(a, b) {', '  const ELWYNN_ALIGNED') + cut('  function lineLen(pts)', '  /* Ближайшая к точке p дорога') + cut('  /* Ближайший к точке p кусок', '  /* Герой стоит не у места') + cut('  /* Путь героя к точке p', '  function routeLen(pl)');
function world(places, roads) {
  const w = { B, PLACES: places, ROADS: roads.map(r => r[2] === 'portal' ? [r[0], r[1], [], true] : [r[0], r[1], r[2] || []]), S: { hero: {} }, heroZone: () => w.S.hero.zone, mePos: () => w.S.hero.pos };
  vm.createContext(w); vm.runInContext(code, w);
  w.names = (a, b) => Array.from(w.roadPath(a, b), s => s.n.id);
  w.point = (from, p) => { w.S.hero = { zone: places[from].z, at: from, pos: places[from] }; return Array.from(w.pointLine(p)); };
  return w;
}
const dist = (a, b) => Math.hypot((a.x - b.x) * 4, (a.y - b.y) * 5);
/* The worst coming back of a way: { more, x, y } or null. */
function back(line) {
  const s = []; let at = 0, worst = null;
  for (let i = 1; i < line.length; i++) { const p = line[i - 1], q = line[i], d = dist(p, q); if (q.jump) continue; for (let k = 0; k < d; k += 2) s.push({ x: p.x + (q.x - p.x) * k / d, y: p.y + (q.y - p.y) * k / d, at: at + k }); at += d; }
  for (let i = 0; i < s.length; i++) for (let j = s.length - 1; j > i; j--) {
    const way = s[j].at - s[i].at; if (way < MORE) break;
    const air = dist(s[i], s[j]); if (air <= AIR && way >= 3 * air && way - air >= MORE && (!worst || way - air > worst.more)) worst = { more: way - air, x: (s[i].x + s[j].x) / 2, y: (s[i].y + s[j].y) / 2 };
  }
  return worst;
}

// the rules alone, on a made-up zone
const at = (x, y) => ({ x, y, z: 'z' });
{ // a place beside the road is passed by, and entered when it is the goal
  const w = world({ west: at(10, 50), east: at(90, 50), farm: at(50, 60) }, [['west', 'farm', [[48, 50]]], ['farm', 'east', [[52, 50]]]]);
  assert.deepEqual(w.names('west', 'east'), ['west', '48 50', '52 50', 'east']); assert.deepEqual(w.names('west', 'farm'), ['west', '48 50', 'farm']);
}
{ // a town where the road turns is on the road: no way across the field
  const w = world({ west: at(10, 50), south: at(50, 90), town: at(50, 50) }, [['west', 'town', [[45, 50]]], ['town', 'south', [[50, 54]]]]);
  assert.ok(w.names('west', 'south').includes('town'));
}
{ // of two ways almost alike the one with fewer places of others; a much longer one is not taken
  const w = world({ west: at(10, 50), east: at(50, 50), camp: at(30, 48) }, [['west', 'camp'], ['camp', 'east'], ['west', 'east', [[20, 52], [40, 52]]]]);
  assert.deepEqual(w.names('west', 'east'), ['west', '20 52', '40 52', 'east']);
  const far = world({ west: at(10, 50), east: at(50, 50), camp: at(30, 48) }, [['west', 'camp'], ['camp', 'east'], ['west', 'east', [[20, 70], [40, 70]]]]); assert.deepEqual(far.names('west', 'east'), ['west', 'camp', 'east']);
}
{ // a road drawn with points is better than a path straight across the field, when they are almost alike
  const w = world({ west: at(10, 50), east: at(90, 50), north: at(12, 44), south: at(12, 56) }, [['west', 'north'], ['north', 'east'], ['west', 'south', [[11, 53]]], ['south', 'east', [[50, 53.5]]]]);
  assert.ok(w.names('west', 'east').includes('south'));
}
{ // two roads that cross have a crossroads, even with no point there; so do two roads side by side
  const w = world({ west: at(10, 50), east: at(90, 50), north: at(50, 10), south: at(50, 90) }, [['west', 'east'], ['north', 'south'], ['east', 'south']]), line = Array.from(w.roadLine('west', 'north'));
  assert.equal(line.length, 3); assert.ok(dist(line[1], { x: 50, y: 50 }) < .01);
  const v = world({ a: at(10, 50), b: at(90, 50), c: at(50, 20), d: at(90, 20) }, [['a', 'b'], ['c', 'd', [[50, 49.5]]], ['b', 'd']]); assert.ok(v.names('a', 'c').includes('50 49.5'));
}
{ // to a point beside the road (a rare enemy): along the road and off it, not through the place at its end
  const w = world({ west: at(10, 50), east: at(90, 50) }, [['west', 'east', [[50, 50]]]]), line = w.point('west', { x: 60, y: 55 });
  assert.deepEqual(line.map(p => [p.x, p.y]), [[10, 50], [50, 50], [60, 50], [60, 55]]);
}

// the real map: every zone, every pair of places, every rare enemy from every place
const data = JSON.parse(fs.readFileSync('src/generated/quest-data.json', 'utf8')), P = data.places, rares = JSON.parse(fs.readFileSync('src/generated/rare-enemies.json', 'utf8')).rares, w = world(P, data.roads);
for (const a of ['dun_rumbleshot', 'dun_coldridge']) assert.ok(!w.names(a, 'dun_kharanos').includes('dun_boars'), 'the road, not the slopes: ' + a); assert.ok(w.names('td_zenn', 'td_hollow').includes('td_dolanaar'), 'a village on the road'); assert.ok(!w.names('st_duskwood', 'st_baliamah').includes('st_moshogg'));
const used = new Set(), bad = []; let ways = 0;
const look = (z, name, line) => {
  ways++; const b = back(line); if (!b) return;
  const turn = TURNS.findIndex(t => t[0] === z && dist({ x: t[1], y: t[2] }, b) < 24); if (turn >= 0) used.add(turn); else bad.push(z + ' ' + b.x.toFixed(0) + ' ' + b.y.toFixed(0) + ': ' + name + ', ' + (b.more / 4).toFixed(1) + '% of the map');
};
for (const a in P) for (const b in P) if (a < b && P[a].z === P[b].z) look(P[a].z, a + ' - ' + b, Array.from(w.roadLine(a, b)));
for (const key in rares) for (const s of rares[key].spots) for (const a in P) if (P[a].z === rares[key].zone) look(P[a].z, a + ' - ' + key, w.point(a, { x: s[0], y: s[1] }));
assert.equal(bad.length, 0, bad.length + ' ways come back to themselves (what to do is said at the top of this file):\n' + bad.slice(0, 20).join('\n'));
TURNS.forEach((t, i) => assert.ok(used.has(i), 'no way turns there any more, take it out of TURNS: ' + t.join(' ')));
console.log('Zone roads: ' + ways + ' ways to places and rare enemies in ' + new Set(Object.values(P).map(p => p.z)).size + ' zones, none comes back to itself but at ' + TURNS.length + ' mountains, walls and waters.');
