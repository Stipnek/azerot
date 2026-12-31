# Сила спутников и сложность подземелий: замер 2026-12-31

Игра не менялась, main `57eb341a`. Герои: воин Защиты, жрец Света, маг огня, разбойник Боя; спутники 1★ серые (rar 0) и зелёные (rar 1); по 6 походов на героя (24 на строку), авто с отдыхом. quests — вещи заданий и торговца, green — полный зелёный комплект.

- **now** — лимит как в игре: средний уровень надетых вещей, не ниже 0,5.
- **new** — сумма пяти характеристик героя ÷ сумма полного зелёного комплекта его уровня, пустая ячейка 0, не ниже 0,3 (0,3 — наше число). Сила заклинаний и прочие свойства вещей в сумму не входят.
- ratio — лимит; dead/run — гибели за поход; hp и mana — остаток после комнаты.

**Поправка.** Первые таблицы внизу («new») считались с пределом движка 0,5, а не 0,3: `lib_engine_load.cjs` берёт исходники из текущей папки, а скрипт запускался не из копии. Верная таблица — следующая.

## Итог: main против нового лимита в коде

rar 0 — серые 1★, 4 — легендарные 1★; 6 походов на героя, 24 на строку; now — `57eb341a`. Лимит считает и силу атаки, лечения и заклинаний.

```
deadmines 17 quests 0 new ratio 0.44 clear 0% dead/run 6.6 hp 72% mana 12% rests 7.9 | mag0 war0 rog0 pri0
deadmines 17 quests 0 now ratio 0.63 clear 0% dead/run 6.0 hp 76% mana 15% rests 8.1 | rog0 mag0 war0 pri0
deadmines 17 quests 4 new ratio 0.44 clear 0% dead/run 6.0 hp 75% mana 15% rests 7.9 | mag0 rog0 war0 pri0
deadmines 17 quests 4 now ratio 0.63 clear 25% dead/run 5.3 hp 78% mana 17% rests 8.9 | rog33 war67 mag0 pri0
deadmines 19 quests 0 new ratio 0.33 clear 16% dead/run 5.5 hp 78% mana 14% rests 9.0 | pri0 war33 mag0 rog33
deadmines 19 quests 0 now ratio 0.59 clear 33% dead/run 4.2 hp 81% mana 19% rests 9.0 | war50 rog50 mag33 pri0
deadmines 19 quests 4 new ratio 0.33 clear 16% dead/run 5.3 hp 79% mana 15% rests 9.0 | mag0 war33 pri0 rog33
deadmines 19 quests 4 now ratio 0.59 clear 66% dead/run 2.6 hp 85% mana 22% rests 9.0 | war83 rog100 mag33 pri50
gnomeregan 26 quests 0 new ratio 0.40 clear 33% dead/run 5.0 hp 74% mana 21% rests 10.5 | war33 pri17 mag0 rog83
gnomeregan 26 quests 0 now ratio 0.67 clear 79% dead/run 1.8 hp 80% mana 28% rests 10.8 | war83 mag67 pri83 rog83
gnomeregan 26 quests 4 new ratio 0.40 clear 45% dead/run 3.5 hp 77% mana 25% rests 10.5 | mag0 war83 pri17 rog83
gnomeregan 26 quests 4 now ratio 0.67 clear 83% dead/run 1.5 hp 81% mana 32% rests 10.9 | mag83 war100 pri67 rog83
gnomeregan 29 quests 0 new ratio 0.39 clear 100% dead/run 0.1 hp 85% mana 40% rests 11.0 | mag100 war100 pri100 rog100
gnomeregan 29 quests 0 now ratio 0.63 clear 100% dead/run 0.1 hp 86% mana 46% rests 11.0 | war100 mag100 pri100 rog100
gnomeregan 29 quests 4 new ratio 0.39 clear 100% dead/run 0.2 hp 85% mana 43% rests 11.0 | mag100 war100 rog100 pri100
gnomeregan 29 quests 4 now ratio 0.63 clear 100% dead/run 0.0 hp 86% mana 50% rests 11.0 | war100 mag100 pri100 rog100
stockade 21 quests 0 new ratio 0.30 clear 75% dead/run 3.5 hp 84% mana 10% rests 8.7 | war100 mag33 rog83 pri83
stockade 21 quests 0 now ratio 0.57 clear 95% dead/run 1.1 hp 90% mana 15% rests 9.0 | war100 mag83 rog100 pri100
stockade 21 quests 4 new ratio 0.30 clear 87% dead/run 2.3 hp 86% mana 11% rests 8.7 | war100 mag83 rog67 pri100
stockade 21 quests 4 now ratio 0.57 clear 100% dead/run 0.6 hp 91% mana 19% rests 9.0 | war100 rog100 mag100 pri100
stockade 25 quests 0 new ratio 0.39 clear 100% dead/run 0.0 hp 92% mana 32% rests 9.0 | mag100 war100 rog100 pri100
stockade 25 quests 0 now ratio 0.65 clear 100% dead/run 0.0 hp 92% mana 39% rests 9.0 | war100 mag100 rog100 pri100
stockade 25 quests 4 new ratio 0.39 clear 100% dead/run 0.0 hp 92% mana 36% rests 9.0 | mag100 war100 pri100 rog100
stockade 25 quests 4 now ratio 0.65 clear 100% dead/run 0.0 hp 92% mana 43% rests 9.0 | war100 mag100 rog100 pri100
```

