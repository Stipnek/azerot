'use strict';
// Rule 11 (owner 2026-12-11, docs/PLAN.md): shared logic lives in one module, data in one source. A second copy is how a fix in one
// place leaves the bug alive in another (2026-12-11: the dummy check was copied six times; renaming one enemy broke four of them).
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert'), vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');
function files(rel, re) {
  const abs = path.join(root, rel);
  if (fs.statSync(abs).isFile()) return [rel];
  return fs.readdirSync(abs).flatMap(n => files(path.join(rel, n), re)).filter(f => re.test(f));
}
const code = files('src/scripts', /\.(js|txt)$/).concat(files('src/core', /\.js$/), files('scripts', /\.(cjs|py)$/))
  .filter(f => !f.endsWith('test_shared_modules.cjs'));

// 1. Enemy kinds: src/core/enemies.js only.
const kind = vm.runInNewContext(read('src/core/enemies.js'));
assert.equal(kind.isDummy({ ai: 'dummy' }), true, 'a training-ground target is a dummy');
assert.equal(kind.isDummy({ ai: 'brute', training: true }), true, 'a tutorial dummy is a dummy');
assert.equal(kind.isDummy({ ai: 'brute' }), false, 'an ordinary enemy is no dummy');
assert.equal(kind.isTrainingTarget({ ai: 'tankdummy' }), true);
assert.equal(kind.isTrainingTarget({ ai: 'brute', training: true }), false, 'a tutorial dummy is scaled like an enemy');
assert.equal(kind.isDummy(undefined), false);
const copies = code.filter(f => f !== path.join('src', 'core', 'enemies.js') && /\/dummy\/i?\.test\(/.test(read(f)));
assert.deepEqual(copies, [], 'dummy checks outside src/core/enemies.js (use ENEMY_KIND / Battle.enemyKind):\n' + copies.join('\n'));

// 2. World map: zones, places, roads and zone intros are built only from the zone files, in 260 and 280.
const owners = new Set([path.join('src', 'scripts', 'script-06', '260-world-content.js'), path.join('src', 'scripts', 'script-06', '280-zones-travel.js')]);
const writes = /\b(?:PLACES|ZONES|ZONE_INTRO)(?:\.[A-Za-z_]\w*|\[[^\]]+\])\s*=(?!=)|\bROADS\.(?:push|splice|unshift)\(|\bZONE_KEYS\.(?:push|splice)\(|delete (?:PLACES|ZONES)\b/;
const stray = files('src/scripts', /\.(js|txt)$/).concat(files('src/core', /\.js$/)).filter(f => !owners.has(f)).filter(f => writes.test(read(f)));
assert.deepEqual(stray, [], 'world map data written outside its source (edit src/quests/zones/*.json):\n' + stray.join('\n'));
const data = JSON.parse(read('src/generated/quest-data.json'));
assert.ok(data.zones.length >= 8 && data.zones.every(z => data.places[z.entry] && typeof z.intro === 'string'), 'every zone has an entry place and an intro');
assert.ok(Object.values(data.places).every(p => data.zones.some(z => z.key === p.z)), 'every place belongs to a zone');
assert.ok(data.roads.every(r => data.places[r[0]] && data.places[r[1]]), 'every road joins two places');
console.log('Shared modules: enemy kinds in src/core/enemies.js only; zones, places and roads only from the zone files.');
