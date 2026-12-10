# Квестовая машина: westfall

Сгенерировано `scripts/build_quest_data.py --report` из `src/quests/zones/westfall.json` и снимка Classic `src/quests/classic/westfall.json`. Не править руками.

## Квесты в игре

| Ключ | Classic | Ур. Classic | Треб. ур. у нас | Нужны | Опыт |
|---|---|---|---|---|---|
| `wf_stew1` (возвращён) | Westfall Stew (Classic) | 10 | 9 | — | 420 |
| `wf_heirloom` | The Forgotten Heirloom | 12 | 9 | — | 900 |
| `wf_militia1` | The People's Militia (quest) | 12 | 9 | — | 910 |
| `wf_pie` | Goretusk Liver Pie (quest) | 12 | 9 | — | 900 |
| `wf_stew2` | Westfall Stew (Classic 2) | 13 | 9 | wf_stew1 | 900 |
| `rr_messenger3` (возвращён) | Messenger to Westfall | 14 | 14 | — | 490 |
| `rr_messenger4` (возвращён) | Messenger to Westfall (2) | 14 | 14 | rr_messenger3 | 250 |
| `wf_blanchy` (возвращён) | Poor Old Blanchy | 14 | 9 | — | 1250 |
| `wf_militia2` | The People's Militia (2) | 14 | — | wf_militia1 | 980 |
| `wf_patrol` | Patrolling Westfall | 14 | — | wf_militia1 | 975 |
| `wf_bandanas` | Red Leather Bandanas | 15 | — | wf_militia1 | 1050 |
| `wf_killing` | The Killing Fields | 15 | — | wf_pie | 1050 |
| `wf_flame` | Keeper of the Flame (Classic) | 16 | 10 | — | 1150 |
| `wf_sander1` (возвращён) | Captain Sanders' Hidden Treasure (Classic 1) | 16 | 10 | — | — |
| `wf_sander2` (возвращён) | Captain Sanders' Hidden Treasure (Classic 2) | 16 | 11 | wf_sander1 | 575 |
| `wf_sander3` (возвращён) | Captain Sanders' Hidden Treasure (Classic 3) | 16 | 11 | wf_sander2 | 575 |
| `wf_sander4` | Captain Sanders' Hidden Treasure (Classic 4) | 16 | — | wf_coast1, wf_sander3 | 1150 |
| `wf_militia3` | The People's Militia (3) | 17 | 1 | wf_militia2 | 1600 |
| `wf_silk` | Red Silk Bandanas | 17 | 1 | db4, wf_bandanas | 1250 |
| `db1` (возвращён) | The Defias Brotherhood (quest) | 18 | 14 | — | 1350 |
| `db2` (возвращён) | The Defias Brotherhood (2) | 18 | 14 | db1 | 675 |
| `db3` | The Defias Brotherhood (5) | 18 | 14 | db2 | 1350 |
| `db4` | The Defias Brotherhood (6) | 18 | 1 | db3 | 1700 |
| `wf_coast1` | The Coast Isn't Clear (Classic) | 19 | — | wf_stew2 | 1450 |
| `wf_coast2` | The Coastal Menace (Classic) | 20 | — | wf_coast1 | 1550 |
| `dungeon:deadmines` | The Defias Brotherhood (7) | 22 | — | db4 | 2600 |
| `cl_stalvan2` (возвращён) | The Legend of Stalvan (2) | 28 | 22 | cl_stalvan1 | 1150 |
| `cl_stalvan3` (возвращён) | The Legend of Stalvan (3) | 28 | 22 | cl_stalvan2 | 1700 |

## Квесты Classic зоны и решения

