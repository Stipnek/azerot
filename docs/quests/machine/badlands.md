# Квестовая машина: badlands

Сгенерировано `scripts/build_quest_data.py --report` из `src/quests/zones/badlands.json` и снимка Classic `src/quests/classic/badlands.json`. Не править руками.

## Квесты в игре

| Ключ | Classic | Ур. Classic | Треб. ур. у нас | Нужны | Опыт |
|---|---|---|---|---|---|
| `bl_hope1` | A Sign of Hope | 35 | 35 | — | None |
| `bl_hope2` | A Sign of Hope (2) | 35 | 35 | bl_hope1 | None |
| `bl_pick` | A Dwarf and His Tools | 35 | 35 | — | None |
| `bl_stones` | Power Stones | 36 | 30 | — | None |
| `bl_ironband` | Ironband Wants You! | 37 | 30 | — | None |
| `bl_pearls` | Pearl Diving | 37 | 30 | — | None |
| `bl_rock1` | Study of the Elements: Rock | 37 | 35 | — | None |
| `bl_agmond1` | Find Agmond | 38 | 30 | — | None |
| `bl_mirages` | Mirages | 38 | 35 | — | None |
| `bl_urns` | Agmond's Fate | 38 | 30 | bl_murdaloc | None |
| `bl_reagents` | Badlands Reagent Run (Alliance) | 39 | 36 | — | None |
| `bl_rock2` | Study of the Elements: Rock (2) | 39 | 35 | bl_rock1 | None |
| `bl_amulet` | Amulet of Secrets | 40 | 35 | bl_hope2 | None |
| `bl_doom` | Solution to Doom | 40 | 30 | — | None |
| `bl_faith1` | Prospect of Faith | 40 | 35 | bl_amulet | None |
| `bl_faith2` | Prospect of Faith (2) | 40 | 35 | bl_faith1 | None |
| `bl_lost` | Theldurin the Lost (quest) | 40 | 30 | — | None |
| `bl_scrounge` | Scrounging | 40 | 35 | bl_mirages | None |
| `bl_threat1` | Passing Word of a Threat | 40 | 35 | bl_faith2 | None |
| `bl_threat2` | Passing Word of a Threat (2) | 40 | 35 | bl_threat1 | None |
| `bl_wings` | Barbecued Buzzard Wings | 40 | 33 | — | None |
| `bl_yagyin` | To Ironforge for Yagyin's Digest | 40 | 30 | bl_doom | None |
| `bl_fragments` | The Lost Fragments | 41 | 30 | bl_lost | None |
| `bl_necklace` | The Shattered Necklace | 41 | 37 | — | None |
| `bl_caps` | Uldaman Reagent Run (Alliance) | 42 | 38 | bl_reagents | None |
| `bl_hard1` | This Is Going to Be Hard | 42 | 35 | bl_rock3 | None |
| `bl_hard2` | This Is Going to Be Hard (2) | 42 | 35 | bl_hard1 | None |
| `bl_murdaloc` | Murdaloc (quest) | 42 | 30 | bl_agmond1 | None |
| `bl_rock3` | Study of the Elements: Rock (3) | 42 | 35 | bl_rock2 | None |
| `bl_krom` | Reclaimed Treasures (Alliance) | 43 | 33 | — | None |
| `bl_tremors1` | Tremors of the Earth | 43 | 40 | bl_mirages | None |
| `bl_infernus` | An Ambassador of Evil | 44 | 35 | bl_threat2 | None |
| `bl_fireheart` | Fiery Blaze Enchantments | 45 | 40 | — | None |
| `bl_hard3` | This Is Going to Be Hard (3) | 45 | 35 | bl_hard2 | None |
| `bl_summon` | Summoning the Princess | 50 | 30 | bl_fragments | None |
| `bl_tremors2` | Tremors of the Earth (2) | 50 | 40 | bl_tremors1 | None |

## Квесты Classic зоны и решения

