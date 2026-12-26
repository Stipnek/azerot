'use strict';
// Death outside a dungeon (owner 2026-12-26: «Да как в классике»): src/core/spirit.js in the built engine and src/generated/graveyards.json.
const assert = require('node:assert/strict'), fs = require('node:fs'), { execFileSync } = require('node:child_process');
const B = require('./lib_engine_load.cjs')(), S = B.spirit;
const read = f => JSON.parse(fs.readFileSync(__dirname + '/../' + f, 'utf8'));
const data = read('src/generated/quest-data.json'), G = read('src/generated/graveyards.json'), zones = data.zones.map(z => z.key), id = y => Object.keys(G.yards).find(k => G.yards[k] === y || JSON.stringify(G.yards[k]) === JSON.stringify(y));
let n = 0; const ok = (name, fn) => { fn(); n++; console.log('ok ' + name); };
const plain = v => JSON.parse(JSON.stringify(v)), same = (a, b, m) => assert.deepEqual(plain(a), b, m); // the engine lives in another realm
const len = pts => pts.slice(1).reduce((a, p, i) => a + Math.hypot((p.x - pts[i].x) * 1.5, p.y - pts[i].y), 0);
ok('the data is what the generator makes; every zone of the game has a graveyard on a map of the game', () => {
  execFileSync('python3', [__dirname + '/build_graveyards.py', '--check']);
  for (const z of zones) assert.ok(G.zones[z] && G.zones[z].length, z);
  for (const [k, y] of Object.entries(G.yards)) assert.ok(zones.includes(y.z) && y.x > 0 && y.x < 100 && y.y > 0 && y.y < 100, k);
  for (const k of Object.keys(G.places)) assert.ok(data.places[k], k);
});
ok('the graveyard as the server picks it: the area first, then the nearest of the zone', () => {
  const at = k => id(S.yard(data.places[k].z, k, data.places[k]));
  assert.equal(at('abbey'), '105', 'Northshire'); assert.equal(at('goldshire'), '106'); assert.equal(at('fedge'), '106'); assert.equal(at('eastvale'), '854', 'Eastvale');
  assert.equal(at('dw_town'), '3', 'Darkshire'); assert.equal(at('dw_raven'), '911', 'Raven Hill'); assert.equal(at('st_booty'), '109'); assert.equal(at('st_rebel'), '389');
  assert.equal(at('dun_anvilmar'), '100'); assert.equal(at('dun_kharanos'), '101'); assert.equal(at('dun_ironforge'), '852');
  assert.equal(S.yard('alterac', 'al_foothills', data.places.al_foothills).z, 'hillsbrad', 'Alterac has only Southshore for the Alliance');
  assert.equal(S.yard('nowhere', 'toString', { x: 1, y: 1 }), null);
});
ok('a spirit is faster by 25%, the wisp of a night elf by 50% (spells 8326 and 20584)', () => { assert.equal(S.speed('human'), 1.25); assert.equal(S.speed('nelf'), 1.5); assert.equal(S.speed(undefined), 1.25); });
ok('the way: onto the road, along it, off it to the body; no detour to the ends of the road', () => {
  const road = [{ x: 0, y: 0 }, { x: 50, y: 0 }, { x: 50, y: 50 }], from = { x: 10, y: 5 }, to = { x: 55, y: 20 };
  same(S.way(road, from, to), [from, { x: 10, y: 0 }, { x: 50, y: 0 }, { x: 50, y: 20 }, to]);
  same(S.way(road, to, from), [to, { x: 50, y: 20 }, { x: 50, y: 0 }, { x: 10, y: 0 }, from], 'and back');
  same(S.way([{ x: 5, y: 5 }], { x: 5, y: 5 }, { x: 9, y: 9 }), [{ x: 5, y: 5 }, { x: 9, y: 9 }], 'one place is no road');
  assert.equal(S.way(road, from, from).length <= 3, true); assert.equal(S.way([to], to, to).length, 1);
  assert.ok(len(S.way(road, from, to)) < len([from, ...road, to]));
});
ok('the save: a broken record is dropped, the hero lives where he stands', () => {
  const good = { z: 'elwynn', x: 27, y: 86, at: 'fedge' }; same(S.clean(good, zones), good); assert.equal(S.clean(Object.assign({ more: 1 }, good), zones).more, undefined); assert.equal(S.clean(Object.assign({}, good, { at: 5 }), zones).at, null);
  for (const bad of [undefined, null, 'x', 7, [], {}, { z: 'nowhere', x: 1, y: 1 }, { z: 'elwynn', x: '1', y: 1 }, { z: 'elwynn', x: NaN, y: 1 }, { z: 'elwynn', x: 101, y: 1 }, { z: 'elwynn', x: 1, y: -1 }]) assert.equal(S.clean(bad, zones), null, JSON.stringify(bad));
});
console.log(n + ' spirit rules passed');
