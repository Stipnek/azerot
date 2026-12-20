# Умения врагов из данных Classic: Западный край (2026-12-20)

Разбор и решения владельца В1–В14: [enemy-skills-2026-12-19.md](../enemy-skills-2026-12-19.md). PR 2 из двух; PR 1 (основа и Элвинн) — #165, [evidence](enemy-skills-elwynn-2026-12-19.md).

Ветка `claude/confident-bell-j49xxh` от main `a265c99` (+ запись в план `81b1dfa`).

## Что сделано

| Файл | Что |
|---|---|
| `scripts/build_creature_spells.py` | Источник — **VMaNGOS** (эталон, владелец 2026-12-20): база `brotalnia/database` `fc4af48` (`world_full_14_june_2021.7z`, sha256 в генераторе) и все миграции мира `vmangos/core` `6ac8a74`. Читает `creature_template` (`spell_list_id`, `AIName`, класс), `creature_spells` (до 8 заклинаний: шанс, цель, флаги каста, первая задержка и повтор), EventAI (`creature_ai_events` → `creature_ai_scripts`, с фазами и флагами событий), `generic_scripts` для команды 39. Пишет снимок `scripts/data/vmangos-creature-ai.json` (152 существа), числа заклинаний — `spell_template` VMaNGOS (последняя строка сборки ≤ 5875), индексы времени каста, длительности, дальности и русские имена — клиент 1.15.9 (снимок `classic-creature-spell-misc.json`). Новые типы эффектов: исцеление со временем, броня числом (со стаками), ДоТ вызванной ауры, корни, сила −N, блок %, разоружение, срабатывание при ударе/получении удара, урон оружием и % оружия, вызов заклинания. Неизвестный эффект останавливает сборку. `ZONES = ['elwynn', 'westfall']`. |
| `src/generated/classic-creature-spells.json` | Враги Элвинна и Западного края. По Элвинну единственное изменение против MaNGOS Zero: у Гонца стаи Речной Лапы нет Взмаха при появлении (в VMaNGOS его нет). |
| `script-05/165-enemy-skills.js` | Масштаб заклинания «по уровню существа» (`SPELL_ATTR_SCALES_WITH_CREATURE_LEVEL`: × урон воина-существа его уровня / уровня заклинания, `foePoints`); мана мобов и цены (`foeCanPay`; на энергии и ярости — без силы, как в VMaNGOS); фазы EventAI (`foeAct`, `foeEvents`); дальний враг (CF_MAIN_RANGED_SPELL): держит дистанцию и не бьёт рукой, пока каст удаётся (`foeKeepsRange`, `ranged`); цели — сам, все вплотную, раненый союзник > 20% (`foeTarget`); каст доигрывается в своём ходу, секунды сверх 6 с — долг следующего хода (как у героя); эффекты: броня числом, исцеление со временем, корни (вплотную бить можно, отойти нельзя), разоружение 6 с, сила −N, блок %, срабатывания (Окоченение, Процесс отравления); Удар в спину — только по герою, который бьёт другого врага (В10); блок щитом существа = уровень / 2; бегство с подмогой 50% (`FOE_FLEE_HELP`). |
| `script-05/120-battle-core.js` | Крит врага ×2 вне магии; блок щитом существа; срабатывания «при получении удара» (`foeStruck`); сила атаки героя − сила, снятая врагом; разоружённый герой без правой руки; блок школы на враге Classic — отметка «Прервано». |
| `script-05/130`, `160`, `170`, `220`, `225`, `226`, `250` | Скорость удара без оружия; дальний враг не подходит; «Обездвижен» только вне ближнего боя; заклинатель для Удара щитом, Зуботычины, Антимагии и Безмолвия — `enemyCaster(e)` (у врага Classic — по его заклинаниям с кастом); броня от Морозного доспеха в Раскалывании брони; событие «Прервано» в конце хода. |
| `script-06/130-battle-view.js`, `170-battle-playback.js`, `150-battle-fx.js`, `src/styles.css` | Полоса каста над врагом Classic (`castFillFoe`): та же полоса, что у героя, над фигурой, на секунды каста; иконка и имя — из события умения. «Прервано» над врагом, когда на него лёг блок школы (как «Иммунитет»). |

### Изменённые тесты и почему

