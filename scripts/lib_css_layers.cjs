'use strict';
/* Declarations that lost on every screen of the browser tests (reports of measure_style_layers.py) and cannot win on another one:
   what beats them stands in no narrower @media, asks for no attribute or state the loser does not ask for, carries no class the code switches on and off,
   and is understood by every browser that understands the loser: height: 100vh under @supports (height: 100dvh) is the height of the older ones.
   node scripts/lib_css_layers.cjs REPORTS_DIR RULES_JSON '#create|#select' [--fix] - the third word limits the work to rules of these screens.
   With '[^|]*?' it takes all screens: then see in the code that every place which makes the class stands inside what beats it, and leave the rest out by --except=REGEXP. */
const fs = require('node:fs'), path = require('node:path'), { files, parse, split } = require('./lib_css_rules.cjs');
const SRC = path.resolve(__dirname, '../src');

function code(dir = SRC) { return fs.readdirSync(dir, { withFileTypes: true }).map(e => e.isDirectory() ? /assets$|generated|quests/.test(e.name) ? '' : code(path.join(dir, e.name)) : /\.(js|txt|html)$/.test(e.name) ? fs.readFileSync(path.join(dir, e.name), 'utf8') : '').join('\n'); }
/* Classes that come and go: classList.*('x'), and pieces glued to a class with a space: (on ? ' sel' : ''). */
function switched() { const t = code(), out = new Set(); for (const m of t.matchAll(/classList\.(?:add|remove|toggle|replace)\(([^)]*)\)/g)) for (const n of m[1].matchAll(/['"`]([\w-]+)['"`]/g)) out.add(n[1]); for (const m of t.matchAll(/['"`] ([a-zA-Z][\w-]*(?: [a-zA-Z][\w-]*)*) ?['"`]/g)) m[1].split(' ').forEach(n => out.add(n)); return out; }
const asks = s => new Set(s.match(/\[[^\]]*\]|:(?!:)[\w-]+/g) || []), classes = s => new Set((s.match(/\.[\w-]+/g) || []).map(x => x.slice(1)));

/* What older browsers skip: the value beaten by it is theirs. */
const NEWER = /[\d.](?:[dsl]v(?:h|w|min|max|b|i)|cq(?:w|h|i|b|min|max))\b|color-mix\(|oklch\(|oklab\(|light-dark\(/;

function losers(dir, rulesFile, scope) {
  const won = new Map(), lost = new Map(), base = k => k.slice(0, k.lastIndexOf('|')), many = new Set(), put = (m, k) => m.get(k) || m.set(k, new Map()).get(k);
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json'))) { const d = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    for (const [k, list] of Object.entries(d.won)) { if (!k.endsWith('|0')) many.add(base(k)); list.forEach(p => put(won, base(k)).set(p, 1)); }
    for (const [k, o] of Object.entries(d.lost)) { if (!k.endsWith('|0')) many.add(base(k)); for (const [p, by] of Object.entries(o)) { const s = put(lost, base(k)); if (!s.has(p)) s.set(p, new Set()); by.forEach(b => s.get(p).add(b)); } } }
  const seen = new Map(JSON.parse(fs.readFileSync(rulesFile, 'utf8')).map(r => [r.f + ' ' + r.i, r])), comes = switched(), within = new RegExp('^(' + scope + ')(?![\\w-])'), out = [], held = {};
  const beaters = new Map(); for (const f of files()) parse(fs.readFileSync(f, 'utf8'), f).forEach((rule, i) => { const r = seen.get(path.basename(f) + ' ' + i); if (r && r.key) { const k = r.key.split('|').slice(0, 2).join('|'); beaters.set(k, (beaters.get(k) || []).concat({ rule, own: r.own })); } });
  const newer = (b, p, mine) => (beaters.get(b.split('|').slice(0, 2).join('|')) || []).some(({ rule, own }) => own.some((l, n) => l.includes(p) && (rule.context.includes('@supports') || NEWER.test(rule.declarations[n].value) && !NEWER.test(mine))));
  const no = why => { held[why] = (held[why] || 0) + 1; return false; };
  for (const f of files()) parse(fs.readFileSync(f, 'utf8'), f).forEach((rule, i) => {
    const r = seen.get(path.basename(f) + ' ' + i); if (!r || !r.key || many.has(r.key) || !split(rule.selector).every(s => within.test(s))) return;
    const w = won.get(r.key) || new Map(), l = lost.get(r.key); if (!l) return;
    const context = r.key.split('|')[0], mine = split(rule.selector).map(s => [asks(s), classes(s)]);
    rule.declarations.forEach((d, n) => {
      const own = r.own[n].filter(p => !r.own.slice(n + 1).some(x => x.includes(p))); if (!own.length || !own.every(p => !w.has(p) && l.has(p))) return;
      const ok = own.every(p => [...l.get(p)].every(b => { const [c, s] = b.split('|'); if (c !== '' && c !== context) return no('a narrower @media beats it'); if (newer(b, p, d.value)) return no('what older browsers do not know beats it');
        return split(s).every(one => mine.every(([a, k]) => ([...asks(one)].every(x => a.has(x)) || no('an attribute or a state beats it')) && ([...classes(one)].every(x => k.has(x) || !comes.has(x)) || no('a class that comes and goes beats it')))); }));
      if (ok) out.push({ rule, declaration: d, by: [...new Set(own.flatMap(p => [...l.get(p)].map(b => b.split('|')[1])))] });
    });
  });
  return { out, held };
}
module.exports = { losers };

if (require.main === module) {
  const except = (process.argv.find(a => a.startsWith('--except=')) || '').slice(9), all = losers(process.argv[2], process.argv[3], process.argv[4]), held = all.held, out = all.out.filter(x => !except || !new RegExp(except).test(x.rule.selector)), byRule = new Map();
  for (const x of out) { const s = byRule.get(x.rule) || byRule.set(x.rule, new Set()).get(x.rule); s.add(x.declaration); if (process.argv.includes('--list')) console.log(path.basename(x.rule.file) + ' ' + (x.rule.context && '[' + x.rule.context + '] ') + x.rule.selector.slice(0, 90) + ' { ' + x.declaration.name + ': ' + x.declaration.value.slice(0, 40) + ' }  <- ' + x.by[0].slice(0, 100)); }
  const whole = [...byRule].filter(([r, s]) => s.size === r.declarations.length).length;
  console.log(out.length + ' declarations always lose, ' + whole + ' rules whole; left alone:', held);
  if (process.argv.includes('--fix')) {
    const cuts = new Map(); for (const [r, s] of byRule) { const c = cuts.get(r.file) || cuts.set(r.file, []).get(r.file); if (s.size === r.declarations.length) c.push([r.start, r.end]); else for (const d of s) c.push([d.start, d.end]); }
    for (const [f, list] of cuts) { let t = fs.readFileSync(f, 'utf8'); for (let [a, b] of list.sort((p, q) => q[0] - p[0])) { while (/[ \t]/.test(t[b] || '')) b++; if (/^[ \t]*$/.test(t.slice(t.lastIndexOf('\n', a - 1) + 1, a)) && t[b] === '\n') { a = t.lastIndexOf('\n', a - 1) + 1; b++; } t = t.slice(0, a) + t.slice(b); } fs.writeFileSync(f, t.replace(/^[ \t]*@media[^{}]*\{\s*\}[ \t]*\n/gm, '')); }
  }
}