На рекомендуемом уровне Тюрьма и Гномреган проходятся в 100% при обоих расчётах; ниже его новый лимит заметно труднее. Лишний враг в комнате на своём уровне ничего не менял (таблица внизу). 

Промежуточные уровни, новый лимит:

```
deadmines 20 quests 0 new ratio 0.32 clear 79% dead/run 1.8 hp 85% mana 22% rests 9.0 | mag83 rog100 pri50 war83
deadmines 20 quests 4 new ratio 0.32 clear 95% dead/run 1.2 hp 86% mana 24% rests 9.0 | mag83 rog100 war100 pri100
deadmines 21 quests 0 new ratio 0.30 clear 100% dead/run 0.9 hp 88% mana 25% rests 9.0 | war100 rog100 mag100 pri100
deadmines 21 quests 4 new ratio 0.30 clear 100% dead/run 0.5 hp 89% mana 28% rests 9.0 | mag100 war100 rog100 pri100
gnomeregan 27 quests 0 new ratio 0.44 clear 87% dead/run 2.0 hp 80% mana 26% rests 10.9 | war100 mag50 pri100 rog100
gnomeregan 27 quests 4 new ratio 0.44 clear 91% dead/run 1.4 hp 81% mana 29% rests 10.9 | mag83 rog100 war83 pri100
gnomeregan 28 quests 0 new ratio 0.42 clear 100% dead/run 0.0 hp 84% mana 36% rests 11.0 | war100 rog100 mag100 pri100
gnomeregan 28 quests 4 new ratio 0.42 clear 100% dead/run 0.0 hp 84% mana 38% rests 11.0 | mag100 war100 rog100 pri100
stockade 23 quests 0 new ratio 0.30 clear 100% dead/run 0.5 hp 91% mana 19% rests 9.0 | mag100 war100 pri100 rog100
stockade 23 quests 4 new ratio 0.30 clear 100% dead/run 0.2 hp 92% mana 22% rests 9.0 | mag100 war100 pri100 rog100
```

## Сверка чисел с VMaNGOS

Здоровье и броня в бою совпали с базой (creature_classlevelstats × множители) у проверенных: Гоблин-корабел 1452/822, Ветроплет 1215/654, Черный страж 1452/781, ван Клиф 4168/815, Каторжник и Заключенный 2097/992, Базиль Тредд 2715/1127, Обнулятор 32 уровня 5285, Механический страж 3171/1844. Урон удара берётся генератором по той же формуле, что в Creature.cpp; отдельно в бою не сверялся. Ван Клиф: в базе рядом два Черных стража, на 50% здоровья зовёт союзников (5200), как у нас. Ошибки в числах не найдено.

