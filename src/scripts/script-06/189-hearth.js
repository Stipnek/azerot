  /* Камень возвращения (владелец 2026-12-26: «если у нас теперь ходьба есть, нужен хоумстоун в таверны»): кнопка на карте переносит героя домой без дороги
     и засад. Правила Classic (чтение, перезарядка) — src/core/hearth.js (B.hearth). hero.hearth = { home, used }. Это умение героя, а не вещь: места в сумке
     не занимает, продать его нельзя. Дом назначают там, где в Classic есть трактирщик: таверна (rest: inn) или город (rest: city), но не вход в подземелье
     и не земля Орды — герои у нас из Альянса. S.hearth — идущее чтение: { hero, to, spell, next, start, timer };
     spell — телепорт мага или друида (280): читается так же, 10 секунд, как в Classic, но без перезарядки и камня не тратит (владелец 2026-12-29). */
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
  function hearthFree() { return elwynnGatherFree() && !S.trip && mapShown(); }
  function hearthButton() {
    const home = hearthHome(), at = S.hero.at === home, left = hearthLeft(), reads = !!S.hearth && !S.hearth.spell, note = reads ? 'читаем' : left ? hearthWait(left) : '';
    return '<button type="button" class="btn' + (left || at ? ' hearth-wait' : '') + '" data-hearth' + (reads ? ' aria-pressed="true"' : '') + ' aria-label="Камень возвращения: ' + esc(hearthName(home)) + (left ? ', готов через ' + hearthWait(left) : at ? ', вы дома' : '') + '">'
      + lineIcon('hearth') + '<span>' + esc(hearthName(home)) + (note ? '<small>' + note + '</small>' : '') + '</span></button>'
      + (S.hero.at !== home && hearthPlace(S.hero.at) && S.mapZ === heroZone() && !S.hearth ? '<button type="button" class="btn" data-hearth-home>Сделать домом</button>' : '');
  }
  /* Чтение: полоса внизу карты. Выбрал другое дело или ушёл с карты — чтение прервано, камень не потрачен. */
  function hearthCastHtml() {
    if (!S.hearth) return '';
    return '<div class="hearth-cast ui-panel" role="status"><div class="ui-bar"><i style="animation-duration: ' + B.hearth.CAST + 'ms; animation-delay: ' + Math.round(S.hearth.start - performance.now()) + 'ms"></i><span>' + (S.hearth.spell ? 'Телепортация: ' + esc(teleportName(S.hearth.to)) : 'Возвращение: ' + esc(hearthName(S.hearth.to))) + '</span></div>'
      + '<div class="hearth-acts"><button type="button" class="btn" data-hearth-stop>Отмена</button></div></div>';
  }
  /* Перерисовать только камень: карта под пальцем остаётся на месте. */
  function hearthDraw() {
    const side = $('mapui').querySelector('.map-side'), cast = $('mapui').querySelector('.hearth-cast'); if (!side || !S.hero) return;
    const html = mapSideHtml(); if (side._html !== html) { side.innerHTML = html; side._html = html; }
    if (cast && !S.hearth) cast.remove(); else if (!cast && S.hearth) $('mapui').insertAdjacentHTML('beforeend', hearthCastHtml());
  }
  function hearthStop() { if (!S.hearth) return; clearTimeout(S.hearth.timer); if (S.hearth.next) { S.trip = null; autoOff(); } /* отменил чтение — отменил и путь */ S.hearth = null; soundRelease('hearth'); hearthDraw(); }
  function hearthTap() {
    if (S.hearth) { const own = !S.hearth.spell; hearthStop(); if (own) return; }
    autoTravel();
    const home = hearthHome(), left = hearthLeft();
    if (left || S.hero.at === home) {
      tvToast('Камень возвращения<br>Дом: ' + esc(hearthName(home)) + (S.hero.at === home ? ' — вы здесь.' : '.') + (left ? ' Готов через ' + hearthWait(left) + '.' : ''), 5000); hearthDraw(); return;
    }
    if (!hearthFree()) return;
    hearthCast(home, false, null);
  }
  function hearthCast(to, spell, next) {
    S.hearth = { hero: S.hero, to: to, spell: spell, next: next, start: performance.now(), timer: setTimeout(hearthDone, B.hearth.CAST / WALK_TEST) };
    soundHold('hearth', HEARTH_SOUND, 'precast', B.hearth.CAST);
    hearthDraw();
  }
  /* Камень или телепорт посреди пути (bestWay, 280): next — идти дальше с нового места. */
  function hearthTrip(to, spell, next) { renderMap(); hearthCast(to, spell, next); }
  function hearthDone() {
    const cast = S.hearth, trip = S.trip; if (!cast) return; const next = cast.next; cast.next = null; hearthStop();
    if (cast.hero !== S.hero || !(next ? elwynnGatherFree() && mapShown() : hearthFree())) { if (next) S.trip = null; return; }
    const to = cast.to; if (S.hero.at === to || (cast.spell ? teleportCities().indexOf(to) === -1 : !B.hearth.use(S.hero.hearth, Date.now()))) { if (next) S.trip = null; hearthDraw(); return; }
    spellSound(HEARTH_SOUND, 'cast'); spellSound(HEARTH_SOUND, 'impact');
    restNow(); /* отдых за время до переноса считается по старому месту */
    if (next) { standAt(to); S.trip = trip; renderMap(); next(); return; }
    S.qsel = null; standAt(to); renderMap(); mapZoomStep(0); xpBarRefresh(); zoneIntro(PLACES[to].z); /* без exploreHere: перенос не открывает место */
  }
  function hearthSetHome() {
    if (!hearthFree() || !hearthPlace(S.hero.at)) return;
    hearthHome(); S.hero.hearth.home = S.hero.at; save(); hearthDraw();
    tvToast('Новый дом: ' + esc(hearthName(S.hero.at)) );
  }
  document.addEventListener('click', function (ev) {
    if (S.hearth && ev.target.closest('button, a, input, select, summary') && !ev.target.closest('[data-hearth], [data-hearth-stop], [data-teleport], [data-teleport-list], [data-sprint], [data-mz]')) hearthStop();
  }, true);
  setInterval(function () { if (S.hero && !S.walk && !document.hidden && mapShown()) hearthDraw(); }, 5000); /* остаток времени на кнопке */
