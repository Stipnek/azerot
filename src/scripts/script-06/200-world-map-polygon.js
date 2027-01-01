  /* ===== Карта мира: обзор локаций с уровнями как в классике, путешествие по клику ===== */
  /* Остальные зоны материков: только подписи с уровнями (Warcraft Tavern, Classic). Закрыты до появления контента.
     Чья земля в Classic — пятым полем (alliance, horde), без него — спорная. */
  const WM_ZONES = {
    'eastern-kingdoms': [
      ['Серебряный бор', '10–20', 22, 33, 'horde'], ['Западные Чумные земли', '51–58', 52, 22], ['Восточные Чумные земли', '53–60', 74, 22],
      ['Внутренние земли', '40–50', 67, 31], ['Тлеющее ущелье', '43–50', 47, 61], ['Пылающие степи', '50–58', 53, 66], ['Перевал Мертвого Ветра', '55–60', 54, 78],
      ['Болото Печали', '35–45', 67, 76], ['Выжженные земли', '45–55', 65, 87]
    ],
    kalimdor: [
      ['Зимние Ключи', '53–60', 64, 27], ['Оскверненный лес', '48–55', 43, 31],
      ['Азшара', '45–55', 80, 37], ['Ясеневый лес', '18–30', 42, 41], ['Когтистые горы', '15–27', 26, 47], ['Дуротар', '1–10', 70, 52, 'horde'],
      ['Пустоши', '30–40', 17, 56], ['Степи', '10–25', 53, 59, 'horde'], ['Мулгор', '1–10', 37, 60, 'horde'], ['Пылевые топи', '35–45', 62, 68],
      ['Фералас', '40–50', 17, 71], ['Тысяча Игл', '25–35', 54, 74], ['Силитус', '55–60', 26, 81], ['Кратер Ун\'Горо', '48–55', 44, 82],
      ['Танарис', '40–50', 63, 86]
    ]
  };
  /* Герб земли (владелец 2026-12-23: вместо смайликов — чья это локация): Альянс, Орда, спорная — пополам. Значки WoW. */
  const SIDE_ICON = { alliance: 'https://wow.zamimg.com/images/wow/icons/large/ui_allianceicon.jpg', horde: 'https://wow.zamimg.com/images/wow/icons/large/ui_hordeicon.jpg' };
  function sideCrest(side) {
    const own = SIDE_ICON[side], img = function (k) { return '<img src="' + SIDE_ICON[k] + '" alt="">'; };
    return '<span class="side-crest' + (own ? '' : ' split') + '" title="' + (side === 'alliance' ? 'Земля Альянса' : side === 'horde' ? 'Земля Орды' : 'Спорная земля') + '">' + (own ? img(side) : img('alliance') + img('horde')) + '</span>';
  }
  /* Материки: у каждого своя картина (src/core/world-maps.js) и вкладка; карта открывается на материке героя. */
  const WM_LANDS = [['kalimdor', 'Калимдор'], ['eastern-kingdoms', 'Восточные королевства']]; /* как на карте Азерота: запад слева (владелец 2027-01-01) */
  const WM = { z: 1, x: 0, y: 0, land: 'eastern-kingdoms' };
  function wmApply() {
    const vp = $('wm-vp'), cv = $('wm-map'); if (!vp || !cv) return;
    const W = vp.clientWidth, H = vp.clientHeight, cw = W * WM.z, ch = W * 2 * WM.z;
    WM.x = Math.min(0, Math.max(W - cw, WM.x)); WM.y = Math.min(0, Math.max(H - ch, WM.y));
    if (ch < H) WM.y = (H - ch) / 2;
    if (cw < W) WM.x = (W - cw) / 2;
    cv.style.width = W + 'px'; cv.style.height = W * 2 + 'px';
    cv.style.transform = 'translate(' + WM.x + 'px,' + WM.y + 'px) scale(' + WM.z + ')';
    cv.style.setProperty('--iz', 1 / WM.z); cv.style.setProperty('--izb', (WM.z < 1 ? 0.7 : 1) / WM.z);
    cv.classList.toggle('far', WM.z < 1.6); cv.classList.toggle('whole', WM.z < 1);
    wmNames(cv, cw, ch);
  }
  /* Подпись земли встаёт снизу, сверху или сбоку от своего герба — туда, где она никого не закрывает (владелец 2026-12-31).
     Размеры меряются один раз на вид карты (весь материк, далеко, близко); место считает placeNames. */
  function wmNames(cv, cw, ch) {
    const mode = cv.className, k = (WM.z < 1 ? 0.7 : 1);
    if (WM.names && WM.names.z === WM.z && WM.names.mode === mode && WM.names.cw === cw) return;
    if (!WM.names || WM.names.mode !== mode) {
      const at = function (el) { return [parseFloat(el.style.left) / 100, parseFloat(el.style.top) / 100]; };
      WM.names = { mode: mode, sides: null,
        zones: Array.from(cv.querySelectorAll('.wmz'), function (el) { const t = el.querySelector('.wmz-t'), b = el.querySelector('.mk b'); return { el: el, at: at(el), r: el.offsetWidth / 2, badge: b ? b.offsetWidth - 8 : 0, w: t.offsetWidth, h: t.offsetHeight }; }),
        fixed: Array.from(cv.querySelectorAll('.wmx, .wm-me'), function (el) { return { at: at(el), w: el.offsetWidth, h: el.offsetHeight, k: el.classList.contains('wm-me') }; }).filter(function (f) { return f.w; }) };
    }
    const N = WM.names; N.z = WM.z; N.cw = cw;
    N.sides = placeNames(N.zones.map(function (n) { return { x: n.at[0] * cw, y: n.at[1] * ch, r: n.r * k, badge: n.badge * k, w: n.w * k, h: n.h * k }; }),
      N.fixed.map(function (f) { const s = f.k ? k : 1, w = f.w * s, h = f.h * s, x = f.at[0] * cw, y = f.at[1] * ch; return [x - w / 2, y - h / 2, x + w / 2, y + h / 2]; }), [cw, ch], N.sides);
    N.zones.forEach(function (n, i) { n.el.dataset.name = N.sides[i]; });
  }
  function wmZoomAt(nz, px, py) {
    const vp = $('wm-vp'); nz = Math.max(Math.min(1, vp.clientHeight / (vp.clientWidth * 2)), Math.min(4, nz));
    const k = nz / WM.z; WM.x = px - (px - WM.x) * k; WM.y = py - (py - WM.y) * k; WM.z = nz; wmApply();
  }
  function wmFocus(z, pos) {
    const vp = $('wm-vp'), W = vp.clientWidth, H = vp.clientHeight;
    WM.z = z; WM.x = W / 2 - pos[0] / 100 * W * z; WM.y = H / 2 - pos[1] / 100 * W * 2 * z; wmApply();
  }
  /* Место героя на карте мира: рамка его зоны (box, build_quest_data.py) и его точка на карте зоны. */
  function wmHero() { const b = ZONES[heroZone()].box, p = mePos(); return [b[0] + p.x / 100 * b[2], b[1] + p.y / 100 * b[3]]; }
  function wmAt(p) { return 'left: ' + p[0] + '%; top: ' + p[1] + '%'; }
  /* land — какой материк показать (без него — тот, где герой); at — где стоит герой, если он плывёт: у корабля своё место. */
  function wmOpen(land, at) {
    const Z = S.mapZ || viewZone(), home = ZONES[S.hero ? heroZone() : Z].land; WM.land = land || home;
    const shown = at || (S.hero && ZONES[heroZone()].box && home === WM.land ? wmHero() : null);
    const hero = shown ? '<span class="wm-me" id="wm-me" style="' + wmAt(shown) + '; --cc: var(--c-' + S.hero.cls + ')" aria-hidden="true">' + classBadge(S.hero.cls, effectiveSpec(S.hero)) + travelFormHtml() + '</span>' : '';
    const deco = WM_ZONES[WM.land].map(function (w) { return '<span class="wmx" style="left: ' + w[2] + '%; top: ' + w[3] + '%">' + sideCrest(w[4]) + '<b>' + esc(w[0]) + '</b><small>' + w[1] + '</small></span>'; }).join('');
    $('wm-map').dataset.land = WM.land; WM.names = null;
    $('wm-lands').innerHTML = WM_LANDS.map(function (l) { return '<button type="button" class="ui-tab" role="tab" data-wmland="' + l[0] + '" aria-selected="' + (l[0] === WM.land) + '">' + l[1] + '</button>'; }).join('');
    $('wm-map').innerHTML = '<div class="wm-land"></div>' + deco + Object.keys(ZONES).filter(function (z) { return ZONES[z].land === WM.land; }).map(function (z) {
      const zn = ZONES[z], n = QUESTS.filter(function (q, i) { return qVisible(i) && qZone(q) === z; }).length;
      const lock = !PLACES[zn.entry] || PLACES[zn.entry].z !== z, here = heroZone() === z;
      const recommended = parseInt(zn.lv, 10), danger = Number.isFinite(recommended) && S.level < recommended;
      const pos = zn.wm || [50, 50];
      return '<button type="button" class="wmz' + (z === Z ? ' cur' : '') + (lock ? ' lock' : '') + '" data-wmz="' + z + '"' + (lock ? ' disabled' : '') + ' style="left: ' + pos[0] + '%; top: ' + pos[1] + '%" aria-label="' + esc(zn.name) + ', рекомендуется ' + esc(zn.lv) + ' уровень' + (lock ? ', вход ещё не реализован' : danger ? ', опасно для текущего уровня, посещение разрешено' : ', посещение разрешено') + (n ? ', заданий: ' + n : '') + '"><span class="mk" aria-hidden="true">' + sideCrest(zn.side) + (n ? '<b>' + n + '</b>' : '') + '</span><span class="wmz-t"><span class="wmz-n">' + esc(zn.short || zn.name) + '</span><span class="wmz-l"><i>Реком. </i>' + esc(zn.lv) + ' ур.</span>' + (here || danger ? '<span class="wmz-h">' + (here ? 'Ты здесь' + (danger ? ' · опасно' : '') : 'Опасно') + '</span>' : '') + '</span></button>';
    }).join('') + hero;
    S.qopen = false; S.hub = null; $('qsheet').hidden = true;
    $('wmsheet').hidden = false; document.body.classList.add('qlock');
    /* весь материк; в альбомной он вышел бы с ладонь — там карта открывается у героя */
    const whole = Math.min(1, $('wm-vp').clientHeight / ($('wm-vp').clientWidth * 2));
    if (whole < .4 && hero) wmFocus(.5, shown); else wmFocus(whole, [50, 50]);
  }
  (function () {
    const vp = $('wm-vp'); if (!vp) return;
    const pts = new Map(); let moved = 0, d0 = 0, z0 = 1;
    vp.addEventListener('pointerdown', function (e) { if (e.target.closest('.wm-zb')) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = 0; if (pts.size === 2) { const a = Array.from(pts.values()); d0 = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); z0 = WM.z; } });
    vp.addEventListener('pointermove', function (e) {
      const p = pts.get(e.pointerId); if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
      if (pts.size === 1) { moved += Math.abs(dx) + Math.abs(dy); if (moved > 6) { vp.classList.add('drag'); try { vp.setPointerCapture(e.pointerId); } catch (er) {} } WM.x += dx; WM.y += dy; wmApply(); }
      else if (pts.size === 2) { moved = 99; const a = Array.from(pts.values()), r = vp.getBoundingClientRect(), d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); if (d0) wmZoomAt(z0 * d / d0, (a[0].x + a[1].x) / 2 - r.left, (a[0].y + a[1].y) / 2 - r.top); }
    });
    const up = function (e) { pts.delete(e.pointerId); if (!pts.size) setTimeout(function () { vp.classList.remove('drag'); }, 0); };
    vp.addEventListener('pointerup', up); vp.addEventListener('pointercancel', up);
    vp.addEventListener('click', function (e) { if (moved > 6) { e.stopPropagation(); e.preventDefault(); moved = 0; } }, true);
    vp.addEventListener('wheel', function (e) { e.preventDefault(); const r = vp.getBoundingClientRect(); wmZoomAt(WM.z * (e.deltaY < 0 ? 1.2 : 1 / 1.2), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
    vp.addEventListener('click', function (e) {
      const b = e.target.closest('[data-wmzoom]'); if (!b) return; e.stopPropagation();
      const v = +b.dataset.wmzoom, W = vp.clientWidth, H = vp.clientHeight;
      if (v === 0) { WM.z = Math.min(1, H / (W * 2)); WM.x = 0; WM.y = 0; wmApply(); } else wmZoomAt(WM.z * (v > 0 ? 1.5 : 1 / 1.5), W / 2, H / 2);
    });
    window.addEventListener('resize', function () { if (!$('wmsheet').hidden) wmApply(); });
  })();
  /* Дорога через земли, которых в игре ещё нет (LINKS.way): герой идёт по карте мира с той же скоростью, что и по карте зоны.
     Полёт (308) — тот же путь: speed — во сколько раз быстрее ходьбы, icon — значок у героя, link.len — ярды от старта у каждой точки way. */
  function walkContinent(leg, done) {
    const way = leg.back ? leg.link.way.slice().reverse() : leg.link.way, xs = way.map(function (p) { return p[0]; }), ys = way.map(function (p) { return p[1]; });
    wmOpen(leg.land, leg.land && way[0]); $('wmsheet').classList.add('walking');
    const vp = $('wm-vp'), me = $('wm-me'), len = leg.link.len || [0];
    if (leg.icon) { me.querySelectorAll('.me-form').forEach(function (el) { el.remove(); }); me.insertAdjacentHTML('beforeend', '<span class="me-flight">' + leg.icon + '</span>'); }
    if (!leg.link.len) for (let i = 1; i < way.length; i++) len.push(len[i - 1] + Math.hypot(way[i][0] - way[i - 1][0], (way[i][1] - way[i - 1][1]) * 2));
    const x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    wmFocus(Math.max(1, Math.min(leg.zoom || 4, 70 / (x1 - x0 + 1), vp.clientHeight / vp.clientWidth * 35 / (y1 - y0 + 1))), [(x0 + x1) / 2, (y0 + y1) / 2]);
    $('wm-map').insertAdjacentHTML('beforeend', '<svg class="wm-route" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="' + way.join(' ') + '"/></svg>');
    vp.insertAdjacentHTML('beforeend', '<div class="wcap" id="wm-cap" role="status">' + esc(leg.link.name) + (leg.icon ? '<span id="wm-off"></span>' : ' <button type="button" class="btn wskip" data-walkstop>Повернуть назад</button>' + paceHtml()) + '</div>');
    let over = false, home = false, off = null, tick = 0, an = null;
    const fin = function () {
      if (over) return; over = true;
      if (an) { an.onfinish = null; an.cancel(); }
      clearInterval(tick); $('wm-cap').remove(); $('wmsheet').classList.remove('walking'); S.walk = null; wmClose();
      if (home) { S.trip = null; save(); renderMap(); } else (off ? off.done : done)();
    };
    /* Между зонами встать негде: герой идёт обратно до перехода, откуда вышел.
       В полёте кнопка высаживает на ближайшей точке маршрута (leg.early): начало изгиба до неё то же, грифон летит дальше с того же места (владелец 2026-12-27). */
    const frames = function (link) { return link.way.map(function (p, i) { return { left: p[0] + '%', top: p[1] + '%', offset: Math.min(1, link.len[i] / link.len[link.len.length - 1]) }; }); };
    const early = function () { return !off && an && leg.early ? leg.early((an.effect.getComputedTiming().progress || 0) * leg.link.yards) : null; };
    const landing = function () { const e = early(), html = e ? ' <button type="button" class="btn wskip" data-walkstop>Сойти: ' + esc(e.name) + '</button>' : ''; if ($('wm-off').innerHTML !== html) $('wm-off').innerHTML = html; };
    S.walk = { stop: leg.icon ? function () {
      const e = early(); if (!e) return; off = e;
      const t = an.currentTime; an.effect.updateTiming({ duration: ms * e.link.yards / leg.link.yards }); an.effect.setKeyframes(frames(e.link)); an.currentTime = t;
      document.querySelector('.wm-route polyline').setAttribute('points', e.link.way.join(' ')); $('wm-cap').textContent = e.link.name; clearInterval(tick);
    } : function () { if (home || !an) return; home = true; an.reverse(); $('wm-cap').textContent = 'Идём назад: ' + hearthName(leg.from); } };
    const ms = leg.link.yards / ELWYNN_YARDS * 400 * 1000 / (WALK_SPEED * (leg.speed || walkMul()));
    if (!me || !me.animate) { setTimeout(fin, 300); return; }
    an = me.animate(frames({ way: way, len: len }), { duration: ms, easing: 'linear', fill: 'forwards' });
    an.onfinish = fin; if (leg.early) { landing(); tick = setInterval(landing, 200); }
  }
  /* Корабль (link.sails): путь по морю каждого материка по порядку, со скоростью корабля Classic. С палубы не сойти; закрыл игру в пути — герой у причала, откуда отплыл. */
  function sailShip(leg, done) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { done(); return; }
    const sails = !leg.back ? leg.link.sails : leg.link.sails.slice().reverse().map(function (s) { const all = s.len[s.len.length - 1]; return { land: s.land, way: s.way.slice().reverse(), len: s.len.slice().reverse().map(function (l) { return all - l; }) }; });
    const next = function (i) {
      const s = sails[i]; if (!s) { done(); return; }
      walkContinent({ land: s.land, zoom: 2, speed: B.flights.SHIP, icon: gameIcon('ship'), link: { name: leg.link.name, yards: s.len[s.len.length - 1], way: s.way, len: s.len } }, function () { next(i + 1); });
    };
    next(0);
  }
  function wmClose() { if (S.walk) return; $('wmsheet').hidden = true; document.body.classList.remove('qlock'); }
  function polyRender() {
    const c = S.polyCfg;
    const chip = function (attr, val, label, on) { return '<button class="pchip" ' + attr + '="' + val + '" aria-pressed="' + on + '">' + label + '</button>'; };
    let h = '<h3>Полигон Штормграда</h3>';
    h += '<p class="sect">Манекен</p><div class="prow">' + Object.keys(POLY_MODE).map(function (k) { return chip('data-pmode', k, gameIcon(POLY_MODE[k][0]) + ' ' + POLY_MODE[k][1], c.mode === k); }).join('') + '</div>';
    h += '<p class="sect">Уровень манекена</p><div class="prow">' + POLY_LV.map(function (l) { return chip('data-plevel', l, l, c.level === l); }).join('') + '</div>';
    if (c.mode === 'dps') h += '<p class="sect">Цели</p><div class="prow">' + Object.keys(POLY_COUNT).map(function (n) { return chip('data-pcount', n, POLY_COUNT[n], c.count === Number(n)); }).join('') + '</div>';
    if (c.mode === 'heal') h += '<p class="sect">Урон по манекену</p><div class="prow">' + Object.keys(POLY_PAT).map(function (k) { return chip('data-ppat', k, POLY_PAT[k], c.pattern === k); }).join('') + '</div>';
    h += '<p class="sect">Длительность</p><div class="prow">' + chip('data-plimit', 30, '3 мин', c.limit === 30) + chip('data-plimit', 60, '6 мин', c.limit === 60) + chip('data-plimit', 0, 'Без ограничения', c.limit === 0) + '</div>';
    h += '<div class="prow"><button class="btn" id="poly-go">Начать</button></div>'; 
    const hist = ((S.hero && S.hero.tests) || []).slice(-5).reverse();
    if (hist.length) h += '<p class="sect">Последние запуски</p><ul class="phist">' + hist.map(function (r) { return '<li><b>' + esc(POLY_MODE[r.mode][1]) + ', ' + r.level + ' ур., ' + secTxt((r.limit || r.turns) * B.ROUND_SEC) + '</b>' + (r.mode === 'dps' ? ', ' + polyCount(r.count) : '') + '<br>' + r.rows.map(function (x) { return esc(x.name) + ' (' + esc(x.specName) + '): ' + (r.mode === 'dps' ? perSec(x.avg) + '/с' : r.mode === 'heal' ? perSec(x.healAvg) + '/с' : 'урона принято ' + Math.round(x.taken)); }).join('; ') + '</li>'; }).join('') + '</ul>';
    $('polybody').innerHTML = h;
  }
  $('polysheet').addEventListener('click', function (ev) {
    const c = S.polyCfg;
    if (ev.target.id === 'polysheet' || ev.target.closest('#polyclose')) { polyClose(); return; }
    const m = ev.target.closest('[data-pmode]'); if (m) { c.mode = m.dataset.pmode; polyRender(); return; }
    const l = ev.target.closest('[data-plevel]'); if (l) { c.level = Number(l.dataset.plevel); polyRender(); return; }
    const n = ev.target.closest('[data-pcount]'); if (n) { c.count = Number(n.dataset.pcount); polyRender(); return; }
    const p = ev.target.closest('[data-ppat]'); if (p) { c.pattern = p.dataset.ppat; polyRender(); return; }
    const t = ev.target.closest('[data-plimit]'); if (t) { c.limit = Number(t.dataset.plimit); polyRender(); return; }
    if (ev.target.closest('#poly-go') && c.mode === 'heal' && !S.party.some(isHealerKey)) { tvToast('В отряде нет лекаря'); return; }
    if (ev.target.closest('#poly-go')) { const cfg = Object.assign({}, c); polyClose(); run = null; S.amb = null; beginBattle('test', null, cfg); }
  });
  /* Счёт пробы — по кругам в 6 с (B.ROUND_SEC): история запусков в сохранении остаётся сравнимой; на экране — в секунду. */
  const polyRounds = function (turns) { return Math.max(1, Math.ceil((turns || 0) * B.TURN_SEC / B.ROUND_SEC)); }, perSec = function (v) { return Math.round(v / B.ROUND_SEC).toLocaleString('ru-RU'); };
  function polyMetrics() {
    return st.heroes.filter(function (h) { return !h.dummy; }).map(function (h) {
      const turns = polyRounds(h.stats.turns), per = new Array(turns).fill(0), mine = st.series.filter(function (x) { return x[1] === h.id; });
      let crit = 0; mine.forEach(function (x) { const i = Math.min(turns, polyRounds(x[0])) - 1; per[i] += x[2]; crit += x[3]; });
      const total = per.reduce(function (a, b) { return a + b; }, 0), W = Math.min(5, turns);
      let peak = 0; for (let i = 0; i + W <= turns; i++) { let sm = 0; for (let j = 0; j < W; j++) sm += per[i + j]; peak = Math.max(peak, sm / W); }
      const f5 = per.slice(0, W).reduce(function (a, b) { return a + b; }, 0) / W;
      const W10 = Math.min(10, turns), f10 = per.slice(0, W10).reduce(function (a, b) { return a + b; }, 0) / W10;
      const hl = st.hlog.filter(function (x) { return x[1] === h.id; }), heal = hl.reduce(function (a, x) { return a + x[2]; }, 0), over = hl.reduce(function (a, x) { return a + x[3]; }, 0);
      return { id: h.id, key: h.cls + '.' + h.spec, cls: h.cls, name: h.name, specName: h.specName || '', icon: h.icon, role: h.role, turns: turns, total: total, avg: total / turns, peak: peak, first5: f5, first10: f10, crit: mine.length ? crit / mine.length : 0, heal: heal, healAvg: heal / turns, overPct: heal + over ? over / (heal + over) : 0, taken: h.stats.taken, dead: h.hp <= 0, per: per };
    });
  }
  function polyChart(rows) {
    const sm = rows.map(function (r) { return r.per.map(function (v, i, a) { const w = a.slice(Math.max(0, i - 2), i + 1); return w.reduce(function (x, y) { return x + y; }, 0) / w.length; }); });
    const N = Math.max.apply(null, rows.map(function (r) { return r.per.length; })), mx = Math.max(1, Math.max.apply(null, sm.map(function (a) { return Math.max.apply(null, a.concat([0])); })));
    if (N < 2) return '';
    const lines = rows.map(function (r, k) { return '<polyline fill="none" stroke-width="2" stroke="var(--c-' + r.cls + ')" points="' + sm[k].map(function (v, i) { return (8 + i / (N - 1) * 284).toFixed(1) + ',' + (96 - v / mx * 84).toFixed(1); }).join(' ') + '"/>'; }).join('');
    return '<svg class="pchart" viewBox="0 0 300 104" role="img" aria-label="График урона по времени"><line x1="8" y1="96" x2="292" y2="96" stroke="#8a7a5a" stroke-width="1"/><text x="8" y="10" font-size="9" fill="#bfae86">урон в секунду, пик ' + perSec(mx) + '</text>' + lines + '</svg>';
  }
  function finishTest() {
    clearTimeout(timer);
    const T = st.test, rows = polyMetrics(), hist = (S.hero && S.hero.tests) || [];
    const same = function (r) { return r.mode === T.mode && r.level === T.level && r.limit === T.limit && r.count === T.count && r.pattern === T.pattern; };
    const prev = hist.slice().reverse().find(same);
    const delta = function (key, val) { if (!prev) return '<td>—</td>'; const o = prev.rows.find(function (x) { return x.key === key; }); const pv = o && (T.mode === 'heal' ? o.healAvg : o.avg); if (!pv) return '<td>—</td>'; const d = (val / pv - 1) * 100; return '<td class="' + (d >= 0 ? 'up' : 'dn') + '">' + (d >= 0 ? '▲ ' : '▼ ') + Math.abs(d).toFixed(1) + '%</td>'; };
    const at = secTxt(st.mainTurns * B.TURN_SEC), end = st.result === 'lose' ? 'Отряд погиб через ' + at : (T.limit && st.mainTurns * B.TURN_SEC >= T.limit * B.ROUND_SEC ? 'Проба закончена: ' + at : 'Остановлено через ' + at);
    const f0 = function (v) { return Math.round(v).toLocaleString('ru-RU'); };
    let body = '';
    if (T.mode === 'dps') body = '<div class="pscroll"><table class="ptab"><tr><th>Герой</th><th>В секунду</th><th>Пик за 30 с</th><th>Первая минута</th><th>Крит</th><th>Δ</th></tr>' + rows.filter(function (r) { return r.total > 0 || r.role !== 'heal'; }).map(function (r) { return '<tr><td>' + classBadge(r.cls,r.spec || (r.key ? r.key.split('.')[1] : null)) + ' ' + esc(r.name) + '<br><small>' + esc(r.specName) + '</small></td><td>' + perSec(r.avg) + '</td><td>' + perSec(r.peak) + '</td><td>' + perSec(r.first10) + '</td><td>' + Math.round(r.crit * 100) + '%</td>' + delta(r.key, r.avg) + '</tr>'; }).join('') + '</table></div>';
    else if (T.mode === 'heal') body = '<div class="pscroll"><table class="ptab"><tr><th>Герой</th><th>Лечение</th><th>В секунду</th><th>Перелечено</th><th>Δ</th></tr>' + rows.filter(function (r) { return r.heal > 0 || r.role === 'heal'; }).map(function (r) { return '<tr><td>' + classBadge(r.cls,r.spec || (r.key ? r.key.split('.')[1] : null)) + ' ' + esc(r.name) + '<br><small>' + esc(r.specName) + '</small></td><td>' + f0(r.heal) + '</td><td>' + perSec(r.healAvg) + '</td><td>' + Math.round(r.overPct * 100) + '%</td>' + delta(r.key, r.healAvg) + '</tr>'; }).join('') + '</table></div><p class="pnote">Манекен погиб раз: <b>' + st.dummyDeaths + '</b></p>';
    else body = '<div class="pscroll"><table class="ptab"><tr><th>Герой</th><th>Принято урона</th><th>В секунду</th><th>Состояние</th></tr>' + rows.map(function (r) { return '<tr><td>' + classBadge(r.cls,r.spec || (r.key ? r.key.split('.')[1] : null)) + ' ' + esc(r.name) + '<br><small>' + esc(r.specName) + '</small></td><td>' + f0(r.taken) + '</td><td>' + perSec(r.taken / r.turns) + '</td><td>' + (r.dead ? 'погиб' : 'жив') + '</td></tr>'; }).join('') + '</table></div>';
    const crow = rows.filter(function (r) { return r.total > 0; });
    const chart = T.mode === 'dps' ? polyChart(crow) + '<div class="pleg">' + crow.map(function (r) { return '<span><i style="background: var(--c-' + r.cls + ')"></i>' + esc(r.name) + '</span>'; }).join('') + '</div>' : '';
    resultShow('Полигон: итоги', '<p class="pnote">' + esc(POLY_MODE[T.mode][1]) + ', манекен ' + T.level + ' ур.' + (T.mode === 'dps' ? ', ' + polyCount(T.count) : '') + (T.mode === 'heal' ? ', урон: ' + POLY_PAT[T.pattern] : '') + '. ' + end + '.</p>' + body + chart, '<button class="btn" id="tagain">Ещё раз</button><button class="btn" id="tset">К настройкам</button><button class="btn" id="tback">На карту</button>');
    logOpen(false);
    $('tagain').onclick = function () { beginBattle('test', null, Object.assign({}, T)); };
    $('tset').onclick = function () { toPrep(); polyOpen(); };
    $('tback').onclick = toPrep;
    if (S.hero) { S.hero.tests = (S.hero.tests || []).concat([{ t: Date.now(), mode: T.mode, level: T.level, limit: T.limit, count: T.count, pattern: T.pattern, turns: polyRounds(st.mainTurns), rows: rows.map(function (r) { return { key: r.key, name: r.name, specName: r.specName, avg: Math.round(r.avg), peak: Math.round(r.peak), first5: Math.round(r.first5), first10: Math.round(r.first10), total: Math.round(r.total), healAvg: Math.round(r.healAvg), taken: Math.round(r.taken) }; }) }]).slice(-8); save(); }
  }
