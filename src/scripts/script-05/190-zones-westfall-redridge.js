  /* ---------- Западный край и Красногорье: враги и квесты уровней 9–17 ---------- */
  const SM = function (id, name, icon, text) { return { id: id, name: name, icon: icon, cd: 3, text: text || '170% урона цели' }; };
  Object.assign(ENEMIES, {
    goretusk: { name: 'Жутеклык', icon: '🐗', hp: 370, atk: 50, armor: 0.12, spd: 95, ai: 'brute', skills: [SM('smash', 'Таран', '💨')] },
    vulture: { name: 'Стервятник', icon: '🦅', hp: 290, atk: 56, armor: 0.0, spd: 115, ai: 'brute', skills: [SM('smash', 'Пикирование', '🦅')] },
    harvester: { name: 'Дозорный полей', icon: '🤖', hp: 480, atk: 46, armor: 0.30, spd: 88, ai: 'brute', skills: [SM('smash', 'Удар жнеца', '⚙️')] },
    looter: { name: 'Грабитель Братства', icon: '🥷', hp: 350, atk: 56, armor: 0.12, spd: 104, ai: 'brute', skills: [SM('smash', 'Удар в бок', '🗡️')] },
    pillager: { name: 'Мародёр Братства', icon: '🗡️', hp: 480, atk: 66, armor: 0.18, spd: 100, ai: 'brute', skills: [SM('smash', 'Свирепый удар', '💢')] },
    trapper: { name: 'Охотник Братства', icon: '🏹', hp: 320, atk: 78, armor: 0.08, spd: 110, ai: 'brute', skills: [SM('smash', 'Меткий выстрел', '🏹')] },
    gnollMiner: { name: 'Гнолл-шахтёр', icon: '⛏️', hp: 360, atk: 54, armor: 0.12, spd: 98, ai: 'brute', skills: [SM('smash', 'Удар киркой', '⛏️')] },
    murlocWarrior: { name: 'Мурлок-воитель', icon: '🐸', hp: 410, atk: 58, armor: 0.08, spd: 102, ai: 'brute', skills: [SM('smash', 'Удар трезубцем', '🔱')] },
    murlocNetter: { name: 'Мурлок-сетеметатель', icon: '🕸️', hp: 380, atk: 54, armor: 0.05, spd: 100, ai: 'netter', skills: [{ id: 'net', name: 'Сеть', icon: '🕸️', cd: 4, text: 'обездвиживает героя ближнего боя на 2 хода: он не может подойти и ударить' }] },
    murlocShaman: { name: 'Мурлок-шаман', icon: '🔮', hp: 330, atk: 70, armor: 0.05, spd: 104, ai: 'mystic', skills: [{ id: 'heal', name: 'Лечение', icon: '💚', cd: 3, text: 'Лечит раненого мурлока', cond: true }] },
    tarantula: { name: 'Тарантул', icon: '🕷️', hp: 340, atk: 52, armor: 0.05, spd: 108, ai: 'brute', skills: [SM('smash', 'Ядовитый укус', '🕷️')] },
    whelp: { name: 'Чёрный дракончик', icon: '🐲', hp: 460, atk: 66, armor: 0.15, spd: 100, ai: 'brute', skills: [SM('smash', 'Огненное дыхание', '🔥')] },
    orcGrunt: { name: 'Воин Чёрной горы', icon: '👹', hp: 560, atk: 72, armor: 0.22, spd: 98, ai: 'brute', skills: [SM('smash', 'Удар секирой', '🪓')] },
    shadowServant: { name: 'Слуга Ильгалара', icon: '💀', hp: 400, atk: 60, armor: 0.05, spd: 104, ai: 'brute', skills: [SM('smash', 'Касание тьмы', '🌑')] },
    courier: { name: 'Гонец Братства', icon: '🏃', hp: 600, atk: 80, armor: 0.12, spd: 125, ai: 'brute', skills: [SM('smash', 'Рывок с клинком', '🗡️')] },
    brack: { name: 'Брак', icon: '🐸', hp: 2800, atk: 270, armor: 0.10, spd: 105, ai: 'alpha', boss: true, skills: [{ id: 'crush', name: 'Удар прибоя', icon: '🌊', cd: 3, text: '210% урона по цели' }], phases: [{ at: 0.3, name: 'Ярость', icon: '😡', flag: 'enraged' }] },
    moonChief: { name: 'Главарь Луноречья', icon: '🥷', hp: 3000, atk: 280, armor: 0.20, spd: 106, ai: 'brute', boss: true, skills: [SM('smash', 'Подлый удар', '🔪')] },
    fangore: { name: 'Лейтенант Фангор', icon: '🐺', hp: 3000, atk: 270, armor: 0.20, spd: 105, ai: 'summoner', boss: true, add: 'gnollRunt',
      skills: [{ id: 'crush', name: 'Свирепый укус', icon: '🦷', cd: 3, text: '200% урона по цели' }],
      phases: [{ at: 0.6, name: 'Зов стаи', icon: '🐺', flag: 's1' }, { at: 0.3, name: 'Зов стаи', icon: '🐺', flag: 's2' }] },
    tharilzun: { name: "Тарил'зун", icon: '👹', hp: 4200, atk: 300, armor: 0.28, spd: 98, ai: 'cleaver', boss: true, skills: [{ id: 'cleave', name: 'Размашистый удар', icon: '🪓', cd: 3, text: '80% урона трём целям' }] },
    morganth: { name: 'Моргант', icon: '🧙', hp: 3600, atk: 280, armor: 0.10, spd: 104, ai: 'hexer', boss: true, skills: [{ id: 'curse', name: 'Проклятие тени', icon: '☠️', cd: 4, text: '110% магического урона и яд на 3 хода' }] },
    defiasCaptain: { name: 'Капитан Братства', icon: '🏴‍☠️', hp: 3400, atk: 290, armor: 0.20, spd: 104, ai: 'brute', boss: true, skills: [SM('smash', 'Сабельный удар', '⚔️')] },
  });
  const EN = function (after) { return { after: after, every: 10, step: 0.15 }; };
  Object.assign(ENCOUNTERS, {
    daily_wf_coast: { enrage: EN(120), name: 'Сети на Долгом береге', place: 'Долгий берег', scene: 'coast', type: 'group', size: 3, level: 15, daily: true, text: 'Мурлоки-сетеметатели снова ловят рыбаков у маяка', tip: 'Сеть держит бойцов ближнего боя на месте: стрелки и маги работают дальше.', enemies: ['murlocNetter', 'murlocWarrior', 'murlocShaman'] },
  });

