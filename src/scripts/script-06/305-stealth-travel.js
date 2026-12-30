  /* Путь в незаметности (владелец 2026-12-08, «Фишки классов»): тумблер разбойника в «Отряде», не на карте. Идёт медленнее (ранг Незаметности
     Classic, Камуфляж), засад нет; там, где была бы засада, он видит врагов первым: напасть, обокрасть или уйти. Правила кражи —
     B.rogueClassic.pickPocket (05/224). Заметили при краже — бой сразу и не из незаметности. */
  function sneakOn() { return !!(S.hero && S.hero.cls === 'rogue' && S.hero.sneak === true); }
  function sneakSpeed() { return B.rogueClassic.stealthSpeed(hLevel('me'), armsLoadout('me').talents); }
  function setSneak(on) { if (!S.hero) return; S.hero.sneak = !!on; save(); }
  /* Спринт на карте (владелец 2026-12-30): кнопка в столбике под «Картой мира», видна и в пути. Ранг Classic (2983…: +50/60/70% на 15 с, раз в 5 мин);
     бежит с места нажатия, время настоящее, идёт и вне игры. hero.sprint — мс последнего нажатия. Перезарядка боя — своя (05/224). */
  function sprintRank() { const r = S.hero && S.hero.cls === 'rogue' && !S.hero.spirit ? B.rogueClassic.rank({ level: hLevel('me') }, 'sprint') : null; return r && r.level <= hLevel('me') ? r : null; }
  function sprintAgo() { const c = S.hero, now = Date.now(); if (c.sprint > now) c.sprint = now; return c.sprint ? now - c.sprint : Infinity; }
  function sprintRest() { const r = sprintRank(); return r ? Math.max(0, r.secs * 1000 - sprintAgo()) : 0; }
  function sprintButton() {
    const r = sprintRank(); if (!r) return '';
    const run = sprintRest() > 0, left = Math.max(0, r.cd * 1000 - sprintAgo()), wait = left ? Math.ceil(left / 60000) + ' мин' : '';
    return '<button type="button" class="btn' + (left && !run ? ' hearth-wait' : '') + '" data-sprint' + (run ? ' aria-pressed="true"' : '') + ' aria-label="Спринт' + (run ? ': бежит' : left ? ', готов через ' + wait : '') + '">' + lineIcon('sprint') + '<span>Спринт' + (run ? '<small>бежит</small>' : left ? '<small>' + wait + '</small>' : '') + '</span></button>';
  }
  /* Скорость идущего кружка: Спринт ускоряет путь на ходу, кончился — кружок идёт дальше обычным шагом. */
  let sprintEnd = null;
  function sprintPace() {
    clearTimeout(sprintEnd); const left = S.hero ? sprintRest() : 0, an = S.walk && S.walk.an;
    if (an) an.playbackRate = left ? 1 + sprintRank().run / 100 : 1;
    if (left) sprintEnd = setTimeout(sprintPace, left + 20);
    hearthDraw();
  }
  function sprintTap() {
    const r = sprintRank(); if (!r) return;
    const left = r.cd * 1000 - sprintAgo();
    if (left > 0) { tvToast(sprintRest() ? 'Спринт уже действует' : 'Спринт готов через ' + Math.ceil(left / 60000) + ' мин'); return; }
    S.hero.sprint = Date.now(); save(); spellSound('sprint', 'cast'); sprintPace();
  }
  document.addEventListener('click', function (ev) { if (ev.target.closest('[data-sprint]')) sprintTap(); });
  function sneakPanel(k) {
    if (k !== 'me' || clsOf(k) !== 'rogue') return '';
    const on = sneakOn(), slow = Math.round((1 - sneakSpeed()) * 100);
    return '<div class="az-spec az-spec-party" data-prep="sneak"><div class="az-spec-head"><p class="sect" style="margin:0">Путь по карте</p></div>'
      + prepCards('Путь по карте', 'data-csneak', k, [{ id: 'off', name: 'Открыто', icon: prepIcon(wowIcon(B.SKILLS.sprint)), open: true }, { id: 'on', name: 'Незаметно', icon: prepIcon(wowIcon(B.SKILLS.stealth)), open: true }], on ? 'on' : 'off')
      + (on ? '<p class="hint">Скорость −' + slow + '%</p>' : '') + '</div>';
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
    el.innerHTML = '<b>Враги впереди</b><p>' + esc(B.ENEMIES[a.foes[0]].name) + (a.foes.length > 1 ? ' ×' + a.foes.length : '') + ', ' + a.level + ' ур.</p>' + (a.note ? '<p class="az-sneak-note" role="status">' + a.note + '</p>' : '')
      + '<div class="az-sneak-b"><button type="button" class="go" data-sneak="fight">Напасть</button><button type="button" class="btn" data-sneak="rob"' + (!pockets || young || !left ? ' disabled' : '') + '>Обокрасть<small>' + why + '</small></button><button type="button" class="btn" data-sneak="leave">Уйти</button></div>';
  }
  function sneakAct(act) {
    const a = S.amb; if (!a || !a.foes) return;
    const close = function () { const el = $('mapui').querySelector('.az-sneak'); if (el) el.remove(); };
    const fight = function (seen) { close(); ambush(a.resume, { enemies: a.foes, level: a.level, name: 'Бой на дороге', text: seen ? 'Тебя заметили при краже' : 'Ты напал из незаметности', banner: seen ? 'Тебя заметили!' : 'В бой!', sneak: true, seen: seen }); };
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