| Classic | Ур. | Решение | Ключ | Почему |
|---|---|---|---|---|
| A Dwarf and His Tools (719) | 35 | в игре | `bl_pick` |  |
| A Sign of Hope (720) | 35 | в игре | `bl_hope1` |  |
| A Sign of Hope (2) (721) | 35 | в игре | `bl_hope2` |  |
| Martek the Exiled (quest) (1106) | 35 | позже | — | начинается в Тысяче Игл (Калимдор) |
| Power Stones (2418) | 36 | в игре | `bl_stones` |  |
| Coolant Heads Prevail (713) | 37 | не нужен | — | профессия (алхимия: масло льда) |
| Gyro... What? (714) | 37 | не нужен | — | профессия (инженерное дело: гирохронатом) |
| Liquid Stone (715) | 37 | не нужен | — | профессия (алхимия: зелья) |
| Pearl Diving (705) | 37 | в игре | `bl_pearls` |  |
| Study of the Elements: Rock (710) | 37 | в игре | `bl_rock1` |  |
| Mirages (718) | 38 | в игре | `bl_mirages` |  |
| News for Fizzle (1137) | 38 | позже | — | сдается в Тысяче Игл (Калимдор) |
| Indurium (1108) | 39 | позже | — | ветвь из Тысячи Игл (Калимдор); индарилий — в Ульдамане |
| Study of the Elements: Rock (2) (711) | 39 | в игре | `bl_rock2` |  |
| Amulet of Secrets (722) | 40 | в игре | `bl_amulet` |  |
| Barbecued Buzzard Wings (703) | 40 | в игре | `bl_wings` |  |
| Curious Dalaran Relic (Slippery) (80152) | 40 | не нужен | — | Season of Discovery (1.15), не Classic 1.12 |
| Forbidden Knowledge (Classic) (737) | 40 | позже | — | продолжение 735: Рука Дагуна — в Пылевых топях (Калимдор) |
| Passing Word of a Threat (725) | 40 | в игре | `bl_threat1` |  |
| Passing Word of a Threat (2) (726) | 40 | в игре | `bl_threat2` |  |
| Prospect of Faith (723) | 40 | в игре | `bl_faith1` |  |
| Prospect of Faith (2) (724) | 40 | в игре | `bl_faith2` |  |
| Scrounging (733) | 40 | в игре | `bl_scrounge` |  |
| Solution to Doom (709) | 40 | в игре | `bl_doom` |  |
| The Black Box (708) | 40 | позже | — | начинается с ящика, который падает с редкого Зарикотля (элита 55 ур.) |
| Theldurin the Lost (quest) (687) | 40 | в игре | `bl_lost` |  |
| To Ironforge for Yagyin's Digest (727) | 40 | в игре | `bl_yagyin` |  |
| The Shattered Necklace (2198) | 41 | в игре | `bl_necklace` |  |
| Stone Is Better than Cloth (716) | 42 | не нужен | — | профессия (кузнечное дело: наручи) |
| Study of the Elements: Rock (3) (712) | 42 | в игре | `bl_rock3` |  |
| This Is Going to Be Hard (734) | 42 | в игре | `bl_hard1` |  |
| This Is Going to Be Hard (2) (777) | 42 | в игре | `bl_hard2` |  |
| Reclaimed Treasures (Alliance) (1360) | 43 | в игре | `bl_krom` |  |
| Tremors of the Earth (732) | 43 | в игре | `bl_tremors1` |  |
| An Ambassador of Evil (762) | 44 | в игре | `bl_infernus` |  |
| The Star, the Hand and the Heart (Alliance) (735) | 44 | позже | — | Рука Дагуна добывается только в Пылевых топях (Калимдор) |
| Fiery Blaze Enchantments (706) | 45 | в игре | `bl_fireheart` |  |
| This Is Going to Be Hard (3) (778) | 45 | в игре | `bl_hard3` |  |
| Tremors of the Earth (2) (717) | 50 | в игре | `bl_tremors2` |  |

Итого: не нужен 5, в игре 28, позже 6.
