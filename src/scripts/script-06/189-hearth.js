  /* Камень возвращения (владелец 2026-12-26: «если у нас теперь ходьба есть, нужен хоумстоун в таверны»): кнопка на карте переносит героя домой без дороги
     и засад. Правила Classic (чтение, перезарядка) — src/core/hearth.js (B.hearth). hero.hearth = { home, used }. Это умение героя, а не вещь: места в сумке
     не занимает, продать его нельзя. Дом назначают там, где в Classic есть трактирщик: таверна (rest: inn) или город (rest: city), но не вход в подземелье
     и не земля Орды — герои у нас из Альянса. S.hearth — идущее чтение: { hero, start, timer }. */
  const HEARTH_SOUND = 'item:6948'; /* звуки заклинания камня 8690 (175) */
  function cleanHearth(h) { return B.hearth.clean(h); }
  function hearthPlace(k) {
    const p = PLACES[k]; if (!p || !p.rest || ZONES[p.z].side === 'horde') return false;
    return p.rest === 'inn' || !Object.keys(B.DUNGEONS).some(function (d) { return B.DUNGEONS[d].at === k; });
  }
  function hearthInn(z) { return Object.keys(PLACES).find(function (k) { return PLACES[k].z === z && PLACES[k].rest === 'inn' && hearthPlace(k); }); }
  /* Дом. Не назначен (новый герой, старое сохранение) — таверна, где герой стоит, или таверна его зоны, если он в ней бывал, иначе таверна его стартовой зоны. */
  function hearthHome() {
    const c = S.hero, h = c.hearth = c.hearth || cleanHearth(null);
    if (!hearthPlace(h.home)) { const inn = hearthInn(heroZone()); h.home = hearthPlace(c.at) ? c.at : inn && c.explored && c.explored[inn] ? inn : hearthInn(heroStart(c.race).zone); }
    return h.home;
  }
  function hearthName(k) { const p = PLACES[k]; return (p.label || p.name).replace(/\s*›$/, ''); }
  function hearthLeft() {
    const h = S.hero.hearth, used = h.used, left = B.hearth.left(h, Date.now());
    if (h.used !== used) save(); /* часы перевели назад: новый отсчёт сразу в сохранение, иначе он начинался бы с каждой загрузкой */
    return left;
  }
  function hearthWait(ms) { return Math.ceil(ms / 60000) + ' мин'; }
  function hearthFree() { return elwynnGatherFree() && !S.trip && S.tab === 'map' && !$('world').hidden; }
  function hearthButton() {
    const home = hearthHome(), at = S.hero.at === home, left = hearthLeft(), note = S.hearth ? 'читаем' : left ? hearthWait(left) : at ? 'вы дома' : '';
    return '<button type="button" class="btn' + (left || at ? ' hearth-wait' : '') + '" data-hearth' + (S.hearth ? ' aria-pressed="true"' : '') + ' aria-label="Камень возвращения: ' + esc(hearthName(home)) + (left ? ', готов через ' + hearthWait(left) : at ? ', вы дома' : '') + '">'
      + gameIcon('hearth') + '<span>' + esc(hearthName(home)) + (note ? '<small>' + note + '</small>' : '') + '</span></button>'
      + (S.hero.at !== home && hearthPlace(S.hero.at) && S.mapZ === heroZone() && !S.hearth ? '<button type="button" class="btn" data-hearth-home>Сделать домом</button>' : '');
  }
  /* Чтение: полоса внизу карты. Выбрал другое дело или ушёл с карты — чтение прервано, час не потрачен. */
  function hearthCastHtml() {
    if (!S.hearth) return '';
    return '<div class="hearth-cast ui-panel" role="status"><div class="ui-bar"><i style="animation-duration: ' + B.hearth.CAST + 'ms; animation-delay: ' + Math.round(S.hearth.start - performance.now()) + 'ms"></i><span>Возвращение: ' + esc(hearthName(hearthHome())) + '</span></div>'
      + '<div class="hearth-acts"><button type="button" class="btn" data-hearth-stop>Отмена</button><button type="button" class="btn" data-hearth-now>Пропустить</button></div></div>';
  }
  /* Перерисовать только камень: карта под пальцем остаётся на месте. */
  function hearthDraw() {
    const side = $('mapui').querySelector('.map-side'), cast = $('mapui').querySelector('.hearth-cast'); if (!side || !S.hero) return;
    const html = mapSideHtml(); if (side._html !== html) { side.innerHTML = html; side._html = html; }
    if (cast && !S.hearth) cast.remove(); else if (!cast && S.hearth) $('mapui').insertAdjacentHTML('beforeend', hearthCastHtml());
  }
  function hearthStop() { if (!S.hearth) return; clearTimeout(S.hearth.timer); S.hearth = null; soundRelease('hearth'); hearthDraw(); }
  function hearthTap() {
    if (S.hearth) { hearthStop(); return; }
    const home = hearthHome(), left = hearthLeft();
    if (left || S.hero.at === home) {
      tvToast('Камень возвращения<br>Дом: ' + esc(hearthName(home)) + (S.hero.at === home ? ' — вы здесь.' : '.') + (left ? ' Готов через ' + hearthWait(left) + '.' : '') + ' Сменить дом можно в другой таверне.', 5000); hearthDraw(); return;
    }
    if (!hearthFree()) return;
    S.hearth = { hero: S.hero, start: performance.now(), timer: setTimeout(hearthDone, B.hearth.CAST) };
    soundHold('hearth', HEARTH_SOUND, 'precast', B.hearth.CAST);
    hearthDraw();
  }
  function hearthDone() {
    const cast = S.hearth; if (!cast) return; hearthStop();
    if (cast.hero !== S.hero || !hearthFree()) return;
    const home = hearthHome(); if (S.hero.at === home || !B.hearth.use(S.hero.hearth, Date.now())) { hearthDraw(); return; }
    spellSound(HEARTH_SOUND, 'cast'); spellSound(HEARTH_SOUND, 'impact');
    restNow(); /* отдых за время до переноса считается по старому месту */
    S.qsel = null; standAt(home); renderMap(); mapZoomStep(0); xpBarRefresh(); zoneIntro(PLACES[home].z); /* без exploreHere: перенос не открывает место */
  }
  function hearthSetHome() {
    if (!hearthFree() || !hearthPlace(S.hero.at)) return;
    hearthHome(); S.hero.hearth.home = S.hero.at; save(); hearthDraw();
    tvToast('Новый дом: ' + esc(hearthName(S.hero.at)) + '.<br>Сюда вернёт камень возвращения.');
  }
  document.addEventListener('click', function (ev) {
    if (S.hearth && ev.target.closest('button, a, input, select, summary') && !ev.target.closest('[data-hearth], [data-hearth-stop], [data-hearth-now], [data-mz]')) hearthStop();
  }, true);
  setInterval(function () { if (S.hero && !S.walk && !document.hidden && S.tab === 'map' && !$('world').hidden) hearthDraw(); }, 5000); /* остаток времени на кнопке */
