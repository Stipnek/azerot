# Паладин по Classic 1.12 — план (2026-12-05)

Решения владельца 2026-12-05 (work map, шаг 5): паладин целиком — тренер 1.12, все ауры (одна активная; игрок выбирает ауру своему герою — новое поле сохранения разрешено; ИИ по роли и без повтора ауры другого паладина), благословения по роли, Экзорцизм и Изгнание нежити по типу врага (типы существ и школы магии сделаны: `script-05/205-creature-schools.js`), три дерева талантов. Без временных заглушек: выпуск, когда работает всё. Воскрешение в бою — только у легендарных героев (Искупление не переносится). Образец — жрец (`225-priest-classic.js`, `PRIEST_SPEC`/`PRIEST_*` в `240-spec-talents.js`, `src/talents/priest.json`).

Источник таблиц: warcraft.wiki.gg «Paladin abilities (Classic)», раздел Classic (MediaWiki API, получено 2026-12-05). «Ветка в вики» — к какой ветке вики относит умение тренера; у нас умения тренера одинаковы у всех спеков, как у жреца.

## Что есть сейчас (до переделки)

`ABILITY_UNLOCKS` паладина — своё расписание: Шок Света и Освящение с 1 (в Classic — таланты), Святой щит 23, Божественное одобрение 30, Печать повиновения 25 (таланты), Молот гнева 30 (Classic 44), Молот правосудия 20–30 (Classic 8). ИИ — `paladin_holy/prot/ret` в `150-hero-ai.js`; учебный режим до 10 — `neutralTrainingAct` (`crusader`, `judgement`, `holylight`, `hoj`). `CLASS_TOOLS`: Защита — Праведное неистовство и Аура воздаяния с 15, Свет — Печать праведности с 1. Подлечивание не-лекарем — `OFF_HEAL` (Свет небес).

## Предлагаемая адаптация умений тренера (до 30)

| Ур. | Умение | В автобое |
|---|---|---|
| 1 | Свет небес; Печать праведности; Аура благочестия | лечение; печать — удары добавляют урон Светом; аура — броня отряду весь бой |
| 4 | Правосудие; Благословение могущества | Правосудие поглощает печать; благословение — атака союзнику весь бой (без хода, как Стойкость) |
| 6 | Божественная защита; Печать воина Света | невосприимчивость 1–2 хода раз за бой; печать — атака паладина, Правосудие делает врага уязвимым к Свету |
| 8 | Молот правосудия; Очищение | оглушение (не босса); Очищение — когда у врагов будут яды/болезни (шаг 5) |
| 10 | Возложение рук; Благословение защиты | полное лечение раз за бой; физическая неуязвимость союзнику на ход |
| 14 | Благословение мудрости | мана лекарям/кастерам |
| 16 | Праведное неистовство; Аура воздаяния | угроза ×1,6; урон Светом ударившему |
| 18 | Благословение свободы | снять сеть/корни/замедление с союзника |
| 20 | Экзорцизм; Вспышка Света | Экзорцизм — только нежить и демоны; быстрое лечение |
| 22 | Аура сосредоточенности; Печать справедливости | меньше сбитых кастов; печать — шанс оглушить (адаптация) |
| 24 | Изгнание нежити | страх на нежить (не босса) |
| 26 | Благословение спасения | −30% угрозы союзнику |
| 28 | Аура защиты от тёмной магии | сопротивление Тьме отряду (школы готовы) |
| 30 | Печать Света; Божественное вмешательство | удары лечат; вмешательство — не переносится (вне боя/рейд) |

Не переносятся: Искупление (воскрешение — только легендарки), Чувство нежити, призыв коней, Божественное вмешательство. Выше 30 (вернутся с потолком 60): ауры огня/льда (32/36), Божественный щит 34, Мудрость Света 38, Молот гнева 44, Гнев небес 50 и т. д.

## Открытые вопросы до кода

- ~~Раскладка деревьев~~ — найдена, см. раздел «Раскладка деревьев» ниже.
- Эффекты талантов рядов 6–7 (Святой щит, Шок Света, Покаяние) доступны только с 40 — делать сразу (тестовый потолок 60) или пометить, как Облик Тьмы жреца.

