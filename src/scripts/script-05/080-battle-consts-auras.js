  const TM = 1000;
  const MAX_ACTIONS = 450;

  function specOf(cls, spec) {
    const c = CLASSES[cls];
    return c.specs[spec] || c.specs[c.def];
  }

  const GROUP_SCALE = { 3: 1.10, 5: 1.18 };
  function groupScale(st) { const z = ENCOUNTERS[st.encounter].size; return z >= 5 ? GROUP_SCALE[5] : z >= 3 ? GROUP_SCALE[3] : 1; }
