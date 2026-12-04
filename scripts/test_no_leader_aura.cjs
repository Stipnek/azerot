'use strict';
// Step 4a (owner 2026-12-04): leader auras are gone; no player text may mention them or their resonances.
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const root = path.resolve(__dirname, '..'), files = ['src/template.html'];
for (const d of ['src/scripts', 'src/scripts/script-05', 'src/scripts/script-06']) for (const f of fs.readdirSync(path.join(root, d))) if (/\.(js|txt)$/.test(f)) files.push(path.join(d, f));
const bad = [];
for (const f of files) { const s = fs.readFileSync(path.join(root, f), 'utf8'); const m = s.match(/.{0,40}([Аа]ур[а-яё]* лидер|[Лл]идерск[а-яё]* аур|[Рр]езонанс|leaderAura|\bAURAS\b|«Аура благочестия» паладина).{0,40}/g); if (m) bad.push(f + ': ' + m.join(' … ')); }
assert.deepEqual(bad, []);
console.log('No leader aura in ' + files.length + ' source files.');
