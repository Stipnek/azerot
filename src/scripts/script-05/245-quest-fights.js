  /* Quest machine fights (docs/quests/MACHINE.md): enemy clones, fights of new quests and corrections of engine fights come from the zone
     files (src/quests/zones → scripts/build_quest_data.py → src/generated/quest-fights.json). The engine builds them here, after its own
     data, so the game and engine-only tests and simulators fight the same fights. A new fight whose key the engine already has or whose
     enemy is unknown is not built: its key goes to QUEST_FIGHTS_REJECTED and the quest machine (script-06/370) drops the quest (PLAN.md Х3). */
  const QUEST_FOES = __AZEROT_CORE_QUEST_FOES__; /* src/core/quest-foes.js: кто стоит в начале боя группового задания */
  const QUEST_FIGHTS = __AZEROT_DATA_QUEST_FIGHTS__;
  const QUEST_FIGHTS_REJECTED = [];
  Object.keys(QUEST_FIGHTS.enemies).forEach(function (k) {
    const e = QUEST_FIGHTS.enemies[k];
    if (!ENEMIES[k] && ENEMIES[e.base]) ENEMIES[k] = Object.assign({}, ENEMIES[e.base], e.set);
  });
  Object.keys(QUEST_FIGHTS.fights).forEach(function (k) {
    const f = QUEST_FIGHTS.fights[k];
    if (!f.new) { if (ENCOUNTERS[k]) Object.assign(ENCOUNTERS[k], f.enc); return; }
    if (ENCOUNTERS[k] || !f.enc.enemies.every(function (id) { return ENEMIES[id]; })) { QUEST_FIGHTS_REJECTED.push(k); return; }
    ENCOUNTERS[k] = Object.assign({}, f.enc);
  });
