# AI handoff

Contents of the start documents with line ranges: `python3 scripts/doc_toc.py`. Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас» item 1). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-19)

- main = `af7b67c` (#163 enemy seconds, #164 plan). Nothing new merged.
- Branch `claude/confident-bell-j49xxh`: review only, **no code**: [enemy-skills-2026-12-19.md](enemy-skills-2026-12-19.md) — every enemy of Elwynn and Westfall fights, ours vs Classic with sources (MaNGOS Zero `325948a` `creature_spells` + `creature_ai_scripts`, server `b7fface`, client 1.15.9 spell tables), what changes in the engine, mechanics needed, 14 owner questions.
- Key findings: MaNGOS Zero has no `spell1–4`; mob spells are `SpellListId` → `creature_spells` (delays in seconds, checked every 1.2 s) plus EventAI (every 0.5 s); Spell.dbc cooldowns do not apply to wild mobs; mob mana regen in combat is 17 per 2 s after 5 s; flee without help nearby = 7 s panic. 9 of 19 Elwynn enemies and 4 of 16 Westfall enemies have no skills in Classic. Enemy `spd` (88–125) is invented and changes how often an enemy turn comes (question В2). Hogger's and Old Murk-Eye's enrage are not in Classic.

## Next

1. Wait for the owner's answers В1–В14 in the review; then code from fresh main (PR 1: generator data, enemy clock, single swings, casts with a cast bar over the enemy, mob mana, Elwynn; PR 2: Westfall), with before/after acceptance, tests, videos x1/x4 and screenshots (412×915) before any merge.
2. Druid, rogue (Э7); Э8, Э9 after.

## Open owner questions

1. Enemy skills review В1–В14 ([enemy-skills-2026-12-19.md](enemy-skills-2026-12-19.md), section 8).
2. Still open: PLAN Х24, Х25.
