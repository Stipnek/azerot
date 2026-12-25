# Проба: ход 2 с вместо 6 (2026-12-25)

Проба, не готовая работа: в main не идёт без «да» владельца. База — `3fd58e6` (ветка PR #222).
Ход — 2 с (шаг восстановления маны и энергии Classic, 1.12). Урон, здоровье, ранги, длительности и шансы врагов и героев не менялись.

Что изменилось в расчёте: каст длиннее хода идёт через ходы остальных и его можно сбить; белые удары — целыми ударами по скорости оружия;
«следующий удар» (Удар героя и др.) заменяет белый; враг подходит 4 с (25 ярдов, 8 ярдов/с по VMaNGOS — 3,1 с, вверх до хода), было 6;
восстановление маны — по точному правилу пяти секунд.

## Доля ударов врага, дошедших до героя (foe-answer.cjs), и потеря здоровья в новой игре
Полосы уровней 1–3 / 4–7 / 8–12 / 13–19 / 20–30. В скобках — было, где замерялось.
- Воин 68 (32) / 80 (60) / 60 / 61 / 75 %; потеря 8 / 16 / 41 / 45 / 44 %
- Разбойник 66 (13) / 77 (28) / 61 (55) / 71 (65) / 68 (65) %; потеря 5 / 10 / 28 / 25 / 25 %
- Жрец 11 / 53 / 56 / 51 / 57 %; потеря 1 / 17 / 28 / 30 / 29 %
- Чернокнижник 24 / 30 / 32 / 32 / 32 %; боёв без царапины 39 (100) / 42 (100) / 19 (84) / 13 (62) / 9 (43) %
- Маг 0 / 5 / 15 / 14 / 17 %; боёв без царапины 100 / 87 / 64 / 36 / 66 %
- Охотник 69 / 57 / 14 / 16 / 13 %; Друид 31 / 48 / 53 / 48 / 65 %
- Паладин (замер при подходе 6 с) 87 / 86 / 61 / 57 / 58 %

## Урон по манекену, 300 с (dummy-dps.cjs)
- Мана не кончается: около ±3 %, отдельные +5–7 %.
- С настоящей маной: бойцы, разбойник, охотник −5…+7 %; кастеры теряют: жрец 5 ур. −32 %, маг 5 ур. −23 %, чернокнижник 20 ур. −22…−24 %, маг и жрец 12 ур. −17 %.
  Причина — правило пяти секунд (раньше один пустой ход возвращал полное восстановление). За 60 с разница −11…−15 % на 5 ур., дальше −6…+8 %.

## Победы и потеря здоровья, все задания и подземелья (sim_zone_balance.cjs 12), было→стало, %
```
ALL group 1-7                  win 100→100  lost 0→0  n 8
ALL group 13-19                win 99→97  lost 12→14  n 100
ALL group 20-30                win 96→97  lost 13→10  n 600
ALL group 31+                  win 97→95  lost 12→14  n 575
ALL group 8-12                 win 100→100  lost 4→3  n 116
ALL solo 1-7                   win 100→100  lost 7→10  n 328
ALL solo 13-19                 win 98→97  lost 14→14  n 1150
ALL solo 20-30                 win 99→99  lost 9→9  n 2150
ALL solo 31+                   win 98→97  lost 15→15  n 2400
ALL solo 8-12                  win 98→95  lost 16→19  n 614
druid group 1-7                win 100→100  lost 0→0  n 1
druid group 13-19              win 95→90  lost 16→20  n 16
druid group 20-30              win 95→96  lost 13→13  n 96
druid group 31+                win 96→92  lost 11→16  n 92
druid group 8-12               win 100→100  lost 4→4  n 18
druid solo 1-7                 win 100→100  lost 7→10  n 41
druid solo 13-19               win 98→93  lost 14→17  n 184
druid solo 20-30               win 99→98  lost 9→10  n 344
druid solo 31+                 win 98→97  lost 14→16  n 384
druid solo 8-12                win 99→92  lost 16→22  n 96
hunter group 1-7               win 100→100  lost 0→0  n 1
hunter group 13-19             win 100→100  lost 1→7  n 12
hunter group 20-30             win 99→100  lost 7→3  n 72
hunter group 31+               win 97→96  lost 7→9  n 69
hunter group 8-12              win 100→100  lost 1→0  n 14
hunter solo 1-7                win 100→100  lost 9→12  n 41
hunter solo 13-19              win 100→100  lost 7→3  n 138
hunter solo 20-30              win 100→100  lost 3→1  n 258
hunter solo 31+                win 100→100  lost 6→3  n 288
hunter solo 8-12               win 100→100  lost 10→5  n 74
mage group 1-7                 win 100→100  lost 0→0  n 1
mage group 13-19               win 99→100  lost 4→2  n 12
mage group 20-30               win 97→96  lost 10→8  n 72
mage group 31+                 win 100→98  lost 2→3  n 69
mage group 8-12                win 100→100  lost 0→0  n 14
mage solo 1-7                  win 100→100  lost 0→7  n 41
mage solo 13-19                win 98→98  lost 9→10  n 138
mage solo 20-30                win 100→100  lost 4→3  n 258
mage solo 31+                  win 100→99  lost 7→6  n 288
mage solo 8-12                 win 99→99  lost 11→10  n 74
paladin group 1-7              win 100→100  lost 1→0  n 1
paladin group 13-19            win 99→100  lost 17→10  n 12
paladin group 20-30            win 97→100  lost 12→9  n 72
paladin group 31+              win 98→99  lost 11→10  n 69
paladin group 8-12             win 100→100  lost 6→5  n 14
paladin solo 1-7               win 100→100  lost 13→12  n 41
paladin solo 13-19             win 98→97  lost 16→16  n 138
paladin solo 20-30             win 99→99  lost 12→12  n 258
paladin solo 31+               win 98→97  lost 21→19  n 288
paladin solo 8-12              win 99→97  lost 20→21  n 74
priest group 1-7               win 100→100  lost 0→0  n 1
priest group 13-19             win 100→96  lost 5→7  n 12
priest group 20-30             win 96→96  lost 5→5  n 72
priest group 31+               win 98→98  lost 2→2  n 69
priest group 8-12              win 100→100  lost 0→0  n 14
priest solo 1-7                win 100→99  lost 4→11  n 41
priest solo 13-19              win 100→99  lost 9→12  n 138
priest solo 20-30              win 100→100  lost 6→7  n 258
priest solo 31+                win 99→99  lost 8→11  n 288
priest solo 8-12               win 99→93  lost 12→21  n 74
rogue group 1-7                win 100→100  lost 0→0  n 1
rogue group 13-19              win 99→100  lost 3→6  n 12
rogue group 20-30              win 95→96  lost 10→9  n 72
rogue group 31+                win 93→93  lost 17→18  n 69
rogue group 8-12               win 100→100  lost 3→3  n 14
rogue solo 1-7                 win 100→100  lost 5→9  n 41
rogue solo 13-19               win 96→94  lost 19→20  n 138
rogue solo 20-30               win 99→97  lost 13→13  n 258
rogue solo 31+                 win 95→93  lost 24→26  n 288
rogue solo 8-12                win 97→94  lost 22→27  n 74
warlock group 1-7              win 100→100  lost 0→0  n 1
warlock group 13-19            win 100→100  lost 26→32  n 12
warlock group 20-30            win 94→96  lost 25→16  n 72
warlock group 31+              win 99→95  lost 21→27  n 69
warlock group 8-12             win 100→100  lost 6→5  n 14
warlock solo 1-7               win 100→100  lost 5→8  n 41
warlock solo 13-19             win 100→100  lost 10→11  n 138
warlock solo 20-30             win 100→100  lost 6→8  n 258
warlock solo 31+               win 100→100  lost 12→14  n 288
warlock solo 8-12              win 100→99  lost 11→16  n 74
warrior group 1-7              win 100→100  lost 2→0  n 1
warrior group 13-19            win 97→91  lost 24→30  n 12
warrior group 20-30            win 96→97  lost 20→19  n 72
warrior group 31+              win 93→90  lost 23→28  n 69
warrior group 8-12             win 100→100  lost 8→8  n 14
warrior solo 1-7               win 100→100  lost 10→11  n 41
warrior solo 13-19             win 91→93  lost 25→25  n 138
warrior solo 20-30             win 98→98  lost 17→16  n 258
warrior solo 31+               win 93→95  lost 31→29  n 288
warrior solo 8-12              win 90→89  lost 31→32  n 74
deadmines 18 70→69 paladin holy quests 0→25; paladin holy dungeon 0→25; paladin prot quests 42→17; paladin prot dungeon 67→92; druid balance quests 83→58; priest shadow quests 100→67; mage arcane dungeon 75→100; hunter surv quests 100→75
deadmines 20 96→98 paladin holy quests 75→100; druid resto quests 42→75
deadmines 22 100→100 
deadmines 25 100→100 
stockade 24 99→98 paladin holy dungeon 75→100
stockade 26 100→100 
stockade 28 100→100 
stockade 31 100→100 
```

## Не сделано
- Node-тесты: 81 из 108 проходят, 27 падают. Большая часть ждёт хода в 6 с; каждое падение ещё не разобрано. Браузерные тесты не запускались.
- skill-use.cjs: у мага не применяется Чародейский взрыв, у воина-фури — Рассекающий удар, у медведя — Вызывающий рёв; Контроль над разумом — втрое реже (было 158, стало 58), Свет небес у паладина-лекаря 24→5. ИИ надо донастроить.
- Тексты «6 с», «ходов» и счётчик ярости врагов не переведены на новый ход.
