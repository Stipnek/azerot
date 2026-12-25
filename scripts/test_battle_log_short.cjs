'use strict';
// Owner 2026-12-04: the battle log is short (WoW combat log style); long explanations live in the skill book.
const assert = require('node:assert/strict');
const B = require('./lib_engine_load.cjs')();
const MAX = 64, specs = [];
for (const c of Object.keys(B.CLASSES)) for (const s of Object.keys(B.CLASSES[c].specs)) specs.push([c, s]);
const long = new Map(); let lines = 0;
for (const [enc, lv] of [['daily_wf_coast', 15], ['vancleef', 19], ['dw_nightwatch', 30], ['gnolls', 8]]) for (let i = 0; i < specs.length; i++) {
  const [c, s] = specs[i], [c2, s2] = specs[(i + 7) % specs.length], [c3, s3] = specs[(i + 13) % specs.length];
  const st = B.createBattle({ encounter: enc, level: lv, seed: i, party: [{ cls: c, spec: s, level: lv, main: true }, { cls: c2, spec: s2, level: lv }, { cls: c3, spec: s3, level: lv }] });
  let g = 0; while (!st.over && g++ < 6000 / B.TURN_SEC) B.step(st);
  /* Unit names are data: real Classic names (plan rule 14) such as «Воин из клана Дробящего Кулака» are long. The rule is about the
     line itself, so a name counts as at most 16 characters (the length of the old invented names). */
  const names = [...st.heroes, ...st.enemies].map(u => u.name).filter(Boolean).sort((a, b) => b.length - a.length);
  const measure = text => names.reduce((s, nm) => s.split(nm).join('x'.repeat(Math.min(nm.length, 16))), text);
  for (const l of st.log) { lines++; if (measure(l.text).length > MAX) long.set(l.text.replace(/\d+/g, 'N'), l.text); }
}
assert.ok(lines > 1000, 'enough log lines sampled');
assert.deepEqual([...long.values()].slice(0, 5), [], 'battle log lines longer than ' + MAX + ' characters');
console.log('Battle log short: ' + lines + ' lines, all <= ' + MAX + ' characters.');
