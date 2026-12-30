  /* ===== Полигон Штормграда: манекены для проверки урона, лечения и выживаемости танка ===== */
  const POLY_LV = [10, 20, 30, 40, 50, 60];
  const POLY_MODE = { dps: ['target', 'Урон'], heal: ['heal', 'Лечение'], tank: ['tank', 'Танк'] };
  const POLY_PAT = { steady: 'ровный', pulse: 'импульсы', burst: 'всплески' };
  const POLY_COUNT = { 1: 'Одна цель', 3: 'Три цели', 5: 'Пять целей' }, polyCount = function (n) { return (POLY_COUNT[n] || POLY_COUNT[1]).toLowerCase(); };
  function polyOpen() { S.polyCfg = S.polyCfg || { mode: 'dps', level: 20, count: 1, pattern: 'steady', limit: 30 }; $('polysheet').hidden = false; document.body.classList.add('qlock'); polyRender(); }
  /* ---------- Таверна Штормграда: гача-наём героев (построено 15 ноября) ---------- */
  function tavOf() { if (!S.hero) return null; if (!S.hero.tav) S.hero.tav = cleanTav(null); return S.hero.tav; }
  /* Сила героя таверны (владелец 2026-12-30): одет как главный герой, редкость и звёзды прибавляют проценты сверху (script-05 companionBonus); шестой дубль — новая редкость. */
  function tavBonus(g) { return g ? B.companionBonus(g.r, g.k) : 0; }
  function tavBonusText(g) { return 'Снаряжение +' + Math.round(tavBonus(g) * 100) + '%'; } /* правило словами — в docs/player-guide.md, не в игре (владелец 2026-12-30) */
  function starsTxt(k) { return '★★★★★'.slice(0, k) + '☆☆☆☆☆'.slice(0, 5 - k); }
  const TV_BACK = '<div class="tv-face tv-back"><img class="alliance-crest" src="data:image/png;base64,__AZEROT_HTML_ASSET_fbdeb4e6c8e2dd3de8587c81a9248dfa42c6fae811dd0c3e27a9d12c057f7506__" alt="Золотой лев Альянса на синем щите" width="1149" height="1464" loading="eager" decoding="async" referrerpolicy="no-referrer" onerror="this.hidden=true;this.parentElement.classList.add(&quot;crest-unavailable&quot;)"><span class="faction-name">АЛЬЯНС</span></div>';
  function tvFront(o, ribbon, about) {
    const lion = '<img class="az-lion-front" src="data:image/png;base64,__AZEROT_HTML_ASSET_fbdeb4e6c8e2dd3de8587c81a9248dfa42c6fae811dd0c3e27a9d12c057f7506__" alt="">';
    return '<div class="tv-face tv-front">' + lion + '<i class="tv-ribbon">' + ribbon + '</i><div class="tv-ico">' + classBadge(o.cls, o.sp) + '</div><div class="tn">' + esc(o.nm) + '</div>' +
      '<small>' + esc(about) + '</small><div class="tv-rar">' + RAR[o.rar].n + '</div>' +
      '<div class="tv-stars">' + tvStars(o.kind === 'ascend' ? 5 : o.k1, o.kind === 'merge' ? o.k1 - 1 : o.kind === 'ascend' ? 4 : -1) + '</div></div>';
  }
  function tavOpen() { if (!S.hero) return; $('tavsheet').hidden = false; document.body.classList.add('qlock'); tavRender(); }
  function tavClose() { cancelTavReverse(); if (tavBusy) tavBusy.skip(true); tvHush(); $('tavsheet').hidden = true; document.body.classList.remove('qlock'); renderHead(); }
  function tavRender(res, hl, keep) {
    if (tavBusy) return;
    const t = tavOf(); if (!t) return;
    $('tav-stones').innerHTML = stonesHtml(t.st);
    $('tav-pull').disabled = !tavernCanFree()&&t.st<PULL_COST;
    $('tav-pull').innerHTML=pullLabel();
    $('tav-many').hidden = tavernCanFree();
    PULL_MANY.forEach(function (n) { const b = $('tav-pull' + n); b.disabled = t.st < n * PULL_COST; b.innerHTML = 'Сразу ' + n + ' · ' + stonesHtml(n * PULL_COST); });
    if (!keep) $('tav-result').innerHTML = res || '<div class="tav-idle ui-panel"><div class="tv-shaker tav-ready-card" aria-label="Закрытая карта призыва Альянса"><div class="tv-card" role="button" tabindex="0" aria-label="Призвать героя">' + TV_BACK + '</div></div></div>';
    const sure = SUMMON.left(tavLines(), tavOwned(t), t.since || 0), ten = sure % 10, word = sure > 10 && sure < 15 || ten === 0 || ten > 4 ? 'призывов' : ten === 1 ? 'призыв' : 'призыва';
    $('tav-coll').textContent = 'Героев в коллекции: ' + Object.keys(t.coll).length + (sure ? ' · Легенда: ' + RAR[4].w + '% в каждом призыве, наверняка — за ' + sure + ' ' + word : '');
  }
  /* ---- Анимация призыва: переворот карты, эффекты по редкости, итог, звук, уведомления ---- */
  const TV_SUSP = [800, 1000, 1350, 1950, 2700];
  const TV_BUZZ = [0, 0, 25, [40, 40, 70], [60, 40, 60, 40, 160]];
  const TV_KIND = { new: 'Новый герой!', merge: 'Дубль: +1 ★', ascend: 'Новая редкость!', maxmerge: 'Предел' };
  const PULL_MANY = [5, 10]; /* владелец 2026-12-29: «5 и 10, чтобы открывалось сразу» */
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
  /* Призыв звучит звуками клиента Classic (владелец 2026-12-28, набор А): таблица summon в scripts/data/classic-spell-sounds.json. */
  let tvVoices = [];
  function tvHush() { tvVoices.forEach(function (v) { soundStop(v, 0.25); }); tvVoices = []; }
  function tvSfx(event, sec) { const v = spellSound('summon', event, sec); if (v) tvVoices.push(v); }
  function tvReveal(rar) { tvSfx('reveal' + rar, rar === 4 ? 6.5 : 4); }
  function newGid() { return 'g' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36); }
  let tavReversePending = null;
  function cancelTavReverse() {
    const pending=tavReversePending;if(!pending)return;
    tavReversePending=null;pending.animation?.cancel();pending.card.removeAttribute('aria-busy');
    const button=$('tav-pull');if(button){button.disabled=!tavReady();button.innerHTML=pullLabel();}
  }
  function tavPull() {
    if(tavReversePending)return;
    /* карта уже открыта (done): касание зовёт следующего, а не «пропускает» остаток показа (владелец 2026-12-30: «2 раза приходится нажимать») */
    if(tavBusy){const open=$('tv-stage')?.classList.contains('done');tavBusy.skip();if(!open)return;}
    if(!tavReady()){tvToast('Не хватает камней призыва',2400);return;}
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
  function tavLines() { return SUMMON.lines(B.CLASSES, HERO_NAMES_LEG); }
  /* Герой той же линии: класс + спек + редкость выпадения. */
  function tavLineId(t, l) { return Object.keys(t.coll).find(function (k) { const g = t.coll[k]; return g.cls === l.cls && g.sp === l.sp && g.br === l.br; }); }
  function tavOwned(t) { return function (l) { const id = tavLineId(t, l); return id ? t.coll[id] : null; }; }
  function tavPullResolved() {

    if (tavBusy) { tavBusy.skip(); return; }
    if(tavernCanFree()){tutorialHire();return;}
    const t = tavOf(); if (!t || t.st < PULL_COST) return;
    const s0 = t.st;
    t.st -= PULL_COST;
    renderHead();
    const o = summonOne(t);
    save();
    tavReveal(o, s0, t);
    if (S.tab === 'party') renderPrep();
  }
  /* Несколько призывов разом: те же призывы один за другим (гарант, дубли, возврат камней), открываются вместе. */
  function tavPullMany(n) {
    const t = tavOf(); if (tavBusy || tavReversePending || !t || tavernCanFree()) return;
    if (t.st < n * PULL_COST) { tvToast('Не хватает камней призыва', 2400); return; }
    const s0 = t.st, list = [];
    t.st -= n * PULL_COST;
    renderHead();
    for (let i = 0; i < n; i++) list.push(summonOne(t));
    save();
    tavRevealMany(list, s0, t);
    if (S.tab === 'party') renderPrep();
  }
  /* Один оплаченный призыв: кто вышел и что с ним стало; хранит и рисует тот, кто зовёт. */
  function summonOne(t) {
    const line = SUMMON.roll(RAR.map(function (r) { return r.w; }), tavLines(), tavOwned(t), t.since || 0, Math.random), rar = line.br, cls = line.cls, sp = line.sp;
    t.since = rar === 4 ? 0 : SUMMON.clean((t.since || 0) + 1);
    const nm = heroNameFor(cls, sp, rar), id0 = tavLineId(t, line);
    const cur = id0 ? t.coll[id0] : null;
    const o = { rar: rar, cls: cls, sp: sp, nm: cur ? cur.n : nm, kind: '', msg: '', k0: cur ? cur.k : 0, r0: cur ? cur.r : rar, k1: 0, r1: rar, gain: 0, id: id0 || null, joined: false };
    if (cur) {
      if (cur.r >= 4 && cur.k >= 5) { t.st += 25; o.gain = 25; o.kind = 'maxmerge'; }
      else {
        if (cur.k >= 5 && cur.r < 4) { cur.r++; cur.k = 1; o.kind = 'ascend'; }
        else { cur.k++; o.kind = 'merge'; if (cur.r < 4) o.msg = 'До новой редкости: ' + (6 - cur.k); }
      }
      o.k1 = cur.k; o.r1 = cur.r;
    } else {
      const id = newGid();
      t.coll[id] = { cls: cls, n: nm, sp: sp, br: rar, r: rar, k: 0, race: pickRace(cls, nm), t: Date.now() };
      S.specs[id] = sp;
      S.hero.hxp[id] = 0; /* Новый спутник начинает с 1-го уровня. */
      o.id = id; o.kind = 'new';
    }
    return o;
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
      '<div class="tv-shaker"><div class="tv-card" role="button" tabindex="0" aria-label="Пропустить открытие или призвать следующего героя">' + TV_BACK + '' +
      tvFront(o, TV_KIND[o.kind], raceT + cc.name + ' · ' + B.specOf(o.cls, o.sp).name) + '</div></div>' + parts + '<i class="tv-flash"></i></div>';
    /* Итог — на самой карте (лента, звёзды); чего на ней нет — всплывающей надписью: строка под картой двигала окно (владелец 2026-12-27). */
    const news = { new: '', merge: '★ ' + o.k0 + ' → ' + o.k1, ascend: RAR[o.r0].n + ' → ' + RAR[o.r1].n, maxmerge: stonesHtml('+' + o.gain) }[o.kind] + (o.msg ? '<br>' + o.msg : '');
    host.innerHTML = stage;
    if(o.replay)host.querySelector('.tv-ribbon').textContent='Первый спутник';
    const st = $('tv-stage');
    const hl = null;
    o.up = o.kind === 'ascend';
    const brief = { new: o.joined ? 'вступает в отряд' : 'в коллекции', merge: '+1 ★', ascend: RAR[o.r1].n.toLowerCase() + '!', maxmerge: stonesHtml('+25') }[o.kind];
    const timers = [], later = function (fn, ms) { timers.push(setTimeout(fn, ms)); };
    function showOut(instant, early) {
      if (news && !early) tvToast(news, 2400);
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
      if (early) tvHush(); else if (!st.classList.contains('flip')) { tvHush(); tvReveal(o.rar); } /* пропустили — карта всё равно открылась */
      st.classList.remove('shake', 'tell'); st.classList.add('skip', 'flip', 'done');
      showOut(true, early);
      finish(!!early);
    }
    tavBusy = { skip: skip };
    $('tav-pull').textContent = 'Пропустить'; $('tav-pull').disabled = false;

    if(o.free)tvFloat(o.replay?'Просмотр':'Бесплатно','up');else tvFloat('−' + PULL_COST, 'dn');
    if (reduced) { tvCount(s0, s1, 0); skip(false); return; }
    const T = TV_SUSP[o.rar];
    tvCount(s0, s1, 350);
    tvHush(); tvSfx(o.rar < 2 ? 'paper' : 'queue', T / 1000);
    if (soundOn('summon') && actx) soundBuf(actx, SPELL_SOUND.summon['reveal' + o.rar][0]).catch(function () {}); /* самый длинный — победа, 10 с: разобрать заранее */
    if (o.rar === 4) later(function () { tvSfx('bell'); }, T - 900);
    later(function () { st.classList.add('shake'); }, 30);
    later(function () { st.classList.add('tell'); }, T - 450);
    later(function () { st.classList.add('flip'); tvReveal(o.rar); tvBuzz(TV_BUZZ[o.rar]); }, T);
    later(function () { st.classList.add('done'); $('tav-pull').innerHTML = pullLabel(); if (o.kind === 'merge' || o.up) tvSfx('star'); }, T + 650);
    later(function () { showOut(false); }, T + 900);
    later(function () { finish(false); }, T + (o.up ? 2500 : 1900));
  }
  /* Карты лежат рубашкой и переворачиваются вместе; ожидание, звук и вспышка — по лучшей из них. */
  function tavRevealMany(list, s0, t) {
    const best = list.reduce(function (a, o) { return o.rar > a.rar ? o : a; }), gain = list.reduce(function (s, o) { return s + o.gain; }, 0), s1 = s0 - list.length * PULL_COST;
    const ribbon = function (o) { return { new: 'Новый', merge: '+1 ★', ascend: 'Редкость +1', maxmerge: '+' + o.gain }[o.kind]; };
    $('tav-result').innerHTML = '<div class="tv-many ui-panel" data-n="' + list.length + '">' + list.map(function (o) {
      return '<div class="tv-stage tv-mini" data-r="' + o.rar + '" style="--rc:' + RAR[o.rar].c + '"><div class="tv-glow"></div><div class="tv-shaker"><div class="tv-card">' + TV_BACK + tvFront(o, ribbon(o), B.CLASSES[o.cls].name) + '</div></div></div>';
    }).join('') + '</div>';
    const cards = Array.from(document.querySelectorAll('.tv-many .tv-mini')), all = function (cls) { cards.forEach(function (c) { c.classList.add(cls); }); };
    const timers = [], later = function (fn, ms) { timers.push(setTimeout(fn, ms)); };
    function finish(instant, early) {
      timers.forEach(clearTimeout); tavBusy = null; cancelAnimationFrame(tvRaf);
      all('done');
      tavRender(null, null, true); renderMap();
      if (early) { tvToast(gameIcon('tavern') + ' Призвано героев: ' + list.length + '. ' + RAR[best.rar].n + ': ' + esc(best.nm), 3600); return; }
      if (gain) tvFloat(stonesHtml('+' + gain), 'up');
      if (!instant && list.some(function (o) { return o.kind === 'merge' || o.kind === 'ascend'; })) tvSfx('star');
    }
    tavBusy = { skip: function (early) { tvHush(); if (!early) tvReveal(best.rar); cards.forEach(function (c) { c.classList.remove('shake', 'tell'); }); all('skip'); all('flip'); finish(true, early); } };
    $('tav-pull').textContent = 'Пропустить'; $('tav-pull').disabled = false;
    PULL_MANY.forEach(function (n) { $('tav-pull' + n).disabled = true; });
    tvFloat('−' + list.length * PULL_COST, 'dn');
    if (reduced) { tvCount(s0, s1, 0); tavBusy.skip(false); return; }
    const T = TV_SUSP[best.rar];
    tvCount(s0, s1, 350);
    tvHush(); tvSfx(best.rar < 2 ? 'paper' : 'queue', T / 1000);
    if (best.rar === 4) later(function () { tvSfx('bell'); }, T - 900);
    later(function () { all('shake'); }, 30);
    later(function () { all('tell'); }, T - 450);
    later(function () { all('flip'); tvReveal(best.rar); tvBuzz(TV_BUZZ[best.rar]); }, T);
    later(function () { finish(false); }, T + 650);
  }
  function polyClose() { $('polysheet').hidden = true; document.body.classList.remove('qlock'); }
