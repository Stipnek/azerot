  /* Расходники в бою (STAT-01 Э9, решения владельца 2026-12-12, строки 15 и 16): две ячейки героя, момент выбирает ИИ.
     Зелье (аргумент героя potions: [{ id, name, count, health: [от, до], mana: [от, до] }]) — числа Classic 1.12 из описания вещи: здоровья или маны
     меньше 35% (как камень здоровья и самоцвет маны, 229 и 226), хода не тратит (предмет). Восстановление Classic — 2 минуты на все зелья сразу,
     по часам боя (st.sec); камень здоровья и самоцвет маны в Classic 1.12 со своим временем. */
  const POTIONS = Object.freeze({ slots: 2, below: 0.35, cooldown: 120 });
  function potionBag(p) {
    return (p.potions || []).slice(0, POTIONS.slots).filter(function (x) { return x && x.count > 0 && (x.health || x.mana); }).map(function (x) { return { id: x.id, name: x.name, count: x.count, health: x.health, mana: x.mana }; });
  }
  function potionUse(st, u) {
    if (!u.potions || !u.potions.length || u.hp <= 0 || stunned(u) || mageEff(u, 'iceblock') || !alive(st.enemies).length) return;
    const now = st.sec || 0; if (u.potionAt !== undefined && now - u.potionAt < POTIONS.cooldown) return;
    const lowHp = u.hp < u.maxHp * POTIONS.below, lowMana = u.maxMana > 0 && u.mana < u.maxMana * POTIONS.below;
    const p = u.potions.find(function (x) { return x.count > 0 && lowHp && x.health; }) || u.potions.find(function (x) { return x.count > 0 && lowMana && x.mana; });
    if (!p) return;
    const roll = function (r) { return r[0] + st.rnd() * (r[1] - r[0]); }, got = [];
    p.count--; u.potionAt = now;
    if (p.health) {
      const hp = Math.min(Math.round(roll(p.health)), u.maxHp - u.hp); u.hp += hp; if (u.stats) u.stats.heal += hp;
      if (hp > 0) { got.push('+' + hp + ' здоровья'); emit(st, { t: 'heal', src: u.id, tgt: u.id, amt: hp, crit: false, hot: false, fx: p.name }); }
    }
    if (p.mana && u.maxMana) {
      const mana = Math.min(Math.round(roll(p.mana) * (u.manaUnit || 1)), Math.round(u.maxMana - u.mana)); u.mana += mana;
      if (mana > 0) got.push('+' + mana + ' маны');
    }
    if (!p.health) emit(st, { t: 'buff', tgt: u.id, fx: p.name });
    emit(st, { t: 'potion', id: u.id, item: p.id, fx: p.name }); log(st, u.name + ': «' + p.name + '» — ' + got.join(', '), 'good');
  }

