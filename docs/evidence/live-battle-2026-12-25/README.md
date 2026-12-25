# Живой бой (2026-12-25)

Владелец 2026-12-25: «А если из нее сделать живую битву тогда?.. если сделать проверку на смерть 0.5 сек», «да, делай пробу живого боя», «да, доводи живой бой и запушь отдельной веткой… выглядит норм… скорость x1 вернуть тогда как было», «враг к магу… надо дать время на подход… замедляющие эффекты замедляют этот таймер… тогда это 100% будет классик».
Отменяет решение 2026-12-18 (бой по очереди). Вырос из хода 2 с ([замеры](../short-turns-2026-12-25/README.md)). Урон, здоровье, ранги, длительности и шансы Classic не менялись.

## Что изменилось
- **Расчёт** идёт шагами по 0,5 с (`CLASSIC.TURN_SECONDS`). Кто погиб, в следующем шаге уже ничего не делает.
- **Экран** (`playBattle`, `script-06/170`): одни часы на всех бойцов, x1 — секунда в секунду, x2–x8 — ускорение, пауза останавливает часы. Очереди ходов сверху нет, панель умений всегда главного героя. Большая плашка — действия своего героя и умения врагов; урон со временем показан суммой раз в 2 с.
- **Подход к дальнику** (`APPROACH`, `script-05/160`): 25 ярдов (30 дальности минус 5 удара) со скоростью 8 ярдов/с (VMaNGOS `speed_run` 1,14286 × 7) — 3,1 с.
  Замедление растягивает остаток пути (−40% бега — в 1 / 0,6 раза), действует сильнейшее; корни, страх и оглушение останавливают; Скачок (1953) возвращает 20 ярдов — 2,5 с; босса не замедлить (решение 2026-12-05).
  Таланты дальности (Досягаемость Света и Тьмы, Предел сил Природы) — +10/20% к 30 ярдам, раньше — шанс на лишний ход. Фигурка врага идёт столько, сколько он бежит.
- **Враги без данных Classic** (четыре старых) бьют раз в 2 с целым ударом.
- Удар, полученный до начала каста, каст не задерживает.

## Ошибки, найденные по дороге и исправленные
Панель умений пересобиралась целиком 5 раз в секунду: нажатие на «Пулл» могло пропасть, рамка следующего умения гасла раньше; полоса следующего каста растягивалась; число последнего удара и смертельного тика оглушённого терялось;
«Поглощение теней» демона Бездны не лечило; разбойник бил сразу после Ошеломления; тень перезарядки на панели была полной почти до конца; на широком экране плашка закрывала полосу каста, а полосы соседних заклинателей налезали друг на друга.

