  /* Подземелье из крыльев (B.DUNGEON_WINGS, 05/180): на карте один вход, за ним — выбор крыла с картинкой каждого, дальше обычное окно похода (220),
     на входе — загрузочный экран Classic (владелец 2027-01-02). Картинки — src/assets/wings: рендер моделей клиента, loadscreenmonastery.blp и полоса Interface/Glues/LoadingBar. */
  const WING_ART = __AZEROT_DATA_WING_ART__;
  const WING_LOAD = 1800; /* мс: грузить нам нечего, столько экран виден */
  let wingsBox = null, wingsLoad = null;
  function wingsOpen(group) {
    const g = B.DUNGEON_WINGS[group]; if (!g || !dmLobbyAllowed()) return false;
    if (!wingsBox) { wingsBox = document.createElement('dialog'); wingsBox.id = 'dm-wings'; wingsBox.className = 'az-sheet ui-win'; wingsBox.setAttribute('aria-labelledby', 'dm-wings-title'); document.body.append(wingsBox); }
    wingsBox.innerHTML = '<h2 class="ui-title" id="dm-wings-title">' + esc(g.name) + '</h2><button type="button" class="ui-close" aria-label="Закрыть">×</button><div class="dm-wing-list">' + g.wings.map(function (w, i) {
      const quest = w.dk ? dmQuestSign(w.dk) : '';
      return '<button type="button" class="ui-card dm-wing" data-wing="' + i + '"' + (w.dk ? '' : ' disabled') + '><span class="dm-wing-in" style="--art: url(' + WING_ART[w.art] + ')"><strong>' + esc(w.name) + '</strong><b>' + esc(w.levels) + '</b><span>' + esc(w.dk ? w.text : 'Скоро') + '</span>' + quest + '</span></button>';
    }).join('') + '</div>';
    wingsBox.querySelector('.ui-close').onclick = function () { wingsBox.close(); };
    wingsBox.querySelectorAll('[data-wing]').forEach(function (b) { b.onclick = function () { wingsBox.close(); dmOpenLobby(g.wings[b.dataset.wing].dk); }; });
    S.qopen = false; $('qsheet').hidden = true; document.body.classList.remove('qlock');
    if (!wingsBox.open) wingsBox.showModal();
    return true;
  }
  /* Загрузочный экран крыла; done — когда полоса дошла до конца. У подземелья без своих крыльев экрана нет. */
  function wingsLoading(dk, done) {
    const g = B.DUNGEON_WINGS[B.DUNGEONS[dk].wing]; if (!g) { done(); return; }
    if (!wingsLoad) {
      wingsLoad = document.createElement('dialog'); wingsLoad.id = 'dm-loading'; document.body.append(wingsLoad);
      wingsLoad.addEventListener('cancel', function (e) { e.preventDefault(); });
    }
    const wing = g.wings.find(function (w) { return w.dk === dk; });
    wingsLoad.setAttribute('aria-label', 'Загрузка: ' + wing.name);
    wingsLoad.innerHTML = '<div class="dm-load"><img src="' + WING_ART.loading + '" alt="' + esc(g.name) + '"><h2>' + esc(wing.name) + '</h2><div class="dm-load-bar" style="--fill: url(' + WING_ART['bar-fill'] + '); --frame: url(' + WING_ART['bar-border'] + '); --time: ' + WING_LOAD + 'ms"><i></i></div></div>';
    wingsLoad.showModal();
    setTimeout(function () { done(); wingsLoad.close(); }, WING_LOAD); /* сначала бой, потом занавес: карта между ними не мелькает */
  }
