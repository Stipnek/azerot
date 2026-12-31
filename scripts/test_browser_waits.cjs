'use strict';
// A browser test waits for what must happen, never for as long as it usually takes (owner 2026-12-30: fast tests that do not break on a slow machine).
// The game's own time is played by later / play_until / play_for of scripts/browser_test_page.py; what is loaded or measured in real time is waited for with until.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert');
// Pauses in real time left where real time is the subject: smoothness, movements, sound. A number here may only go down.
const LEFT = { 'test_live_battle_browser.py': 4, 'test_motion_browser.py': 16, 'test_sound_channels_browser.py': 4 };
// Tests that open a page in real time, each with its reason; every other one takes game_clock, where a fight and a road stand while the test is thinking.
const REAL = {
  'test_combined_preview.py': 'the start of the published page', 'test_entry_preview.py': 'the entry screen and its loading', 'test_root_loader_browser.py': 'the loader of the site',
  'test_hero_layout.py': 'the look of a page that stands', 'test_world_content_snapshot.py': 'reads data only', 'test_world_map_saves.py': 'reads saves only',
  'test_live_battle_browser.py': 'the smoothness of a fight', 'test_motion_browser.py': 'the movements of windows', 'test_redraw_browser.py': 'the number of redraws',
  'test_skill_sounds_play_browser.py': 'sound', 'test_sound_channels_browser.py': 'sound'
};
const PAUSE = /\.wait_for_timeout\(|\btime\.sleep\(|\basyncio\.sleep\(/g;
const wrong = [];
let tests = 0;
fs.readdirSync(__dirname).filter(f => /^test_.*\.py$/.test(f)).forEach(f => {
  const text = fs.readFileSync(path.join(__dirname, f), 'utf8'), clock = /\bgame_clock\(/.test(text), n = (text.match(PAUSE) || []).length, may = LEFT[f] || 0; tests++;
  if (n > may) wrong.push(f + ': ' + n + ' pauses, allowed ' + may + ' — play the time of the game (later, play_until) or wait for the event (until)');
  if (/\.new_page\(/.test(text) && !clock && !REAL[f]) wrong.push(f + ': opens a page without game_clock — its fights depend on the speed of the machine');
  if (clock && REAL[f]) wrong.push(f + ': is on game_clock now, take it out of REAL');
  if (n < may) wrong.push(f + ': only ' + n + ' pauses are left, write it down in LEFT instead of ' + may);
});
Object.keys(REAL).concat(Object.keys(LEFT)).forEach(f => { if (!fs.existsSync(path.join(__dirname, f))) wrong.push(f + ' is gone, take it out of LEFT and REAL'); });
assert.ok(tests > 100, 'the browser tests were found: ' + tests);
assert.deepEqual(wrong, [], wrong.join('\n'));
console.log('Browser tests wait for events: ' + tests + ' tests, pauses only in ' + Object.keys(LEFT).length);