## Баланс: ход 2 с → живой бой
`sim_zone_balance.cjs 6 --runs 0`, 24 специализации, все задания; победы и потерянное здоровье, %.
```
ALL group 01-7                 win 100→100  lost 0→0  n 8
ALL group 08-12                win 100→100  lost 3→3  n 116
ALL group 13-19                win 94→94  lost 19→19  n 100
ALL group 20-30                win 97→97  lost 11→11  n 600
ALL group 31+                  win 96→96  lost 12→13  n 575
ALL solo 01-7                  win 100→100  lost 10→11  n 328
ALL solo 08-12                 win 95→95  lost 20→20  n 614
ALL solo 13-19                 win 96→96  lost 15→15  n 1150
ALL solo 20-30                 win 98→98  lost 10→11  n 2150
ALL solo 31+                   win 97→97  lost 16→16  n 2400
SPEC druid balance group       win 86→87  lost 15→14  n 55
SPEC druid balance solo        win 90→90  lost 17→19  n 250
SPEC druid bear group          win 100→100  lost 22→24  n 58
SPEC druid bear solo           win 99→99  lost 14→14  n 299
SPEC druid cat group           win 94→94  lost 12→11  n 55
SPEC druid cat solo            win 98→97  lost 15→16  n 250
SPEC druid resto group         win 99→98  lost 3→4  n 55
SPEC druid resto solo          win 94→96  lost 16→16  n 250
SPEC hunter bm group           win 100→100  lost 4→3  n 55
SPEC hunter bm solo            win 100→100  lost 1→1  n 250
SPEC hunter mm group           win 99→99  lost 4→3  n 58
SPEC hunter mm solo            win 100→100  lost 4→4  n 299
SPEC hunter surv group         win 97→97  lost 10→9  n 55
SPEC hunter surv solo          win 100→100  lost 4→3  n 250
SPEC mage arcane group         win 98→98  lost 5→4  n 55
SPEC mage arcane solo          win 99→99  lost 8→11  n 250
SPEC mage fire group           win 97→98  lost 4→4  n 58
SPEC mage fire solo            win 99→99  lost 6→10  n 299
SPEC mage frost group          win 96→97  lost 7→5  n 55
SPEC mage frost solo           win 100→99  lost 5→6  n 250
SPEC paladin holy group        win 100→99  lost 3→3  n 58
SPEC paladin holy solo         win 97→97  lost 14→14  n 299
SPEC paladin prot group        win 100→100  lost 19→18  n 55
SPEC paladin prot solo         win 98→96  lost 17→18  n 250
SPEC paladin ret group         win 98→100  lost 5→3  n 55
SPEC paladin ret solo          win 98→97  lost 18→18  n 250
SPEC priest disc group         win 97→97  lost 3→3  n 55
SPEC priest disc solo          win 98→99  lost 14→14  n 250
SPEC priest holy group         win 97→97  lost 3→3  n 58
SPEC priest holy solo          win 98→98  lost 14→14  n 299
SPEC priest shadow group       win 95→94  lost 6→6  n 55
SPEC priest shadow solo        win 99→99  lost 5→6  n 250
SPEC rogue assn group          win 95→93  lost 13→13  n 55
SPEC rogue assn solo           win 95→93  lost 22→23  n 250
SPEC rogue combat group        win 95→94  lost 11→11  n 58
SPEC rogue combat solo         win 96→95  lost 18→20  n 299
SPEC rogue subt group          win 95→93  lost 12→14  n 55
SPEC rogue subt solo           win 94→93  lost 21→22  n 250
SPEC warlock aff group         win 97→98  lost 20→21  n 58
SPEC warlock aff solo          win 100→100  lost 12→11  n 299
SPEC warlock demo group        win 96→98  lost 22→22  n 55
SPEC warlock demo solo         win 100→100  lost 11→12  n 250
SPEC warlock destro group      win 95→97  lost 24→24  n 55
SPEC warlock destro solo       win 100→100  lost 13→13  n 250
SPEC warrior arms group        win 93→92  lost 20→21  n 55
SPEC warrior arms solo         win 96→96  lost 24→23  n 250
SPEC warrior fury group        win 93→93  lost 19→20  n 55
SPEC warrior fury solo         win 97→96  lost 24→24  n 250
SPEC warrior prot group        win 100→99  lost 23→24  n 58
SPEC warrior prot solo         win 90→90  lost 27→26  n 299
deadmines 18 69→64 mage fire quests 83→33
deadmines 20 99→99 
deadmines 22 100→100 
deadmines 25 100→100 
stockade 24 99→99 
stockade 26 100→98 
stockade 28 100→100 
stockade 31 100→100 
```
6 зёрен на бой: разница в 2–4% — шум. В копях на 18 уровне (ниже уровня подземелья) по 6 заходов на строку. Копи перемерить после их переделки (другой чат).
До смены подхода дальники были такими же: сам подход баланс не сдвинул.

## Умения, которых не применяют испытательные бои (`LIVE-BATTLE` в class-rules-known.json)
Новых 18, ушло 21. Все — умения по случаю (Устрашающий и Дразнящий удар, Благословение защиты, Притвориться мёртвым, Сдерживание, Скачок, Канал здоровья и другие): ИИ не менялся, сменился ход пробных боёв.

## Проверки
`scripts/test_live_battle_browser.py` — экран против расчёта: полоса каста длится свои секунды и полна в момент срабатывания, числа — в свою секунду, никто не действует после смерти, x1 и x4, пауза. `scripts/test_distance_charge.cjs` — секунды подхода. `scripts/test_battle_timeline.cjs` — отметки времени.

## Что осталось
- **Отход** дальника от замедленного врага — сразу на все 25 ярдов и бесплатно (решение 2026-12-03). В Classic он бежит всё это время и не колдует. Решает владелец.
- Предел льда, Предел мрака, Метание пламени, Глаз ястреба закрыты как «механики нет»: теперь дальность — механика, их можно открыть.
- Ярость врагов считается по действиям, а не по секундам: когда кто-то погибает, «≈» на экране отодвигается.
- В бою пятерых у цели тесно от чисел и вспышек.
