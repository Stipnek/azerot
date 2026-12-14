# AI handoff

Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас» item 1, Э4б). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-14, after #141)

- main = `4d61a3f`: PR #141 (Э4) merged on the owner's «да». Warrior rage abilities deal Classic rank damage and cost Classic rage; data `src/generated/classic-resource-ranks.json`, engine `resourceRank` (`script-05/060`), `rankHit` (`120`). Evidence: [evidence/stat-01-warrior-ranks-2026-12-14.md](evidence/stat-01-warrior-ranks-2026-12-14.md).
- Also in #141: `scripts/test_hero_card_browser.py` was flaky on main too (an open card holds the fight, so the enemy-card retries never let an effect land); the retry now closes the card and lets a turn play (8/8 local runs green).
- Branch `claude/dreamy-hopper-os1xvy` on top of `4d61a3f`: data and docs for Э4б, no engine change (the `test_arms_proto.cjs` fight fingerprint is unchanged) — [warrior-classic-spec.md](warrior-classic-spec.md), generator fields `secs`/`ap`/`heals` in `classic-resource-ranks.json`, snapshots `classic-warrior-spell-misc.json`, `classic-shield-block.json`, `classic-warrior-talents.json`. No PR yet: Э4б's PR is opened from this branch.

## Next: Э4б — the warrior's effects as in Classic

The owner (2026-12-14): «вар уже должен быть на рельсах Classic» — Э4 moved only damage and rage; buffs, debuffs and durations are still the old ones. Everything needed is in [warrior-classic-spec.md](warrior-classic-spec.md): every mismatch with file:line, the Classic number and spell id, the sources inside the repository (no network needed), the MaNGOS creature-damage formula for Demoralizing Shout, weapon normalization per ability, diminishing returns of stuns, and the owner's answers (§6). All of §6 is decided (item 1, durations in seconds on the fight clock — owner «да» 2026-12-14). Buffs carried between fights and rebuffing are tail Х22, not Э4б.

Also recorded this session: tails Х20 (fleeing mobs, Hamstring/Piercing Howl) and Х21 (Disarm after К4) in PLAN; world PvP stays the idea IDEA-01 in OPEN-WORK (figures walk in from the map edge, tap to fight, Classic PvP rules).

## Prompt for the next session (works without external databases)

```
Прочитай CLAUDE.md, docs/PLAN.md, docs/AI-HANDOFF.md и docs/warrior-classic-spec.md.
Задача — Э4б: эффекты и длительности воина по Classic 1.12 в движке (spec §3–6). Данные уже готовы и перегенерированы
(src/generated/classic-resource-ranks.json: secs, ap, heals; scripts/data/classic-warrior-spell-misc.json,
classic-shield-block.json, classic-warrior-talents.json) — генератор и сеть не нужны. Ничего не выдумывай (правило 14).
Ответы владельца — spec §6, все решены (длительности — секундами по часам боя; сухожилия/вой — Х20; разоружение — Х21);
перенос баффов между боями — Х22, не в этой задаче.
1. Работай поверх ветки claude/dreamy-hopper-os1xvy (на ней спецификация и данные; в main их ещё нет), PR из неё.
2. Движок script-05 (220-warrior-classic.js, 120-battle-core.js, 130-auto-use.js):
   Боевой крик → сила атаки ранга (в начале боя, без ярости, у спутника тоже; не складывается — сильнейший),
   Деморализующий → −min(X, сила атаки существа)×6/14 урона за ход, Смертельный удар −50%, Кровожадность 5 ударов по N,
   Жажда смерти −20% брони, Возмездие ответным ударом, Глухая оборона −75%, Кровавая ярость 20% базового здоровья
   (+10 сразу, +10 за 10 с), Разоружение без снижения урона и без применения ИИ (Х21), сухожилия и вой без
   замедления атак (Х20), длительности из secs,
   нормализация только у Смертельного удара/Превосходства/Вихря (spec §4). Значение блока щита (spec §5) —
   поле block в данных вещей из scripts/data/classic-shield-block.json через их генераторы, Блок щитом и Мощный удар щитом.
   Если PR выходит больше ~1500 строк — раздели (например, щит отдельно).
3. Тесты: расширь scripts/test_warrior_ranks.cjs; все scripts/test_*.cjs; браузерные test_hero_card_browser.py,
   test_level_notify_browser.py, test_new_player_path_browser.py (pip install playwright==1.63.0).
   Если сменится отпечаток test_arms_proto.cjs — обнови фикстуру с записью, почему.
4. Приёмка: node scripts/sim_player_path.cjs 20 --only accept — таблица до/после для воина в docs/evidence/.
5. Жди зелёных проверок, вливать только по прямому «да» владельца.
В конце обнови PLAN.md (Э4б, хвосты Х17/Х19 для воина) и замени AI-HANDOFF.md.
```

## Open from earlier sessions

- Acceptance «worst spec ≥70% vs two enemies of its level» — repeat for the warrior after LOOT-04/05, LOOT-02 (auction with crafted items) and Э9 (owner 2026-12-14).
- Э7 (five old classes, pets К2), К3/К4/К7, Б3 remainder — as in PLAN «Сейчас» and «Висящие хвосты».
- Dead warrior code (`150-hero-ai.js` `warrior_prot`/`warrior_armsproto`, `armsProtoAct` in `220`) — separate cleanup PR (spec §7).
