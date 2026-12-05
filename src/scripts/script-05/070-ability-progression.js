  const makeAbilityProgression = __AZEROT_CORE_ABILITY_PROGRESSION__(CLASSES, SKILLS);
  /* Владелец, 27 ноября: все умения спека открываются по собственному уровню к тестовому потолку 30 (позже — к 50; тогда точки растянутся).
     Порядок — по архивной таблице открытия (docs/archive, табл. C, 20 ноября), у Защиты паладина, Медведя и Тьмы — как в Classic (аудит классов 27 ноября): первые два умения — ядро спека с 1 уровня
     (главный герой до 15 всё равно учится нейтральным набором, спутники воюют своим спеком с 1 — PLAY-02), остальные — равномерно
     на 15–30, последнее на 30. Оружие — как в утверждённых правилах интегрированного воина (Размах 20, Казнь 24, Мощный удар 30). */
  const ABILITY_UNLOCKS = {
    /* TALENT-03: умения-таланты (Мощный удар щитом, Кровожадность, Жажда смерти, Смертельный удар) — только через таланты; на их место — умения тренера Classic. */
    'warrior:prot': { heroicstrike: 1, rend: 4, charge: 4, thunder: 6, hamstring: 8, bloodrage: 10, taunt: 10, sunder: 10, overpower: 12, shieldbash: 12, demoshout: 14, revenge: 14, mockingblow: 16, shieldblock: 16, disarm: 18, cleave: 20, retaliation: 20, intimshout: 22, execute: 24, challshout: 26, wall: 28, slam: 30, intercept: 30 },
    'warrior:fury': { heroicstrike: 1, rend: 4, charge: 4, thunder: 6, hamstring: 8, bloodrage: 10, taunt: 10, sunder: 10, overpower: 12, demoshout: 14, revenge: 14, mockingblow: 16, disarm: 18, cleave: 20, retaliation: 20, intimshout: 22, execute: 24, challshout: 26, slam: 30, intercept: 30 },
    'paladin:holy': { hshock: 1, holylight: 1, hoj: 23, divinefavor: 30 },
    'paladin:prot': { pjudgement: 1, pconsecrate: 1, holylight: 1, holyshield: 23, hoj: 30 },
    'paladin:ret': { crusader: 1, judgement: 1, holylight: 1, hoj: 20, seal: 25, hammer: 30 },
    'druid:bear': { maul: 1, swipe: 1, htouch: 1, roar: 23, regen: 30 },
    'druid:resto': { rejuv: 1, regrowth: 1, entangle: 8, innervate: 30 },
    'druid:cat': { shred: 1, bite: 1, htouch: 1, rake: 23, rip: 30 },
    'druid:balance': { wrath: 1, moonfire: 1, htouch: 1, entangle: 8, starfire: 23, hurricane: 30 },
    /* Шаг 4 (CLASS-01): жрец — умения тренера Classic по своему уровню, одинаково у всех спеков (PRIEST_TRAINER в 225-priest-classic.js);
       Святая нова, Пытка разума, Объятия вампира, Придание сил и др. — только талантами. */
    'priest:holy': { lesserheal: 1, smiteh: 1, pwf: 1, swp: 4, pws: 6, renew: 8, fade: 8, mindblast: 10, pscream: 14, pheal: 16, flashheal: 20, holyfire: 20, prayer: 30 },
    'priest:disc': { lesserheal: 1, smiteh: 1, pwf: 1, swp: 4, pws: 6, renew: 8, fade: 8, mindblast: 10, pscream: 14, pheal: 16, flashheal: 20, holyfire: 20, prayer: 30 },
    'priest:shadow': { lesserheal: 1, smiteh: 1, pwf: 1, swp: 4, pws: 6, renew: 8, fade: 8, mindblast: 10, pscream: 14, pheal: 16, flashheal: 20, holyfire: 20, prayer: 30 },
    'mage:fire': { fireball: 1, fireblast: 1, frostnova: 10, blink: 20, scorch: 23, combustion: 30 },
    'mage:arcane': { missiles: 1, arcexplosion: 1, frostnova: 10, blink: 20, pom: 23, arcpower: 30 },
    'mage:frost': { frostbolt: 1, frostnova: 1, blink: 20, cone: 23, icebarrier: 30 },
    'hunter:mm': { steady: 1, arcshot: 1, wingclip: 12, multishot: 20, aimed: 25, rapidfire: 30 },
    'hunter:bm': { steady: 1, arcshot: 1, wingclip: 12, scorpid: 20, intimidation: 25, bwrath: 30 },
    'hunter:surv': { steady: 1, raptor: 1, wingclip: 12, serpent: 20, immotrap: 30 },
    'rogue:combat': { sinister: 1, eviscerate: 1, sliceanddice: 23, flurry: 30 },
    'rogue:assn': { backstab: 1, rupture: 1, eviscerate: 1, deadlypoison: 23, coldblood: 30 },
    'rogue:subt': { ambush: 1, sinister: 1, eviscerate: 20, vanish: 25, preparation: 30 },
    'warlock:aff': { shadowbolt: 1, corruption: 1, fear: 8, agony: 23, deathcoil: 30 },
    'warlock:demo': { shadowbolt: 1, corruption: 1, fear: 8, demonarmor: 23, feldom: 30 },
    'warlock:destro': { searing: 1, immolate: 1, fear: 8, shadowburn: 23, conflag: 30 },
    'warrior:arms': { heroicstrike: 1, rend: 4, charge: 4, thunder: 6, hamstring: 8, bloodrage: 10, taunt: 10, sunder: 10, overpower: 12, demoshout: 14, revenge: 14, mockingblow: 16, disarm: 18, cleave: 20, retaliation: 20, intimshout: 22, execute: 24, challshout: 26, slam: 30, intercept: 30 }
  };
  const abilityProgression = makeAbilityProgression(ABILITY_UNLOCKS);
  /* Владелец, 27 ноября: ключевые таланты-состояния открываются как последний талант ветки (в Classic Облик Тьмы — 31-очковый талант, 40 уровень),
     у спутников — автоматически. Пока потолок 30 — открытие на 30. */
  const KEY_TALENT_LEVEL = 30;
  const CLASS_TOOLS = {"paladin:prot": {"level": 15, "rf": true, "reflect": 0.3}, "mage:arcane": {"level": 20, "shield": 0.3}, "paladin:holy": {"level": 1, "seal": true}};
  ['kobold_camp', 'wolves', 'thieves', 'echo_scout', 'echo_raid', 'garrick', 'necklace', 'pie', 'fargo', 'gold_dust', 'goldtooth', 'jasper', 'princess', 'gnolls', 'collector', 'manhunt', 'fishy', 'lost_guards', 'rolf', 'hogger'].forEach(function (k) { if (ENCOUNTERS[k] && ENCOUNTERS[k].level > 1) ENCOUNTERS[k].level -= 1; });
