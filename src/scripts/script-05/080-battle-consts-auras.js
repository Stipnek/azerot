  const TM = 1000, TM_ROLL = 150; /* TM — ход; TM_ROLL — бросок места в очереди в начале боя: 0–TM_ROLL */
  const MAX_ACTIONS = 450;

  function specOf(cls, spec) {
    const c = CLASSES[cls];
    return c.specs[spec] || c.specs[c.def];
  }

