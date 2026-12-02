'use strict';
/* Slice 1 step 3 sector 2 (D7): every skill a hero can have has a «Когда применяет» text in the skill book (script-05 SKILL_BOOK, next to the AI).
   Covers every class and spec at levels 1–30: trainer/spec kits (abilityProgression), integrated warrior kit, neutral training before 15,
   talent skills on the companion line, and racial actives. Also: book entries name real skills and the warrior has Classic notes. Engine only. */
const assert = require('assert');
const B = require('./lib_engine_load.cjs')('src/scripts/script-05.txt');
const book = B.skillBook;
assert(book && book.DATA, 'Battle.skillBook is exported');
const missing = [], seen = new Set();
const need = (cls, spec, id, nt, where) => { seen.add(id); if (!book.when(cls, spec, id, nt)) missing.push(cls + ':' + (spec || '-') + ':' + id + (nt ? ' (учебный набор)' : '') + ' — ' + where); };
for (const cls of Object.keys(B.CLASSES)) {
  for (const spec of Object.keys(B.CLASSES[cls].specs)) {
    const TR = B.specTalents.rules(cls, spec);
    for (let lv = 1; lv <= B.XPC.cap; lv++) {
      B.abilityProgression.slots(cls, spec, lv).forEach(s => need(cls, spec, s.id, false, 'набор ' + lv));
      if (TR) TR.slots(lv, TR.line(lv)).forEach(s => need(cls, spec, s.id, false, 'талант ' + lv));
    }
  }
  for (let lv = 1; lv <= B.XPC.cap; lv++) {
    let slots = []; try { slots = B.neutralTraining.slots(cls, lv); } catch (e) { slots = []; }
    slots.forEach(s => need(cls, null, s.id, true, 'учебный ' + lv));
  }
}
for (let lv = 1; lv <= B.XPC.cap; lv++) {
  const P = B.armsIntegrated;
  P.slots(lv, P.line(lv), true).forEach(s => need('warrior', lv < 15 ? null : 'arms', s.id, false, 'воин ' + lv));
}
for (const r of Object.keys(B.RACES)) if (B.RACES[r].active) need('warrior', null, B.RACES[r].active, false, 'расовое');
assert.deepStrictEqual(missing, [], 'Skills without «когда»:\n' + missing.join('\n'));
for (const group of Object.keys(book.DATA)) for (const id of Object.keys(book.DATA[group])) assert(B.SKILLS[id], 'book entry for an unknown skill: ' + group + ':' + id);
for (const id of Object.keys(book.DATA.warrior)) assert(book.DATA.warrior[id].classic, 'warrior Classic note: ' + id);
console.log('Skill book: «когда» for ' + seen.size + ' skills across all classes, specs, training kits, talents and racials.');
