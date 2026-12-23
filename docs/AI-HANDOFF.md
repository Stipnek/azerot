# AI handoff

Contents of the start documents with line ranges: `python3 scripts/doc_toc.py`. Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас» item 1). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-23)

- main = `28c0306` (#175 Alterac and Deadmines enemy skills, merged).
- Branch `claude/gallant-ramanujan-buo3v3`: **LOOT-03, Deadmines boss loot by the Classic tables** (VMaNGOS), and **every invented item removed** (owner 2026-12-23: «Удали все ненастоящие вещи»; 117 items, also out of saves). Owner «да» 2026-12-23, #176. Evidence: [evidence/dungeon-loot-2026-12-23.md](evidence/dungeon-loot-2026-12-23.md); table and how to add a dungeon: [loot/deadmines.md](loot/deadmines.md).
- Order of generators: `build_dungeon_loot.py`, then `build_quest_data.py` (it makes the items).
- `lib_reference_gear.cjs`: boss items only with `{ dungeons: true }` (`sim_campaign.cjs` «best Deadmines gear»); the enemy-tuning set stays without them.
- `lib_engine_load.cjs` resolves sources from the current folder: to measure another worktree, run node **from inside it**.
- Python browser tests in the cloud container: a venv in the scratchpad with `playwright==<the Node version>` finds the installed Chromium. Database: docs/source-map.md «Умения врагов» (loads in about 2 minutes with `--innodb-flush-log-at-trx-commit=0 --innodb-doublewrite=0`).

## Next

1. #176: owner said «да» (2026-12-23) → green CI, squash merge, check the publish run.
2. **Rogue (Э7) in a separate chat**: [evidence/class-rogue-prompt-2026-12-23.md](evidence/class-rogue-prompt-2026-12-23.md). Then the druid.
3. Class features (PLAN «Сейчас» item 5): all classes at once; first go through the recorded decisions (`docs/slice-1-work-map.md`, «Фишки классов») with the owner, some may change.
4. After the classes: LOOT-05 (world loot, with random suffixes and the ordinary Deadmines enemies; chances in the evidence), then LOOT-04 (merchant; now two grey items and summon stones) — two tasks (owner 2026-12-23).

## Open owner questions

1. Redridge and Westfall harder after the Classic skills (ESK2 a, д) — accept as Classic or look in balance (item 6).
2. Still open: PLAN Х24, Х25.
