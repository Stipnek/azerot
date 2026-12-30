(function recoveryCore(CLASSIC, DATA) {
  /* Здоровье и мана вне боя (владелец 2026-12-25: «хп так же как в классике… ставить еду в слот», «она как бафом на тебя вешается и тикает…
     реальное время»). Числа Classic 1.12: восстановление духом — CLASSIC (spiritHealthPerTick, spiritManaPerTick), порция — вещь (meal: сколько и за
     сколько секунд), еда мага и новичка — src/generated/recovery.json. Наше: едят на ходу, следующую штуку берут сами, когда не хватает хотя бы
     половины порции (или least — своё у того, кто дал); остальное добирает дух.
     Боец: { level, hp, maxHp, mana, maxMana, unit (маны игры в единице Classic), hpTick, manaTick, meal: { health, mana } — что ест: { id, left (тиков), per } }.
     Время — тики по 2 секунды, как на сервере Classic. */
  const TICK = CLASSIC.TICK_SECONDS, KINDS = Object.freeze(['health', 'mana']), PART = 0.5;
  function lack(m, kind) { return kind === 'health' ? m.maxHp - m.hp : (m.maxMana - m.mana) / (m.unit || 1); }
  function full(m) { return m.hp >= m.maxHp && m.mana >= m.maxMana; }
  function give(m, kind, n) { if (kind === 'health') m.hp = Math.min(m.maxHp, m.hp + n); else m.mana = Math.min(m.maxMana, m.mana + n * (m.unit || 1)); }
  /* Взять следующую штуку. pantry(m, kind) → { id, amount, secs, level, count } или null; eat(id) — списать. */
  function serve(m, pantry, eat) {
    KINDS.forEach(function (kind) {
      if (lack(m, kind) <= 0) { m.meal[kind] = null; return; } /* полон или маны нет совсем */
      if (m.meal[kind]) return;
      const f = pantry(m, kind); if (!f || !(f.count > 0) || f.level > m.level || lack(m, kind) < (f.least === undefined ? f.amount * PART : f.least)) return;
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
  /* Лечение после боя (владелец 2026-12-28: «чтобы все хилы, если есть мана, выхиливали себя на фул… показывать касты»). Лекарь — боец с mend { sec, cost, amount }:
     время чтения, цена (мана игры) и лечение его ранга Classic. Сначала себя, потом самого раненого; рану, которую дух закроет быстрее чтения, не лечит.
     После траты маны дух 5 секунд молчит (manaTick: manaRest — дух и вещи, manaGear — только вещи), вода идёт.
     clock: { at — до какого мига (мс) посчитано, casts: { ключ: { target, start, until } }, free: { ключ: мс — когда освободился }, spent: { ключ: мс } }.
     still — с какого мига отряд стоит (на ходу не читают), null — идёт. pass(секунд) — еда, вода и дух, возвращает посчитанные секунды. */
  const QUIET = 5000;
  function wound(m, sec) { const n = lack(m, 'health'); return n > 0 && n > m.hpTick * Math.ceil(sec / TICK) ? n : 0; }
  function able(m) { return !!m.mend && m.mana >= m.mend.cost; }
  function mendTarget(who, by, clock) {
    const need = function (m) {
      const coming = who.reduce(function (a, x) { const c = clock.casts[x.key]; return c && c.target === m.key ? a + x.mend.amount : a; }, 0);
      return Math.max(0, wound(m, by.mend.sec) - coming);
    };
    if (need(by) > 0) return by;
    return who.filter(function (m) { return !m.away && need(m) > 0; }).sort(function (a, b) { return a.hp / a.maxHp - b.hp / b.maxHp; })[0] || null;
  }
  /* Может ли кто-то лечить прямо сейчас: пока может, еду не тратят. */
  function mending(who, clock) { return who.some(function (m) { return m.mend && (clock.casts[m.key] || able(m) && mendTarget(who, m, clock)); }); }
  function mend(who, clock, now, still, pass) {
    const step = function (secs) {
      who.forEach(function (m) { if (m.mend) m.manaTick = clock.at < (clock.spent[m.key] || 0) + QUIET ? m.manaGear : m.manaRest; });
      clock.at += pass(secs) * 1000;
    };
    if (still === null) clock.casts = {};
    Object.keys(clock.casts).forEach(function (k) { if (!who.some(function (m) { return m.key === k && m.mend; })) delete clock.casts[k]; }); /* лекарь ушёл из отряда посреди чтения */
    for (let left = 2000; left > 0 && still !== null && who.some(function (m) { return m.mend; }) && who.some(function (m) { return !m.away && lack(m, 'health') > 0; }); left--) {
      who.forEach(function (m) {
        const start = Math.max(clock.at, still, clock.free[m.key] || 0); if (clock.casts[m.key] || start > now || !able(m)) return;
        const t = mendTarget(who, m, clock); if (t) clock.casts[m.key] = { target: t.key, start: start, until: start + m.mend.sec * 1000 };
      });
      const by = who.filter(function (m) { return clock.casts[m.key]; }).sort(function (a, b) { return clock.casts[a.key].until - clock.casts[b.key].until; })[0], c = by && clock.casts[by.key];
      if (c && c.until <= Math.min(now, clock.at + TICK * 1000)) {
        const t = who.find(function (m) { return m.key === c.target; });
        by.mana = Math.max(0, by.mana - by.mend.cost); if (t) t.hp = Math.min(t.maxHp, t.hp + by.mend.amount);
        clock.free[by.key] = clock.spent[by.key] = c.until; delete clock.casts[by.key]; continue;
      }
      if (clock.at + TICK * 1000 > now) break;
      step(TICK);
    }
    step(Math.max(0, now - clock.at) / 1000);
    if (!who.some(function (m) { return !m.away && lack(m, 'health') > 0; })) clock.casts = {}; /* раны закрылись раньше чтения: лечить больше некого */
  }
  /* Что маг отряда сотворил для бойца уровня level: лучший ранг по уровню мага, который боец может есть; нет — null. */
  function conjured(mageLevel, kind, level) {
    return DATA.conjured[kind].filter(function (r) { return r.from <= mageLevel && r.level <= level; }).pop() || null;
  }
  function starter(race, cls) { return (DATA.start[race] && DATA.start[race][cls] || []).map(function (x) { return x.slice(); }); }
  return Object.freeze({ TICK: TICK, KINDS: KINDS, PART: PART, lack: lack, pass: pass, full: full, mend: mend, mending: mending, conjured: conjured, starter: starter });
})
