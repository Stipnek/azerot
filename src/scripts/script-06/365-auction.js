  /* Аукцион (план 2.6, владелец 2026-12-26): «Город» → «Аукцион» — торги, свои ставки и продажа своих вещей. Правила и цены — src/core/auction.js (B.auction),
     решения — docs/evidence/auction-2026-12-26/README.md. hero.auction — торги героя, появляются, когда он впервые открыл окно. Стрелки, «лучше надетого»,
     строки вещи — те же, что у торговца (020, 360). Каждое действие и каждый итог — одна запись сохранения: вещь и деньги меняются вместе. */
  function cleanAuction(a) { return B.auction.clean(a, function (id) { return !!suffixItem(id); }); }
  /* Города, где в Classic стоят аукционисты Альянса: поле auctioneer места (src/quests/zones). */
  function auctionTowns() { return Object.keys(PLACES).filter(function (k) { return PLACES[k].auctioneer; }); }
  /* Вещь по id без поиска по всему каталогу: торги спрашивают о ней тысячи раз. */
  const auctionItems = new Map();
  function auctionItem(id) {
    if (!auctionItems.size) gearItems.forEach(function (i) { auctionItems.set(i.id, i); });
    if (!auctionItems.has(id)) auctionItems.set(id, suffixItem(id));
    return auctionItems.get(id);
  }
  let auctionStock = null;
  function auctionShop() {
    const h = S.hero, level = hLevel('me'), of = h.cls + level;
    if (!auctionStock || auctionStock.of !== of) {
      auctionStock = { of: of, pool: B.auction.pool(B.auctionGoods, auctionItem, level, function (i) { return canEquipQuestGear(h, i); }), item: auctionItem,
        suffix: function (id, r) { const s = B.rollSuffix(id, function () { return r; }); return s ? s * SUFFIX_ID + id : id; } };
    }
    return auctionStock;
  }
  /* Досчитать торги до этой минуты. Всё, что решилось без героя, — и купленная вещь, и деньги перебитой ставки — приходит письмом, как в Classic
     (владелец 2026-12-28: «нужно письмо с деньгами, если кто-то перебивает мою ставку»). Возвращает новые итоги. */
  function auctionSettle() {
    const h = S.hero, shop = auctionShop(), fresh = !h.auction;
    if (fresh) h.auction = B.auction.start(Math.floor(Math.random() * 2147483648), Date.now(), shop);
    const news = B.auction.pass(h.auction, Date.now(), shop);
    if (news.length) {
      h.mail = MAIL.join(h.mail, news.map(function (e) { const item = e.kind === 'won' || e.kind === 'back'; return { from: 'Аукцион', money: e.money, stones: 0, id: item ? e.id : 0, n: item ? e.n : 0, kind: e.kind, lot: e.id }; }));
      mailBadge();
    }
    if (fresh || news.length) tradeSave();
    return news;
  }
  const AUCTION_NEWS = { won: 'Куплено', outbid: 'Перебили', sold: 'Продано', back: 'Не продано' };
  function auctionLine(e) { const i = auctionItem(e.id); return AUCTION_NEWS[e.kind] + ': <b style="color:' + esc(i.color) + '">' + esc(i.name) + '</b>' + (e.money ? ' <span class="auction-sum">' + moneyHtml(e.money) + '</span>' : ''); }
  function auctionTell(news) {
    if (!news.length) return;
    const sold = news.filter(function (e) { return e.kind === 'sold'; });
    tvToast('Аукцион' + news.slice(-3).map(function (e) { return '<br>' + auctionLine(e); }).join('') + (news.length > 3 ? '<br>Ещё ' + (news.length - 3) + (sold.length ? '<br>Продано на <span class="auction-sum">' + moneyHtml(sold.reduce(function (a, e) { return a + e.money; }, 0)) + '</span>' : '') : '') + '<br>' + (news.length > 1 ? 'Письма' : 'Письмо') + ' на почте', 6500);
  }
  function auctionWelcome() { if (S.hero.auction) auctionTell(auctionSettle()); }
  setInterval(function () {
    if (!S.hero || !S.hero.auction || document.hidden || S.trip || !elwynnGatherFree()) return;
    if (!(auctionDialog && auctionDialog.open) && document.querySelector('dialog[open], .qsheet:not([hidden]), #pop:not([hidden])')) return; /* открыто другое окно: письма и новость — когда закроют */
    const tick = S.hero.auction.tick, news = auctionSettle();
    if (!auctionDialog || !auctionDialog.open) auctionTell(news); else if (S.hero.auction.tick !== tick) auctionDraw(news.map(auctionLine).pop());
  }, 30000);

  let auctionDialog = null, auctionTab = 'lots', auctionPick = '', auctionGot = null, auctionAsk = 1; /* auctionAsk — цена, выбранная для своих вещей; auctionGot — только что купленное: { item, count } */
  const auctionFilter = { wear: false, better: false, kind: '', sort: 'cheap' };
  const AUCTION_SORT = { cheap: ['Сначала дешёвые', function (a, b) { return a.buy - b.buy; }], dear: ['Сначала дорогие', function (a, b) { return b.buy - a.buy; }], soon: ['Скоро конец', function (a, b) { return a.end - b.end; }],
    level: ['По уровню', function (a, b) { return (auctionItem(a.id).requiredLevel || 1) - (auctionItem(b.id).requiredLevel || 1); }] };
  const AUCTION_TIME = ['Мало', 'Средне', 'Долго', 'Очень долго']; /* слова Classic; сколько это на часах игрока — time в src/core/auction.js */
  const AUCTION_ASK = ['Дешевле', 'Обычная', 'Дороже'];
  /* Стрелки списка. Сравнение вещи — сотня прогнозов боя, поэтому окно рисуется сразу: что посчитано за AUCTION_FAST мс — со стрелкой, остальное считается
     порциями между кадрами (gearAhead, 020), и список обновляется один раз. auctionMarks — последние известные ответы, чтобы стрелки не мигали;
     auctionLate — вещи, которые ещё ждут. Время окна не зависит ни от числа лотов, ни от размера каталога (владелец 2026-12-30). */
  const AUCTION_FAST = 20, auctionMarks = new Map(), auctionLate = new Set();
  let auctionUntil = 0;
  function auctionMark(hero, item) {
    if (performance.now() < auctionUntil) auctionMarks.set(item.id, gearMark(hero, item)); else if (item.slot) auctionLate.add(item);
    return auctionMarks.get(item.id) || '';
  }
  function auctionWeapon(i) { return !!i.weaponType && !i.shield; }
  function auctionShown(hero, item) {
    const f = auctionFilter, k = f.kind;
    if (k && !(k === 'use' ? !item.slot : k === 'weapon' ? auctionWeapon(item) : k === 'armor' ? !!item.slot && !auctionWeapon(item) : item.slot === k)) return false;
    if (f.wear && (itemRed(hero, item) || item.consumable && consumableWhy(item))) return false;
    return !f.better || auctionMark(hero, item) === 'up';
  }
  /* Что герой может выставить: то, что можно отдать (tradeBag, 020), если этим торгует аукцион. */
  function auctionBag(hero) {
    const goods = new Set(B.auctionGoods.gear.concat(B.auctionGoods.use));
    return tradeBag(hero).filter(function (i) { return goods.has(i.baseId || i.id) && i.price > 0; });
  }
  function auctionRows(hero) {
    const a = hero.auction, now = Date.now(), left = function (l) { return AUCTION_TIME[B.auction.time(l.end, now)]; };
    const lot = function (l) { return { key: 'lot:' + l.no, item: auctionItem(l.id), n: l.n, note: l.who === 2 ? 'Ваша ставка' : l.was ? 'Перебили' : left(l), cls: l.who === 2 ? 'g' : l.was ? 'r' : '', left: left(l), bid: l.bid || l.first, buy: l.buy, lot: l }; };
    const ended = function (kinds) { return a.log.filter(function (e) { return kinds.indexOf(e.kind) !== -1; }).map(function (e) { return { item: auctionItem(e.id), n: e.n, note: AUCTION_NEWS[e.kind], buy: e.money, over: e.kind }; }); };
    if (auctionTab === 'lots') return [['', a.lots.filter(function (l) { return auctionShown(hero, auctionItem(l.id)); }).sort(AUCTION_SORT[auctionFilter.sort][1]).map(lot)]];
    if (auctionTab === 'bids') return [['', a.lots.filter(function (l) { return l.who === 2 || l.was; }).map(lot)], ['Итоги', ended(['won', 'outbid'])]];
    return [['На торгах', a.sales.map(function (l) { return { key: 'sale:' + l.no, item: auctionItem(l.id), n: l.n, note: left(l), buy: l.pay, sale: l }; })],
      ['В сумке', auctionBag(hero).map(function (i) { const n = tradePart(hero, i); return { key: 'bag:' + i.id, item: i, n: n, note: '', buy: B.auction.pay(i, n, auctionAsk), bag: i }; })], ['Итоги', ended(['sold', 'back'])]];
  }
  function auctionRowHtml(hero, row) {
    const i = row.item, need = i.requiredLevel || 1, mark = row.mark = row.key && row.key === auctionPick ? gearMark(hero, i) : auctionMark(hero, i), high = need > hLevel('me');
    const inside = '<span class="ui-slot' + (itemRed(hero, i) || i.consumable && consumableWhy(i) ? ' red' : '') + '">' + azItemIconHtml(i) + (need > 1 ? '<i class="auction-lvl' + (high ? ' r' : '') + '">' + need + '</i>' : '') + gearMarkHtml(mark) + (row.n > 1 ? '<small>' + row.n + '</small>' : '') + '</span>' +
      '<span class="auction-name"><b style="color:' + esc(i.color) + '">' + esc(i.name) + '</b>' + (row.note ? '<small class="' + (row.cls || '') + '">' + row.note + '</small>' : '') + '</span>' +
      '<span class="auction-price">' + (row.bid ? '<span>' + moneyHtml(row.bid) + '</span>' : '') + (row.buy ? '<b>' + moneyHtml(row.buy) + '</b>' : '') + '</span>';
    if (row.over) return '<div class="auction-row">' + inside + '</div>';
    return '<button type="button" class="ui-card auction-row" data-auction-row="' + row.key + '"' + (row.key === auctionPick ? ' aria-current="true"' : '') + ' aria-label="' + esc(i.name + (row.n > 1 ? ', ' + row.n + ' шт.' : '') + (need > 1 ? ', уровень ' + need : '') + (GEAR_MARK[mark] || '') +
      (row.bid ? ', ставка ' + moneyTxt(row.bid) + ', выкуп ' : ', ') + moneyTxt(row.buy) + (row.note ? ', ' + row.note : '')) + '">' + inside + '</button>';
  }
  function auctionInfoHtml(hero, row) {
    const act = function (name, text, sum, off) { return '<button type="button" class="btn" data-auction-act="' + name + '" data-sum="' + sum + '"' + (off ? ' disabled' : '') + '>' + text + (sum ? '<span>' + moneyHtml(sum) + '</span>' : '') + '</button>'; };
    let acts;
    if (row.lot) { const to = B.auction.next(row.lot), cost = B.auction.buyCost(row.lot); acts = act('bid', 'Ставка', to, row.lot.who === 2 || to >= row.lot.buy || S.money < to) + act('buy', 'Выкуп', cost, S.money < cost); }
    else acts = row.sale ? act('withdraw', 'Снять', 0) : act('sell', 'Выставить', row.buy, S.money < B.auction.deposit(row.item, row.n));
    const dep = row.sale ? row.sale.dep : row.bag ? B.auction.deposit(row.item, row.n) : 0;
    return '<div class="ui-panel auction-info" role="group" aria-label="' + esc(row.item.name) + '"><span class="ui-slot">' + azItemIconHtml(row.item) + '</span><div class="auction-text">' + vendorTipHtml(hero, { item: row.item, name: row.item.name, color: row.item.color, mark: row.mark, act: 'buy' }) + (dep ? '<span class="' + (row.bag && S.money < dep ? 'r' : '') + '">Залог ' + moneyHtml(dep) + '</span>' : '') + '</div>' + (row.bag ? '<div class="auction-acts" role="group" aria-label="Цена">' + AUCTION_ASK.map(function (t, k) { return '<button type="button" class="ui-card auction-ask" data-auction-ask="' + k + '" aria-pressed="' + (k === auctionAsk) + '">' + t + '</button>'; }).join('') + '</div>' : '') + '<div class="auction-acts">' + acts + '</div></div>';
  }
  /* Окно шире телефона — подробности справа от списка, иначе — под строкой. */
  function auctionWide() { return matchMedia('(min-width: 700px)').matches; }
  function auctionDraw(say, whole) { /* whole — всё уже посчитано порциями */
    auctionUntil = whole ? Infinity : performance.now() + AUCTION_FAST; auctionLate.clear();
    const hero = S.hero, d = auctionDialog, list = d.querySelector('.auction-list'), side = d.querySelector('.auction-side'), wide = auctionWide(), top = list.scrollTop, a = hero.auction;
    const groups = auctionRows(hero), rows = groups.flatMap(function (g) { return g[1]; }); let info = '';
    if (!rows.some(function (r) { return r.key && r.key === auctionPick; })) auctionPick = wide ? (rows.find(function (r) { return r.key; }) || {}).key || '' : '';
    MOTION.patch(list, (auctionGot ? '<div class="ui-items">' + lootRowHtml(auctionGot.item, auctionGot.count) + '</div>' : '') + groups.map(function (g) {
      return g[1].length ? (g[0] ? '<h3>' + g[0] + '</h3>' : '') + g[1].map(function (r) {
        const html = auctionRowHtml(hero, r); if (!r.key || r.key !== auctionPick) return html;
        info = auctionInfoHtml(hero, r); return html + (wide ? '' : info);
      }).join('') : '';
    }).join('') || '<p class="auction-empty">' + (auctionLate.size ? 'Сравниваю…' : auctionTab === 'lots' && auctionFilter.better ? 'Лучше надетого нет' : 'Пусто') + '</p>', '[data-auction-row], .auction-info, h3');
    if (top) list.scrollTop = top; MOTION.patch(side, wide ? info : ''); d.classList.toggle('sided', wide && !!info);
    const count = { bids: a.lots.filter(function (l) { return l.who === 2 || l.was; }).length, sell: a.sales.length };
    d.querySelectorAll('[data-auction-tab]').forEach(function (b) { const k = b.dataset.auctionTab, on = k === auctionTab; b.setAttribute('aria-selected', String(on)); b.textContent = { lots: 'Торги', bids: 'Ставки', sell: 'Продать' }[k] + (count[k] ? ' · ' + count[k] : ''); });
    d.querySelector('.auction-filter').hidden = auctionTab !== 'lots';
    d.querySelector('.auction-say').innerHTML = vendorSavePending ? 'Не сохранено' : say || '';
    MOTION.patch(d.querySelector('.auction-money'), moneyHtml(S.money));
    list.setAttribute('aria-busy', String(!!auctionLate.size)); if (!auctionLate.size) return;
    const wait = [...auctionLate];
    gearAhead(function () { return wait; }, function () { if (d.open) auctionDraw(d.querySelector('.auction-say').innerHTML, true); });
  }
  function auctionAct(act, sum) {
    const hero = S.hero, no = +auctionPick.split(':')[1]; let say = '';
    if (!retryVendorSave()) { auctionDraw(); return; }
    const news = auctionSettle(), a = hero.auction, lot = a.lots.find(function (l) { return l.no === no; });
    /* Торги ушли вперёд, пока окно стояло: цена уже не та, что на кнопке, — сначала показать новую. */
    if ((act === 'bid' || act === 'buy') && (!lot || sum !== (act === 'bid' ? B.auction.next(lot) : B.auction.buyCost(lot)))) { auctionDraw(news.length ? auctionLine(news[news.length - 1]) : lot ? 'Новая цена' : 'Лот ушёл'); return; }
    if (act === 'bid') { const cost = B.auction.bid(a, no, S.money); if (!cost) return; S.money -= cost; }
    else if (act === 'buy') { const got = B.auction.buy(a, no, S.money); if (!got) return; S.money -= got.cost; addInventoryItem(hero, got.id, got.n); auctionGot = { item: auctionItem(got.id), count: got.n }; say = AUCTION_NEWS.won; }
    else if (act === 'sell') { const item = auctionBag(hero).find(function (i) { return i.id === no; }); if (!item) { auctionDraw(); return; } const n = tradePart(hero, item); const dep = B.auction.deposit(item, n); if (S.money < dep) { auctionDraw(); return; } takeInventoryItem(hero, item.id, n); S.money -= dep; B.auction.sell(a, item.id, n, auctionShop(), auctionAsk); }
    else { const l = B.auction.withdraw(a, no); if (l) addInventoryItem(hero, l.id, l.n); }
    if (act === 'bid' || act === 'buy' || act === 'sell') uiSound('coins'); tradeSave(); auctionDraw(say);
    if (auctionGot) auctionDialog.querySelector('.auction-list').scrollTop = 0;
  }
  function auctionWindow() {
    const d = document.createElement('dialog'), f = auctionFilter; d.id = 'auction'; d.className = 'ui-win';
    const pick = function (key, label, list) { return '<select data-auction-filter="' + key + '" aria-label="' + label + '">' + list.map(function (o) { return '<option value="' + o[0] + '"' + (f[key] === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>'; };
    const check = function (key, html) { return '<label><input type="checkbox" data-auction-filter="' + key + '"' + (f[key] ? ' checked' : '') + '>' + html + '</label>'; };
    d.innerHTML = '<strong class="ui-title">Аукцион</strong><button type="button" class="ui-close" data-auction-close aria-label="Закрыть"></button><div class="auction-in"><div class="auction-tabs" role="tablist">' +
      ['lots', 'bids', 'sell'].map(function (k) { return '<button type="button" class="ui-tab" role="tab" data-auction-tab="' + k + '"></button>'; }).join('') + '</div><div class="auction-filter" role="group" aria-label="Отбор">' +
      pick('kind', 'Вещи', [['', 'Все вещи'], ['weapon', 'Оружие'], ['armor', 'Броня']].concat(VENDOR_SLOTS.map(function (s) { return [s, gearSlotName(s)]; }), [['use', 'Зелья и свитки']])) +
      pick('sort', 'Порядок', Object.keys(AUCTION_SORT).map(function (k) { return [k, AUCTION_SORT[k][0]]; })) + check('wear', '<span>Могу носить</span>') + check('better', gearMarkHtml('up') + '<span>Лучше надетого</span>') +
      '</div><div class="auction-list"></div><div class="auction-side"></div><div class="auction-foot"><span class="auction-say" role="status"></span><span class="auction-money"></span></div></div>';
    document.body.append(d);
    d.addEventListener('click', function (ev) {
      const at = function (x) { return ev.target.closest('[data-auction-' + x + ']'); }, tab = at('tab'), row = at('row'), act = at('act');
      if (at('close')) d.close();
      else if (tab) { uiSound('sheetTab'); auctionTab = tab.dataset.auctionTab; auctionPick = ''; auctionGot = null; auctionDraw(); d.querySelector('.auction-list').scrollTop = 0; MOTION.turn(d.querySelector('.auction-list')); }
      else if (row) { const key = row.dataset.auctionRow; auctionPick = key === auctionPick && !auctionWide() ? '' : key; auctionGot = null; auctionDraw(); const b = d.querySelector('[data-auction-row="' + key + '"]'), info = b.nextElementSibling; b.focus({ preventScroll: true }); (!auctionWide() && info && info.matches('.auction-info') ? info : b).scrollIntoView({ block: 'nearest' }); }
      else if (at('ask')) { auctionAsk = +at('ask').dataset.auctionAsk; auctionDraw(); d.querySelector('[data-auction-ask="' + auctionAsk + '"]').focus({ preventScroll: true }); }
      else if (act) auctionAct(act.dataset.auctionAct, +act.dataset.sum);
      else if (ev.target.closest('[data-loot-wear]')) setTimeout(auctionDraw); /* надел покупку (lootTap, 360) — стрелки уже другие */
    });
    d.addEventListener('change', function (ev) { const e = ev.target, key = e.dataset.auctionFilter; if (!key) return; f[key] = e.type === 'checkbox' ? e.checked : e.value; auctionPick = ''; auctionGot = null; auctionDraw(); });
    matchMedia('(min-width: 700px)').addEventListener('change', function () { if (d.open) auctionDraw(); });
    return d;
  }
  function auctionOpen() { townOpen('Аукцион', auctionShow); }
  function auctionShow() {
    const news = auctionSettle(); auctionDialog = auctionDialog || auctionWindow(); auctionDialog.setAttribute('aria-label', 'Аукцион: ' + PLACES[S.hero.at].auctioneer);
    auctionPick = ''; auctionGot = null; auctionMarks.clear(); auctionDraw(news.map(auctionLine).pop()); /* сначала список, потом окно: раскладка страницы считается один раз */
    if (!auctionDialog.open) { navIn(auctionDialog, true); windowSound(auctionDialog, 'auctionOpen', 'auctionClose'); auctionDialog.showModal(); }
  }
