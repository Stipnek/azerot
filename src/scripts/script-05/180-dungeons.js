  /* Всё, чем одно подземелье отличается от другого, — здесь, код общий. at — место входа (PLACES);
     into — «куда» для фразы об отряде; detours — кнопка и имя необязательной комнаты перед последним боссом;
     jump — короткий путь: после комнаты after можно пропустить skips. */
  const DUNGEONS = {
    deadmines: { name: 'Мёртвые копи', place: 'Западный край', type: 'dungeon', size: 5, level: 19, minLevel: 10, elite: true, xpNote: true,
      rooms: ['dm_mine', 'dm_rhahk', 'dm_sneed', 'dm_mast', 'dm_gilnid', 'dm_tunnel', 'dm_deck', 'dm_smite', 'dm_green', 'vancleef'], optional: ['dm_johnson', 'dm_cookie'], rare: { dm_johnson: 20 }, /* Джонсон стоит в 20% походов (pool_creature VMaNGOS) */
      at: 'deadm', into: 'В Мёртвые копи',
      detours: { dm_johnson: { button: 'Напасть на Джонсона перед ван Клифом', name: 'Шахтер Джонсон' }, dm_cookie: { button: 'Зайти к Пирожку перед ван Клифом', name: 'Пирожок' } },
      text: 'Десять комнат, шесть боссов, ХП и мана переносятся, между боями отряд отдыхает со своей едой и водой' },
    /* rare — шанс необязательной комнаты в процентах за поход: Бругал стоит в Classic с шансом 20% (pool_creature VMaNGOS). minLevel — вход Classic (areatrigger_teleport). */
    stockade: { name: 'Тюрьма Штормграда', place: 'Штормград', type: 'dungeon', size: 5, level: 25, minLevel: 15, elite: true, xpNote: true, at: 'ew_stockade', /* дверь Тюрьмы на карте Элвинна — areatrigger_teleport 503 VMaNGOS (19,9; 35,6), ниже — чтобы не лечь на значок полигона */
      rooms: ['stock_hall', 'stock_targorr', 'stock_north', 'stock_ward', 'stock_south', 'stock_kam', 'stock_passage', 'stock_hamhock', 'stock_cells', 'stock_thredd'], optional: ['stock_bruegal'], rare: { stock_bruegal: 20 },
      into: 'В Тюрьму Штормграда',
      detours: { stock_bruegal: { button: 'Напасть на Бругала перед Треддом', name: 'Бругал Железный Кулак' } },
      text: 'Десять комнат, пять боссов, ХП и мана переносятся, между боями отряд отдыхает со своей едой и водой' },
    /* Вход с 15 — areatrigger_teleport 324; уровень — по замеру (docs/evidence/gnomeregan-2026-12-31/README.md). Посол стоит в 30% походов (pool_creature VMaNGOS). */
    gnomeregan: { name: 'Гномреган', place: 'Дун Морог', type: 'dungeon', size: 5, level: 29, minLevel: 15, elite: true, xpNote: true, at: 'dun_gnomeregan',
      rooms: ['gn_caverns', 'gn_dormitory', 'gn_grubbis', 'gn_gears', 'gn_fallout', 'gn_quarters', 'gn_electro', 'gn_workshops', 'gn_pummeler', 'gn_labs', 'gn_court', 'gn_thermaplugg'], optional: ['gn_ambassador'], rare: { gn_ambassador: 30 },
      into: 'В Гномреган',
      /* Прыжок на шестерёнку в колодце за Пещерами, как прыгали игроки Classic (владелец 2026-12-31): две комнаты позади, их добычи нет, поход считается полным. */
      jump: { after: 'gn_caverns', skips: ['gn_dormitory', 'gn_grubbis'], button: 'Прыгнуть на шестерёнку', hint: 'Внизу колодца лежит шестерёнка. По-нормальному тут никто не ходит.', done: 'Отряд спрыгнул: Спальни и Грязнюк остались наверху.' },
      detours: { gn_ambassador: { button: 'Напасть на Посла перед Термоштепселем', name: 'Посол из клана Черного Железа' } },
      text: 'Двенадцать комнат, пять боссов, ХП и мана переносятся, между боями отряд отдыхает со своей едой и водой' },
    /* Монастырь Алого ордена (docs/evidence/monastery-2027-01-02/README.md): на карте один вход, за ним выбор крыла (wing, DUNGEON_WINGS). Вход с 20 — areatrigger_teleport 45, 614.
       Редкие Кладбища — 7 точек по 2% (pool_creature VMaNGOS 18901 и дальше). */
    monastery_graveyard: { name: 'Монастырь: Кладбище', place: 'Тирисфальские леса', type: 'dungeon', size: 5, level: 34, minLevel: 20, elite: true, xpNote: true, at: 'tg_monastery', wing: 'monastery',
      rooms: ['smg_chamber', 'smg_vishas', 'smg_yard', 'smg_alley', 'smg_crypt', 'smg_thalnos'], optional: ['smg_ironspine', 'smg_azshir', 'smg_fallen'], rare: { smg_ironspine: 14, smg_azshir: 14, smg_fallen: 14 },
      into: 'На кладбище Монастыря',
      detours: { smg_ironspine: { button: 'Напасть на Железноспина перед Талносом', name: 'Железноспин' }, smg_azshir: { button: 'Напасть на Азшира перед Талносом', name: 'Азшир Неспящий' }, smg_fallen: { button: 'Напасть на Павшего воителя перед Талносом', name: 'Павший воитель' } },
      text: 'Шесть комнат, два босса, ХП и мана переносятся, между боями отряд отдыхает со своей едой и водой' },
    monastery_library: { name: 'Монастырь: Библиотека', place: 'Тирисфальские леса', type: 'dungeon', size: 5, level: 37, minLevel: 20, elite: true, xpNote: true, at: 'tg_monastery', wing: 'monastery',
      rooms: ['sml_gate', 'sml_kennel', 'sml_loksey', 'sml_gallery', 'sml_reading', 'sml_stacks', 'sml_doan'],
      into: 'В библиотеку Монастыря',
      text: 'Семь комнат, два босса, ХП и мана переносятся, между боями отряд отдыхает со своей едой и водой' },
    monastery_armory: { name: 'Монастырь: Оружейная', place: 'Тирисфальские леса', type: 'dungeon', size: 5, level: 40, minLevel: 20, elite: true, xpNote: true, at: 'tg_monastery', wing: 'monastery',
      rooms: ['sma_barracks', 'sma_parade', 'sma_hall', 'sma_cannon', 'sma_racks', 'sma_steps', 'sma_herod'],
      into: 'В Оружейную Монастыря',
      text: 'Семь комнат, один босс, ХП и мана переносятся, между боями отряд отдыхает со своей едой и водой' },
    monastery_cathedral: { name: 'Монастырь: Собор', place: 'Тирисфальские леса', type: 'dungeon', size: 5, level: 42, minLevel: 20, elite: true, xpNote: true, at: 'tg_monastery', wing: 'monastery',
      rooms: ['smc_court', 'smc_fountain', 'smc_porch', 'smc_leftnave', 'smc_rightnave', 'smc_sacristy', 'smc_mograine'], optional: ['smc_fairbanks'],
      into: 'В Собор Монастыря',
      detours: { smc_fairbanks: { button: 'Повернуть факел и войти в тайную комнату', name: 'Верховный инквизитор Фэйрбанкс' } },
      text: 'Семь комнат, два босса вместе, тайная комната, ХП и мана переносятся, между боями отряд отдыхает со своей едой и водой' },
  };
  /* Подземелье из крыльев с одним входом на карте (владелец 2027-01-02: «как бы 1 вход, но получаешь 4 картинки»): карточки выбора в порядке уровней Classic.
     dk — поход крыла; без него крыло ещё закрыто. Картинки — src/assets/wings. */
  const DUNGEON_WINGS = {
    monastery: { name: 'Монастырь Алого ордена', at: 'tg_monastery', wings: [
      { art: 'graveyard', name: 'Кладбище', levels: '30–34', text: 'Вишас · Талнос · редкие духи', dk: 'monastery_graveyard' },
      { art: 'library', name: 'Библиотека', levels: '33–37', text: 'Локси · Доан', dk: 'monastery_library' },
      { art: 'armory', name: 'Оружейная', levels: '35–40', text: 'Герод', dk: 'monastery_armory' },
      { art: 'cathedral', name: 'Собор', levels: '36–42', text: 'Фэйрбанкс · Могрейн · Вайтмейн', dk: 'monastery_cathedral' }] },
  };
  /* LOOT-03 (владелец 2026-12-22): добыча боссов — таблицы Classic 1.12 (VMaNGOS), scripts/build_dungeon_loot.py: комната → боссы → деньги и таблица. */
  const DUNGEON_LOOT = __AZEROT_DATA_DUNGEON_LOOT__;
  /* LOOT-05 (владелец 2026-12-11, 2026-12-23): добыча обычных врагов — таблицы Classic 1.12, scripts/build_world_loot.py. */
  const WORLD_LOOT = withRares(__AZEROT_DATA_WORLD_LOOT__, RARE_DATA.loot);
  /* Бросок таблицы по правилам сервера (LootTemplate::Process, LootMgr.cpp): у каждой строки и ссылки свой бросок, из группы — не больше одной вещи.
     Ссылка — сама таблица (подземелья) или имя общей (WORLD_LOOT.shared); вещь 0 — строка группы, которой в игре нет: бросок пропал.
     Возвращает [[id вещи, количество]]. */
  function rollLootTable(table, rnd) {
    const out = [], add = function (row) { out.push([row[0], row[2] + Math.floor(rnd() * (row[3] - row[2] + 1))]); };
    (table.rows || []).forEach(function (row) { if (rnd() * 100 < row[1]) add(row); });
    (table.refs || []).forEach(function (ref) { if (rnd() * 100 < ref[0]) for (let n = 0; n < ref[1]; n++) out.push.apply(out, rollLootTable(typeof ref[2] === 'string' ? WORLD_LOOT.shared[ref[2]] : ref[2], rnd)); });
    (table.groups || []).forEach(function (group) {
      let roll = rnd() * 100;
      const row = group.find(function (r) { roll -= r[1]; return roll < 0; });
      if (row && row[0]) add(row);
    });
    return out;
  }
  /* Добыча обычного врага: [[id вещи, количество, свойство или 0]]. Случайное свойство бросается, когда вещь падает (GetItemEnchantMod). */
  function rollSuffix(id, rnd) {
    const list = WORLD_LOOT.lists[WORLD_LOOT.random[id]];
    if (!list) return 0;
    let roll = rnd() * list.reduce(function (a, r) { return a + r[1]; }, 0);
    return (list.find(function (r) { roll -= r[1]; return roll < 0; }) || list[list.length - 1])[0];
  }
  function rollEnemyLoot(key, rnd) {
    const table = Object.prototype.hasOwnProperty.call(WORLD_LOOT.creatures, key) ? WORLD_LOOT.creatures[key] : null;
    return table ? rollLootTable(table, rnd).map(function (l) { return [l[0], l[1], rollSuffix(l[0], rnd)]; }) : [];
  }
  function rollEnemyCoins(key, rnd) { /* монеты врага Classic: от и до; у зверей их нет */
    const c = Object.prototype.hasOwnProperty.call(WORLD_LOOT.coins, key) ? WORLD_LOOT.coins[key] : null;
    return c ? c[0] + Math.floor(rnd() * (c[1] - c[0] + 1)) : 0;
  }
  /* Добыча комнаты: вещи (как у обычного врага, со случайным свойством) и деньги каждого босса отдельно (Крошилка и Снид — два существа). */
  function rollRoomLoot(key, rnd) {
    const out = { items: [], money: 0 };
    (DUNGEON_LOOT[key] || []).forEach(function (boss) {
      out.items.push.apply(out.items, rollLootTable(boss.loot, rnd).map(function (l) { return [l[0], l[1], rollSuffix(l[0], rnd)]; }));
      out.money += boss.gold[0] + Math.floor(rnd() * (boss.gold[1] - boss.gold[0] + 1));
    });
    return out;
  }

  function dungeonXp(level, key) { return DUNGEONS[key].rooms.reduce(function (a, r) { return a + xpFor(level, ENCOUNTERS[r]); }, 0); }
  /* Помощь отряду между комнатами и после боя в мире (владелец 2026-12-08, 2026-12-23): жрец и паладин воскрешают павших за ману — ранг Classic по уровню
     (redemption, resurrection в classic-spells.json); первыми поднимают тех, кто сам воскрешает (жреца раньше паладина), воскрешает тот, чей ранг даёт больше
     здоровья. Кого не воскресили, тот добегает сам, как дух от кладбища: половина здоровья и маны (RETURN); поднятый — с половиной и числами ранга сверх неё
     (встают все, но с жрецом или паладином лучше). Живых это не лечит и маны не даёт: лечение и еда — ниже. carry меняется на месте; возвращает, кто что сделал. */
  const AID_HEALERS = Object.freeze(['priest', 'druid', 'paladin']);
  const RECOVERY_WORLD = __AZEROT_CORE_RECOVERY__(CLASSIC, __AZEROT_DATA_RECOVERY__); /* src/core/recovery.js: здоровье и мана вне боя */
  const RETURN = Object.freeze({ hp: 0.5, mana: 0.5 });
  const RESURRECT = Object.freeze({ priest: 'resurrection', paladin: 'redemption' });
  /* Лечение бойца вне боя (186): главное прямое лечение класса, ранг, цена и время — Classic, с силой лечения вещей и талантами. Крит не считается. */
  function mendSpell(h) {
    const a = AID_HEALERS.indexOf(h.cls) !== -1 && CLASSIC_SPELL_ANCHORS[h.cls]; if (!a || !h.spellBook) return null;
    const T = h.wt || {}, s = a.heal.map(function (x) { return x[0]; }).filter(function (k) { const r = classicRankOf(h, k); return r && r.level <= h.level; }).pop(); if (!s) return null;
    const mul = h.cls === 'priest' ? priestHealMul(T, s) : h.cls === 'paladin' ? paladinHealMul(T, s) : 1 + 0.02 * (T.giftnature || 0);
    const cost = h.cls === 'priest' ? priestManaCost(h, s) : h.cls === 'paladin' ? paladinManaCost(h, s) : druidManaCost(h, s);
    return { skill: s, sec: castSeconds(h, s), cost: cost, amount: Math.round(h.spellBook[s].h.ref * CLASSIC_SPELL_PARTS[s].h * mul) };
  }
  function partyAid(heroes, carry) {
    const did = [], up = function (i) { return carry[i].hp > 0; }, order = ['priest', 'paladin'];
    const rezOf = function (h) {
      const d = CLASSIC_SPELLS[RESURRECT[h.cls]], r = d && CLASSIC.spellRank(d.ranks, h.level);
      return r && r.level <= h.level ? { name: d.ru, hp: r.hp, mana: r.resMana, cost: rankCost(h.cls, r, h.level) * h.manaUnit } : null;
    };
    const rez = heroes.map(rezOf), all = heroes.map(function (h, i) { return i; });
    const fallen = all.filter(function (i) { return !up(i); }).sort(function (a, b) {
      const w = function (i) { return rez[i] ? order.indexOf(heroes[i].cls) : order.length; };
      return w(a) - w(b) || a - b;
    });
    fallen.forEach(function (i) {
      const by = all.filter(function (j) { return up(j) && rez[j] && carry[j].mana >= rez[j].cost; }).sort(function (a, b) { return rez[b].hp - rez[a].hp || a - b; })[0];
      if (by === undefined) return;
      const c = carry[i], r = rez[by];
      carry[by].mana -= r.cost;
      c.hp = Math.min(c.maxHp, r.hp + c.maxHp * RETURN.hp); c.mana = c.maxMana ? Math.min(c.maxMana, r.mana * heroes[i].manaUnit + c.maxMana * RETURN.mana) : 0;
      did.push({ act: 'raise', spell: r.name, by: by, target: i });
    });
    carry.forEach(function (c, i) { if (c.hp > 0) return; c.hp = c.maxHp * RETURN.hp; c.mana = (c.maxMana || 0) * RETURN.mana; did.push({ act: 'return', target: i }); });
    return did;
  }
  /* Необязательные комнаты этого похода: обычная есть всегда, редкая (rare) — со своим шансом. Свой счёт случайных чисел: добычу и бои он не сдвигает. */
  function rareRooms(D, seed) { const rnd = makeRng(seed); return (D.optional || []).filter(function (k) { return !D.rare || D.rare[k] === undefined || rnd() * 100 < D.rare[k]; }); }
  function newRun(dk, party, main, level, seed) {
    const D = DUNGEONS[dk];
    return { dk: dk, D: D, party: party, main: main, level: level, rooms: D.rooms.slice(), idx: 0, found: rareRooms(D, (seed || 1) + 17), carry: null, aid: [], falls: [], state: 'room', loot: [], xp: 0, kills: 0, seed: seed || 1, rnd: makeRng((seed || 1) + 99), usedRest: 0, wipes: 0, left: {} /* комната → кто в ней остался, когда отряд погиб */ };
  }
  function roomKey(run) { return run.rooms[run.idx]; }
  function startRoom(run, seed) {
    return createBattle({ party: run.party, main: run.main, encounter: roomKey(run), level: run.level, seed: seed || ((run.seed + run.idx * 7919 + run.wipes * 104729) >>> 0), carry: run.carry, enemies: run.left[roomKey(run)] });
  }
  /* Потраченное раз за заход: переживает и комнату, и гибель отряда, и отдых. */
  function usedOf(h) { return { lastStandUsed: !!h.lastStandUsed, soulstoneUsed: !!h.soulstoneUsed, massRaiseUsed: !!h.massRaiseUsed, felDomUsed: !!h.felDomUsed, iceBlockUsed: !!h.iceBlockUsed, evocUsed: !!h.evocUsed, longUsed: longUsedOf(h) }; }
  function endRoom(run, st) {
    const key = roomKey(run);
    let drop = null;
    st.heroes.forEach(function (h, i) { run.falls[i] = (run.falls[i] || 0) + (h.falls || 0); });
    if (st.result === 'win') {
      run.kills++;
      run.xp += xpFor(run.level, ENCOUNTERS[key]);
      drop = rollRoomLoot(key, run.rnd);
      drop.items.forEach(function (d) { run.loot.push({ room: key, itemId: d[0], count: d[1], suffix: d[2] }); });
      st.heroes.forEach(function (h) { const ls = (h.effects || []).find(function (f) { return f.kind === 'laststand'; }); if (ls) { lastStandOff(h, ls); h.effects = h.effects.filter(function (f) { return f !== ls; }); } }); /* Последний рубеж спадает до следующей комнаты */
      run.carry = st.heroes.map(function (h) {
        const alive = h.hp > 0;
        return Object.assign(usedOf(h), { hp: alive ? h.hp : 0, maxHp: h.maxHp, unit: h.manaUnit, mana: h.maxMana ? h.mana : 0, maxMana: h.maxMana, sacrificed: !!warlockSacrificeOf(h) });
      });
      run.aid = run.idx + 1 < run.rooms.length ? partyAid(st.heroes, run.carry) : [];
      run.idx++; run.rested = false;
      run.state = run.idx >= run.rooms.length ? 'cleared' : 'between';
    } else {
      /* Отряд погиб (core/dungeon-run.js): убитые враги мертвы, встают все с половиной здоровья и маны (RETURN). */
      const up = DUNGEON_RUN.left(st); if (up.length) run.left[key] = up;
      run.wipes++;
      run.carry = st.heroes.map(function (h) { return Object.assign(usedOf(h), { hp: Math.max(0, h.hp), maxHp: h.maxHp, unit: h.manaUnit, mana: h.mana, maxMana: h.maxMana, sacrificed: false }); });
      run.aid = partyAid(st.heroes, run.carry);
      run.state = 'wipe';
    }
    return drop; /* добыча победы: { items, money }; поражение — null */
  }
  function runStatus(run) {
    const c = run.carry || [];
    if (!c.length) return { avgHp: 1, dead: 0, minMana: null };
    const avgHp = c.reduce(function (a, x) { return a + x.hp / x.maxHp; }, 0) / c.length;
    const mana = c.filter(function (x) { return x.maxMana > 0; }).map(function (x) { return x.mana / x.maxMana; });
    return { avgHp: avgHp, dead: c.filter(function (x) { return x.hp <= 0; }).length, minMana: mana.length ? Math.min.apply(null, mana) : null };
  }
  /* Отдых между комнатами, как в Classic (владелец 2026-12-30: «зачем вообще ставить воду и отдых, если и так всё восстанавливается», «кнопка отдыха бесконечная,
     мы её нажимаем и тратится вода»): после боя у отряда то, что осталось. Лекари лечат за ману и дух капает сами, а едят и пьют только на отдыхе — каждый своё, до
     полного: берут следующую штуку, когда не хватает REST_PART; остаток добирает дух, пока отряд сидит. Долгие перезарядки отдых не обновляет.
     pantry(m, kind) и eat(id) — как в RECOVERY_WORLD.pass; без pantry (замеры, пропуск забега) вода и еда — ранги мага, числа которых равны товару торговца. */
  const REST_PART = 0.1, AUTO_REST = 0.8;
  function restUnit(h) {
    const spi = h.classic.stats.spi, g = h.classic.gear || {}, per = CLASSIC.TICK_SECONDS / 5, gear = (g.manaPer5 || 0) * per, rest = CLASSIC.spiritManaPerTick(h.cls, spi) + gear; /* g — «за 5 с» от вещей */
    return { level: h.level, mend: mendSpell(h), hpTick: CLASSIC.spiritHealthPerTick(h.cls, spi) + (g.healthPer5 || 0) * per, manaGear: gear, manaRest: rest, manaTick: rest };
  }
  function restReady(run) {
    if (run.restOf === run.carry) return;
    const heroes = createBattle({ party: run.party, main: run.main, encounter: 'test', level: run.level, seed: 1, preview: true }).heroes;
    run.carry.forEach(function (c, i) { Object.assign(c, restUnit(heroes[i]), { key: run.party[i].key || 'p' + i, meal: {} }); });
    run.restOf = run.carry; run.restClock = { at: 0, now: 0, casts: {}, free: {}, spent: {} };
  }
  function restStock(m, kind) { const f = RECOVERY_WORLD.conjured(CLASSIC.MAX_LEVEL, kind, m.level); return f && { id: 'mage', amount: f.amount, secs: f.secs, level: f.level, count: 1 }; }
  function restLeast(m, kind) { return kind === 'health' ? m.maxHp * REST_PART : m.maxMana * REST_PART / (m.unit || 1); }
  /* Прошло seconds секунд: pantry — отряд отдыхает, null — просто стоит. */
  function restStep(run, seconds, pantry, eat) {
    restReady(run); const who = run.carry, clock = run.restClock; clock.now += seconds * 1000;
    RECOVERY_WORLD.mend(who, clock, clock.now, 0, function (s) {
      return RECOVERY_WORLD.pass(who, s, function (m, kind) {
        if (!pantry || kind === 'health' && RECOVERY_WORLD.mending(who, clock)) return null; /* пока лекарь может лечить, еду не тратят */
        const f = pantry(m, kind); return f && Object.assign({}, f, { least: restLeast(m, kind) });
      }, eat || function () {});
    });
  }
  /* Даст ли отдых ещё что-нибудь: кто-то ест, лечит, может взять еду или воду либо добирает последнее духом. */
  function restMore(run, pantry) {
    restReady(run); const who = run.carry;
    return RECOVERY_WORLD.mending(who, run.restClock) || who.some(function (m) {
      return RECOVERY_WORLD.KINDS.some(function (kind) {
        const n = RECOVERY_WORLD.lack(m, kind); if (n <= 0) return false; if (m.meal[kind]) return true;
        if (n < restLeast(m, kind)) return (kind === 'health' ? m.hpTick : m.manaTick) > 0;
        const f = pantry(m, kind); return !!f && f.count > 0 && f.level <= m.level;
      });
    });
  }
  function restStart(run) { run.usedRest++; run.rested = true; }
  /* Весь отдых сразу; возвращает, сколько секунд отряд просидел. */
  function restRun(run, pantry, eat) {
    const from = pantry || restStock; if (!run.carry) return 0;
    run.rested = true; if (!restMore(run, from)) return 0; /* взять нечего — авто не спрашивает второй раз */
    let secs = 0; restStart(run); restStep(run, 0, from, eat);
    while (restMore(run, from) && secs < 3600) { restStep(run, CLASSIC.TICK_SECONDS, from, eat); secs += CLASSIC.TICK_SECONDS; }
    return secs;
  }
  /* Авто: отдыхать, когда хоть кому-то не хватает; один раз между комнатами. */
  function restNeed(run) { return run.carry.some(function (m) { return m.hp < m.maxHp * AUTO_REST || m.maxMana > 0 && m.mana < m.maxMana * AUTO_REST; }); }
  function autoDecide(run) {
    if (restNeed(run) && !run.rested) return 'rest';
    const s = runStatus(run); return s.avgHp < 0.35 || s.dead >= 2 ? 'exit' : 'next';
  }
  /* retries — сколько раз отряд возвращается после гибели (для замеров; пропуск забега не возвращается). */
  function simulateRun(run, retries) {
    const log = [];
    let guard = 0;
    while ((run.state === 'room' || run.state === 'between') && guard++ < 40 + 3 * (retries || 0)) {
      if (run.state === 'between') {
        const d = autoDecide(run);
        log.push(d);
        if (d === 'rest') restRun(run);
        else if (d === 'exit' && !retries) { run.state = 'exit'; break; }
        run.state = 'room';
        continue;
      }
      const st = startRoom(run);
      while (!st.over) step(st);
      endRoom(run, st);
      if (run.state === 'wipe' && run.wipes <= (retries || 0)) run.state = 'between';
    }
    return { state: run.state, kills: run.kills, rooms: run.rooms.length, xp: run.xp, loot: run.loot.slice(), rests: run.usedRest, decisions: log };
  }

