'use strict';
// How many summons each goal of the collection takes: node docs/evidence/summons-2026-12-27/summons.cjs [runs]
// Weights, price, steps of stars and rarity are those of the game: script-06/010 (RAR, PULL_COST) and script-06/190 (tavPullResolved).
const path = require('node:path'), fs = require('node:fs'), R = path.resolve(__dirname, '../../..') + '/';
const B = require(R + 'scripts/lib_engine_load.cjs')(), src = fs.readFileSync(R + 'src/scripts/script-06/010-state-records.js', 'utf8');
const W = [...src.slice(src.indexOf('const RAR'), src.indexOf('];', src.indexOf('const RAR'))).matchAll(/w: (\d+)/g)].map(m => +m[1]);
const COST = +src.match(/PULL_COST = (\d+)/)[1], LEG = JSON.parse(src.match(/HERO_NAMES_LEG=(\[.*?\]);/)[1]).length;
const CLS = Object.keys(B.CLASSES), lines = [];
CLS.forEach(c => Object.keys(B.CLASSES[c].specs).forEach((s, i, a) => lines.push({ c, p: 1 / CLS.length / a.length })));
const heroes = [];                       // every hero of the collection: rarity he drops with, chance inside this rarity
for (let r = 0; r < 4; r++) lines.forEach(l => heroes.push({ r, p: l.p }));
for (let i = 0; i < LEG; i++) heroes.push({ r: 4, p: 1 / LEG });
const top = h => 6 + 5 * (4 - h.r);      // copies to legendary with five stars: the hero himself, five stars, then five more a rarity
const orange = h => h.r === 4 ? 1 : 7 + 5 * (3 - h.r); // copies to legendary rarity
const by = [0, 1, 2, 3, 4].map(r => heroes.map((h, i) => i).filter(i => heroes[i].r === r));
const RULES = { before: {}, pity: { pity: 50, fresh: true }, game: { game: true } }; // before — the game until 2026-12-27, game — src/core/summon.js
const SUMMON = eval(fs.readFileSync(R + 'src/core/summon.js', 'utf8')), LINES = SUMMON.lines(B.CLASSES, JSON.parse(src.match(/HERO_NAMES_LEG=(\[.*?\]);/)[1]));
const place = new Map(LINES.map(l => [l, 0])); { const next = [0, 1, 2, 3, 4].map(r => by[r][0]); LINES.forEach(l => place.set(l, next[l.br]++)); }
const state = (h, c) => !c ? null : c - 1 <= 5 ? { r: h.r, k: c - 1 } : { r: h.r + Math.ceil((c - 6) / 5), k: (c - 7) % 5 + 1 };
function pick(list) { let s = 0; for (const i of list) s += heroes[i].p; let x = Math.random() * s; for (const i of list) { x -= heroes[i].p; if (x < 0) return i; } return list[list.length - 1]; }
function run(rule) {
  const n = heroes.map(() => 0), at = {}, left = { all: heroes.length, legends: LEG, legStars: LEG, orange: heroes.length, max: heroes.length };
  let since = 0, dry = 0, back = 0, spent = 0;
  for (let pull = 1; left.max && pull < 200000; pull++) {
    let x = Math.random() * 100, r = 0; while (r < 4 && (x -= W[r]) >= 0) r++;
    since++; if (rule.pity && since >= rule.pity) r = 4; if (r === 4) since = 0;
    let list = by[r];
    if (rule.fresh && r === 4) { const f = list.filter(i => !n[i]); if (f.length) list = f; }
    let i;
    if (rule.game) { const l = SUMMON.roll(W, LINES, x => state(heroes[place.get(x)], n[place.get(x)]), dry, Math.random); i = place.get(l); dry = l.br === 4 ? 0 : SUMMON.clean(dry + 1); } else i = pick(list);
    const h = heroes[i]; spent += COST;
    if (n[i] >= top(h)) { spent -= 25; back++; continue; }
    n[i]++;
    const hit = k => { if (!--left[k]) at[k] = [pull, spent]; };
    if (n[i] === 1) { hit('all'); if (h.r === 4) hit('legends'); }
    if (n[i] === orange(h)) hit('orange');
    if (n[i] === top(h)) { hit('max'); if (h.r === 4) hit('legStars'); }
  }
  at.back = back; return at;
}
const N = +process.argv[2] || 400, q = (a, p) => a.slice().sort((x, y) => x - y)[Math.floor(a.length * p)];
console.log('heroes', heroes.length, 'copies without a single waste', heroes.reduce((s, h) => s + top(h), 0), 'weights', W.join('/'), 'price', COST);
for (const [name, rule] of Object.entries(RULES)) {
  const runs = Array.from({ length: N }, () => run(rule));
  for (const k of ['legends', 'all', 'legStars', 'orange', 'max']) { const p = runs.map(r => r[k][0]), s = runs.map(r => r[k][1]); console.log(name, k, 'pulls half', q(p, .5), '90%', q(p, .9), 'stones half', q(s, .5)); }
}
