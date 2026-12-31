'use strict';
// Every icon of an ability, effect, passive, auto attack and talent is the icon of its Classic 1.12 spell, by the number of the spell
// (snapshot scripts/data/classic-spell-icons.json, scripts/build_spell_icons.py). A new entry of the registry: add its number to the generator.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..'), read = p => fs.readFileSync(path.join(root, p), 'utf8');
const B = require('./lib_engine_load.cjs')();
const D = require('./data/classic-spell-icons.json');
const plain = icon => icon.toLowerCase().replace(/^classic_/, ''); // the name Wowhead gives the old picture of a redrawn icon

// the registry as the game builds it: the manifest (script-04), then the lines of 100, 160 and 230
const manifest = JSON.parse(read('src/scripts/script-04.txt')), reg = Object.assign({}, manifest.assets), part = f => read('src/scripts/script-06/' + f);
let lines = 0;
part('100-icons-registry.js').split('\n').forEach(l => {
  if (!/AZ_ASSET_REGISTRY\.assets\[['"][\w:-]+['"]\] = \{/.test(l)) return;
  const m = /assets\[['"]([\w:-]+)['"]\] = \{ name: .*?, icon: ['"]([\w-]+)['"], url: '[^']*\/([\w-]+)\.jpg'.*verified: (true|false) \};/.exec(l); assert.ok(m, 'unknown form: ' + l.slice(0, 120));
  assert.equal(m[2], m[3], m[1] + ': the picture is not the icon'); reg[m[1]] = { icon: m[2], url: m[3], verified: m[4] === 'true' }; lines++;
});
assert.ok(lines > 80, 'the lines of the registry are read');
const list = (text, re) => [...text.matchAll(re)], ROW = /\['([\w-]+)', '[^']*', '([a-z][\w]*_[\w]+)'\]/g;
list(part('160-battle-summary.js').split('let bdDeaths')[0], ROW).forEach(m => { reg['effect:' + m[1]] = { icon: m[2] }; });
const cards = part('230-battle-cards.js'); list(cards.slice(0, cards.indexOf('let cardEffIcons')), ROW).forEach(m => { reg['effect:' + m[1]] = reg['effect:' + m[1]] || { icon: m[2] }; });
const reg100 = part('100-icons-registry.js'); list(reg100, /\['(ult\w+)', '(\w+)'\]/g).forEach(m => { reg['skill:' + m[1]] = { icon: m[2] }; });
const fix = /const fix = \{ crusader: icon\('[^']*', '(\w+)'\) \};/.exec(reg100); assert.ok(fix); reg['skill:crusader'] = { icon: fix[1], verified: true };

const bad = [];
Object.keys(reg).forEach(k => {
  const c = D.registry[k];
  assert.ok(c || D.own[k], k + ': neither a Classic spell nor listed as ours (scripts/build_spell_icons.py)'); assert.ok(!(c && D.own[k]), k + ': both');
  if (c && plain(reg[k].icon) !== c.icon) bad.push(`${k}: ${reg[k].icon}, in Classic ${c.icon} (${c.spell} ${c.name})`);
  if (reg[k].verified !== undefined) assert.equal(reg[k].verified, !!c, k + ': verified says whether it is in the snapshot');
});
Object.keys(D.registry).concat(Object.keys(D.own)).forEach(k => assert.ok(reg[k], k + ': in the snapshot, not in the game'));
Object.keys(B.SKILLS).forEach(k => assert.ok(reg['skill:' + k], k + ': no icon'));
Object.entries(manifest.skills).forEach(([k, v]) => { const c = D.registry['skill:' + k]; if (c && k !== 'crusader' && plain(v.icon) !== c.icon) bad.push('manifest.skills ' + k); });
Object.entries(manifest.assets).forEach(([k, v]) => assert.ok(!v.url || v.url.endsWith('/' + v.icon + '.jpg'), k + ': the picture is not the icon'));

// a passive has the icon of what its text says
const NAMES = { 'warrior:prot:0': 'Блок', 'warrior:arms:0': 'Глубокие раны' };
for (const c in B.CLASSES) for (const s in B.CLASSES[c].specs) { const sp = B.CLASSES[c].specs[s]; (sp.passives || (sp.passive ? [sp.passive] : [])).forEach((p, i) => assert.equal(p.name, NAMES[`${c}:${s}:${i}`], `passive ${c}:${s}:${i}: check its spell in the snapshot`)); }

let talents = 0;
fs.readdirSync(path.join(root, 'src/talents')).forEach(f => { const d = JSON.parse(read('src/talents/' + f)); d.trees.forEach(t => t.nodes.forEach(n => {
  const k = `${d.class}:${t.id}:${n.id}`, c = D.talents[k]; assert.ok(c, k); talents++; if (plain(n.icon) !== c.icon) bad.push(`${k}: ${n.icon}, in Classic ${c.icon} (${c.spell} ${c.name})`);
})); });
assert.equal(talents, Object.keys(D.talents).length);
assert.deepEqual(bad, [], 'icons not of Classic');
console.log(`Classic icons: ${Object.keys(D.registry).length} of the registry, ${talents} talents, ${Object.keys(D.own).length} ours.`);
