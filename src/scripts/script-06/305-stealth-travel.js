  /* Путь в незаметности (владелец 2026-12-08, «Фишки классов»): тумблер разбойника в «Отряде», не на карте. Идёт медленнее (ранг Незаметности
     Classic, Камуфляж), засад нет; там, где была бы засада, он видит врагов первым: напасть, обокрасть или уйти. Правила кражи —
     B.rogueClassic.pickPocket (05/224). Заметили при краже — бой сразу и не из незаметности. */
  function sneakOn() { return !!(S.hero && S.hero.cls === 'rogue' && S.hero.sneak === true); }
  function sneakSpeed() { return B.rogueClassic.stealthSpeed(hLevel('me'), armsLoadout('me').talents); }
  function setSneak(on) { if (!S.hero) return; S.hero.sneak = !!on; save(); }
  function sneakPanel(k) {
    if (k !== 'me' || clsOf(k) !== 'rogue') return '';
    const on = sneakOn(), slow = Math.round((1 - sneakSpeed()) * 100);
    return '<div class="az-spec az-spec-party" data-prep="sneak"><div class="az-spec-head"><p class="sect" style="margin:0">Путь по карте</p></div>'
      + prepCards('Путь по карте', 'data-csneak', k, [{ id: 'off', name: 'Открыто', icon: prepIcon(wowIcon(B.SKILLS.sprint)), open: true }, { id: 'on', name: 'Незаметно', icon: prepIcon(wowIcon(B.SKILLS.stealth)), open: true }], on ? 'on' : 'off')
      + '<p class="hint">' + (on ? 'Скорость −' + slow + '%. Засад нет: врага видно первым — напасть, обокрасть или уйти.' : 'Обычная скорость, на дороге бывают засады.') + '</p></div>';
  }
  function sneakMeet(resume) {
    S.amb = { resume: resume, sneak: true, foes: ambushFoes(), level: Math.max(1, Math.min(B.XPC.cap, S.level)), robbed: 0, note: '' };
    const wc = $('mapui').querySelector('.wcap'); if (wc) wc.remove();
    $('mapui').insertAdjacentHTML('beforeend', '<div class="az-sneak" role="dialog" aria-label="Враги впереди"></div>');
    sneakRender();
  }
  function sneakRender() {
    const a = S.amb, el = $('mapui').querySelector('.az-sneak'); if (!el || !a || !a.foes) return;
    const pockets = B.rogueClassic.hasPockets(a.foes[0]), young = hLevel('me') < B.rogueClassic.CONFIG.pocketLevel, left = a.foes.length - a.robbed;
    const why = !pockets ? 'карманов нет' : young ? 'с ' + B.rogueClassic.CONFIG.pocketLevel + ' ур.' : !left ? 'всё украдено' : 'осталось: ' + left;
    el.innerHTML = '<b>Враги впереди</b><p>' + esc(B.ENEMIES[a.foes[0]].name) + (a.foes.length > 1 ? ' ×' + a.foes.length : '') + ', ' + a.level + ' ур. Тебя не видят.</p>' + (a.note ? '<p class="az-sneak-note" role="status">' + a.note + '</p>' : '')
      + '<div class="az-sneak-b"><button type="button" class="go" data-sneak="fight">Напасть</button><button type="button" class="btn" data-sneak="rob"' + (!pockets || young || !left ? ' disabled' : '') + '>Обокрасть<small>' + why + '</small></button><button type="button" class="btn" data-sneak="leave">Уйти</button></div>';
  }
  function sneakAct(act) {
    const a = S.amb; if (!a || !a.foes) return;
    const close = function () { const el = $('mapui').querySelector('.az-sneak'); if (el) el.remove(); };
    const fight = function (seen) { close(); ambush(a.resume, { enemies: a.foes, level: a.level, name: 'Бой на дороге', text: seen ? 'Тебя заметили при краже' : 'Ты напал из незаметности', banner: seen ? '⚔ Тебя заметили!' : '⚔ В бой!', sneak: true, seen: seen }); };
    if (act === 'fight') { fight(false); return; }
    if (act === 'leave') { close(); S.amb = null; a.resume(); return; }
    if (a.robbed >= a.foes.length || hLevel('me') < B.rogueClassic.CONFIG.pocketLevel || !B.rogueClassic.hasPockets(a.foes[0])) return;
    const got = B.rogueClassic.pickPocket(hLevel('me'), a.level, Math.random);
    if (got === null) { fight(true); return; }
    a.robbed++; a.note = got ? 'Украдено: ' + moneyHtml(got) : 'В кармане пусто.';
    if (got) { S.money += got; save(); renderHead(); }
    sneakRender();
  }
  document.addEventListener('click', function (ev) { const b = ev.target.closest('[data-sneak]'); if (b && !b.disabled) sneakAct(b.dataset.sneak); });
