  /* Службы «Города», которые в Classic стоят не везде: аукцион (365) и почта (366). Герой не на месте — пункт меню называет ближайшее место и ведёт туда. */
  const TOWN_SERVICES = { 'Аукцион': auctionTowns, 'Почта': mailTowns }; /* места службы */
  function townHere(name) { return TOWN_SERVICES[name]().indexOf(S.hero.at) !== -1; }
  /* Ближайшее по дороге: меньше границ, потом короче путь. */
  function townNear(name) {
    const all = TOWN_SERVICES[name](), own = all.filter(function (k) { return PLACES[k].z === heroZone(); });
    return (own.length ? own : all).map(function (k) { const way = worldWay(k); return { k: k, legs: way.legs.length, len: way.len }; }).sort(function (a, b) { return a.legs - b.legs || a.len - b.len; })[0].k;
  }
  /* Открыть окно службы; не на месте — сначала дойти обычной дорогой. */
  function townOpen(name, show) {
    if (!S.hero || S.trip || !elwynnGatherFree()) return;
    if (townHere(name)) { show(); return; }
    const to = townNear(name); if (S.tab !== 'map') showWorld('map'); S.rare = null;
    travel(to, function () { if (townHere(name)) townOpen(name, show); }, hearthName(to));
  }
  document.addEventListener('click', function (ev) {
    if (!S.hero || !ev.target.closest('#az-services-toggle')) return;
    gearAhead(function (h) {
      const lots = townHere('Аукцион') && h.auction ? (auctionShop(), h.auction.lots.map(function (l) { return auctionItem(l.id); })) : [];
      return vendorGoods(h).concat(gearItems.filter(function (i) { return i.slot && inventoryCount(h.items, i.id) > 0; }), lots);
    });
    document.querySelectorAll('#az-services-menu .az-svc-action').forEach(function (b) {
      const name = b.querySelector('strong').textContent; if (!TOWN_SERVICES[name]) return;
      const here = townHere(name); b.classList.toggle('az-svc-far', !here); if (!here) b.querySelector('.az-svc-disabled').textContent = hearthName(townNear(name));
    });
  }, true);
