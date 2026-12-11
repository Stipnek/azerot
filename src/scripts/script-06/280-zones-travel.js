  function heroZone() { return S.hero && S.hero.zone && ZONES[S.hero.zone] ? S.hero.zone : 'elwynn'; }
  function viewZone() { return S.view && ZONES[S.view] ? S.view : heroZone(); }
  function qZone(q) { const p = PLACES[qPlace(q)]; return p ? p.z : 'elwynn'; }
  function zoneHas(z) { return QUESTS.some(function (q, i) { return (qVisible(i) || qCool(i)) && qZone(q) === z; }); }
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
  function worldMapButton(){const hint=worldTravelHint();return '<button type="button" class="wmb'+(hint?' az-world-travel-hint':'')+'" data-wm="1" title="'+esc(hint||'Карта мира')+'" aria-label="'+esc('Карта мира'+(hint?'. '+hint:''))+'">Карта мира</button>';}
  function polyBtn() {
    const places=S.mapZ==='elwynn'?'<button class="qn pol" data-tav="1" style="left:20.4%;top:18.1%" aria-label="Таверна: призыв героев"><span class="mk">🍺</span></button><button class="qn pol" data-poly="1" style="left:14.5%;top:27.2%" aria-label="Полигон: тест DPS, лечения и танка"><span class="mk">🎯</span></button>':'';
    const go=S.mapZ&&S.mapZ!==heroZone()?'<button type="button" class="zgo" data-zgo="'+S.mapZ+'">Отправиться: '+esc(ZONES[S.mapZ].name)+'</button>':'';
    $('mapui').innerHTML=mapZoomButtons()+go+worldMapButton();
    return dmEntranceHtml()+places;
  }
  /* Зум карты зоны (2026-12-11). Оригинальная карта Classic на телефоне слишком мала для маркеров:
     слой #map растягивается в MAP_ZOOM раз внутри прокручиваемого окна #mapsc, маркеры остаются своего размера.
     Двигать: пальцем (обычная прокрутка) или мышью; кнопки «+»/«−» в #mapui. Уровень по умолчанию зависит от ширины окна. */
  const MAP_ZOOMS = [1, 1.5, 2, 3];
  let mapZoomLv = null, mapZoomZ = null;
  function mapZoomAuto() { const w = $('mapv').clientWidth || innerWidth; return w < 520 ? 2 : w < 760 ? 1 : 0; }
  function mapZoomApply(cx, cy) {
    const sc = $('mapsc'), z = MAP_ZOOMS[mapZoomLv];
    $('mapv').style.setProperty('--mz', z); $('mapv').classList.toggle('zoomed', z > 1);
    if (cx == null) return;
    sc.scrollLeft = cx / 100 * sc.scrollWidth - sc.clientWidth / 2;
    sc.scrollTop = cy / 100 * sc.scrollHeight - sc.clientHeight / 2;
  }
  function mapZoomCenter() { const sc = $('mapsc'); return { x: (sc.scrollLeft + sc.clientWidth / 2) / (sc.scrollWidth || 1) * 100, y: (sc.scrollTop + sc.clientHeight / 2) / (sc.scrollHeight || 1) * 100 }; }
  function mapZoomZone(Z) {
    if (mapZoomLv == null) { mapZoomLv = mapZoomAuto(); mapZoomWire(); }
    if (mapZoomZ === Z) return; mapZoomZ = Z;
    const p = S.hero && heroZone() === Z ? mePos() : { x: 50, y: 50 };
    mapZoomApply(p.x, p.y); requestAnimationFrame(function () { mapZoomApply(p.x, p.y); });
  }
  /* Показать точки (путь героя): центр между ними. */
  function mapZoomShow(pts) {
    if (!pts.length || MAP_ZOOMS[mapZoomLv] <= 1) return;
    const xs = pts.map(function (p) { return p.x; }), ys = pts.map(function (p) { return p.y; });
    mapZoomApply((Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2, (Math.min.apply(null, ys) + Math.max.apply(null, ys)) / 2);
  }
  function mapZoomButtons() {
    return '<div class="mzb" role="group" aria-label="Масштаб карты"><button type="button" data-mz="1" aria-label="Приблизить"' + (mapZoomLv >= MAP_ZOOMS.length - 1 ? ' disabled' : '') + '>+</button><button type="button" data-mz="-1" aria-label="Отдалить"' + (!mapZoomLv ? ' disabled' : '') + '>−</button></div>';
  }
  function mapZoomStep(dir) {
    const c = mapZoomCenter();
    mapZoomLv = Math.max(0, Math.min(MAP_ZOOMS.length - 1, mapZoomLv + dir));
    mapZoomApply(c.x, c.y);
    const box = $('mapui').querySelector('.mzb'); if (box) box.outerHTML = mapZoomButtons();
  }
  function mapZoomWire() { /* перетаскивание мышью; палец прокручивает окно сам. Кнопки «+»/«−» ловит общий обработчик #world. */
    const sc = $('mapsc'); let d = null, dragEnd = 0;
    sc.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse' || e.button) return; d = { x: e.clientX, y: e.clientY, l: sc.scrollLeft, t: sc.scrollTop, moved: false }; });
    addEventListener('pointermove', function (e) { if (!d) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; if (Math.abs(dx) + Math.abs(dy) > 6) d.moved = true; if (d.moved) { sc.scrollLeft = d.l - dx; sc.scrollTop = d.t - dy; } });
    addEventListener('pointerup', function () { if (d && d.moved) dragEnd = Date.now(); d = null; });
    sc.addEventListener('click', function (e) { if (Date.now() - dragEnd < 300) { e.stopPropagation(); e.preventDefault(); } }, true);
  }
  function emptyZoneHtml(Z) {
    const other = Object.keys(ZONES).filter(function (z) { return z !== Z && zoneHas(z); });
    return '<h3>' + (Z === 'elwynn' ? 'Все квесты сданы' : 'Здесь пока тихо') + '</h3><p>' + (Z === 'elwynn' ? 'Сюжет Элвиннского леса пройден: сданные квесты с карты исчезают.' : 'В этой зоне нет доступных заданий. Они откроются по сюжету.') + (other.length ? ' Новые задания ждут: ' + other.map(function (z) { return esc(ZONES[z].name); }).join(', ') + ' (кнопка «Карта мира» на карте).' : '') + '</p>';
  }
  function pnz(pl) { const p = PLACES[pl], z = S.mapZ || viewZone(); return p.name + (p.z !== z ? ' (' + ZONES[p.z].name + ')' : ''); }
  /* Переход в другую зону: короткая подпись, герой оказывается на входе зоны */
  /* Предыстория зоны: показывается один раз при первом входе. */
  const ZONE_INTRO = {
    elwynn: ['🌲', 'Армия короля ушла на войну, и лес у стен Штормграда остался почти без защиты. Гноллы грабят фермы, кобольды заняли шахты, а в тенях орудует банда Дефиас. Стража Златоземья просит помощи.'],
    westfall: ['🌾', 'Житницу Штормграда бросили без защиты. Фермы захватило Братство Справедливости — Дефиас, по полям бродят их механические жнецы. Народное ополчение на Сторожевом холме едва держится. Узнай, кто стоит за Дефиас.'],
    redridge: ['⛰️', 'Горный край к востоку от Элвинна. Орки Чёрной горы и гноллы Красной Гривы теснят Озёрную Луку, мост через озеро так и не достроен. Стража городка ждёт подмоги.']
  };
  ZONE_INTRO.duskwood=['🌫️','Над Сумеречным лесом не рассеивается мрак. Ночной Дозор охраняет дороги, на Вороньем Холме поднимаются мертвецы, а в южной лощине собираются воргены. Алтея Чернодрев ждёт помощи в Темнолесье.'];
  ZONE_INTRO.stormwind=['🏰','Учебный двор и городские поручения. На экране используется схема узлов, не финальная художественная карта города.'];
  ZONE_INTRO.wetlands_route=['⚓','Три узла маршрута за светосталью. Это не полная Болотина и не её окончательная карта.'];
  function zoneIntro(z) {
    const c = S.hero, t = ZONE_INTRO[z]; if (!c || !t) return;
    c.intro = c.intro || {}; if (c.intro[z]) return;
    c.intro[z] = 1; save();
    $('pop-c').innerHTML = '<p class="sect">' + t[0] + ' ' + esc(ZONES[z].name) + ' <small>' + ZONES[z].lv + ' ур.</small></p><p>' + esc(t[1]) + '</p><div class="row"><button class="go" type="button" onclick="document.getElementById(\'pop\').hidden=true">В путь</button></div>';
    $('pop').hidden = false;
  }
  function crossZone(z, next) {
    const c = S.hero, Z = ZONES[z], map = $('mapv'); let fired = false, tm = null;
    const fin = function () {
      if (fired) return; fired = true; clearTimeout(tm);
      c.zone = z; window.AzerothAudio.world(z); c.at = Z.entry; c.pos = spot(Z.entry); S.view = z; S.walk = null; map.classList.remove('walking'); save(); renderMap(); next(); zoneIntro(z);
    };
    S.qopen = false; S.hub = null; renderMap();
    map.classList.add('walking');
    $('mapui').insertAdjacentHTML('beforeend', '<div class="wcap" role="status">В путь: ' + esc(Z.name) + '</div>');
    S.walk = { skip: fin }; tm = setTimeout(fin, 1100);
  }
  /* Цепочка «Рыбья опасность» как в Классике: разговоры и поиск, без боёв. Бои с мурлоками ушли в дейлик «Запеканка из мурлоков». */
  const TALK = { scene: 'forest', type: 'talk', size: 1, tip: 'Просто поговори: боя не будет.', enemies: [] };
  Object.assign(B.ENCOUNTERS.fishy, TALK, { enrage: null, level: 7, text: 'Реми Повторюха шепчет, что мурлоки лезут вверх по ручьям восточного Элвинна. Поговори об этом с маршалом Дугханом' });
  Object.assign(B.ENCOUNTERS.lost_guards, TALK, { enrage: null, level: 7, tip: '', verb: 'Искать', text: 'Страж Томас потерял двух стражей, Рольфа и Малакая. Иди вдоль реки на север и найди их' });
  Object.assign(B.ENCOUNTERS.rolf, TALK, { enrage: null, level: 7, tip: '', verb: 'Искать', text: 'У воды нашли следы Рольфа. Загляни в деревню мурлоков и узнай, что с ним' });
  B.ENCOUNTERS.further_concerns = Object.assign({ name: 'Новые опасения', place: 'Восточная вырубка', level: 7, verb: 'Поехать к Томасу', text: 'Маршал Дугхан не уверен, что мурлоки опасны. Съезди к стражу Томасу на восточный мост и спроси сам' }, TALK);
  B.ENCOUNTERS.thomas_report = Object.assign({ name: 'Донесение Томаса', place: 'Златоземье', level: 8, text: 'Расскажи маршалу Дугхану о гибели Рольфа и Малакая: мурлоков на востоке не сдержать' }, TALK);
  const MC = [['mc1', 'Слой 1: мелкая рыбёшка', 'Мрглрглрг! Первая стайка мурлоков вылезла из воды'], ['mc2', 'Слой 2: серединка', 'Мурлоки лезут слоем потолще'], ['mc3', 'Слой 3: подрумяненная корочка', 'Последний слой: мурлоки уже кипят от злости']];
  MC.forEach(function (m) { B.ENCOUNTERS[m[0]] = { room: true, enrage: { after: 200, every: 10, step: 0.15 }, name: m[1], place: 'Озеро Стоун-Кэрн', scene: 'forest', type: 'dungeon', size: 1, level: 5, xpMult: 0.5, text: m[2], tip: 'Между слоями герой немного восстанавливается.', enemies: ['murloc', 'murloc', 'murloc'] }; });
  B.DUNGEONS.murlocs = { name: 'Запеканка из мурлоков', place: 'Озеро Стоун-Кэрн', type: 'dungeon', size: 1, level: 5, elite: false, daily: true, scene: 'forest', rests: 0, rooms: ['mc1', 'mc2', 'mc3'],
    text: 'Три слоя по три мурлока, соло: их тут всегда много. ХП переносятся между слоями', tip: 'Подрумянь каждый слой, но береги ХП: отдыха между слоями нет.' };
  QUESTS.forEach(function (q) { const e = B.ENCOUNTERS[q.k]; if (e) e.place = PLACES[q.d].name; });
  if (B.ENCOUNTERS.garrison) B.ENCOUNTERS.garrison.text = 'Маршал Дугхан просит помочь гарнизону';
  /* «Сборщик» как в Классике: график сбора золота выпадает с гноллов, квест сдают маршалу в Златоземье, боя нет. */
  Object.assign(B.ENCOUNTERS.collector, { type: 'talk', place: 'Златоземье', enemies: [], enrage: null, tip: '', verb: 'Сдать график', text: 'С гнолла выпал график сбора золота: за ним стоит Братство. Отнеси его маршалу Дугхану' });
  if (B.ENCOUNTERS.goldtooth) B.ENCOUNTERS.goldtooth.scene = 'mine';
  const AMBUSH_P = 0.05, ME_OFF = { x: -4.6, y: 3.6 };
  function pdist(a, b) { const dx = (a.x - b.x) * 4, dy = (a.y - b.y) * 5; return Math.sqrt(dx * dx + dy * dy); }
  function spot(pl) { const p = PLACES[pl]; return { x: p.x + ME_OFF.x, y: p.y + ME_OFF.y }; }
  function roadPath(a, b) {
    if (a === b) return [a];
    const dist = {}, prev = {}, todo = Object.keys(PLACES);
    todo.forEach(function (k) { dist[k] = Infinity; }); dist[a] = 0;
    while (todo.length) {
      todo.sort(function (x, y) { return dist[x] - dist[y]; });
      const u = todo.shift(); if (u === b || dist[u] === Infinity) break;
      ROADS.forEach(function (r) { const v = r[0] === u ? r[1] : r[1] === u ? r[0] : null; if (!v) return; const nd = dist[u] + pdist(PLACES[u], PLACES[v]); if (nd < dist[v]) { dist[v] = nd; prev[v] = u; } });
    }
    const out = [b]; let c = b; while (prev[c]) { c = prev[c]; out.unshift(c); }
    return out[0] === a ? out : [a, b];
  }
  function roadLen(path) { let l = 0; for (let i = 1; i < path.length; i++) l += pdist(PLACES[path[i - 1]], PLACES[path[i]]); return l; }
  const ELWYNN_ALIGNED = new WeakSet();
  const SW561_ALIGNED=new WeakSet();
  const LIGHTHOUSE_ART_ALIGNED = new WeakSet();
  function mePos() {
    const c = S.hero; if (!c) return { x: 50, y: 50 };
    if (c.zone === 'westfall' && c.at === 'lighthouse' && !LIGHTHOUSE_ART_ALIGNED.has(c)) {
      c.pos = { x: PLACES.lighthouse.x, y: PLACES.lighthouse.y };
      LIGHTHOUSE_ART_ALIGNED.add(c);
    }
    if(heroZone()==='stormwind'&&!SW561_ALIGNED.has(c)){if(!c.at||!PLACES[c.at]||PLACES[c.at].z!=='stormwind')c.at='sw_gate';c.pos=spot(c.at);SW561_ALIGNED.add(c);}
    /* v13 saves retain logical locations; only their old artwork-space position changes.
       2026-12-11: every zone map is the original Classic map (scripts/build_classic_maps.py), so a saved position from the
       old art is moved onto the hero's place once per session in any zone, not only in Elwynn. */
    if (!ELWYNN_ALIGNED.has(c)) {
      ELWYNN_ALIGNED.add(c);
      c.pos = c.at && PLACES[c.at] && PLACES[c.at].z === heroZone() ? spot(c.at) : heroZone() === 'elwynn' ? null : c.pos;
    }
    if (!c.pos) { c.at = qState('report_goldshire') === 3 ? 'goldshire' : 'abbey'; c.pos = spot(c.at); }
    return c.pos;
  }
  function meHtml() { const c = S.hero; if (!c || heroZone() !== (S.mapZ || heroZone())) return ''; const p = mePos(); return '<div class="me" id="me" style="left: ' + p.x + '%; top: ' + p.y + '%; --cc: var(--c-' + c.cls + ')" aria-hidden="true">' + classBadge(c.cls,effectiveSpec(c)) + '</div>'; }
  function routeTo(pl) {
    const c = S.hero, from = mePos(), pts = [{ x: from.x, y: from.y }];
    let start = c.at && PLACES[c.at] ? c.at : null;
    if (start === pl) return pts;
    if (!start) {
      let bd = Infinity;
      Object.keys(PLACES).forEach(function (k) { if (PLACES[k].z !== PLACES[pl].z) return; const d = pdist(from, spot(k)) + roadLen(roadPath(k, pl)); if (d < bd) { bd = d; start = k; } });
      if (start !== pl) pts.push(spot(start));
    }
    if (start === pl) pts.push(spot(pl)); else roadPath(start, pl).slice(1).forEach(function (k) { pts.push(spot(k)); });
    return pts;
  }
  function routeLen(pl) { const pts = routeTo(pl); let l = 0; for (let i = 1; i < pts.length; i++) l += pdist(pts[i - 1], pts[i]); return l; }
  /* Кружок мейна идёт по дорогам к месту pl. stopFrac > 0: остановиться на этой доле пути (засада). Нажатие во время ходьбы пропускает её. */
  function walkTo(pl, done, stopFrac) {
    const c = S.hero, pts = routeTo(pl), seg = [];
    let total = 0;
    for (let i = 1; i < pts.length; i++) { const d = pdist(pts[i - 1], pts[i]); seg.push(d); total += d; }
    const end = function (p, at) { c.pos = { x: p.x, y: p.y }; c.at = at; S.walk = null; save(); };
    if (total < 1) { end(pts[pts.length - 1], pl); done(false); return; }
    const goal = stopFrac ? total * stopFrac : total;
    const ms = Math.max(900, Math.min(2200, goal * 6));
    const cut = [pts[0]];
    let acc = 0;
    for (let i = 0; i < seg.length; i++) {
      if (acc + seg[i] >= goal - 0.01) { const t = seg[i] ? Math.min(1, (goal - acc) / seg[i]) : 1; cut.push({ x: pts[i].x + (pts[i + 1].x - pts[i].x) * t, y: pts[i].y + (pts[i + 1].y - pts[i].y) * t }); break; }
      acc += seg[i]; cut.push(pts[i + 1]);
    }
    const last = cut[cut.length - 1];
    S.qopen = false; S.hub = null; renderMap();
    const map = $('map'), tp = PLACES[pl];
    $('mapv').classList.add('walking'); mapZoomShow([pts[0], last]);
    map.insertAdjacentHTML('beforeend', '<svg class="route" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="' + pts.map(function (p) { return p.x + ',' + p.y; }).join(' ') + '"/></svg><span class="dest" style="left: ' + tp.x + '%; top: ' + tp.y + '%"></span><div class="wcap" role="status">Идём: ' + esc(tp.label || tp.name) + ' · тап — пропустить</div>');
    const me = $('me'); if (me) me.classList.add('mw');
    window.scrollTo(0, 0);
    let run2 = 0, an = null;
    const kf = cut.map(function (p, i) { if (i) run2 += pdist(cut[i - 1], p); return { left: p.x + '%', top: p.y + '%', offset: Math.min(1, run2 / goal) }; });
    kf[kf.length - 1].offset = 1;
    const fin = function () {
      if (!S.walk) return;
      if (an) { an.onfinish = null; an.cancel(); }
      if (me) { me.style.left = last.x + '%'; me.style.top = last.y + '%'; me.classList.remove('mw'); }
      $('mapv').classList.remove('walking');
      end(last, stopFrac ? null : pl); done(!!stopFrac);
    };
    S.walk = { skip: fin };
    if (me && me.animate) { an = me.animate(kf, { duration: ms, easing: 'linear', fill: 'forwards' }); an.onfinish = fin; }
    else setTimeout(fin, 300);
  }
  /* Любое перемещение героя (взять квест, выполнить, сдать, поговорить): шанс засады 5% по пути. */
  function travel(pl, done) {
    const tz = PLACES[pl].z;
    if (heroZone() !== tz) { crossZone(tz, function () { travel(pl, done); }); return; }
    S.view = tz;
    const amb = routeLen(pl) >= 1 && (S.ambTest || Math.random() < AMBUSH_P);
    walkTo(pl, function (stopped) {
      if (stopped) { ambush(function () { walkTo(pl, function () { done(); }, 0); }); return; }
      done();
    }, amb ? 0.35 + Math.random() * 0.3 : 0);
  }
  function legacyElwynnGoTake(k) {
    const q = QUESTS[qIdx(k)];
    travel(q.t, function () { setQ(k, 1); questAcceptSound(); S.qsel = k; S.qopen = true; renderMap(); });
  }
  function legacyElwynnGoTurn(k) {
    const q = QUESTS[qIdx(k)];
    travel(q.e || q.t, function () { turnIn(k); });
  }
  const ELWYNN_STORY = {
    key: 'ef_eagan', classicId: 5261, source: 'https://classicdb.ch/?quest=5261',
    translation: 'working-ru',
    offer: 'Иган Шкуродер ищет того, кто поохотится для него на волков. Это хорошая новость: в последнее время в Североземской долине их становится всё больше. Если тебе интересно, поговори с Иганом. Он сбоку от аббатства, слева.',
    completion: 'Верно. Я ищу того, кто поохотится для меня на волков! Ты возьмёшься?'
  };
  /* QUEST-07 (владелец, 27 ноября): задание показывается только карточкой квеста, отдельного окна диалога нет.
     Иган принимается и сдаётся обычными кнопками карточки, как остальные задания; лор — короткий пересказ в карточке (questStory). */
  function elwynnStoryQuest() { return QUESTS.find(function(q) { return q.k === ELWYNN_STORY.key; }); }
  function goTake(k) { return legacyElwynnGoTake(k); }
  function goTurn(k) { return legacyElwynnGoTurn(k); }
  function goDo(k) {
    if (GATHER[k]) return elwynnGatherGo(k);
    return legacyElwynnGoDo(k);
  }
