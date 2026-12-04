  const openSk = {};
  $('roster').addEventListener('toggle', function (ev) {
    const d = ev.target;
    if (d && d.classList && d.classList.contains('sk')) openSk[d.dataset.sk] = d.open;
  }, true);

  /* Аналитика отряда: что даёт состав (ХП, урон за удар и лечение героев с учётом уровня). */
  function openAnalytics() {
    if (!S.hero || !S.party.length) return;
    const keys = S.party.slice();
    const rows = keys.map(function (k) {
      const ck = clsOf(k), sp = B.specOf(ck, specKey(k)), hs = B.heroStats(ck, specKey(k), hLevel(k));
      return { k: k, name: heroName(k), ck: ck, sp: sp, role: sp.role, hp: hs.hp, atk: hs.atk, heal: Math.round(hs.heal || 0) };
    });
    const sum = function (f) { return rows.reduce(function (a, r) { return a + f(r); }, 0); };
    const hpT = sum(function (r) { return r.hp; }), dT = sum(function (r) { return r.role === 'heal' ? 0 : r.atk; }), heal = sum(function (r) { return r.heal; });
    const maxHp = Math.max.apply(null, rows.map(function (r) { return r.hp; })), maxAtk = Math.max.apply(null, rows.map(function (r) { return Math.max(r.atk, r.heal); }));
    const heroRows = rows.map(function (r) {
      const main = r.role === 'heal' ? r.heal : r.atk;
      return '<div class="hrow"><div class="hn"><span><b>' + esc(r.name) + '</b> ' + esc(B.CLASSES[r.ck].name) + ', ' + RN[r.role] + '</span><span>' + (S.party.indexOf(r.k) === 0 ? 'вы' : '') + '</span></div>' +
        '<div class="bar" title="ХП"><i class="b" style="width: ' + Math.round(r.hp / maxHp * 100) + '%"></i></div><div class="bl"><span>ХП ' + r.hp + '</span></div>' +
        '<div class="bar" title="' + (r.role === 'heal' ? 'Лечение' : 'Урон') + '"><i class="b" style="width: ' + Math.round(main / maxAtk * 100) + '%"></i></div><div class="bl"><span>' + (r.role === 'heal' ? 'Лечение ' + r.heal : 'Урон ' + r.atk) + '</span></div></div>';
    }).join('');
    const roles = { tank: 0, heal: 0, dd: 0 }; rows.forEach(function (r) { roles[r.role]++; });
    const warns = [];
    if (!roles.tank) warns.push('Нет танка: враги бьют тех, кто наносит больше всего урона.');
    if (!roles.heal) warns.push('Нет лекаря: урон никто не восполнит.');
    $('pop-c').innerHTML = '<div class="an"><p class="sect">Аналитика отряда</p><p class="hint">Что даёт состав: ' + rows.length + ' героев. Числа как в бою, с учётом уровня.</p>' +
      '<div class="mets"><div class="met"><small>Живучесть</small><b>' + hpT + '</b></div><div class="met"><small>Урон за удар</small><b>' + dT + '</b></div><div class="met"><small>Лечение</small><b>' + heal + '</b><span>' + 'танки ' + roles.tank + ', лекари ' + roles.heal + ', бойцы ' + roles.dd + '</span></div></div>' +
      '<h4>Герои</h4>' + heroRows + warns.map(function (w) { return '<p class="warn">' + esc(w) + '</p>'; }).join('') + '</div>';
    $('pop').hidden = false;
  }
  /* Удержание 0,8 секунды вверху экрана «Отряд» (палец или мышь) открывает аналитику; вокруг точки касания рисуется кольцо по часовой стрелке. */
  (function () {
    let tm = null, sx = 0, sy = 0, fired = false;
    const hb = function () { return $('holdring'); };
    const stop = function () { clearTimeout(tm); tm = null; const b = hb(); if (b) { b.classList.remove('run'); b.hidden = true; } };
    $('prep').addEventListener('pointerdown', function (ev) {
      if (!ev.target.closest('#pt-head') || ev.target.closest('button')) return;
      sx = ev.clientX; sy = ev.clientY; fired = false;
      const b = hb(); b.style.left = ev.clientX + 'px'; b.style.top = ev.clientY + 'px'; b.classList.remove('run'); b.hidden = false; void b.offsetWidth; b.classList.add('run');
      clearTimeout(tm);
      tm = setTimeout(function () { fired = true; stop(); if (navigator.vibrate) navigator.vibrate(30); openAnalytics(); }, 800);
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (n) { $('prep').addEventListener(n, stop); });
    $('prep').addEventListener('pointermove', function (ev) {
      if (!tm) return;
      if (Math.hypot(ev.clientX - sx, ev.clientY - sy) > 40) { stop(); return; }
      const b = hb(); b.style.left = ev.clientX + 'px'; b.style.top = ev.clientY + 'px';
    });
    $('prep').addEventListener('contextmenu', function (ev) { if (ev.target.closest('#pt-head')) ev.preventDefault(); });
    $('prep').addEventListener('click', function (ev) { if (fired) { fired = false; ev.stopPropagation(); ev.preventDefault(); } }, true);
  })();
  $('mainspec').addEventListener('toggle', function (ev) {
    const d = ev.target;
    if (d && d.classList && d.classList.contains('sk')) openSk[d.dataset.sk] = d.open;
  }, true);
