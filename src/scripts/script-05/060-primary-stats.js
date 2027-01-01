  /* STAT-01 (docs/stat-01-design-2026-12-12.md): Classic 1.12 numbers and MaNGOS Zero formulas, src/core/classic-stats.js on the data of scripts/build_classic_data.py. */
  const CLASSIC = __AZEROT_CORE_CLASSIC_STATS__(__AZEROT_DATA_CLASSIC_STATS__, withRares(__AZEROT_DATA_CLASSIC_CREATURES__, { creatures: RARE_DATA.creatures }), __AZEROT_DATA_CLASSIC_PETS__);
  const ITEM_BONUSES = __AZEROT_CORE_ITEM_BONUSES__(); /* src/core/item-bonuses.js: что дают надетые вещи */
  // Project adaptations. Primary stats are derived, never written into saves.
  const PRIMARY_NAMES = { strength: 'Сила', agility: 'Ловкость', intellect: 'Интеллект' };
  function primaryKey(cls, spec) {
    if (cls === 'warrior' || (cls === 'paladin' && spec !== 'holy')) return 'strength';
    if (cls === 'hunter' || cls === 'rogue' || (cls === 'druid' && (spec === 'bear' || spec === 'cat'))) return 'agility';
    return 'intellect';
  }
  /* Облик зверя друида, который держит спек: медведь с 10 ур. (классовый квест Classic), кошка с 20 (тренер). Спек кошки на 10–19 дерётся
     медведем, до 10 обликов нет — друид заклинатель. Без уровня — облик спека. Источники — 221-druid-feral.js. */
  function druidBeast(cls, spec, level) {
    if (cls !== 'druid' || (spec !== 'bear' && spec !== 'cat')) return null;
    if (level === undefined) return spec;
    return level < 10 ? null : spec === 'cat' && level >= 20 ? 'cat' : 'bear';
  }
  function resourceType(cls, spec, level) {
    const beast = druidBeast(cls, spec, level);
    if (cls === 'warrior' || beast === 'bear') return 'rage';
    if (cls === 'rogue' || beast === 'cat') return 'energy';
    return 'mana';
  }
  function primaryStats(cls, spec, level, bonuses) {
    const key = primaryKey(cls, spec), f = lvlFactor(level), base = {}, values = {};
    Object.keys(PRIMARY_NAMES).forEach(function (k) {
      base[k] = Math.max(1, Math.round((k === key ? 30 : 10) * f));
      const b = bonuses && Number(bonuses[k]);
      values[k] = Math.max(0, base[k] + (Number.isFinite(b) ? b : 0));
    });
    return { key: key, name: PRIMARY_NAMES[key], base: base, values: values,
      power: 0.5 + 0.5 * values[key] / base[key] };
  }
  /* STAT-01 Э2а (docs/stat-01-design-2026-12-12.md, section 14): a hero's own numbers are Classic 1.12 — race and class stats of the
     level (MaNGOS Zero player_levelstats) plus item stats; health, armor, attack power, melee crit and dodge by the emulator's rules.
     A race Classic lacks for the class (or none, as for a companion without one) takes the first Alliance race that has it. */
  const CLASSIC_RACES = Object.freeze(['human', 'dwarf', 'nelf', 'gnome']);
  function classicRace(race, cls) {
    if (race && CLASSIC.baseStats(race, cls, 1)) return race;
    const r = CLASSIC_RACES.find(function (x) { return CLASSIC.baseStats(x, cls, 1); });
    if (!r) throw new Error('No Classic race for class ' + cls);
    return r;
  }
  /* Weapon numbers of an item for CLASSIC.weaponHit: { min, max, speed, type }; type = the normalization class of the item
     (Unit::GetAPMultiplier: dagger 1.7, one hand 2.4, two hand 3.3, ranged 2.8). null when the item carries no Classic numbers. */
  const RANGED_WEAPONS = Object.freeze(['bow', 'gun', 'crossbow', 'thrown', 'wand']);
  const WAND_CLASSES = Object.freeze(['mage', 'priest', 'warlock']);
  function classicWeapon(item) {
    if (!item || !Array.isArray(item.dmg) || !(item.speed > 0)) return null;
    const min = Number(item.dmg[0]), max = Number(item.dmg[1]);
    if (!Number.isFinite(min) || !Number.isFinite(max) || max < min) return null;
    const type = RANGED_WEAPONS.indexOf(item.weaponType) !== -1 ? 'ranged' : item.twoHand ? 'twoHand' : item.weaponType === 'dagger' ? 'dagger' : 'oneHand';
    return { min: min, max: max, speed: Number(item.speed), type: type, kind: item.weaponType || null };
  }
  /* Расовые пассивки Classic 1.12 (spell_template), числа для боя; названия и тексты — RACES (090), сопротивления — RACE_RESIST (205):
     люди — дух +5% (20598), мечи и дробящее +5 навыка (20597, 20864); дворф — огнестрельное +5 (20595); гном — интеллект +5% (20591);
     ночной эльф — уклонение +1% (20582). Процент считается от всей характеристики, вместе с вещами и баффами (aura 137). */
  const RACE_BONUS = Object.freeze({
    human: { stat: { spi: 0.05 }, weaponSkill: { sword: 5, sword2h: 5, mace: 5, mace2h: 5 } }, dwarf: { weaponSkill: { gun: 5 } }, gnome: { stat: { int: 0.05 } }, nelf: { dodge: 0.01 }
  });
  function raceStat(race, key) { const b = RACE_BONUS[race]; return 1 + (b && b.stat && b.stat[key] || 0); }
  function classicHero(cls, spec, level, bonuses, race, weapons) {
    const r = classicRace(race, cls), b = CLASSIC.baseStats(r, cls, level), w = weapons || {}, hand = function (k) { const x = classicWeapon(w[k]), skill = ITEM_BONUSES.weaponSkill(bonuses, w[k]) + ITEM_BONUSES.weaponSkill(RACE_BONUS[race], w[k]); if (x && skill) x.skill = skill; if (x && w[k].procs) x.procs = w[k].procs; return x; };
    const add = function (k) { const v = Number(bonuses && bonuses[k]); return Number.isFinite(v) && v > 0 ? v : 0; };
    const stats = { str: b.str + add('strength'), agi: b.agi + add('agility'), sta: b.sta + add('stamina'), int: Math.floor((b.int + add('intellect')) * raceStat(race, 'int')), spi: Math.floor((b.spi + add('spirit')) * raceStat(race, 'spi')) };
    const form = druidBeast(cls, spec, level), out = {
      race: r, stats: stats, form: form,
      hp: CLASSIC.health(cls, level, stats.sta),
      armor: add('armorFlat') + CLASSIC.armorFromAgility(stats.agi),
      meleeAP: Math.max(0, CLASSIC.meleeAttackPower(cls, level, stats.str, stats.agi, null, 0)),
      rangedAP: Math.max(0, CLASSIC.rangedAttackPower(cls, level, stats.agi, form)),
      crit: CLASSIC.meleeCrit(cls, level, stats.agi) / 100, dodge: CLASSIC.dodge(cls, level, stats.agi) / 100,
      mana: CLASSIC.mana(cls, level, stats.int), spellCrit: CLASSIC.spellCrit(cls, level, stats.int) / 100, spiritMana: CLASSIC.spiritManaPerTurn(cls, stats.spi),
      main: hand('main'), off: hand('off'), ranged: hand('ranged'),
      shield: !!(bonuses && bonuses.shield), blockValue: bonuses && bonuses.shield ? CLASSIC.shieldBlockValue(add('block'), stats.str) : 0 /* Э4б: щит и значение блока */
    };
    out.itemArmor = add('armorFlat'); out.defense = add('defense');
    if (form) { const m = druidFormMods(form, level, stats, out.itemArmor); out.hp += m.hp; out.armor += m.armor; out.meleeAP = Math.max(0, CLASSIC.meleeAttackPower(cls, level, stats.str, stats.agi, null, 0)) + m.ap; }
    /* «Если на персонаже» (вещи Classic): сила атаки, крит оружием, уклонение; +1 защиты — +0,04% уклонения. Меткость, блок, парирование — applyClassicHero (110). */
    out.meleeAP += add('attackPower'); out.rangedAP += add('rangedAttackPower'); out.crit += add('crit') / 100; out.dodge += add('dodge') / 100 + out.defense * CLASSIC.DEFENSE_POINT;
    return out;
  }
  /* STAT-01 Э2а шаг 3 (владелец 2026-12-12): спутник вещей не носит и считается одетым в полный комплект своего качества и уровня —
     настоящие вещи Classic (item_template MaNGOS Zero; какие — docs/evidence/classic-outfits.md, правило выбора — scripts/build_classic_data.py).
     rarity — редкость спутника из таверны (0 обычный … 4 легендарный). Оружие по спеку: двуручное; Неистовство и разбойник —
     два одноручных с уровня боя двумя оружиями (CLASSIC_DUAL_WIELD), до него двуручное или одно одноручное; Защита и паладин-лекарь — одноручное и щит; охотник — ещё дальнее. */
  const CLASSIC_OUTFITS = __AZEROT_DATA_CLASSIC_OUTFITS__;
  /* Стиль воина (владелец 2026-12-08): двуручное, щит или два оружия (с уровня боя двумя руками Classic). Без бонусов — разницу дают
     оружие, щит и таланты. Без выбора — стиль спека. */
  const WARRIOR_STYLES = Object.freeze(['two', 'shield', 'dual']);
  function warriorStyle(spec, level, pick) {
    const dual = level >= CLASSIC_OUTFITS.dualWield.warrior;
    return WARRIOR_STYLES.indexOf(pick) !== -1 && (pick !== 'dual' || dual) ? pick : spec === 'prot' ? 'shield' : spec === 'fury' && dual ? 'dual' : 'two';
  }
  function outfitSet(cls, spec, level, q, styleOf) {
    const l = Math.max(1, Math.min(60, level));
    const key = cls + '.' + primaryKey(cls, spec), armor = CLASSIC_OUTFITS.armor[key], hands = CLASSIC_OUTFITS.weapons[cls] || {};
    if (!armor) throw new Error('No companion outfit for ' + key);
    const pick = function (hand) { const w = hands[hand] && hands[hand][q][l - 1]; return w ? { dmg: [w[0], w[1]], speed: w[2], weaponType: w[3], twoHand: hand === 'twoHand', entry: w[4] } : null; };
    const a = armor[q][l - 1], bonuses = { armorFlat: a[0], strength: a[1], agility: a[2], stamina: a[3], intellect: a[4], spirit: a[5] };
    const dual = CLASSIC_OUTFITS.dualWield[cls] && l >= CLASSIC_OUTFITS.dualWield[cls];
    const style = cls === 'warrior' ? warriorStyle(spec, l, styleOf) : null;
    const shield = style ? style === 'shield' : CLASSIC_OUTFITS.shieldClasses.indexOf(cls) !== -1 && (spec === 'prot' || (cls === 'paladin' && spec === 'holy'));
    const oneHanded = cls === 'rogue' || style === 'dual';
    const blade = cls === 'rogue' && spec !== 'combat' ? 'dagger' : 'oneHand'; /* Ликвидация и Скрытность — кинжалы (Удар в спину, Внезапный удар; Classic: «Requires Daggers») */
    const weapons = { main: oneHanded || shield ? pick(blade) : pick('twoHand') || pick('oneHand'), off: oneHanded && dual ? pick(blade) : null, ranged: cls === 'hunter' || WAND_CLASSES.indexOf(cls) !== -1 ? pick('ranged') : null }; /* охотник — лук; маг, жрец, чернокнижник — жезл (решение 5) */
    if (shield) { const sh = CLASSIC_OUTFITS.shield[q][l - 1]; if (sh) { bonuses.armorFlat += sh[0]; ['strength', 'agility', 'stamina', 'intellect', 'spirit'].forEach(function (k, i) { bonuses[k] += sh[i + 1]; }); bonuses.block = sh[6]; bonuses.shield = 1; } } /* sh[6] — блок щита Classic (Э4б) */
    /* Сила заклинаний комплекта (владелец 2026-12-13): у заклинателя (главная характеристика — интеллект) — синий комплект
       Classic уровня × шаг качества (classic-outfits.json spellPower); лекарь носит вещи на лечение, у них урона заклинаний меньше. */
    const SP = CLASSIC_OUTFITS.spellPower, heals = (CLASSES[cls].specs[spec] || {}).role === 'heal';
    const power = primaryKey(cls, spec) === 'intellect' ? { dmg: SP[heals ? 'healDmg' : 'dmg'][q][l - 1], heal: SP[heals ? 'heal' : 'dmg'][q][l - 1] } : null;
    return { bonuses: bonuses, weapons: weapons, power: power };
  }
  /* Сила вещей главного героя (владелец 2026-12-31: спутник не одет лучше героя; проценты редкости — сверх вещей героя): сумма всех характеристик надетого против
     полного зелёного комплекта Classic того же уровня, пустая ячейка — ноль. Какие именно характеристики — всё равно: чужие вещи отряд не раздевают. Броня и
     оружие сюда не входят: у комплекта они не бывают хуже серых. Прочие свойства — по цене характеристик Classic: у одной вещи выпадает либо +N силы, либо
     2N силы атаки, N/0,45 лечения, N/0,7 силы заклинаний (списки случайных свойств 1.12, src/generated/world-loot.json). */
  const OUTFIT_RATIO = ['poor', 'uncommon', 'rare', 'epic', 'legendary'].map(function (q) { return CLASSIC_OUTFITS.ratio[q]; });
  const GEAR_FLOOR = 0.3; /* наше число: в белых вещах характеристик нет, а отряд голым не остаётся */
  const STAT_PRICE = Object.freeze({ attackPower: 0.5, healing: 0.45, spellDamage: 0.7 });
  function gearSum(b, power) {
    const n = function (v) { return Number(v) > 0 ? Number(v) : 0; }, own = b || {}, sp = power || ITEM_BONUSES.spellPower(own) || { dmg: 0, heal: 0 };
    const dmg = n(sp.dmg) + Object.keys(sp.school || {}).reduce(function (m, k) { return Math.max(m, n(sp.school[k])); }, 0);
    return ['strength', 'agility', 'stamina', 'intellect', 'spirit'].reduce(function (sum, k) { return sum + n(own[k]); }, 0)
      + Math.max(n(own.attackPower), n(own.rangedAttackPower)) * STAT_PRICE.attackPower + dmg * STAT_PRICE.spellDamage + Math.max(0, n(sp.heal) - dmg) * STAT_PRICE.healing;
  }
  /* 1 — как в зелёных своего уровня; bonuses — сумма вещей (src/core/item-bonuses.js). */
  function gearRatio(cls, spec, level, bonuses) { const green = outfitSet(cls, spec, level, 1); return gearSum(bonuses) / gearSum(green.bonuses, green.power); }
  /* Владелец 2026-12-30: спутник одет как главный герой, редкость и звёзды прибавляют проценты сверху: +1% за каждую звезду (серый 1★ +1% … эпический
     5★ +20%, легендарный 5★ +25%: владелец 2027-01-01 — «не по 5%, а по 1 так же»; именные легенды сильны ультой, 237). */
  function companionBonus(rarity, stars) {
    const q = Math.max(0, Math.min(4, Math.trunc(Number(rarity) || 0))), k = Math.max(1, Math.min(5, Math.trunc(Number(stars) || 1)));
    return (5 * q + k) / 100;
  }
  /* Полный комплект вещей Classic силы power (1 — зелёный своего уровня, 1,79 — эпический): смесь двух соседних качеств; сильнее легендарного —
     легендарный, выросший дальше: характеристики в power раз, броня и оружие — на свою долю этого роста (как между зелёным и легендарным). */
  function outfitOfPower(cls, spec, level, power, style) {
    const top = OUTFIT_RATIO[4], p = Math.max(0, Math.min(top.stats, power)); let q = 0; while (q < 3 && p > OUTFIT_RATIO[q + 1].stats) q++;
    const lo = outfitSet(cls, spec, level, q, style), hi = outfitSet(cls, spec, level, q + 1, style), k = (p - OUTFIT_RATIO[q].stats) / (OUTFIT_RATIO[q + 1].stats - OUTFIT_RATIO[q].stats);
    const grow = function (kind) { const share = (top[kind] - 1) / (top.stats - 1); return power > top.stats ? (1 + (power - 1) * share) / top[kind] : 1; };
    const mix = function (x, y, kind) { return ((x || 0) + ((y || 0) - (x || 0)) * k) * grow(kind); };
    const o = { bonuses: {}, weapons: {}, power: hi.power && { dmg: Math.round(mix(lo.power.dmg, hi.power.dmg, 'stats')), heal: Math.round(mix(lo.power.heal, hi.power.heal, 'stats')) } };
    Object.keys(hi.bonuses).forEach(function (s) { o.bonuses[s] = s === 'shield' ? 1 : Math.round(mix(lo.bonuses[s], hi.bonuses[s], s === 'armorFlat' ? 'armor' : s === 'block' ? 'block' : 'stats')); });
    Object.keys(hi.weapons).forEach(function (hand) { /* урон в секунду — смесь, скорость и тип — оружия лучшего качества */
      const w = hi.weapons[hand], v = lo.weapons[hand], same = w && v ? w.speed / v.speed : 0;
      o.weapons[hand] = w && Object.assign({}, w, { dmg: w.dmg.map(function (d, i) { return mix(v ? v.dmg[i] * same : d, d, 'dps'); }) });
    });
    return o;
  }
  /* Комплект спутника. heroRatio — вещи главного героя (gearRatio), не ниже GEAR_FLOOR: спутники не раздеваются догола; без главного героя в бою (тесты,
     симуляторы) — полный комплект своей редкости. */
  function companionOutfit(cls, spec, level, rarity, stars, heroRatio, style) {
    const q = Math.max(0, Math.min(OUTFIT_RATIO.length - 1, Math.trunc(Number(rarity) || 0)));
    if (heroRatio === null || heroRatio === undefined) return Object.assign(outfitSet(cls, spec, level, q, style), { scale: OUTFIT_RATIO[q].stats });
    const power = Math.max(GEAR_FLOOR, heroRatio) * (1 + companionBonus(q, stars));
    return Object.assign(outfitOfPower(cls, spec, level, power, style), { scale: power });
  }
  /* STAT-01 Э2б (дизайн, раздел 18; владелец 2026-12-13: «делаем сразу как должно быть»): у каждого заклинания героя — высший
     ранг Classic его уровня (CLASSIC_SPELLS: ранги тренера, без книг AQ40; ниже уровня первого ранга — первый ранг): свой урон,
     лечение, урон и лечение по времени, щит и цена маны. CLASSIC_SPELL_PARTS — с какими множителями игра применяет каждую часть
     умения (ИИ 150, 225, 227): d — прямой урон, o — по времени (сумма тиков), h — прямое лечение, a — щит; значение части = число
     ранга / множитель игры, поэтому множители и таланты игры работают от числа ранга. Если у части игры нет своей части в Classic
     (Укус змеи бьёт сразу, в Classic только яд), все части урона (лечения) делят число Classic в доле своих множителей;
     heal — урон по времени этого умения на деле лечение (Обновление, Омоложение).
     Опорное заклинание класса (CLASSIC_SPELL_ANCHORS) — сила для умений без чисел Classic (печати, проки, таланты) и единица маны:
     запас Classic × (цена опорного умения в игре / мана его ранга), так все прежние числа маны игры остаются в тех же единицах. */
  const CLASSIC_SPELLS = __AZEROT_DATA_CLASSIC_SPELLS__;
  /* STAT-01 Э4: ранги тренера Classic умений воина на ярости (scripts/build_classic_data.py: npc_trainer MaNGOS Zero, подсказки Wowhead
     Classic): уровень, ярость и число ранга — bonus (оружие + N), hit (N или «X–Y» без оружия), over (кровотечение за всё время),
     base + perRage (Казнь), apPct (% силы атаки), armor (Раскол брони), gain (ярость Рывка). Герой берёт высший ранг своего уровня. */
  const CLASSIC_RESOURCE_RANKS = __AZEROT_DATA_CLASSIC_RESOURCE_RANKS__;
  function resourceRank(skill, level) { const d = CLASSIC_RESOURCE_RANKS[skill]; return d ? CLASSIC.spellRank(d.ranks, level) : null; }
  const CLASSIC_SPELL_ANCHORS = Object.freeze({
    mage: { dmg: [['fireball', 1.3, 'fireball']] },
    warlock: { dmg: [['shadowbolt', 1.3, 'shadowbolt']] },
    priest: { dmg: [['smiteh', 1.2, 'smiteh']], heal: [['lesserheal', 0.7, 'lesserheal'], ['pheal', 1.2, 'pheal'], ['greatheal', 1.6, 'greatheal']] },
    druid: { dmg: [['wrath', 1.0, 'wrath']], heal: [['htouch', 1.8, 'htouch']] },
    paladin: { dmg: [['jor', 1.0, 'crusader']], heal: [['holylight', 1.6, 'holylight']] },
    hunter: { dmg: [['arcshot', 1.2, 'arcshot']] }
  });
  const CLASSIC_SPELL_PARTS = Object.freeze({
    fireball: { d: 1.3, o: 0.9 }, frostbolt: { d: 1.2 }, scorch: { d: 0.8 }, fireblast: { d: 1.6 }, cone: { d: 0.6 }, arcexplosion: { d: 0.9 },
    missiles: { d: 2.0 }, frostnova: { d: 0.3 }, icebarrier: { a: 1 },
    /* маг 1.12 (Э7, 226): новые заклинания тренера и талантов бьют всем уроном ранга (множитель игры 1) */
    blizzard: { d: 1 }, flamestrike: { d: 1, o: 1 }, pyroblast: { d: 1, o: 1 }, blastwave: { d: 1 },
    /* маг 1.12, часть 2: щиты — всё число ранга с силой заклинаний, как Ледяная преграда */
    manashield: { a: 1 }, fireward: { a: 1 }, frostward: { a: 1 },
    shadowbolt: { d: 1.3 }, corruption: { o: 1.5 }, agony: { o: 1.4 }, immolate: { d: 0.7, o: 1.25 }, searing: { d: 1.1 }, conflag: { d: 2.2 },
    shadowburn: { d: 1.8 }, deathcoil: { d: 1.0 },
    /* чернокнижник 1.12 (Э7, 229): каналы бьют частью d по тикам, ДоТы — частью o; множитель игры 1 — весь урон ранга */
    drainsoul: { d: 1 }, drainlife: { d: 1 }, rainfire: { d: 1 }, hellfire: { d: 1 }, siphon: { o: 1 }, soulfire: { d: 1 }, doom: { d: 1 },
    /* друид 1.12 (Э7, 223): весь урон и лечение ранга (множитель игры 1); Гроза и Спокойствие — каналы по тикам */
    wrath: { d: 1 }, moonfire: { d: 1, o: 1 }, starfire: { d: 1 }, hurricane: { d: 1 }, entangle: { o: 1 }, insectswarm: { o: 1 },
    rejuv: { o: 1, heal: true }, regrowth: { h: 1, o: 1 }, tranq: { h: 1, heal: true }, htouch: { h: 1.8 },
    smiteh: { d: 1.2 }, mindblast: { d: 1.7 }, swp: { o: 1.5 }, holyfire: { d: 2.0, o: 2.4 }, mindflay: { d: 1.2 }, holynova: { d: 0.5, h: 0.4 },
    starshards: { d: 1.5 }, lesserheal: { h: 0.7 }, pheal: { h: 1.2 }, greatheal: { h: 1.6 }, flashheal: { h: 0.9 }, renew: { o: 1.65, heal: true },
    prayer: { h: 0.65 }, pws: { a: 1.9 }, desperate: { h: 1 },
    holylight: { h: 1.6 }, flash: { h: 0.85 }, exorcism: { d: 2.2 }, hammer: { d: 2.0 }, holywrath: { d: 1.2 }, hshock: { d: 1.4, h: 1.3 },
    pconsecrate: { o: 0.85 },
    arcshot: { d: 1.2 }, serpent: { o: 1 } /* Укус змеи — весь урон ранга за 15 с, мультипликатор эффекта 1 (228) */
  });
  /* Сила заклинаний (вещи) в числе ранга — правила Classic 1.12: прямое — время чтения / 3,5 (не меньше 1,5 с, не больше 3,5 с);
     по времени — длительность / 15; поддерживаемое — длительность / 3,5, не больше 1; у заклинания с обеими частями каждая часть
     — её коэффициент² / сумма коэффициентов; по площади — треть; щит — 0,1; ранг ниже 20 уровня — минус 3,75% за каждый уровень. */
  const CLASSIC_SPELL_AOE = Object.freeze(['cone', 'arcexplosion', 'frostnova', 'blizzard', 'flamestrike', 'blastwave', 'hurricane', 'tranq', 'holynova', 'prayer', 'pconsecrate', 'rainfire', 'hellfire']);
  function spellCoef(skill, r) {
    const pen = r.level < 20 ? 1 - (20 - r.level) * 0.0375 : 1, aoe = CLASSIC_SPELL_AOE.indexOf(skill) !== -1 ? 1 / 3 : 1;
    let d = (r.direct || r.heal) ? Math.min(Math.max(r.cast || 0, 1.5), 3.5) / 3.5 : 0, o = 0;
    if (r.over) o = r.over.ticks ? Math.min(r.dur || 0, 3.5) / 3.5 : (r.dur || 0) / 15;
    if (d && o) { const sum = d + o; d = d * d / sum; o = o * o / sum; }
    return { d: d * pen * aoe, o: o * pen * aoe, a: 0.1 * pen };
  }
  function spellAvg(r, level) { const lo = CLASSIC.rankAmount(r.min, level), hi = CLASSIC.rankAmount(r.max, level); return { avg: (lo + hi) / 2, spread: hi > lo ? (hi - lo) / (hi + lo) : 0 }; }
  function overTotal(n, level) { return CLASSIC.rankAmount(n, level) * (n.ticks || 1); }
  function rankCost(cls, r, level) { return r.manaPct ? r.manaPct / 100 * CLASSIC.mana(cls, level, 0) : r.mana; }
  /* Сила заклинаний вещей для умения: любой школы + его школы (вещи Classic: «урон от огня»); у комплекта спутника — одна на все. */
  function skillPower(skill, power) { return !power ? 0 : (power.dmg || 0) + (power.school && power.school[SKILL_SCHOOL[skill] || (skill === 'jor' ? 'holy' : '')] || 0); }
  function anchorAt(cls, list, level, power) {
    let best = null;
    list.forEach(function (a) { const r = CLASSIC.spellRank(CLASSIC_SPELLS[a[0]].ranks, level); if (!best || (r.level <= level && r.level > best.rank.level)) best = { a: a, rank: r }; });
    const r = best.rank, v = spellAvg(r.direct, level); v.avg += (typeof power === 'number' ? power : skillPower(best.a[0], power)) * spellCoef(best.a[0], r).d;
    return { skill: best.a[0], mult: best.a[1], rank: r.rank, spell: r.spell, ref: v.avg / best.a[1], spread: v.spread, mana: rankCost(cls, r, level), gameMana: MANA_COST[best.a[2]] };
  }
  /* Значения частей одного заклинания на уровне: ref — число Classic на единицу множителя игры, spread — разброс ранга. */
  function spellParts(cls, skill, level, power) {
    const data = CLASSIC_SPELLS[skill], g = CLASSIC_SPELL_PARTS[skill];
    if (!data) { const rr = resourceRank(skill, level); return rr ? { rank: rr.rank, spell: rr.spell, level: rr.level } : null; } /* Э4: ранг умения на ярости */
    const r = CLASSIC.spellRank(data.ranks, level), out = { rank: r.rank, spell: r.spell, level: r.level, mana: rankCost(cls, r, level) };
    if (!g) return out;
    const healing = !!g.heal || /^heal/.test(data.mode), c = spellCoef(skill, r), pd = skillPower(skill, power), ph = power ? power.heal || 0 : 0, pw = healing ? ph : pd;
    const direct = r.direct ? spellAvg(r.direct, level) : null, over = r.over ? overTotal(r.over, level) + pw * c.o : null;
    if (direct) direct.avg += (data.mode === 'dmg+heal' ? pd : pw) * c.d;
    const split = function (gd, go) {
      if (gd && go && direct && over) return { d: { ref: direct.avg / gd, spread: direct.spread }, o: { ref: over / go } };
      const total = (direct ? direct.avg : 0) + (over || 0), sum = (gd || 0) + (go || 0);
      return { d: gd ? { ref: total / sum, spread: direct && !over ? direct.spread : 0 } : null, o: go ? { ref: total / sum } : null };
    };
    if (g.a) out.a = { ref: (overTotal(r.absorb, level) + (skill === 'pws' ? ph : pd) * c.a) / g.a };
    if (data.mode === 'dmg+heal') { const hv = spellAvg(r.heal, level); hv.avg += ph * c.d; out.d = { ref: direct.avg / g.d, spread: direct.spread }; out.h = { ref: hv.avg / g.h, spread: hv.spread }; return out; }
    if (healing) { const p = split(g.h, g.o); out.h = p.d; out.o = p.o; return out; }
    const p = split(g.d, g.o); out.d = p.d; out.o = p.o; return out;
  }
  /* Книга заклинаний героя на уровне: части и цена каждого умения с рангом Classic (цена — в единицах маны героя). */
  function classicSpellBook(cls, level, manaUnit, power) {
    const book = {};
    Object.keys(CLASSIC_SPELLS).forEach(function (k) { if (!SKILLS[k]) return; /* jor — урон правосудия печати, не умение */ const p = spellParts(cls, k, level, power); p.cost = p.mana * manaUnit; book[k] = p; });
    return book;
  }
  /* power — сила заклинаний и лечения вещей { dmg, heal } (комплект спутника); без неё — голый ранг. */
  /* Ответ помнится: он зависит только от аргументов, никто его не меняет, а окна торговца, отряда и сумки собирают одного и того же героя десятки раз. */
  const spellsKnown = new Map();
  function classicSpells(cls, role, level, power) {
    const key = JSON.stringify([cls, role, level, power]); let known = spellsKnown.get(key);
    if (known === undefined) { if (spellsKnown.size >= 300) spellsKnown.clear(); known = classicSpellsAt(cls, role, level, power); spellsKnown.set(key, known); }
    return known;
  }
  function classicSpellsAt(cls, role, level, power) {
    const a = CLASSIC_SPELL_ANCHORS[cls]; if (!a) return null;
    const dmg = anchorAt(cls, a.dmg, level, power), heal = a.heal ? anchorAt(cls, a.heal, level, power && power.heal) : null, cost = role === 'heal' && heal ? heal : dmg;
    const manaUnit = cost.gameMana / cost.mana;
    return { dmg: dmg, heal: heal, manaUnit: manaUnit, book: classicSpellBook(cls, level, manaUnit, power) };
  }
  /* Цена умения для героя: ранг Classic (книга), иначе число игры. */
  function manaCostOf(h, skill) { const b = h && h.spellBook && h.spellBook[skill]; return b ? b.cost : SKILLS[skill] && SKILLS[skill].mana; }
  function heroStats(cls, spec, level, bonuses, race) {
    const s = specOf(cls, spec), f = lvlFactor(level), primary = primaryStats(cls, spec, level, bonuses), ch = classicHero(cls, spec, level, bonuses, race);
    const sp = cls === 'druid' || resourceType(cls, spec, level) === 'mana' ? classicSpells(cls, s.role, level, ITEM_BONUSES.spellPower(bonuses)) : null;
    /* Э2б: atk — сила заклинаний (опорное заклинание Classic), heal — сила лечения, mana — запас Classic в единицах цены игры
       (classicSpells); у классов без опорного заклинания atk остаётся прежним числом игры (умения без маны). armor is the share
       an attacker of the hero's own level removes (CLASSIC.armorReduction), armorValue the Classic armor itself. */
    const rawAtk = sp ? sp.dmg.ref : s.atk * f * ATKMUL * primary.power;
    const rawHeal = sp && sp.heal ? sp.heal.ref : 0;
    const mana = sp ? Math.round(ch.mana * sp.manaUnit) : 0;
    return { mana: mana, hp: ch.hp, atk: Math.round(rawAtk), rawAtk: rawAtk, spells: sp,
      heal: Math.round(rawHeal), rawHeal: rawHeal, primary: primary, resource: resourceType(cls, spec, level),
      armor: CLASSIC.armorReduction(ch.armor, level), armorValue: ch.armor, crit: ch.crit, spellCrit: ch.spellCrit, dodge: ch.dodge, attackPower: ch.meleeAP, classic: ch,
      spd: s.spd, role: s.role, name: s.name };
  }

