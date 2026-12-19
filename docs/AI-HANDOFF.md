# AI handoff

Contents of the start documents with line ranges: `python3 scripts/doc_toc.py`. Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас» item 1). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-19)

- main = `421f68f`: #163 merged and published (owner: «открывай PR вливай»; 34 checks green, «Publish Azerot» succeeded). Enemy and pet turns in seconds: one display `turnPlay` (`script-06/170`) for hero, enemy and pet; a turn lasts the fighter's 6 s × `secRate`; the turn damage of an enemy (`perTurn`) and a pet's white hits are split into round(6 / attack time) equal hits one Classic attack time apart (`swingMark`, `script-05/130`); one pause `actionGap` between actions and turns; white hits named as in Classic (`AUTO_NAME`, `010`: «Атака», «Автоматическая стрельба», «Выстрел»). Engine unchanged (proof: [evidence/battle-enemy-seconds-2026-12-19.md](evidence/battle-enemy-seconds-2026-12-19.md)).
- Owner decisions: no x16; no cast bars for pets («никогда такого не было»).

## Next

1. Enemy skills from Classic data (Slice 1 step 5; another chat): mob spells, cast times, cooldowns, health thresholds from MaNGOS Zero `creature_ai_scripts`; per-zone PRs, Elwynn and Westfall first. An enemy skill event with `end` already plays as a cast on its own seconds in `foeTurnParts` (`170`); a cast bar over an enemy still needs `castFill` (`script-06/130`) to accept non-hero units. Tail Х29 (a mind-controlled enemy hits 25% less often in the engine, the display splits by its normal attack time).
2. Druid, rogue (Э7); Э8, Э9 after.

## Open owner questions

1. Still open: PLAN Х24, Х25.
