  /* ===== Полигон Штормграда: манекены для проверки урона, лечения и выживаемости танка ===== */
  const POLY_LV = [10, 20, 30, 40, 50, 60];
  const POLY_MODE = { dps: ['target', 'Урон', 'манекен не бьёт, ХП не кончаются'], heal: ['heal', 'Лечение', 'в бою только лекари отряда и раненый манекен'], tank: ['tank', 'Танк', 'манекен бьёт танка, смотрим выживаемость'] };
  const POLY_PAT = { steady: 'ровный', pulse: 'импульсы', burst: 'всплески' };
  function polyOpen() { S.polyCfg = S.polyCfg || { mode: 'dps', level: 20, count: 1, pattern: 'steady', limit: 30 }; $('polysheet').hidden = false; document.body.classList.add('qlock'); polyRender(); }
  /* ---------- Таверна Штормграда: гача-наём героев (построено 15 ноября) ---------- */
  function tavOf() { if (!S.hero) return null; if (!S.hero.tav) S.hero.tav = cleanTav(null); return S.hero.tav; }
  /* Сила героя таверны (владелец 2026-12-13): редкость — полный комплект вещей Classic этой редкости (script-05 companionOutfit, не сильнее вещей главного героя × потолок редкости); звёзды — +1% к комплекту за каждую после первой (5★ = +4%); шестой дубль — новая редкость. tavTier — порядок героев в списках. */
  const TAV_STEP = 0.01; /* владелец 2026-12-13: звезда после первой — +1% к комплекту спутника; редкость — сам комплект (script-05 companionOutfit) */
  function tavTier(g) { return g ? Math.max(0, g.r * 4 + g.k - 1) : 0; }
  function tavBonus(g) { return g ? TAV_STEP * Math.max(0, g.k - 1) : 0; }
  function starsTxt(k) { return '★★★★★'.slice(0, k) + '☆☆☆☆☆'.slice(0, 5 - k); }
  function tavOpen() { if (!S.hero) return; $('tavsheet').hidden = false; document.body.classList.add('qlock'); tavRender(); }
  function tavClose() { cancelTavReverse(); if (tavBusy) tavBusy.skip(true); $('tavsheet').hidden = true; document.body.classList.remove('qlock'); renderHead(); }
  function tavRender(res, hl, keep) {
    if (tavBusy) return;
    const t = tavOf(); if (!t) return;
    $('tav-stones').innerHTML = stonesHtml(t.st);
    $('tav-pull').disabled = !tavernCanFree()&&t.st<PULL_COST;
    $('tav-pull').innerHTML=pullLabel();
    tavernControls();
    if (!keep) $('tav-result').innerHTML = res || '<div class="tav-idle ui-panel"><div class="tv-shaker tav-ready-card" aria-label="Закрытая карта призыва Альянса"><div class="tv-card" role="button" tabindex="0" aria-label="Призвать героя"><div class="tv-face tv-back"><img class="alliance-crest" src="data:image/png;base64,__AZEROT_HTML_ASSET_fbdeb4e6c8e2dd3de8587c81a9248dfa42c6fae811dd0c3e27a9d12c057f7506__" alt="Золотой лев Альянса на синем щите" width="1149" height="1464" loading="eager" decoding="async" referrerpolicy="no-referrer" onerror="this.hidden=true;this.parentElement.classList.add(&quot;crest-unavailable&quot;)"><span class="faction-name">АЛЬЯНС</span></div></div></div><p>Нажми на карту или «Призыв героя». Полученного героя добавляй через «+» во вкладке «Отряд».</p></div>';
    $('tav-coll').textContent = 'Героев в коллекции: ' + Object.keys(t.coll).length;
  }
  /* ---- Анимация призыва: переворот карты, эффекты по редкости, итог, звук, уведомления ---- */
  const TV_SUSP = [800, 1000, 1350, 1950, 2700];
  const TV_BUZZ = [0, 0, 25, [40, 40, 70], [60, 40, 60, 40, 160]];
  const TV_KIND = { new: 'Новый герой!', merge: 'Дубль: +1 ★', ascend: 'Новая редкость!', maxmerge: 'Предел' };
  let tavBusy = null, tvRaf = 0, tvToastTm = 0;
  function pullLabel() { return tavernCanFree() ? 'Бесплатный призыв' : 'Призыв героя · ' + stonesHtml(PULL_COST); }
  function tavReady() { const t = tavOf(); return !!t && (tavernCanFree()||t.st>=PULL_COST); }
  function tvStars(k, nw) {
    let h = '';
    for (let i = 0; i < 5; i++) h += '<span class="tv-s' + (i < k ? ' on' : '') + (i === nw ? ' nw' : '') + '" style="--i:' + i + '">' + (i < k ? '★' : '☆') + '</span>';
    return h;
  }
  /* Уведомление сверху. acts — кнопки [{ text, run }]: касание прячет уведомление и делает run; такое уведомление ловит касания, пока видно, а
     начало боя его убирает (toastActsHide). Без acts касания идут сквозь него. */
  function tvToast(html, ms, acts) {
    let e = $('gtoast');
    if (!e) { e = document.createElement('div'); e.id = 'gtoast'; e.className = 'gtoast ui-panel'; e.setAttribute('role', 'status'); e.setAttribute('aria-live', 'polite'); document.body.appendChild(e); }
    e.innerHTML = html; e.classList.toggle('acts', !!acts); e.inert = false; clearTimeout(tvToastTm);
    if (acts) {
      const row = document.createElement('div'); row.className = 'gtoast-acts'; e.append(row);
      acts.forEach(function (a) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = a.text; b.onclick = function () { toastHide(); a.run(); }; row.append(b); });
    }
    requestAnimationFrame(function () { if (tvToastTm) e.classList.add('on'); });
    tvToastTm = setTimeout(toastHide, ms || 3400);
  }
  function toastHide() { const e = $('gtoast'); clearTimeout(tvToastTm); tvToastTm = 0; if (!e) return; e.classList.remove('on'); e.inert = e.classList.contains('acts'); }
  function toastActsHide() { const e = $('gtoast'); if (e && e.classList.contains('acts')) toastHide(); }
  function tvFloat(html, cls) {
    const h = document.querySelector('#tavsheet .tav-top'); if (!h) return;
    const e = document.createElement('span'); e.className = 'tv-float ' + cls; e.innerHTML = html; h.appendChild(e);
    setTimeout(function () { e.remove(); }, 1400);
  }
  function tvCount(from, to, ms) {
    const el = $('tav-stones'); if (!el) return;
    cancelAnimationFrame(tvRaf);
    if (reduced || !ms || from === to) { el.innerHTML = stonesHtml(to); return; }
    const t0 = performance.now();
    (function tick(now) {
      const p = Math.min(1, (now - t0) / ms);
      el.innerHTML = stonesHtml(Math.round(from + (to - from) * p));
      if (p < 1) tvRaf = requestAnimationFrame(tick);
    })(t0);
  }
  function tvBuzz(p) { if (!p || S.sound === false) return; try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} }
  function tvSfx(kind, v) {
    if (S.sound === false) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      if (!actx) actx = new AC();
      if (actx.state === 'suspended') actx.resume();
      const t0 = actx.currentTime + 0.02, m = actx.createGain();
      m.gain.value = 0.2; m.connect(window.AzerothAudio.effectsOutput(actx));
      const note = function (f, at, len, type, vol) {
        const o = actx.createOscillator(), g = actx.createGain();
        o.type = type; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t0 + at);
        g.gain.exponentialRampToValueAtTime(vol, t0 + at + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + len);
        o.connect(g); g.connect(m); o.start(t0 + at); o.stop(t0 + at + len + 0.05);
      };
      if (kind === 'wind') {
        const o = actx.createOscillator(), g = actx.createGain();
        o.type = 'sawtooth'; o.frequency.setValueAtTime(110, t0); o.frequency.exponentialRampToValueAtTime(440, t0 + v);
        g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.16, t0 + v * 0.9); g.gain.exponentialRampToValueAtTime(0.0001, t0 + v + 0.05);
        o.connect(g); g.connect(m); o.start(t0); o.stop(t0 + v + 0.1);
      } else if (kind === 'tell') { note(1318.5, 0, 0.12, 'sine', 0.6); }
      else if (kind === 'reveal') {
        const seq = [
          [[392, 0, 0.3]],
          [[392, 0, 0.18], [523.25, 0.12, 0.3]],
          [[392, 0, 0.16], [493.88, 0.1, 0.16], [587.33, 0.2, 0.4]],
          [[392, 0, 0.14], [493.88, 0.09, 0.14], [587.33, 0.18, 0.14], [783.99, 0.27, 0.6]],
          [[392, 0, 0.14], [523.25, 0.1, 0.14], [659.25, 0.2, 0.14], [783.99, 0.3, 0.14], [1046.5, 0.42, 1.1]]
        ][v];
        seq.forEach(function (n) { note(n[0], n[1], n[2], 'triangle', 0.8); note(n[0] * 2, n[1], n[2], 'sine', 0.22); });
        if (v >= 3) [523.25, 659.25, 783.99].forEach(function (f) { note(f, 0.3, 1.0, 'triangle', 0.3); });
      } else if (kind === 'star') { note(880, 0, 0.12, 'triangle', 0.7); note(1318.5, 0.08, 0.2, 'sine', 0.5); }
      else if (kind === 'coin') { note(1046.5, 0, 0.1, 'square', 0.25); note(1568, 0.07, 0.22, 'square', 0.25); }
    } catch (e) {}
  }
  function newGid() { return 'g' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36); }
  let tavReversePending = null;
  function cancelTavReverse() {
    const pending=tavReversePending;if(!pending)return;
    tavReversePending=null;pending.animation?.cancel();pending.card.removeAttribute('aria-busy');
    const button=$('tav-pull');if(button){button.disabled=!tavReady();button.innerHTML=pullLabel();}
  }
  function tavPull() {
    if(tavReversePending)return;
    if(tavBusy){tavBusy.skip();return;}
    if(!tavReady()){tvToast('Недостаточно камней призыва. Нужно '+PULL_COST+'.',2400);return;}
    const stage=$('tv-stage'),card=stage?.querySelector('.tv-card');
    if(!stage||!card||!stage.classList.contains('flip')||reduced||typeof card.animate!=='function'){tavPullResolved();return;}
    const pending={hero:S.hero,stage,card,animation:null};tavReversePending=pending;
    const button=$('tav-pull');button.disabled=true;button.textContent='Закрываем карту…';card.setAttribute('aria-busy','true');
    try{
      const start=getComputedStyle(card).transform;
      card.getAnimations?.().forEach(animation=>animation.cancel());
      pending.animation=card.animate([{transform:start},{transform:'rotateY(0deg)'}],{duration:600,easing:'ease-in-out',fill:'forwards'});
      pending.animation.finished.then(()=>{
        if(tavReversePending!==pending)return;
        if(S.hero!==pending.hero||!stage.isConnected||$('tavsheet').hidden||!tavReady()){cancelTavReverse();return;}
        tavReversePending=null;card.removeAttribute('aria-busy');button.disabled=false;
        try{tavPullResolved();}finally{pending.animation.cancel();}
      },()=>{if(tavReversePending===pending)cancelTavReverse();});
    }catch(_){cancelTavReverse();if(S.hero===pending.hero&&stage.isConnected&&!$('tavsheet').hidden&&tavReady())tavPullResolved();}
  }
  function tavPullResolved() {

    if (tavBusy) { tavBusy.skip(); return; }
    if(tavernCanFree()){tutorialHire();return;}
    const t = tavOf(); if (!t || t.st < PULL_COST) return;
    const s0 = t.st;
    t.st -= PULL_COST;
    renderHead();
    let roll = Math.random() * 100, rar = 0, acc = 0;
    for (let i = 0; i < RAR.length; i++) { acc += RAR[i].w; if (roll < acc) { rar = i; break; } }
    let cls,sp;if(rar===4){const L=HERO_NAMES_LEG[Math.floor(Math.random()*HERO_NAMES_LEG.length)];cls=L.cls;sp=L.sp;}else{const cs=Object.keys(B.CLASSES);cls=cs[Math.floor(Math.random()*cs.length)];const ss=Object.keys(B.CLASSES[cls].specs);sp=ss[Math.floor(Math.random()*ss.length)];}
    const c=B.CLASSES[cls],sk=Object.keys(c.specs),nm=heroNameFor(cls,sp,rar);
    /* та же линия: класс + спек + редкость выпадения */
    const id0 = Object.keys(t.coll).find(function (k) { const g = t.coll[k]; return g.cls === cls && g.sp === sp && g.br === rar; });
    const cur = id0 ? t.coll[id0] : null;
    const o = { rar: rar, cls: cls, sp: sp, nm: cur ? cur.n : nm, kind: '', msg: '', k0: cur ? cur.k : 0, r0: cur ? cur.r : rar, k1: 0, r1: rar, gain: 0, id: id0 || null, joined: false };
    if (cur) {
      if (cur.r >= 4 && cur.k >= 5) { t.st += 25; o.gain = 25; o.kind = 'maxmerge'; o.msg = esc(cur.n) + ' уже Легендарный на пяти звёздах: таверна вернула ' + stonesHtml('+25') + '.'; }
      else {
        if (cur.k >= 5 && cur.r < 4) { cur.r++; cur.k = 1; o.kind = 'ascend'; o.msg = esc(cur.n) + ' получил шестой дубль: теперь ' + RAR[cur.r].n.toLowerCase() + '. Новый комплект вещей этой редкости, звёзды — с начала.'; }
        else { cur.k++; o.kind = 'merge'; o.msg = 'Такой же герой: ' + esc(cur.n) + ' получает +1 ★. ' + (cur.r >= 4 ? (cur.k >= 5 ? 'Это предел.' : '') : cur.k >= 5 ? 'Следующий дубль повысит редкость.' : 'До новой редкости: ' + (6 - cur.k) + ' дубл.') ; }
      }
      o.k1 = cur.k; o.r1 = cur.r;
    } else {
      const id = newGid();
      t.coll[id] = { cls: cls, n: nm, sp: sp, br: rar, r: rar, k: 0, race: pickRace(cls, nm), t: Date.now() };
      S.specs[id] = sp;
      S.hero.hxp[id] = 0; /* Новый спутник начинает с 1-го уровня. */
      o.id = id; o.kind = 'new';

      o.msg = 'Новый герой в коллекции. Добавь его через «+» во вкладке «Отряд».';
    }
    save();
    tavReveal(o, s0, t);
    if (S.tab === 'party') renderPrep();
  }
  function tavReveal(o, s0, t) {
    const R = RAR[o.rar], cc = B.CLASSES[o.cls], g = t.coll[o.id], s1 = s0 - (o.free?0:PULL_COST);
    const host = $('tav-result');
    let parts = '';
    const pn = [0, 0, 6, 12, 22][o.rar];
    for (let i = 0; i < pn; i++) {
      const a = Math.random() * 6.283, d = 70 + Math.random() * (o.rar === 4 ? 150 : 100);
      parts += '<i class="tv-p" style="--dx:' + Math.round(Math.cos(a) * d) + 'px;--dy:' + Math.round(Math.sin(a) * d) + 'px;--d:' + Math.round(Math.random() * 180) + 'ms"></i>';
    }
    const raceT = g && g.race ? raceName(g.race) + ' · ' : '';
    const stage = '<div class="tv-stage ui-panel" id="tv-stage" data-r="' + o.rar + '" style="--rc:' + R.c + '"><div class="tv-glow"></div><div class="tv-rays"></div>' +
      '<div class="tv-shaker"><div class="tv-card" role="button" tabindex="0" aria-label="Пропустить открытие или призвать следующего героя"><div class="tv-face tv-back"><img class="alliance-crest" src="data:image/png;base64,__AZEROT_HTML_ASSET_fbdeb4e6c8e2dd3de8587c81a9248dfa42c6fae811dd0c3e27a9d12c057f7506__" alt="Золотой лев Альянса на синем щите" width="1149" height="1464" loading="eager" decoding="async" referrerpolicy="no-referrer" onerror="this.hidden=true;this.parentElement.classList.add(&quot;crest-unavailable&quot;)"><span class="faction-name">АЛЬЯНС</span></div>' +
      '<div class="tv-face tv-front"><img class="az-lion-front" src="data:image/png;base64,__AZEROT_HTML_ASSET_fbdeb4e6c8e2dd3de8587c81a9248dfa42c6fae811dd0c3e27a9d12c057f7506__" alt=""><i class="tv-ribbon">' + TV_KIND[o.kind] + '</i><div class="tv-ico">' + classBadge(o.cls, o.sp) + '</div><div class="tn">' + esc(o.nm) + '</div>' +
      '<small>' + esc(raceT + cc.name) + ' · ' + esc(B.specOf(o.cls, o.sp).name) + '</small><div class="tv-rar">' + R.n + '</div>' +
      '<div class="tv-stars">' + tvStars(o.kind === 'ascend' ? 5 : o.k1, o.kind === 'merge' ? o.k1 - 1 : o.kind === 'ascend' ? 4 : -1) + '</div></div></div></div>' + parts + '<i class="tv-flash"></i></div>';
    let tag;
    if (o.kind === 'new') tag = '<span class="tv-tag good">Новый герой' + (tavBonus(g) > 0 ? ': +' + Math.round(tavBonus(g) * 100) + '% к комплекту' : '') + '</span>';
    else if (o.kind === 'merge') tag = '<span class="tv-tag gold">★ ' + o.k0 + ' → ' + o.k1 + '</span>';
    else if (o.kind === 'ascend') tag = '<span class="tv-tag good" style="color:' + RAR[o.r1].c + '">' + RAR[o.r0].n + ' → ' + RAR[o.r1].n + '</span>';
    else tag = '<span class="tv-tag gold">' + stonesHtml('+' + o.gain) + '</span>';
    host.innerHTML = stage + '<div class="tv-out" id="tv-out">' + tag + '<p>' + o.msg + '</p></div>';
    if(o.replay)host.querySelector('.tv-ribbon').textContent='Первый спутник';
    const st = $('tv-stage'), out = $('tv-out');
    const hl = null;
    o.up = o.kind === 'ascend';
    const brief = { new: o.joined ? 'вступает в отряд' : 'в коллекции', merge: '+1 ★', ascend: RAR[o.r1].n.toLowerCase() + '!', maxmerge: stonesHtml('+25') }[o.kind];
    const timers = [], later = function (fn, ms) { timers.push(setTimeout(fn, ms)); };
    function showOut(instant) {
      out.classList.add('show');
      if (!instant && o.gain) { tvFloat(stonesHtml('+' + o.gain), 'up'); tvCount(s1, t.st, 700); tvSfx('coin'); }
    }
    function finish(early) {
      if (!tavBusy) return;
      tavBusy = null;
      cancelAnimationFrame(tvRaf);
      $('tav-pull').innerHTML = pullLabel();
      tavRender(null, hl, true);
      renderMap();
      if (early) tvToast(gameIcon('tavern') + ' ' + R.n + ': ' + esc(o.nm) + ' — ' + brief, 3600);
    }
    function skip(early) {
      timers.forEach(clearTimeout); timers.length = 0;
      st.classList.remove('shake', 'tell'); st.classList.add('skip', 'flip', 'done');
      out.classList.add('skip');
      showOut(true);
      finish(!!early);
    }
    tavBusy = { skip: skip };
    $('tav-pull').textContent = 'Пропустить'; $('tav-pull').disabled = false;

    if(o.free)tvFloat(o.replay?'Просмотр':'Бесплатно','up');else tvFloat('−' + PULL_COST, 'dn');
    if (reduced) { tvCount(s0, s1, 0); tvSfx('reveal', o.rar); skip(false); return; }
    const T = TV_SUSP[o.rar];
    tvCount(s0, s1, 350);
    tvSfx('wind', T / 1000);
    later(function () { st.classList.add('shake'); }, 30);
    later(function () { st.classList.add('tell'); tvSfx('tell'); }, T - 450);
    later(function () { st.classList.add('flip'); tvSfx('reveal', o.rar); tvBuzz(TV_BUZZ[o.rar]); }, T);
    later(function () { st.classList.add('done'); if (o.kind === 'merge' || o.up) tvSfx('star'); }, T + 650);
    later(function () { showOut(false); }, T + 900);
    later(function () { finish(false); }, T + (o.up ? 2500 : 1900));
  }
  function polyClose() { $('polysheet').hidden = true; document.body.classList.remove('qlock'); }
