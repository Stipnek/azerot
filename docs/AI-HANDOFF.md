# AI handoff

Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас», «Очередь», rules 1–14). Requirements: [OPEN-WORK.md](OPEN-WORK.md). Design of this work: [stat-01-design-2026-12-12.md](stat-01-design-2026-12-12.md). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-13, STAT-01 Э3: all node tests green)

- main = `e25a5e8` (#136, Э1). **PR #137** (draft) = Э2, merges together with Э3 on the owner's word.
- **Branch `claude/stat-01-enemies-1797177483`** = Э3 (steps 1–2, see the archive). No PR yet (owner has not asked).
- Scenario heroes wear the green Classic set of their level (`scripts/lib_green_outfit.cjs`); details of the first six fixed tests in the archive.
- Owner answers 2026-12-13 (journal in PLAN), done in the last commit:
  1. `test_early_classic`: level-2 melee auto-attack share band 0.45–0.95 (Classic numbers give 0.71–0.91).
  2. Priest heal choice (`script-05/225-priest-classic.js`, `bestHeal`): the cheapest heal that covers the wound (urgent: Flash Heal → Heal → Greater Heal; otherwise Lesser Heal → Heal → Greater Heal), the biggest when none covers it. The separate Greater Heal branch and the low-mana Lesser Heal override are gone.
  3. Long buffs free at the start of the fight, as if cast before it: Power Word: Fortitude (`emit` without `go`) and paladin blessings (`227-paladin-classic.js`, no mana).
  4. `test_arms_proto` accessory experiment: role output changes, health and mana do not (Classic HP since Э2 has no tavern bonus).
  5. Class-rule probe (`scripts/lib_class_probe.cjs`): heroes in the green set (old `starter()` removed), hard context enemies ×1.5 attack (`atkMul`). 7 known entries no longer occur (removed), 14 new recorded as `STAT01-GREEN` with reasons one by one in [evidence/stat-01-green-probe-2026-12-13.md](evidence/stat-01-green-probe-2026-12-13.md): group heals need area damage the probe lacks; Fear and Blessing of Protection are panic buttons; warrior Cleave/Hamstring/Thunder Clap and Hurricane wait for the Classic rage formula and the 6 s budget.
- Other test updates: `test_spell_ranks` accepts the heal multipliers in the `bestHeal` list (`['pheal', 1.2]`); `test_warrior_tank` Sunder-in-party check over 10 fights (tank short of rage until Classic rage); arms-proto flag-off baseline regenerated (26 of 300 changed, wins 202 → 204).

## Checks run (on the last commit)

- Node `scripts/test_*.cjs`: **82 of 82 pass**. `build_game.py`, `test_world_content_snapshot.py` (matches), `check_source_edits.py`, `test_no_version_names.cjs` ok.
- Browser suites `scripts/test_*browser*.py`: see the commit message / session report for the result.

## Next

1. PR for Э3 on top of #137 when the owner asks.
2. 6 s turn budget for all classes (separate PR, owner 2026-12-13): a spell costs its cast time, instant 1.5 s, an unfinished cast carries over, healers may heal several per turn; melee: energy 60 per 6 s (now `ENERGY_CFG` 35), Classic rage formula (now `RAGE_CFG` autoFactor 15 / takenFactor 5), several instants per turn. Then the owner looks at the game (ask how: build file or merge). Re-check the STAT01-GREEN entries after it.
3. Tail Х14 (PLAN).

**Warlock note (owner 2026-12-13, for Э7):** with the 6 s budget an affliction warlock puts one instant DoT (1.5 s) on up to 4 targets per turn; Corruption is instant only with Improved Corruption 5/5. Decide then whether DoTs on several targets in one turn work like a healer's several heals.

## Data

MaNGOS Zero DB pinned at commit 325948a (raw SQL is downloaded by the generators and checked by SHA256). Python Playwright 1.63.0 matches the preinstalled Chromium locally (CI pins 1.56.0).
