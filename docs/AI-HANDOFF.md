# AI handoff

Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас» items 0–1, rules 1–14). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-14, Э4)

- main = `cea132f` (#140 merged).
- Branch `claude/dreamy-hopper-os1xvy` = the Э4 branch `claude/stat-01-warrior-ranks-1797210506` (simulator `sim_player_path.cjs`, `lib_reference_gear.cjs` fix) + Э4 itself. PR opened for the owner; merge only on the owner's explicit «да».
- Э4 done in code: warrior rage abilities on Classic trainer ranks. Data: `scripts/build_classic_data.py` reads MaNGOS `npc_trainer` (pinned, SHA256), teaching spell → rank from `scripts/data/classic-trainer-teach.json` (Classic Era SpellEffect on wago.tools; the generator reads a curl-downloaded CSV via `--teach-csv`, wago refuses Python's downloader), numbers from Wowhead Classic tooltips (`nether.wowhead.com` is now reachable; snapshot `classic-resource-tooltips.json`) → `src/generated/classic-resource-ranks.json`. Engine: `resourceRank` (`script-05/060`), `rankHit` (`120`), callers in `220` use multiplier 1. Details and the before/after table: [evidence/stat-01-warrior-ranks-2026-12-14.md](evidence/stat-01-warrior-ranks-2026-12-14.md).
- Tests: all 84 node tests green; `test_level_notify_browser.py` (with a warrior 7→8 «Удар героя — ранг 2» case) green; `sim_player_path.cjs 5 --only path` 0 errors, 0 hangs. Python Playwright locally: `pip install playwright==1.63.0` matches the preinstalled Chromium.

## Open: Э4 acceptance failed

- Owner 2026-12-14 («да, придётся»): Э4 accepted on Classic numbers; repeat the warrior acceptance after LOOT-04/05, the auction with crafted Classic items (LOOT-02: listed «as if by a player», bought for gold; gold easier to farm than Classic — the goal is the gacha, levelling to 60, a raid later) and Э9 consumables. Main gap is the weapon: the best quest reward from 8 to 16 is staff 6215 (≈8.9 DPS); with a green Classic 2H at 15, Fury 55 → 84%, Arms 15 → 43%.
- Worst warrior spec alone vs two enemies of its level: 4–50% at 9–20 (before Э4: 9–57%). The cause is the Classic numbers themselves (Thunder Clap rank 1 = 10 damage, Revenge 12–14; ~80% of warrior damage is white swings), not a calculation error (per-skill breakdown in the evidence). Owner decides: keep Classic and change the acceptance target / enemy counts, or what else; do not tune numbers without the owner (rule 14).
- Х19 in PLAN: Classic warrior mechanics not ported (shield block value, MS −50% healing, shouts in attack power, Improved Cleave, normalization) and dead warrior code in `150`/`220`.

## Next

1. Merge PR #141 only on the owner's explicit «да» to merging.
2. Э5/Э6 per PLAN, Э7 (pets first; rogue and druid energy ranks can reuse `RAGE_CHAINS`/`CLASS_TRAINERS` in the generator: add the rogue trainer entry and its teaching spells).
