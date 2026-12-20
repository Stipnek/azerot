# Умения врагов из данных Classic: основа и Элвинн (2026-12-19)

Разбор и решения владельца В1–В14: [enemy-skills-2026-12-19.md](../enemy-skills-2026-12-19.md). Это PR 1 из двух: основа и Элвинн. PR 2 — Западный край.

Ветка `claude/confident-bell-j49xxh` от main `af7b67c`.

## Что сделано

| Файл | Что |
|---|---|
| `scripts/build_creature_spells.py` (новый генератор) | Читает MaNGOS Zero database `325948a` (`creature_template`, `creature_ai_scripts`, `creature_spells`, файлы закреплены SHA256) и таблицы клиента Classic Era 1.15.9.71313 (wago.tools). Пишет снимок `scripts/data/classic-creature-spell-misc.json` и данные `src/generated/classic-creature-spells.json`: у каждого врага зоны — умения (список или событие EventAI, шанс, первый раз и повтор в секундах, цель), бегство (порог), энергия (100 × PowerMultiplier); у заклинаний — время каста, школа, цена (мана, ярость или энергия), дальность, ранги уровня, снятие, эффекты. `--check` сверяет. |
| `src/core/classic-stats.js` | `creatureSpellPoints` — очки эффекта от уровня существа, как `Spell::CalculateDamage`. |
| `src/scripts/script-05/165-enemy-skills.js` (новая часть) | Ход врага Classic: часы 6 с, шаг 0,1 с. Список проверяется раз в 1,2 с, события — раз в 0,5 с, по правилам `CreatureAI::DoSpellsListCasts` / `CreatureEventAI`. Если шанс не выпал, ставится новая задержка повтора. Если отказ (оглушён, нет маны или энергии), повтор на следующей проверке. Цена — из данных, восстановление — как у сервера. Удары «на следующий замах» заменяют белый удар; каст — событие с `end`, урон в конце, без ударов во время каста. Эффекты на героях: оглушение (по секундам Classic, с убыванием), пронзённая броня, замедление атак, яд (ДоТ со снятием), бонус к урону, стойка. Бегство на пороге, возврат с копией; если героев держат замедление, корни или оглушение — бегства нет. Текст умений для панели врага. |
| `110-battle-setup.js` | Враг из Classic (`classicFoe`): скорость хода как у героя, ИИ `classic`, без придуманных `skills`, разброс урона удара. |
| `170-step.js`, `160-enemy-ai.js` | Начало хода (`foeTurnBegin`) и ход (`foeTurn`) врага Classic. |
| `120-battle-core.js` | Удар врага — отдельный удар (`opt.blow`): без деления на долю хода, отражения и ответные удары — на удар. Множитель стойки, недосягаемость бегущего, школа ДоТ, замедление атак героя. |
| `130-auto-use.js` | Оглушение короче хода: герой теряет секунды, а не весь ход (`heroClockStart`); враги вне досягаемости ближнего боя не выбираются целью. |
| `220-warrior-classic.js`, `229-warlock-classic.js` | Ответные удары и отражения — на один удар врага. Броня после Раскола — с пронзённой бронёй. |
| `250-api.js` | `api.enemySkills` для тестов. |
| `script-06/170-battle-playback.js` | У врага Classic каждый удар показывается на своей секунде хода. |
| `scripts/core_sources.py`, `scripts/check_source_edits.py` | Встраивание данных; генератор в списке. |
| `scripts/test_enemy_skills_classic.cjs` (новый) | 13 проверок: данные и источник; ход 6 с без выдуманных умений; удары по одному; Пинок (очередь, срабатывание, оглушение 2 с, потеря секунд героем); неудачный шанс и убывание оглушения; Дробитель; Ядовитый тычок; Морган без энергии; бегство с подмогой, пойман, босс; Взмах; Оборонительная стойка; синтетический каст 3 с (урон через время каста). |
| `scripts/test_battle_turn_seconds_browser.py` | Добавлен бой с врагом Classic на x1 и x4: удары на ожидаемых секундах хода. |
| `scripts/sim_player_path.cjs` | В JSON — длительность боя (`secs`). |

### Изменённые тесты и почему

