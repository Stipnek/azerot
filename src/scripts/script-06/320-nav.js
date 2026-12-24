  function navOff() { $('bnav').hidden = true; document.body.classList.remove('navon', 'qlock'); $('world').hidden = true; }
  function battleShow() { window.AzerothAudio.world(soundPlace()); window.AzerothAudio.battle(true); navOff(); $('prep').hidden = true; $('battle').hidden = false; }
  function showWorld(tab) {
    window.AzerothAudio.world(soundPlace()); window.AzerothAudio.battle(false);
    if (tab !== 'map') document.body.classList.remove('qlock');
    if (tab !== 'party') S.pick = null;
    S.tab = tab;
    $('create').hidden = true; $('battle').hidden = true; $('select').hidden = true;
    $('prep').hidden = tab !== 'party'; $('world').hidden = tab === 'party';
    $('w-map').hidden = tab !== 'map'; $('w-more').hidden = tab !== 'more'; $('w-hero').hidden = tab !== 'hero'; if ($('w-book')) $('w-book').hidden = tab !== 'book';
    $('bnav').hidden = false; document.body.classList.add('navon');
    Array.prototype.forEach.call($('bnav').querySelectorAll('[data-tab]'), function (b) { if (b.dataset.tab === tab) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    renderHead();
    if (tab === 'party') { $('msg').textContent = ''; renderPrep(); } else if (tab === 'map') { renderMap(); zoneIntro(heroZone()); } else if (tab === 'hero') renderHero(); else if (tab === 'book') renderBook(); else renderMore();
    if (tab === 'map') { levelUpNews(); hardcoreHint(); }
    window.scrollTo(0, 0);
  }
