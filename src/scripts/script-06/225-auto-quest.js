  /* «Авто» у одиночного или группового задания с врагами (владелец 2026-12-29: «выбираешь условия, при которых мы фармим этот квест, пока он не закончен»):
     бой за боем, пока цели не выполнены. Между боями герой делает то же, что сделал бы игрок, и теми же дорогами и окнами игры: ждёт здоровье и ману,
     идёт за едой и водой, после гибели бежит к телу. Условия — S.autoRules (список — AUTO_RULES, 060), одни на устройство. Само авто живёт до перезагрузки: autoQuest = { k, hero, note, ... }.
     Подземелье, пройденное хоть раз (владелец 2026-12-29: «авто проход инста, когда 1 раз пройден»), — так же, забег за забегом: комнаты ведёт авто похода (220),
     между забегами — здоровье, мана, еда и вода; гибель отряда — остановка.
     Любое касание экрана, кроме «Пулла», его выключает (autoTap), как и своя дорога и «Выйти» из боя. */
  const AUTO_LOOK = 3, AUTO_DEATHS = 3, AUTO_PACKS = 4, AUTO_QUEST_ONLY = ['rise', 'turn']; /* секунд на добычу; гибелей подряд до остановки; пачек по 5 за раз */
  let autoQuest = null;
  function cleanAutoRules(r) { const out = {}; AUTO_RULES.forEach(function (x) { out[x[0]] = r && typeof r[x[0]] === 'boolean' ? r[x[0]] : x[2]; }); return out; }
  function autoFits(k) {
    if (isDungeon(k)) return !!(S.hero && B.DUNGEONS[k.slice(8)] && wasCleared(k.slice(8)));
    const q = QUESTS[qIdx(k)];
    return !!(S.hero && q && q.goals && q.goals.length && !q.dungeon && !q.tutorial && !ESCORT[k] && !QUEST_ACTIONS[q.action] && qState(k) === 1 && !questKillsDone(q));
  }
  function autoOff(text) {
    if (!autoQuest) return;
    autoQuest = null; const cap = $('autocap'); if (cap) cap.remove();
    const stat = $('autostat'); if (stat) { stat.textContent = text || 'Авто остановлено'; const b = $('autostop'); if (b) { b.id = 'nextfight'; b.textContent = 'Следующий бой'; b.hidden = !questNextFight(); } }
    else if (text) tvToast(text);
  }
  /* Действие самого авто: дорога, которую оно начало, его не выключает (autoTravel зовёт travel, 280). */
  function autoDo(fn) { autoQuest.own = true; try { fn(); } finally { if (autoQuest) autoQuest.own = false; } }
  function autoTravel() { if (autoQuest && !autoQuest.own) autoOff('Авто остановлено'); }
  function autoTail() { return autoQuest ? '<p class="hint" id="autostat" role="status">Авто</p>' : ''; }
  function autoSheet(k) {
    S.autoRules = cleanAutoRules(S.autoRules); const dungeon = isDungeon(k), mana = partyHeroes(dungeon ? S.party : battleParty()).some(function (h) { return h.maxMana; });
    $('autobody').innerHTML = '<h3 class="ui-title">Авто: ' + esc(encOf(k).name) + '</h3>' + AUTO_RULES.filter(function (r) { return (r[0] !== 'mana' || mana) && !(dungeon && AUTO_QUEST_ONLY.indexOf(r[0]) !== -1); }).map(function (r) {
      return '<label class="chk"><input type="checkbox" data-auto-rule="' + r[0] + '"' + (S.autoRules[r[0]] ? ' checked' : '') + '> ' + r[1] + '</label>';
    }).join('') + '<p class="hint">' + (dungeon ? 'Забег за забегом, пока не остановите. Гибель отряда — остановка.' : 'Бой за боем, пока цели не выполнены. ' + AUTO_DEATHS + ' гибели подряд — остановка.') + '</p><div class="row"><button class="go" id="autogo" data-k="' + esc(k) + '">Начать</button></div>';
    $('autosheet').hidden = false; $('autogo').focus({ preventScroll: true });
  }
  function autoClose() { $('autosheet').hidden = true; }
  function autoStart(k) {
    autoClose(); if (!autoFits(k) || !elwynnGatherFree() || S.trip || S.hero.spirit) return;
    autoQuest = { k: k, hero: S.hero.id, note: '', look: 0, deaths: 0 }; if (isDungeon(k)) S.enc = k; S.qopen = false; S.hub = null; renderMap(); autoTick();
  }
  function autoNote(text) {
    autoQuest.note = text; const stat = $('autostat');
    if (stat && !$('result').hidden) { if (stat.textContent !== text) stat.textContent = text; return; }
    let cap = $('autocap'); if (S.walk || S.amb || !text) { if (cap) cap.remove(); return; } /* в пути подпись и «Остановиться» — дорожные */
    if (!cap) { $('mapui').insertAdjacentHTML('beforeend', '<div class="wcap" id="autocap" role="status"><span></span> <button type="button" class="btn wskip" data-autostop>Остановить</button></div>'); cap = $('autocap'); }
    const s = cap.firstElementChild; if (s.textContent !== text) s.textContent = text;
  }
  /* Самая сильная еда или вода торговца по уровню и деньгам; null — купить нечего или не на что. */
  function autoGoods(kind) { return mealGoods(kind).filter(function (i) { return i.buy && i.buy[1] <= S.money; }).pop() || null; }
  function autoCell() { return heroSlots().findIndex(function (id) { return !id || !inventoryCount(S.hero.items, id) && !liveBuffs().some(function (b) { return b.id === id; }); }); }
  function autoNeeds() {
    const me = partyHeroes(['me'])[0], mage = mageLevel();
    return MEAL_KINDS.filter(function (kind) { return (kind !== 'mana' || me.maxMana) && !mealSpare(kind) && !(mage && B.recovery.conjured(mage, kind, hLevel('me'))) && (mealOf(kind) || autoCell() !== -1) && autoGoods(kind); }); /* некуда поставить — не покупает */
  }
  function autoBuy() {
    autoNeeds().forEach(function (kind) {
      const i = autoGoods(kind); if (!i) return;
      for (let n = 0; n < AUTO_PACKS && S.money >= i.buy[1]; n++) if (!buyVendorItem(S.hero, i.id).ok) break;
      if (!mealOf(kind)) putInSlot(autoCell(), i.id);
    });
    renderHead(); slotRefresh();
  }
  /* Чего ждём перед боем: '' — готовы. */
  function autoWait() {
    const r = S.autoRules, go = battleParty(), near = vitalsNow().filter(function (m) { return go.indexOf(m.key) !== -1 && !m.away; });
    const low = function (now, max) { return near.reduce(function (a, m) { return m[max] ? Math.min(a, m[now] / m[max]) : a; }, 1); }, hp = low('hp', 'maxHp'), mana = low('mana', 'maxMana'), pct = function (v) { return Math.floor(v * 100) + '%'; };
    return r.hp && hp < 0.999 ? 'Авто: здоровье ' + pct(hp) : r.mana && mana < 0.999 ? 'Авто: мана ' + pct(mana) : '';
  }
  function autoBlocked() {
    const ns = $('az-newskill'); if (ns && !ns.hidden && ++autoQuest.look > 2 * AUTO_LOOK) { ns.hidden = true; autoQuest.look = 0; } /* новое умение показано — дальше */
    return autoBusy();
  }
  function autoBusy() {
    return !!document.querySelector('dialog[open], .qsheet:not([hidden]), #pop:not([hidden]), #lvup.on, #az-newskill:not([hidden]), #az-hardcore:not([hidden]), #az-specpick:not([hidden])');
  }
  function autoTick() {
    const a = autoQuest; if (!a) return;
    if (!S.hero || S.hero.id !== a.hero || $('world').hidden && $('battle').hidden) { autoOff(); return; }
    const k = a.k, over = !!(st && st.over && !$('result').hidden);
    if (st && !over || run && (run.state === 'room' || run.state === 'between') || tavBusy) { a.look = 0; return; }
    if (autoBlocked()) return;
    if (run) { autoRunOver(); return; }
    if (over) {
      if (st.test) { autoOff(); return; }
      if (a.st !== st) { a.st = st; a.look = 0; a.deaths = st.result === 'win' ? 0 : a.deaths + 1; }
      if (st.result !== 'win') {
        if (!S.autoRules.rise || a.deaths >= AUTO_DEATHS) { autoOff(a.deaths >= AUTO_DEATHS ? 'Авто остановлено: гибелей подряд — ' + a.deaths : 'Авто остановлено: герой погиб'); return; }
        autoNote('Авто: возвращаемся к телу'); if (++a.look > AUTO_LOOK) autoDo(function () { if (stoneUp) stoneRise(); else toPrep(); }); return;
      }
      if (++a.look <= AUTO_LOOK) return;
      if (S.amb || !questNextFight() || S.autoRules.buy && autoNeeds().length) { autoDo(toPrep); return; }
    } else if (S.walk || S.trip || S.amb || S.hearth || S.escort || S.gatherBusy || S.hero.spirit) { autoNote(''); return; }
    if (!isDungeon(k) && (qState(k) !== 1 || questKillsDone(QUESTS[qIdx(k)]))) { autoDone(k); return; }
    if (S.autoRules.buy && autoNeeds().length) {
      if (townHere('Торговец')) autoBuy(); else { autoDo(function () { mapOnly(); travel(townNear('Торговец'), function () { if (autoQuest) autoBuy(); }, 'торговец'); }); return; }
    }
    const wait = autoWait(); if (wait) { autoNote(wait); return; }
    if (isDungeon(k)) { autoNote('Авто: следующий забег'); autoDo(function () { if (!enterDungeon(k.slice(8))) autoOff('Авто остановлено'); }); return; }
    autoNote('Авто: следующий бой'); S.qsel = k; S.enc = k; S.hub = null; S.rare = null;
    if (over) startBattle(); else autoDo(function () { goDo(k); });
  }
  /* Забег кончился: пройден — на карту, готовиться к следующему; отряд погиб или вышел — конец. */
  function autoRunOver() {
    if (run.state !== 'cleared') { autoOff('Авто остановлено' + (run.state === 'wipe' ? ': отряд погиб' : '')); return; }
    autoNote('Авто: следующий забег'); if (++autoQuest.look > AUTO_LOOK) { autoQuest.look = 0; autoDo(toPrep); }
  }
  /* Цели выполнены: сдать, если так выбрано, или сказать, что осталось. */
  function autoDone(k) {
    const ready = qState(k) === 2, turn = ready && S.autoRules.turn && questGearReady(k); autoOff(turn ? '' : ready ? 'Авто: задание готово' : 'Авто: враги побеждены');
    S.qsel = k; S.hub = null; if (turn) goTurn(k); else { S.qopen = true; renderMap(); }
  }
  /* Награду на выбор берёт игрок: авто сдаёт задание, только когда выбирать не из чего или уже выбрано. */
  function questGearReady(k) { return questGearOptions(S.hero, k).length < 2 || !!resolveQuestGear(S.hero, k); }
  $('autosheet').addEventListener('click', function (ev) {
    if (ev.target.id === 'autosheet' || ev.target.closest('#autoclose')) { autoClose(); return; }
    const go = ev.target.closest('#autogo'); if (go) autoStart(go.dataset.k);
  });
  $('autosheet').addEventListener('change', function (ev) { const r = ev.target.closest('[data-auto-rule]'); if (r) { S.autoRules[r.dataset.autoRule] = r.checked; save(); } });
  /* Касание куда угодно — автобой окончен (владелец 2026-12-29). Дорога к бою кончается с ним, начатый бой доигрывается; нажатая кнопка делает и своё дело.
     Перетаскивание карты — не касание. Safari не шлёт click с пустого места, поэтому там — отпущенный палец (pointerup); с кнопки — click: раньше него
     «Остановить авто» стала бы «Следующим боем». */
  const AUTO_PRESS = 'button, a, label, input, select, [role="button"]', AUTO_MOVE = 10;
  const AUTO_KEEP = '#pull, [data-speed]'; /* помощь автобою, а не отмена (владелец 2026-12-29): «Пулл» и скорость боя */
  let autoDown = null;
  function autoTap(target) {
    if (S.auto && run && !target.closest('#rauto, ' + AUTO_KEEP)) { autoSet(false); tvToast('Автобой окончен', 3000); } /* авто похода (220) */
    if (!autoQuest || target.closest(AUTO_KEEP)) return;
    autoOff('Автобой окончен'); tvToast('Автобой окончен', 3000); hearthStop();
    if (S.walk && S.walk.stop && !target.closest('[data-walkstop]')) S.walk.stop();
  }
  document.addEventListener('pointerdown', function (ev) { autoDown = { x: ev.clientX, y: ev.clientY }; }, true);
  document.addEventListener('pointerup', function (ev) {
    if (autoDown && ev.target.closest && !ev.target.closest(AUTO_PRESS) && Math.hypot(ev.clientX - autoDown.x, ev.clientY - autoDown.y) < AUTO_MOVE) autoTap(ev.target);
    autoDown = null;
  }, true);
  document.addEventListener('click', function (ev) {
    if (!ev.isTrusted || !ev.target.closest) return;
    const own = ev.target.closest('[data-autostop], #autostop'); if (own) ev.stopPropagation();
    if (ev.target.closest(AUTO_PRESS)) autoTap(ev.target);
  }, true);
  setInterval(autoTick, 1000);
