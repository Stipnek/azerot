  /* Отдых, как в Classic (план 1.4, владелец 2026-12-26): герой, оставленный в таверне или городе, копит запас, с которым опыт за врагов двойной.
     Расчёт — src/core/rest.js (B.rest). Где таверна и город — поле rest места (inn, city) в файле зоны. hero.rest = { at: мс, до которых посчитано, xp: запас };
     старое сохранение начинает с нуля. Время настоящее, и при закрытой игре. Спутники живут при герое и отдыхают с ним: прибавка той же доли, своего запаса нет. */
  function cleanRest(r) { return B.rest.clean(r, Date.now()); }
  function restInn() { const p = S.hero && S.hero.at && PLACES[S.hero.at]; return !!(p && p.rest); }
  function restNow() {
    const c = S.hero, r = c.rest = c.rest || cleanRest(null);
    return B.rest.pass(r, Date.now(), restInn(), B.levelProgress(c.hxp.me || 0).need);
  }
  /* Прибавка к опыту героя xp за врагов; остаётся и в бою (state.restXp) — для строки итогов. */
  function restSpend(xp) { const more = B.rest.spend(restNow(), xp); if (st) st.restXp = (st.restXp || 0) + more; return more; }
  function restGainText(n) { return n ? ' (отдых +' + n + ')' : ''; }
  /* Полоса опыта: отдохнувший — синяя, метка — докуда хватит запаса, как в Classic. Нажатие объясняет. */
  function xpBarHtml() {
    const c = S.hero, p = B.levelProgress(c.hxp.me || 0); if (!p.need) return '<div class="ui-bar xpbar"><i style="width: 100%"></i><span>Максимальный уровень</span></div>';
    const r = restNow(), left = B.rest.left(r), at = p.cur / p.need * 100, to = Math.min(100, (p.cur + r.xp) / p.need * 100), text = p.cur + ' / ' + p.need + (left ? ' · отдых +' + left : restInn() ? ' · отдыхаете' : '');
    return '<div class="ui-bar xpbar' + (left ? ' rested' : '') + '" data-xpbar role="progressbar" aria-label="Опыт" aria-valuemin="0" aria-valuemax="' + p.need + '" aria-valuenow="' + p.cur + '" aria-valuetext="' + text + '" title="' + esc(restText()) + '">' +
      '<i style="width: ' + Math.round(at) + '%"></i>' + (left ? '<em' + (to < 100 ? ' class="mark"' : '') + ' style="left: ' + at.toFixed(1) + '%; width: ' + (to - at).toFixed(1) + '%"></em>' : '') + '<span>' + text + '</span></div>';
  }
  function restText() {
    const left = B.rest.left(S.hero.rest);
    return (left ? 'Отдых: опыт за врагов двойной, запаса хватит ещё на +' + left + '.' : 'Отдых даёт двойной опыт за врагов.') + (restInn() ? ' Герой отдыхает: запас растёт, и когда игра закрыта.' : ' Чтобы копить запас, оставь героя в таверне или в городе: он растёт, и когда игра закрыта.');
  }
  function xpBarRefresh() { const el = document.querySelector('#w-head [data-xpbar]'), html = el && S.hero ? xpBarHtml() : ''; if (html && el._html !== html) { el.insertAdjacentHTML('afterend', html); el.nextElementSibling._html = html; el.remove(); } }
  document.addEventListener('click', function (ev) { if (S.hero && ev.target.closest('[data-xpbar]')) tvToast(esc(restText()), 5000); });
  setInterval(function () { if (!S.hero || document.hidden) return; restNow(); xpBarRefresh(); }, 60000); /* без тиков дольше B.rest.AWAY игра считается закрытой */