- `test_warrior_ranks.cjs`: тест оглушения переписан под Classic — оглушённый на 1–2 с герой бьёт с секунды 1 или 2, а не теряет ход. Тест Жажды смерти получил полную ярость в бешенстве: прежний результат держался на случайном зерне.
- `test_distance_charge.cjs`: ИИ врагов Элвинна — `classic` вместо `brute`.
- `scripts/fixtures/class-rules-known.json`: известные расхождения ESK1 (лечения, которые теперь не нужны в бою Элвинна на 1 ур., Скачок мага 20 ур.). Сняты два расхождения Очищения паладина 8–9 ур. (теперь срабатывает: появился яд).
- `scripts/fixtures/arms-proto-flagoff-baseline.json` не менялся, `test_arms_proto.cjs` зелёный.

## Источник каждого умения (MaNGOS Zero database `325948a`)

| Враг | entry | Умения |
|---|---|---|
| Бандит из Братства Справедливости | 116 | Пинок (8646) — creature_spells, шанс 65%, первый раз 4–4 с, повтор 5–9 с |
| Лиходей из Братства Справедливости | 38 | только белые удары |
| Гаррик Тихоступ | 103 | Оборонительная стойка (7164) — EventAI aggro, шанс 100% |
| Золотозуб | 327 | бегство на 20% (EventAI) |
| Дробитель | 448 | Пронзенная броня (6016) — creature_spells, шанс 100%, первый раз 4–6 с, повтор 46–48 с; Удар головой (6730) — creature_spells, шанс 100%, первый раз 1–3 с, повтор 20–29 с; Стремительный напор (6268) — EventAI aggro, шанс 100% |
| Кобольд-рудокоп | 80 | только белые удары |
| Кобольд-шахтер | 40 | Пронзенная броня (6016) — creature_spells, шанс 100%, первый раз 4–14 с, повтор 38–42 с |
| Кобольд-проходчик | 475 | только белые удары |
| Кобольд-вредитель | 6 | только белые удары |
| Кобольд-рабочий | 257 | только белые удары |
| Морган Вымогатель | 473 | Парализующий удар (1776) — creature_spells, шанс 100%, первый раз 1–1 с, повтор 11–13 с |
| Мурлок-прибрежник | 126 | Ядовитый тычок (7357) — creature_spells, шанс 85%, первый раз 6–9 с, повтор 24–32 с; бегство на 15% (EventAI) |
| Кабан из свиты | 390 | Стремительный напор (6268) — EventAI aggro, шанс 20% |
| Принцесса | 330 | Стремительный напор (6268) — EventAI aggro, шанс 20% |
| Лесной хищник | 118 | только белые удары |
| Гонец стаи Речной Лапы | 478 | Взмах (3391) — creature_spells, шанс 100%, первый раз 8–12 с, повтор 15–20 с; Взмах (8876) — EventAI spawn, шанс 100% |
| Недоросток из стаи Речной Лапы | 97 | бегство на 15% (EventAI) |
| Вепрь-камнеклык | 113 | Стремительный напор (6268) — EventAI aggro, шанс 15% |
| Лесной волк | 69 | только белые удары |

Числа заклинаний — таблицы клиента Classic Era 1.15.9.71313 (Spell, SpellEffect, SpellMisc, SpellCastTimes, SpellDuration, SpellRange, SpellPower), сверены с Wowhead Classic. Оригинальный Spell.dbc 1.12 не открыт; это то же ограничение, что во всех этапах STAT-01.

Эталон правил — VMaNGOS (владелец 2026-12-20): проект, нацеленный на патч 1.12. Его база (`brotalnia/database`, world_full_14_june_2021) для 19 врагов Элвинна даёт те же списки `creature_spells`, шансы и задержки, что MaNGOS Zero. Код его сервера (`vmangos/core` `6ac8a74`, `Spell.cpp` `Spell::CheckPower`): существо применяет умения на энергии и ярости без этой силы, умения на мане без маны (класс воина) — бесплатно; ману платит только тот, у кого она есть. Поэтому Морган (воин, без маны и энергии во всех трёх базах) бьёт Парализующим ударом каждые 11–13 с; урон снимает паралич, его следующий удар тоже. В первой версии PR правило было из MaNGOS Zero (энергия = 100 × PowerMultiplier, у Моргана 0) — Морган удар не применял никогда; исправлено.

Сверка с CMaNGOS classic-db (`cmangos/classic-db` `9f8848e`, 2026-12-15; не эталон): Стремительный напор — при цели в 10–60 м, раз в 7–9 с (у нас и в VMaNGOS — в начале боя с шансом 15–20%); у Моргана ещё Удар в спину; Взмах гнолла — раз в 5–20 с; первый Пинок бандита — 4–7 с. Не взято.

