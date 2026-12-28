// Two continents in the generators: a zone of Kalimdor lies on the picture of Kalimdor and is asked for on map 1 of the database. The yards of the two
// continents overlap, so a creature or a graveyard of one must never land on a zone of the other.
const assert = require('node:assert/strict'), path = require('node:path'), { execFileSync } = require('node:child_process');
const out = JSON.parse(execFileSync('python3', ['-c', `
import copy, json, sys
sys.path.insert(0, 'scripts')
import build_classic_maps as maps, build_quest_data as q
classic = json.loads(q.REGIONS.read_text(encoding='utf-8'))
def corners(z):
    n, w, t, l = classic['regions'][z]
    return [q.continent_point(classic['regions'], *p, q.continent_of(classic, z)) for p in ((t, l), (n, w))]
def fails(call):
    try: call()
    except SystemExit as e: return str(e)
zones, _ = q.load()
places = {k: dict(p) for z in zones.values() for k, p in z['places'].items()}
boxes, links = q.world_links(zones, places)
read = q.REGIONS.read_text(encoding='utf-8')
class Moved:  # the same files, but Westfall lies on Kalimdor
    def read_text(self, encoding=None):
        d = json.loads(read); d['continents']['kalimdor']['zones'].append('westfall'); return json.dumps(d)
q.REGIONS = Moved()
print(json.dumps({'cut': q.CONTINENT_CUT, 'maps': {v[0][:-4]: v[1] for v in maps.CONTINENTS.values()}, 'width': [q.CONTINENT_SIZE, [maps.CONTINENT_WIDTH, maps.WIDTH]],
  'map': {z: q.game_map(classic, z) for z in classic['sides']}, 'corners': {z: corners(z) for z in classic['sides']}, 'elwynn': boxes['elwynn'], 'mixed': fails(lambda: q.world_links(zones, places))}))
`], { cwd: path.join(__dirname, '..'), encoding: 'utf8', maxBuffer: 1 << 26 }));
assert.deepEqual(out.cut, out.maps, 'one cut of the continent pictures in both scripts');
assert.deepEqual(out.width[0], out.width[1]);
const kalimdor = Object.keys(out.map).filter(z => out.map[z] === 1).sort();
assert.deepEqual(kalimdor, ['darkshore', 'moonglade', 'teldrassil']);
for (const [z, [a, b]] of Object.entries(out.corners)) assert.ok(a[0] >= 0 && a[1] >= 0 && b[0] <= 100 && b[1] <= 100 && a[0] < b[0] && a[1] < b[1], z + ' lies on the picture of its continent: ' + JSON.stringify([a, b]));
assert.deepEqual(out.elwynn, [24.18, 65.65, 29.58, 9.86], 'the Eastern Kingdoms stay where they were');
assert.match(out.mixed || '', /westfall - wf_elwynn: leads from one continent to another/);
console.log('PASS two continents: ' + kalimdor.join(', ') + ' on Kalimdor, ' + (Object.keys(out.map).length - 3) + ' zones on the Eastern Kingdoms; a road between them is refused');
