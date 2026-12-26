  /* Редкие враги Classic (план 2.4): creature_template.rank 4 «rare» и 2 «rare elite» зон игры. Источник один — src/generated/rare-enemies.json
     (scripts/build_rare_enemies.py): rares — зона, места на карте, возрождение; creatures, skills, loot — добавка к таким же таблицам обычных врагов
     (060, 165, 180). Бои — 246, когда на карте и где — src/core/rare-spawns.js, метка и окно — script-06/307. */
  const RARE_DATA = __AZEROT_DATA_RARE_ENEMIES__;
  const RARE_SPAWNS = __AZEROT_CORE_RARE_SPAWNS__;
  function withRares(table, own) { Object.keys(own).forEach(function (part) { Object.assign(table[part], own[part]); }); return table; }
