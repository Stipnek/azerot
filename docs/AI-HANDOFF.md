# AI handoff

Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас», «Очередь», rules 1–14). Requirements: [OPEN-WORK.md](OPEN-WORK.md). Design of this work: [stat-01-design-2026-12-12.md](stat-01-design-2026-12-12.md). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-13, STAT-01 Э3 step 1 done)

- main = `e25a5e8` (#136, Э1).
- **PR #137** (draft, head `claude/great-mccarthy-k78dpy`) = Э2 (heroes, spells by Classic ranks, companion sets with stars and the hero-gear cap, wands, Classic starting outfits). Do not merge alone: red until Э3. The new-player release gate fails there as expected (commented on the PR).
- **Branch `claude/stat-01-enemies-1797177483`** (on top of Э2) = Э3:
  - `0bcd30c` step 1: enemies take health, damage per turn and armor from Classic creatures (`CLASSIC.creatureInFight`, `src/core/classic-stats.js`); outside a creature's Classic levels damage and armor follow the class base (decision 2). Curves BAL-04/05/06, group budget, dungeon curve, group scale and `foeDmgMod` removed; `test_bal05_06_curves.cjs` and `lib_legacy_solo_curve.cjs` deleted. Sunder Armor removes Classic armor per stack by rank (90–450). UI enemy preview (`script-06/080`) shows the same numbers.
  - `7748678`: Eliza, Morbent Fel, Balgaras — placeholder melee in MaNGOS Zero and CMaNGOS (193–249 at 1341 ms) → class-level formula (`meleeFromClassBase` in `scripts/data/classic-creatures.json`, owner).
  - Plan rule 14 (nothing invented where an original exists) in PLAN and CLAUDE.md.

## Checks run (Э3 step 1)

- Node: 9 red (were 15): `test_arms_proto` (flag-off fingerprint baseline — regenerate once Э3 balance settles), `test_class_rules` (12 new: priest pheal/holynova/prayer not cast at 20–30, warrior sunder at 30, paladin consecrate at 30), `test_early_classic` (warrior auto-attack share 0.83), `test_heal_forecast`, `test_priest_14_40`, `test_priest_classic`, `test_priest_mind_control`, `test_warrior_31_60`, `test_warrior_talents_weapons`, `test_warrior_tank`. Their scenarios use near-naked heroes (`lib_class_probe` starter bonuses) against Classic creatures: panic buttons fire every fight. Fix the scenarios (give heroes the green outfit of their level) rather than the AI where the AI is right.
- Pass: `test_classic_stats` (new `creatureInFight` and placeholder cases), `build_classic_data --check`, rules checks, browser `test_combined_preview`, `test_world_map_saves`, `test_hero_card_browser`, `test_party_quest_ui`.
- Sim (hero in the green set of level 30, 20 seeds, generic level-30 creature 955 HP / 175 per turn): one enemy — everyone wins (mage loses ~60% HP); two enemies — hunter, paladin, druid, warlock 20/20, warrior and rogue 11/20, priest 4/20, mage 0/20; three enemies vs hero + tank + healer — 20/20. Scratch scripts are not in the repo.

## Next

**WIP `bd77134` (2026-12-13, not built or tested):** Э3 step 2 applied by the owner's answers (owner: fight at the creature's Classic level — wf_coast2 → 20, rr_howler → 25; goals split rr_assess 6+3, rr_baying 6+4; Elwynn gnoll healer removed; «Койот» from Wowhead ruRU; Defias Henchman as group boss). Done: engine enemies renamed to real creatures (script-05 030, 190, 200), types/schools (205), icons (script-06 100), ambush pools (300), summoner without default add (160), zone files (clones via base/set, fights, goals, labels, texts), mapping `scripts/data/classic-creatures.json` (only `trainingDummy` unmapped). Proposal and evidence: [evidence/stat-01-enemy-replacements-2026-12-13.md](evidence/stat-01-enemy-replacements-2026-12-13.md). Left: `build_classic_data.py`, `build_quest_data.py`, `test_world_content_snapshot.py --update`, build; rename old enemy keys in tests and sims (`lib_class_probe` MOBS etc.; `wolf` is also the hunter pet — keep it); all tests (baseline before step 2: 72 pass, the 10 red listed below).

**Warlock note (owner 2026-12-13, for Э7):** with the 6 s budget an affliction warlock puts one instant DoT (1.5 s) on up to 4 targets per turn; Corruption is instant only with Improved Corruption 5/5. Decide then whether DoTs on several targets in one turn work like a healer's several heals.


1. **Э3 step 2 — no invented enemies (owner, rule 14).** Proposal for the owner (2026-12-13, no code yet, waiting for answers to its 5 questions): [evidence/stat-01-enemy-replacements-2026-12-13.md](evidence/stat-01-enemy-replacements-2026-12-13.md). 29 keys in `unmapped` of `scripts/data/classic-creatures.json` (list with candidates there). Each encounter use (about 90, zone quest files) gets the real Classic creature of its zone and level: split aggregate keys (e.g. `kobold` → Kobold Vermin 6 / Worker 257 / Laborer 80; `gnollRunt`, `thief`, `wolf`, `boar` → Stonetusk Boar 113, `pirate`), replace invented ones (`bloodhowl`, `defiasCaptain`, `moonChief`, `vulture`, `dw_shade`, `dw_ghoul`, …) with the creature Classic has there. Names in Russian from the Classic ruRU client where the generator has them. A change of enemy name or count in a quest is content — show the owner the list before coding. `trainingDummy` stays (tutorial target).
2. Fix the 9 red tests; regenerate the arms flag-off baseline; run `test_new_player_path_browser.py`; party sims by zone.
3. Merge path: PR for Э3 on top of #137; both merge together on the owner's word.
4. Right after Э3 (owner 2026-12-13): **6 s turn budget** for every hero — a spell costs its cast time, an instant 1.5 s, an unfinished cast carries into the next turn; healers can heal several targets per turn. Separate PR.
5. Later: enemy abilities from Classic spells (bosses' spells are invented now), pets on Classic, glancing/crushing blows, hunter shots and seals without Classic numbers, tuning companion caps.

## Data

MaNGOS Zero DB pinned at commit 325948a (raw SQL is downloaded by the generators and checked by SHA256). CMaNGOS classic-db (`Full_DB/ClassicDB_1_12_1_z2815.sql.gz`) was used only to cross-check the boss placeholder. wago.tools is allowed in the environment (starting outfits).
