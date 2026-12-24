  /* Ячейки зелий главного героя (STAT-01 Э9, решения владельца 2026-12-12: две ячейки в «Отряде», момент в бою выбирает ИИ — B: potionUse, 235).
     В ячейке — вид зелья, запас — вся его стопка в сумке. Хранится в hero.potions: [id, id]; без поля (старое сохранение) ячейки пустые.
     Выпитое зелье уходит из сумки сразу, даже если бой проигран или брошен; на полигоне зелий нет. */
  function potionGoods() { return gearItems.filter(function (i) { return i.potion && inventoryCount(S.hero.items, i.id) > 0; }).sort(function (a, b) { return (b.requiredLevel || 1) - (a.requiredLevel || 1) || a.id - b.id; }); }
  function potionPicks() {
    const own = potionGoods().filter(function (i) { return (i.requiredLevel || 1) <= hLevel('me'); }).map(function (i) { return i.id; });
    return (S.hero && Array.isArray(S.hero.potions) ? S.hero.potions : []).filter(function (id, n, all) { return own.indexOf(id) !== -1 && all.indexOf(id) === n; }).slice(0, B.POTIONS.slots);
  }
  function pickPotion(id) {
    if (!S.hero) return;
    const on = potionPicks(), at = on.indexOf(id);
    if (at !== -1) on.splice(at, 1); else { on.push(id); if (on.length > B.POTIONS.slots) on.shift(); } /* третье зелье заменяет выбранное раньше всех */
    S.hero.potions = on; save();
  }
  function potionPanel(k) {
    if (k !== 'me' || !S.hero) return '';
    const on = potionPicks(), goods = potionGoods();
    const cards = goods.map(function (i) {
      const open = (i.requiredLevel || 1) <= hLevel('me');
      return '<button type="button" role="checkbox" class="az-spec-card" data-cpotion="' + i.id + '" data-pk="me" aria-checked="' + (on.indexOf(i.id) !== -1) + '"' + (open ? '' : ' disabled') + '>' + prepIcon('src="' + azItemIconSrc(i.icon) + '"')
        + '<span style="white-space:normal">' + esc(i.name) + '</span><small>' + (open ? '×' + inventoryCount(S.hero.items, i.id) : 'с ' + i.requiredLevel + ' ур.') + '</small></button>';
    }).join('');
    return '<div class="az-spec az-spec-party" data-prep="potions"><div class="az-spec-head"><p class="sect" style="margin:0">Зелья · ' + on.length + ' из ' + B.POTIONS.slots + '</p></div>'
      + (goods.length ? '<div class="az-spec-cards" role="group" aria-label="Зелья" style="--az-spec-n:' + (goods.length === 3 ? 3 : 2) + '">' + cards + '</div><p class="hint">Герой пьёт сам, когда здоровья или маны меньше 35%.</p>' : '<p class="hint">В сумке зелий нет. Они выпадают из врагов.</p>') + '</div>';
  }
  function potionArg(k) {
    if (k !== 'me' || !S.hero || S.polyOn) return undefined;
    return potionPicks().map(function (id) { const i = gearItems.find(function (x) { return x.id === id; }); return { id: id, name: i.name, count: inventoryCount(S.hero.items, id), health: i.potion.health, mana: i.potion.mana }; });
  }
  function payPotions(evs) {
    if (!S.hero || !st || st.test) return;
    const drunk = evs.filter(function (e) { return e.t === 'potion'; }); if (!drunk.length) return;
    drunk.forEach(function (e) { const left = inventoryCount(S.hero.items, e.item) - 1; if (left > 0) S.hero.items[e.item] = left; else delete S.hero.items[e.item]; });
    save();
  }
