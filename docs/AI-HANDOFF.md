# AI handoff

Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас», «Очередь», rules 1–14). Requirements: [OPEN-WORK.md](OPEN-WORK.md). Design of this work: [stat-01-design-2026-12-12.md](stat-01-design-2026-12-12.md), section 23 for the turn budget. Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-13, STAT-01: 6 s turn budget ready on its branch)

- main = `e25a5e8` (#136, Э1). PR #137 (draft) = Э2; PR #138 (draft) = Э3 on branch `claude/stat-01-enemies-1797177483`; they merge together on the owner's word.
- **Branch `claude/stat-01-turn-budget-1797188396`** (from Э3 `4eaf1ac`) = 6 s turn budget for all classes; draft PR into the Э3 branch. Owner decisions (7 cards) are in the PLAN journal and the table of design section 23.
- Engine: hero turn clock in `script-05/130-auto-use.js` (`spendTime`, `spendGcd`, `heroClockStart`/`heroClockEnd`, `heroTurnLoop`, `casterTurn`, `wandTail`, `swingSeconds`, `cdTurns`/`cdTick`/`cdCut`, `dotTarget`); `170-step.js` starts and ends the clock; Classic energy and rage in `120-battle-core.js` (`ENERGY_CFG`, `RAGE_CFG`, `gainRage`); spell pushback is the Classic delay (`pushbackDelay`, `pushMul`), `CAST_INSTANT`/`castPushed`/`castNow` are gone; `HEALAUTO` is gone (UI text from `autoAttackText`); all heroes speed 100 (`HERO_SPEED`).
- Data: `scripts/build_classic_data.py` now keeps `cd` (seconds) and `channel` per rank; `src/generated/classic-spells.json` regenerated (`--check` passes).
- Class-rule probe: 10 known entries gone, 10 new as `STAT01-TURN` with reasons in [evidence/stat-01-turn-budget-2026-12-13.md](evidence/stat-01-turn-budget-2026-12-13.md). Fingerprint baseline regenerated (300 of 300 changed, wins 204 → 204). A priest healer holds its damage filler on a live tank's target while its threat is at least half the tank's.

## Checks run (on the last commit)

- Node `scripts/test_*.cjs`: 83 of 83 pass (new: `test_turn_budget.cjs`). `build_game.py`, `test_world_content_snapshot.py` (matches), `check_source_edits.py`, `test_no_version_names.cjs`, `build_classic_data.py --check` ok.
- Browser (after `python3 scripts/build_combined_preview.py`): 34 of 35 `scripts/test_*browser*.py` pass; `test_quest_pull_browser.py` red already on Э3. Run them one by one or few at a time: six in parallel time out quest tests.
- Python Playwright 1.63.0 matches the preinstalled Chromium locally (CI pins 1.56.0).

## Next

1. Owner looks at the game (asked by card: built file or merge).
2. Х16: when `nether.wowhead.com` opens, refresh the tooltip snapshot with rage/energy skills (Classic cooldowns for warrior, rogue, feral druid).
3. Х17 (effect durations still in game turns), Х14.

## Data

MaNGOS Zero DB pinned at commit 325948a (raw SQL is downloaded by the generators and checked by SHA256). MaNGOS Zero server sources used for the turn budget rules: `PlayerRegen.cpp` (RewardRage, energy), `Spell.h` (pushback), `SpellCooldown.cpp` (GCD), server commit `b7fface`.