| Тест | Что и почему |
|---|---|
| `test_enemy_skills_classic.cjs` | Источник VMaNGOS, бегство 50/50, 15 новых проверок Западного края (Мародёр: Морозный доспех, Огненный шар 3 с / 90 маны с масштабом по уровню, без ударов с дистанции; каст в своём ходу и долг; дальний враг держит дистанцию; Окоченение и блок школы огня; Сетеметатель: фазы Раскола брони до 5 и Сеть; Оракул: Обновление на раненого > 20%; Волнолов: Кольцо льда и яд; Мрачноглаз: Летучая зараза; Потрошитель: Разрыв мышц; Контрабандист: Бросок не вплотную; Кровоклык: Напор; крит ×2). Всего 28. |
| `test_battle_turn_seconds_browser.py` | Новая часть: полоса каста Мародёра над ним, урон по герою через время каста (+ полёт снаряда на экране), x1 и x4, герой — паладин 15 ур. (без прерываний: Удар щитом воина держит огонь Мародёра под блоком). Старые враги — бой «Гуляш по-красногорски» (Красногорье; мурлоки побережья теперь Classic). Промахи врага Classic не ждутся на экране (это слово, не число). |
| `test_battle_timeline.cjs` | Порог объёма выборки промежутков ходов героев 500 → 450 (бои побережья короче: 498). |
| `test_caster_range`, `test_distance_charge`, `test_creature_schools`, `test_class_rules` | Старый враг-заклинатель `murlocOracle` теперь Classic → `murlocTidecaller` (старый `mystic`). |
| `test_warrior_tank.cjs` | Враги бессмертны в сравнении урона по стойке (Грабители разоружают и бегут — бои разной длины); порог Героического удара 10 → 5 за 20 боёв (разоружение 6 с ~33 раза: 8). |
| `scripts/fixtures/class-rules-known.json` | 6 записей ESK2 (умения, которые в новых боях не срабатывают: Размах медведя на 23, Чародейский взрыв и Скачок мага на 23, Канал здоровья на 23, Благословение защиты на 15) и снята одна старая. |
| `scripts/fixtures/arms-proto-flagoff-baseline.json` | Новый sha: 86 из 300 строк, все в `daily_wf_coast` (побед 100 → 100); VanCleef и `dw_nightwatch` строка в строку. |

## Источник каждого умения (VMaNGOS `creature_spells` и EventAI)

| Враг игры | Существо Classic (entry) | Умения (VMaNGOS) | Бегство |
|---|---|---|---|
| Гонец Братства `courier` | 550 | — только белые удары | 30% |
| Подручный из Братства Справедливости `defiasHenchman` | 594 | Сокрушение щитом (8242): первый 0–0 с, повтор 3–13 с; Улучшенное блокирование (3248): первый 3.6–18.8 с, повтор 0–0 с, событие timer | 15% |
| Контрабандист из Братства Справедливости `defiasSmuggler` | 95 | Удар в спину (7159): первый 1–7 с, повтор 5–5 с; Бросок (10277): первый 0–1 с, повтор 2–4 с | 15% |
| Потрошитель плоти `fleshripper` | 1109 | Разрыв мышц (12166): шанс 75%, первый 4–13 с, повтор 20–24 с | — |
| Дозорный полей `harvester` | 114 | — только белые удары | — |
| Грабитель Братства `looter` | 590 | Удар в спину (7159): первый 3–4 с, повтор 2–9 с; Разоружение (6713): шанс 80%, первый 2–6 с, повтор 38–48 с | 15% |
| Мурлок-прибрежник `murloc` (общий с Элвинном) | 126 | Ядовитый тычок (7357): шанс 85%, первый 6–9 с, повтор 24–32 с | 15% |
| Мурлок-сетеметатель `murlocNetter` | 513 | Раскол брони (11971): повтор 5–9 с, событие range; Сеть (12024): первый 11–13.9 с, повтор 20.5–33 с, событие timer (фазы EventAI: 3 событий) | 15% |
| Мурлок-оракул `murlocOracle` | 517 | Божественная кара (9734): каст 2.5 с, 75 mana, первый 2–3 с, повтор 2–3 с; Обновление (6074): 65 mana, первый 0–0 с, повтор 48–54 с | 15% |
| Мурлок-волнолов `murlocTidehunter` | 127 | Кольцо льда (11831): 75 mana, первый 2–7 с, повтор 17–31 с; Процесс отравления (3616): событие spawn | 15% |
| Мурлок-воин `murlocWarrior` | 171 | — только белые удары | 15% |
| Старый Мрачноглаз `oldMurkEye` | 391 | Летучая зараза (3584): каст 2 с, первый 1–2 с, повтор 2–5 с | 15% |
| Мародёр Братства `pillager` | 589 | Огненный шар (19816): каст 3 с, 90 mana, первый 0–0 с, повтор 2–2 с; Морозный доспех (12544): 10 mana, первый 1–1 с, повтор 1800–1800 с, событие timerOoc | 15% |
| Гнолл из стаи Речной Лапы `riverpawGnoll` | 117 | — только белые удары | 15% |
| Шахтер из стаи Речной Лапы `riverpawMiner` | 1426 | Раскол брони (11971): повтор 7.8–12.4 с, событие range (фазы EventAI: 3 событий) | 15% |
| Охотник Братства `trapper` | 504 | Сеть (12024): первый 6–14 с, повтор 20–31 с; Удар в спину (2589): 60 energy, первый 2–4 с, повтор 2–8 с | 15% |
| Молодой кровоклык `youngGoretusk` | 454 | Стремительный напор (6268): шанс 50%, повтор 0.5–1 с, событие range | — |

