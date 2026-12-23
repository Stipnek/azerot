  const makeAbilityProgression = __AZEROT_CORE_ABILITY_PROGRESSION__(CLASSES, SKILLS);
  /* Владелец, 27 ноября: все умения спека открываются по собственному уровню к тестовому потолку 30 (позже — к 50; тогда точки растянутся).
     Порядок — по архивной таблице открытия (docs/archive, табл. C, 20 ноября), у Защиты паладина, Медведя и Тьмы — как в Classic (аудит классов 27 ноября): первые два умения — ядро спека с 1 уровня
     (главный герой до 15 всё равно учится нейтральным набором, спутники воюют своим спеком с 1 — PLAY-02), остальные — равномерно
     на 15–30, последнее на 30. Оружие — как в утверждённых правилах интегрированного воина (Размах 20, Казнь 24, Мощный удар 30). */
  function warlockUnlocks() { const o = {}; WARLOCK_TRAINER.forEach(function (r) { o[r[0]] = r[1]; }); return o; }
  function mageUnlocks() { const o = {}; MAGE_TRAINER.forEach(function (r) { o[r[0]] = r[1]; }); return o; }
  function rogueUnlocks() { const o = {}; ROGUE_TRAINER.forEach(function (r) { o[r[0]] = r[1]; }); return o; }
  function hunterUnlocks() { const o = {}; HUNTER_TRAINER.forEach(function (r) { o[r[0]] = r[1]; }); return o; }
  function druidUnlocks() { const o = {}; DRUID_TRAINER.forEach(function (r) { o[r[0]] = r[1]; }); return o; }
  const ABILITY_UNLOCKS = {
    /* TALENT-03: умения-таланты (Мощный удар щитом, Кровожадность, Жажда смерти, Смертельный удар) — только через таланты; на их место — умения тренера Classic. */
    'warrior:prot': { heroicstrike: 1, rend: 4, charge: 4, thunder: 6, hamstring: 8, bloodrage: 10, taunt: 10, sunder: 10, overpower: 12, shieldbash: 12, demoshout: 14, revenge: 14, mockingblow: 16, shieldblock: 16, disarm: 18, cleave: 20, retaliation: 20, intimshout: 22, execute: 24, challshout: 26, wall: 28, slam: 30, intercept: 30, berserkerrage: 32, whirlwind: 36, pummel: 38, recklessness: 50 },
    'warrior:fury': { heroicstrike: 1, rend: 4, charge: 4, thunder: 6, hamstring: 8, bloodrage: 10, taunt: 10, sunder: 10, overpower: 12, demoshout: 14, revenge: 14, mockingblow: 16, disarm: 18, cleave: 20, retaliation: 20, intimshout: 22, execute: 24, challshout: 26, slam: 30, intercept: 30, berserkerrage: 32, whirlwind: 36, pummel: 38, recklessness: 50 },
    /* Паладин 1.12 (владелец 2026-12-05): умения тренера Classic по уровню, одинаково у всех спеков, до 60 (PALADIN_TRAINER в 227-paladin-classic.js);
       Шок Света, Освящение, Святой щит, Божественное одобрение, Печать повиновения, Покаяние, Благословения королей и неприкосновенности, Аура святости — только талантами. */
    'paladin:holy': { holylight: 1, crusader: 1, judgement: 4, bmight: 4, divprot: 6, sealcrusader: 6, hoj: 8, purify: 8, layhands: 10, bprot: 10, bwisdom: 14, rf: 16, bfreedom: 18, exorcism: 20, flash: 20, sealjustice: 22, turnundead: 24, bsalv: 26, seallight: 30, divshield: 34, sealwisdom: 38, blight: 40, cleanse: 42, hammer: 44, bsacrifice: 46, holywrath: 50, shadowaura: 52 },
    'paladin:prot': { holylight: 1, crusader: 1, judgement: 4, bmight: 4, divprot: 6, sealcrusader: 6, hoj: 8, purify: 8, layhands: 10, bprot: 10, bwisdom: 14, rf: 16, bfreedom: 18, exorcism: 20, flash: 20, sealjustice: 22, turnundead: 24, bsalv: 26, seallight: 30, divshield: 34, sealwisdom: 38, blight: 40, cleanse: 42, hammer: 44, bsacrifice: 46, holywrath: 50, fireaura: 58 },
    'paladin:ret': { holylight: 1, crusader: 1, judgement: 4, bmight: 4, divprot: 6, sealcrusader: 6, hoj: 8, purify: 8, layhands: 10, bprot: 10, bwisdom: 14, rf: 16, bfreedom: 18, exorcism: 20, flash: 20, sealjustice: 22, turnundead: 24, bsalv: 26, seallight: 30, divshield: 34, sealwisdom: 38, blight: 40, cleanse: 42, hammer: 44, bsacrifice: 46, holywrath: 50, frostaura: 55 },
    'druid:bear': { maul: 1, swipe: 1, htouch: 1, roar: 23, regen: 30 },
    'druid:cat': { shred: 1, bite: 1, htouch: 1, rake: 23, rip: 30 },
    /* Друид 1.12 (Э7): умения тренера Classic по уровню (DRUID_TRAINER в 010); медведь и кошка — часть 2. */
    'druid:balance': druidUnlocks(), 'druid:resto': druidUnlocks(),
    /* Шаг 4 (CLASS-01): жрец — умения тренера Classic по своему уровню, одинаково у всех спеков (PRIEST_TRAINER в 225-priest-classic.js);
       Святая нова, Пытка разума, Объятия вампира, Придание сил и др. — только талантами. */
    'priest:holy': { lesserheal: 1, smiteh: 1, pwf: 1, swp: 4, pws: 6, renew: 8, fade: 8, mindblast: 10, pscream: 14, pheal: 16, flashheal: 20, holyfire: 20, prayer: 30, curedisease: 14, dispelmagic: 18, shackle: 20, mindcontrol: 30, abolishdisease: 32, greatheal: 40 },
    'priest:disc': { lesserheal: 1, smiteh: 1, pwf: 1, swp: 4, pws: 6, renew: 8, fade: 8, mindblast: 10, pscream: 14, pheal: 16, flashheal: 20, holyfire: 20, prayer: 30, curedisease: 14, dispelmagic: 18, shackle: 20, mindcontrol: 30, abolishdisease: 32, greatheal: 40 },
    'priest:shadow': { lesserheal: 1, smiteh: 1, pwf: 1, swp: 4, pws: 6, renew: 8, fade: 8, mindblast: 10, pscream: 14, pheal: 16, flashheal: 20, holyfire: 20, prayer: 30, curedisease: 14, dispelmagic: 18, shackle: 20, mindcontrol: 30, abolishdisease: 32, greatheal: 40 },
    /* Маг 1.12 (Э7): умения тренера Classic по уровню, одинаково у всех спеков (MAGE_TRAINER в 010). */
    'mage:fire': mageUnlocks(), 'mage:arcane': mageUnlocks(), 'mage:frost': mageUnlocks(),
    /* Охотник 1.12 (Э7): умения тренера Classic по уровню, одинаково у всех спеков (HUNTER_TRAINER в 010). */
    'hunter:mm': hunterUnlocks(), 'hunter:bm': hunterUnlocks(), 'hunter:surv': hunterUnlocks(),
    /* Разбойник 1.12 (Э7): умения тренера Classic по уровню, одинаково у всех спеков (ROGUE_TRAINER в 010). */
    'rogue:combat': rogueUnlocks(), 'rogue:assn': rogueUnlocks(), 'rogue:subt': rogueUnlocks(),
    /* Чернокнижник 1.12 (Э7): умения тренера Classic по уровню, одинаково у всех спеков (WARLOCK_TRAINER в 010). */
    'warlock:aff': warlockUnlocks(), 'warlock:demo': warlockUnlocks(), 'warlock:destro': warlockUnlocks(),
    'warrior:arms': { heroicstrike: 1, rend: 4, charge: 4, thunder: 6, hamstring: 8, bloodrage: 10, taunt: 10, sunder: 10, overpower: 12, demoshout: 14, revenge: 14, mockingblow: 16, disarm: 18, cleave: 20, retaliation: 20, intimshout: 22, execute: 24, challshout: 26, slam: 30, intercept: 30, berserkerrage: 32, whirlwind: 36, pummel: 38, recklessness: 50 }
  };
  const abilityProgression = makeAbilityProgression(ABILITY_UNLOCKS);
  /* Владелец, 27 ноября: ключевые таланты-состояния открываются как последний талант ветки (в Classic Облик Тьмы — 31-очковый талант, 40 уровень),
     у спутников — автоматически. Пока потолок 30 — открытие на 30. */
  const KEY_TALENT_LEVEL = 30;
  const CLASS_TOOLS = {}; /* маг 1.12 (Э7): придуманный «Мана-щит» Тайной магии убран — Щит маны тренера в части 2 Э7 */ /* паладин 2026-12-05: Праведное неистовство, Аура воздаяния и Печать праведности — умения тренера (227) */