## Приёмка до и после: `node scripts/sim_player_path.cjs 20 --only accept`

Худший спек на каждом уровне, все классы, N = 20. До — main `af7b67c`, после — ветка (с правкой Моргана; Моргана в боях приёмки нет, числа совпадают с HEAD до неё).

| Уровни | Победы худшего спека, среднее | Длительность боя, с | Классов ниже 70% |
|---|---|---|---|
| 2–10 (Элвинн) | 82,7% → 88,1% | 29,8 → 31,1 | 15 → 11 |
| 11–20 (Западный край) | 61,4% → 60,8% | 37,3 → 37,9 | 35 → 36 |

В Западном крае меняются бои, где стоит Мурлок-прибрежник: его запись общая с Элвинном и теперь из Classic. Хуже всего: паладин Свет 8 ур. — 72% → 52% (яд мурлока), 14 ур. — 75% → 55%. Лучше всего: охотник 5 ур. — 50% → 90%, воин Защита 5 ур. — 65% → 95%, жрец 9 ур. — 53% → 95%: у кобольдов и кабанов больше нет придуманных ударов 170%.

Полная таблица по уровням и классам:

| Ур. | Класс | Худший спек: победы до → после | Смерти до → после | Длительность боя, с: до → после | Враги |
|---|---|---|---|---|---|
| 2 | druid | bear 100% → bear 100% | 0% → 0% | 28 → 27 | defiasThug |
| 2 | hunter | mm 100% → mm 100% | 0% → 0% | 34 → 34 | defiasThug |
| 2 | mage | fire 100% → fire 100% | 0% → 0% | 15 → 15 | defiasThug |
| 2 | paladin | holy 100% → holy 100% | 0% → 0% | 36 → 37 | defiasThug |
| 2 | priest | holy 100% → holy 100% | 0% → 0% | 18 → 17 | defiasThug |
| 2 | rogue | combat 100% → combat 100% | 0% → 0% | 22 → 20 | defiasThug |
| 2 | warlock | aff 100% → aff 100% | 0% → 0% | 13 → 12 | defiasThug |
| 2 | warrior | prot 100% → prot 100% | 0% → 0% | 17 → 18 | defiasThug |
| 3 | druid | bear 100% → bear 100% | 0% → 0% | 30 → 30 | koboldWorker, koboldLaborer |
| 3 | hunter | mm 100% → mm 100% | 0% → 0% | 39 → 40 | koboldWorker, koboldLaborer |
| 3 | mage | fire 100% → fire 100% | 0% → 0% | 16 → 16 | koboldWorker, koboldLaborer |
| 3 | paladin | holy 100% → holy 100% | 0% → 0% | 42 → 39 | koboldWorker, koboldLaborer |
| 3 | priest | holy 100% → holy 100% | 0% → 0% | 21 → 21 | koboldWorker, koboldLaborer |
| 3 | rogue | combat 98% → combat 100% | 3% → 0% | 24 → 22 | koboldWorker, koboldLaborer |
| 3 | warlock | aff 100% → aff 100% | 0% → 0% | 13 → 13 | koboldWorker, koboldLaborer |
| 3 | warrior | prot 100% → prot 100% | 0% → 0% | 20 → 22 | koboldWorker, koboldLaborer |
| 4 | druid | bear 100% → bear 100% | 0% → 0% | 34 → 31 | koboldLaborer, defiasThug, timberWolf |
| 4 | hunter | mm 100% → mm 100% | 0% → 0% | 32 → 32 | koboldLaborer, defiasThug, timberWolf |
| 4 | mage | fire 100% → fire 100% | 0% → 0% | 19 → 18 | koboldLaborer, defiasThug, timberWolf |
| 4 | paladin | holy 100% → holy 100% | 0% → 0% | 28 → 28 | koboldLaborer, defiasThug, timberWolf |
| 4 | priest | holy 100% → holy 100% | 0% → 0% | 23 → 22 | koboldLaborer, defiasThug, timberWolf |
| 4 | rogue | combat 100% → combat 100% | 0% → 0% | 26 → 27 | koboldLaborer, defiasThug, timberWolf |
| 4 | warlock | aff 100% → aff 100% | 0% → 0% | 19 → 18 | koboldLaborer, defiasThug, timberWolf |
| 4 | warrior | prot 100% → prot 100% | 0% → 0% | 23 → 22 | koboldLaborer, defiasThug, timberWolf |
| 5 | druid | bear 85% → bear 100% | 15% → 0% | 45 → 44 | koboldTunneler, stonetuskBoar |
| 5 | hunter | mm 50% → mm 90% | 50% → 10% | 38 → 41 | koboldTunneler, stonetuskBoar |
| 5 | mage | fire 100% → fire 100% | 0% → 0% | 20 → 21 | koboldTunneler, stonetuskBoar |
| 5 | paladin | holy 92% → holy 100% | 7% → 0% | 30 → 30 | koboldTunneler, stonetuskBoar |
| 5 | priest | holy 100% → holy 100% | 0% → 0% | 24 → 27 | koboldTunneler, stonetuskBoar |
| 5 | rogue | combat 32% → combat 55% | 68% → 45% | 22 → 28 | koboldTunneler, stonetuskBoar |
| 5 | warlock | aff 100% → aff 100% | 0% → 0% | 20 → 20 | koboldTunneler, stonetuskBoar |
| 5 | warrior | prot 65% → prot 95% | 35% → 5% | 27 → 28 | koboldTunneler, stonetuskBoar |
| 6 | druid | bear 98% → bear 100% | 2% → 0% | 44 → 40 | stonetuskBoar, koboldTunneler, defiasThug |
| 6 | hunter | mm 95% → mm 100% | 5% → 0% | 33 → 34 | stonetuskBoar, koboldTunneler, defiasThug |
| 6 | mage | fire 100% → fire 100% | 0% → 0% | 19 → 19 | stonetuskBoar, koboldTunneler, defiasThug |
| 6 | paladin | holy 100% → holy 100% | 0% → 0% | 44 → 43 | stonetuskBoar, koboldTunneler, defiasThug |
| 6 | priest | holy 100% → holy 100% | 0% → 0% | 30 → 27 | stonetuskBoar, koboldTunneler, defiasThug |
| 6 | rogue | combat 30% → combat 72% | 70% → 28% | 26 → 33 | stonetuskBoar, koboldTunneler, defiasThug |
| 6 | warlock | aff 100% → aff 98% | 0% → 2% | 20 → 22 | stonetuskBoar, koboldTunneler, defiasThug |
| 6 | warrior | prot 85% → prot 98% | 15% → 2% | 30 → 31 | stonetuskBoar, koboldTunneler, defiasThug |
| 7 | druid | bear 95% → bear 86% | 5% → 14% | 46 → 45 | koboldMiner, koboldTunneler, riverpawRunt, riverpawOutrunner, porcineEntourage |
| 7 | hunter | mm 73% → mm 85% | 27% → 15% | 38 → 39 | koboldMiner, koboldTunneler, riverpawRunt, riverpawOutrunner, porcineEntourage |
| 7 | mage | fire 100% → fire 100% | 0% → 0% | 20 → 20 | koboldMiner, koboldTunneler, riverpawRunt, riverpawOutrunner, porcineEntourage |
| 7 | paladin | holy 83% → holy 77% | 17% → 23% | 45 → 43 | koboldMiner, koboldTunneler, riverpawRunt, riverpawOutrunner, porcineEntourage |
| 7 | priest | holy 100% → holy 96% | 0% → 4% | 28 → 30 | koboldMiner, koboldTunneler, riverpawRunt, riverpawOutrunner, porcineEntourage |
| 7 | rogue | combat 16% → combat 31% | 84% → 69% | 24 → 30 | koboldMiner, koboldTunneler, riverpawRunt, riverpawOutrunner, porcineEntourage |
| 7 | warlock | aff 100% → aff 99% | 0% → 1% | 24 → 23 | koboldMiner, koboldTunneler, riverpawRunt, riverpawOutrunner, porcineEntourage |
| 7 | warrior | prot 100% → prot 96% | 0% → 4% | 22 → 27 | koboldMiner, koboldTunneler, riverpawRunt, riverpawOutrunner, porcineEntourage |
| 8 | druid | bear 88% → bear 98% | 12% → 3% | 76 → 76 | koboldMiner, murloc |
| 8 | hunter | mm 57% → mm 65% | 43% → 35% | 41 → 49 | koboldMiner, murloc |
| 8 | mage | fire 100% → fire 100% | 0% → 0% | 22 → 22 | koboldMiner, murloc |
| 8 | paladin | holy 72% → holy 52% | 28% → 48% | 50 → 46 | koboldMiner, murloc |
| 8 | priest | holy 88% → holy 100% | 12% → 0% | 33 → 37 | koboldMiner, murloc |
| 8 | rogue | combat 8% → combat 30% | 92% → 70% | 23 → 29 | koboldMiner, murloc |
| 8 | warlock | aff 100% → aff 100% | 0% → 0% | 24 → 25 | koboldMiner, murloc |
| 8 | warrior | prot 72% → prot 85% | 28% → 15% | 26 → 28 | koboldMiner, murloc |
| 9 | druid | bear 77% → bear 98% | 23% → 2% | 70 → 69 | murloc, prowler, defiasBandit |
| 9 | hunter | mm 33% → mm 72% | 67% → 28% | 35 → 46 | murloc, prowler, defiasBandit |
| 9 | mage | fire 93% → fire 100% | 7% → 0% | 22 → 22 | murloc, prowler, defiasBandit |
| 9 | paladin | holy 40% → holy 70% | 60% → 30% | 41 → 52 | murloc, prowler, defiasBandit |
| 9 | priest | holy 53% → holy 95% | 47% → 5% | 32 → 38 | murloc, prowler, defiasBandit |
| 9 | rogue | combat 3% → combat 8% | 97% → 92% | 20 → 26 | murloc, prowler, defiasBandit |
| 9 | warlock | aff 97% → aff 100% | 3% → 0% | 22 → 24 | murloc, prowler, defiasBandit |
| 9 | warrior | prot 62% → prot 63% | 38% → 37% | 24 → 29 | murloc, prowler, defiasBandit |
| 10 | druid | resto 14% → resto 27% | 86% → 73% | 53 → 63 | defiasBandit, murloc, prowler, youngForestBear, riverpawGnoll, coyote |
| 10 | hunter | mm 99% → surv 98% | 1% → 2% | 25 → 25 | defiasBandit, murloc, prowler, youngForestBear, riverpawGnoll, coyote |
| 10 | mage | arcane 98% → fire 98% | 3% → 2% | 28 → 30 | defiasBandit, murloc, prowler, youngForestBear, riverpawGnoll, coyote |
| 10 | paladin | holy 96% → holy 87% | 4% → 13% | 53 → 58 | defiasBandit, murloc, prowler, youngForestBear, riverpawGnoll, coyote |
| 10 | priest | disc 93% → holy 95% | 7% → 5% | 41 → 42 | defiasBandit, murloc, prowler, youngForestBear, riverpawGnoll, coyote |
| 10 | rogue | subt 1% → subt 2% | 99% → 98% | 21 → 24 | defiasBandit, murloc, prowler, youngForestBear, riverpawGnoll, coyote |
| 10 | warlock | aff 100% → aff 100% | 0% → 0% | 24 → 25 | defiasBandit, murloc, prowler, youngForestBear, riverpawGnoll, coyote |
| 10 | warrior | prot 12% → prot 22% | 88% → 78% | 25 → 28 | defiasBandit, murloc, prowler, youngForestBear, riverpawGnoll, coyote |
| 11 | druid | resto 48% → resto 48% | 52% → 52% | 66 → 66 | youngGoretusk, harvester |
| 11 | hunter | mm 100% → mm 100% | 0% → 0% | 27 → 27 | youngGoretusk, harvester |
| 11 | mage | fire 98% → fire 98% | 3% → 3% | 29 → 29 | youngGoretusk, harvester |
| 11 | paladin | ret 95% → ret 95% | 5% → 5% | 59 → 59 | youngGoretusk, harvester |
| 11 | priest | holy 100% → holy 100% | 0% → 0% | 40 → 40 | youngGoretusk, harvester |
| 11 | rogue | assn 0% → assn 0% | 100% → 100% | 22 → 22 | youngGoretusk, harvester |
| 11 | warlock | aff 100% → aff 100% | 0% → 0% | 25 → 25 | youngGoretusk, harvester |
| 11 | warrior | prot 0% → prot 0% | 100% → 100% | 28 → 28 | youngGoretusk, harvester |
| 12 | druid | resto 4% → resto 4% | 96% → 96% | 54 → 58 | looter, riverpawGnoll, riverpawMiner, coyote, fleshripper, youngGoretusk, murloc |
| 12 | hunter | mm 95% → mm 96% | 5% → 4% | 28 → 28 | looter, riverpawGnoll, riverpawMiner, coyote, fleshripper, youngGoretusk, murloc |
| 12 | mage | fire 94% → fire 94% | 6% → 6% | 30 → 30 | looter, riverpawGnoll, riverpawMiner, coyote, fleshripper, youngGoretusk, murloc |
| 12 | paladin | ret 82% → ret 72% | 18% → 28% | 59 → 59 | looter, riverpawGnoll, riverpawMiner, coyote, fleshripper, youngGoretusk, murloc |
| 12 | priest | disc 81% → disc 79% | 19% → 21% | 48 → 48 | looter, riverpawGnoll, riverpawMiner, coyote, fleshripper, youngGoretusk, murloc |
| 12 | rogue | subt 0% → subt 0% | 100% → 100% | 18 → 18 | looter, riverpawGnoll, riverpawMiner, coyote, fleshripper, youngGoretusk, murloc |
| 12 | warlock | demo 99% → demo 99% | 1% → 1% | 26 → 26 | looter, riverpawGnoll, riverpawMiner, coyote, fleshripper, youngGoretusk, murloc |
| 12 | warrior | prot 4% → prot 4% | 96% → 96% | 25 → 25 | looter, riverpawGnoll, riverpawMiner, coyote, fleshripper, youngGoretusk, murloc |
| 13 | druid | resto 0% → resto 1% | 100% → 99% | 50 → 60 | looter, trapper, defiasSmuggler, murlocWarrior, murloc, murlocOracle |
| 13 | hunter | mm 76% → surv 75% | 24% → 25% | 29 → 29 | looter, trapper, defiasSmuggler, murlocWarrior, murloc, murlocOracle |
| 13 | mage | fire 78% → fire 75% | 22% → 25% | 31 → 32 | looter, trapper, defiasSmuggler, murlocWarrior, murloc, murlocOracle |
| 13 | paladin | holy 64% → holy 49% | 36% → 51% | 60 → 62 | looter, trapper, defiasSmuggler, murlocWarrior, murloc, murlocOracle |
| 13 | priest | disc 35% → disc 35% | 65% → 65% | 50 → 50 | looter, trapper, defiasSmuggler, murlocWarrior, murloc, murlocOracle |
| 13 | rogue | assn 0% → assn 0% | 100% → 100% | 18 → 18 | looter, trapper, defiasSmuggler, murlocWarrior, murloc, murlocOracle |
| 13 | warlock | destro 90% → destro 90% | 10% → 10% | 28 → 28 | looter, trapper, defiasSmuggler, murlocWarrior, murloc, murlocOracle |
| 13 | warrior | prot 3% → prot 2% | 97% → 98% | 26 → 27 | looter, trapper, defiasSmuggler, murlocWarrior, murloc, murlocOracle |
| 14 | druid | resto 27% → resto 25% | 73% → 75% | 62 → 76 | pillager, defiasSmuggler, murloc |
| 14 | hunter | mm 93% → mm 95% | 7% → 5% | 30 → 31 | pillager, defiasSmuggler, murloc |
| 14 | mage | arcane 87% → arcane 90% | 13% → 10% | 29 → 30 | pillager, defiasSmuggler, murloc |
| 14 | paladin | holy 75% → holy 55% | 25% → 45% | 56 → 59 | pillager, defiasSmuggler, murloc |
| 14 | priest | holy 98% → holy 98% | 2% → 2% | 47 → 51 | pillager, defiasSmuggler, murloc |
| 14 | rogue | subt 0% → subt 0% | 100% → 100% | 21 → 22 | pillager, defiasSmuggler, murloc |
| 14 | warlock | aff 98% → aff 98% | 2% → 2% | 27 → 26 | pillager, defiasSmuggler, murloc |
| 14 | warrior | prot 8% → prot 8% | 92% → 92% | 31 → 33 | pillager, defiasSmuggler, murloc |
| 15 | druid | resto 28% → resto 28% | 72% → 72% | 58 → 58 | courier, trapper, pillager, looter |
| 15 | hunter | surv 94% → surv 94% | 6% → 6% | 30 → 30 | courier, trapper, pillager, looter |
| 15 | mage | arcane 79% → arcane 79% | 21% → 21% | 29 → 29 | courier, trapper, pillager, looter |
| 15 | paladin | holy 68% → holy 68% | 32% → 32% | 53 → 53 | courier, trapper, pillager, looter |
| 15 | priest | disc 79% → disc 79% | 21% → 21% | 47 → 47 | courier, trapper, pillager, looter |
| 15 | rogue | assn 0% → assn 0% | 100% → 100% | 20 → 20 | courier, trapper, pillager, looter |
| 15 | warlock | aff 100% → aff 100% | 0% → 0% | 29 → 29 | courier, trapper, pillager, looter |
| 15 | warrior | prot 10% → prot 10% | 90% → 90% | 29 → 29 | courier, trapper, pillager, looter |
| 16 | druid | resto 45% → resto 45% | 55% → 55% | 64 → 64 | pillager, murlocTidehunter, murlocOracle |
| 16 | hunter | bm 77% → bm 77% | 23% → 23% | 26 → 26 | pillager, murlocTidehunter, murlocOracle |
| 16 | mage | fire 88% → fire 88% | 12% → 12% | 29 → 29 | pillager, murlocTidehunter, murlocOracle |
| 16 | paladin | holy 63% → holy 63% | 37% → 37% | 56 → 56 | pillager, murlocTidehunter, murlocOracle |
| 16 | priest | holy 70% → holy 70% | 30% → 30% | 48 → 48 | pillager, murlocTidehunter, murlocOracle |
| 16 | rogue | assn 0% → assn 0% | 100% → 100% | 21 → 21 | pillager, murlocTidehunter, murlocOracle |
| 16 | warlock | aff 92% → aff 92% | 8% → 8% | 28 → 28 | pillager, murlocTidehunter, murlocOracle |
| 16 | warrior | prot 2% → prot 2% | 98% → 98% | 31 → 31 | pillager, murlocTidehunter, murlocOracle |
| 17 | druid | balance 62% → balance 62% | 38% → 38% | 61 → 61 | pillager, murlocTidehunter, murlocOracle |
| 17 | hunter | bm 85% → bm 85% | 15% → 15% | 26 → 26 | pillager, murlocTidehunter, murlocOracle |
| 17 | mage | arcane 93% → arcane 93% | 7% → 7% | 30 → 30 | pillager, murlocTidehunter, murlocOracle |
| 17 | paladin | ret 93% → ret 93% | 7% → 7% | 45 → 45 | pillager, murlocTidehunter, murlocOracle |
| 17 | priest | disc 68% → disc 68% | 32% → 32% | 52 → 52 | pillager, murlocTidehunter, murlocOracle |
| 17 | rogue | assn 3% → assn 3% | 97% → 97% | 23 → 23 | pillager, murlocTidehunter, murlocOracle |
| 17 | warlock | destro 92% → destro 92% | 8% → 8% | 30 → 30 | pillager, murlocTidehunter, murlocOracle |
| 17 | warrior | prot 25% → prot 25% | 75% → 75% | 33 → 33 | pillager, murlocTidehunter, murlocOracle |
| 18 | druid | balance 57% → balance 57% | 43% → 43% | 59 → 59 | pillager, murlocTidehunter, murlocOracle |
| 18 | hunter | mm 100% → mm 100% | 0% → 0% | 23 → 23 | pillager, murlocTidehunter, murlocOracle |
| 18 | mage | arcane 83% → arcane 83% | 17% → 17% | 32 → 32 | pillager, murlocTidehunter, murlocOracle |
| 18 | paladin | ret 93% → ret 93% | 7% → 7% | 47 → 47 | pillager, murlocTidehunter, murlocOracle |
| 18 | priest | disc 97% → disc 97% | 3% → 3% | 53 → 53 | pillager, murlocTidehunter, murlocOracle |
| 18 | rogue | assn 7% → assn 7% | 93% → 93% | 25 → 25 | pillager, murlocTidehunter, murlocOracle |
| 18 | warlock | aff 100% → aff 100% | 0% → 0% | 27 → 27 | pillager, murlocTidehunter, murlocOracle |
| 18 | warrior | prot 20% → prot 20% | 80% → 80% | 33 → 33 | pillager, murlocTidehunter, murlocOracle |
| 19 | druid | balance 63% → balance 63% | 37% → 37% | 62 → 62 | pillager, murlocTidehunter, murlocOracle |
| 19 | hunter | mm 100% → mm 100% | 0% → 0% | 24 → 24 | pillager, murlocTidehunter, murlocOracle |
| 19 | mage | fire 92% → fire 92% | 8% → 8% | 31 → 31 | pillager, murlocTidehunter, murlocOracle |
| 19 | paladin | ret 93% → ret 93% | 7% → 7% | 50 → 50 | pillager, murlocTidehunter, murlocOracle |
| 19 | priest | disc 77% → disc 77% | 23% → 23% | 54 → 54 | pillager, murlocTidehunter, murlocOracle |
| 19 | rogue | assn 5% → assn 5% | 95% → 95% | 25 → 25 | pillager, murlocTidehunter, murlocOracle |
| 19 | warlock | aff 100% → aff 100% | 0% → 0% | 28 → 28 | pillager, murlocTidehunter, murlocOracle |
| 19 | warrior | prot 5% → prot 5% | 95% → 95% | 32 → 32 | pillager, murlocTidehunter, murlocOracle |
| 20 | druid | balance 48% → balance 48% | 52% → 52% | 59 → 59 | pillager, murlocTidehunter, murlocOracle |
| 20 | hunter | mm 100% → mm 100% | 0% → 0% | 24 → 24 | pillager, murlocTidehunter, murlocOracle |
| 20 | mage | arcane 85% → arcane 85% | 15% → 15% | 38 → 38 | pillager, murlocTidehunter, murlocOracle |
| 20 | paladin | ret 88% → ret 88% | 12% → 12% | 50 → 50 | pillager, murlocTidehunter, murlocOracle |
| 20 | priest | holy 97% → holy 97% | 3% → 3% | 52 → 52 | pillager, murlocTidehunter, murlocOracle |
| 20 | rogue | subt 5% → subt 5% | 95% → 95% | 25 → 25 | pillager, murlocTidehunter, murlocOracle |
| 20 | warlock | aff 100% → aff 100% | 0% → 0% | 26 → 26 | pillager, murlocTidehunter, murlocOracle |
| 20 | warrior | prot 47% → prot 47% | 53% → 53% | 34 → 34 | pillager, murlocTidehunter, murlocOracle |

