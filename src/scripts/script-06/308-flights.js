  /* Полёты на грифонах (план 2.3): «Город» → «Полёты» — список известных точек с ценой; нажал — герой с отрядом летит. Правила — src/core/flights.js (B.flights),
     точки и цены Classic — B.flightPaths (scripts/build_flight_paths.py). hero.flights = { место: 1 } — известные точки. Полёт показан как дорога через чужие
     земли (walkContinent, 200) со скоростью грифона. Деньги и новое место — одной записью при посадке: закрыл игру в пути — герой с деньгами там, откуда улетал. */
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
    return Object.keys(points).map(function (k) { return { k: k, legs: worldRoute(k).length }; }).sort(function (a, b) { return a.legs - b.legs; })[0].k;
  }
  function flightMaster(k) { return B.flightPaths.points[k].npc + ', ' + hearthName(k); }
  function flightRow(r) {
    const p = PLACES[r.place], over = r.route ? r.route.stops.slice(1, -1) : [], poor = r.route && r.route.cost > S.money;
    const note = !r.route ? 'сначала дойди пешком: ' + hearthName(r.need) : poor ? 'не хватает денег' : over.length ? 'через ' + over.map(hearthName).join(', ') : '';
    return '<button type="button" class="ui-card flight-row" data-fly="' + r.place + '"' + (r.route && !poor ? '' : ' disabled') + '><span><b>' + esc(hearthName(r.place)) + '</b><small>' + esc(ZONES[p.z].name + (note ? ' · ' + note : '')) + '</small></span>' + (r.route ? '<span class="flight-cost">' + moneyHtml(r.route.cost) + '</span>' : '') + '</button>';
  }
  function flightRender() {
    const from = flightFrom(), here = from === S.hero.at, known = flightKnown(), points = B.flightPaths.points;
    const rows = B.flights.list(points, B.flightPaths.paths, known, from), rest = Object.keys(points).filter(function (k) { return !known[k] && k !== from; });
    $('flightbody').innerHTML = '<h3>Полёты</h3><p class="hint">' + (here ? esc(flightMaster(from)) + '. Куда летим?' : 'Сначала дойдём до ближайшего укротителя грифонов: ' + esc(flightMaster(from)) + '.') + ' Деньги: ' + moneyHtml(S.money) + '</p>'
      + (rows.length ? '<div class="flight-list">' + rows.map(flightRow).join('') + '</div>' : '<p>Лететь пока некуда: нужны две точки.</p>')
      + (rest.length ? '<p class="hint">Новая точка открывается, когда герой дойдёт до укротителя грифонов. Ещё не открыты: ' + rest.map(function (k) { return esc(hearthName(k)); }).join(', ') + '.</p>' : '');
  }
  function flightOpen() {
    if (!elwynnGatherFree() || S.trip) return;
    flightLearn(S.hero.at); flightRender(); $('flightsheet').hidden = false; document.body.classList.add('qlock');
  }
  function flightClose() { $('flightsheet').hidden = true; document.body.classList.remove('qlock'); }
  /* Один тап: дойти до укротителя (обычный путь с засадами), потом лететь. «Пропустить» в пути пропускает и полёт. */
  function flightGo(to) {
    if (!elwynnGatherFree() || S.trip) return;
    const from = flightFrom(); let trip = null;
    flightClose(); if (S.tab !== 'map') showWorld('map');
    S.rare = null;
    travel(from, function () { flightLearn(from); flightTake(from, to, !!(trip && trip.skip)); }, flightMaster(from));
    trip = S.trip;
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
    next();
    return function () { timers.forEach(clearTimeout); soundStop(voice, 0.4); };
  }
  function flightTake(from, to, skip) {
    const r = B.flights.route(B.flightPaths.paths, flightKnown(), from, to);
    if (!r || r.cost > S.money) { renderMap(); tvToast(r ? 'На полёт не хватает денег.' : 'Туда отсюда не долететь.'); return; }
    const land = function () {
      restNow(); /* отдых за время до полёта считается по старому месту */
      S.money -= r.cost;
      crossZone(to, function () { renderHead(); mapZoomStep(0); zoneIntro(PLACES[to].z); });
    };
    if (skip || matchMedia('(prefers-reduced-motion: reduce)').matches) { land(); return; }
    const quiet = flightSound();
    walkContinent({ speed: B.flights.SPEED, icon: gameIcon('flight'), link: { name: 'Летим: ' + hearthName(to), yards: r.yards, way: r.stops.map(function (k) { return B.flightPaths.points[k].at; }) } }, function () { quiet(); land(); });
  }
  $('flightsheet').addEventListener('click', function (ev) {
    if (ev.target.id === 'flightsheet' || ev.target.closest('#flightclose')) { flightClose(); return; }
    const b = ev.target.closest('[data-fly]'); if (b && !b.disabled) flightGo(b.dataset.fly);
  });
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && !$('flightsheet').hidden) flightClose(); });
