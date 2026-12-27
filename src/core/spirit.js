(function spiritCore(DATA) {
  /* Смерть вне подземелья, как в Classic (владелец 2026-12-26: «Да как в классике»): дух бежит от кладбища к телу. DATA — src/generated/graveyards.json
     (scripts/build_graveyards.py): кладбища зон и мест, скорость духа. Какое кладбище — ObjectMgr::GetClosestGraveYard: сначала кладбища области тела,
     потом зоны, из них ближайшее. hero.spirit: { z, x, y — где лежит тело, at — место, если герой погиб в нём, иначе null }. */
  const RATIO = 1.5; /* карта зоны 3:2 — процент по ширине длиннее процента по высоте */
  function far(a, b) { return Math.hypot((a.x - b.x) * RATIO, a.y - b.y); }
  function percent(v) { return Number.isFinite(v) && v >= 0 && v <= 100; }
  /* Порченая запись отбрасывается: герой остаётся жив там, где стоит. */
  function clean(s, zones) { return s && typeof s === 'object' && zones.indexOf(s.z) !== -1 && percent(s.x) && percent(s.y) ? { z: s.z, x: s.x, y: s.y, at: typeof s.at === 'string' ? s.at : null } : null; }
  /* Кладбище { z, x, y } для тела p в зоне z рядом с местом place; null — данных нет. */
  function yard(z, place, p) {
    const own = Object.prototype.hasOwnProperty, ids = own.call(DATA.places, place) ? DATA.places[place] : own.call(DATA.zones, z) ? DATA.zones[z] : [];
    return ids.map(function (id) { return DATA.yards[id]; }).sort(function (a, b) { return far(a, p) - far(b, p); })[0] || null;
  }
  function speed(race) { return 1 + (DATA.speed[race] || DATA.speed.all) / 100; }
  /* Ближайшая к p точка ломаной: seg — отрезок, t — доля на нём. */
  function nearest(road, p) {
    let best = { x: road[0].x, y: road[0].y, seg: 0, t: 0 }, d = far(road[0], p);
    for (let i = 1; i < road.length; i++) {
      const a = road[i - 1], b = road[i], dx = (b.x - a.x) * RATIO, dy = b.y - a.y, len = dx * dx + dy * dy;
      const t = len ? Math.max(0, Math.min(1, ((p.x - a.x) * RATIO * dx + (p.y - a.y) * dy) / len)) : 0, q = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, seg: i - 1, t: t };
      if (far(q, p) < d) { d = far(q, p); best = q; }
    }
    return best;
  }
  /* Путь духа: напрямик на дорогу, по ней, напрямик к цели. Лишнего крюка до места у конца дороги нет. */
  function way(road, from, to) {
    let a = nearest(road, from), b = nearest(road, to); const line = road.slice(), back = b.seg < a.seg || b.seg === a.seg && b.t < a.t;
    if (back) { const c = a; a = b; b = c; }
    const mid = [a].concat(line.slice(a.seg + 1, b.seg + 1), b); if (back) mid.reverse();
    return [from].concat(mid, to).map(function (p) { return { x: p.x, y: p.y }; }).filter(function (p, i, all) { return !i || far(p, all[i - 1]) > 1e-6; });
  }
  return Object.freeze({ clean: clean, yard: yard, speed: speed, way: way, nearest: nearest });
})
