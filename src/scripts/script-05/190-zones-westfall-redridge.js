  /* ---------- Западный край и Красногорье: враги и квесты уровней 9–17 ---------- */
  Object.assign(ENEMIES, {
    youngGoretusk: { name: 'Молодой кровоклык', icon: '🐗', hp: 370, atk: 50, armor: 0.12 },
    fleshripper: { name: 'Потрошитель плоти', icon: '🦅', hp: 290, atk: 56, armor: 0.0 },
    harvester: { name: 'Дозорный полей', icon: '🤖', hp: 480, atk: 46, armor: 0.30 },
    looter: { name: 'Мошенник из Братства Справедливости', icon: '🥷', hp: 350, atk: 56, armor: 0.12 },
    pillager: { name: 'Погромщик из Братства Справедливости', icon: '🗡️', hp: 480, atk: 66, armor: 0.18 },
    trapper: { name: 'Зверолов из Братства Справедливости', icon: '🏹', hp: 320, atk: 78, armor: 0.08 },
    riverpawMiner: { name: 'Шахтер из стаи Речной Лапы', icon: '⛏️', hp: 360, atk: 54, armor: 0.12 },
    murlocWarrior: { name: 'Мурлок-воин', icon: '🐸', hp: 410, atk: 58, armor: 0.08 },
    murlocNetter: { name: 'Мурлок-сетеплет', icon: '🕸️', hp: 380, atk: 54, armor: 0.05 },
    murlocOracle: { name: 'Мурлок-оракул', icon: '🔮', hp: 330, atk: 70, armor: 0.05 },
    tarantula: { name: 'Тарантул', icon: '🕷️', hp: 340, atk: 52, armor: 0.05 },
    whelp: { name: 'Детеныш черного дракона', icon: '🐲', hp: 460, atk: 66, armor: 0.15 },
    blackrockGrunt: { name: 'Рубака из клана Черной горы', icon: '👹', hp: 560, atk: 72, armor: 0.22 },
    shadowServant: { name: 'Слуга Илгалара', icon: '💀', hp: 400, atk: 60, armor: 0.05 },
    courier: { name: 'Вестник из Братства Справедливости', icon: '🏃', hp: 600, atk: 80, armor: 0.12 },
    oldMurkEye: { name: 'Старый Мрачноглаз', icon: '🐸', hp: 2800, atk: 270, armor: 0.10, boss: true },
    defiasHenchman: { name: 'Подручный из Братства Справедливости', icon: '🥷', hp: 3000, atk: 280, armor: 0.20, boss: true },
    fangore: { name: 'Лейтенант Фангор', icon: '🐺', hp: 3000, atk: 270, armor: 0.20, boss: true },
    tharilzun: { name: "Тарил'зун", icon: '👹', hp: 4200, atk: 300, armor: 0.28, boss: true },
    morganthMinion: { name: 'Прислужник Морганта', icon: '👹' },
    morganthSuccubus: { name: 'Суккуб-прислужница', icon: '😈' },
    morganth: { name: 'Моргант', icon: '🧙', hp: 3600, atk: 280, armor: 0.10, boss: true },
  });
  const EN = function (after) { return { after: after, every: 10, step: 0.15 }; };
  Object.assign(ENCOUNTERS, {
    daily_wf_coast: { enrage: EN(120), name: 'Сети на Долгом береге', place: 'Долгий берег', type: 'group', size: 3, level: 15, daily: true, text: 'Мурлоки-сетеметатели снова ловят рыбаков у маяка', tip: 'Сеть держит бойцов ближнего боя на месте: стрелки и маги работают дальше.', enemies: ['murlocNetter', 'murlocWarrior', 'murlocOracle'] },
  });

