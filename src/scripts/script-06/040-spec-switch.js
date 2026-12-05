
  /* TALENT-01 (владелец, 27 ноября, макет A): один переключатель специализации для «Героя» (с талантами) и «Отряда» (только выбор).
     Смена — каст 5 секунд с полосой, как «Активировать специализацию» в WotLK; только вне боя, бесплатно, отменяется. У каждого спека своя раскладка талантов.
     Звук каста — оригинальный звук WotLK от владельца (src/assets/audio). */
  const SPEC_CAST_MS = 2000; /* В16: каст смены спека 2 с */
  let specPick = null, specCast = null;
  function specSwitchAllowed() { return !!S.hero && ARMS_HERO_MODE && canSpecialize('me') && Object.keys(B.CLASSES[S.main].specs).length > 1; }
  function specInCombat() { return !!(st && !st.over) || !!run || playing; }
  function specPoints(key) {
    const lv = hLevel('me');
    if (S.main === 'warrior' && key === 'arms') { const v = B.armsIntegrated.validate(armsHeroData(S.hero, lv), lv); return v.ok ? v.spent + '/' + v.budget : ''; }
    const R = B.specTalents && B.specTalents.rules(S.main, key); if (!R) return '';
    const v = R.validate(specTalentData(S.hero, key, lv), lv); return v.spent + '/' + v.budget;
  }
  function specIcon(key, size) {
    /* Владелец, 27 ноября: на карточке — только иконка спека (без иконки класса), маленькая. */
    const c = B.CLASSES[S.main], name = AZ_SPEC_ICONS[S.main] && AZ_SPEC_ICONS[S.main][key];
    if (!name) return '';
    return '<img class="az-spec-icon" src="' + AZ_ICON_ROOT + name + '.jpg" width="' + size + '" height="' + size + '" alt="" aria-hidden="true" decoding="async" referrerpolicy="no-referrer" onerror="this.hidden=true">';
  }
  function specSelectorStyle() {
    if (document.getElementById('az-spec-style')) return;
    const s = document.createElement('style'); s.id = 'az-spec-style';
    s.textContent = '.az-spec{display:grid;gap:10px}.az-spec-head{display:flex;justify-content:space-between;align-items:baseline;gap:8px}.az-spec-head small{opacity:.8}'
      + '.az-spec-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(88px,1fr));gap:8px}'
      + '.az-spec-card{box-sizing:border-box;min-height:44px;padding:8px 4px;border:1px solid var(--line);border-radius:8px;background:var(--panel);color:inherit;font:inherit;display:flex;flex-direction:column;align-items:center;gap:4px;cursor:pointer;text-align:center;line-height:1.2}'
      + '.az-spec-icon{display:block;border:1px solid var(--gold);border-radius:6px;box-shadow:0 1px 3px #0005}.az-spec-card small{font-size:12px;opacity:.85}'
      + '.az-spec-card[aria-checked=true]{border:2px solid var(--gold);font-weight:700;box-shadow:0 0 0 3px color-mix(in srgb,var(--gold) 22%,transparent)}'
      + '.az-spec-card.az-spec-picked{border:2px dashed var(--gold);font-weight:700}.az-spec-card:disabled{opacity:.55;cursor:default}'
      + '.az-spec-party .az-spec-cards{grid-template-columns:repeat(' + 'var(--az-spec-n,3)' + ',minmax(0,1fr));gap:6px}.az-spec-party .az-spec-card{min-height:56px;padding:6px 2px;font-size:14px;overflow-wrap:anywhere}.az-spec-card>span{white-space:nowrap;overflow-wrap:normal;font-size:clamp(11px,3.3vw,14px);max-width:100%}.az-spec-party .az-spec-card .az-badge{display:none}'
      + '.az-spec-go{min-height:48px;border:1px solid var(--gold);border-radius:8px;background:var(--gold);color:var(--panel);font:inherit;font-weight:700;cursor:pointer}'
      + '.az-spec-cast{position:fixed;left:8px;right:8px;bottom:calc(84px + env(safe-area-inset-bottom,0px));z-index:60;max-width:460px;margin:0 auto;box-sizing:border-box;padding:8px 10px;border:2px solid #8c7047;border-radius:6px;background:#171c20;color:#fff2dc;display:flex;align-items:center;gap:10px;box-shadow:0 4px 14px #0008}'
      + '.az-spec-cast .az-spec-icon{flex:0 0 auto}.az-spec-cast-main{flex:1;display:grid;gap:4px;min-width:0}'
      + '.az-spec-bar{position:relative;height:20px;border:1px solid #000;background:#2a2a2a;overflow:hidden}.az-spec-bar i{position:absolute;left:0;top:0;bottom:0;width:0;background:#ffb400}'
      + '.az-spec-bar b{position:absolute;inset:0;text-align:center;font:bold 12px/20px Arial,sans-serif;color:#fff;text-shadow:1px 1px 0 #000;white-space:nowrap;overflow:hidden}'
      + '.az-spec-cast small{font:12px Arial,sans-serif}.az-spec-cast button{min-width:44px;min-height:44px;border:1px solid #8c7047;border-radius:6px;background:#3a1208;color:#f2ca83;font:bold 14px Arial,sans-serif;cursor:pointer}';
    document.head.append(s);
  }
  function specSelectorHtml(where) {
    if (!specSwitchAllowed()) return '';
    specSelectorStyle();
    const c = B.CLASSES[S.main], active = specKey('me'), hero = where === 'hero', book = where === 'book';
    const order = (typeof HERO_TREES !== 'undefined' && HERO_TREES[S.main] || []).map(function (r) { return r[0]; }).filter(function (k) { return c.specs[k]; });
    const keys = order.concat(Object.keys(c.specs).filter(function (k) { return order.indexOf(k) === -1; })); /* порядок веток Classic, как в окне талантов */
    if (specPick === active || !c.specs[specPick]) specPick = null;
    const busy = !!specCast;
    const cards = keys.map(function (key) {
      const sp = c.specs[key], on = key === active, picked = key === (specCast ? specCast.spec : specPick), pts = '';
      return '<button type="button" role="radio" class="az-spec-card' + (picked ? ' az-spec-picked' : '') + '" data-spec-pick="' + esc(key) + '" aria-checked="' + on + '"' + (busy ? ' disabled' : '') + '>'
        + specIcon(key, hero ? 32 : 24) + '<span>' + esc(sp.name) + '</span><small>' + esc(RN[sp.role] + (pts ? ' · ' + pts : '') + '') + '</small></button>';
    }).join('');
    const pick = specCast ? null : specPick;
    const go = pick ? '<button type="button" class="az-spec-go" data-spec-activate="' + esc(pick) + '">Активировать «' + esc(c.specs[pick].name) + '»</button>' /* владелец 2026-12-01: без « · 2 с», время видно на полосе каста */ : '';
    const note = specCast ? '<p class="az-sr" role="status" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">Смена специализации: «' + esc(c.specs[specCast.spec].name) + '».</p>' : '';
    const pts = '';
    const talents = !hero && !book && talentTrees().length ? '<div data-tw-launch><button type="button" class="btn" data-tree-view="' + esc(active) + '" style="width:100%;min-height:44px">Таланты «' + esc(c.specs[active].name) + '»' + (pts ? ' · ' + pts : '') + '</button></div>' : '';
    const body = '<div class="az-spec-head"><p class="sect" style="margin:0">Специализация</p>' + '' + '</div>'
      + '<div class="az-spec-cards" role="radiogroup" aria-label="Специализация" style="--az-spec-n:' + keys.length + '">' + cards + '</div>' + go + note + talents;
    return hero ? '<section class="box az-spec" data-spec-switch="hero">' + body + '</section>' : '<div class="az-spec az-spec-party" data-spec-switch="' + (book ? 'book' : 'party') + '">' + body + '</div>';
  }
  function specRefresh() {
    const keepY = typeof window !== 'undefined' ? window.scrollY : 0; /* шаг 2: перерисовка не прыгает наверх */
    try { specRefreshNow(); } finally { if (typeof window !== 'undefined' && window.scrollY !== keepY) window.scrollTo(0, keepY); }
  }
  function specRefreshNow() {
    if (S.hero && typeof renderHero === 'function' && $('w-hero') && $('w-hero').innerHTML) renderHero();
    if (S.hero && S.tab === 'book' && typeof renderBook === 'function') renderBook();
    if (S.hero) renderPrep();
    if (talentDlg && talentDlg.open) talentRender();
  }
  const SPEC_SOUND = __AZEROT_DATA_SPEC_SOUND__;
  function specCastSound(kind) {
    /* Владелец, 27 ноября: звук WotLK «UI_DualTalentSpecilization» (src/assets/audio, встроен scripts/build_spec_sound.py). Это звук завершения: играет, когда смена применилась (владелец, 27 ноября); во время каста и при отмене — тишина. */
    if (S.sound === false || kind !== 'done') return;
    /* Шаг 2 (отзыв, раздел А): отдельный <audio> на телефоне забирает аудиофокус у фоновой музыки. Звук идёт через WebAudio-шину эффектов (громкость эффектов из настроек), музыку не трогает. */
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC && window.AzerothAudio && window.AzerothAudio.effectsOutput) {
        if (!actx) actx = new AC();
        if (actx.state === 'suspended') actx.resume();
        const ctx = actx, play = function (buf) { const src = ctx.createBufferSource(), g = ctx.createGain(); g.gain.value = 0.8; src.buffer = buf; src.connect(g); g.connect(window.AzerothAudio.effectsOutput(ctx)); src.start(); };
        if (specCastSound.buf) { play(specCastSound.buf); return; }
        const bytes = function (uri) { return fetch(uri).then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }); }; /* 2026-12-05: data: URI или файл из assets/ */
        const decode = function (uri, fail) { bytes(uri).then(function (b) { ctx.decodeAudioData(b, function (buf) { specCastSound.buf = buf; play(buf); }, fail); }, fail); };
        decode(SPEC_SOUND.ogg, function () { decode(SPEC_SOUND.mp3, function () {}); });
        return;
      }
    } catch (e) {}
    try {
      const a = specCastSound.el || (specCastSound.el = new Audio());
      if (!a.src) a.src = a.canPlayType('audio/ogg; codecs="vorbis"') ? SPEC_SOUND.ogg : SPEC_SOUND.mp3;
      a.currentTime = 0; a.volume = 0.8;
      const play = a.play(); if (play && play.catch) play.catch(function () {});
    } catch (e) {}
  }
  function specCastBar() {
    let bar = document.getElementById('az-spec-cast');
    if (!specCast) { if (bar) bar.remove(); return; }
    if (!bar) { bar = document.createElement('div'); bar.id = 'az-spec-cast'; bar.className = 'az-spec-cast'; }
    const host = talentDlg && talentDlg.open ? talentDlg : document.body; if (bar.parentNode !== host) host.append(bar); /* окно талантов — модальное: полоса каста внутри него, иначе её не видно */
    const name = B.CLASSES[S.main].specs[specCast.spec].name;
    bar.setAttribute('role', 'status'); bar.setAttribute('aria-label', 'Активация специализации: ' + name);
    bar.innerHTML = specIcon(specCast.spec, 40) + '<div class="az-spec-cast-main"><div class="az-spec-bar"><i></i><b>Активация: ' + esc(name) + '</b></div><small data-spec-left></small></div><button type="button" data-spec-cancel aria-label="Отменить смену специализации">Отмена</button>';
  }
  function specCastTick() {
    if (!specCast) return;
    const bar = document.getElementById('az-spec-cast'), done = Math.min(1, (Date.now() - specCast.t0) / SPEC_CAST_MS);
    if (bar) { bar.querySelector('.az-spec-bar i').style.width = Math.round(done * 100) + '%'; bar.querySelector('[data-spec-left]').textContent = (done * SPEC_CAST_MS / 1000).toFixed(1).replace('.', ',') + ' / ' + (SPEC_CAST_MS / 1000).toFixed(1).replace('.', ',') + ' с'; }
    if (done < 1) specCast.raf = requestAnimationFrame(specCastTick);
  }
  function specCastStart(spec) {
    const c = B.CLASSES[S.main];
    if (!specSwitchAllowed() || !c.specs[spec] || spec === specKey('me') || specCast) return;
    if (specInCombat()) { specPick = null; specRefresh(); return; }
    specSelectorStyle();
    specCast = { spec: spec, t0: Date.now() };
    specCast.timer = setTimeout(specCastDone, SPEC_CAST_MS);
    specCastBar(); specCastSound('cast'); specRefresh(); specCastTick();
  }
  function specCastStop() {
    if (!specCast) return null;
    const c0 = specCast; clearTimeout(c0.timer); cancelAnimationFrame(c0.raf); try { c0.osc && c0.osc.stop(); } catch (e) {}
    specCast = null; specCastBar(); return c0;
  }
  function specCastCancel() { if (!specCastStop()) return; specPick = null; specRefresh(); }
  function specCastDone() {
    const c0 = specCastStop(); if (!c0) return;
    if (!specSwitchAllowed() || specInCombat()) { specPick = null; specRefresh(); return; }
    const old = S.specs.me; S.specs.me = c0.spec; specPick = null;
    if (!save()) { S.specs.me = old; window.alert('Не удалось сохранить специализацию. Смена отменена.'); }
    else specCastSound('done');
    specRefresh();
  }
  document.addEventListener('click', function (ev) {
    const t = ev.target.closest && ev.target.closest('[data-spec-pick],[data-spec-activate],[data-spec-cancel]');
    if (!t) return;
    ev.preventDefault(); ev.stopPropagation();
    if (t.hasAttribute('data-spec-cancel')) { specCastCancel(); return; }
    if (t.dataset.specActivate) { specCastStart(t.dataset.specActivate); return; }
    if (specCast || t.disabled) return;
    const key = t.dataset.specPick;
    specPick = key === specKey('me') ? null : key;
    specRefresh();
    const again = Array.from(document.querySelectorAll('[data-spec-switch] [data-spec-pick="' + key + '"]')).find(function (b) { return b.offsetParent !== null; }); if (again) again.focus({ preventScroll: true });
  }, true);
