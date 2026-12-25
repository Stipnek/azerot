  /* Ячейки расходников главного героя (STAT-01 Э9; владелец 2026-12-24: «2 ячейки и 4 в подземелье», «нажимаешь плюсик, фон темнеет и появляется
     сумка, где все айтемы красные, недоступные, кроме расходников… можно прочитать, что делает расходник, и вставляешь»).
     hero.slots = [id ×4], 0 — пусто: один набор, чтобы не настраивать дважды (владелец 2026-12-24): в обычном бою работают первые две ячейки, в подземелье — все; запас ячейки — вся стопка вещи в сумке, кончилась — ячейка ждёт такую же.
     hero.buffs = [{ id, left }] — свитки и еда: left — на сколько ещё боёв хватит. Бой считается, когда начался; засады не считаются и новых баффов
     не начинают; гибель героя снимает всё (владелец 2026-12-12). hero.charges = { id: истрачено } — вещи с зарядами (мешок шариков).
     Что вещи делают в бою — B: 235. На полигоне и в пропуске забега расходники не действуют и не тратятся. */
  function consumableItem(id) { return id ? gearItems.find(function (i) { return i.id === id && i.consumable; }) || null : null; }
  function cleanSlots(h) {
    const list = h && Array.isArray(h.slots) ? h.slots : [];
    return Array.from({ length: B.CONSUMABLES.slots.dungeon }, function (_, n) { return consumableItem(list[n]) && list.indexOf(list[n]) === n ? list[n] : 0; });
  }
  function cleanBuffs(list) {
    const seen = {};
    return (Array.isArray(list) ? list : []).filter(function (b) {
      const i = b && consumableItem(b.id), g = i && i.consumable.type === 'buff' && i.consumable.group;
      if (!g || seen[g] || !Number.isInteger(b.left) || b.left < 0 || b.left > B.CONSUMABLES.buffBattles) return false;
      return (seen[g] = true);
    }).map(function (b) { return { id: b.id, left: b.left }; });
  }
  function cleanCharges(c) { const out = {}; Object.keys(c && typeof c === 'object' ? c : {}).forEach(function (id) { const i = consumableItem(+id), n = c[id]; if (i && i.consumable.charges && Number.isInteger(n) && n > 0 && n < i.consumable.charges) out[id] = n; }); return out; }
  function heroSlots(dungeon) { return cleanSlots(S.hero).slice(0, B.CONSUMABLES.slots[dungeon ? 'dungeon' : 'battle']); }
  /* Зачем нужна обычная еда и вода: второй отдых в подземелье без мага (dungeonSupplies, 180); что слабее товара торговца по уровню — уже не годится. */
  function mealWord(i) {
    const best = i.restores && mealBest(i.restores), what = i.restores === 'mana' ? 'это обычная вода' : 'это обычная еда';
    return what + (best && (i.requiredLevel || 1) < (best.requiredLevel || 1) ? '. Для отдыха в подземелье она уже слаба: продай торговцу.' : '. Отряд без мага сам возьмёт её на втором отдыхе в подземелье.');
  }
  /* Почему вещь нельзя вставить; пусто — можно. */
  function consumableWhy(i) {
    if (i.questItem) return 'В ячейку нельзя: это предмет задания.';
    if (!i.consumable) return 'В ячейку нельзя: ' + (i.kind === 'gear' ? 'это снаряжение.' : i.kind !== 'food' ? 'это не расходник.' : 'сюда идут зелья, свитки и еда с усилением, а ' + mealWord(i));
    if ((i.requiredLevel || 1) > hLevel('me')) return 'Нужен уровень ' + i.requiredLevel + '.';
    if (i.consumable.mana && !i.consumable.health && !(B.classic.mana(S.hero.cls, hLevel('me'), 0) > 0)) return 'У героя нет маны.';
    return '';
  }
  /* Когда и как вещь сработает — словами игры; что она делает, написано в описании Classic. */
  function consumableText(i) {
    const u = i.consumable, pct = Math.round(B.CONSUMABLES.below * 100) + '%', hurt = Math.round(B.CONSUMABLES.hurt * 100) + '%';
    if (u.type === 'potion') return 'Герой выпьет сам, когда ' + (u.health && u.mana ? 'здоровья или маны' : u.health ? 'здоровья' : 'маны') + ' меньше ' + pct + '. Не чаще раза в 2 минуты боя на все зелья.';
    if (u.type === 'buff') return 'Включится в начале боя: ' + B.consumableStats(u) + ' на ' + B.CONSUMABLES.buffBattles + ' боёв. Пропадает, если герой погиб.' + (u.group.indexOf('scroll:') === 0 ? ' С таким же баффом класса не складывается: действует сильнейший.' : '');
    return { bomb: 'Герой бросит сам, когда врагов двое и больше.', haste: 'Герой выпьет сам в трудном бою. Только для удара оружием вблизи. Делит восстановление с зельями.',
      acid: 'Герой применит сам к самому сильному врагу в трудном бою.', blur: 'Герой применит сам, когда здоровья меньше ' + hurt + ': самый сильный враг чаще промахивается.' }[u.effect] + (u.charges ? ' Осталось зарядов: ' + (u.charges - (cleanCharges(S.hero.charges)[i.id] || 0)) + ' из ' + u.charges + '.' : '');
  }
  function battlesWord(n) { return n + ' ' + (n % 10 === 1 && n % 100 !== 11 ? 'бой' : [2, 3, 4].indexOf(n % 10) !== -1 && [12, 13, 14].indexOf(n % 100) === -1 ? 'боя' : 'боёв'); }
  function liveBuffs() { return cleanBuffs(S.hero && S.hero.buffs).filter(function (b) { return b.left > 0; }); }

  /* Ряд ячеек: «Отряд», окно подземелья и между комнатами. */
  function slotButtons() {
    const always = B.CONSUMABLES.slots.battle;
    const cells = heroSlots(true).map(function (id, n) {
      const i = consumableItem(id), left = i ? inventoryCount(S.hero.items, id) : 0, on = i && liveBuffs().find(function (b) { return b.id === id; }), where = n < always ? '' : ', только в подземелье';
      return '<button type="button" class="ui-slot az-con-slot' + (i ? left || on ? '' : ' spent' : ' empty') + '" data-con-slot="' + n + '" aria-haspopup="dialog" aria-label="' +
        esc((i ? i.name + ', в сумке ' + left + (on ? ', действует ещё ' + battlesWord(on.left) : '') : 'Пустая ячейка: выбрать расходник') + where) + '">' +
        (i ? '<img src="' + esc(azItemIconSrc(i.icon)) + '" alt="" decoding="async"><small>' + left + '</small>' + (on ? '<i>' + battlesWord(on.left) + '</i>' : '') : '<span aria-hidden="true">+</span>') + '</button>';
    });
    const group = function (from, to, label) { return '<div class="az-con-group"><div>' + cells.slice(from, to).join('') + '</div><span aria-hidden="true">' + label + '</span></div>'; };
    return group(0, always, 'В любом бою') + group(always, cells.length, 'Только в подземелье');
  }
  function slotRow() { return S.hero ? '<div class="az-con"><p class="sect">Расходники</p><div class="az-con-row" role="group" aria-label="Расходники">' + slotButtons() + '</div></div>' : ''; }
  function slotPanel(k) { return k !== 'me' || !S.hero ? '' : '<div class="az-spec az-spec-party" data-prep="consumables">' + slotRow() + '</div>'; }
  function slotRefresh() { document.querySelectorAll('.az-con-row').forEach(function (d) { d.innerHTML = slotButtons(); }); }
  /* Что сейчас действует — линия над характеристиками героя. */
  function buffLine() {
    const list = liveBuffs(); if (!list.length) return '';
    return '<div class="az-con-buffs" aria-label="Действуют на героя">' + list.map(function (b) { const i = consumableItem(b.id); return '<span><img src="' + esc(azItemIconSrc(i.icon)) + '" alt=""><span><b>' + esc(i.name) + '</b><small>' + esc(B.consumableStats(i.consumable)) + ' · ещё ' + battlesWord(b.left) + '</small></span></span>'; }).join('') + '</div>';
  }

  /* Окно сумки для ячейки: сначала расходники, остальное — красное. */
  let slotBag = null, slotAt = null;
  function openSlotBag(button) {
    const n = +button.dataset.conSlot; slotAt = { n: n, sel: heroSlots(true)[n] || 0 };
    if (run && run.state === 'between') { clearTimeout(autoTimer); run.dmAutoPaused = true; }
    if (!slotBag) {
      slotBag = document.createElement('dialog'); slotBag.id = 'az-con-bag'; slotBag.className = 'az-con-dlg'; slotBag.setAttribute('aria-label', 'Выбор расходника'); document.body.append(slotBag);
      slotBag.addEventListener('close', function () { const back = slotAt && document.querySelector('dialog[open] [data-con-slot="' + slotAt.n + '"], [data-con-slot="' + slotAt.n + '"]'); if (back) back.focus({ preventScroll: true }); });
      slotBag.addEventListener('click', function (ev) {
        if (ev.target === slotBag || ev.target.matches('.az-gv')) { slotBag.close(); return; }
        const b = ev.target.closest('button'); if (!b) return;
        if (b.dataset.conItem) { slotAt.sel = +b.dataset.conItem; slotBagRender(); return; }
        if (b.dataset.conPut) putInSlot(slotAt.n, +b.dataset.conPut);
        slotBag.close();
      });
    }
    slotBag.showModal(); slotBagRender(); /* масштаб рамки — по ширине открытого окна */
  }
  /* Та же сумка, что в «Экипировке» (bagFrame, 360), и та же подсказка; владелец 2026-12-24: «просто копировать сумку, которая уже есть… ток слотов больше». */
  function slotBagRender() {
    const h = S.hero, bagHas = function (i) { return i.questItem ? inventoryCount(h.items, i.id) : bagItemCount(h, i); }; /* надетое — не в сумке, как в «Экипировке» */
    const own = gearItems.concat(worldQuestItems()).filter(function (i, n, all) { return bagHas(i) > 0 && all.indexOf(i) === n; }), inSlot = heroSlots(true)[slotAt.n];
    const list = own.filter(function (i) { return !consumableWhy(i); }).concat(own.filter(function (i) { return consumableWhy(i); })), any = list.some(function (i) { return !consumableWhy(i); });
    const sel = list.find(function (i) { return i.id === slotAt.sel; }) || consumableItem(slotAt.sel), why = sel ? consumableWhy(sel) : '', old = slotBag.querySelector('.az-cb-scroll'), scroll = old ? old.scrollTop : 0;
    slotBag.innerHTML = '<div class="az-gv" data-only="bag"><div class="az-cf-tip" role="status"></div></div>';
    const box = slotBag.firstChild, tip = slotBag.querySelector('.az-cf-tip'), line = function (text, cls) { const s = document.createElement('span'); if (cls) s.className = cls; s.textContent = text; tip.append(s); };
    box.prepend(bagFrame(list.map(function (i) { return { item: i, count: bagHas(i) }; }), function (b, c) {
      const no = consumableWhy(c.item); b.dataset.conItem = c.item.id; if (no) { b.classList.add('red'); b.setAttribute('aria-label', b.getAttribute('aria-label') + '. ' + no); }
      b.setAttribute('aria-pressed', String(!!sel && sel.id === c.item.id));
    }, 'Закрыть сумку'));
    if (!sel) line(any ? 'Нажми на расходник, чтобы прочитать, что он делает.' : 'Расходников в сумке нет. Они выпадают из врагов и даются за задания.', 'n');
    else {
      const name = document.createElement('b'); name.textContent = sel.name; name.style.color = sel.color || '#fff'; tip.append(name);
      (sel.effects || []).forEach(function (e) { line((e.kind === 'use' ? 'Использование: ' : e.kind === 'hit' ? 'При попадании: ' : 'Если на персонаже: ') + e.text, 'g'); });
      line(why || consumableText(sel), why ? 'r' : 'y');
      if (sel.id === inSlot || !why) { const acts = document.createElement('div'); acts.className = 'az-cf-acts'; acts.innerHTML = '<button type="button" class="btn az-equip-action" data-con-put="' + (sel.id === inSlot ? 0 : sel.id) + '">' + (sel.id === inSlot ? 'Убрать из ячейки' : 'Вставить') + '</button>'; tip.append(acts); }
    }
    azGearFit(slotBag); slotBag.querySelector('.az-cb-scroll').scrollTop = scroll;
  }
  function putInSlot(n, id) {
    if (!S.hero || (id && (!consumableItem(id) || consumableWhy(consumableItem(id))))) return;
    S.hero.slots = cleanSlots(S.hero).map(function (x, m) { return m === n ? id : x === id ? 0 : x; }); /* одна вещь — в одной ячейке */
    save(); slotRefresh();
  }
  document.addEventListener('click', function (ev) { const b = ev.target.closest('[data-con-slot]'); if (b && S.hero) openSlotBag(b); });

  /* Начало боя: действующие баффы теряют бой, свободные виды начинают действовать из ячеек. */
  function startBuffs(test) {
    if (!S.hero || test) return;
    const had = cleanBuffs(S.hero.buffs).filter(function (b) { return b.left > 0; }), amb = !!S.amb;
    const now = amb ? had : had.map(function (b) { return { id: b.id, left: b.left - 1 }; }), busy = now.map(function (b) { return consumableItem(b.id).consumable.group; });
    if (!amb) heroSlots(!!run).forEach(function (id) {
      const i = consumableItem(id); if (!i || i.consumable.type !== 'buff' || busy.indexOf(i.consumable.group) !== -1 || !inventoryCount(S.hero.items, id) || consumableWhy(i)) return;
      busy.push(i.consumable.group); now.push({ id: id, left: B.CONSUMABLES.buffBattles - 1 }); spendItem(id);
    });
    S.hero.buffs = now; save();
  }
  function endBuffs(state) { if (!S.hero || !state || state.test) return; const me = state.heroes.find(function (h) { return h.isMain; }); if (me && me.hp <= 0 && (S.hero.buffs || []).length) { S.hero.buffs = []; save(); } }
  function spendItem(id) { const left = inventoryCount(S.hero.items, id) - 1; if (left > 0) S.hero.items[id] = left; else delete S.hero.items[id]; }
  function consumablesArg(k) {
    if (k !== 'me' || !S.hero || S.polyOn) return undefined;
    const arg = function (i) { return { id: i.id, name: i.name, use: i.consumable }; };
    return { buffs: cleanBuffs(S.hero.buffs).map(function (b) { return arg(consumableItem(b.id)); }),
      items: heroSlots(!!run).map(consumableItem).filter(function (i) { return i && i.consumable.type !== 'buff' && !consumableWhy(i); }).map(function (i) { return Object.assign(arg(i), { count: inventoryCount(S.hero.items, i.id) }); }) };
  }
  /* Истраченное уходит из сумки сразу, даже если бой проигран или брошен. */
  function payConsumables(evs) {
    if (!S.hero || !st || st.test) return;
    const spent = evs.filter(function (e) { return e.t === 'item'; }); if (!spent.length) return;
    spent.forEach(function (e) {
      const snd = soundEvents('item:' + e.item) || {}, ev = ['cast', 'impact', 'area'].find(function (x) { return snd[x]; }); if (ev) spellSound('item:' + e.item, ev); /* звук питья и взрыва, Classic (175) */
      const all = consumableItem(e.item).consumable.charges, used = all ? (cleanCharges(S.hero.charges)[e.item] || 0) + 1 : 0, charges = cleanCharges(S.hero.charges);
      if (all && used < all) { charges[e.item] = used; S.hero.charges = charges; return; }
      delete charges[e.item]; S.hero.charges = charges; spendItem(e.item);
    });
    save();
  }
