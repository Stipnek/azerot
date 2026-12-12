  /* STAT-01 (docs/stat-01-design-2026-12-12.md): Classic 1.12 numbers and MaNGOS Zero formulas, src/core/classic-stats.js on the data of scripts/build_classic_data.py. */
  const CLASSIC = __AZEROT_CORE_CLASSIC_STATS__(__AZEROT_DATA_CLASSIC_STATS__, __AZEROT_DATA_CLASSIC_CREATURES__);
  // Project adaptations. Primary stats are derived, never written into saves.
  const PRIMARY_NAMES = { strength: 'Сила', agility: 'Ловкость', intellect: 'Интеллект' };
  function primaryKey(cls, spec) {
    if (cls === 'warrior' || (cls === 'paladin' && spec !== 'holy')) return 'strength';
    if (cls === 'hunter' || cls === 'rogue' || (cls === 'druid' && (spec === 'bear' || spec === 'cat'))) return 'agility';
    return 'intellect';
  }
  function resourceType(cls, spec) {
    if (cls === 'warrior' || (cls === 'druid' && spec === 'bear')) return 'rage';
    if (cls === 'rogue' || (cls === 'druid' && spec === 'cat')) return 'energy';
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
  function classicWeapon(item) {
    if (!item || !Array.isArray(item.dmg) || !(item.speed > 0)) return null;
    const min = Number(item.dmg[0]), max = Number(item.dmg[1]);
    if (!Number.isFinite(min) || !Number.isFinite(max) || max < min) return null;
    const type = RANGED_WEAPONS.indexOf(item.weaponType) !== -1 ? 'ranged' : item.twoHand ? 'twoHand' : item.weaponType === 'dagger' ? 'dagger' : 'oneHand';
    return { min: min, max: max, speed: Number(item.speed), type: type, kind: item.weaponType || null };
  }
  function classicHero(cls, spec, level, bonuses, race, weapons) {
    const r = classicRace(race, cls), b = CLASSIC.baseStats(r, cls, level), w = weapons || {};
    const add = function (k) { const v = Number(bonuses && bonuses[k]); return Number.isFinite(v) && v > 0 ? v : 0; };
    const stats = { str: b.str + add('strength'), agi: b.agi + add('agility'), sta: b.sta + add('stamina'), int: b.int + add('intellect'), spi: b.spi + add('spirit') };
    const form = cls === 'druid' && (spec === 'cat' || spec === 'bear') ? spec : null;
    return {
      race: r, stats: stats, form: form,
      hp: CLASSIC.health(cls, level, stats.sta),
      armor: add('armorFlat') + CLASSIC.armorFromAgility(stats.agi),
      meleeAP: Math.max(0, CLASSIC.meleeAttackPower(cls, level, stats.str, stats.agi, form, 0)),
      rangedAP: Math.max(0, CLASSIC.rangedAttackPower(cls, level, stats.agi, form)),
      crit: CLASSIC.meleeCrit(cls, level, stats.agi) / 100, dodge: CLASSIC.dodge(cls, level, stats.agi) / 100,
      main: classicWeapon(w.main), off: classicWeapon(w.off), ranged: classicWeapon(w.ranged)
    };
  }
  /* STAT-01 Э2а шаг 3 (владелец 2026-12-12): спутник вещей не носит и считается одетым в полный комплект своего качества и уровня —
     настоящие вещи Classic (item_template MaNGOS Zero; какие — docs/evidence/classic-outfits.md, правило выбора — scripts/build_classic_data.py).
     rarity — редкость спутника из таверны (0 обычный … 4 легендарный). Оружие по спеку: двуручное; Неистовство и разбойник —
     два одноручных с уровня боя двумя оружиями (CLASSIC_DUAL_WIELD), до него двуручное или одно одноручное; Защита и паладин-лекарь — одноручное и щит; охотник — ещё дальнее. */
  const CLASSIC_OUTFITS = __AZEROT_DATA_CLASSIC_OUTFITS__;
  function companionOutfit(cls, spec, level, rarity) {
    const q = Math.max(0, Math.min(CLASSIC_OUTFITS.rarityQuality.length - 1, Math.trunc(Number(rarity) || 0))), l = Math.max(1, Math.min(60, level));
    const key = cls + '.' + primaryKey(cls, spec), armor = CLASSIC_OUTFITS.armor[key], hands = CLASSIC_OUTFITS.weapons[cls] || {};
    if (!armor) throw new Error('No companion outfit for ' + key);
    const pick = function (hand) { const w = hands[hand] && hands[hand][q][l - 1]; return w ? { dmg: [w[0], w[1]], speed: w[2], weaponType: w[3], twoHand: hand === 'twoHand', entry: w[4] } : null; };
    const a = armor[q][l - 1], bonuses = { armorFlat: a[0], strength: a[1], agility: a[2], stamina: a[3], intellect: a[4], spirit: a[5] };
    const dual = CLASSIC_OUTFITS.dualWield[cls] && l >= CLASSIC_OUTFITS.dualWield[cls];
    const shield = CLASSIC_OUTFITS.shieldClasses.indexOf(cls) !== -1 && (spec === 'prot' || (cls === 'paladin' && spec === 'holy'));
    const oneHanded = cls === 'rogue' || (cls === 'warrior' && spec === 'fury' && dual);
    const weapons = { main: oneHanded || shield ? pick('oneHand') : pick('twoHand') || pick('oneHand'), off: oneHanded && dual ? pick('oneHand') : null, ranged: cls === 'hunter' ? pick('ranged') : null };
    if (shield) { const sh = CLASSIC_OUTFITS.shield[q][l - 1]; if (sh) { bonuses.armorFlat += sh[0]; ['strength', 'agility', 'stamina', 'intellect', 'spirit'].forEach(function (k, i) { bonuses[k] += sh[i + 1]; }); } }
    return { bonuses: bonuses, weapons: weapons };
  }
  function heroStats(cls, spec, level, bonuses, race) {
    const s = specOf(cls, spec), f = lvlFactor(level), primary = primaryStats(cls, spec, level, bonuses), ch = classicHero(cls, spec, level, bonuses, race);
    const mana = resourceType(cls, spec) === 'mana' ? Math.round(70 + primary.values.intellect) : 0;
    const rawAtk = s.atk * f * ATKMUL * primary.power;
    const rawHeal = (s.heal || 0) * f * primary.power;
    /* atk, heal and mana stay on the game's numbers until Э2б moves spells, heals and mana to Classic; armor is the share an
       attacker of the hero's own level removes (CLASSIC.armorReduction), armorValue the Classic armor itself. */
    return { mana: mana, hp: ch.hp, atk: Math.round(rawAtk), rawAtk: rawAtk,
      heal: Math.round(rawHeal), rawHeal: rawHeal, primary: primary, resource: resourceType(cls, spec),
      armor: CLASSIC.armorReduction(ch.armor, level), armorValue: ch.armor, crit: ch.crit, dodge: ch.dodge, attackPower: ch.meleeAP, classic: ch,
      spd: s.spd, role: s.role, name: s.name };
  }

