(function summonCore() {
  /* Кого призовёт таверна (владелец 2026-12-27: «такие правки нужны»). Расчёт — docs/evidence/summons-2026-12-27/README.md.
     Легенда выпадает не позже призыва SURE после прошлой; пока собраны не все легенды, легенда всегда новая; герой на пределе (легендарный, 5 звёзд)
     больше не выпадает, шансы делятся между остальными. Собрано всё — выпадает кто угодно, за него вернут камни (script-06/190).
     Линия — { cls, sp, br, p }: класс, специализация, редкость выпадения и доля внутри редкости. owned(линия) → запись героя { r, k } или null.
     since — платных призывов подряд без легенды, поле таверны героя. */
  const SURE = 50, LEGEND = 4, STARS = 5;
  function lines(classes, legends) {
    const keys = Object.keys(classes), out = [];
    keys.forEach(function (cls) {
      const specs = Object.keys(classes[cls].specs);
      specs.forEach(function (sp) { for (let br = 0; br < LEGEND; br++) out.push({ cls: cls, sp: sp, br: br, p: 1 / keys.length / specs.length }); });
    });
    legends.forEach(function (l) { out.push({ cls: l.cls, sp: l.sp, br: LEGEND, p: 1 / legends.length }); });
    return out;
  }
  function full(g) { return !!g && g.r >= LEGEND && g.k >= STARS; }
  function draw(list, weight, random) {
    let x = random() * list.reduce(function (s, e) { return s + weight(e); }, 0);
    for (const e of list) { x -= weight(e); if (x < 0) return e; }
    return list[list.length - 1];
  }
  function open(all, owned) { return all.filter(function (l) { return !full(owned(l)); }); }
  function roll(weights, all, owned, since, random) {
    const some = open(all, owned), from = some.length ? some : all;
    const rars = weights.map(function (w, r) { return { r: r, w: w }; }).filter(function (e) { return e.w > 0 && from.some(function (l) { return l.br === e.r; }); });
    const sure = since + 1 >= SURE && rars.some(function (e) { return e.r === LEGEND; });
    const r = sure ? LEGEND : draw(rars, function (e) { return e.w; }, random).r;
    let list = from.filter(function (l) { return l.br === r; });
    if (r === LEGEND) { const fresh = list.filter(function (l) { return !owned(l); }); if (fresh.length) list = fresh; }
    return draw(list, function (l) { return l.p; }, random);
  }
  /* Через сколько призывов легенда выпадет наверняка; 0 — все легенды на пределе. */
  function left(all, owned, since) { return open(all, owned).some(function (l) { return l.br === LEGEND; }) ? SURE - since : 0; }
  function clean(since) { return Number.isSafeInteger(since) && since > 0 ? Math.min(since, SURE - 1) : 0; }
  return Object.freeze({ SURE: SURE, lines: lines, full: full, roll: roll, left: left, clean: clean });
})()
