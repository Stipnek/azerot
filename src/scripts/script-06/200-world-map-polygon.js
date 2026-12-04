  /* ===== Карта мира: обзор локаций с уровнями как в классике, путешествие по клику ===== */
  /* Остальные зоны Восточных королевств: только подписи с уровнями (Warcraft Tavern, Classic). Закрыты до появления контента. */
  const WM_ZONES = [
    ['Тирисфальские леса', '1–10', 30, 12], ['Серебряный бор', '10–20', 21, 23], ['Западные Чумные земли', '51–58', 44, 14], ['Восточные Чумные земли', '53–60', 64, 10],
    ['Предгорья Хилсбрада', '20–30', 34, 29], ['Альтеракские горы', '30–40', 42, 22], ['Внутренние земли', '40–50', 66, 22], ['Нагорье Арати', '30–40', 55, 30],
    ['Дун Морог', '1–10', 42, 51], ['Лок Модан', '10–20', 61, 48], ['Бесплодные земли', '35–45', 64, 57],
    ['Тлеющее ущелье', '43–50', 47, 57], ['Пылающие степи', '50–58', 52, 62], ['Перевал Мёртвого Ветра', '55–60', 53, 80],
    ['Болото Печали', '35–45', 66, 77], ['Выжженные земли', '45–55', 65, 87], ['Тернистая долина', '30–45', 37, 91]
  ];
  const WM_LAND = 'M30 4 C40 1 58 2 72 5 C80 7 84 12 80 18 C78 24 74 28 70 31 C64 35 58 37 54 38 C52 40 54 43 58 44 C66 44 72 48 72 54 C72 60 70 63 72 68 C76 74 74 82 72 88 C70 93 62 95 56 92 C52 90 50 92 47 97 C44 99 34 99 31 94 C28 88 32 84 30 80 C26 78 22 74 24 69 C26 64 32 62 34 58 C36 54 34 48 38 44 C42 41 46 40 44 37 C40 35 32 34 28 30 C22 28 14 26 14 20 C14 14 20 7 30 4 Z';
  const WM = { z: 1, x: 0, y: 0 };
  function wmApply() {
    const vp = $('wm-vp'), cv = $('wm-map'); if (!vp || !cv) return;
    const W = vp.clientWidth, H = vp.clientHeight, cw = W * WM.z, ch = W * 2 * WM.z;
    WM.x = Math.min(0, Math.max(W - cw, WM.x)); WM.y = Math.min(0, Math.max(H - ch, WM.y));
    if (ch < H) WM.y = (H - ch) / 2;
    if (cw < W) WM.x = (W - cw) / 2;
    cv.style.width = W + 'px'; cv.style.height = W * 2 + 'px';
    cv.style.transform = 'translate(' + WM.x + 'px,' + WM.y + 'px) scale(' + WM.z + ')';
    cv.style.setProperty('--iz', 1 / WM.z); cv.style.setProperty('--izb', (WM.z < 1 ? 0.55 : 1) / WM.z);
    cv.classList.toggle('far', WM.z < 1.6);
  }
  function wmZoomAt(nz, px, py) {
    const vp = $('wm-vp'); nz = Math.max(Math.min(1, vp.clientHeight / (vp.clientWidth * 2)), Math.min(4, nz));
    const k = nz / WM.z; WM.x = px - (px - WM.x) * k; WM.y = py - (py - WM.y) * k; WM.z = nz; wmApply();
  }
  function wmFocus(z, pos) {
    const vp = $('wm-vp'), W = vp.clientWidth, H = vp.clientHeight;
    WM.z = z; WM.x = W / 2 - pos[0] / 100 * W * z; WM.y = H / 2 - pos[1] / 100 * W * 2 * z; wmApply();
  }
  function wmOpen() {
    const Z = S.mapZ || viewZone();
    const land = "<img class=\"wm-svg\" alt=\"\" draggable=\"false\" src=\"data:image/svg+xml;base64,__AZEROT_HTML_ASSET_642ff66f18e5b860f75147f071620e4196db911da148c3ab03a18a3570598dae__\">";
    const deco = WM_ZONES.map(function (w) { return '<span class="wmx" style="left: ' + w[2] + '%; top: ' + w[3] + '%"><i>🔒</i><b>' + esc(w[0]) + '</b><small>' + w[1] + '</small></span>'; }).join('');
    $('wm-map').innerHTML = land + deco + Object.keys(ZONES).map(function (z) {
      const zn = ZONES[z], n = QUESTS.filter(function (q, i) { return qVisible(i) && qZone(q) === z; }).length;
      const lock = !PLACES[zn.entry] || PLACES[zn.entry].z !== z, here = heroZone() === z;
      const recommended = parseInt(zn.lv, 10), danger = Number.isFinite(recommended) && S.level < recommended;
      const pos = zn.wm || [50, 50];
      return '<button type="button" class="wmz' + (z === Z ? ' cur' : '') + (lock ? ' lock' : '') + '" data-wmz="' + z + '"' + (lock ? ' disabled' : '') + ' style="left: ' + pos[0] + '%; top: ' + pos[1] + '%" aria-label="' + esc(zn.name) + ', рекомендуется ' + esc(zn.lv) + ' уровень' + (lock ? ', вход ещё не реализован' : danger ? ', опасно для текущего уровня, посещение разрешено' : ', посещение разрешено') + (n ? ', заданий: ' + n : '') + '"><span class="mk" aria-hidden="true">' + (lock ? '🔒' : (zn.icon || '📍')) + (n ? '<b>' + n + '</b>' : '') + '</span><span class="wmz-n">' + esc(zn.short || zn.name) + '</span><span class="wmz-l">Реком. ' + esc(zn.lv) + ' ур.</span>' + (here || danger ? '<span class="wmz-h">' + (here ? 'Ты здесь' + (danger ? ' · опасно' : '') : 'Опасно') + '</span>' : '') + '</button>';
    }).join('');
    S.qopen = false; S.hub = null; $('qsheet').hidden = true;
    $('wmsheet').hidden = false; document.body.classList.add('qlock');
    wmFocus(Math.min(1, $('wm-vp').clientHeight / ($('wm-vp').clientWidth * 2)), [50, 50]);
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
  function wmClose() { $('wmsheet').hidden = true; document.body.classList.remove('qlock'); }
  function polyRender() {
    const c = S.polyCfg;
    const chip = function (attr, val, label, on) { return '<button class="pchip" ' + attr + '="' + val + '" aria-pressed="' + on + '">' + label + '</button>'; };
    let h = '<h3>Полигон Златоземья</h3><p class="hint">Тренировочный бой без наград: отряд берётся тот, что сейчас. «Ход» здесь ход вашего героя.</p>';
    h += '<p class="sect">Манекен</p><div class="prow">' + Object.keys(POLY_MODE).map(function (k) { return chip('data-pmode', k, POLY_MODE[k][0] + ' ' + POLY_MODE[k][1], c.mode === k); }).join('') + '</div><p class="hint">' + esc(POLY_MODE[c.mode][2]) + '</p>';
    h += '<p class="sect">Уровень манекена</p><div class="prow">' + POLY_LV.map(function (l) { return chip('data-plevel', l, l, c.level === l); }).join('') + '</div>';
    if (c.mode === 'dps') h += '<p class="sect">Цели</p><div class="prow">' + chip('data-pcount', 1, 'Одна цель', c.count === 1) + chip('data-pcount', 3, 'Три цели', c.count === 3) + '</div>';
    if (c.mode === 'heal') h += '<p class="sect">Урон по манекену</p><div class="prow">' + Object.keys(POLY_PAT).map(function (k) { return chip('data-ppat', k, POLY_PAT[k], c.pattern === k); }).join('') + '</div>';
    h += '<p class="sect">Длительность</p><div class="prow">' + chip('data-plimit', 30, '30 ходов', c.limit === 30) + chip('data-plimit', 60, '60 ходов', c.limit === 60) + chip('data-plimit', 0, 'Без ограничения', c.limit === 0) + '</div>';
    h += '<div class="prow"><button class="btn" id="poly-go">Начать</button><button class="btn" id="poly-auto">Автобаланс всех специализаций</button></div><div id="poly-auto-result"></div>'; 
    const hist = ((S.hero && S.hero.tests) || []).slice(-5).reverse();
    if (hist.length) h += '<p class="sect">Последние запуски</p><ul class="phist">' + hist.map(function (r) { return '<li><b>' + esc(POLY_MODE[r.mode][1]) + ', ' + r.level + ' ур., ' + (r.limit ? r.limit + ' ходов' : r.turns + ' ходов') + '</b>' + (r.mode === 'dps' ? ', ' + (r.count === 3 ? '3 цели' : '1 цель') : '') + '<br>' + r.rows.map(function (x) { return esc(x.name) + ' (' + esc(x.specName) + '): ' + (r.mode === 'dps' ? Math.round(x.avg) + '/ход' : r.mode === 'heal' ? Math.round(x.healAvg) + '/ход' : 'урона принято ' + Math.round(x.taken)); }).join('; ') + '</li>'; }).join('') + '</ul>';
    $('polybody').innerHTML = h;
  }
  /* Автобаланс: пакетные прогоны боевого движка без анимации и таймеров UI. */
  function polyAutoBalance() {
    const host = $('poly-auto-result');
    host.innerHTML = '<p class="hint">Идут пакетные симуляции. Не закрывайте окно…</p>';
    const reps = 3, level = 20, limit = 60;
    const groups = { dd: [], tank: [], heal: [] };
    Object.keys(B.CLASSES).forEach(function (cls) {
      const c = B.CLASSES[cls];
      Object.keys(c.specs).forEach(function (spec) {
        const sp = c.specs[spec], role = sp.role;
        if (!groups[role]) return;
        const vals = [], survival = [], hpLeft = [];
        for (let n = 0; n < reps; n++) {
          const mode = role === 'dd' ? 'dps' : role === 'tank' ? 'tank' : 'heal';
          const test = { mode: mode, level: level, count: 1, pattern: 'steady', limit: limit };
          const st = B.createBattle({ party: [{ cls: cls, spec: spec, level: level, main: true, race: 'human', pet: cls === 'hunter' ? 'wolf' : cls === 'warlock' ? 'imp' : undefined }], main: cls, encounter: 'test', level: level, test: test, seed: 73129 + n * 997 });
          let guard = 0;
          while (!st.over && guard++ < 12000) B.step(st);
          const h = st.heroes[0], turns = Math.max(1, h.stats.turns || st.mainTurns || 1);
          if (role === 'dd') vals.push(((h.stats.dmg || 0) + (st.pets || []).filter(function (p) { return p.owner === h.id; }).reduce(function (a, p) { return a + ((p.stats && p.stats.dmg) || 0); }, 0)) / turns);
          else if (role === 'heal') vals.push((h.stats.heal || 0) / turns);
          else { vals.push((h.stats.taken || 0) / turns); survival.push(st.mainTurns || turns); hpLeft.push(Math.max(0, h.hp) / h.maxHp); }
        }
        const avg = vals.reduce(function(a,b){return a+b;},0) / vals.length;
        groups[role].push({ cls: cls, spec: spec, name: c.name, specName: sp.name, role: role, value: avg,
          survival: survival.length ? survival.reduce(function(a,b){return a+b;},0)/survival.length : 0,
          hp: hpLeft.length ? hpLeft.reduce(function(a,b){return a+b;},0)/hpLeft.length : 0 });
      });
    });
    const med = function(a){ const x=a.slice().sort(function(p,q){return p-q;}); return x.length ? x[Math.floor(x.length/2)] : 0; };
    const fmt = function(v){return Math.round(v).toLocaleString('ru-RU');};
    let html = '<h3>Автоматический баланс — уровень 20</h3><p class="hint">Каждая спека прогнана 3 раза по 60 ходов на одинаковых условиях. Это измерения текущей боевой модели, не теоретическая оценка.</p>';
    [['dd','DPS'],['heal','Лечение'],['tank','Танки: входящий урон']].forEach(function(pair){
      const arr=groups[pair[0]]; if(!arr.length)return;
      const base=med(arr.map(function(x){return x.value;}));
      html += '<p class="sect">'+pair[1]+'</p><div class="pscroll"><table class="ptab"><tr><th>Специализация</th><th>Среднее</th><th>К медиане</th><th>Реком. множитель</th>'+(pair[0]==='tank'?'<th>ХП осталось</th>':'')+'</tr>';
      arr.sort(function(a,b){return (pair[0]==='tank'?a.value-b.value:b.value-a.value);}).forEach(function(x){
        const ratio=base>0?x.value/base:1;
        const raw=pair[0]==='tank' ? (ratio>0?1/ratio:1.15) : (ratio>0?1/ratio:1.15);
        const factor=Math.max(0.85,Math.min(1.15,raw));
        html+='<tr><td>'+esc(x.name)+' — '+esc(x.specName)+'</td><td>'+fmt(x.value)+(pair[0]==='tank'?'/ход':'/ход')+'</td><td>'+Math.round(ratio*100)+'%</td><td>'+(factor>=1?'+':'')+Math.round((factor-1)*100)+'%</td>'+(pair[0]==='tank'?'<td>'+Math.round(x.hp*100)+'%</td>':'')+'</tr>';
      });
      html+='</table></div>';
    });
    html += '<p class="pnote">Множитель — рекомендация относительно медианы своей роли, ограниченная диапазоном ±15%. Для танков это предварительная оценка: меньше входящий урон — лучше; перед применением коэффициент нужно сверить с фактической выживаемостью. Ничего в баланс автоматически не записывается.</p>';
    host.innerHTML=html;
  }
  $('polysheet').addEventListener('click', function (ev) {
    const c = S.polyCfg;
    if (ev.target.id === 'polysheet' || ev.target.closest('#polyclose')) { polyClose(); return; }
    const m = ev.target.closest('[data-pmode]'); if (m) { c.mode = m.dataset.pmode; polyRender(); return; }
    const l = ev.target.closest('[data-plevel]'); if (l) { c.level = Number(l.dataset.plevel); polyRender(); return; }
    const n = ev.target.closest('[data-pcount]'); if (n) { c.count = Number(n.dataset.pcount); polyRender(); return; }
    const p = ev.target.closest('[data-ppat]'); if (p) { c.pattern = p.dataset.ppat; polyRender(); return; }
    const t = ev.target.closest('[data-plimit]'); if (t) { c.limit = Number(t.dataset.plimit); polyRender(); return; }
    if (ev.target.closest('#poly-auto')) { polyAutoBalance(); return; }
    if (ev.target.closest('#poly-go') && c.mode === 'heal' && !S.party.some(isHealerKey)) { tvToast('В отряде нет лекаря'); return; }
    if (ev.target.closest('#poly-go')) { const cfg = Object.assign({}, c); polyClose(); lines = []; run = null; S.amb = null; beginBattle('test', null, cfg); }
  });
  function polyMetrics() {
    return st.heroes.filter(function (h) { return !h.dummy; }).map(function (h) {
      const turns = Math.max(1, h.stats.turns || 0), per = new Array(turns).fill(0), mine = st.series.filter(function (x) { return x[1] === h.id; });
      let crit = 0; mine.forEach(function (x) { const i = Math.min(turns, Math.max(1, x[0])) - 1; per[i] += x[2]; crit += x[3]; });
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
    return '<svg class="pchart" viewBox="0 0 300 104" role="img" aria-label="График урона по ходам"><line x1="8" y1="96" x2="292" y2="96" stroke="#8a7a5a" stroke-width="1"/><text x="8" y="10" font-size="9" fill="#bfae86">урон за ход, пик ' + Math.round(mx) + '</text>' + lines + '</svg>';
  }
  function finishTest() {
    clearTimeout(timer);
    const T = st.test, rows = polyMetrics(), hist = (S.hero && S.hero.tests) || [];
    const same = function (r) { return r.mode === T.mode && r.level === T.level && r.limit === T.limit && r.count === T.count && r.pattern === T.pattern; };
    const prev = hist.slice().reverse().find(same);
    const delta = function (key, val) { if (!prev) return '<td>—</td>'; const o = prev.rows.find(function (x) { return x.key === key; }); const pv = o && (T.mode === 'heal' ? o.healAvg : o.avg); if (!pv) return '<td>—</td>'; const d = (val / pv - 1) * 100; return '<td class="' + (d >= 0 ? 'up' : 'dn') + '">' + (d >= 0 ? '▲ ' : '▼ ') + Math.abs(d).toFixed(1) + '%</td>'; };
    const end = st.result === 'lose' ? 'Отряд погиб на ходу ' + st.mainTurns : (T.limit && st.mainTurns >= T.limit ? 'Проба закончена: ' + st.mainTurns + ' ходов' : 'Остановлено на ходу ' + st.mainTurns);
    const f0 = function (v) { return Math.round(v).toLocaleString('ru-RU'); };
    let body = '';
    if (T.mode === 'dps') body = '<div class="pscroll"><table class="ptab"><tr><th>Герой</th><th>В ход</th><th>Пик (5)</th><th>10 ходов</th><th>Крит</th><th>Δ</th></tr>' + rows.filter(function (r) { return r.total > 0 || r.role !== 'heal'; }).map(function (r) { return '<tr><td>' + classBadge(r.cls,r.spec || (r.key ? r.key.split('.')[1] : null)) + ' ' + esc(r.name) + '<br><small>' + esc(r.specName) + '</small></td><td>' + f0(r.avg) + '</td><td>' + f0(r.peak) + '</td><td>' + f0(r.first10) + '</td><td>' + Math.round(r.crit * 100) + '%</td>' + delta(r.key, r.avg) + '</tr>'; }).join('') + '</table></div>';
    else if (T.mode === 'heal') body = '<div class="pscroll"><table class="ptab"><tr><th>Герой</th><th>Лечение</th><th>В ход</th><th>Перелечено</th><th>Δ</th></tr>' + rows.filter(function (r) { return r.heal > 0 || r.role === 'heal'; }).map(function (r) { return '<tr><td>' + classBadge(r.cls,r.spec || (r.key ? r.key.split('.')[1] : null)) + ' ' + esc(r.name) + '<br><small>' + esc(r.specName) + '</small></td><td>' + f0(r.heal) + '</td><td>' + f0(r.healAvg) + '</td><td>' + Math.round(r.overPct * 100) + '%</td>' + delta(r.key, r.healAvg) + '</tr>'; }).join('') + '</table></div><p class="pnote">Манекен погиб раз: <b>' + st.dummyDeaths + '</b> (после смерти воскресает).</p>';
    else body = '<div class="pscroll"><table class="ptab"><tr><th>Герой</th><th>Принято урона</th><th>В ход</th><th>Состояние</th></tr>' + rows.map(function (r) { return '<tr><td>' + classBadge(r.cls,r.spec || (r.key ? r.key.split('.')[1] : null)) + ' ' + esc(r.name) + '<br><small>' + esc(r.specName) + '</small></td><td>' + f0(r.taken) + '</td><td>' + f0(r.taken / r.turns) + '</td><td>' + (r.dead ? 'погиб' : 'жив') + '</td></tr>'; }).join('') + '</table></div>';
    const crow = rows.filter(function (r) { return r.total > 0; });
    const chart = T.mode === 'dps' ? polyChart(crow) + '<div class="pleg">' + crow.map(function (r) { return '<span><i style="background: var(--c-' + r.cls + ')"></i>' + esc(r.name) + '</span>'; }).join('') + '</div>' : '';
    $('result').innerHTML = '<h2 class="win">Полигон: итоги</h2><p class="pnote">' + esc(POLY_MODE[T.mode][1]) + ', манекен ' + T.level + ' ур.' + (T.mode === 'dps' ? (T.count === 3 ? ', три цели' : ', одна цель') : '') + (T.mode === 'heal' ? ', урон: ' + POLY_PAT[T.pattern] : '') + '. ' + end + '.</p>' + body + chart + '<div class="btns"><button class="btn" id="tagain">Ещё раз</button><button class="btn" id="tset">К настройкам</button><button class="btn" id="tback">На карту</button></div>';
    $('result').hidden = false; $('log').classList.remove('open');
    $('tagain').onclick = function () { beginBattle('test', null, Object.assign({}, T)); };
    $('tset').onclick = function () { toPrep(); polyOpen(); };
    $('tback').onclick = toPrep;
    if (S.hero) { S.hero.tests = (S.hero.tests || []).concat([{ t: Date.now(), mode: T.mode, level: T.level, limit: T.limit, count: T.count, pattern: T.pattern, turns: st.mainTurns, rows: rows.map(function (r) { return { key: r.key, name: r.name, specName: r.specName, avg: Math.round(r.avg), peak: Math.round(r.peak), first5: Math.round(r.first5), first10: Math.round(r.first10), total: Math.round(r.total), healAvg: Math.round(r.healAvg), taken: Math.round(r.taken) }; }) }]).slice(-8); save(); }
  }
