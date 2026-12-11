(function () {
  /* What an enemy is (rule 11, docs/PLAN.md: shared logic lives in one module). The engine (script-05) and, through the Battle API
     (Battle.enemyKind), the interface, tests and sims ask here instead of matching enemy keys or AI names themselves. */

  /* A training-ground target: immortal and passive or scripted (ai dummy, tankdummy, srcdummy). Its health and attack are not scaled. */
  function isTrainingTarget(e) { return !!e && /dummy/.test(e.ai || ''); }

  /* Any dummy: a training-ground target or a tutorial dummy (training: true, a weak enemy of the tutorial fights). Dummies get no
     group-fight budget and a solo quest fighting them needs no kill goals. */
  function isDummy(e) { return !!e && (e.training === true || isTrainingTarget(e)); }

  return Object.freeze({ isDummy: isDummy, isTrainingTarget: isTrainingTarget });
})()
