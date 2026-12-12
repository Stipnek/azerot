  // Quest machine (owner 2026-12-10, docs/quests/MACHINE.md): quest records (QUESTS, 260), prerequisites, required levels, gather quests,
  // escorts, places and roads come from the zone files (src/quests/zones/*.json) through scripts/build_quest_data.py; their fights and
  // enemy clones are built by the engine (script-05/245-quest-fights.js). Edit the zone file, not this code.
  (function () {
    /* QUEST_DATA: 020-quest-gear-inventory.js */
    const present = new Set(QUESTS.map(function (q) { return q.k; }));
    const valid = function (k) {
      const d = QUEST_DATA.quests[k], o = QUESTS[qIdx(k)];
      if (!PLACES[o.t] || !PLACES[o.d] || (o.e && !PLACES[o.e])) return false;
      if (B.QUEST_FIGHTS_REJECTED.indexOf(k) >= 0 || (d.new && !(o.goals || []).every(function (g) { return B.ENEMIES[g.enemy]; }))) return false;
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
    // Owner 2026-12-10 (В62): no more than killCap per kill goal («а то скучно будет»); earlier progress above it shows as done (questProgress).
    QUESTS.forEach(function (q) { (q.goals || []).forEach(function (g) { if (g.kind === 'kill' && g.count > QUEST_DATA.killCap) g.count = QUEST_DATA.killCap; }); });
    // Revision Б5: a kill goal is labelled with the name of the enemy that is actually fought and counted.
    QUESTS.forEach(function (q) { (q.goals || []).forEach(function (g) { const e = g.kind === 'kill' && B.ENEMIES[g.enemy]; if (e && e.name) g.label = e.name; }); });
  })();
