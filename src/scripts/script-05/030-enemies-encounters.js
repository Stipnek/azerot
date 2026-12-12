  const ENEMIES = {
    dummy_dps: { name: 'Манекен', icon: '🎯', hp: 1000000000, atk: 0, armor: 0.2, spd: 90, ai: 'dummy', boss: true },
    dummy_tank: { name: 'Боевой манекен', icon: '🥊', hp: 1000000000, atk: 55, armor: 0.2, spd: 100, ai: 'tankdummy', boss: true },
    dummy_src: { name: 'Источник урона', icon: '☄️', hp: 1000000000, atk: 0, armor: 0.2, spd: 100, ai: 'srcdummy', boss: true },
    watchman: { name: 'Страж Братства', icon: '💂', hp: 650, atk: 90, armor: 0.15, spd: 100, ai: 'brute',
      skills: [{ id: 'smash', name: 'Тяжёлый удар', icon: '💢', cd: 3, text: '170% урона цели' }] },
    rhahkzor: { name: "Рахк'Зор", icon: '👹', hp: 5600, atk: 280, armor: 0.25, spd: 95, ai: 'rhahk', boss: true,
      skills: [{ id: 'slam', name: 'Сокрушение', icon: '💢', cd: 3, text: '210% урона по цели' }] },
    shredder: { name: 'Крошилка Снида', icon: '⚙️', hp: 4800, atk: 265, armor: 0.35, spd: 90, ai: 'shredder', boss: true, onDeath: 'sneed',
      skills: [{ id: 'saw', name: 'Пила', icon: '🪚', cd: 3, text: '150% урона и кровотечение на 3 хода' }] },
    sneed: { name: 'Снид', icon: '👺', hp: 3600, atk: 330, armor: 0.15, spd: 112, ai: 'sneed', boss: true,
      skills: [{ id: 'chop', name: 'Рубящий удар', icon: '🪓', cd: 3, text: '200% урона по цели' }] },
    gilnid: { name: 'Гилнид', icon: '🧪', hp: 6200, atk: 275, armor: 0.20, spd: 100, ai: 'gilnid', boss: true,
      skills: [{ id: 'molten', name: 'Расплавленная сталь', icon: '🔥', cd: 4, text: '80% магического урона всему отряду' }] },
    smite: { name: 'Мистер Смайт', icon: '🔨', hp: 7000, atk: 295, armor: 0.25, spd: 105, ai: 'smite', boss: true,
      skills: [{ id: 'stomp', name: 'Топот', icon: '🦶', cd: 4, text: '55% урона всему отряду' }],
      phases: [{ at: 0.66, name: 'Новое оружие', icon: '🗡️', flag: 's1' }, { at: 0.33, name: 'Новое оружие', icon: '⚔️', flag: 's2' }] },
    greenskin: { name: 'Капитан Гринскин', icon: '🏴‍☠️', hp: 4800, atk: 270, armor: 0.20, spd: 100, ai: 'greenskin', boss: true,
      skills: [{ id: 'cleave', name: 'Рассечение', icon: '🪓', cd: 3, text: '80% урона трём целям' }, { id: 'harpoon', name: 'Отравленный гарпун', icon: '🏹', cd: 4, text: '120% урона и яд на 3 хода' }] },
    cookie: { name: 'Кук', icon: '🐟', hp: 3200, atk: 250, armor: 0.10, spd: 100, ai: 'cookie', boss: true,
      skills: [{ id: 'brew', name: 'Наваристое варево', icon: '🍲', cd: 4, text: 'лечит Кука на 15% ХП' }] },
    boar: { name: 'Лесной кабан', icon: '🐗', hp: 380, atk: 45, armor: 0.10, spd: 95, ai: 'brute',
      skills: [{ id: 'smash', name: 'Рывок', icon: '💨', cd: 3, text: '170% урона цели' }] },
    kobold: { name: 'Кобольд-землекоп', icon: '⛏️', hp: 300, atk: 40, armor: 0.10, spd: 100, ai: 'brute',
      skills: [{ id: 'smash', name: 'Удар киркой', icon: '⛏️', cd: 3, text: '170% урона цели' }] },
    gnollBrute: { name: 'Гнолл-громила', icon: '🐺', hp: 1300, atk: 170, armor: 0.15, spd: 95, ai: 'brute',
      skills: [{ id: 'smash', name: 'Свирепый удар', icon: '💢', cd: 3, text: '170% урона цели' }] },
    gnollMystic: { name: 'Гнолл-мистик', icon: '🔮', hp: 850, atk: 130, armor: 0.05, spd: 105, ai: 'mystic',
      skills: [{ id: 'heal', name: 'Лечение', icon: '💚', cd: 3, text: 'Лечит раненого гнолла', cond: true }] },
    wolf: { name: 'Лесной волк', icon: '🐕', hp: 260, atk: 46, armor: 0.05, spd: 108, ai: 'brute',
      skills: [{ id: 'smash', name: 'Укус', icon: '🦷', cd: 3, text: '170% урона цели' }] },
    thief: { name: 'Вор Братства', icon: '🥷', hp: 300, atk: 52, armor: 0.10, spd: 106, ai: 'brute',
      skills: [{ id: 'smash', name: 'Удар в бок', icon: '🗡️', cd: 3, text: '170% урона цели' }] },
    murloc: { name: 'Мурлок-прибрежник', icon: '🐸', hp: 320, atk: 48, armor: 0.05, spd: 100, ai: 'brute',
      skills: [{ id: 'smash', name: 'Удар копьём', icon: '🔱', cd: 3, text: '170% урона цели' }] },
    gnollRunt: { name: 'Гнолл-мародёр', icon: '🐺', hp: 420, atk: 66, armor: 0.10, spd: 100, ai: 'brute',
      skills: [{ id: 'smash', name: 'Свирепый удар', icon: '💢', cd: 3, text: '170% урона цели' }] },
    garrick: { name: 'Гаррик Тихоступ', icon: '🗡️', hp: 3600, atk: 280, armor: 0.15, spd: 108, ai: 'brute', boss: true,
      skills: [{ id: 'smash', name: 'Подлый удар', icon: '🔪', cd: 3, text: '170% урона цели' }] },
    goldtooth: { name: 'Золотозуб', icon: '⛏️', hp: 3800, atk: 290, armor: 0.20, spd: 100, ai: 'brute', boss: true,
      skills: [{ id: 'smash', name: 'Удар киркой', icon: '⛏️', cd: 3, text: '170% урона цели' }] },
    princess: { name: 'Принцесса', icon: '🐗', hp: 3600, atk: 290, armor: 0.10, spd: 95, ai: 'brute', boss: true,
      skills: [{ id: 'smash', name: 'Рывок', icon: '💨', cd: 3, text: '170% урона цели' }] },
    hogger: { name: 'Дробитель', icon: '🐺', hp: 2200, atk: 290, armor: 0.25, spd: 100, ai: 'hogger', boss: true,
      skills: [{ id: 'crush', name: 'Сокрушение', icon: '💢', cd: 3, text: '210% урона по цели' }],
      phases: [{ at: 0.3, name: 'Ярость', icon: '😡', flag: 'enraged' }] },
    vancleef: { name: 'Эдвин ван Клиф', icon: '🗡️', hp: 7000, atk: 250, armor: 0.20, spd: 110, ai: 'vancleef', boss: true,
      skills: [{ id: 'back', name: 'Удар в спину', icon: '🔪', cd: 3, text: '170% урона любому, кроме танка' }],
      phases: [{ at: 0.5, name: 'Пираты', icon: '🏴‍☠️', flag: 'summoned' }, { at: 0.25, name: 'Ещё пираты', icon: '🏴‍☠️', flag: 'summoned2' }] },
    pirate: { name: 'Пират Братства', icon: '🏴‍☠️', hp: 950, atk: 150, armor: 0.15, spd: 100, ai: 'brute',
      skills: [{ id: 'smash', name: 'Свирепый удар', icon: '💢', cd: 3, text: '170% урона цели' }] },
  };
  const ENEMY_KIND = __AZEROT_CORE_ENEMIES__; /* src/core/enemies.js: isDummy, isTrainingTarget */

  const ENCOUNTERS = {
    test: { name: 'Полигон', place: 'Штормград', level: 20, size: 1, type: 'solo', elite: false, enemies: [], text: 'Тренировка: манекен не умирает', xp: 0 },
    dm_rhahk: { room: true, enrage: { after: 170, every: 10, step: 0.15 }, name: "Рахк'Зор", place: 'Мёртвые копи', scene: 'deadmines', type: 'dungeon', size: 5, level: 18, elite: true, xp: 700,
      text: 'Огр-прораб с двумя стражами', tip: 'Стражей убрать первыми, танк держит тяжёлые удары.', enemies: ['rhahkzor', 'watchman', 'watchman'] },
    dm_sneed: { room: true, enrage: { after: 170, every: 10, step: 0.15 }, name: 'Снид и Крошилка', place: 'Мёртвые копи', scene: 'deadmines', type: 'dungeon', size: 5, level: 19, elite: true, xp: 800,
      text: 'Две фазы подряд: Крошилка, затем Снид', tip: 'После гибели Крошилки выходит Снид и бьёт сильнее.', enemies: ['shredder'] },
    dm_gilnid: { room: true, enrage: { after: 170, every: 10, step: 0.15 }, name: 'Гилнид', place: 'Мёртвые копи', scene: 'deadmines', type: 'dungeon', size: 5, level: 19, elite: true, xp: 800,
      text: 'Гоблин из литейной', tip: 'Бьёт магией по всему отряду: нужен лекарь.', enemies: ['gilnid'] },
    dm_smite: { room: true, enrage: { after: 180, every: 10, step: 0.15 }, name: 'Мистер Смайт', place: 'Мёртвые копи', scene: 'deadmines', type: 'dungeon', size: 5, level: 19, elite: true, xp: 900,
      text: 'Первый помощник, меняет оружие', tip: 'После смены оружия бьёт опаснее.', enemies: ['smite'] },
    dm_green: { room: true, enrage: { after: 170, every: 10, step: 0.15 }, name: 'Капитан Гринскин', place: 'Мёртвые копи', scene: 'deadmines', type: 'dungeon', size: 5, level: 19, elite: true, xp: 900,
      text: 'Капитан с двумя пиратами', tip: 'Рассечение бьёт сразу троих.', enemies: ['greenskin', 'pirate', 'pirate'] },
    dm_cookie: { room: true, enrage: { after: 140, every: 10, step: 0.15 }, name: 'Кук', place: 'Мёртвые копи', scene: 'deadmines', type: 'dungeon', size: 5, level: 17, elite: true, xp: 500,
      text: 'Необязательный: мурлок-повар', tip: 'Лечит себя, бейте быстро.', enemies: ['cookie'] },
    vancleef: { room: true, enrage: { after: 180, every: 10, step: 0.15 }, name: 'Эдвин ван Клиф', place: 'Мёртвые копи', scene: 'deadmines', type: 'dungeon', size: 5, level: 19, elite: true, xp: 2600, text: 'Бьёт в спину кого угодно, на 50% ХП зовёт пиратов',
      tip: 'Главное — лекарь: «Удар в спину» прилетает не танку. Когда появятся пираты, пригодится урон по всем.', enemies: ['vancleef'] },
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
