  const battleCoinReceipts = new WeakMap();
  const worldDropReceipts = new WeakMap();
  /* Враги, с которых есть что взять: убитые при победе; учебные бои и призванные в бою добычи и монет не дают. */
  function lootedEnemies(state) {
    if (!state || state.test || state.result !== 'win' || /^tutorial/.test(state.encounter || '')) return [];
    const encounter = B.ENCOUNTERS[state.encounter], remaining = new Map();
    if (!encounter || !Array.isArray(encounter.enemies) || !Array.isArray(state.enemies)) return [];
    encounter.enemies.forEach(function (key) { remaining.set(key, (remaining.get(key) || 0) + 1); });
    /* fallen — убитые в этой комнате подземелья до гибели отряда: их добыча ждала победы */
    return (state.fallen || []).map(function (key) { return { key: key, hp: 0 }; }).concat(state.enemies).filter(function (enemy) {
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
    try { receipt.saved = save() === true; } catch (_) { receipt.saved = false; }
    return receipt;
  }
  const stoneDropReceipts = new WeakMap();
  const STONE_DROP_CHANCE = 0.01;
  const BOSS_STONES = 10; /* за босса подземелья в каждом походе (владелец 2026-12-24); комната с боссом — та, у которой есть своя добыча */
  /* За полный проход (владелец 2026-12-27): вместе с обязательными боссами 100 камней, два призыва; где боссы сами дают 100 — ещё 50. Необязательные боссы — сверх этого. */
  const RUN_STONES = 100, LONG_RUN_STONES = 50;
  function clearStones(dk) {
    const bosses = B.DUNGEONS[dk].rooms.filter(function (k) { return B.DUNGEON_LOOT[k]; }).length * BOSS_STONES;
    return bosses < RUN_STONES ? RUN_STONES - bosses : LONG_RUN_STONES;
  }
  /* Камни за поход, который закончила эта победа; гибель и выход их не дают. */
  function runStones(state) { return run && run.state === 'cleared' && run.rooms[run.rooms.length - 1] === state.encounter ? clearStones(run.dk) : 0; }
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
  function creditStoneDrop(state, forRun) {
    if (!state || state.test || state.result !== 'win' || !S.hero) return null;
    if (stoneDropReceipts.has(state)) return stoneDropReceipts.get(state);
    const receipt = { stones: 0, run: forRun || 0, saved: true, failed: false };
    stoneDropReceipts.set(state, receipt);
    const amount = rollStoneDrop(state) + (B.DUNGEON_LOOT[state.encounter] ? BOSS_STONES : 0) + receipt.run;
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
    return '<span>Камни призыва: <b>+' + receipt.stones + '</b>' + (receipt.run ? ', за прохождение ' + receipt.run : '') + '</span>' + (receipt.saved ? '' : '<p role="alert">Не удалось сохранить камни. Не закрывайте вкладку до успешного сохранения.</p>');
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
  /* Совет после поражения — несколько слов, без объяснений (владелец 2026-12-26: «такие тексты убивают погружение, минимизировать»). В одиночном задании — о самом герое, первое, что подходит: вышел раненым, вещи из сумки, зелье, уровень врагов. */
  function soloTip(state) {
    const h = S.hero, lv = hLevel('me'), foe = Math.max.apply(null, state.enemies.map(function (e) { return e.level || 0; }));
    const own = gearItems.filter(function (i) { return bagItemCount(h, i) > 0 && canEquipQuestGear(h, i) && gearSlotReady(i) && (i.requiredLevel || 0) <= lv; });
    if (vitalsEntered < 0.7) return 'Ты был ранен: здоровья ' + Math.round(vitalsEntered * 100) + '%';
    const off = gearItemIn(h, 'offhand'), hand = { warrior: 'mainhand', paladin: 'mainhand', rogue: 'mainhand', hunter: 'ranged' }[h.cls], held = hand && gearItemIn(h, hand); /* остальные бьют заклинаниями */
    const arms = hand && own.filter(function (i) { return gearKeyAllowed(h, i, hand) && !(hand === 'mainhand' && i.twoHand && off) && itemDps(i) > (held ? itemDps(held) : 0) * 1.05 && gearBetterKeys(h, i, false, true).indexOf(hand) !== -1; }).sort(function (a, b) { return itemDps(b) - itemDps(a); })[0];
    if (arms) return 'В сумке оружие сильнее: «' + arms.name + '»';
    if (!(off && off.shield) && own.some(function (i) { return i.shield; })) return styleItems('shield') ? 'В сумке есть щит' : 'К щиту нужно одноручное оружие';
    const bare = own.find(function (i) { const key = !i.weaponType && !i.shield && gearDefaultKey(h, i); return key && gearKeyFree(h, key); });
    if (bare) return 'Не надето: «' + bare.name + '»';
    if (!heroSlots().some(function (id) { const i = consumableItem(id); return i && i.consumable.health && inventoryCount(h.items, id); }) && gearItems.some(function (i) { return i.consumable && i.consumable.health && inventoryCount(h.items, i.id) > 0 && !consumableWhy(i); })) return 'В сумке есть лечебное зелье';
    if (foe > lv + 1) return 'Враги выше на ' + (foe - lv) + ' ур.';
    return state.enrageStacks > 0 ? 'Враги впали в ярость' : '';
  }
  /* Друид проиграл один не медведем (владелец 2027-01-01): сам в медведя он не уходит, под советом — кнопка медведя. */
  function bearFix() {
    if (S.hero.cls !== 'druid' || hLevel('me') < B.druidClassic.FERAL.bearLevel || !beastOpen('bear') || armsLoadout('me').neutralTraining) return null;
    const cat = specKey('me') === 'cat'; return cat ? hLevel('me') >= CAT_FORM_LEVEL ? { form: 'bear', text: 'Сменить облик на медведя' } : null : specKey('me') === 'bear' || formPick('me') === 'bear' ? null : { form: 'bear', prep: true, text: 'Драться медведем' };
  }
  /* Отряд: первая из причин, которую видно по самому бою (владелец 2026-12-26: «после проигрыша лучше показывать советы»). fix — замена, которая её убирает:
     { add, out, text }, кнопка под советом. */
  function defeatTip(state) {
    if (!run && S.hero && (S.amb ? !S.amb.group : (B.ENCOUNTERS[state.encounter] || {}).size === 1)) { const fix = bearFix(), text = S.amb ? '' : soloTip(state); return S.amb && !fix ? null : { text: fix ? [text, 'Медведь крепче: больше брони и здоровья'].filter(Boolean).join('. ') : text, fix: fix }; }
    const team = state.heroes.filter(function (h) { return !h.dummy; }), of = function (role) { return team.filter(function (h) { return h.role === role; }); };
    const tanks = of('tank'), heals = of('heal'), first = bdDeaths[0], fell = first && team.find(function (h) { return h.id === first.id; }), lv = hLevel('me'), foe = Math.max.apply(null, state.enemies.map(function (e) { return e.level || 0; }));
    const tip = function (text, fix) { return { text: text, fix: fix }; };
    if (!S.hero) return null;
    if (vitalsEntered < 0.7 && (!run || state.encounter === run.rooms[0])) return tip('Отряд был ранен: здоровья ' + Math.round(vitalsEntered * 100) + '%');
    if (!heals.length) return tip('Не было лекаря', teamFix('heal'));
    if (!tanks.length) return tip('Не было танка', teamFix('tank'));
    if (foe > lv + 1) return tip('Враги выше на ' + (foe - lv) + ' ур.'); /* раньше гибели и маны: они — следствие */
    if (heals.length === 1 && fell === heals[0]) return tip('Первым погиб лекарь');
    const dry = heals.find(function (h) { return h.maxMana && h.mana < h.maxMana * 0.1; });
    if (dry) return tip('У лекаря кончилась мана', teamFix('heal', dry));
    if (fell && fell.role === 'tank') return tip('Первым погиб танк', teamFix('tank', fell));
    if (state.enrageStacks > 0) return tip('Враги впали в ярость', tanks.length > 1 || heals.length > 1 ? teamFix('dd') : null);
    return null;
  }
  /* Кем исправить состав: самый сильный свободный спутник роли. weak — кого он сменит (только если сильнее его); иначе свободное место,
     слабейший боец или второй танк или лекарь. Герой остаётся всегда. */
  function teamFix(role, weak) {
    const go = battleParty(), ok = rosterKeys(), own = S.party.concat(Object.keys(S.hero.tav && S.hero.tav.coll || {}));
    const free = own.filter(function (k, i) { return own.indexOf(k) === i && go.indexOf(k) === -1 && ok.indexOf(k) !== -1 && clsOf(k) && fightRole(k) === role; }).sort(function (a, b) { return hLevel(b) - hLevel(a); }).slice(0, 12);
    if (!free.length || weak && weak.pkey === 'me') return null;
    const keys = go.concat(free), heroes = partyHeroes(keys), power = function (k) { return unitPower(heroes[keys.indexOf(k)]); }, best = function (list) { return list.slice().sort(function (a, b) { return power(b) - power(a); }); };
    const add = best(free)[0]; let out = weak ? weak.pkey : null;
    if (weak && power(add) <= power(out)) return null;
    if (!weak && go.length >= fightCap()) {
      const mates = best(go.filter(function (k) { return k !== 'me'; })).reverse(), twin = function (k) { return go.filter(function (x) { return fightRole(x) === fightRole(k); }).length > 1; };
      out = role !== 'dd' && mates.find(function (k) { return fightRole(k) === 'dd'; }) || mates.find(function (k) { return fightRole(k) !== 'dd' && twin(k); }); if (!out) return null;
    }
    return { add: add, out: out, text: 'Взять: ' + heroName(add) + ', ' + RN[role].toLowerCase() + ' ' + hLevel(add) + ' ур.' + (out ? ' Вместо: ' + heroName(out) : '') };
  }
  /* Задание меньше полного отряда — замена только для него (070), иначе — в самом отряде. */
  function teamFixDo(fix) {
    if (fix.prep) { setPrep('me', 'form', fix.form); return 'Облик: ' + FERAL_FORMS[fix.form].toLowerCase(); }
    if (fix.form) { feralFormSet(fix.form); return specKey('me') === fix.form ? 'Облик: ' + FERAL_FORMS[fix.form].toLowerCase() : 'Облик сменить не удалось'; }
    const go = battleParty(), keys = fix.out ? go.map(function (k) { return k === fix.out ? fix.add : k; }) : go.concat(fix.add), own = fightCap() < LIMIT;
    if (own) questPickSet(keys); else { S.party = keys; if (fix.out) azLeft(fix.out); save(); }
    return (own ? 'На это задание пойдут: ' : 'Теперь в отряде: ') + fightersText(battleParty()) + '.';
  }
  /* Гибели героя в этом бою изнашивают надетое один раз: в итогах или когда ушли посреди боя (220). */
  function battleWear(state) {
    const me = state && !state.test && S.hero && state.heroes.find(function (h) { return h.pkey === 'me'; }), falls = me && me.falls || 0; if (!falls) return '';
    me.falls = 0; const text = gearFall(S.hero, falls); if (text) save(); return text;
  }
  function finish() {
    clearTimeout(timer);
    barFinish(); renderPull();
    if (st.test) { finishTest(); return; }
    endBuffs(st); /* гибель героя снимает свитки и еду (184) */
    const win = st.result === 'win', xpBefore = S.hero && S.hero.hxp.me || 0;
    const worn = battleWear(st), moneyBefore = S.money;
    const dungeonRoom = run ? settleDungeonRoom(st) : null;
    soundAid(!run || run.state !== 'between' ? vitalsAfterBattle(st) : run.aid); /* здоровье и мана остаются (186) */
    if (typeof settleFightCharges === 'function' && settleFightCharges(st)) { try { save(); } catch (_) {} }
    const battleCoins = creditBattleCoins(st, dungeonRoom);
    const worldDrop = creditWorldDrop(st);
    const stoneDrop = creditStoneDrop(st, runStones(st));
    rareWon(st);
    const aliveN = st.heroes.filter(function (h) { return h.hp > 0; }).length;
    const tip = win ? null : defeatTip(st);
    const qDone = !S.amb && (!run || run.state === 'cleared') && qState(S.enc) === 1 && (st.questK ? questFinishKills(st) : win && recordQuestVictory(S.enc,st)); /* owner 2026-12-05: убийства засчитаны и при поражении */
    if (qDone) setQ(S.enc, 2);
    const xp = (S.hero && S.hero.hxp.me || 0) - xpBefore; /* сколько герой получил за этот бой; награда задания — при сдаче */
    let dropTxt = '';
    QUESTS.forEach(function (dq) { if (qDone && dq.drop === S.enc && qState(dq.k) === 0) { setQ(dq.k, 2); dropTxt = 'С гнолла выпал график сбора золота: квест «' + encOf(dq.k).name + '» взят, его сдают в Златоземье.'; } });
    let ambTxt = '';
    if (S.amb && win) { const ae = B.ENCOUNTERS.ambush, acu = rollCoins(st, []), ar = giveXp(ae); S.money += acu; syncLevel(); save(); ambTxt = (S.amb.sneak ? 'Враги побеждены: +' : 'Засада отбита: +') + ar.main + ' опыта' + restGainText(ar.rest) + (acu ? ', +' + moneyTxt(acu) : '') + '. Путь свободен.'; }
    $('skillbar').innerHTML = ''; $('cast').hidden = true; logOpen(false);
    if (win) lootSound(battleCoins || S.money > moneyBefore, [dmReceipt(st), worldDrop].filter(Boolean).flatMap(function (r) { return r.items; }));
    const all = st.heroes.length, fight = !S.amb && B.ENCOUNTERS[st.encounter], tail = tailHtml(), between = !!run && run.state === 'between', questTxt = dungeonQuestText(st);
    const gain = (S.amb ? '' : xp ? '<span>Опыт за бой: <b>' + xp + '</b>' + restGainText(st.restXp) + '</span>' : win ? '<span>Опыта за бой нет</span>' : '') + battleCoinsHtml(battleCoins) + stoneDropHtml(stoneDrop);
    resultShow(win ? 'Победа' : 'Поражение',
      '<p>' + [fight ? esc(fight.name) : '', between ? run.kills + ' из ' + run.rooms.length : '', all < 2 || aliveN === all ? '' : aliveN ? 'выжили ' + aliveN + ' из ' + all : 'никто не выжил', between ? '' : 'бой ' + secTxt(Math.round(st.sec || 0))].filter(Boolean).join(' · ') + '</p>' +
      (gain ? '<div class="res-gain">' + gain + '</div>' : '') +
      givenHtml(st) + [ambTxt, worn, tip && tip.text, qDone ? 'Задание выполнено' : '', dropTxt].filter(Boolean).map(function (x) { return '<p class="hint">' + esc(x) + '</p>'; }).join('') + (tip && tip.fix ? '<div class="row res-fix"><button type="button" class="btn" id="teamfix">' + esc(tip.fix.text) + '</button></div>' : '') +
      (questTxt ? '<p class="hint res-quest">' + esc(questTxt) + '</p>' : '') + lootBoxHtml([dmReceipt(st), worldDrop]) + bdDeathsHtml() +
      (between ? '' : vitalsHtml('after') + mendPlace() + (win && !run ? '<div class="res-slots">' + slotRow(true) + '</div>' : '')) + tail[0], tail[1],
      (tail[2] || '') + FIGHT_TOOLS() + (tail[3] || ''));
    if (tip && tip.fix) $('teamfix').onclick = function () { const p = document.createElement('p'); p.className = 'hint'; p.setAttribute('role', 'status'); p.innerHTML = teamFixDo(tip.fix); this.parentElement.replaceWith(p); };
  }
  /* Статистика и журнал боя — своё большое окно поверх итогов: закрывают касание мимо, крестик и Escape (владелец 2026-12-29: «выводить отдельно поверх своим и закрывать
     тапом вне окна»). Журнал открывается с конца: там видно, от чего бой проигран. Пока читают, поход дальше сам не идёт (dmGearPause, 220). */
  let fightSheetFrom = null;
  function fightSheet(what, from) {
    const log = what === 'log', body = $('fightsheet-body'); dmGearPause(); fightSheetFrom = from;
    $('fightsheet-name').textContent = log ? 'Журнал боя' : 'Статистика';
    body.innerHTML = log ? '<div class="res-log fightlog">' + logHtml(lines, true) + '</div>' : '<div id="az-sum">' + bdMeterHtml() + '</div>';
    $('fightsheet').hidden = false; body.scrollTop = log ? body.scrollHeight : 0; body.focus({ preventScroll: true });
  }
  function fightSheetClose() {
    if ($('fightsheet').hidden) return;
    $('fightsheet').hidden = true; $('fightsheet-body').innerHTML = ''; if (fightSheetFrom && fightSheetFrom.isConnected) fightSheetFrom.focus({ preventScroll: true }); fightSheetFrom = null;
  }
  /* Окно итогов: табличка на рамке, середина прокручивается, кнопки всегда внизу. tools — строка значков с подписями вместо кнопок, как микроменю WoW
     (владелец 2026-12-31: «овер дохрена кнопок… может, вместо кнопок как-то ещё»); большой кнопкой остаётся только следующий шаг. */
  function resTool(icon, label, attrs) { return '<button type="button" class="res-tool" ' + attrs + '><img src="' + esc(azItemIconSrc(icon)) + '" alt=""><small>' + esc(label) + '</small></button>'; }
  function resToolText(id, text) { const el = $(id) && $(id).querySelector('small'); if (el && el.textContent !== text) el.textContent = text; }
  const FIGHT_TOOLS = function () { return resTool('inv_misc_spyglass_03', 'Статистика', 'data-fight-more="stats"') + resTool('inv_misc_book_09', 'Журнал', 'data-fight-more="log"'); };
  function resultShow(title, body, buttons, tools) {
    $('result').innerHTML = '<h2 class="ui-title">' + title + '</h2><div class="res-body">' + body + '</div>' + (tools ? '<div class="res-more">' + tools + '</div>' : '') + '<div class="btns">' + buttons + '</div>';
    $('result').hidden = false; fightOver(); vitalsRefresh($('result'));
    bindTail();
  }

