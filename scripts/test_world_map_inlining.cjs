'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const load = require('./lib_engine_load.cjs');
const marker = '__AZEROT_CORE_WORLD_MAPS__';
const source = load.inlineCore(marker);
assert.ok(!source.includes('__AZEROT_CORE_'));
assert.ok(!source.includes('__AZEROT_WORLD_'));
new vm.Script('(function(){' + source + '\n})');
const images = [...source.matchAll(/data:image\/webp;base64,([A-Za-z0-9+/=]+)/g)].map(match => Buffer.from(match[1], 'base64'));
assert.equal(images.length, 20, 'all eighteen zone maps and the two continents must be embedded as their sharp WebP (scripts/sharpen_zone_maps.py)');
const files = [
  'elwynn.png',
  'redridge.png',
  'westfall.png',
  'loch-modan.png',
  'wetlands.png',
  'duskwood.png',
  'tirisfal-glades.png',
  'hillsbrad.png',
  'alterac.png',
  'arathi.png',
  'stranglethorn.png',
  'dun-morogh.png',
  'badlands.png',
  'teldrassil.png',
  'darkshore.png',
  'moonglade.png',
  'deadwind-pass.png',
  'swamp-of-sorrows.png',
  'eastern-kingdoms.png',
  'kalimdor.png'
];
for (let i = 0; i < files.length; i++) {
  const original = fs.readFileSync(path.join(__dirname, '../src/assets', files[i]));
  const sharp = fs.readFileSync(path.join(__dirname, '../src/assets', files[i].replace(/\.png$/, '.webp')));
  assert.ok(images[i].equals(sharp), 'image correspondence: ' + files[i]);
  assert.equal(images[i].subarray(0, 4).toString(), 'RIFF');
  assert.equal(images[i].readUInt16LE(26) & 0x3fff, original.readUInt32BE(16) * 3, 'sharp map is 3x the original: ' + files[i]);
  const ratio = original.readUInt32BE(16) + ' / ' + original.readUInt32BE(20);
  assert.ok(source.includes("ratio: '" + ratio + "'"), 'retain original image aspect ratio');
}
assert.throws(() => load.inlineCore(marker + '\n' + marker), /Duplicate core module marker/);
assert.throws(() => load.inlineCore('__AZEROT_CORE_UNKNOWN__'), /Unresolved core module marker/);
console.log('World-map inlining passed: production Python path, eighteen exact sharp WebP payloads (3x their PNG source), aspect ratios, JavaScript syntax and marker guards. No browser or geography validation.');