Числа заклинаний — `spell_template` VMaNGOS, сборка 5875 (1.12.1); время каста, длительность и дальность — по индексам из таблиц клиента 1.15.9 (у этих заклинаний совпадают). Сверка с CMaNGOS — только для заметок, не взято.

### Адаптации (правило 15; записаны в PLAN «Адаптации Classic»)

- Событие дистанции EventAI с минимальной дистанцией ≥ 5 (Напор Кровоклыка 6–15 м) — один бросок в начале боя: у нас нет расстояний внутри ближнего боя.
- «Цель читает заклинание» (Сокрушение щитом Подручного) — герой-заклинатель или герой в канале, не оглушённый.
- Корни врага на герое вплотную: бить можно, отойти нельзя.
- Летучая зараза — только на заражённом (без перехода на соседей: у героев нет позиций).
- Подмога при бегстве — 50% (владелец 2026-12-20; в VMaNGOS — паника без подмоги).
- Каст врага доигрывается в его ходу (сбить его посреди каста нельзя без дробления хода, В6): прерывания героев ставят блок школы на секунды Classic и «Прервано» над врагом.

## Приёмка до и после: `node scripts/sim_player_path.cjs 20 --only accept`

Худший спек на каждом уровне, все классы, N = 20. До — HEAD `81b1dfa` (main `a265c99`), после — ветка. Длительность — среднее по всем спекам.

| Уровни | Победы худшего спека, среднее | Длительность боя, с | Строк ниже 70% |
|---|---|---|---|
| 2–10 (Элвинн) | 88,1% → 88,7% | 32,5 → 32,6 | 11 → 10 |
| 11–20 (Западный край) | 60,8% → 50,5% | 38,9 → 36,3 | 36 → 48 |

Западный край стал заметно тяжелее. Главная причина — Мародёр Братства (существо 14 ур., в боях 14–20 ур.): Огненный шар 3 с за 90 маны, 779 маны (8 шаров), Морозный доспех замедляет атаки ближнего боя на 25%; Грабитель разоружает на 6 с, Охотник ставит сеть. По классам (среднее худшего спека 11–20): паладин 77% → 49%, жрец 80% → 69%, маг 88% → 78%, друид 38% → 29%, чернокнижник 97% → 89%, охотник 92% → 87%, воин 12% → 3%, разбойник 2% → 0% (воин и разбойник были ниже 70% и до: Х-хвосты баланса ближнего боя в одиночку, п. 6 плана).

Полная таблица 9–20 ур.:

| Ур. | Класс | Худший спек: победы до → после | Смерти до → после | Длительность боя, с: до → после | Враги |
|---|---|---|---|---|---|
| 9 | druid | bear 98% → bear 98% | 2% → 2% | 69 → 70 | murloc, prowler, defiasBandit |
| 9 | hunter | mm 72% → mm 70% | 28% → 30% | 46 → 45 | murloc, prowler, defiasBandit |
| 9 | mage | fire 100% → fire 100% | 0% → 0% | 22 → 22 | murloc, prowler, defiasBandit |
| 9 | paladin | holy 70% → holy 73% | 30% → 27% | 52 → 53 | murloc, prowler, defiasBandit |
| 9 | priest | holy 95% → holy 93% | 5% → 7% | 38 → 38 | murloc, prowler, defiasBandit |
| 9 | rogue | combat 8% → combat 8% | 92% → 92% | 26 → 25 | murloc, prowler, defiasBandit |
| 9 | warlock | aff 100% → aff 100% | 0% → 0% | 24 → 23 | murloc, prowler, defiasBandit |
| 9 | warrior | prot 63% → prot 65% | 37% → 35% | 29 → 29 | murloc, prowler, defiasBandit |
| 10 | druid | resto 27% → resto 35% | 73% → 65% | 63 → 62 | defiasBandit, murloc, prowler, youngForestBear, riverpawGnoll, coyote |
| 10 | hunter | surv 98% → mm 100% | 2% → 0% | 25 → 25 | defiasBandit, murloc, prowler, youngForestBear, riverpawGnoll, coyote |
| 10 | mage | fire 98% → fire 98% | 2% → 2% | 30 → 31 | defiasBandit, murloc, prowler, youngForestBear, riverpawGnoll, coyote |
| 10 | paladin | holy 87% → holy 90% | 13% → 10% | 58 → 61 | defiasBandit, murloc, prowler, youngForestBear, riverpawGnoll, coyote |
| 10 | priest | holy 95% → holy 96% | 5% → 4% | 42 → 43 | defiasBandit, murloc, prowler, youngForestBear, riverpawGnoll, coyote |
| 10 | rogue | subt 2% → subt 2% | 98% → 98% | 24 → 24 | defiasBandit, murloc, prowler, youngForestBear, riverpawGnoll, coyote |
| 10 | warlock | aff 100% → aff 100% | 0% → 0% | 25 → 25 | defiasBandit, murloc, prowler, youngForestBear, riverpawGnoll, coyote |
| 10 | warrior | prot 22% → prot 28% | 78% → 72% | 28 → 29 | defiasBandit, murloc, prowler, youngForestBear, riverpawGnoll, coyote |
| 11 | druid | resto 48% → resto 55% | 52% → 45% | 66 → 70 | youngGoretusk, harvester |
| 11 | hunter | mm 100% → mm 100% | 0% → 0% | 27 → 27 | youngGoretusk, harvester |
| 11 | mage | fire 98% → fire 100% | 3% → 0% | 29 → 32 | youngGoretusk, harvester |
| 11 | paladin | ret 95% → holy 100% | 5% → 0% | 59 → 59 | youngGoretusk, harvester |
| 11 | priest | holy 100% → holy 100% | 0% → 0% | 40 → 53 | youngGoretusk, harvester |
| 11 | rogue | assn 0% → assn 0% | 100% → 100% | 22 → 23 | youngGoretusk, harvester |
| 11 | warlock | aff 100% → aff 100% | 0% → 0% | 25 → 25 | youngGoretusk, harvester |
| 11 | warrior | prot 0% → prot 10% | 100% → 90% | 28 → 29 | youngGoretusk, harvester |
| 12 | druid | resto 4% → resto 16% | 96% → 84% | 58 → 70 | looter, riverpawGnoll, riverpawMiner, coyote, fleshripper, youngGoretusk, murloc |
| 12 | hunter | mm 96% → surv 97% | 4% → 3% | 28 → 28 | looter, riverpawGnoll, riverpawMiner, coyote, fleshripper, youngGoretusk, murloc |
| 12 | mage | fire 94% → fire 99% | 6% → 1% | 30 → 31 | looter, riverpawGnoll, riverpawMiner, coyote, fleshripper, youngGoretusk, murloc |
| 12 | paladin | ret 72% → holy 71% | 28% → 29% | 59 → 68 | looter, riverpawGnoll, riverpawMiner, coyote, fleshripper, youngGoretusk, murloc |
| 12 | priest | disc 79% → disc 89% | 21% → 11% | 48 → 51 | looter, riverpawGnoll, riverpawMiner, coyote, fleshripper, youngGoretusk, murloc |
| 12 | rogue | subt 0% → assn 0% | 100% → 100% | 18 → 21 | looter, riverpawGnoll, riverpawMiner, coyote, fleshripper, youngGoretusk, murloc |
| 12 | warlock | demo 99% → aff 100% | 1% → 0% | 26 → 26 | looter, riverpawGnoll, riverpawMiner, coyote, fleshripper, youngGoretusk, murloc |
| 12 | warrior | prot 4% → prot 6% | 96% → 94% | 25 → 27 | looter, riverpawGnoll, riverpawMiner, coyote, fleshripper, youngGoretusk, murloc |
| 13 | druid | resto 1% → resto 9% | 99% → 91% | 60 → 75 | looter, trapper, defiasSmuggler, murlocWarrior, murloc, murlocOracle |
| 13 | hunter | surv 75% → mm 96% | 25% → 4% | 29 → 31 | looter, trapper, defiasSmuggler, murlocWarrior, murloc, murlocOracle |
| 13 | mage | fire 75% → arcane 94% | 25% → 6% | 32 → 33 | looter, trapper, defiasSmuggler, murlocWarrior, murloc, murlocOracle |
| 13 | paladin | holy 49% → holy 45% | 51% → 55% | 62 → 71 | looter, trapper, defiasSmuggler, murlocWarrior, murloc, murlocOracle |
| 13 | priest | disc 35% → disc 59% | 65% → 41% | 50 → 54 | looter, trapper, defiasSmuggler, murlocWarrior, murloc, murlocOracle |
| 13 | rogue | assn 0% → assn 0% | 100% → 100% | 18 → 18 | looter, trapper, defiasSmuggler, murlocWarrior, murloc, murlocOracle |
| 13 | warlock | destro 90% → aff 100% | 10% → 0% | 28 → 29 | looter, trapper, defiasSmuggler, murlocWarrior, murloc, murlocOracle |
| 13 | warrior | prot 2% → prot 1% | 98% → 99% | 27 → 26 | looter, trapper, defiasSmuggler, murlocWarrior, murloc, murlocOracle |
| 14 | druid | resto 25% → resto 3% | 75% → 97% | 76 → 57 | pillager, defiasSmuggler, murloc |
| 14 | hunter | mm 95% → surv 77% | 5% → 23% | 31 → 31 | pillager, defiasSmuggler, murloc |
| 14 | mage | arcane 90% → arcane 68% | 10% → 32% | 30 → 28 | pillager, defiasSmuggler, murloc |
| 14 | paladin | holy 55% → ret 37% | 45% → 63% | 59 → 56 | pillager, defiasSmuggler, murloc |
| 14 | priest | holy 98% → shadow 87% | 2% → 13% | 51 → 52 | pillager, defiasSmuggler, murloc |
| 14 | rogue | subt 0% → assn 0% | 100% → 100% | 22 → 18 | pillager, defiasSmuggler, murloc |
| 14 | warlock | aff 98% → aff 82% | 2% → 18% | 26 → 25 | pillager, defiasSmuggler, murloc |
| 14 | warrior | prot 8% → prot 0% | 92% → 100% | 33 → 26 | pillager, defiasSmuggler, murloc |
| 15 | druid | resto 28% → resto 51% | 72% → 49% | 58 → 74 | courier, trapper, pillager, looter |
| 15 | hunter | surv 94% → surv 81% | 6% → 19% | 30 → 31 | courier, trapper, pillager, looter |
| 15 | mage | arcane 79% → frost 78% | 21% → 22% | 29 → 28 | courier, trapper, pillager, looter |
| 15 | paladin | holy 68% → ret 40% | 32% → 60% | 53 → 60 | courier, trapper, pillager, looter |
| 15 | priest | disc 79% → holy 78% | 21% → 22% | 47 → 53 | courier, trapper, pillager, looter |
| 15 | rogue | assn 0% → combat 0% | 100% → 100% | 20 → 18 | courier, trapper, pillager, looter |
| 15 | warlock | aff 100% → aff 82% | 0% → 18% | 29 → 27 | courier, trapper, pillager, looter |
| 15 | warrior | prot 10% → prot 0% | 90% → 100% | 29 → 29 | courier, trapper, pillager, looter |
| 16 | druid | resto 45% → resto 15% | 55% → 85% | 64 → 45 | pillager, murlocTidehunter, murlocOracle |
| 16 | hunter | bm 77% → surv 77% | 23% → 23% | 26 → 26 | pillager, murlocTidehunter, murlocOracle |
| 16 | mage | fire 88% → frost 72% | 12% → 28% | 29 → 24 | pillager, murlocTidehunter, murlocOracle |
| 16 | paladin | holy 63% → ret 22% | 37% → 78% | 56 → 47 | pillager, murlocTidehunter, murlocOracle |
| 16 | priest | holy 70% → disc 58% | 30% → 42% | 48 → 46 | pillager, murlocTidehunter, murlocOracle |
| 16 | rogue | assn 0% → combat 0% | 100% → 100% | 21 → 14 | pillager, murlocTidehunter, murlocOracle |
| 16 | warlock | aff 92% → destro 75% | 8% → 25% | 28 → 25 | pillager, murlocTidehunter, murlocOracle |
| 16 | warrior | prot 2% → prot 0% | 98% → 100% | 31 → 20 | pillager, murlocTidehunter, murlocOracle |
| 17 | druid | balance 62% → bear 28% | 38% → 72% | 61 → 44 | pillager, murlocTidehunter, murlocOracle |
| 17 | hunter | bm 85% → surv 83% | 15% → 17% | 26 → 26 | pillager, murlocTidehunter, murlocOracle |
| 17 | mage | arcane 93% → fire 70% | 7% → 30% | 30 → 24 | pillager, murlocTidehunter, murlocOracle |
| 17 | paladin | ret 93% → ret 50% | 7% → 50% | 45 → 41 | pillager, murlocTidehunter, murlocOracle |
| 17 | priest | disc 68% → holy 55% | 32% → 45% | 52 → 47 | pillager, murlocTidehunter, murlocOracle |
| 17 | rogue | assn 3% → subt 0% | 97% → 100% | 23 → 15 | pillager, murlocTidehunter, murlocOracle |
| 17 | warlock | destro 92% → demo 70% | 8% → 30% | 30 → 25 | pillager, murlocTidehunter, murlocOracle |
| 17 | warrior | prot 25% → prot 0% | 75% → 100% | 33 → 21 | pillager, murlocTidehunter, murlocOracle |
| 18 | druid | balance 57% → bear 42% | 43% → 58% | 59 → 46 | pillager, murlocTidehunter, murlocOracle |
| 18 | hunter | mm 100% → mm 82% | 0% → 18% | 23 → 23 | pillager, murlocTidehunter, murlocOracle |
| 18 | mage | arcane 83% → arcane 68% | 17% → 32% | 32 → 25 | pillager, murlocTidehunter, murlocOracle |
| 18 | paladin | ret 93% → ret 47% | 7% → 53% | 47 → 42 | pillager, murlocTidehunter, murlocOracle |
| 18 | priest | disc 97% → disc 63% | 3% → 37% | 53 → 51 | pillager, murlocTidehunter, murlocOracle |
| 18 | rogue | assn 7% → combat 0% | 93% → 100% | 25 → 16 | pillager, murlocTidehunter, murlocOracle |
| 18 | warlock | aff 100% → destro 97% | 0% → 3% | 27 → 27 | pillager, murlocTidehunter, murlocOracle |
| 18 | warrior | prot 20% → prot 0% | 80% → 100% | 33 → 21 | pillager, murlocTidehunter, murlocOracle |
| 19 | druid | balance 63% → bear 40% | 37% → 60% | 62 → 48 | pillager, murlocTidehunter, murlocOracle |
| 19 | hunter | mm 100% → mm 78% | 0% → 22% | 24 → 24 | pillager, murlocTidehunter, murlocOracle |
| 19 | mage | fire 92% → arcane 72% | 8% → 28% | 31 → 25 | pillager, murlocTidehunter, murlocOracle |
| 19 | paladin | ret 93% → prot 43% | 7% → 57% | 50 → 40 | pillager, murlocTidehunter, murlocOracle |
| 19 | priest | disc 77% → disc 40% | 23% → 60% | 54 → 50 | pillager, murlocTidehunter, murlocOracle |
| 19 | rogue | assn 5% → combat 0% | 95% → 100% | 25 → 16 | pillager, murlocTidehunter, murlocOracle |
| 19 | warlock | aff 100% → destro 93% | 0% → 7% | 28 → 28 | pillager, murlocTidehunter, murlocOracle |
| 19 | warrior | prot 5% → prot 0% | 95% → 100% | 32 → 20 | pillager, murlocTidehunter, murlocOracle |
| 20 | druid | balance 48% → bear 27% | 52% → 73% | 59 → 46 | pillager, murlocTidehunter, murlocOracle |
| 20 | hunter | mm 100% → mm 97% | 0% → 3% | 24 → 25 | pillager, murlocTidehunter, murlocOracle |
| 20 | mage | arcane 85% → fire 62% | 15% → 38% | 38 → 31 | pillager, murlocTidehunter, murlocOracle |
| 20 | paladin | ret 88% → ret 38% | 12% → 62% | 50 → 43 | pillager, murlocTidehunter, murlocOracle |
| 20 | priest | holy 97% → holy 58% | 3% → 42% | 52 → 41 | pillager, murlocTidehunter, murlocOracle |
| 20 | rogue | subt 5% → combat 0% | 95% → 100% | 25 → 16 | pillager, murlocTidehunter, murlocOracle |
| 20 | warlock | aff 100% → destro 95% | 0% → 5% | 26 → 26 | pillager, murlocTidehunter, murlocOracle |
| 20 | warrior | prot 47% → prot 15% | 53% → 85% | 34 → 24 | pillager, murlocTidehunter, murlocOracle |

