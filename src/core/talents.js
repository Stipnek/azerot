/* Ядро правил талантов (архитектура, этап 3, шаг 4; правила — шаг 3б, владелец 2026-12-03): очки с 10 уровня, ряды по 5 очков,
   проверка раскладки, сборка правил дерева. Без DOM, сохранений и боя; входы явные: SKILLS (умения, которые даёт талант),
   LEVEL_MAX (проверка линии спутника до 60), XPC (XPC.cap — длина линии). Встраивается в script-05 (240-spec-talents) по метке
   «CORE_TALENTS» (scripts/core_sources.py); тесты подключают файл напрямую (scripts/test_core_talents.cjs). */
(function talentsCore(SKILLS, LEVEL_MAX, XPC) {
  const TALENT_CFG = Object.freeze({ specLevel: 10, pointsOffset: 9, perTier: 5, classicPerTier: 5 });
  function talentPoints(level) { const l = Math.floor(Number(level) || 0); return l < TALENT_CFG.specLevel ? 0 : Math.max(0, l - TALENT_CFG.pointsOffset); }
  function talentTierLevel(tier) { return Math.max(TALENT_CFG.specLevel, TALENT_CFG.perTier * (tier - 1) + 1 + TALENT_CFG.pointsOffset); }
  function talentValidate(tree, raw, level) {
    const budget = talentPoints(level);
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { ok: false, errors: ['Некорректный формат талантов'], spent: 0, budget: budget };
    const node = {}; tree.forEach(function (n) { node[n.id] = n; });
    const errors = [], perTier = [0, 0, 0, 0, 0, 0, 0, 0];
    let total = 0;
    Object.keys(raw).forEach(function (id) {
      const r = raw[id], n = node[id];
      if (!n) { errors.push('Неизвестный узел: ' + id); return; }
      if (!Number.isInteger(r) || r < 0 || r > n.max) { errors.push(n.ru + ': недопустимый ранг ' + r); return; }
      if (r > 0 && n.unavailable) errors.push(n.ru + ': пока недоступно');
      total += r; perTier[n.tier] += r;
    });
    if (total > budget) errors.push('Вложено ' + total + ' при бюджете ' + budget);
    for (let t = 2; t <= 7; t++) {
      if (!perTier[t]) continue;
      let below = 0; for (let k = 1; k < t; k++) below += perTier[k];
      const need = TALENT_CFG.perTier * (t - 1);
      if (below < need) errors.push('Ряд ' + t + ' требует ' + need + ' очков в нижних рядах, есть ' + below);
    }
    tree.forEach(function (n) { if (n.req && (raw[n.id] || 0) > 0 && (raw[n.req] || 0) < node[n.req].max) errors.push(n.ru + ' требует полного узла «' + node[n.req].ru + '»'); });
    return { ok: errors.length === 0, errors: errors, spent: total, budget: budget };
  }
  function makeTalentRules(def) {
    const TREE = Object.freeze(def.tree.map(function (n) { return Object.freeze(Object.assign({}, n)); }));
    const NODE = {}; TREE.forEach(function (n) { NODE[n.id] = n; });
    TREE.forEach(function (n) { if (n.active && !SKILLS[n.active]) throw new Error('Talent grants unknown skill: ' + n.active); if (n.req && !NODE[n.req]) throw new Error('Unknown talent prerequisite: ' + n.req); });
    const CONFIG = Object.freeze({ perTier: TALENT_CFG.perTier, specLevel: TALENT_CFG.specLevel, unavailable: Object.freeze(TREE.filter(function (n) { return n.unavailable; }).map(function (n) { return n.id; })) });
    function validate(raw, level) { return talentValidate(TREE, raw, level); }
    function change(raw, id, delta, level) {
      const base = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
      if (!NODE[id] || NODE[id].unavailable || [1, -1].indexOf(delta) === -1) return { ok: false, alloc: Object.assign({}, base), errors: ['Узел недоступен'] };
      const next = Object.assign({}, base); next[id] = (next[id] || 0) + delta; if (!next[id]) delete next[id];
      const v = validate(next, level);
      return { ok: v.ok, alloc: v.ok ? next : Object.assign({}, base), errors: v.errors };
    }
    function line(level) { const a = {}; def.line.slice(0, talentPoints(level)).forEach(function (id) { a[id] = (a[id] || 0) + 1; }); return a; }
    function rank(a, id) { const n = NODE[id], r = a && a[id]; return n && Number.isInteger(r) && r >= 1 && r <= n.max ? r : 0; }
    function actives(a) { return TREE.filter(function (n) { return n.active && rank(a, n.id) > 0; }).map(function (n) { return n.active; }); }
    function slots(level, a) {
      return TREE.filter(function (n) { return n.active; }).map(function (n) {
        return Object.freeze({ id: n.active, talent: n.id, name: SKILLS[n.active].name, icon: SKILLS[n.active].icon, description: SKILLS[n.active].text, unlockLevel: talentTierLevel(n.tier), source: 'talent', available: level >= TALENT_CFG.specLevel && rank(a, n.id) > 0 });
      });
    }
    function effect(id) { const n = NODE[id]; return n && !n.unavailable ? n.text : null; }
    for (let l = 1; l <= LEVEL_MAX; l++) { const v = validate(line(l), l); if (!v.ok) throw new Error('Invalid talent line ' + def.key + ' at ' + l + ': ' + v.errors.join('; ')); }
    /* Линии спутников написаны до 30 уровня; с потолком 60 (владелец 2026-12-10) выше 30 спутник просто не тратит новые очки. */
    if (def.line.length < talentPoints(Math.min(XPC.cap, 30))) throw new Error('Talent line too short: ' + def.key);
    return Object.freeze({ key: def.key, TREE: TREE, CONFIG: CONFIG, LINE: Object.freeze(def.line.slice()), points: talentPoints, tierLevel: talentTierLevel, validate: validate, change: change, line: line, rank: rank, actives: actives, slots: slots, effect: effect, apply: def.apply });
  }
  return Object.freeze({ TALENT_CFG: TALENT_CFG, talentPoints: talentPoints, talentTierLevel: talentTierLevel, talentValidate: talentValidate, makeTalentRules: makeTalentRules });
})
