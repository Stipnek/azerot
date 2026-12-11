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
  // Quest machine (owner 2026-12-10, docs/quests/MACHINE.md): prerequisites, required levels and the quests brought back from their
  // pre-V57 records (restore, with quest/enc overrides), new quests (new: quest record + encounter), gather quests (gather) and enemy clones
  // (enemies) come from the zone files (src/quests/zones/*.json) through scripts/build_quest_data.py. Edit the zone file, not this code.
  // Runs after the final V57 removal pass and the Eagan/bundle restores, so nothing here is re-expanded.
  (function () {
    /* QUEST_DATA: 020-quest-gear-inventory.js */
    const present = new Set(QUESTS.map(function (q) { return q.k; }));
    Object.keys(QUEST_DATA.places || {}).forEach(function (k) {
      const p = QUEST_DATA.places[k];
      if (ZONES[p.z]) PLACES[k] = Object.assign({}, PLACES[k] || {}, p);
    });
    (QUEST_DATA.roads || []).forEach(function (r) {
      if (PLACES[r[0]] && PLACES[r[1]] && !ROADS.some(function (x) { return (x[0] === r[0] && x[1] === r[1]) || (x[0] === r[1] && x[1] === r[0]); })) ROADS.push([r[0], r[1]]);
    });
    Object.keys(QUEST_DATA.enemies || {}).forEach(function (k) {
      const e = QUEST_DATA.enemies[k];
      if (!B.ENEMIES[k] && B.ENEMIES[e.base]) B.ENEMIES[k] = Object.assign({}, B.ENEMIES[e.base], e.set);
    });
    Object.keys(QUEST_DATA.quests).forEach(function (k) {
      const d = QUEST_DATA.quests[k];
      if ((!d.restore && !d.new) || present.has(k)) return;
      const o = d.new ? Object.assign({ k: k, need: [], goals: [] }, d.quest) : V57_OLD_QUESTS.get(k) && Object.assign({}, V57_OLD_QUESTS.get(k), d.quest || {});
      if (!o || !PLACES[o.t] || !PLACES[o.d] || (o.e && !PLACES[o.e])) return;
      if (d.new) {
        if (B.ENCOUNTERS[k] || !d.enc.enemies.every(function (id) { return B.ENEMIES[id]; }) || !(o.goals || []).every(function (g) { return B.ENEMIES[g.enemy]; })) return;
        B.ENCOUNTERS[k] = Object.assign({}, d.enc);
      } else if (d.enc && B.ENCOUNTERS[k]) Object.assign(B.ENCOUNTERS[k], d.enc);
      if (!encOf(k)) return;
      if (d.gather) { gatherRegister(k, d.gather, d.gather.classicId); if (!GATHER[k]) return; o.gather = { originalCount: d.gather.originalCount, count: d.gather.count }; }
      if (d.gather && d.gather.guard && !d.gather.guard.every(function (id) { return B.ENEMIES[id]; })) return;
      if (d.escort) { if (!d.escort.waves.every(function (w) { return w.every(function (id) { return B.ENEMIES[id]; }); })) return; ESCORT[k] = Object.freeze(d.escort); }
      QUESTS.push(Object.assign(o, { classicImport: true })); present.add(k);
    });
    // PLAN.md Х3 (2026-12-11): a machine quest that could not be added (missing place, enemy or fight) must not vanish silently.
    // test_world_map_saves.py asserts that this list is empty.
    const skipped = Object.keys(QUEST_DATA.quests).filter(function (k) { const d = QUEST_DATA.quests[k]; return (d.restore || d.new) && !present.has(k); });
    window.__azQuestMachineSkipped = Object.freeze(skipped);
    if (skipped.length) console.warn('Quest machine: quests not added to the game:', skipped.join(', '));
    QUESTS.forEach(function (q) { const d = QUEST_DATA.quests[q.k]; if (d) { q.need = d.need.filter(function (k) { return present.has(k); }); q.minLevel = d.minLevel; } });
    // Classic quest XP (engine CLASSIC_QUEST_XP, same generator) also for encounters created in script-06.
    Object.keys(B.CLASSIC_QUEST_XP).forEach(function (k) { if (B.ENCOUNTERS[k]) B.ENCOUNTERS[k].classicXp = B.CLASSIC_QUEST_XP[k]; });
    // Owner 2026-12-10 (В62): no more than killCap per kill goal («а то скучно будет»); earlier progress above it shows as done (questProgress).
    QUESTS.forEach(function (q) { (q.goals || []).forEach(function (g) { if (g.kind === 'kill' && g.count > QUEST_DATA.killCap) g.count = QUEST_DATA.killCap; }); });
    // Revision Б5: a kill goal is labelled with the name of the enemy that is actually fought and counted.
    QUESTS.forEach(function (q) { (q.goals || []).forEach(function (g) { const e = g.kind === 'kill' && B.ENEMIES[g.enemy]; if (e && e.name) g.label = e.name; }); });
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
