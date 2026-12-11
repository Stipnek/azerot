  function questItemReceipt(before, after) {
    return gearItems.map(function (item) {
      const count = Math.max(0, (+after[item.id] || 0) - (+before[item.id] || 0));
      return Number.isSafeInteger(count) && count > 0 ? { item: item, count: count } : null;
    }).filter(Boolean);
  }
  function azItemReceiptHtml(item,count,compact=false) {
    const color=/^#[0-9a-f]{6}$/i.test(item.color||'')?item.color:'#ffffff';
    const paths={feet:'M8 4h11v13l7 4v6H5v-8h3z',chest:'M9 4 4 8l3 8 4-2v13h10V14l4 2 3-8-5-4-4 4h-6z',legs:'M7 5h18v22h-7l-2-13-2 13H7z',head:'M5 18v-5a11 11 0 0 1 22 0v5l-5 3v7l-6-3-6 3v-7z'};
    const path=item.iconPath||paths[item.slot];
    const image=item.icon&&typeof azItemIconSrc==='function'?`<img src='${esc(azItemIconSrc(item.icon))}' width='38' height='38' alt='' aria-hidden='true' decoding='async'>`:path?`<svg width='38' height='38' viewBox='0 0 32 32' aria-hidden='true'><path d='${esc(path)}' fill='#bba47b' stroke='#f5d79d' stroke-width='1'/></svg>`:`<span aria-hidden='true'>?</span>`;
    const material={cloth:'Ткань',leather:'Кожа',mail:'Кольчуга',plate:'Латы'}[item.armorType||String(item.questProfile||'').split(':')[0]];
    const stats=[['armorFlat','Броня'],['stamina','Выносливость'],['strength','Сила'],['agility','Ловкость'],['intellect','Интеллект']].filter(pair=>item[pair[0]]).map(pair=>pair[1]+' +'+item[pair[0]]);
    const detail=[material,item.label,item.requiredLevel?'Требуется уровень '+item.requiredLevel:''].filter(Boolean).join(' · ');
    if(compact) return `<details class='az-quest-item-compact' style='display:block;min-width:0;margin:8px 0;padding:8px;background:#191c20;border:1px solid #635b4b;border-radius:7px;text-align:left;color:#f5ead4;box-sizing:border-box'><summary style='display:grid;grid-template-columns:44px minmax(0,1fr);gap:8px;align-items:center;cursor:pointer;min-height:44px;list-style:none'><span style='position:relative;display:grid;place-items:center;width:44px;height:44px;box-sizing:border-box;border:2px solid ${color};border-radius:5px;background:#101215'>${image}<small style='position:absolute;right:1px;bottom:0;background:#101215;color:#fff;padding:0 2px'>×${esc(String(count))}</small></span><span style='min-width:0'><strong style='display:block;color:${color};font-size:14px;line-height:1.35;white-space:normal;word-break:normal;overflow-wrap:break-word'>${esc(item.name)}</strong><small style='display:block;color:#ded4c0'>Подробнее</small></span></summary><div class='az-quest-item-details' style='margin-top:8px;line-height:1.4;overflow-wrap:break-word'>${esc(detail)}<br>${esc(stats.join(' · '))}</div></details>`;
    return `<div class='az-item-receipt' style='display:grid;grid-template-columns:56px minmax(0,1fr);gap:12px;align-items:start;padding:12px;margin:8px 0;background:#191c20;border:1px solid #635b4b;border-radius:7px;color:#f5ead4;text-align:left;box-sizing:border-box;max-width:100%'><span style='position:relative;display:grid;place-items:center;box-sizing:border-box;width:56px;height:56px;background:#101215;border:2px solid ${color};border-radius:5px;box-shadow:inset 0 0 0 2px #0008;color:#f5ead4'>${image}<small style='position:absolute;right:2px;bottom:1px;padding:0 3px;background:#101215;color:#fff;font-size:12px;line-height:16px'>×${esc(String(count))}</small></span><span style='min-width:0;overflow-wrap:anywhere'><strong style='display:block;color:${color};font-size:1rem;line-height:1.35;text-shadow:none;margin:0 0 4px'>${esc(item.name)}</strong><small style='display:block;color:#ded4c0;line-height:1.4'>${esc(detail)}</small><small style='display:block;color:#ded4c0;line-height:1.4'>${esc(stats.join(' · '))}</small></span></div>`;
  }
  function questItemReceiptHtml(receipt) {
    if (!receipt.length) return '';
    return '<div class="box az-quest-receipt" style="width:min(360px,calc(100vw - 48px));box-sizing:border-box;max-width:none;text-align:left" aria-label="Полученные предметы"><b>Получено в сумку</b><ul style="padding:0;margin:8px 0 0;list-style:none">' + receipt.map(function (entry) {
      const item = entry.item, stats = [];
      if (item.armorFlat) stats.push('Броня +' + item.armorFlat);
      if (item.stamina) stats.push('Выносливость +' + item.stamina);
      if (item.strength) stats.push('Сила +' + item.strength);
      if (item.agility) stats.push('Ловкость +' + item.agility);
      if (item.intellect) stats.push('Интеллект +' + item.intellect);
      return '<li style=list-style:none;padding:0>' + azItemReceiptHtml(item, entry.count, true) + '</li>';
    }).join('') + '</ul></div>';
  }
  function questRewardEncounter(k) {
    const encounter = encOf(k);
    return k === 'dungeon:deadmines' ? Object.assign({}, encounter, { rooms: null, type: 'talk', size: 1, classicXp: B.CLASSIC_QUEST_XP[k] }) : encounter; /* 2026-12-10: опыт квеста Classic (2600) */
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
    if(k==='tutorial_hire'){tavOpen();return;}if(k==='tutorial_party'){completeTutorialParty();if(!qDone(k))showWorld('party');return;}
    const turnQ=QUESTS[qIdx(k)];if(!turnQ||qState(k)!==2)return;if(turnQ.goalGate&&!questGoalsDone(turnQ))return;
    if(S.hero?.qprog?.['az_test_paid:'+k]?.[0]===1&&!turnQ.daily&&!turnQ.rep){const previous=S.hero.q[k];S.hero.q[k]=3;if(save()!==true){S.hero.q[k]=previous;tvToast('Не удалось сохранить сдачу. Повторите позже.',6500);return;}S.qopen=false;renderHead();renderMap();tvToast('Тест: задание сдано повторно без одноразовых наград.',4200);return;} const questGear=resolveQuestGear(S.hero,k);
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
    if (dq.daily) { S.hero.dly[k] = Date.now() + DAY; setQ(k, 0); if (e.res) S.hero.res = (S.hero.res || 0) + e.res; } else if (dq.rep) { S.hero.rep = S.hero.rep || {}; S.hero.rep[k] = qRepN(k) + 1; setQ(k, 0); } else setQ(k, 3);
    const questItemsReceived = questItemReceipt(questItemsBefore, S.hero.items || {});
    syncLevel(); const questRewardSaved = save() === true;
    S.qsel = null; /* владелец 2026-12-05: после сдачи выбран верхний квест журнала (самый лёгкий, групповые ниже) — выбирает renderMap, а не первый по порядку QUESTS */
    S.qopen = false;
    renderHead(); renderMap();
    const pl = function (n) { const a = n % 100, b = n % 10; return n + (a > 10 && a < 15 ? ' героев' : b === 1 ? ' герой' : b > 1 && b < 5 ? ' героя' : ' героев'); };
    $('jmsg').textContent = ''; $('jmsg').classList.remove('ok');
    tvToast('✔ Квест сдан<br>+' + r.main + ' опыта · +' + moneyHtml(cu) + (e.res ? '<br>Ресурсы +' + e.res : '') + (stR ? '<br>💎 +' + stR + ' камней призыва' : '') + questItemReceiptHtml(questItemsReceived) + (r.mainUp ? '<br>Новый уровень: ' + r.mainUp : '') + (tv && stR && stBefore < PULL_COST && tv.st >= PULL_COST ? '<br>Хватает на призыв героя: загляни в таверну 🍺' : '') + (questRewardSaved ? '' : '<br>Не удалось сохранить награду. Не закрывайте вкладку до успешного сохранения.'), questItemsReceived.length || !questRewardSaved ? 6500 : 4200);
  }
