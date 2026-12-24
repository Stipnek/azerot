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
