'use strict';
// The mail between the heroes of one save (owner 2026-12-26): src/core/mail.js and the actions of script-06/366 on the real bag (020). Decisions: docs/evidence/mail-2026-12-26/README.md.
const vm = require('node:vm'), fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict'), { execFileSync } = require('node:child_process');
const load = require('./lib_engine_load.cjs'), B = load(), source = load.source('src/scripts/script-06.txt'), data = require('../src/generated/quest-data.json'), binds = require('../src/generated/item-binds.json');
const section = (start, end) => { const a = source.indexOf(start), b = source.indexOf(end, a); assert.ok(a >= 0 && b > a, start); return source.slice(a, b); };
const M = vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../src/core/mail.js'), 'utf8'), { Object, Number, Array, Math });
const bag = section('  const gearItems=', '  function hasMorbentsBane('), post = section('  /* Почта между своими героями', '  function mailWindow()'), rest = section('  function inherit(heir, c)', "  $('del-yes')");
const plain = x => JSON.parse(JSON.stringify(x));
let n = 0; const ok = (name, fn) => { fn(); n++; console.log('ok ' + name); };
const hero = (id, more = {}) => ({ id, name: id, cls: 'warrior', level: 20, money: 0, res: 0, items: {}, gear: {}, q: {}, tav: { st: 0, coll: {} }, ...more });
/* The game without its window: S, save() into a string, the bag of 020, the mail of 366. disk — whether the save works. */
function game(chars) {
  const S = { chars, hero: chars[0] }, c = { B, S, MAIL: M, disk: true, heard: [], saves: 0, saved: JSON.stringify(chars), console,
    document: { addEventListener() {}, querySelectorAll: () => [] }, $: () => null, vendorSavePending: false, renderHead() {}, recentChars: () => S.chars.slice(), tavOf: () => S.hero.tav, hLevel: () => S.hero.level };
  Object.defineProperty(S, 'money', { get: () => S.hero.money, set: v => { S.hero.money = Math.max(0, Math.round(v)); } });
  c.save = () => { c.saves++; if (c.disk) c.saved = JSON.stringify(S.chars); return c.disk; };
  c.spellSound = (key, event) => { c.heard.push(key + ':' + event); };
  vm.createContext(c);
  vm.runInContext(bag + rest + section('  function tradeSave()', '  /* Владелец 2026-12-06: «у нас же') + section('  function moneyParts(', '  function moneyTxt(') + post +
    'mailDraw = function (say) { said = say; }; mailDialog = { querySelector: function () { return {}; } }; var said;', c);
  c.run = x => vm.runInContext(x, c);
  c.be = id => { S.hero = S.chars.find(h => h.id === id); };
  c.draft = d => { c.d = { to: '', gold: '', silver: '', copper: '', stones: '', id: 0, n: '', ...d }; c.run('mailDraft = d'); };
  c.send = d => { c.draft(d); const why = c.run('mailWhy()'); c.run('mailSend()'); return why; };
  c.reload = () => { const id = S.hero.id; S.chars = JSON.parse(c.saved).map(h => { c.raw = h; return { ...h, items: c.run('cleanInventory(raw.items)'), bound: c.run('cleanBound(raw)'), mail: M.clean(h.mail, x => { c.x = x; return !!c.run('suffixItem(x)'); }) }; }); c.vendorSavePending = false; c.be(id); };
  c.sum = () => { const t = { money: 0, stones: 0, items: {} }, add = (id, k) => { t.items[id] = (t.items[id] || 0) + k; };
    S.chars.forEach(h => { t.money += h.money; t.stones += h.tav.st; Object.keys(h.items).forEach(id => add(id, h.items[id])); (h.mail || []).forEach(l => { t.money += l.money; t.stones += l.stones; if (l.n) add(l.id, l.n); }); }); return t; };
  return c;
}
const AXE = 1455, SWORD = 3192, POTION = 858, TROUSERS = 2954;

