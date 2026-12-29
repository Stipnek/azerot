  /* Полёты на грифонах (план 2.3): «Город» → «Полёты» — список известных точек с ценой; нажал — герой с отрядом летит. Правила — src/core/flights.js (B.flights),
     точки и цены Classic — B.flightPaths (scripts/build_flight_paths.py). hero.flights = { место: 1 } — известные точки. Полёт показан как дорога через чужие
     земли (walkContinent, 200) со скоростью грифона, по изгибам Classic (B.flights.curve). Деньги и новое место — одной записью при посадке: закрыл игру в пути — герой с деньгами там, откуда улетал. */
  function cleanFlights(known) { return known && typeof known === 'object' && !Array.isArray(known) ? B.flights.clean(known, B.flightPaths.points) : undefined; }
  /* Известные точки. Поля ещё нет (новый герой, старое сохранение): столица своей расы и места, где герой точно был, — открытые места,
     дом камня возвращения, взятые и сданные там задания. */
  function flightKnown() {
    const c = S.hero, points = B.flightPaths.points;
    if (c.flights) return c.flights;
    const been = Object.assign({}, c.explored); if (c.hearth && c.hearth.home) been[c.hearth.home] = 1;
    QUESTS.forEach(function (q) { const s = q.tutorial ? 0 : qState(q.k); /* обучение переезжает с героем (placeTraining) */ if (s) been[q.t] = 1; if (s === 3) been[q.e || q.d] = 1; });
    Object.keys(points).forEach(function (k) { if ((points[k].home || []).indexOf(c.race) !== -1) been[k] = 1; });
    return c.flights = B.flights.clean(been, points);
  }
  /* Герой пришёл в место at: true — здесь укротитель грифонов, которого он ещё не знал. */
  function flightLearn(at) {
    const known = flightKnown(); if (!B.flightPaths.points[at] || known[at]) return false;
    known[at] = 1; save(); return true;
  }
  /* Откуда лететь: место героя или ближайший укротитель — сначала в своей зоне, иначе через меньше границ. */
  function flightFrom() {
    const points = B.flightPaths.points; if (points[S.hero.at]) return S.hero.at;
    return Object.keys(points).map(function (k) { const way = worldRoute(k); return { k: k, legs: way ? way.length : Infinity }; }).sort(function (a, b) { return a.legs - b.legs; })[0].k;
  }
  function flightMaster(k) { return B.flightPaths.points[k].npc + ', ' + hearthName(k); }
  function flightRow(r) {
    const p = PLACES[r.place], over = r.route ? r.route.stops.slice(1, -1) : [], poor = r.route && r.route.cost > S.money;
    const note = !r.route ? 'не открыт: ' + hearthName(r.need) : poor ? 'не хватает денег' : over.length ? 'через ' + over.map(hearthName).join(', ') : '';
    return '<button type="button" class="ui-card flight-row" data-fly="' + r.place + '"' + (r.route && !poor ? '' : ' disabled') + '><span><b>' + esc(hearthName(r.place)) + '</b><small>' + esc(ZONES[p.z].name + (note ? ' · ' + note : '')) + '</small></span>' + (r.route ? '<span class="flight-cost">' + (r.route.cost ? moneyHtml(r.route.cost) : 'Бесплатно') + '</span>' : '') + '</button>';
  }
  function flightRender() {
    const from = flightFrom(), here = from === S.hero.at, known = flightKnown(), points = B.flightPaths.points;
    const rows = B.flights.list(points, B.flightPaths.paths, known, from), rest = Object.keys(points).filter(function (k) { return !known[k] && k !== from && points[k].land === points[from].land && B.flightPaths.paths.some(function (p) { return p[1] === k; }); /* в Ночную Гавань никто не летает */ });
    $('flightbody').innerHTML = '<h3>Полёты</h3><p class="hint">' + (here ? '' : 'Идти к: ') + esc(flightMaster(from)) + ' · ' + moneyHtml(S.money) + '</p>'
      + (rows.length ? '<div class="flight-list">' + rows.map(flightRow).join('') + '</div>' : '<p>Лететь некуда</p>')
      + (rest.length ? '<p class="hint">Не открыты: ' + rest.map(function (k) { return esc(hearthName(k)); }).join(', ') + '</p>' : '');
  }
  function flightOpen() {
    if (!elwynnGatherFree() || S.trip) return;
    flightLearn(S.hero.at); flightRender(); $('flightsheet').hidden = false; document.body.classList.add('qlock');
  }
  function flightClose() { $('flightsheet').hidden = true; document.body.classList.remove('qlock'); }
  /* Один тап: дойти до укротителя (обычный путь с засадами), потом лететь. */
  function flightGo(to) {
    if (!elwynnGatherFree() || S.trip) return;
    const from = flightFrom();
    flightClose(); if (S.tab !== 'map') showWorld('map');
    S.rare = null;
    travel(from, function () { flightLearn(from); flightTake(from, to); }, flightMaster(from));
  }
  /* Крылья грифона в полёте: взмахи и парение звучат в те мс, что записаны в анимации его полёта в клиенте (mounts, 175). Возвращает остановку. */
  function flightSound() {
    const fly = SPELL_SOUND.mounts.gryphon.fly, all = fly.reduce(function (a, x) { return a + x.frequency; }, 0);
    let x, left = 0, timers = [], voice = null;
    const next = function () {
      if (left < 1) { let r = Math.random() * all; x = fly.find(function (y) { r -= y.frequency; return r < 0; }) || fly[0]; left = x.repeat[0] + Math.floor(Math.random() * (x.repeat[1] - x.repeat[0] + 1)); }
      left--; timers = [setTimeout(next, x.ms)];
      ['flap', 'glide'].forEach(function (e) { (x[e] || []).forEach(function (ms) { timers.push(setTimeout(function () { voice = spellSound('mount:gryphon', e, 5) || voice; }, ms)); }); });
    };
    window.AzerothAudio.flight(true); next();
    return function () { timers.forEach(clearTimeout); soundStop(voice, 0.4); window.AzerothAudio.flight(false); };
  }
  /* next — перелет по пути в другую зону (link.flight, 280): даром, точку знать не нужно. */
  function flightTake(from, to, next, then) { /* then — полёт посреди пути (bestWay, 280): долетел — идёт дальше; сошёл раньше — путь окончен */
    const r = B.flights.route(B.flightPaths.paths, next ? { [to]: 1 } : flightKnown(), from, to);
    if (!r || r.cost > S.money) { S.trip = null; renderMap(); tvToast(r ? 'Не хватает денег' : 'Туда не долететь'); return; }
    const land = function (at, cost) { /* сошёл раньше — платит за пролетевшие перелёты: сервер берёт цену каждого в его начале (Player.cpp) */
      if (next) { next(); return; }
      restNow(); /* отдых за время до полёта считается по старому месту */
      S.money -= cost;
      crossZone(at, function () { renderHead(); if (then && at === to) { then(); return; } S.trip = null; mapZoomStep(0); zoneIntro(PLACES[at].z); });
    };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { land(to, r.cost); return; }
    const quiet = flightSound(), c = B.flights.curve(B.flightPaths, r.stops);
    const link = function (at, c) { return { name: 'Летим: ' + hearthName(at), yards: c.len[c.len.length - 1], way: c.way, len: c.len }; };
    const early = function (yards) {
      const i = B.flights.nextStop(c.turns, yards), at = r.stops[i]; if (!i) return null;
      const legs = r.stops.slice(0, i + 1), cost = legs.slice(1).reduce(function (sum, k, n) { return sum + B.flightPaths.paths.find(function (p) { return p[0] === legs[n] && p[1] === k; })[3]; }, 0);
      return { name: hearthName(at), link: link(at, B.flights.curve(B.flightPaths, legs)), done: function () { quiet(); land(at, cost); } };
    };
    walkContinent({ speed: B.flights.SPEED, icon: gameIcon('flight'), early: early, link: link(to, c) }, function () { quiet(); land(to, r.cost); });
  }
  $('flightsheet').addEventListener('click', function (ev) {
    if (ev.target.id === 'flightsheet' || ev.target.closest('#flightclose')) { flightClose(); return; }
    const b = ev.target.closest('[data-fly]'); if (b && !b.disabled) flightGo(b.dataset.fly);
  });
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && !$('flightsheet').hidden) flightClose(); });
