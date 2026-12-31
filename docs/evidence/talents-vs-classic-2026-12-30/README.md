# Таланты против Classic, 2026-12-30

Владелец: «никак не можем сделать как надо, как было в вове». Сверка описаний наших талантов (`script-05/240`) с данными Classic `scripts/data/classic-*-talents.json`. Сначала был только отчёт; что исправлено — в конце.

- Сверены 277 талантов: воин (Неистовство, Защита), маг, охотник, разбойник, чернокнижник, друид.
- Имена, ряды, число рангов и связи совпали у всех 277. «Улучшенный суккуб» в данных клиента Era назван Improved Sayaad, это тот же талант.
- Оружие воина сверено позже (см. конец). Паладин и жрец — отдельно, в конце.
- Сверялся текст описания. Что бой делает ровно то, что написано, здесь не проверялось.

## Работает иначе, чем в Classic

| Талант | В Classic | У нас |
|---|---|---|
| Воин, Improved Slam | чтение Мощного удара −0,1…0,5 с | урон +4…20% |
| Воин, Anticipation | защита +2…10 (по 0,04% за единицу) | уклонение, парирование и блок +0,1…0,5% |
| Охотник, Improved Eyes of the Beast | Звериный глаз дольше | меткость питомца; решил владелец |
| Охотник, Bestial Swiftness | питомец бегает на 30% быстрее | сразу бросается на новую цель |
| Чернокнижник, Improved Subjugate Demon | порабощённый демон меньше теряет скорость | свой демон бьёт быстрее |

## Нет части действия

| Талант | Чего нет |
|---|---|
| Друид, Feral Instinct | крадущуюся кошку труднее заметить |
| Друид, Feral Charge | обездвиживание на 4 с |
| Воин, Shield Slam | 50%: снять с цели магический эффект |
| Воин, Death Wish | невосприимчивость к страху |
| Воин, Enrage | предел 12 ударов |
| Маг, Frost Warding | сопротивления доспехов +15/30% |
| Охотник, Entrapment, Clever Traps | Ледяная ловушка |
| Охотник, Surefooted | сопротивление замедлению +5/10/15% |
| Охотник, Bestial Wrath | невосприимчивость питомца к страху и контролю |
| Разбойник, Mace Specialization | навык дробящего оружия +1…5 |
| Разбойник, Setup | приём серии и за отражённое заклинание |
| Разбойник, Heightened Senses | защита и от дальних атак; обнаружение незаметности |
| Разбойник, Vile Poisons | яд труднее рассеять (враги ядов не снимают) |
| Чернокнижник, Improved Imp | Кровавый договор — сделано, см. ниже |
| Чернокнижник, Improved Voidwalker | Жертвоприношение — сделано, см. ниже |
| ~~Чернокнижник, Amplify Curse~~ | сделано 2026-12-31, [как](../boss-stuns-2026-12-31/README.md) |

## Исправлено (второй PR)

Проверка — `scripts/test_talent_parts.cjs`.

- Improved Slam: чтение Мощного удара −0,1 с за ранг, белый удар ждёт меньше. Прибавки к урону больше нет.
- Anticipation (воин и паладин): защита +2 за ранг тем же путём, что от вещей.
- Enrage: не больше 12 ударов. Death Wish: страх не действует. Shield Slam: 50% снять с врага магический эффект.
- Feral Charge: ещё и обездвиживает на 4 с. Entrapment: и Ледяная ловушка. Surefooted: 5/10/15% устоять против обездвиживания.
- Bestial Wrath: питомца не берут страх, оглушение, сон и корни.
- Mace Specialization разбойника: навык +1 за ранг. Setup: и за заклинание, против которого устоял. Heightened Senses: и выстрелы.
- Frost Warding и Clever Traps бой уже считал, поправлен только текст.
- Найдено сверкой Оружия воина (данные были в `classic-warrior-talents.json`, 18 талантов): специализация на двуручном оружии усиливала и одноручное. То же у паладина и у «одноручного» Защиты воина. Теперь каждая — только со своим оружием.

## Жрец, паладин и незаметность

Жрец и паладин сверены по нашим же заметкам о Classic в коде и по тем числам, что есть в `src/generated/classic-spells.json`. Полных таблиц их талантов нет: `wago.tools`, `nether.wowhead.com` и вики-сайты сеть среды не пускает; поиск подтвердил Divine Fury, Shadow Focus, Spiritual Guidance, Blessed Recovery (25% на третьем ранге), Vindication и Seal of Command. Improved Concentration Aura (5/10/15% против немоты) не подтверждена.

- Divine Fury: чтение −0,1 с за ранг. Было +2% силы.
- Spiritual Guidance: +5% духа за ранг к силе заклинаний и лечения. Было +1% урона и лечения.
- Shadow Focus: −2% сопротивления за ранг. Было +1% урона.
- Spirit of Redemption: погибший 10 с лечит бесплатно, каждое заклинание со своим временем чтения. Было два лечения сразу.
- Blessed Recovery: 8/16/25%. Было 24%.
- Improved Concentration Aura: ещё и немота −5/10/15%.
- Holy Nova, Mind Flay, Consecration, Holy Shock, Seal of Command: бой уже считал по рангам Classic, врали только тексты.
- Незаметность: в начале боя враг замечает разбойника, кошку и эльфа в Слиянии с тенью (15% при равном уровне), снимает её и бьёт. Master of Deception и Feral Instinct убирают шанс.

