'use strict';
// Owner 2026-12-04: the skill book is detailed but like a WoW tooltip; texts are consistent (capital letter, no internal notes, bounded length).
const assert = require('node:assert/strict');
const B = require('./lib_engine_load.cjs')();
const rows = [];
const add = (kind, id, t, max) => { if (t) rows.push({ kind, id, t, max }); };
for (const [id, s] of Object.entries(B.SKILLS)) add('skill', id, s.text, 100);
for (const c of Object.keys(B.CLASSES)) for (const s of Object.keys(B.CLASSES[c].specs)) for (const L of [5, 10, 20, 30]) {
  B.abilityProgression.slots(c, s, L).forEach(x => add('slot', x.id, x.description, 100));
  (B.CLASSES[c].specs[s].passives || []).forEach(p => add('passive', p.id || p.name, p.text, 110));
  B.permanentEffects(c, s, false, L).forEach(e => add('effect', e.id, e.desc, 110));
  const TR = B.specTalents && B.specTalents.rules(c, s); if (TR) TR.slots(L, TR.line(L)).forEach(x => add('talent', x.id, x.description, 100));
}
for (const L of [5, 15, 30]) { const a = B.armsIntegrated.line(L); B.armsIntegrated.slots(L, a, true).forEach(x => add('arms', x.id, x.description, 100)); B.armsIntegrated.passives(L, a).forEach(p => add('arms-passive', p.id, p.text, 110)); }
for (const r of Object.values(B.RACES)) r.passives.forEach(p => add('race', p.name, p.text, 110));
for (const c of Object.keys(B.CLASSES)) for (const id of Object.keys(B.SKILLS)) { const e = B.skillBook.entry(c, id); if (!e) continue;
  (typeof e.when === 'string' ? [e.when] : Object.values(e.when || {})).forEach(t => add('when', id, t, 140)); add('classic', id, e.classic, 140); }
const bad = rows.filter(r => r.t.length > r.max || /^[a-zа-яё]/.test(r.t) || /адаптац|из поздних дополнений|Талант (Защиты|Оружия|Неистовства)|нажимать не нужно/i.test(r.t));
assert.deepEqual([...new Set(bad.map(r => r.kind + ' ' + r.id + ' (' + r.t.length + '): ' + r.t))], [], 'book texts: capital letter, no internal notes, length limit');
console.log('Book texts: ' + rows.length + ' rows checked (skills <= 100, passives <= 110, «когда» and «Classic» <= 140).');
