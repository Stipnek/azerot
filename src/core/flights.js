(function flightsCore() {
  /* Полёты на грифонах (план 2.3). Правила Classic, источники — docs/evidence/flight-paths-2026-12-26/README.md: точка известна, когда герой дошёл до
     укротителя грифонов (столицу своей расы он знает сразу); летят только через известные точки; цена — сумма прямых перелётов.
     paths: [откуда, куда, ярды, медь]; без цены перелёт не продаётся. known: { место: 1 }. */
  const FLY = 32, RUN = 7; /* ярдов в секунду: PLAYER_FLIGHT_SPEED и baseMoveSpeed MOVE_RUN сервера */
  /* Поле героя: только места, где есть точка. */
  function clean(known, points) {
    const out = {};
    if (known && typeof known === 'object') Object.keys(points).forEach(function (k) { if (Object.prototype.hasOwnProperty.call(known, k) && known[k]) out[k] = 1; });
    return out;
  }
  /* Путь: самый короткий, прямой перелёт всегда короче пересадки. { stops: места по порядку, yards, cost } или null. Откуда — известно всегда: герой стоит у укротителя. */
  function route(paths, known, from, to) {
    const best = {}, todo = [{ stops: [from], yards: 0, cost: 0 }];
    while (todo.length) {
      todo.sort(function (a, b) { return a.yards - b.yards; });
      const n = todo.shift(), at = n.stops[n.stops.length - 1];
      if (best[at]) continue; best[at] = true;
      if (at === to) return n.stops.length > 1 ? n : null;
      paths.forEach(function (p) { if (p[0] === at && known[p[1]] && !best[p[1]] && p[3] > 0) todo.push({ stops: n.stops.concat(p[1]), yards: n.yards + p[2], cost: n.cost + p[3] }); });
    }
    return null;
  }
  /* Известные точки, кроме from, ближние первыми: { place, route }; route: null — путь лежит через точку, которой герой ещё не знает (need). */
  function list(points, paths, known, from) {
    const all = {}; Object.keys(points).forEach(function (k) { all[k] = 1; });
    return Object.keys(points).filter(function (k) { return known[k] && k !== from; }).map(function (k) {
      const r = route(paths, known, from, k), over = r || route(paths, all, from, k);
      return { place: k, route: r, need: r || !over ? null : over.stops.find(function (s) { return s !== from && !known[s]; }), yards: over ? over.yards : Infinity };
    }).sort(function (a, b) { return !a.route - !b.route || a.yards - b.yards; });
  }
  return Object.freeze({ SPEED: FLY / RUN, clean: clean, route: route, list: list });
})()