Предположение, не замер: на своём уровне легко, потому что отряд отдыхает до полного после каждой комнаты, не собирает лишних врагов и почти не ошибается (ловушка, разоружение, урон по площади вовремя). В Classic на палубе гибли чаще, вероятно, от лишних врагов.

## Где гибли живые игроки Classic (Deathlog)

Источник: github.com/Deathwing/Deathlog, `database/db_vanilla*.json`, 1 453 499 записей, хардкорные серверы Classic Era; счёт по `instance_id` 36, 34, 90. Это число смертей, не доля прошедших: сколько было походов, неизвестно; хардкорные игроки осторожнее обычных и часто приходят выше уровнем. У части записей убийца неизвестен (`-1`).

| Подземелье | Смертей | Середина (медиана) | Больше всего смертей | Главные убийцы |
|---|---|---|---|---|
| Мёртвые копи | 9928 | 20 | 18–22 | Ветроплет 1251, Пират 1136, Гоблин-корабел 613, Черный страж 511, ван Клиф 451 |
| Тюрьма | 4880 | 27 | 24–29 | Заключенный 1127, Базиль Тредд 794, Мятежник 503, Пленник 436 |
| Гномреган | 4329 | 32 | 30–34 | Мина Черного Железа 696, Посланник Черного Железа 594, Обнулятор 382, Механический страж 261 |

У нас (вещи заданий, серые спутники, старый лимит, 24 похода), гибели по комнатам: копи 19 — ван Клиф 90 из 102, палуба 2; копи 20 — ван Клиф 10 из 12; Тюрьма 21 — Базиль Тредд 15 из 27; Гномреган 26 — двор Посланников 39 из 44; Гномреган 27 — двор 9 из 12.

Сходится: опасное место Гномрегана (Посланники с минами), Базиль Тредд. Расходится: в копях у нас убивает почти один ван Клиф, в Classic — палуба с пиратами; Тюрьма и Гномреган у нас становятся лёгкими на несколько уровней раньше, чем там гибли люди.