## Таблицы Classic 1.12 (вики)

| Ур. | Умение (en) | Ветка в вики | Источник |
|---|---|---|---|
| 1 | Devotion Aura | Protection | Trainer |
| 1 | Holy Light | Holy | Default |
| 1 | Seal of Righteousness | Holy | Default |
| 4 | Blessing of Might | Retribution | Trainer |
| 4 | Judgment | Retribution | Trainer |
| 6 | Divine Protection | Protection | Trainer |
| 6 | Seal of the Crusader | Retribution | Trainer |
| 8 | Hammer of Justice | Protection | Trainer |
| 8 | Parry | General | Trainer |
| 8 | Purify | Holy | Trainer |
| 10 | Blessing of Protection | Protection | Trainer |
| 10 | Lay on Hands | Holy | Trainer |
| 12 | Redemption | Holy | The Tome of Divinity |
| 14 | Blessing of Wisdom | Holy | Trainer |
| 16 | Retribution Aura | Retribution | Trainer |
| 16 | Righteous Fury | Protection | Trainer |
| 18 | Blessing of Freedom | Protection | Trainer |
| 20 | Exorcism | Holy | Trainer |
| 20 | Flash of Light | Holy | Trainer |
| 20 | Sense Undead | Holy | The Tome of Valor |
| 22 | Concentration Aura | Protection | Trainer |
| 22 | Seal of Justice | Protection | Trainer |
| 24 | Turn Undead | Holy | Trainer |
| 26 | Blessing of Salvation | Protection | Trainer |
| 28 | Shadow Resistance Aura | Protection | Trainer |
| 30 | Divine Intervention | Protection | Trainer |
| 30 | Seal of Light | Holy | Trainer |
| 32 | Frost Resistance Aura | Protection | Trainer |
| 34 | Divine Shield | Protection | Trainer |
| 36 | Fire Resistance Aura | Protection | Trainer |
| 38 | Seal of Wisdom | Holy | Trainer |
| 40 | Blessing of Light | Holy | Trainer |
| 40 | Plate armor | General | Trainer |
| 40 | Summon Warhorse | Holy | The Tome of Nobility (2) |
| 42 | Cleanse | Holy | Trainer |
| 44 | Hammer of Wrath | Holy | Trainer |
| 46 | Blessing of Sacrifice | Protection | Trainer |
| 50 | Holy Wrath | Holy | Trainer |
| 52 | Greater Blessing of Might | Retribution | Trainer |
| 54 | Greater Blessing of Wisdom | Holy | Trainer |
| 60 | Greater Blessing of Kings | Protection | Trainer |
| 60 | Greater Blessing of Light | Holy | Trainer |
| 60 | Greater Blessing of Salvation | Protection | Trainer |
| 60 | Greater Blessing of Sanctuary | Protection | Trainer |
| 60 | Summon Charger | Holy | Judgment and Redemption |

