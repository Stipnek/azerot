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
      text: 'Трое надзирателей и двое вызывателей', tip: 'Огненный столб Вызывателя бьёт всех, кто рядом: чтение 3 с, его можно прервать. Приказ Надзирателя ускоряет удары.', enemies: ['dmOverseer', 'dmOverseer', 'dmOverseer', 'dmEvoker', 'dmEvoker'] },
    dm_rhahk: { room: true, ownLevels: true, enrage: { after: 170, every: 10, step: 0.15 }, name: "Рак'Зор", place: 'Мёртвые копи', type: 'dungeon', size: 5, level: 19, elite: true, xp: 0,
      text: 'Огр-прораб с двумя сторожами', tip: 'Сторожей убрать первыми: они стреляют. Удар Рак-Зора оглушает танка на 3 с.', enemies: ['rhahkzor', 'watchman', 'watchman'] },
    dm_johnson: { room: true, ownLevels: true, enrage: { after: 170, every: 10, step: 0.15 }, name: 'Шахтер Джонсон', place: 'Мёртвые копи', type: 'dungeon', size: 5, level: 19, elite: true, xp: 0,
      text: 'Редкий: шахтёр и двое его людей', tip: 'Пронзенная броня снимает с танка три четверти брони на 20 с.', enemies: ['minerJohnson', 'dmMiner', 'dmMiner'] },
    dm_sneed: { room: true, ownLevels: true, enrage: { after: 170, every: 10, step: 0.15 }, name: 'Крошшер Снида', place: 'Мёртвые копи', type: 'dungeon', size: 5, level: 20, elite: true, xp: 0,
      text: 'Крошшер, затем сам Снид', tip: 'Крошшер пугает случайного героя и замедляет заклинания. Когда он сломается, из него выйдет Снид.', enemies: ['shredder'] },
    dm_mast: { room: true, ownLevels: true, enrage: { after: 170, every: 10, step: 0.15 }, name: 'Мачтовая мастерская', place: 'Мёртвые копи', type: 'dungeon', size: 5, level: 19, elite: true, xp: 0,
      text: 'Трое древорубов и двое ремесленников', tip: 'Древорубы бросают топор: оглушение 3 с. Жидкая руда ремесленника жжёт цель.', enemies: ['dmWoodcarver', 'dmWoodcarver', 'dmWoodcarver', 'dmCraftsman', 'dmCraftsman'] },
    dm_gilnid: { room: true, ownLevels: true, enrage: { after: 170, every: 10, step: 0.15 }, name: 'Гилнид', place: 'Мёртвые копи', type: 'dungeon', size: 5, level: 20, elite: true, xp: 0,
      text: 'Гоблин из литейной и ремесленник', tip: 'Расплавленный металл жжёт цель и вдвое замедляет её удары.', enemies: ['gilnid', 'dmCraftsman'] },
    dm_tunnel: { room: true, ownLevels: true, enrage: { after: 170, every: 10, step: 0.15 }, name: 'Туннель к бухте', place: 'Мёртвые копи', type: 'dungeon', size: 5, level: 19, elite: true, xp: 0,
      text: 'Трое надсмотрщиков и двое волшебников', tip: 'Волшебник сковывает льдом и бросает огненные шары: его прерывать первым.', enemies: ['dmTaskmaster', 'dmTaskmaster', 'dmTaskmaster', 'dmWizard', 'dmWizard'] },
    dm_deck: { room: true, ownLevels: true, enrage: { after: 170, every: 10, step: 0.15 }, name: 'Палуба', place: 'Мёртвые копи', type: 'dungeon', size: 5, level: 20, elite: true, xp: 0,
      text: 'Трое корабелов и двое ветроплётов', tip: 'Кольцо льда Ветроплёта держит на месте 8 с, Огненный взрыв бьёт сразу, без чтения.', enemies: ['dmShipbuilder', 'dmShipbuilder', 'dmShipbuilder', 'dmSquallshaper', 'dmSquallshaper'] },
    dm_smite: { room: true, ownLevels: true, enrage: { after: 180, every: 10, step: 0.15 }, name: 'Мистер Каюк', place: 'Мёртвые копи', type: 'dungeon', size: 5, level: 20, elite: true, xp: 0,
      text: 'Первый помощник и двое чёрных стражей, меняет оружие', tip: 'На 66% и 33% здоровья Топот оглушает всех на 10 с, а он идёт к сундуку: сначала два топора, потом молот. Лечитесь до порога.', enemies: ['smite', 'vcBlackguard', 'vcBlackguard'] },
    dm_green: { room: true, ownLevels: true, enrage: { after: 170, every: 10, step: 0.15 }, name: 'Капитан Зеленямс', place: 'Мёртвые копи', type: 'dungeon', size: 5, level: 20, elite: true, xp: 0,
      text: 'Капитан, пират и ветроплет', tip: 'Рассекающий удар бьёт двоих вплотную, гарпун отравляет случайного героя на минуту. Ветроплет замораживает на месте.', enemies: ['greenskin', 'pirate', 'dmSquallshaper'] },
    dm_cookie: { room: true, ownLevels: true, enrage: { after: 140, every: 10, step: 0.15 }, name: 'Пирожок', place: 'Мёртвые копи', type: 'dungeon', size: 5, level: 20, elite: true, xp: 0,
      text: 'Необязательный: мурлок-повар', tip: 'Кислота жжёт всех, кто вплотную. После половины здоровья лечит себя.', enemies: ['cookie'] },
    vancleef: { room: true, ownLevels: true, enrage: { after: 180, every: 10, step: 0.15 }, name: 'Эдвин ван Клиф', place: 'Мёртвые копи', type: 'dungeon', size: 5, level: 21, elite: true, xp: 0,
      text: 'С двумя чёрными стражами, на 50% здоровья зовёт ещё двоих', tip: 'Взмах — ещё два удара подряд по танку. Стражей убрать до половины здоровья ван Клифа: на ней придут ещё двое.', enemies: ['vancleef', 'vcBlackguard', 'vcBlackguard'] },
    /* Тюрьма Штормграда (docs/evidence/dungeons-2026-12-24/stockade-plan.md, раздел 2): соседи босса — те, кто стоит рядом с ним в Classic. Между боссами — комнаты обычных врагов, как в копях
       (владелец 2026-12-26), по четыре: пятый роняет победы на 23 уровне вдвое (docs/evidence/stockade-trash-2026-12-26/README.md). Кто в них стоит — виды этой части Тюрьмы в Classic: в зале Узники и Пленники,
       в северном крыле ещё Заключенные, в южном Мятежники, Каторжники и Заключенные. У каждого врага свой уровень Classic (ownLevels). Уровень комнаты — уровень босса, в залах — уровень её врагов.
       art — чья картинка у комнаты без своей (script-06/240): та же часть Тюрьмы. */
    stock_hall: { room: true, ownLevels: true, enrage: { after: 170, every: 10, step: 0.15 }, name: 'Зал Тюрьмы', place: 'Штормград', type: 'dungeon', size: 5, level: 24, elite: true, xp: 0,
      text: 'Четверо бунтовщиков у входа', tip: 'Узник прерывает чтение заклинаний и выбивает оружие. Пленник бьёт в спину.', enemies: ['stockPrisoner', 'stockPrisoner', 'stockCaptive', 'stockCaptive'] },
    stock_targorr: { room: true, ownLevels: true, enrage: { after: 170, every: 10, step: 0.15 }, name: 'Таргорр Ужасный', place: 'Штормград', type: 'dungeon', size: 5, level: 24, elite: true, xp: 0,
      text: 'Орк и двое бунтовщиков', tip: 'Взмах — ещё два удара подряд. Ниже 30% здоровья Таргорр впадает в исступление: бьёт сильнее и чаще.', enemies: ['targorr', 'stockPrisoner', 'stockCaptive'] },
    stock_north: { room: true, ownLevels: true, enrage: { after: 170, every: 10, step: 0.15 }, name: 'Северное крыло', place: 'Штормград', type: 'dungeon', size: 5, level: 24, elite: true, xp: 0,
      text: 'Четверо бунтовщиков у камер', tip: 'Кровопускание Заключенного режет 15 с, Зараженная рана Пленника усиливает весь урон по цели.', enemies: ['stockPrisoner', 'stockCaptive', 'stockInmate', 'stockInmate'] },
    stock_ward: { room: true, ownLevels: true, enrage: { after: 170, every: 10, step: 0.15 }, name: 'Декстрен Вард', place: 'Штормград', type: 'dungeon', size: 5, level: 26, elite: true, xp: 0,
      text: 'Осквернитель могил и двое бунтовщиков', tip: 'Устрашающий крик останавливает на 8 с цель и всех, кто бьётся вплотную.', enemies: ['dextrenWard', 'stockPrisoner', 'stockInmate'] },
    stock_south: { room: true, ownLevels: true, enrage: { after: 170, every: 10, step: 0.15 }, name: 'Южное крыло', place: 'Штормград', type: 'dungeon', size: 5, level: 25, elite: true, xp: 0,
      text: 'Четверо бунтовщиков у камер', tip: 'Оплеуха Каторжника оглушает на 2 с. Крики Мятежника усиливают своих и ослабляют ваши удары.', enemies: ['stockConvict', 'stockInmate', 'stockInsurgent', 'stockInsurgent'] },
    stock_kam: { room: true, ownLevels: true, enrage: { after: 170, every: 10, step: 0.15 }, name: 'Кам Гневливый', place: 'Штормград', type: 'dungeon', size: 5, level: 27, elite: true, xp: 0,
      text: 'Дворф Черного Железа и двое бунтовщиков', tip: 'Кам сражается в обороне и оглушает щитом. Убирайте сначала бунтовщиков.', enemies: ['kamDeepfury', 'stockInsurgent', 'stockConvict'] },
    stock_passage: { room: true, ownLevels: true, enrage: { after: 170, every: 10, step: 0.15 }, name: 'Дальний коридор', place: 'Штормград', type: 'dungeon', size: 5, level: 25, elite: true, xp: 0, art: 'stock_south',
      text: 'Четверо бунтовщиков перед залом Хрупконога', tip: 'Каторжников двое, Оплеуха каждого оглушает на 2 с. Кровопускание Заключенного режет 15 с.', enemies: ['stockConvict', 'stockConvict', 'stockInsurgent', 'stockInmate'] },
    stock_hamhock: { room: true, ownLevels: true, enrage: { after: 170, every: 10, step: 0.15 }, name: 'Хрупконог', place: 'Штормград', type: 'dungeon', size: 5, level: 28, elite: true, xp: 0,
      text: 'Огр и двое Мятежников', tip: 'Цепная молния бьёт до трёх героев рядом: чтение 2,5 с, его можно прервать. Кровожадность ускоряет удары.', enemies: ['hamhock', 'stockInsurgent', 'stockInsurgent'] },
    stock_cells: { room: true, ownLevels: true, enrage: { after: 170, every: 10, step: 0.15 }, name: 'Южные камеры', place: 'Штормград', type: 'dungeon', size: 5, level: 25, elite: true, xp: 0, art: 'stock_kam',
      text: 'Последние четверо перед Базилем Треддом', tip: 'Боевой крик Мятежников усиливает всех врагов рядом: убирайте их первыми.', enemies: ['stockInsurgent', 'stockInsurgent', 'stockConvict', 'stockInmate'] },
    stock_thredd: { room: true, ownLevels: true, enrage: { after: 170, every: 10, step: 0.15 }, name: 'Базиль Тредд', place: 'Штормград', type: 'dungeon', size: 5, level: 29, elite: true, xp: 0,
      text: 'Главарь бунта и двое бунтовщиков', tip: 'Дымовая шашка оглушает на 4 с, Боевой крик усиливает удары.', enemies: ['bazilThredd', 'stockInsurgent', 'stockConvict'] },
    stock_bruegal: { room: true, ownLevels: true, enrage: { after: 170, every: 10, step: 0.15 }, name: 'Бругал Железный Кулак', place: 'Штормград', type: 'dungeon', size: 5, level: 26, elite: true, xp: 0,
      text: 'Редкий: дворф-кулачный боец', tip: 'Умений у него нет, только кулаки. Роняет одну из трёх синих вещей.', enemies: ['bruegal'] },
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
