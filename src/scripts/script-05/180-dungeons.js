  /* Всё, чем одно подземелье отличается от другого, — здесь, код общий. at — место входа (PLACES); flip — значок входа зеркально;
     into — «куда» для фразы об отряде; detours — кнопка и имя необязательной комнаты перед последним боссом. */
  const DUNGEONS = {
    deadmines: { name: 'Мёртвые копи', place: 'Западный край', type: 'dungeon', size: 5, level: 19, minLevel: 10, elite: true, rests: 1, xpNote: true, /* владелец, 27 ноября: пока один отдых за заход (отдых обновляет «Ни шагу назад») */
      rooms: ['dm_mine', 'dm_rhahk', 'dm_sneed', 'dm_mast', 'dm_gilnid', 'dm_tunnel', 'dm_deck', 'dm_smite', 'dm_green', 'vancleef'], optional: ['dm_johnson', 'dm_cookie'], rare: { dm_johnson: 20 }, /* Джонсон стоит в 20% походов (pool_creature VMaNGOS) */
      at: 'deadm', flip: false, into: 'В Мёртвые копи',
      detours: { dm_johnson: { button: 'Напасть на Джонсона перед ван Клифом', next: 'К Джонсону', name: 'Шахтер Джонсон' }, dm_cookie: { button: 'Зайти к Пирожку перед ван Клифом', next: 'К Пирожку', name: 'Пирожок' } },
      text: 'Десять комнат, шесть боссов, ХП и мана переносятся, отдохнуть можно один раз, с магом — два' },
    /* rare — шанс необязательной комнаты в процентах за поход: Бругал стоит в Classic с шансом 20% (pool_creature VMaNGOS). minLevel — вход Classic (areatrigger_teleport). */
    stockade: { name: 'Тюрьма Штормграда', place: 'Штормград', type: 'dungeon', size: 5, level: 25, minLevel: 15, elite: true, rests: 1, xpNote: true, at: 'ew_stockade', /* дверь Тюрьмы на карте Элвинна — areatrigger_teleport 503 VMaNGOS (19,9; 35,6), ниже — чтобы не лечь на значок полигона */
      rooms: ['stock_hall', 'stock_targorr', 'stock_north', 'stock_ward', 'stock_south', 'stock_kam', 'stock_passage', 'stock_hamhock', 'stock_cells', 'stock_thredd'], optional: ['stock_bruegal'], rare: { stock_bruegal: 20 },
      flip: true, into: 'В Тюрьму Штормграда',
      detours: { stock_bruegal: { button: 'Напасть на Бругала перед Треддом', next: 'К Бругалу', name: 'Бругал Железный Кулак' } },
      text: 'Десять комнат, пять боссов, ХП и мана переносятся, отдохнуть можно один раз, с магом — два' },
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

  const RECOVERY = { hp: 0.4, mana: 0.8 };
  const RESTAT = { hp: 0.6, mana: 0.5 };
  function dungeonXp(level, key) { return DUNGEONS[key].rooms.reduce(function (a, r) { return a + xpFor(level, ENCOUNTERS[r]); }, 0); }
  /* Вода мага (владелец 2026-12-08): маг, умеющий Сотворение воды, даёт отряду ещё один отдых за заход; второй маг ничего не добавляет. */
  function hasWaterMage(party) {
    const from = MAGE_TRAINER.find(function (r) { return r[0] === 'conjurewater'; })[1];
    return party.some(function (p) { return p.cls === 'mage' && p.level >= from; });
  }
  /* Второй отдых — всем (владелец 2026-12-23: «другие должны соответствовать… мага не берёшь — не проходишь, это тупо»): маг кормит и поит отряд
     бесплатно, без мага — еда и вода из сумки, по одной на героя, вода — тем, у кого есть мана. supplies — запас из сумки ({ items: [[id, штук]], give: { health, mana } — сколько даёт каждая штука, null — всё })
     или null; больше одного лишнего отдыха не бывает. */
  function dungeonRests(dk, party, supplies) { return DUNGEONS[dk].rests + (hasWaterMage(party) || supplies ? 1 : 0); }
  function dungeonMeals(party) { return { food: party.length, water: party.filter(function (p) { return CLASSIC.mana(p.cls, p.level, 0) > 0; }).length }; }
  /* Помощь отряду между комнатами (владелец 2026-12-08, 2026-12-23): жрец и паладин воскрешают павших, жрец, друид и паладин лечат живых до 100%.
     Порядок: живые уже восстановились (RECOVERY); затем воскрешения за ману — ранг Classic по уровню (redemption, resurrection в classic-spells.json),
     павший встаёт с его здоровьем и маной и отдыхает со всеми (RECOVERY); первыми поднимают тех, кто сам воскрешает (жреца раньше паладина), воскрешает тот, чей ранг даёт больше
     здоровья; последним — лечение. Кого не воскресили, тот добегает сам, как дух от кладбища, к
     самому бою: половина здоровья и маны (RETURN), вылечить его не успевают (владелец 2026-12-23: встают все, но с жрецом или паладином лучше). carry меняется на месте; возвращает, кто что сделал. */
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
  function partyAid(heroes, carry, rooms) {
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
      c.hp = Math.min(c.maxHp, r.hp + c.maxHp * RECOVERY.hp); c.mana = c.maxMana ? Math.min(c.maxMana, r.mana * heroes[i].manaUnit + c.maxMana * RECOVERY.mana) : 0;
      did.push({ act: 'raise', spell: r.name, by: by, target: i });
    });
    const healer = all.filter(function (i) { return up(i) && AID_HEALERS.indexOf(heroes[i].cls) !== -1; }).sort(function (a, b) { return (heroes[b].role === 'heal') - (heroes[a].role === 'heal') || AID_HEALERS.indexOf(heroes[a].cls) - AID_HEALERS.indexOf(heroes[b].cls); })[0];
    /* Лечат только между комнатами (rooms): вне подземелья лекарь читает заклинания за ману (mendSpell, 186; владелец 2026-12-28). */
    if (rooms && healer !== undefined && carry.some(function (c) { return c.hp > 0 && c.hp < c.maxHp; })) {
      carry.forEach(function (c) { if (c.hp > 0) c.hp = c.maxHp; });
      did.push({ act: 'heal', by: healer });
    }
    carry.forEach(function (c, i) { if (c.hp > 0) return; c.hp = c.maxHp * RETURN.hp; c.mana = (c.maxMana || 0) * RETURN.mana; did.push({ act: 'return', target: i }); });
    return did;
  }
  /* Необязательные комнаты этого похода: обычная есть всегда, редкая (rare) — со своим шансом. Свой счёт случайных чисел: добычу и бои он не сдвигает. */
  function rareRooms(D, seed) { const rnd = makeRng(seed); return (D.optional || []).filter(function (k) { return !D.rare || D.rare[k] === undefined || rnd() * 100 < D.rare[k]; }); }
  function newRun(dk, party, main, level, seed, supplies) {
    const D = DUNGEONS[dk], own = hasWaterMage(party) ? null : supplies || null, rests = dungeonRests(dk, party, own);
    return { dk: dk, D: D, party: party, main: main, level: level, rooms: D.rooms.slice(), idx: 0, rests: rests, restsMax: rests, supplies: own, /* еда и вода из сумки: used — съедены на отдыхе */ found: rareRooms(D, (seed || 1) + 17), carry: null, aid: [], state: 'room', loot: [], xp: 0, kills: 0, seed: seed || 1, rnd: makeRng((seed || 1) + 99), usedRest: 0, wipes: 0, left: {} /* комната → кто в ней остался, когда отряд погиб */ };
  }
  function roomKey(run) { return run.rooms[run.idx]; }
  function startRoom(run, seed) {
    return createBattle({ party: run.party, main: run.main, encounter: roomKey(run), level: run.level, seed: seed || ((run.seed + run.idx * 7919 + run.wipes * 104729) >>> 0), carry: run.carry, enemies: run.left[roomKey(run)] });
  }
  /* Потраченное раз за заход: переживает и комнату, и гибель отряда; обновляет отдых. */
  function usedOf(h) { return { lastStandUsed: !!h.lastStandUsed, soulstoneUsed: !!h.soulstoneUsed, felDomUsed: !!h.felDomUsed, iceBlockUsed: !!h.iceBlockUsed, evocUsed: !!h.evocUsed, longUsed: longUsedOf(h) }; }
  function endRoom(run, st) {
    const key = roomKey(run);
    let drop = null;
    if (st.result === 'win') {
      run.kills++;
      run.xp += xpFor(run.level, ENCOUNTERS[key]);
      drop = rollRoomLoot(key, run.rnd);
      drop.items.forEach(function (d) { run.loot.push({ room: key, itemId: d[0], count: d[1], suffix: d[2] }); });
      const rc = RECOVERY;
      st.heroes.forEach(function (h) { const ls = (h.effects || []).find(function (f) { return f.kind === 'laststand'; }); if (ls) { lastStandOff(h, ls); h.effects = h.effects.filter(function (f) { return f !== ls; }); } }); /* Последний рубеж спадает до следующей комнаты */
      run.carry = st.heroes.map(function (h) {
        const alive = h.hp > 0;
        return Object.assign(usedOf(h), { hp: alive ? Math.min(h.maxHp, h.hp + h.maxHp * rc.hp) : 0, maxHp: h.maxHp, unit: h.manaUnit, mana: !alive ? h.mana : h.maxMana ? Math.min(h.maxMana, h.mana + h.maxMana * rc.mana) : 0, maxMana: h.maxMana, sacrificed: !!warlockSacrificeOf(h) });
      });
      run.aid = run.idx + 1 < run.rooms.length ? partyAid(st.heroes, run.carry, true) : [];
      run.idx++;
      run.state = run.idx >= run.rooms.length ? 'cleared' : 'between';
    } else {
      /* Отряд погиб (core/dungeon-run.js): убитые враги мертвы, встают все с половиной здоровья и маны (RETURN). */
      const up = DUNGEON_RUN.left(st); if (up.length) run.left[key] = up;
      run.wipes++;
      run.carry = st.heroes.map(function (h) { return Object.assign(usedOf(h), { hp: Math.max(0, h.hp), maxHp: h.maxHp, unit: h.manaUnit, mana: h.mana, maxMana: h.maxMana, sacrificed: false }); });
      run.aid = partyAid(st.heroes, run.carry, true);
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
  function restRun(run) {
    if (run.rests <= 0 || !run.carry) return false;
    if (run.supplies && run.rests === 1) run.supplies.used = true; /* сначала обычный отдых, запас из сумки — последним */
    const give = run.supplies && run.rests === 1 && run.supplies.give, after = run.carry.map(function (x) { return { hp: x.maxHp, mana: x.maxMana }; });
    /* старая еда восстанавливает своё число Classic: лучшая штука — тому, кому не хватает больше всех */
    const portions = function (list, key, max, unit) {
      run.carry.map(function (x, i) { return i; }).filter(function (i) { return run.carry[i][max] > 0; }).sort(function (a, b) { return run.carry[b][max] - run.carry[b][key] - run.carry[a][max] + run.carry[a][key] || a - b; })
        .forEach(function (i, n) { const x = run.carry[i]; if (list[n] != null) after[i][key] = Math.min(x[max], x[key] + list[n] * unit(x)); });
    };
    if (give) { portions(give.health, 'hp', 'maxHp', function () { return 1; }); portions(give.mana, 'mana', 'maxMana', function (x) { return x.unit || 1; }); }
    run.rests--; run.usedRest++;
    run.carry = run.carry.map(function (x, i) { return { hp: after[i].hp, maxHp: x.maxHp, unit: x.unit, mana: after[i].mana, maxMana: x.maxMana, lastStandUsed: false, soulstoneUsed: false, felDomUsed: false, iceBlockUsed: false, evocUsed: false, sacrificed: !!x.sacrificed }; }); /* отдых обновляет «Ни шагу назад» (владелец, 27 ноября), камень души и Господство Скверны (то же правило, Э7); бафф жертвы держится весь заход */
    return true;
  }
  function autoDecide(run) {
    const s = runStatus(run);
    const weak = s.avgHp < RESTAT.hp || s.dead > 0 || (s.minMana !== null && s.minMana < RESTAT.mana);
    if (!weak) return 'next';
    if (run.rests > 0) return 'rest';
    return (s.avgHp < 0.35 || s.dead >= 2) ? 'exit' : 'next';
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