| Ветка | Ряд | Талант (en) | Рангов | Требует |
|---|---|---|---|---|
| Holy | 1 | Divine Strength | 5 |  |
| Holy | 1 | Divine Intellect | 5 |  |
| Holy | 2 | Spiritual Focus | 5 |  |
| Holy | 2 | Improved Seal of Righteousness | 5 |  |
| Holy | 3 | Healing Light | 3 |  |
| Holy | 3 | Consecration | 1 |  |
| Holy | 3 | Improved Lay on Hands | 2 |  |
| Holy | 3 | Unyielding Faith | 2 |  |
| Holy | 4 | Illumination | 5 |  |
| Holy | 4 | Improved Blessing of Wisdom | 2 |  |
| Holy | 5 | Divine Favor | 1 | Illumination |
| Holy | 5 | Lasting Judgement | 3 |  |
| Holy | 6 | Holy Power | 5 |  |
| Holy | 7 | Holy Shock | 1 | Divine Favor |
| Protection | 1 | Improved Devotion Aura | 5 |  |
| Protection | 1 | Redoubt | 5 |  |
| Protection | 2 | Precision | 3 |  |
| Protection | 2 | Guardian's Favor | 2 |  |
| Protection | 2 | Toughness | 5 |  |
| Protection | 3 | Blessing of Kings | 1 |  |
| Protection | 3 | Improved Righteous Fury | 3 |  |
| Protection | 3 | Shield Specialization | 3 | Redoubt |
| Protection | 3 | Anticipation | 5 |  |
| Protection | 4 | Improved Hammer of Justice | 3 |  |
| Protection | 4 | Improved Concentration Aura | 3 |  |
| Protection | 5 | Blessing of Sanctuary | 1 |  |
| Protection | 5 | Reckoning | 5 |  |
| Protection | 6 | One-Handed Weapon Specialization | 5 |  |
| Protection | 7 | Holy Shield | 1 | Blessing of Sanctuary |
| Retribution | 1 | Improved Blessing of Might | 5 |  |
| Retribution | 1 | Benediction | 5 |  |
| Retribution | 2 | Improved Judgement | 2 |  |
| Retribution | 2 | Improved Seal of the Crusader | 3 |  |
| Retribution | 2 | Deflection | 5 |  |
| Retribution | 3 | Vindication | 3 |  |
| Retribution | 3 | Conviction | 5 |  |
| Retribution | 3 | Seal of Command | 1 |  |
| Retribution | 3 | Pursuit of Justice | 2 |  |
| Retribution | 4 | Eye for an Eye | 2 |  |
| Retribution | 4 | Improved Retribution Aura | 2 |  |
| Retribution | 5 | Two-Handed Weapon Specialization | 3 |  |
| Retribution | 5 | Sanctity Aura | 1 |  |
| Retribution | 6 | Vengeance | 5 | Conviction |
| Retribution | 7 | Repentance | 1 |  |

## Раскладка деревьев (Wowhead classic talent calculator)

Источник: `nether.wowhead.com/classic/data/talents-classic?dataEnv=4&locale=0` (работает из облака, 2026-12-05): ряд, колонка, иконка, ранги (id заклинаний), требования; фоны — `wow.zamimg.com/images/wow/talents/backgrounds/classic/<id>.jpg`. Порядок совпадает с таблицей вики выше (ряд, затем колонка).


**holy (Свет), фон 382**: р1 к2 `ability_golemthunderclap` ×5; р1 к3 `spell_nature_sleep` ×5; р2 к2 `spell_arcane_blink` ×5; р2 к3 `ability_thunderbolt` ×5; р3 к1 `spell_holy_holybolt` ×3; р3 к2 `spell_holy_innerfire` ×1; р3 к3 `spell_holy_layonhands` ×2; р3 к4 `spell_holy_unyieldingfaith` ×2; р4 к2 `spell_holy_greaterheal` ×5; р4 к3 `spell_holy_sealofwisdom` ×2; р5 к2 `spell_holy_heal` ×1 ← 1461; р5 к3 `spell_holy_healingaura` ×3; р6 к3 `spell_holy_power` ×5; р7 к2 `spell_holy_searinglight` ×1 ← 1433

**prot (Защита), фон 383**: р1 к2 `spell_holy_devotionaura` ×5; р1 к3 `ability_defend` ×5; р2 к1 `ability_rogue_ambush` ×3; р2 к2 `spell_holy_sealofprotection` ×2; р2 к4 `spell_holy_devotion` ×5; р3 к1 `spell_magic_magearmor` ×1; р3 к2 `spell_holy_sealoffury` ×3; р3 к3 `inv_shield_06` ×3 ← 1421; р3 к4 `spell_magic_lesserinvisibilty` ×5; р4 к2 `spell_holy_sealofmight` ×3; р4 к3 `spell_holy_mindsooth` ×3; р5 к2 `spell_nature_lightningshield` ×1; р5 к3 `spell_holy_blessingofstrength` ×5; р6 к3 `inv_sword_20` ×5; р7 к2 `classic_spell_holy_blessingofprotection` ×1 ← 1431

