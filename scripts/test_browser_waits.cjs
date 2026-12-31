'use strict';
// A browser test waits for what must happen, never for as long as it usually takes (owner 2026-12-30: fast tests that do not break on a slow machine).
// The game's own time is played by later / play_until / play_for of scripts/browser_test_page.py; what is loaded or measured in real time is waited for with until.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert');
// Pauses in real time left where real time is the subject: smoothness, movements, sound. A number here may only go down.
const LEFT = { 'test_battle_smooth_browser.py': 3, 'test_live_battle_browser.py': 4, 'test_motion_browser.py': 16, 'test_sound_channels_browser.py': 4 };
const PAUSE = /\.wait_for_timeout\(|\btime\.sleep\(|\basyncio\.sleep\(/g;
const wrong = [];
let tests = 0;
fs.readdirSync(__dirname).filter(f => /^test_.*\.py$/.test(f)).forEach(f => {
  const n = (fs.readFileSync(path.join(__dirname, f), 'utf8').match(PAUSE) || []).length, may = LEFT[f] || 0; tests++;
  if (n > may) wrong.push(f + ': ' + n + ' pauses, allowed ' + may + ' — play the time of the game (later, play_until) or wait for the event (until)');
  if (n < may) wrong.push(f + ': only ' + n + ' pauses are left, write it down in LEFT instead of ' + may);
});
Object.keys(LEFT).forEach(f => { if (!fs.existsSync(path.join(__dirname, f))) wrong.push(f + ' is gone, take it out of LEFT'); });
assert.ok(tests > 100, 'the browser tests were found: ' + tests);
assert.deepEqual(wrong, [], wrong.join('\n'));
console.log('Browser tests wait for events: ' + tests + ' tests, pauses only in ' + Object.keys(LEFT).length);
