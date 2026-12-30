'use strict';
// The auction (plan 2.6): the rules of src/core/auction.js, the list of scripts/build_auction_goods.py. Decisions and sources: docs/evidence/auction-2026-12-26/README.md.
const assert = require('node:assert/strict'), { execFileSync } = require('node:child_process');
const B = require('./lib_engine_load.cjs')(), A = B.auction, S = require('./lib_auction_shop.cjs')(B), items = S.items, HOUR = 3600000, NOW = 1.8e12;
const plain = x => JSON.parse(JSON.stringify(x)), copy = plain, known = id => !!S.find(id);
let n = 0; const ok = (name, fn) => { fn(); n++; console.log('ok ' + name); };
/* The hero of the test: a purse and a bag, as script-06/365 keeps them. */
function hero(level, money, seed = 1) {
  const h = { shop: S.at(level), money, bag: {}, news: [], a: A.start(seed, NOW, S.at(level)) };
  h.add = (id, k) => { h.bag[id] = (h.bag[id] || 0) + k; };
  h.pass = now => { const news = A.pass(h.a, now, h.shop); news.forEach(e => { h.money += e.money; if (e.kind === 'won' || e.kind === 'back') h.add(e.id, e.n); }); h.news.push(...news); return news; };
  h.bid = no => { const c = A.bid(h.a, no, h.money); h.money -= c; return c; };
  h.buy = no => { const g = A.buy(h.a, no, h.money); if (g) { h.money -= g.cost; h.add(g.id, g.n); } return g; };
  h.sell = (id, k) => { h.bag[id] -= k; h.money -= A.deposit(S.find(id), k); return A.sell(h.a, id, k, h.shop, 1); };
  return h;
}

