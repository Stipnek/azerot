(function auctionCore(roll) {
  /* Аукцион (план 2.6, владелец 2026-12-26). Решения, цены и источники — docs/evidence/auction-2026-12-26/README.md. Из Classic 1.12: шаг ставки, доля
     аукциона, четыре слова о времени, выкуп. Игроков-соперников у нас нет: их ставки и покупки — броски roll(имя, номер) (src/core/rare-spawns.js) от зерна
     сохранения, номера лота и номера тика, поэтому перезагрузка торги не меняет.
     Время идёт тиками по STEP мс и досчитывается, когда спросят (pass), и за время закрытой игры. state — поле героя auction:
       { seed, tick — досчитанный тик, no — последний номер, lots, sales, log }
       lots:  { no, id, n — штук, first — первая ставка, buy — выкуп, bid — ставка сейчас (0 — нет), who — 0 никто, 1 соперник, 2 герой, was — героя перебили, end — тик }
       sales: { no, id, n, pay — получит герой, dep — залог, ask — цена: 0 дешевле, 1 обычная, 2 дороже, end }
       log:   { kind, id, n, money } — последние итоги, новые первыми: won, sold, back, outbid
     Деньги ставки у аукциона с той минуты, как она сделана; pass и действия только говорят, сколько вернуть, — кошелёк и сумка у игры.
     shop — что даёт игра: { pool, item(id) → запись вещи (price, color, stack), suffix(id, r) → id со случайным свойством }. */
  /* Торги идут втрое быстрее Classic (владелец 2026-12-28: «12 часов это долго, так как мы качаемся быстрее»): час аукциона — 20 минут, лот живёт от 20 минут до 4 часов.
     Все сроки ниже — в часах аукциона; шансы за тик и залог от скорости не зависят. */
  const PACE = 3, STEP = 5 * 60000 / PACE, HOUR = 12; /* тиков в часе аукциона */
  const LIFE = [1 * HOUR, 12 * HOUR], SALE = 8 * HOUR, COUNT = [148, 156]; /* владелец 2026-12-30: было около 75, своему герою подходило 13 */
  const BELOW = 2, ABOVE = 5, TOP = 45, USE_BELOW = 9; /* уровень вещи от героя; вещей дороже 45 уровня на торгах пока нет; зелья — и на девять уровней ниже */
  const USE = 0.12, SHARE = { 4: 0.01, 3: 0.14 }; /* зелья и свитки; фиолетовые и синие среди снаряжения, остальное — зелёные */
  const FAR = 0.33; /* наше (владелец 2026-12-27: «на ауке должны быть сразу все доступны для просмотра»): столько лотов — вещи любого уровня до TOP, остальные — около уровня героя */
  const FIT = 0.87; /* наше: столько снаряжения около уровня героя — такое, что носит его класс */
  const QUALITY = { '#1eff00': 2, '#0070dd': 3, '#a335ee': 4 };
  const TIMES = { 2: 5, 3: 10, 4: 20 }, FIRST = 0.6, HALF = 0.5, CUT = 0.05, RAISE = 0.05, DEPOSIT = 0.05; /* CUT, RAISE и DEPOSIT — Classic: дом Альянса берёт 5%, шаг 5%, залог 5% цены торговца за каждые 2 часа */
  const BIDS = { 2: 0.014, 3: 0.03, 4: 0.05 }, BUYS = { 2: 0.0015, 3: 0.003, 4: 0.004 }, SOLD = { 2: 0.012, 3: 0.02, 4: 0.03 }; /* за тик: соперник перебьёт первую ставку, выкупит, купит вещь героя (за 8 часов аукциона — 69, 86 и 95%) */
  const ASK = [[0.75, 2.2], [1, 1], [1.4, 0.35]]; /* наше: цена героя и во сколько раз чаще её берут */
  const TIME = [0.5, 2, 8], LOG = 8;
  function quality(item) { return QUALITY[item.color] || 2; } /* белые зелья и свитки — по цене зелёных */
  function whole(n) { return Number.isSafeInteger(n) && n >= 0; }
  /* Цена без мелочи: до серебра — как есть, до десяти — десятками меди, дальше — целое серебро. */
  function tidy(c) { const to = c < 100 ? 1 : c < 1000 ? 10 : 100; return Math.max(1, Math.round(c / to) * to); }
  function buyPrice(item, n) { return tidy(item.price * n * TIMES[quality(item)]); }
  function pay(item, n, ask) { return Math.max(1, Math.floor(buyPrice(item, n) * HALF * ASK[ask][0] * (1 - CUT) + 1e-6)); }
  /* Залог (AuctionHouseMgr::GetAuctionDeposit): вернётся, если вещь купят; не купили или снял — пропал. */
  function deposit(item, n) { return Math.floor(item.price * n * SALE / (2 * HOUR) * DEPOSIT + 1e-6); }
  /* Следующая ставка; дошла до выкупа — ставить нечего, только выкупить. */
  function next(lot) { return Math.min(lot.buy, lot.bid ? lot.bid + Math.max(1, Math.floor(lot.bid * RAISE + 1e-6)) : lot.first); }
  function buyCost(lot) { return lot.buy - (lot.who === 2 ? lot.bid : 0); }
  /* Сколько осталось, в часах аукциона: 0 «Мало» — до 30 минут, 1 «Средне» — до 2 часов, 2 «Долго» — до 8, 3 «Очень долго» (на часах игрока — 10 минут, 40 минут, 2 ч 40 мин). */
  function time(end, now) { const h = (end * STEP - now) * PACE / 3600000; return TIME.filter(function (x) { return h >= x; }).length; }
  /* Вещи для героя этого уровня: ids — { gear, use }, find(id) → запись вещи, fits(вещь) — носит ли её класс героя. */
  function pool(ids, find, level, fits) {
    const hi = Math.min(TOP, level + ABOVE), lo = Math.min(level, hi - ABOVE) - BELOW, out = { 2: [], 3: [], 4: [], fit2: [], fit3: [], fit4: [], use: [], far: { 2: [], 3: [], 4: [], use: [] } };
    ids.gear.forEach(function (id) {
      const i = find(id), q = i && quality(i); if (!i || i.requiredLevel > TOP) return;
      out.far[q].push(id); if (i.requiredLevel < lo || i.requiredLevel > hi) return;
      out[q].push(id); if (fits(i)) out['fit' + q].push(id);
    });
    ids.use.forEach(function (id) { const i = find(id), l = i && (i.requiredLevel || 1); if (i && l <= TOP) out.far.use.push(id); if (i && l >= Math.min(level, TOP) - USE_BELOW && l <= hi) out.use.push(id); });
    return out;
  }
  function spawn(s, tick, shop) {
    const no = ++s.no, r = function (k) { return roll(s.seed + ' лот ' + no, k); }, P = r(6) < FAR ? shop.pool.far : shop.pool, kind = r(1); let list, id;
    if (r(0) < USE && P.use.length) list = P.use;
    else {
      const q = [4, 3, 2].find(function (x) { return x === 2 || (x === 4 ? kind < SHARE[4] : kind < SHARE[4] + SHARE[3]) && P[x].length; });
      list = r(2) < FIT && P['fit' + q] && P['fit' + q].length ? P['fit' + q] : P[q];
    }
    if (!list.length) return;
    for (let k = 10; k < 15; k++) { id = list[Math.floor(r(k) * list.length)]; if (!s.lots.some(function (l) { return l.id % 100000 === id; })) break; } /* id % 100000 — вещь без случайного свойства */
    const n = list === P.use ? 1 + Math.floor(r(3) * (shop.item(id).stack || 1)) : 1, buy = buyPrice(shop.item(id), n);
    s.lots.push({ no: no, id: shop.suffix(id, r(4)), n: n, first: tidy(buy * FIRST), buy: buy, bid: 0, who: 0, end: tick + LIFE[0] + Math.floor(r(5) * (LIFE[1] - LIFE[0] + 1)) });
  }
  function step(s, t, shop, news) {
    const tell = function (kind, x, money) { const e = { kind: kind, id: x.id, n: x.n, money: money }; news.push(e); s.log = [e].concat(s.log).slice(0, LOG); };
    s.lots = s.lots.filter(function (l) {
      if (t >= l.end) { if (l.who === 2) tell('won', l, 0); return false; }
      const q = quality(shop.item(l.id)), x = roll(s.seed + ' ставка ' + l.no, t), to = next(l), b = BUYS[q], gone = x < b;
      if (!gone && x >= b + BIDS[q] * (l.buy - to) / (l.buy - l.first || 1)) return true;
      if (l.who === 2) { tell('outbid', l, l.bid); l.was = 1; }
      l.who = 1; l.bid = to;
      return !gone && to < l.buy;
    });
    s.sales = s.sales.filter(function (l) {
      if (t < l.end && roll(s.seed + ' продажа ' + l.no, t) >= SOLD[quality(shop.item(l.id))] * ASK[l.ask][1]) return true;
      if (t < l.end) tell('sold', l, l.pay + l.dep); else tell('back', l, 0);
      return false;
    });
    for (let k = s.lots.length; k < COUNT[0]; k++) spawn(s, t, shop);
    if (s.lots.length < COUNT[1] && roll(s.seed + ' новый', t) < (COUNT[1] - s.lots.length) * 0.07) spawn(s, t, shop); /* держится около 150 */
  }
  /* Досчитать торги до now. Возвращает новые итоги: вещи won и back и деньги money игра шлёт герою письмом. */
  function pass(s, now, shop) {
    const to = Math.floor(now / STEP), news = [], move = function (by) { s.lots.concat(s.sales).forEach(function (l) { l.end += by; }); };
    if (to < s.tick) { move(to - s.tick); s.tick = to; } /* часы переведены назад: всё, что идёт, продолжается с тем же остатком */
    while (s.tick < to) {
      /* Игру не открывали дольше двух самых долгих торгов: за один такой срок решилось всё, что касалось героя, середину чужих торгов можно не считать. */
      if (to - s.tick > 2 * LIFE[1]) { for (let k = 0; k < LIFE[1]; k++) step(s, ++s.tick, shop, news); const skip = to - LIFE[1] - s.tick; move(skip); s.tick += skip; }
      step(s, ++s.tick, shop, news);
    }
    return news;
  }
  /* Новые торги: лоты уже идут не первый час. */
  function start(seed, now, shop) {
    const s = { seed: seed, tick: Math.floor(now / STEP) - LIFE[1], no: 0, lots: [], sales: [], log: [] };
    pass(s, now, shop); return s;
  }
  /* Поле из сохранения; known(id) — есть ли такая вещь в игре. Лишнее и испорченное выбрасывается, без зерна или времени — торги начинаются заново (undefined). */
  function clean(raw, known) {
    if (!raw || typeof raw !== 'object' || !whole(raw.seed) || !whole(raw.tick)) return undefined;
    const seen = {}, list = function (x, ok) { return (Array.isArray(x) ? x : []).filter(function (l) { return l && typeof l === 'object' && whole(l.n) && l.n > 0 && known(l.id) && ok(l); }); };
    const live = function (l, most) { const good = whole(l.no) && l.no > 0 && !seen[l.no] && whole(l.end) && l.end <= raw.tick + most; if (good) seen[l.no] = true; return good; };
    const lots = list(raw.lots, function (l) { return whole(l.first) && l.first > 0 && whole(l.buy) && l.buy >= l.first && whole(l.bid) && l.bid <= l.buy && [0, 1, 2].indexOf(l.who) !== -1 && !l.who === !l.bid && live(l, LIFE[1]); })
      .map(function (l) { return Object.assign({ no: l.no, id: l.id, n: l.n, first: l.first, buy: l.buy, bid: l.bid, who: l.who, end: l.end }, l.was ? { was: 1 } : {}); });
    const sales = list(raw.sales, function (l) { return whole(l.pay) && l.pay > 0 && live(l, SALE); }).map(function (l) { return { no: l.no, id: l.id, n: l.n, pay: l.pay, dep: whole(l.dep) ? l.dep : 0, ask: ASK[l.ask] ? l.ask : 1, end: l.end }; });
    const log = list(raw.log, function (l) { return ['won', 'sold', 'back', 'outbid'].indexOf(l.kind) !== -1 && whole(l.money); }).slice(0, LOG).map(function (l) { return { kind: l.kind, id: l.id, n: l.n, money: l.money }; });
    return { seed: raw.seed, tick: raw.tick, no: Object.keys(seen).reduce(function (a, n) { return Math.max(a, +n); }, whole(raw.no) ? raw.no : 0), lots: lots, sales: sales, log: log };
  }
  /* Деньги героя в идущих ставках. */
  function held(s) { return s ? s.lots.reduce(function (a, l) { return a + (l.who === 2 ? l.bid : 0); }, 0) : 0; }
  function lotOf(s, no) { return s.lots.find(function (l) { return l.no === no; }) || null; }
  /* Поставить: сколько денег отдать, 0 — нельзя (уже ставка героя, не хватает, осталось только выкупить). */
  function bid(s, no, money) {
    const l = lotOf(s, no), cost = l ? next(l) : 0;
    if (!l || l.who === 2 || cost >= l.buy || !(money >= cost)) return 0;
    l.bid = cost; l.who = 2; delete l.was; return cost;
  }
  /* Выкупить: { cost, id, n } или null; своя ставка входит в цену. */
  function buy(s, no, money) {
    const l = lotOf(s, no), cost = l ? buyCost(l) : 0; if (!l || !(money >= cost)) return null;
    s.lots = s.lots.filter(function (x) { return x !== l; }); return { cost: cost, id: l.id, n: l.n };
  }
  /* Выставить вещь героя: из сумки её убирает и залог берёт игра. */
  function sell(s, id, n, shop, ask) { const l = { no: ++s.no, id: id, n: n, pay: pay(shop.item(id), n, ask), ask: ask, dep: deposit(shop.item(id), n), end: s.tick + SALE }; s.sales.push(l); return l; }
  /* Снять с торгов: вещь обратно или null, если её уже купили. */
  function withdraw(s, no) { const l = s.sales.find(function (x) { return x.no === no; }); if (!l) return null; s.sales = s.sales.filter(function (x) { return x !== l; }); return l; }
  return Object.freeze({ STEP: STEP, quality: quality, buyPrice: buyPrice, pay: pay, deposit: deposit, next: next, buyCost: buyCost, time: time, pool: pool, start: start, pass: pass, clean: clean, held: held, bid: bid, buy: buy, sell: sell, withdraw: withdraw });
})
