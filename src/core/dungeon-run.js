(function dungeonRunCore() {
  /* Гибель отряда в подземелье, как в Classic (владелец 2026-12-26: «да, как в классик»): поход не кончается. Убитые враги мертвы (возрождение 12 часов,
     creature.spawntimesecs), раненые снова здоровы, долгие перезарядки идут дальше; отряд встаёт у входа и идёт в ту же комнату.
     Запись похода hero.dungeon: { dk, rooms — комнаты с необязательными, idx — где погибли, left: { комната: [кто в ней остался] }, found, used — сколько раз отдыхали,
     xp, kills, loot: [[комната, id, штук]], cd: { боец: [что потрачено за заход] }, inside — подняты камнем души на месте боя, а не у входа (там не чинят, 187) }. Здоровье и мана — в hero.vitals, как у всех вне боя. */
  const ONCE = ['lastStandUsed', 'soulstoneUsed', 'massRaiseUsed', 'felDomUsed', 'iceBlockUsed', 'evocUsed']; /* раз за заход (180) */
  /* Кто остался: свои враги комнаты; из них никого — те, кто вышел в бою (Снид из Крошшера). Тотемы и питомцы врагов без хозяина не живут. */
  function left(st) {
    const up = (st.enemies || []).filter(function (e) { return e.hp > 0 && !e.totem; }), own = up.filter(function (e) { return e.first; }), free = up.filter(function (e) { return !e.summoner; });
    return (own.length ? own : free.length ? free : up).map(function (e) { return e.key; });
  }
  /* Кто из врагов комнаты уже убит: all без left. */
  function fallen(all, still) {
    const rest = still.slice(); return all.filter(function (k) { const i = rest.indexOf(k); if (i === -1) return true; rest.splice(i, 1); return false; });
  }
  function keep(run) {
    const cd = {}, spot = run.inside ? { inside: 1 } : {};
    run.party.forEach(function (p, i) { const c = run.carry && run.carry[i], used = c ? ONCE.filter(function (k) { return c[k]; }).concat(c.longUsed || []) : []; if (used.length) cd[p.key] = used; });
    return Object.assign(spot, { dk: run.dk, rooms: run.rooms.slice(), idx: run.idx, left: Object.assign({}, run.left), found: run.found.slice(), used: run.usedRest, xp: run.xp, kills: run.kills,
      loot: run.loot.map(function (l) { return [l.room, l.itemId, l.count]; }), cd: cd });
  }
  /* Обязательные комнаты похода: все или без пропущенных прыжком (jump, 180). */
  function whole(D, rooms) {
    const has = rooms.join(), skips = D.jump ? D.jump.skips : [];
    return has === D.rooms.join() || skips.length > 0 && has === D.rooms.filter(function (k) { return skips.indexOf(k) === -1; }).join();
  }
  function count(v, most) { return Number.isInteger(v) && v >= 0 && v <= most; }
  /* Порченая запись или другой набор комнат после обновления — похода нет: герой встаёт у входа и начинает заново. */
  function clean(r, dungeons, enemies, skills) {
    const own = Object.prototype.hasOwnProperty, D = r && typeof r === 'object' && typeof r.dk === 'string' && own.call(dungeons, r.dk) ? dungeons[r.dk] : null, more = D && D.optional || [];
    if (!D || !Array.isArray(r.rooms) || !whole(D, r.rooms.filter(function (k) { return more.indexOf(k) === -1; })) || more.some(function (k) { return r.rooms.indexOf(k) !== r.rooms.lastIndexOf(k); })) return null;
    if (!count(r.idx, r.rooms.length - 1) || !count(r.used, 1e6) || !count(r.xp, 1e9)) return null;
    const cd = {}, still = {};
    r.rooms.slice(r.idx).forEach(function (room) {
      const l = r.left && typeof r.left === 'object' && own.call(r.left, room) && Array.isArray(r.left[room]) ? r.left[room].filter(function (k) { return typeof k === 'string' && own.call(enemies, k); }).slice(0, 5) : [];
      if (l.length) still[room] = l;
    });
    Object.keys(r.cd && typeof r.cd === 'object' ? r.cd : {}).forEach(function (k) { if (Array.isArray(r.cd[k])) cd[k] = r.cd[k].filter(function (s) { return ONCE.indexOf(s) !== -1 || own.call(skills, s); }); });
    return Object.assign(r.inside === 1 ? { inside: 1 } : {}, { dk: r.dk, rooms: r.rooms.slice(), idx: r.idx, left: still, found: Array.isArray(r.found) ? r.found.filter(function (k) { return more.indexOf(k) !== -1; }) : [], used: r.used, xp: r.xp, kills: r.idx,
      loot: (Array.isArray(r.loot) ? r.loot : []).filter(function (l) { return Array.isArray(l) && r.rooms.indexOf(l[0]) !== -1 && count(l[1], 1e12) && count(l[2], 1e6); }).map(function (l) { return l.slice(0, 3); }), cd: cd });
  }
  /* Новый поход run того же подземелья продолжает записанный. */
  function resume(run, r, vitals) {
    run.usedRest = r.used; run.inside = !!r.inside;
    run.rooms = r.rooms.slice(); run.idx = r.idx; run.left = Object.assign({}, r.left); run.found = r.found.slice(); run.xp = r.xp; run.kills = r.kills;
    run.loot = r.loot.map(function (l) { return { room: l[0], itemId: l[1], count: l[2] }; });
    run.carry = run.party.map(function (p) {
      const used = r.cd[p.key] || [], c = Object.assign({}, vitals(p.key), { sacrificed: false, longUsed: used.filter(function (k) { return ONCE.indexOf(k) === -1; }) });
      ONCE.forEach(function (k) { c[k] = used.indexOf(k) !== -1; }); return c;
    });
    run.state = 'between'; return run;
  }
  return Object.freeze({ left: left, fallen: fallen, keep: keep, clean: clean, resume: resume });
})()
