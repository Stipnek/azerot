(function restCore() {
  /* Отдых (план 1.4, владелец 2026-12-26): запас, с которым опыт за врагов двойной. Правила Classic, источники — docs/evidence/tavern-rest-2026-12-26/README.md:
     в таверне и городе 5% опыта уровня за 8 часов, вне игры в другом месте — вчетверо медленнее, запас не больше полутора уровней; удваивается
     только опыт за убийства, задания и открытия запас не тратят; из запаса уходит всё полученное — и сам опыт, и прибавка (98 + 98 → 196).
     Запас — в опыте. rest: { at: мс, до которых посчитано, xp: запас }. need — опыт текущего уровня, 0 — последний уровень, отдых не нужен. */
  const HOUR = 3600000, SHARE = 0.05, HOURS = 8, OUTSIDE = 0.25, MAX = 1.5;
  /* Наше: игра, которую не трогали дольше AWAY, считается закрытой (телефон заблокирован, компьютер спал, вкладка в стороне). */
  const AWAY = 5 * 60000;
  function cap(need) { return need * MAX; }
  function clean(r, now) { return { at: r && Number.isFinite(r.at) && r.at > 0 ? r.at : now, xp: r && Number.isFinite(r.xp) && r.xp > 0 ? r.xp : 0 }; }
  /* Досчитать до now: inn — герой в таверне или городе. Часы переведены назад — время считается заново, запас не меняется. */
  function pass(rest, now, inn, need) {
    const gone = now - rest.at, rate = inn ? 1 : gone > AWAY ? OUTSIDE : 0;
    rest.at = now;
    if (!(need > 0)) rest.xp = 0;
    else if (gone > 0 && rate) rest.xp = Math.max(rest.xp, Math.min(cap(need), rest.xp + need * SHARE * rate * gone / (HOURS * HOUR)));
    return rest;
  }
  /* Сколько опыта сверх обычного ещё даст запас. */
  function left(rest) { return Math.floor(rest.xp / 2); }
  /* Опыт за врагов xp: возвращает прибавку и списывает запас. */
  function spend(rest, xp) {
    const more = Math.min(Math.max(0, Math.round(xp)), left(rest));
    rest.xp -= more * 2; return more;
  }
  return Object.freeze({ SHARE: SHARE, HOURS: HOURS, OUTSIDE: OUTSIDE, MAX: MAX, AWAY: AWAY, cap: cap, clean: clean, pass: pass, left: left, spend: spend });
})()
