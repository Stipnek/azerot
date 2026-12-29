'use strict';
/* The styles of the game as rules, and what of them can never show (test_styles_clean.cjs):
   - a selector with a class or an id that is named nowhere in the code or the page (names glued from pieces, like 'edge-' + side, count as named);
   - a declaration with the same selector and the same @media as a later one of the same property: the later one always wins.
   node scripts/lib_css_rules.cjs prints the list, with --fix removes it from the sources. After --fix compare the screens: scripts/compare_styles.py. */
const fs = require('node:fs'), path = require('node:path');
const ROOT = path.resolve(__dirname, '..'), SRC = path.join(ROOT, 'src');

/* The files in the order in which the page holds them (template.html). */
function files() {
  return [...fs.readFileSync(path.join(SRC, 'template.html'), 'utf8').matchAll(/__AZEROT_CSS_BLOCK_([0-9]+)__/g)].map(m => path.join(SRC, m[1] === '1' ? 'styles.css' : 'styles-' + m[1] + '.css'));
}
/* Comments become spaces, so places stay; strings and url() are kept. */
function blank(css) { return css.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|url\([^)]*\)|\/\*[\s\S]*?\*\//g, m => m.startsWith('/*') ? m.replace(/[^\n]/g, ' ') : m); }
/* End of a piece: the first of the stop signs outside strings and brackets. */
function until(t, i, stops) {
  for (let deep = 0; i < t.length; i++) {
    const c = t[i];
    if (c === '"' || c === "'") { for (i++; t[i] !== c; i++) if (t[i] === '\\') i++; continue; }
    if (deep === 0 && stops.includes(c)) return i;
    if (c === '(' || c === '[') { if (/url$/.test(t.slice(Math.max(0, i - 3), i)) && !/["']/.test(t[i + 1])) { i = t.indexOf(')', i); continue; } deep++; }
    if (c === ')' || c === ']') deep--;
  }
  return i;
}
function parse(css, file) {
  const t = blank(css), rules = [];
  (function block(i, end, context) {
    while (i < end) {
      while (i < end && /[\s;]/.test(t[i])) i++;
      if (i >= end) return;
      const start = i, open = until(t, i, '{;'), head = t.slice(start, open).trim().replace(/\s+/g, ' ');
      if (t[open] !== '{') { i = open + 1; continue; } /* @import, @charset */
      let close = open + 1; for (let deep = 1; ; close++) { close = until(t, close, '{}'); if (close >= t.length) throw new Error('Unclosed rule in ' + file + ': ' + head); deep += t[close] === '{' ? 1 : -1; if (!deep) break; }
      if (/^@(media|supports|container|layer)/.test(head)) block(open + 1, close, context.concat(head));
      else if (head[0] !== '@') rules.push({ file, context: context.join(' & '), selector: head, start, open, end: close + 1, declarations: declarations(open + 1, close) });
      i = close + 1;
    }
  })(0, t.length, []);
  function declarations(i, end) {
    const list = [];
    while (i < end) {
      while (i < end && /[\s;]/.test(t[i])) i++;
      if (i >= end) break;
      const stop = Math.min(end, until(t, i, ';')), text = t.slice(i, stop), at = text.indexOf(':'), value = text.slice(at + 1).trim();
      if (text.includes('{')) throw new Error('Nested rule in ' + file + ': ' + text.slice(0, 80));
      list.push({ name: at < 0 ? '' : text.slice(0, at).trim().replace(/^(?!--).*/, s => s.toLowerCase()), value: value.replace(/\s*!important$/, ''), important: /!important$/.test(value), start: i, end: Math.min(end, stop + 1) });
      i = stop + 1;
    }
    return list;
  }
  return rules;
}
function split(selector) { const out = []; for (let i = 0; i < selector.length;) { const j = until(selector, i, ','); out.push(selector.slice(i, j).trim()); i = j + 1; } return out; }

/* Everything that may name a class or an id: scripts, shared modules, the page, the entry screen, data. */
function code() {
  const out = [];
  (function walk(dir) { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const f = path.join(dir, e.name); if (e.isDirectory()) { if (!/^(assets|html-assets|css-assets)$/.test(e.name)) walk(f); } else if (/\.(js|txt|html|json)$/.test(e.name)) out.push(fs.readFileSync(f, 'utf8')); } })(SRC);
  out.push(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'));
  return out.join('\n');
}
function namer() {
  const text = code(), words = new Set(text.match(/[A-Za-z_][\w-]*/g)), cut = new Set((text.match(/[\w-]+(?=['"`]|\$\{)/g) || []).filter(w => w.length > 1)), tail = new Set([...text.matchAll(/(?:['"`]|\})([\w-]*-[\w-]+)/g)].map(m => m[1]));
  return function (name) {
    if (words.has(name)) return true;
    for (let i = 2; i < name.length; i++) if (cut.has(name.slice(0, i)) && (/[-_]/.test(name[i - 1]) || /\d/.test(name[i]))) return true; /* 'edge-' + side, 'lv' + n */
    for (let i = 1; i < name.length; i++) if (name[i] === '-' && tail.has(name.slice(i))) return true; /* key + '-big' */
    return false;
  };
}
/* Names a selector needs: those inside :not(), :is(), :where() and :has() are left alone. */
function needs(selector) { let s = selector.replace(/"[^"]*"|'[^']*'/g, '""'), was; do { was = s; s = s.replace(/:(?:not|is|where|has|nth-child|nth-last-child)\([^()]*\)|\[[^\]]*\]/g, ''); } while (s !== was); return s.includes('(') ? [] : (s.match(/[.#][A-Za-z_][\w-]*/g) || []).map(x => x.slice(1)); }
/* A value that an old browser may not know: what stands before it is its fallback. */
const NEW = /\d(dvh|svh|lvh|dvw|cqw|cqh|cqi|cqmin)\b|color-mix|oklch|\bclamp\(|\bmin\(|\bmax\(|env\(|-webkit-|image-set|anchor|\bsubgrid|\bfit-content|\bstretch\b|\blh\b/;
const COVERS = { margin: ['margin-top', 'margin-right', 'margin-bottom', 'margin-left'], padding: ['padding-top', 'padding-right', 'padding-bottom', 'padding-left'], inset: ['top', 'right', 'bottom', 'left'], overflow: ['overflow-x', 'overflow-y'], gap: ['row-gap', 'column-gap'],
  background: ['background-color', 'background-image', 'background-position', 'background-size', 'background-repeat', 'background-origin', 'background-clip', 'background-attachment'], flex: ['flex-grow', 'flex-shrink', 'flex-basis'], outline: ['outline-width', 'outline-style', 'outline-color'],
  'border-radius': ['border-top-left-radius', 'border-top-right-radius', 'border-bottom-right-radius', 'border-bottom-left-radius'] };

function findings() {
  const rules = files().flatMap(f => parse(fs.readFileSync(f, 'utf8'), f)), named = namer(), out = [], won = new Map();
  for (const r of rules) {
    const list = split(r.selector), dead = list.filter(s => needs(s).some(n => !named(n)));
    if (dead.length) out.push({ why: 'named nowhere: ' + [...new Set(dead.flatMap(needs).filter(n => !named(n)))].join(', '), rule: r, selectors: dead, all: dead.length === list.length });
  }
  const gone = new Set(out.filter(x => x.all).map(x => x.rule));
  for (const r of [...rules].reverse()) {
    if (gone.has(r) || /::?-(webkit|moz)/.test(r.selector)) continue;
    const key = r.context + '|' + split(r.selector).sort().join(','), later = won.get(key) || won.set(key, new Map()).get(key);
    for (const d of [...r.declarations].reverse()) {
      const w = later.get(d.name);
      if (w && w.important >= d.important) out.push({ why: 'overridden by ' + w.name + ': ' + w.value.slice(0, 60), rule: r, declaration: d });
      else if (!NEW.test(d.value) && !(w && !w.important && d.important)) [d.name, ...(COVERS[d.name] || [])].forEach(n => later.set(n, d));
    }
  }
  return out;
}
/* Selectors whose rules are not the same in two pages: every element a change of styles can touch (compare_styles.py). */
function changed(oldPage, newPage) {
  const bag = html => { const m = new Map(); [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].forEach(s => parse(s[1], 'page').forEach(r => { const k = r.context + '|' + r.selector + '|' + r.declarations.map(d => d.name + ':' + d.value + d.important).join(';'); m.set(k, { n: ((m.get(k) || {}).n || 0) + 1, r }); })); return m; };
  const a = bag(oldPage), b = bag(newPage), out = new Set();
  for (const [x, y] of [[a, b], [b, a]]) for (const [k, v] of x) if ((y.get(k) || {}).n !== v.n) split(v.r.selector).forEach(s => out.add(s));
  return [...out];
}
module.exports = { files, parse, findings, split, changed };

if (require.main === module && process.argv[2] === '--changed') console.log(JSON.stringify(changed(fs.readFileSync(process.argv[3], 'utf8'), fs.readFileSync(process.argv[4], 'utf8'))));
else if (require.main === module) {
  const list = findings(), rel = f => path.relative(ROOT, f);
  for (const x of list) console.log(rel(x.rule.file) + '  ' + (x.rule.context ? '[' + x.rule.context.slice(0, 50) + '] ' : '') + (x.selectors || [x.rule.selector]).join(', ').slice(0, 110) + (x.declaration ? ' { ' + x.declaration.name + ': ' + x.declaration.value.slice(0, 50) + ' }' : '') + '  — ' + x.why);
  if (process.argv.includes('--fix')) {
    const cuts = new Map(), cut = (f, a, b, put = '') => { if (!cuts.has(f)) cuts.set(f, []); cuts.get(f).push([a, b, put]); }, left = new Map();
    for (const x of list) {
      const r = x.rule;
      if (x.all) cut(r.file, r.start, r.end);
      else if (x.selectors) cut(r.file, r.start, r.open, split(r.selector).filter(s => !x.selectors.includes(s)).join(', ') + ' ');
      else left.set(r, (left.get(r) || new Set()).add(x.declaration));
    }
    for (const [r, set] of left) if (set.size === r.declarations.length) { const c = cuts.get(r.file); if (c) cuts.set(r.file, c.filter(k => k[0] !== r.start)); cut(r.file, r.start, r.end); } else for (const d of set) cut(r.file, d.start, d.end);
    for (const [f, list] of cuts) {
      let t = fs.readFileSync(f, 'utf8');
      for (let [a, b, put] of list.sort((p, q) => q[0] - p[0])) { if (!put) { while (/[ \t]/.test(t[b] || '')) b++; if (/^[ \t]*$/.test(t.slice(t.lastIndexOf('\n', a - 1) + 1, a)) && t[b] === '\n') { a = t.lastIndexOf('\n', a - 1) + 1; b++; } } t = t.slice(0, a) + put + t.slice(b); }
      fs.writeFileSync(f, t);
    }
  }
  console.log(list.length + ' findings');
}