## Старый и новый лимит
```
deadmines 17 green 0 new ratio 1.00 clear 66% dead/run 3.2 hp 84% mana 23% rests 9.0 | mag33 rog83 war100 pri50
deadmines 17 green 0 now ratio 1.00 clear 66% dead/run 3.2 hp 84% mana 23% rests 9.0 | mag33 rog83 war100 pri50
deadmines 17 green 1 new ratio 1.00 clear 66% dead/run 3.0 hp 84% mana 24% rests 9.0 | mag17 rog83 war100 pri67
deadmines 17 green 1 now ratio 1.00 clear 66% dead/run 3.0 hp 84% mana 24% rests 9.0 | mag17 rog83 war100 pri67
deadmines 17 quests 0 new ratio 0.44 clear 0% dead/run 6.1 hp 75% mana 13% rests 8.0 | rog0 mag0 war0 pri0
deadmines 17 quests 0 now ratio 0.63 clear 0% dead/run 6.0 hp 76% mana 15% rests 8.1 | rog0 mag0 pri0 war0
deadmines 17 quests 1 new ratio 0.44 clear 0% dead/run 6.2 hp 75% mana 14% rests 8.1 | mag0 rog0 war0 pri0
deadmines 17 quests 1 now ratio 0.63 clear 0% dead/run 6.2 hp 75% mana 15% rests 8.5 | rog0 mag0 war0 pri0
deadmines 19 green 0 new ratio 1.00 clear 100% dead/run 0.5 hp 89% mana 30% rests 9.0 | war100 pri100 mag100 rog100
deadmines 19 green 0 now ratio 1.00 clear 100% dead/run 0.5 hp 89% mana 30% rests 9.0 | war100 pri100 rog100 mag100
deadmines 19 green 1 new ratio 1.00 clear 100% dead/run 0.5 hp 88% mana 32% rests 9.0 | war100 pri100 mag100 rog100
deadmines 19 green 1 now ratio 1.00 clear 100% dead/run 0.5 hp 88% mana 32% rests 9.0 | war100 pri100 mag100 rog100
deadmines 19 quests 0 new ratio 0.35 clear 33% dead/run 4.7 hp 80% mana 17% rests 9.0 | war50 pri0 mag33 rog50
deadmines 19 quests 0 now ratio 0.59 clear 33% dead/run 4.2 hp 81% mana 19% rests 9.0 | war50 pri0 mag33 rog50
deadmines 19 quests 1 new ratio 0.35 clear 33% dead/run 4.7 hp 80% mana 18% rests 9.0 | war50 pri17 rog50 mag17
deadmines 19 quests 1 now ratio 0.59 clear 37% dead/run 4.2 hp 81% mana 19% rests 9.0 | war50 pri17 rog50 mag33
deadmines 22 green 0 new ratio 1.00 clear 100% dead/run 0.0 hp 90% mana 52% rests 9.0 | mag100 pri100 war100 rog100
deadmines 22 green 0 now ratio 1.00 clear 100% dead/run 0.0 hp 90% mana 52% rests 9.0 | pri100 mag100 war100 rog100
deadmines 22 green 1 new ratio 1.00 clear 100% dead/run 0.0 hp 90% mana 52% rests 9.0 | mag100 rog100 war100 pri100
deadmines 22 green 1 now ratio 1.00 clear 100% dead/run 0.0 hp 90% mana 52% rests 9.0 | mag100 pri100 war100 rog100
deadmines 22 quests 0 new ratio 0.34 clear 100% dead/run 0.2 hp 90% mana 35% rests 9.0 | pri100 war100 mag100 rog100
deadmines 22 quests 0 now ratio 0.59 clear 100% dead/run 0.1 hp 90% mana 38% rests 9.0 | pri100 war100 mag100 rog100
deadmines 22 quests 1 new ratio 0.34 clear 100% dead/run 0.1 hp 90% mana 35% rests 9.0 | pri100 mag100 war100 rog100
deadmines 22 quests 1 now ratio 0.59 clear 100% dead/run 0.1 hp 90% mana 38% rests 9.0 | pri100 war100 mag100 rog100
gnomeregan 26 green 0 new ratio 1.00 clear 100% dead/run 0.2 hp 84% mana 41% rests 11.0 | mag100 war100 rog100 pri100
gnomeregan 26 green 0 now ratio 1.00 clear 100% dead/run 0.2 hp 84% mana 41% rests 11.0 | mag100 war100 pri100 rog100
gnomeregan 26 green 1 new ratio 1.00 clear 100% dead/run 0.1 hp 84% mana 43% rests 11.0 | mag100 rog100 war100 pri100
gnomeregan 26 green 1 now ratio 1.00 clear 100% dead/run 0.1 hp 84% mana 43% rests 11.0 | mag100 rog100 war100 pri100
gnomeregan 26 quests 0 new ratio 0.42 clear 54% dead/run 3.4 hp 77% mana 24% rests 10.6 | mag0 war83 pri33 rog100
gnomeregan 26 quests 0 now ratio 0.67 clear 79% dead/run 1.8 hp 80% mana 28% rests 10.8 | war83 mag67 pri83 rog83
gnomeregan 26 quests 1 new ratio 0.42 clear 54% dead/run 3.4 hp 77% mana 24% rests 10.6 | mag0 war83 pri33 rog100
gnomeregan 26 quests 1 now ratio 0.67 clear 79% dead/run 2.2 hp 79% mana 29% rests 10.8 | mag33 war100 pri83 rog100
gnomeregan 29 green 0 new ratio 1.00 clear 100% dead/run 0.0 hp 87% mana 58% rests 11.0 | war100 mag100 rog100 pri100
gnomeregan 29 green 0 now ratio 1.00 clear 100% dead/run 0.0 hp 87% mana 58% rests 11.0 | war100 mag100 rog100 pri100
gnomeregan 29 green 1 new ratio 1.00 clear 100% dead/run 0.0 hp 87% mana 58% rests 11.0 | war100 mag100 rog100 pri100
gnomeregan 29 green 1 now ratio 1.00 clear 100% dead/run 0.0 hp 87% mana 58% rests 11.0 | war100 mag100 rog100 pri100
gnomeregan 29 quests 0 new ratio 0.43 clear 100% dead/run 0.2 hp 85% mana 42% rests 11.0 | war100 pri100 mag100 rog100
gnomeregan 29 quests 0 now ratio 0.63 clear 100% dead/run 0.1 hp 86% mana 46% rests 11.0 | war100 pri100 mag100 rog100
gnomeregan 29 quests 1 new ratio 0.43 clear 100% dead/run 0.2 hp 85% mana 43% rests 11.0 | war100 mag100 rog100 pri100
gnomeregan 29 quests 1 now ratio 0.63 clear 100% dead/run 0.1 hp 86% mana 46% rests 11.0 | war100 mag100 pri100 rog100
gnomeregan 33 green 0 new ratio 1.00 clear 100% dead/run 0.0 hp 90% mana 65% rests 11.0 | war100 mag100 pri100 rog100
gnomeregan 33 green 0 now ratio 1.00 clear 100% dead/run 0.0 hp 90% mana 65% rests 11.0 | war100 mag100 pri100 rog100
gnomeregan 33 green 1 new ratio 1.00 clear 100% dead/run 0.0 hp 90% mana 66% rests 11.0 | war100 mag100 rog100 pri100
gnomeregan 33 green 1 now ratio 1.00 clear 100% dead/run 0.0 hp 90% mana 66% rests 11.0 | war100 mag100 pri100 rog100
gnomeregan 33 quests 0 new ratio 0.50 clear 100% dead/run 0.1 hp 89% mana 57% rests 11.0 | war100 pri100 mag100 rog100
gnomeregan 33 quests 0 now ratio 0.67 clear 100% dead/run 0.0 hp 90% mana 59% rests 11.0 | war100 pri100 mag100 rog100
gnomeregan 33 quests 1 new ratio 0.50 clear 100% dead/run 0.2 hp 89% mana 57% rests 11.0 | war100 pri100 mag100 rog100
gnomeregan 33 quests 1 now ratio 0.67 clear 100% dead/run 0.0 hp 90% mana 60% rests 11.0 | war100 pri100 mag100 rog100
stockade 21 green 0 new ratio 1.00 clear 100% dead/run 0.1 hp 92% mana 29% rests 9.0 | mag100 rog100 war100 pri100
stockade 21 green 0 now ratio 1.00 clear 100% dead/run 0.1 hp 92% mana 29% rests 9.0 | war100 rog100 mag100 pri100
stockade 21 green 1 new ratio 1.00 clear 100% dead/run 0.0 hp 92% mana 31% rests 9.0 | mag100 rog100 war100 pri100
stockade 21 green 1 now ratio 1.00 clear 100% dead/run 0.0 hp 92% mana 31% rests 9.0 | mag100 rog100 war100 pri100
stockade 21 quests 0 new ratio 0.31 clear 91% dead/run 1.5 hp 88% mana 14% rests 9.0 | war100 mag67 rog100 pri100
stockade 21 quests 0 now ratio 0.57 clear 95% dead/run 1.1 hp 90% mana 15% rests 9.0 | war100 mag83 rog100 pri100
stockade 21 quests 1 new ratio 0.31 clear 95% dead/run 1.2 hp 89% mana 13% rests 9.0 | war100 mag83 rog100 pri100
stockade 21 quests 1 now ratio 0.57 clear 95% dead/run 0.8 hp 90% mana 15% rests 9.0 | war100 mag83 rog100 pri100
stockade 25 green 0 new ratio 1.00 clear 100% dead/run 0.0 hp 93% mana 52% rests 9.0 | mag100 pri100 war100 rog100
stockade 25 green 0 now ratio 1.00 clear 100% dead/run 0.0 hp 93% mana 52% rests 9.0 | mag100 war100 pri100 rog100
stockade 25 green 1 new ratio 1.00 clear 100% dead/run 0.0 hp 93% mana 53% rests 9.0 | mag100 war100 rog100 pri100
stockade 25 green 1 now ratio 1.00 clear 100% dead/run 0.0 hp 93% mana 53% rests 9.0 | mag100 war100 pri100 rog100
stockade 25 quests 0 new ratio 0.41 clear 100% dead/run 0.0 hp 92% mana 35% rests 9.0 | war100 pri100 mag100 rog100
stockade 25 quests 0 now ratio 0.65 clear 100% dead/run 0.0 hp 92% mana 39% rests 9.0 | war100 pri100 mag100 rog100
stockade 25 quests 1 new ratio 0.41 clear 100% dead/run 0.0 hp 92% mana 36% rests 9.0 | mag100 war100 pri100 rog100
stockade 25 quests 1 now ratio 0.65 clear 100% dead/run 0.0 hp 92% mana 40% rests 9.0 | war100 mag100 pri100 rog100
stockade 28 green 0 new ratio 1.00 clear 100% dead/run 0.0 hp 94% mana 62% rests 9.0 | war100 mag100 rog100 pri100
stockade 28 green 0 now ratio 1.00 clear 100% dead/run 0.0 hp 94% mana 62% rests 9.0 | war100 mag100 rog100 pri100
stockade 28 green 1 new ratio 1.00 clear 100% dead/run 0.0 hp 94% mana 63% rests 9.0 | mag100 rog100 war100 pri100
stockade 28 green 1 now ratio 1.00 clear 100% dead/run 0.0 hp 94% mana 63% rests 9.0 | mag100 war100 rog100 pri100
stockade 28 quests 0 new ratio 0.46 clear 100% dead/run 0.0 hp 93% mana 48% rests 9.0 | war100 mag100 rog100 pri100
stockade 28 quests 0 now ratio 0.66 clear 100% dead/run 0.0 hp 93% mana 52% rests 9.0 | war100 mag100 rog100 pri100
stockade 28 quests 1 new ratio 0.46 clear 100% dead/run 0.0 hp 93% mana 49% rests 9.0 | war100 mag100 rog100 pri100
stockade 28 quests 1 now ratio 0.66 clear 100% dead/run 0.0 hp 93% mana 52% rests 9.0 | war100 mag100 rog100 pri100
```

