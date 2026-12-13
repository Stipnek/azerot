  const LVL = { growth: 1.06, base: 10 };
  function lvlFactor(l) { return Math.pow(LVL.growth, l - LVL.base); }
  /* Кривые силы врагов (ENEMY_CURVE, BAL-04/05/06, групповой бюджет) убраны в Э3 STAT-01: враги берут ХП, урон и броню существ Classic (CLASSIC.creatureInFight). */