**ret (Воздаяние), фон 381**: р1 к2 `spell_holy_fistofjustice` ×5; р1 к3 `spell_frost_windwalkon` ×5; р2 к1 `spell_holy_righteousfury` ×2; р2 к2 `spell_holy_holysmite` ×3; р2 к3 `ability_parry` ×5; р3 к1 `spell_holy_vindication` ×3; р3 к2 `spell_holy_retributionaura` ×5; р3 к3 `ability_warrior_innerrage` ×1; р3 к4 `spell_holy_persuitofjustice` ×2; р4 к1 `spell_holy_eyeforaneye` ×2; р4 к3 `spell_holy_auraoflight` ×2; р5 к1 `inv_hammer_04` ×3; р5 к3 `spell_holy_mindvision` ×1; р6 к2 `ability_racial_avatar` ×5 ← 1411; р7 к2 `spell_holy_prayerofhealing` ×1


## Сделано (2026-12-06, ветка `ccr-3e6aaf91-p1mh4s`)

Владелец: «Да делаем пала до 60 и потом вара и приста тоже». Код — `script-05/227-paladin-classic.js` (тренер `PALADIN_TRAINER`, настройки `PALADIN_CLASSIC`, `paladinTurn`), таланты — `240-spec-talents.js` (`PALADIN_HOLY/PROT/RET`), окно талантов — `src/talents/paladin.json`, книга — `140-skill-book.js`. Тест — `scripts/test_paladin_classic.cjs`.

### Известные отклонения правил классов (`scripts/fixtures/class-rules-known.json`)

| id | умения | почему не применяются в пробных боях |
|---|---|---|
| PAL1 | Очищение, Очищение от всех недугов | в зонах нет ядов, болезней и вредной магии на героях (придут в шаге 5); снятие проверено синтетическим ядом |
| PAL2 | Благословение свободы | в пробах нет сетей мурлоков и замедлений |
| PAL3 | Экзорцизм, Изгнание нежити, Гнев небес | нежить и демоны только в Темнолесье; проверено боем со скелетами |
| PAL4 | Благословение спасения, Благословение света | нужен второй/третий паладин в отряде (Спасение — не танку) |
| PAL5 | Божественная защита и щит, Возложение рук, Благословение защиты и жертвенности | экстренные: срабатывают ниже 20–30% ХП, в части проб так низко никто не падает |

### Отличия от Classic (адаптация к автобою)

- Ход ≈ 6 с: печать 5 ходов (30 с), Воздержанность 10 ходов, Возложение рук и Божественный щит раз за бой.
- Правосудие хода не тратит (в Classic вне общего восстановления); печать накладывается до боя.
- Правосудие справедливости в автобое не используется (бегства нет); Непоколебимая вера и Стремление к справедливости — недоступны (нет страха на героях и движения).

### Ауры (владелец 2026-12-06)

«Может сделать как у вара стойки просто? … Работает та аура которая подходит спеку больше всего. Мусорные уйдут.» Ауры убраны из набора тренера и книги умений; аура — состояние спека на весь бой (`PALADIN_AURA_PREF`, `paladinAuraList` для окна героя): Свет — сосредоточенности (22), до неё благочестия; Защита — благочестия; Воздаяние — воздаяния (16), с талантом «Аура святости» — святости. Ауры сопротивления (Тьма 28, лёд 32, огонь 36) удалены. Поле `aura` в записи отряда не используется.

Экзорцизм, Изгнание нежити, Гнев небес — проверено по warcraft.wiki.gg (Classic): «Causes … Holy damage to an Undead or Demon target»; Изгнание — «The targeted undead enemy …»; Гнев небес — «all Undead and Demon targets within 20 yds» (демоны с 1.9). Молот гнева — любая цель ниже 20%.

### Аура сопротивления (владелец 2026-12-06)

«Сделай ауру сопротивления как скилл активный типо бафа у пала хила … между 50–60 уровнем … пусть он юзает ее каждый раз как крик вара»; затем «Если их было 3 то делай 3 скилла. Просто они не стакаются» и «Раздай ее разным спекам!». Три умения, по одному на спек, в паузе 50–60: Свет — `shadowaura` (Тьма, 52), Воздаяние — `frostaura` (лёд, 55), Защита — `fireaura` (огонь, 58). Первый ход каждого боя, хода не тратит, как благословения: +45 к сопротивлению своей школе всему отряду (с 60 — +60). Одинаковая аура от двух паладинов не складывается, разные — складываются; пропадает со смертью паладина. Отличие от Classic: там у паладина одна аура за раз, у нас аура сопротивления идёт вместе с аурой спека. Сейчас за потолком 30.
