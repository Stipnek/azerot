  /* Фон боя (владелец 2026-12-22: «убери фоны все старые… оставь затемнённую карту, чтобы в центре было место, где выполняешь квест»):
     карта зоны (WORLD_MAP_ART, src/core/world-maps.js) с местом героя (PLACES[S.hero.at]: зона и точка x, y в процентах карты) в центре,
     затемнённая. Перед боем задания герой уже пришёл на его место (travel, 280), в подземелье — к его входу; засада в пути — у места, откуда
     он вышел. Картинок под каждый бой нет: новое место задания получает фон само. Карта увеличена так, чтобы закрывать сцену; у края карты
     центр сдвигается внутрь, чтобы за краем не было пустоты. */
  const SCENE_ZOOM = 2.4; /* ширина карты — 2,4 ширины сцены (не меньше, чем нужно, чтобы закрыть её по высоте) */
  function scenePlace() {
    if (S.hero && S.hero.pos && st && B.rares[st.encounter]) return { z: heroZone(), x: S.hero.pos.x, y: S.hero.pos.y }; /* редкий враг стоит не у места (307) */
    const at = S.hero && S.hero.at, p = at && PLACES[at];
    if (p && WORLD_MAP_ART[p.z]) return p;
    const z = heroZone(), entry = ZONES[z] && PLACES[ZONES[z].entry];
    return entry && WORLD_MAP_ART[entry.z] ? entry : null;
  }
  function sceneMapHtml() {
    const p = scenePlace(); if (!p) return '';
    const art = WORLD_MAP_ART[p.z];
    return '<div class="scene-map" data-zone="' + esc(p.z) + '" data-x="' + p.x + '" data-y="' + p.y + '" data-ratio="' + esc(art.ratio) + '" style="background-image:url(&quot;' + art.uri + '&quot;)"></div>';
  }
  /* Размер и сдвиг карты по размеру сцены (вызывается после показа сцены и при смене её размера, relayout 130). */
  function sceneMapFit() {
    const box = $('scene'), m = box && box.querySelector('.scene-map'); if (!m) return;
    const w = box.clientWidth, h = box.clientHeight; if (!(w > 0 && h > 0)) return;
    const r = m.dataset.ratio.split('/').map(Number), ratio = r[0] / r[1];
    const mw = Math.max(w * SCENE_ZOOM, h * ratio), mh = mw / ratio;
    const cx = Math.min(Math.max(Number(m.dataset.x) / 100 * mw, w / 2), mw - w / 2), cy = Math.min(Math.max(Number(m.dataset.y) / 100 * mh, h / 2), mh - h / 2);
    m.style.width = mw + 'px'; m.style.height = mh + 'px'; m.style.left = (w / 2 - cx) + 'px'; m.style.top = (h / 2 - cy) + 'px';
  }
  /* Комната подземелья (владелец 2026-12-24, яркость 2026-12-25): рендер её 3D-модели из клиента, для телефона и для ПК; яркость 45% (styles.css).
     Комната без своего кадра берёт кадр соседней (поле art в ENCOUNTERS); без картинки — карта, как бой на местности. */
  const ROOM_ART = __AZEROT_DATA_ROOM_ART__;
  function sceneRoomHtml() {
    const key = run && B.roomKey(run), room = key && B.ENCOUNTERS[key], art = room && ROOM_ART[room.art || key]; /* пройденный забег стоит за последней комнатой: ключа нет */
    return art ? '<picture class="scene-room"><source media="(orientation:landscape)" srcset="' + art.pc + '"><img src="' + art.phone + '" alt="" decoding="async"></picture>' : '';
  }
  function sceneShow() { const room = sceneRoomHtml(); $('scene').classList.toggle('in-room', !!room); $('scene').innerHTML = room || sceneMapHtml(); sceneMapFit(); }
