  /* Владелец, 27 ноября: Мёртвые копи должны быть тяжеловаты — отряд из пяти героев уровня подземелья без снаряжения проходит их
     примерно в половине попыток, с вещами главного героя или на пару уровней выше — уверенно. Множитель ХП и атаки врагов всех комнат подземелья;
     замерено scripts/sim_campaign.cjs (раздел 4). Подземелья без записи — 1. */
  const DUNGEON_CURVE = { deadmines: { hp: 1.15, atk: 1.15 } };
  function dungeonCurve(encKey, kind) {
    const e = ENCOUNTERS[encKey]; if (!e || e.type !== 'dungeon') return 1;
    for (const id in DUNGEON_CURVE) { const d = DUNGEONS[id]; if (d && Array.isArray(d.rooms) && d.rooms.concat(d.optional || []).indexOf(encKey) >= 0) { const v = DUNGEON_CURVE[id][kind]; return Number.isFinite(v) && v > 0 ? v : 1; } }
    return 1;
  }
  const DUNGEONS = {
    deadmines: { name: 'Мёртвые копи', place: 'Западный край', type: 'dungeon', size: 5, level: 19, elite: true, scene: 'deadmines', rests: 1, xpNote: true, /* владелец, 27 ноября: пока один отдых за заход (отдых обновляет «Ни шагу назад») */
      rooms: ['dm_rhahk', 'dm_sneed', 'dm_gilnid', 'dm_smite', 'dm_green', 'vancleef'], optional: ['dm_cookie'],
      text: 'Шесть боссов подряд, ХП и мана переносятся, отдохнуть можно один раз',
      tip: 'Мана отряда расходуется на весь забег. После каждого босса можно идти дальше, отдохнуть или выйти с лутом.' },
    waves: { name: 'Волны: зачистка', place: 'Златоземье', type: 'dungeon', size: 3, level: 5, elite: false, daily: true, scene: 'forest', rests: 0, rooms: ['dw1', 'dw2', 'dw3'],
      text: 'Три волны врагов подряд, ХП переносятся между волнами', tip: 'Между волнами отряд восстанавливает немного здоровья, но не всё.' }
  };
  const LOOT = {
    dm_rhahk: ["Rhahk'Zor's Hammer", 'Rockslicer', 'Ogre Loincloth'],
    dm_sneed: ['Buzz Saw', 'Buzzer Blade', 'Taskmaster Axe', 'Gold-flecked Gloves', 'Bandsaw Wristbands'],
    dm_gilnid: ['Lavishly Jeweled Ring', 'Smelting Pants', 'Goblin Hammer'],
    dm_smite: ["Smite's Mighty Hammer", "Smite's Reaver", "Thief's Blade", 'First Mate Band'],
    dm_green: ['Impaling Harpoon', 'Emberstone Staff', 'Blackened Defias Belt'],
    vancleef: ['Cruel Barb', 'Cape of the Brotherhood', 'Blackened Defias Armor', "Corsair's Overshirt"],
    dm_cookie: ["Cookie's Tenderizer", "Cookie's Stirring Rod", "Lookie's Spyglass"]
  };

  const RECOVERY = { hp: 0.4, mana: 0.8 };
  const RESTAT = { hp: 0.6, mana: 0.5 };
  function dungeonXp(level, key) { return DUNGEONS[key].rooms.reduce(function (a, r) { return a + xpFor(level, ENCOUNTERS[r]); }, 0); }
  function newRun(dk, party, main, level, seed) {
    const D = DUNGEONS[dk];
    return { dk: dk, D: D, party: party, main: main, level: level, rooms: D.rooms.slice(), idx: 0, rests: D.rests, restsMax: D.rests, carry: null, state: 'room', loot: [], xp: 0, kills: 0, seed: seed || 1, rnd: makeRng((seed || 1) + 99), usedRest: 0 };
  }
  function roomKey(run) { return run.rooms[run.idx]; }
  function startRoom(run, seed) {
    return createBattle({ party: run.party, main: run.main, encounter: roomKey(run), level: run.level, seed: seed || ((run.seed + run.idx * 7919) >>> 0), carry: run.carry });
  }
  function endRoom(run, st) {
    const key = roomKey(run);
    if (st.result === 'win') {
      run.kills++;
      run.xp += xpFor(run.level, ENCOUNTERS[key]);
      const table = LOOT[key] || [];
      if (table.length) run.loot.push({ room: key, item: table[Math.floor(run.rnd() * table.length)] });
      const rc = RECOVERY;
      run.carry = st.heroes.map(function (h) {
        if (h.hp <= 0) return { hp: 0, maxHp: h.maxHp, mana: h.mana, maxMana: h.maxMana, lastStandUsed: !!h.lastStandUsed };
        return { hp: Math.min(h.maxHp, h.hp + h.maxHp * rc.hp), maxHp: h.maxHp, mana: h.maxMana ? Math.min(h.maxMana, h.mana + h.maxMana * rc.mana) : 0, maxMana: h.maxMana, lastStandUsed: !!h.lastStandUsed };
      });
      run.idx++;
      run.state = run.idx >= run.rooms.length ? 'cleared' : 'between';
    } else {
      run.state = 'wipe';
    }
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
    run.rests--; run.usedRest++;
    run.carry = run.carry.map(function (x) { return { hp: x.maxHp, maxHp: x.maxHp, mana: x.maxMana, maxMana: x.maxMana, lastStandUsed: false }; }); /* отдых обновляет «Ни шагу назад» (владелец, 27 ноября) */
    return true;
  }
  function autoDecide(run) {
    const s = runStatus(run);
    const weak = s.avgHp < RESTAT.hp || s.dead > 0 || (s.minMana !== null && s.minMana < RESTAT.mana);
    if (!weak) return 'next';
    if (run.rests > 0) return 'rest';
    return (s.avgHp < 0.35 || s.dead >= 2) ? 'exit' : 'next';
  }
  function simulateRun(run) {
    const log = [];
    let guard = 0;
    while ((run.state === 'room' || run.state === 'between') && guard++ < 40) {
      if (run.state === 'between') {
        const d = autoDecide(run);
        log.push(d);
        if (d === 'rest') restRun(run);
        else if (d === 'exit') { run.state = 'exit'; break; }
        run.state = 'room';
        continue;
      }
      const st = startRoom(run);
      while (!st.over) step(st);
      endRoom(run, st);
    }
    return { state: run.state, kills: run.kills, rooms: run.rooms.length, xp: run.xp, loot: run.loot.slice(), rests: run.usedRest, decisions: log };
  }

