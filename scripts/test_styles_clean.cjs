'use strict';
/* No style that can never show (owner 2026-12-29: «удали лишнее»): a rule for a class or an id named nowhere, a declaration that a later one with the
   same selector and @media always beats. What to do when it fails: node scripts/lib_css_rules.cjs lists them, --fix removes them;
   then compare the screens before and after with scripts/compare_styles.py. */
const assert = require('node:assert/strict'), { parse, findings, files, changed } = require('./lib_css_rules.cjs');

/* the reader itself */
const rules = parse('/* a{b:c} */ .a:is(.b, .c) > i, [x="{;"] { COLOR: red !important; background: url(a;b.png) no-repeat; --Own: 1 }\n@media (min-width: 1px) { .d::before { content: "}"; } }\n@keyframes k { 0% { top: 0 } }', 'x');
assert.deepEqual(rules.map(r => [r.context, r.selector, r.declarations.map(d => [d.name, d.value, d.important])]), [
  ['', '.a:is(.b, .c) > i, [x="{;"]', [['color', 'red', true], ['background', 'url(a;b.png) no-repeat', false], ['--Own', '1', false]]],
  ['@media (min-width: 1px)', '.d::before', [['content', '"}"', false]]]]);
assert.deepEqual(changed('<style>.a{top:0}.b{top:0}</style>', '<style>.a{top:0}.b{top:1px}</style>'), ['.b']);

const all = files().flatMap(f => parse(require('node:fs').readFileSync(f, 'utf8'), f)); assert.ok(all.length > 1500, 'the styles are read: ' + all.length);
const list = findings();
assert.deepEqual(list.map(x => x.rule.file.replace(/.*\//, '') + ': ' + (x.selectors || [x.rule.selector]).join(', ') + (x.declaration ? ' { ' + x.declaration.name + ' }' : '') + ': ' + x.why), []);
console.log('Styles are clean: ' + all.length + ' rules, each names something the game has, none is beaten by its own repeat.');
