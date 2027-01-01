  function heroZone() { return S.hero && S.hero.zone && ZONES[S.hero.zone] ? S.hero.zone : 'elwynn'; }
  function viewZone() { return S.view && ZONES[S.view] ? S.view : heroZone(); }
  function qZone(q) { const p = PLACES[qPlace(q)]; return p ? p.z : 'elwynn'; }
  /* Родная зона задания: в журнале Classic оно стоит под ней, где бы его ни брали и ни сдавали. home — в данных, только если берут его в другой зоне. */
  function qHome(q) { return q.home || PLACES[q.t].z; }
  function zoneHas(z) { return QUESTS.some(function (q, i) { return qVisible(i) && qZone(q) === z; }); }
  function zoneSync() {
    let Z = viewZone();
    S.mapZ = Z;
    const m = $('map'); m.dataset.zone = Z; $('mapv').dataset.zone = Z; m.setAttribute('aria-label', 'Карта: ' + ZONES[Z].name);
    mapZoomZone(Z);
    return Z;
  }
  function worldTravelHint(){
    if(!S.hero)return '';
    const here=heroZone(),rows=QUESTS.filter((q,i)=>qState(q.k)!==3&&qVisible(i)&&PLACES[qPlace(q)]&&ZONES[qZone(q)]&&PLACES[ZONES[qZone(q)].entry]?.z===qZone(q));
    const active=rows.filter(q=>qZone(q)!==here&&(qState(q.k)===1||qState(q.k)===2));
    const elsewhere=rows.filter(q=>qZone(q)!==here);
    const targets=active.length?active:!rows.some(q=>qZone(q)===here)?elsewhere:[];
    if(!targets.length)return '';
    const names=[...new Set(targets.map(q=>ZONES[qZone(q)].name))].join(', ');
    return active.length?'Квест ведёт в другую зону: '+names:'Здесь нет доступных заданий. Задания есть: '+names;
  }
  function worldMapButton(){const hint=worldTravelHint();return '<button type="button" class="btn wmb'+(hint?' az-world-travel-hint':'')+'" data-wm="1" title="'+esc(hint||'Карта мира')+'" aria-label="'+esc('Карта мира'+(hint?'. '+hint:''))+'">'+lineIcon('worldmap')+'<span>Карта мира</span></button>';}
  function polyBtn() {
    /* Полигон — значок на точке своего места из файла зоны (поле svc), а не отдельные координаты в коде:
       владелец 2026-12-12 — точка и значок стояли в разных местах. */
    const places=Object.keys(PLACES).filter(function(k){return PLACES[k].svc&&PLACES[k].z===S.mapZ;}).map(function(k){const p=PLACES[k];return '<button class="qn pol" data-poly="'+k+'" style="left:'+p.x+'%;top:'+p.y+'%" aria-label="'+esc(p.name)+'"><span class="mk">'+gameIcon('target')+'</span></button>';}).join('');
    const far=!!S.hero&&!S.walk&&!!S.mapZ&&S.mapZ!==heroZone(),way=far?bestWay(ZONES[S.mapZ].entry):null,by=wayText(way);
    const go=far?'<div class="zgo"><button type="button" class="btn" '+(way?'data-zgo="'+S.mapZ+'">Отправиться: '+esc(ZONES[S.mapZ].name)+(by?'<small>'+by+'</small>':''):'disabled>Дороги нет')/* Лунная поляна — не друиду */+'</button><button type="button" class="btn" data-zhome>К герою</button></div>':'';
    $('mapui').innerHTML=mapZoomButtons()+go+worldMapButton()+(S.hero?'<div class="map-side">'+mapSideHtml()+'</div>'+hearthCastHtml():'');
    return dmEntranceHtml()+places;
  }
  function mapSideHtml(){return sprintButton()+teleportButton()+(S.tport?'':hearthButton());} /* переносы: столбик под «Картой мира» */
  /* Зум карты зоны (2026-12-11). Оригинальная карта Classic на телефоне слишком мала для маркеров:
     слой #map растягивается в MAP_ZOOM раз внутри прокручиваемого окна #mapsc, маркеры остаются своего размера.
     Двигать: пальцем (обычная прокрутка) или мышью; кнопки «+»/«−»/«◎» (к герою) в #mapui. Уровень по умолчанию зависит от ширины окна.
     Камера «за героем» (владелец 2026-12-11): в пути окно держит героя в центре; потянул карту — свободный осмотр до следующего пути или «◎». */
  const MAP_ZOOMS = [1, 1.5, 2, 3];
  let mapZoomLv = null, mapZoomZ = null, mapFollow = true;
  const PHONE_MAP = matchMedia('(max-width: 720px), (orientation: landscape) and (max-height: 599px)'); /* = телефонная раскладка в src/styles.css */
  function mapZoomAuto() { if (PHONE_MAP.matches || PC_VIEW.matches) return 0; const w = $('mapv').clientWidth || innerWidth; return w < 520 ? 2 : w < 760 ? 1 : 0; } /* телефон: карта уже закрывает весь экран */
  function mapZoomApply(cx, cy) {
    const sc = $('mapsc'), z = MAP_ZOOMS[mapZoomLv];
    $('mapv').style.setProperty('--mz', z); $('mapv').classList.toggle('zoomed', z > 1 || PHONE_MAP.matches || PC_VIEW.matches);
    if (cx == null) return;
    sc.scrollLeft = cx / 100 * sc.scrollWidth - sc.clientWidth / 2;
    sc.scrollTop = cy / 100 * sc.scrollHeight - sc.clientHeight / 2;
    if (S.walk && S.walk.fit) S.walk.fit();
  }
  function mapZoomCenter() { const sc = $('mapsc'); return { x: (sc.scrollLeft + sc.clientWidth / 2) / (sc.scrollWidth || 1) * 100, y: (sc.scrollTop + sc.clientHeight / 2) / (sc.scrollHeight || 1) * 100 }; }
  function mapZoomZone(Z) {
    if (mapZoomLv == null) { mapZoomLv = mapZoomAuto(); mapZoomWire(); }
    if (mapZoomZ === Z) return; mapZoomZ = Z;
    const p = S.hero && heroZone() === Z ? mePos() : { x: 50, y: 50 };
    mapZoomApply(p.x, p.y); requestAnimationFrame(function () { mapZoomApply(p.x, p.y); });
  }
  /* Герой (#me) идёт по точкам way ({ x, y } в долях карты, offset — доля пути) через translate, а камера держит его в центре окна, пока игрок не тянет
     карту сам. Место берётся из хода анимации: ни идущий герой, ни камера не заставляют браузер считать раскладку карты на каждом кадре. Размеры карты
     и окна меряются в начале и когда они сменились (fit: масштаб, поворот телефона). */
  function mapWalk(me, way, ms) {
    const sc = $('mapsc'), map = $('map'), a = way[0]; let size = null;
    const frames = function () {
      size = { w: map.clientWidth, h: map.clientHeight, sw: sc.clientWidth, sh: sc.clientHeight };
      return way.map(function (p) { return { translate: (p.x - a.x) / 100 * size.w + 'px ' + (p.y - a.y) / 100 * size.h + 'px', offset: p.offset }; });
    };
    me.style.left = a.x + '%'; me.style.top = a.y + '%';
    const an = me.animate(frames(), { duration: ms, easing: 'linear', fill: 'forwards' }), walk = S.walk;
    walk.fit = function () { if (map.clientWidth !== size.w || map.clientHeight !== size.h || sc.clientWidth !== size.sw || sc.clientHeight !== size.sh) an.effect.setKeyframes(frames()); };
    const follow = function () {
      if (S.walk !== walk || !mapFollow) return;
      const p = wayAt(way, an.effect.getComputedTiming().progress || 0);
      if (size.w > size.sw || size.h > size.sh) { sc.scrollLeft = p.x / 100 * size.w - size.sw / 2; sc.scrollTop = p.y / 100 * size.h - size.sh / 2; }
      requestAnimationFrame(follow);
    };
    requestAnimationFrame(follow);
    return an;
  }
  function mapZoomButtons() {
    return '<div class="mzb" role="group" aria-label="Масштаб карты"><button type="button" class="btn" data-mz="1" aria-label="Приблизить"' + (mapZoomLv >= MAP_ZOOMS.length - 1 ? ' disabled' : '') + '>' + signIcon('plus') + '</button><button type="button" class="btn" data-mz="-1" aria-label="Отдалить"' + (!mapZoomLv ? ' disabled' : '') + '>' + signIcon('minus') + '</button><button type="button" class="btn" data-mz="0" aria-label="К герою">' + signIcon('here') + '</button></div>';
  }
  function mapZoomStep(dir) {
    if (!dir) { const p = S.hero && heroZone() === (S.mapZ || heroZone()) ? mePos() : null; mapFollow = true; if (p) mapZoomApply(p.x, p.y); return; } /* «◎» */
    const c = mapZoomCenter();
    mapZoomLv = Math.max(0, Math.min(MAP_ZOOMS.length - 1, mapZoomLv + dir));
    mapZoomApply(c.x, c.y);
    const box = $('mapui').querySelector('.mzb'); if (box) box.outerHTML = mapZoomButtons();
  }
  function mapZoomWire() { /* перетаскивание мышью; палец прокручивает окно сам. Кнопки «+»/«−» ловит общий обработчик #world. */
    const sc = $('mapsc'); let d = null, dragEnd = 0;
    ['pointerdown', 'wheel'].forEach(function (t) { sc.addEventListener(t, function () { mapFollow = false; }, { passive: true }); }); /* свой осмотр останавливает камеру */
    /* Телефон повернули или окно сменило размер: пока игрок не сдвинул карту сам, герой снова в центре. */
    if (typeof ResizeObserver === 'function') new ResizeObserver(function () { if (S.walk && S.walk.fit) S.walk.fit(); if (mapFollow && !S.walk && sc.clientWidth) mapZoomStep(0); }).observe(sc);
    /* Колесо мыши: шаг масштаба, место под курсором остаётся под ним. */
    let wheelAt = 0;
    sc.addEventListener('wheel', function (e) {
      if (!e.deltaY || e.ctrlKey) return; e.preventDefault(); if (e.timeStamp - wheelAt < 160) return; wheelAt = e.timeStamp;
      const was = mapZoomLv, r = sc.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top, x = (sc.scrollLeft + dx) / sc.scrollWidth, y = (sc.scrollTop + dy) / sc.scrollHeight;
      mapZoomStep(e.deltaY < 0 ? 1 : -1); if (was === mapZoomLv) return;
      sc.scrollLeft = x * sc.scrollWidth - dx; sc.scrollTop = y * sc.scrollHeight - dy;
    }, { passive: false });
    sc.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse' || e.button) return; d = { x: e.clientX, y: e.clientY, l: sc.scrollLeft, t: sc.scrollTop, moved: false }; });
    addEventListener('pointermove', function (e) { if (!d) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; if (Math.abs(dx) + Math.abs(dy) > 6) d.moved = true; if (d.moved) { sc.scrollLeft = d.l - dx; sc.scrollTop = d.t - dy; } });
    addEventListener('pointerup', function () { if (d && d.moved) dragEnd = Date.now(); d = null; });
    sc.addEventListener('click', function (e) { if (Date.now() - dragEnd < 300) { e.stopPropagation(); e.preventDefault(); } }, true);
  }
  function emptyZoneHtml(Z) {
    const other = Object.keys(ZONES).filter(function (z) { return z !== Z && zoneHas(z); });
    return '<h3>' + (Z === 'elwynn' ? 'Все квесты сданы' : 'Здесь пока тихо') + '</h3>' + (other.length ? '<p>Задания: ' + other.map(function (z) { return esc(ZONES[z].name); }).join(', ') + '</p>' : '');
  }
  function pnz(pl) { const p = PLACES[pl], z = S.mapZ || viewZone(); return p.name + (p.z !== z ? ' (' + ZONES[p.z].name + ')' : ''); }
  /* Предыстория зоны: показывается один раз при первом входе. */
  const ZONE_INTRO = {}; /* text per zone: map.intro in the zone files */
  QUEST_DATA.zones.forEach(function (z) { ZONE_INTRO[z.key] = z.intro; });
  function zoneIntro(z) {
    const c = S.hero, t = ZONE_INTRO[z]; if (!c || !t) return;
    c.intro = c.intro || {}; if (c.intro[z]) return;
    c.intro[z] = 1; save();
    $('pop-c').innerHTML = '<p class="sect">' + sideCrest(ZONES[z].side) + ' ' + esc(ZONES[z].name) + ' <small>' + ZONES[z].lv + ' ур.</small></p><p>' + esc(t) + '</p><div class="row"><button class="go" type="button" onclick="document.getElementById(\'pop\').hidden=true">В путь</button></div>';
    $('pop').hidden = false;
  }
  /* Место для музыки и фона (script-03): подземелье, Штормград (ворота и полигон), иначе зона героя. */
  function soundPlace() { return run ? run.dk : S.polyOn || (S.hero && S.hero.at === 'ew_stormwind') ? 'stormwind' : heroZone(); }
  /* Герой теперь стоит в месте place (перенос, переход границы): место, зона, звук, сохранение. */
  function standAt(place) {
    const c = S.hero, z = PLACES[place].z;
    c.zone = z; c.at = place; c.pos = spot(place); S.view = z; S.walk = null; S.qopen = false; S.hub = null; placeTraining();
    window.AzerothAudio.world(soundPlace()); save();
  }
  /* Переход границы: герой стоит на той же дороге с другой стороны (place — место новой зоны), next — продолжение пути. */
  function crossZone(place, next) {
    standAt(place); exploreHere(place); renderMap(); next();
  }
  /* Цепочка «Рыбья опасность» как в Классике: разговоры и поиск, без боёв (их бои — enc в src/quests/zones/elwynn.json). */
  const AMBUSH_P = 0.05;
  /* Скорость ходьбы по карте одна для всех путей (владелец 2026-12-12: «одинаковой всегда, ножками»): единиц pdist в секунду.
     Соседнее место ~3–4 с, через всю зону ~20 с (владелец 2026-12-30: «замедлить ходьбу, но всё ещё быстрее, чем в реальном вов»; было вдвое быстрее). Маунт потом — множитель этой скорости. Тестам — адрес ?testwalk=N, как ?testspeed (230). */
  const WALK_TEST = Math.min(256, Math.max(1, Number(TEST_ADDRESS.get('testwalk')) || 1)), WALK = 20, WALK_SPEED = WALK * WALK_TEST, ELWYNN_YARDS = 3470; /* ширина карты Элвинна (400 единиц pdist) в ярдах Classic: scripts/data/classic-map-regions.json */
  /* Вне боя (числа Classic — B.skillBook.OUTSIDE): маг с 20 ур. переносится к воротам города — городов-зон в игре нет; без дороги, засад и руны, чтение — 10 секунд, как у камня (189).
     Куда — выбирает сам (владелец 2026-12-27): «Телепорт» раскрывает города на месте камня возвращения; доступен один — он сразу на кнопке.
     Друид с 30 ур. ходит в походном облике. */
  function outsideSkill(id) { const d = B.skillBook.OUTSIDE[id]; return S.hero && S.hero.cls === d.cls && hLevel('me') >= d.level && (!d.quest || qState(d.quest) > 0) ? d : null; }
  function teleportCities() { return Object.keys(B.skillBook.OUTSIDE).map(outsideSkill).filter(function (d) { return d && d.city && d.city !== S.hero.at; }).map(function (d) { return d.city; }); }
  /* Куда — по имени заклинания: «Лунная поляна», а не место, где герой встанет. */
  function teleportName(at) { const O = B.skillBook.OUTSIDE, id = Object.keys(O).find(function (k) { return O[k].city === at; }); return O[id].name.replace(/^Телепортация(: | в )/, ''); }
  function teleportButton() {
    const to = teleportCities(), city = function (at) { const n = esc(teleportName(at)), reads = !!S.hearth && S.hearth.spell && S.hearth.to === at; return '<button type="button" class="btn" data-teleport="' + at + '"' + (reads ? ' aria-pressed="true"' : '') + ' aria-label="Телепортация: ' + n + '">' + lineIcon('teleport') + '<span>' + n + (reads ? '<small>читаем</small>' : '') + '</span></button>'; };
    return to.length < 2 ? to.map(city).join('') : '<button type="button" class="btn" data-teleport-list aria-expanded="' + !!S.tport + '">' + lineIcon('teleport') + '<span>Телепорт</span></button>' + (S.tport ? to.map(city).join('') : '');
  }
  function teleportList(open) { if (!!S.tport === open) return; S.tport = open; hearthDraw(); }
  document.addEventListener('click', function (ev) { if (S.tport && !ev.target.closest('.map-side')) teleportList(false); }, true); /* нажал мимо — список закрыт */
  function teleport(at) {
    if (teleportCities().indexOf(at) === -1 || S.walk || S.amb || S.trip || S.gatherBusy) return;
    const again = S.hearth && S.hearth.spell && S.hearth.to === at; hearthStop(); if (again || !hearthFree()) return; /* второе нажатие — отмена */
    autoTravel(); S.tport = false; hearthCast(at, true, null);
  }
  /* Облик друида в пути: походный с 30 ур.; кошка с 20 — когда «Кошачья скорость» делает её быстрее (17002, 24866: бег в облике кошки +15/30%). */
  function walkForm() {
    const travel = outsideSkill('travelform'); if (travel) return { icon: 'travelform', pct: travel.speedPct };
    const c = S.hero, swift = c && c.cls === 'druid' && FERAL_FORMS[specKey('me')] && hLevel('me') >= CAT_FORM_LEVEL ? (armsLoadout('me').talents || {}).felineswift || 0 : 0;
    return swift ? { icon: 'catform', pct: 15 * swift } : null;
  }
  function travelFormHtml() { const f = walkForm(); return f ? '<span class="me-form">' + gameIcon(f.icon, f.icon === 'catform' ? FORM_ICONS.catform : null) + '</span>' : ''; } /* видно только в пути */
  let walkedAt = 0; /* когда герой остановился: в дороге из нескольких частей облик меняется один раз */
  /* Дух гепарда (владелец 2026-12-17): охотник с 20 ур. ходит по карте быстрее на число ранга Classic (5118: +30%); у отряда на карте духа стаи нет. */
  function walkMul() { if (S.hero.spirit) return B.spirit.speed(S.hero.race); if (sneakOn()) return sneakSpeed(); /* незаметность разбойника (305) */ const form = walkForm(); if (form) return 1 + form.pct / 100; const r = S.hero && S.hero.cls === 'hunter' ? B.hunterClassic.rank({ level: hLevel('me') }, 'cheetah') : null; const T = armsLoadout('me').talents || {};
    if (S.hero && S.hero.cls === 'paladin') return 1 + 0.04 * (T.pursuit || 0); /* Стремление к справедливости (26022, 26023) */
    return 1 + (r && r.level <= hLevel('me') ? (r.speed + 3 * (T.pathfinding || 0)) / 100 : 0); /* Знание троп (19559, 19560) */
  }
  /* Подпись пути: на сколько герой быстрее обычного шага (владелец 2027-01-01: «не вижу скорости бега в кошке»). */
  function paceHtml() {
    const pct = S.hero.spirit ? 0 : Math.round((walkMul() - 1) * 100), form = walkForm(); if (pct <= 0) return '';
    return '<small class="wpace">' + (form && !sneakOn() ? (form.icon === 'catform' ? 'Облик кошки' : 'Походный облик') + ': скорость' : 'Скорость') + ' +' + pct + '%</small>';
  }
  function pdist(a, b) { const dx = (a.x - b.x) * 4, dy = (a.y - b.y) * 5; return Math.sqrt(dx * dx + dy * dy); }
  /* Герой стоит ровно в месте и идёт ровно по дороге (координаты карты). Чтобы не закрывать маркер места, стоящий кружок сдвинут
     на постоянные пиксели в CSS (.me), а не в процентах карты: на увеличенной карте процентный сдвиг уводил его далеко от места. */
  function spot(pl) { const p = PLACES[pl]; return { x: p.x, y: p.y }; }
  /* Сеть дорог зоны строится сама из дорог зоны (настоящие дороги Classic, src/quests/zones/*.json roads), для любой новой зоны так же. Узлы — места и точки дорог.
     Перекрёсток есть везде, где дороги пересекаются, идут через одну точку или вплотную (JOIN): с одной можно свернуть на другую, не доходя до места, где обе
     кончаются (владелец 2026-12-30: от башни Азоры в Красногорье шёл через Златоземье). Место в стороне от дороги идущий мимо обходит (passBy).
     Портал Classic между местами зоны (Дарнасс и Рут'теран) — шаг без пути, точка за ним с пометкой jump.
     Из почти равных путей герой берёт тот, где меньше чужих мест: каждое по пути при выборе считается за VISIT лишнего пути, проход мимо места — за половину; тропа — дорога без точек, прямо через поле, — на FIELD длиннее дороги по карте (extra).
     Ответ: nodes — узлы по ключу, у каждого to — соседи; steps — куски дорог между соседними узлами. */
  const roadNets = {}, JOIN = 4, ASIDE = .6, VISIT = 10, FIELD = .2; /* JOIN и VISIT — в единицах pdist: 1% и 2,5% ширины карты */
  function roadNodes(r) { return [Object.assign({ id: r[0] }, spot(r[0]))].concat(r[2].map(function (w) { return { id: w[0] + ' ' + w[1], x: w[0], y: w[1] }; }), Object.assign({ id: r[1] }, spot(r[1]))); }
  /* Дороги к месту в стороне сворачивают с большой дороги в двух соседних точках: идущий мимо проходит между ними прямо (владелец 2026-12-31: «заворачивает во всякие
     места, а не по дороге»). ASIDE — насколько прямая короче захода в место; у места на самой дороге или на перекрёстке она почти не короче, его так не обойти. */
  function passBy(nodes, lines) {
    Object.keys(nodes).filter(function (id) { return PLACES[id]; }).forEach(function (id) {
      const at = nodes[id], near = lines.filter(function (s) { return s.a === at || s.b === at; }).map(function (s) { return s.a === at ? s.b : s.a; }).filter(function (n) { return !PLACES[n.id]; });
      near.forEach(function (a, i) { near.slice(i + 1).forEach(function (b) { if (pdist(a, b) <= ASIDE * (pdist(a, at) + pdist(at, b))) lines.push({ a: a, b: b, on: [], extra: VISIT / 2 / pdist(a, b) }); }); });
    });
  }
  /* Точка, где пересеклись отрезки s и t; нет — null. */
  function crossing(s, t) {
    const ax = s.b.x - s.a.x, ay = s.b.y - s.a.y, bx = t.b.x - t.a.x, by = t.b.y - t.a.y, d = ax * by - ay * bx, x = t.a.x - s.a.x, y = t.a.y - s.a.y;
    const k = (x * by - y * bx) / d, m = (x * ay - y * ax) / d;
    return d && k >= 0 && k <= 1 && m >= 0 && m <= 1 ? { x: s.a.x + ax * k, y: s.a.y + ay * k } : null;
  }
  function roadNet(z) {
    if (roadNets[z]) return roadNets[z];
    const nodes = {}, lines = [], steps = [], seen = {}, node = function (p) { return nodes[p.id] = nodes[p.id] || Object.assign({ to: [] }, p); };
    const link = function (a, b, jump, extra) { const cost = (jump ? 0 : pdist(a, b)) * (1 + (extra || 0)); a.to.push({ n: b, cost: cost, jump: jump }); b.to.push({ n: a, cost: cost, jump: jump }); if (!jump) steps.push([a, b]); };
    /* узел в точке p отрезка s: его конец или новый */
    const mark = function (s, p) { const n = [s.a, s.b].concat(s.on).find(function (e) { return pdist(e, p) < .01; }) || p.to && p || node({ id: p.x.toFixed(3) + ' ' + p.y.toFixed(3), x: p.x, y: p.y }); if (n !== s.a && n !== s.b && s.on.indexOf(n) < 0) s.on.push(n); return n; };
    ROADS.forEach(function (r) {
      const a = PLACES[r[0]], b = PLACES[r[1]]; if (!a || !b || a.z !== z || b.z !== z) return;
      const line = roadNodes(r).map(node);
      for (let i = 1; i < line.length; i++) {
        const key = [line[i - 1].id, line[i].id].sort().join('|'); if (seen[key]) continue; seen[key] = 1; /* кусок, общий у нескольких дорог */
        if (r[3]) link(line[i - 1], line[i], true); else lines.push({ a: line[i - 1], b: line[i], on: [], extra: r[2].length ? 0 : FIELD });
      }
    });
    passBy(nodes, lines);
    const own = Object.keys(nodes).map(function (id) { return nodes[id]; });
    lines.forEach(function (s, i) { lines.slice(i + 1).forEach(function (t) {
      if (s.a === t.a || s.a === t.b || s.b === t.a || s.b === t.b) return;
      const p = crossing(s, t); if (p) mark(t, mark(s, p));
    }); });
    own.forEach(function (n) { lines.forEach(function (s) {
      if (s.a === n || s.b === n || s.on.indexOf(n) >= 0) return;
      const p = B.spirit.nearest([s.a, s.b], n); if (pdist(p, n) <= JOIN) { const m = mark(s, p); if (m !== n) link(n, m); }
    }); });
    lines.forEach(function (s) { [s.a].concat(s.on.sort(function (p, q) { return pdist(s.a, p) - pdist(s.a, q); }), s.b).forEach(function (n, i, all) { if (i) link(all[i - 1], n, false, s.extra); }); });
    return roadNets[z] = { nodes: nodes, steps: steps };
  }
  function stepLen(a, b) { return b.jump ? 0 : pdist(a, b); }
  /* Самый короткий путь по дорогам от места или узла a до места b (или узла b зоны z): узлы сети; дороги нет — напрямик. */
  function roadPath(a, b, z) {
    const net = roadNet(z || PLACES[b].z).nodes, from = net[a], goal = net[b], straight = [from || PLACES[a], goal || PLACES[b]].map(function (p) { return { n: p }; });
    if (a === b) return straight.slice(0, 1); if (!from || !goal) return straight;
    const best = new Map([[from, { n: from, cost: 0 }]]), todo = new Set([from]);
    while (todo.size) {
      let u = null; todo.forEach(function (n) { if (!u || best.get(n).cost < best.get(u).cost) u = n; });
      if (u === goal) break; todo.delete(u);
      u.to.forEach(function (e) { const cost = best.get(u).cost + e.cost + (PLACES[e.n.id] && e.n !== goal ? VISIT : 0), was = best.get(e.n); if (!was || cost < was.cost) { best.set(e.n, { n: e.n, cost: cost, prev: u, jump: e.jump }); todo.add(e.n); } });
    }
    if (!best.has(goal)) return straight;
    const out = []; for (let s = best.get(goal); s; s = s.prev && best.get(s.prev)) out.unshift(s);
    return out;
  }
  const ELWYNN_ALIGNED = new WeakSet();
  const LIGHTHOUSE_ART_ALIGNED = new WeakSet();
  function mePos() {
    const c = S.hero; if (!c) return { x: 50, y: 50 };
    if (c.zone === 'westfall' && c.at === 'lighthouse' && !LIGHTHOUSE_ART_ALIGNED.has(c)) {
      c.pos = { x: PLACES.lighthouse.x, y: PLACES.lighthouse.y };
      LIGHTHOUSE_ART_ALIGNED.add(c);
    }
    /* Old saves retain logical locations; only their old artwork-space position changes.
       2026-12-11: every zone map is the original Classic map (scripts/build_classic_maps.py), so a saved position from the
       old art is moved onto the hero's place once per session in any zone, not only in Elwynn. */
    if (!ELWYNN_ALIGNED.has(c)) {
      ELWYNN_ALIGNED.add(c);
      c.pos = c.at && PLACES[c.at] && PLACES[c.at].z === heroZone() ? spot(c.at) : heroZone() === 'elwynn' && !c.spirit && !(c.pos && c.pos.road) ? null : c.pos; /* road — встал на дороге или у редкого врага уже на карте Classic */
    }
    if (!c.pos) { c.at = qState('report_goldshire') === 3 ? 'goldshire' : 'abbey'; c.pos = spot(c.at); }
    return c.pos;
  }
  function meHtml() { const c = S.hero; if (!c || heroZone() !== (S.mapZ || heroZone())) return ''; const p = mePos(); return spiritBodyHtml() + '<div class="me' + (c.spirit ? ' spirit' : sneakOn() ? ' sneaking' : '') + '" id="me" style="left: ' + p.x + '%; top: ' + p.y + '%; --cc: var(--c-' + c.cls + ')" aria-hidden="true">' + classBadge(c.cls,effectiveSpec(c)) + (c.spirit ? '' : travelFormHtml()) + '</div>'; }
  function routeTo(pl) {
    const c = S.hero, from = mePos(), pts = [{ x: from.x, y: from.y }];
    let start = c.at && PLACES[c.at] ? c.at : null;
    if (start === pl) return pts;
    if (!start) return offRoadLine(from, pl);
    pts.push.apply(pts, roadLine(start, pl).slice(1));
    return pts;
  }
  function lineLen(pts) { let l = 0; for (let i = 1; i < pts.length; i++) l += stepLen(pts[i - 1], pts[i]); return l; }
  /* Ближайшая к точке p дорога зоны z: { a, b — её места, line — точки, foot — где к ней выйти }; дорог нет — null. */
  function nearRoad(z, p) {
    let best = null, bd = Infinity;
    ROADS.forEach(function (r) {
      if (r[3] || PLACES[r[0]].z !== z || PLACES[r[1]].z !== z) return;
      const line = roadNodes(r), foot = B.spirit.nearest(line, p), d = pdist(foot, p);
      if (d < bd) { bd = d; best = { a: r[0], b: r[1], line: line, foot: foot }; }
    });
    return best;
  }
  /* Ближайший к точке p кусок сети дорог зоны z, вместе с проходами мимо мест: { ends — узлы на его концах, foot — где к нему выйти }; дорог нет — null. */
  function nearStep(z, p) {
    let best = null, bd = Infinity;
    roadNet(z).steps.forEach(function (s) { const foot = B.spirit.nearest(s, p), d = pdist(foot, p); if (d < bd) { bd = d; best = { ends: [s[0].id, s[1].id], foot: foot }; } });
    return best;
  }
  /* Герой стоит не у места (у редкого врага, 307, или где его остановила засада): до ближайшей дороги и дальше по ней (владелец 2026-12-27). Напрямик —
     только если место ближе дороги или дороги к нему нет. */
  function offRoadLine(from, pl) {
    const to = spot(pl), straight = [{ x: from.x, y: from.y }, to], r = nearStep(PLACES[pl].z, from);
    if (!r || pdist(from, to) <= pdist(from, r.foot) || !ROADS.some(function (x) { return x[0] === pl || x[1] === pl; })) return straight;
    return r.ends.map(function (id) { return [{ x: from.x, y: from.y }, { x: r.foot.x, y: r.foot.y }].concat(roadLine(id, pl)).filter(function (p, i, all) { return !i || p.jump || pdist(p, all[i - 1]) > 1e-6; }); }) /* с середины дороги — в обе стороны, развилки на ней учтены */
      .sort(function (a, b) { return lineLen(a) - lineLen(b); })[0];
  }
  /* Путь героя к точке p своей зоны (редкий враг, 307): по дорогам до ближайшего к ней куска дороги, оттуда напрямик; кто уже ближе дороги — сразу напрямик. */
  function pointLine(p) {
    const z = heroZone(), from = mePos(), me = { x: from.x, y: from.y }, end = { x: p.x, y: p.y }, to = nearStep(z, p);
    if (!to || pdist(me, end) <= pdist(to.foot, end)) return [me, end];
    const at = roadNet(z).nodes[S.hero.at] ? S.hero.at : null, out = at ? { ends: [at] } : nearStep(z, me), foot = function (s) { return s.foot ? [{ x: s.foot.x, y: s.foot.y }] : []; };
    const ways = !at && out.ends.join() === to.ends.join() ? [[]] : []; /* уже на том же куске дороги */
    out.ends.forEach(function (a) { to.ends.forEach(function (b) { ways.push(roadLine(a, b, z)); }); });
    return ways.map(function (line) { return [me].concat(foot(out), line, foot(to), end).filter(function (q, i, all) { return !i || q.jump || pdist(q, all[i - 1]) > 1e-6; }); })
      .sort(function (a, b) { return lineLen(a) - lineLen(b); })[0];
  }
  /* Дорога от места a до места b точками, вместе с самими местами. */
  function roadLine(a, b, z) {
    return roadPath(a, b, z).map(function (s) { return Object.assign({ x: s.n.x, y: s.n.y }, s.jump ? { jump: 1 } : {}); });
  }
  function routeLen(pl) { return lineLen(routeTo(pl)); }
  /* Открытие места, как в Classic: опыт один раз на героя, когда он дошёл до места (B.exploreXp, область Classic — поле area места в файле зоны). */
  function exploreHere(at) {
    const c = S.hero, p = PLACES[at], flight = !!p && flightLearn(at); /* укротитель грифонов (308) */
    if (!p || !p.explore || (c.explored = c.explored || {})[at]) { if (flight) tvToast('Открыта точка полёта: ' + esc(hearthName(at))); return; }
    c.explored[at] = 1;
    const xp = giveXp({ explore: p.explore, size: 1 }).main;
    syncLevel(); save();
    if (xp || flight) tvToast('Открыто: ' + esc(p.name) + (xp ? '<br>+' + xp + ' опыта' : '') + (flight ? '<br>Новая точка полёта' : ''));
  }
  /* Кружок мейна идёт по дорогам к месту pl. stopFrac > 0: остановиться на этой доле пути (засада). Путь не пропускается,
     как в Classic; «Остановиться» — герой встаёт там, где он сейчас, дело, за которым он шёл, отменено (владелец 2026-12-27). Касание карты путь не трогает.
     pl — точка, а не ключ места: { x, y — конец, name — подпись; way — точки пути, без них напрямик (редкий враг, 307); дух (187): caption — вся подпись,
     still — стоять, а не скользить: «уменьшить движение» }. */
  /* Точка пути на доле t: way — точки с долями offset. */
  function wayAt(way, t) {
    const i = Math.max(1, way.findIndex(function (p) { return p.offset >= t; })), p = way[i - 1], q = way[i], k = q.offset > p.offset ? (t - p.offset) / (q.offset - p.offset) : 1;
    return { x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k };
  }
  function walkTo(pl, done, stopFrac) {
    mapOnly();
    const c = S.hero, own = typeof pl === 'object', tp = own ? pl : PLACES[pl], at = own ? null : pl, pts = own ? pl.way || [Object.assign({}, mePos()), { x: pl.x, y: pl.y }] : routeTo(pl), seg = [];
    let total = 0;
    for (let i = 1; i < pts.length; i++) { const d = stepLen(pts[i - 1], pts[i]); seg.push(d); total += d; }
    const end = function (p, at) { restNow(); /* отдых за время до ухода — по старому месту */ c.pos = at ? spot(at) : { x: p.x, y: p.y, road: 1 }; c.at = at; S.walk = null; xpBarRefresh(); save(); window.AzerothAudio.world(soundPlace()); exploreHere(at); };
    if (total < 1) { end(pts[pts.length - 1], at); done(false); return; }
    const goal = stopFrac ? total * stopFrac : total;
    const ms = Math.max(300, goal * 1000 / (WALK_SPEED * walkMul()));
    const cut = [pts[0]];
    let acc = 0;
    for (let i = 0; i < seg.length; i++) {
      if (stopFrac && acc + seg[i] >= goal - 0.01) { const t = seg[i] ? Math.min(1, (goal - acc) / seg[i]) : 1; cut.push({ x: pts[i].x + (pts[i + 1].x - pts[i].x) * t, y: pts[i].y + (pts[i + 1].y - pts[i].y) * t }); break; }
      acc += seg[i]; cut.push(pts[i + 1]);
    }
    const last = cut[cut.length - 1];
    S.qopen = false; S.hub = null; renderMap();
    const map = $('map');
    $('mapv').classList.add('walking'); mapFollow = true; mapZoomApply(pts[0].x, pts[0].y);
    map.insertAdjacentHTML('beforeend', '<svg class="route" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="' + pts.map(function (p, i) { return (!i || p.jump ? 'M' : 'L') + p.x + ' ' + p.y; }).join('') + '"/></svg><span class="dest" style="left: ' + tp.x + '%; top: ' + tp.y + '%"></span>');
    $('mapui').insertAdjacentHTML('beforeend', '<div class="wcap" role="status">' + (tp.caption || 'Идём: ' + (S.trip && S.trip.goal ? esc(S.trip.goal) : esc(tp.label || tp.name))) + (tp.caption ? '' : ' <button type="button" class="btn wskip" data-walkstop>Остановиться</button>' + paceHtml()) + '</div>'); /* дух бежит к телу сам, другого дела у него нет; в окне карты, а не на её слое: камера увозила кнопку за край */
    const me = $('me'); if (me) { me.classList.add('mw'); if (Date.now() - walkedAt > 500) me.classList.add('turn'); }
    window.scrollTo(0, 0);
    let run2 = 0, an = null;
    const kf = cut.map(function (p, i) { if (i) run2 += stepLen(cut[i - 1], p); return { x: p.x, y: p.y, offset: Math.min(1, run2 / goal) }; });
    kf[kf.length - 1].offset = 1;
    const stand = function (p) {
      if (an) { an.onfinish = null; an.cancel(); }
      if (me) { me.style.left = p.x + '%'; me.style.top = p.y + '%'; me.classList.remove('mw', 'turn'); }
      walkedAt = Date.now();
      $('mapv').classList.remove('walking'); document.querySelectorAll('#mapui .wcap, #map .route, #map .dest').forEach(function (e) { e.remove(); }); /* дорога кончилась: у торговца, почты и таверны карта после прихода не перерисовывается */
    };
    const fin = function () {
      if (!S.walk) return;
      stand(last); end(last, stopFrac ? null : at); done(!!stopFrac);
    };
    const stop = function () {
      if (!S.walk || !an) return;
      autoOff(); /* 225 */
      const p = wayAt(kf, an.effect.getComputedTiming().progress || 0), near = Object.keys(PLACES).find(function (k) { return PLACES[k].z === heroZone() && pdist(PLACES[k], p) < 1; }) || null, lost = S.escort && ESCORT[S.escort.k];
      stand(p); S.trip = null; S.escort = null; S.rare = null; end(near ? spot(near) : p, near); renderMap();
      if (lost) elwynnGatherMsg(lost.msg.lost, true); /* бросил спутника посреди дороги: задание можно начать заново */
    };
    S.walk = { stop: tp.caption ? null : stop }; barAhead();
    if (me && me.animate && !tp.still) { an = mapWalk(me, kf, ms); an.onfinish = fin; S.walk.an = an; sprintPace(); /* 305 */ }
    else setTimeout(fin, tp.still ? 1500 : 300);
  }
  /* Путь между зонами пешком (владелец 2026-12-23): по переходам LINKS (src/quests/zone-links.json) — кратчайший в ярдах.
     Возвращает переходы по порядку: { from, to, link, back }; пустой список — место в зоне героя, null — дороги нет. */
  function zoneYards(z) { return ZONES[z].box[2] / ZONES.elwynn.box[2]; } /* ширина карты зоны относительно Элвинна: одна скорость на всех картах */
  const roadLens = {}; /* длина дороги между местами не меняется: считается один раз */
  function roadBetween(a, b) { const k = a + ' ' + b; return roadLens[k] === undefined ? roadLens[k] = lineLen(roadLine(a, b)) : roadLens[k]; }
  function worldRoute(pl) { const way = worldWay(pl); return way && way.legs; }
  /* То же с длиной пути: { len, legs }. Только пешком, кораблём и даром — так выбирают ближайшую службу города. */
  function worldWay(pl) {
    const goal = PLACES[pl].z, tp = outsideSkill('teleportmoonglade');
    if (tp && !S.hero.spirit && goal !== heroZone() && goal === PLACES[tp.city].z) return { len: roadBetween(tp.city, pl) * zoneYards(goal), legs: [{ from: null, to: tp.city, link: {} }] }; /* в Лунную поляну друид переносится сам, из любого места */
    return B.travel.fastest({ at: null }, function (n) { return waySteps(n, pl, 1, 1); }, 0);
  }
  /* Шаги из места n: по земле до цели или через переход; sea и air — во сколько раз быстрее ходьбы корабль и бесплатный перелёт. */
  function wayFoot(n, k) { return (n.at ? roadBetween(n.at, k) : routeLen(k)) * zoneYards(wayZone(n)); }
  function wayZone(n) { return n.at ? PLACES[n.at].z : heroZone(); }
  function waySteps(n, pl, sea, air) {
    const z = wayZone(n), out = z === PLACES[pl].z ? [{ end: true, len: wayFoot(n, pl) }] : [], last = n.legs[n.legs.length - 1];
    LINKS.forEach(function (l) {
      [[l.a, l.b, false], [l.b, l.a, true]].forEach(function (d) {
        if (PLACES[d[0]].z !== z || l.flight && d[2] /* в одну сторону */ || last && last.link === l) return; /* не назад тем же путём; с корабля на корабль — можно (Аубердин) */
        out.push({ at: d[1], len: wayFoot(n, d[0]) + (l.yards || 0) / ELWYNN_YARDS * 400 / (l.sails ? sea : l.flight ? air : 1), leg: { from: d[0], to: d[1], link: l, back: d[2] } });
      });
    });
    return out;
  }
  /* Самый быстрый путь (владелец 2026-12-29): кроме дорог и кораблей — телепорты своего героя, камень возвращения и известные полёты, на которые хватает денег;
     деньги и камень тратятся без вопроса. WORTH — сколько секунд должен сберечь такой шаг, чтобы его выбрать;
     полёт — наоборот: летит, даже если это на пару секунд дольше (владелец 2026-12-30: из Западного края на аукцион «он пешком пошёл, не полетел… такого не должно быть»). Дух и герой со спутником задания идут сами.
     { sec, cost, legs }: переход { from: null, to } — перенос, hearth — камнем, fly — полёт. */
  const WORTH = { teleport: 2, fly: -3, hearth: 15 }, flyLens = {};
  function flyLen(stops) { const k = stops.join(' '); if (flyLens[k] === undefined) { const c = B.flights.curve(B.flightPaths, stops).len; flyLens[k] = c[c.length - 1]; } return flyLens[k]; }
  function bestWay(pl) {
    if (S.hero.spirit || S.escort) return worldWay(pl);
    const mul = walkMul(), sec = WALK * mul, points = B.flightPaths.points, known = flightKnown(), left = hearthLeft(), home = hearthHome();
    const way = B.travel.fastest({ at: null }, function (n) {
      const out = waySteps(n, pl, B.flights.SHIP / mul, B.flights.SPEED / mul), z = wayZone(n), last = n.legs[n.legs.length - 1];
      if (!last) { /* перенос не ближе и не дальше из любого места: только в начале */
        teleportCities().forEach(function (at) { out.push({ at: at, len: B.hearth.CAST / 1000 * sec, worth: WORTH.teleport * sec, leg: { from: null, to: at, link: {} } }); });
        if (!left && home !== S.hero.at) out.push({ at: home, len: B.hearth.CAST / 1000 * sec, worth: WORTH.hearth * sec, leg: { from: null, to: home, link: {}, hearth: true } });
      }
      if (!last || !last.fly) Object.keys(points).forEach(function (a) { /* пересадки уже внутри полёта */
        if (PLACES[a].z !== z) return; const foot = wayFoot(n, a);
        Object.keys(known).forEach(function (b) {
          const r = b !== a && points[b] && B.flights.route(B.flightPaths.paths, known, a, b); if (!r) return;
          out.push({ at: b, len: foot + flyLen(r.stops) / ELWYNN_YARDS * 400 / (B.flights.SPEED / mul), worth: WORTH.fly * sec, cost: r.cost, leg: { from: a, to: b, link: {}, fly: true, cost: r.cost } });
        });
      });
      return out;
    }, S.money);
    return way && { sec: way.len / sec, cost: way.cost, legs: way.legs };
  }
  /* Чем герой поедет — словами, с ценой; пешком — пусто. */
  function wayText(way) {
    return !way ? '' : way.legs.map(function (l) {
      const to = esc(hearthName(l.to)); return l.hearth ? 'камень: ' + to : l.fly ? 'полёт: ' + to + (l.cost ? ' ' + moneyHtml(l.cost) : '') : !l.from ? 'телепорт: ' + esc(teleportName(l.to)) : l.link.sails ? 'корабль: ' + to : '';
    }).filter(Boolean).join(', ');
  }
  /* Любое перемещение героя (взять квест, выполнить, сдать, поговорить): шанс засады 5% на каждую зону пути.
     Место в другой зоне — дорогой до перехода и дальше; идёт до конца или до «Остановиться». */
  function travel(pl, done, goal) { autoTravel(); mapOnly(); S.trip = { goal: goal || (PLACES[pl].z === heroZone() ? '' : ZONES[PLACES[pl].z].name) };
    const by = wayText(bestWay(pl)); if (by) tvToast('Путь — ' + by, 4000);
    tripStep(pl, function () { S.trip = null; done(); }); }
  /* Засада на дороге: на какой доле пути она ждёт; 0 — не в этот раз. */
  function roadAmbush() { return ambushNobody(heroZone()) ? 0 : S.ambTest || RANDOM_AMBUSH && Math.random() < AMBUSH_P ? 0.35 + Math.random() * 0.3 : 0; }
  function tripStep(pl, done) {
    const way = bestWay(pl), leg = way && way.legs[0], stop = leg ? leg.from : pl;
    S.view = heroZone();
    if (!way) { S.trip = null; renderMap(); tvToast('Дороги туда нет'); return; }
    const amb = stop && routeLen(stop) >= 1 ? roadAmbush() : 0;
    const arrive = function () {
      if (!leg) { done(); return; }
      const cross = function () { crossZone(leg.to, function () { tripStep(pl, done); }); };
      if (!leg.from) { hearthTrip(leg.to, !leg.hearth, function () { tripStep(pl, done); }); return; }
      if (leg.fly) { flightLearn(leg.from); flightTake(leg.from, leg.to, null, function () { tripStep(pl, done); }); return; }
      if (leg.link.flight) flightTake(leg.from, leg.to, cross); else if (leg.link.sails) sailShip(leg, cross); else if (leg.link.way) walkContinent(leg, cross); else cross();
    };
    if (!stop) { arrive(); return; } /* перенос заклинанием или камнем */
    walkTo(stop, function (stopped) {
      if (stopped) { const trip = S.trip; S.trip = null; (sneakOn() ? sneakMeet : ambush)(function () { S.trip = trip; walkTo(stop, arrive, 0); }); return; }
      arrive();
    }, amb);
  }
  /* Отправиться в зону с карты мира или кнопкой «Отправиться»: самым быстрым путём до её главного места. */
  function travelZone(z) { travel(ZONES[z].entry, function () { renderMap(); zoneIntro(z); }); }
  function goTake(k) {
    const q = QUESTS[qIdx(k)];
    travel(q.t, function () { questTeaches(k, function () { setQ(k, 1); }); questAcceptSound(); S.qsel = k; S.qopen = true; renderMap(); });
  }
  function goTurn(k) {
    const q = QUESTS[qIdx(k)];
    travel(q.e || q.t, function () { turnIn(k); });
  }
  /* QUEST-07 (владелец, 27 ноября): задание показывается только карточкой квеста, отдельного окна диалога нет.
     Иган принимается и сдаётся обычными кнопками карточки, как остальные задания; лор — короткий пересказ в карточке (questStory). */
  function goDo(k) {
    if (GATHER[k] && !(qState(k) === 1 && !questKillsDone(QUESTS[qIdx(k)]))) return elwynnGatherGo(k); /* бой и сбор вместе: сначала бой */
    return goFight(k);
  }
