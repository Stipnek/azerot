  const ACC_SCALES = Object.freeze({ A: Object.freeze([0.05, 0.10, 0.15, 0.20, 0.25, 0.30]), B: Object.freeze([0.025, 0.05, 0.075, 0.10, 0.125, 0.15]) });
  const ACC_TIERS = Object.freeze(['серый', 'белый', 'зелёный', 'синий', 'фиолетовый', 'оранжевый']);

  /* BAL-04 (26 ноября): в одиночном бою уровней 1–14 одновременно не больше двух врагов (бой с тремя — только в групповых заданиях). Берутся первые два; исходный список остаётся в uncappedEnemies для отчётов баланса. */
  const SOLO_MAX_ENEMIES = 2;
  Object.keys(ENCOUNTERS).forEach(function (k) {
    const e = ENCOUNTERS[k];
    if (e && e.size === 1 && e.type === 'solo' && Array.isArray(e.enemies) && e.enemies.length > SOLO_MAX_ENEMIES) { e.uncappedEnemies = e.enemies.slice(); e.enemies = e.enemies.slice(0, SOLO_MAX_ENEMIES); }
  });
