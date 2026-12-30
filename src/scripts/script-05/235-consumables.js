  /* Расходники героя в бою (STAT-01 Э9; владелец 2026-12-12: момент выбирает ИИ, 2026-12-24: «тратятся когда ситуация подходит»;
     2026-12-30: одни ячейки на всё). Аргумент героя consumables: { items: [{ id, name, count, use }], buffs: [{ id, name, use }] }; use — поле consumable
     вещи, числа Classic 1.12 из её описания (scripts/build_quest_data.py). Виды:
     potion — здоровья или маны меньше 35% (как камень здоровья и самоцвет маны, 229 и 226), восстановление Classic 2 минуты на все зелья сразу;
     use — вещь для трудного боя (consumableHard), у каждой своё восстановление Classic; рыбий жир делит его с зельями;
     buff — свиток, эликсир, еда с сытостью: действуют с начала боя, срок в боях и на ком свиток считает игра (script-06, 184).
     h.given — что расходники дали за бой, для итогов (script-06, 160): [{ id, name, n — сколько раз, hp, mana, dmg — от взрыва, stats — у баффа }].
     За ход — одна вещь; хода не тратит. Часы — секунды боя (st.sec). */
  const CONSUMABLES = Object.freeze({ slots: 6, buffBattles: 10, below: 0.35, hurt: 0.6, potionCd: 120 });
  const BUFF_STAT_NAMES = Object.freeze({ str: 'силе', agi: 'ловкости', sta: 'выносливости', int: 'интеллекту', spi: 'духу', armor: 'броне' });
  function consumableStats(use) { return Object.keys(use.stats).map(function (k) { return '+' + use.stats[k] + ' к ' + BUFF_STAT_NAMES[k]; }).join(', '); }
  function consumableGiven(h, x) { const all = h.given = h.given || []; let r = all.find(function (g) { return g.id === x.id; }); if (!r) all.push(r = { id: x.id, name: x.name, n: 0, hp: 0, mana: 0, dmg: 0 }); return r; }
  /* До благословений и баффов отряда (110). */
  function consumablesSetup(h, arg) {
    if (!arg) return;
    const items = (arg.items || []).filter(function (x) { return x && x.count > 0 && x.use && x.use.type !== 'buff'; }).slice(0, CONSUMABLES.slots);
    if (items.length) h.items = items.map(function (x) { return { id: x.id, name: x.name, count: x.count, use: x.use }; });
    (arg.buffs || []).forEach(function (b) {
      const s = b.use.stats, scroll = b.use.group.indexOf('scroll:') === 0;
      if (s.armor) { h.armorValue = (h.armorValue || 0) + s.armor; }
      heroAddStats(h, s); consumableGiven(h, b).stats = consumableStats(b.use);
      if (h.primary) h.primary = Object.assign({}, h.primary, { values: Object.keys(h.primary.values).reduce(function (o, k) { o[k] = h.primary.values[k] + (s[{ strength: 'str', agility: 'agi', intellect: 'int' }[k]] || 0); return o; }, {}) }); /* лист характеристик (330) */
      h.effects.push({ kind: 'item', turns: 999, permanent: true, src: h.id, name: b.name, icon: '📜', item: b.id, scroll: scroll ? s : undefined, desc: consumableStats(b.use) });
    });
  }
  /* Кому свиток нужнее (владелец 2026-12-30: «на хила инту или дух, на танка манускрипт выносливости»): в Classic его читают и на союзника. Поровну — герою,
     никому не подходит — тоже ему: вещь в ячейку поставил игрок. Еда с сытостью и эликсиры — только себе, как в Classic. Возвращает номер бойца. */
  function scrollTarget(group, heroes) {
    const stat = group.indexOf('scroll:') === 0 ? group.slice(7) : '', mine = heroes.findIndex(function (h) { return h.isMain; });
    const worth = function (h) {
      const tank = h.role === 'tank', key = h.primary && h.primary.key, melee = h.type === 'phys' && !(h.classic && h.classic.shoots);
      if (stat === 'sta' || stat === 'armor') return tank ? 1 : 0;
      if (stat === 'int' || stat === 'spi') return !h.maxMana ? 0 : h.role === 'heal' ? 3 : key === 'intellect' ? 2 : 1;
      if (stat === 'str') return key === 'strength' ? tank ? 2 : 3 : melee ? 1 : 0;
      if (stat === 'agi') return key === 'agility' ? tank ? 2 : 3 : h.type === 'phys' ? 1 : 0;
      return 0;
    };
    let best = mine, top = mine === -1 ? -1 : worth(heroes[mine]);
    heroes.forEach(function (h, i) { const w = worth(h); if (w > top) { top = w; best = i; } });
    return best;
  }
  /* Свиток и бафф класса на ту же характеристику не складываются, действует сильнейший: сколько даёт бафф класса сверх свитка. */
  function overScroll(h, stat, amount) { return (h.effects || []).reduce(function (a, f) { return f.scroll && f.scroll[stat] ? Math.max(0, a - f.scroll[stat]) : a; }, amount); }
  function itemHaste(h) { return (h.effects || []).reduce(function (m, f) { return f.kind === 'itemhaste' ? m * (1 + f.amt) : m; }, 1); }
  function itemArmorCut(t) { return (t.effects || []).reduce(function (a, f) { return f.kind === 'itemacid' ? Math.max(a, f.amt) : a; }, 0); }
  function consumableHard(st, u) { const foes = alive(st.enemies); return foes.length > 1 || foes.some(eliteFoe) || u.hp < u.maxHp * CONSUMABLES.hurt; }
  function consumableUse(st, u) {
    if (!u.items || u.hp <= 0 || stunned(u) || mageEff(u, 'iceblock')) return;
    const foes = alive(st.enemies).filter(function (e) { return !heldOff(e); }); if (!foes.length) return;
    const now = battleSec(st), at = u.itemAt = u.itemAt || {}, hard = consumableHard(st, u);
    const key = function (x) { return x.use.type === 'potion' || x.use.effect === 'haste' ? 'potion' : 'i' + x.id; };
    const ready = u.items.filter(function (x) { const t = at[key(x)]; return x.count > 0 && (t === undefined || now - t >= (key(x) === 'potion' ? CONSUMABLES.potionCd : x.use.cd)); });
    const find = function (fn) { return ready.find(function (x) { return fn(x.use); }); };
    const low = u.hp < u.maxHp * CONSUMABLES.below, dry = u.maxMana > 0 && u.mana < u.maxMana * CONSUMABLES.below;
    const strong = foes.slice().sort(function (a, b) { return b.atk - a.atk || b.hp - a.hp; })[0], swings = !!u.classic && u.type !== 'magic' && !u.classic.shoots;
    /* Рыбий жир не занимает восстановление зелья, которое может понадобиться: пьётся, пока герой цел. */
    const pick = find(function (d) { return low && d.health; }) || find(function (d) { return dry && d.mana; }) ||
      (hard ? find(function (d) { return d.effect === 'bomb' && foes.length > 1 && !alive(st.enemies).some(heldOff); }) ||
        find(function (d) { return d.effect === 'blur' && u.hp < u.maxHp * CONSUMABLES.hurt && strong.type !== 'magic'; }) ||
        find(function (d) { return d.effect === 'acid' && strong.armorValue > 0 && st.heroes.some(function (h) { return h.hp > 0 && h.type !== 'magic'; }) && !strong.effects.some(function (f) { return f.kind === 'itemacid'; }); }) ||
        find(function (d) { return d.effect === 'haste' && swings && u.hp > u.maxHp * CONSUMABLES.hurt && !u.items.some(function (x) { return x.count > 0 && x.use.health; }); }) : null);
    if (!pick) return;
    const d = pick.use, roll = function (r) { return r[0] + st.rnd() * (r[1] - r[0]); }, got = [], given = consumableGiven(u, pick);
    pick.count--; given.n++; at[key(pick)] = now; emit(st, { t: 'item', id: u.id, item: pick.id, fx: pick.name });
    if (d.health) {
      const hp = Math.min(Math.round(roll(d.health)), u.maxHp - u.hp); u.hp += hp; given.hp += hp; if (u.stats) u.stats.heal += hp;
      if (hp > 0) { got.push('+' + hp + ' здоровья'); emit(st, { t: 'heal', src: u.id, tgt: u.id, amt: hp, crit: false, hot: false, fx: pick.name }); }
    }
    if (d.mana && u.maxMana) {
      const mana = Math.min(Math.round(roll(d.mana) * (u.manaUnit || 1)), Math.round(u.maxMana - u.mana)); u.mana += mana; given.mana += mana;
      if (mana > 0) got.push('+' + mana + ' маны'); if (!d.health) emit(st, { t: 'buff', tgt: u.id, fx: pick.name });
    }
    const on = function (t, eff) { addEffect(t, Object.assign({ sec: d.secs, src: u.id, name: pick.name, icon: '🎒', item: pick.id }, eff)); emit(st, { t: t === u ? 'buff' : 'debuff', tgt: t.id, fx: pick.name }); };
    if (d.effect === 'haste') { on(u, { kind: 'itemhaste', amt: d.pct / 100 }); got.push('атака быстрее на ' + d.pct + '%'); }
    if (d.effect === 'acid') { on(strong, { kind: 'itemacid', amt: d.armor }); got.push(strong.name + ': броня −' + d.armor); }
    if (d.effect === 'blur') { on(strong, { kind: 'miss', amt: d.pct / 100 }); got.push(strong.name + ' чаще промахивается'); }
    log(st, u.name + ': «' + pick.name + '»' + (got.length ? ' — ' + got.join(', ') : ''), 'good');
    if (d.effect === 'bomb') foes.forEach(function (e) {
      const was = e.hp; damage(st, u, e, 1, { type: 'magic', school: 'fire', flat: roll([d.min, d.max]), noCrit: true, fx: pick.name }); given.dmg += Math.max(0, Math.round(was - e.hp));
      if (e.hp > 0) addEffect(e, { kind: 'dot', flat: d.dot, mult: 1, sec: d.secs, dur: d.secs, school: 'fire', src: u.id, name: pick.name, icon: '🔥', item: pick.id });
    });
  }

