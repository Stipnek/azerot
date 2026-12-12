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
    /* Службы (таверна, полигон) — значок на точке своего места из файла зоны (поле svc), а не отдельные координаты в коде:
       владелец 2026-12-12 — точка и значок стояли в разных местах. */
    const SVC={tavern:['data-tav','🍺'],poly:['data-poly','🎯']};
    const places=Object.keys(PLACES).filter(function(k){return PLACES[k].svc&&PLACES[k].z===S.mapZ;}).map(function(k){const p=PLACES[k],v=SVC[p.svc];return '<button class="qn pol" '+v[0]+'="1" style="left:'+p.x+'%;top:'+p.y+'%" aria-label="'+esc(p.name)+'"><span class="mk">'+v[1]+'</span></button>';}).join('');
    const go=S.mapZ&&S.mapZ!==heroZone()?'<button type="button" class="zgo" data-zgo="'+S.mapZ+'">Отправиться: '+esc(ZONES[S.mapZ].name)+'</button>':'';
    $('mapui').innerHTML=mapZoomButtons()+go+worldMapButton();
    return dmEntranceHtml()+places;
  }
  /* Зум карты зоны (2026-12-11). Оригинальная карта Classic на телефоне слишком мала для маркеров:
     слой #map растягивается в MAP_ZOOM раз внутри прокручиваемого окна #mapsc, маркеры остаются своего размера.
     Двигать: пальцем (обычная прокрутка) или мышью; кнопки «+»/«−»/«◎» (к герою) в #mapui. Уровень по умолчанию зависит от ширины окна.
     Камера «за героем» (владелец 2026-12-11): в пути окно держит героя в центре; потянул карту — свободный осмотр до следующего пути или «◎». */
  const MAP_ZOOMS = [1, 1.5, 2, 3];
  let mapZoomLv = null, mapZoomZ = null, mapFollow = true;
  const PHONE_MAP = matchMedia('(max-width: 720px), (orientation: landscape) and (max-height: 599px)'); /* = телефонная раскладка в src/styles.css */
  function mapZoomAuto() { if (PHONE_MAP.matches) return 0; const w = $('mapv').clientWidth || innerWidth; return w < 520 ? 2 : w < 760 ? 1 : 0; } /* телефон: карта уже закрывает весь экран */
  function mapZoomApply(cx, cy) {
    const sc = $('mapsc'), z = MAP_ZOOMS[mapZoomLv];
    $('mapv').style.setProperty('--mz', z); $('mapv').classList.toggle('zoomed', z > 1 || PHONE_MAP.matches);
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
  /* Держать героя (#me) в центре окна, пока идёт путь и игрок не тянет карту сам. */
  function mapFollowHero() {
    const sc = $('mapsc'), me = $('me');
    if (!S.walk || !mapFollow || !sc || !me || (sc.scrollWidth <= sc.clientWidth && sc.scrollHeight <= sc.clientHeight)) return; /* камере есть куда ехать */
    const a = sc.getBoundingClientRect(), b = me.getBoundingClientRect();
    sc.scrollLeft += (b.left + b.width / 2) - (a.left + a.width / 2);
    sc.scrollTop += (b.top + b.height / 2) - (a.top + a.height / 2);
    requestAnimationFrame(mapFollowHero);
  }
  function mapZoomButtons() {
    return '<div class="mzb" role="group" aria-label="Масштаб карты"><button type="button" data-mz="1" aria-label="Приблизить"' + (mapZoomLv >= MAP_ZOOMS.length - 1 ? ' disabled' : '') + '>+</button><button type="button" data-mz="-1" aria-label="Отдалить"' + (!mapZoomLv ? ' disabled' : '') + '>−</button><button type="button" data-mz="0" aria-label="К герою">◎</button></div>';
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
  const ZONE_INTRO = {}; /* [icon, text] per zone: map.intro in the zone files */
  QUEST_DATA.zones.forEach(function (z) { ZONE_INTRO[z.key] = z.intro; });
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
    $('mapui').insertAdjacentHTML('beforeend', '<div class="wcap" role="status">В путь: ' + esc(Z.name) + ' <button type="button" class="wskip" data-walkskip>Пропустить</button></div>');
    S.walk = { skip: fin }; tm = setTimeout(fin, 1100);
  }
  /* Цепочка «Рыбья опасность» как в Классике: разговоры и поиск, без боёв (их бои — enc в src/quests/zones/elwynn.json). Бои с мурлоками — в «Запеканке из мурлоков». */
  const MC = [['mc1', 'Слой 1: мелкая рыбёшка', 'Мрглрглрг! Первая стайка мурлоков вылезла из воды'], ['mc2', 'Слой 2: серединка', 'Мурлоки лезут слоем потолще'], ['mc3', 'Слой 3: подрумяненная корочка', 'Последний слой: мурлоки уже кипят от злости']];
  MC.forEach(function (m) { B.ENCOUNTERS[m[0]] = { room: true, enrage: { after: 200, every: 10, step: 0.15 }, name: m[1], place: 'Озеро Стоун-Кэрн', scene: 'forest', type: 'dungeon', size: 1, level: 5, xpMult: 0.5, text: m[2], tip: 'Между слоями герой немного восстанавливается.', enemies: ['murloc', 'murloc', 'murloc'] }; });
  B.DUNGEONS.murlocs = { name: 'Запеканка из мурлоков', place: 'Озеро Стоун-Кэрн', type: 'dungeon', size: 1, level: 5, elite: false, daily: true, scene: 'forest', rests: 0, rooms: ['mc1', 'mc2', 'mc3'],
    text: 'Три слоя по три мурлока, соло: их тут всегда много. ХП переносятся между слоями', tip: 'Подрумянь каждый слой, но береги ХП: отдыха между слоями нет.' };
  const AMBUSH_P = 0.05;
  /* Скорость ходьбы по карте одна для всех путей (владелец 2026-12-12: «одинаковой всегда, ножками»): единиц pdist в секунду.
     Соседнее место ~1,5–2 с, через всю зону ~10 с. Маунт потом — множитель этой скорости. */
  const WALK_SPEED = 40;
  function pdist(a, b) { const dx = (a.x - b.x) * 4, dy = (a.y - b.y) * 5; return Math.sqrt(dx * dx + dy * dy); }
  /* Герой стоит ровно в месте и идёт ровно по дороге (координаты карты). Чтобы не закрывать маркер места, стоящий кружок сдвинут
     на постоянные пиксели в CSS (.me), а не в процентах карты: на увеличенной карте процентный сдвиг уводил его далеко от места. */
  function spot(pl) { const p = PLACES[pl]; return { x: p.x, y: p.y }; }
  /* Точки дороги от места u к месту v (по настоящей дороге Classic, src/quests/zones/*.json roads), без самих мест. */
  function roadWay(u, v) {
    for (let i = 0; i < ROADS.length; i++) { const r = ROADS[i]; if (r[0] === u && r[1] === v) return r[2]; if (r[0] === v && r[1] === u) return r[2].slice().reverse(); }
    return [];
  }
  function legLen(u, v) { const pts = [PLACES[u]].concat(roadWay(u, v).map(function (w) { return { x: w[0], y: w[1] }; }), [PLACES[v]]); let l = 0; for (let i = 1; i < pts.length; i++) l += pdist(pts[i - 1], pts[i]); return l; }
  function roadPath(a, b) {
    if (a === b) return [a];
    const dist = {}, prev = {}, todo = Object.keys(PLACES);
    todo.forEach(function (k) { dist[k] = Infinity; }); dist[a] = 0;
    while (todo.length) {
      todo.sort(function (x, y) { return dist[x] - dist[y]; });
      const u = todo.shift(); if (u === b || dist[u] === Infinity) break;
      ROADS.forEach(function (r) { const v = r[0] === u ? r[1] : r[1] === u ? r[0] : null; if (!v) return; const nd = dist[u] + legLen(u, v); if (nd < dist[v]) { dist[v] = nd; prev[v] = u; } });
    }
    const out = [b]; let c = b; while (prev[c]) { c = prev[c]; out.unshift(c); }
    return out[0] === a ? out : [a, b];
  }
  function roadLen(path) { let l = 0; for (let i = 1; i < path.length; i++) l += legLen(path[i - 1], path[i]); return l; }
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
    if (start === pl) pts.push(spot(pl));
    else { const path = roadPath(start, pl); for (let i = 1; i < path.length; i++) { roadWay(path[i - 1], path[i]).forEach(function (w) { pts.push({ x: w[0], y: w[1] }); }); pts.push(spot(path[i])); } }
    return pts;
  }
  function routeLen(pl) { const pts = routeTo(pl); let l = 0; for (let i = 1; i < pts.length; i++) l += pdist(pts[i - 1], pts[i]); return l; }
  /* Кружок мейна идёт по дорогам к месту pl. stopFrac > 0: остановиться на этой доле пути (засада). Пропустить путь — только кнопкой
     «Пропустить» (владелец 2026-12-11: касание карты, чтобы её подвинуть, пропускало путь, и квест начинался раньше, чем герой дошёл). */
  function walkTo(pl, done, stopFrac) {
    const c = S.hero, pts = routeTo(pl), seg = [];
    let total = 0;
    for (let i = 1; i < pts.length; i++) { const d = pdist(pts[i - 1], pts[i]); seg.push(d); total += d; }
    const end = function (p, at) { c.pos = { x: p.x, y: p.y }; c.at = at; S.walk = null; save(); };
    if (total < 1) { end(pts[pts.length - 1], pl); done(false); return; }
    const goal = stopFrac ? total * stopFrac : total;
    const ms = Math.max(300, goal * 1000 / WALK_SPEED);
    const cut = [pts[0]];
    let acc = 0;
    for (let i = 0; i < seg.length; i++) {
      if (acc + seg[i] >= goal - 0.01) { const t = seg[i] ? Math.min(1, (goal - acc) / seg[i]) : 1; cut.push({ x: pts[i].x + (pts[i + 1].x - pts[i].x) * t, y: pts[i].y + (pts[i + 1].y - pts[i].y) * t }); break; }
      acc += seg[i]; cut.push(pts[i + 1]);
    }
    const last = cut[cut.length - 1];
    S.qopen = false; S.hub = null; renderMap();
    const map = $('map'), tp = PLACES[pl];
    $('mapv').classList.add('walking'); mapFollow = true; mapZoomApply(pts[0].x, pts[0].y);
    map.insertAdjacentHTML('beforeend', '<svg class="route" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="' + pts.map(function (p) { return p.x + ',' + p.y; }).join(' ') + '"/></svg><span class="dest" style="left: ' + tp.x + '%; top: ' + tp.y + '%"></span><div class="wcap" role="status">Идём: ' + esc(tp.label || tp.name) + ' <button type="button" class="wskip" data-walkskip>Пропустить</button></div>');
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
    if (me && me.animate) { an = me.animate(kf, { duration: ms, easing: 'linear', fill: 'forwards' }); an.onfinish = fin; requestAnimationFrame(mapFollowHero); }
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
