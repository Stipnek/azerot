# Карта исходника

## Где что живёт (2026-12-11, правило 10 в [PLAN.md](PLAN.md))

Правка вносится в источник своей системы, не новым проходом поверх. Имена — по системе, не по версии (`scripts/test_no_version_names.cjs`).

| Система | Источник |
|---|---|
| Квесты: записи, бои (`enc`), сбор, сопровождение, порядок | `src/quests/zones/*.json` → `scripts/build_quest_data.py` → `src/generated/quest-data.json`; применение — `script-06/370-quest-machine.js` ([MACHINE.md](quests/MACHINE.md)) |
| Кто стоит в начале боя группового задания (3 героя против 3–5 врагов) | список `enc.enemies` файла зоны: цели и враги рядом, одинаковые повторяются | `src/core/quest-foes.js` (`B.questFoes`), `prepareQuestEnemies` (`script-06/030`). Замер — `scripts/sim_elite_damage.cjs --group` (`--foes` — проба списка). Тесты — `test_quest_group_foes.cjs`, `test_quest_group_foes_browser.py`, `test_quest_pull_browser.py` |
| Обучающие квесты (4, своя категория «Обучение» в журнале; один набор на героя, стоит там, где начинают герои Classic, пройден — исчезает везде) | записи с `"tutorial": true` в `src/quests/zones/elwynn.json`; Североземье (`START_AT`); другое место — `map.training` файла зоны (Холодная долина), там же расы, которые начинают здесь (`races`); `placeTraining`, `heroStart`; действия — `tutorialHire`, `completeTutorialParty` в `script-06/260-world-content.js` |
| Классы, умения, враги, бои движка, опыт, кривые | `src/scripts/script-05/*.js` (участки ниже) |
| Зоны, места, дороги, тексты входа в зону | `map`, `places`, `roads` в `src/quests/zones/*.json`, переходы между зонами — `src/quests/zone-links.json` (тот же генератор); строятся в `script-06/260-world-content.js` и `280` (`ZONE_INTRO`); арт карт — `src/core/world-maps.js`: оригинальные карты Classic `src/assets/<зона>.png` (`scripts/build_classic_maps.py`), в игре — чёткие `src/assets/<зона>.webp` ×3 (`scripts/sharpen_zone_maps.py`: нейросеть 50/50 с оригиналом); корабль между материками и вкладки карты мира — `sailShip`, `WM_LANDS` в `script-06/200`, портал — `isPortal` в `280` |
| Умения врагов (Classic 1.12, эталон VMaNGOS — владелец 2026-12-20) | база VMaNGOS → `scripts/build_creature_spells.py` → `src/generated/classic-creature-spells.json` (все зоны заданий — `ZONES` генератора: бои, цели заданий, волны сопровождения, охрана точек сбора; подземелье — комнаты `type: 'dungeon'` из `030-enemies-encounters.js`; босс со скриптом C++ вместо EventAI — `SCRIPTED`: Мистер Смайт и Термоштепсель; лица и бомбы Гномрегана — `FACES`, `FUSES`, в движке `foeFaces`, `foeFuse`, `script-05/165`). Снимки: `scripts/data/vmangos-creature-ai.json` (списки заклинаний существ, EventAI, класс и уровень-урон), `scripts/data/classic-creature-spell-misc.json` (числа заклинаний: `spell_template` VMaNGOS, индексы и русские имена — клиент 1.15.9). **Пересборка базы** (нужна только для `--db`): MariaDB; дамп `world_full_14_june_2021.7z` из brotalnia/database (`fc4af48`, sha256 в `VMANGOS_DUMP`) → `CREATE DATABASE vm; mariadb vm < world_full_14_june_2021.sql`; затем все `sql/migrations/*_world.sql` vmangos/core `6ac8a74` по порядку имён; затем `python3 scripts/build_creature_spells.py --db <сокет> [--spell-csv <папка CSV wago: SpellCastTimes, SpellDuration, SpellRange, SpellRadius, SpellName_ruRU>]`. Движок: `script-05/165-enemy-skills.js`; тест `test_enemy_skills_classic.cjs`; разбор и решения — [enemy-skills-2026-12-19.md](enemy-skills-2026-12-19.md) |
| Подземелья: чем одно отличается от другого | `DUNGEONS` в `script-05/180-dungeons.js` — комнаты, уровень, отдых, место входа (`at`), необязательные комнаты и слова для них (`detours`); подземелье из крыльев — `DUNGEON_WINGS` (один вход, у крыла `wing`), выбор крыла и загрузочный экран — `script-06/221`; код общий: вход `enterDungeon` (`script-06/180`), окно входа и экран между комнатами (`220`). Ключ подземелья в интерфейсе не пишут: `scripts/test_free_dungeon.cjs` |
| Добыча боссов подземелий (LOOT-03) | база VMaNGOS и Wowhead → `scripts/build_dungeon_loot.py` → `src/generated/dungeon-loot.json` (таблицы; комнаты — `DUNGEONS` генератора), затем `scripts/build_quest_data.py` (вещи). Бросок — `rollLootTable` в `script-05/180`, выдача — `dmGrant`/`settleDungeonRoom` в `script-06/180`, список — `dmLootList` в `220` |
| Роль, на которую собирают вещи («Ещё») | `gearRole`, `gearRoles`, `gearBeaten` (`script-06/020`), плитки `gearRoleRender` (350), выбор `hero.prep.me.gear` (182); тесты `test_gear_role.cjs`, `test_gear_role_browser.py` |
| Добыча и награда списком: карточка вещи и «Надеть» | строка `lootRowHtml` (`script-06/310`), касания `lootTap` (360), ячейка `gearWearKey` (020); тесты `test_loot_wear.cjs`, `test_loot_wear_browser.py` |
| Добыча обычных врагов (LOOT-05) | та же база, Wowhead и таблицы свойств клиента → `scripts/build_world_loot.py` → `src/generated/world-loot.json`, затем `scripts/build_quest_data.py` (вещи) → бросок `rollEnemyLoot` (`script-05/180`), вещь со свойством `suffixItem` (`script-06/020`), итог боя `script-06/210`. Тесты — `test_world_drop.cjs`, `test_world_loot_browser.py` |
| Опыт | `script-05/040-xp.js`: таблица уровней Classic `XP_TABLE`, враги `mobXp` и `foeKill` (элитный ×2 по рангу существа Classic), задания (`src/generated/quest-xp.json`), открытие мест `exploreXp`, доля Classic `XP_GAIN` (одна на всё, сейчас 100%). Места: поле `area` в `src/quests/zones/*.json` → `scripts/explore_areas.py` → `scripts/data/classic-areas.json` → `explore` (уровень области) в `quest-data.json`; начисляет `exploreHere` (`script-06/280`), открытые места — `explored` у героя. Замер — `node scripts/sim_zone_balance.cjs --route`; тесты — `test_xp_curve.cjs`, `test_quest_kill_xp.cjs`, `test_next_fight_browser.py` |
| Прочность и ремонт | `item_template.MaxDurability`, таблицы клиента `scripts/data/classic-durability-costs.json` → `scripts/build_durability.py` → `src/generated/durability.json` | правила и цена — `src/core/durability.js` (`B.durability`), износ — `gearFall`, `repairList`, `repairGear` (`script-06/020`, `hero.wear`), гибель — `battleWear` (`210`), окно — `script-06/360` (`vendorTab` «repair»); тест `test_durability.cjs` |
| Торговец и деньги (LOOT-04) | база VMaNGOS и Wowhead → `scripts/build_vendor_goods.py` → `src/generated/vendor-goods.json` (вещь → цена), `scripts/quest_numbers.py` → `scripts/data/classic-quest-numbers.json`, затем `scripts/build_quest_data.py`. Витрина — `vendorGoods` (`script-06/360`), монеты врагов — `rollEnemyCoins` (`script-05/180`) и `script-06/210`, деньги задания — `qMoney` (`script-06/300`). Хлам — серое, рецепты и сырьё (`craft`: класс вещи Classic, `scripts/build_item_classes.py` → `scripts/data/classic-item-classes.json`) — и выкуп (`sellJunk`, `buyBackItem`), сумки старых сохранений (`sellOldBags`) и сравнение вещей (`gearDiff`) — `script-06/020`. Тесты — `test_vendor.cjs`, `test_vendor_buyback.cjs`, `test_vendor_buyback_browser.py`, `test_vendor_gear.cjs`, `test_battle_coins.cjs`, `test_vendor_frame_browser.py` |
| Еда и вода после боя: еда новичка, еда мага | база MaNGOS → `scripts/build_recovery_data.py` → `src/generated/recovery.json`; порции — `meal` в `quest-data.json`; товары — `src/quests/vendor-food.json` | `src/core/recovery.js` → `Battle.recovery`, `script-06/186`; тесты `test_recovery.cjs`, `test_recovery_browser.py` |
| Что дают надетые вещи: характеристики, «Если на персонаже», «При попадании», сопротивления | база VMaNGOS → `scripts/build_item_bonuses.py --db <сокет>` → `scripts/data/classic-item-spells.json` → поля `bonus`, `resist`, `procs` в `quest-data.json` и свойствах `world-loot.json` (`idle` у текста эффекта — в бою не действует) | сложение — `src/core/item-bonuses.js` (`B.itemBonuses`) для боя, окна героя, подсказок, совета и `scripts/lib_reference_gear.cjs`; в бою — `classicHero` (060), `applyClassicHero` (110), `missChance` и `classicHit` (120), срабатывания — `script-05/236`; тест `test_item_bonuses.cjs` |
| Вещи для аукциона (2.6, LOOT-02): только в каталоге, не продаются и не падают | список `scripts/data/missing-items.json` и база VMaNGOS → `scripts/build_auction_items.py` → `scripts/data/vmangos-auction-items.json` → `quest-data.json` (`items`) | окна и цен нет; значки и чего не хватает — [разбор](evidence/auction-2026-12-26/README.md); тест `test_auction_items.cjs` |
| Отдых в таверне: двойной опыт за врагов | места — поле `rest` (`inn`, `city`) в файлах зон | `src/core/rest.js` (`B.rest`), `script-06/188-rest.js` (`hero.rest`, полоса опыта), прибавка — `giveXp` (`script-06/300`) |
| Камень возвращения: дом, чтение, перезарядка | дом — места с `rest` (`inn`, `city`), кроме входов в подземелья и земли Орды (`hearthPlace`) | `src/core/hearth.js` (`B.hearth`), `script-06/189-hearth.js` (`hero.hearth = { home, used }`, `S.hearth` — идущее чтение), перенос — `standAt` в `280`; тесты `test_hearth.cjs`, `test_hearth_browser.py` |
| Редкие враги на карте | база VMaNGOS и ручной список `scripts/data/classic-rare-enemies.json` → `scripts/build_rare_enemies.py` → `src/generated/rare-enemies.json` (места, возрождение, существа, умения, добыча), затем `scripts/build_quest_data.py` (вещи) | когда и где стоит — `src/core/rare-spawns.js` (`B.rareSpawns`), враги и бои — `script-05/055`, `246`, метка, окно, дорога, победа — `script-06/307-rare-enemies.js` (`hero.rares = { враг: мс победы }`); тесты `test_rare_enemies.cjs`, `test_rare_enemies_browser.py`; замер `sim_elite_damage.cjs --rares` |
| Смерть вне подземелья: дух бежит от кладбища к телу | база VMaNGOS → `scripts/build_graveyards.py` (снимок `scripts/data/classic-graveyards.json`) → `src/generated/graveyards.json` | кладбище, скорость, путь — `src/core/spirit.js` (`B.spirit`), `script-06/187-spirit-run.js` (`hero.spirit = { z, x, y, at }` — где тело), начало — `vitalsAfter` (`186`), дорога — `walkTo` (`280`), серая карта — `.map-ly.spirit` в `src/styles.css`; тесты `test_spirit.cjs`, `test_spirit_browser.py` |
| Гибель отряда в подземелье: дух бежит ко входу, поход идёт дальше | правило Classic — `docs/evidence/dungeon-death-2026-12-26/README.md`; кладбища — строка выше | запись похода `hero.dungeon` и её чистка — `src/core/dungeon-run.js` (`B.dungeonRun`); гибель — `endRoom` (`run.left` — кто остался в комнате) в `script-05/180`; возвращение — `dungeonBack`, `dungeonResume`, `dungeonKeep` в `script-06/187`; экран — `runScreen`, `tailHtml` (`220`); замер — `sim_elite_damage.cjs --retries 20`; тесты `test_dungeon_run.cjs`, `test_dungeon_death_browser.py` |
| Самый быстрый путь: дороги, корабли, полёты, телепорты, камень | переходы `src/quests/zone-links.json`, полёты (строка ниже), телепорты — `SKILL_OUTSIDE` (`script-05/140`), камень — `src/core/hearth.js` | поиск — `src/core/travel.js` (`B.travel`), шаги и слова — `bestWay`, `wayText`, ход — `tripStep` (`script-06/280`); тесты `test_best_way.cjs`, `test_best_way_browser.py` |
| Полёты на грифонах: точки, цены, пересадки, изгибы | база VMaNGOS и ручной список `scripts/data/classic-flight-paths.json` (цены `TaxiPath.dbc`), изгибы `scripts/data/classic-flight-curves.json` (`TaxiPathNode`) → `scripts/build_flight_paths.py` → `src/generated/flight-paths.json` | правило точки и путь — `src/core/flights.js` (`B.flights`), окно «Город» → «Полёты» — `script-06/308-flights.js` (`hero.flights`), полёт — `walkContinent` (200); тесты `test_flights.cjs`, `test_flights_browser.py` |
| Аукцион: что продаётся, цены, торги (LOOT-02) | база VMaNGOS → `scripts/build_auction_goods.py` → `src/generated/auction-goods.json` (после `build_quest_data.py`); аукционист — поле `auctioneer` места в файле зоны | правила — `src/core/auction.js` (`B.auction`), окно «Город» → «Аукцион» — `script-06/365-auction.js` (`hero.auction`); замер дохода — `scripts/sim_auction_economy.cjs`; тесты `test_auction.cjs`, `test_auction_browser.py`; решения — [README](evidence/auction-2026-12-26/README.md) |
| Движение окон и отклик на касание | `src/styles.css`, глава «ОБЩИЕ ДЕТАЛИ ИНТЕРФЕЙСА», «Движение»; `src/core/motion.js`, `script-06/085-motion.js`; обновление окна без мигания — `MOTION.patch`, вкладки — `MOTION.turn`; замер — `scripts/measure_ui_motion.py`, проверки — `scripts/test_motion_browser.py`, `scripts/test_redraw_browser.py` |
| Вещи спутников: сумма вещей героя против полного зелёного комплекта, сверх неё проценты редкости и звёзд | `classic-outfits.json` (`scripts/build_classic_data.py`) | `gearSum`, `gearRatio`, `companionBonus`, `outfitOfPower`, `companionOutfit`, `src/scripts/script-05/060-primary-stats.js`; тест `test_companion_outfit.cjs` |
| Почта между своими героями; что персонально при получении | письма — `hero.mail` получателя; привязка — поля `bind` снимков вещей → `scripts/build_item_binds.py` → `src/generated/item-binds.json` (после `build_auction_goods.py`); ящики — места с `rest` | правила — `src/core/mail.js` (`MAIL`, `cleanMail` в `script-06/060`), окно «Город» → «Почта» — `script-06/366-mail.js`; что можно отдать — `tradeBag`, `tradeFree`, `tradePart` (`020`, общие с аукционом); дорога к ближайшему месту — `townOpen` (`362`); наследство удалённого — `inherit` (`250`); тесты `test_mail.cjs`, `test_mail_browser.py`; решения — [README](evidence/mail-2026-12-26/README.md) |
| Призыв в таверне: кто выпадет, гарант легенды, предел героя | шансы редкостей — `RAR`, цена — `PULL_COST` (`script-06/010`); счётчик без легенды — `hero.tav.since` | правила — `src/core/summon.js` (`SUMMON`), окно — `script-06/190`, шанс в каталоге — `270`; проверки — `scripts/test_summon.cjs`, `scripts/test_summon_browser.py`; расчёт — `docs/evidence/summons-2026-12-27/` |
| Камни призыва за подземелье: 10 за босса, полный проход — 100 вместе с боссами | `BOSS_STONES`, `RUN_STONES`, `LONG_RUN_STONES` (`script-06/210`), боссы — комнаты `DUNGEON_LOOT` | `clearStones`, `runStones`, `creditStoneDrop` (`210`), строка правил — `220`; проверки — `scripts/test_stone_drop.cjs`, `scripts/test_stockade_browser.py` |
| Числа Classic 1.12 (STAT-01): характеристики героев, существа врагов, формулы эмулятора | база MaNGOS Zero → `scripts/build_classic_data.py` (враги с `body: vmangos` — здоровье, урон и броня VMaNGOS: `--db <сокет>` → `scripts/data/vmangos-creature-body.json`; + связки врагов `scripts/data/classic-creatures.json`) → `src/generated/classic-stats.json`, `classic-creatures.json`, `classic-outfits.json` (комплекты спутников из `item_template`; выбранные вещи — `docs/evidence/classic-outfits.md`), `classic-resource-ranks.json` (Э4: ранги тренера умений воина на ярости — уровень, ярость, число ранга; тренер `npc_trainer` MaNGOS Zero, обучающее заклинание → ранг: снимок `scripts/data/classic-trainer-teach.json` из таблицы SpellEffect клиента Classic Era на wago.tools; движок: `resourceRank` в `script-05/060`, `rankHit` в `120`), `classic-cooldowns.json` (перезарядка и время произнесения Classic умений ярости и энергии; снимок `scripts/data/classic-resource-tooltips.json`, бюджет 6 с), длительности и эффекты заклинаний воина — снимок `scripts/data/classic-warrior-spell-misc.json` (SpellMisc/SpellDuration/SpellEffect клиента; поля `secs` и `weapon` рангов; Э4б в движке: часы секунд эффектов `effectSecs`/`effectsEnd`/`stunSecs` в `120`, крики `warriorShoutStart`/`demoShare`, `retaliate`, `bloodthirstHeal` в `220`, сила атаки существа `meleeAP` — `creatureInFight`), значение блока щитов — `scripts/data/classic-shield-block.json` (MaNGOS `item_template`), таланты воина Classic — снимок `scripts/data/classic-warrior-talents.json` (таблицы Talent/TalentTab клиента Classic Era + подсказки Wowhead; пока только для сверки, спецификация `docs/warrior-classic-spec.md`), `classic-spells.json` (ранги всех заклинаний с маной: `spell_chain` + снимок подсказок Wowhead `scripts/data/classic-spell-tooltips.json`); формулы — `src/core/classic-stats.js`; в движке с Э2 (`script-05/060`: `CLASSIC`, `CLASSIC_OUTFITS`, `CLASSIC_SPELLS`, `CLASSIC_SPELL_ANCHORS`, `CLASSIC_SPELL_PARTS`, `spellParts`, `manaCostOf`; часть ранга в бою — `spellPart` в `120`; дух — `manaRegenOf` в `225`); тесты `test_classic_stats.cjs`, `test_hero_classic.cjs`, `test_companion_outfit.cjs`, `test_spell_ranks.cjs` |
| Эффекты умений в бою (рецепты, частицы) | `src/core/spell-fx.js` → `SKILL_FX`, показ — `script-06/150`; рисунки клиента Classic — `scripts/build_classic_spell_art.py` → `src/assets/spells/`, `scripts/data/classic-spell-art.json`; какой рисунок у какого заклинания врага — `scripts/build_classic_foe_looks.py` → `scripts/data/classic-foe-looks.json` |
| Удары оружием, блок, уворот, парирование (вид и вероятности) | `src/core/weapon-blows.js` → `KIT`, `scene`; показ — `script-06/150` → `blowScenes` |
| Заклинания вне боя (телепорт мага, походный облик, воскрешения): книга и карта | `SKILL_OUTSIDE` в `script-05/140-skill-book.js`; карта — `script-06/280` (`teleportCities`, `teleport`, `walkMul`) |
| Звук боя: удары по оружию, фон и музыка мест | `scripts/data/classic-battle-sounds.json`, оружие врагов — `scripts/build_creature_weapons.py` → `scripts/data/classic-creature-weapons.json`; встраивает `core_sources.py`; удары — `script-06/175` (`heldWeapon`, `blowLand`), фон и музыка — `script-03`, место — `soundPlace` в `280`. Новая зона или подземелье: строка в `AREA` `scripts/build_classic_battle_sounds.py` и имя в `zoneNames` `script-03`; без них падает `scripts/test_battle_sound_tables.cjs` |
| Что такое враг (манекен, учебная цель) | `src/core/enemies.js` → `ENEMY_KIND` в движке, `Battle.enemyKind` снаружи |
| **Общие детали интерфейса**: кнопка `.btn` (`.go` — главная), вкладка `.ui-tab`, крестик `.ui-close`, полоса `.ui-bar`, окно `.ui-win`, панель `.ui-panel` (и `.box`), карточка выбора `.ui-card` (`.ui-rare` — цвет редкости), окно задания на пергаменте `.ui-quest`, строка вещи `.ui-item-row`, стрелка на вещи `.ui-cmp` (`gearMark`, `script-06/020`: лучше или хуже надетой; правило `gearVerdict`, веса сил `FORCE_WORTH`, замер `scripts/sim_gear_verdict.cjs`), знак на кнопке `.ui-sign`, флажок, ползунок, список, два шрифта (`--ui-text`, `--ui-title`) | глава «ОБЩИЕ ДЕТАЛИ ИНТЕРФЕЙСА» в `src/styles.css`; камень окон `--ui-wall` (темнее — `--ui-well`, страница — `--page`); текстуры 1.12 `src/assets/ui` (окно задания — `scripts/build_quest_window.py`, камень — `scripts/build_window_stone.py`) → резкие копии ×3 `src/assets/ui/sharp` (`scripts/sharpen_ui_textures.py`, тот же инструмент, что у карт; числа нарезки `border-image` — ×3) → `scripts/build_elite_frame.py` → переменные `--ui-*` в `script-06/130`; проверка `scripts/test_ui_parts.cjs`. Новое окно берёт эти классы, своих видов не заводит (PLAN, правило 16) |
| **Экран боя и итоги**: полоса каста, цель, портреты, карточка бойца, рамка босса, скорость, итоги боя и окно между комнатами | полоса каста героя `#cast` — `castBarStart`, `castFace`, цель (красное кольцо) — `heroAim`, свой герой — `meHero`, `isMine` (`130`), журнал — `addLine`, `renderLog`, `logHtml` (`150`), портреты по сторонам и единица размера `--u` — `portraitRows` (`130`), карточка — `showCard` (`230`), босс — `updateBoss` (`130`), скорость `S.speed` — `speedApply` (`230`), итоги — `resultShow` (`210`), вещи в итогах и при сдаче — `lootBoxHtml` (`310`), между комнатами — `220` |
| **Окно талантов** | `script-06/330` (`TALENT_WINDOW_BEGIN`), данные — `scripts/build_talent_window.py`; значки — общие `src/assets/icons` |
| **«Авто» у задания**: условия, бой за боем, покупка, возвращение после гибели | `script-06/225` (`autoTick`, `autoSheet`), условия — `AUTO_RULES` в `060`, тест `test_auto_quest_browser.py` |
| **Окна на компьютере**: вкладка и обычный бой над картой, место, размер | `script-06/320-nav.js` (`tabWinShow`, `fightPlace`, `winPut`), стили — `src/styles-29.css` (`.tabwin`, `[data-fight-win]`), тест `test_pc_windows_browser.py` |
| **Раскладка для компьютера** (от 1000×600): карта и журнал рядом, «Герой» с экипировкой, описание умения сбоку, рассказ о народе и классе в панели создания, «Отряд» столбцом, окна в середине, рост на большом мониторе | глава «КОМПЬЮТЕР» в конце `styles-29.css` (`--pc` — во сколько раз крупнее); `PC_VIEW` в `script-06/320-nav.js`; `script-16` (`mount`), `script-06/340` (`bookSideShow`), `script-14` (`__skillinfoInline`), колесо — `280` (`mapZoomWire`); клавиши WoW — `script-06/325-keys.js`; проверка `scripts/test_desktop_layout_browser.py` |
| **Экипировка и сумка**: рамка героя CharacterFrame 1.12, фигура и характеристики в середине, сумка на 8 ячеек в ряд («11 / 80»), подсказка у вещи | `script-06/360` (`renderGearPanel`, `bagFrame`, `azGearFit`, `azTipPlace`), окно — `script-16` (`azDecorate`), вид — `src/styles-29.css`; та же сумка в ячейках расходников — `184`; части сумки — `scripts/build_character_parts.py`; числа — `heroStatRows` (`330`), общие с «Характеристиками» |
| **Внешность героя**: пол и пять образов, `hero.gender`, `hero.look` (`'male-3'`) | `script-06/055` (`heroLooks`, `heroLookBox` — фигура со стрелками для экипировки и создания, `cleanLook`); фигуры — поле `figure` галереи `script-08`, вырезает `scripts/build_hero_looks.py`; проверка `scripts/test_hero_looks.cjs` |
| Таверна: услуги, каталог героев | `script-06/270-tavern-catalog.js`, стили `src/styles-23.css` |
| Сохранение героя и его поля | `script-06/060-starter-load-save.js` (`cleanChar`) |
| Создание героя (фракции, раса, класс, внешность и имя), выбор персонажа | `script-06/250-create-select.js`: `factionButtons` (Орда неактивна, окно `#cr-horde`), `lookStage` (пол и образ), `renderSelect` (герой с выбранной внешностью стоит сам, у старых — галерея класса); `script-09` (`looks-`), `script-10` (галерея на шагах «Раса» и «Класс», `faction-`), `script-11` (выбор/удаление, `charsel-`); стили `creator-`/`screen-` в `styles-13…15, 19, 21`, фракции и пол — `styles-16`; проверка `scripts/test_hero_creation_browser.py` |
| Справка о расах, классах и умениях | `script-13` (данные), `script-14` (`skillinfo-`) |
| Мобильная вёрстка, клавиатура, имена героев | `script-15` (`mobile-`, `heroNameFor`) |
| Кнопки услуг на карте (таверна, полигон) | `script-17` |
| Выбор спутника в отряд, его сумка | классы `compbag-` (`script-06/120-candidate-picker.js`, стили) |
| Иконки | `script-04` (`az-asset-manifest`), `script-06/100-icons-registry.js`; картинки `src/assets/icons` (`scripts/icon_assets.py`), портреты классов и врагов — резкие копии `src/assets/icons/sharp`; какой значок у какого заклинания Classic — `scripts/build_spell_icons.py` (нужна база VMaNGOS) → `scripts/data/classic-spell-icons.json`, тест `test_spell_icons.cjs` |

