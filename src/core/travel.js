(function travelCore() {
  /* Самый быстрый путь (владелец 2026-12-29: «путь всегда самый лучший, не всегда пешком»). Правила общие, чем и куда можно добраться, говорит игра (script-06/280).
     start — { at: место или null }, steps(n) — шаги из n: { at, len, worth, cost, leg } или { end: true, len }, purse — сколько меди можно потратить в пути.
     len — длина в единицах времени; worth — сколько ещё должен сберечь шаг, чтобы его выбрать (камень и деньги не тратятся ради секунды): в len пути не входит.
     Ответ: { len, cost, legs } или null. */
  function fastest(start, steps, purse) {
    const seen = {}, todo = [{ at: start.at, len: 0, worth: 0, cost: 0, legs: [] }];
    while (todo.length) {
      let i = 0; for (let k = 1; k < todo.length; k++) if (todo[k].len + todo[k].worth < todo[i].len + todo[i].worth) i = k;
      const n = todo.splice(i, 1)[0], score = n.len + n.worth;
      if (n.end) return { len: n.len, cost: n.cost, legs: n.legs };
      if (n.at) { /* сюда уже пришли не позже и не дороже */
        const was = seen[n.at] = seen[n.at] || []; if (was.some(function (w) { return w.score <= score && w.cost <= n.cost; })) continue;
        was.push({ score: score, cost: n.cost });
      }
      steps(n).forEach(function (s) {
        const cost = n.cost + (s.cost || 0); if (!Number.isFinite(s.len) || s.cost && cost > purse) return;
        todo.push({ end: s.end, at: s.at, len: n.len + s.len, worth: n.worth + (s.worth || 0), cost: cost, legs: s.leg ? n.legs.concat(s.leg) : n.legs });
      });
    }
    return null;
  }
  return Object.freeze({ fastest: fastest });
})()
