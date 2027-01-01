  /* Здоровье и мана вне боя (владелец 2026-12-25): переходят из боя в бой, засаду и подземелье; после боя раненые едят и пьют из ячеек
     («ставить еду в слот»), еда тикает в реальном времени, пока идёшь или ждёшь («как бафом на тебя вешается»); новый бой её обрывает, начатая
     штука пропадает, как в Classic. Павших поднимают сразу после боя (B.partyAid), потом друид, жрец и паладин лечат себя и отряд
     настоящими чтениями за ману (владелец 2026-12-28; отменяет «никого не лечит» от 2026-12-27): стоя, на ходу и в бою чтения нет; пока есть чем лечить, еду не тратят.
     Маг, который рядом, кормит бесплатно, без всего растёт от духа — и при закрытой игре. Расчёт — src/core/recovery.js (B.recovery).
     Еда и вода стоят в общих ячейках расходников (184). hero.vitals = { at: мс, до которых посчитано, who: { ключ: { hp, mana — доли; food, water — что ест и пьёт:
     [id, осталось тиков, за тик] } } }; vitals.solo — последний бой был одиночным (soloFight, 070); кого нет в who — полный, старое сохранение тоже. Полигон ничего не тратит и не меняет. */
  let vitalsLive = false, vitalsAte = {}, vitalsEntered = 1; /* vitalsEntered — с какой долей здоровья отряд начал бой, в среднем (совет после поражения, 210) */
  let mendClock = null, mendStill = 0, mendTimer = 0; /* чтения лекарей (B.recovery.mend); mendStill — с какого мига отряд стоит, null — идёт. Не сохраняются: после загрузки чтение начинают заново */
  function mendOff() { mendClock = null; }
  function mealItem(id) { return id ? gearItems.find(function (i) { return i.id === id && i.meal && MEAL_KINDS.indexOf(i.restores) !== -1; }) || null : null; }
  function cleanVitals(v) {
    const out = { at: v && Number.isFinite(v.at) ? v.at : Date.now(), who: {} }, share = function (x) { return Number.isFinite(x) && x >= 0 && x <= 1; };
    if (v && v.solo === true) out.solo = true;
    Object.keys(v && v.who && typeof v.who === 'object' ? v.who : {}).forEach(function (k) {
      const m = v.who[k]; if (!m || !share(m.hp) || !share(m.mana)) return;
      const c = out.who[k] = { hp: m.hp, mana: m.mana };
      MEAL_KINDS.forEach(function (kind) { const f = m[MEAL_FIELD[kind]]; if (Array.isArray(f) && (f[0] === 'mage' || mealItem(f[0])) && Number.isInteger(f[1]) && f[1] > 0 && f[1] <= 15 && f[2] > 0 && f[2] <= 200) c[MEAL_FIELD[kind]] = f.slice(0, 3); });
    });
    return out;
  }
  /* Стартовая еда и вода Classic расы и класса — один раз на героя, и старому тоже (владелец 2026-12-25); сразу в ячейки. */
  function withStarterMeals(hero) {
    if (hero.starterMeals === 1) return hero;
    if (!hero.items || typeof hero.items !== 'object' || Array.isArray(hero.items)) hero.items = {};
    const slots = cleanSlots(hero);
    B.recovery.starter(hero.race, hero.cls).forEach(function (x) {
      const i = mealItem(x[0]); if (!i) return;
      hero.items[i.id] = inventoryCount(hero.items, i.id) + x[1]; if (slots.some(function (id) { const own = mealItem(id); return own && own.restores === i.restores; })) return;
      const at = slots.indexOf(0); if (at !== -1) slots[at] = i.id;
    });
    hero.slots = slots; delete hero.meals; hero.starterMeals = 1; return hero;
  }
  /* Еда и вода из ячеек (184) и лучшая такая же из сумки. */
  function mealSpare(kind) { return mealGoods(kind).filter(function (i) { return inventoryCount(S.hero.items, i.id) > 0; }).pop() || null; }
  function mealSlots() { return heroSlots().filter(mealItem); }
  /* Что из ячеек съесть или выпить: первая с запасом. */
  function mealOf(kind) { const ids = mealSlots().filter(function (id) { return mealItem(id).restores === kind; }); return ids.find(function (id) { return inventoryCount(S.hero.items, id) > 0; }) || ids[0] || 0; }
  /* Маг, который рядом (vitalsNear): маг отряда по миру с героем не ходит и в одиночку его не кормит (владелец 2026-12-28); герой-маг кормит себя сам. */
  function mageLevel() { const near = vitalsNear(); return S.party.reduce(function (a, k) { return clsOf(k) === 'mage' && near.indexOf(k) !== -1 ? Math.max(a, hLevel(k)) : a; }, 0); }
  function vitalsFighting() { return !!(st && !st.over && !st.test); }
  function vitalsBusy() { return vitalsFighting() || !!(run && run.state === 'between') || !!S.hero.spirit || !!S.hero.dungeon; } /* между комнатами подземелья — roomMeals; дух не ест */
  /* Кто сейчас рядом с героем: после одиночного боя — никого: отряд не лечит, не воскрешает, не кормит, не ест из сумки и в итогах не
     стоит (владелец 2026-12-28: «если соло квест, то соло я себя и отхиливаю»); после группового — весь отряд, «друг другу помогает». */
  function vitalsNear() { return S.hero.vitals && S.hero.vitals.solo ? ['me'] : partyTeam(); }
  /* Отряд и все, кто ещё не восстановился, на сохранённый миг. */
  function vitalsUnits() {
    const who = S.hero.vitals.who, team = partyTeam(), near = vitalsNear(), keys = team.concat(Object.keys(who).filter(function (k) { return team.indexOf(k) === -1 && B.CLASSES[clsOf(k)]; }));
    return partyHeroes(keys).map(function (h, n) {
      const v = who[keys[n]] || { hp: 1, mana: 1 }, here = near.indexOf(keys[n]) !== -1, meal = {};
      MEAL_KINDS.forEach(function (kind) { const f = v[MEAL_FIELD[kind]]; meal[kind] = f ? { id: f[0], left: f[1], per: f[2] } : null; });
      const own = B.restUnit(h); return Object.assign(own, { key: keys[n], hero: h, away: !here, mend: here ? own.mend : null, hp: v.hp * h.maxHp, maxHp: h.maxHp, mana: v.mana * h.maxMana, maxMana: h.maxMana, unit: h.manaUnit || 1, meal: meal });
    });
  }
  function vitalsKeep(units) {
    const who = S.hero.vitals.who = {};
    units.forEach(function (m) {
      if (B.recovery.full(m)) return;
      const v = who[m.key] = { hp: Math.min(1, m.hp / m.maxHp), mana: m.maxMana ? Math.min(1, m.mana / m.maxMana) : 1 };
      MEAL_KINDS.forEach(function (kind) { const f = m.meal[kind]; if (f) v[MEAL_FIELD[kind]] = [f.id, f.left, f.per]; });
    });
    return units;
  }
  function mealPortion(kind) { const i = mealItem(mealOf(kind)); return i && { id: i.id, amount: i.meal[0], secs: i.meal[1], level: i.requiredLevel || 1, count: inventoryCount(S.hero.items, i.id) }; }
  /* Что взять бойцу: паёк мага, который рядом, иначе — из ячеек героя. */
  function mealFor(m, kind, mage) {
    const own = mage && B.recovery.conjured(mage, kind, m.level); if (own) return { id: 'mage', amount: own.amount, secs: own.secs, level: own.level, count: 1 };
    return mealPortion(kind);
  }
  function eatOne(id) { spendItem(id); vitalsAte[id] = (vitalsAte[id] || 0) + 1; }
  /* Между комнатами подземелья (B.restStep, 180): лекари лечат за ману и дух капает в настоящем времени, а едят и пьют из ячеек героя только на отдыхе —
     кнопкой или авто; он показан в REST_SPEED раз быстрее (владелец 2026-12-30: «кнопка отдыха бесконечная, мы её нажимаем и тратится вода»). Здоровье и мана
     здесь — run.carry. */
  const REST_SPEED = 10;
  function roomPantry(m, kind) { return mealFor(m, kind, mageLevel()); }
  function roomMeals() {
    if (!run || run.state !== 'between' || !run.carry) return [];
    const now = Date.now(), units = run.carry, was = run.resting; let ate = false;
    if (run.restOf !== units) {
      B.restReady(run); vitalsAte = {}; run.resting = false; run.restAt = now;
      units.forEach(function (c, n) { /* недопитое в бою — дальше */
        const h = st && !st.test && st.result === 'win' && st.heroes[n], d = h && h.hp > 0 && h.effects.find(function (f) { return f.kind === 'drink' && f.sec > 0; });
        if (d) c.meal.mana = { id: d.meal, left: Math.ceil(d.sec / B.recovery.TICK), per: d.per };
      });
    }
    B.restStep(run, (now - run.restAt) / 1000 * (run.resting ? REST_SPEED : 1), run.resting ? roomPantry : null, function (id) { if (id !== 'mage') { eatOne(id); ate = true; } }); run.restAt = now;
    if (run.resting && !B.restMore(run, roomPantry)) run.resting = false;
    if (ate || was && !run.resting) { save(); dungeonKeep(); slotRefresh(); }
    return units;
  }
  function roomRestCan() { return !!run && run.state === 'between' && !run.resting && B.restMore(run, roomPantry); }
  /* Чего не хватает для отдыха: у кого-то пусто, а взять нечего. */
  function roomShort() {
    if (run.resting) return '';
    const none = MEAL_KINDS.filter(function (kind) { return run.carry.some(function (m) { const max = kind === 'health' ? m.maxHp : m.maxMana, f = max && (kind === 'health' ? m.hp : m.mana) < max * 0.8 && roomPantry(m, kind); return f === null || f && (!f.count || f.level > m.level); }); });
    return none.length ? 'Для отдыха нет ' + none.map(function (kind) { return kind === 'health' ? 'еды' : 'воды'; }).join(' и ') : '';
  }
  function mealsNow() { if (run && run.state === 'between') roomDraw(); else vitalsNow(); }
  /* Дальше: еда обрывается, вода допивается в бою, как в vitalsFight. */
  function roomLeave() { roomMeals().forEach(function (m) { const w = m.meal.mana; m.drink = w && w.left > 0 ? mealDrink(w) : undefined; m.meal = {}; }); }
  function mealDrink(w) { return { id: w.id, name: w.id === 'mage' ? 'Вода мага' : mealItem(w.id).name, left: w.left, per: w.per }; }
  function vitalsPass(units, seconds) {
    const mage = mageLevel(), near = vitalsNear(); let ate = false;
    const done = B.recovery.pass(units, seconds, function (m, kind) {
      if (near.indexOf(m.key) === -1 || kind === 'health' && mendClock && mendStill !== null && B.recovery.mending(units, mendClock)) return null; /* из сумки героя едят только те, кто с ним, и только когда лечить уже нечем */
      return mealFor(m, kind, mage);
    }, function (id) { if (id === 'mage') return; eatOne(id); ate = true; });
    vitalsKeep(units); if (ate) { save(); slotRefresh(); }
    return done;
  }
  /* Отряд на сейчас: прошедшее время досчитано. В бою время вне боя стоит. */
  function vitalsNow() {
    if (!S.hero) return [];
    const v = S.hero.vitals = S.hero.vitals || cleanVitals(null), now = Date.now(), units = vitalsUnits();
    if (S.walk || S.hearth) mendStill = null; else if (mendStill === null) mendStill = now;
    if (vitalsBusy() || !Object.keys(v.who).length || now < v.at) { mendOff(); v.at = now; return units; }
    if (!mendClock || mendClock.hero !== S.hero.id) mendClock = { hero: S.hero.id, casts: {}, free: {}, spent: {} };
    mendClock.at = v.at; B.recovery.mend(units, mendClock, now, mendStill, function (seconds) { return vitalsPass(units, seconds); });
    vitalsKeep(units); S.hero.vitals.at = mendClock.at;
    return units;
  }
  /* Начало боя: с чем каждый в него входит (carry боя, null — все полные). Еда обрывается, а начатую воду боец допивает в бою — баффом (владелец 2026-12-27:
     «чтобы не ждать… а идти дальше, если есть вода»); новую в бою не начинает. */
  function vitalsFight() {
    if (S.hero.spirit) spiritBack();
    const units = vitalsNow(), who = {}; vitalsEntered = 1; mendOff(); if (!units.length) return null;
    units.forEach(function (m) { const w = m.meal.mana; m.drink = w && w.left > 0 ? mealDrink(w) : undefined; m.meal = {}; who[m.key] = m; });
    const go = battleParty(); vitalsEntered = go.reduce(function (a, k) { return a + (who[k] ? who[k].hp / who[k].maxHp : 1); }, 0) / go.length;
    vitalsKeep(units); S.hero.vitals.at = Date.now(); save();
    const carry = go.map(function (k) { const m = who[k]; return !m || B.recovery.full(m) ? null : { hp: Math.max(1, Math.round(m.hp)), mana: Math.round(m.mana), drink: m.drink }; });
    return carry.some(Boolean) ? carry : null;
  }
  /* Конец боя: list — [{ key, level, hp, maxHp, mana, maxMana }] его бойцов. Помощь отряду — воскрешения, как между комнатами, потом раненые берутся за еду.
     dead — бойцы боя, если погибли все, кто дрался: героя некому воскресить — он станет духом (187) и за еду возьмётся, когда встанет. */
  function vitalsAfter(list, dead) {
    stoneUp = null; if (!S.hero) return;
    const v = S.hero.vitals = S.hero.vitals || cleanVitals(null); if (!run && soloFight()) v.solo = true; else delete v.solo;
    const units = vitalsUnits(), near = vitalsNear(), part = units.filter(function (m) { return near.indexOf(m.key) !== -1; });
    list.forEach(function (h) {
      const m = units.find(function (x) { return x.key === h.key; }); if (!m) return;
      const up = h.hp > 0 && hLevel(h.key) > h.level; /* новый уровень восстанавливает всё, как в Classic */
      m.hp = up ? m.maxHp : Math.max(0, h.hp) / h.maxHp * m.maxHp; m.mana = up || !h.maxMana ? m.maxMana : Math.max(0, h.mana) / h.maxMana * m.maxMana; m.meal = h.drink && h.hp > 0 && !up ? { mana: { id: h.drink.meal, left: Math.ceil(h.drink.sec / B.recovery.TICK), per: h.drink.per } } : {}; /* недопитое — дальше */
    });
    const stone = dead && stoneAid(part, dead);
    const aid = B.partyAid(part.map(function (m) { return m.hero; }), part);
    if (dead && aid.some(function (a) { return a.act === 'return' && part[a.target].key === 'me'; })) spiritLeave();
    if (S.hero.spirit) stoneUp = stone;
    vitalsAte = {}; v.at = Date.now(); mendOff(); vitalsKeep(units); S.hero.vitals.at = v.at; if (!S.hero.spirit) vitalsNow(); save(); return aid;
  }
  function vitalsAfterBattle(state) { if (state && !state.test) return vitalsAfter(state.heroes.filter(function (h) { return h.pkey; }).map(function (h) { return { key: h.pkey, level: h.level, hp: h.hp, maxHp: h.maxHp, mana: h.mana, maxMana: h.maxMana, drink: h.effects.find(function (f) { return f.kind === 'drink' && f.sec > 0; }) }; }), state.result === 'lose' && state.heroes.every(function (h) { return h.hp <= 0 || h.dummy; }) && state.heroes); }
  /* Выход из подземелья между комнатами или пропущенный забег: здоровье последней комнаты. */
  function vitalsAfterRun() { if (run && run.carry) vitalsAfter(run.carry.map(function (c, n) { return Object.assign({ key: run.party[n].key, level: run.party[n].level }, c, run.state === 'wipe' ? { hp: 0 } : null); })); }
  function vitalsLevelUp(k) { if (S.hero.vitals) delete S.hero.vitals.who[k]; }

  /* Показ. Живые места страницы — [data-vitals]: head — под именем на карте, card и mini — боец в «Отряде» (data-key), after — итоги боя. Предупреждения перед боем нет (владелец 2026-12-25: «раздражать будет»). */
  function vitalsBar(cls, now, max, label, text) {
    const n = Math.round(now); return '<span class="ui-bar vit-bar ' + cls + '" role="img" aria-label="' + label + ' ' + n + ' из ' + Math.round(max) + '"><i style="width:' + (max ? Math.min(100, now / max * 100) : 0) + '%"></i>' + (text ? '<span>' + n + ' / ' + Math.round(max) + '</span>' : '') + '</span>';
  }
  function vitalsBars(m, text) { return vitalsBar('vit-hp', m.hp, m.maxHp, 'Здоровье', text) + (m.maxMana ? vitalsBar('vit-mp', m.mana, m.maxMana, 'Мана', text) : ''); }
  function mealIcon(id, kind) { const i = mealItem(id === 'mage' ? { health: 4541, mana: 159 }[kind] : id); return '<img src="' + esc(azItemIconSrc(i.icon)) + '" alt="">'; }
  /* Что ест боец — баффом: значок и секунды до конца штуки. */
  function mealBuffs(m) {
    return MEAL_KINDS.map(function (kind) { const f = m.meal[kind]; if (!f) return ''; const s = f.left * B.recovery.TICK, name = f.id === 'mage' ? kind === 'health' ? 'Еда мага' : 'Вода мага' : mealItem(f.id).name;
      return '<span class="vit-buff" title="' + esc(name) + '" aria-label="' + esc(name + ': ещё ' + s + ' с') + '">' + mealIcon(f.id, kind) + '<small>' + s + ' с</small></span>'; }).join('');
  }
  /* Запас из ячеек; то, что герой ест сейчас, — с секундами. */
  function mealStock(m) {
    const ids = mealSlots(), other = {}; MEAL_KINDS.forEach(function (kind) { const f = m.meal[kind]; if (f && ids.indexOf(f.id) === -1) other[kind] = f; }); /* ест не из ячейки: паёк мага или уже вынутое */
    return mealBuffs({ meal: other }) + ids.map(function (id) {
      const i = mealItem(id), kind = i && i.restores; if (!i || other[kind]) return '';
      const f = m.meal[kind] && m.meal[kind].id === id ? m.meal[kind] : null, left = inventoryCount(S.hero.items, id), s = f ? f.left * B.recovery.TICK : 0;
      return '<span class="' + (f ? 'vit-buff' : 'vit-stock') + '" title="' + esc(i.name) + '" aria-label="' + esc(i.name + ', в сумке ' + left + (f ? ', действует ещё ' + s + ' с' : '')) + '">' + mealIcon(id, kind) + left + (f ? '<small>' + s + ' с</small>' : '') + '</span>';
    }).join('');
  }
  /* Чтение лекаря полосой, как в WoW: заклинание и кого лечит. На месте полосы опыта в шапке, в итогах боя — своей строкой: место есть всегда: ничего не толкает и ничего не перекрывает (владелец 2026-12-28). */
  function mendBars(units) {
    return units.filter(function (m) { return mendClock && mendClock.casts[m.key]; }).map(function (m) {
      const c = mendClock.casts[m.key], sk = B.SKILLS[m.mend.skill], who = function (k) { return heroName(k) || B.CLASSES[clsOf(k)].name; }, whom = c.target === m.key ? '' : ' → ' + who(c.target);
      return '<div class="mend-row" data-cast="' + esc(m.key + c.start) + '" role="status">' + wowIcon(sk) + '<div class="ui-bar"><i style="animation-duration: ' + Math.round(m.mend.sec * 1000) + 'ms; animation-delay: ' + Math.round(c.start - Date.now()) + 'ms"></i><span>' + esc((m.key === 'me' ? '' : who(m.key) + ': ') + sk.name + whom) + '</span></div></div>';
    }).join('');
  }
  function mendDraw(units) {
    const id = units.map(function (m) { const c = mendClock && mendClock.casts[m.key]; return c ? m.key + c.start : ''; }).join();
    document.querySelectorAll('.mend').forEach(function (el) { if (el._id !== id || !el.firstChild && /[^,]/.test(id)) { el._id = id; el.innerHTML = mendBars(units); } });
    clearTimeout(mendTimer); const next = mendClock ? Math.min.apply(null, Object.keys(mendClock.casts).map(function (k) { return mendClock.casts[k].until; })) : Infinity;
    if (Number.isFinite(next)) mendTimer = setTimeout(vitalsRefresh, Math.max(30, next - Date.now() + 10)); /* здоровье прибавляется, когда полоса дошла */
  }
  function vitalsPart(el, units) {
    const kind = el.dataset.vitals; let m = units.find(function (x) { return x.key === (el.dataset.key || 'me'); }); if (!m) return '';
    if (S.hero.spirit) { if (kind === 'after') return ''; m = Object.assign({}, m, { hp: 1, mana: 0 }); } /* у духа, как в Classic, 1 здоровья; половина — когда встанет */
    if (kind === 'head') return vitalsBars(m, true) + '<span class="vit-food">' + mealStock(m) + '</span>';
    if (kind === 'card') return vitalsBars(m, true) + '<span class="vit-food">' + mealBuffs(m) + '</span>';
    if (kind === 'mini') return vitalsBars(m, false);
    return units.filter(function (x) { return vitalsNear().indexOf(x.key) !== -1 && (x.key === 'me' || !B.recovery.full(x)); }).map(function (x) {
      return vitalsCell(x); }).join('') + ateLine();
  }
  function ateLine() { const ate = Object.keys(vitalsAte).map(function (id) { return '«' + mealItem(+id).name + '» ×' + vitalsAte[id]; }); return ate.length ? '<p>Из сумки: ' + esc(ate.join(', ')) + '</p>' : ''; }
  /* Боец одной ячейкой: имя на полоске здоровья, под ней мана; что ест — рядом. Герой — во всю ширину, спутники — по двое, мана тонкой линией (владелец 2026-12-31: в итогах главное — добыча, здоровье с маной и расходники). */
  function vitalsCell(m) { return '<div class="vit-row' + (m.key === 'me' ? ' vit-me' : '') + '"><b>' + esc(heroName(m.key) || B.CLASSES[clsOf(m.key)].name) + '</b><span class="vit-two">' + vitalsBars(m, true) + '</span>' + mealBuffs(m) + '</div>'; }
  /* Экран между комнатами: весь отряд и что кто ест; раз в секунду. */
  function roomRows() {
    return roomMeals().map(vitalsCell).join('') + ateLine();
  }
  let restTimer = null;
  function roomDraw() {
    const el = $('runvitals'), html = roomRows(); if (el && el._html !== html) { el._html = html; MOTION.patch(el, html); }
    const line = $('runstat'); if (line && !line.querySelector('b')) line.textContent = roomShort(); /* «Авто: …» не трогает */ vitalsLiveFight();
    const rest = $('rrest'); if (rest) { rest.disabled = !roomRestCan(); const text = run.resting ? 'Отдыхаем…' : 'Отдохнуть'; resToolText('rrest', text); }
    clearTimeout(restTimer); if (run && run.resting) restTimer = setTimeout(roomDraw, 200);
  }
  function vitalsRefresh(root) {
    if (!root && (vitalsFighting() || run && run.state === 'between')) { vitalsLiveFight(); return; }
    const list = Array.from((root || document).querySelectorAll('[data-vitals]')).filter(function (el) { return root || el.offsetParent; }); if (!S.hero) return;
    const units = vitalsNow(); vitalsLive = Object.keys(S.hero.vitals.who).length > 0; list.forEach(function (el) { const html = vitalsPart(el, units); if (el._html !== html) { el._html = html; MOTION.patch(el, html); } }); mendDraw(units);
  }
  /* Идёт бой: полоски шапки — те же числа, что у героя в бою (владелец 2026-12-29: «хп и мана… не соответствует тому, что в бою»); зовёт paintTokens (130). */
  function vitalsLiveFight() {
    const el = document.querySelector('#w-head [data-vitals="head"]'); if (!el || !S.hero) return; /* видна ли шапка, не спрашивать: на каждой перерисовке боя это заставляет браузер считать всю страницу */
    const rest = !vitalsFighting() && run && run.carry && run.carry[run.party.findIndex(function (p) { return p.key === 'me'; })]; /* между комнатами подземелья */
    const h = rest || vitalsFighting() && st.heroes.find(function (x) { return x.pkey === 'me'; }); if (!h) return;
    const d = (h.effects || []).find(function (f) { return f.kind === 'drink' && f.sec > 0; });
    const html = vitalsPart(el, [{ key: 'me', hp: Math.max(0, rest ? h.hp : hpOf(h)), maxHp: h.maxHp, mana: h.mana, maxMana: h.maxMana, meal: rest && rest.meal || (d ? { mana: { id: d.meal, left: Math.ceil(d.sec / B.recovery.TICK), per: d.per } } : {}) }]);
    if (el._html !== html) { el._html = html; MOTION.patch(el, html); }
  }
  function mendPlace() { return partyHeroes(vitalsNear()).some(B.mendSpell) ? '<div class="mend mend-after"></div>' : ''; }
  function vitalsHtml(kind, key) { return '<span class="vit vit-' + kind + '" data-vitals="' + kind + '"' + (key ? ' data-key="' + esc(key) + '"' : '') + '></span>'; }
  /* Мало здоровья, а в ячейке нет еды или зелья (владелец 2026-12-26: «когда меньше 35%, ненадолго появляется добавить зелье или еду… типа как окошко
     с выполненным квестом»): на карте, один раз на каждое падение, само уходит; бою не мешает. Зелий у торговца нет — о них говорит, только когда зелье есть в сумке. */
  const LOW_HEALTH = 0.35;
  let lowTold = '';
  function lowSupplies() {
    const me = S.hero.vitals.who.me, lv = hLevel('me');
    if (!me || me.hp >= LOW_HEALTH) { lowTold = ''; return; }
    if (autoQuest || lowTold === S.hero.id || !mapShown() || !$('battle').hidden || S.walk || S.amb || S.trip || S.gatherBusy || tavBusy
      || document.querySelector('dialog[open], .qsheet:not([hidden]):not(#qsheet), #pop:not([hidden]), #gtoast.on, #lvup.on, #az-newskill:not([hidden]), #az-hardcore:not([hidden]), #az-specpick:not([hidden])')) return;
    const has = function (id) { return !!id && inventoryCount(S.hero.items, id) > 0; }, heals = function (i) { return !!(i && i.consumable && i.consumable.health); };
    const bag = function (slot) { return function () { openSlotBag({ dataset: { conSlot: String(slot) } }); }; }, acts = [], slots = heroSlots();
    const free = slots.findIndex(function (id) { return !has(id) && !liveBuffs().some(function (b) { return b.id === id; }); });
    if (!me.food && !has(mealOf('health')) && !(mageLevel() && B.recovery.conjured(mageLevel(), 'health', lv))) acts.push(mealSpare('health') ? { text: 'Добавить еду', run: bag(Math.max(0, free)) } : { text: 'К торговцу за едой', run: function () { townOpen('Торговец', vendorOpen); } });
    if (free !== -1 && !slots.some(function (id) { return has(id) && heals(consumableItem(id)); }) && gearItems.some(function (i) { return heals(i) && has(i.id) && !consumableWhy(i); })) acts.push({ text: 'Добавить зелье', run: bag(free) });
    if (!acts.length) return;
    lowTold = S.hero.id; tvToast('Мало здоровья: ' + Math.max(1, Math.round(me.hp * 100)) + '%', 6000, acts);
  }
  document.addEventListener('click', function () { if (S.walk) toastActsHide(); }); /* герой пошёл — впереди может быть бой */
  setInterval(function () { if (S.hero && !document.hidden && run && run.state === 'between' && !$('result').hidden) roomDraw(); }, 1000);
  setInterval(function () { if (!S.hero || !S.hero.vitals || document.hidden || vitalsBusy()) return; if (vitalsLive || Object.keys(S.hero.vitals.who).length) vitalsRefresh(); lowSupplies(); }, 1000);
