(function durabilityCore(DATA) {
  /* Прочность вещей и ремонт, как в Classic (владелец 2026-12-27: «делаем прочность», 2026-12-30: «ремонт делай тоже»). DATA — src/generated/durability.json
     (scripts/build_durability.py): { id: [прочность, цена одной единицы в медных] }, 0 — вещь не изнашивается (плащ, кольца, амулет, предмет в руке).
     Гибель от врагов снимает с надетого десятую часть полной прочности, не меньше единицы (VMaNGOS Unit::Kill → Player::DurabilityLossAll(0.10f, false));
     на нуле вещь не действует, пока не починят. lost — сколько единиц потеряно. */
  const DEATH = 0.1, own = Object.prototype.hasOwnProperty;
  function entry(item) { const id = item && (item.baseId || item.id); return own.call(DATA, id) && DATA[id] || null; }
  function max(item) { const e = entry(item); return e ? e[0] : 0; }
  /* Потеряно после deaths гибелей. */
  function fall(item, lost, deaths) { const m = max(item); return m ? Math.min(m, lost + deaths * Math.max(1, Math.floor(m * DEATH + 1e-9))) : 0; }
  function broken(item, lost) { const m = max(item); return m > 0 && lost >= m; }
  /* Цена починки одной вещи: Player::DurabilityRepair, округление и «не меньше медяка» оттуда же. */
  function price(item, lost) { const e = entry(item); return e && lost > 0 ? Math.max(1, Math.floor(Math.min(lost, e[0]) * e[1] + 0.5)) : 0; }
  return Object.freeze({ DEATH: DEATH, max: max, fall: fall, broken: broken, price: price });
})
