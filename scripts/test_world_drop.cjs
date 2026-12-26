'use strict';
// LOOT-05: loot of the ordinary enemies by the Classic 1.12 tables (scripts/build_world_loot.py), items with random suffixes, the receipt after a fight.
const vm = require('node:vm'), assert = require('node:assert/strict'), L = require('./lib_engine_load.cjs'), B = L();
const source = L.source('src/scripts/script-06.txt'), W = B.WORLD_LOOT;
const cut = (a, b) => { const i = source.indexOf(a), j = source.indexOf(b, i); assert.ok(i >= 0 && j > i, 'anchor ' + a); return source.slice(i, j); };
const helper = cut('  const gearItems=', '  function hasMorbentsBane(') + cut('  function azItemReceiptHtml(', '  function turnIn(') + cut('  const worldDropReceipts', '  function creditBattleCoins(');
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
let n = 0; const ok = (name, f) => { f(); n++; console.log('ok ' + name); };
function fixture(level) {
  const h = { cls: 'warrior', level: level || 20, items: {}, gear: {} }, saved = [], c = { B, S: { hero: h }, h, saved, hLevel: () => h.level, save: () => { saved.push(JSON.stringify(h)); return true; }, esc: s => String(s) };
  require('./lib_hero_preview.cjs')(B, c); vm.createContext(c); vm.runInContext(helper, c); return c;
}
const run = (c, code, vars) => { Object.assign(c, vars); return vm.runInContext(code, c); };
const enc = Object.keys(B.ENCOUNTERS).find(k => !/^tutorial|^dm_/.test(k) && B.ENCOUNTERS[k].enemies.length > 1 && B.ENCOUNTERS[k].enemies.every(e => W.creatures[e]));
const win = () => ({ result: 'win', encounter: enc, enemies: B.ENCOUNTERS[enc].enemies.map(key => ({ key, hp: 0 })) });

