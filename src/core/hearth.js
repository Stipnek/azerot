(function hearthCore() {
  /* Камень возвращения (предмет Classic 6948, владелец 2026-12-26). Числа Classic: чтение 10 секунд, перезарядка час, время идёт и вне игры;
     источники — docs/evidence/hearthstone-2026-12-26/README.md. hearth: { home: место или null (дом ещё не назначен), used: мс последнего переноса }. */
  const CAST = 10000, COOLDOWN = 3600000;
  function clean(h) { return { home: h && typeof h.home === 'string' ? h.home : null, used: h && Number.isFinite(h.used) && h.used > 0 ? h.used : 0 }; }
  /* Сколько мс до готовности. Часы переведены назад (перенос «в будущем») — час считается заново от нынешнего времени, дольше часа камень не ждёт. */
  function left(h, now) {
    if (h.used > now) h.used = now;
    return h.used ? Math.max(0, h.used + COOLDOWN - now) : 0;
  }
  /* Потратить камень: false — ещё не готов. */
  function use(h, now) { if (left(h, now) > 0) return false; h.used = now; return true; }
  return Object.freeze({ CAST: CAST, COOLDOWN: COOLDOWN, clean: clean, left: left, use: use });
})()
