'use strict';
// Naming rule (owner 2026-12-11, docs/PLAN.md): code, styles, data and file names are named by the system they belong to,
// never by the build version that added them (v56, V571_FIX, az53-…). A version name hides which system owns the code and
// invites the next fix to be layered on top of it. This test fails on any such name in source, styles, data or tests.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert');
const root = path.resolve(__dirname, '..');
const roots = ['src/scripts', 'src/core', 'src/quests/zones', 'src/template.html', 'scripts', '.github/workflows'];
const skip = new Set([path.join('scripts', 'fixtures'), path.join('scripts', 'test_no_version_names.cjs')]);
// v56, V571_FIX, az53-x, AZ54_POOL, cr46-x; an SVG path command such as "V300 H0Z" is not a name.
// Also inside a camelCase name (renderV56Gear) and a build number glued to a word before «_» (tutorial56_1, tutorial57_hire: builds 40–59,
// so spec15_transition, x86_64 and bal05_06 stay); base64 data runs (60+ characters without a break) are skipped.
const re = /(?<![A-Za-z0-9])(?:v[0-9]{2,3}|V[0-9]{2,3}(?=[A-Za-z_])|az[0-9]{2,3}|AZ[0-9]{2,3}|cr[0-9]{2})(?![0-9])|(?<=[a-z])V[0-9]{2,3}(?=[A-Z_]|\b)|(?<=[a-z])[45][0-9]{1,2}_/g;
const found = [];
function walk(rel) {
  if (skip.has(rel)) return;
  const abs = path.join(root, rel), st = fs.statSync(abs);
  if (st.isDirectory()) { for (const n of fs.readdirSync(abs)) walk(path.join(rel, n)); return; }
  if (!/\.(js|cjs|mjs|py|txt|json|html|css|yml)$/.test(rel)) return;
  if (re.test(rel)) found.push(rel + ': file name');
  re.lastIndex = 0;
  fs.readFileSync(abs, 'utf8').replace(/[A-Za-z0-9+\/]{60,}={0,2}/g, '').split('\n').forEach((line, i) => { re.lastIndex = 0; const m = line.match(re); if (m) found.push(rel + ':' + (i + 1) + ': ' + m.join(', ')); });
}
roots.forEach(walk);
for (const f of fs.readdirSync(path.join(root, 'src'))) if (f.endsWith('.css')) walk(path.join('src', f));
assert.deepEqual(found, [], 'version names in code:\n' + found.join('\n'));
console.log('No version names in source, styles, quest data, tests or workflows.');
