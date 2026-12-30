  /* TALENT-03 + TALENT-01 (владелец, 27 ноября): таланты WoW Classic 1.12 по веткам, воин первым.
     Шаг 3б (владелец 2026-12-03, «всё как в классике»): первое очко на 10, дальше 1 за уровень (51 к 60); следующий ряд — после 5 очков в дереве
     (ряд 7 — 30 очков, 40 уровень). Раньше (решение B) ряды были сжаты до 3 очков и таланты открывались на 15. У каждого спека своя раскладка (сохранение героя), действует только дерево текущего спека.
     Умения, которые в Classic давали таланты, открываются только талантом; спутники берут их автоматически по своей линии.
     Эффекты — по Classic; узел закрыт, только пока его умения нет в игре: причина — в note, её видит игрок (список — scripts/test_talent_coverage.cjs). 2026-12-04: крики, Раскол брони, Разоружение и Удар щитом открыты (WARRIOR_TALENT_FX в 220).
     Числа с пометкой «адаптация» переводят секунды Classic в ходы автобоя — это предложение, баланс проверяется симуляторами. */
  const TALENTS_CORE = __AZEROT_CORE_TALENTS__(SKILLS, LEVEL_MAX, XPC); /* src/core/talents.js */
  const TALENT_CFG = TALENTS_CORE.TALENT_CFG, talentPoints = TALENTS_CORE.talentPoints, talentTierLevel = TALENTS_CORE.talentTierLevel,
    talentValidate = TALENTS_CORE.talentValidate, makeTalentRules = TALENTS_CORE.makeTalentRules;
  /* Новые умения из талантов и набора тренера (Classic). */
  const SHIELD_BLOCK = Object.freeze({ chance: 0.75, charges: 1, impCharges: 1, impSecs: [0, 0.5, 1, 2] });
  const pctTxt = function (a) { return a.map(function (x) { return Math.round(x * 1000) / 10; }).join('/') + '%'; };
  const WARRIOR_FURY = makeTalentRules({ key: 'warrior:fury',
    tree: [
      { id: 'boomingvoice', tier: 1, max: 5, ru: 'Зычный голос', en: 'Booming Voice', text: 'Боевой и Деморализующий крик действуют на 10/20/30/40/50% дольше.', note: 'Длительность Боевого (2 мин) и Деморализующего крика (30 с) +10% за ранг (Classic, 12321…12838).' },
      { id: 'cruelty', tier: 1, max: 5, ru: 'Жестокость', en: 'Cruelty', text: 'Шанс критического удара +1/2/3/4/5%.', note: 'Шанс критического удара +1% за ранг (Classic).' },
      { id: 'impdemo', tier: 2, max: 5, ru: 'Улучшенный деморализующий крик', en: 'Improved Demoralizing Shout', text: 'Деморализующий крик снижает силу атаки врагов на 8/16/24/32/40% больше.', note: 'Снижение силы атаки ближнего боя от Деморализующего крика +8% за ранг (Classic). Урон существа падает на min(снижение, его сила атаки) / 14 за секунду атаки.' },
      { id: 'unbridled', tier: 2, max: 5, ru: 'Необузданный гнев', en: 'Unbridled Wrath', text: 'Автоатака с шансом ' + pctTxt([0.08, 0.16, 0.24, 0.32, 0.40]) + ' даёт 1 ярость.', note: 'Удар автоатаки с шансом ' + pctTxt([0.08, 0.16, 0.24, 0.32, 0.40]) + ' даёт ещё 1 ярость (Classic).' },
      { id: 'impcleave', tier: 3, max: 3, ru: 'Улучшенный рассекающий удар', en: 'Improved Cleave', text: 'Бонус урона Рассекающего удара +40/80/120%.', note: 'Classic 12329/12950/20496: растёт только бонус умения (+5…+50 по рангу), не урон оружия.' },
      { id: 'piercinghowl', tier: 3, max: 1, ru: 'Пронзительный вой', en: 'Piercing Howl', active: 'piercinghowl', text: 'Все враги рядом замедлены на 50% на 6 с (передвижение).', note: 'Открывает «Пронзительный вой» (Classic 12323: передвижение −50% на 6 с). Враг, бегущий к дальнему бойцу, подходит дольше; атаки вой не замедляет.' },
      { id: 'bloodcraze', tier: 3, max: 3, ru: 'Кровавое бешенство', en: 'Blood Craze', text: 'После получения критического удара восстанавливает 1/2/3% здоровья за 6 с.', note: 'После полученного критического удара восстанавливает 1/2/3% максимума ХП за 6 с (Classic).' },
      { id: 'impbattleshout', tier: 3, max: 5, ru: 'Улучшенный боевой крик', en: 'Improved Battle Shout', text: 'Боевой крик даёт отряду на 5/10/15/20/25% больше силы атаки.', note: 'Сила атаки от Боевого крика +5% за ранг (Classic). Крик звучит в начале боя; на отряде — сильнейший.' },
      { id: 'dualwield', tier: 4, max: 5, ru: 'Специализация на бое двумя оружиями', en: 'Dual Wield Specialization', text: 'Урон оружия в левой руке +5/10/15/20/25%.', note: 'Урон второй руки +5% за ранг (Classic).' },
      { id: 'impexecute', tier: 4, max: 2, ru: 'Улучшенная казнь', en: 'Improved Execute', text: 'Казнь стоит на 2/5 ярости меньше.', note: 'Казнь требует на 2/5 ярости меньше (Classic).' },
      { id: 'enrage', tier: 4, max: 5, ru: 'Исступление', en: 'Enrage', text: 'После получения критического удара урон в ближнем бою +5/10/15/20/25% на 12 с или 12 ударов.', note: 'Classic 12317….' },
      { id: 'impslam', tier: 5, max: 5, ru: 'Улучшенный мощный удар', en: 'Improved Slam', text: 'Мощный удар читается на 0,1/0,2/0,3/0,4/0,5 с быстрее.', note: 'Classic 12862…: на это же время меньше задержка белого удара.' },
      { id: 'deathwish', tier: 5, max: 1, ru: 'Жажда смерти', en: 'Death Wish', active: 'deathwish', text: 'Урон +20% на 30 с, страх не действует; броня и сопротивления −20%.', note: 'Открывает умение «Жажда смерти» (Classic 12328): +20% урона, −20% брони и сопротивлений на 30 с.' },
      { id: 'impintercept', tier: 5, max: 2, ru: 'Улучшенный перехват', en: 'Improved Intercept', text: 'Перезарядка Перехвата −5/10 с.', note: 'Classic: −5/−10 с из 30 с, на часах боя.' },
      { id: 'impberserker', tier: 6, max: 2, ru: 'Улучшенная ярость берсерка', en: 'Improved Berserker Rage', text: 'Ярость берсерка сразу даёт 5/10 ярости.', note: 'Ярость берсерка сразу даёт +5/+10 ярости (Classic; само умение — с 32 ур.).' },
      { id: 'flurry', tier: 6, max: 5, ru: 'Шквал', en: 'Flurry', req: 'enrage', text: 'После критического удара 3 следующих белых удара на 10/15/20/25/30% быстрее.', note: 'После критического удара 3 следующих белых удара на 10/15/20/25/30% быстрее, 15 с (Classic).' },
      { id: 'bloodthirst', tier: 7, max: 1, ru: 'Кровожадность', en: 'Bloodthirst', active: 'bloodthirst', req: 'deathwish', text: 'Удар на 45% силы атаки; следующие 5 ударов восстанавливают по 10 здоровья.', note: 'Открывает умение «Кровожадность» (Classic 23881): урон 45% силы атаки, следующие 5 удачных ударов ближнего боя за 8 с лечат по 10 здоровья (ранги 10/13/17/20).' }
    ],
    /* Шаг 3б: линия спутника под 5 очков на ряд — Жажда смерти на 30, Кровожадность на 40 (как в Classic). */
    line: ['cruelty', 'cruelty', 'cruelty', 'cruelty', 'cruelty', 'unbridled', 'unbridled', 'unbridled', 'unbridled', 'unbridled',
      'piercinghowl', 'bloodcraze', 'bloodcraze', 'bloodcraze', 'impcleave', 'enrage', 'enrage', 'enrage', 'enrage', 'enrage', 'deathwish',
      'impslam', 'impslam', 'impslam', 'impslam', 'flurry', 'flurry', 'flurry', 'flurry', 'flurry', 'bloodthirst',
      'dualwield', 'dualwield', 'dualwield', 'dualwield', 'dualwield', 'impexecute', 'impexecute', 'impslam', 'impcleave', 'impcleave', 'impberserker', 'impberserker'],
    apply: function (h, T) {
      h.crit += 0.01 * (T.cruelty || 0);
      if (T.unbridled) h.wtRageChance = 0.08 * T.unbridled;
      if (T.flurry) { h.flurryAmt = [0.10, 0.15, 0.20, 0.25, 0.30][T.flurry - 1]; if (h.pids.indexOf('flurry') === -1) h.pids.push('flurry'); }
    } });
  /* Крепость воина и паладина (12299…, 20143…): броня от предметов +2% за ранг. */
  function toughnessArmor(h, T) { return Math.round((h.classic && h.classic.itemArmor || 0) * 0.02 * T.toughness); }
  const WARRIOR_PROT = makeTalentRules({ key: 'warrior:prot',
    tree: [
      { id: 'shieldspec', tier: 1, max: 5, ru: 'Специализация на щитах', en: 'Shield Specialization', text: 'Шанс блока щитом +1/2/3/4/5%. Блок с шансом 20/40/60/80/100% даёт 1 ярость.', note: 'Шанс блока щитом +1% за ранг; при блоке с шансом 20% за ранг +1 ярость (Classic).' },
      { id: 'anticipation', tier: 1, max: 5, ru: 'Предчувствие', en: 'Anticipation', text: 'Защита +2/4/6/8/10.', note: 'Каждая единица — 0,04% к уклонению, парированию, блоку и промаху врага и столько же от шанса его крита.' },
      { id: 'impbloodrage', tier: 2, max: 2, ru: 'Улучшенная кровавая ярость', en: 'Improved Bloodrage', text: 'Кровавая ярость сразу даёт на 2/5 ярости больше.', note: 'Кровавая ярость сразу даёт +2/+5 ярости (Classic 12301/12818).' },
      { id: 'toughness', tier: 2, max: 5, ru: 'Крепость', en: 'Toughness', text: 'Броня от предметов +2/4/6/8/10%.', note: 'Броня от предметов +2% за ранг (Classic).' },
      { id: 'ironwill', tier: 2, max: 5, ru: 'Железная воля', en: 'Iron Will', text: 'Сопротивление оглушению и подчинению +3/6/9/12/15%.', note: 'Classic 12300…: шанс, что оглушение или подчинение врага не подействует.' },
      { id: 'laststand', tier: 3, max: 1, ru: 'Ни шагу назад', en: 'Last Stand', active: 'laststand', req: 'impbloodrage', text: 'Здоровье и его максимум +30% на 20 с. Раз за бой, в подземелье — раз за заход.', note: 'Открывает «Ни шагу назад» (Classic 12975): здоровье и максимум +30% на 20 с, потом столько же теряется (не ниже 1). Перезарядка 10 мин — раз за бой, в подземелье — раз за заход (отдых обновляет).' },
      { id: 'impshieldblock', tier: 3, max: 3, ru: 'Улучшенный блок щитом', en: 'Improved Shield Block', req: 'shieldspec', text: 'Блок щитом блокирует ещё 1 удар и действует на 0,5/1/2 с дольше.', note: 'Блок щитом: ещё 1 удар и +0,5/1/2 с к 5 с (Classic 12945/12307/12944).' },
      { id: 'imprevenge', tier: 3, max: 3, ru: 'Улучшенный реванш', en: 'Improved Revenge', text: 'Реванш с шансом 15/30/45% оглушает цель на 3 с. Не действует на боссов.', note: 'Реванш с шансом 15% за ранг оглушает цель (не босса) на 3 с (Classic 12798): секунды отнимаются от её времени; оглушения подряд убывают.' },
      { id: 'defiance', tier: 3, max: 5, ru: 'Непокорность', en: 'Defiance', text: 'Угроза +3/6/9/12/15%.', note: 'Угроза +3% за ранг (Classic: в оборонительной стойке; стоек в игре нет).' },
      { id: 'impsunder', tier: 4, max: 3, ru: 'Улучшенный раскол брони', en: 'Improved Sunder Armor', text: 'Раскол брони стоит на 1/2/3 ярости меньше.', note: 'Раскол брони требует на 1/2/3 ярости меньше (Classic).' },
      { id: 'impdisarm', tier: 4, max: 3, ru: 'Улучшенное разоружение', en: 'Improved Disarm', text: 'Разоружение действует на 1/2/3 с дольше.', note: 'Classic 12313…: +1/2/3 с к 10 с Разоружения. Враг с оружием, пока разоружён, бьёт на 60% слабее (VMaNGOS).' },
      { id: 'imptaunt', tier: 4, max: 2, ru: 'Улучшенная провокация', en: 'Improved Taunt', text: 'Перезарядка Провокации −1/2 с.', note: 'Classic: −1/−2 с из 10 с, на часах боя.' },
      { id: 'impwall', tier: 5, max: 2, ru: 'Улучшенная глухая оборона', en: 'Improved Shield Wall', text: 'Глухая оборона действует на 3/5 с дольше.', note: 'Глухая оборона (−75% получаемого урона, 10 с) действует на 3/5 с дольше (Classic 12312/12803).' },
      { id: 'concussion', tier: 5, max: 1, ru: 'Оглушающий удар', en: 'Concussion Blow', active: 'concussion', text: 'Оглушает цель на 5 с. Не действует на боссов.', note: 'Открывает умение «Оглушающий удар» (Classic 12809): оглушение на 5 с — секунды отнимаются от времени врага (не босса); оглушения подряд убывают.' },
      { id: 'impshieldbash', tier: 5, max: 2, ru: 'Улучшенный удар щитом', en: 'Improved Shield Bash', text: 'Удар щитом с шансом 50/100% накладывает немоту на 3 с после запрета школы.', note: 'Classic 12311: 50/100% шанс немоты на 3 с. В Classic она идёт вместе с запретом школы на 6 с; у врагов игры одна школа, поэтому немота начинается после запрета.' },
      { id: 'onehand', tier: 6, max: 5, ru: 'Специализация на одноручном оружии', en: 'One-Handed Weapon Specialization', text: 'Урон оружием +2/4/6/8/10%.', note: 'Физический урон оружием +2% за ранг (Classic: с одноручным оружием).' },
      { id: 'shieldslam', tier: 7, max: 1, ru: 'Мощный удар щитом', en: 'Shield Slam', active: 'shieldslam', req: 'concussion', text: 'Удар щитом: урон ранга + значение блока щита, очень много угрозы; с шансом 50% снимает с врага магический эффект.', note: 'Открывает умение «Мощный удар щитом» (Classic 23922): 225–235 урона и значение блока щита, очень много угрозы. Нужен щит.' }
    ],
    /* Шаг 3б: линия спутника под 5 очков на ряд — Оглушающий удар на 30, Мощный удар щитом на 40 (как в Classic). */
    line: ['shieldspec', 'shieldspec', 'shieldspec', 'shieldspec', 'shieldspec', 'impbloodrage', 'impbloodrage', 'toughness', 'toughness', 'toughness',
      'laststand', 'defiance', 'defiance', 'defiance', 'defiance', 'imptaunt', 'imptaunt', 'defiance', 'impshieldblock', 'impshieldblock', 'concussion',
      'impwall', 'impwall', 'impshieldblock', 'toughness', 'onehand', 'onehand', 'onehand', 'onehand', 'onehand', 'shieldslam',
      'toughness', 'imprevenge', 'imprevenge', 'imprevenge', 'anticipation', 'anticipation', 'anticipation', 'anticipation', 'anticipation'],
    apply: function (h, T) {
      if (T.shieldspec) { h.blockBonus = (h.blockBonus || 0) + 0.01 * T.shieldspec; h.blockRage = 0.2 * T.shieldspec; }
      if (T.anticipation) talentDefense(h, 2 * T.anticipation);
      if (T.toughness) h.armorValue = (h.armorValue || 0) + toughnessArmor(h, T);
      if (T.defiance) h.threatMult *= 1 + 0.03 * T.defiance;
      if (T.ironwill) h.shrug = { stun: 0.03 * T.ironwill, charm: 0.03 * T.ironwill };
    } });
  /* Шаг 4 (CLASS-01): три дерева жреца Classic 1.12 — ряды, ранги и требования сверены с warcraft.wiki.gg «Priest abilities (Classic)», раздел Talents.
     Досягаемость Света и Тьмы — с 2026-12-04 открыты: лишнее время подхода врага к жрецу (владелец). */
  const PRIEST_SHADOW_SKILLS = ['swp', 'mindblast', 'mindflay'];
  const PRIEST_DISC = makeTalentRules({ key: 'priest:disc',
    tree: [
      { id: 'unbreakable', tier: 1, max: 5, ru: 'Несгибаемая воля', en: 'Unbreakable Will', text: 'Сопротивление оглушению, страху и немоте +3/6/9/12/15%.', note: 'Classic 14522…: шанс, что эффект врага не подействует.' },
      { id: 'wandspec', tier: 1, max: 5, ru: 'Специализация на жезлах', en: 'Wand Specialization', text: 'Урон жезла +5/10/15/20/25%.', note: 'Урон жезла +5% за ранг (Classic).' },
      { id: 'silentresolve', tier: 2, max: 5, ru: 'Безмолвная решимость', en: 'Silent Resolve', text: 'Угроза от заклинаний −4/8/12/16/20%.', note: 'Угроза от заклинаний −4% за ранг (Classic).' },
      { id: 'impfort', tier: 2, max: 2, ru: 'Улучшенное слово силы: Стойкость', en: 'Improved Power Word: Fortitude', text: 'Слово силы: Стойкость даёт на 15/30% больше здоровья.', note: 'Слово силы: Стойкость даёт на 15/30% больше (Classic).' },
      { id: 'imppws', tier: 2, max: 3, ru: 'Улучшенное слово силы: Щит', en: 'Improved Power Word: Shield', text: 'Слово силы: Щит поглощает на 5/10/15% больше урона.', note: 'Щит поглощает на 5/10/15% больше (Classic).' },
      { id: 'martyrdom', tier: 2, max: 2, ru: 'Мученичество', en: 'Martyrdom', text: 'После получения критического удара с шансом 50/100% 6 с заклинания не сбиваются.', note: 'После полученного критического удара с шансом 50/100% каст 6 с не сбивается (Classic: «Сосредоточенное заклинание»).' },
      { id: 'innerfocus', tier: 3, max: 1, ru: 'Внутреннее сосредоточение', en: 'Inner Focus', active: 'innerfocus', text: 'Следующее заклинание бесплатно, шанс крита +25%. Времени не тратит.', note: 'Открывает умение «Внутреннее сосредоточение»: следующее заклинание бесплатно и с +25% к шансу крита; времени не тратит (Classic: перезарядка 3 мин).' },
      { id: 'meditation', tier: 3, max: 3, ru: 'Медитация', en: 'Meditation', text: '5/10/15% маны от духа восстанавливается и в первые 5 с после траты маны.', note: 'Classic: 5/10/15% восстановления маны продолжается во время чтения заклинаний (правило пяти секунд — решение 8 STAT-01).' },
      { id: 'impinnerfire', tier: 4, max: 3, ru: 'Улучшенный внутренний огонь', en: 'Improved Inner Fire', text: 'Внутренний огонь даёт на 10/20/30% больше брони.', note: 'Броня от Внутреннего огня +10/20/30% (Classic).' },
      { id: 'mentalagility', tier: 4, max: 5, ru: 'Ментальная ловкость', en: 'Mental Agility', text: 'Мгновенные заклинания стоят на 2/4/6/8/10% маны меньше.', note: 'Мгновенные заклинания стоят на 2% маны меньше за ранг (Classic).' },
      { id: 'impmanaburn', tier: 4, max: 2, ru: 'Улучшенное сожжение маны', en: 'Improved Mana Burn', text: 'Урон заклинаниями с шансом 5/10% сжигает врагу ману и наносит за неё урон Тьмой.', classic: 'Сожжение маны читается на 0,25/0,5 с быстрее', note: 'Classic 14750, 14772: Сожжение маны быстрее на 0,25/0,5 с. Здесь — срабатывание вместо отдельного каста.' },
      { id: 'mentalstrength', tier: 5, max: 5, ru: 'Ментальная стойкость', en: 'Mental Strength', text: 'Запас маны +2/4/6/8/10%.', note: 'Максимум маны +2% за ранг (Classic).' },
      { id: 'divinespirit', tier: 5, max: 1, ru: 'Божественный дух', en: 'Divine Spirit', active: 'divinespirit', req: 'meditation', text: 'Дух союзников с маной +17 (с 40 ур. +23, с 50 +33, с 60 +40) до конца боя.', note: 'Открывает «Божественный дух» (Classic 14752…27841: +17/23/33/40 к духу на 30 мин).' },
      { id: 'forceofwill', tier: 6, max: 5, ru: 'Сила воли', en: 'Force of Will', text: 'Урон заклинаний +1/2/3/4/5%, шанс крита атакующих заклинаний +1/2/3/4/5%.', note: 'Урон заклинаний +1% и шанс крита атакующих заклинаний +1% за ранг (Classic).' },
      { id: 'powerinf', tier: 7, max: 1, ru: 'Придание сил', en: 'Power Infusion', active: 'powerinf', req: 'mentalstrength', text: 'Союзник наносит и лечит на 20% больше 15 с.', note: 'Открывает «Придание сил»: союзник наносит и лечит на 20% больше 15 с (Classic).' }
    ],
    line: ['wandspec', 'wandspec', 'wandspec', 'wandspec', 'wandspec', 'imppws', 'imppws', 'imppws', 'impfort', 'impfort',
      'innerfocus', 'meditation', 'meditation', 'meditation', 'silentresolve', 'mentalagility', 'mentalagility', 'mentalagility', 'mentalagility', 'mentalagility', 'divinespirit',
      'mentalstrength', 'mentalstrength', 'mentalstrength', 'mentalstrength', 'mentalstrength', 'forceofwill', 'forceofwill', 'forceofwill', 'forceofwill', 'powerinf', 'forceofwill',
      'impinnerfire', 'impinnerfire', 'impinnerfire', 'martyrdom', 'martyrdom', 'silentresolve', 'silentresolve', 'silentresolve', 'silentresolve', 'impmanaburn', 'impmanaburn'],
    apply: function (h, T) {
      if (T.wandspec) h.autoMul = (h.autoMul || 1) * (1 + 0.05 * T.wandspec);
      if (T.silentresolve) h.threatMult *= 1 - 0.04 * T.silentresolve;
      if (T.meditation) h.castRegen = (h.castRegen || 0) + 0.05 * T.meditation;
      if (T.mentalstrength && h.maxMana) { h.maxMana = Math.round(h.maxMana * (1 + 0.02 * T.mentalstrength)); h.mana = h.maxMana; }
      if (T.unbreakable) h.shrug = { stun: 0.03 * T.unbreakable, fear: 0.03 * T.unbreakable, silence: 0.03 * T.unbreakable };
    } });
  const PRIEST_HOLY = makeTalentRules({ key: 'priest:holy',
    tree: [
      { id: 'healfocus', tier: 1, max: 2, ru: 'Сосредоточенное исцеление', en: 'Healing Focus', text: 'С шансом 35/70% удар вблизи не сбивает лечение.', note: 'С шансом 35/70% удар вплотную не сбивает каст лечения (Classic).' },
      { id: 'imprenew', tier: 1, max: 3, ru: 'Улучшенное обновление', en: 'Improved Renew', text: 'Обновление лечит на 5/10/15% больше.', note: 'Обновление лечит на 5/10/15% больше (Classic).' },
      { id: 'holyspec', tier: 1, max: 5, ru: 'Специализация на светлой магии', en: 'Holy Specialization', text: 'Шанс крита заклинаний Света +1/2/3/4/5%.', note: 'Шанс крита заклинаний Света +1% за ранг (Classic).' },
      { id: 'spellwarding', tier: 2, max: 5, ru: 'Защита от заклинаний', en: 'Spell Warding', text: 'Получаемый урон от магии −2/4/6/8/10%.', note: 'Получаемый магический урон −2% за ранг (Classic).' },
      { id: 'divinefury', tier: 2, max: 5, ru: 'Божественная ярость', en: 'Divine Fury', text: 'Кара, Священный огонь, Исцеление и Великое исцеление читаются на 0,1/0,2/0,3/0,4/0,5 с быстрее.', note: 'Classic 18530….' },
      { id: 'holynova', tier: 3, max: 1, ru: 'Святая нова', en: 'Holy Nova', active: 'holynova', text: 'Мгновенно лечит весь отряд и бьёт Светом всех врагов.', note: 'Classic 15237…: числа ранга.' },
      { id: 'blessedrec', tier: 3, max: 3, ru: 'Благословенное восстановление', en: 'Blessed Recovery', text: 'После получения критического удара восстанавливает 8/16/25% его урона за 6 с.', note: 'Classic 27811…; 25% — warcraft.wiki.gg «Blessed Recovery (Classic)».' },
      { id: 'inspiration', tier: 3, max: 3, ru: 'Вдохновение', en: 'Inspiration', text: 'Критическое лечение даёт цели +8/16/25% брони на 15 с.', note: 'Критическое Быстрое исцеление, Исцеление или Молитва исцеления увеличивают броню цели на 8/16/25% на 15 с (Classic).' },
      { id: 'holyreach', tier: 4, max: 2, ru: 'Досягаемость Света', en: 'Holy Reach', text: 'Дальность +10/20%: враг дольше бежит к жрецу.', note: 'Classic: дальность заклинаний Света +10/20%. Владелец 2026-12-04: жрец стоит дальше — лишнее время подхода (модель дистанции шага 3б).' },
      { id: 'impheal', tier: 4, max: 3, ru: 'Улучшенное исцеление', en: 'Improved Healing', text: 'Малое исцеление и Исцеление стоят на 5/10/15% маны меньше.', note: 'Малое исцеление и Исцеление стоят на 5/10/15% маны меньше (Classic).' },
      { id: 'searinglight', tier: 4, max: 2, ru: 'Опаляющий свет', en: 'Searing Light', req: 'divinefury', text: 'Урон Кары и Священного огня +5/10%.', note: 'Урон Кары и Священного огня +5/10% (Classic).' },
      { id: 'impprayer', tier: 5, max: 2, ru: 'Улучшенная молитва исцеления', en: 'Improved Prayer of Healing', text: 'Молитва исцеления стоит на 10/20% маны меньше.', note: 'Молитва исцеления стоит на 10/20% маны меньше (Classic).' },
      { id: 'spiritredemption', tier: 5, max: 1, ru: 'Дух воздаяния', en: 'Spirit of Redemption', text: 'После смерти жрец 10 с остаётся духом: враги его не трогают, а заклинания лечения бесплатны.', note: 'Classic 20711.' },
      { id: 'spiritualguidance', tier: 5, max: 5, ru: 'Духовное наставление', en: 'Spiritual Guidance', text: 'Урон и лечение заклинаний увеличены на 5/10/15/20/25% духа.', note: 'Classic 14901….' },
      { id: 'spiritualhealing', tier: 6, max: 5, ru: 'Духовное исцеление', en: 'Spiritual Healing', text: 'Лечение заклинаниями +2/4/6/8/10%.', note: 'Лечение заклинаниями +2% за ранг (Classic).' },
      { id: 'lightwell', tier: 7, max: 1, ru: 'Колодец Света', en: 'Lightwell', active: 'lightwell', req: 'spiritredemption', text: 'До пяти раненых союзников получают 800 здоровья за 10 с (с 50 ур. 1165, с 60 — 1600). Раз за бой.', note: 'Открывает «Колодец Света» (Classic 724…27871: 800/1165/1600 здоровья за 10 с, 5 зарядов; союзники берут лечение сами).' }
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
      priestGuidance(h);
    } });
  const PRIEST_SHADOW = makeTalentRules({ key: 'priest:shadow',
    tree: [
      { id: 'spirittap', tier: 1, max: 5, ru: 'Захват духа', en: 'Spirit Tap', text: 'Убив врага, с шансом 20/40/60/80/100% 15 с восстанавливает ману вдвое быстрее.', note: 'Добив врага, с шансом 20% за ранг 15 с восстанавливает ману вдвое быстрее (Classic: +100% Духа).' },
      { id: 'blackout', tier: 1, max: 5, ru: 'Затмение', en: 'Blackout', text: 'Заклинания Тьмы с шансом 2/4/6/8/10% оглушают цель на 3 с. Не действует на боссов.', note: 'Заклинания Тьмы с шансом 2% за ранг оглушают цель (не босса) на 3 с (Classic).' },
      { id: 'shadowaffinity', tier: 2, max: 3, ru: 'Родство с Тьмой', en: 'Shadow Affinity', text: 'Угроза от заклинаний Тьмы −8/16/25%.', note: 'Угроза от заклинаний Тьмы −8/16/25% (Classic).' },
      { id: 'impswp', tier: 2, max: 2, ru: 'Улучшенное слово Тьмы: Боль', en: 'Improved Shadow Word: Pain', text: 'Слово Тьмы: Боль действует на 3/6 с дольше.', note: 'Слово Тьмы: Боль действует на 3/6 с дольше (Classic).' },
      { id: 'shadowfocus', tier: 2, max: 5, ru: 'Средоточие тьмы', en: 'Shadow Focus', text: 'Шанс цели сопротивиться заклинаниям Тьмы −2/4/6/8/10%.', note: 'Classic 15260….' },
      { id: 'imppscream', tier: 3, max: 2, ru: 'Улучшенный ментальный крик', en: 'Improved Psychic Scream', text: 'Перезарядка Ментального крика −2/4 с.', note: 'Classic: перезарядка Ментального крика −2/−4 с (из 30 с), на часах боя.' },
      { id: 'impmindblast', tier: 3, max: 5, ru: 'Улучшенный взрыв разума', en: 'Improved Mind Blast', text: 'Перезарядка Взрыва разума −0,5/1/1,5/2/2,5 с.', note: 'Classic: −0,5 с за ранг из 8 с, на часах боя.' },
      { id: 'mindflay', tier: 3, max: 1, ru: 'Пытка разума', en: 'Mind Flay', active: 'mindflay', text: 'Канал 3 с: три удара Тьмой, цель бежит вдвое медленнее.', note: 'Classic 15407…: числа ранга.' },
      { id: 'impfade', tier: 4, max: 2, ru: 'Улучшенный уход в тень', en: 'Improved Fade', text: 'Перезарядка Ухода в тень −3/6 с.', note: 'Classic: перезарядка Ухода в тень −3/−6 с (из 30 с), на часах боя.' },
      { id: 'shadowreach', tier: 4, max: 3, ru: 'Досягаемость Тьмы', en: 'Shadow Reach', text: 'Дальность +6/13/20%: враг дольше бежит к жрецу.', note: 'Classic: дальность заклинаний Тьмы +6/13/20%. Владелец 2026-12-04: жрец стоит дальше — лишнее время подхода (модель дистанции шага 3б).' },
      { id: 'shadowweaving', tier: 4, max: 5, ru: 'Плетение теней', en: 'Shadow Weaving', text: 'Заклинания Тьмы с шансом 20/40/60/80/100% усиливают урон Тьмой по цели на 3% (до 5 раз, 15 с).', note: 'Заклинания Тьмы с шансом 20% за ранг вешают на цель уязвимость: урон Тьмой по ней +3% за слой, до 5 слоёв, 15 с (Classic).' },
      { id: 'silence', tier: 5, max: 1, ru: 'Безмолвие', en: 'Silence', active: 'psilence', req: 'imppscream', text: 'Вражеский заклинатель 5 с не может колдовать. Не действует на боссов.', note: 'Открывает «Безмолвие»: заклинатель врага (не босс) 5 с не колдует (Classic).' },
      { id: 'vampembrace', tier: 5, max: 1, ru: 'Объятия вампира', en: 'Vampiric Embrace', active: 'vampembrace', text: 'Отряд лечится на 20% урона Тьмой, который наносит жрец, 60 с.', note: 'Открывает «Объятия вампира» (Classic 15286: 20% урона Тьмой, 1 мин).' },
      { id: 'impve', tier: 5, max: 2, ru: 'Улучшенные объятия вампира', en: 'Improved Vampiric Embrace', req: 'vampembrace', text: 'Объятия вампира лечат на 25/30% урона Тьмой вместо 20%.', note: 'Classic: +5/10% к 20%.' },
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
      if (T.impve) h.vembPct = VAMP_EMBRACE + 0.05 * T.impve;
      if (T.shadowform) h.shadowform = true;
    } });
  /* Паладин 1.12 (владелец 2026-12-05): три дерева Classic — ряды, ранги и требования по warcraft.wiki.gg «Paladin abilities (Classic)»,
     раскладка — калькулятор талантов Wowhead classic. Эффекты — в 227-paladin-classic.js (paladinDmgMod, paladinAfterHit, paladinTurn) и apply ниже.
     Стремление к справедливости ускоряет путь по карте (walkMul, script-06/280). */
  const PALADIN_HOLY = makeTalentRules({ key: 'paladin:holy',
    tree: [
      { id: 'divstrength', tier: 1, max: 5, ru: 'Божественная сила', en: 'Divine Strength', text: 'Сила +2/4/6/8/10%.', note: 'Сила +2% за ранг (Classic).' },
      { id: 'divintellect', tier: 1, max: 5, ru: 'Божественный интеллект', en: 'Divine Intellect', text: 'Интеллект +2/4/6/8/10%.', note: 'Интеллект +2% за ранг (Classic).' },
      { id: 'spiritualfocus', tier: 2, max: 5, ru: 'Духовное сосредоточение', en: 'Spiritual Focus', text: 'С шансом 14/28/42/56/70% удар вплотную не сбивает Свет небес и Вспышку Света.', note: 'Classic: 14% за ранг не терять время чтения Света небес и Вспышки Света от урона.' },
      { id: 'impsor', tier: 2, max: 5, ru: 'Улучшенная печать праведности', en: 'Improved Seal of Righteousness', text: 'Печать праведности и её Правосудие сильнее на 3/6/9/12/15%.', note: 'Урон Печати праведности и Правосудия праведности +3% за ранг (Classic).' },
      { id: 'healinglight', tier: 3, max: 3, ru: 'Исцеляющий свет', en: 'Healing Light', text: 'Свет небес и Вспышка Света лечат на 4/8/12% больше.', note: 'Лечение Света небес и Вспышки Света +4% за ранг (Classic).' },
      { id: 'pconsecrate', tier: 3, max: 1, ru: 'Освящение', en: 'Consecration', active: 'pconsecrate', text: 'Земля 8 с бьёт Светом всех врагов.', note: 'Classic 26573…: числа ранга.' },
      { id: 'implayhands', tier: 3, max: 2, ru: 'Улучшенное возложение рук', en: 'Improved Lay on Hands', text: 'Цель Возложения рук получает +15/30% к броне от предметов на 2 мин.', classic: 'ещё и перезарядка Возложения рук короче на 10/20 мин', note: 'Classic: броня от предметов цели +15/30% на 2 мин и перезарядка −10/20 мин; в автобое Возложение рук и так раз за бой (адаптация).' },
      { id: 'unyieldingfaith', tier: 3, max: 2, ru: 'Непоколебимая вера', en: 'Unyielding Faith', text: 'Сопротивление страху и дезориентации +5/10%.', note: 'Classic 9453/25836. Дезориентации у врагов игры нет.' },
      { id: 'illumination', tier: 4, max: 5, ru: 'Просветление', en: 'Illumination', text: 'Критическое лечение Светом небес, Вспышкой Света или Шоком Света с шансом 20/40/60/80/100% возвращает его ману.', note: 'Classic: после критического лечения шанс 20% за ранг вернуть базовую цену заклинания.' },
      { id: 'impwisdom', tier: 4, max: 2, ru: 'Улучшенное благословение мудрости', en: 'Improved Blessing of Wisdom', text: 'Благословение мудрости сильнее на 10/20%.', note: 'Эффект Благословения мудрости +10% за ранг (Classic).' },
      { id: 'divinefavor', tier: 5, max: 1, ru: 'Божественное одобрение', en: 'Divine Favor', active: 'divinefavor', req: 'illumination', text: 'Следующее лечение гарантированно критует.', note: 'Открывает «Божественное одобрение»: следующая Вспышка Света, Свет небес или Шок Света критует (Classic); времени не тратит.' },
      { id: 'lastingjudgement', tier: 5, max: 3, ru: 'Долгое правосудие', en: 'Lasting Judgement', text: 'Правосудие Света и мудрости действует на 10/20/30 с дольше.', note: 'Classic: +10 с за ранг к Правосудию Света и мудрости (из 10 с).' },
      { id: 'holypower', tier: 6, max: 5, ru: 'Сила Света', en: 'Holy Power', text: 'Шанс крита заклинаний Света +1/2/3/4/5%.', note: 'Шанс критического эффекта заклинаний Света +1% за ранг (Classic).' },
      { id: 'hshock', tier: 7, max: 1, ru: 'Шок Света', en: 'Holy Shock', active: 'hshock', req: 'divinefavor', text: 'Мгновенно лечит союзника или бьёт врага Светом; перезарядка 30 с.', note: 'Classic 20473…: числа ранга.' }
    ],
    /* Линия спутника: Освящение на 20, Божественное одобрение на 30, Шок Света на 40 (как в Classic). */
    line: ['divintellect', 'divintellect', 'divintellect', 'divintellect', 'divintellect', 'spiritualfocus', 'spiritualfocus', 'spiritualfocus', 'spiritualfocus', 'spiritualfocus',
      'pconsecrate', 'healinglight', 'healinglight', 'healinglight', 'implayhands', 'illumination', 'illumination', 'illumination', 'illumination', 'illumination', 'divinefavor',
      'impwisdom', 'impwisdom', 'lastingjudgement', 'lastingjudgement', 'holypower', 'holypower', 'holypower', 'holypower', 'holypower', 'hshock',
      'implayhands', 'lastingjudgement', 'divstrength', 'divstrength', 'divstrength', 'divstrength', 'divstrength', 'impsor', 'impsor', 'impsor', 'impsor', 'impsor'],
    apply: function (h, T) {
      if (T.divstrength && h.classic) heroAddStats(h, { str: h.classic.stats.str * 0.02 * T.divstrength });
      if (T.divintellect && h.classic) heroAddStats(h, { int: (h.classic.stats.int || 0) * 0.02 * T.divintellect });
      if (T.unyieldingfaith) h.shrug = { fear: 0.05 * T.unyieldingfaith };
    } });
  const PALADIN_PROT = makeTalentRules({ key: 'paladin:prot',
    tree: [
      { id: 'impdevotion', tier: 1, max: 5, ru: 'Улучшенная аура благочестия', en: 'Improved Devotion Aura', text: 'Аура благочестия даёт на 5/10/15/20/25% больше брони.', note: 'Броня от Ауры благочестия +5% за ранг (Classic).' },
      { id: 'redoubt', tier: 1, max: 5, ru: 'Непоколебимость', en: 'Redoubt', text: 'После полученного критического удара шанс блока +6/12/18/24/30% на 10 с или 5 блоков.', note: 'Classic: +6% за ранг к блоку на 10 с или 5 блоков после крита по паладину.' },
      { id: 'precision', tier: 2, max: 3, ru: 'Точность', en: 'Precision', text: 'Шанс попасть в ближнем бою +1/2/3%.', note: 'Classic 20189….' },
      { id: 'guardiansfavor', tier: 2, max: 2, ru: 'Благосклонность защитника', en: "Guardian's Favor", text: 'Перезарядка Благословения защиты −60/120 с, Благословение свободы на 3/6 с дольше.', note: 'Classic: −60/120 с к перезарядке Благословения защиты и +3/6 с к Благословению свободы.' },
      { id: 'toughness', tier: 2, max: 5, ru: 'Крепость', en: 'Toughness', text: 'Броня от предметов +2/4/6/8/10%.', note: 'Броня от предметов +2% за ранг (Classic).' },
      { id: 'bkings', tier: 3, max: 1, ru: 'Благословение королей', en: 'Blessing of Kings', active: 'bkings', text: 'Все характеристики союзника +10% на 5 мин.', note: 'Открывает «Благословение королей» (Classic 20217: все характеристики +10%).' },
      { id: 'imprf', tier: 3, max: 3, ru: 'Улучшенное праведное неистовство', en: 'Improved Righteous Fury', text: 'Праведное неистовство даёт на 16/33/50% больше угрозы.', note: 'Угроза от Праведного неистовства +16/33/50% (Classic).' },
      { id: 'shieldspec', tier: 3, max: 3, ru: 'Специализация на щитах', en: 'Shield Specialization', req: 'redoubt', text: 'Блок щитом поглощает на 10/20/30% больше урона.', note: 'Поглощение щита +10% за ранг (Classic).' },
      { id: 'anticipation', tier: 3, max: 5, ru: 'Предчувствие', en: 'Anticipation', text: 'Защита +2/4/6/8/10.', note: 'Каждая единица — 0,04% к уклонению, парированию, блоку и промаху врага и столько же от шанса его крита.' },
      { id: 'imphoj', tier: 4, max: 3, ru: 'Улучшенный молот правосудия', en: 'Improved Hammer of Justice', text: 'Перезарядка Молота правосудия −5/10/15 с.', note: 'Classic: −5/10/15 с из 60 с, на часах боя.' },
      { id: 'impconc', tier: 4, max: 3, ru: 'Улучшенная аура сосредоточенности', en: 'Improved Concentration Aura', text: 'Аура сосредоточенности бережёт касты ещё на 5/10/15%, а союзники под ней противятся немоте на 5/10/15%.', note: 'Classic 20254….' },
      { id: 'bsanct', tier: 5, max: 1, ru: 'Благословение неприкосновенности', en: 'Blessing of Sanctuary', active: 'bsanct', text: 'Каждый удар по союзнику слабее на 10 (с 40 ур. 14, с 50 — 19, с 60 — 24); блок щитом бьёт врага Светом.', note: 'Открывает «Благословение неприкосновенности» (Classic 20911…20914).' },
      { id: 'reckoning', tier: 5, max: 5, ru: 'Расплата', en: 'Reckoning', text: 'После полученного критического удара с шансом 20/40/60/80/100% лишняя автоатака.', note: 'Classic: шанс 20% за ранг на лишнюю атаку после крита по паладину.' },
      { id: 'onehand', tier: 6, max: 5, ru: 'Специализация на одноручном оружии', en: 'One-Handed Weapon Specialization', text: 'Урон оружием +2/4/6/8/10%.', note: 'Урон одноручным оружием +2% за ранг (Classic).' },
      { id: 'holyshield', tier: 7, max: 1, ru: 'Святой щит', en: 'Holy Shield', active: 'holyshield', req: 'bsanct', text: 'Шанс блока +30% на 10 с (до 4 блоков); каждый блок наносит врагу 65 урона Светом (с 50 ур. 95, с 60 — 130).', note: 'Открывает «Святой щит» (Classic: +30% к блоку на 10 с, 4 заряда, урон Светом при блоке).' }
    ],
    /* Линия спутника: Благословение королей на 20, неприкосновенности на 30, Святой щит на 40. */
    line: ['redoubt', 'redoubt', 'redoubt', 'redoubt', 'redoubt', 'toughness', 'toughness', 'toughness', 'toughness', 'toughness',
      'bkings', 'shieldspec', 'shieldspec', 'shieldspec', 'imprf', 'imphoj', 'imphoj', 'imphoj', 'precision', 'precision', 'bsanct',
      'reckoning', 'reckoning', 'reckoning', 'reckoning', 'onehand', 'onehand', 'onehand', 'onehand', 'onehand', 'holyshield',
      'reckoning', 'imprf', 'imprf', 'precision', 'impdevotion', 'impdevotion', 'impdevotion', 'impdevotion', 'impdevotion', 'guardiansfavor', 'guardiansfavor',
      'anticipation', 'anticipation', 'anticipation', 'anticipation', 'anticipation', 'impconc', 'impconc', 'impconc'],
    apply: function (h, T) {
      if (T.toughness) h.armorValue = (h.armorValue || 0) + toughnessArmor(h, T);
      if (T.precision) h.hitBonus = 0.01 * T.precision;
      if (T.shieldspec) h.blockMul = 1 + 0.10 * T.shieldspec;
      if (T.anticipation) talentDefense(h, 2 * T.anticipation);
    } });
  const PALADIN_RET = makeTalentRules({ key: 'paladin:ret',
    tree: [
      { id: 'impmight', tier: 1, max: 5, ru: 'Улучшенное благословение могущества', en: 'Improved Blessing of Might', text: 'Благословение могущества сильнее на 4/8/12/16/20%.', note: 'Сила атаки от Благословения могущества +4% за ранг (Classic).' },
      { id: 'benediction', tier: 1, max: 5, ru: 'Благодать', en: 'Benediction', text: 'Печати и Правосудие стоят на 3/6/9/12/15% маны меньше.', note: 'Цена печатей и Правосудия −3% за ранг (Classic).' },
      { id: 'impjudgement', tier: 2, max: 2, ru: 'Улучшенное правосудие', en: 'Improved Judgement', text: 'Перезарядка Правосудия −1/2 с.', note: 'Classic: −1/2 с из 10 с, на часах боя.' },
      { id: 'impsotc', tier: 2, max: 3, ru: 'Улучшенная печать воина Света', en: 'Improved Seal of the Crusader', text: 'Печать воина Света и её Правосудие сильнее на 5/10/15%.', note: 'Эффект Печати и Правосудия воина Света +5% за ранг (Classic).' },
      { id: 'deflection', tier: 2, max: 5, ru: 'Отражение', en: 'Deflection', text: 'Шанс парировать +1/2/3/4/5%.', note: 'Шанс парирования +1% за ранг (Classic).' },
      { id: 'vindication', tier: 3, max: 3, ru: 'Возмездие', en: 'Vindication', text: 'Удар оружием с шансом 20% ослабляет урон врага на 3/6/9% на 10 с.', classic: 'сила и ловкость врага ниже на 5/10/15%', note: 'Classic: удары с шансом снижают силу и ловкость цели на 5/10/15% на 10 с (адаптация: урон).' },
      { id: 'conviction', tier: 3, max: 5, ru: 'Убеждённость', en: 'Conviction', text: 'Шанс критического удара +1/2/3/4/5%.', note: 'Шанс крита в ближнем бою +1% за ранг (Classic).' },
      { id: 'sealcommand', tier: 3, max: 1, ru: 'Печать повиновения', en: 'Seal of Command', active: 'seal', text: 'Печать: удары в среднем 7 раз в минуту добавляют 70% урона оружия Светом. Правосудие бьёт Светом, по оглушённому вдвое сильнее.', note: 'Classic 20375….' },
      { id: 'pursuit', tier: 3, max: 2, ru: 'Стремление к справедливости', en: 'Pursuit of Justice', text: 'Скорость передвижения по карте +4/8%.', note: 'Classic 26022/26023; с другим ускорением не складывается.' },
      { id: 'eyeforaneye', tier: 4, max: 2, ru: 'Око за око', en: 'Eye for an Eye', text: 'Критическое заклинание по паладину возвращает заклинателю 15/30% урона.', note: 'Classic: 15/30% урона от крита заклинанием, не больше половины здоровья паладина.' },
      { id: 'impretaura', tier: 4, max: 2, ru: 'Улучшенная аура воздаяния', en: 'Improved Retribution Aura', text: 'Аура воздаяния бьёт на 25/50% сильнее.', note: 'Урон Ауры воздаяния +25% за ранг (Classic).' },
      { id: 'twohand', tier: 5, max: 3, ru: 'Специализация на двуручном оружии', en: 'Two-Handed Weapon Specialization', text: 'Урон оружием +2/4/6%.', note: 'Урон двуручным оружием +2% за ранг (Classic).' },
      { id: 'sanctaura', tier: 5, max: 1, ru: 'Аура святости', en: 'Sanctity Aura', text: 'Аура Воздаяния становится Аурой святости: урон Светом всего отряда +10%.', note: 'Classic: аура +10% урона Светом группы; в автобое — аура спека Воздаяние вместо Ауры воздаяния.' },
      { id: 'vengeance', tier: 6, max: 5, ru: 'Отмщение', en: 'Vengeance', req: 'conviction', text: 'После критического удара физический урон и урон Светом +3/6/9/12/15% на 8 с.', note: 'Classic: +3% за ранг на 8 с после крита.' },
      { id: 'repentance', tier: 7, max: 1, ru: 'Покаяние', en: 'Repentance', active: 'repentance', text: 'Гуманоид (не босс) 6 с не действует; урон будит его.', note: 'Открывает «Покаяние» (Classic: только гуманоиды, до 6 с, урон снимает эффект).' }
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
  /* Охотник 1.12 (Э7, владелец 2026-12-17): три дерева Classic (scripts/data/classic-hunter-talents.json: Talent/TalentTab клиента, тексты и имена
     ruRU — Wowhead Classic). Действуют в 228-hunter-classic.js (hunterDmgMul, hunterCritBonus, hunterClassicSetup, hunterTurn). Талантов питомца
     в 1.12 нет (появились в 3.0): питомца усиливают таланты Повелителя зверей охотника. Закрытые узлы ждут решения владельца, причина — в note. */
  const HUNTER_BM = makeTalentRules({ key: 'hunter:bm',
    tree: [
      { id: 'imphawk', tier: 1, max: 5, ru: 'Улучшенный дух ястреба', en: 'Improved Aspect of the Hawk', text: 'Под Духом ястреба выстрел с шансом 1/2/3/4/5% ускоряет стрельбу на 30% на 12 с.', note: 'Classic 19552…: обычные выстрелы, +30% скорости дальнего боя на 12 с.' },
      { id: 'endurance', tier: 1, max: 5, ru: 'Тренировка стойкости', en: 'Endurance Training', text: 'Здоровье питомца +3/6/9/12/15%.', note: 'Classic 19583…' },
      { id: 'impeyes', tier: 2, max: 2, ru: 'Улучшенный звериный глаз', en: 'Improved Eyes of the Beast', text: 'Питомец реже промахивается: меткость +2,5/5%.', classic: 'Звериный глаз действует дольше', note: 'Classic 19557, 19558: Звериный глаз дольше.' },
      { id: 'impmonkey', tier: 2, max: 5, ru: 'Улучшенный дух обезьяны', en: 'Improved Aspect of the Monkey', text: 'Дух обезьяны даёт ещё +1/2/3/4/5% уклонения.', note: 'Classic 19549…' },
      { id: 'thickhide', tier: 2, max: 3, ru: 'Плотная шкура', en: 'Thick Hide', text: 'Броня питомца +10/20/30%.', note: 'Classic 19609…' },
      { id: 'imprevive', tier: 2, max: 2, ru: 'Улучшенное воскрешение питомца', en: 'Improved Revive Pet', text: 'Воскрешение питомца: каст −3/6 с, мана −20/40%, питомец возвращается с +15/30% здоровья.', note: 'Classic 24443…' },
      { id: 'pathfinding', tier: 3, max: 2, ru: 'Знание троп', en: 'Pathfinding', text: 'Дух гепарда ускоряет путь по карте ещё на 3/6%.', note: 'Classic 19559/19560.' },
      { id: 'bestialswift', tier: 3, max: 1, ru: 'Звериная стремительность', en: 'Bestial Swiftness', text: 'Питомец сразу бросается на новую цель и бьёт без задержки.', classic: 'питомец бегает на 30% быстрее', note: 'Classic 19596: питомец бегает на 30% быстрее вне помещений.' },
      { id: 'unleashedfury', tier: 3, max: 5, ru: 'Неудержимое неистовство', en: 'Unleashed Fury', text: 'Урон питомца +4/8/12/16/20%.', note: 'Classic 19616…' },
      { id: 'impmendpet', tier: 4, max: 2, ru: 'Улучшенное лечение питомца', en: 'Improved Mend Pet', text: 'Каждый тик Лечения питомца с шансом 15/50% снимает с питомца яд, болезнь, проклятие или магию.', note: 'Classic 19572…' },
      { id: 'ferocity', tier: 4, max: 5, ru: 'Свирепость', en: 'Ferocity', text: 'Шанс крита питомца +3/6/9/12/15%.', note: 'Classic 19598…' },
      { id: 'spiritbond', tier: 5, max: 2, ru: 'Узы духа', en: 'Spirit Bond', text: 'Пока питомец жив, охотник и питомец восстанавливают 1/2% здоровья каждые 10 с.', note: 'Classic 19578….' },
      { id: 'intimidation', tier: 5, max: 1, ru: 'Устрашение', en: 'Intimidation', active: 'intimidation', text: 'Питомец оглушает цель на 3 с и вызывает у неё сильную угрозу; перезарядка 1 мин.', note: 'Открывает «Устрашение» (Classic 19577: оглушение 24394 на 3 с, угроза 580).' },
      { id: 'bestialdisc', tier: 5, max: 2, ru: 'Беспрекословное послушание', en: 'Bestial Discipline', text: 'Восполнение концентрации питомца +10/20%.', note: 'Classic 19590…' },
      { id: 'frenzy', tier: 6, max: 5, ru: 'Бешенство', en: 'Frenzy', req: 'ferocity', text: 'После крита питомца шанс 20/40/60/80/100% ускорить его атаки на 30% на 8 с.', note: 'Classic 19621… (эффект 19615).' },
      { id: 'bwrath', tier: 7, max: 1, ru: 'Звериный гнев', en: 'Bestial Wrath', active: 'bwrath', req: 'intimidation', text: 'Урон питомца +50% на 18 с, страх, оглушение и обездвиживание его не берут; перезарядка 2 мин.', note: 'Открывает «Звериный гнев» (Classic 19574).' }
    ],
    /* Линия спутника: питомец крепче (Тренировка стойкости, Плотная шкура), Устрашение на 31, Звериный гнев на 40. */
    line: ['endurance', 'endurance', 'endurance', 'endurance', 'endurance', 'thickhide', 'thickhide', 'thickhide', 'imprevive', 'imprevive',
      'unleashedfury', 'unleashedfury', 'unleashedfury', 'unleashedfury', 'unleashedfury', 'ferocity', 'ferocity', 'ferocity', 'ferocity', 'ferocity',
      'intimidation', 'bestialdisc', 'bestialdisc', 'spiritbond', 'spiritbond', 'frenzy', 'frenzy', 'frenzy', 'frenzy', 'frenzy', 'bwrath',
      'imphawk', 'imphawk', 'imphawk', 'imphawk', 'imphawk', 'impmendpet', 'impmendpet', 'impmonkey', 'impmonkey', 'impmonkey', 'impmonkey', 'impmonkey', 'bestialswift', 'impeyes', 'impeyes'],
    apply: function () {} });
  const HUNTER_MM = makeTalentRules({ key: 'hunter:mm',
    tree: [
      { id: 'impconcussive', tier: 1, max: 5, ru: 'Улучшенный контузящий выстрел', en: 'Improved Concussive Shot', text: 'Шокирующий выстрел с шансом 4/8/12/16/20% оглушает цель на 3 с.', note: 'Classic 19407…' },
      { id: 'efficiency', tier: 1, max: 5, ru: 'Эффективность', en: 'Efficiency', text: 'Выстрелы и укусы стоят на 2/4/6/8/10% маны меньше.', note: 'Classic 19416…' },
      { id: 'impmark', tier: 2, max: 5, ru: 'Улучшенная метка охотника', en: "Improved Hunter's Mark", text: 'Метка охотника даёт на 3/6/9/12/15% больше силы атаки дальнего боя.', note: 'Classic 19421…' },
      { id: 'lethalshots', tier: 2, max: 5, ru: 'Стрельба на поражение', en: 'Lethal Shots', text: 'Шанс крита оружием дальнего боя +1/2/3/4/5%.', note: 'Classic 19426…' },
      { id: 'aimed', tier: 3, max: 1, ru: 'Прицельный выстрел', en: 'Aimed Shot', active: 'aimed', text: 'Выстрел: урон оружием + число ранга, каст 3 с, перезарядка 6 с.', note: 'Открывает «Прицельный выстрел» (Classic 19434…, 6 рангов).' },
      { id: 'imparcane', tier: 3, max: 5, ru: 'Улучшенный чародейский выстрел', en: 'Improved Arcane Shot', text: 'Перезарядка Чародейского выстрела −0,2/0,4/0,6/0,8/1 с.', note: 'Classic 19454…' },
      { id: 'hawkeye', tier: 3, max: 3, ru: 'Глаз ястреба', en: 'Hawk Eye', text: 'Дальность +2/4/6 м: враг дольше бежит к охотнику.', note: 'Classic 19498…: дальность оружия +2/4/6 ярдов.' },
      { id: 'impserpent', tier: 4, max: 5, ru: 'Смертельный укус змеи', en: 'Improved Serpent Sting', text: 'Урон Укуса змеи +2/4/6/8/10%.', note: 'Classic 19464…' },
      { id: 'mortalshots', tier: 4, max: 5, ru: 'Смертоносные выстрелы', en: 'Mortal Shots', req: 'lethalshots', text: 'Бонус критического урона оружием дальнего боя +6/12/18/24/30%.', note: 'Classic 19485…' },
      { id: 'scatter', tier: 5, max: 1, ru: 'Дезориентирующий выстрел', en: 'Scatter Shot', active: 'scatter', text: '50% урона оружием, цель дезориентирована 4 с; урон снимает. Перезарядка 30 с.', note: 'Открывает «Дезориентирующий выстрел» (Classic 19503).' },
      { id: 'barrage', tier: 5, max: 3, ru: 'Заградительный огонь', en: 'Barrage', text: 'Урон Залпа и Града стрел +5/10/15%.', note: 'Classic 19461…' },
      { id: 'impscorpid', tier: 5, max: 3, ru: 'Улучшенное жало скорпида', en: 'Improved Scorpid Sting', text: 'Жало скорпида отнимает ещё и выносливость: 10/20/30% от снятой силы.', note: 'Classic 19491, 19493, 19494.' },
      { id: 'rangedspec', tier: 6, max: 5, ru: 'Специализация на оружии дальнего боя', en: 'Ranged Weapon Specialization', text: 'Урон оружием дальнего боя +1/2/3/4/5%.', note: 'Classic 19507…' },
      { id: 'trueshot', tier: 7, max: 1, ru: 'Аура меткого выстрела', en: 'Trueshot Aura', active: 'trueshot', req: 'barrage', text: 'Отряд: сила атаки ближнего и дальнего боя + число ранга весь бой.', note: 'Открывает «Ауру меткого выстрела» (Classic 19506…, 30 мин — весь бой).' }
    ],
    /* Линия спутника: Прицельный выстрел на 20, Дезориентирующий на 34, Аура меткого выстрела на 40. */
    line: ['efficiency', 'efficiency', 'efficiency', 'efficiency', 'efficiency', 'lethalshots', 'lethalshots', 'lethalshots', 'lethalshots', 'lethalshots',
      'aimed', 'imparcane', 'imparcane', 'imparcane', 'imparcane', 'mortalshots', 'mortalshots', 'mortalshots', 'mortalshots', 'mortalshots',
      'barrage', 'barrage', 'barrage', 'scatter', 'imparcane', 'rangedspec', 'rangedspec', 'rangedspec', 'rangedspec', 'rangedspec', 'trueshot',
      'impmark', 'impmark', 'impmark', 'impmark', 'impmark', 'impserpent', 'impserpent', 'impserpent', 'impserpent', 'impserpent',
      'impconcussive', 'impconcussive', 'impconcussive', 'impconcussive', 'impconcussive', 'impscorpid', 'impscorpid', 'impscorpid'],
    apply: function (h, T) { if (T.hawkeye) h.reach = 2 * T.hawkeye / APPROACH.range; } });
  const HUNTER_SURV = makeTalentRules({ key: 'hunter:surv',
    tree: [
      { id: 'monsterslaying', tier: 1, max: 3, ru: 'Убийство монстров', en: 'Monster Slaying', text: 'Урон по зверям, великанам и драконам +1/2/3%, их критический урон ещё +1/2/3%.', note: 'Classic 24293…' },
      { id: 'humanoidslaying', tier: 1, max: 3, ru: 'Убийство гуманоидов', en: 'Humanoid Slaying', text: 'Урон по гуманоидам +1/2/3%, их критический урон ещё +1/2/3%.', note: 'Classic 19151…' },
      { id: 'deflection', tier: 1, max: 5, ru: 'Отражение', en: 'Deflection', text: 'Шанс парировать +1/2/3/4/5%.', note: 'Classic 19295…' },
      { id: 'entrapment', tier: 2, max: 5, ru: 'Удержание', en: 'Entrapment', text: 'Обжигающая, Ледяная и Взрывная ловушки с шансом 5/10/15/20/25% обездвиживают цель на 5 с.', note: 'Classic 19184….' },
      { id: 'savagestrikes', tier: 2, max: 2, ru: 'Беспощадные удары', en: 'Savage Strikes', text: 'Шанс крита Удара ящера и Укуса мангуста +10/20%.', note: 'Classic 19159…' },
      { id: 'impwingclip', tier: 2, max: 5, ru: 'Улучшенная подрезка крыльев', en: 'Improved Wing Clip', text: 'Подрезать крылья с шансом 4/8/12/16/20% обездвиживает цель на 5 с.', note: 'Classic 19228…' },
      { id: 'clevertraps', tier: 3, max: 2, ru: 'Хитрые ловушки', en: 'Clever Traps', text: 'Замораживающая и Ледяная ловушки действуют на 15/30% дольше, урон Обжигающей и Взрывной +15/30%.', note: 'Classic 19239…' },
      { id: 'survivalist', tier: 3, max: 5, ru: 'Остаться в живых', en: 'Survivalist', text: 'Здоровье +2/4/6/8/10%.', note: 'Classic 19255…' },
      { id: 'deterrence', tier: 3, max: 1, ru: 'Сдерживание', en: 'Deterrence', active: 'deterrence', text: 'Уклонение и парирование +25% на 10 с; перезарядка 5 мин.', note: 'Открывает «Сдерживание» (Classic 19263).' },
      { id: 'trapmastery', tier: 4, max: 2, ru: 'Мастерство в установке ловушек', en: 'Trap Mastery', text: 'Враги сопротивляются ловушкам на 5/10% реже.', note: 'Classic 19376/19377.' },
      { id: 'surefooted', tier: 4, max: 3, ru: 'Верный шаг', en: 'Surefooted', text: 'Меткость +1/2/3%, шанс устоять против обездвиживания +5/10/15%.', note: 'Classic 19290…' },
      { id: 'impfeign', tier: 4, max: 2, ru: 'Улучшенная симуляция смерти', en: 'Improved Feign Death', text: 'Враг реже раскусывает притворство: шанс меньше на 2/4%.', note: 'Classic 19286, 19287.' },
      { id: 'killerinstinct', tier: 5, max: 3, ru: 'Инстинкт убийцы', en: 'Killer Instinct', text: 'Шанс крита всеми атаками +1/2/3%.', note: 'Classic 19370…' },
      { id: 'counterattack', tier: 5, max: 1, ru: 'Контратака', en: 'Counterattack', active: 'counterattack', req: 'deterrence', text: 'После парирования: удар ранга и обездвиживание на 5 с.', note: 'Открывает «Контратаку» (Classic 19306…).' },
      { id: 'lightningreflexes', tier: 6, max: 5, ru: 'Молниеносные рефлексы', en: 'Lightning Reflexes', text: 'Ловкость +3/6/9/12/15%.', note: 'Classic 19168…: крит, уклонение, сила атаки и броня от ловкости.' },
      { id: 'wyvern', tier: 7, max: 1, ru: 'Жало виверны', en: 'Wyvern Sting', active: 'wyvern', req: 'killerinstinct', text: 'До боя: цель спит; урон будит, проснувшаяся получает урон природой ранга.', note: 'Открывает «Жало виверны» (Classic 19386…, только вне боя — в начале боя).' }
    ],
    /* Линия спутника: Сдерживание на 22, Контратака на 33, Жало виверны на 40. */
    line: ['humanoidslaying', 'humanoidslaying', 'humanoidslaying', 'monsterslaying', 'monsterslaying', 'savagestrikes', 'savagestrikes', 'impwingclip', 'impwingclip', 'impwingclip',
      'survivalist', 'survivalist', 'survivalist', 'survivalist', 'survivalist', 'deterrence', 'clevertraps', 'clevertraps', 'surefooted', 'surefooted',
      'killerinstinct', 'killerinstinct', 'killerinstinct', 'counterattack', 'surefooted', 'lightningreflexes', 'lightningreflexes', 'lightningreflexes', 'lightningreflexes', 'lightningreflexes', 'wyvern',
      'deflection', 'deflection', 'deflection', 'deflection', 'deflection', 'monsterslaying', 'impwingclip', 'impwingclip',
      'entrapment', 'entrapment', 'entrapment', 'entrapment', 'entrapment', 'impfeign', 'impfeign'],
    apply: function (h, T) {
      if (T.survivalist) h.maxHp = h.hp = Math.round(h.maxHp * (1 + 0.02 * T.survivalist));
      if (T.surefooted) { h.hitBonus = (h.hitBonus || 0) + 0.01 * T.surefooted; h.shrug = Object.assign({}, h.shrug, { root: 0.05 * T.surefooted }); }
      if (T.killerinstinct) h.crit += 0.01 * T.killerinstinct;
      if (T.deflection) h.parryBase = (h.parryBase || 0) + 0.01 * T.deflection;
      if (T.lightningreflexes && h.classic) { /* ловкость Classic: крит и уклонение (CLASSIC.meleeCrit/dodge), сила атаки (×2 дальнего, ×1 ближнего), броня ×2 */
        const d = h.classic.stats.agi * 0.03 * T.lightningreflexes;
        h.crit += CLASSIC.meleeCrit('hunter', h.level, d) / 100; h.dodgeBase = (h.dodgeBase || 0) + CLASSIC.dodge('hunter', h.level, d) / 100;
        h.classic.rap += d * 2; h.classic.ap += d; h.armorValue += CLASSIC.armorFromAgility(d);
      }
    } });
  /* Чернокнижник 1.12 (Э7, владелец 2026-12-17): три дерева Classic (scripts/data/classic-warlock-talents.json: Talent/TalentTab клиента 1.15.9,
     имена ruRU — Wowhead Classic; «Улучшенный сайаад» клиента — в 1.12 «Улучшенный суккуб», инкуба в 1.12 нет). Действуют в 229-warlock-classic.js
     (warlockDmgMul, warlockCritBonus, warlockCast, warlockClassicSetup, warlockTurn) и на демоне (090: skillMul, castCut, cdCut).
     Закрыты, пока нет умений: Порабощение демона,
     камни огня и чар (Э8). Часть 2 Э7: камень здоровья, Похищение души и маны, Проклятие изнеможения, Господство Скверны, Мастер призыва,
     Демоническое жертвоприношение, Связка души. */
  const WARLOCK_AFF = makeTalentRules({ key: 'warlock:aff',
    tree: [
      { id: 'suppression', tier: 1, max: 5, ru: 'Подавление', en: 'Suppression', text: 'Шанс промаха заклинаний Колдовства −2/4/6/8/10%.', note: 'Classic 18174…' },
      { id: 'impcorruption', tier: 1, max: 5, ru: 'Улучшенная порча', en: 'Improved Corruption', text: 'Каст Порчи −0,4/0,8/1,2/1,6/2 с.', note: 'Classic 17810…' },
      { id: 'impweakness', tier: 2, max: 3, ru: 'Улучшенное проклятие слабости', en: 'Improved Curse of Weakness', text: 'Проклятие слабости сильнее на 6/13/20%.', note: 'Classic 18179…' },
      { id: 'impdrainsoul', tier: 2, max: 2, ru: 'Улучшенное похищение души', en: 'Improved Drain Soul', text: 'Враг погиб от Похищения души — с шансом 50/100% восстановление маны +100% на 10 с, и при чтении заклинаний — 50%.', note: 'Classic 18213… (эффект 18371).' },
      { id: 'implifetap', tier: 2, max: 2, ru: 'Улучшенный жизнеотвод', en: 'Improved Life Tap', text: 'Жизнеотвод даёт на 10/20% больше маны.', note: 'Classic 18182…' },
      { id: 'impdrainlife', tier: 2, max: 5, ru: 'Улучшенное похищение жизни', en: 'Improved Drain Life', text: 'Похищение жизни забирает на 2/4/6/8/10% больше здоровья.', note: 'Classic 17804…' },
      { id: 'impagony', tier: 3, max: 3, ru: 'Улучшенное проклятие агонии', en: 'Improved Curse of Agony', text: 'Урон Проклятия агонии +2/4/6%.', note: 'Classic 18827…' },
      { id: 'felconc', tier: 3, max: 5, ru: 'Сосредоточение Скверны', en: 'Fel Concentration', text: 'Похищения жизни, маны и души с шансом 14/28/42/56/70% не сбиваются уроном.', note: 'Classic 17783…' },
      { id: 'amplify', tier: 3, max: 1, ru: 'Усиление проклятия', en: 'Amplify Curse', active: 'amplify', text: 'Следующее Проклятие слабости или агонии сильнее на 50%; перезарядка 3 мин.', classic: 'ещё и Проклятие изнеможения на 20%', note: 'Открывает «Усиление проклятия» (Classic 18288).' },
      { id: 'grimreach', tier: 4, max: 2, ru: 'Предел мрака', en: 'Grim Reach', text: 'Дальность +10/20%: враг дольше бежит к чернокнижнику.', note: 'Classic 18218/18219: дальность Колдовства.' },
      { id: 'nightfall', tier: 4, max: 2, ru: 'Сумерки', en: 'Nightfall', text: 'Порча и Похищение жизни с шансом 2/4% дают Транс Тьмы: следующая Стрела Тьмы мгновенно.', note: 'Classic 18094… (транс 17941, 10 с).' },
      { id: 'impdrainmana', tier: 4, max: 2, ru: 'Улучшенное похищение маны', en: 'Improved Drain Mana', text: '15/30% похищенной маны — урон Тьмой цели.', note: 'Classic 17864…' },
      { id: 'siphon', tier: 5, max: 1, ru: 'Вытягивание жизни', en: 'Siphon Life', active: 'siphon', text: 'Тьма: урон раз в 3 с 30 с, лечит чернокнижника на весь урон.', note: 'Открывает «Вытягивание жизни» (Classic 18265…).' },
      { id: 'exhaustion', tier: 5, max: 1, ru: 'Проклятие изнеможения', en: 'Curse of Exhaustion', req: 'amplify', active: 'exhaustion', text: 'Бег врага −10%, 12 с: идущий к чернокнижнику подходит позже; скорость ударов не меняется.', note: 'Открывает «Проклятие изнеможения» (Classic 18223).' },
      { id: 'impexhaustion', tier: 5, max: 4, ru: 'Улучшенное проклятие изнеможения', en: 'Improved Curse of Exhaustion', req: 'exhaustion', text: 'Замедление Проклятия изнеможения ещё на 5/10/15/20%.', note: 'Classic 18310… (в нашем бою любое замедление — дольше сближение).' },
      { id: 'shadowmastery', tier: 6, max: 5, ru: 'Власть над Тенями', en: 'Shadow Mastery', req: 'siphon', text: 'Урон и похищение здоровья заклинаниями Тьмы +2/4/6/8/10%.', note: 'Classic 18271…' },
      { id: 'darkpact', tier: 7, max: 1, ru: 'Темный союз', en: 'Dark Pact', active: 'darkpact', text: 'Забирает ману демона (число ранга) и отдаёт чернокнижнику.', note: 'Открывает «Темный союз» (Classic 18220…).' }
    ],
    /* Линия спутника: Порча быстрее, Похищение жизни сильнее; Усиление проклятия на 20, Вытягивание жизни на 30, Темный союз на 40. */
    line: ['impcorruption', 'impcorruption', 'impcorruption', 'impcorruption', 'impcorruption', 'impdrainlife', 'impdrainlife', 'impdrainlife', 'impdrainlife', 'impdrainlife',
      'amplify', 'impagony', 'impagony', 'impagony', 'felconc', 'nightfall', 'nightfall', 'implifetap', 'implifetap', 'suppression', 'siphon',
      'suppression', 'suppression', 'suppression', 'suppression', 'shadowmastery', 'shadowmastery', 'shadowmastery', 'shadowmastery', 'shadowmastery', 'darkpact',
      'impweakness', 'impweakness', 'impweakness', 'felconc', 'felconc', 'felconc', 'felconc'],
    apply: function (h, T) { if (T.grimreach) h.reach = 0.10 * T.grimreach; } });
  const WARLOCK_DEMO = makeTalentRules({ key: 'warlock:demo',
    tree: [
      { id: 'imphealthstone', tier: 1, max: 2, ru: 'Улучшенный камень здоровья', en: 'Improved Healthstone', text: 'Камень здоровья восстанавливает на 10/20% больше.', note: 'Classic 18692…' },
      { id: 'impimp', tier: 1, max: 3, ru: 'Улучшенный бес', en: 'Improved Imp', text: 'Огненная стрела и Огненный щит беса сильнее на 10/20/30%.', classic: 'усиливает ещё и Кровавый договор', note: 'Classic 18694… (Кровавого договора у беса нет).' },
      { id: 'demonicembrace', tier: 1, max: 5, ru: 'Демоническое облачение', en: 'Demonic Embrace', text: 'Выносливость +3/6/9/12/15%, дух −1/2/3/4/5%.', note: 'Classic 18697…' },
      { id: 'imphealthfunnel', tier: 2, max: 2, ru: 'Улучшенный канал здоровья', en: 'Improved Health Funnel', text: 'Канал здоровья передаёт на 10/20% больше.', note: 'Classic 18703…' },
      { id: 'impvoidwalker', tier: 2, max: 3, ru: 'Улучшенный демон Бездны', en: 'Improved Voidwalker', text: 'Мучение, Страдание и Поглощение теней демона Бездны сильнее на 10/20/30%.', classic: 'усиливает ещё и Жертвоприношение', note: 'Classic 18705…' },
      { id: 'felintellect', tier: 2, max: 5, ru: 'Интеллект скверны', en: 'Fel Intellect', text: 'Мана демона +3/6/9/12/15%.', note: 'Classic 18731…' },
      { id: 'impsuccubus', tier: 3, max: 3, ru: 'Улучшенный суккуб', en: 'Improved Succubus', text: 'Плеть боли суккуба сильнее на 10/20/30%, Соблазн дольше на 10/20/30%.', note: 'Classic 18754… (1.12: Улучшенный суккуб).' },
      { id: 'feldom', tier: 3, max: 1, ru: 'Господство Скверны', en: 'Fel Domination', active: 'feldom', text: 'Один призыв погибшего демона на 5,5 с быстрее и вдвое дешевле; раз за бой, в подземелье — за заход.', note: 'Открывает «Господство Скверны» (Classic 18708; перезарядка 15 мин — раз за бой, в подземелье — за заход).' },
      { id: 'felstamina', tier: 3, max: 5, ru: 'Выносливость скверны', en: 'Fel Stamina', text: 'Здоровье демона +3/6/9/12/15%.', note: 'Classic 18748…' },
      { id: 'mastersummoner', tier: 4, max: 2, ru: 'Мастер призыва', en: 'Master Summoner', req: 'feldom', text: 'Призыв демона на 2/4 с быстрее и на 20/40% дешевле.', note: 'Classic 18709…' },
      { id: 'unholypower', tier: 4, max: 5, ru: 'Нечестивая сила', en: 'Unholy Power', text: 'Урон ближнего боя демона Бездны, суккуба и охотника Скверны +4/8/12/16/20%.', note: 'Classic 18769…' },
      { id: 'impsubjugate', tier: 5, max: 5, ru: 'Улучшенное порабощение демона', en: 'Improved Subjugate Demon', text: 'Демон бьёт и читает заклинания на 2/4/6/8/10% быстрее.', classic: 'порабощённый демон меньше теряет в скорости', note: 'Classic 18821…: порабощённый демон меньше теряет в скорости.' },
      { id: 'sacrifice', tier: 5, max: 1, ru: 'Демоническое жертвоприношение', en: 'Demonic Sacrifice', active: 'sacrifice', text: 'По выбору в «Отряде» демон до боя отдан в жертву, бафф на 30 мин: бес — огонь +15%, суккуб — Тьма +15%, демон Бездны — 3% здоровья, охотник Скверны — 2% маны раз в 4 с.', note: 'Открывает «Демоническое жертвоприношение» (Classic 18788; бафф 30 мин; со Связкой души демона не отдают).' },
      { id: 'impfirestone', tier: 5, max: 2, ru: 'Улучшенный камень огня', en: 'Improved Firestone', text: 'Камень огня даёт на 15/30% больше урона.', note: 'Classic 18767, 18768.' },
      { id: 'masterdemo', tier: 6, max: 5, ru: 'Мастер-демонолог', en: 'Master Demonologist', req: 'unholypower', text: 'Пока демон жив, ему и чернокнижнику: бес — угроза −4/8/12/16/20%, демон Бездны — физический урон −2/4/6/8/10%, суккуб — урон +2/4/6/8/10%, охотник Скверны — сопротивления +0,2/0,4/0,6/0,8/1 за уровень.', note: 'Classic 23785…' },
      { id: 'soullink', tier: 7, max: 1, ru: 'Связка души', en: 'Soul Link', req: 'sacrifice', active: 'soullink', text: '30% урона по чернокнижнику берёт демон, оба наносят на 3% больше.', note: 'Открывает «Связку души» (Classic 19028): с начала боя, после призыва — заново.' },
      { id: 'impspellstone', tier: 7, max: 2, ru: 'Улучшенный камень чар', en: 'Improved Spellstone', text: 'Камень чар поглощает на 15/30% больше урона.', note: 'Classic 18774, 18775.' }
    ],
    /* Линия спутника: демон крепче и сильнее (Улучшенный бес, Интеллект и Выносливость скверны, Нечестивая сила), Мастер-демонолог с 35. */
    line: ['impimp', 'impimp', 'impimp', 'demonicembrace', 'demonicembrace', 'felintellect', 'felintellect', 'felintellect', 'felintellect', 'felintellect',
      'felstamina', 'felstamina', 'felstamina', 'felstamina', 'felstamina', 'unholypower', 'unholypower', 'unholypower', 'unholypower', 'unholypower',
      'impsuccubus', 'impsuccubus', 'impsuccubus', 'demonicembrace', 'demonicembrace', 'masterdemo', 'masterdemo', 'masterdemo', 'masterdemo', 'masterdemo',
      'imphealthfunnel', 'imphealthfunnel', 'impvoidwalker', 'impvoidwalker', 'impvoidwalker', 'demonicembrace', 'impsubjugate', 'impsubjugate', 'impsubjugate', 'impsubjugate', 'impsubjugate', 'impfirestone', 'impfirestone'],
    apply: function () {} });
  const WARLOCK_DESTRO = makeTalentRules({ key: 'warlock:destro',
    tree: [
      { id: 'impshadowbolt', tier: 1, max: 5, ru: 'Улучшенная стрела Тьмы', en: 'Improved Shadow Bolt', text: 'Крит Стрелы Тьмы: цель получает +4/8/12/16/20% урона Тьмой от 4 следующих прямых ударов, 12 с.', note: 'Classic 17793…' },
      { id: 'cataclysm', tier: 1, max: 5, ru: 'Катаклизм', en: 'Cataclysm', text: 'Заклинания Разрушения стоят на 1/2/3/4/5% маны меньше.', note: 'Classic 17778…' },
      { id: 'bane', tier: 2, max: 5, ru: 'Погибель', en: 'Bane', text: 'Каст Стрелы Тьмы и Жертвенного огня −0,1/0,2/0,3/0,4/0,5 с, Огня души −0,4/0,8/1,2/1,6/2 с.', note: 'Classic 17788…' },
      { id: 'aftermath', tier: 2, max: 5, ru: 'Последствия', en: 'Aftermath', text: 'Заклинания Разрушения с шансом 2/4/6/8/10% вдвое замедляют бег врага на 5 с.', note: 'Classic 18119…: головокружение (daze) — бег −50%.' },
      { id: 'impfirebolt', tier: 3, max: 2, ru: 'Улучшенная огненная стрела', en: 'Improved Firebolt', text: 'Каст Огненной стрелы беса −0,5/1 с.', note: 'Classic 18126…' },
      { id: 'implash', tier: 3, max: 2, ru: 'Улучшенный всплеск боли', en: 'Improved Lash of Pain', text: 'Перезарядка Плети боли суккуба −3/6 с.', note: 'Classic 18128…' },
      { id: 'devastation', tier: 3, max: 5, ru: 'Разоритель', en: 'Devastation', text: 'Шанс крита заклинаний Разрушения +1/2/3/4/5%.', note: 'Classic 18130…' },
      { id: 'shadowburn', tier: 3, max: 1, ru: 'Ожог Тьмы', en: 'Shadowburn', active: 'shadowburn', text: 'Мгновенный урон Тьмой ранга; перезарядка 15 с.', note: 'Открывает «Ожог Тьмы» (Classic 17877…; без осколка души — решение владельца 2026-12-17).' },
      { id: 'intensity', tier: 4, max: 2, ru: 'Напряжение', en: 'Intensity', text: 'Огненный ливень, Адское пламя и Огонь души с шансом 35/70% не сбиваются уроном.', note: 'Classic 18135…' },
      { id: 'destreach', tier: 4, max: 2, ru: 'Предел разрушения', en: 'Destructive Reach', text: 'Дальность +10/20%: враг дольше бежит к чернокнижнику.', note: 'Classic 17917/17918: дальность Разрушения.' },
      { id: 'impsearing', tier: 4, max: 5, ru: 'Улучшенная жгучая боль', en: 'Improved Searing Pain', text: 'Шанс крита Жгучей боли +2/4/6/8/10%.', note: 'Classic 17927…' },
      { id: 'pyroclasm', tier: 5, max: 2, ru: 'Огнесдвиг', en: 'Pyroclasm', req: 'intensity', text: 'Огненный ливень, Адское пламя и Огонь души с шансом 13/26% оглушают на 3 с.', note: 'Classic 18096…' },
      { id: 'impimmolate', tier: 5, max: 5, ru: 'Улучшенный Жертвенный огонь', en: 'Improved Immolate', text: 'Прямой урон Жертвенного огня +5/10/15/20/25%.', note: 'Classic 17815…' },
      { id: 'ruin', tier: 5, max: 1, ru: 'Разгром', en: 'Ruin', req: 'devastation', text: 'Бонус крита заклинаний Разрушения +100%.', note: 'Classic 17959…' },
      { id: 'emberstorm', tier: 6, max: 5, ru: 'Бушующее пламя', en: 'Emberstorm', text: 'Урон заклинаний огня +2/4/6/8/10%.', note: 'Classic 17954…' },
      { id: 'conflag', tier: 7, max: 1, ru: 'Поджигание', en: 'Conflagrate', req: 'impimmolate', active: 'conflag', text: 'Сжигает Жертвенный огонь на цели: урон огнём ранга; перезарядка 10 с.', note: 'Открывает «Поджигание» (Classic 17962…).' }
    ],
    /* Линия спутника: Стрела Тьмы сильнее и быстрее, Разоритель; Ожог Тьмы на 27, Разгром на 30, Поджигание на 41. */
    line: ['impshadowbolt', 'impshadowbolt', 'impshadowbolt', 'impshadowbolt', 'impshadowbolt', 'bane', 'bane', 'bane', 'bane', 'bane',
      'devastation', 'devastation', 'devastation', 'devastation', 'devastation', 'intensity', 'intensity', 'shadowburn', 'impfirebolt', 'impfirebolt',
      'ruin', 'impimmolate', 'impimmolate', 'impimmolate', 'impimmolate', 'impimmolate', 'emberstorm', 'emberstorm', 'emberstorm', 'emberstorm', 'emberstorm',
      'conflag', 'cataclysm', 'cataclysm', 'cataclysm', 'cataclysm', 'cataclysm', 'pyroclasm', 'pyroclasm',
      'impsearing', 'impsearing', 'impsearing', 'impsearing', 'impsearing', 'implash', 'implash'],
    apply: function (h, T) { if (T.destreach) h.reach = 0.10 * T.destreach; } });
  /* Маг 1.12 (Э7, владелец 2026-12-18): три дерева Classic (scripts/data/classic-mage-talents.json: Talent/TalentTab клиента 1.15.9, имена
     ruRU — Wowhead Classic). Действуют в 226-mage-classic.js (mageDmgMul, mageCritBonus, mageCritMul, mageCast, mageManaCost,
     mageClassicSetup, mageMagicSetup, mageTurn). */
  const MAGE_ARCANE = makeTalentRules({ key: 'mage:arcane',
    tree: [
      { id: 'arcsubtlety', tier: 1, max: 2, ru: 'Искусные чары', en: 'Arcane Subtlety', text: 'Сопротивление цели всем заклинаниям мага −5/10, угроза тайной магии −20/40%.', note: 'Classic 11210…' },
      { id: 'arcfocus', tier: 1, max: 5, ru: 'Средоточие чар', en: 'Arcane Focus', text: 'Шанс промаха заклинаний тайной магии −2/4/6/8/10%.', note: 'Classic 11222…' },
      { id: 'impmissiles', tier: 1, max: 5, ru: 'Улучшенный чародейский снаряд', en: 'Improved Arcane Missiles', text: 'Чародейские снаряды с шансом 20/40/60/80/100% не сбиваются уроном.', note: 'Classic 11237…' },
      { id: 'wandspec', tier: 2, max: 2, ru: 'Специализация на жезлах', en: 'Wand Specialization', text: 'Урон жезлом +13/25%.', note: 'Classic 6057…' },
      { id: 'magicabsorb', tier: 2, max: 5, ru: 'Магическое поглощение', en: 'Magic Absorption', text: 'Все сопротивления +2/4/6/8/10; полностью отражённое заклинание возвращает 1/2/3/4/5% маны.', note: 'Classic 29441…' },
      { id: 'arcconc', tier: 2, max: 5, ru: 'Чародейская сосредоточенность', en: 'Arcane Concentration', text: 'Попадание заклинанием с шансом 2/4/6/8/10% даёт Ясность мысли: следующее заклинание бесплатно.', note: 'Classic 11213… (Ясность мысли 12536).' },
      { id: 'magicattune', tier: 3, max: 2, ru: 'Магическое созвучие', en: 'Magic Attunement', text: 'Действие Усиления и Ослабления магии +25/50%.', note: 'Classic 11247…' },
      { id: 'impae', tier: 3, max: 3, ru: 'Улучшенный чародейский взрыв', en: 'Improved Arcane Explosion', text: 'Шанс крита Чародейского взрыва +2/4/6%.', note: 'Classic 11242…' },
      { id: 'arcresil', tier: 3, max: 1, ru: 'Чародейская стойкость', en: 'Arcane Resilience', text: 'Броня +50% интеллекта.', note: 'Classic 28574' },
      { id: 'impmanashield', tier: 4, max: 2, ru: 'Улучшенный щит маны', en: 'Improved Mana Shield', text: 'Щит маны тратит на 10/20% меньше маны за единицу урона.', note: 'Classic 11252…' },
      { id: 'impcounter', tier: 4, max: 2, ru: 'Улучшенная Антимагия', en: 'Improved Counterspell', text: 'Антимагия с шансом 50/100% накладывает немоту на 4 с после запрета школы.', note: 'Classic 11255…: немота 4 с. В Classic она идёт вместе с запретом школы на 10 с; у врагов игры одна школа, поэтому немота начинается после запрета.' },
      { id: 'arcmed', tier: 4, max: 3, ru: 'Чародейская медитация', en: 'Arcane Meditation', text: '5/10/15% восполнения маны продолжается при чтении заклинаний.', note: 'Classic 18462…' },
      { id: 'pom', tier: 5, max: 1, ru: 'Присутствие разума', en: 'Presence of Mind', active: 'pom', text: 'Следующее заклинание с чтением меньше 10 с — мгновенно; перезарядка 3 мин.', note: 'Открывает «Присутствие разума» (Classic 12043).' },
      { id: 'arcmind', tier: 5, max: 5, ru: 'Чародейский ум', en: 'Arcane Mind', req: 'arcresil', text: 'Запас маны +2/4/6/8/10%.', note: 'Classic 11232…' },
      { id: 'arcinstab', tier: 6, max: 3, ru: 'Магическая нестабильность', en: 'Arcane Instability', req: 'pom', text: 'Урон и шанс крита заклинаний +1/2/3%.', note: 'Classic 15058…' },
      { id: 'arcpower', tier: 7, max: 1, ru: 'Мощь тайной магии', en: 'Arcane Power', req: 'arcinstab', active: 'arcpower', text: 'Заклинания 15 с наносят на 30% больше урона и стоят на 30% больше маны; перезарядка 3 мин.', note: 'Открывает «Мощь тайной магии» (Classic 12042).' }
    ],
    /* Линия спутника: Средоточие чар и Улучшенный чародейский снаряд, Ясность мысли; Присутствие разума на 30, Мощь тайной магии на 41. */
    line: ['arcfocus', 'arcfocus', 'arcfocus', 'arcfocus', 'arcfocus', 'impmissiles', 'impmissiles', 'impmissiles', 'impmissiles', 'impmissiles',
      'arcconc', 'arcconc', 'arcconc', 'arcconc', 'arcconc', 'arcresil', 'impae', 'impae', 'impae', 'arcmed', 'pom',
      'arcmind', 'arcmind', 'arcmind', 'arcmind', 'arcinstab', 'arcinstab', 'arcinstab', 'arcmind', 'arcmed', 'arcmed', 'arcpower',
      'arcsubtlety', 'arcsubtlety', 'magicabsorb', 'magicabsorb', 'magicabsorb', 'magicabsorb', 'magicabsorb', 'wandspec', 'wandspec'],
    apply: function () {} });
  const MAGE_FIRE = makeTalentRules({ key: 'mage:fire',
    tree: [
      { id: 'impfireball', tier: 1, max: 5, ru: 'Улучшенный огненный шар', en: 'Improved Fireball', text: 'Чтение Огненного шара −0,1/0,2/0,3/0,4/0,5 с.', note: 'Classic 11069…' },
      { id: 'impact', tier: 1, max: 5, ru: 'Сотрясение', en: 'Impact', text: 'Заклинания огня с шансом 2/4/6/8/10% оглушают цель на 2 с.', note: 'Classic 11103… (оглушение 12355).' },
      { id: 'ignite', tier: 2, max: 5, ru: 'Воспламенение', en: 'Ignite', text: 'Крит заклинанием огня поджигает цель: ещё 8/16/24/32/40% урона за 4 с.', note: 'Classic 11119… (горение 12654).' },
      { id: 'flamethrowing', tier: 2, max: 2, ru: 'Метание пламени', en: 'Flame Throwing', text: 'Дальность +3/6 м: враг дольше бежит к магу.', note: 'Classic 11100/12353: дальность Огня +3/6 ярдов.' },
      { id: 'impfireblast', tier: 2, max: 3, ru: 'Улучшенный огненный взрыв', en: 'Improved Fire Blast', text: 'Перезарядка Огненного взрыва −0,5/1/1,5 с.', note: 'Classic 11078…' },
      { id: 'incinerate', tier: 3, max: 2, ru: 'Испепеление', en: 'Incinerate', text: 'Шанс крита Огненного взрыва и Ожога +2/4%.', note: 'Classic 18459…' },
      { id: 'impflamestrike', tier: 3, max: 3, ru: 'Улучшенный огненный столб', en: 'Improved Flamestrike', text: 'Шанс крита Огненного столба +5/10/15%.', note: 'Classic 11108…' },
      { id: 'pyroblast', tier: 3, max: 1, ru: 'Огненная глыба', en: 'Pyroblast', active: 'pyroblast', text: 'Чтение 6 с: большой урон огнём ранга и горение 12 с.', note: 'Открывает «Огненную глыбу» (Classic 11366…).' },
      { id: 'burningsoul', tier: 3, max: 2, ru: 'Пылающая душа', en: 'Burning Soul', text: 'Заклинания огня с шансом 35/70% не сбиваются уроном; угроза огня −15/30%.', note: 'Classic 11083…' },
      { id: 'impscorch', tier: 4, max: 3, ru: 'Улучшенный ожог', en: 'Improved Scorch', text: 'Ожог с шансом 33/66/100% даёт Уязвимость к огню: +3% урона огнём за слой, до 5, 30 с.', note: 'Classic 11095… (Уязвимость к огню 22959).' },
      { id: 'impfireward', tier: 4, max: 2, ru: 'Улучшенная защита от огня', en: 'Improved Fire Ward', text: 'Пока действует Защита от огня, заклинания огня с шансом 10/20% отражаются.', note: 'Classic 11094…' },
      { id: 'masterelements', tier: 4, max: 3, ru: 'Повелитель Стихий', en: 'Master of Elements', text: 'Крит заклинанием огня или льда возвращает 10/20/30% его цены.', note: 'Classic 29074…' },
      { id: 'critmass', tier: 5, max: 3, ru: 'Критическая масса', en: 'Critical Mass', text: 'Шанс крита заклинаний огня +2/4/6%.', note: 'Classic 11115…' },
      { id: 'blastwave', tier: 5, max: 1, ru: 'Взрывная волна', en: 'Blast Wave', req: 'pyroblast', active: 'blastwave', text: 'Урон огнём ранга врагам рядом, бег −50% на 6 с; перезарядка 45 с.', note: 'Открывает «Взрывную волну» (Classic 11113…).' },
      { id: 'firepower', tier: 6, max: 5, ru: 'Сила огня', en: 'Fire Power', text: 'Урон заклинаний огня +2/4/6/8/10%.', note: 'Classic 11124…' },
      { id: 'combustion', tier: 7, max: 1, ru: 'Возгорание', en: 'Combustion', req: 'critmass', active: 'combustion', text: 'Каждое попадание огнём +10% к шансу крита огня, до 3 критов; перезарядка 3 мин.', note: 'Открывает «Возгорание» (Classic 11129).' }
    ],
    /* Линия спутника: Огненный шар быстрее, Воспламенение; Огненная глыба на 33, Возгорание на 40, Взрывная волна на 41. */
    line: ['impfireball', 'impfireball', 'impfireball', 'impfireball', 'impfireball', 'ignite', 'ignite', 'ignite', 'ignite', 'ignite',
      'impfireblast', 'impfireblast', 'impfireblast', 'incinerate', 'incinerate', 'impscorch', 'impscorch', 'impscorch', 'masterelements', 'masterelements',
      'critmass', 'critmass', 'critmass', 'pyroblast', 'impflamestrike', 'firepower', 'firepower', 'firepower', 'firepower', 'firepower', 'combustion', 'blastwave',
      'impact', 'impact', 'impact', 'impact', 'impact', 'masterelements', 'burningsoul', 'burningsoul', 'impflamestrike', 'impflamestrike'],
    apply: function (h, T) { if (T.flamethrowing) h.reach = 3 * T.flamethrowing / APPROACH.range; } });
  const MAGE_FROST = makeTalentRules({ key: 'mage:frost',
    tree: [
      { id: 'frostwarding', tier: 1, max: 2, ru: 'Защита от льда', en: 'Frost Warding', text: 'Броня и сопротивление Морозного и Ледяного доспеха +15/30%; Защита от магии льда с шансом 10/20% отражает лёд.', note: 'Classic 11189…' },
      { id: 'impfrostbolt', tier: 1, max: 5, ru: 'Улучшенная ледяная стрела', en: 'Improved Frostbolt', text: 'Чтение Ледяной стрелы −0,1/0,2/0,3/0,4/0,5 с.', note: 'Classic 11070…' },
      { id: 'elemprecision', tier: 1, max: 3, ru: 'Точность стихии', en: 'Elemental Precision', text: 'Шанс промаха заклинаний огня и льда −2/4/6%.', note: 'Classic 29438…' },
      { id: 'iceshards', tier: 2, max: 5, ru: 'Ледяные осколки', en: 'Ice Shards', text: 'Бонус крита заклинаний льда +20/40/60/80/100%.', note: 'Classic 11207…' },
      { id: 'frostbite', tier: 2, max: 3, ru: 'Обморожение', en: 'Frostbite', text: 'Замедление заклинанием льда с шансом 5/10/15% замораживает цель на 5 с.', note: 'Classic 11071… (Обморожение 12494).' },
      { id: 'impfrostnova', tier: 2, max: 2, ru: 'Улучшенное кольцо льда', en: 'Improved Frost Nova', text: 'Перезарядка Кольца льда −2/4 с.', note: 'Classic 11165…' },
      { id: 'permafrost', tier: 2, max: 3, ru: 'Вечная мерзлота', en: 'Permafrost', text: 'Замедления льдом дольше на 1/2/3 с и сильнее на 4/7/10%.', note: 'Classic 11175…' },
      { id: 'piercingice', tier: 3, max: 3, ru: 'Пронзающий лед', en: 'Piercing Ice', text: 'Урон заклинаний льда +2/4/6%.', note: 'Classic 11151…' },
      { id: 'coldsnap', tier: 3, max: 1, ru: 'Холодная хватка', en: 'Cold Snap', active: 'coldsnap', text: 'Завершает перезарядку заклинаний льда; перезарядка 10 мин.', note: 'Открывает «Холодную хватку» (Classic 12472; 10 мин — раз за бой).' },
      { id: 'impblizzard', tier: 3, max: 3, ru: 'Улучшенная снежная буря', en: 'Improved Blizzard', text: 'Снежная буря замедляет бег целей на 30/50/65%.', note: 'Classic 11185… (замедление 12484…).' },
      { id: 'arcticreach', tier: 4, max: 2, ru: 'Предел льда', en: 'Arctic Reach', text: 'Дальность +10/20%: враг дольше бежит к магу.', note: 'Classic 16757/16758: дальность Ледяной стрелы и Снежной бури; радиусов в игре нет.' },
      { id: 'frostchanneling', tier: 4, max: 3, ru: 'Направленная сила льда', en: 'Frost Channeling', text: 'Заклинания льда дешевле на 5/10/15%, угроза −10/20/30%.', note: 'Classic 11160…' },
      { id: 'shatter', tier: 4, max: 5, ru: 'Обледенение', en: 'Shatter', req: 'impfrostnova', text: 'Шанс крита заклинаний по замороженной цели +10/20/30/40/50%.', note: 'Classic 11170…' },
      { id: 'iceblock', tier: 5, max: 1, ru: 'Ледяная глыба', en: 'Ice Block', active: 'iceblock', text: '10 с неуязвимости, маг не действует; ниже 20% здоровья под ударами, раз за бой.', note: 'Открывает «Ледяную глыбу» (Classic 11958; 5 мин — раз за бой, в подземелье — за заход).' },
      { id: 'impcone', tier: 5, max: 3, ru: 'Улучшенный конус холода', en: 'Improved Cone of Cold', text: 'Урон Конуса холода +15/25/35%.', note: 'Classic 11190…' },
      { id: 'winterschill', tier: 6, max: 5, ru: 'Зимняя стужа', en: "Winter's Chill", text: 'Заклинание льда с шансом 20/40/60/80/100%: +2% к шансу крита льдом по цели за слой, до 5, 15 с.', note: 'Classic 11180… (Зимняя стужа 12579).' },
      { id: 'icebarrier', tier: 7, max: 1, ru: 'Ледяная преграда', en: 'Ice Barrier', req: 'iceblock', active: 'icebarrier', text: 'Щит на число ранга, 1 мин; пока он держится, чтение не сбивается. Перезарядка 30 с.', note: 'Открывает «Ледяную преграду» (Classic 11426…).' }
    ],
    /* Линия спутника: Ледяная стрела быстрее, Ледяные осколки, Пронзающий лед; Обледенение с 28, Ледяная глыба на 34, Ледяная преграда на 43. */
    line: ['impfrostbolt', 'impfrostbolt', 'impfrostbolt', 'impfrostbolt', 'impfrostbolt', 'elemprecision', 'elemprecision', 'elemprecision', 'iceshards', 'iceshards',
      'iceshards', 'iceshards', 'iceshards', 'piercingice', 'piercingice', 'piercingice', 'impfrostnova', 'impfrostnova', 'shatter', 'shatter',
      'shatter', 'shatter', 'shatter', 'coldsnap', 'iceblock', 'impcone', 'impcone', 'impcone', 'winterschill', 'winterschill',
      'winterschill', 'winterschill', 'winterschill', 'icebarrier', 'frostbite', 'frostbite', 'frostbite', 'permafrost', 'permafrost', 'permafrost',
      'frostchanneling', 'frostchanneling', 'frostchanneling', 'impblizzard', 'impblizzard', 'impblizzard', 'frostwarding', 'frostwarding'],
    apply: function (h, T) { if (T.arcticreach) h.reach = 0.10 * T.arcticreach; } });
  /* Разбойник 1.12 (Э7): три ветки Classic (scripts/data/classic-rogue-talents.json); действие — 224-rogue-classic.js. */
  const ROGUE_COMBAT = makeTalentRules({ key: 'rogue:combat',
    tree: [
      { id: 'impgouge', tier: 1, max: 3, ru: 'Улучшенный парализующий удар', en: 'Improved Gouge', text: 'Парализующий удар дольше на 0,5/1/1,5 с.', note: 'Classic 13741….' },
      { id: 'impsinister', tier: 1, max: 2, ru: 'Улучшенный коварный удар', en: 'Improved Sinister Strike', text: 'Коварный удар дешевле на 3/5 энергии.', note: 'Classic 13732….' },
      { id: 'reflexes', tier: 1, max: 5, ru: 'Молниеносные рефлексы', en: 'Lightning Reflexes', text: 'Уклонение +1/2/3/4/5%.', note: 'Classic 13712….' },
      { id: 'impbackstab', tier: 2, max: 3, ru: 'Улучшенный удар в спину', en: 'Improved Backstab', text: 'Шанс крита Удара в спину +10/20/30%.', note: 'Classic 13733….' },
      { id: 'deflection', tier: 2, max: 5, ru: 'Отражение', en: 'Deflection', text: 'Парирование +1/2/3/4/5%.', note: 'Classic 13713….' },
      { id: 'precision', tier: 2, max: 5, ru: 'Точность', en: 'Precision', text: 'Меткость ближнего боя +1/2/3/4/5%.', note: 'Classic 13705….' },
      { id: 'endurance', tier: 3, max: 2, ru: 'Закалка', en: 'Endurance', text: 'Перезарядка Спринта и Ускользания −45/90 с.', note: 'Classic 13742….' },
      { id: 'riposte', tier: 3, max: 1, ru: 'Ответный удар', en: 'Riposte', req: 'deflection', active: 'riposte', text: 'После парирования: 150% урона оружия, цель разоружена на 6 с.', note: 'Открывает «Ответный удар» (Classic 14251).' },
      { id: 'impsprint', tier: 3, max: 2, ru: 'Улучшенный спринт', en: 'Improved Sprint', text: 'Спринт с вероятностью 50/100% снимает корни и замедление.', note: 'Classic 13743, 13875.' },
      { id: 'impkick', tier: 4, max: 2, ru: 'Улучшенный пинок', en: 'Improved Kick', text: 'Пинок с шансом 50/100% накладывает немоту на 2 с после запрета школы.', note: 'Classic 13754/13867. Немота после запрета — как у Удара щитом и Антимагии (владелец 2026-12-23).' },
      { id: 'daggerspec', tier: 4, max: 5, ru: 'Специализация на кинжалах', en: 'Dagger Specialization', text: 'Шанс крита с кинжалом +1/2/3/4/5%.', note: 'Classic 13706….' },
      { id: 'dualspec', tier: 4, max: 5, ru: 'Специализация на бое двумя оружиями', en: 'Dual Wield Specialization', req: 'precision', text: 'Урон второй руки +10/20/30/40/50%.', note: 'Classic 13715….' },
      { id: 'macespec', tier: 5, max: 5, ru: 'Специализация на ударном оружии', en: 'Mace Specialization', text: 'Навык дробящего оружия +1/2/3/4/5; удар им с шансом 1/2/3/4/6% оглушает на 3 с.', note: 'Classic 13709….' },
      { id: 'flurry', tier: 5, max: 1, ru: 'Шквал клинков', en: 'Blade Flurry', active: 'flurry', text: '15 с белые удары на 20% чаще, каждый удар задевает второго врага; перезарядка 2 мин.', note: 'Открывает «Шквал клинков» (Classic 13877).' },
      { id: 'swordspec', tier: 5, max: 5, ru: 'Специализация на владении мечами', en: 'Sword Specialization', text: 'Удар мечом с шансом 1/2/3/4/5% даёт ещё один.', note: 'Classic 13960….' },
      { id: 'fistspec', tier: 5, max: 5, ru: 'Специализация на кулачном оружии', en: 'Fist Weapon Specialization', text: 'Шанс крита с кистевым оружием +1/2/3/4/5%.', note: 'Classic 13707….' },
      { id: 'expertise', tier: 6, max: 2, ru: 'Оружейное мастерство', en: 'Weapon Expertise', req: 'flurry', text: 'Навык мечей, кистевого оружия и кинжалов +3/5 (меткость +0,3/0,5%).', note: 'Classic 30919….' },
      { id: 'aggression', tier: 6, max: 3, ru: 'Агрессивность', en: 'Aggression', text: 'Урон Коварного удара и Потрошения +2/4/6%.', note: 'Classic 18427….' },
      { id: 'adrenaline', tier: 7, max: 1, ru: 'Выброс адреналина', en: 'Adrenaline Rush', active: 'adrenaline', text: '15 с энергия восстанавливается вдвое быстрее; перезарядка 5 мин.', note: 'Открывает «Выброс адреналина» (Classic 13750).' }
    ],
    /* Линия спутника: Точность, Бой двумя оружиями; Шквал клинков на 30, Агрессивность, Выброс адреналина на 40; дальше — Отражение, Ответный удар и оружие. */
    line: ['impsinister', 'impsinister', 'reflexes', 'reflexes', 'reflexes', 'precision', 'precision', 'precision', 'precision', 'precision',
      'reflexes', 'reflexes', 'impgouge', 'impgouge', 'impgouge', 'dualspec', 'dualspec', 'dualspec', 'dualspec', 'dualspec',
      'flurry', 'deflection', 'deflection', 'deflection', 'deflection', 'expertise', 'expertise', 'aggression', 'aggression', 'aggression',
      'adrenaline', 'deflection', 'riposte', 'swordspec', 'swordspec', 'swordspec', 'swordspec', 'swordspec', 'macespec', 'macespec',
      'macespec', 'macespec', 'macespec', 'daggerspec', 'daggerspec', 'daggerspec', 'daggerspec', 'daggerspec', 'impbackstab', 'impbackstab',
      'impbackstab'],
    apply: function (h, T) {
      h.dodgeBase = (h.dodgeBase || 0) + 0.01 * (T.reflexes || 0); h.parryBase = (h.parryBase || 0) + 0.01 * (T.deflection || 0);
      const w = h.classic && h.classic.main, skill = T.expertise && w && ROGUE_CLASSIC.expertTypes.indexOf(w.kind || w.type) !== -1 ? ROGUE_CLASSIC.expertise[T.expertise - 1] : 0;
      if (T.macespec && w && w.kind === 'mace') { h.classic.main = Object.assign({}, w, { skill: (w.skill || 0) + T.macespec }); h.classic.gear = Object.assign({}, h.classic.gear, { weaponSkill: gearOf(h, 'weaponSkill') || {} }); }
      h.hitBonus = (h.hitBonus || 0) + 0.01 * (T.precision || 0) + 0.001 * skill; /* 1 навыка — 0,1% промаха (CLASSIC.meleeMissChance) */
    } });
  const ROGUE_ASSN = makeTalentRules({ key: 'rogue:assn',
    tree: [
      { id: 'impeviscerate', tier: 1, max: 3, ru: 'Улучшенное потрошение', en: 'Improved Eviscerate', text: 'Урон Потрошения +5/10/15%.', note: 'Classic 14162….' },
      { id: 'remorseless', tier: 1, max: 2, ru: 'Беспощадные атаки', en: 'Remorseless Attacks', text: 'После убийства врага, 20 с: +20/40% к шансу крита следующего Коварного удара, Удара в спину, Внезапного или Призрачного удара.', note: 'Classic 14144….' },
      { id: 'malice', tier: 1, max: 5, ru: 'Злоба', en: 'Malice', text: 'Шанс крита +1/2/3/4/5%.', note: 'Classic 14138….' },
      { id: 'ruthlessness', tier: 2, max: 3, ru: 'Жестокость', en: 'Ruthlessness', text: 'Завершающий удар с шансом 20/40/60% даёт 1 приём в серии.', note: 'Classic 14156….' },
      { id: 'murder', tier: 2, max: 2, ru: 'Убийство', en: 'Murder', text: 'Урон по гуманоидам, великанам, животным и драконам +1/2%.', note: 'Classic 14158….' },
      { id: 'impslice', tier: 2, max: 3, ru: 'Улучшенная мясорубка', en: 'Improved Slice and Dice', text: 'Мясорубка дольше на 15/30/45%.', note: 'Classic 14165….' },
      { id: 'relentless', tier: 3, max: 1, ru: 'Неослабевающие удары', en: 'Relentless Strikes', text: 'Завершающий удар возвращает 25 энергии с шансом 20% за каждый приём серии.', note: 'Classic 14179.' },
      { id: 'impexpose', tier: 3, max: 2, ru: 'Улучшенное ослабление доспеха', en: 'Improved Expose Armor', text: 'Ослабление доспеха сильнее на 25/50%.', note: 'Classic 14168….' },
      { id: 'lethality', tier: 3, max: 5, ru: 'Смертоносность', en: 'Lethality', req: 'malice', text: 'Бонус крита Коварного, Парализующего, Призрачного удара, Удара в спину и Кровоизлияния +6/12/18/24/30%.', note: 'Classic 14128….' },
      { id: 'vilepoisons', tier: 4, max: 5, ru: 'Тлетворные яды', en: 'Vile Poisons', text: 'Урон ядов +4/8/12/16/20%.', classic: 'яды ещё и труднее рассеять', note: 'Classic: и шанс, что яд не рассеют (враги игры яды не снимают) (Classic 16513…).' },
      { id: 'imppoisons', tier: 4, max: 5, ru: 'Улучшенные яды', en: 'Improved Poisons', text: 'Шанс ядов +2/4/6/8/10%.', note: 'Classic 14113….' },
      { id: 'coldblood', tier: 5, max: 1, ru: 'Хладнокровие', en: 'Cold Blood', active: 'coldblood', text: 'Следующий Коварный удар, Удар в спину, Внезапный удар или Потрошение — критический; перезарядка 3 мин.', note: 'Открывает «Хладнокровие» (Classic 14177).' },
      { id: 'impkidney', tier: 5, max: 3, ru: 'Улучшенный удар по почкам', en: 'Improved Kidney Shot', text: 'Цель под Ударом по почкам получает на 3/6/9% больше урона от всех.', note: 'Classic 14174….' },
      { id: 'sealfate', tier: 6, max: 5, ru: 'Печать судьбы', en: 'Seal Fate', req: 'coldblood', text: 'Крит удара, дающего приёмы серии, с шансом 20/40/60/80/100% даёт ещё один.', note: 'Classic 14186….' },
      { id: 'vigor', tier: 7, max: 1, ru: 'Неутомимость', en: 'Vigor', text: 'Запас энергии +10.', note: 'Classic 14983.' }
    ],
    /* Линия спутника (кинжалы): Злоба, Смертоносность, Тлетворные яды; Хладнокровие на 30, Печать судьбы, Неутомимость на 40; дальше — Улучшенные яды и завершающие. */
    line: ['malice', 'malice', 'malice', 'malice', 'malice', 'ruthlessness', 'ruthlessness', 'ruthlessness', 'murder', 'murder',
      'relentless', 'lethality', 'lethality', 'lethality', 'lethality', 'vilepoisons', 'vilepoisons', 'vilepoisons', 'vilepoisons', 'lethality',
      'coldblood', 'vilepoisons', 'imppoisons', 'imppoisons', 'imppoisons', 'sealfate', 'sealfate', 'sealfate', 'sealfate', 'sealfate',
      'vigor', 'imppoisons', 'imppoisons', 'impkidney', 'impkidney', 'impkidney', 'impeviscerate', 'impeviscerate', 'impeviscerate', 'remorseless',
      'remorseless', 'impslice', 'impslice', 'impslice', 'impexpose', 'impexpose'],
    apply: function (h, T) { h.crit += 0.01 * (T.malice || 0); if (T.vigor) { h.maxEnergy += 10; h.energy = h.maxEnergy; } } });
  const ROGUE_SUBT = makeTalentRules({ key: 'rogue:subt',
    tree: [
      { id: 'deception', tier: 1, max: 5, ru: 'Мастер маскировки', en: 'Master of Deception', text: 'Враг реже замечает разбойника в начале боя: шанс меньше на 20/40/60/80/100%.', note: 'Classic 13958…: врагам труднее заметить незаметного.' },
      { id: 'opportunity', tier: 1, max: 5, ru: 'Правильный момент', en: 'Opportunity', text: 'Урон Удара в спину, Гарроты и Внезапного удара +4/8/12/16/20%.', note: 'Classic 14057….' },
      { id: 'sleight', tier: 2, max: 2, ru: 'Ловкость рук', en: 'Sleight of Hand', text: 'Шанс крита по разбойнику −1/2%, Ложный выпад сильнее на 10/20%.', note: 'Classic 30892….' },
      { id: 'elusiveness', tier: 2, max: 2, ru: 'Неуловимость', en: 'Elusiveness', text: 'Перезарядка Исчезновения и Ослепления −45/90 с.', note: 'Classic 13981….' },
      { id: 'camouflage', tier: 2, max: 5, ru: 'Камуфляж', en: 'Camouflage', text: 'Скорость в незаметности +3/6/9/12/15%.', note: 'Действует на карте, когда включён путь в незаметности («Отряд»); в бою — нет (Classic 13975…).' },
      { id: 'initiative', tier: 3, max: 3, ru: 'Инициатива', en: 'Initiative', text: 'Внезапный удар, Гаррота и Подлый трюк с шансом 25/50/75% дают ещё 1 приём в серии.', note: 'Classic 13976….' },
      { id: 'ghostlystrike', tier: 3, max: 1, ru: 'Призрачный удар', en: 'Ghostly Strike', active: 'ghostlystrike', text: '125% урона оружия, +15% к уклонению на 7 с; перезарядка 20 с.', note: 'Открывает «Призрачный удар» (Classic 14278).' },
      { id: 'impambush', tier: 3, max: 3, ru: 'Улучшенный внезапный удар', en: 'Improved Ambush', text: 'Шанс крита Внезапного удара +15/30/45%.', note: 'Classic 14079….' },
      { id: 'setup', tier: 4, max: 3, ru: 'Выучка', en: 'Setup', text: 'Уклонившись от удара или устояв против заклинания, разбойник с шансом 15/30/45% получает приём серии на свою цель.', note: 'Classic 13983….' },
      { id: 'impsap', tier: 4, max: 3, ru: 'Улучшенное ошеломление', en: 'Improved Sap', text: 'После Ошеломления разбойник с шансом 30/60/90% остаётся незаметным.', note: 'Classic 14076….' },
      { id: 'serrated', tier: 4, max: 3, ru: 'Зазубренные клинки', en: 'Serrated Blades', text: 'Атаки не видят часть брони (по уровню), Рваная рана сильнее на 10/20/30%.', note: 'Classic 14171….' },
      { id: 'senses', tier: 5, max: 2, ru: 'Обостренные чувства', en: 'Heightened Senses', text: 'Шанс попасть по разбойнику заклинанием или выстрелом −2/4%.', classic: 'разбойник ещё и лучше замечает скрытых врагов', note: 'Classic 30894…; незаметных врагов в игре нет.' },
      { id: 'preparation', tier: 5, max: 1, ru: 'Подготовка', en: 'Preparation', active: 'preparation', text: 'Завершает перезарядку остальных умений разбойника; перезарядка 10 мин.', note: 'Открывает «Подготовку» (Classic 14185).' },
      { id: 'dirtydeeds', tier: 5, max: 2, ru: 'Грязные делишки', en: 'Dirty Deeds', text: 'Подлый трюк и Гаррота дешевле на 10/20 энергии.', note: 'Classic 14082….' },
      { id: 'hemorrhage', tier: 5, max: 1, ru: 'Кровоизлияние', en: 'Hemorrhage', req: 'serrated', active: 'hemorrhage', text: 'Удар оружием, 1 приём в серии; физические удары по цели сильнее на число ранга — 30 зарядов, 15 с.', note: 'Открывает «Кровоизлияние» (Classic 16511).' },
      { id: 'deadliness', tier: 6, max: 5, ru: 'Убойная сила', en: 'Deadliness', text: 'Сила атаки +2/4/6/8/10%.', note: 'Classic 30902….' },
      { id: 'premeditation', tier: 7, max: 1, ru: 'Умысел', en: 'Premeditation', req: 'preparation', active: 'premeditation', text: 'Из незаметности: 2 приёма серии на цель; перезарядка 2 мин.', note: 'Открывает «Умысел» (Classic 14183).' }
    ],
    /* Линия спутника (кинжалы): Правильный момент, Инициатива, Улучшенный внезапный удар; Подготовка на 30, Кровоизлияние, Убойная сила, Умысел на 40. */
    line: ['opportunity', 'opportunity', 'opportunity', 'opportunity', 'opportunity', 'elusiveness', 'elusiveness', 'sleight', 'sleight', 'camouflage',
      'ghostlystrike', 'initiative', 'initiative', 'initiative', 'impambush', 'serrated', 'serrated', 'serrated', 'impambush', 'impambush',
      'preparation', 'hemorrhage', 'dirtydeeds', 'dirtydeeds', 'setup', 'deadliness', 'deadliness', 'deadliness', 'deadliness', 'deadliness',
      'premeditation', 'setup', 'setup', 'senses', 'senses', 'impsap', 'impsap', 'impsap', 'camouflage', 'camouflage',
      'camouflage', 'camouflage', 'deception', 'deception', 'deception', 'deception', 'deception'],
    apply: function (h, T) { h.critCut = 0.01 * (T.sleight || 0); h.spellMiss = 0.02 * (T.senses || 0); if (T.deadliness && h.classic) h.classic.ap *= 1 + 0.02 * T.deadliness; } });
  /* Друид 1.12 (Э7): ветки Баланс (tab 283) и Исцеление (282), scripts/data/classic-druid-talents.json; действие — 223-druid-classic.js. */
  const DRUID_BALANCE = makeTalentRules({ key: 'druid:balance',
    tree: [
      { id: 'impwrath', tier: 1, max: 5, ru: 'Улучшенный гнев', en: 'Improved Wrath', text: 'Чтение Гнева быстрее на 0,1/0,2/0,3/0,4/0,5 с.', note: 'Classic 16814….' },
      { id: 'natgrasp', tier: 1, max: 1, ru: 'Природный захват', en: "Nature's Grasp", active: 'natgrasp', text: '45 с: ударивший друида с шансом 35% опутан Гневом деревьев, 1 заряд; перезарядка 1 мин.', note: 'Открывает «Природный захват» (Classic 16689).' },
      { id: 'impnatgrasp', tier: 1, max: 4, ru: 'Улучшенный природный захват', en: "Improved Nature's Grasp", req: 'natgrasp', text: 'Шанс Природного захвата +15/30/45/65%.', note: 'Classic 17245….' },
      { id: 'improots', tier: 2, max: 3, ru: 'Улучшенный гнев деревьев', en: 'Improved Entangling Roots', text: 'Удары с шансом 40/70/100% не задерживают чтение Гнева деревьев.', note: 'Classic 16918….' },
      { id: 'impmoonfire', tier: 2, max: 5, ru: 'Улучшенный лунный огонь', en: 'Improved Moonfire', text: 'Урон и шанс крита Лунного огня +2/4/6/8/10%.', note: 'Classic 16821….' },
      { id: 'natweapons', tier: 2, max: 5, ru: 'Природное оружие', en: 'Natural Weapons', text: 'Урон ударов оружием +2/4/6/8/10%.', note: 'Classic 16902….' },
      { id: 'natshape', tier: 2, max: 3, ru: 'Прирожденный оборотень', en: 'Natural Shapeshifter', text: 'Мана смены облика −10/20/30%.', note: 'Classic 16833….' },
      { id: 'impthorns', tier: 3, max: 3, ru: 'Улучшенные шипы', en: 'Improved Thorns', text: 'Урон Шипов +25/50/75%.', note: 'Classic 16836….' },
      { id: 'omen', tier: 3, max: 1, ru: 'Знамение ясности', en: 'Omen of Clarity', req: 'natweapons', text: 'Удар оружием может дать Ясность мысли: следующее заклинание бесплатно, 15 с.', note: '2 срабатывания в минуту времени ударов (Classic 16864, MaNGOS spell_proc_event).' },
      { id: 'natreach', tier: 3, max: 2, ru: 'Предел сил Природы', en: "Nature's Reach", text: 'Дальность +10/20%: враг дольше бежит к друиду.', note: 'Classic: дальность заклинаний Баланса +10/20%; в бою без координат — как Досягаемость жреца (Classic 16819…).' },
      { id: 'vengeance', tier: 4, max: 5, ru: 'Отмщение', en: 'Vengeance', req: 'impmoonfire', text: 'Бонус крита Звездного огня, Лунного огня и Гнева +20/40/60/80/100%.', note: 'Classic 16909….' },
      { id: 'impstarfire', tier: 4, max: 5, ru: 'Улучшенный звездный огонь', en: 'Improved Starfire', text: 'Чтение Звездного огня быстрее на 0,1/0,2/0,3/0,4/0,5 с, шанс 3/6/9/12/15% оглушить на 3 с.', note: 'Classic 16850….' },
      { id: 'natgrace', tier: 5, max: 1, ru: 'Благоволение природы', en: "Nature's Grace", text: 'После крита заклинанием следующее читается на 0,5 с быстрее.', note: 'Classic 16880.' },
      { id: 'moonglow', tier: 5, max: 3, ru: 'Лунное сияние', en: 'Moonglow', text: 'Мана Лунного и Звездного огня, Гнева, Целительного прикосновения, Восстановления и Омоложения −3/6/9%.', note: 'Classic 16845….' },
      { id: 'moonfury', tier: 6, max: 5, ru: 'Лунное неистовство', en: 'Moonfury', req: 'natgrace', text: 'Урон Звездного огня, Лунного огня и Гнева +2/4/6/8/10%.', note: 'Classic 16896….' },
      { id: 'moonkin', tier: 7, max: 1, ru: 'Облик лунного совуха', en: 'Moonkin Form', active: 'moonkin', text: 'Броня вещей +360%, крит заклинаний отряда +3%; доступны только заклинания Баланса.', note: 'Открывает «Облик лунного совуха» (Classic 24858).' }
    ],
    /* Линия спутника: Гнев и Лунный огонь, Отмщение, Благоволение природы на 30, Лунное неистовство, Облик лунного совуха на 40. */
    line: ['impwrath', 'impwrath', 'impwrath', 'impwrath', 'impwrath', 'impmoonfire', 'impmoonfire', 'impmoonfire', 'impmoonfire', 'impmoonfire',
      'natreach', 'natreach', 'improots', 'improots', 'improots', 'vengeance', 'vengeance', 'vengeance', 'vengeance', 'vengeance',
      'natgrace', 'moonglow', 'moonglow', 'moonglow', 'impstarfire', 'moonfury', 'moonfury', 'moonfury', 'moonfury', 'moonfury',
      'moonkin', 'impstarfire', 'impstarfire', 'impstarfire', 'impstarfire', 'natweapons', 'natweapons', 'natweapons', 'natweapons', 'natweapons',
      'natgrasp', 'impnatgrasp', 'impnatgrasp', 'impnatgrasp', 'impnatgrasp', 'natshape', 'natshape', 'natshape', 'impthorns', 'impthorns',
      'impthorns'],
    apply: function () {} });
  const DRUID_RESTO = makeTalentRules({ key: 'druid:resto',
    tree: [
      { id: 'impmotw', tier: 1, max: 5, ru: 'Улучшенный знак дикой природы', en: 'Improved Mark of the Wild', text: 'Знак дикой природы сильнее на 7/14/21/28/35%.', note: 'Classic 17050….' },
      { id: 'furor', tier: 1, max: 5, ru: 'Гнев', en: 'Furor', text: 'Вход в облик медведя с шансом 20/40/60/80/100% даёт 10 ярости, в облик кошки — 40 энергии.', note: 'Classic 17056…' },
      { id: 'imphtouch', tier: 2, max: 5, ru: 'Улучшенное целительное прикосновение', en: 'Improved Healing Touch', text: 'Чтение Целительного прикосновения быстрее на 0,1/0,2/0,3/0,4/0,5 с.', note: 'Classic 17069….' },
      { id: 'natfocus', tier: 2, max: 5, ru: 'Средоточие Природы', en: "Nature's Focus", text: 'Удары с шансом 14/28/42/56/70% не сбивают Целительное прикосновение, Восстановление и Спокойствие.', note: 'Classic 17063….' },
      { id: 'impenrage', tier: 2, max: 2, ru: 'Улучшенное исступление', en: 'Improved Enrage', text: 'Исступление сразу даёт 5/10 ярости.', note: 'Classic 17079/17082.' },
      { id: 'reflection', tier: 3, max: 3, ru: 'Отражение', en: 'Reflection', text: '5/10/15% восполнения маны идёт и при чтении.', note: 'Classic 17106….' },
      { id: 'insectswarm', tier: 3, max: 1, ru: 'Рой насекомых', en: 'Insect Swarm', active: 'insectswarm', text: 'Урон силами природы за 12 с, цель промахивается на 2% чаще.', note: 'Открывает «Рой насекомых» (Classic 5570).' },
      { id: 'subtlety', tier: 3, max: 5, ru: 'Скрытность', en: 'Subtlety', text: 'Угроза от лечения −4/8/12/16/20%.', note: 'Classic 17118….' },
      { id: 'tranqspirit', tier: 4, max: 5, ru: 'Мирный дух', en: 'Tranquil Spirit', text: 'Мана Целительного прикосновения и Спокойствия −2/4/6/8/10%.', note: 'Classic 24968….' },
      { id: 'imprejuv', tier: 4, max: 3, ru: 'Улучшенное омоложение', en: 'Improved Rejuvenation', text: 'Омоложение лечит на 5/10/15% больше.', note: 'Classic 17111….' },
      { id: 'natswift', tier: 5, max: 1, ru: 'Природная стремительность', en: "Nature's Swiftness", req: 'imphtouch', active: 'natswift', text: 'Следующее заклинание природы — мгновенно; перезарядка 3 мин.', note: 'Открывает «Природную стремительность» (Classic 17116).' },
      { id: 'giftnature', tier: 5, max: 5, ru: 'Дар природы', en: 'Gift of Nature', req: 'insectswarm', text: 'Всё лечение +2/4/6/8/10%.', note: 'Classic 17104….' },
      { id: 'imptranq', tier: 5, max: 2, ru: 'Улучшенное спокойствие', en: 'Improved Tranquility', text: 'Угроза от Спокойствия −50/100%.', note: 'Classic 17123….' },
      { id: 'impregrowth', tier: 6, max: 5, ru: 'Улучшенное восстановление', en: 'Improved Regrowth', text: 'Шанс крита Восстановления +10/20/30/40/50%.', note: 'Classic 17074….' },
      { id: 'swiftmend', tier: 7, max: 1, ru: 'Быстрое восстановление', en: 'Swiftmend', req: 'tranqspirit', active: 'swiftmend', text: 'Съедает своё Омоложение или Восстановление: лечит на 12 или 18 с его действия; раз в 15 с.', note: 'Открывает «Быстрое восстановление» (Classic 18562).' }
    ],
    /* Линия спутника: Улучшенное целительное прикосновение, Отражение, Природная стремительность на 30, Дар природы, Быстрое восстановление на 40. */
    line: ['impmotw', 'impmotw', 'impmotw', 'impmotw', 'impmotw', 'imphtouch', 'imphtouch', 'imphtouch', 'imphtouch', 'imphtouch',
      'reflection', 'reflection', 'reflection', 'insectswarm', 'natfocus', 'tranqspirit', 'tranqspirit', 'tranqspirit', 'tranqspirit', 'tranqspirit',
      'natswift', 'giftnature', 'giftnature', 'giftnature', 'giftnature', 'impregrowth', 'impregrowth', 'impregrowth', 'impregrowth', 'impregrowth',
      'swiftmend', 'giftnature', 'imprejuv', 'imprejuv', 'imprejuv', 'natfocus', 'natfocus', 'natfocus', 'natfocus', 'subtlety',
      'subtlety', 'subtlety', 'subtlety', 'subtlety', 'imptranq', 'imptranq', 'furor', 'furor', 'furor', 'furor', 'furor'],
    apply: function () {} });
  /* «Сила зверя» (tab 281): одна ветка на два спека — медведь и кошка, у спутников у каждого своя линия; действие — 221-druid-feral.js. */
  const FERAL_TREE = [
      { id: 'ferocity', tier: 1, max: 5, ru: 'Свирепость', en: 'Ferocity', text: 'Трепка, Размах, Когти и Глубокая рана дешевле на 1/2/3/4/5.', note: 'Classic 16934….' },
      { id: 'feralaggr', tier: 1, max: 5, ru: 'Звериная агрессия', en: 'Feral Aggression', text: 'Устрашающий рев сильнее на 8/16/24/32/40%, Свирепый укус — на 3/6/9/12/15%.', note: 'Classic 16858….' },
      { id: 'feralinstinct', tier: 2, max: 5, ru: 'Животный инстинкт', en: 'Feral Instinct', text: 'Угроза в облике медведя +3/6/9/12/15%. Враг реже замечает крадущегося друида в начале боя: шанс меньше на 20/40/60/80/100%.', note: 'Classic 16947…; замечают — stealthSpotted (222).' },
      { id: 'brutalimpact', tier: 2, max: 2, ru: 'Жестокий удар', en: 'Brutal Impact', text: 'Оглушение от Оглушить и Наскока дольше на 0,5/1 с.', note: 'Classic 16940….' },
      { id: 'thickhide', tier: 2, max: 5, ru: 'Плотная шкура', en: 'Thick Hide', text: 'Броня вещей +2/4/6/8/10%.', note: 'Classic 16929….' },
      { id: 'felineswift', tier: 3, max: 2, ru: 'Кошачья скорость', en: 'Feline Swiftness', text: 'Уклонение в облике кошки +2/4%, скорость на карте +15/30%.', note: 'На карте — walkForm (script-06/280). Classic 17002….' },
      { id: 'bearcharge', tier: 3, max: 1, ru: 'Звериная атака', en: 'Feral Charge', active: 'bearcharge', text: 'Прерывает заклинание врага на 4 с и обездвиживает его на 4 с; 5 ярости, перезарядка 15 с.', note: 'Открывает «Звериная атака» (Classic 16979).' },
      { id: 'sharpclaws', tier: 3, max: 3, ru: 'Острые когти', en: 'Sharpened Claws', text: 'Крит в облике зверя +2/4/6%.', note: 'Classic 16942….' },
      { id: 'impshred', tier: 4, max: 2, ru: 'Улучшенное полосование', en: 'Improved Shred', text: 'Полоснуть дешевле на 6/12 энергии.', note: 'Classic 16966….' },
      { id: 'predatory', tier: 4, max: 3, ru: 'Удары хищника', en: 'Predatory Strikes', text: 'Сила атаки в облике зверя +50/100/150% уровня.', note: 'Classic 16972….' },
      { id: 'bloodfrenzy', tier: 4, max: 2, ru: 'Кровавое неистовство', en: 'Blood Frenzy', req: 'sharpclaws', text: 'Крит умением, дающим приём серии, с шансом 50/100% даёт ещё один.', note: 'Classic 16952….' },
      { id: 'primalfury', tier: 4, max: 2, ru: 'Изначальное неистовство', en: 'Primal Fury', req: 'sharpclaws', text: 'Крит в облике медведя с шансом 50/100% даёт 5 ярости.', note: 'Classic 16958….' },
      { id: 'savagefury', tier: 5, max: 2, ru: 'Бешеное неистовство', en: 'Savage Fury', text: 'Урон Когтей, Глубокой раны, Трепки и Размаха +10/20%.', note: 'Classic 16998….' },
      { id: 'feralfire', tier: 5, max: 1, ru: 'Волшебный огонь (сила зверя)', en: 'Faerie Fire (Feral)', active: 'feralfire', text: 'Броня врага ниже на число ранга, 40 с; в облике зверя, бесплатно, перезарядка 6 с.', note: 'Открывает «Волшебный огонь (сила зверя)» (Classic 16857).' },
      { id: 'heart', tier: 6, max: 5, ru: 'Сердце дикой природы', en: 'Heart of the Wild', req: 'predatory', text: 'Интеллект +4/8/12/16/20%; столько же выносливости медведю и силы кошке.', note: 'Classic 17003….' },
      { id: 'leaderpack', tier: 7, max: 1, ru: 'Вожак стаи', en: 'Leader of the Pack', text: 'Пока друид в облике зверя, крит ударов и выстрелов отряда +3%.', note: 'Classic 17007.' }
  ];
  /* Линия медведя: Свирепость, Плотная шкура, Звериная атака на 20, Изначальное неистовство, Волшебный огонь на 30, Сердце, Вожак стаи на 40. */
  const DRUID_BEAR = makeTalentRules({ key: 'druid:bear', tree: FERAL_TREE,
    line: ['ferocity', 'ferocity', 'ferocity', 'ferocity', 'ferocity', 'thickhide', 'thickhide', 'thickhide', 'thickhide', 'thickhide',
      'bearcharge', 'sharpclaws', 'sharpclaws', 'sharpclaws', 'feralinstinct', 'predatory', 'predatory', 'predatory', 'primalfury', 'primalfury',
      'feralfire', 'feralinstinct', 'feralinstinct', 'feralinstinct', 'feralinstinct', 'heart', 'heart', 'heart', 'heart', 'heart',
      'leaderpack', 'savagefury', 'savagefury', 'brutalimpact', 'brutalimpact', 'feralaggr', 'feralaggr', 'feralaggr', 'feralaggr', 'feralaggr',
      'felineswift', 'felineswift', 'bloodfrenzy', 'bloodfrenzy', 'impshred', 'impshred'],
    apply: function () {} });
  /* Линия кошки: Свирепость, Звериная агрессия, Острые когти, Кровавое неистовство, Волшебный огонь на 30, Сердце, Вожак стаи на 40. */
  const DRUID_CAT = makeTalentRules({ key: 'druid:cat', tree: FERAL_TREE,
    line: ['ferocity', 'ferocity', 'ferocity', 'ferocity', 'ferocity', 'feralaggr', 'feralaggr', 'feralaggr', 'feralaggr', 'feralaggr',
      'sharpclaws', 'sharpclaws', 'sharpclaws', 'felineswift', 'felineswift', 'predatory', 'predatory', 'predatory', 'bloodfrenzy', 'bloodfrenzy',
      'feralfire', 'impshred', 'impshred', 'savagefury', 'savagefury', 'heart', 'heart', 'heart', 'heart', 'heart',
      'leaderpack', 'brutalimpact', 'brutalimpact', 'bearcharge', 'primalfury', 'primalfury', 'thickhide', 'thickhide', 'thickhide', 'thickhide',
      'thickhide', 'feralinstinct', 'feralinstinct', 'feralinstinct', 'feralinstinct', 'feralinstinct'],
    apply: function () {} });
  /* Урон жреца от талантов (заклинания, в т.ч. периодический урон): Сила воли, Опаляющий свет, Тьма, Плетение теней (слои на цели). */
  function priestTalentDmgMul(src, opt, tgt) {
    const T = src.wt, s = opt.skill; if (!s || opt.auto || opt.refl) return 1;
    let m = 1 + 0.01 * (T.forceofwill || 0);
    if (s === 'smiteh' || s === 'holyfire') m *= 1 + 0.05 * (T.searinglight || 0);
    if (PRIEST_SHADOW_SKILLS.indexOf(s) !== -1) {
      m *= 1 + 0.02 * (T.darkness || 0);
      const w = tgt && tgt.effects && tgt.effects.find(function (f) { return f.kind === 'shweave'; }); if (w) m *= 1 + w.amt * w.stacks;
    }
    return m;
  }
  const SPEC_TALENTS = Object.freeze({ 'warrior:fury': WARRIOR_FURY, 'warrior:prot': WARRIOR_PROT, 'priest:disc': PRIEST_DISC, 'priest:holy': PRIEST_HOLY, 'priest:shadow': PRIEST_SHADOW, 'paladin:holy': PALADIN_HOLY, 'paladin:prot': PALADIN_PROT, 'paladin:ret': PALADIN_RET, 'hunter:bm': HUNTER_BM, 'warlock:aff': WARLOCK_AFF, 'warlock:demo': WARLOCK_DEMO, 'warlock:destro': WARLOCK_DESTRO, 'rogue:combat': ROGUE_COMBAT, 'rogue:assn': ROGUE_ASSN, 'rogue:subt': ROGUE_SUBT, 'druid:balance': DRUID_BALANCE, 'druid:bear': DRUID_BEAR, 'druid:cat': DRUID_CAT, 'druid:resto': DRUID_RESTO, 'mage:arcane': MAGE_ARCANE, 'mage:fire': MAGE_FIRE, 'mage:frost': MAGE_FROST, 'hunter:mm': HUNTER_MM, 'hunter:surv': HUNTER_SURV });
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
    return base - druidCostCut(h, skill); /* Свирепость друида (221) */
  }
  /* Навык защиты от таланта — тем же путём, что от вещей: парирование, блок и крит врага — itemDefenseSetup (236), промах врага — missChance (120), уклонение — здесь. */
  function talentDefense(h, n) {
    if (!h.classic) return;
    h.classic.gear = Object.assign({}, h.classic.gear, { defense: gearOf(h, 'defense') + n }); h.dodgeBase = (h.dodgeBase || 0) + n * CLASSIC.DEFENSE_POINT;
  }
  /* Удар бойца попал: Исступление держится не дольше 12 ударов (12880…), Мощный удар щитом с шансом 50% снимает с врага один магический эффект (23922). */
  function talentBlow(st, h, tgt, opt) {
    if (opt.dot || opt.refl) return;
    const en = (opt.auto || opt.weapon) && h.effects.find(function (f) { return f.kind === 'wtenrage'; });
    if (en && --en.swings <= 0) h.effects = h.effects.filter(function (f) { return f !== en; });
    const good = opt.skill === 'shieldslam' && tgt.hp > 0 && tgt.effects.find(function (f) { return f.magic && String(f.src || '').charAt(0) !== 'h'; });
    if (good && st.rnd() < 0.5) { tgt.effects = tgt.effects.filter(function (f) { return f !== good; }); log(st, h.name + ': «' + SKILLS.shieldslam.name + '» снимает «' + good.name + '» с ' + tgt.name, 'skill'); }
  }
  function talentDmgMul(src, opt, tgt) {
    if (src.cls === 'priest') return priestTalentDmgMul(src, opt, tgt);
    if (src.cls === 'paladin') return 1; /* таланты паладина — в paladinDmgMod (227) */
    if (src.cls === 'hunter') return src.pet ? 1 : hunterDmgMul(src, opt, tgt); /* охотник 1.12 (228) */
    if (src.cls === 'warlock') return src.pet ? 1 : warlockDmgMul(src, opt); /* чернокнижник 1.12 (229) */
    if (src.cls === 'mage') return mageDmgMul(src, opt, tgt); /* маг 1.12 (226) */
    if (src.cls === 'druid') return druidDmgMul(src, opt); /* друид 1.12 (223) */
    if (src.cls === 'rogue') return rogueDmgMul(src, opt, tgt); /* разбойник 1.12 (224) */
    let m = 1;
    if (opt.dot || opt.refl) return m;
    const T = src.wt;
    if (T.onehand && !holdsTwoHand(src) && (opt.auto || opt.weapon) && (opt.type || src.type || 'phys') === 'phys') m *= 1 + 0.02 * T.onehand;
    const en = src.effects && src.effects.find(function (f) { return f.kind === 'wtenrage'; });
    if (en && (opt.auto || opt.weapon)) m *= 1 + en.amt;
    return m;
  }
  function talentCritTaken(st, h, dealt) {
    const T = h.wt;
    if (T.blessedrec && dealt > 0) addEffect(h, { kind: 'hot', amt: Math.max(1, Math.round(dealt * [0.08, 0.16, 0.25][T.blessedrec - 1])), sec: 6, dur: 6, src: h.id, name: 'Благословенное восстановление', icon: '✨' });
    if (T.martyrdom && st.rnd() < 0.5 * T.martyrdom) addEffect(h, { kind: 'focused', sec: 6, src: h.id, name: 'Сосредоточенное заклинание', icon: '🧘' });
    if (T.enrage) addEffect(h, { kind: 'wtenrage', amt: 0.05 * T.enrage, sec: 12, swings: 12, src: h.id, name: 'Исступление', icon: '😤' });
    if (T.bloodcraze) addEffect(h, { kind: 'hot', amt: Math.max(1, Math.round(h.maxHp * 0.01 * T.bloodcraze)), sec: 6, dur: 6, src: h.id, name: 'Кровавое бешенство', icon: '🩸' });
  }