## Новый лимит и плюс один враг в комнате (серые спутники)
```
deadmines 19 green 0 new ratio 1.00 clear 95% dead/run 0.9 hp 87% mana 24% rests 9.0 | rog83 pri100 war100 mag100
deadmines 19 quests 0 new ratio 0.35 clear 16% dead/run 5.5 hp 77% mana 12% rests 9.0 | rog17 pri17 mag17 war17
gnomeregan 26 green 0 new ratio 1.00 clear 79% dead/run 2.0 hp 79% mana 30% rests 10.8 | mag50 rog100 pri100 war67
gnomeregan 26 quests 0 new ratio 0.42 clear 0% dead/run 9.1 hp 67% mana 15% rests 9.7 | war0 mag0 pri0 rog0
gnomeregan 29 green 0 new ratio 1.00 clear 100% dead/run 0.0 hp 85% mana 48% rests 11.0 | mag100 rog100 war100 pri100
gnomeregan 29 quests 0 new ratio 0.43 clear 100% dead/run 0.2 hp 83% mana 31% rests 11.0 | mag100 rog100 war100 pri100
gnomeregan 31 green 0 new ratio 1.00 clear 100% dead/run 0.1 hp 87% mana 56% rests 11.0 | mag100 war100 pri100 rog100
gnomeregan 31 quests 0 new ratio 0.49 clear 100% dead/run 0.2 hp 85% mana 42% rests 11.0 | mag100 war100 pri100 rog100
gnomeregan 33 green 0 new ratio 1.00 clear 100% dead/run 0.1 hp 89% mana 59% rests 11.0 | mag100 war100 rog100 pri100
gnomeregan 33 quests 0 new ratio 0.50 clear 100% dead/run 0.1 hp 87% mana 48% rests 11.0 | war100 mag100 rog100 pri100
stockade 21 green 0 new ratio 1.00 clear 100% dead/run 0.4 hp 91% mana 18% rests 9.0 | rog100 mag100 war100 pri100
stockade 21 quests 0 new ratio 0.31 clear 20% dead/run 7.7 hp 71% mana 7% rests 6.8 | rog0 war50 mag0 pri33
stockade 25 green 0 new ratio 1.00 clear 100% dead/run 0.0 hp 92% mana 43% rests 9.0 | mag100 war100 pri100 rog100
stockade 25 quests 0 new ratio 0.41 clear 100% dead/run 0.1 hp 91% mana 24% rests 9.0 | mag100 war100 pri100 rog100
stockade 28 green 0 new ratio 1.00 clear 100% dead/run 0.0 hp 94% mana 53% rests 9.0 | mag100 war100 pri100 rog100
stockade 28 quests 0 new ratio 0.46 clear 100% dead/run 0.0 hp 93% mana 42% rests 9.0 | mag100 war100 pri100 rog100
```

