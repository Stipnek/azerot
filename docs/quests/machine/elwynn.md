# Квестовая машина: elwynn

Сгенерировано `scripts/build_quest_data.py --report` из `src/quests/zones/elwynn.json` и снимка Classic `src/quests/classic/elwynn.json`. Не править руками.

## Квесты в игре

| Ключ | Classic | Ур. Classic | Треб. ур. у нас | Нужны | Опыт |
|---|---|---|---|---|---|
| `tutorial57_hire` | — | — | — | tutorial57_train | — |
| `tutorial57_party` | — | — | — | tutorial57_hire | — |
| `tutorial57_team` | — | — | — | tutorial57_train, tutorial57_party | — |
| `tutorial57_train` | — | — | — | — | — |
| `threat` (возвращён) | A Threat Within | 1 | — | — | 40 |
| `ef_eagan` | Eagan Peltskinner (quest) | 2 | 1 | threat | 85 |
| `kobold_camp` | Kobold Camp Cleanup | 2 | — | threat | 170 |
| `wolves` | Wolves Across the Border | 2 | 1 | ef_eagan | 170 |
| `echo_scout` | Investigate Echo Ridge | 3 | — | kobold_camp | 250 |
| `ef_milly1` (возвращён) | Milly Osworth (quest) | 4 | 3 | wolves, thieves | 35 |
| `ef_milly2` (возвращён) | Milly's Harvest (quest) | 4 | 2 | ef_milly1 | 180 |
| `ef_milly3` (возвращён) | Grape Manifest (quest) | 4 | 3 | ef_milly2 | 360 |
| `thieves` | Brotherhood of Thieves | 4 | — | threat | 360 |
| `echo_raid` | Skirmish at Echo Ridge | 5 | — | echo_scout | 450 |
| `garrick` | Bounty on Garrick Padfoot | 5 | — | thieves | 340 |
| `report_goldshire` (возвращён) | Report to Goldshire | 5 | — | echo_raid | 230 |
| `ef_lovers1` (возвращён) | Young Lovers | 6 | 1 | report_goldshire | 140 |
| `ef_lovers2` (возвращён) | Speak with Gramma | 6 | 1 | ef_lovers1 | 140 |
| `ef_lovers3` (возвращён) | Note to William | 6 | 1 | ef_lovers2 | 140 |
| `ef_rest` (возвращён) | Rest and Relaxation | 6 | 1 | report_goldshire | 45 |
| `necklace` | Lost Necklace | 6 | — | report_goldshire | 135 |
| `pie` | Pie for Billy | 6 | — | necklace | 540 |
| `back_billy` (возвращён) | Back to Billy | 7 | — | pie | 135 |
| `ef_candles` | Kobold Candles | 7 | 1 | report_goldshire | 630 |
| `ef_escape` (возвращён) | The Escape (Alliance) | 7 | 1 | ef_kelp | 800 |
| `ef_kelp` | Collecting Kelp | 7 | 1 | ef_lovers3 | 341 |
| `fargo` | The Fargodeep Mine | 7 | — | report_goldshire | 630 |
| `gold_dust` | Gold Dust Exchange | 8 | — | fargo | 625 |
| `ef_bundle` | A Bundle of Trouble | 9 | 1 | report_goldshire | 775 |
| `ef_deed` | Furlbrow's Deed (Classic) | 9 | 8 | — | 600 |
| `ef_linen` | Red Linen Goods | 9 | 1 | report_goldshire | 775 |
| `goldtooth` | Goldtooth (quest) | 9 | — | back_billy | 200 |
| `collector` (возвращён) | The Collector (Classic) | 10 | — | garrison | 210 |
| `ef_bounty` | Bounty on Murlocs | 10 | 1 | thomas_report | 200 |
| `ef_cloth` (возвращён) | Cloth and Leather Armor | 10 | 1 | thomas_report | 50 |
| `ef_frontier` | Protect the Frontier | 10 | 1 | further_concerns | 150 |
| `fishy` (возвращён) | A Fishy Peril | 10 | — | report_goldshire | 91 |
| `further_concerns` (возвращён) | Further Concerns | 10 | — | fishy | 420 |
| `garrison` (возвращён) | Westbrook Garrison Needs Help! | 10 | — | report_goldshire | 210 |
| `gnolls` | Riverpaw Gnoll Bounty | 10 | — | garrison | 200 |
| `jasper` | The Jasperlode Mine | 10 | — | fargo | 850 |
| `lost_guards` (возвращён) | Find the Lost Guards | 10 | — | further_concerns | 210 |
| `manhunt` | Manhunt (Classic) | 10 | — | collector | 840 |
| `princess` | Princess Must Die! | 10 | — | report_goldshire | 200 |
| `report_thomas` (возвращён) | Report to Thomas | 10 | — | rolf | 210 |
| `rolf` (возвращён) | Discover Rolf's Fate | 10 | — | lost_guards | 420 |
| `stoutmantle` (возвращён) | Report to Gryan Stoutmantle | 10 | 9 | — | 625 |
| `thomas_report` (возвращён) | Deliver Thomas' Report | 10 | — | report_thomas | 1050 |
| `hogger` | Wanted: "Hogger" | 11 | — | garrison | 875 |
| `rr_shoes1` (возвращён) | The Price of Shoes | 18 | 14 | — | 340 |
| `rr_shoes2` (возвращён) | Return to Verner | 18 | 14 | rr_shoes1 | 675 |
| `rr_eye2` (возвращён) | A Watchful Eye | 21 | 20 | rr_eye1 | 1250 |
| `rr_eye1` (возвращён) | Theocritus' Retrieval | 23 | 15 | — | 1400 |
| `cl_stalvan4` (возвращён) | The Legend of Stalvan (4) | 28 | 22 | cl_stalvan3 | 575 |
| `cl_stalvan7` (возвращён) | The Legend of Stalvan (7) | 28 | 22 | cl_stalvan4 | 1150 |
| `cl_stalvan8` (возвращён) | The Legend of Stalvan (8) | 28 | 22 | cl_stalvan7 | 75 |
| `cl_stalvan9` (возвращён) | The Legend of Stalvan (9) | 28 | 22 | cl_stalvan8 | 575 |