| Classic | Ур. | Решение | Ключ | Почему |
|---|---|---|---|---|
| CLUCK! (3861) | 1 | не нужен | — | эмоция /chicken — механики нет |
| A Swift Message (Classic) (6181) | 10 | не нужен | — | урок полётов на грифоне — полётов нет |
| Continue to Stormwind (Classic) (6281) | 10 | не нужен | — | урок полётов на грифоне |
| Dungar Longdrink (Classic) (6261) | 10 | не нужен | — | урок полётов на грифоне |
| Return to Lewis (6285) | 10 | не нужен | — | урок полётов на грифоне |
| Westfall Stew (Classic) (36) | 10 | в игре | `wf_stew1` |  |
| Goretusk Liver Pie (quest) (22) | 12 | в игре | `wf_pie` |  |
| The Forgotten Heirloom (64) | 12 | в игре | `wf_heirloom` |  |
| The People's Militia (quest) (12) | 12 | в игре | `wf_militia1` |  |
| Westfall Stew (Classic 2) (38) | 13 | в игре | `wf_stew2` |  |
| Messenger to Westfall (143) | 14 | в игре | `rr_messenger3` |  |
| Messenger to Westfall (2) (144) | 14 | в игре | `rr_messenger4` |  |
| Patrolling Westfall (102) | 14 | в игре | `wf_patrol` |  |
| Poor Old Blanchy (151) | 14 | в игре | `wf_blanchy` |  |
| The People's Militia (2) (13) | 14 | в игре | `wf_militia2` |  |
| Humble Beginnings (399) | 15 | не нужен | — | беготня по столице |
| Red Leather Bandanas (153) | 15 | в игре | `wf_bandanas` |  |
| The Killing Fields (9) | 15 | в игре | `wf_killing` |  |
| Thunderbrew (quest) (117) | 15 | не нужен | — | нужен хмель с торговца — механики нет; владелец 2026-12-10: выкинуть |
| Captain Sanders' Hidden Treasure (Classic 1) (136) | 16 | в игре | `wf_sander1` |  |
| Captain Sanders' Hidden Treasure (Classic 2) (138) | 16 | в игре | `wf_sander2` |  |
| Captain Sanders' Hidden Treasure (Classic 3) (139) | 16 | в игре | `wf_sander3` |  |
| Captain Sanders' Hidden Treasure (Classic 4) (140) | 16 | в игре | `wf_sander4` |  |
| Keeper of the Flame (Classic) (103) | 16 | в игре | `wf_flame` |  |
| Red Silk Bandanas (214) | 17 | в игре | `wf_silk` |  |
| The People's Militia (3) (14) | 17 | в игре | `wf_militia3` |  |
| The Defias Brotherhood (2) (132) | 18 | в игре | `db2` |  |
| The Defias Brotherhood (3) (135) | 18 | не нужен | — | шаг в Штормграде вырезан, цепочка сокращена |
| The Defias Brotherhood (4) (141) | 18 | не нужен | — | шаг в Штормграде вырезан, цепочка сокращена |
| The Defias Brotherhood (5) (142) | 18 | в игре | `db3` |  |
| The Defias Brotherhood (6) (155) | 18 | в игре | `db4` |  |
| The Defias Brotherhood (quest) (65) | 18 | в игре | `db1` |  |
| The Coast Isn't Clear (Classic) (152) | 19 | в игре | `wf_coast1` |  |
| Mathias and the Defias (2360) | 20 | классовый (D24) | — |  |
| The Coastal Menace (Classic) (104) | 20 | в игре | `wf_coast2` |  |
| The Defias Brotherhood (7) (166) | 22 | в игре | `dungeon:deadmines` |  |
| Klaven's Tower (quest) (2359) | 24 | классовый (D24) | — |  |
| The Tome of Valor (3) (1650) | 25 | классовый (D24) | — |  |
| The Tome of Valor (4) (1651) | 25 | классовый (D24) | — |  |
| The Tome of Valor (5) (1652) | 25 | классовый (D24) | — |  |
| The Legend of Stalvan (2) (67) | 28 | в игре | `cl_stalvan2` |  |
| The Legend of Stalvan (3) (68) | 28 | в игре | `cl_stalvan3` |  |
| ...and that note you found (Alliance) (79008) | 40 | не нужен | — | Season of Discovery (1.15), не Classic 1.12 |
| Sweet Amber (48) | 44 | позже | — | нужны Тернистая долина, Танарис, Фералас, Тлеющее ущелье; ур. 44 |
| Sweet Amber (2) (49) | 44 | позже | — | то же |
| Sweet Amber (3) (50) | 44 | позже | — | то же + горное дело |
| Sweet Amber (4) (51) | 44 | позже | — | то же |
| Sweet Amber (5) (53) | 44 | позже | — | то же |

Итого: классовый (D24) 5, не нужен 10, в игре 28, позже 5.
