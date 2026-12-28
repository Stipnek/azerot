(function mailCore() {
  /* Почта между героями одного сохранения (владелец 2026-12-26). Решения — docs/evidence/mail-2026-12-26/README.md. Письмо лежит у получателя,
     в поле героя mail — списке писем, новые последними; пустой список не хранится (undefined):
       { no — номер в ящике, from — имя отправителя, money, stones — камни призыва, id, n — вещь и сколько штук (нет вещи — 0),
         kind, lot — письмо аукциона: чем кончились торги (won, sold, back, outbid) и о какой вещи речь }
     Приходит сразу. Кошелёк и сумку меняет игра (script-06/366), здесь — что можно отправить и что лежит в ящике. */
  const COST = 30; /* Classic 1.12: отправка стоит 30 меди (VMaNGOS, MailHandler.cpp: reqmoney = money + 30) */
  const AUCTION = ['won', 'sold', 'back', 'outbid'];
  function whole(n) { return Number.isSafeInteger(n) && n >= 0; }
  function full(l) { return l.money > 0 || l.stones > 0 || l.n > 0; }
  /* Почему письмо { money, stones, id, n } не отправить: '' — можно, empty, bad, money, stones, item. have — что есть у героя: { money, stones, free — штук этой вещи }. */
  function why(parcel, have) {
    if (![parcel.money, parcel.stones, parcel.n].every(whole)) return 'bad';
    if (!full(parcel)) return 'empty';
    return parcel.money + COST > have.money ? 'money' : parcel.stones > have.stones ? 'stones' : parcel.n > have.free ? 'item' : '';
  }
  /* Добавить письма в ящик; номера — свои у каждого ящика. */
  function join(box, letters) {
    const out = (box || []).slice(); let no = out.reduce(function (a, l) { return Math.max(a, l.no); }, 0);
    (letters || []).forEach(function (l) { out.push(Object.assign({}, l, { no: ++no })); });
    return out.length ? out : undefined;
  }
  function put(box, from, parcel) { return join(box, [{ from: from, money: parcel.money, stones: parcel.stones, id: parcel.n ? parcel.id : 0, n: parcel.n }]); }
  function find(box, no) { return (box || []).find(function (l) { return l.no === no; }) || null; }
  function drop(box, no) { const out = (box || []).filter(function (l) { return l.no !== no; }); return out.length ? out : undefined; }
  /* Поле из сохранения; known(id) — есть ли такая вещь в игре. Испорченная часть письма пропадает, остальное доходит. */
  function clean(raw, known) {
    return join([], (Array.isArray(raw) ? raw : []).filter(function (l) { return l && typeof l === 'object'; }).map(function (l) {
      const item = whole(l.n) && l.n > 0 && known(l.id);
      return Object.assign({ from: typeof l.from === 'string' ? l.from.slice(0, 12) : '', money: whole(l.money) ? l.money : 0, stones: whole(l.stones) ? l.stones : 0, id: item ? l.id : 0, n: item ? l.n : 0 }, AUCTION.indexOf(l.kind) !== -1 && known(l.lot) ? { kind: l.kind, lot: l.lot } : {});
    }).filter(full));
  }
  return Object.freeze({ COST: COST, why: why, join: join, put: put, find: find, drop: drop, clean: clean });
})()
