# AI handoff

Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас», «Очередь», rules 1–14). Requirements: [OPEN-WORK.md](OPEN-WORK.md). Design of this work: [stat-01-design-2026-12-12.md](stat-01-design-2026-12-12.md). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-13, STAT-01 Э3: red tests, 4 left for the owner)

- main = `e25a5e8` (#136, Э1). **PR #137** (draft) = Э2, merges together with Э3 on the owner's word.
- **Branch `claude/stat-01-enemies-1797177483`** = Э3 (step 1, step 2 with data, snapshot and renamed tests: see the archive). No PR yet (owner has not asked).
- Red tests (`c9d0890`, `6a9c109`): scenario heroes wear the green Classic set of their level — `scripts/lib_green_outfit.cjs` (`green(party)` / `dress(p)`: engine `outfit: 1`, the green companion set of real Classic items; a member that brings `statBonuses`, `weapons` or an outfit is kept). Now green: `test_warrior_tank`, `test_warrior_31_60`, `test_warrior_talents_weapons`, `test_heal_forecast`, `test_priest_classic`, `test_priest_mind_control`. Beyond dressing, scenario fixes (each commented in the test):
  - warrior_tank levelling: green set instead of SLOT-01 reference gear (stats, no weapon); at 14 Defias Looter (13–14) instead of Murloc Warrior (15–16, hits 30% above the level).
  - warrior_31_60: Pummel caster ×5 health; Recklessness taken damage per landed hit over 6 fights vs an unkillable enemy.
  - warrior_talents_weapons: Improved Hamstring check leaves out Heroic Strike and Thunder Clap (with 50+ rage they come first).
  - priest_classic Inner Focus: enemies ×2 attack; the mana check allows the healer free heal in the same step (`HEALAUTO` exported in `script-05/250-api.js`, no game change). The old failure was that 3-mana free heal, not a charged spell.
  - priest_mind_control: a hit before a re-cast in the same turn lands on a free enemy (wand shot opening a caster's turn, owner decision 5); HoT/DoT ticks are not actions.
  - arms_proto: flag-off fingerprint scenarios dressed, baseline regenerated (wins 179 → 202 of 300); Improved Rend on one enemy; the `rb`/`acc` checks keep undressed heroes (an outfit replaces `rb`).

## Checks run (on `6a9c109`)

- Node `scripts/test_*.cjs`: **78 pass, 4 red**: `test_arms_proto`, `test_class_rules`, `test_early_classic`, `test_priest_14_40`. `build_game.py`, `test_world_content_snapshot.py` (matches), `check_source_edits.py` ok.
- Not run this round: browser suites (only a one-line API export changed in the engine), CI.

## Questions for the owner (the 4 red tests; not scenario problems, the AI or the requirement would change)

1. `test_early_classic`: auto-attack share of melee at level 2 must be 45–75% (PLAY-11, 2026-11-27). On Classic numbers it is 0.69–0.91 naked and 0.71–0.91 green (paladin uses no ability at 2; warrior's Heroic Strike is rage-bound). Raise the band (e.g. up to 0.95) or keep it and change the kit?
2. `test_priest_14_40` Greater Heal at 40: the priest AI picks it only for a non-urgent wound bigger than Heal; with Classic heal sizes such a wound is almost always urgent, so 0 casts in 6 heavy fights (the priest also spends a third of its mana on Power Word: Fortitude in combat). Change the heal choice rule?
3. `test_class_rules`: priest Heal / Holy Nova / Prayer of Healing never cast at 20–30, paladin Consecration once per long fight (10 new, already naked). With the green set in the probe it gets 16 (also warlock Fear, warrior Hamstring/Cleave, paladin Blessing of Protection): green fights lack pressure. Probe stays on the old starter bonuses until decided: dress the probe and make its hard contexts harder, or accept some as known?
4. `test_arms_proto` accessory experiment: HP ×(1 + rb + acc) of a companion. Since Э2 the hero's HP is Classic (`applyClassicHero`), the tavern bonus no longer reaches HP. Drop HP from the experiment or apply the bonus to Classic HP?

## Next

1. The owner's answers to the 4 questions, then those tests.
2. `test_new_player_path_browser.py`, party sims by zone; PR for Э3 on top of #137 when the owner asks.
3. After Э3: 6 s turn budget (separate PR). Tail Х14 (PLAN).

**Warlock note (owner 2026-12-13, for Э7):** with the 6 s budget an affliction warlock puts one instant DoT (1.5 s) on up to 4 targets per turn; Corruption is instant only with Improved Corruption 5/5. Decide then whether DoTs on several targets in one turn work like a healer's several heals.

## Data

MaNGOS Zero DB pinned at commit 325948a (raw SQL is downloaded by the generators and checked by SHA256). Python Playwright 1.63.0 matches the preinstalled Chromium locally (CI pins 1.56.0).
