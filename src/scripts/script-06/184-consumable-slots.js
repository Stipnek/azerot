  /* Ячейки расходников главного героя (STAT-01 Э9; владелец 2026-12-24: «нажимаешь плюсик, фон темнеет и появляется сумка, где все айтемы красные,
     недоступные, кроме расходников… можно прочитать, что делает расходник, и вставляешь»; 2026-12-30: «сделай понятно, тут можно, тут нельзя», «компьютер сам видит,
     надо или нет и в каком контексте»): один ряд, в любую ячейку — еда, вода, зелье, свиток; работают везде, и в подземелье. Игрок решает, что можно тратить, игра — когда.
     hero.slots = [id ×B.CONSUMABLES.slots], 0 — пусто; запас ячейки — вся стопка вещи в сумке, кончилась — ячейка ждёт такую же. До 2026-12-30 еда и вода лежали
     в hero.meals: старое сохранение ставит их первыми. Еда и вода — 186.
     hero.buffs = [{ id, left, who }] — свитки и еда: left — на сколько ещё боёв хватит, who — на ком из отряда (B.scrollTarget), нет — на герое. Бой считается,
     когда начался и боец в нём; засады не считаются и новых баффов не начинают; гибель бойца снимает его баффы (владелец 2026-12-12). hero.charges = { id: истрачено } — вещи с зарядами (мешок шариков).
     Что вещи делают в бою — B: 235. На полигоне и в пропуске забега расходники не действуют и не тратятся. */
  function consumableItem(id) { return id ? gearItems.find(function (i) { return i.id === id && i.consumable; }) || null : null; }
  function supplyItem(id) { return consumableItem(id) || mealItem(id); }
  function cleanSlots(h) {
    const own = h && Array.isArray(h.slots) ? h.slots : [], list = h && Array.isArray(h.meals) ? [h.meals[0], h.meals[1]].concat(own) : own;
    return Array.from({ length: B.CONSUMABLES.slots }, function (_, n) { return supplyItem(list[n]) && list.indexOf(list[n]) === n ? list[n] : 0; });
  }
  function cleanBuffs(list) {
    const seen = {};
    return (Array.isArray(list) ? list : []).filter(function (b) {
      const i = b && consumableItem(b.id), g = i && i.consumable.type === 'buff' && i.consumable.group + ':' + buffOn(b);
      if (!g || seen[g] || b.who !== undefined && typeof b.who !== 'string' || !Number.isInteger(b.left) || b.left < 0 || b.left > B.CONSUMABLES.buffBattles) return false;
      return (seen[g] = true);
    }).map(function (b) { return Object.assign({ id: b.id, left: b.left }, buffOn(b) === 'me' ? null : { who: b.who }); });
  }
  function buffOn(b) { return b.who || 'me'; }
  function cleanCharges(c) { const out = {}; Object.keys(c && typeof c === 'object' ? c : {}).forEach(function (id) { const i = consumableItem(+id), n = c[id]; if (i && i.consumable.charges && Number.isInteger(n) && n > 0 && n < i.consumable.charges) out[id] = n; }); return out; }
  /* Кончилась вещь ячейки — её место насовсем занимает лучшая такая же по действию из сумки, которой нет в других ячейках. Прежняя сама не вернётся: иначе
     найденное молоко выгоняло из ячейки сок, которого ещё 25 (владелец 2026-12-30). Действующий свиток или еда свою ячейку держат. */
  function consumableKind(i) { const u = i.consumable; return !u ? 'meal:' + i.restores : u.type === 'potion' ? 'potion' + (u.health ? ':health' : '') + (u.mana ? ':mana' : '') : u.group || u.effect; }
  function heroSlots() {
    const own = cleanSlots(S.hero), has = function (id) { return inventoryCount(S.hero.items, id) > 0; }, on = liveBuffs().map(function (b) { return b.id; }), taken = own.filter(function (id) { return id && has(id); });
    const now = own.map(function (id) {
      if (!id || has(id) || on.indexOf(id) !== -1) return id;
      const kind = consumableKind(supplyItem(id));
      const spare = gearItems.filter(function (i) { return has(i.id) && taken.indexOf(i.id) === -1 && supplyItem(i.id) && consumableKind(i) === kind && !consumableWhy(i); })
        .sort(function (a, b) { return (b.requiredLevel || 1) - (a.requiredLevel || 1) || a.id - b.id; })[0];
      if (!spare) return id;
      taken.push(spare.id); return spare.id;
    });
    if (now.some(function (id, n) { return id !== own[n]; })) S.hero.slots = now;
    return now;
  }
  /* Почему вещь нельзя вставить; пусто — можно. */
  function consumableWhy(i) {
    if (i.questItem) return 'Предмет задания';
    if (!supplyItem(i.id)) return 'Не расходник';
    if ((i.requiredLevel || 1) > hLevel('me')) return 'Нужен уровень ' + i.requiredLevel + '.';
    if (i.consumable && i.consumable.mana && !i.consumable.health && !(B.classic.mana(S.hero.cls, hLevel('me'), 0) > 0)) return 'У героя нет маны';
    return '';
  }
  /* Когда вещь сработает — в нескольких словах; что она делает, написано в описании Classic. */
  function consumableText(i) {
    if (!i.consumable) return 'После боя, когда не хватает ' + (i.restores === 'mana' ? 'маны' : 'здоровья');
    const u = i.consumable, pct = Math.round(B.CONSUMABLES.below * 100) + '%', hurt = Math.round(B.CONSUMABLES.hurt * 100) + '%';
    if (u.type === 'potion') return 'При ' + (u.health && u.mana ? 'здоровье или мане' : u.health ? 'здоровье' : 'мане') + ' ниже ' + pct;
    if (u.type === 'buff') return B.consumableStats(u) + ' на ' + battlesWord(B.CONSUMABLES.buffBattles);
    return { bomb: 'Против двоих и больше', haste: 'В трудном бою, вблизи', acid: 'В трудном бою', blur: 'При здоровье ниже ' + hurt }[u.effect] + (u.charges ? ' · зарядов ' + (u.charges - (cleanCharges(S.hero.charges)[i.id] || 0)) + ' из ' + u.charges : '');
  }
  function battlesWord(n) { return n + ' ' + (n % 10 === 1 && n % 100 !== 11 ? 'бой' : [2, 3, 4].indexOf(n % 10) !== -1 && [12, 13, 14].indexOf(n % 100) === -1 ? 'боя' : 'боёв'); }
  /* Действующие: k — на этом бойце, без k — все. */
  function liveBuffs(k) { return cleanBuffs(S.hero && S.hero.buffs).filter(function (b) { return b.left > 0 && (!k || buffOn(b) === k); }); }

  /* Ряд ячеек: «Отряд», окно подземелья и между комнатами — везде один и тот же. */
  function slotButtons() {
    return heroSlots().map(function (id, n) {
      const i = supplyItem(id), left = i ? inventoryCount(S.hero.items, id) : 0, on = i && liveBuffs().find(function (b) { return b.id === id; });
      return '<button type="button" class="ui-slot az-con-slot' + (i ? left || on ? '' : ' spent' : ' empty') + '" data-con-slot="' + n + '" aria-haspopup="dialog" aria-label="' +
        esc(i ? i.name + ', в сумке ' + left + (on ? ', действует ещё ' + battlesWord(on.left) : '') : 'Пустая ячейка: выбрать расходник') + '">' +
        (i ? '<img src="' + esc(azItemIconSrc(i.icon)) + '" alt="" decoding="async"><small>' + left + '</small>' + (on ? '<i>' + battlesWord(on.left) + '</i>' : '') : '<span aria-hidden="true">+</span>') + '</button>';
    }).join('');
  }
  function slotRow(short) { return S.hero ? '<div class="az-con">' + (short ? '' : '<p class="sect">Расходники</p>') + '<div class="az-con-row" role="group" aria-label="Расходники">' + slotButtons() + '</div>' + (short ? '' : '<p class="hint">Герой сам решает, когда тратить</p>') + '</div>' : ''; }
  function slotPanel(k) { return !S.hero ? '' : k !== 'me' ? buffLine(k) : '<div class="az-spec az-spec-party" data-prep="consumables">' + slotRow() + '</div>'; }
  function slotRefresh() { document.querySelectorAll('.az-con-row').forEach(function (d) { MOTION.patch(d, slotButtons()); }); lobbyStockDraw(); }
  /* Что сейчас действует — линия над характеристиками героя и в карточке спутника. */
  function buffLine(k) {
    const list = liveBuffs(k || 'me'); if (!list.length) return '';
    return '<div class="az-con-buffs" aria-label="Действуют">' + list.map(function (b) { const i = consumableItem(b.id); return '<span><img src="' + esc(azItemIconSrc(i.icon)) + '" alt=""><span><b>' + esc(i.name) + '</b><small>' + esc(B.consumableStats(i.consumable)) + ' · ещё ' + battlesWord(b.left) + '</small></span></span>'; }).join('') + '</div>';
  }

  /* Окно сумки для ячейки: сначала расходники, остальное — красное. */
  let slotBag = null, slotAt = null;
  function slotItemAt(n) { return heroSlots()[n] || 0; }
  function openSlotBag(button) {
    const n = +button.dataset.conSlot; slotAt = { n: n, sel: slotItemAt(n) };
    if (run && run.state === 'between') { clearTimeout(autoTimer); run.dmAutoPaused = true; }
    if (!slotBag) {
      slotBag = document.createElement('dialog'); slotBag.id = 'az-con-bag'; slotBag.className = 'az-con-dlg'; slotBag.setAttribute('aria-label', 'Выбор расходника'); document.body.append(slotBag);
      slotBag.addEventListener('close', function () { const back = slotAt && document.querySelector('dialog[open] [data-con-slot="' + slotAt.n + '"], [data-con-slot="' + slotAt.n + '"]'); if (back) back.focus({ preventScroll: true }); });
      slotBag.addEventListener('click', function (ev) {
        if (ev.target === slotBag || ev.target.matches('.az-gv')) { slotBag.close(); return; }
        const b = ev.target.closest('button'); if (!b) return;
        if (b.dataset.conItem) { slotAt.sel = +b.dataset.conItem; slotBagRender(); return; }
        if (b.dataset.conPut) { thingSound(supplyItem(+b.dataset.conPut || slotItemAt(slotAt.n)), +b.dataset.conPut ? 'put' : 'take'); putInSlot(slotAt.n, +b.dataset.conPut); }
        slotBag.close();
      });
    }
    windowSound(slotBag, 'bagOpen', 'bagClose'); slotBag.showModal(); slotBagRender(); /* масштаб рамки — по ширине открытого окна */
  }
  /* Та же сумка, что в «Экипировке» (bagFrame, 360), и та же подсказка; владелец 2026-12-24: «просто копировать сумку, которая уже есть… ток слотов больше». */
  function slotBagRender() {
    const h = S.hero, quest = questBag(h), bagHas = function (i) { return i.questItem ? quest.find(function (c) { return c.item === i; }).count : bagItemCount(h, i); }; /* надетое — не в сумке, как в «Экипировке» */
    const own = gearItems.concat(quest.map(function (c) { return c.item; })).filter(function (i, n, all) { return bagHas(i) > 0 && all.indexOf(i) === n; }), inSlot = slotItemAt(slotAt.n);
    const list = own.filter(function (i) { return !consumableWhy(i); }).concat(own.filter(function (i) { return consumableWhy(i); })), any = list.some(function (i) { return !consumableWhy(i); });
    const sel = list.find(function (i) { return i.id === slotAt.sel; }) || supplyItem(slotAt.sel), why = sel ? consumableWhy(sel) : '', old = slotBag.querySelector('.az-cb-scroll'), scroll = old ? old.scrollTop : 0;
    const next = document.createElement('div'), was = slotBag.firstElementChild; next.innerHTML = '<div class="az-gv" data-only="bag"><div class="az-cf-tip" role="status"></div></div>';
    const box = next.firstChild, tip = next.querySelector('.az-cf-tip'), line = function (text, cls) { const s = document.createElement('span'); if (cls) s.className = cls; s.textContent = text; tip.append(s); };
    box.prepend(bagFrame(list.map(function (i) { return { item: i, count: bagHas(i) }; }), function (b, c) {
      const no = consumableWhy(c.item); b.dataset.conItem = c.item.id; if (no) { b.classList.add('red'); b.setAttribute('aria-label', b.getAttribute('aria-label') + '. ' + no); }
      b.setAttribute('aria-pressed', String(!!sel && sel.id === c.item.id));
    }, 'Закрыть сумку'));
    if (!sel) { if (any) tip.remove(); else line('Расходников нет', 'n'); }
    else {
      const name = document.createElement('b'); name.textContent = sel.name; name.style.color = sel.color || '#fff'; tip.append(name);
      itemEffectLines(sel).forEach(function (l) { line(l[0], l[1]); });
      if (why || !sel.consumable || sel.consumable.type !== 'buff') line(why || consumableText(sel), why ? 'r' : 'n');
      if (sel.id === inSlot || !why) { const acts = document.createElement('div'); acts.className = 'az-cf-acts'; acts.innerHTML = '<button type="button" class="btn az-equip-action" data-con-put="' + (sel.id === inSlot ? 0 : sel.id) + '">' + (sel.id === inSlot ? SLOT_OUT : SLOT_IN) + '</button>'; tip.append(acts); }
    }
    if (was) { box.className = was.className; box.style.cssText = was.style.cssText; } MOTION.patch(slotBag, next);
    azGearFit(slotBag); slotBag.querySelector('.az-cb-scroll').scrollTop = scroll;
  }
  /* Кнопки расходника, еды и воды в карточке сумки (владелец 2026-12-27: «чтобы не обязательно надо было идти во вкладку отряд») — те же слова и правила, что в окне
     ячейки: стоит — убрать; есть пустая ячейка — в неё; все заняты — вместо чего, как у колец. Ничего, если это не расходник; why — почему нельзя. */
  const SLOT_IN = 'В расходники', SLOT_OUT = 'Убрать из расходников';
  function slotActs(i) {
    if (!supplyItem(i.id)) return null;
    const at = heroSlots().map(function (_, n) { return n; }), here = at.filter(function (n) { return slotItemAt(n) === i.id; })[0], why = consumableWhy(i), free = at.filter(function (n) { return !slotItemAt(n); })[0];
    return { why: why, acts: here !== undefined ? [{ text: SLOT_OUT, n: here, id: 0 }] : why ? [] : free !== undefined ? [{ text: SLOT_IN, n: free, id: i.id }]
      : at.map(function (n) { return { text: 'Вместо «' + supplyItem(slotItemAt(n)).name + '»', n: n, id: i.id }; }) };
  }
  function putInSlot(n, id) {
    if (!S.hero || (id && (!supplyItem(id) || consumableWhy(supplyItem(id))))) return;
    S.hero.slots = cleanSlots(S.hero).map(function (x, m) { return m === n ? id : x === id ? 0 : x; }); /* одна вещь — в одной ячейке */
    if (mealItem(id)) mealsNow(); /* раненые берутся за еду сразу */ save(); slotRefresh(); vitalsRefresh();
  }
  document.addEventListener('click', function (ev) { const b = ev.target.closest('[data-con-slot]'); if (b && S.hero) openSlotBag(b); });

  /* Начало боя: действующие баффы теряют бой, свободные виды начинают действовать из ячеек. */
  function startBuffs(test) {
    if (!S.hero || test) return;
    const had = liveBuffs(), amb = !!S.amb, go = battleParty(), here = function (b) { return go.indexOf(buffOn(b)) !== -1; }; let team = null;
    const now = amb ? had : had.map(function (b) { return here(b) ? Object.assign({}, b, { left: b.left - 1 }) : b; }), busy = now.filter(here).map(function (b) { return consumableItem(b.id).consumable.group; });
    if (!amb) heroSlots().forEach(function (id) {
      const i = consumableItem(id); if (!i || i.consumable.type !== 'buff' || busy.indexOf(i.consumable.group) !== -1 || !inventoryCount(S.hero.items, id) || consumableWhy(i)) return;
      const group = i.consumable.group, who = group.indexOf('scroll:') === 0 && go.length > 1 ? go[B.scrollTarget(group, team = team || partyHeroes(go))] || 'me' : 'me';
      busy.push(group); now.push(Object.assign({ id: id, left: B.CONSUMABLES.buffBattles - 1 }, who === 'me' ? null : { who: who })); spendItem(id);
    });
    S.hero.buffs = now; save();
  }
  function endBuffs(state) { if (!S.hero || !state || state.test) return; const dead = state.heroes.filter(function (h) { return h.hp <= 0 && !h.dummy; }).map(function (h) { return h.isMain ? 'me' : h.pkey; }), left = cleanBuffs(S.hero.buffs).filter(function (b) { return dead.indexOf(buffOn(b)) === -1; }); if (left.length < (S.hero.buffs || []).length) { S.hero.buffs = left; save(); } }
  function spendItem(id) { const left = inventoryCount(S.hero.items, id) - 1; if (left > 0) S.hero.items[id] = left; else delete S.hero.items[id]; }
  function consumablesArg(k) {
    if (!S.hero || S.polyOn) return undefined;
    const arg = function (i) { return { id: i.id, name: i.name, use: i.consumable }; }, buffs = cleanBuffs(S.hero.buffs).filter(function (b) { return buffOn(b) === k; }).map(function (b) { return arg(consumableItem(b.id)); });
    return k !== 'me' ? buffs.length ? { buffs: buffs } : undefined : { buffs: buffs,
      items: heroSlots().map(consumableItem).filter(function (i) { return i && i.consumable.type !== 'buff' && !consumableWhy(i); }).map(function (i) { return Object.assign(arg(i), { count: inventoryCount(S.hero.items, i.id) }); }) };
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
