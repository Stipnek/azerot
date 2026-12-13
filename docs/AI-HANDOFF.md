# AI handoff

Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас», «Очередь», rules 1–14). Requirements: [OPEN-WORK.md](OPEN-WORK.md). Design of this work: [stat-01-design-2026-12-12.md](stat-01-design-2026-12-12.md). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-13, STAT-01 Э3: all node tests green)

- main = `e25a5e8` (#136, Э1). **PR #137** (draft) = Э2, merges together with Э3 on the owner's word.
- **Branch `claude/stat-01-enemies-1797177483`** = Э3 (steps 1–2, see the archive). No PR yet (owner has not asked).
- Scenario heroes wear the green Classic set of their level (`scripts/lib_green_outfit.cjs`); details of the first six fixed tests in the archive.
- Owner answers 2026-12-13 (journal in PLAN), done in the last commit:
  1. `test_early_classic`: level-2 melee auto-attack share band 0.45–0.95 (Classic numbers give 0.71–0.91).
  2. Priest heal choice (`script-05/225-priest-classic.js`, `bestHeal`): the cheapest heal that covers the wound (urgent: Flash Heal → Heal → Greater Heal; otherwise Lesser Heal → Heal → Greater Heal), the biggest when none covers it. The separate Greater Heal branch and the low-mana Lesser Heal override are gone.
  3. One buff rule (owner: «будь последовательным»): long buffs free at the start, as if cast before the fight — Power Word: Fortitude, Divine Spirit (healer, every mana ally), Inner Fire. Exceptions are the short ones: paladin blessings cost mana, last 50 turns (`PALADIN_CLASSIC.blessTurns`, 5 min), expire through `paladinUnbless` (called from `startTurn` in `120-battle-core.js`) and are renewed by the paladin in its turn after healing; Battle Shout (`warriorShout`, `220-warrior-classic.js`) is shouted in combat for 10 rage, lasts 20 turns, a stronger shout (Improved Battle Shout) replaces a weaker one.
  4. `test_arms_proto` accessory experiment: role output changes, health and mana do not (Classic HP since Э2 has no tavern bonus).
  5. Class-rule probe (`scripts/lib_class_probe.cjs`): heroes in the green set (old `starter()` removed), hard context enemies ×1.5 attack (`atkMul`). 7 known entries no longer occur (removed), 14 new recorded as `STAT01-GREEN` with reasons one by one in [evidence/stat-01-green-probe-2026-12-13.md](evidence/stat-01-green-probe-2026-12-13.md): group heals need area damage the probe lacks; Fear and Blessing of Protection are panic buttons; warrior Cleave/Hamstring/Thunder Clap and Hurricane wait for the Classic rage formula and the 6 s budget.
- Other test updates: `test_spell_ranks` accepts the heal multipliers in the `bestHeal` list (`['pheal', 1.2]`); `test_warrior_tank` Sunder-in-party check over 10 fights (tank short of rage until Classic rage); arms-proto flag-off baseline regenerated twice (heal rule: 26 of 300 changed, wins 202 → 204; buff rule: 123 changed, wins 204 → 204). Battle Shout in combat moved a few warrior tests (each commented): Overpower crits over 100 fights, Berserker Rage ≥ 2 of 10, Improved Rend with only Rend in the kit, rage smoke test by peak rage, neutral training accepts the shout as the level-1 ability and free Fortitude without mana.

## Checks run (on the last commit)

- Node `scripts/test_*.cjs`: **82 of 82 pass**. `build_game.py`, `test_world_content_snapshot.py` (matches), `check_source_edits.py`, `test_no_version_names.cjs` ok.
- Browser suites `scripts/test_*browser*.py` on `4ad26fa` (synthetic saves): **33 of 35 pass**. `test_elite_frame_browser` expected the old db4 leader «Капитан Братства»; fixed (`4eaf1ac`, now Defias Henchman). **`test_quest_pull_browser` red, already before the buff change** (same failure on `88e5fd7`): the test hero is a level-24 Protection warrior in the level-1 starter kit (Worn Shortsword); on Classic numbers it deals ~71 per turn and wins only about half of the fights against five level-7 Kobold Miners (node: 5 of 10), so the pull fight (3 + 2 + 1) is lost. Not tuned: the game has no real level-appropriate warrior items yet (vendor and Deadmines catalogue items are invented, rule 14; real items come with Э8 / LOOT-04). Tail Х15 in PLAN.

## Next

1. PR for Э3 on top of #137 when the owner asks.
2. 6 s turn budget for all classes (separate PR, owner 2026-12-13): a spell costs its cast time, instant 1.5 s, an unfinished cast carries over, healers may heal several per turn; melee: energy 60 per 6 s (now `ENERGY_CFG` 35), Classic rage formula (now `RAGE_CFG` autoFactor 15 / takenFactor 5), several instants per turn. Then the owner looks at the game (ask how: build file or merge). Re-check the STAT01-GREEN entries after it.
3. Tail Х14 (PLAN).

**Warlock note (owner 2026-12-13, for Э7):** with the 6 s budget an affliction warlock puts one instant DoT (1.5 s) on up to 4 targets per turn; Corruption is instant only with Improved Corruption 5/5. Decide then whether DoTs on several targets in one turn work like a healer's several heals.

## Data

MaNGOS Zero DB pinned at commit 325948a (raw SQL is downloaded by the generators and checked by SHA256). Python Playwright 1.63.0 matches the preinstalled Chromium locally (CI pins 1.56.0).
