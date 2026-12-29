// A zone has the taverns, merchants, flight masters and auctions that serve the Alliance there in Classic 1.12 (owner 2026-12-27: everything by the database;
// auctions only in the capitals). The database: scripts/data/classic-town-services.json, both continents, written by scripts/build_town_services.py. So a new zone
// needs no change here: put its places in, and this test names whom the zone file lacks. Whom we leave out on purpose is in OUT, with the reason.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const ROOT = path.join(__dirname, '..'), json = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const NPCS = json('scripts/data/classic-town-services.json').npcs.map(([id, name, does, map, x, y]) => ({ id, name, does, map, x, y }));
const { regions: REGIONS, continents: LANDS } = json('scripts/data/classic-map-regions.json'), FLIGHTS = json('src/generated/flight-paths.json').points, SRC = 'src/quests/zones/';
const NEAR = 200, TOWN = 350, CITY = 1100; // yards: a merchant at a place; one of the houses of a town with a tavern; a capital
const OUT = {
  844: 'walks the roads of Elwynn', 3537: 'walks the road of Hillsbrad',
  1669: 'in the camp of the Defias', 3096: 'a captive in the camp of the orcs', 3180: 'in the camp of the Dark Iron', 3536: 'at the keep of the Syndicate',
};
// Nighthaven: Silva Fil'naveth flies the druids of Darnassus by her talk, without the flag of a flight master (scripts/build_flight_paths.py SCRIPTED).
const official = name => name.replace('Хозяин таверны', 'Трактирщик').replace('Хозяйка таверны', 'Трактирщица'); // the Russian client; the database keeps an older translation
const files = fs.readdirSync(path.join(ROOT, SRC)).map(f => f.slice(0, -5)), places = [];
for (const z of files) {
  const zone = json(SRC + z + '.json');
  assert.ok(REGIONS[z], z + ': no map region in scripts/data/classic-map-regions.json, nobody can be placed');
  if (zone.map && zone.map.side === 'horde') continue; // a zone of the Horde serves the Horde
  const [north, west, top, left] = REGIONS[z], map = (Object.values(LANDS).find(c => (c.zones || []).includes(z)) || LANDS['eastern-kingdoms']).map;
  for (const [k, p] of Object.entries(zone.places)) places.push({ k, z, p, map, x: top - (top - north) * p.y / 100, y: left - (left - west) * p.x / 100 });
}
const yards = (a, b) => a.map === b.map ? Math.hypot(a.x - b.x, a.y - b.y) : Infinity;
for (const n of NPCS) n.near = places.map(q => ({ q, d: yards(q, n) })).sort((a, b) => a.d - b.d)[0];
const ours = n => n.near.d <= NEAR; // he stands at a place of ours
const at = (q, n) => q.p.rest ? yards(q, n) <= (q.p.rest === 'city' ? CITY : TOWN) : n.near.q === q && ours(n);
const served = (n, ok) => places.some(q => ok(q) && at(q, n)); // a place of ours stands for him
const lack = [];
for (const n of NPCS) {
  if (OUT[n.id] || !ours(n)) continue;
  const say = what => lack.push(`${n.near.q.k}: ${what} — ${n.name} (${n.id})`);
  if (n.does.includes('i') && !served(n, q => q.p.rest)) say('rest: inn');
  if (n.does.includes('f') && !served(n, q => FLIGHTS[q.k])) say('a flight point (scripts/data/classic-flight-paths.json)');
  if (n.does.includes('g') && !served(n, q => q.p.sellers)) say('sellers.gear');
}
assert.deepEqual(lack, [], 'whom Classic has and the zone files lack');
for (const q of places) {
  const here = NPCS.filter(n => at(q, n)), name = q.z + ' ' + q.k, sellers = q.p.sellers;
  if (q.p.rest === 'inn') assert.ok(here.some(n => n.does.includes('i')), name + ': rest without an innkeeper of Classic');
  if (sellers) {
    const who = kind => here.filter(n => n.does.includes(kind)).map(n => official(n.name));
    assert.ok(who('g').includes(sellers.gear), `${name}: ${sellers.gear} is not one of ${who('g')}`);
    if (sellers.food) assert.ok(who('e').includes(sellers.food), `${name}: ${sellers.food} is not one of ${who('e')}`);
    else assert.ok(!who('e').length, `${name}: sellers.food, one of ${who('e')}`);
  }
  if (FLIGHTS[q.k] && q.k !== 'mg_haven') assert.ok(here.some(n => n.does.includes('f') && n.name === FLIGHTS[q.k].npc), name + ': the flight master ' + FLIGHTS[q.k].npc);
  if (q.p.auctioneer) assert.equal(q.p.rest, 'city', name + ': an auction only in a capital (owner 2026-12-27)');
}
for (const id of Object.keys(OUT)) assert.ok(NPCS.some(n => n.id === +id), 'left out, but the database has no ' + id);
console.log(`PASS the services of ${files.length} zones: ${places.filter(q => q.p.sellers).length} places with merchants, ${places.filter(q => q.p.rest).length} with a tavern, ${places.filter(q => FLIGHTS[q.k]).length} with a flight master`);