ok('the list is what the generator writes: no quest reward, nothing with a profession, nothing no player could get', () => {
  execFileSync('python3', [__dirname + '/build_auction_goods.py', '--check']);
  const quests = require('../src/generated/quest-data.json').quests, rewards = new Set(Object.values(quests).flatMap(q => q.loot ? q.loot.choice.concat(q.loot.fixed.map(f => f[0])) : []));
  const snap = require('./data/vmangos-auction-items.json').items, { gear, use } = B.auctionGoods;
  assert.equal(gear.length, 2852); assert.equal(use.length, 30); assert.equal(new Set(gear.concat(use)).size, 2882);
  for (const id of gear) { const i = items[id]; assert.ok(i.kind === 'gear' && i.slot && i.price > 0 && i.requiredLevel > 0 && !rewards.has(id) && A.quality(i) >= 2 && i.color !== '#ffffff', id); }
  for (const id of Object.keys(snap)) if (snap[id].server.skill || snap[id].server.notObtainable) assert.ok(!gear.includes(+id), id);
  for (const id of use) assert.ok(items[id].consumable && ['potion', 'buff'].includes(items[id].consumable.type), id);
  assert.ok(!gear.includes(2954), 'the reward trousers'); assert.ok(gear.includes(1455) && gear.includes(1482));
});
ok('prices: five, ten and twenty times the merchant, the first bid 60%, the hero gets a half less 5%', () => {
  const at = (color, price) => A.buyPrice({ color, price }, 1);
  assert.deepEqual([at('#1eff00', 1000), at('#0070dd', 1000), at('#a335ee', 1000), at('#ffffff', 1000)], [5000, 10000, 20000, 5000]);
  assert.equal(A.buyPrice(items[1455], 1), 14700); assert.equal(A.pay(items[1455], 1, 1), Math.floor(14700 * .5 * .95));
  assert.equal(A.buyPrice(items[858], 5), 630); assert.equal(at('#1eff00', 14), 70);
  for (const id of B.auctionGoods.gear) { const i = items[id], b = A.buyPrice(i, 1), x = { 2: 5, 3: 10, 4: 20 }[A.quality(i)] * i.price; assert.ok(Math.abs(b / x - 1) <= .05, i.name + ' ' + b + ' ' + x); assert.ok(A.pay(i, 1, 0) > i.price, 'more than the merchant pays'); }
});
ok('thousands of lots: 85, 14 and 1 per cent, every level at once (owner 2026-12-27) and two thirds of them near the hero (owner 2026-12-30), 148-156 at once, twenty minutes to four hours', () => {
  for (const level of [1, 16, 40, 60]) {
    const shop = S.at(level), s = A.start(level, NOW, shop), seen = new Map(), c = { 2: 0, 3: 0, 4: 0, use: 0 }, decades = new Set(); let near = 0;
    for (let k = 1; k <= 288 * (level === 40 ? 60 : 15); k++) { A.pass(s, NOW + k * A.STEP, shop); assert.ok(s.lots.length >= 148 && s.lots.length <= 156, s.lots.length); s.lots.forEach(l => { if (!seen.has(l.no)) seen.set(l.no, { l, left: l.end - s.tick }); }); }
    for (const { l, left } of seen.values()) {
      const i = S.find(l.id), use = i.kind !== 'gear', need = i.requiredLevel || 1; c[use ? 'use' : A.quality(i)]++;
      const hi = Math.min(45, level + 5); assert.ok(need <= 45, i.name + ' ' + need); decades.add(Math.floor(need / 10)); near += need <= hi && need >= Math.min(level, 40) - (use ? 9 : 2);
      assert.ok(left <= 144 && (use || l.n === 1) && l.n <= (i.stack || 1) && l.first < l.buy && Math.abs(l.first - l.buy * .6) <= (l.buy < 1000 ? 5 : 50), JSON.stringify(l));
    }
    assert.equal(decades.size, 5, 'from the first level to the 45th'); assert.ok(near / seen.size > .66 && near / seen.size < .85, level + ': near ' + near / seen.size);
    const gear = c[2] + c[3] + c[4], share = q => c[q] / gear; assert.ok(gear > (level === 40 ? 3000 : 700), gear);
    if (level === 40) { assert.ok(Math.abs(share(2) - .85) < .02 && Math.abs(share(3) - .14) < .02 && Math.abs(share(4) - .01) < .006, plain(c)); }
    assert.ok(c.use / (gear + c.use) > .08 && c.use / (gear + c.use) < .16);
  }
});
ok('almost all gear near the hero is what the class can wear', () => {
  const never = S.at(30, () => false).pool, plate = S.at(30, i => i.armorType === 'mail'); assert.equal(never.fit2.length, 0);
  plate.pool.far = plate.pool; /* the lots near the hero; the rest are of any class */
  const s = A.start(3, NOW, plate); let all = 0, fit = 0, last = 0;
  for (let k = 1; k <= 288 * 20; k++) { A.pass(s, NOW + k * A.STEP, plate); s.lots.forEach(l => { if (l.no > last && S.find(l.id).kind === 'gear') { all++; fit += S.find(l.id).armorType === 'mail'; } }); last = s.no; }
  const base = plate.pool.fit2.length / plate.pool[2].length; assert.ok(Math.abs(fit / all - (.87 + .13 * base)) < .05, fit / all);
});
ok('the words of Classic at three times its pace (owner 2026-12-28): 10 minutes, 40 minutes, 2 h 40 min; the longest lot is four hours', () => {
  const left = m => A.time((NOW + m * 60000) / A.STEP, NOW); assert.deepEqual([0, 9, 10, 39, 40, 159, 160, 240].map(left), [0, 0, 1, 1, 2, 2, 3, 3]); assert.equal(144 * A.STEP, 4 * HOUR);
  const h = hero(20, 5000); h.add(1455, 1); assert.equal((h.sell(1455, 1).end - h.a.tick) * A.STEP, 160 * 60000, 'the own item: 2 h 40 min');
  // a save of the time when a tick was five minutes: every bid is settled once, the money adds up
  const o = hero(20, 1e6, 9), mine = o.a.lots.slice(0, 5).filter(l => o.bid(l.no)), paid = 1e6 - o.money, now = o.a.tick; o.a.tick = now / 3; o.a.lots.forEach(l => { l.end += now / 3 - now; });
  o.a = A.clean(copy(o.a), known); const news = o.pass(NOW); assert.equal(news.length, mine.length); assert.equal(A.held(o.a), 0); assert.equal(o.money, 1e6 - paid + news.filter(e => e.kind === 'outbid').reduce((s, e) => s + e.money, 0));
});
ok('a bid: the money goes at once, the step is 5%, the own bid is not raised, a bid as high as the buyout is a buyout', () => {
  const h = hero(20, 100000), l = h.a.lots.find(x => !x.bid && x.buy < 50000); assert.equal(A.next(l), l.first);
  assert.equal(A.bid(h.a, l.no, l.first - 1), 0, 'not enough money'); assert.equal(h.bid(l.no), l.first); assert.equal(h.money, 100000 - l.first); assert.equal(h.bid(l.no), 0); assert.equal(h.money, 100000 - l.first);
  assert.equal(A.held(h.a), l.first); assert.equal(A.buyCost(l), l.buy - l.first, 'the bid is a part of the buyout');
  assert.equal(A.next({ first: 60, buy: 9999, bid: 1000 }), 1050); assert.equal(A.next({ first: 5, buy: 99, bid: 7 }), 8); assert.equal(A.next({ first: 60, buy: 100, bid: 99 }), 100);
  h.a.lots.push({ no: 999, id: 1455, n: 1, first: 60, buy: 100, bid: 98, who: 1, end: h.a.tick + 9 }); assert.equal(h.bid(999), 0);
  const got = h.buy(l.no); assert.equal(got.id, l.id); assert.equal(h.money, 100000 - l.buy); assert.equal(h.bag[l.id], l.n); assert.equal(h.buy(l.no), null, 'once');
  assert.equal(A.buy(h.a, 12345, 1e9), null); assert.equal(A.bid(h.a, 12345, 1e9), 0); assert.equal(A.buy(h.a, 999, 99), null);
});
ok('rivals: the lower the bid and the better the item, the sooner; a lost bid comes back whole', () => {
  const shop = S.at(20), rate = (id, bid) => { let lost = 0; const buy = A.buyPrice(items[id], 1), first = Math.round(buy * .6);
    for (let k = 0; k < 1200; k++) { const s = { seed: k, tick: 1000, no: 1, lots: [{ no: 1, id, n: 1, first, buy, bid: Math.round(buy * bid), who: 2, end: 1012 }], sales: [], log: [] }, news = A.pass(s, 1013 * A.STEP, shop); assert.equal(news.length, 1); if (news[0].kind === 'outbid') { lost++; assert.equal(news[0].money, Math.round(buy * bid)); } else assert.equal(news[0].kind, 'won'); }
    return lost / 1200; };
  const purple = B.auctionGoods.gear.find(id => A.quality(items[id]) === 4), blue = B.auctionGoods.gear.find(id => A.quality(items[id]) === 3);
  const low = rate(1455, .6), high = rate(1455, .9), b = rate(blue, .6), p = rate(purple, .6); console.log('  an hour as the highest bidder, outbid: green', low, 'at 90%', high, 'blue', b, 'purple', p);
  assert.ok(low > high * 2 && b > low * 1.5 && p > b, [low, high, b, p].join());
});
ok('the own item: sold for its price or given back in eight hours of the auction; blue sells better than green', () => {
  const shop = S.at(20), blue = B.auctionGoods.gear.find(id => A.quality(items[id]) === 3), share = (id, ask = 1) => { let sold = 0; for (let k = 0; k < 600; k++) { const s = { seed: k, tick: 1000, no: 0, lots: [], sales: [], log: [] }, l = A.sell(s, id, 1, shop, ask); assert.equal(l.pay, A.pay(items[id], 1, ask));
    const news = A.pass(s, 1096 * A.STEP, shop); assert.equal(news.length, 1); assert.equal(s.sales.length, 0); if (news[0].kind === 'sold') { sold++; assert.equal(news[0].money, l.pay + l.dep); } else { assert.equal(news[0].kind, 'back'); assert.equal(news[0].money, 0); } } return sold / 600; };
  const g = share(1455), b = share(blue); const low = share(1455, 0), high = share(1455, 2); console.log('  a cheaper green', low, 'a dearer one', high); assert.ok(low > .88 && low < .96 && high > .27 && high < .39);
  assert.ok(A.pay(items[1455], 1, 0) < A.pay(items[1455], 1, 1) && A.pay(items[1455], 1, 1) < A.pay(items[1455], 1, 2) && A.pay(items[1455], 1, 2) < A.buyPrice(items[1455], 1) * .7);
  console.log('  sold in eight hours: green', g, 'blue', b); assert.ok(g > .62 && g < .76 && b > .79 && b < .92);
  const dep = Math.floor(items[1455].price * .2); assert.equal(A.deposit(items[1455], 1), dep); assert.equal(A.deposit({ price: 7 }, 1), 1); // Classic: 5% of the merchant's price for every two hours, eight hours here
  const h = hero(20, 5000); h.add(1455, 1); const l = h.sell(1455, 1); assert.equal(l.dep, dep); assert.equal(h.money, 5000 - dep, 'the deposit is lost when the piece is taken back'); assert.equal(h.bag[1455], 0); assert.equal(A.withdraw(h.a, l.no).id, 1455); assert.equal(A.withdraw(h.a, l.no), null, 'once');
});
ok('money and items add up over a month of play with reloads at any moment', () => {
  const h = hero(20, 300000, 77); let spent = 0, back = 0, earned = 0, x = 5; const r = k => (x = (x * 48271) % 2147483647) % k; const got = {}, given = {};
  for (let k = 1; k < 3000; k++) {
    const now = NOW + k * 3 * A.STEP;
    for (const e of h.pass(now)) { if (e.kind === 'outbid') back += e.money; if (e.kind === 'sold') earned += e.money; if (e.kind === 'won' || e.kind === 'back') got[e.id] = (got[e.id] || 0) + e.n; }
    const l = h.a.lots[r(h.a.lots.length)], act = r(6), own = Object.keys(h.bag).filter(id => h.bag[id] > 0)[0];
    if (act === 0) spent += h.bid(l.no); else if (act === 1) { const g = h.buy(l.no); if (g) { spent += g.cost; got[g.id] = (got[g.id] || 0) + g.n; } } else if (act === 2 && own && h.money >= A.deposit(S.find(+own), 1)) { spent += h.sell(+own, 1).dep; given[own] = (given[own] || 0) + 1; }
    if (r(3) === 0) h.a = A.clean(copy(h.a), known); // a reload: the field as the save keeps it
    assert.ok(h.money >= 0); assert.equal(h.money, 300000 - spent + back + earned);
    for (const id in h.bag) assert.equal(h.bag[id], (got[id] || 0) - (given[id] || 0));
  }
  assert.ok(spent > 0 && back > 0 && earned > 0, [spent, back, earned].join()); console.log('  spent', spent, 'back', back, 'earned', earned);
});
ok('a reload changes nothing: the same auction from the same save, looked at often or once', () => {
  const a = A.start(4, NOW, S.at(25)), b = A.clean(copy(a), known), shop = S.at(25); assert.deepEqual(plain(b), plain(a));
  for (let k = 1; k <= 200; k++) A.pass(a, NOW + k * A.STEP, shop);
  A.pass(b, NOW + 200 * A.STEP, shop); assert.deepEqual(plain(b), plain(a)); assert.deepEqual(plain(A.pass(b, NOW + 200 * A.STEP, shop)), []);
});
ok('the game closed for an hour, three days, three years: every bid and sale is settled once', () => {
  for (const [away, all] of [[HOUR, false], [72 * HOUR, true], [3 * 8766 * HOUR, true]]) {
    const h = hero(20, 1e6, 9); h.add(1455, 3); for (let k = 0; k < 3; k++) h.sell(1455, 1); const start = h.money;
    const mine = h.a.lots.slice(0, 10).filter(l => h.bid(l.no)).map(l => l.no), paid = start - h.money, t = Date.now(), news = h.pass(NOW + away); assert.ok(Date.now() - t < 500);
    const held = A.held(h.a), won = news.filter(e => e.kind === 'won').length, lost = news.filter(e => e.kind === 'outbid'), sold = news.filter(e => e.kind === 'sold');
    assert.equal(h.money, start - paid + lost.reduce((s, e) => s + e.money, 0) + sold.reduce((s, e) => s + e.money, 0));
    if (all) { assert.equal(held, 0); assert.equal(h.a.sales.length, 0); assert.equal(won + lost.length, mine.length); assert.equal(sold.length + news.filter(e => e.kind === 'back').length, 3); }
    assert.equal(h.a.tick, Math.floor((NOW + away) / A.STEP)); assert.ok(h.a.lots.length >= 148 && h.a.lots.every(l => l.end > h.a.tick && l.end <= h.a.tick + 144));
  }
});
ok('the clock turned back: nothing is given, what goes on keeps its time', () => {
  const h = hero(20, 1e6, 3); h.add(1455, 1); h.sell(1455, 1); h.bid(h.a.lots.find(l => !l.bid).no); const money = h.money, left = h.a.lots.map(l => l.end - h.a.tick), sale = h.a.sales[0].end - h.a.tick;
  assert.deepEqual(plain(h.pass(NOW - 500 * HOUR)), []); assert.equal(h.money, money); assert.deepEqual(plain(h.a.lots.map(l => l.end - h.a.tick)), plain(left)); assert.equal(h.a.sales[0].end - h.a.tick, sale);
  h.pass(NOW - 480 * HOUR); assert.equal(h.a.sales.length, 0); assert.equal(h.news.filter(e => ['sold', 'back'].includes(e.kind)).length, 1);
});
ok('a broken field', () => {
  for (const bad of [undefined, null, 5, 'x', [], {}, { seed: 1 }, { seed: -1, tick: 5 }, { seed: 1, tick: NaN }, { seed: 1.5, tick: 5 }]) assert.equal(A.clean(bad, known), undefined);
  const lot = { no: 3, id: 1455, n: 1, first: 60, buy: 100, bid: 0, who: 0, end: 50 }, sale = { no: 4, id: 1455, n: 1, pay: 9, dep: 2, ask: 2, end: 60 };
  const c = A.clean({ seed: 1, tick: 40, no: 1, extra: 1, log: [{ kind: 'gift', id: 1455, n: 1, money: 5 }, { kind: 'sold', id: 1455, n: 1, money: 5, x: 1 }], sales: [sale, { ...sale, no: 5, pay: -5 }, { ...sale, no: 6, end: 9999 }],
    lots: [lot, lot, { ...lot, no: 7, id: 1 }, { ...lot, no: 8, bid: 200, who: 2 }, { ...lot, no: 9, who: 2 }, { ...lot, no: 10, bid: 70 }, { ...lot, no: 11, n: 0 }, { ...lot, no: 12, end: 1e9 }, { ...lot, no: 13, who: 7, bid: 70 }, null, 'x'] }, known);
  assert.deepEqual(plain(c), { seed: 1, tick: 40, no: 4, lots: [lot], sales: [sale], log: [{ kind: 'sold', id: 1455, n: 1, money: 5 }] });
  A.pass(c, NOW, S.at(20)); assert.ok(c.lots.length >= 148);
  assert.equal(A.held(undefined), 0);
});
ok('every zone file names the auctioneers of Classic only where they stand', () => {
  const places = require('../src/generated/quest-data.json').places; assert.deepEqual(Object.keys(places).filter(k => places[k].auctioneer).map(k => [k, places[k].auctioneer, places[k].rest]), [['ew_stormwind', 'Аукционер Чилтон', 'city'], ['dun_ironforge', 'Аукционер Щитос', 'city'], ['td_darnassus', 'Аукционер Толон', 'city']]);
});
console.log(n + ' auction rules passed');
