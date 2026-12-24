'use strict';
// Shared interface parts (owner 2026-12-24): a button (.btn, .go), a tab (.ui-tab), a close cross (.ui-close) and a bar (.ui-bar) look the same in the whole game.
// Their look lives in one chapter of src/styles.css; window styles keep only the layout. Fonts: --ui-title and --ui-text, plus Philosopher for battle numbers.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const src = path.join(__dirname, '../src'), read = f => fs.readFileSync(path.join(src, f), 'utf8');
const CHAPTER = 'ОБЩИЕ ДЕТАЛИ ИНТЕРФЕЙСА', LOOK = /^(background(?!-(size|position|blend-mode))|border(?!-(collapse|spacing))|box-shadow|color|font-family|text-shadow|-webkit-text-fill-color)/;
const styles = fs.readdirSync(src).filter(f => /^styles(-\d+)?\.css$/.test(f));
const scripts = fs.readdirSync(path.join(src, 'scripts')).flatMap(f => {
  const p = path.join(src, 'scripts', f);
  return fs.statSync(p).isDirectory() ? fs.readdirSync(p).map(x => 'scripts/' + f + '/' + x) : /^script-(0[5-9]|1\d)\.txt$/.test(f) && fs.statSync(p).size < 1e6 ? ['scripts/' + f] : [];
});
const code = ['template.html', ...scripts].map(f => [f, read(f)]);

// Names (class or id) that the markup gives to shared parts: <button class="btn az-x" id="y"> makes .az-x and #y parts too.
const PART = /\b(btn|go|ui-tab|ui-close|ui-bar)\b/, names = new Set(['.btn', '.go', '.ui-tab', '.ui-close', '.ui-bar']);
for (const [, t] of code) {
  for (const m of t.matchAll(/<(?:button|div)\b[^>]*?class="([^"']*)["'][^>]*/g)) {
    if (!PART.test(m[1])) continue;
    m[1].split(/\s+/).filter(Boolean).forEach(c => names.add('.' + c));
    const id = /\bid="([\w-]+)"/.exec(m[0]); if (id) names.add('#' + id[1]);
  }
  for (const m of t.matchAll(/className\s*=\s*'([\w -]+)'/g)) if (PART.test(m[1])) m[1].split(/\s+/).forEach(c => names.add('.' + c));
}
assert(names.has('#cr-go') && names.has('.az-equip-action') && names.has('.xpbar'), 'the names of shared parts are read from the markup');

function strip(css) { return css.replace(/\/\*[\s\S]*?\*\//g, ''); }
function rules(css) { return [...strip(css).matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m => [m[1].trim(), m[2]]); }
function hits(selector) {
  const last = selector.trim().split(/[\s>+~]+(?![^(]*\))/).pop().replace(/:not\([^)]*\)/g, '');
  if (/::(before|after)/.test(last)) return false;
  return (last.match(/[.#][\w-]+/g) || []).some(n => names.has(n));
}
const bad = [];
function check(file, css) {
  for (const [sel, body] of rules(css)) {
    const part = sel.split(',').filter(hits); if (!part.length) continue;
    for (const d of body.split(';')) { const p = d.split(':')[0].trim().toLowerCase(); if (LOOK.test(p)) bad.push(file + ': ' + part[0].trim() + ' { ' + d.trim().slice(0, 60) + ' }'); }
  }
}
const main = read('styles.css'), from = main.indexOf('/* ' + CHAPTER), to = main.indexOf('/* конец общих деталей */');
assert(from > 0 && to > from, 'src/styles.css has the chapter «' + CHAPTER + '»');
check('styles.css', main.slice(0, from) + main.slice(to));
styles.filter(f => f !== 'styles.css').forEach(f => check(f, read(f)));
for (const [f, t] of code) for (const m of t.matchAll(/textContent\s*=\s*\n?\s*((?:'(?:[^'\\\n]|\\.)*'\s*(?:\/\*[^\n]*?\*\/)?\s*\+?\s*(?:[A-Z]\.\w+\s*\+\s*)?)+)/g)) if (m[1].includes('{')) check(f, m[1].replace(/'\s*(?:\/\*[^\n]*?\*\/)?\s*\+\s*(?:([A-Z]\.\w+)\s*\+\s*)?'/g, '$1'));
assert.deepEqual(bad, [], 'a window restyles a shared part; change the chapter «' + CHAPTER + '» of src/styles.css instead');

// Two fonts for the whole game.
const fonts = [];
for (const [f, t] of [...styles.map(f => [f, read(f)]), ...code]) for (const m of strip(t).matchAll(/(?<![\w-])font(?:-family)?\s*:\s*([^;}\n'`]*(?:'[\w ]+'[^;}\n]*)?)/g)) if (/Georgia|Arial|system-ui|Palatino|Times|Verdana|Tahoma|monospace/.test(m[1]) && !/Trebuchet/.test(m[1])) fonts.push(f + ': ' + m[0].slice(0, 80));
assert.deepEqual(fonts, [], 'use var(--ui-text) or var(--ui-title)');
console.log('Shared interface parts: ' + names.size + ' names, one look for buttons, tabs, crosses and bars; two fonts');
