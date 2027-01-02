'use strict';
// PLAY-09 (owner play-test 2026-11-27): quest texts and tips must not promise more or other enemies than the fight spawns.
// Every encounter: a count word in the text/tip must not exceed the spawned enemies,
// and a named enemy type that is not in the spawned list must not be named in the tip (a zone clone such as hb_oracle counts by its name).
// Scope: encounter text and tip from the engine (script-05). Retellings (script-06) are covered by test_elwynn_dialogue_browser.py only for Eagan.
const assert = require('node:assert/strict');
const B = require('./lib_engine_load.cjs')();
const W = w => new RegExp('(?<!\\p{L})(?:' + w + ')(?!\\p{L})', 'iu'); // \b is ASCII-only in JS
const COUNT = [[W('три|трое|троих'), 3], [W('четыре|четверо'), 4], [W('пять|пятеро'), 5]];
const NAMED = [[/(?<!древа-)оракул/i, 'murlocOracle'], [/глаза мурлока/i, 'murloc']];
const bad = [];
for (const [k, e] of Object.entries(B.ENCOUNTERS)) {
  if (!Array.isArray(e.enemies) || !e.enemies.length) continue;
  for (const field of ['text', 'tip']) {
    const s = e[field] || '';
    for (const [re, n] of COUNT) if (re.test(s) && e.enemies.length < n) bad.push(`${k}.${field}: «${s}» but ${e.enemies.length} enemies`);
    for (const [re, id] of NAMED) if (re.test(s) && !e.enemies.some(x => x === id || x.startsWith(id) || (B.ENEMIES[x] && re.test(B.ENEMIES[x].name)))) bad.push(`${k}.${field}: «${s}» but no ${id}`);
  }
}
assert.deepEqual(bad, [], 'Quest texts out of step with spawned enemies:\n' + bad.join('\n'));
assert.deepEqual([...B.ENCOUNTERS.fargo.enemies], [], 'the Fargodeep Mine is explored (1.12), its guard is in the gather data');
// Owner 2027-01-01: nine quests of Sven showed a stub with the English name of the quest. What the player reads about a quest is Russian; only the word Classic, VII and 7:XT may stay.
const latin = [], fs = require('node:fs'), path = require('node:path');
const russian = (at, s) => { const w = String(s || '').replace(/<[^>]*>/g, ' ').replace(/(?<![A-Za-z])Classic(?![A-Za-z])/g, '').match(/[A-Za-z]+[a-z]|[a-z][A-Za-z]+/g); if (w) latin.push(`${at}: «${s}»`); };
for (const [k, e] of Object.entries(B.ENCOUNTERS)) for (const f of ['name', 'place', 'text', 'tip', 'verb']) russian(`${k}.${f}`, e[f]);
const data = JSON.parse(fs.readFileSync(path.join(__dirname, '../src/generated/quest-data.json'), 'utf8'));
for (const [k, d] of Object.entries(data.quests)) {
  russian(`${k}.npc`, d.quest.npc);
  (d.quest.goals || []).forEach((g, i) => russian(`${k}.goals[${i}]`, g.label));
  if (d.gather) { russian(`${k}.gather`, d.gather.name); russian(`${k}.gather`, d.gather.short); Object.values(d.gather.msg || {}).forEach(m => russian(`${k}.gather.msg`, m)); }
}
const part = fs.readFileSync(path.join(__dirname, '../src/scripts/script-06/290-quest-story-gather.js'), 'utf8');
const stories = [...part.slice(part.indexOf('function questStory('), part.indexOf('function questStoryHtml(')).matchAll(/^\s*(\w+): "([^"]*)"/gm)];
assert.ok(stories.length > 20, 'the retellings of questStory are read');
for (const [, k, s] of stories) russian(`${k}.story`, s);
assert.deepEqual(latin, [], 'English in the texts of quests:\n' + latin.join('\n'));
console.log('quest text counts: ok');
