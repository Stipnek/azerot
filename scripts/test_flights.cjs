'use strict';
// Gryphons (plan 2.3): the data of scripts/build_flight_paths.py in the built engine, the rules of src/core/flights.js and what an old save knows (script-06/308).
// Sources: docs/evidence/flight-paths-2026-12-26/README.md.
const assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm'), { execFileSync } = require('node:child_process');
const B = require('./lib_engine_load.cjs')(), F = B.flights, { points, paths } = B.flightPaths;
const read = p => fs.readFileSync(__dirname + '/../' + p, 'utf8'), json = p => JSON.parse(read(p));
const WORLD = json('src/generated/quest-data.json'), SNAP = json('scripts/data/vmangos-flight-paths.json'), MAP = json('scripts/data/classic-flight-paths.json');
const same = (a, b, m) => assert.deepEqual(JSON.parse(JSON.stringify(a)), b, m), all = Object.fromEntries(Object.keys(points).map(k => [k, 1])), know = (...k) => Object.fromEntries(k.map(x => [x, 1]));
let n = 0; const ok = (name, fn) => { fn(); n++; console.log('ok ' + name); };
ok('the file is what the generator writes', () => { execFileSync('python3', [__dirname + '/build_flight_paths.py', '--check']); });
ok('every Alliance town of the game with a flight master is a point, with its master', () => {
  assert.equal(Object.keys(points).sort().join(), 'ar_refuge,ds_auberdine,dun_ironforge,dw_town,ew_stormwind,hb_southshore,lakeshire,lm_thelsamar,mg_flight,mg_haven,sentinel,st_booty,td_ruttheran,wt_inn');
  assert.equal(points.sentinel.npc, 'Тор'); assert.equal(points.dun_ironforge.npc, 'Грит Турден');
  for (const k in points) { const z = WORLD.zones.find(z => z.key === WORLD.places[k].z), [x, y] = points[k].at, b = z.box; assert.notEqual(z.side, 'horde'); assert.ok(x > b[0] - 1 && x < b[0] + b[2] + 1 && y > b[1] - 1 && y < b[1] + b[3] + 1, k + ' is on the land of its zone'); }
});
ok('every flight has a price of the client table and a way back; the database names no flight we lack', () => {
  assert.equal(paths.length, 43); const free = p => ['ds_auberdine td_ruttheran', 'td_ruttheran ds_auberdine', 'mg_haven td_ruttheran'].includes(p.join(' ')); // the druids of Nighthaven fly one way
 
  for (const [a, b, yards, cost] of paths) { assert.ok(points[a] && points[b] && yards > 0 && (free([a, b]) ? cost === 0 : cost > 0), a + b); assert.ok(a === 'mg_haven' || paths.some(p => p[0] === b && p[1] === a), b + ' - ' + a); }
  const cost = (a, b) => paths.find(p => p[0] === a && p[1] === b)[3];
  assert.equal(cost('ew_stormwind', 'sentinel'), 110); assert.equal(cost('ew_stormwind', 'dun_ironforge'), 50); assert.equal(cost('sentinel', 'st_booty'), 630); assert.equal(cost('st_booty', 'sentinel'), 530, 'a price has a direction');
});
ok('32 yards a second in the air, 7 on foot, the walk twice slower than on 2026-12-28, the flight as it was (owner 2026-12-30)', () => assert.equal(F.SPEED, 32 / 7 / 1.5));
ok('a direct flight costs its own price', () => same(F.route(paths, all, 'ew_stormwind', 'lakeshire'), { stops: ['ew_stormwind', 'lakeshire'], yards: 2784, cost: 210 }));
ok('a change of gryphons adds the prices up; only through known points', () => {
  same(F.route(paths, know('dun_ironforge', 'lm_thelsamar'), 'ew_stormwind', 'lm_thelsamar'), { stops: ['ew_stormwind', 'dun_ironforge', 'lm_thelsamar'], yards: 6215, cost: 160 });
  assert.equal(F.route(paths, know('lm_thelsamar'), 'ew_stormwind', 'lm_thelsamar'), null); assert.equal(F.route(paths, all, 'sentinel', 'sentinel'), null); assert.equal(F.route(paths, {}, 'sentinel', 'ew_stormwind'), null);
});
ok('the gryphon flies the points of TaxiPathNode, along the curve', () => {
  const CURVES = json('scripts/data/classic-flight-curves.json'), id = (a, b) => Object.values(CURVES).find(c => c.flight && c.flight.join() === [MAP.points[a].node, MAP.points[b].node].join());
  for (const [a, b, straight] of paths) {
    const c = F.curve(B.flightPaths, [a, b]), src = id(a, b).points, end = c.way.length - 1, flown = src.slice(1).reduce((s, p, i) => s + Math.hypot(...p.map((v, k) => v - src[i][k])), 0);
    assert.equal(c.way.length, src.length, a + b); assert.ok(Math.abs(c.len[end] - flown) <= 1 && flown > straight - 15, a + b + ' length'); assert.ok(c.len.every((v, i) => !i || v >= c.len[i - 1]));
    for (const [at, p] of [[points[a].at, c.way[0]], [points[b].at, c.way[end]]]) assert.ok(Math.hypot(at[0] - p[0], at[1] - p[1]) < 0.15, a + b + ' starts and ends at the masters');
  }
  assert.equal(F.curve(B.flightPaths, ['ew_stormwind', 'dun_ironforge']).len.at(-1), 7748);
});
ok('with a change the gryphon does not land: it leaves and joins at the points of taxi_path_transitions', () => {
  const at = (a, b) => paths.find(p => p[0] === a && p[1] === b)[4], cut = (a, i, j) => JSON.parse(JSON.stringify(a.slice(i, j).map(p => [p[0], p[1]])));
  const a = at('sentinel', 'ew_stormwind'), b = at('ew_stormwind', 'dun_ironforge'), c = F.curve(B.flightPaths, ['sentinel', 'ew_stormwind', 'dun_ironforge']);
  same(c.way, cut(a, 0, 25).concat(cut(b, 5))); assert.ok(c.len.at(-1) < a.at(-1)[2] + b.at(-1)[2]); assert.ok(c.len[25] - c.len[24] < 400, 'no jump: ' + (c.len[25] - c.len[24]));
  // no row for this change: the last but one point and the second
  assert.equal(c.turns.length, 1); assert.equal(F.nextStop(c.turns, 0), 1); assert.equal(F.nextStop(c.turns, c.turns[0]), 0); assert.ok(c.turns[0] < c.len.at(-1)); // the way to an earlier landing begins with the same points
  const own = F.curve(B.flightPaths, ['sentinel', 'ew_stormwind']), n = c.len.indexOf(c.turns[0]) + 1; same(own.way.slice(0, n), JSON.parse(JSON.stringify(c.way.slice(0, n)))); assert.equal(own.turns.length, 0);
  const d = at('sentinel', 'lakeshire'), e = at('lakeshire', 'dw_town'); same(F.curve(B.flightPaths, ['sentinel', 'lakeshire', 'dw_town']).way, cut(d, 0, -1).concat(cut(e, 1)));
});
ok('a flight without a price is not sold', () => { const p = paths.map(r => r[1] === 'lakeshire' ? r.slice(0, 3).concat(null) : r); assert.equal(F.route(p, all, 'ew_stormwind', 'lakeshire'), null); });
ok('with every point open the changes are those of the Classic client', () => {
  const place = id => Object.keys(MAP.points).find(k => MAP.points[k].node === id), differ = [];
  for (const way of SNAP.through) { const [a, via, b] = way.map(place), r = F.route(paths, all, a, b); if (r.stops.join() !== [a, via, b].join()) differ.push(r.stops.join(' ')); }
  // The database also changes gryphons where the client table has a direct flight (Ironforge - Refuge Pointe, Southshore), and flies Thelsamar - Southshore over
  // Refuge Pointe; over Menethil it is shorter and cheaper.
  same(differ.sort(), ['ar_refuge dun_ironforge', 'dun_ironforge ar_refuge', 'dun_ironforge hb_southshore', 'hb_southshore dun_ironforge', 'hb_southshore wt_inn lm_thelsamar', 'lm_thelsamar wt_inn hb_southshore']);
});
ok('the list: the near first, the unreachable last with the point it lacks', () => {
  const l = F.list(points, paths, know('ew_stormwind', 'sentinel', 'lakeshire', 'lm_thelsamar'), 'sentinel');
  same(F.list(points, paths, all, 'td_ruttheran').map(r => [r.place, r.route.cost]), [['ds_auberdine', 0], ['mg_flight', 830]], 'no gryphon flies over the ocean');
  same(l.map(r => [r.place, r.route && r.route.cost, r.need]), [['ew_stormwind', 110, null], ['lakeshire', 210, null], ['lm_thelsamar', null, 'dun_ironforge']]);
});
ok('a broken field', () => { same(F.clean({ sentinel: 1, gone: 1, lakeshire: 0, constructor: 1, wt_inn: 'x' }, points), { sentinel: 1, wt_inn: 1 }); for (const bad of [null, undefined, 5, 'x']) same(F.clean(bad, points), {}); });
const quests = [{ k: 'a', t: 'sentinel', d: 'sentinel', e: 'lakeshire' }, { k: 'b', t: 'dw_town', d: 'st_booty' }, { k: 'train', t: 'lm_thelsamar', d: 'lm_thelsamar', tutorial: true }];
const box = { B, S: {}, PLACES: WORLD.places, QUESTS: quests, qState: k => box.S.hero.q[k] || 0, save() { box.saved++; }, saved: 0, $: () => ({ addEventListener() {} }), document: { addEventListener() {} } };
vm.runInNewContext(read('src/scripts/script-06/308-flights.js') + '\nthis.clean = cleanFlights; this.known = flightKnown; this.learn = flightLearn;', box);
const known = h => { box.S.hero = { race: '', q: {}, ...h }; return Object.keys(box.known()).sort().join(); };
ok('a new hero knows the capital of the race', () => { assert.equal(known({ race: 'human' }), 'ew_stormwind'); assert.equal(known({ race: 'dwarf' }), 'dun_ironforge'); assert.equal(known({ race: 'gnome' }), 'dun_ironforge'); assert.equal(known({ race: 'nelf' }), 'ds_auberdine,td_ruttheran'); });
ok('an old save: opened places, the home, places of its quests; not the training that follows the hero', () => {
  assert.equal(known({ explored: { sentinel: 1, goldshire: 1 } }), 'sentinel'); assert.equal(known({ hearth: { home: 'st_booty', used: 0 } }), 'st_booty');
  assert.equal(known({ q: { a: 1 } }), 'sentinel'); assert.equal(known({ q: { a: 3 } }), 'lakeshire,sentinel'); assert.equal(known({ q: { b: 3 } }), 'dw_town,st_booty'); assert.equal(known({ q: { train: 3 } }), '');
  assert.equal(known({ flights: { wt_inn: 1 }, explored: { sentinel: 1 } }), 'wt_inn', 'what is written down is not derived again');
});
ok('a save without the field or with a broken one derives it later', () => { for (const bad of [undefined, null, 7, 'x', [1]]) assert.equal(box.clean(bad), undefined); same(box.clean({ sentinel: 1, x: 1 }), { sentinel: 1 }); });
ok('coming to a master opens the point once', () => { known({ race: 'human' }); box.saved = 0; assert.equal(box.learn('sentinel'), true); assert.equal(box.learn('sentinel'), false); assert.equal(box.learn('goldshire'), false); assert.equal(box.learn(null), false); assert.equal(box.saved, 1); same(box.S.hero.flights, { ew_stormwind: 1, sentinel: 1 }); });
console.log(n + ' flight rules passed');
