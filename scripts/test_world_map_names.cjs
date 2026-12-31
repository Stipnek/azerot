'use strict';
// Names of the lands on the world map (placeNames, src/core/world-maps.js): a name takes the side of its crest where it covers nothing (owner 2026-12-31).
const assert = require('assert'), fs = require('fs'), vm = require('vm'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../src/core/world-maps.js'), 'utf8'), a = src.indexOf('  function placeNames('); assert.ok(a > 0);
const box = {}; vm.runInNewContext(src.slice(a) + '\nthis.place = placeNames;', box);
const place = (...x) => Array.from(box.place(...x)), one = (x, y, more) => Object.assign({ x, y, r: 9, badge: 0, w: 60, h: 12 }, more), size = [300, 600];
assert.deepEqual(place([one(150, 300)], [], size), ['down'], 'alone: under the crest');
assert.deepEqual(place([one(150, 592)], [], size), ['up'], 'at the lower edge: above');
assert.notEqual(place([one(150, 300), one(150, 322)], [], size)[0], 'down', 'a crest right below: the name goes elsewhere');
assert.notEqual(place([one(150, 300)], [[120, 308, 180, 330]], size)[0], 'down', 'the hero or another mark below');
assert.deepEqual(place([one(150, 300)], [], size, ['right']), ['down']);
// the real lands on the phone: the whole continent is 222 x 444 there, the crests 18 px
const dir = path.join(__dirname, '../src/quests/zones'), zones = fs.readdirSync(dir).map(f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')).map).filter(m => m && m.wm);
assert.ok(zones.length >= 15, String(zones.length));
const quest = JSON.parse(fs.readFileSync(path.join(__dirname, '../src/generated/quest-data.json'), 'utf8')), text = JSON.stringify(quest); zones.forEach(z => assert.ok(text.includes(z.name), z.name));
console.log('World map names passed: every name on the free side of its crest');
