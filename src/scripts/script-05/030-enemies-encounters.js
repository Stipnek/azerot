  const ENEMIES = {
    dummy_dps: { name: 'Манекен', icon: '🎯', hp: 1000000000, atk: 0, armor: 0.2, spd: 90, ai: 'dummy', boss: true },
    dummy_tank: { name: 'Боевой манекен', icon: '🥊', hp: 1000000000, atk: 55, armor: 0.2, spd: 100, ai: 'tankdummy', boss: true },
    dummy_src: { name: 'Источник урона', icon: '☄️', hp: 1000000000, atk: 0, armor: 0.2, spd: 100, ai: 'srcdummy', boss: true },
    watchman: { name: 'Сторож из Братства Справедливости', icon: '💂', hp: 650, atk: 90, armor: 0.15 },
    rhahkzor: { name: "Рак'Зор", icon: '👹', hp: 5600, atk: 280, armor: 0.25, boss: true },
    shredder: { name: 'Крошшер Снида', icon: '⚙️', hp: 4800, atk: 265, armor: 0.35, boss: true },
    sneed: { name: 'Снид', icon: '👺', hp: 3600, atk: 330, armor: 0.15, boss: true },
    gilnid: { name: 'Гилнид', icon: '🧪', hp: 6200, atk: 275, armor: 0.20, boss: true },
    smite: { name: 'Мистер Каюк', icon: '🔨', hp: 7000, atk: 295, armor: 0.25, boss: true },
    greenskin: { name: 'Капитан Зеленямс', icon: '🏴‍☠️', hp: 4800, atk: 270, armor: 0.20, boss: true },
    cookie: { name: 'Пирожок', icon: '🐟', hp: 3200, atk: 250, armor: 0.10, boss: true },
    stonetuskBoar: { name: 'Вепрь-камнеклык', icon: '🐗', hp: 380, atk: 45, armor: 0.10 },
    koboldVermin: { name: 'Кобольд-вредитель', icon: '⛏️', hp: 300, atk: 40, armor: 0.10 },
    timberWolf: { name: 'Лесной волк', icon: '🐕', hp: 260, atk: 46, armor: 0.05 },
    defiasThug: { name: 'Лиходей из Братства Справедливости', icon: '🥷', hp: 300, atk: 52, armor: 0.10 },
    murloc: { name: 'Мурлок-береговик', icon: '🐸', hp: 320, atk: 48, armor: 0.05 },
    riverpawRunt: { name: 'Недоросток из стаи Речной Лапы', icon: '🐺', hp: 420, atk: 66, armor: 0.10 },
    garrick: { name: 'Гаррик Тихокрад', icon: '🗡️', hp: 3600, atk: 280, armor: 0.15, boss: true },
    goldtooth: { name: 'Фикс', icon: '⛏️', hp: 3800, atk: 290, armor: 0.20, boss: true },
    princess: { name: 'Принцесса', icon: '🐗', hp: 3600, atk: 290, armor: 0.10, boss: true },
    hogger: { name: 'Дробитель', icon: '🐺', hp: 2200, atk: 290, armor: 0.25, boss: true },
    vancleef: { name: 'Эдвин ван Клиф', icon: '🗡️', hp: 7000, atk: 250, armor: 0.20, boss: true },
    pirate: { name: 'Пират из Братства Справедливости', icon: '🏴‍☠️', hp: 950, atk: 150, armor: 0.15 },
    /* Призывы боёв подземелья (Classic, 165): охрана Ван Клифа на 50% здоровья и птица пирата. */
    vcBlackguard: { name: 'Черный страж из Братства Справедливости', icon: '💂', hp: 650, atk: 90, armor: 0.15 },
    pirateCompanion: { name: 'Спутник Братства Справедливости', icon: '🦜', hp: 300, atk: 40, armor: 0.05 },
    /* Мёртвые копи: рядовые враги и редкий Шахтер Джонсон. Имена — ruRU Classic, числа и умения — VMaNGOS 1.12, как у Тюрьмы ниже. */
    dmMiner: { name: 'Шахтер из Братства Справедливости', icon: '⛏️' },
    dmOverseer: { name: 'Надзиратель из Братства Справедливости', icon: '💂' },
    dmEvoker: { name: 'Вызыватель из Братства Справедливости', icon: '🔥' },
    dmWoodcarver: { name: 'Гоблин-древоруб', icon: '🪓' },
    dmCraftsman: { name: 'Гоблин-ремесленник', icon: '⚙️' },
    dmShipbuilder: { name: 'Гоблин-корабел', icon: '🔨' },
    dmTaskmaster: { name: 'Надсмотрщик из Братства Справедливости', icon: '💂' },
    dmWizard: { name: 'Волшебник из Братства Справедливости', icon: '🔥' },
    dmSquallshaper: { name: 'Ветроплет из Братства Справедливости', icon: '❄️' },
    minerJohnson: { name: 'Шахтер Джонсон', icon: '⛏️', boss: true },
    /* Тюрьма Штормграда: имена, уровни, здоровье, урон, броня — CLASSIC_CREATURES, умения — classic-creature-spells.json (VMaNGOS 1.12). */
    stockPrisoner: { name: 'Узник из Братства Справедливости', icon: '🥷' },
    stockCaptive: { name: 'Пленник из Братства Справедливости', icon: '🥷' },
    stockInmate: { name: 'Заключенный из Братства Справедливости', icon: '🥷' },
    stockConvict: { name: 'Каторжник из Братства Справедливости', icon: '🥷' },
    stockInsurgent: { name: 'Мятежник из Братства Справедливости', icon: '🥷' },
    targorr: { name: 'Таргорр Ужасный', icon: '👹', boss: true },
    dextrenWard: { name: 'Декстрен Вард', icon: '⛓️', boss: true },
    kamDeepfury: { name: 'Кам Гневливый', icon: '🛡️', boss: true },
    hamhock: { name: 'Хрупконог', icon: '👹', boss: true },
    bazilThredd: { name: 'Базиль Тредд', icon: '🗡️', boss: true },
    bruegal: { name: 'Бругал Железный Кулак', icon: '👊', boss: true },
  };
  const ENEMY_KIND = __AZEROT_CORE_ENEMIES__; /* src/core/enemies.js: isDummy, isTrainingTarget */

  const ENCOUNTERS = {
    test: { name: 'Полигон', place: 'Штормград', level: 20, size: 1, type: 'solo', elite: false, enemies: [], text: 'Тренировка: манекен не умирает', xp: 0 },
    /* Мёртвые копи (docs/evidence/deadmines-2026-12-25/README.md): 4 комнаты по пять элитных врагов и 6 боссов — выбор владельца 2026-12-25; с боссом те, кто в Classic
       вступает в бой вместе с ним (`creature_groups` VMaNGOS, карта 36), у Рак'Зора и ван Клифа — кто стоит вплотную; уровни — ownLevels, как в Тюрьме ниже. */
    dm_mine: { room: true, ownLevels: true, enrage: { after: 170, every: 10, step: 0.15 }, name: 'Шахта', place: 'Мёртвые копи', type: 'dungeon', size: 5, level: 18, elite: true, xp: 0,
      text: 'Трое надзирателей и двое вызывателей', enemies: ['dmOverseer', 'dmOverseer', 'dmOverseer', 'dmEvoker', 'dmEvoker'] },
    dm_rhahk: { room: true, ownLevels: true, enrage: { after: 170, every: 10, step: 0.15 }, name: "Рак'Зор", place: 'Мёртвые копи', type: 'dungeon', size: 5, level: 19, elite: true, xp: 0,
      text: 'Огр-прораб с двумя сторожами', enemies: ['rhahkzor', 'watchman', 'watchman'] },
    dm_johnson: { room: true, ownLevels: true, enrage: { after: 170, every: 10, step: 0.15 }, name: 'Шахтер Джонсон', place: 'Мёртвые копи', type: 'dungeon', size: 5, level: 19, elite: true, xp: 0,
      text: 'Редкий: шахтёр и двое его людей', enemies: ['minerJohnson', 'dmMiner', 'dmMiner'] },
    dm_sneed: { room: true, ownLevels: true, enrage: { after: 170, every: 10, step: 0.15 }, name: 'Крошшер Снида', place: 'Мёртвые копи', type: 'dungeon', size: 5, level: 20, elite: true, xp: 0,
      text: 'Крошшер, затем сам Снид', enemies: ['shredder'] },
    dm_mast: { room: true, ownLevels: true, enrage: { after: 170, every: 10, step: 0.15 }, name: 'Мачтовая мастерская', place: 'Мёртвые копи', type: 'dungeon', size: 5, level: 19, elite: true, xp: 0,
      text: 'Трое древорубов и двое ремесленников', enemies: ['dmWoodcarver', 'dmWoodcarver', 'dmWoodcarver', 'dmCraftsman', 'dmCraftsman'] },
    dm_gilnid: { room: true, ownLevels: true, enrage: { after: 170, every: 10, step: 0.15 }, name: 'Гилнид', place: 'Мёртвые копи', type: 'dungeon', size: 5, level: 20, elite: true, xp: 0,
      text: 'Гоблин из литейной и ремесленник', enemies: ['gilnid', 'dmCraftsman'] },
    dm_tunnel: { room: true, ownLevels: true, enrage: { after: 170, every: 10, step: 0.15 }, name: 'Туннель к бухте', place: 'Мёртвые копи', type: 'dungeon', size: 5, level: 19, elite: true, xp: 0,
      text: 'Трое надсмотрщиков и двое волшебников', enemies: ['dmTaskmaster', 'dmTaskmaster', 'dmTaskmaster', 'dmWizard', 'dmWizard'] },
    dm_deck: { room: true, ownLevels: true, enrage: { after: 170, every: 10, step: 0.15 }, name: 'Палуба', place: 'Мёртвые копи', type: 'dungeon', size: 5, level: 20, elite: true, xp: 0,
      text: 'Трое корабелов и двое ветроплётов', enemies: ['dmShipbuilder', 'dmShipbuilder', 'dmShipbuilder', 'dmSquallshaper', 'dmSquallshaper'] },
    dm_smite: { room: true, ownLevels: true, enrage: { after: 180, every: 10, step: 0.15 }, name: 'Мистер Каюк', place: 'Мёртвые копи', type: 'dungeon', size: 5, level: 20, elite: true, xp: 0,
      text: 'Первый помощник и двое чёрных стражей, меняет оружие', enemies: ['smite', 'vcBlackguard', 'vcBlackguard'] },
    dm_green: { room: true, ownLevels: true, enrage: { after: 170, every: 10, step: 0.15 }, name: 'Капитан Зеленямс', place: 'Мёртвые копи', type: 'dungeon', size: 5, level: 20, elite: true, xp: 0,
      text: 'Капитан, пират и ветроплет', enemies: ['greenskin', 'pirate', 'dmSquallshaper'] },
    dm_cookie: { room: true, ownLevels: true, enrage: { after: 140, every: 10, step: 0.15 }, name: 'Пирожок', place: 'Мёртвые копи', type: 'dungeon', size: 5, level: 20, elite: true, xp: 0,
      text: 'Мурлок-повар', enemies: ['cookie'] },
    vancleef: { room: true, ownLevels: true, enrage: { after: 180, every: 10, step: 0.15 }, name: 'Эдвин ван Клиф', place: 'Мёртвые копи', type: 'dungeon', size: 5, level: 21, elite: true, xp: 0,
      text: 'С двумя чёрными стражами, на 50% здоровья зовёт ещё двоих', enemies: ['vancleef', 'vcBlackguard', 'vcBlackguard'] },
    /* Тюрьма Штормграда (docs/evidence/dungeons-2026-12-24/stockade-plan.md, раздел 2): соседи босса — те, кто стоит рядом с ним в Classic. Между боссами — комнаты обычных врагов, как в копях
       (владелец 2026-12-26), по четыре: пятый роняет победы на 23 уровне вдвое (docs/evidence/stockade-trash-2026-12-26/README.md). Кто в них стоит — виды этой части Тюрьмы в Classic: в зале Узники и Пленники,
       в северном крыле ещё Заключенные, в южном Мятежники, Каторжники и Заключенные. У каждого врага свой уровень Classic (ownLevels). Уровень комнаты — уровень босса, в залах — уровень её врагов.
       art — чья картинка у комнаты без своей (script-06/240): та же часть Тюрьмы. */
    stock_hall: { room: true, ownLevels: true, enrage: { after: 170, every: 10, step: 0.15 }, name: 'Зал Тюрьмы', place: 'Штормград', type: 'dungeon', size: 5, level: 24, elite: true, xp: 0,
      text: 'Четверо бунтовщиков у входа', enemies: ['stockPrisoner', 'stockPrisoner', 'stockCaptive', 'stockCaptive'] },
    stock_targorr: { room: true, ownLevels: true, enrage: { after: 170, every: 10, step: 0.15 }, name: 'Таргорр Ужасный', place: 'Штормград', type: 'dungeon', size: 5, level: 24, elite: true, xp: 0,
      text: 'Орк и двое бунтовщиков', enemies: ['targorr', 'stockPrisoner', 'stockCaptive'] },
    stock_north: { room: true, ownLevels: true, enrage: { after: 170, every: 10, step: 0.15 }, name: 'Северное крыло', place: 'Штормград', type: 'dungeon', size: 5, level: 24, elite: true, xp: 0,
      text: 'Четверо бунтовщиков у камер', enemies: ['stockPrisoner', 'stockCaptive', 'stockInmate', 'stockInmate'] },
    stock_ward: { room: true, ownLevels: true, enrage: { after: 170, every: 10, step: 0.15 }, name: 'Декстрен Вард', place: 'Штормград', type: 'dungeon', size: 5, level: 26, elite: true, xp: 0,
      text: 'Осквернитель могил и двое бунтовщиков', enemies: ['dextrenWard', 'stockPrisoner', 'stockInmate'] },
    stock_south: { room: true, ownLevels: true, enrage: { after: 170, every: 10, step: 0.15 }, name: 'Южное крыло', place: 'Штормград', type: 'dungeon', size: 5, level: 25, elite: true, xp: 0,
      text: 'Четверо бунтовщиков у камер', enemies: ['stockConvict', 'stockInmate', 'stockInsurgent', 'stockInsurgent'] },
    stock_kam: { room: true, ownLevels: true, enrage: { after: 170, every: 10, step: 0.15 }, name: 'Кам Гневливый', place: 'Штормград', type: 'dungeon', size: 5, level: 27, elite: true, xp: 0,
      text: 'Дворф Черного Железа и двое бунтовщиков', enemies: ['kamDeepfury', 'stockInsurgent', 'stockConvict'] },
    stock_passage: { room: true, ownLevels: true, enrage: { after: 170, every: 10, step: 0.15 }, name: 'Дальний коридор', place: 'Штормград', type: 'dungeon', size: 5, level: 25, elite: true, xp: 0, art: 'stock_south',
      text: 'Четверо бунтовщиков перед залом Хрупконога', enemies: ['stockConvict', 'stockConvict', 'stockInsurgent', 'stockInmate'] },
    stock_hamhock: { room: true, ownLevels: true, enrage: { after: 170, every: 10, step: 0.15 }, name: 'Хрупконог', place: 'Штормград', type: 'dungeon', size: 5, level: 28, elite: true, xp: 0,
      text: 'Огр и двое Мятежников', enemies: ['hamhock', 'stockInsurgent', 'stockInsurgent'] },
    stock_cells: { room: true, ownLevels: true, enrage: { after: 170, every: 10, step: 0.15 }, name: 'Южные камеры', place: 'Штормград', type: 'dungeon', size: 5, level: 25, elite: true, xp: 0, art: 'stock_kam',
      text: 'Последние четверо перед Базилем Треддом', enemies: ['stockInsurgent', 'stockInsurgent', 'stockConvict', 'stockInmate'] },
    stock_thredd: { room: true, ownLevels: true, enrage: { after: 170, every: 10, step: 0.15 }, name: 'Базиль Тредд', place: 'Штормград', type: 'dungeon', size: 5, level: 29, elite: true, xp: 0,
      text: 'Главарь бунта и двое бунтовщиков', enemies: ['bazilThredd', 'stockInsurgent', 'stockConvict'] },
    stock_bruegal: { room: true, ownLevels: true, enrage: { after: 170, every: 10, step: 0.15 }, name: 'Бругал Железный Кулак', place: 'Штормград', type: 'dungeon', size: 5, level: 26, elite: true, xp: 0,
      text: 'Редкий: дворф-кулачный боец', enemies: ['bruegal'] },
  };
  const TYPE_NAMES = { solo: 'Соло-квест', group: 'Групповой квест', dungeon: 'Данж', talk: 'Разговор' };

  function levelColor(partyLvl, lvl) {
    const d = lvl - partyLvl;
    if (d >= 5) return 'red';
    if (d >= 3) return 'orange';
    if (d >= -2) return 'yellow';
    if (d >= -5) return 'green';
    return 'grey';
  }
