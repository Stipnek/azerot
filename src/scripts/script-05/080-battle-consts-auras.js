  const TM = 1000, TM_ROLL = 150; /* TM — ход; TM_ROLL — бросок места в очереди в начале боя: 0–TM_ROLL */
  /* Ход бойца — CLASSIC.TURN_SECONDS (2 с, владелец 2026-12-25). Круг — прежний ход 6 с: сроки, у которых в Classic нет секунд, записаны в кругах. */
  const ROUND_TURNS = CLASSIC.ROUND_SECONDS / CLASSIC.TURN_SECONDS;
  const REACTIVE_TURNS = Math.ceil(5 / CLASSIC.TURN_SECONDS); /* Реванш и Превосходство: 5 с после уклонения, парирования или блока (Classic) */
  const MAX_ACTIONS = 450 * ROUND_TURNS;

  function specOf(cls, spec) {
    const c = CLASSES[cls];
    return c.specs[spec] || c.specs[c.def];
  }

