# Чего не хватает из клиента Classic: список для чата с доступом

Владелец 2026-12-26: «Запиши это в документы, другой чат с доступами добавит». Нужны хосты `wow.zamimg.com`, `wago.tools`, `nether.wowhead.com`. Проверь их первым делом; закрыты — скажи владельцу и ничего не выдумывай (правило 14 плана).

**Сделано 2026-12-26** (PR «файлы клиента»): пункты 1, 2, 5, 6, 7, 8 и 10. Значки 605 вещей аукциона — тоже (PR «Значки вещей аукциона», [подробно](evidence/auction-2026-12-26/README.md)). Пункт 3 — тоже (PR «Изгибы полёта»), пункт 4 проверен, пункт 9 — PR «Рамка редкого врага». Список закрыт. Проверено, что из них доступно (сборки 1.12 на wago.tools нет, самая старая из Classic — 1.13.0.28211):

- 3, сделано: `TaxiPathNode` 1.13.0.28211, [подробно](evidence/flight-paths-2026-12-26/README.md).
- 4, стартовые точки: таблица `ChrRaces` скачивается, но столбца маски стартовых точек в ней уже нет ни в 1.13.0, ни в 1.15.9. Маска есть в двух выгрузках `ChrRaces.dbc` на GitHub (`jeshuamorrissey/wow_server_go`, сервер под 1.12.1, и `oplancelot/Turtle-WOW-DBC`), они совпали: человек — 2 (Штормград), дварф и гном — 6 (Стальгорн), ночной эльф — 26 и 27 (Аубердин, Рут'теран). У нас так и есть, менять нечего.
- 9, сделано: `interface/targetingframe/ui-targetingframe-rare.blp`, файл 137021 (1.13.0.28211) → `src/assets/ui/target-rare.png`.
- 10, сделано: камень — звуки заклинания 8690 (чтение 568291, перенос 569767, прибытие 568224); грифон — взмахи 564176 и парение 564171, 564172, 564175 из `CreatureSoundData` существа 1147, моменты взмахов — из анимации полёта его модели (файл 124290). Всё из 1.15.9.71313; таблица — `scripts/data/classic-spell-sounds.json`.

Правила: файлы и числа только из клиента 1.12 (или Classic Era, если запись та же; версию записать). Картинки не перерисовывать. Звуки сжимать, как остальные (`scripts/build_classic_battle_sounds.py`). Работа — после вливания #253, отдельным PR; снимки владельцу до вливания.

| # | Что | Откуда | Куда |
|---|---|---|---|
| 1 | **Музыка смерти**: записи SoundEntries 3820 (Zone Music Day Ghost) и 3821 (Zone Music Night Ghost) | wago.tools: таблицы звуков клиента → номер файла → файл | играет, пока дух бежит: `src/scripts/script-06/187-spirit-run.js`; сейчас звучит музыка зоны |
| 2 | **Цены и пути полётов**: `TaxiPath.dbc` 1.12.1, столбцы `FromTaxiNode`, `ToTaxiNode`, `Cost` | wago.tools | сверить 38 строк `scripts/data/classic-flight-paths.json`, первыми 8 с одним источником ([список](evidence/flight-paths-2026-12-26/README.md)); потом `python3 scripts/build_flight_paths.py` |
| 3 | Изгибы полёта: `TaxiPathNode.dbc` | wago.tools | сейчас летим по прямой между точками |
| 4 | Какая точка полёта открыта сразу: `ChrRaces.dbc` | wago.tools | сейчас — столица своей расы |
| 5 | Значок грифона `ability_mount_gryphon_01` | wow.zamimg.com | имя `flight` в `UI_ICON` (`src/scripts/script-06/100-icons-registry.js`), сейчас перо |
| 6 | Значок камня возвращения `inv_misc_rune_01` | wow.zamimg.com | кнопка камня на карте (`src/scripts/script-06/189-hearth.js`) |
| 7 | Значки вещей редких врагов: сейчас знак вопроса | имя значка — подсказка Wowhead, картинка — wow.zamimg.com | список ниже |
| 8 | Русские имена умений редких врагов, около 30 | SpellName ruRU: wago.tools или nether.wowhead.com | [список](evidence/rare-enemies-2026-12-26/README.md), раздел «Чего нет» |
| 9 | Рамка редкого врага `UI-TargetingFrame-Rare` | wago.tools | окно врага в бою; сначала показать владельцу |
| 11 | **33 значка для вещей аукциона** (54 вещи пока со знаком вопроса; имена уже найдены в базе) | wow.zamimg.com | ветка `auction-items`: `python3 scripts/build_auction_items.py` печатает готовую команду `icon_assets.py --fetch …`; скачать и запустить ту же команду ещё раз — `quest-data.json` обновится сам |
| 10 | Звук крыльев грифона, звук камня возвращения | wago.tools | полёт и чтение камня |
| 12 | ~~**Цена ремонта**: `DurabilityCosts.dbc` и `DurabilityQuality.dbc` 1.12~~ — найдены 2026-12-30, `scripts/data/classic-durability-costs.json` | wago.tools | прочность и ремонт (PLAN, «Деньги и траты»); формула — VMaNGOS `Player::DurabilityRepair` |

Значки: `python3 scripts/icon_assets.py --fetch <имя>`.

**Вещи без значка** (в `src/generated/quest-data.json` на ветке #253): 1187, 1314, 1404, 1604, 2622, 3188, 3227, 3340, 4099, 4304, 4402, 4476, 4553, 5028, 5116, 5180, 5256, 5636, 6327, 6444, 8167, 11416, 22176.

## Промпт для этого чата

> Прочитай CLAUDE.md, docs/AI-HANDOFF.md и docs/client-files-wanted.md. Проверь доступ к wow.zamimg.com, wago.tools и nether.wowhead.com. Сначала пункт 11: работай в ветке `auction-items`, запушь в неё и открой PR — его ждёт аукцион. Потом пункты 1, 2, 5, 6, 7 и 8 одним PR от свежего main; пункты 3, 4, 9 и 10 — если хватит места, иначе отдельно. Docs/PLAN.md и docs/AI-HANDOFF.md не меняй: их ведёт управляющий чат. Не вливай, покажи владельцу снимки и ссылку на PR.
