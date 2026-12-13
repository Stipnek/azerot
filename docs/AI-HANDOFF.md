# AI handoff

Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас», «Очередь», rules 1–14). Requirements: [OPEN-WORK.md](OPEN-WORK.md). Design: [stat-01-design-2026-12-12.md](stat-01-design-2026-12-12.md), section 23 (turn budget, review table). Evidence: [evidence/stat-01-turn-budget-2026-12-13.md](evidence/stat-01-turn-budget-2026-12-13.md). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-13, 6 s turn budget: review done, cards А–Г done)

- main = `e25a5e8` (#136, Э1). Chain of drafts: #139 (`claude/stat-01-turn-budget-1797188396`) → #138 Э3 (`claude/stat-01-enemies-1797177483`) → #137 Э2 (`claude/great-mccarthy-k78dpy`) → main. Nothing is live. Merge only on the owner's explicit «yes» to that exact action.
- #137 head `62e6ed4` has red checks: `build`, `source-and-modules`, «New player path for every class (release gate)», `party-quest-ui (test_quest_pull_browser.py)`, `test (card-summary-spec)`. Not looked into; red stops the merge (PLAN rule). Check whether the same checks are green on #138/#139 heads before deciding where to fix.
- Card Г and Х18 (а), (в): channels (Hurricane, Arcane Missiles, Mind Flay, Starshards) tick over their Classic time — `channel`, `chanRun`, `chanGap`, `chanHits`, `chanFree`, `chanState` in `script-05/130-auto-use.js`; `chanGap` from `170-step.js` gives off-turn ticks before each other unit's turn (6 s split evenly over the N other turns and the hero's next turn start). Hits during a channel cut it (pushbackDelay steps), stun stops it, a dead target frees the hero's time (clock or debt). Off-turn tick events carry `chan: skill`; the battle summary books them under the channel's name.
- Cast bar under the hero: the spec-switch bar (`.az-spec-bar`, rules moved from the JS-injected style of `040-spec-switch.js` to `src/styles.css`), `castBarSet`/`castBarSync`/`castFill` in `script-06/130-battle-view.js`, `castFill` called from the turn telegraph in `170-battle-playback.js`. Yellow fills during the cast telegraph; green drains with name and seconds, visible in other units' turns. Owner: «выглядит как надо, ничего лишнего».

## Checks run (last commit)

- Node `scripts/test_*.cjs`: 83 of 83 (turn budget now 12 groups). `build_classic_data.py --check`, `check_source_edits.py`, `test_no_version_names.cjs` ok. Fingerprint wins 100/4/100, average actions 25.3 (baseline regenerated).
- Browser (after `build_combined_preview.py`): new `test_cast_bar_browser.py` (phone and desktop), spec_switch, talent_activate, battle_summary pass. Screenshots: `test-results/cast-bar/`.

## Next

1. Red checks on #137 (above), then the owner decides on merging the chain.
2. PLAN Х18 (б), (г); Х17, Х14. Yellow bar shows only the first cast of a multi-cast turn (playback shows one skill per turn).
