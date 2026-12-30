  /* Разбойник по Classic 1.12 (Э7, владелец 2026-12-23). Образец — маг (226): умения тренера одинаковы у всех спеков и до 10 ур. без спека
     (ROGUE_TRAINER, 010), один ИИ на всех. Числа — ранги Classic (src/generated/classic-spells.json, ROGUE_SPELLS и rogue_numbers в
     scripts/build_classic_data.py): энергия, бонус к урону оружия (bonus, pct), приёмы серии (combo), таблица завершающих (points),
     секунды (secs). Таланты — 240 (ROGUE_COMBAT/ASSN/SUBT), их действие — здесь.
     Адаптации к автобою (правило 15 плана; решения владельца 2026-12-23):
     — бой начинается из незаметности; первый удар: с кинжалом Внезапный удар (18), иначе Подлый трюк (26) или Гаррота (14). Один разбойник
       (или тот, кто начнёт с Ошеломления) ходит первым — это его бой из незаметности; в отряде он ждёт своей очереди незаметным;
     — «за спиной» (behindFoe): удар из незаметности, враг бьёт другого или под оглушением. Враг, которого не контролируют, стоит лицом;
     — энергия идёт тиками Classic: +20 каждые 2 с по часам хода (energyTick), ИИ ждёт тик внутри хода (h.wantEnergy);
     — приёмы серии висят на одной цели (h.cpTgt): смена или гибель цели их теряет, разбойник добивает свою цель (comboTarget);
     — яды нанесены до боя, весь бой: основная рука — Быстродействующий, вторая — Смертельный (до 30 ур. тоже Быстродействующий); выбор
       игрока — с тумблером скрытности. Шанс яда и талантов оружия — на каждый удар: белых ударов за ход — секунды / скорость оружия;
     — перезарядки 5–10 мин (Ускользание, Исчезновение, Ослепление, Выброс адреналина, Подготовка) идут по часам хода — за бой это один раз;
       в подземелье — раз за заход (longUsed, 180); Подготовка возвращает остальные. */
  const ROGUE_CLASSIC = Object.freeze({
    pocketLevel: 4, pocketTypes: ['humanoid', 'undead'],
    parryLevel: 12, parry: 0.05,
    /* SpellMisc.Attributes_1 0x08000000 (клиент 1.15.9): промах возвращает 80% энергии; у завершающих ударов флага нет, но приёмы серии остаются. */
    refunds: ['sinister', 'backstab', 'gouge', 'kick', 'garrote', 'ambush', 'cheapshot', 'ghostlystrike', 'hemorrhage', 'sap', 'feint'],
    combo: ['sinister', 'backstab', 'gouge', 'garrote', 'ambush', 'cheapshot', 'ghostlystrike', 'hemorrhage'],
    onceLong: ['evasion', 'sprint', 'vanish', 'blind', 'adrenaline', 'preparation'],
    spotted: { base: 0.15, perLevel: 0.03, min: 0.05, max: 0.35 },
    coldBlood: ['sinister', 'backstab', 'ambush', 'eviscerate'], /* 14177: «next Sinister Strike, Backstab, Ambush, or Eviscerate» */
    remorse: ['sinister', 'backstab', 'ambush', 'ghostlystrike'], remorseSecs: 20,
    lethality: ['sinister', 'gouge', 'backstab', 'ghostlystrike', 'hemorrhage'],
    murder: ['humanoid', 'giant', 'beast', 'dragonkin'],
    sapTypes: ['humanoid'], maceStun: [0.01, 0.02, 0.03, 0.04, 0.06], maceSecs: 3, expertise: [3, 5], expertTypes: ['sword', 'fist', 'dagger'],
    relentless: 25, serrated: 1.67, evisAp: 0.03, ruptureAp: 0.01, riposteSecs: 5
  });
  const POISONS = ['instantpoison', 'cripplingpoison', 'mindpoison', 'deadlypoison', 'woundpoison'];
  function rogueRank(h, skill) { return CLASSIC.spellRank(CLASSIC_SPELLS[skill].ranks, h.level || 1); }
  function rogueLevel(skill) { return ROGUE_TRAINER.find(function (x) { return x[0] === skill; })[1]; }
  function rogueT(h, id) { return (h && h.wt && h.wt[id]) || 0; }
  function isRogue(h) { return !!h && h.cls === 'rogue' && h.side === 'hero' && !h.pet && !h.dummy; }
  /* Цена в энергии с талантами: Улучшенный коварный удар −3/−5, Грязные делишки −10/−20 (Подлый трюк и Гаррота). */
  function rogueEnergyCost(h, skill) {
    let c = ENERGY_COST[skill];
    if (skill === 'sinister' && rogueT(h, 'impsinister')) c -= [3, 5][rogueT(h, 'impsinister') - 1];
    if (skill === 'cheapshot' || skill === 'garrote') c -= 10 * rogueT(h, 'dirtydeeds');
    return c;
  }
  /* Скорость только белых ударов: Мясорубка, Шквал клинков (Classic: attack speed; умения не ускоряются). */
  function rogueHaste(h) { return isRogue(h) ? h.effects.reduce(function (m, f) { return f.kind === 'mhaste' ? m * (1 + f.amt) : m; }, 1) : 1; }
  function offHandMul(h) { return isRogue(h) ? 1 + 0.10 * rogueT(h, 'dualspec') : h.cls === 'warrior' ? 1 + 0.05 * rogueT(h, 'dualwield') : 1; } /* воин: Специализация на бое двумя оружиями (23584…23588), +5% урона левой руки за ранг */
  /* Сколько ударов оружием в этом событии урона: умение — один основной рукой, белые удары — секунды / скорость каждой руки. */
  function rogueStrikes(h, opt) {
    if (!opt.auto) return { main: 1, off: 0 };
    const secs = (opt.secs === undefined ? TURN_SEC : opt.secs) * rogueHaste(h) / swingSlowOf(h), off = h.classic.off;
    return { main: secs / mainSpeed(h), off: off ? secs / off.speed : 0 };
  }
  /* Кинжал в основной руке (Удар в спину, Внезапный удар — «Requires Daggers»). */
  function rogueDagger(h) { return !!(h.classic && h.classic.main && h.classic.main.type === 'dagger' && !disarmed(h)); }
  /* Число удара (rankHit, 120): (удар оружием + bonus) × pct (Spell::EffectWeaponDmg); Потрошение — от–до за приёмы серии + сила атаки × приёмы
     × 0,03 (cmangos-classic SpellEffects); Парализующий удар и Пинок — число ранга; Подлый трюк, Удар по почкам, Гаррота — без удара. */
  function rogueHit(st, h, opt, tgt) {
    const r = !opt.auto && !opt.dot && opt.skill && CLASSIC_SPELLS[opt.skill] ? rogueRank(h, opt.skill) : null; if (!r) return null;
    if (opt.skill === 'eviscerate') { const p = r.points[opt.combo - 1]; return p[0] + st.rnd() * (p[1] - p[0]) + meleeAP(h) * opt.combo * ROGUE_CLASSIC.evisAp; }
    if (r.weapon) return (classicHit(st, h, r.weapon === 'real' ? Object.assign({}, opt, { real: true }) : opt, tgt) + (r.bonus || 0)) * (r.pct || 100) / 100;
    return r.hit === undefined ? null : r.hit;
  }
  /* Таланты урона (talentDmgMul, 240). Кровотечения и яды — число ранга, помеченное opt.skill. */
  function rogueDmgMul(src, opt, tgt) {
    if (opt.refl) return 1;
    const T = function (id) { return rogueT(src, id); }, s = opt.skill;
    let m = ROGUE_CLASSIC.murder.indexOf(creatureOf(tgt)) !== -1 ? 1 + 0.01 * T('murder') : 1;
    if (s === 'eviscerate') m *= (1 + 0.05 * T('impeviscerate')) * (1 + 0.02 * T('aggression'));
    if (s === 'sinister') m *= 1 + 0.02 * T('aggression');
    if (s === 'backstab' || s === 'garrote' || s === 'ambush') m *= 1 + 0.04 * T('opportunity');
    if (s === 'rupture') m *= 1 + 0.10 * T('serrated');
    if (s === 'instantpoison' || s === 'deadlypoison') m *= 1 + 0.04 * T('vilepoisons');
    return m;
  }
  function rogueCritBonus(src, opt) {
    const s = opt.skill, main = src.classic.main, type = main ? main.kind || main.type : null; /* kind — вид оружия (меч, дробящее, кистевое, кинжал), type — форма (060) */
    let b = 0;
    if (type === 'dagger') b += 0.01 * rogueT(src, 'daggerspec');
    if (type === 'fist' || !type) b += 0.01 * rogueT(src, 'fistspec');
    if (s === 'backstab') b += 0.10 * rogueT(src, 'impbackstab');
    if (s === 'ambush') b += 0.15 * rogueT(src, 'impambush');
    const rm = !opt.auto && ROGUE_CLASSIC.remorse.indexOf(s) !== -1 && src.effects.find(function (f) { return f.kind === 'remorse'; });
    if (rm) { b += rm.amt; src.effects = src.effects.filter(function (f) { return f !== rm; }); }
    return b;
  }
  /* Смертоносность: бонус крита +6% за ранг. */
  function rogueCritMul(src, opt) { return ROGUE_CLASSIC.lethality.indexOf(opt.skill) !== -1 ? (1 + (CLASSIC.CRIT_MULTIPLIER.physical - 1) * (1 + 0.06 * rogueT(src, 'lethality'))) / CLASSIC.CRIT_MULTIPLIER.physical : 1; }
  /* Зазубренные клинки (14171…, аура 123: −1,67 брони за уровень и ранг): атаки не видят части брони. */
  function rogueArmorIgnore(src) { return isRogue(src) ? ROGUE_CLASSIC.serrated * src.level * rogueT(src, 'serrated') : 0; }
  /* Кровоизлияние на цели (16511…): каждый физический удар +N, 30 зарядов; белые удары хода — по числу ударов. */
  function rogueHemo(src, tgt, opt) {
    const f = tgt.side === 'enemy' && tgt.effects.find(function (x) { return x.kind === 'hemo'; }); if (!f) return 0;
    const n = Math.min(f.charges, !opt.auto || opt.blow || !src.classic ? 1 : Math.max(1, Math.round(opt.secs === undefined ? TURN_SEC / mainSpeed(src) : opt.secs / mainSpeed(src))));
    f.charges -= n; if (f.charges <= 0) tgt.effects = tgt.effects.filter(function (x) { return x !== f; });
    return f.amt * n;
  }
  /* Улучшенный удар по почкам: оглушённая им цель получает на 3/6/9% больше урона от всех. */
  function rogueTakenMul(tgt) { const f = tgt.side === 'enemy' && tgt.effects.find(function (x) { return x.kidney; }); return f ? 1 + f.kidney : 1; }
  /* Ослабление доспеха (8647…) не складывается с Расколом брони (Classic: одна группа) — берётся сильнейшее (armorAfterSunder, 220). */
  function exposeOf(t) { const f = t.effects && t.effects.find(function (x) { return x.kind === 'expose'; }); return f ? f.amt : 0; }

  /* Начало боя (110): Незаметность, Парирование с 12, яды на оружии. */
  function rogueClassicSetup(st) {
    st.heroes.forEach(function (h) {
      if (!isRogue(h)) return;
      const has = function (s) { return h.skills.indexOf(s) !== -1; };
      if (h.level >= ROGUE_CLASSIC.parryLevel) h.parryBase = (h.parryBase || 0) + ROGUE_CLASSIC.parry;
      if (has('stealth') && !h.seen) heroHide(h, 'stealth');
      const w = h.classic, coat = rogueCoat(h.level, h.poisonPick);
      h.coat = { main: w.main ? coat.main : null, off: w.off ? coat.off : null };
      const ids = [h.coat.main, h.coat.off].filter(function (x, i, a) { return x && a.indexOf(x) === i; });
      ids.forEach(function (id) { h.effects.push({ kind: 'coat', turns: 999, permanent: true, src: h.id, name: SKILLS[id].name, icon: SKILLS[id].icon, desc: roguePoisonText(h, id) + (h.coat.main === id && h.coat.off === id ? ' (обе руки)' : h.coat.main === id ? ' (основная рука)' : ' (вторая рука)') }); });
    });
  }
  /* Враг замечает разбойника в начале боя — «Адаптации Classic» (владелец 2026-12-30): шанс зависит от разницы уровней, Мастер маскировки
     (13958…) убирает его по пятой части за ранг. Замеченный начинает бой без приёмов из незаметности. */
  function rogueSpotted(st) {
    if (st.test) return;
    const C = ROGUE_CLASSIC.spotted, top = alive(st.enemies).reduce(function (a, e) { return Math.max(a, unitLevel(e)); }, 0);
    st.heroes.forEach(function (h) {
      if (!isRogue(h) || h.hp <= 0 || !heroHidden(h)) return;
      const p = Math.min(C.max, Math.max(C.min, C.base + C.perLevel * (top - h.level))) * (1 - 0.2 * rogueT(h, 'deception'));
      if (p < 1e-9 || st.rnd() >= p) return;
      h.effects = h.effects.filter(function (f) { return f.kind !== 'hidden'; });
      emit(st, { t: 'eskill', src: h.id, id: 'spotted', name: 'Замечен', icon: '👁️' }); log(st, h.name + ': враг заметил его в незаметности', 'bad');
    });
  }
  /* Спринт (2983…, 5 мин): догнать убегающего врага или вырваться из корней и замедления — Улучшенный спринт (13743, 13875), 50/100%.
     Корни не дают разбойнику хода, поэтому вырывается он до хода (rogueBreakFree: step, 170). */
  function rogueSnared(f) { return (f.kind === 'root' || f.kind === 'slow') && String(f.src || '').charAt(0) !== 'h'; }
  function rogueSprint(st, h) {
    if (h.skills.indexOf('sprint') === -1 || h.cd.sprint || !use(st, h, 'sprint')) return false;
    const r = rogueRank(h, 'sprint'); (h.longUsed = h.longUsed || {}).sprint = true;
    addEffect(h, { kind: 'sprint', sec: r.secs, src: h.id, name: SKILLS.sprint.name, icon: SKILLS.sprint.icon, desc: 'Бег быстрее на ' + r.run + '%' }); emit(st, { t: 'buff', tgt: h.id });
    if (rogueT(h, 'impsprint') && st.rnd() < 0.5 * rogueT(h, 'impsprint')) h.effects = h.effects.filter(function (f) { return !rogueSnared(f); });
    return true;
  }
  function rogueBreakFree(st, h) { if (isRogue(h) && rogueT(h, 'impsprint') && !stunned(h) && h.effects.some(rogueSnared)) rogueSprint(st, h); }
  /* Яды на оружии: выбор игрока (pick: main, off — id яда или 'none'; блок «Яды» в «Отряде», 06/180), пока яд открыт уровнем; без выбора —
     Быстродействующий и Смертельный (до 30 ур. — Быстродействующий на обеих руках). */
  function rogueCoat(level, pick) {
    const open = function (id) { return POISONS.indexOf(id) !== -1 && rogueLevel(id) <= level; }, base = { main: 'instantpoison', off: open('deadlypoison') ? 'deadlypoison' : 'instantpoison' }, out = {};
    ['main', 'off'].forEach(function (hand) { const x = pick && pick[hand]; out[hand] = x === 'none' ? null : open(x) ? x : open(base[hand]) ? base[hand] : null; });
    return out;
  }
  /* Вне боя (06/305). Скорость в незаметности: ранг Classic (−50/40/35/30%), Камуфляж (13975…) — +3 пункта за очко. */
  function stealthSpeed(level, talents) { return 1 - (rogueRank({ level: level }, 'stealth').slow - 3 * ((talents && talents.camouflage) || 0)) / 100; }
  /* Обшаривание карманов (921, с 4 ур.) по MaNGOS Zero: только гуманоид или нежить; удалось, если 10 + ур. разбойника − ур. врага больше
     случайного 0–19 (Spell::EffectPickPocket), иначе враг замечает; деньги — 10 × (0…ур. врага / 2 + 0…ур. разбойника / 2) меди
     (Player::SendLoot, LOOT_PICKPOCKETING). null — неудача. */
  function pickPocket(level, foeLevel, rnd) {
    const irand = function (max) { return Math.floor(rnd() * (max + 1)); };
    if (!(10 + level - foeLevel > irand(19))) return null;
    return 10 * (irand(Math.floor(foeLevel / 2)) + irand(Math.floor(level / 2)));
  }
  function hasPockets(key) { return !!ENEMIES[key] && ROGUE_CLASSIC.pocketTypes.indexOf(ENEMIES[key].creature) !== -1; }
  function rogueChance(h, r) { return r.chance / 100 + 0.02 * rogueT(h, 'imppoisons'); }
  function roguePoisonText(h, id) {
    const r = rogueRank(h, id), pc = 'Удар с шансом ' + Math.round(rogueChance(h, r) * 100) + '%: ';
    if (r.over) return pc + r.over + ' урона природой за ' + r.secs + ' с, до ' + r.stacks + ' слоёв';
    if (r.min) return pc + r.min + '–' + r.max + ' урона природой';
    return pc + (r.slow ? 'бег медленнее на ' + r.slow + '%' : r.casting ? 'заклинания читаются на ' + r.casting + '% дольше' : 'получаемое лечение −' + r.healing + ' за слой') + ' на ' + r.secs + ' с';
  }
  /* Вкладка героя (permanentEffects, 100): яды на оружии с 20 ур., числа ранга уровня героя; pick — выбор игрока (rogueCoat). */
  function roguePermanent(level, pick) {
    const h = { level: Number.isInteger(level) ? level : 1, wt: {} };
    const coat = rogueCoat(h.level, pick);
    return POISONS.filter(function (id) { return coat.main === id || coat.off === id; }).map(function (id) { return { id: id, kind: 'coat', name: SKILLS[id].name, icon: SKILLS[id].icon, level: rogueLevel(id), desc: roguePoisonText(h, id) + (coat.main !== id ? ' (вторая рука).' : coat.off === id ? ' (обе руки).' : ' (основная рука).') }; });
  }
  /* Яд сработал. Урон — природа, без крита и без меткости оружия (заклинание Classic: свой бросок попадания). */
  function roguePoison(st, h, tgt, id) {
    const r = rogueRank(h, id), s = SKILLS[id], base = { src: h.id, skill: id, name: s.name, icon: s.icon, sec: r.secs, poison: true };
    const miss = { type: 'magic', skill: id, school: 'nature', hitBonus: -(h.hitBonus || 0) };
    if (r.min) { damage(st, h, tgt, 1, Object.assign({ flat: r.min + st.rnd() * (r.max - r.min), noCrit: true, fx: s.name }, miss)); return; }
    if (!st.test && st.rnd() < missChance(h, tgt, 'magic', miss)) return;
    const old = tgt.effects.find(function (f) { return f.skill === id && f.src === h.id; });
    if (r.over || r.healing) {
      const n = Math.min(r.stacks || 5, (old ? old.stacks : 0) + 1);
      addEffect(tgt, Object.assign(base, { stacks: n }, r.over ? { kind: 'dot', mult: 1, flat: r.over * n, dur: r.secs, school: 'nature' } : { kind: 'healflat', amt: r.healing * n, desc: 'Получаемое лечение −' + r.healing * n }));
    } else if (r.slow) addEffect(tgt, Object.assign(base, { kind: 'slow', amt: 0, move: true, slowPct: r.slow, desc: 'Бег медленнее на ' + r.slow + '%' }));
    else addEffect(tgt, Object.assign(base, { kind: 'castslow', amt: r.casting / 100 }));
    emit(st, { t: 'debuff', tgt: tgt.id });
  }
  /* После удара разбойника (damage, 120): яды на обоих оружиях, специализации на мечах и дробящем, Шквал клинков, Печать судьбы. */
  function rogueAfterHit(st, h, tgt, opt, type, crit, dealt) {
    if (opt.dot || opt.refl || opt.extra || type === 'magic' || !h.classic) return;
    const T = function (id) { return rogueT(h, id); }, c = h.classic, n = rogueStrikes(h, opt);
    if (crit && !opt.auto && T('sealfate') && ROGUE_CLASSIC.combo.indexOf(opt.skill) !== -1 && st.rnd() < 0.20 * T('sealfate')) comboAdd(h, tgt, 1);
    if (hasEff(h, 'bflurry') && dealt > 0) { /* 13877: каждый удар задевает ещё одного врага рядом на тот же урон */
      const x = freeFoes(st).filter(function (e) { return e !== tgt && !heldOff(e); })[0];
      if (x) damage(st, h, x, 1, { flat: dealt / (1 + (h.raceAll || 0)), type: 'phys', refl: true, pure: true, noCrit: true, fx: SKILLS.flurry.name });
    }
    ['main', 'off'].forEach(function (hand) {
      const w = c[hand], id = h.coat && h.coat[hand], x = n[hand]; if (!w || !(x > 0) || (hand === 'main' && disarmed(h))) return;
      const k = Math.floor(x) + (x % 1 > 1e-9 && st.rnd() < x % 1 ? 1 : 0);
      for (let i = 0; i < k && tgt.hp > 0; i++) {
        if (id && st.rnd() < rogueChance(h, rogueRank(h, id))) roguePoison(st, h, tgt, id);
        if (w.kind === 'sword' && T('swordspec') && tgt.hp > 0 && st.rnd() < 0.01 * T('swordspec')) damage(st, h, tgt, 1, { type: 'phys', auto: true, extra: true, secs: mainSpeed(h) * swingSlowOf(h) / rogueHaste(h), fx: 'Специализация на владении мечами' });
        if (w.kind === 'mace' && T('macespec') && tgt.hp > 0 && !tgt.boss && st.rnd() < ROGUE_CLASSIC.maceStun[T('macespec') - 1]) meleeStun(st, h, tgt, ROGUE_CLASSIC.maceSecs, 'trigger', 'Оглушение дробящим оружием', SKILLS.kidneyshot.icon);
      }
    });
  }
  /* Враг погиб от руки разбойника — Беспощадные атаки (14144…). */
  function rogueKilled(h) { if (rogueT(h, 'remorseless')) addEffect(h, { kind: 'remorse', amt: 0.20 * rogueT(h, 'remorseless'), sec: ROGUE_CLASSIC.remorseSecs, src: h.id, name: 'Беспощадные атаки', icon: SKILLS.sinister.icon }); }
  /* Разбойник уклонился или парировал (damage, 120): Выучка — приём серии на свою цель, Ответный удар — окно 5 с после парирования. */
  function rogueAvoided(st, h, how) {
    if (!isRogue(h)) return;
    if (how === 'parry' && h.skills.indexOf('riposte') !== -1) h.riposteAt = ROGUE_CLASSIC.riposteSecs;
    const t = how === 'dodge' && rogueT(h, 'setup') ? comboTarget(st, h) : null;
    if (t && st.rnd() < 0.15 * rogueT(h, 'setup')) comboAdd(h, t, 1);
  }
  /* Ошеломление (6770…): гуманоид не в бою (целый, не цель отряда, без ДоТов — Х26), не босс; врагов 2–3, одно за раз. */
  function rogueSapTarget(st, h) {
    const foes = alive(st.enemies);
    if (h.skills.indexOf('sap') === -1 || h.sapped || foes.length < 2 || foes.length > 3 || foes.some(function (e) { return heldOff(e) || e.hp < e.maxHp || heroDotted(e); })) return null;
    const t = focusEnemy(st);
    return foes.filter(function (e) { return e !== t && !e.boss && ROGUE_CLASSIC.sapTypes.indexOf(creatureOf(e)) !== -1 && !hasEff(e, 'stun'); }).sort(function (a, b) { return b.atk - a.atk; })[0] || null;
  }
  /* Один ИИ разбойника. Порядок: из незаметности (Ошеломление, Умысел, Хладнокровие, первый удар) → свои беды (Ускользание, Исчезновение в
     отряде, Подготовка) → Ложный выпад, Пинок, Ослепление → Ответный удар → Выброс адреналина, Шквал клинков → завершающие → приёмы серии. */
  function rogueTurn(st, h) {
    const foes = alive(st.enemies); if (!foes.length) return;
    comboTurn(h, foes);
    h.wantEnergy = 0;
    if (heroHeld(h)) return;
    const T = function (id) { return rogueT(h, id); }, R = function (s) { return rogueRank(h, s); }, C = ROGUE_CLASSIC, t = comboTarget(st, h);
    const has = function (s) { return h.skills.indexOf(s) !== -1; }, once = function (s) { return C.onceLong.indexOf(s) !== -1; };
    const ready = function (s) { return has(s) && !h.cd[s] && !castElse(h, s) && weaponReady(h, s); };
    const sk = function (s) { return ready(s) && canPayEnergy(h, s); };
    const go = function (s) { if (!use(st, h, s)) return false; if (once(s)) (h.longUsed = h.longUsed || {})[s] = true; if (s === 'vanish' || s === 'blind') cdCut(h, s, 45 * T('elusiveness')); if (s === 'evasion') cdCut(h, s, 45 * T('endurance')); return true; };
    const self = function (s, eff) { addEffect(h, Object.assign({ src: h.id, name: SKILLS[s].name, icon: SKILLS[s].icon }, eff)); emit(st, { t: 'buff', tgt: h.id }); };
    /* Удар по цели: попал ли он (comboStrike, 222); промах возвращает 80% энергии (кроме завершающих). */
    const strike = function (s, x, opt) { return comboStrike(st, h, s, x, { rank: R(s), finisher: s === 'eviscerate', refund: C.refunds.indexOf(s) !== -1 ? rogueEnergyCost(h, s) : 0, hit: opt }); };
    const hidden = heroHidden(h), dagger = rogueDagger(h), others = alive(st.heroes).filter(function (x) { return x !== h && !x.dummy; });
    const attackers = foes.filter(function (e) { return e.aggro === h.id && !heldOff(e) && !stunned(e); });
    if (hidden) {
      const from = h.clock || 0, sap = rogueSapTarget(st, h);
      const whites = function () { hiddenWhites(st, h, from); };
      if (sap && sk('sap')) {
        go('sap'); h.sapped = true;
        const keep = T('impsap') && st.rnd() < 0.30 * T('impsap');
        if (strike('sap', sap)) { meleeStun(st, h, sap, R('sap').secs, null, SKILLS.sap.name, SKILLS.sap.icon, { brk: true }); log(st, h.name + ': «' + SKILLS.sap.name + '» — ' + sap.name, 'skill'); if (keep) heroHide(h, 'stealth'); }
        if (waitsForTank(st, h)) { h.holdSec = (h.clock || 0) + TURN_SEC; return; } /* дальше бой начинает танк (120) */
        whites(); return;
      }
      if (sk('premeditation')) { go('premeditation'); comboAdd(h, t, R('premeditation').combo); return; }
      const open = dagger && ready('ambush') ? 'ambush' : ready('cheapshot') && !t.boss ? 'cheapshot' : ready('garrote') && !bleedImmune(t) ? 'garrote' : dagger && ready('backstab') ? 'backstab' : 'sinister';
      if (open === 'ambush' && sk('coldblood') && !hasEff(h, 'coldblood')) { go('coldblood'); self('coldblood', { kind: 'coldblood', only: C.coldBlood, turns: 99 }); return; }
      if (!canPayEnergy(h, open)) { h.wantEnergy = rogueEnergyCost(h, open); return; }
      go(open);
      if (strike(open, t)) {
        if (open === 'cheapshot') meleeStun(st, h, t, R(open).secs, 'control', SKILLS[open].name, SKILLS[open].icon);
        if (open === 'garrote') { const r = R(open); addEffect(t, { kind: 'dot', bleed: true, mult: 1, flat: r.tick * r.secs / r.period, sec: r.secs, dur: r.secs, src: h.id, skill: open, name: SKILLS[open].name, icon: SKILLS[open].icon }); emit(st, { t: 'debuff', tgt: t.id }); }
        if (t.hp > 0 && (open === 'ambush' || open === 'garrote' || open === 'cheapshot') && T('initiative') && st.rnd() < 0.25 * T('initiative')) comboAdd(h, t, 1);
      }
      whites(); return;
    }
    if (foes.some(function (e) { return foeOutOfReach(h, e, {}, 'phys') && (e.id === h.cpTgt || foes.length === 1); }) && rogueSprint(st, h)) return; /* догнать убегающего */
    /* Свои беды. */
    const danger = attackers.length > 2 || (attackers.length && pct(h) < (attackers.length > 1 ? 0.7 : 0.5));
    if (danger && attackers.some(function (e) { return !enemyCaster(e) || hasEff(e, 'silence'); }) && sk('evasion') && !hasEff(h, 'dodge')) { go('evasion'); self('evasion', { kind: 'dodge', amt: R('evasion').dodge / 100, sec: R('evasion').secs }); return; }
    if (others.length && attackers.length && pct(h) < 0.5 && sk('vanish')) { /* в отряде: угроза сброшена, следующий удар — снова из незаметности; один — нет: бой кончился бы */
      go('vanish'); h.effects = h.effects.filter(function (f) { return f.kind !== 'root' && f.kind !== 'slow'; });
      foes.forEach(function (e) { if (e.threat) e.threat[h.id] = 0; }); heroHide(h, 'stealth'); emit(st, { t: 'buff', tgt: h.id }); foes.forEach(function (e) { refreshAggro(st, e); }); return;
    }
    if (danger && sk('preparation') && h.longUsed && h.longUsed.evasion && !hasEff(h, 'dodge')) { go('preparation'); Object.keys(h.cd).forEach(function (k) { if (k !== 'preparation' && !(h.cd[k] >= 900)) h.cd[k] = 0; }); h.longUsed = { preparation: true }; return; }
    /* Ложный выпад (1966…): угроза −N, когда разбойника бьют, а в отряде есть танк. */
    if (attackers.length && others.some(function (x) { return x.role === 'tank'; }) && sk('feint')) { const x = attackers[0]; go('feint'); if (strike('feint', x)) x.threat[h.id] = Math.max(0, (x.threat[h.id] || 0) + R('feint').threat * (1 + 0.10 * T('sleight'))); return; }
    const caster = foes.filter(function (e) { return !e.boss && enemyCaster(e) && !hasEff(e, 'silence') && !hasEff(e, 'stun') && !heldOff(e); }).sort(function (a, b) { return b.atk - a.atk; })[0];
    if (caster && sk('kick')) { go('kick'); if (strike('kick', caster) && caster.hp > 0) { addEffect(caster, { kind: 'silence', sec: R('kick').secs, src: h.id, name: SKILLS.kick.name, icon: SKILLS.kick.icon }); lockSilence(st, h, caster, T('impkick'), R('kick').secs, 2); /* Улучшенный пинок (13754, 13867) */ emit(st, { t: 'debuff', tgt: caster.id }); } return; }
    /* Ослепление (2094): второй враг бьёт разбойника — 10 с вне боя, урон снимает. */
    const second = attackers.length > 1 && attackers.filter(function (e) { return e !== t && !e.boss && !heroDotted(e); }).sort(function (a, b) { return b.atk - a.atk; })[0];
    if (second && pct(h) < 0.8 && sk('blind')) { go('blind'); if (strike('blind', second)) meleeStun(st, h, second, R('blind').secs, 'blind', SKILLS.blind.name, SKILLS.blind.icon, { brk: true }); return; }
    if (h.riposteAt > 0 && sk('riposte')) { go('riposte'); h.riposteAt = 0; strike('riposte', t); return; }
    /* Сколько ещё бить: средний белый удар в секунду и здоровье врагов. */
    const c = h.classic, avg = function (w) { const x = CLASSIC.weaponHit(w, meleeAP(h), false); return (x.min + x.max) / 2 / (w ? w.speed : CLASSIC.UNARMED.speed); };
    const wps = (avg(disarmed(h) ? null : c.main) + (c.off ? avg(c.off) * CLASSIC.OFF_HAND_DAMAGE * offHandMul(h) : 0)) * (1 - CLASSIC.armorReduction(armorAfterSunder(t), h.level));
    const free = freeFoes(st), left = free.reduce(function (a, e) { return a + e.hp; }, 0), long = left / Math.max(1, wps * 2) / (1 + others.length);
    if (sk('adrenaline') && h.energy < 40 && long > R('adrenaline').secs) { go('adrenaline'); self('adrenaline', { kind: 'adrenaline', amt: R('adrenaline').regen / 100, sec: R('adrenaline').secs }); return; }
    if (sk('flurry') && free.length > 1) { const r = R('flurry'); go('flurry'); self('flurry', { kind: 'mhaste', amt: r.haste / 100, sec: r.secs }); addEffect(h, { kind: 'bflurry', sec: r.secs, src: h.id, name: SKILLS.flurry.name + ': второй враг', icon: SKILLS.flurry.icon }); return; }
    /* Завершающие удары. Числа — ранги с талантами; броню Рваная рана не видит. */
    const cp = comboOn(h, t), back = dagger && has('backstab') && behindFoe(h, t);
    if (cp) {
      const ar = 1 - CLASSIC.armorReduction(Math.max(0, armorAfterSunder(t) - rogueArmorIgnore(h)), h.level);
      const ev = has('eviscerate') ? R('eviscerate').points[cp - 1] : null, evis = ev ? ((ev[0] + ev[1]) / 2 + meleeAP(h) * cp * C.evisAp) * rogueDmgMul(h, { skill: 'eviscerate' }, t) * ar : 0;
      const rp = has('rupture') ? R('rupture').points[cp - 1] : null, rup = rp ? (rp[0] + meleeAP(h) * C.ruptureAp * Math.min(3, cp) * rp[1] / R('rupture').period) * rogueDmgMul(h, { skill: 'rupture' }, t) : 0;
      const sd = has('sliceanddice') ? R('sliceanddice') : null, sdSecs = sd ? sd.points[cp - 1] * (1 + 0.15 * T('impslice')) : 0;
      const finish = function (s) {
        if (!canPayEnergy(h, s)) { h.wantEnergy = rogueEnergyCost(h, s); return true; }
        go(s);
        const ok = s === 'sliceanddice' || strike(s, t, { combo: cp }); if (!ok) return true; /* промах: приёмы серии остались (Spell::finish) */
        if (h.cpTgt === t.id) h.cp = 0;
        if (T('relentless') && st.rnd() < 0.20 * cp) h.energy = Math.min(h.maxEnergy, h.energy + C.relentless);
        if (t.hp > 0 && T('ruthlessness') && st.rnd() < 0.20 * T('ruthlessness')) comboAdd(h, t, 1);
        return false;
      };
      if (evis >= t.hp) { finish('eviscerate'); return; }
      /* Мясорубка: пока её нет, если ускорение белых ударов за её время (и время боя) даёт больше, чем Потрошение за те же приёмы. */
      if (sd && !h.effects.some(function (f) { return f.skill === 'sliceanddice'; }) && sd.haste / 100 * wps * Math.min(sdSecs, long) > evis) { if (!finish('sliceanddice')) self('sliceanddice', { kind: 'mhaste', skill: 'sliceanddice', amt: sd.haste / 100, sec: sdSecs }); return; }
      const kidneyOn = ready('kidneyshot') && !t.boss && !hasEff(t, 'stun') && t.aggro === h.id;
      if (kidneyOn && cp >= 3 && (pct(h) < 0.6 || enemyCaster(t)) && t.hp > 2 * evis) { if (!finish('kidneyshot')) meleeStun(st, h, t, R('kidneyshot').points[cp - 1], 'kidney', SKILLS.kidneyshot.name, SKILLS.kidneyshot.icon, { kidney: 0.03 * T('impkidney') }); return; }
      if (cp >= h.maxCp) {
        const ex = has('exposearmor') ? R('exposearmor').points[cp - 1] * (1 + 0.25 * T('impexpose')) : 0;
        if (ex > Math.max(sunderOf(t), exposeOf(t)) && t.boss && others.filter(function (x) { return x.type === 'phys'; }).length && !others.some(function (x) { return x.cls === 'warrior'; })) { if (!finish('exposearmor')) { addEffect(t, { kind: 'expose', amt: ex, sec: R('exposearmor').secs, src: h.id, name: SKILLS.exposearmor.name, icon: SKILLS.exposearmor.icon, desc: 'Броня −' + ex }); emit(st, { t: 'debuff', tgt: t.id }); } return; }
        if (rup > evis && !bleedImmune(t) && !t.effects.some(function (f) { return f.skill === 'rupture' && f.src === h.id; }) && t.hp > 1.5 * rup) { if (!finish('rupture')) { addEffect(t, { kind: 'dot', bleed: true, mult: 1, flat: rup / rogueDmgMul(h, { skill: 'rupture' }, t), sec: rp[1], dur: rp[1], src: h.id, skill: 'rupture', name: SKILLS.rupture.name, icon: SKILLS.rupture.icon }); emit(st, { t: 'debuff', tgt: t.id }); } return; }
        if (evis) { if (sk('coldblood') && !hasEff(h, 'coldblood')) { go('coldblood'); self('coldblood', { kind: 'coldblood', only: C.coldBlood, turns: 99 }); return; } finish('eviscerate'); return; }
      }
    }
    /* Приёмы серии. Призрачный удар — когда бьют; Парализующий удар — один на один, здоровья меньше 60%, последним ударом хода: белые
       удары остановлены, враг теряет секунды своего хода (урон снял бы паралич). */
    if (attackers.length && sk('ghostlystrike')) { go('ghostlystrike'); if (strike('ghostlystrike', t)) self('ghostlystrike', { kind: 'dodge', amt: R('ghostlystrike').dodge / 100, sec: R('ghostlystrike').secs }); return; }
    const main = back ? 'backstab' : has('hemorrhage') && !(dagger && others.length) ? 'hemorrhage' : 'sinister', ticks = Math.floor(((h.energyT || 0) + roundLeft(h)) / ENERGY_TICK.secs);
    if (!others.length && foes.length === 1 && attackers.length && pct(h) < 0.6 && sk('gouge') && !heroDotted(t) && !t.boss && h.energy + ENERGY_TICK.energy * ticks < R('gouge').energy + rogueEnergyCost(h, main)) {
      go('gouge'); if (strike('gouge', t) && t.hp > 0) { meleeStun(st, h, t, R('gouge').secs + 0.5 * T('impgouge'), null, SKILLS.gouge.name, SKILLS.gouge.icon, { brk: true, gouge: true }); h.holdSec = (h.clock || 0) - GCD.energy + R('gouge').secs + 0.5 * T('impgouge'); }
      return;
    }
    if (!canPayEnergy(h, main)) { h.wantEnergy = rogueEnergyCost(h, main); return; }
    if (!sk(main)) return;
    go(main);
    if (strike(main, t) && main === 'hemorrhage' && t.hp > 0) { const r = R('hemorrhage'); addEffect(t, { kind: 'hemo', amt: r.taken, charges: r.charges, sec: r.secs, src: h.id, name: SKILLS.hemorrhage.name, icon: SKILLS.hemorrhage.icon, desc: 'Каждый физический удар по цели сильнее на ' + r.taken }); }
  }