## Квесты Classic зоны и решения

| Classic | Ур. | Решение | Ключ | Почему |
|---|---|---|---|---|
| A Threat Within (783) | 1 | в игре | `threat` |  |
| Give Gerard a Drink (16) | 1 | не нужен | — | нужна родниковая вода с торговца — механики нет; владелец 2026-12-10: выкинуть |
| Eagan Peltskinner (quest) (5261) | 2 | в игре | `ef_eagan` |  |
| Kobold Camp Cleanup (7) | 2 | в игре | `kobold_camp` |  |
| Meditation on the Light (human) (77619) | 2 | не нужен | — | Season of Discovery (1.15), не Classic 1.12 |
| Relics of the Light (human) (77617) | 2 | не нужен | — | Season of Discovery (1.15), не Classic 1.12 |
| Spell Research (human) (77620) | 2 | не нужен | — | Season of Discovery (1.15), не Classic 1.12 |
| Stolen Power (human) (77621) | 2 | не нужен | — | Season of Discovery (1.15), не Classic 1.12 |
| The Lost Rune (human) (77616) | 2 | не нужен | — | Season of Discovery (1.15), не Classic 1.12 |
| Thrice Stolen (human) (77618) | 2 | не нужен | — | Season of Discovery (1.15), не Classic 1.12 |
| Wolves Across the Border (33) | 2 | в игре | `wolves` |  |
| Consecrated Letter (quest) (3101) | 3 | классовый (D24) | — |  |
| Encrypted Letter (quest) (3102) | 3 | классовый (D24) | — |  |
| Glyphic Letter (quest) (3104) | 3 | классовый (D24) | — |  |
| Hallowed Letter (quest) (3103) | 3 | классовый (D24) | — |  |
| Investigate Echo Ridge (15) | 3 | в игре | `echo_scout` |  |
| Simple Letter (quest) (3100) | 3 | классовый (D24) | — |  |
| Tainted Letter (quest) (3105) | 3 | классовый (D24) | — |  |
| Brotherhood of Thieves (18) | 4 | в игре | `thieves` |  |
| Garments of the Light (Elwynn Forest) (5624) | 4 | классовый (D24) | — |  |
| Grape Manifest (quest) (3905) | 4 | в игре | `ef_milly3` |  |
| In Favor of the Light (Elwynn Forest) (5623) | 4 | классовый (D24) | — |  |
| Milly Osworth (quest) (3903) | 4 | в игре | `ef_milly1` |  |
| Milly's Harvest (quest) (3904) | 4 | в игре | `ef_milly2` |  |
| The Stolen Tome (1598) | 4 | классовый (D24) | — |  |
| Bounty on Garrick Padfoot (6) | 5 | в игре | `garrick` |  |
| Report to Goldshire (54) | 5 | в игре | `report_goldshire` |  |
| Skirmish at Echo Ridge (21) | 5 | в игре | `echo_raid` |  |
| Lost Necklace (85) | 6 | в игре | `necklace` |  |
| Note to William (107) | 6 | в игре | `ef_lovers3` |  |
| Pie for Billy (86) | 6 | в игре | `pie` |  |
| Rest and Relaxation (2158) | 6 | в игре | `ef_rest` |  |
| Speak with Gramma (111) | 6 | в игре | `ef_lovers2` |  |
| Young Lovers (106) | 6 | в игре | `ef_lovers1` |  |
| Back to Billy (84) | 7 | в игре | `back_billy` |  |
| Collecting Kelp (112) | 7 | в игре | `ef_kelp` |  |
| Kobold Candles (60) | 7 | в игре | `ef_candles` |  |
| Shipment to Stormwind (61) | 7 | не нужен | `ef_shipment` | беготня по столице (владелец 2026-12-10) |
| The Escape (Alliance) (114) | 7 | в игре | `ef_escape` |  |
| The Fargodeep Mine (62) | 7 | в игре | `fargo` |  |
| Gold Dust Exchange (47) | 8 | в игре | `gold_dust` |  |
| A Bundle of Trouble (5545) | 9 | в игре | `ef_bundle` |  |
| Furlbrow's Deed (Classic) (184) | 9 | в игре | `ef_deed` |  |
| Goldtooth (quest) (87) | 9 | в игре | `goldtooth` |  |
| Red Linen Goods (83) | 9 | в игре | `ef_linen` |  |
| A Fishy Peril (40) | 10 | в игре | `fishy` |  |
| A Warrior's Training (1638) | 10 | классовый (D24) | — |  |
| Bounty on Murlocs (46) | 10 | в игре | `ef_bounty` |  |
| Cloth and Leather Armor (59) | 10 | в игре | `ef_cloth` |  |
| Dead-tooth Jack (1667) | 10 | классовый (D24) | — |  |
| Deliver Thomas' Report (39) | 10 | в игре | `thomas_report` |  |
| Desperate Prayer (Goldshire) (5635) | 10 | классовый (D24) | — |  |
| Discover Rolf's Fate (45) | 10 | в игре | `rolf` |  |
| Find the Lost Guards (37) | 10 | в игре | `lost_guards` |  |
| Further Concerns (35) | 10 | в игре | `further_concerns` |  |
| Gakin's Summons (Voidwalker) (1685) | 10 | классовый (D24) | — |  |
| Manhunt (Classic) (147) | 10 | в игре | `manhunt` |  |
| Marshal Haggard (quest) (1666) | 10 | классовый (D24) | — |  |
| Mirror Lake (quest) (1861) | 10 | классовый (D24) | — |  |
| Princess Must Die! (330) | 10 | в игре | `princess` |  |
| Protect the Frontier (52) | 10 | в игре | `ef_frontier` |  |
| Report to Gryan Stoutmantle (109) | 10 | в игре | `stoutmantle` |  |
| Report to Thomas (71) | 10 | в игре | `report_thomas` |  |
| Returning Home (Elwynn Forest) (5628) | 10 | классовый (D24) | — |  |
| Riverpaw Gnoll Bounty (11) | 10 | в игре | `gnolls` |  |
| Seek out SI: 7 (2205) | 10 | классовый (D24) | — |  |
| Snatch and Grab (2206) | 10 | классовый (D24) | — |  |
| Speak with Jennea (1860) | 10 | классовый (D24) | — |  |
| Surena Caledon (quest) (1688) | 10 | классовый (D24) | — |  |
| The Collector (Classic) (123) | 10 | в игре | `collector` |  |
| The Jasperlode Mine (76) | 10 | в игре | `jasper` |  |
| Westbrook Garrison Needs Help! (239) | 10 | в игре | `garrison` |  |
| Wanted: "Hogger" (176) | 11 | в игре | `hogger` |  |
| The Tome of Divinity (human 7) (1786) | 12 | классовый (D24) | — |  |
| The Tome of Divinity (human 8) (1787) | 12 | классовый (D24) | — |  |
| Tome of Divinity (Brother Wilhelm) (2998) | 12 | классовый (D24) | — |  |
| Elmore's Task (1097) | 15 | позже | — | продолжение в Лок Модане/Стальгорне |
| Report to Jennea (1919) | 15 | классовый (D24) | — |  |
| SI:7 (quest) (2300) | 16 | классовый (D24) | — |  |
| Return to Verner (119) | 18 | в игре | `rr_shoes2` |  |
| The Price of Shoes (118) | 18 | в игре | `rr_shoes1` |  |
| A Watchful Eye (94) | 21 | в игре | `rr_eye2` |  |
| Theocritus' Retrieval (178) | 23 | в игре | `rr_eye1` |  |
| Brother Paxton (quest) (344) | 24 | не нужен | — | беготня по столице |
| Ink Supplies (345) | 24 | не нужен | — | беготня по столице |
| Rethban Ore (quest) (347) | 24 | не нужен | — | беготня по столице |
| Return to Kristoff (346) | 24 | не нужен | — | беготня по столице |
| Morganth (quest) (249) | 26 | в игре | `rr_morganth` |  |
| The Legend of Stalvan (4) (69) | 28 | в игре | `cl_stalvan4` |  |
| The Legend of Stalvan (5) (70) | 28 | не нужен | — | шаг в Штормграде вырезан, цепочка сокращена |
| The Legend of Stalvan (7) (74) | 28 | в игре | `cl_stalvan7` |  |
| The Legend of Stalvan (8) (75) | 28 | в игре | `cl_stalvan8` |  |
| The Legend of Stalvan (9) (78) | 28 | в игре | `cl_stalvan9` |  |

Итого: классовый (D24) 25, не нужен 13, в игре 54, позже 1.
