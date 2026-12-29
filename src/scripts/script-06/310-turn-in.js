  function questItemReceipt(before, after) {
    return gearItems.map(function (item) {
      const count = Math.max(0, (+after[item.id] || 0) - (+before[item.id] || 0));
      return Number.isSafeInteger(count) && count > 0 ? { item: item, count: count } : null;
    }).filter(Boolean);
  }
  function lootStacks(list) { /* одинаковые вещи — одной строкой */
    const by = new Map();
    list.forEach(function (e) { const o = by.get(e.item.id); if (o) o.count += e.count; else by.set(e.item.id, { item: e.item, count: e.count }); });
    return Array.from(by.values());
  }
  /* Вещь добычи, которая уже в сумке: касание открывает её карточку в «Экипировке», у вещи лучше надетой — чем лучше и кнопка «Надеть» (касания — lootTap, 360).
     fail — что пошло не так при надевании. */
  function lootRowHtml(item, count, fail) {
    const key = gearWearKey(S.hero, item), old = key && gearReplaced(S.hero, key), on = !key && azGearRemoving(S.hero, item), mark = gearMark(S.hero, item);
    const gives = key ? gearDiff(item, old || {}) : [];
    if (key && !old && itemDps(item)) gives.unshift({ label: 'Урон в секунду', value: '+' + itemDps(item).toFixed(1).replace('.', ',') }); /* в пустую ячейку: сравнивать не с чем */
    const note = fail ? '<small class="r" role="alert">' + esc(fail) + '</small>' : on ? '<small class="g">Надето</small>' : !key ? '' :
      gives.length ? '<small>' + gives.map(function (d) { return esc(d.label.replace('Урон в секунду', 'Урон/с') + ' ' + d.value).replace(/ /g, '\u00a0'); }).join(' · ') + '</small>' : '';
    return '<div class="ui-item' + (key || on ? ' ui-item-act' : '') + '" data-loot="' + item.id + '" data-count="' + count + '"><button type="button" class="ui-item-row" data-loot-open aria-label="' + esc(item.name) + (count > 1 ? ', ' + count + ' шт.' : '') + (on ? ', надето' : '') + (GEAR_MARK[mark] || '') + ': открыть в сумке">' +
      '<span class="ui-slot">' + azItemIconHtml(item) + gearMarkHtml(mark) + (count > 1 ? '<small>' + count + '</small>' : '') + '</span><span class="ui-name"><b style="color:' + (/^#[0-9a-f]{6}$/i.test(item.color || '') ? item.color : '#ffffff') + '">' + esc(item.name) + '</b>' + note + '</span></button>' +
      (key ? '<button type="button" class="btn" data-loot-wear aria-label="Надеть: ' + esc(item.name) + '">Надеть</button>' : '') + '</div>';
  }
  /* Порядок строк добычи: что стоит надеть, потом остальные вещи, потом сырьё и хлам; внутри — редкие выше. */
  function lootRank(item) { return (gearWearKey(S.hero, item) ? 20 : item.slot ? 10 : 0) + ['#9d9d9d', '#ffffff', '#1eff00', '#0070dd', '#a335ee'].indexOf(item.color); }
  /* Добыча боя (или награда задания) одним списком — с врагов и с босса вместе. most — сколько строк показать (в уведомлении). */
  function lootBoxHtml(receipts, title, most) {
    const got = receipts.filter(Boolean), items = lootStacks(got.flatMap(function (r) { return r.items; }));
    const alerts = (got.some(function (r) { return r.failed; }) ? '<p role="alert">Не удалось добавить часть добычи в сумку.</p>' : '') +
      (got.some(function (r) { return !r.saved; }) ? '<p role="alert">Не удалось сохранить добычу. Не закрывайте игру.</p>' : '');
    items.sort(function (a, b) { return lootRank(b.item) - lootRank(a.item); });
    const shown = most ? items.slice(0, most) : items;
    return items.length || alerts ? '<section class="az-loot-receipt">' + (items.length ? '<h3>' + (title || 'Добыча') + '</h3><div class="ui-items">' + shown.map(function (e) { return lootRowHtml(e.item, e.count); }).join('') + '</div>' + (shown.length < items.length ? '<p>Ещё ' + (items.length - shown.length) + '</p>' : '') : '') + alerts + '</section>' : '';
  }
  function questRewardEncounter(k) {
    const encounter = encOf(k);
    return isDungeon(k) || encounter && encounter.type === 'dungeon' ? Object.assign({}, encounter, { rooms: null, type: 'talk', size: 1, classicXp: B.CLASSIC_QUEST_XP[k] }) : encounter; /* 2026-12-10: опыт квеста Classic (2600) */
  }
  function turnIn(k) {
    const C = elwynnGatherCfg(k);
    if (!C || C.key !== k) return legacyGatherTurnIn(k);
    const hero = S.hero;
    if (!hero || qState(k) !== 2) return;
    if (elwynnGatherState(k).pending >= 0 || elwynnGatherHave(k) < C.count) { hero.q[k] = 1; save(); renderMap(); elwynnGatherMsg(C.msg.needA + C.count + C.msg.needB + elwynnGatherHave(k) + '.'); return; }
    const before = Object.assign({}, hero.items || {}), left = elwynnGatherHave(k) - C.count;
    hero.items = Object.assign({}, hero.items || {});
    if (left > 0) hero.items[C.item] = left; else delete hero.items[C.item];
    legacyGatherTurnIn(k);
    if (qState(k) !== 3) { hero.items = before; save(); return; }
    elwynnGatherSetState(0, -1, k); save();
  }
  function legacyGatherTurnIn(k) {
    if (runQuestAction(k, true)) return;
    const turnQ=QUESTS[qIdx(k)];if(!turnQ||qState(k)!==2)return;if(turnQ.goalGate&&!questKillsDone(turnQ))return;/* сбор уже проверен и забран в turnIn */
    if(S.hero?.qprog?.['az_test_paid:'+k]?.[0]===1&&!turnQ.rep){const previous=S.hero.q[k];S.hero.q[k]=3;if(save()!==true){S.hero.q[k]=previous;tvToast('Не удалось сохранить сдачу. Повторите позже.',6500);return;}S.qopen=false;renderHead();renderMap();tvToast('Тест: задание сдано повторно без одноразовых наград.',4200);return;} const questGear=resolveQuestGear(S.hero,k);
    if(questGear===false){/* LOOT-01: награду выбирают сами — и при автоматической сдаче (разговор на месте, сопровождение) открываем карточку квеста с выбором */if(S.qsel!==k||!S.qopen){S.qsel=k;S.qopen=true;renderMap();}else renderJournal();return;}
    const questItemsBefore = Object.assign({}, S.hero.items || {});
    /* LOOT-01: выбранная вещь и все постоянные награды Classic попадают в сумку вместе; не вошла хоть одна — ничего не выдано, квест не сдан. */
    const questGrants=(questGear?[{item:questGear,count:1}]:[]).concat(questFixedRewards(k));
    if(!questGrants.every(entry=>addInventoryItem(S.hero,entry.item.id,entry.count))){S.hero.items=questItemsBefore;tvToast('Не удалось добавить награду в сумку. Квест не сдан.',6500);return;}

    questSound();
    const e = encOf(k), cu = qMoney(k), r = giveXp(questRewardEncounter(k));
    const dq = QUESTS[qIdx(k)];
    S.money += cu;
    const stR = qStones(k), tv = tavOf();
    const stBefore = tv ? tv.st : 0;
    if (tv && stR) tv.st += stR;
    if (dq.rep) { S.hero.rep = S.hero.rep || {}; S.hero.rep[k] = qRepN(k) + 1; setQ(k, 0); } else questTeaches(k, function () { setQ(k, 3); });
    const questItemsReceived = questItemReceipt(questItemsBefore, S.hero.items || {});
    syncLevel(); const questRewardSaved = save() === true;
    S.qsel = null; /* владелец 2026-12-05: после сдачи выбран верхний квест журнала (самый лёгкий, групповые ниже) — выбирает renderMap, а не первый по порядку QUESTS */
    S.qopen = false;
    renderHead(); renderMap();
    const pl = function (n) { const a = n % 100, b = n % 10; return n + (a > 10 && a < 15 ? ' героев' : b === 1 ? ' герой' : b > 1 && b < 5 ? ' героя' : ' героев'); };
    $('jmsg').textContent = ''; $('jmsg').classList.remove('ok');
    tvToast('✔ Квест сдан<br>+' + r.main + ' опыта' + (cu ? ' · +' + moneyHtml(cu) : '') + (e.res ? '<br>Ресурсы +' + e.res : '') + (stR ? '<br>' + gameIcon('stone') + ' +' + stR + ' камней призыва' : '') + lootBoxHtml([{ items: questItemsReceived, saved: true }], 'Награда', 3) + (r.mainUp ? '<br>Новый уровень: ' + r.mainUp : '') + (tv && stR && stBefore < PULL_COST && tv.st >= PULL_COST ? '<br>Хватает на призыв героя ' + gameIcon('tavern') : '') + (questRewardSaved ? '' : '<br>Не удалось сохранить награду. Не закрывайте вкладку до успешного сохранения.'), questItemsReceived.length || !questRewardSaved ? 6500 : 4200, questItemsReceived.length ? [] : null); /* с вещами уведомление ловит касания (lootTap, 360) */
  }