ok('every table names known items, shared tables and suffixes', () => {
  const c = fixture(), ids = new Set(run(c, 'gearItems').map(i => i.id)), walk = t => {
    for (const r of (t.rows || []).concat((t.groups || []).flat())) assert.ok(!r[0] || ids.has(r[0]), 'item ' + r[0]);
    for (const g of t.groups || []) assert.ok(g.reduce((a, r) => a + r[1], 0) < 100.1);
    for (const r of t.refs || []) assert.ok(W.shared[r[2]], 'shared ' + r[2]);
  };
  Object.values(W.creatures).concat(Object.values(W.shared)).forEach(walk);
  for (const [id, list] of Object.entries(W.random)) { assert.ok(ids.has(+id)); assert.ok(W.lists[list].length); }
  for (const l of Object.values(W.lists)) for (const [p] of l) assert.ok(W.suffixes[p] && W.suffixes[p].name);
  for (const k of Object.keys(W.creatures)) assert.ok(B.ENEMIES[k], k);
  for (const bosses of Object.values(B.DUNGEON_LOOT)) for (const b of bosses) assert.ok(!W.creatures[b.enemy], b.enemy + ' has its own table');
});
ok('the rolls keep the Classic chances (one row, 40000 kills)', () => {
  const [key, row] = Object.entries(W.creatures).map(([k, t]) => [k, (t.rows || []).find(r => r[1] > 20 && r[1] < 60)]).find(x => x[1]);
  let hits = 0; const N = 40000; for (let i = 0; i < N; i++) if (B.rollEnemyLoot(key, rnd).some(l => l[0] === row[0])) hits++;
  assert.ok(Math.abs(hits / N * 100 - row[1]) < 1.2, key + ' ' + hits / N * 100 + ' / ' + row[1]);
});
ok('an item with a random property always drops with one of its suffixes', () => {
  let seen = 0;
  for (const key of Object.keys(W.creatures)) for (let i = 0; i < 300; i++) for (const [id, count, property] of B.rollEnemyLoot(key, rnd)) {
    assert.ok(count >= 1); if (!W.random[id]) { assert.equal(property, 0); continue; }
    seen++; assert.ok(W.lists[W.random[id]].some(r => r[0] === property));
  }
  assert.ok(seen > 200);
});
ok('a suffixed item adds the numbers of the suffix, survives the save and can be worn; unknown ids are dropped', () => {
  const c = fixture(60), [id, list] = Object.entries(W.random).find(([i, l]) => run(c, 'gearItems').find(x => x.id === +i).slot === 'chest' && W.lists[l].some(r => W.suffixes[r[0]].strength));
  const p = W.lists[list].find(r => W.suffixes[r[0]].strength)[0], full = p * 100000 + +id;
  const base = run(c, 'gearItems').find(x => x.id === +id), item = run(c, 'suffixItem(id)', { id: full });
  assert.equal(item.name, base.name + ' ' + W.suffixes[p].name); assert.equal(item.strength, (base.strength || 0) + W.suffixes[p].strength); assert.equal(item.price, base.price);
  const fresh = fixture(60); fresh.h.items = JSON.parse(JSON.stringify({ [full]: 1, [999 * 100000 + 2589]: 1, 123456789012: 1 })); fresh.h.gear = { chest: full };
  assert.deepEqual(JSON.parse(JSON.stringify(run(fresh, 'cleanInventory(h.items)'))), { [full]: 1 });
  assert.equal(run(fresh, 'cleanGear(h)').chest, full); assert.equal(run(fresh, "equipmentStats('me')").strength, item.strength);
});
ok('who drops: won fights only, no tutorial, no test, no living or summoned enemy', () => {
  const c = fixture(), never = s => { for (let i = 0; i < 60; i++) assert.equal(run(c, 'rollWorldDrop(s, r)', { s, r: rnd }).length, 0); };
  never(Object.assign(win(), { result: 'lose' })); never(Object.assign(win(), { test: true })); never(Object.assign(win(), { encounter: 'tutorial_train' })); never(Object.assign(win(), { encounter: 'missing' }));
  never({ result: 'win', encounter: enc, enemies: win().enemies.map(e => ({ key: e.key, hp: 1 })) }); never({ result: 'win', encounter: enc, enemies: [{ key: 'summoned', hp: 0 }] });
});
ok('one receipt per fight: items in the bag, saved once, nothing on repeat; errors are shown', () => {
  const c = fixture(); let s, r, i = 0; do { s = win(); r = run(c, 'creditWorldDrop(s)', { s }); } while (!r.items.length && ++i < 500);
  assert.ok(r.items.length); const bag = JSON.stringify(c.h.items), saves = c.saved.length; assert.equal(saves, 1);
  for (const e of r.items) assert.ok(c.h.items[e.item.id] >= e.count);
  assert.equal(run(c, 'creditWorldDrop(s)', { s }), r); assert.equal(JSON.stringify(c.h.items), bag); assert.equal(c.saved.length, saves); assert.deepEqual(c.h.gear, {});
  const html = run(c, 'lootBoxHtml([null, r])', { r }); assert.ok(html.includes(r.items[0].item.name) && html.includes('Добыча, уже в сумке'));
  const twice = run(c, 'lootBoxHtml([r, r])', { r }); assert.equal((twice.match(/data-loot=/g) || []).length, (html.match(/data-loot=/g) || []).length, 'the same item of the boss and of his guards is one row'); assert.ok(twice.includes('<small>' + r.items[0].count * 2 + '</small>'));
  assert.equal(run(c, 'lootBoxHtml([null])'), ''); assert.equal(run(c, 'lootBoxHtml([r])', { r: { items: [], saved: true, failed: false } }), '');
  assert.ok(run(c, 'lootBoxHtml([r])', { r: Object.assign({}, r, { saved: false }) }).includes('Не удалось сохранить')); assert.ok(run(c, 'lootBoxHtml([r])', { r: { items: [], saved: true, failed: true } }).includes('Не удалось добавить'));
});
assert.ok(source.includes('const worldDrop = creditWorldDrop(st);') && source.includes('lootBoxHtml([dmReceipt(st), worldDrop])'));
console.log(n + ' passed');
