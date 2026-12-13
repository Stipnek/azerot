# AI handoff

Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас», «Очередь», rules 1–14). Requirements: [OPEN-WORK.md](OPEN-WORK.md). Design of this work: [stat-01-design-2026-12-12.md](stat-01-design-2026-12-12.md). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-13, STAT-01 Э3 step 2 done)

- main = `e25a5e8` (#136, Э1).
- **PR #137** (draft, head `claude/great-mccarthy-k78dpy`) = Э2. Not merged alone: it merges together with Э3 on the owner's word.
- **Branch `claude/stat-01-enemies-1797177483`** (on top of Э2) = Э3, no PR yet (owner has not asked):
  - step 1 (`0bcd30c`, `7748678`): enemies on Classic creature numbers; curves removed.
  - step 2 content (`bd77134`): 29 invented and aggregate enemies replaced by real Classic creatures of their zone and level, by the owner's answers in [evidence/stat-01-enemy-replacements-2026-12-13.md](evidence/stat-01-enemy-replacements-2026-12-13.md).
  - step 2 data (`8554087`): `build_classic_data.py` (152 mapped, only `trainingDummy` unmapped), `build_quest_data.py`, world snapshot. **Bug found and fixed:** clone `wt_mgnoll` still had base `gnollRunt` (removed key), so the game rejected wt_paws and wt_flint; base is now `riverpawRunt`. Snapshot diff checked field by field: only enemy replacements with their labels, texts and tips, wf_coast2 level 14 → 20, rr_howler 21 → 25, rr_assess 9 → 6+3, rr_baying 10 → 6+4; 220 quests, places, roads, zones unchanged.
  - step 2 tests (`763fd92`): old keys renamed in tests, simulators and `test_quest_mechanics_browser.py`; hunter pet `wolf` kept. Not a plain rename: probe mobs at 4/5 → Kobold Laborer / Tunneler (Vermin 1–2 is grey there); Pummel test uses `murlocOracle` (Riverpaw Outrunner is a brute); `test_distance_charge` has its own caster fight (Elwynn gnolls lost their healer); unmapped case in `test_classic_stats` uses `trainingDummy`; `test_battle_log_short` counts a unit name as at most 16 characters (real names are long); oracle tips counted by name; Keeshan's waves are Blackrock Trackers, catapult guards Dragonmaw Centurions; `fixtures/quest-graph.json` regenerated (was 81 quests; `sim_campaign` crashed).

## Checks run (2026-12-13, on `763fd92`)

- `build_classic_data.py --raw <tmp>` and `--check` (exit 0); `build_quest_data.py`; `build_game.py`; `test_world_content_snapshot.py` matches (220 quests, 219 encounters); `check_source_edits.py` ok.
- Node `scripts/test_*.cjs`: **72 pass, 10 red** — the same 10 as before step 2: `test_arms_proto`, `test_class_rules`, `test_early_classic`, `test_heal_forecast`, `test_priest_14_40`, `test_priest_classic`, `test_priest_mind_control`, `test_warrior_31_60`, `test_warrior_talents_weapons`, `test_warrior_tank`. Compared with a run at `5cf5a1e` (before step 2): same first failing assertion in each, except `test_warrior_talents_weapons`, which now stops earlier at «demoralizing shout with the talents seen» — at `5cf5a1e` that check passed on 1 of 12 seeds by luck (the near-naked fury warrior loses every fight there too). `test_class_rules`: 10 new violations (was 12; warrior Sunder Armor now cast).
- Browser: `test_enemy_icons_browser.py` (152 enemies) and `test_quest_mechanics_browser.py` pass. Python Playwright 1.63.0 installed locally to match the preinstalled Chromium (CI pins 1.56.0).
- Simulators start without errors (`sim_early`, `sim_tank`, `sim_class_audit`, `sim_arms_proto` finish; `sim_campaign`, `sim_enemy_curve` were stopped by a 60–90 s timeout, as at the base).
- Not run: `test_new_player_path_browser.py`, other browser suites, CI.

## Next

1. Fix the 10 red tests: their scenarios use near-naked heroes (`lib_class_probe` starter bonuses) against Classic creatures, so panic buttons fire every fight. Give heroes the green outfit of their level rather than changing an AI that is right; regenerate the arms flag-off baseline (`test_arms_proto`). Then `test_new_player_path_browser.py` and party sims by zone.
2. PR for Э3 on top of #137 when the owner asks; both merge together on the owner's word.
3. Right after Э3 (owner): 6 s turn budget per hero turn, separate PR.
4. Tail Х14 (PLAN): `build_quest_data.py` should reject a clone whose `base` is missing; `quest-graph.json` has no freshness check.

**Warlock note (owner 2026-12-13, for Э7):** with the 6 s budget an affliction warlock puts one instant DoT (1.5 s) on up to 4 targets per turn; Corruption is instant only with Improved Corruption 5/5. Decide then whether DoTs on several targets in one turn work like a healer's several heals.

## Data

MaNGOS Zero DB pinned at commit 325948a (raw SQL is downloaded by the generators and checked by SHA256). CMaNGOS classic-db was used only to cross-check the boss placeholder. wago.tools is allowed in the environment (starting outfits).
