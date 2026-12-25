'use strict';
/* Slice 1 step 3 sector 6 (В96): battle summary rules on the real assembled code (script-06 SLICE1_SUMMARY block) and the real engine.
   For every hero and pet the per-skill rows add up to h.stats (damage, healing, damage taken); every hero death is listed once, in order,
   with the enemy ability that dealt the last hit and the turn; periodic ticks are named after their effect (no generic «со временем»
   when the effect is known); uses are counted once per cast even though the battle screen applies a turn in two parts. */
const assert = require('node:assert/strict');
const vm = require('node:vm');
const load = require('./lib_engine_load.cjs');
const B = load();
const src = load.source('src/scripts/script-06.txt');
const a = src.indexOf('  /* SLICE1_SUMMARY_BEGIN'), z = src.indexOf('  /* SLICE1_SUMMARY_END */');
assert.ok(a > 0 && z > a, 'summary block present');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const icon = d => d && d.name ? '<i data-ic="' + esc(d.azIconKey || d.name) + '"></i>' : '';
const secTxt = s => s + ' с';
const ctx = vm.createContext({ B, secTxt, st: null, bd: {}, esc, AZ_ASSET_REGISTRY: { assets: {} }, console,
  wowIcon: icon, cardEffIcon: d => icon(d), autoEventIcon: e => icon({ name: e.name }), presentationAuto: () => ({ name: 'pet' }), unitBadge: u => '<b>' + esc(u.cls) + '</b>' });
vm.runInContext(src.slice(a, z) + '\nthis.api={trackBd,bdHtml,bdMeterHtml,bdDeathsHtml,get deaths(){return bdDeaths},reset(){bd={};this.bd=bd;bdDeaths=[];bdLast={};bdTab="dmg"},get bd(){return bd},setTab(t){bdTab=t}};', ctx);
const api = ctx.api;
for (const k of ['bd-attack', 'bd-dmg', 'bd-heal', 'bd-taken', 'bd-dot', 'bd-hot', 'bd-other'])
  assert.match(ctx.AZ_ASSET_REGISTRY.assets['effect:' + k].url, /^https:\/\/wow\.zamimg\.com\/images\/wow\/icons\/large\/[a-z0-9_]+\.jpg$/, 'WoW icon for ' + k);

/* the battle screen applies a hero turn in two parts (auto-attack, then the skill), each with the act event: the same split as the display parts (script-06/170) */
function parts(evs) {
  const i = evs.findIndex(e => e.t === 'act'); if (i === -1) return [evs];
  const rest = evs.slice(i + 1), ai = rest.findIndex(e => e.t === 'auto'); if (ai === -1) return [evs];
  const si = rest.findIndex((e, j) => j > ai && e.t === 'skill'); if (si === -1) return [evs];
  return [evs.slice(0, i + 1).concat(rest.slice(0, si)), [evs[i]].concat(rest.slice(si))];
}
const sum = m => Object.values(m || {}).reduce((s, r) => s + r.v, 0);
const runs = [
  ['hogger', 6, [['warrior', 'prot'], ['priest', 'holy'], ['mage', 'fire']]],
  ['hogger', 9, [['warlock', 'affliction'], ['druid', 'resto'], ['rogue', 'combat']]],
  ['vancleef', 19, [['warrior', 'prot'], ['priest', 'holy'], ['warlock', 'affliction'], ['hunter', 'bm'], ['mage', 'fire']]],
  ['dw_nightwatch', 30, [['paladin', 'prot'], ['druid', 'resto'], ['warrior', 'arms']]],
  ['vancleef', 15, [['warrior', 'prot'], ['priest', 'holy'], ['mage', 'fire']]], /* too early for three: losses (since the tank pulls first the others win) */
];
let losses = 0, wins = 0, deaths = 0, ticks = 0;
for (const [enc, lv, party] of runs) for (let seed = 0; seed < 6; seed++) {
  const st = B.createBattle({ encounter: enc, level: lv, main: party[0][0], seed: seed * 7919 + 31,
    party: party.map(([cls, spec], i) => ({ cls, spec, level: lv, main: i === 0, pet: cls === 'hunter' ? 'wolf' : cls === 'warlock' ? 'imp' : undefined })) });
  ctx.st = st; api.reset();
  const order = []; let casts = {};
  let g = 0;
  while (!st.over && g++ < 6000) {
    const evs = B.step(st);
    evs.forEach(e => { if (e.t === 'death') { const u = B.byId(st, e.id); if (u && u.side === 'hero' && !u.dummy && !order.includes(e.id)) order.push(e.id); }
      if (e.t === 'skill' || e.t === 'auto') casts[e.src] = (casts[e.src] || 0) + 1; if ((e.dot || e.hot) && e.fx) ticks++; });
    parts(evs).forEach(p => api.trackBd(p));
  }
  if (st.result === 'win') wins++; else losses++;
  const where = enc + ' ' + lv + ' seed ' + seed;
  for (const u of st.heroes.concat(st.pets || [])) {
    const h = api.bd[u.id] || {};
    for (const k of ['dmg', 'heal', 'taken']) assert.equal(Math.round(sum(h[k])), Math.round(u.stats[k] || 0), where + ': ' + u.name + ' ' + k + ' rows add up to stats');
    const uses = Object.values(h.uses || {}).reduce((s, r) => s + r.n, 0);
    assert.equal(uses, casts[u.id] || 0, where + ': ' + u.name + ' uses (skills and auto-attacks) counted once each');
    for (const k of ['dmg', 'heal']) for (const n of Object.keys(h[k] || {})) assert.ok(!/со временем/.test(n), where + ': unnamed periodic row ' + n);
  }
  assert.deepEqual(Array.from(api.deaths, d => d.id), order, where + ': deaths in order, once each');
  deaths += order.length;
  api.deaths.forEach(d => { assert.ok(d.at >= 0 && d.at <= Math.round(st.sec) + 6, where + ': death second'); assert.ok(d.by && d.nm && d.icon && d.amt > 0, where + ': cause of death ' + JSON.stringify(d)); });
  for (const t of ['dmg', 'heal', 'taken']) { api.setTab(t); const html = api.bdMeterHtml(); assert.match(html, /data-bdtab="dmg"[^>]*aria-pressed="(true|false)"/); assert.ok(html.includes('aria-pressed="true"'), 'active tab'); }
  if (api.deaths.length) assert.match(api.bdDeathsHtml(), /<li class="first">/, where + ': first death highlighted');
  else assert.equal(api.bdDeathsHtml(), '', where + ': no deaths block when nobody fell');
}
assert.ok(losses > 0 && wins > 0, 'both outcomes covered: ' + wins + ' wins, ' + losses + ' losses');
assert.ok(deaths > 0 && ticks > 0, 'deaths and named periodic ticks covered');
console.log('Battle summary passed: ' + (wins + losses) + ' fights (' + wins + ' wins, ' + losses + ' losses), ' + deaths + ' deaths with cause, rows add up to stats.');