## Проверки

- `node scripts/test_*.cjs` — все 90 зелёные (параллельно по 3); `test_enemy_skills_classic.cjs` — 28, `test_battle_timeline.cjs` — 7, `test_arms_proto.cjs` — 15 (новый sha).
- `python3 scripts/check_source_edits.py`, `python3 scripts/build_creature_spells.py --check`, `test_no_version_names.cjs`, `test_shared_modules.cjs` — OK.
- Сборка `build_game.py`, `build_combined_preview.py`, `build_entry_preview.py` — OK.
- Браузерные: все 39 `scripts/test_*browser*.py` зелёные. Время — попеременно main (`81b1dfa` = main `a265c99` + план) и ветка, тест за тестом, в одних условиях машины: **main 2236,6 с, ветка 2205,6 с**. `test_battle_turn_seconds`: 132,4 → 121,5 с (новая часть — полоса каста Мародёра на x1 и x4; пауза 24 с у воина заменена ожиданием, x4 бандитов — в том же бою). Прежний замер main 2032,6 с (`af7b67c`) был до PR 1 и на другой нагрузке машины; первый последовательный прогон ветки дал 2276 с — поэтому замер повторён попеременно.
- Упавшие по ходу работы: `test_battle_turn_seconds` (старая часть стояла на мурлоках побережья — теперь враги Classic; перенесена на Красногорье), часть бандитов на x4 ждала ход без промахов (везение; теперь промахи не ждутся), каст Мародёра у воина Защиты не случался (Удар щитом держит огонь под блоком — верно; герой теста — паладин). Без изменения кода ничего не падало, в Х9 нечего записать.

## Видео и скриншоты владельцу (телефон 412×915)

Видео записаны в размере окна и растянуты ×2 (ffmpeg), скриншоты — `device_scale_factor` 2; синтетические сохранения. Папка `review-enemy-skills/` (не в репозитории):
- `westfall-pillager-x1.mp4`, `westfall-pillager-x4.mp4` — паладин Воздаяние 15 ур. против Мародёра и Контрабандиста («wf_sander4»): Огненный шар с полосой каста над Мародёром, Удар в спину;
- `westfall-looter-x1.mp4`, `westfall-looter-x4.mp4` — воин Оружие 13 ур. против Грабителя и Охотника («wf_bandanas»): Разоружение (бьёт без оружия 6 с), Удар в спину;
- `westfall-pillager-cast-x1.png`, `westfall-pillager-cast-x4.png` — полоса каста над врагом; `westfall-looter-disarm-x1.png` — разоружение.
