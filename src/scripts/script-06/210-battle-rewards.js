  const battleCoinReceipts = new WeakMap();
  const worldDropReceipts = new WeakMap();
  function rollWorldDrop(state, heroLevel, random) {
    random = random || Math.random;
    if (!state || state.test || state.result !== 'win' || /^tutorial/.test(state.encounter || '')) return null;
    const encounter = B.ENCOUNTERS[state.encounter];
    if (!encounter || !Array.isArray(encounter.enemies) || !Array.isArray(state.enemies)) return null;
    const level = Number(encounter.level);
    if (!Number.isFinite(level) || level < 2 || level > 10) return null;
    const pool = gearItems.filter(function (item) { return item.worldDrop && level >= item.dropMin && level <= item.dropMax && heroLevel >= item.requiredLevel; });
    if (!pool.length) return null;
    const remaining = new Map();
    encounter.enemies.forEach(function (key) { if (typeof key === 'string' && !/dummy|training/i.test(key)) remaining.set(key, (remaining.get(key) || 0) + 1); });
    let killed = 0;
    state.enemies.forEach(function (enemy) { if (enemy.hp <= 0 && (remaining.get(enemy.key) || 0) > 0) { killed++; remaining.set(enemy.key, remaining.get(enemy.key) - 1); } });
    if (!killed) return null;
    const chance = 1 - Math.pow(0.98, killed), roll = random();
    if (!Number.isFinite(roll) || roll < 0 || roll >= chance) return null;
    const pick = random();
    return Number.isFinite(pick) && pick >= 0 && pick < 1 ? pool[Math.floor(pick * pool.length)] : null;
  }
  function creditWorldDrop(state) {
    if (!state || state.test || state.result !== 'win' || !S.hero) return null;
    if (worldDropReceipts.has(state)) return worldDropReceipts.get(state);
    const receipt = { item: null, saved: true, failed: false };
    worldDropReceipts.set(state, receipt);
    const item = rollWorldDrop(state, hLevel('me'));
    if (!item) return receipt;
    if (!addInventoryItem(S.hero, item.id, 1)) { receipt.failed = true; return receipt; }
    receipt.item = item;
    try { receipt.saved = save() === true; } catch (_) { receipt.saved = false; }
    return receipt;
  }
  function worldDropHtml(receipt) {
    if (receipt && receipt.item && !receipt.failed) return `<section class='box az-loot-receipt' aria-label='Предметная добыча' style='display:block;text-align:left;min-width:0'><h3 style='text-align:left'>Предметная добыча</h3>` + azItemReceiptHtml(receipt.item, 1) + `<p>Добавлено в сумку. Не надето автоматически.</p>` + (receipt.saved ? '' : `<p role='alert'>Не удалось сохранить добычу. Не закрывайте вкладку до успешного сохранения.</p>`) + `</section>`;
    if (!receipt) return '';
    if (receipt.failed) return '<p role="alert">Не удалось добавить выпавший предмет в сумку.</p>';
    if (!receipt.item) return '';
    const item = receipt.item;
    return '<section class="box" aria-label="Предметная добыча"><h3>Предметная добыча</h3><div style="display:flex;gap:8px;align-items:center"><span style="display:inline-block;border:2px solid #9d9d9d;padding:4px"><svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true"><path d="' + esc(item.iconPath) + '" fill="currentColor" stroke="#c9ab79"/></svg></span><span>' + esc(item.name) + ' ×1<br><small>' + esc(item.label) + ' · Броня +' + item.armorFlat + ' · Требуется ' + item.requiredLevel + ' ур.</small></span></div><p>Добавлено в сумку. Не надето автоматически.</p>' + (receipt.saved ? '' : '<p role="alert">Не удалось сохранить добычу. Не закрывайте вкладку до успешного сохранения.</p>') + '</section>';
  }
  const stoneDropReceipts = new WeakMap();
  const STONE_DROP_CHANCE = 0.01;
  function rollStoneDrop(state, random) {
    random = random || Math.random;
    if (!state || state.test || state.result !== 'win' || /^tutorial/.test(state.encounter || '')) return 0;
    const encounter = B.ENCOUNTERS[state.encounter];
    if (!encounter || !Number.isFinite(Number(encounter.level)) || Number(encounter.level) < 2 || !Array.isArray(encounter.enemies) || !Array.isArray(state.enemies)) return 0;
    const remaining = new Map();
    encounter.enemies.forEach(function (key) { if (typeof key === 'string' && !/dummy|training/i.test(key)) remaining.set(key, (remaining.get(key) || 0) + 1); });
    let killed = 0;
    state.enemies.forEach(function (enemy) { if (enemy.hp <= 0 && (remaining.get(enemy.key) || 0) > 0) { killed++; remaining.set(enemy.key, remaining.get(enemy.key) - 1); } });
    if (!killed) return 0;
    const roll = random();
    return Number.isFinite(roll) && roll >= 0 && roll < 1 - Math.pow(1 - STONE_DROP_CHANCE, killed) ? 1 : 0;
  }
  function creditStoneDrop(state) {
    if (!state || state.test || state.result !== 'win' || !S.hero) return null;
    if (stoneDropReceipts.has(state)) return stoneDropReceipts.get(state);
    const receipt = { stones: 0, saved: true, failed: false };
    stoneDropReceipts.set(state, receipt);
    const amount = rollStoneDrop(state);
    if (!amount) return receipt;
    const wallet = tavOf();
    if (!wallet || !Number.isSafeInteger(wallet.st) || wallet.st < 0 || !Number.isSafeInteger(wallet.st + amount)) { receipt.failed = true; return receipt; }
    wallet.st += amount; receipt.stones = amount;
    try { receipt.saved = save() === true; } catch (_) { receipt.saved = false; }
    return receipt;
  }
  function stoneDropHtml(receipt) {
    if (!receipt) return '';
    if (receipt.failed) return '<p role="alert">Не удалось зачислить выпавший камень призыва.</p>';
    if (!receipt.stones) return '';
    return '<section class="box" aria-label="Камни призыва за бой"><h3>Камни призыва</h3><p>Получено: +' + receipt.stones + '. Добавлено в запас таверны.</p>' + (receipt.saved ? '' : '<p role="alert">Не удалось сохранить камни. Не закрывайте вкладку до успешного сохранения.</p>') + '</section>';
  }
  /* dungeon — итог комнаты подземелья (settleDungeonRoom): за босса — деньги Classic (LOOT-03), за остальных врагов комнаты — как в обычном бою. */
  function creditBattleCoins(state, dungeon) {
    if (!state || state.test || state.result !== 'win' || !S.hero || S.amb) return null;
    if (battleCoinReceipts.has(state)) return battleCoinReceipts.get(state);
    const encounter = B.ENCOUNTERS[state.encounter];
    if (!encounter || !Array.isArray(state.enemies)) return null;
    const bossMoney = dungeon && dungeon.money || 0, bosses = bossMoney ? B.DUNGEON_LOOT[state.encounter].map(function (boss) { return boss.enemy; }) : [];
    const killed = state.enemies.filter(function (enemy) { return enemy.hp <= 0 && !bosses.includes(enemy.key); }).length;
    if (!killed && !bossMoney) return null;
    const level = Math.max(1, Number(encounter.level) || 1);
    const receipt = { money: bossMoney + (killed ? Math.max(1, Math.round(10 * (1 + 0.05 * (level - 1)) * killed)) : 0), saved: false };
    battleCoinReceipts.set(state, receipt);
    S.money += receipt.money;
    try { receipt.saved = save() === true; } catch (_) {}
    return receipt;
  }
  function battleCoinsHtml(receipt) {
    if (!receipt) return '';
    return '<section class="box" aria-label="Добыча за бой"><h3>Добыча</h3><p>Получено: ' + moneyHtml(receipt.money) + '</p>' + (receipt.saved ? '' : '<p role="alert">Деньги начислены, но сохранить игру не удалось. Не закрывайте вкладку до успешного сохранения.</p>') + '</section>';
  }
  function finish() {
    clearTimeout(timer);
    barFinish(); renderPull();
    if (st.test) { finishTest(); return; }
    const win = st.result === 'win';
    const dungeonRoom = run ? settleDungeonRoom(st) : null;
    if (typeof settleFightCharges === 'function' && settleFightCharges(st)) { try { save(); } catch (_) {} }
    const battleCoins = creditBattleCoins(st, dungeonRoom);
    const worldDrop = creditWorldDrop(st);
    const stoneDrop = creditStoneDrop(st);
    const aliveN = st.heroes.filter(function (h) { return h.hp > 0; }).length;
    const roles = { tank: 0, heal: 0 };
    st.heroes.forEach(function (h) { if (roles[h.role] !== undefined) roles[h.role]++; });
    const oomAny = st.heroes.some(function (h) { return h.maxMana && h.mana < h.maxMana * 0.1; });
    let tip = '';
    if (!win && st.enrageStacks > 0) tip = 'Бой затянулся, и враги вошли в ярость: не хватило урона' + (oomAny ? ', а у лекарей кончилась мана' : '') + '. Попробуй взять ещё одного бойца вместо второго лекаря или танка.';
    else if (!win && !roles.tank) tip = 'Без танка враги бьют самых опасных героев. Поставь кого-то танком: воина, паладина или друида.';
    else if (!win && !roles.heal) tip = 'Без лекаря отряд не восполняет урон. Поставь кого-то лекарем: жреца, паладина или друида.';
    else if (!win) tip = 'Попробуй другой состав или вернись, когда отряд станет сильнее.'; /* step 4a: no leader-aura advice */
    const xp = B.xpFor(S.level, B.ENCOUNTERS[st.encounter]);
    const qDone = !S.amb && (!run || run.state === 'cleared') && qState(S.enc) === 1 && (st.questK ? questFinishKills(st) : win && recordQuestVictory(S.enc,st)); /* owner 2026-12-05: убийства засчитаны и при поражении */
    if (qDone) setQ(S.enc, 2);
    let dropTxt = '';
    QUESTS.forEach(function (dq) { if (qDone && dq.drop === S.enc && qState(dq.k) === 0) { setQ(dq.k, 2); dropTxt = 'С гнолла выпал график сбора золота: квест «' + encOf(dq.k).name + '» взят, его сдают в Златоземье.'; } });
    let ambTxt = '';
    if (S.amb && win) { const ae = B.ENCOUNTERS.ambush, acu = Math.round(20 * (1 + 0.05 * (ae.level - 1)) * (ae.cnt || 2) / 2), ar = giveXp(ae); S.money += acu; syncLevel(); save(); ambTxt = (S.amb.sneak ? 'Враги побеждены: +' : 'Засада отбита: +') + ar.main + ' опыта, +' + moneyTxt(acu) + '. Путь свободен.'; }
    else if (S.amb) ambTxt = (S.amb.sneak ? 'Враги победили:' : 'Засада не отбита:') + ' ничего не потеряно, попробуй ещё раз.';
    $('now').className = 'banner';
    $('now').innerHTML = '<span class="ic" aria-hidden="true">' + gameIcon(win ? 'win' : 'death') + '</span><span><b>' + (win ? 'Победа' : 'Поражение') + '</b><br><span class="l2">Итоги на экране</span></span>';
    $('skillbar').innerHTML = '';
    $('result').innerHTML = '<h2 class="' + (win ? 'win' : 'lose') + '">' + (win ? 'Победа' : 'Поражение') + '</h2>' +
      '<div>Ходов: ' + st.actions + '. В живых: ' + aliveN + ' из ' + st.heroes.length + '.' + (win && !S.amb ? ' <b>' + (xp ? 'Опыт: ' + xp : 'Опыта нет: задание серое') + '</b>' : '') + '</div>' +
      battleCoinsHtml(battleCoins) + worldDropHtml(worldDrop) + dmReceipt(st) + stoneDropHtml(stoneDrop) +
      (ambTxt ? '<p class="hint">' + esc(ambTxt) + '</p>' : '') + (tip && !S.amb ? '<p class="hint">' + esc(tip) + '</p>' : '') + (qDone ? '<p class="hint">Задание выполнено: сдай его в журнале на карте.</p>' : '') + (dropTxt ? '<p class="hint">' + esc(dropTxt) + '</p>' : '') +
      bdDeathsHtml() + '<div id="az-sum">' + bdMeterHtml() + '</div>' +
      tailHtml();
    $('result').hidden = false;
    bindTail();
  }

