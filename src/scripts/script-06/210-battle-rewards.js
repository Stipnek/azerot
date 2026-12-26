  const battleCoinReceipts = new WeakMap();
  const worldDropReceipts = new WeakMap();
  /* Враги, с которых есть что взять: убитые при победе; учебные бои и призванные в бою добычи и монет не дают. */
  function lootedEnemies(state) {
    if (!state || state.test || state.result !== 'win' || /^tutorial/.test(state.encounter || '')) return [];
    const encounter = B.ENCOUNTERS[state.encounter], remaining = new Map();
    if (!encounter || !Array.isArray(encounter.enemies) || !Array.isArray(state.enemies)) return [];
    encounter.enemies.forEach(function (key) { remaining.set(key, (remaining.get(key) || 0) + 1); });
    return state.enemies.filter(function (enemy) {
      if (enemy.hp > 0 || !(remaining.get(enemy.key) > 0)) return false;
      remaining.set(enemy.key, remaining.get(enemy.key) - 1); return true;
    }).map(function (enemy) { return enemy.key; });
  }
  function rollCoins(state, without) { /* монеты Classic: каждый враг своё */
    return lootedEnemies(state).filter(function (key) { return !without.includes(key); }).reduce(function (sum, key) { return sum + B.rollEnemyCoins(key, Math.random); }, 0);
  }
  /* LOOT-05: каждый убитый враг бросает свою таблицу Classic (B.rollEnemyLoot), только при победе и не в учебных боях. Боссы подземелий —
     своя добыча комнаты (220). Возвращает [[id, количество]], одинаковые вещи сложены. */
  function rollWorldDrop(state, random) {
    const total = new Map();
    lootedEnemies(state).forEach(function (key) {
      B.rollEnemyLoot(key, random || Math.random).forEach(function (l) { const id = l[2] ? l[2] * SUFFIX_ID + l[0] : l[0]; total.set(id, (total.get(id) || 0) + l[1]); });
    });
    return Array.from(total);
  }
  function creditWorldDrop(state) {
    if (!state || state.test || state.result !== 'win' || !S.hero) return null;
    if (worldDropReceipts.has(state)) return worldDropReceipts.get(state);
    const receipt = { items: [], saved: true, failed: false };
    worldDropReceipts.set(state, receipt);
    rollWorldDrop(state).forEach(function (l) {
      const item = suffixItem(l[0]);
      if (item && addInventoryItem(S.hero, item.id, l[1])) receipt.items.push({ item: item, count: l[1] }); else receipt.failed = true;
    });
    if (!receipt.items.length) return receipt;
    const rank = function (e) { return (e.item.slot ? 10 : 0) + ['#9d9d9d', '#ffffff', '#1eff00', '#0070dd', '#a335ee'].indexOf(e.item.color); };
    receipt.items.sort(function (a, b) { return rank(b) - rank(a); }); /* сверху то, что можно надеть, и редкое */
    try { receipt.saved = save() === true; } catch (_) { receipt.saved = false; }
    return receipt;
  }
  const stoneDropReceipts = new WeakMap();
  const STONE_DROP_CHANCE = 0.01;
  const BOSS_STONES = 10; /* за босса подземелья в каждом походе (владелец 2026-12-24); комната с боссом — та, у которой есть своя добыча */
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
    const amount = rollStoneDrop(state) + (B.DUNGEON_LOOT[state.encounter] ? BOSS_STONES : 0);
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
    return '<span>Камни призыва: <b>+' + receipt.stones + '</b></span>' + (receipt.saved ? '' : '<p role="alert">Не удалось сохранить камни. Не закрывайте вкладку до успешного сохранения.</p>');
  }
  /* dungeon — итог комнаты подземелья (settleDungeonRoom): за босса — деньги Classic (LOOT-03), за остальных врагов комнаты — как в обычном бою, монеты Classic каждого (LOOT-04). */
  function creditBattleCoins(state, dungeon) {
    if (!state || state.test || state.result !== 'win' || !S.hero || S.amb) return null;
    if (battleCoinReceipts.has(state)) return battleCoinReceipts.get(state);
    const encounter = B.ENCOUNTERS[state.encounter];
    if (!encounter || !Array.isArray(state.enemies)) return null;
    const bossMoney = dungeon && dungeon.money || 0, bosses = bossMoney ? B.DUNGEON_LOOT[state.encounter].map(function (boss) { return boss.enemy; }) : [];
    const money = bossMoney + rollCoins(state, bosses);
    if (!money) return null;
    const receipt = { money: money, saved: false };
    battleCoinReceipts.set(state, receipt);
    S.money += receipt.money;
    try { receipt.saved = save() === true; } catch (_) {}
    return receipt;
  }
  function battleCoinsHtml(receipt) {
    if (!receipt) return '';
    return '<span class="res-coins">' + moneyHtml(receipt.money) + '</span>' + (receipt.saved ? '' : '<p role="alert">Деньги начислены, но сохранить игру не удалось. Не закрывайте вкладку до успешного сохранения.</p>');
  }
  /* Итоги комнаты: задания подземелья, которые продвинул этот бой. */
  function dungeonQuestText(state) {
    return Array.from(state.qDungeon || []).map(function (k) {
      const q = QUESTS[qIdx(k)], p = questProgress(q), name = '«' + encOf(k).name + '»';
      return qState(k) === 2 ? 'Задание ' + name + ' выполнено.' : name + ': ' + q.goals.map(function (g, i) { return (p[i] || 0) + ' / ' + g.count; }).join(', ') + '.'; }).join(' ');
  }
  /* Совет после поражения. В одиночном задании — о самом герое, первое, что подходит: вышел раненым, вещи из сумки, зелье, уровень врагов. */
  function soloTip(state) {
    const h = S.hero, lv = hLevel('me'), foe = Math.max.apply(null, state.enemies.map(function (e) { return e.level || 0; }));
    const own = gearItems.filter(function (i) { return bagItemCount(h, i) > 0 && canEquipQuestGear(h, i) && gearSlotReady(i) && (i.requiredLevel || 0) <= lv; });
    if (vitalsEntered < 0.7) return 'Герой вышел в бой раненым: здоровья было ' + Math.round(vitalsEntered * 100) + '%. ' + (mageLevel() || (h.vitals.who.me || {}).food || inventoryCount(h.items, mealSlots()[0]) ? 'Подожди на карте, пока он поест.' : mealSpare('health') ? 'Поставь еду в ячейку «После боя» во вкладке «Отряд»: раненый поест сам.' : 'Купи еду у торговца: раненый поест сам после боя.');
    const off = gearItemIn(h, 'offhand'), hand = { warrior: 'mainhand', paladin: 'mainhand', rogue: 'mainhand', hunter: 'ranged' }[h.cls], held = hand && gearItemIn(h, hand); /* остальные бьют заклинаниями */
    const arms = hand && own.filter(function (i) { return gearKeyAllowed(h, i, hand) && !(hand === 'mainhand' && i.twoHand && off) && itemDps(i) > (held ? itemDps(held) : 0) * 1.05; }).sort(function (a, b) { return itemDps(b) - itemDps(a); })[0];
    if (arms) return 'В сумке есть оружие сильнее: «' + arms.name + '». Надень его: «Герой» → «Экипировка».';
    if (!(off && off.shield) && own.some(function (i) { return i.shield; })) return !styleItems('shield') ? 'В сумке есть щит, но к нему нужно одноручное оружие. Его продаёт торговец.'
      : 'В сумке есть щит: с ним враги бьют слабее. ' + (h.cls === 'warrior' ? 'Включи его: «Отряд» → «Стиль боя» → «Щит».' : 'Надень его: «Герой» → «Экипировка».');
    const bare = own.find(function (i) { const key = !i.weaponType && !i.shield && gearDefaultKey(h, i); return key && gearKeyFree(h, key); });
    if (bare) return 'В сумке лежит вещь для пустой ячейки: «' + bare.name + '». Надень её: «Герой» → «Экипировка».';
    if (!heroSlots(false).some(function (id) { const i = consumableItem(id); return i && i.consumable.health && inventoryCount(h.items, id); }) && gearItems.some(function (i) { return i.consumable && i.consumable.health && inventoryCount(h.items, i.id) > 0 && !consumableWhy(i); })) return 'В сумке есть лечебное зелье. Поставь его в ячейку во вкладке «Отряд»: герой выпьет сам.';
    if (foe > lv + 1) return 'Враги выше тебя на ' + (foe - lv) + ' ур. Сначала сделай задания полегче и вернись.';
    if (state.enrageStacks > 0) return 'Бой затянулся, и враги вошли в ярость: не хватило урона. Нужно оружие лучше или ещё уровень.';
    return 'Сделай сначала задания полегче или посмотри вещи у торговца: новый уровень и вещи решают больше всего.';
  }
  function defeatTip(state) {
    const roles = { tank: 0, heal: 0 }, oom = state.heroes.some(function (h) { return h.maxMana && h.mana < h.maxMana * 0.1; });
    state.heroes.forEach(function (h) { if (roles[h.role] !== undefined) roles[h.role]++; });
    if (!run && S.hero && (B.ENCOUNTERS[state.encounter] || {}).size === 1) return soloTip(state);
    if (state.enrageStacks > 0) return 'Бой затянулся, и враги вошли в ярость: не хватило урона' + (oom ? ', а у лекарей кончилась мана' : '') + '. ' + (roles.tank > 1 || roles.heal > 1 ? 'Попробуй взять ещё одного бойца вместо второго лекаря или танка.' : 'Отряду нужны вещи лучше или ещё уровень.');
    if (!roles.tank) return 'Без танка враги бьют самых опасных героев. Поставь кого-то танком: воина, паладина или друида.';
    if (!roles.heal) return 'Без лекаря отряд не восполняет урон. Поставь кого-то лекарем: жреца, паладина или друида.';
    return 'Попробуй другой состав или вернись, когда отряд станет сильнее.'; /* step 4a: no leader-aura advice */
  }
  function finish() {
    clearTimeout(timer);
    barFinish(); renderPull();
    if (st.test) { finishTest(); return; }
    endBuffs(st); /* гибель героя снимает свитки и еду (184) */
    const win = st.result === 'win', xpBefore = S.hero && S.hero.hxp.me || 0;
    const dungeonRoom = run ? settleDungeonRoom(st) : null;
    if (!run || run.state !== 'between') vitalsAfterBattle(st); /* здоровье и мана остаются (186) */
    if (typeof settleFightCharges === 'function' && settleFightCharges(st)) { try { save(); } catch (_) {} }
    const battleCoins = creditBattleCoins(st, dungeonRoom);
    const worldDrop = creditWorldDrop(st);
    const stoneDrop = creditStoneDrop(st);
    const aliveN = st.heroes.filter(function (h) { return h.hp > 0; }).length;
    const tip = win || S.amb ? '' : defeatTip(st);
    const qDone = !S.amb && (!run || run.state === 'cleared') && qState(S.enc) === 1 && (st.questK ? questFinishKills(st) : win && recordQuestVictory(S.enc,st)); /* owner 2026-12-05: убийства засчитаны и при поражении */
    if (qDone) setQ(S.enc, 2);
    const xp = (S.hero && S.hero.hxp.me || 0) - xpBefore; /* сколько герой получил за этот бой; награда задания — при сдаче */
    let dropTxt = '';
    QUESTS.forEach(function (dq) { if (qDone && dq.drop === S.enc && qState(dq.k) === 0) { setQ(dq.k, 2); dropTxt = 'С гнолла выпал график сбора золота: квест «' + encOf(dq.k).name + '» взят, его сдают в Златоземье.'; } });
    let ambTxt = '';
    if (S.amb && win) { const ae = B.ENCOUNTERS.ambush, acu = rollCoins(st, []), ar = giveXp(ae); S.money += acu; syncLevel(); save(); ambTxt = (S.amb.sneak ? 'Враги побеждены: +' : 'Засада отбита: +') + ar.main + ' опыта' + (acu ? ', +' + moneyTxt(acu) : '') + '. Путь свободен.'; }
    else if (S.amb) ambTxt = (S.amb.sneak ? 'Враги победили:' : 'Засада не отбита:') + ' ничего не потеряно, попробуй ещё раз.';
    $('skillbar').innerHTML = ''; $('cast').hidden = true; logOpen(false);
    const all = st.heroes.length, fight = !S.amb && B.ENCOUNTERS[st.encounter], tail = tailHtml();
    const gain = (S.amb ? '' : xp ? '<span>Опыт за бой: <b>' + xp + '</b></span>' : win ? '<span>Опыта за бой нет</span>' : '') + battleCoinsHtml(battleCoins) + stoneDropHtml(stoneDrop);
    resultShow(win ? 'Победа' : 'Поражение',
      '<p>' + [fight ? esc(fight.name) : '', all < 2 ? '' : aliveN === all ? 'все живы' : aliveN ? 'выжили ' + aliveN + ' из ' + all : 'никто не выжил', 'бой ' + secTxt(Math.round(st.sec || 0))].filter(Boolean).join(' · ') + '</p>' +
      (gain ? '<div class="res-gain">' + gain + '</div>' : '') + (run && run.state === 'between' ? '' : vitalsHtml('after')) +
      [ambTxt, tip, qDone ? 'Задание выполнено: сдай его в журнале на карте.' : '', dungeonQuestText(st), dropTxt].filter(Boolean).map(function (x) { return '<p class="hint">' + esc(x) + '</p>'; }).join('') +
      lootBoxHtml([dmReceipt(st), worldDrop]) + bdDeathsHtml() +
      '<details class="res-sum"' + (win ? '' : ' open') + '><summary class="btn">Урон, лечение, полученное</summary><div id="az-sum">' + bdMeterHtml() + '</div></details>' +
      '<details class="res-sum" data-log><summary class="btn">Журнал боя</summary><div class="res-log fightlog ui-panel">' + logHtml(lines, true) + '</div></details>' + tail[0], tail[1]);
  }
  /* Окно итогов: табличка на рамке, середина прокручивается, кнопки всегда внизу. */
  function resultShow(title, body, buttons) {
    $('result').innerHTML = '<h2 class="ui-title">' + title + '</h2><div class="res-body">' + body + '</div><div class="btns">' + buttons + '</div>';
    $('result').hidden = false; vitalsRefresh($('result'));
    bindTail();
  }