## Скрипт (копия движка с GEAR_FLOOR = 0, предел ставит скрипт)
```js
// node lim2.cjs cls spec dungeon level N : one line per cell; the engine copy has no floor, the floor is set here
const R='/tmp/claude-0/s/723041426472/scratchpad/wt-floor/scripts/',B=require(R+'lib_engine_load.cjs')(),lib=require(R+'lib_reference_gear.cjs'),{party,green}=require(R+'lib_sim_party.cjs')(B);
const [,,cls,spec,dk,l,n]=process.argv,L=+l,N=+n,K=['strength','agility','stamina','intellect','spirit'],sum=b=>K.reduce((a,k)=>a+(b[k]||0),0);
const GEAR={quests:lib(B),green},full=sum(B.companionOutfit(cls,spec,L,1,1,null).bonuses);
for(const g of ['quests','green'])for(const rar of [0,1])for(const v of ['now','new']){const raw=sum(GEAR[g].bonuses(cls,spec,L))/full,old=B.gearRatio(L,GEAR[g].level(cls,spec,L));
 const ratio=v==='now'?Math.max(.5,old):Math.max(.3,raw),o={cls,dk,L,g,rar,v,ratio:+ratio.toFixed(2),n:0,clear:0,rests:0,rooms:0,dead:0,hp:0,mana:0};
 for(let s=0;s<N;s++){const p=JSON.parse(JSON.stringify(party(cls,spec,L,5,GEAR[g],rar)));p[0].gearLevel=ratio*(L+5);
  const run=B.newRun(dk,p,cls,L,s*7919+13);let k=0;
  while((run.state==='room'||run.state==='between')&&k++<60){if(run.state==='between'){const d=B.autoDecide(run);if(d==='rest')B.restRun(run);else if(d==='exit'){run.state='exit';break}run.state='room';continue}
   const st=B.startRoom(run);while(!st.over)B.step(st);B.endRoom(run,st);const h=st.heroes.filter(x=>x.cls&&!x.pet&&!x.summon);o.rooms++;o.dead+=h.filter(x=>x.hp<=0).length;o.hp+=h.reduce((a,x)=>a+Math.max(0,x.hp)/x.maxHp,0)/h.length;const m=h.filter(x=>x.maxMana);o.mana+=m.length?m.reduce((a,x)=>a+x.mana/x.maxMana,0)/m.length:1}
  o.n++;o.clear+=run.state==='cleared';o.rests+=run.usedRest||0}
 console.log(JSON.stringify(o))}
```
