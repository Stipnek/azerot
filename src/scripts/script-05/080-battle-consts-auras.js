  const TM = 1000;
  const MAX_ACTIONS = 450;

  function specOf(cls, spec) {
    const c = CLASSES[cls];
    return c.specs[spec] || c.specs[c.def];
  }

