  const ENEMIES = {
    dummy_dps: { name: 'Манекен', icon: '🎯', hp: 1000000000, atk: 0, armor: 0.2, spd: 90, ai: 'dummy', boss: true },
    dummy_tank: { name: 'Боевой манекен', icon: '🥊', hp: 1000000000, atk: 55, armor: 0.2, spd: 100, ai: 'tankdummy', boss: true },
    dummy_src: { name: 'Источник урона', icon: '☄️', hp: 1000000000, atk: 0, armor: 0.2, spd: 100, ai: 'srcdummy', boss: true },
    watchman: { name: 'Сторож из Братства Справедливости', icon: '💂', hp: 650, atk: 90, armor: 0.15 },
    rhahkzor: { name: "Рахк'Зор", icon: '👹', hp: 5600, atk: 280, armor: 0.25, boss: true },
    shredder: { name: 'Крошилка Снида', icon: '⚙️', hp: 4800, atk: 265, armor: 0.35, boss: true },
    sneed: { name: 'Снид', icon: '👺', hp: 3600, atk: 330, armor: 0.15, boss: true },
    gilnid: { name: 'Гилнид', icon: '🧪', hp: 6200, atk: 275, armor: 0.20, boss: true },
    smite: { name: 'Мистер Смайт', icon: '🔨', hp: 7000, atk: 295, armor: 0.25, boss: true },
    greenskin: { name: 'Капитан Зеленямс', icon: '🏴‍☠️', hp: 4800, atk: 270, armor: 0.20, boss: true },
    cookie: { name: 'Кук', icon: '🐟', hp: 3200, atk: 250, armor: 0.10, boss: true },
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
    dm_rhahk: { room: true, enrage: { after: 170, every: 10, step: 0.15 }, name: "Рахк'Зор", place: 'Мёртвые копи', type: 'dungeon', size: 5, level: 18, elite: true, xp: 700,
      text: 'Огр-прораб с двумя стражами', tip: 'Стражей убрать первыми: они стреляют. Удар Рак-Зора оглушает танка на 3 с.', enemies: ['rhahkzor', 'watchman', 'watchman'] },
    dm_sneed: { room: true, enrage: { after: 170, every: 10, step: 0.15 }, name: 'Снид и Крошилка', place: 'Мёртвые копи', type: 'dungeon', size: 5, level: 19, elite: true, xp: 800,
      text: 'Две фазы подряд: Крошилка, затем Снид', tip: 'Крошилка пугает случайного героя и замедляет заклинания. Когда она сломается, из неё выйдет Снид.', enemies: ['shredder'] },
    dm_gilnid: { room: true, enrage: { after: 170, every: 10, step: 0.15 }, name: 'Гилнид', place: 'Мёртвые копи', type: 'dungeon', size: 5, level: 19, elite: true, xp: 800,
      text: 'Гоблин из литейной', tip: 'Расплавленный металл жжёт цель и вдвое замедляет её удары.', enemies: ['gilnid'] },
    dm_smite: { room: true, enrage: { after: 180, every: 10, step: 0.15 }, name: 'Мистер Смайт', place: 'Мёртвые копи', type: 'dungeon', size: 5, level: 19, elite: true, xp: 900,
      text: 'Первый помощник, меняет оружие', tip: 'На 66% и 33% здоровья Топот оглушает всех на 10 с, а он идёт к сундуку: сначала два топора, потом молот. Лечитесь до порога.', enemies: ['smite'] },
    dm_green: { room: true, enrage: { after: 170, every: 10, step: 0.15 }, name: 'Капитан Зеленямс', place: 'Мёртвые копи', type: 'dungeon', size: 5, level: 19, elite: true, xp: 900,
      text: 'Капитан с двумя пиратами', tip: 'Рассекающий удар бьёт двоих вплотную, гарпун отравляет случайного героя на минуту.', enemies: ['greenskin', 'pirate', 'pirate'] },
    dm_cookie: { room: true, enrage: { after: 140, every: 10, step: 0.15 }, name: 'Кук', place: 'Мёртвые копи', type: 'dungeon', size: 5, level: 17, elite: true, xp: 500,
      text: 'Необязательный: мурлок-повар', tip: 'Кислота жжёт всех, кто вплотную. После половины здоровья лечит себя.', enemies: ['cookie'] },
    vancleef: { room: true, enrage: { after: 180, every: 10, step: 0.15 }, name: 'Эдвин ван Клиф', place: 'Мёртвые копи', type: 'dungeon', size: 5, level: 19, elite: true, xp: 2600, text: 'Бьёт сериями ударов, на 50% здоровья зовёт двух чёрных стражей',
      tip: 'Взмах — ещё два удара подряд по танку. Когда придут стражи, пригодится урон по всем.', enemies: ['vancleef'] },
    /* Тюрьма Штормграда (docs/evidence/dungeons-2026-12-24/stockade-plan.md, раздел 2): 8 комнат по три врага — выбор владельца; соседи босса — те, кто стоит рядом с ним в Classic;
       у каждого врага свой уровень Classic (ownLevels). Уровень комнаты — уровень босса, в залах — уровень её врагов. */
    stock_hall: { room: true, ownLevels: true, enrage: { after: 170, every: 10, step: 0.15 }, name: 'Зал Тюрьмы', place: 'Штормград', type: 'dungeon', size: 5, level: 24, elite: true, xp: 0,
      text: 'Первые трое бунтовщиков', tip: 'Узник прерывает чтение заклинаний и выбивает оружие. Пленник бьёт в спину.', enemies: ['stockPrisoner', 'stockPrisoner', 'stockCaptive'] },
    stock_targorr: { room: true, ownLevels: true, enrage: { after: 170, every: 10, step: 0.15 }, name: 'Таргорр Ужасный', place: 'Штормград', type: 'dungeon', size: 5, level: 24, elite: true, xp: 0,
      text: 'Орк и двое бунтовщиков', tip: 'Взмах — ещё два удара подряд. Ниже 30% здоровья Таргорр впадает в исступление: бьёт сильнее и чаще.', enemies: ['targorr', 'stockPrisoner', 'stockCaptive'] },
    stock_north: { room: true, ownLevels: true, enrage: { after: 170, every: 10, step: 0.15 }, name: 'Северное крыло', place: 'Штормград', type: 'dungeon', size: 5, level: 24, elite: true, xp: 0,
      text: 'Трое бунтовщиков у камер', tip: 'Кровопускание Заключенного режет 15 с, Зараженная рана Пленника усиливает весь урон по цели.', enemies: ['stockPrisoner', 'stockCaptive', 'stockInmate'] },
    stock_ward: { room: true, ownLevels: true, enrage: { after: 170, every: 10, step: 0.15 }, name: 'Декстрен Вард', place: 'Штормград', type: 'dungeon', size: 5, level: 26, elite: true, xp: 0,
      text: 'Осквернитель могил и двое бунтовщиков', tip: 'Устрашающий крик останавливает на 8 с цель и всех, кто бьётся вплотную.', enemies: ['dextrenWard', 'stockPrisoner', 'stockInmate'] },
    stock_south: { room: true, ownLevels: true, enrage: { after: 170, every: 10, step: 0.15 }, name: 'Южное крыло', place: 'Штормград', type: 'dungeon', size: 5, level: 25, elite: true, xp: 0,
      text: 'Трое бунтовщиков у камер', tip: 'Оплеуха Каторжника оглушает на 2 с. Крики Мятежника усиливают своих и ослабляют ваши удары.', enemies: ['stockConvict', 'stockConvict', 'stockInsurgent'] },
    stock_kam: { room: true, ownLevels: true, enrage: { after: 170, every: 10, step: 0.15 }, name: 'Кам Гневливый', place: 'Штормград', type: 'dungeon', size: 5, level: 27, elite: true, xp: 0,
      text: 'Дворф Черного Железа и двое бунтовщиков', tip: 'Кам сражается в обороне и оглушает щитом. Убирайте сначала бунтовщиков.', enemies: ['kamDeepfury', 'stockInsurgent', 'stockConvict'] },
    stock_hamhock: { room: true, ownLevels: true, enrage: { after: 170, every: 10, step: 0.15 }, name: 'Хрупконог', place: 'Штормград', type: 'dungeon', size: 5, level: 28, elite: true, xp: 0,
      text: 'Огр и двое Мятежников', tip: 'Цепная молния бьёт до трёх героев рядом: чтение 2,5 с, его можно прервать. Кровожадность ускоряет удары.', enemies: ['hamhock', 'stockInsurgent', 'stockInsurgent'] },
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