---

## Нарезка `script-05` (движок) и `script-06` (интерфейс), 2026-12-04

Статус: **предложение границ нарезки, только документ.** Код не менялся. Ревизия: main `096c463` (= `a990238` + промпт PR #61). Разметка и связи получены разбором исходника парсером TypeScript (`ts.createSourceFile`, верхний уровень тела IIFE) 2026-12-04. Скрипт анализа в репозиторий не добавлен; если нужен для шага 2, его можно положить в `scripts/` отдельным коммитом. Решение по границам принимает владелец.

Это этап 3, шаг 1 из [next-session-prompt.md](https://github.com/Stipnek/azerot/blob/afea7c647757/docs/archive/next-session-prompt.md). Контекст: [architecture-analysis-2026-12-03.md](https://github.com/Stipnek/azerot/blob/afea7c647757/docs/archive/architecture-analysis-2026-12-03.md), [core-module-contract.md](https://github.com/Stipnek/azerot/blob/afea7c647757/docs/archive/core-module-contract.md).

## 1. Цифры

| Файл | Строк | Байт | Предложено участков | Самый крупный |
|---|---|---|---|---|
| `src/scripts/script-05.txt` | 2 895 | 402 204 | 26 | `200-zones-duskwood`, 75,8 КБ в 7 строках |
| `src/scripts/script-06.txt` | 5 130 | 633 014 | 38 | `260-world-content`, 100 КБ в 199 строках |

- Поправка к промпту: script-06 весит **633 КБ, а не 1 МБ**. 1 052 504 байта он весил до этапа 2, пока в нём было base64 окна талантов и звуков, которое теперь лежит в `src/generated/`.
- Сумма байт участков равна размеру файла в обоих случаях. Каждая граница проходит **между инструкциями верхнего уровня**: проверено парсером, ни одна граница не режет функцию или объект.
- Около 44% script-05 составляют данные: классы и умения, враги и бои, книга умений, контент зон (010, 030, 140, 190, 200 — 172 КБ).
- Сверхдлинные строки: script-05, строки 2299–2304 (3–52 КБ, Темнолесье и v56); script-06, строка 3560 (72 КБ, квесты v56), 585 (5,8 КБ, стиль панели героя), 4784 (4 КБ, восемь функций `azTest*`/`renderMore` в одной строке), 3990, 3548. Нарезка их не исправит: это отдельный шаг (вынести в `src/generated/` по метке, байты сборки те же).

## 2. Как читать таблицы

- **Файл** — предлагаемое имя участка: `src/scripts/script-05/<файл>.js`. Номера идут через 10, чтобы новый участок можно было вставить между соседними без переименования.
- **Строки** — строки в текущем `.txt`. Комментарий перед первой инструкцией относится к своему участку. Парные метки (`ARMS_HERO_BEGIN…END`, `SLICE1_*_BEGIN…END`, `SKILL_BOOK_BEGIN…END`, `HERO_TREE_VIEW_*`, `TALENT_WINDOW_*`) целиком внутри одного участка.
- **Берёт из** — участки, в которых объявлены имена верхнего уровня, используемые здесь. `↓` — имя объявлено **ниже** по файлу. Для функций это нормально (подъём), но при выносе в модуль такой участок нельзя подключить раньше того, на кого он ссылается.
- **Нужен участкам** — обратная связь. Счёт приблизительный: затенение локальными именами не учтено, свойства объектов (`B.x`, `S.y`) не считаются.

## 3. `script-05` — движок боя и правила

Слои сверху вниз: данные → правила (опыт, кривые, характеристики, открытие умений) → бой (подготовка, ядро, автоатака, ИИ, шаг) → подземелья → контент зон → воин и таланты → `api`.

### Участки
| Файл | Строки | КБ | Что внутри | Берёт из | Нужен участкам |
|---|---|---|---|---|---|
| `000-head` | 1–13 | 0.3 | IIFE, ГСЧ makeRng | — | 110 180 |
| `010-classes-skills` | 14–219 | 32.7 | ROLE_NAMES, CLASSES, SKILLS | — | 12 участкам |
| `020-resources` | 220–276 | 4.2 | мана, ярость, энергия: цены и проверки | 010 210↓ 240↓ | 100 120 130 150 210 220 240 250 |
| `030-enemies-encounters` | 277–412 | 22.8 | ENEMIES, ENCOUNTERS (Элвинн), TYPE_NAMES, levelColor | — | 12 участкам |
| `040-xp` | 413–443 | 3.5 | кривая опыта, уровни, LEVEL_TEST_CAP, foeKill, exploreXp, XP_GAIN, xpShares | 030 | 100 180 220 240 250 |
| `050-enemy-curves` | 444–527 | 10.0 | LVL, ENEMY/SOLO/GROUP_ENEMY_CURVE, промах и урон по разнице уровней | 030 | 060 110 120 250 |
| `055-rare-enemies` | — | 0.8 | данные редких врагов (`RARE_DATA`), правило появления (`RARE_SPAWNS`), `withRares` — их существа, умения и добыча в общих таблицах | — | 060 165 180 246 250 |
| `056-flight-paths` | — | 0.4 | полёты: данные (`FLIGHT_PATHS`) и правила (`FLIGHTS`) | — | 250 |
| `057-auction` | — | 0.4 | аукцион: что продаётся (`AUCTION_GOODS`) и правила (`AUCTION`) | 055 | 250 |
| `060-primary-stats` | 528–559 | 2.0 | первичные характеристики, heroStats; герой Classic: classicRace, classicWeapon, classicHero, комплект спутника companionOutfit на CLASSIC_OUTFITS (STAT-01 Э2а) | 050 080↓ 130↓ | 100 110 250 |
| `070-ability-progression` | 560–598 | 4.8 | ядро ability-progression, ABILITY_UNLOCKS, KEY_TALENT_LEVEL, CLASS_TOOLS | 010 030 | 100 110 250 |
| `080-battle-consts-auras` | 599–722 | 14.6 | TM, MAX_ACTIONS, specOf, GROUP_SCALE (ауры лидера удалены в шаге 4а, 2026-12-04; имя части сохранено) | 010 030 100↓ 120↓ 210↓ 240↓ | 060 110 120 170 250 |
| `090-pets-races` | 723–841 | 11.4 | питомцы, расовые, onCrit, createPet/petAct | 010 120↓ 130↓ 210↓ | 110 120 160 170 250 |
| `100-neutral-training` | 842–931 | 9.5 | учебный набор 1–9, посохи, обереги, permanentEffects | 010 020 040 060 070 120↓ 130↓ 220↓ 240↓ 250↓ | 080 110 130 150 250 |
| `110-battle-setup` | 932–1060 | 12.2 | createBattle, applyClassicHero (STAT-01 Э2а), setupTest, directHit, spawnEnemy | 000 010 030 050 060 070 080 090 100 120↓ 180↓ 210↓ 220↓ 240↓ | 120 160 180 250 |
| `120-battle-core` | 1061–1352 | 20.8 | утилиты, угроза, броня, ярость/энергия, таблица промахов и удар Classic (missChance, classicHit, armorShare), попадание умений без урона (skillLands, hitLanded), ускорение после парирования (parryHaste), смена цели врагом (refreshAggro), танк пулит первым (TANK_PULL, waitTurn), damage, heal, kill, эффекты, порядок ходов | 020 050 080 090 110 160↓ 210↓ 220↓ 240↓ | 13 участкам |
| `125-battle-clock` | 1709–1746 (2026-12-18) | 3.6 | секунда боя: отметка `at` каждого события на общей шкале (тик готовности 0,6 с, начало хода с долей тика, часы хода героя, тики канала); бой не меняет | 080 110 120 130↓ | 120 130 170 250 |
| `130-auto-use` | 1353–1458 | 7.4 | часы хода 0,5 с (каст через ходы — castHold, castRun, castCut) (время действия, ГКД, долг, перезарядки в секундах), автоатака, use, выбор целей, taunt/aoe/dot/hot | 010 020 100 120 150↓ | 060 090 100 150 160 170 220 250 |
| `140-skill-book` | 1459–1607 | 22.1 | SKILL_BOOK_BEGIN…END: данные книги умений | — | 250 |
| `150-hero-ai` | 1608–1870 | 32.7 | heroAct (выбирает ИИ класса), подлечивание медведя и кошки (`offHealAct`) | 010 020 100 120 130 160↓ 220↓ 240↓ | 130 170 |
| `160-enemy-ai` | 1871–2096 | 12.1 | цели врагов, сближение в ярдах (`APPROACH`, `setOff`, `runRate`), модель дистанции шага 3б (`DISTANCE`, `distanceTurn`, `e.near`), отход: дальник бежит (`runFrom`, `runTurn`, `pinned`, `heldByHeroes`), enemyAct, enrage | 030 090 110 120 130 | 170 250 |
| `165-enemy-skills` | новый, 2026-12-19 | 21.5 | умения врагов из Classic (`CREATURE_SPELLS` ← `src/generated/classic-creature-spells.json`, `scripts/build_creature_spells.py`): враг Classic (`e.foe`, `foeState`), его часы и ход 6 с (`foeTurnBegin`, `foeTurn`), проверки списка 1,2 с и EventAI 0,5 с (`foeList`, `foeEvents`), удар за ударом по времени атаки (`foeSwing`, `foeBlow`), «на следующий замах», каст с `at`/`end`, эффекты на героях (`foeApply`: оглушение, броня −%, яд, замедление атаки, стойка, Взмах, корни, разоружение, сила −N, исцеление и броня союзника, срабатывания при ударе), каст доигрывается в своём ходу (`foeTurn`, долг `debt`), мана и цены (`foeCanPay`), дальний враг держит дистанцию (`foeKeepsRange`), блок щитом существа (`foeBlocks`), бегство с подмогой 50% (`foeFlee`, `foeReturn`), умения для панели и карточки (`foeSkillList`); полоса каста над врагом — `castFillFoe` в `script-06/130` | 060 110 120 125 160 | 110 120 130 160 170 220 229 250 |
| `170-step` | 2097–2135 | 3.2 | step, checkEnd | 080 090 120 130 150 160 220 | 180 250 |
| `180-dungeons` | 2136–2230 | 6.3 | DUNGEON_CURVE, DUNGEONS, DUNGEON_LOOT, забег по комнатам, воскрешение и возвращение павших между комнатами (`partyAid`), отдых на еде и воде из ячеек (`restRun`), решение «Авто» (`autoDecide`) | 000 030 040 110 120 170 | 110 250 |
| `190-zones-westfall-redridge` | 2231–2297 | 18.8 | враги и бои Западного края и Красногорья | 030 | — |
| `200-zones-duskwood` | 2298–2304 | 75.8 | Темнолесье и v56: две пары строк данных 3–52 КБ | 030 | — |
| `205-creature-schools` | новый, 2026-12-05 | 5.5 | типы существ Classic (`ENEMY_CREATURE` → `ENEMIES[k].creature`), школы магии (`SKILL_SCHOOL`, `ENEMY_SCHOOL`, `schoolOf`), сопротивления `resist[школа]`, `bleedImmune` (механизмы и элементали), `fearImmune` (нежить, `mechanicImmune` из `classic-creatures.json`) | 010 030 200 | 100 110 120 130 150 220 250 |
| `210-arms-proto` | 2305–2458 | 12.7 | прототип Оружия: дерево, валидатор, бонусы, сохранение | 010 020 120 240↓ 250↓ | 020 080 090 110 120 220 250 |
| `220-warrior-classic` | 2459–2620 | 21.9 | тренер воина, стойки, Рывок (`warriorCharge`, шаг 3б), warriorTurn, armsProtoAct, armsLoad/Save | 010 020 030 040 120 130 210 240↓ | 100 110 120 150 250 |
| `221-druid-feral` | новый, 2026-12-23 | 24 | «Сила зверя» (Э7, друид ч. 2): `FERAL_CLASSIC`, что даёт облик (`druidFormMods`, `beastFormOn`, `beastFormOff`), урон лапой (`druidHit`), крит, скидки, Неистовое восстановление, ИИ `bearTurn` и `catTurn`; `druidSpecUses` — что применяет спек (книга, панель) | 010 020 060 120 130 222 223 | 020 110 120 140 150 223 250 |
| `222-stealth-combo` | новый, 2026-12-23 | 7 | общее разбойника и кошки: энергия тиками (`energyTick`, `energyWait`), незаметность (`heroHide`, `heroHidden`), её замечает враг (`stealthSpotted`, `spottedBlows`), приёмы серии (`comboAdd`, `comboOn`, `comboTarget`, `comboStrike`), «за спиной» (`behindFoe`), оглушение ударом (`meleeStun`), `longUsedOf` | 010 020 120 130 | 110 120 130 150 180 221 224 250 |
| `223-druid-classic` | новый, 2026-12-23 | 33 | друид Classic 1.12 (Э7): `DRUID_CLASSIC`, облики (`druidFormOn`, `druidFormOff`), Знак дикой природы и Шипы (`druidClassicSetup`), корни (`druidRoots`), таланты, один ИИ `druidTurn` (Баланс, Исцеление, до 10 ур.); тренер `DRUID_TRAINER` — `010`, таланты — `240`; медведь и кошка — `221` | 010 020 060 120 130 160 226 | 100 110 120 130 150 220 240 250 |
| `224-rogue-classic` | новый, 2026-12-23 | 33 | разбойник Classic 1.12 (Э7): `ROGUE_CLASSIC`, удары (`rogueHit`, `rogueStrikes`), яды (`rogueClassicSetup`, `roguePoison`), Ошеломление, один ИИ `rogueTurn`; энергия, приёмы серии, «за спиной» — `222`; тренер `ROGUE_TRAINER` — `010`, таланты — `240` | 010 020 060 120 130 180 205 220 240 | 070 100 110 120 130 150 165 220 240 250 |
| `225-priest-classic` | новый, шаг 4 (2026-12-04) | 21.6 | тренер жреца Classic (`PRIEST_TRAINER`), `PRIEST_CLASSIC`, Внутренний огонь, расовые заклинания, цена маны с талантами (`priestManaCost`/`priestSpend`), `manaRegenOf`, `priestRedemption`, `priestShadowHit`, `priestTurn` (один ИИ: лекарь/Тьма/боец), Контроль над разумом (`MIND_CONTROL`, `fightHardness`; ход подконтрольного `charmAct`, цель `charmVictim`, ответ задетых `charmRival`, стороны `sideNow` — 165) | 010 020 060 120 130 160 220 240↓ | 100 110 120 130 150 240 250 |
| `227-paladin-classic` | новый, 2026-12-05 | 40.8 | паладин Classic 1.12: тренер до 60 (`PALADIN_TRAINER`), `PALADIN_CLASSIC`, ауры (одна на паладина, выбор `aura` в записи отряда), благословения, печати и Правосудие, `paladinTurn`, хуки урона/лечения (`paladinDmgMod`, `paladinAfterHit` и др., только при `st.pal`) | 010 020 110 120 130 205 225 240 | 100 110 120 130 150 225 250 |
| `228-hunter-classic` | новый, 2026-12-17 | 32 | охотник Classic 1.12 (Э7): `HUNTER_CLASSIC`, ранги и мана (`hunterRank`, `hunterManaCost`, Экономия), выстрелы и сила атаки дальнего боя (`hunterHit`, `hunterRap`, `hunterHaste`, `hunterShoots` — оружие дальнего боя), таланты в уроне и крите (`hunterDmgMul`, `hunterCritBonus`, `hunterCritMul`), подготовка боя (`hunterClassicSetup`: аспект, Парирование с 8, таланты BM на питомце, Аура меткого выстрела), до боя (`hunterOpener`: Жало виверны, ловушки), `hunterTurn`, `hunterRevive`, `hunterWake`, `hunterAvoided`; тренер `HUNTER_TRAINER` — в `010`, деревья `HUNTER_BM/MM/SURV` — в `240` | 010 020 090 120 130 160 240 | 110 120 130 150 240 250 |
| `230-acc-solo-cap` | — | 0.6 | ACC_SCALES, ACC_TIERS (лимит «не больше двух врагов» BAL-04 убран 2026-12-12: одиночный бой задания — 1–3 врага, `prepareQuestEnemies`) | — | 250 |
| `235-consumables` | новый, 2026-12-24 | — | расходники героя в бою: `CONSUMABLES`, `consumablesSetup` (свитки, еда), `consumableUse` (зелья, вещи трудного боя), `overScroll`, кому достаётся свиток (`scrollTarget`) | 080 120 125 226 | 110 170 250 |
| `236-item-effects` | новый, 2026-12-26 | — | особые эффекты надетых вещей: «при попадании» (`itemStrikes`, `itemProc`), «когда вас ударили» (`itemStruck`), защита и блок (`itemDefenseSetup`), здоровье за 5 с, сила и урон против вида существ | 060 120 205 224 228 | 110 120 250 |
| `237-ultimates` | новый, 2026-12-30 | — | ульты именных легенд (`legend` в `partyArg`), раз за бой: `ULTIMATES`, `ultimateUse` (из `step`), `ultRaise` (через `raiseHero`, 229), `ultHunt` (питомцы с `called`), `ultRain` (буря и звездопад — канал с рангом `rankOf`), `ultInfernal`, `ultGrove` (тело — `callCreature`: существа 89 и 5806, `called` в `scripts/data/classic-creatures.json`; огонь инфернала — `calledBurn`), `ultAvatar` (эффект `avatar` считает 120), `ultShade`; экран — `syncPets`, `calledPos` (`script-06/130`), книга — 340 | 090 130 228 229 | 170 250 |
| `240-spec-talents` | 2630–2788 | 18.9 | TALENT_CFG, talentValidate, правила Неистовства/Защиты, бонусы талантов | 010 020 040 120 | 9 участкам |
| `245-quest-fights` | — | 1.6 | бои квестовой машины: копии врагов, бои новых квестов, правки боёв движка из `quest-fights.json` (2026-12-12); `QUEST_FIGHTS_REJECTED` | 030 | 250 |
| `246-rare-fights` | — | 1.4 | бои с редкими врагами карты: `ENEMIES`, `ENCOUNTERS` из `RARE_DATA` | 030 040 055 | 250 |
| `250-api` | 2789–2895 | 11.0 | объект api, armsIntegrated, neutralTraining, экспорт | 010 020 030 040 050 060 070 080 090 100 110 120 130 140 160 170 180 210 220 230 240 | 100 210 |

**Что видно по связям script-05:**

1. **Данные независимы.** `010`, `030`, `140` ни от кого не зависят. `190`/`200` дописывают `ENEMIES`/`ENCOUNTERS` через `Object.assign`, а `230` **режет** `ENCOUNTERS` (соло-бои до двух врагов). Порядок этих участков менять нельзя: `230` должен идти после всего контента зон.
2. **Цикл «бой ↔ воин/таланты».** Ядро боя `120` и подготовка `110` вызывают крючки из `210` (прототип Оружия: `protoCritMul`, `protoAfterHit`…), `220` (`warriorClassicSetup`, `WARRIOR_PERMANENT`) и `240` (`talentDmgMul`, `specTalentSetup`), а те, в свою очередь, вызывают `damage`/`addEffect` из `120`. Модуль «таланты» (`240`) чистый: берёт только `CLASSES`/`SKILLS`, ресурсы, опыт и пару утилит боя. Модуль «бой» без `210`/`220`/`240` не отделить: крючки придётся передавать явным входом.
3. **`250-api`** берёт из 21 участка: это единственная точка экспорта, её трогать последней.
4. **`070`** держит метку `__AZEROT_CORE_ABILITY_PROGRESSION__`, ядро уже вынесено в `src/core/`.

## 4. `script-06` — интерфейс, сохранения, мир

### Участки
| Файл | Строки | КБ | Что внутри | Берёт из | Нужен участкам |
|---|---|---|---|---|---|
| `000-boot-backup` | 1–111 | 10.4 | IIFE, B, KEY, автокопия сохранений AZ_BK | 060↓ 130↓ | 34 участкам |
| `010-state-records` | 112–233 | 13.6 | ZONE_KEYS, S, расы, записи героев таверны, миграции опыта/таверны, имена | 000 130↓ | 32 участкам |
| `020-quest-gear-inventory` | 234–349 | 10.0 | квестовые вещи (по номеру — gearById), сумка, снаряжение, equipmentStats, стрелки заранее (gearAhead, зовёт 362) | 000 010 080↓ 180↓ 300↓ 350↓ 360↓ | 060 110 180 210 290 310 350 360 |
| `030-quest-progress` | 350–354 | 1.8 | прогресс целей квеста, prepareQuestEnemies, «Хардкор» (soloPack) | 000 010 060↓ 080↓ 260↓ 300↓ | 180 210 310 350 |
| `040-spec-switch` | 355–499 | 13.3 | переключатель спека, каст 2 с, звук SPEC_SOUND | 000 010 050↓ 060↓ 070↓ 080↓ 100↓ 110↓ 130↓ 180↓ 300↓ 330↓ 340↓ | 070 110 180 330 |
| `050-arms-hero` | 500–732 | 27.8 | ARMS_HERO_BEGIN…END: таланты/набор героя | 000 010 060↓ 070↓ 080↓ 100↓ 130↓ 180↓ 320↓ | 9 участкам |
| `055-hero-looks` | — | — | внешность героя: образы из галереи, поля сохранения `gender` и `look`; стоит до загрузки сохранений | 000 | 060 360 |
| `060-starter-load-save` | 733–805 | 9.7 | стартовый комплект, cleanChar, загрузка, save() | 000 010 020 050 080↓ 140↓ | 22 участкам |
| `070-party-spec-rules` | 806–871 | 5.3 | размер отряда, кто идёт на групповое задание (`battleParty`, `questParty`), hLevel, SPEC_LEVEL, SPEC15, окно выбора спека | 000 010 040 060 080↓ 180↓ 330↓ | 22 участкам |
| `080-levels-helpers` | 872–939 | 4.6 | syncLevel, ежедневные уровни, $, esc, бейджи, encOf, зачистка подземелий | 000 010 070 | 34 участкам |
| `085-motion` | — | — | движение, отклик и обновление окон: `MOTION` (`window.AzMotion`); расчёт — `src/core/motion.js`, вид — глава «ОБЩИЕ ДЕТАЛИ ИНТЕРФЕЙСА», «Движение» | — | 110, 120, 186, 220, 230, 330–366, `script-14`, `script-16`, `src/entry/screen.js` |
| `090-analytics-hold` | 940–1016 | 8.1 | аналитика отряда, удержание на экране «Отряд» | 000 010 070 080 100↓ 180↓ | 100 120 |
| `100-icons-registry` | 1017–1166 | 23.9 | иконки, реестр ассетов, wowIcon, skillsHtml | 000 010 050 070 080 090 | 21 участкам |
| `110-prep-roster` | 1167–1276 | 10.5 | характеристики героя, карточки, renderPrep | 000 010 020 040 050 070 080 100 180↓ 190↓ 270↓ | 9 участкам |
| `120-candidate-picker` | 1277–1392 | 11.6 | подбор героев в слот (az*) | 000 010 060 070 080 090 100 110 180↓ 190↓ 220↓ 260↓ 320↓ 350↓ | 220 270 |
| `130-battle-view` | 1393–1607 | 17.4 | questFight, состояние боя, токены, позиции, замеры мест (place, placesOff, goes; раз в кадр — placesNow), полосы (fill), аггро, enrage (аура удалена в шаге 4а) | 000 010 070 080 100 150↓ 170↓ 240↓ 280↓ | 21 участкам |
| `140-skill-bar` | 1608–1750 | 12.1 | SLICE1_SKILL_BAR, cleanSkillBars, renderSkillBar (меняет только изменившиеся ячейки — MOTION.patch; ничего не изменилось — barFade), barAhead (просчёт панелей заранее; зовут 220 и 280), barCompanions (панели спутников нового состава — уже в бою) | 000 010 060 070 080 100 130 150↓ 180↓ | 060 170 180 210 |
| `150-battle-fx` | 1751–1908 | 11.8 | всплывающие числа, эффекты умений на канвасе (связь с `src/core/spell-fx.js`: playAction, fxDo, hpHold), approachStep, лог | 000 080 100 130 | 130 140 170 180 230 |
| `155-battle-behind` | — | 5.0 | разбойник за спиной врага: goBehind/backHome, вид незаметности; облик друида на фигурке, кошка за спиной; питомец сбоку от врага (sideSeat) | 000 100 130 150 | 130 150 170 |
| `160-battle-summary` | 1909–2000 | 8.1 | SLICE1_SUMMARY: итоги боя | 000 080 100 130 230↓ | 170 180 210 230 |
| `170-battle-playback` | 2001–2115 | 8.9 | живой бой: playBattle (одни часы на всех, LIVE; такт — вместе с кадром), applyEvents, части ходов heroTurnParts и foeTurnParts, telegraphOn | 000 080 100 130 140 150 160 210↓ | 130 180 190 230 250 |
| `175-skill-sound` | — | 5.5 | звуки умений Classic: spellSound, soundHold (каст, канал), soundWarm; голоса бойцов: voice, voiceOf, voicesMeet; «не хватает маны» — lackSpeech, звук срабатываний — procSound, воскрешение — soundAid; чужое тише — soundSoft; таблицы `scripts/data/classic-spell-sounds.json` и `classic-battle-sounds.json` (`who`, `voices`) + `src/assets/audio/spells`, `voices`, встраивает `core_sources.py` | 000 300 | 130 150 170 |
| `176-window-sound` | — | 2.7 | звуки вне боя: окна (uiSound, windowSound, tabSound), вещь в руке (thingSound), добыча боя (lootSound); таблицы `ui` и `things` в `scripts/data/classic-spell-sounds.json` |
| `182-class-choices` | — | — | выбор до боя: Контроль над разумом, стиль воина, облик и подстраховка друида, аура паладина (`hero.prep`), пометка про нежить | 020 080 100 180 | 110 180 350 |
| `184-consumable-slots` | — | — | ячейки расходников, еды и воды (`hero.slots`), окно сумки (`bagFrame`, 360), баффы на бои (`hero.buffs`), списание из сумки | 020 080 180 | 170 180 |
| `186-recovery` | — | — | здоровье и мана вне боя (`hero.vitals`), еда и вода из ячеек, в том числе между комнатами подземелья (`roomMeals`), стартовая еда, полоски `[data-vitals]`; расчёт — `src/core/recovery.js` | 020 050 080 110 180 184 | 060 110 120 180 210 220 300 350 |
| `187-spirit-run` | — | — | смерть: тело и дух (`hero.spirit`), дорога духа, воскрешение; поход после гибели в подземелье (`hero.dungeon`); расчёт — `src/core/spirit.js`, `src/core/dungeon-run.js` | 010 020 060 100 130 180 186 190 220 260 280 320 | 060 186 220 250 280 |
| `188-rest` | — | — | отдых (`hero.rest`), полоса опыта `[data-xpbar]`; расчёт — `src/core/rest.js` | 020 060 180 190 | 060 210 300 350 |
| `189-hearth` | — | — | камень возвращения: кнопка `[data-hearth]` и «Сделать домом» в столбике `.map-side` на карте, чтение `.hearth-cast`; расчёт — `src/core/hearth.js` | 010 060 100 188 190 260 280 290 | 060 280 320 350 385 |
| `180-battle-start` | 2116–2232 | 11.6 | питомцы, partyArg, комнаты Мёртвых копей, startBattle/beginBattle | 000 010 020 030 040 050 060 070 080 100 130 140 150 160 170 190↓ 260↓ 280↓ 300↓ 310↓ 320↓ | 18 участкам |
| `190-polygon-tavern` | 2233–2453 | 17.0 | полигон (открытие), таверна-гача, призыв | 000 010 060 080 100 110 130 170 200↓ 210↓ 260↓ 270↓ 300↓ 350↓ | 14 участкам |
| `200-world-map-polygon` | 2454–2633 | 21.9 | карта мира wm*, путь по карте мира walkContinent, polyRender | 000 010 060 070 080 100 130 180 190 220↓ 260↓ 280↓ 300↓ | 190 210 350 |
| `210-battle-rewards` | 2634–2765 | 11.0 | монеты, мировой дроп, камни, finish | 000 010 020 030 060 070 080 130 140 160 180 190 200 220↓ 260↓ 300↓ 310↓ | 170 190 230 |
| `215-fight-charges` | новый, 2026-12-06 | 4.5 | заряд боями (Возложение рук 5, Божественная защита и щит 2): `cleanFightCharges` (поле `fightCharges` записи персонажа), `fightChargesArg` (в `partyArg`), `settleFightCharges` (в `finish`), сектор на умении в бою и в книге (в «Отряде» строки нет, владелец 2026-12-30) | 000 010 080 100 180 | 060 110 140 180 210 230 340 |
| `221-dungeon-wings` | | | выбор крыла (`wingsOpen`), загрузочный экран (`wingsLoading`), картинки `WING_ART` (`src/assets/wings`) | 220 | 180 220 |
| `220-dungeon-run-ui` | 2766–2895 | 21.2 | статус забега, лобби подземелья, runNext/rest/exit, «Авто» забега (`autoStep`), toPrep, «Следующий бой» questNextFight | 000 010 070 080 100 120 130 180 190 240↓ 260↓ 280↓ 300↓ 320↓ 360↓ | 120 200 210 230 280 370 |
| `230-battle-cards` | 2896–3065 | 16.3 | карточки бойцов, SLICE1_HERO_CARD, openSkill, обработчики боя | 000 010 050 070 080 100 130 150 160 170 210 220 | 160 |
| `240-scenes` | — | 2.4 | фон боя: затемнённая карта зоны (`WORLD_MAP_ART`) с местом героя (`PLACES[S.hero.at]`) в центре; `sceneShow`, `sceneMapFit` (владелец 2026-12-22) | 280 350 | 130 220 230 |
| `250-create-select` | 3143–3399 | 24.3 | создание и выбор персонажа, enterWorld | 000 010 060 070 080 100 130 170 180 260↓ 280↓ 320↓ | 350 370 |
| `260-world-content` | 3400–3598 | 100.0 | PLACES, ROADS, QUESTS, ZONES, Темнолесье, v56/v57 миграции | 000 010 060 080 110 190 270↓ 280↓ 300↓ 350↓ | 15 участкам |
| `270-tavern-catalog` | 3599–3624 | 8.9 | v571: услуги, бесплатный призыв, каталог | 000 010 070 080 100 110 120 190 260 300↓ 320↓ 360↓ | 110 190 260 370 |
| `280-zones-travel` | 3625–3817 | 17.9 | зоны, интро, Рыбья опасность, дороги, walkTo, движение героя и камера в пути (mapWalk), путь между зонами worldRoute, crossZone, открытие мест exploreHere, travel, travelZone, goTake/goTurn/goDo | 000 010 060 070 080 100 130 220 260 290↓ 300↓ 310↓ 350↓ | 10 участкам |
| `290-quest-story-gather` | 3818–4001 | 29.2 | пересказ квеста, сбор в Элвинне | 000 010 020 060 080 130 180 190 260 280 300↓ 310↓ 320↓ 350↓ | 280 310 350 |
| `300-ambush-quest-state-xp` | 4002–4148 | 12.5 | засада, состояние квестов, деньги, giveXp, новый уровень, звуки | 000 010 060 070 080 130 180 260 280 340↓ | 16 участкам |
| `305-stealth-travel` | — | 5.4 | путь разбойника в незаметности: тумблер, встреча на дороге (напасть, обокрасть, уйти); Спринт — кнопка на карте | 000 080 100 180 300 | 180 280 |
| `307-rare-enemies` | — | 9.0 | редкие враги: метки карты (`rareMarks`, `rarePlace`), окно (`rareJournal`), дорога (`rareGo`), победа (`rareWon`), `cleanRares` | 010 020 060 100 130 180 260 280 300 | 060 210 350 |
| `308-flights` | — | 7.4 | полёты: известные точки (`flightKnown`, `flightLearn`), окно (`flightOpen`), дорога до укротителя и полёт (`flightGo`, `flightTake`), `cleanFlights` | 010 060 100 189 190 200 260 280 290 300 320 | 060 270 280 |
| `310-turn-in` | 4149–4221 | 8.2 | получения, turnIn | 000 010 020 030 060 080 190 260 290 300 320↓ 350↓ | 180 210 280 290 350 |
| `320-nav` | 4222–4238 | 1.3 | navOff, battleShow, showWorld; какой экран открыт — `data-screen` у `<html>` (screenIs), поверх боя карточка или итоги — `data-fight-over` (fightOver): стили смотрят на них вместо `body:has()` | 010 080 110 280 330↓ 340↓ 350↓ | 9 участкам |
| `330-hero-tab` | 4239–4515 | 32.4 | герой: дерево, TALENT_WINDOW, SLICE1_STATS, renderHero | 000 010 040 050 060 070 080 100 110 130 180 190 340↓ | 040 070 320 340 360 |
| `340-skill-book` | 4516–4660 | 13.6 | SLICE1_BOOK_TAB / SKILL_BOOK, клик по вкладке героя | 000 010 050 060 070 080 100 180 300 330 | 040 300 320 330 |
| `350-head-map-journal-more` | 4661–4871 | 23.7 | renderHead, renderMap, журнал, «Ещё», полный экран | 000 010 020 030 050 060 070 080 100 110 130 180 190 200 250 260 280 290 300 310 320 360↓ | 9 участкам |
| `360-gear-vendor` | 4872–5023 | 20.9 | окно снаряжения V56, торговец (MerchantFrame 1.12), еда и вода (`vendorFood`) | 010 020 060 070 080 110 130 190 300 330 350 | 020 220 270 350 370 |
| `362-town-services` | — | 1.7 | службы, которые есть не везде: ближайшее место, дорога, подпись в меню «Город» (`townHere`, `townNear`, `townOpen`) | 189 280 290 320 365↓ 366↓ | 365 366 |
| `365-auction` | — | 18 | аукцион: досчёт торгов и уведомления (`auctionSettle`, `auctionTell`), окно (`auctionOpen`, `auctionDraw`), `cleanAuction` | 010 020 060 080 184 189 190 260 290 310 360 | 060 250 270 |
| `366-mail` | — | 13 | почта: окно (`mailOpen`, `mailDraw`), отправка и получение (`mailSend`, `mailTake`), счётчик писем (`mailBadge`) | 010 020 060 100 190 250 300 310 360 362 | 250 270 |
| `370-quest-machine` | — | 2.6 | квестовая машина: проверка квестов (места, бои, цели), сбор, сопровождение из `QUEST_DATA`; бои строит движок (`script-05/245`) | 000 020 080 260 290 300 | — |
| `380-boot-start` | — | 1.0 | запуск: услуги таверны, журнал на всю колонку на ПК (вставка `<style>`, Очередь 2.5), бесплатные Мёртвые копи, места героев из сохранений | 220 250 260 270 | — |
| `385-soft-update` | — | 3.6 | мягкое обновление: проверка `version.json`, плашка «Обновить» с сохранением | 000 060 | — |
| `387-cloud-save` | — | 13 | облачное сохранение: свой секретный Gist по ключу игрока, сверка версий, окно «Какое сохранение оставить?» | 000 060 190 | — |
| `390-first-screen` | — | 0.1 | лобби подземелья, первый экран (выбор или создание героя), конец IIFE | 220 250 | — |

**Что видно по связям script-06:**

1. **Это сеть, а не слои.** Четыре «опорных» участка нужны почти всем: `000` (`B`, `KEY`, `AZ_BK`), `010` (`S`, `RACES`, записи героев), `060` (`save()`), `080` (`$`, `esc`, `encOf`, бейджи). 30 из 38 участков ссылаются вниз по файлу. Нарезка на файлы это не исправит (порядок тот же), но для модулей шага 4 общий вход `S`/`B`/`save`/`$`/`esc` придётся передавать явно.
2. **Не на своём месте** (оставить при нарезке, записать на будущее):
   - `350`, строка 4672: `ZONE_INTRO.wetlands_route = …` — дописывает данные зон из `280`.
   - `370-quest-machine` проверяет квесты машины в самом конце: ему нужны все участки. Бои и копии врагов с 2026-12-12 строит движок (`script-05/245-quest-fights.js`). (Бывший `370-late-passes-boot` разделён 2026-12-12 на `370`, `380`, `385`, `390`; `window.AzerotGear` — в конце `360`. Сборка байт в байт та же.)
   - `060`/`070`: `save()` и правила спека лежат между панелью героя и помощниками уровней.
   - `200` смешивает карту мира (`wm*`) и отрисовку полигона; открытие полигона лежит в `190` рядом с таверной.
   - `270-tavern-catalog` — интерфейс услуг внутри блока данных мира.
3. **`260-world-content`** (100 КБ) — почти чистые данные и миграции квестов; кандидат в `src/generated/` или данные в отдельном шаге.
4. **`140`**: после `SLICE1_SKILL_BAR_END` идут `cleanSkillBars` и `renderSkillBar`; они относятся к панели боя, поэтому оставлены в том же участке.

## 5. Тесты, которые режут исходник

Все тесты берут текст через `lib_engine_load.source('src/scripts/script-0N.txt')` (29 вызовов на script-06, 4 на script-05) или `loadEngine()` и затем ищут якоря в **склеенном** тексте. Поэтому нарезка, при которой загрузчик склеивает части в прежнем порядке, **не меняет ни одного теста**. Таблица нужна для шага 4: какие тесты переписать на прямое подключение модуля.

| Участок | Тесты (якоря) |
|---|---|
| 05: весь движок через `loadEngine()` | `test_ability_progression*`, `test_arms_proto`, `test_arms_metadata`, `test_arms_save_missing`, `test_caster_range`, `test_class_tools`, `test_class_rules`, `test_early_classic`, `test_neutral_training*`, `test_skill_book_when`, `test_talent_window`, `test_warrior_talents`, `test_deadmines_loot`, `test_free_dungeon`, `test_quest_receipts`, `test_quest_text_counts`, `sim_*`, `lib_class_probe`, `audit_release_abilities` |
| 06 `000`, `010` | `test_arms_hero` (`const KEY =`, `/* Все зоны игры.`), `test_player_zero_stars`, `test_stone_drop` (`cleanTav`, `migrateTav`), `test_xp_curve` (`legacyXpToV2`, `cleanHxp`) |
| 06 `020` | `test_inventory`, `test_world_drop`, `test_world_quest_inventory`, `test_vendor`, `test_quest_receipts` (`const gearItems=`, `inventoryCount`, `equipmentStats`, `hasMorbentsBane`) |
| 06 `030` | `test_bal05_06_curves` (`prepareQuestEnemies`) |
| 06 `040` | `test_spec_sound` (`specCastSound`, `specCastBar`) |
| 06 `050` | `test_arms_hero`, `test_arms_companion_policy` (`ARMS_HERO_BEGIN…END`), `test_arms_integrated_rules` (`armsHeroData`) |
| 06 `070` | `test_auto_spec15` (`specPickDone`) |
| 06 `100` | `test_ability_ui` (`skillsHtml`), `test_arms_integrated_rules` (`integratedSkillsHtml`, `passivesOf`…) |
| 06 `140` | `test_skill_bar` (`SLICE1_SKILL_BAR_*`) |
| 06 `160` | `test_battle_summary` (`SLICE1_SUMMARY_*`) |
| 06 `180` | `test_inventory`, `test_world_drop`, `test_world_quest_inventory`, `test_vendor`, `test_quest_receipts` , `test_deadmines_loot`, `test_free_dungeon` (`const dungeonRoomReceipts`) |
| 06 `190` | `test_tavern_cycle` (`tavReversePending`, `tavPullResolved`) |
| 06 `200` | `test_free_travel` (`wmOpen`) |
| 06 `210` | `test_stone_drop`, `test_world_drop` (`creditBattleCoins`, `…DropReceipts`) |
| 06 `220` | `test_deadmines_loot` (`dungeonGearDialog`, `runNext`) |
| 06 `260` | `test_player_new_stars` (`tutorialHire`) |
| 06 `280` | `test_free_travel` (`zoneSync`, `crossZone`), `test_world_travel_hint` (`worldTravelHint`, `polyBtn`) |
| 06 `300` | `test_coin_display` (`Q_MARK`, `moneyParts`), `test_free_dungeon` (`giveXp`) |
| 06 `310` | `test_quest_compact_receipt` (`lootBoxHtml`, `turnIn`), `test_world_drop`, `test_quest_receipts` (`questItemReceipt`), `test_free_dungeon` (`questRewardEncounter`) |
| 06 `320` | `test_quest_receipts` (`navOff`) |
| 06 `360` | `test_inventory_comparison`, `test_inventory_layout` (`azGearStatRows`, `renderGearPanel`, `azGearTypeCount`), `test_vendor` |
| 06, много участков | `test_spec15_transition` вырезает 35 функций из `010`, `020`, `050`, `060`, `070`, `080`, `180` |

Требование к нарезке: якоря вида `'  function X('` должны остаться **уникальными в склеенном тексте**. Сейчас так и есть, и при нарезке без правок текста так и останется.

## 6. Предложение для шага 2 (нарезка script-05) и шага 3 (script-06)

**Формат.** `src/scripts/script-05/NNN-<система>.js` вместо `script-05.txt` (не рядом с ним). Порядок склейки — сортировка имён. Склейка без разделителей: каждый участок кончается переводом строки, поэтому байты те же. Отступы внутри IIFE (2 пробела) сохраняются. Отдельный участок **не является** самостоятельным JS (IIFE открывается в `000` и закрывается в `250`), поэтому `node --check` гонять по склейке, а не по частям.

**Правила для читателя** (`split_script_sources.read_source` и `lib_engine_load.engineSource`, одна логика):
- есть папка `script-NN/` → склеить `*.js` по имени; одновременно `script-NN.txt` и папка — ошибка (два источника правды);
- имена только `^\d{3}-[a-z0-9-]+\.js$`, пустые файлы и посторонние файлы — ошибка;
- в папке нет манифестов (`*.edits.json`, `manifest.json`).

**Что поправить вместе с нарезкой:**

| Файл | Что |
|---|---|
| `scripts/split_script_sources.py` (`read_source`) | чтение папки (старый формат `.parts` убран 2026-12-27) |
| `scripts/lib_engine_load.cjs` | `engineSource('src/scripts/script-05.txt')` → склейка папки; сигнатуру не менять, тогда 33 вызова в тестах не трогаем |
| `scripts/check_source_edits.py` | читать через `read_source`; проверять правила имён; `node --check` по склейке |
| `scripts/test_split_source_mirror.cjs` | проверка папки и правил имён |
| докстроки `build_talent_window.py`, `build_spec_sound.py`, `build_level_sound.py` | ссылаются на `script-06.txt` (только текст) |
| `CLAUDE.md`, `DEVELOPMENT.md`, `docs/reading-source.md`, памятка в `docs/slice-1-work-map.md` | «правка = правка нужного участка в `src/scripts/script-NN/`» |

Workflows менять не нужно: фильтры путей `src/scripts/**` и `src/**` покрывают подпапки.

**Доказательство.** `build_combined_preview.py && build_fingerprint.py` до и после (на `096c463`: index `1dadbee8…`, arms-hero `4e0f739d…`, combined `f0c716e2…`) + отпечаток боёв `test_arms_proto` + все `test_*.cjs` + `check_source_edits.py`. Сборка байт в байт та же, но меняются сборщик и читатель, поэтому по правилу промпта нужен браузерный набор из `pages.yml` (один полный прогон в фоне).

## 7. Попутные находки (не исправлены, нужно решение)

1. Прототип `preview/arms-proto.html` не запускался; удалён 2026-12-27.
2. **Устаревшие цифры в промпте:** «script-06 1 МБ» → 633 КБ (§1).
3. `test_split_source_mirror`: старый формат `.parts` убран 2026-12-27, тест проверяет папки частей.

## 8. Вопросы владельцу

1. **Границы.** Принять 26 участков script-05 и 38 участков script-06 как в таблицах или укрупнить? Вариант укрупнения для script-06: ~15 файлов по экранам (сохранения, отряд, бой, итоги, подземелья, таверна и полигон, создание персонажа, мир и квесты, герой и таланты, книга, снаряжение и торговец, запуск).
2. **Расширение `.js` или `.txt`?** `.js` даёт подсветку в редакторе, но участок не является самостоятельным файлом JS. `.txt` честнее, но без подсветки. Рекомендую `.js`.
3. **Длинные строки данных** (script-05, 2299–2304; script-06, 3560) — вынести в `src/generated/` по меткам отдельным PR после нарезки? Байты сборки те же.
4. **Находка 1** — чинить ли `arms-proto.html` и в каком PR.

## 8а. Решения (2026-12-04)

Владелец: это технические вопросы, не геймдизайн, решать исполнителю. Решено:
1. Границы — как в таблицах (26 + 38). Мелкие файлы проще читать и править; укрупнить можно позже без изменения сборки.
2. Расширение `.js`.
3. Длинные строки данных — отдельным PR после нарезки, байты сборки те же.
4. `arms-proto.html` и `build_arms_proto.py` удалены 2026-12-27 (решение владельца).

## 8б. Шаг 2 сделан (2026-12-04)

`script-05.txt` заменён папкой `src/scripts/script-05/` (26 частей по таблице §3, имена как в таблице + `.js`). Склейка частей байт в байт равна прежнему файлу (SHA256 `be30c1c5…`), отпечатки сборки те же. Читатели: `split_script_sources.read_source` и `lib_engine_load.readSource` (одни правила; `test_split_source_mirror` сверяет их между собой и проверяет отказы). `check_source_edits.py` читает через `read_source` и ищет манифесты и в подпапках. `build_arms_proto.py` читает через `read_source` и встраивает ядро: находка 1 исправлена, прототип открывается без ошибок.

`scripts/script_sources.py` и сверка шаблона с `game-1/2.txt` удалены 2026-12-27 вместе с самой ноябрьской сборкой.

## 8в. Шаг 3 сделан (2026-12-04)

`script-06.txt` заменён папкой `src/scripts/script-06/` (38 частей по таблице §4, имена как в таблице + `.js`). Нарезка сделана после переноса спека из «Героя» в «Умения» (PR #63), поэтому строки сдвинулись: участки `340-skill-book` и далее начинаются на 1–5 строк позже, чем в таблице (таблица — по `4092eca`). Границы найдены по тексту строк старого файла, все правки PR #63 лежат внутри участков `040`, `330`, `340`. Склейка частей байт в байт равна файлу до нарезки (SHA256 `791eeb20…`), отпечатки сборки те же. Тесты не менялись: они берут склеенный текст через загрузчики.

## 8г. Шаг 4, модуль 1: `src/core/talents.js` (2026-12-04)

Из `240-spec-talents` вынесены чистые правила талантов: `TALENT_CFG`, `talentPoints`, `talentTierLevel`, `talentValidate`, `makeTalentRules`. Модуль — фабрика `(function talentsCore(SKILLS, LEVEL_MAX, XPC) {...})`, встраивается по метке `__AZEROT_CORE_TALENTS__` (`core_sources.py` и `lib_engine_load.cjs`, одинаковые байты — `test_core_inlining`). В движке остались деревья Неистовства/Защиты с их `apply` и боевые крючки (`specTalentSetup`, `talentDmgMul`, `talentCritTaken` и др.): они вызывают `addEffect`/урон и уйдут вместе с модулем боя. Прототип Оружия (`210`) и `armsIntegrated` (`250`) пользуются тем же `talentValidate`/`talentTierLevel` из модуля.

Доказательство: дамп `specTalents` и `armsIntegrated` (раскладки, проверки, слоты, ошибки, уровни 1–60) до и после — байт в байт; отпечаток боёв `test_arms_proto` не изменился; новый `scripts/test_core_talents.cjs` подключает модуль напрямую (правила Classic на синтетическом дереве + 120 сверок с движком). Отпечатки HTML меняются (код обёрнут в модуль), игра та же.

## 9. Что запускалось (2026-12-04, `096c463`)

- `python3 scripts/check_source_edits.py` — «Checked 13 JavaScript and 4 JSON script sources and 3 generated data files; no edit manifests.»
- `python3 scripts/build_combined_preview.py && python3 scripts/build_fingerprint.py` — `1dadbee8…` / `4e0f739d…` / `f0c716e2…`, совпадают с записанными для `a990238`.
- Все `scripts/test_*.cjs` — 54 из 54 зелёные.
- `python3 scripts/build_arms_proto.py` на `096c463` и `36dd2e2` + открытие в Chromium (Playwright) — находка 1.
- Браузерные тесты не запускались: код не менялся.
- Classic starting outfits: `scripts/build_start_outfits.py` → `src/generated/start-outfits.json` (`START_OUTFITS`, `script-06/060` `starterKitItems`, `withStarterKit`); wands: `hasWand`, `wandShot` (`script-05/120`), `heroAuto` (`130`); test `scripts/test_wand_classic.cjs`.
