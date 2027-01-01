  /* Компьютер — та же граница, что в src/styles-29.css, глава «Компьютер»: карта с журналом рядом, «Герой» с экипировкой, «Умения» с описанием. */
  const PC_VIEW = matchMedia('(min-width:1000px) and (min-height:600px)');
  window.AzerotPcView = PC_VIEW;
  PC_VIEW.addEventListener('change', function () { if (!$('create').hidden) renderCreate(); if (!$('battle').hidden) { fightPlace(); return; } if (!S.hero || $('bnav').hidden) return; showWorld(S.tab); });
  /* Какой экран открыт: стили смотрят на data-screen у <html>, а не ищут его по всей странице через :has() — тот пересчитывался на каждом кадре боя. */
  function screenIs(name) { document.documentElement.dataset.screen = name; }
  function fightOver() { document.documentElement.toggleAttribute('data-fight-over', !$('card').hidden || !$('result').hidden); } /* поверх боя карточка или итоги */
  function navOff() { hearthStop(); fightWinOff(); tabWinShow('map'); $('bnav').hidden = true; document.body.classList.remove('navon', 'qlock'); $('world').hidden = true; }
  function battleShow() { window.AzerothAudio.world(soundPlace(), run ? B.roomKey(run) : ''); window.AzerothAudio.battle(true); navOff(); $('prep').hidden = true; $('battle').hidden = false; fightPlace(); }
  /* Компьютер (владелец 2026-12-28: «окошки имба! то что надо»): карта всегда на экране, вкладка — окно над ней, обычный бой — небольшое окно, которое
     раскрывается на весь экран; подземелье сразу на весь экран. Окна двигаются за заголовок; телефон и планшет — как были. */
  const TAB_NAMES = { hero: 'Герой', book: 'Умения', party: 'Отряд', more: 'Ещё' }, TAB_HOME = {};
  function mapShown() { return !$('world').hidden && !$('w-map').hidden; }
  function mapOnly() { if (S.tab !== 'map' && $('battle').hidden && !$('bnav').hidden) showWorld('map'); } /* в пути снаряжение и отряд не меняются */
  function tabWinShow(tab) {
    const open = PC_VIEW.matches && !!TAB_NAMES[tab], el = open ? $(tab === 'party' ? 'prep' : 'w-' + tab) : null;
    Array.prototype.slice.call($('tabwin-in').children).forEach(function (x) { if (x !== el) { TAB_HOME[x.id].before(x); TAB_HOME[x.id].remove(); } });
    if (el && el.parentNode !== $('tabwin-in')) { el.before(TAB_HOME[el.id] = document.createComment('')); $('tabwin-in').append(el); }
    $('tabwin').hidden = !open; $('tabwin').dataset.win = tab; if (open) { $('tabwin-t').textContent = TAB_NAMES[tab]; winPut($('tabwin')); }
    return open;
  }
  function fightWinOff() { document.documentElement.removeAttribute('data-fight-win'); $('bnav').inert = false; }
  function fightPlace() {
    const small = PC_VIEW.matches && !run && !S.fightFull;
    document.documentElement.toggleAttribute('data-fight-win', small); screenIs(small ? 'world' : 'battle');
    $('world').hidden = !small; $('w-map').hidden = !small; ['w-more', 'w-hero', 'w-book'].forEach(function (id) { if ($(id)) $(id).hidden = true; });
    $('bnav').hidden = !small; $('bnav').inert = small; document.body.classList.toggle('navon', small);
    $('battle').classList.toggle('ui-win', small); $('fightbar').hidden = !small;
    const b = $('fight-size'); b.hidden = !PC_VIEW.matches || !!run; b.innerHTML = signIcon(small ? 'full' : 'exit'); b.title = small ? 'Бой на весь экран' : 'Бой в окне'; b.setAttribute('aria-label', b.title);
    if (small) { winPut($('battle')); } else $('battle').style.left = $('battle').style.top = '';
  }
  /* Место окна помнится до закрытия игры и не выходит за край экрана. */
  const WIN_AT = {};
  function winPut(win) {
    const key = win.dataset.win || win.id, at = WIN_AT[key]; if (!at) { win.style.left = win.style.top = ''; return; }
    win.style.left = Math.round(Math.max(0, Math.min(innerWidth - win.offsetWidth, at.x))) + 'px'; win.style.top = Math.round(Math.max(30, Math.min(innerHeight - win.offsetHeight, at.y))) + 'px';
  }
  [['tabwin', 'tabwin-t'], ['battle', 'fightbar']].forEach(function (x) {
    const win = $(x[0]), bar = $(x[1]);
    win.addEventListener('pointerdown', function (ev) { /* за заголовок или за рамку */
      if (ev.button || ev.target !== win && ev.target !== bar || win.id === 'battle' && !win.classList.contains('ui-win')) return;
      const r = win.getBoundingClientRect(), dx = ev.clientX - r.left, dy = ev.clientY - r.top;
      const move = function (e) { WIN_AT[win.dataset.win || win.id] = { x: e.clientX - dx, y: e.clientY - dy }; winPut(win); };
      const end = function () { win.removeEventListener('pointermove', move); };
      ev.preventDefault(); win.setPointerCapture(ev.pointerId); win.addEventListener('pointermove', move); win.addEventListener('pointerup', end, { once: true }); win.addEventListener('pointercancel', end, { once: true });
    });
  });
  window.addEventListener('resize', function () { ['tabwin', 'battle'].forEach(function (id) { if (!$(id).hidden) winPut($(id)); }); });
  $('tabwin-x').addEventListener('click', function () { showWorld('map'); });
  $('fight-size').addEventListener('click', function () { S.fightFull = !S.fightFull; save(); fightPlace(); relayout(); /* фон и места бойцов — по новому размеру */ });
  /* Пока идёт бой, карту под окном можно смотреть: двигать и приближать; идти и брать задания — после боя. */
  $('world').addEventListener('click', function (ev) { if ($('battle').hidden || ev.target.closest('[data-mz]')) return; ev.stopPropagation(); ev.preventDefault(); }, true);
  /* Нижние кнопки видны и работают и при открытом окне (владелец 2026-12-28: «чтобы нижние кнопки были и тут, как везде»; экипировка, почта, аукцион,
     торговец). Окно лежит в верхнем слое, поэтому панель на это время живёт в нём; возвращается до закрытия, чтобы не гаснуть вместе с окном.
     Кнопка открытой вкладки ведёт назад к ней. Звать перед showModal; содержимое окна перерисовывать не целиком, а в своём блоке. */
  function navIn(d, tall, fit) { /* tall — окну нужна высота: на лежачем телефоне оно открывается по-старому, поверх кнопок; fit — подогнать окно после поворота */
    if (!d.navBack) {
      const close = d.close, back = function () { if (d.navBack.home) { d.navBack.home.replaceWith($('bnav')); d.navBack.home = null; } };
      d.navBack = back; d.close = function () { back(); close.apply(d, arguments); }; d.addEventListener('cancel', back); d.addEventListener('close', back);
      d.addEventListener('click', function (ev) {
        const b = ev.target.closest('#bnav button'); if (!b) return;
        const here = b.hasAttribute('aria-current'); d.close(); if (here) { ev.stopPropagation(); ev.preventDefault(); }
      }, true);
      if (tall) NAV_TALL.addEventListener('change', function () { if (!d.open) return; navIn(d, tall, fit); if (fit) fit(); }); /* телефон повернули при открытом окне */
    }
    d.navBack(); const nav = $('bnav'), on = !(tall && !NAV_TALL.matches) && !nav.hidden && !nav.inert && !nav.closest('dialog');
    d.classList.toggle('az-with-nav', on); if (on) { nav.before(d.navBack.home = document.createComment('bnav')); d.append(nav); }
  }
  const NAV_TALL = matchMedia('(min-height:520px)');
  window.AzerotNavIn = navIn;
  function showWorld(tab) {
    window.AzerothAudio.world(soundPlace()); window.AzerothAudio.battle(false);
    if (tab !== 'map') document.body.classList.remove('qlock');
    if (tab !== 'party') pickEnd(true);
    hearthStop(); fightWinOff();
    tabSound(S.tab, tab); S.tab = tab; const win = tabWinShow(tab);
    $('create').hidden = true; $('battle').hidden = true; $('select').hidden = true;
    $('prep').hidden = tab !== 'party'; $('world').hidden = tab === 'party' && !win; screenIs(tab === 'party' && !win ? 'party' : 'world');
    $('w-map').hidden = tab !== 'map' && !win; $('w-more').hidden = tab !== 'more'; $('w-hero').hidden = tab !== 'hero'; if ($('w-book')) $('w-book').hidden = tab !== 'book';
    $('bnav').hidden = false; document.body.classList.add('navon');
    Array.prototype.forEach.call($('bnav').querySelectorAll('[data-tab]'), function (b) { if (b.dataset.tab === tab) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    renderHead();
    if (tab === 'party') { $('msg').textContent = ''; renderPrep(); } else if (tab === 'map') { renderMap(); zoneIntro(heroZone()); } else if (tab === 'hero') renderHero(); else if (tab === 'book') renderBook(); else renderMore();
    if (tab === 'map') { levelUpNews(); hardcoreHint(); }
    window.scrollTo(0, 0);
  }
