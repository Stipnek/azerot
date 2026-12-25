(function recoveryCore(CLASSIC, DATA) {
  /* Здоровье и мана вне боя (владелец 2026-12-25: «хп так же как в классике… ставить еду в слот», «она как бафом на тебя вешается и тикает…
     реальное время»). Числа Classic 1.12: восстановление духом — CLASSIC (spiritHealthPerTick, spiritManaPerTick), порция — вещь (meal: сколько и за
     сколько секунд), еда мага и новичка — src/generated/recovery.json. Наше: едят на ходу, следующую штуку берут сами, когда не хватает хотя бы
     половины порции; остальное добирает дух.
     Боец: { level, hp, maxHp, mana, maxMana, unit (маны игры в единице Classic), hpTick, manaTick, meal: { health, mana } — что ест: { id, left (тиков), per } }.
     Время — тики по 2 секунды, как на сервере Classic. */
  const TICK = CLASSIC.TICK_SECONDS, KINDS = Object.freeze(['health', 'mana']), PART = 0.5;
  function lack(m, kind) { return kind === 'health' ? m.maxHp - m.hp : (m.maxMana - m.mana) / (m.unit || 1); }
  function full(m) { return m.hp >= m.maxHp && m.mana >= m.maxMana; }
  function give(m, kind, n) { if (kind === 'health') m.hp = Math.min(m.maxHp, m.hp + n); else m.mana = Math.min(m.maxMana, m.mana + n * (m.unit || 1)); }
  /* Взять следующую штуку. pantry(m, kind) → { id, amount, secs, level, count } или null; eat(id) — списать. */
  function serve(m, pantry, eat) {
    KINDS.forEach(function (kind) {
      if (m.meal[kind] && lack(m, kind) <= 0) m.meal[kind] = null;
      if (m.meal[kind]) return;
      const f = pantry(m, kind); if (!f || !(f.count > 0) || f.level > m.level || lack(m, kind) < f.amount * PART) return;
      const ticks = Math.round(f.secs / TICK); m.meal[kind] = { id: f.id, left: ticks, per: f.amount / ticks }; eat(f.id);
    });
  }
  /* Прошло seconds секунд: возвращает, сколько из них посчитано (целые тики); бойцы меняются на месте. seconds 0 — только взяться за еду. */
  function pass(who, seconds, pantry, eat) {
    const ticks = Math.max(0, Math.floor(seconds / TICK));
    who.forEach(function (m) { serve(m, pantry, eat); });
    for (let t = 0; t < ticks && !who.every(full); t++) {
      who.forEach(function (m) {
        KINDS.forEach(function (kind) {
          const f = m.meal[kind]; give(m, kind, (kind === 'health' ? m.hpTick : m.manaTick) + (f ? f.per : 0));
          if (f && --f.left <= 0) m.meal[kind] = null;
        });
        serve(m, pantry, eat);
      });
      if (who.every(function (m) { return full(m) || !(lack(m, 'health') > 0 && (m.hpTick > 0 || m.meal.health) || lack(m, 'mana') > 0 && (m.manaTick > 0 || m.meal.mana)); })) break; /* расти больше нечему */
    }
    return ticks * TICK;
  }
  /* Что маг отряда сотворил для бойца уровня level: лучший ранг по уровню мага, который боец может есть; нет — null. */
  function conjured(mageLevel, kind, level) {
    return DATA.conjured[kind].filter(function (r) { return r.from <= mageLevel && r.level <= level; }).pop() || null;
  }
  function starter(race, cls) { return (DATA.start[race] && DATA.start[race][cls] || []).map(function (x) { return x.slice(); }); }
  return Object.freeze({ TICK: TICK, KINDS: KINDS, PART: PART, pass: pass, full: full, conjured: conjured, starter: starter });
})
