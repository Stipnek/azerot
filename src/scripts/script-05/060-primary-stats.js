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