ok('the price of Classic: 30 copper, whatever is inside', () => {
  assert.equal(M.COST, 30); const have = { money: 130, stones: 5, free: 2 }, p = (money, stones, k) => M.why({ money, stones, id: k ? 1 : 0, n: k }, have);
  assert.deepEqual([p(100, 0, 0), p(101, 0, 0), p(0, 5, 0), p(0, 6, 0), p(0, 0, 2), p(0, 0, 3), p(100, 5, 2), p(0, 0, 0)], ['', 'money', '', 'stones', '', 'item', '', 'empty']);
  for (const bad of [NaN, -1, 1.5, Infinity, '5']) for (const k of ['money', 'stones', 'n']) assert.equal(M.why({ money: 1, stones: 1, id: 1, n: 1, [k]: bad }, have), 'bad', k + ' ' + bad);
  assert.equal(M.why({ money: 0, stones: 5, id: 0, n: 0 }, { money: 29, stones: 5, free: 0 }), 'money', 'no letter without its price');
});
ok('a letter: money, stones and a stack at once; the other hero gets exactly that, once', () => {
  const c = game([hero('А', { money: 1000, tav: { st: 9, coll: {} }, items: { [POTION]: 7 } }), hero('Б', { money: 5 })]), [a, b] = c.S.chars;
  assert.equal(c.send({ to: 'Б', silver: '4', copper: '50', stones: '9', id: POTION, n: '5' }), '');
  assert.deepEqual([a.money, a.tav.st, a.items[POTION], c.saves], [1000 - 450 - 30, 0, 2, 1]);
  assert.deepEqual(plain(b.mail), [{ no: 1, from: 'А', money: 450, stones: 9, id: POTION, n: 5 }]); assert.equal(b.money, 5, 'in the box, not in the purse');
  c.run('mailSend()'); assert.equal(c.saves, 1, 'a second tap finds an empty form'); assert.equal(b.mail.length, 1);
  c.reload(); c.be('Б'); c.run('mailTake(1)'); c.run('mailTake(1)'); const got = c.S.hero;
  assert.deepEqual([got.money, got.tav.st, got.items[POTION], got.mail, c.saves], [455, 9, 5, undefined, 2]);
  assert.deepEqual(c.heard, ['mail:coin', 'mail:item'], 'coins and a thing are heard once, an empty box is silent');
});
ok('the sound of a letter: only coins, only a thing, all letters at once', () => {
  const L = (no, o) => ({ no, from: 'Б', money: 0, stones: 0, id: 0, n: 0, ...o }), c = game([hero('А', { mail: [L(1, { money: 5 }), L(2, { id: POTION, n: 1 }), L(3, { money: 5 }), L(4, { money: 5, id: POTION, n: 1 })] })]);
  c.run('mailTake(1)'); assert.deepEqual(c.heard.splice(0), ['mail:coin']); c.run('mailTake(2)'); assert.deepEqual(c.heard.splice(0), ['mail:item']);
  c.run('mailTake(0)'); assert.deepEqual(c.heard, ['mail:coin', 'mail:item']);
});
ok('a stack is no larger than Classic allows, no money, no stones, no such hero, to oneself: nothing goes', () => {
  const c = game([hero('А', { money: 100, items: { [POTION]: 7 } }), hero('Б')]), before = plain(c.S.chars);
  assert.deepEqual([c.send({ to: 'Б', id: POTION, n: '6' }), c.send({ to: 'Б', copper: '71' }), c.send({ to: 'Б', stones: '1' }), c.send({ to: 'Б' }), c.send({ to: 'А', copper: '5' }), c.send({ to: 'В', copper: '5' }), c.send({ to: 'Б', copper: '5', id: POTION, n: '' }), c.send({ to: 'Б', id: POTION, n: '0' })],
    ['item', 'money', 'stones', 'empty', 'to', 'to', 'bad', 'bad']);
  assert.deepEqual(plain(c.S.chars), before); assert.equal(c.saves, 0);
  c.run("mailAll('money')"); assert.equal(c.run('mailParcel().money'), 70, 'all the money but the price');
});
ok('what is the hero\'s own stays: worn once, bound when picked up, worn now, in a slot, asked by a quest', () => {
  const boar = 769, c = game([hero('А', { money: 9999, items: { [AXE]: 2, [SWORD]: 1, [POTION]: 3, [TROUSERS]: 1, [boar]: 4, 'quest:ef_bundle:wood': 2 }, gear: { mainhand: SWORD }, bound: { [AXE]: 1 } }), hero('Б')]), a = c.S.hero, ids = () => plain(c.run('tradeBag(S.hero).map(i => i.id)')).sort((x, y) => x - y);
  assert.ok(binds.pickup.includes(TROUSERS)); assert.deepEqual(ids(), [POTION, AXE], 'one of the two axes, the potions');
  c.x = c.run('gearItems.find(i => i.id === ' + AXE + ')'); assert.equal(c.run('tradeFree(S.hero, x)'), 1);
  assert.equal(c.send({ to: 'Б', id: TROUSERS, n: '1' }), 'empty'); assert.equal(c.send({ to: 'Б', id: SWORD, n: '1' }), 'empty'); assert.equal(c.send({ to: 'Б', id: AXE, n: '1' }), '');
  assert.deepEqual([a.items[AXE], a.bound[AXE], ids()], [1, 1, [POTION]], 'the worn one stays, bound');
  a.slots = [POTION]; assert.deepEqual(ids(), []); a.slots = [];
  data.items[boar].quests.forEach(k => { a.q[k] = 3; }); assert.deepEqual(ids(), [boar, POTION], 'every quest that asks for it is done');
  c.be('Б'); c.run('mailTake(0)'); assert.deepEqual(ids(), [AXE], 'not worn by anyone yet: it may go on');
});
ok('binding is known for every item of the game', () => {
  execFileSync('python3', [__dirname + '/build_item_binds.py', '--check']); const goods = new Set(B.auctionGoods.gear), all = Object.values(data.items);
  assert.equal(new Set(binds.pickup.concat(binds.equip)).size, binds.pickup.length + binds.equip.length); assert.ok(!binds.pickup.concat(binds.equip).some(id => goods.has(id)));
  for (const i of all) if (i.kind === 'gear' && ['#1eff00', '#0070dd', '#a335ee'].includes(i.color)) assert.ok(goods.has(i.id) || binds.pickup.includes(i.id) || binds.equip.includes(i.id), i.name);
});
ok('a save that fails: nothing more is done until it is written, a reload gives the old state back', () => {
  const c = game([hero('А', { money: 1000 }), hero('Б')]), total = c.sum(); c.disk = false;
  c.send({ to: 'Б', silver: '1' }); assert.equal(c.vendorSavePending, true); c.send({ to: 'Б', silver: '1' }); assert.equal(c.S.chars[1].mail.length, 1, 'the second letter waits');
  c.be('Б'); c.run('mailTake(0)'); assert.equal(c.S.chars[1].money, 0); c.reload(); assert.deepEqual(c.sum(), total); assert.equal(c.S.chars[1].mail, undefined);
  c.be('А'); c.disk = false; c.send({ to: 'Б', silver: '1' }); c.disk = true; c.send({ to: 'Б', silver: '2' }); assert.deepEqual(plain(JSON.parse(c.saved)[1].mail.map(l => l.money)), [100, 200]);
});
ok('random letters of four heroes with reloads, failed saves and deleted heroes: nothing doubles, nothing is lost but the price', () => {
  let x = 7; const r = k => (x = x * 48271 % 2147483647) % k, stock = [AXE, POTION, 2589, 769, 2 * 100000 + 0].slice(0, 4), names = ['А', 'Б', 'В', 'Г'];
  const c = game(names.map(id => hero(id, { money: 500000, tav: { st: 300, coll: {} }, items: Object.fromEntries(stock.map(i => [i, 30])), q: { dun_jetsteam: 3, pie: 3 } })));
  let base = c.sum(), sent = 0, taken = 0, reloads = 0, kept = { base, sent }; const check = () => { const s = c.sum(); assert.equal(s.money, base.money - 30 * sent); assert.equal(s.stones, base.stones); assert.deepEqual(s.items, base.items); };
  for (let k = 0; k < 4000; k++) {
    c.be(c.S.chars[r(c.S.chars.length)].id); c.disk = r(12) > 0; const act = r(5), was = c.saved;
    const letters = () => c.S.chars.reduce((a, h) => a + (h.mail || []).length, 0), had = letters();
    if (act < 3) { c.send({ to: names[r(4)], silver: r(3) ? '' : String(r(400)), copper: String(r(90)), stones: r(3) ? '' : String(r(40)), ...(r(2) ? { id: stock[r(4)], n: String(r(8)) } : {}) }); sent += letters() - had; }
    else { c.run('mailTake(' + (act === 3 ? 0 : 1 + r(6)) + ')'); taken += had - letters(); }
    if (c.saved !== was || !c.vendorSavePending) kept = { base, sent };
    check();
    if (r(9) === 0) { c.reload(); reloads++; ({ base, sent } = kept); check(); }
    if (k === 2500) { c.disk = true; c.save(); c.vendorSavePending = false; c.be('А'); c.send({ to: 'Б', copper: '7', id: POTION, n: '2' }); sent += c.d.to === 'Б' && c.run('said') === 'Отправлено' ? 1 : 0;
      const gone = c.S.chars[1], heir = c.S.chars[0], held = gone.mail.length, old = (heir.mail || []).length; Object.keys(gone.items).forEach(id => { base = plain(base); base.items[id] -= gone.items[id]; if (!base.items[id]) delete base.items[id]; });
      c.S.chars.splice(1, 1); c.heir = heir; c.gone = gone; c.run('inherit(heir, gone)'); assert.equal(heir.mail.length, old + held); assert.equal(new Set(heir.mail.map(l => l.no)).size, heir.mail.length, 'every letter has its own number'); c.save(); kept = { base, sent }; check(); }
  }
  assert.ok(sent > 200 && taken > 200 && reloads > 300, [sent, taken, reloads].join()); console.log('  sent', sent, 'taken', taken, 'reloads', reloads);
});
ok('a deleted hero: the money of the purse and the bids, the stones, the letters go to the heir', () => {
  const lot = { no: 1, bid: 70, who: 2 }, c = game([hero('А', { money: 10, tav: { st: 1, coll: {} } }), hero('Б', { money: 200, res: 3, tav: { st: 40, coll: {} }, auction: { lots: [lot], sales: [] }, mail: [{ no: 1, from: 'А', money: 5, stones: 2, id: AXE, n: 1 }] })]);
  c.run('inherit(S.chars[0], S.chars[1])'); const a = c.S.chars[0]; assert.deepEqual([a.money, a.res, a.tav.st, plain(a.mail)], [280, 3, 41, [{ no: 1, from: 'А', money: 5, stones: 2, id: AXE, n: 1 }]]);
  assert.ok(source.includes('Золото, ресурсы, камни призыва и письма перейдут персонажу')); assert.ok(!/c\.money = from\.money/.test(source), 'a new hero takes nothing from the others');
});
ok('a broken field keeps the save, a broken part keeps the rest of the letter', () => {
  const known = id => !!data.items[id]; for (const bad of [undefined, null, 5, 'x', {}, [], [null, 7, 'x', [], {}]]) assert.equal(M.clean(bad, known), undefined);
  const good = { no: 4, from: 'А', money: 5, stones: 0, id: 0, n: 0 };
  assert.deepEqual(plain(M.clean([good, { ...good, money: -5 }, { ...good, money: 1e300, stones: 2 }, { ...good, id: 1, n: 1 }, { from: 7, id: AXE, n: 1, x: 1 }, { ...good, id: AXE, n: 1.5 }], known)),
    [{ ...good, no: 1 }, { ...good, no: 2, money: 0, stones: 2 }, { ...good, no: 3 }, { no: 4, from: '', money: 0, stones: 0, id: AXE, n: 1 }, { ...good, no: 5 }]);
});
ok('a letter of the auction keeps what it is about; an unknown kind or item is a plain letter', () => {
  const known = id => !!data.items[id], l = { no: 1, from: 'Аукцион', money: 50, stones: 0, id: 0, n: 0 };
  assert.deepEqual(plain(M.clean([{ ...l, kind: 'outbid', lot: AXE }, { ...l, kind: 'gift', lot: AXE }, { ...l, kind: 'sold', lot: 1 }, { ...l, money: 0, id: AXE, n: 1, kind: 'won', lot: AXE }], known)),
    [{ ...l, kind: 'outbid', lot: AXE }, { ...l, no: 2 }, { ...l, no: 3 }, { ...l, no: 4, money: 0, id: AXE, n: 1, kind: 'won', lot: AXE }]);
});
ok('a mailbox stands at every inn and city of the Alliance, none on the land of the Horde', () => {
  const zones = Object.fromEntries(data.zones.map(z => [z.key, z])), c = { PLACES: data.places, ZONES: zones }; vm.createContext(c); vm.runInContext(section('  function mailTowns()', '  function mailOthers()'), c);
  const towns = plain(c.mailTowns()); assert.ok(towns.includes('goldshire') && towns.includes('ew_stormwind') && towns.includes('st_booty') && !towns.includes('tg_brill'), towns.join()); console.log('  ' + towns.join(' '));
});
console.log(n + ' mail rules passed');
