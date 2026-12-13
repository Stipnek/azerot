# AI handoff

Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас», «Очередь», rules 1–14). Requirements: [OPEN-WORK.md](OPEN-WORK.md). Design: [stat-01-design-2026-12-12.md](stat-01-design-2026-12-12.md), section 23 (turn budget, review table). Evidence: [evidence/stat-01-turn-budget-2026-12-13.md](evidence/stat-01-turn-budget-2026-12-13.md). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-13, 6 s turn budget: review done, cards А–Б–В fixed, Г waits for the owner)

- main = `e25a5e8` (#136, Э1). PR #137 (draft) = Э2; PR #138 (draft) = Э3 on `claude/stat-01-enemies-1797177483`; they merge together on the owner's word.
- **Branch `claude/stat-01-turn-budget-1797188396`**, draft PR #139 into the Э3 branch. Review of the turn budget found 5 bugs, 4 owner cards (PLAN journal 2026-12-13). Fixed, one commit each with a test in `scripts/test_turn_budget.cjs` (11 groups): interface cooldowns from the fight (`skillCooldown`, `skillCdTxt`); waiting within the turn for a cooldown (`cdWait`, `waitFor`); paladin blessings without turn time at the start; bear tank stays in form with a healer, Mauls when Swipe is short; Х16 rage and energy cooldowns (`src/generated/classic-cooldowns.json`, `RESOURCE_SPELLS` in `build_classic_data.py`).
- Not fixed: PLAN Х18 (channel effect at the cast, healer wand tail and threat, `pushMul` left on the hero, solo bear after Healing Touch), Х17 (effect durations in game turns).

## Checks run (last commit)

- Node `scripts/test_*.cjs`: 83 of 83. `build_classic_data.py --check`, `build_game.py`, `check_source_edits.py`, `test_no_version_names.cjs` ok. Fingerprint wins 100/4/100, average actions 25.1. Class-rule probe: 112 violations, all known.
- Browser (after `python3 scripts/build_combined_preview.py`, one to three at a time; Python Playwright 1.63.0 had to be installed with pip): battle_summary, skill_bar, battle_numbers, hero_card, skill_bar_unusable, fight_charges, hero_skill_groups pass. The rest not rerun this session.

## Next

1. Card Г (owner: a channel shows its time «как каст в обратную сторону»): there is no cast bar in the battle view today — ask the owner where and how it looks before building; with it decide Х18 (а), channel damage over ticks.
2. Owner looks at the game (built file or merge — ask by card).
3. Х18 (б)–(г), Х17, Х14.
