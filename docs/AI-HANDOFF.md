# AI handoff

Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас» item 1, Э4б). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-14, after #141)

- main = `4d61a3f`: PR #141 (Э4) merged on the owner's «да». Warrior rage abilities deal Classic rank damage and cost Classic rage; data `src/generated/classic-resource-ranks.json`, engine `resourceRank` (`script-05/060`), `rankHit` (`120`). Evidence: [evidence/stat-01-warrior-ranks-2026-12-14.md](evidence/stat-01-warrior-ranks-2026-12-14.md).
- Also in #141: `scripts/test_hero_card_browser.py` was flaky on main too (an open card holds the fight, so the enemy-card retries never let an effect land); the retry now closes the card and lets a turn play (8/8 local runs green).
- Branch `claude/dreamy-hopper-os1xvy` on top of `4d61a3f`: docs only — [warrior-classic-spec.md](warrior-classic-spec.md) and the talent snapshot `scripts/data/classic-warrior-talents.json`. No PR yet.

## Next: Э4б — the warrior's effects as in Classic

The owner (2026-12-14): «вар уже должен быть на рельсах Classic» — Э4 moved only damage and rage; buffs, debuffs and durations are still the old ones. Everything needed is in [warrior-classic-spec.md](warrior-classic-spec.md): every mismatch with file:line, the Classic number and spell id, the sources inside the repository (no network needed), the MaNGOS creature-damage formula for Demoralizing Shout, weapon normalization per ability, and **five questions for the owner** (§6) to ask before coding. Owner decision already taken: Battle Shout fires at the start of the fight without rage.

Not available offline: shield block value (`item_template.block`) — Shield Block and Shield Slam wait for a session with network (spec §5).

## Prompt for the next session (works without external databases)

```
Прочитай CLAUDE.md, docs/PLAN.md, docs/AI-HANDOFF.md и docs/warrior-classic-spec.md.
Задача — Э4б: эффекты и длительности воина по Classic 1.12 (spec §3–4). Внешние базы не нужны и недоступны:
все числа — в scripts/data/classic-resource-tooltips.json, scripts/data/classic-warrior-talents.json,
scripts/data/classic-trainer-teach.json, src/generated/classic-resource-ranks.json. Ничего не выдумывай (правило 14):
каждое число — с номером заклинания из снимка.
0. Задай владельцу 5 вопросов из spec §6 одним сообщением и дождись ответов.
1. Работай поверх ветки claude/dreamy-hopper-os1xvy (на ней спецификация и снимок талантов; в main их ещё нет), PR из неё. Генератор (scripts/build_classic_data.py, без --refresh): цепочка battleshout и
   длительности рангов из снимка подсказок; починка SEASON (оставлять текст Classic после « / »). Перегенерируй.
2. Движок script-05 (220-warrior-classic.js, 120-battle-core.js): Боевой крик → сила атаки (в начале боя, без ярости),
   Деморализующий → сила атаки врага по формуле MaNGOS из spec, Смертельный удар −50%, Кровожадность 5 зарядов по N,
   Жажда смерти −20% брони, Возмездие ответным ударом, Глухая оборона −75%, Кровавая ярость 20% базового здоровья,
   длительности по ответу владельца, нормализация только у Смертельного удара/Превосходства/Вихря.
   Блок щитом и Мощный удар щитом не трогать (нет значения блока, spec §5).
3. Тесты: расширь scripts/test_warrior_ranks.cjs; все scripts/test_*.cjs; браузерные test_hero_card_browser.py,
   test_level_notify_browser.py, test_new_player_path_browser.py (pip install playwright==1.63.0).
   Если сменится отпечаток test_arms_proto.cjs — обнови фикстуру с записью, почему.
4. Приёмка: node scripts/sim_player_path.cjs 20 --only accept — таблица до/после для воина в docs/evidence/.
5. PR до ~1500 строк (больше — раздели), жди зелёных проверок, вливать только по прямому «да» владельца.
В конце обнови PLAN.md (Э4б, хвосты Х17/Х19 для воина) и замени AI-HANDOFF.md.
```

## Open from earlier sessions

- Acceptance «worst spec ≥70% vs two enemies of its level» — repeat for the warrior after LOOT-04/05, LOOT-02 (auction with crafted items) and Э9 (owner 2026-12-14).
- Э7 (five old classes, pets К2), К3/К4/К7, Б3 remainder — as in PLAN «Сейчас» and «Висящие хвосты».
- Dead warrior code (`150-hero-ai.js` `warrior_prot`/`warrior_armsproto`, `armsProtoAct` in `220`) — separate cleanup PR (spec §7).
