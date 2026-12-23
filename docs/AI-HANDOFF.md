# AI handoff

Contents of the start documents with line ranges: `python3 scripts/doc_toc.py`. Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас» item 1). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-23)

- main = `dc4af44` (#176 Deadmines loot, merged).
- Branch `claude/youthful-lamport-eouxtx`: **rogue on Classic 1.12, part 1 of 3** (trainer to 60, 51 talents, energy ticks, combo points on a target, poisons, the fight opens from stealth, one AI). Waits for the owner's «да» (merging publishes). Evidence: [evidence/stat-01-rogue-2026-12-23.md](evidence/stat-01-rogue-2026-12-23.md); prompt with the owner's decisions: [evidence/class-rogue-prompt-2026-12-23.md](evidence/class-rogue-prompt-2026-12-23.md).
- Code: `script-05/224-rogue-classic.js`; test `scripts/test_rogue_classic.cjs`. A main hero without `talents` in `createBattle` has no talents, a companion gets the line.
- `lib_reference_gear.cjs` now puts the better one-hander into the main hand (only the rogue at 10-11 changed).
- `lib_engine_load.cjs` resolves sources from the current folder: to measure another worktree, run node **from inside it**.
- Python browser tests in the cloud container: a venv in the scratchpad with `playwright==<the Node version>` finds the installed Chromium.

## Next

1. Rogue part 1: owner's «да» → green CI, squash merge, check the publish run.
2. **Rogue part 2**: stealth toggle in «Отряд» (slower travel, no ambushes, the «green ambush»: attack, pickpocket or leave), poison choice before the fight (Crippling, Mind-numbing and Wound already work in the engine: `h.coat`, `roguePoison`), Distract; chests — when they exist in loot.
3. **Rogue part 3**: the display of the rogue behind the enemy — frames to the owner first. The engine rule is `behindFoe` (224).
4. Then the druid (the last class on the old rules), then class features for all classes (PLAN «Сейчас» item 5), LOOT-05 and LOOT-04.

## Open owner questions

0. Rogue: the fight always opens from stealth, and the 5–10 min cooldowns are once a fight / once a dungeon run — made by the recommendation in the prompt, the owner has not answered yet.
1. Redridge and Westfall harder after the Classic skills (ESK2 a, д) — accept as Classic or look in balance (item 6).
2. Still open: PLAN Х24, Х25.
