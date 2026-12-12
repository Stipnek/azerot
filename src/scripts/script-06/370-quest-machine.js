  // Quest machine (owner 2026-12-10, docs/quests/MACHINE.md): quest records (QUESTS, 260), prerequisites, required levels, fights of new
  // quests (new: encounter from enc) and corrections of the game's fights (enc), gather quests, escorts, places, roads and enemy clones
  // come from the zone files (src/quests/zones/*.json) through scripts/build_quest_data.py. Edit the zone file, not this code.
  (function () {
    /* QUEST_DATA: 020-quest-gear-inventory.js */
    const present = new Set(QUESTS.map(function (q) { return q.k; }));
    Object.keys(QUEST_DATA.enemies || {}).forEach(function (k) {
      const e = QUEST_DATA.enemies[k];
      if (!B.ENEMIES[k] && B.ENEMIES[e.base]) B.ENEMIES[k] = Object.assign({}, B.ENEMIES[e.base], e.set);
    });
    const valid = function (k) {
      const d = QUEST_DATA.quests[k], o = QUESTS[qIdx(k)];
      if (!PLACES[o.t] || !PLACES[o.d] || (o.e && !PLACES[o.e])) return false;
      if (d.new) {
        if (B.ENCOUNTERS[k] || !d.enc.enemies.every(function (id) { return B.ENEMIES[id]; }) || !(o.goals || []).every(function (g) { return B.ENEMIES[g.enemy]; })) return false;
        B.ENCOUNTERS[k] = Object.assign({}, d.enc);
      } else if (d.enc && B.ENCOUNTERS[k]) Object.assign(B.ENCOUNTERS[k], d.enc);
      if (!encOf(k)) return false;
      if (d.gather) { gatherRegister(k, d.gather, d.gather.classicId); if (!GATHER[k]) return false; }
      if (d.gather && d.gather.guard && !d.gather.guard.every(function (id) { return B.ENEMIES[id]; })) return false;
      if (d.escort) { if (!d.escort.waves.every(function (w) { return w.every(function (id) { return B.ENEMIES[id]; }); })) return false; ESCORT[k] = Object.freeze(d.escort); }
      return true;
    };
    QUEST_DATA.order.forEach(function (k) { if (!valid(k)) { QUESTS.splice(qIdx(k), 1); present.delete(k); } });
    // PLAN.md Х3 (2026-12-11): a machine quest that could not be added (missing place, enemy or fight) must not vanish silently.
    // test_world_map_saves.py asserts that this list is empty.
    const skipped = QUEST_DATA.order.filter(function (k) { return !present.has(k); });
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
