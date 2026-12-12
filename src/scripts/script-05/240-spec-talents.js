  /* TALENT-03 + TALENT-01 (владелец, 27 ноября): таланты WoW Classic 1.12 по веткам, воин первым.
     Шаг 3б (владелец 2026-12-03, «всё как в классике»): первое очко на 10, дальше 1 за уровень (51 к 60); следующий ряд — после 5 очков в дереве
     (ряд 7 — 30 очков, 40 уровень). Раньше (решение B) ряды были сжаты до 3 очков и таланты открывались на 15. У каждого спека своя раскладка (сохранение героя), действует только дерево текущего спека.
     Умения, которые в Classic давали таланты, открываются только талантом; спутники берут их автоматически по своей линии.
     Эффекты — по Classic; где механики нет (Ярость берсерка, оглушения героев врагами), узел закрыт. 2026-12-04: крики, Раскол брони, Разоружение и Удар щитом открыты (WARRIOR_TALENT_FX в 220).
     Числа с пометкой «адаптация» переводят секунды Classic в ходы автобоя — это предложение, баланс проверяется симуляторами. */
  const TALENTS_CORE = __AZEROT_CORE_TALENTS__(SKILLS, LEVEL_MAX, XPC); /* src/core/talents.js */
  const TALENT_CFG = TALENTS_CORE.TALENT_CFG, talentPoints = TALENTS_CORE.talentPoints, talentTierLevel = TALENTS_CORE.talentTierLevel,
    talentValidate = TALENTS_CORE.talentValidate, makeTalentRules = TALENTS_CORE.makeTalentRules;
  /* Новые умения из талантов и набора тренера (Classic). */
  const SHIELD_BLOCK = Object.freeze({ chance: 0.75, turns: 2 });
  const pctTxt = function (a) { return a.map(function (x) { return Math.round(x * 1000) / 10; }).join('/') + '%'; };
  const WARRIOR_FURY = makeTalentRules({ key: 'warrior:fury',
    tree: [
      { id: 'boomingvoice', tier: 1, max: 5, ru: 'Зычный голос', en: 'Booming Voice', text: 'Деморализующий крик действует на 10/20/30/40/50% дольше.', note: 'Деморализующий крик действует на 10% дольше за ранг: 4 хода → до 6 на 5/5 (дробная часть — шанс на лишний ход; адаптация). Classic: +10% длительности и радиуса Боевого и Деморализующего крика; радиуса и срока Боевого крика в автобое нет — он на весь бой.' },
      { id: 'cruelty', tier: 1, max: 5, ru: 'Жестокость', en: 'Cruelty', text: 'Шанс критического удара +1/2/3/4/5%.', note: 'Шанс критического удара +1% за ранг (Classic).' },
      { id: 'impdemo', tier: 2, max: 5, ru: 'Улучшенный деморализующий крик', en: 'Improved Demoralizing Shout', text: 'Деморализующий крик ослабляет врагов на 8/16/24/32/40% сильнее.', note: 'Деморализующий крик ослабляет урон врагов сильнее: 15% → ×(1 + 8% за ранг), 21% на 5/5 (Classic: сила атаки от крика +8% за ранг).' },
      { id: 'unbridled', tier: 2, max: 5, ru: 'Необузданный гнев', en: 'Unbridled Wrath', text: 'Автоатака с шансом ' + pctTxt([0.08, 0.16, 0.24, 0.32, 0.40]) + ' даёт 1 ярость.', note: 'Удар автоатаки с шансом ' + pctTxt([0.08, 0.16, 0.24, 0.32, 0.40]) + ' даёт ещё 1 ярость (Classic).' },
      { id: 'impcleave', tier: 3, max: 3, ru: 'Улучшенный рассекающий удар', en: 'Improved Cleave', text: 'Урон Рассекающего удара +10/20/30%.', note: 'Урон Рассекающего удара +10/20/30%. Classic: +40/80/120% к бонусу урона Рассекающего удара (адаптация).' },
      { id: 'piercinghowl', tier: 3, max: 1, ru: 'Пронзительный вой', en: 'Piercing Howl', active: 'piercinghowl', text: 'Все враги замедлены на 20% на 3 хода.', note: 'Открывает умение «Пронзительный вой»: все враги медленнее на 20% на 3 хода (Classic: −50% скорости на 6 с; адаптация).' },
      { id: 'bloodcraze', tier: 3, max: 3, ru: 'Кровавое бешенство', en: 'Blood Craze', text: 'После получения критического удара восстанавливает 1/2/3% здоровья за 3 хода.', note: 'После полученного критического удара восстанавливает 1/2/3% максимума ХП за 3 хода (Classic: за 6 с).' },
      { id: 'impbattleshout', tier: 3, max: 5, ru: 'Улучшенный боевой крик', en: 'Improved Battle Shout', text: 'Боевой крик усиливает отряд на 5/10/15/20/25% больше.', note: 'Боевой крик даёт отряду больше урона: 5% → ×(1 + 5% за ранг), 6,25% на 5/5 (Classic: сила атаки от крика +5% за ранг). Кричит воин отряда с лучшим рангом.' },
      { id: 'dualwield', tier: 4, max: 5, ru: 'Специализация на бое двумя оружиями', en: 'Dual Wield Specialization', text: 'Урон автоатаки +2,5/5/7,5/10/12,5%.', note: 'Урон второй руки +5% за ранг (Classic); в автобое автоатака двумя мечами сильнее на 2,5% за ранг.' },
      { id: 'impexecute', tier: 4, max: 2, ru: 'Улучшенная казнь', en: 'Improved Execute', text: 'Казнь стоит на 2/5 ярости меньше.', note: 'Казнь требует на 2/5 ярости меньше (Classic).' },
      { id: 'enrage', tier: 4, max: 5, ru: 'Исступление', en: 'Enrage', text: 'После получения критического удара урон +5/10/15/20/25% на 3 хода.', note: 'После полученного критического удара урон +5% за ранг на 3 своих хода (Classic: 12 с или 12 ударов; адаптация).' },
      { id: 'impslam', tier: 5, max: 5, ru: 'Улучшенный мощный удар', en: 'Improved Slam', text: 'Урон Мощного удара +4/8/12/16/20%.', note: 'Урон Мощного удара +4% за ранг. Classic: время применения −0,1 с за ранг; в автобое времени применения нет (адаптация).' },
      { id: 'deathwish', tier: 5, max: 1, ru: 'Жажда смерти', en: 'Death Wish', active: 'deathwish', text: 'Урон +20% на 3 хода, получаемый урон +5%.', note: 'Открывает умение «Жажда смерти»: +20% наносимого и +5% получаемого урона на 3 хода (Classic: +20% урона на 30 с).' },
      { id: 'impintercept', tier: 5, max: 2, ru: 'Улучшенный перехват', en: 'Improved Intercept', text: 'Перезарядка Перехвата −1/2 хода.', note: 'Classic: −5/−10 с из 30 с; 30 с = 5 ходов (адаптация).' },
      { id: 'impberserker', tier: 6, max: 2, ru: 'Улучшенная ярость берсерка', en: 'Improved Berserker Rage', text: 'Ярость берсерка сразу даёт 5/10 ярости.', note: 'Ярость берсерка сразу даёт +5/+10 ярости (Classic; само умение — с 32 ур.).' },
      { id: 'flurry', tier: 6, max: 5, ru: 'Шквал', en: 'Flurry', req: 'enrage', text: 'После критического удара скорость атаки +10/15/20/25/30% на 2 хода.', note: 'После критического удара скорость атаки +10/15/20/25/30% на 2 своих хода (Classic: на 3 удара).' },
      { id: 'bloodthirst', tier: 7, max: 1, ru: 'Кровожадность', en: 'Bloodthirst', active: 'bloodthirst', req: 'deathwish', text: 'Удар на 160% урона; следующие 3 удара восстанавливают по 2% здоровья.', note: 'Открывает умение «Кровожадность»: 160% урона цели, следующие 3 удара лечат по 2% максимума ХП.' }
    ],
    /* Шаг 3б: линия спутника под 5 очков на ряд — Жажда смерти на 30, Кровожадность на 40 (как в Classic). */
    line: ['cruelty', 'cruelty', 'cruelty', 'cruelty', 'cruelty', 'unbridled', 'unbridled', 'unbridled', 'unbridled', 'unbridled',
      'piercinghowl', 'bloodcraze', 'bloodcraze', 'bloodcraze', 'impcleave', 'enrage', 'enrage', 'enrage', 'enrage', 'enrage', 'deathwish',
      'impslam', 'impslam', 'impslam', 'impslam', 'flurry', 'flurry', 'flurry', 'flurry', 'flurry', 'bloodthirst',
      'dualwield', 'dualwield', 'dualwield', 'dualwield', 'dualwield', 'impexecute', 'impexecute', 'impslam', 'impcleave', 'impcleave', 'impberserker', 'impberserker'],
    apply: function (h, T) {
      h.crit += 0.01 * (T.cruelty || 0);
      if (T.unbridled) h.wtRageChance = 0.08 * T.unbridled;
      if (T.dualwield) h.autoMul = (h.autoMul || 1) * (1 + 0.025 * T.dualwield);
      if (T.flurry) { h.flurryAmt = [0.10, 0.15, 0.20, 0.25, 0.30][T.flurry - 1]; if (h.pids.indexOf('flurry') === -1) h.pids.push('flurry'); }
    } });
  const WARRIOR_PROT = makeTalentRules({ key: 'warrior:prot',
    tree: [
      { id: 'shieldspec', tier: 1, max: 5, ru: 'Специализация на щитах', en: 'Shield Specialization', text: 'Шанс блока щитом +1/2/3/4/5%. Блок с шансом 20/40/60/80/100% даёт 1 ярость.', note: 'Шанс блока щитом +1% за ранг; при блоке с шансом 20% за ранг +1 ярость (Classic).' },
      { id: 'anticipation', tier: 1, max: 5, ru: 'Предчувствие', en: 'Anticipation', text: 'Уклонение, парирование и блок +0,1/0,2/0,3/0,4/0,5%.', note: 'Защита +2 за ранг (Classic); в автобое +0,1% к уклонению, парированию и блоку за ранг.' },
      { id: 'impbloodrage', tier: 2, max: 2, ru: 'Улучшенная кровавая ярость', en: 'Improved Bloodrage', text: 'Бой начинается с 2/5 ярости.', note: 'Бой начинается с +2/+5 ярости. Classic: Кровавая ярость даёт на 2/5 ярости больше; отдельной кнопки нет (адаптация).' },
      { id: 'toughness', tier: 2, max: 5, ru: 'Крепость', en: 'Toughness', text: 'Броня +2/4/6/8/10%.', note: 'Броня +2% за ранг (Classic: броня от предметов).' },
      { id: 'ironwill', tier: 2, max: 5, ru: 'Железная воля', en: 'Iron Will', unavailable: true },
      { id: 'laststand', tier: 3, max: 1, ru: 'Ни шагу назад', en: 'Last Stand', active: 'laststand', req: 'impbloodrage', text: 'Смертельный удар оставляет 1 ХП, и до следующего хода воин бессмертен. Раз за бой, в подземелье — раз за заход.', note: 'Открывает «Ни шагу назад» (срабатывает само): смертельный удар оставляет воину 1 ХП, и до своего следующего хода он бессмертен; раз за бой, в подземелье — раз за заход (переработка; в Classic: +30% к максимуму ХП на 20 с).' },
      { id: 'impshieldblock', tier: 3, max: 3, ru: 'Улучшенный блок щитом', en: 'Improved Shield Block', req: 'shieldspec', text: 'Блок щитом блокирует на 1/2/3 удара больше.', note: 'Блок щитом блокирует ещё 1 удар за ранг (Classic: ещё один удар и дольше действует).' },
      { id: 'imprevenge', tier: 3, max: 3, ru: 'Улучшенный реванш', en: 'Improved Revenge', text: 'Реванш с шансом 15/30/45% оглушает цель на 1 ход. Не действует на боссов.', note: 'Реванш с шансом 15/30/45% оглушает цель (не босса): она пропускает следующий ход (Classic: оглушение на 3 с).' },
      { id: 'defiance', tier: 3, max: 5, ru: 'Непокорность', en: 'Defiance', text: 'Угроза +3/6/9/12/15%.', note: 'Угроза +3% за ранг (Classic: в оборонительной стойке; стоек в игре нет).' },
      { id: 'impsunder', tier: 4, max: 3, ru: 'Улучшенный раскол брони', en: 'Improved Sunder Armor', text: 'Раскол брони стоит на 1/2/3 ярости меньше.', note: 'Раскол брони требует на 1/2/3 ярости меньше (Classic).' },
      { id: 'impdisarm', tier: 4, max: 3, ru: 'Улучшенное разоружение', en: 'Improved Disarm', text: 'Разоружение действует на 10/20/30% дольше.', note: 'Разоружение действует на 10/20/30% дольше: 3 хода → 3,3/3,6/3,9 (дробная часть — шанс на четвёртый ход; адаптация). Classic: +1/2/3 с к 10 с.' },
      { id: 'imptaunt', tier: 4, max: 2, ru: 'Улучшенная провокация', en: 'Improved Taunt', text: 'Перезарядка Провокации −1/2 хода.', note: 'Перезарядка Провокации −1 ход за ранг (Classic: −1/−2 с из 10; адаптация).' },
      { id: 'impwall', tier: 5, max: 2, ru: 'Улучшенная глухая оборона', en: 'Improved Shield Wall', text: 'Глухая оборона действует на 1/2 хода дольше.', note: 'Глухая оборона действует на 1/2 хода дольше (Classic: +3/+5 с из 10).' },
      { id: 'concussion', tier: 5, max: 1, ru: 'Оглушающий удар', en: 'Concussion Blow', active: 'concussion', text: 'Оглушает цель на 1 ход. Не действует на боссов.', note: 'Открывает умение «Оглушающий удар»: враг (не босс) пропускает следующий ход (Classic: оглушение на 5 с).' },
      { id: 'impshieldbash', tier: 5, max: 2, ru: 'Улучшенный удар щитом', en: 'Improved Shield Bash', text: 'Удар щитом с шансом 50/100% продлевает немоту на 1 ход.', note: 'Удар щитом с шансом 50/100% продлевает немоту заклинателя на 1 ход (Classic: 50/100% шанс немоты на 3 с; сам Удар щитом в игре уже даёт немоту на ход — адаптация).' },
      { id: 'onehand', tier: 6, max: 5, ru: 'Специализация на одноручном оружии', en: 'One-Handed Weapon Specialization', text: 'Урон оружием +2/4/6/8/10%.', note: 'Физический урон оружием +2% за ранг (Classic: с одноручным оружием).' },
      { id: 'shieldslam', tier: 7, max: 1, ru: 'Мощный удар щитом', en: 'Shield Slam', active: 'shieldslam', req: 'concussion', text: 'Удар щитом на 140% урона, очень много угрозы.', note: 'Открывает умение «Мощный удар щитом»: 140% урона цели, очень много угрозы.' }
    ],
    /* Шаг 3б: линия спутника под 5 очков на ряд — Оглушающий удар на 30, Мощный удар щитом на 40 (как в Classic). */
    line: ['shieldspec', 'shieldspec', 'shieldspec', 'shieldspec', 'shieldspec', 'impbloodrage', 'impbloodrage', 'toughness', 'toughness', 'toughness',
      'laststand', 'defiance', 'defiance', 'defiance', 'defiance', 'imptaunt', 'imptaunt', 'defiance', 'impshieldblock', 'impshieldblock', 'concussion',
      'impwall', 'impwall', 'impshieldblock', 'toughness', 'onehand', 'onehand', 'onehand', 'onehand', 'onehand', 'shieldslam',
      'toughness', 'imprevenge', 'imprevenge', 'imprevenge', 'anticipation', 'anticipation', 'anticipation', 'anticipation', 'anticipation'],
    apply: function (h, T) {
      if (T.shieldspec) { h.blockBonus = (h.blockBonus || 0) + 0.01 * T.shieldspec; h.blockRage = 0.2 * T.shieldspec; }
      if (T.anticipation) { const a = 0.001 * T.anticipation; h.blockBonus = (h.blockBonus || 0) + a; h.parryBase = (h.parryBase || 0) + a; h.dodgeBase = (h.dodgeBase || 0) + a; }
      if (T.impbloodrage && h.maxRage) h.rage = Math.min(h.maxRage, (Number(h.rage) || 0) + [2, 5][T.impbloodrage - 1]);
      if (T.toughness) h.armor = Math.min(0.75, h.armor * (1 + 0.02 * T.toughness));
      if (T.defiance) h.threatMult *= 1 + 0.03 * T.defiance;
    } });
  /* Шаг 4 (CLASS-01): три дерева жреца Classic 1.12 — ряды, ранги и требования сверены с warcraft.wiki.gg «Priest abilities (Classic)», раздел Talents.
     Закрыты узлы без механики в автобое: Несгибаемая воля (враги не оглушают и не пугают героев), Улучшенное сожжение маны (у врагов нет маны),
     Досягаемость Света и Тьмы — с 2026-12-04 открыты: лишний ход подхода врага к жрецу (владелец). Время каста Classic переведено в силу (адаптация). */
  const PRIEST_SHADOW_SKILLS = ['swp', 'mindblast', 'mindflay'];
  const PRIEST_DISC = makeTalentRules({ key: 'priest:disc',
    tree: [
      { id: 'unbreakable', tier: 1, max: 5, ru: 'Несгибаемая воля', en: 'Unbreakable Will', unavailable: true },
      { id: 'wandspec', tier: 1, max: 5, ru: 'Специализация на жезлах', en: 'Wand Specialization', text: 'Урон жезла +5/10/15/20/25%.', note: 'Урон жезла +5% за ранг (Classic).' },
      { id: 'silentresolve', tier: 2, max: 5, ru: 'Безмолвная решимость', en: 'Silent Resolve', text: 'Угроза от заклинаний −4/8/12/16/20%.', note: 'Угроза от заклинаний −4% за ранг (Classic).' },
      { id: 'impfort', tier: 2, max: 2, ru: 'Улучшенное слово силы: Стойкость', en: 'Improved Power Word: Fortitude', text: 'Слово силы: Стойкость даёт на 15/30% больше здоровья.', note: 'Слово силы: Стойкость даёт на 15/30% больше (Classic).' },
      { id: 'imppws', tier: 2, max: 3, ru: 'Улучшенное слово силы: Щит', en: 'Improved Power Word: Shield', text: 'Слово силы: Щит поглощает на 5/10/15% больше урона.', note: 'Щит поглощает на 5/10/15% больше (Classic).' },
      { id: 'martyrdom', tier: 2, max: 2, ru: 'Мученичество', en: 'Martyrdom', text: 'После получения критического удара с шансом 50/100% 2 хода заклинания не сбиваются.', note: 'После полученного критического удара с шансом 50/100% на 2 хода каст не сбивается (Classic: «Сосредоточенное заклинание» на 6 с).' },
      { id: 'innerfocus', tier: 3, max: 1, ru: 'Внутреннее сосредоточение', en: 'Inner Focus', active: 'innerfocus', text: 'Следующее заклинание бесплатно, шанс крита +25%. Хода не тратит.', note: 'Открывает умение «Внутреннее сосредоточение»: следующее заклинание бесплатно и с +25% к шансу крита; ход не тратит (Classic: перезарядка 3 мин).' },
      { id: 'meditation', tier: 3, max: 3, ru: 'Медитация', en: 'Meditation', text: '5/10/15% маны от духа восстанавливается и после хода, в котором жрец тратил ману.', note: 'Classic: 5/10/15% восстановления маны продолжается во время чтения заклинаний (правило пяти секунд; ход ≈ 6 с — решение 8 STAT-01).' },
      { id: 'impinnerfire', tier: 4, max: 3, ru: 'Улучшенный внутренний огонь', en: 'Improved Inner Fire', text: 'Внутренний огонь даёт на 10/20/30% больше брони.', note: 'Броня от Внутреннего огня +10/20/30% (Classic).' },
      { id: 'mentalagility', tier: 4, max: 5, ru: 'Ментальная ловкость', en: 'Mental Agility', text: 'Мгновенные заклинания стоят на 2/4/6/8/10% маны меньше.', note: 'Мгновенные заклинания стоят на 2% маны меньше за ранг (Classic).' },
      { id: 'impmanaburn', tier: 4, max: 2, ru: 'Улучшенное сожжение маны', en: 'Improved Mana Burn', unavailable: true },
      { id: 'mentalstrength', tier: 5, max: 5, ru: 'Ментальная стойкость', en: 'Mental Strength', text: 'Запас маны +2/4/6/8/10%.', note: 'Максимум маны +2% за ранг (Classic).' },
      { id: 'divinespirit', tier: 5, max: 1, ru: 'Божественный дух', en: 'Divine Spirit', active: 'divinespirit', req: 'meditation', text: 'Союзник до конца боя восстанавливает ману на 30% быстрее.', note: 'Открывает «Божественный дух»: союзник с маной до конца боя восстанавливает ману на 30% быстрее (Classic: +Дух на 30 мин; адаптация).' },
      { id: 'forceofwill', tier: 6, max: 5, ru: 'Сила воли', en: 'Force of Will', text: 'Урон заклинаний +1/2/3/4/5%, шанс крита атакующих заклинаний +1/2/3/4/5%.', note: 'Урон заклинаний +1% и шанс крита атакующих заклинаний +1% за ранг (Classic).' },
      { id: 'powerinf', tier: 7, max: 1, ru: 'Придание сил', en: 'Power Infusion', active: 'powerinf', req: 'mentalstrength', text: 'Союзник наносит и лечит на 20% больше 3 хода.', note: 'Открывает «Придание сил»: союзник наносит и лечит на 20% больше 3 хода (Classic: 15 с).' }
    ],
    line: ['wandspec', 'wandspec', 'wandspec', 'wandspec', 'wandspec', 'imppws', 'imppws', 'imppws', 'impfort', 'impfort',
      'innerfocus', 'meditation', 'meditation', 'meditation', 'silentresolve', 'mentalagility', 'mentalagility', 'mentalagility', 'mentalagility', 'mentalagility', 'divinespirit',
      'mentalstrength', 'mentalstrength', 'mentalstrength', 'mentalstrength', 'mentalstrength', 'forceofwill', 'forceofwill', 'forceofwill', 'forceofwill', 'powerinf', 'forceofwill',
      'impinnerfire', 'impinnerfire', 'impinnerfire', 'martyrdom', 'martyrdom', 'silentresolve', 'silentresolve', 'silentresolve', 'silentresolve'],
    apply: function (h, T) {
      if (T.wandspec) h.autoMul = (h.autoMul || 1) * (1 + 0.05 * T.wandspec);
      if (T.silentresolve) h.threatMult *= 1 - 0.04 * T.silentresolve;
      if (T.meditation) h.castRegen = (h.castRegen || 0) + 0.05 * T.meditation;
      if (T.mentalstrength && h.maxMana) { h.maxMana = Math.round(h.maxMana * (1 + 0.02 * T.mentalstrength)); h.mana = h.maxMana; }
    } });
  const PRIEST_HOLY = makeTalentRules({ key: 'priest:holy',
    tree: [
      { id: 'healfocus', tier: 1, max: 2, ru: 'Сосредоточенное исцеление', en: 'Healing Focus', text: 'С шансом 35/70% удар вблизи не сбивает лечение.', note: 'С шансом 35/70% удар вплотную не сбивает каст лечения (Classic).' },
      { id: 'imprenew', tier: 1, max: 3, ru: 'Улучшенное обновление', en: 'Improved Renew', text: 'Обновление лечит на 5/10/15% больше.', note: 'Обновление лечит на 5/10/15% больше (Classic).' },
      { id: 'holyspec', tier: 1, max: 5, ru: 'Специализация на светлой магии', en: 'Holy Specialization', text: 'Шанс крита заклинаний Света +1/2/3/4/5%.', note: 'Шанс крита заклинаний Света +1% за ранг (Classic).' },
      { id: 'spellwarding', tier: 2, max: 5, ru: 'Защита от заклинаний', en: 'Spell Warding', text: 'Получаемый урон от магии −2/4/6/8/10%.', note: 'Получаемый магический урон −2% за ранг (Classic).' },
      { id: 'divinefury', tier: 2, max: 5, ru: 'Божественная ярость', en: 'Divine Fury', text: 'Кара, Священный огонь и Исцеление сильнее на 2/4/6/8/10%.', note: 'Кара, Священный огонь и Исцеление сильнее на 2% за ранг. Classic: время чтения −0,1 с за ранг; в автобое времени чтения нет (адаптация).' },
      { id: 'holynova', tier: 3, max: 1, ru: 'Святая нова', en: 'Holy Nova', active: 'holynova', text: 'Лечит весь отряд на 40% силы лечения и бьёт всех врагов на 50% урона.', note: 'Открывает «Святую нову»: лечит весь отряд на 40% силы лечения и бьёт всех врагов на 50% урона.' },
      { id: 'blessedrec', tier: 3, max: 3, ru: 'Благословенное восстановление', en: 'Blessed Recovery', text: 'После получения критического удара восстанавливает 8/16/24% его урона за 2 хода.', note: 'После полученного критического удара восстанавливает 8/16/24% его урона за 2 хода (Classic: за 6 с).' },
      { id: 'inspiration', tier: 3, max: 3, ru: 'Вдохновение', en: 'Inspiration', text: 'Критическое лечение даёт цели +8/16/25% брони на 2 хода.', note: 'Критическое Быстрое исцеление, Исцеление или Молитва исцеления дают цели +8/16/25% к броне на 2 хода (Classic: 15 с).' },
      { id: 'holyreach', tier: 4, max: 2, ru: 'Досягаемость Света', en: 'Holy Reach', text: 'С шансом 10/20% враг тратит лишний ход, чтобы подойти к жрецу.', note: 'Classic: дальность заклинаний Света +10/20%. Владелец 2026-12-04: жрец стоит дальше — лишний ход подхода (модель дистанции шага 3б).' },
      { id: 'impheal', tier: 4, max: 3, ru: 'Улучшенное исцеление', en: 'Improved Healing', text: 'Малое исцеление и Исцеление стоят на 5/10/15% маны меньше.', note: 'Малое исцеление и Исцеление стоят на 5/10/15% маны меньше (Classic).' },
      { id: 'searinglight', tier: 4, max: 2, ru: 'Опаляющий свет', en: 'Searing Light', req: 'divinefury', text: 'Урон Кары и Священного огня +5/10%.', note: 'Урон Кары и Священного огня +5/10% (Classic).' },
      { id: 'impprayer', tier: 5, max: 2, ru: 'Улучшенная молитва исцеления', en: 'Improved Prayer of Healing', text: 'Молитва исцеления стоит на 10/20% маны меньше.', note: 'Молитва исцеления стоит на 10/20% маны меньше (Classic).' },
      { id: 'spiritredemption', tier: 5, max: 1, ru: 'Дух воздаяния', en: 'Spirit of Redemption', text: 'В момент смерти жрец бесплатно лечит двух самых раненых союзников на 120% силы лечения.', note: 'В момент смерти жрец бесплатно лечит двух самых раненых союзников на 120% силы лечения. Classic: после смерти 10 с бесплатно лечит в облике духа (адаптация).' },
      { id: 'spiritualguidance', tier: 5, max: 5, ru: 'Духовное наставление', en: 'Spiritual Guidance', text: 'Урон и лечение заклинаний +1/2/3/4/5%.', note: 'Урон и лечение заклинаний +1% за ранг. Classic: +5% Духа за ранг к силе заклинаний; Духа в игре нет (адаптация).' },
      { id: 'spiritualhealing', tier: 6, max: 5, ru: 'Духовное исцеление', en: 'Spiritual Healing', text: 'Лечение заклинаниями +2/4/6/8/10%.', note: 'Лечение заклинаниями +2% за ранг (Classic).' },
      { id: 'lightwell', tier: 7, max: 1, ru: 'Колодец Света', en: 'Lightwell', active: 'lightwell', req: 'spiritredemption', text: 'До трёх раненых союзников 3 хода лечатся по 35% силы лечения. Раз за бой.', note: 'Открывает «Колодец Света»: до трёх раненых союзников 3 хода лечатся по 35% силы лечения, раз за бой (Classic: союзники сами берут лечение у колодца).' }
    ],
    line: ['holyspec', 'holyspec', 'holyspec', 'holyspec', 'holyspec', 'divinefury', 'divinefury', 'divinefury', 'divinefury', 'divinefury',
      'holynova', 'inspiration', 'inspiration', 'inspiration', 'imprenew', 'impheal', 'impheal', 'impheal', 'imprenew', 'imprenew', 'spiritredemption',
      'spiritualguidance', 'spiritualguidance', 'spiritualguidance', 'spiritualguidance', 'spiritualguidance', 'spiritualhealing', 'spiritualhealing', 'spiritualhealing', 'spiritualhealing', 'lightwell', 'spiritualhealing',
      'impprayer', 'impprayer', 'blessedrec', 'blessedrec', 'blessedrec', 'healfocus', 'healfocus', 'spellwarding', 'spellwarding', 'spellwarding', 'spellwarding', 'spellwarding', 'searinglight', 'searinglight'],
    apply: function (h, T) {
      if (T.holyreach) h.reach = 0.10 * T.holyreach;
      if (T.spellwarding) h.spellWard = 0.02 * T.spellwarding;
      if (T.inspiration) h.inspireAmt = [0.08, 0.16, 0.25][T.inspiration - 1];
      if (T.spiritredemption) h.spiritRedemption = true;
    } });
  const PRIEST_SHADOW = makeTalentRules({ key: 'priest:shadow',
    tree: [
      { id: 'spirittap', tier: 1, max: 5, ru: 'Захват духа', en: 'Spirit Tap', text: 'Убив врага, с шансом 20/40/60/80/100% 3 хода восстанавливает ману вдвое быстрее.', note: 'Добив врага, с шансом 20% за ранг 3 хода восстанавливает ману вдвое быстрее (Classic: +100% Духа на 15 с).' },
      { id: 'blackout', tier: 1, max: 5, ru: 'Затмение', en: 'Blackout', text: 'Заклинания Тьмы с шансом 2/4/6/8/10% оглушают цель на 1 ход. Не действует на боссов.', note: 'Заклинания Тьмы с шансом 2% за ранг оглушают цель (не босса) на ход (Classic: на 3 с).' },
      { id: 'shadowaffinity', tier: 2, max: 3, ru: 'Родство с Тьмой', en: 'Shadow Affinity', text: 'Угроза от заклинаний Тьмы −8/16/25%.', note: 'Угроза от заклинаний Тьмы −8/16/25% (Classic).' },
      { id: 'impswp', tier: 2, max: 2, ru: 'Улучшенное слово Тьмы: Боль', en: 'Improved Shadow Word: Pain', text: 'Слово Тьмы: Боль действует на 1/2 хода дольше.', note: 'Слово Тьмы: Боль действует на 1/2 хода дольше (Classic: +3/6 с).' },
      { id: 'shadowfocus', tier: 2, max: 5, ru: 'Средоточие тьмы', en: 'Shadow Focus', text: 'Урон заклинаний Тьмы +1/2/3/4/5%.', note: 'Урон заклинаний Тьмы +1% за ранг. Classic: −2% к шансу цели сопротивиться; сопротивлений по школам в игре нет (адаптация).' },
      { id: 'imppscream', tier: 3, max: 2, ru: 'Улучшенный ментальный крик', en: 'Improved Psychic Scream', text: 'Перезарядка Ментального крика −1/2 хода.', note: 'Перезарядка Ментального крика −1/−2 хода (Classic: −2/−4 с).' },
      { id: 'impmindblast', tier: 3, max: 5, ru: 'Улучшенный взрыв разума', en: 'Improved Mind Blast', text: 'С шансом 15/30/45/60/75% перезарядка Взрыва разума на ход короче.', note: 'С шансом 15% за ранг перезарядка Взрыва разума на ход короче (Classic: −0,5 с за ранг из 8 с; адаптация).' },
      { id: 'mindflay', tier: 3, max: 1, ru: 'Пытка разума', en: 'Mind Flay', active: 'mindflay', text: 'Три удара Тьмой по 40% урона, цель замедлена на 2 хода.', note: 'Открывает «Пытку разума»: три удара Тьмой по 40% урона, цель замедлена на 2 хода.' },
      { id: 'impfade', tier: 4, max: 2, ru: 'Улучшенный уход в тень', en: 'Improved Fade', text: 'Перезарядка Ухода в тень −1/2 хода.', note: 'Перезарядка Ухода в тень −1/−2 хода (Classic: −3/−6 с).' },
      { id: 'shadowreach', tier: 4, max: 3, ru: 'Досягаемость Тьмы', en: 'Shadow Reach', text: 'С шансом 6/13/20% враг тратит лишний ход, чтобы подойти к жрецу.', note: 'Classic: дальность заклинаний Тьмы +6/13/20%. Владелец 2026-12-04: жрец стоит дальше — лишний ход подхода (модель дистанции шага 3б).' },
      { id: 'shadowweaving', tier: 4, max: 5, ru: 'Плетение теней', en: 'Shadow Weaving', text: 'Заклинания Тьмы с шансом 20/40/60/80/100% усиливают урон Тьмой по цели на 3% (до 5 раз, 5 ходов).', note: 'Заклинания Тьмы с шансом 20% за ранг вешают на цель уязвимость: урон Тьмой по ней +3% за слой, до 5 слоёв, 5 ходов (Classic: 15 с).' },
      { id: 'silence', tier: 5, max: 1, ru: 'Безмолвие', en: 'Silence', active: 'psilence', req: 'imppscream', text: 'Вражеский заклинатель 2 хода не может колдовать. Не действует на боссов.', note: 'Открывает «Безмолвие»: заклинатель врага (не босс) 2 хода не колдует (Classic: 5 с).' },
      { id: 'vampembrace', tier: 5, max: 1, ru: 'Объятия вампира', en: 'Vampiric Embrace', active: 'vampembrace', text: '4 хода отряд лечится на 10% урона, который наносит жрец.', note: 'Открывает «Объятия вампира»: 4 хода отряд лечится на 10% урона, который наносит жрец (Classic: 20% урона Тьмой, 1 мин; адаптация).' },
      { id: 'impve', tier: 5, max: 2, ru: 'Улучшенные объятия вампира', en: 'Improved Vampiric Embrace', req: 'vampembrace', text: 'Объятия вампира лечат на 25/50% больше.', note: 'Объятия вампира лечат на 25/50% больше (Classic: +5/10% к 20%).' },
      { id: 'darkness', tier: 6, max: 5, ru: 'Тьма', en: 'Darkness', text: 'Урон заклинаний Тьмы +2/4/6/8/10%.', note: 'Урон заклинаний Тьмы +2% за ранг (Classic).' },
      { id: 'shadowform', tier: 7, max: 1, ru: 'Облик Тьмы', en: 'Shadowform', req: 'vampembrace', text: 'Урон +15%, получаемый физический урон −15%. Заклинания Света недоступны. Действует весь бой.', note: 'Облик Тьмы на весь бой: +15% наносимого урона и −15% получаемого физического урона; заклинания Света недоступны (Classic; облик — состояние, без кнопки).' }
    ],
    line: ['spirittap', 'spirittap', 'spirittap', 'spirittap', 'spirittap', 'impswp', 'impswp', 'shadowfocus', 'shadowfocus', 'shadowfocus',
      'mindflay', 'shadowfocus', 'shadowfocus', 'impmindblast', 'impmindblast', 'shadowweaving', 'shadowweaving', 'shadowweaving', 'shadowweaving', 'shadowweaving', 'vampembrace',
      'impve', 'impve', 'impmindblast', 'impmindblast', 'impmindblast', 'darkness', 'darkness', 'darkness', 'darkness', 'shadowform', 'darkness',
      'blackout', 'blackout', 'blackout', 'blackout', 'blackout', 'shadowaffinity', 'shadowaffinity', 'shadowaffinity', 'imppscream', 'imppscream', 'silence', 'impfade', 'impfade'],
    apply: function (h, T) {
      if (T.shadowreach) h.reach = [0.06, 0.13, 0.20][T.shadowreach - 1];
      if (T.spirittap) h.spiritTap = 0.2 * T.spirittap;
      if (T.impve) h.vembPct = 0.10 * (1 + 0.25 * T.impve);
      if (T.shadowform) h.shadowform = true;
    } });
  /* Паладин 1.12 (владелец 2026-12-05): три дерева Classic — ряды, ранги и требования по warcraft.wiki.gg «Paladin abilities (Classic)»,
     раскладка — калькулятор талантов Wowhead classic. Эффекты — в 227-paladin-classic.js (paladinDmgMod, paladinAfterHit, paladinTurn) и apply ниже.
     Закрыты узлы без механики в автобое: Непоколебимая вера (враги пока не пугают героев — шаг 5), Стремление к справедливости (нет передвижения). */
  const PALADIN_HOLY = makeTalentRules({ key: 'paladin:holy',
    tree: [
      { id: 'divstrength', tier: 1, max: 5, ru: 'Божественная сила', en: 'Divine Strength', text: 'Атака +2/4/6/8/10%.', note: 'Classic: сила +2% за ранг; в автобое атака +2% за ранг.' },
      { id: 'divintellect', tier: 1, max: 5, ru: 'Божественный интеллект', en: 'Divine Intellect', text: 'Запас маны +2/4/6/8/10%.', note: 'Classic: интеллект +2% за ранг; в автобое запас маны +2% за ранг.' },
      { id: 'spiritualfocus', tier: 2, max: 5, ru: 'Духовное сосредоточение', en: 'Spiritual Focus', text: 'С шансом 14/28/42/56/70% удар вплотную не сбивает Свет небес и Вспышку Света.', note: 'Classic: 14% за ранг не терять время чтения Света небес и Вспышки Света от урона.' },
      { id: 'impsor', tier: 2, max: 5, ru: 'Улучшенная печать праведности', en: 'Improved Seal of Righteousness', text: 'Печать праведности и её Правосудие сильнее на 3/6/9/12/15%.', note: 'Урон Печати праведности и Правосудия праведности +3% за ранг (Classic).' },
      { id: 'healinglight', tier: 3, max: 3, ru: 'Исцеляющий свет', en: 'Healing Light', text: 'Свет небес и Вспышка Света лечат на 4/8/12% больше.', note: 'Лечение Света небес и Вспышки Света +4% за ранг (Classic).' },
      { id: 'pconsecrate', tier: 3, max: 1, ru: 'Освящение', en: 'Consecration', active: 'pconsecrate', text: '45% урона Светом всем врагам и ещё 2 хода по 20%.', note: 'Открывает «Освящение»: урон Светом всем врагам сразу и 2 хода по времени (Classic: 8 с).' },
      { id: 'implayhands', tier: 3, max: 2, ru: 'Улучшенное возложение рук', en: 'Improved Lay on Hands', text: 'Цель Возложения рук получает +5/10% брони на 4 хода.', note: 'Classic: броня от предметов цели +15/30% на 2 мин и перезарядка −10/20 мин; в автобое Возложение рук и так раз за бой (адаптация).' },
      { id: 'unyieldingfaith', tier: 3, max: 2, ru: 'Непоколебимая вера', en: 'Unyielding Faith', unavailable: true },
      { id: 'illumination', tier: 4, max: 5, ru: 'Просветление', en: 'Illumination', text: 'Критическое лечение Светом небес, Вспышкой Света или Шоком Света с шансом 20/40/60/80/100% возвращает его ману.', note: 'Classic: после критического лечения шанс 20% за ранг вернуть базовую цену заклинания.' },
      { id: 'impwisdom', tier: 4, max: 2, ru: 'Улучшенное благословение мудрости', en: 'Improved Blessing of Wisdom', text: 'Благословение мудрости сильнее на 10/20%.', note: 'Эффект Благословения мудрости +10% за ранг (Classic).' },
      { id: 'divinefavor', tier: 5, max: 1, ru: 'Божественное одобрение', en: 'Divine Favor', active: 'divinefavor', req: 'illumination', text: 'Следующее лечение гарантированно критует.', note: 'Открывает «Божественное одобрение»: следующая Вспышка Света, Свет небес или Шок Света критует (Classic); ход не тратит.' },
      { id: 'lastingjudgement', tier: 5, max: 3, ru: 'Долгое правосудие', en: 'Lasting Judgement', text: 'Правосудие Света и мудрости действует на 2/4/6 хода дольше.', note: 'Classic: +10 с за ранг к Правосудию Света и мудрости (10 с ≈ 2 хода, адаптация).' },
      { id: 'holypower', tier: 6, max: 5, ru: 'Сила Света', en: 'Holy Power', text: 'Шанс крита заклинаний Света +1/2/3/4/5%.', note: 'Шанс критического эффекта заклинаний Света +1% за ранг (Classic).' },
      { id: 'hshock', tier: 7, max: 1, ru: 'Шок Света', en: 'Holy Shock', active: 'hshock', req: 'divinefavor', text: 'Лечит союзника на 130% силы лечения или бьёт врага Светом на 140%.', note: 'Открывает «Шок Света»: мгновенное лечение или урон Светом (Classic), перезарядка 5 ходов (30 с).' }
    ],
    /* Линия спутника: Освящение на 20, Божественное одобрение на 30, Шок Света на 40 (как в Classic). */
    line: ['divintellect', 'divintellect', 'divintellect', 'divintellect', 'divintellect', 'spiritualfocus', 'spiritualfocus', 'spiritualfocus', 'spiritualfocus', 'spiritualfocus',
      'pconsecrate', 'healinglight', 'healinglight', 'healinglight', 'implayhands', 'illumination', 'illumination', 'illumination', 'illumination', 'illumination', 'divinefavor',
      'impwisdom', 'impwisdom', 'lastingjudgement', 'lastingjudgement', 'holypower', 'holypower', 'holypower', 'holypower', 'holypower', 'hshock',
      'implayhands', 'lastingjudgement', 'divstrength', 'divstrength', 'divstrength', 'divstrength', 'divstrength', 'impsor', 'impsor', 'impsor', 'impsor', 'impsor'],
    apply: function (h, T) {
      if (T.divstrength) h.atk *= 1 + 0.02 * T.divstrength;
      if (T.divintellect && h.maxMana) { h.maxMana = Math.round(h.maxMana * (1 + 0.02 * T.divintellect)); h.mana = h.maxMana; }
    } });
  const PALADIN_PROT = makeTalentRules({ key: 'paladin:prot',
    tree: [
      { id: 'impdevotion', tier: 1, max: 5, ru: 'Улучшенная аура благочестия', en: 'Improved Devotion Aura', text: 'Аура благочестия даёт на 5/10/15/20/25% больше брони.', note: 'Броня от Ауры благочестия +5% за ранг (Classic).' },
      { id: 'redoubt', tier: 1, max: 5, ru: 'Непоколебимость', en: 'Redoubt', text: 'После полученного критического удара шанс блока +6/12/18/24/30% на 2 хода или 5 блоков.', note: 'Classic: +6% за ранг к блоку на 10 с или 5 блоков после крита по паладину.' },
      { id: 'precision', tier: 2, max: 3, ru: 'Точность', en: 'Precision', text: 'Шанс промаха по врагам выше уровнем −1/2/3%.', note: 'Classic: меткость в ближнем бою +1% за ранг; в автобое промах бывает только по врагам выше уровнем.' },
      { id: 'guardiansfavor', tier: 2, max: 2, ru: 'Благосклонность защитника', en: "Guardian's Favor", text: 'Перезарядка Благословения защиты −3/6 ходов; на 2/2 Благословение свободы на ход дольше.', note: 'Classic: −60/120 с к перезарядке Благословения защиты и +3/6 с к Благословению свободы (адаптация).' },
      { id: 'toughness', tier: 2, max: 5, ru: 'Крепость', en: 'Toughness', text: 'Броня +2/4/6/8/10%.', note: 'Броня +2% за ранг (Classic: броня от предметов).' },
      { id: 'bkings', tier: 3, max: 1, ru: 'Благословение королей', en: 'Blessing of Kings', active: 'bkings', text: 'Союзнику: максимум ХП, урон и лечение +6% весь бой.', note: 'Открывает «Благословение королей»: в Classic все характеристики +10%; в автобое ХП, урон и лечение +6% (адаптация).' },
      { id: 'imprf', tier: 3, max: 3, ru: 'Улучшенное праведное неистовство', en: 'Improved Righteous Fury', text: 'Праведное неистовство даёт на 16/33/50% больше угрозы.', note: 'Угроза от Праведного неистовства +16/33/50% (Classic).' },
      { id: 'shieldspec', tier: 3, max: 3, ru: 'Специализация на щитах', en: 'Shield Specialization', req: 'redoubt', text: 'Блок щитом поглощает на 10/20/30% больше урона.', note: 'Поглощение щита +10% за ранг (Classic).' },
      { id: 'anticipation', tier: 3, max: 5, ru: 'Предчувствие', en: 'Anticipation', text: 'Уклонение, парирование и блок +0,1/0,2/0,3/0,4/0,5%.', note: 'Защита +2 за ранг (Classic); в автобое +0,1% к уклонению, парированию и блоку за ранг.' },
      { id: 'imphoj', tier: 4, max: 3, ru: 'Улучшенный молот правосудия', en: 'Improved Hammer of Justice', text: 'Перезарядка Молота правосудия −1/2/3 хода.', note: 'Classic: −5/10/15 с из 60 с (адаптация).' },
      { id: 'impconc', tier: 4, max: 3, ru: 'Улучшенная аура сосредоточенности', en: 'Improved Concentration Aura', text: 'Аура сосредоточенности бережёт касты ещё на 5/10/15%.', note: 'Classic: эффект ауры +5% за ранг и защита от немоты; немоты у врагов пока нет.' },
      { id: 'bsanct', tier: 5, max: 1, ru: 'Благословение неприкосновенности', en: 'Blessing of Sanctuary', active: 'bsanct', text: 'Союзнику: получаемый урон −4% весь бой; блок щитом бьёт врага Светом.', note: 'Открывает «Благословение неприкосновенности» (Classic: −10 урона с удара и урон Светом при блоке; адаптация).' },
      { id: 'reckoning', tier: 5, max: 5, ru: 'Расплата', en: 'Reckoning', text: 'После полученного критического удара с шансом 20/40/60/80/100% лишняя автоатака.', note: 'Classic: шанс 20% за ранг на лишнюю атаку после крита по паладину.' },
      { id: 'onehand', tier: 6, max: 5, ru: 'Специализация на одноручном оружии', en: 'One-Handed Weapon Specialization', text: 'Урон оружием +2/4/6/8/10%.', note: 'Урон одноручным оружием +2% за ранг (Classic).' },
      { id: 'holyshield', tier: 7, max: 1, ru: 'Святой щит', en: 'Holy Shield', active: 'holyshield', req: 'bsanct', text: 'Шанс блока +30% на 2 хода (до 4 блоков); каждый блок бьёт врага Светом.', note: 'Открывает «Святой щит» (Classic: +30% к блоку на 10 с, 4 заряда, урон Светом при блоке).' }
    ],
    /* Линия спутника: Благословение королей на 20, неприкосновенности на 30, Святой щит на 40. */
    line: ['redoubt', 'redoubt', 'redoubt', 'redoubt', 'redoubt', 'toughness', 'toughness', 'toughness', 'toughness', 'toughness',
      'bkings', 'shieldspec', 'shieldspec', 'shieldspec', 'imprf', 'imphoj', 'imphoj', 'imphoj', 'precision', 'precision', 'bsanct',
      'reckoning', 'reckoning', 'reckoning', 'reckoning', 'onehand', 'onehand', 'onehand', 'onehand', 'onehand', 'holyshield',
      'reckoning', 'imprf', 'imprf', 'precision', 'impdevotion', 'impdevotion', 'impdevotion', 'impdevotion', 'impdevotion', 'guardiansfavor', 'guardiansfavor',
      'anticipation', 'anticipation', 'anticipation', 'anticipation', 'anticipation', 'impconc', 'impconc', 'impconc'],
    apply: function (h, T) {
      if (T.toughness) h.armor = Math.min(0.75, h.armor * (1 + 0.02 * T.toughness));
      if (T.precision) h.hitBonus = 0.01 * T.precision;
      if (T.shieldspec) h.blockMul = 1 + 0.10 * T.shieldspec;
      if (T.anticipation) { const a = 0.001 * T.anticipation; h.blockBonus = (h.blockBonus || 0) + a; h.parryBase = (h.parryBase || 0) + a; h.dodgeBase = (h.dodgeBase || 0) + a; }
    } });
  const PALADIN_RET = makeTalentRules({ key: 'paladin:ret',
    tree: [
      { id: 'impmight', tier: 1, max: 5, ru: 'Улучшенное благословение могущества', en: 'Improved Blessing of Might', text: 'Благословение могущества сильнее на 4/8/12/16/20%.', note: 'Сила атаки от Благословения могущества +4% за ранг (Classic).' },
      { id: 'benediction', tier: 1, max: 5, ru: 'Благодать', en: 'Benediction', text: 'Печати и Правосудие стоят на 3/6/9/12/15% маны меньше.', note: 'Цена печатей и Правосудия −3% за ранг (Classic).' },
      { id: 'impjudgement', tier: 2, max: 2, ru: 'Улучшенное правосудие', en: 'Improved Judgement', text: 'Перезарядка Правосудия короче: с шансом 50% (1/2) или всегда (2/2) на ход.', note: 'Classic: −1/2 с из 10 с; в автобое −1 ход с шансом 50%/100% (адаптация).' },
      { id: 'impsotc', tier: 2, max: 3, ru: 'Улучшенная печать воина Света', en: 'Improved Seal of the Crusader', text: 'Печать воина Света и её Правосудие сильнее на 5/10/15%.', note: 'Эффект Печати и Правосудия воина Света +5% за ранг (Classic).' },
      { id: 'deflection', tier: 2, max: 5, ru: 'Отражение', en: 'Deflection', text: 'Шанс парировать +1/2/3/4/5%.', note: 'Шанс парирования +1% за ранг (Classic).' },
      { id: 'vindication', tier: 3, max: 3, ru: 'Возмездие', en: 'Vindication', text: 'Удар оружием с шансом 20% ослабляет урон врага на 3/6/9% на 2 хода.', note: 'Classic: удары с шансом снижают силу и ловкость цели на 5/10/15% на 10 с (адаптация).' },
      { id: 'conviction', tier: 3, max: 5, ru: 'Убеждённость', en: 'Conviction', text: 'Шанс критического удара +1/2/3/4/5%.', note: 'Шанс крита в ближнем бою +1% за ранг (Classic).' },
      { id: 'sealcommand', tier: 3, max: 1, ru: 'Печать повиновения', en: 'Seal of Command', active: 'seal', text: 'Печать: удары с шансом 30% добавляют 140% урона Светом; Правосудие — 90% урона Светом, по оглушённой вдвое.', note: 'Открывает «Печать повиновения» (Classic: 7 срабатываний в минуту, 70% урона оружием; адаптация на ход автобоя).' },
      { id: 'pursuit', tier: 3, max: 2, ru: 'Стремление к справедливости', en: 'Pursuit of Justice', unavailable: true },
      { id: 'eyeforaneye', tier: 4, max: 2, ru: 'Око за око', en: 'Eye for an Eye', text: 'Критическое заклинание по паладину возвращает заклинателю 15/30% урона.', note: 'Classic: 15/30% урона от крита заклинанием, не больше половины здоровья паладина.' },
      { id: 'impretaura', tier: 4, max: 2, ru: 'Улучшенная аура воздаяния', en: 'Improved Retribution Aura', text: 'Аура воздаяния бьёт на 25/50% сильнее.', note: 'Урон Ауры воздаяния +25% за ранг (Classic).' },
      { id: 'twohand', tier: 5, max: 3, ru: 'Специализация на двуручном оружии', en: 'Two-Handed Weapon Specialization', text: 'Урон оружием +2/4/6%.', note: 'Урон двуручным оружием +2% за ранг (Classic).' },
      { id: 'sanctaura', tier: 5, max: 1, ru: 'Аура святости', en: 'Sanctity Aura', text: 'Аура Воздаяния становится Аурой святости: урон Светом всего отряда +10%.', note: 'Classic: аура +10% урона Светом группы; в автобое — аура спека Воздаяние вместо Ауры воздаяния.' },
      { id: 'vengeance', tier: 6, max: 5, ru: 'Отмщение', en: 'Vengeance', req: 'conviction', text: 'После критического удара физический урон и урон Светом +3/6/9/12/15% на 2 хода.', note: 'Classic: +3% за ранг на 8 с после крита (адаптация: 2 хода).' },
      { id: 'repentance', tier: 7, max: 1, ru: 'Покаяние', en: 'Repentance', active: 'repentance', text: 'Гуманоид (не босс) 2 хода не действует; урон будит его.', note: 'Открывает «Покаяние» (Classic: только гуманоиды, до 6 с, урон снимает эффект).' }
    ],
    /* Линия спутника: Печать повиновения на 25, Аура святости на 30, Покаяние на 40. */
    line: ['benediction', 'benediction', 'benediction', 'benediction', 'benediction', 'impjudgement', 'impjudgement', 'impsotc', 'impsotc', 'impsotc',
      'conviction', 'conviction', 'conviction', 'conviction', 'conviction', 'sealcommand', 'impretaura', 'impretaura', 'vindication', 'vindication', 'sanctaura',
      'twohand', 'twohand', 'twohand', 'vindication', 'vengeance', 'vengeance', 'vengeance', 'vengeance', 'vengeance', 'repentance',
      'impmight', 'impmight', 'impmight', 'impmight', 'impmight', 'deflection', 'deflection', 'deflection', 'deflection', 'deflection', 'eyeforaneye', 'eyeforaneye'],
    apply: function (h, T) {
      if (T.deflection) h.parryBase = (h.parryBase || 0) + 0.01 * T.deflection;
      if (T.conviction) h.crit += 0.01 * T.conviction;
    } });
  /* Урон жреца от талантов (заклинания, в т.ч. периодический урон): Сила воли, Опаляющий свет, Божественная ярость, Духовное наставление,
     Средоточие тьмы, Тьма, Плетение теней (слои на цели). */
  function priestTalentDmgMul(src, opt, tgt) {
    const T = src.wt, s = opt.skill; if (!s || opt.auto || opt.refl) return 1;
    let m = 1 + 0.01 * (T.forceofwill || 0) + 0.01 * (T.spiritualguidance || 0);
    if (s === 'smiteh' || s === 'holyfire') m *= (1 + 0.05 * (T.searinglight || 0)) * (1 + 0.02 * (T.divinefury || 0));
    if (PRIEST_SHADOW_SKILLS.indexOf(s) !== -1) {
      m *= (1 + 0.01 * (T.shadowfocus || 0)) * (1 + 0.02 * (T.darkness || 0));
      const w = tgt && tgt.effects && tgt.effects.find(function (f) { return f.kind === 'shweave'; }); if (w) m *= 1 + w.amt * w.stacks;
    }
    return m;
  }
  const SPEC_TALENTS = Object.freeze({ 'warrior:fury': WARRIOR_FURY, 'warrior:prot': WARRIOR_PROT, 'priest:disc': PRIEST_DISC, 'priest:holy': PRIEST_HOLY, 'priest:shadow': PRIEST_SHADOW, 'paladin:holy': PALADIN_HOLY, 'paladin:prot': PALADIN_PROT, 'paladin:ret': PALADIN_RET });
  function specTalentRank(h, id) { return h && h.wt ? (h.wt[id] || 0) : 0; }
  function specTalentSetup(st, h, p) {
    if (!h || !p || h.neutralTraining || h.dummy || p.proto) return;
    const R = SPEC_TALENTS[h.cls + ':' + h.spec]; if (!R) return;
    let a = p.main === true ? (p.talents || {}) : R.line(h.level);
    const v = R.validate(a, h.level);
    if (!v.ok) { st.talentErrors = (st.talentErrors || []).concat(v.errors); a = {}; }
    const T = {}; R.TREE.forEach(function (n) { const r = R.rank(a, n.id); if (r) T[n.id] = r; });
    h.wt = T; h.talentKey = R.key;
    R.actives(a).forEach(function (id) { if (h.skills.indexOf(id) === -1) h.skills.push(id); });
    if (!h.pids) h.pids = [];
    R.apply(h, T);
  }
  function talentRageNeed(h, skill) {
    const base = RAGE_COST[skill];
    if (skill === 'execute' && specTalentRank(h, 'impexecute')) return Math.max(0, base - [2, 5][specTalentRank(h, 'impexecute') - 1]);
    if (skill === 'sunder' && specTalentRank(h, 'impsunder')) return Math.max(0, base - specTalentRank(h, 'impsunder')); /* Classic: −1/2/3 ярости */
    return base;
  }
  function talentDmgMul(src, opt, tgt) {
    if (src.cls === 'priest') return priestTalentDmgMul(src, opt, tgt);
    if (src.cls === 'paladin') return 1; /* таланты паладина — в paladinDmgMod (227) */
    let m = 1;
    if (opt.dot || opt.refl) return m;
    const T = src.wt;
    if (T.onehand && (opt.auto || opt.weapon) && (opt.type || src.type || 'phys') === 'phys') m *= 1 + 0.02 * T.onehand;
    if (T.impcleave && opt.skill === 'cleave') m *= 1 + 0.10 * T.impcleave;
    if (T.impslam && opt.skill === 'slam') m *= 1 + 0.04 * T.impslam;
    const en = src.effects && src.effects.find(function (f) { return f.kind === 'wtenrage'; });
    if (en && (opt.auto || opt.weapon)) m *= 1 + en.amt;
    return m;
  }
  function talentCritTaken(st, h, dealt) {
    const T = h.wt;
    if (T.blessedrec && dealt > 0) addEffect(h, { kind: 'hot', amt: Math.max(1, Math.round(dealt * 0.08 * T.blessedrec / 2)), turns: 2, src: h.id, name: 'Благословенное восстановление', icon: '✨' });
    if (T.martyrdom && st.rnd() < 0.5 * T.martyrdom) addEffect(h, { kind: 'focused', turns: 2, src: h.id, name: 'Сосредоточенное заклинание', icon: '🧘' });
    if (T.enrage) addEffect(h, { kind: 'wtenrage', amt: 0.05 * T.enrage, turns: 3, src: h.id, name: 'Исступление', icon: '😤' });
    if (T.bloodcraze) addEffect(h, { kind: 'hot', amt: Math.max(1, Math.round(h.maxHp * 0.01 * T.bloodcraze / 3)), turns: 3, src: h.id, name: 'Кровавое бешенство', icon: '🩸' });
  }