Замер, 30 боёв на случай, до и после (мурлоки по одному и по 7–9, спутники в своих вещах): отряд 20, 30, 35 и 45 уровня — 100% побед, время то же, мана жреца та же ±3%. Жрец один против трёх: Свет на 30 — 93 → 87%, Тьма на 35 и 45 — бой на 9–16% дольше (меньше урона, зато реже мимо), остальное то же. Контрольные 300 боёв: 73 изменились, побед 204 и 204.

Проверочные бои пошли иначе, и часть ситуативных умений в 16 посевах не понадобилась (`scripts/fixtures/class-rules-known.json`, метка TALENTS-CLASSIC).

## Осталось адаптацией

В окне таланта под описанием строка «В Classic: …»: Improved Mana Burn (решение владельца), Improved Lay on Hands (перезарядка), Vindication, Improved Eyes of the Beast, Bestial Swiftness, Improved Subjugate Demon, Improved Imp, Improved Voidwalker, Amplify Curse, Vile Poisons, Heightened Senses.

Кровавый договор беса и Жертвоприношение демона Бездны сделаны (ниже). Рассеивать яды враги не умеют, незаметных врагов в бою нет.

## Умения демонов (третий PR)

Ранги — `src/generated/classic-pets.json` (`pbloodpact`, `psacrifice`): подсказки Wowhead и таблица эффектов клиента сошлись на каждом ранге. Маны и перезарядки у обоих нет.

- Кровавый договор: выносливость всему отряду, пока бес жив (`bloodPact`, `script-05/229`). Improved Imp усиливает на 10/20/30%.
- Жертвоприношение: демон Бездны гибнет, хозяину — щит на 30 с (`warlockGive`). Improved Voidwalker усиливает так же. Когда жертвовать — порог наш: у демона меньше 20% здоровья или у хозяина меньше 35%, и его бьют.

Замер, 70 боёв на случай, до и после (мурлоки, спутник в своих вещах). Один против троих: 16 уровень — с бесом 56 → 76% побед, с демоном Бездны 39 → 49%; 20 уровень — 91 → 93% и 100 → 96%; 30 и 40 — 99–100% и до, и после. Отряд против семи — 100% везде. 300 проверочных боёв: изменились 35, все с чернокнижником, побед 204 и 204.

## Паладин и жрец по другим сайтам (2026-12-30)

`wago.tools` и Wowhead из этой среды не открываются, поэтому сверено поиском по нескольким сайтам: читались выдержки, а не сами страницы. Чисел, которые надо менять, не нашлось.

| Что | Где подтвердилось |
|---|---|
| Improved Concentration Aura 5/10/15%, и против немоты | Wowhead Classic (20254, 20256), classicdb.ch, руководство Nostalrius |
| Improved Lay on Hands: броня 15/30% на 2 мин, перезарядка −10/20 мин | warcraft.wiki.gg; второй ранг — Wowhead, classicdb.ch, vanillawowdb.com |
| Защита паладина, все таланты | vanilla-wow-archive |
| Воздаяние, все таланты; Vindication в Classic — сила и ловкость −5/10/15% | vanilla-wow-archive, LootGuard |
| Свет паладина: Divine Strength, Spiritual Focus, Unyielding Faith, Lasting Judgement, Holy Power, Illumination, Improved Seal of Righteousness | LootGuard, Warcraft Tavern |
| Свет жреца: Healing Focus, Holy Specialization, Spell Warding, Divine Fury, Inspiration, Improved Healing, Holy Reach, Spiritual Healing | LootGuard (1.15.9); Holy Reach и Spiritual Guidance — ещё и Wowhead |
| Improved Power Word: Shield и Fortitude, Martyrdom, Wand Specialization | Wowhead Classic; щит — ещё и LootGuard |
| Shadow Affinity 8/16/25% | warcraft.wiki.gg, vanilla-wow-archive |
| Shadow Focus 2% за ранг | Warcraft Tavern, LootGuard, OctoWow |
| Blessed Recovery 8/…/25% | первый ранг — LootGuard, третий — OctoWow; vanilla-wow-archive пишет 15%, это поздняя версия |

Не подтверждено никем (стоят наши прежние числа): Unbreakable Will, Silent Resolve, Meditation, Improved Inner Fire, Mental Agility, Improved Mana Burn, Mental Strength, Force of Will, Improved Mind Blast, Improved Psychic Scream, Shadow Reach, Shadow Weaving; ранги 1–2 Healing Light. Расходятся: Pursuit of Justice (8% или 4% на втором ранге). Шанса срабатывания Vindication нет нигде: 20% остаётся нашим.
