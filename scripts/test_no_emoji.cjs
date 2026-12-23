'use strict';
// Owner 2026-12-23: «убирай смайлики везде — заменяй на аналоги из вов». No emoji in what the game shows: the interface code, the page and the styles.
// The engine (script-05) and the quest fights keep an old emoji in `icon` of abilities and effects: a data field the interface never prints
// (test_wow_icons_browser.py proves that every one of them is shown with a WoW icon).
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
const EMOJI = /[\u{1F000}-\u{1FAFF}\u231A-\u23F3\u2600-\u2604\u2607-\u2712\u2716-\u27BF]/u; /* ★ ☆ ✓ ✔ ✕ ⛶ ✦ ✸ and arrows are type, not emoji */
const dir = d => fs.readdirSync(path.join(root, d)).map(f => d + '/' + f);
const files = [...dir('src/scripts/script-06'), ...dir('src/scripts').filter(f => f.endsWith('.txt')), ...dir('src').filter(f => /styles[^/]*\.css$/.test(f)), 'src/template.html'];
const found = [];
for (const f of files) read(f).replace(/\/\*[\s\S]*?\*\//g, c => c.replace(/[^\n]/g, ' ')).split('\n').forEach((l, i) => { const m = EMOJI.exec(l); if (m && !(m[0] === '\u2726' || m[0] === '\u2738' || m[0] === '\u26F6')) found.push(f + ':' + (i + 1) + ' ' + m[0]); });
assert.deepEqual(found, [], 'emoji in the interface');
const reg = read('src/scripts/script-06/100-icons-registry.js'), ui = [...reg.match(/const UI_ICON = \{([\s\S]*?)\};/)[1].matchAll(/(\w+): '(\w+)'/g)];
assert.ok(ui.length > 10); ui.forEach(([, k, n]) => assert.ok(fs.existsSync(path.join(root, 'src/assets/icons', n + '.jpg')), k + ': icon ' + n + ' is vendored'));
const used = new Set(files.filter(f => f.includes('script-06')).flatMap(f => [...read(f).matchAll(/gameIcon\('(\w+)'\)/g)].map(m => m[1])));
used.forEach(k => assert.ok(ui.some(u => u[1] === k), 'gameIcon(' + k + ') is in UI_ICON'));
const Z = JSON.parse(read('src/generated/quest-data.json')).zones;
Z.forEach(z => assert.ok(['alliance', 'horde', 'contested'].includes(z.side), z.key + ': whose land'));
console.log('No emoji: ' + files.length + ' interface files, ' + ui.length + ' interface icons vendored, ' + Z.length + ' zones have a side.');
