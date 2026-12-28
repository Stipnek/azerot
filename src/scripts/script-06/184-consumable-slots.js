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
  /* Кончилась вещь ячейки — вместо неё работает лучшая такая же по действию из сумки, которой нет в других ячейках; выбор игрока в hero.slots остаётся
     и вернётся, когда вещь снова появится. Действующий свиток или еда свою ячейку держат. */
  function consumableKind(u) { return u.type === 'potion' ? 'potion' + (u.health ? ':health' : '') + (u.mana ? ':mana' : '') : u.group || u.effect; }
  function heroSlots(dungeon) {
    const own = cleanSlots(S.hero), has = function (id) { return inventoryCount(S.hero.items, id) > 0; }, on = liveBuffs().map(function (b) { return b.id; }), taken = own.filter(function (id) { return id && has(id); });
    return own.map(function (id) {
      if (!id || has(id) || on.indexOf(id) !== -1) return id;
      const kind = consumableKind(consumableItem(id).consumable);
      const spare = gearItems.filter(function (i) { return i.consumable && has(i.id) && taken.indexOf(i.id) === -1 && consumableKind(i.consumable) === kind && !consumableWhy(i); })
        .sort(function (a, b) { return (b.requiredLevel || 1) - (a.requiredLevel || 1) || a.id - b.id; })[0];
      if (!spare) return id;
      taken.push(spare.id); return spare.id;
    }).slice(0, B.CONSUMABLES.slots[dungeon ? 'dungeon' : 'battle']);
  }
  /* Почему вещь нельзя вставить; пусто — можно. */
  function consumableWhy(i, meal) {
    if (i.questItem) return 'Предмет задания';
    if (meal) return !mealItem(i.id) ? 'Только еда и вода' : (i.requiredLevel || 1) > hLevel('me') ? 'Нужен уровень ' + i.requiredLevel + '.' : '';
    if (i.meal) return 'Только «После боя»';
    if (!i.consumable) return 'Не расходник';
    if ((i.requiredLevel || 1) > hLevel('me')) return 'Нужен уровень ' + i.requiredLevel + '.';
    if (i.consumable.mana && !i.consumable.health && !(B.classic.mana(S.hero.cls, hLevel('me'), 0) > 0)) return 'У героя нет маны';
    return '';
  }
  /* Когда вещь сработает — в нескольких словах; что она делает, написано в описании Classic. */
  function consumableText(i) {
    const u = i.consumable, pct = Math.round(B.CONSUMABLES.below * 100) + '%', hurt = Math.round(B.CONSUMABLES.hurt * 100) + '%';
    if (u.type === 'potion') return 'При ' + (u.health && u.mana ? 'здоровье или мане' : u.health ? 'здоровье' : 'мане') + ' ниже ' + pct;
    if (u.type === 'buff') return B.consumableStats(u) + ' на ' + battlesWord(B.CONSUMABLES.buffBattles);
    return { bomb: 'Против двоих и больше', haste: 'В трудном бою, вблизи', acid: 'В трудном бою', blur: 'При здоровье ниже ' + hurt }[u.effect] + (u.charges ? ' · зарядов ' + (u.charges - (cleanCharges(S.hero.charges)[i.id] || 0)) + ' из ' + u.charges : '');
  }
  function battlesWord(n) { return n + ' ' + (n % 10 === 1 && n % 100 !== 11 ? 'бой' : [2, 3, 4].indexOf(n % 10) !== -1 && [12, 13, 14].indexOf(n % 100) === -1 ? 'боя' : 'боёв'); }
  function liveBuffs() { return cleanBuffs(S.hero && S.hero.buffs).filter(function (b) { return b.left > 0; }); }

  /* Ряд ячеек: «Отряд», окно подземелья и между комнатами. */
  function slotButtons(meals) {
    const always = B.CONSUMABLES.slots.battle;
    const cells = heroSlots(true).map(function (id, n) {
      const i = consumableItem(id), left = i ? inventoryCount(S.hero.items, id) : 0, on = i && liveBuffs().find(function (b) { return b.id === id; }), where = n < always ? '' : ', только в подземелье';
      return '<button type="button" class="ui-slot az-con-slot' + (i ? left || on ? '' : ' spent' : ' empty') + '" data-con-slot="' + n + '" aria-haspopup="dialog" aria-label="' +
        esc((i ? i.name + ', в сумке ' + left + (on ? ', действует ещё ' + battlesWord(on.left) : '') : 'Пустая ячейка: выбрать расходник') + where) + '">' +
        (i ? '<img src="' + esc(azItemIconSrc(i.icon)) + '" alt="" decoding="async"><small>' + left + '</small>' + (on ? '<i>' + battlesWord(on.left) + '</i>' : '') : '<span aria-hidden="true">+</span>') + '</button>';
    });
    const group = function (from, to, label) { return '<div class="az-con-group"><div>' + cells.slice(from, to).join('') + '</div><span aria-hidden="true">' + label + '</span></div>'; };
    return (meals ? mealButtons() : '') + group(0, always, 'В бою') + group(always, cells.length, 'В подземелье');
  }
  function mealButtons() {
    return '<div class="az-con-group"><div>' + mealSlots().map(function (id, n) {
      const i = mealItem(id), left = i ? inventoryCount(S.hero.items, id) : 0;
      return '<button type="button" class="ui-slot az-con-slot' + (i ? left ? '' : ' spent' : ' empty') + '" data-con-slot="' + MEAL_SLOTS[n] + '" aria-haspopup="dialog" aria-label="' + esc(i ? i.name + ', в сумке ' + left : 'Пустая ячейка: выбрать еду или воду') + '">' +
        (i ? '<img src="' + esc(azItemIconSrc(i.icon)) + '" alt="" decoding="async"><small>' + left + '</small>' : '<span aria-hidden="true">+</span>') + '</button>';
    }).join('') + '</div><span aria-hidden="true">После боя</span></div>';
  }
  function slotRow(meals) { return S.hero ? '<div class="az-con"><p class="sect">Расходники</p><div class="az-con-row" role="group" aria-label="Расходники"' + (meals ? ' data-meals' : '') + '>' + slotButtons(meals) + '</div></div>' : ''; }
  function slotPanel(k) { return k !== 'me' || !S.hero ? '' : '<div class="az-spec az-spec-party" data-prep="consumables">' + slotRow(true) + '</div>'; }
  function slotRefresh() { document.querySelectorAll('.az-con-row').forEach(function (d) { MOTION.patch(d, slotButtons('meals' in d.dataset)); }); }
  /* Что сейчас действует — линия над характеристиками героя. */
  function buffLine() {
    const list = liveBuffs(); if (!list.length) return '';
    return '<div class="az-con-buffs" aria-label="Действуют на героя">' + list.map(function (b) { const i = consumableItem(b.id); return '<span><img src="' + esc(azItemIconSrc(i.icon)) + '" alt=""><span><b>' + esc(i.name) + '</b><small>' + esc(B.consumableStats(i.consumable)) + ' · ещё ' + battlesWord(b.left) + '</small></span></span>'; }).join('') + '</div>';
  }

  /* Окно сумки для ячейки: сначала расходники, остальное — красное. */
  let slotBag = null, slotAt = null;
  function slotItemAt(n) { const m = MEAL_SLOTS.indexOf(n); return (m !== -1 ? mealSlots()[m] : heroSlots(true)[n]) || 0; }
  function openSlotBag(button) {
    const at = button.dataset.conSlot, meal = MEAL_SLOTS.indexOf(at) !== -1, n = meal ? at : +at; slotAt = { n: n, meal: meal, sel: slotItemAt(n) };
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
    const h = S.hero, meal = slotAt.meal, quest = questBag(h), bagHas = function (i) { return i.questItem ? quest.find(function (c) { return c.item === i; }).count : bagItemCount(h, i); }; /* надетое — не в сумке, как в «Экипировке» */
    const own = gearItems.concat(quest.map(function (c) { return c.item; })).filter(function (i, n, all) { return bagHas(i) > 0 && all.indexOf(i) === n; }), inSlot = slotItemAt(slotAt.n);
    const list = own.filter(function (i) { return !consumableWhy(i, meal); }).concat(own.filter(function (i) { return consumableWhy(i, meal); })), any = list.some(function (i) { return !consumableWhy(i, meal); });
    const sel = list.find(function (i) { return i.id === slotAt.sel; }) || (meal ? mealItem : consumableItem)(slotAt.sel), why = sel ? consumableWhy(sel, meal) : '', old = slotBag.querySelector('.az-cb-scroll'), scroll = old ? old.scrollTop : 0;
    const next = document.createElement('div'), was = slotBag.firstElementChild; next.innerHTML = '<div class="az-gv" data-only="bag"><div class="az-cf-tip" role="status"></div></div>';
    const box = next.firstChild, tip = next.querySelector('.az-cf-tip'), line = function (text, cls) { const s = document.createElement('span'); if (cls) s.className = cls; s.textContent = text; tip.append(s); };
    box.prepend(bagFrame(list.map(function (i) { return { item: i, count: bagHas(i) }; }), function (b, c) {
      const no = consumableWhy(c.item, meal); b.dataset.conItem = c.item.id; if (no) { b.classList.add('red'); b.setAttribute('aria-label', b.getAttribute('aria-label') + '. ' + no); }
      b.setAttribute('aria-pressed', String(!!sel && sel.id === c.item.id));
    }, 'Закрыть сумку'));
    if (!sel) { if (any) tip.remove(); else line(meal ? 'Еды и воды нет' : 'Расходников нет', 'n'); }
    else {
      const name = document.createElement('b'); name.textContent = sel.name; name.style.color = sel.color || '#fff'; tip.append(name);
      itemEffectLines(sel).forEach(function (l) { line(l[0], l[1]); });
      if (why || !meal && sel.consumable.type !== 'buff') line(why || consumableText(sel), why ? 'r' : 'n');
      if (sel.id === inSlot || !why) { const acts = document.createElement('div'); acts.className = 'az-cf-acts'; acts.innerHTML = '<button type="button" class="btn az-equip-action" data-con-put="' + (sel.id === inSlot ? 0 : sel.id) + '">' + (sel.id === inSlot ? SLOT_OUT : SLOT_IN) + '</button>'; tip.append(acts); }
    }
    if (was) { box.className = was.className; box.style.cssText = was.style.cssText; } MOTION.patch(slotBag, next);
    azGearFit(slotBag); slotBag.querySelector('.az-cb-scroll').scrollTop = scroll;
  }
  /* Кнопки расходника, еды и воды в карточке сумки (владелец 2026-12-27: «чтобы не обязательно надо было идти во вкладку отряд») — те же слова и правила, что в окне
     ячейки: стоит — убрать; есть пустая ячейка — в неё; все заняты — вместо чего, как у колец. Ничего, если это не расходник; why — почему нельзя. */
  const SLOT_IN = 'В расходники', SLOT_OUT = 'Убрать из расходников';
  function slotActs(i) {
    const meal = !!mealItem(i.id); if (!meal && !i.consumable) return null;
    const at = meal ? MEAL_SLOTS : heroSlots(true).map(function (_, n) { return n; }), here = at.filter(function (n) { return slotItemAt(n) === i.id; })[0], why = consumableWhy(i, meal), free = at.filter(function (n) { return !slotItemAt(n); })[0];
    return { why: why, acts: here !== undefined ? [{ text: SLOT_OUT, n: here, id: 0 }] : why ? [] : free !== undefined ? [{ text: SLOT_IN, n: free, id: i.id }]
      : at.map(function (n) { return { text: 'Вместо «' + (meal ? mealItem : consumableItem)(slotItemAt(n)).name + '»', n: n, id: i.id }; }) };
  }
  function putInSlot(n, id) {
    if (S.hero && MEAL_SLOTS.indexOf(n) !== -1) {
      const i = mealItem(id); if (id && (!i || consumableWhy(i, true))) return;
      S.hero.meals = cleanMeals(S.hero).map(function (x, m) { return MEAL_SLOTS[m] === n ? id : x === id ? 0 : x; }); /* одна вещь — в одной ячейке */ vitalsNow(); save(); slotRefresh(); vitalsRefresh(); return;
    }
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
