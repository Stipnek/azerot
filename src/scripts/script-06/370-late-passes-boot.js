  window.AzerotGearV56={render:renderV56Gear};


  for(const q of QUESTS)if(!q.v57intro&&encOf(q.k)?.type==='talk')V57_REMOVED.add(q.k);
  for(let i=QUESTS.length-1;i>=0;i--)if(V57_REMOVED.has(QUESTS[i].k))QUESTS.splice(i,1);
  for(const q of QUESTS){const old=V57_OLD_QUESTS.get(q.k);if(old)q.minLevel=Math.max(q.minLevel||0,...(old.need||[]).map(k=>v57Min(k)));q.need=[...new Set((q.need||[]).flatMap(k=>v57Expand(k)))];}
  // Local pilot only, after the final removal pass. Keep current onboarding and expanded prerequisites.
  const eaganOriginal = V57_OLD_QUESTS.get('ef_eagan');
  if (eaganOriginal && !QUESTS.some(function(q) { return q.k === 'ef_eagan'; })) {
    const restored = Object.assign({}, eaganOriginal, {
      classicId: 5261,
      need: [...new Set((eaganOriginal.need || []).flatMap(function(k) { return v57Expand(k); }))]
    });
    if (PLACES[restored.t] && PLACES[restored.d] && encOf(restored.k)) QUESTS.push(restored);
  }
  // ELWYNN_GATHER (issue 24): restore only ef_bundle after the final removal pass; same pattern as Eagan.
  const bundleOriginal = V57_OLD_QUESTS.get('ef_bundle');
  if (bundleOriginal && !QUESTS.some(function(q) { return q.k === 'ef_bundle'; })) {
    const restoredBundle = Object.assign({}, bundleOriginal, {
      classicId: 5545, gather: { originalCount: 8, count: 4 },
      need: [...new Set((bundleOriginal.need || []).flatMap(function(k) { return v57Expand(k); }))]
    });
    if (PLACES[restoredBundle.t] && PLACES[restoredBundle.d] && encOf(restoredBundle.k)) {
      QUESTS.push(restoredBundle);
      B.ENCOUNTERS.ef_bundle.text = 'Собери 4 связки древесины у Восточной лесопилки. Связки отмечены на карте; во время сбора могут напасть.';
      B.ENCOUNTERS.ef_bundle.verb = 'Собрать';
    }
  }
  // Quest revision 2026-12-10 (docs/evidence/quest-revision-2026-12-10/README.md, bugs Б1, Б2, Б4–Б6), owner approved
  // the same day. Runs after the final V57 removal pass and the Eagan restore, so nothing below is re-expanded.
  (function () {
    const byKey = {}; QUESTS.forEach(function (q) { byKey[q.k] = q; });
    const set = function (k, fields) { if (byKey[k]) Object.assign(byKey[k], fields); };
    // Б1: Westfall entry quests are gated by level only, as in Classic (required 9), not by Hogger.
    ['wf_pie', 'wf_heirloom', 'wf_militia1', 'wf_stew2'].forEach(function (k) {
      if (!byKey[k]) return;
      byKey[k].need = (byKey[k].need || []).filter(function (n) { return n !== 'hogger'; });
      byKey[k].minLevel = Math.max(byKey[k].minLevel || 0, 9);
    });
    // Б2: the Defias messenger no longer needs Redridge quests (Classic: required 14, Westfall chain only).
    set('db3', { need: [], minLevel: 14 });
    // Б4: Eagan Peltskinner opens Wolves Across the Border, as in Classic.
    if (byKey.ef_eagan && byKey.wolves) byKey.wolves.need = ['ef_eagan'];
    // Б6: Redridge quests use the Classic required level instead of 1.
    const REQ = { rr_whelps: 14, rr_baying: 15, rr_bridge: 15, rr_howler: 15, rr_fish: 16, rr_law: 17, rr_shadow: 18, rr_gath: 11, rr_morganth: 20 };
    Object.keys(REQ).forEach(function (k) { if (byKey[k]) byKey[k].minLevel = Math.max(byKey[k].minLevel || 0, REQ[k]); });
    // Classic quest XP also for encounters created in script-06 (owner 2026-12-10).
    Object.keys(B.CLASSIC_QUEST_XP).forEach(function (k) { if (B.ENCOUNTERS[k]) B.ENCOUNTERS[k].classicXp = B.CLASSIC_QUEST_XP[k]; });
    // Owner 2026-12-10 (В62): no more than 10 per kill goal («а то скучно будет»); earlier progress above it shows as done (questProgress).
    QUESTS.forEach(function (q) { (q.goals || []).forEach(function (g) { if (g.kind === 'kill' && g.count > 10) g.count = 10; }); });
    // Б5: a kill goal is labelled with the name of the enemy that is actually fought and counted.
    QUESTS.forEach(function (q) {
      (q.goals || []).forEach(function (g) {
        const e = g.kind === 'kill' && B.ENEMIES[g.enemy];
        if (e && e.name) g.label = e.name;
      });
    });
  })();
  v571Services();
  /* Владелец, 27 ноября: на широком экране без выбранного задания журнал сжимался до двух строк, а под ним стояла плашка «Приключения в Азероте».
     Теперь журнал занимает всю правую колонку, пока задание не выбрано; плашка не показывается. Телефон не затронут. */
  (function () {
    if (document.getElementById('az-desk-journal')) return;
    const st = document.createElement('style'); st.id = 'az-desk-journal';
    st.textContent = '@media (min-width:1000px) and (min-height:600px){body.navon #w-map:has(#qsheet[hidden]) .journal{grid-row:1 / 3}body.navon #w-map .az-desktop-guide{display:none!important}}';
    document.head.append(st);
  })(); mountFreeDeadmines();
  S.chars.forEach(migrateV57);if(S.enc&&!QUESTS.some(q=>q.k===S.enc))S.enc='kobold_camp';
  // AZ_SOFT_UPDATE_BEGIN
  (function () {
    const current = window.__AZEROT_RUNNING_BUILD__;
    if (!/^[a-f0-9]{64}$/.test(current || '')) return;
    let available = null, checking = false, saving = false, message = '';
    const panel = document.createElement('aside');
    panel.id = 'az-update-notice';
    panel.hidden = true;
    panel.setAttribute('aria-label', 'Обновление игры');
    panel.style.cssText = 'position:fixed;right:10px;top:calc(10px + env(safe-area-inset-top,0px));z-index:90;max-width:min(340px,calc(100vw - 20px));padding:10px;background:var(--panel);color:var(--ink);border:1px solid var(--gold);border-radius:6px;box-shadow:0 3px 12px #0005';
    const label = document.createElement('p'), button = document.createElement('button');
    label.setAttribute('role', 'status');
    label.style.cssText = 'margin:0 0 6px;font-size:13px';
    button.type = 'button'; button.className = 'btn'; button.textContent = 'Обновить';
    panel.append(label, button); document.body.append(panel);
    function safe() {
      return !!S.hero && !S.walk && !S.amb && !S.pick && !tavBusy && !run && !playing
        && $('battle').hidden && $('create').hidden && $('select').hidden && !$('world').hidden
        && !document.querySelector('dialog[open], .qsheet:not([hidden]), #pop:not([hidden])');
    }
    function render() {
      panel.hidden = !available;
      button.disabled = saving || checking || !safe();
      const text = message || (safe() ? 'Доступно обновление. Прогресс будет сохранён.' : 'Доступно обновление. Завершите текущее действие.');
      if (label.textContent !== text) label.textContent = text;
    }
    async function check() {
      if (checking || document.hidden) return false;
      checking = true; render();
      const abort = new AbortController(), timeout = setTimeout(() => abort.abort(), 8000);
      try {
        const response = await fetch(new URL('version.json', location.href).href, {cache:'no-store', credentials:'same-origin', signal:abort.signal});
        if (!response.ok) return false;
        const version = await response.json();
        if (!/^[a-f0-9]{64}$/.test(version.build || '')) return false;
        available = version.build === current ? null : version.build;
        return true;
      } catch (_) { return false; }
      finally { clearTimeout(timeout); checking = false; render(); }
    }
    async function apply() {
      if (saving || checking || !available || !safe()) { render(); return false; }
      message = '';
      if (!await check()) { message = 'Не удалось проверить версию. Попробуйте позже.'; render(); return false; }
      if (!available || !safe()) { render(); return false; }
      saving = true; render();
      try {
        if (save() !== true) throw new Error('Save failed');
        if (!safe()) { saving = false; render(); return false; }
        const target = new URL(location.href);
        target.searchParams.set('azerot-update', available);
        location.replace(target.href);
        return true;
      } catch (_) {
        saving = false; message = 'Не удалось сохранить прогресс. Обновление отменено.'; render(); return false;
      }
    }
    button.onclick = apply;
    document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
    window.addEventListener('focus', check);
    setInterval(check, 60000);
    setInterval(() => { if (available) render(); }, 1000);
    check();
  })();
  // AZ_SOFT_UPDATE_END

  dmInstallLobby();
  if (S.chars.length) showSelect(); else openCreate();
})();
