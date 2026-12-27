  /* Компьютер — та же граница, что в src/styles-29.css, глава «Компьютер»: карта с журналом рядом, «Герой» с экипировкой, «Умения» с описанием. */
  const PC_VIEW = matchMedia('(min-width:1000px) and (min-height:600px)');
  window.AzerotPcView = PC_VIEW;
  PC_VIEW.addEventListener('change', function () { if (!$('create').hidden) renderCreate(); if (!S.hero || $('bnav').hidden) return; if (S.tab === 'hero') renderHero(); else if (S.tab === 'book') renderBook(); });
  /* Какой экран открыт: стили смотрят на data-screen у <html>, а не ищут его по всей странице через :has() — тот пересчитывался на каждом кадре боя. */
  function screenIs(name) { document.documentElement.dataset.screen = name; }
  function fightOver() { document.documentElement.toggleAttribute('data-fight-over', !$('card').hidden || !$('result').hidden); } /* поверх боя карточка или итоги */
  function navOff() { hearthStop(); $('bnav').hidden = true; document.body.classList.remove('navon', 'qlock'); $('world').hidden = true; }
  function battleShow() { window.AzerothAudio.world(soundPlace(), run ? B.roomKey(run) : ''); window.AzerothAudio.battle(true); navOff(); $('prep').hidden = true; $('battle').hidden = false; screenIs('battle'); }
  function showWorld(tab) {
    window.AzerothAudio.world(soundPlace()); window.AzerothAudio.battle(false);
    if (tab !== 'map') document.body.classList.remove('qlock');
    if (tab !== 'party') pickEnd(true);
    hearthStop();
    S.tab = tab;
    $('create').hidden = true; $('battle').hidden = true; $('select').hidden = true;
    $('prep').hidden = tab !== 'party'; $('world').hidden = tab === 'party'; screenIs(tab === 'party' ? 'party' : 'world');
    $('w-map').hidden = tab !== 'map'; $('w-more').hidden = tab !== 'more'; $('w-hero').hidden = tab !== 'hero'; if ($('w-book')) $('w-book').hidden = tab !== 'book';
    $('bnav').hidden = false; document.body.classList.add('navon');
    Array.prototype.forEach.call($('bnav').querySelectorAll('[data-tab]'), function (b) { if (b.dataset.tab === tab) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    renderHead();
    if (tab === 'party') { $('msg').textContent = ''; renderPrep(); } else if (tab === 'map') { renderMap(); zoneIntro(heroZone()); } else if (tab === 'hero') renderHero(); else if (tab === 'book') renderBook(); else renderMore();
    if (tab === 'map') { levelUpNews(); hardcoreHint(); }
    window.scrollTo(0, 0);
  }
