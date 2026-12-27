  /* Службы «Города» стоят там же, где в Classic: таверна (призыв), торговец, аукцион (365), почта (366). Герой не на месте — пункт меню называет ближайшее место
     и ведёт туда (владелец 2026-12-27). Торговцы — поле sellers места, таверна — rest: inn или город. */
  function vendorTowns() { return Object.keys(PLACES).filter(function (k) { return PLACES[k].sellers && ZONES[PLACES[k].z].side !== 'horde'; }); }
  const TOWN_SERVICES = { 'Таверна': mailTowns, 'Торговец': vendorTowns, 'Аукцион': auctionTowns, 'Почта': mailTowns }; /* места службы; ящик стоит у каждой таверны */
  function townHere(name) { return TOWN_SERVICES[name]().indexOf(S.hero.at) !== -1; }
  /* Ближайшее по дороге: меньше границ, потом короче путь. */
  function townNear(name) {
    const all = TOWN_SERVICES[name](), own = all.filter(function (k) { return PLACES[k].z === heroZone(); });
    return (own.length ? own : all).map(function (k) { const way = worldWay(k); return { k: k, legs: way.legs.length, len: way.len }; }).sort(function (a, b) { return a.legs - b.legs || a.len - b.len; })[0].k;
  }
  /* Открыть окно службы; не на месте — сначала дойти обычной дорогой. */
  function townOpen(name, show) {
    if (!S.hero || S.trip || S.hero.spirit || !elwynnGatherFree()) return;
    if (townHere(name)) { show(); return; }
    const to = townNear(name); if (S.tab !== 'map') showWorld('map'); S.rare = null;
    travel(to, function () { if (townHere(name)) townOpen(name, show); }, hearthName(to));
  }
  /* Таверна на карте — кружка у названия (владелец 2026-12-27: «добавить таверны везде и герой будет ходить к ближайшей, чтобы там почтой пользоваться»):
     герой доходит туда и открывает «Город»: почта, торговец, призыв. Место — rest: inn в файле зоны, только где в Classic есть трактирщик, и сами города.
     Торговец без таверны — сумка у названия: герой доходит и открывает лавку. */
  function townSign(k) { const p = PLACES[k]; return p.svc ? '' : hearthPlace(k) ? 'tavern' : p.sellers && ZONES[p.z].side !== 'horde' ? 'shop' : ''; }
  function innGo(k) {
    if (!S.hero || S.trip || S.hero.spirit || !elwynnGatherFree()) return;
    const open = function () { if (S.hero.at !== k) return; if (PLACES[k].svc) tavOpen(); else if (townSign(k) === 'shop') vendorOpen(); else $('az-services-toggle').click(); };
    if (S.hero.at === k) { open(); return; }
    S.rare = null; travel(k, function () { renderMap(); open(); }, hearthName(k));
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
