(function flightsCore() {
  /* Полёты на грифонах (план 2.3). Правила Classic, источники — docs/evidence/flight-paths-2026-12-26/README.md: точка известна, когда герой дошёл до
     укротителя грифонов (столицу своей расы он знает сразу); летят только через известные точки; цена — сумма прямых перелётов.
     paths: [откуда, куда, ярды по прямой, медь, изгиб]; без цены (null) перелёт не продаётся, 0 — бесплатный. Пересадки выбираются по прямой, летят по изгибу. known: { место: 1 }. */
  const FLY = 32, SHIP = 30, RUN = 7, SLOW = 1.5; /* ярдов в секунду: PLAYER_FLIGHT_SPEED и baseMoveSpeed MOVE_RUN сервера; корабль — скорость транспорта 176310 (gameobject_template, data1); SLOW — наше (владелец 2026-12-28: «полёты можно раза в 3 замедлить»; с 2026-12-30 вдвое медленнее ходьба, а полёт прежний) */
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
      paths.forEach(function (p) { if (p[0] === at && known[p[1]] && !best[p[1]] && typeof p[3] === 'number') todo.push({ stops: n.stops.concat(p[1]), yards: n.yards + p[2], cost: n.cost + p[3] }); });
    }
    return null;
  }
  /* Как летит грифон: точки маршрута клиента (TaxiPathNode). На пересадке не садится: сходит с первого изгиба в точке in и входит во второй в точке out
     (data.turns, taxi_path_transitions сервера; нет строки — предпоследняя и вторая, Player.cpp ActivateTaxiPathTo). { way: [x %, y %], len: ярды от старта, turns: ярды, на которых он
     сворачивает у каждой промежуточной точки, — до этого места ещё можно сойти там }; percent — ярдов в 1% картинки материка (points[место].land). */
  function curve(data, stops) {
    const percent = data.percent[data.points[stops[0]].land], paths = data.paths, turns = data.turns, way = [], len = [], left = [];
    const gap = function (a, b) { return Math.hypot((a[0] - b[0]) * percent[0], (a[1] - b[1]) * percent[1]); }; let first = 0;
    for (let i = 1; i < stops.length; i++) {
      const c = paths.find(function (p) { return p[0] === stops[i - 1] && p[1] === stops[i]; })[4], next = stops[i + 1];
      const turn = !next ? [c.length - 1, 0] : turns[stops[i - 1] + ' ' + stops[i] + ' ' + next] || [c.length - 2, 1];
      for (let k = first; k <= turn[0]; k++) {
        const n = len.length, step = !n ? 0 : k > first ? c[k][2] - c[k - 1][2] : gap(way[n - 1], c[k]);
        way.push([c[k][0], c[k][1]]); len.push(n ? len[n - 1] + step : 0);
      }
      first = turn[1]; if (next) left.push(len[len.length - 1]);
    }
    return { way: way, len: len, turns: left };
  }
  /* Сойти раньше (владелец 2026-12-27): ближайшая промежуточная точка, до поворота у которой грифон ещё не долетел, — номер в stops; 0 — дальше только конец. */
  function nextStop(turns, yards) { return turns.findIndex(function (y) { return y > yards; }) + 1; }
  /* Известные точки, кроме from, ближние первыми: { place, route }; route: null — путь лежит через точку, которой герой ещё не знает (need). На другой материк не летают: его точек нет. */
  function list(points, paths, known, from) {
    const all = {}; Object.keys(points).forEach(function (k) { all[k] = 1; });
    return Object.keys(points).filter(function (k) { return known[k] && k !== from; }).map(function (k) {
      const r = route(paths, known, from, k), over = r || route(paths, all, from, k);
      return { place: k, route: r, need: r || !over ? null : over.stops.find(function (s) { return s !== from && !known[s]; }), yards: over ? over.yards : 0 };
    }).filter(function (r) { return r.route || r.need; }).sort(function (a, b) { return !a.route - !b.route || a.yards - b.yards; });
  }
  return Object.freeze({ SPEED: FLY / RUN / SLOW, SHIP: SHIP / RUN / SLOW, clean: clean, route: route, curve: curve, nextStop: nextStop, list: list });
})()
