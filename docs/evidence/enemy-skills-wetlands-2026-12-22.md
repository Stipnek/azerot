# Умения врагов из данных Classic: путь в Болотину (2026-12-22)

Задача владельца 2026-12-20 («Переводи все зоны на классик»), PR на зону. Эталон — VMaNGOS (база brotalnia/database fc4af48 + миграции vmangos/core 6ac8a74), как у Западного края (#166), Красногорья (#168), Сумеречного леса (#170). Ветка `claude/zealous-johnson-2tccrg` от main `f7a185f`.

## Враги

29 врагов зоны `wetlands_route` (`ZONES` в `scripts/build_creature_spells.py`) и Прислужник-демон Бездны (8996, ruRU по Wowhead Classic) — его Бальгарас Нечистый призывает вне боя (EventAI таймер вне боя, 12746): в бою с начала, как суккуб Морганта (решение владельца 2026-12-20).

## Новое в генераторе и движке (`165-enemy-skills.js`, `120`, `130`)

| Classic (VMaNGOS) | Где | В игре |
|---|---|---|
| ScriptCommand 14 REMOVE_AURA | Моховой гнолл, Моховая дворняга: на 15% снимают Моховую шкуру и бегут | событие `removeAura` снимает свою ауру |
| ScriptCommand 19 SET_EQUIPMENT | Диверсант Чёрного Железа | только вид — пропуск |
| ScriptCommand 50 CALL_FOR_HELP | Пятнистый визгун на 30% | все враги боя и так дерутся — пропуск («Адаптации Classic») |
| Аура 69 SCHOOL_ABSORB (физический) | Моховая шкура 3288: 20 урона, 10 с | `shield` школы `phys` |
| Аура 28 REFLECT_SPELLS | Оберег от сглаза 3389 (Капитан Халиндор): 100%, 6 с | заклинание героя возвращается в него (`spellreflect`, damage 120) |
| Эффект 3 DUMMY со скриптом | Проклятие ока 3360: скрипт кастует 10651/10653 по полу цели (SpellEffects.cpp) | `DUMMY_CASTS`: 10651 — физический урон −8 (bp −9 + 1), каст +20% (аура 65, bp −21 + 1), 2 мин, проклятие |
| Аура 65 MOD_CASTING_SPEED | 10651 | `castslow`: `castSeconds` × (1 + 0,2), канал не меняется |
| Эффект 1 INSTAKILL (на себя) | Подрыв 3204 (5 с каста, огонь по области) | урон по героям вплотную, затем заклинатель погибает; dummy 3204 без скрипта — пропуск (`DUMMY_NONE`) |
| Эффект 68 INTERRUPT_CAST | Удар щитом 1672 (Центурион Драконьей пасти) | срывает канал героя и запирает его школу на 6 с — откат всех умений этой школы (`SKILL_SCHOOL`); каст героя приходит в его ход, поэтому прерывается только канал («Адаптации Classic») |

Снимок заклинаний пересобран из MariaDB VMaNGOS (`--db --spell-csv`, CSV wago 1.15.9.71313): добавлены 10651 и 10653. Старые `ai/spd/skills` убраны у 6 основ, все производные которых теперь Classic (bluegillRaider, pygmyVenomSpider, riverpawMiner, shadowServant, skeletalWarder, skeletalWarrior; тест-сторож ESK2).

## Иконки врагов вместо эмодзи (владелец 2026-12-22: «эмодзи надо убрать в срочном порядке»)

- Каждое заклинание существ из снимка (138) получило иконку Wowhead Classic: `scripts/data/creature-spell-icons.json` (тултип `nether.wowhead.com/classic/tooltip/spell/<id>`, поле icon; `build_creature_spells.py --icons` дописывает новые), генератор кладёт `icon` в `src/generated/classic-creature-spells.json`. 21 новая картинка вшита `icon_assets.py --fetch` (всего 465). У двух заклинаний на Wowhead заглушка `classic_temp` (5200 «Союзники ван Клифа», 11792 «Открытие клетки» — второе не используется): там прежний значок.
- Показ (script-06): реестр `cspell:<id>` (100), `creatureSpellKey`/`foeActIcon` — эффекты над фигурой и в карточке (`cardEffIcon`, 230), плашка хода врага (170), полоса умений врага (140), итог боя (160).
- Действия врагов без заклинания Classic — иконки WoW тех же действий (`FOE_ACT_ICON`, 100): атака `inv_sword_04`, бегство и сближение `ability_rogue_sprint`, отход `ability_rogue_feint`, оглушён `spell_frost_stun`, обездвижен `spell_nature_stranglevines`, молния `spell_nature_lightning`, под контролем `spell_shadow_shadowworddominate`.

## Проверки

- `node scripts/test_enemy_skills_classic.cjs` — 55 (6 новых: Моховая шкура, Подрыв, Проклятие ока, Оберег, Удар щитом, призыв Бальгараса).
- Все `scripts/test_*.cjs` зелёные, эталон arms-proto не менялся.
- `sim_player_path.cjs 20 --only accept` до и после — вывод идентичен (путь до 20 не доходит до Болотины).
- `build_creature_spells.py --check`, `build_quest_data.py --check`, `check_source_edits.py`, `test_world_content_snapshot.py` — OK.
- Браузерные: 39, по 4 параллельно (1783 с); `test_skill_bar_unusable` упал один раз в параллели (прозрачность кнопки во время анимации), отдельно 3 из 3 зелёные.
- Скриншоты 412×915 (`review-enemy-skills/wetlands/`, не в репозитории): Прислужник Бездны в бою Бальгараса с начала, Проклятие ока на Бранне, Оберег от сглаза Халиндора. Моховая шкура и Подрыв на скриншот не попали — отряд убивает раньше; проверены node-тестами.