## Проверки

- Все 90 `scripts/test_*.cjs` зелёные (в том числе `test_battle_timeline.cjs`, `test_arms_proto.cjs`, `test_class_rules.cjs`, `test_no_version_names.cjs`, `test_shared_modules.cjs`, новый `test_enemy_skills_classic.cjs`); `python3 scripts/check_source_edits.py` и `python3 scripts/build_creature_spells.py --check` — OK.
- Браузерные: все 39 `scripts/test_*browser*.py` подряд на сборках `build_game.py`, `build_combined_preview.py`, `build_entry_preview.py`, Chromium, синтетические сохранения — все зелёные.

| | main `af7b67c` | ветка `028e9a2` |
|---|---|---|
| Сумма времени 39 тестов | 2032,6 с | 2066,9 с (+34,3 с, +1,7%) |
| `test_battle_turn_seconds_browser.py` | 81,3 с | 114,2 с (новая часть: бой с бандитами Братства, враги Classic на x1 и x4) |
| остальные 38 тестов | 1951,3 с | 1952,7 с |

Время больше, чем на main, только за счёт новой проверки показа ударов врага Classic. Хвост Х30 — ускорить браузерные тесты (владелец 2026-12-20).

`test_battle_turn_seconds_browser.py` в первом прогоне упал из-за изменения в этом PR, а не случайно: бой «Зачистка побережья» приводит мурлока Classic только после мурлоков-воинов. Починка — отдельный бой с врагами Classic («manhunt»). В Х9 не записан.

## Видео и скриншоты владельцу (телефон 412×915)

Сняты на сборке ветки, синтетическое сохранение, видео растянуты ×2, скриншоты — `device_scale_factor` 2; в репозиторий не кладутся:
- воин Оружие 9 ур. против бандитов Братства и Моргана («manhunt»), x1 и x4: Пинок, оглушение героя 2 с; после правки по VMaNGOS — переснято: Парализующий удар Моргана;
- паладин Защита 10 ур. против Дробителя («hogger»), x1 и x4: Стремительный напор, Удар головой, Пронзённая броня.

Мародёр Братства (заклинатель) и полоса каста врага — в PR 2: в Элвинне нет заклинаний врагов со временем каста.
