# AI handoff

Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас», «Очередь», rules 1–13). Requirements: [OPEN-WORK.md](OPEN-WORK.md). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-12, STAT-01 Э2а steps 2–3 on a branch)

main = `e25a5e8` (#136, Э1). Branch `claude/great-mccarthy-k78dpy` = Э2 work, not merged, no PR yet (Э2 merges together with Э3, design section 14). Commits on it after main: step 1 `ccdcf5b` (Classic module and data inlined, game unchanged), owner decisions and handoff docs, then step 2 `1da416b` and step 3 (this session).

Step 2 — hero on Classic numbers (design section 15 has the full table):
- `script-05/060`: `classicRace`, `classicWeapon`, `classicHero` (race/class/level stats + item stats → health, Classic armor, melee/ranged attack power, melee crit, dodge, weapon numbers); `heroStats` returns Classic `hp`, `armor` (share vs own level), `armorValue`, `crit`, `dodge`, `attackPower`; `atk`/`heal`/`mana` still game numbers (Э2б).
- `script-05/110`: `applyClassicHero` after `applyNeutralTraining` sets `maxHp`, `armorValue`, `armor = 0` (shares from wards/auras add on top), `crit` (physical), `spellCrit` (old spec crit, for spells and heals), `dodgeBase`, `h.classic` (ap, rap, main/off/ranged weapon, form, shoots). `roleHp` removed. Arcane Instability and the felhunter bonus add to `spellCrit`; deflect adds to dodge; Thick Hide multiplies Classic armor.
- `script-05/120`: `missChance` (Classic attack table for every attack between sides; DoT ticks and reflects do not roll), `meleeDodge` (decision 11), `classicBlow`/`classicHit` (white swings of a turn, off hand ×0.5, hunter ranged, feral by level, normalized ability blow; weapon damage rolls min..max), `armorShare`, `spellCritOf`; physical crit ×2; Classic armor reduction by attacker level; `heroDmgMod`, `LVL_MISS`/`lvlMiss`, `WARRIOR_CLASSIC.enemyDodge` removed. Training ×3/×0.5 (`TRAINING_SHAPE`) no longer applies to Classic physical blows.
- `script-05/130`: auto-attack passes multiplier 1 for Classic physical heroes.
- `script-06/020` `equippedWeapons(k)` → party arg `weapons` (`110-prep-roster`, `180-battle-start`); hero tab (`330`) and party popup (`350`) show armor share, Classic attack power, crit of the hero's school; help text on Classic formulas.
- API (`250`): `classicHero`, `classicWeapon`, `missChance`, `classicHit`, `armorShare`, `spellCritOf`. Module: `CLASSIC.feralHit`, `swingsPerTurn`, `FERAL_SPEED`, `OFF_HAND_DAMAGE`.

Step 3 — companion full set (design section 16):
- `scripts/build_classic_data.py` also reads `item_template` (pinned SHA256) → `src/generated/classic-outfits.json` (armor + stats by `class.profile`, weapons by class and hand, shields; quality 0/2/3/4/5 per rarity; levels 1–60) and `docs/evidence/classic-outfits.md` (items chosen at 10/30/60). Wear rules are read from `script-06/020` (`CLASSIC_ARMOR`, `CLASSIC_ARMOR_LEVEL`, `CLASSIC_WEAPON`, `CLASSIC_DUAL_WIELD`, new `CLASSIC_SHIELD`). Rule after the owner's correction («не усложняй», legendary «максимум чуть сильнее, чем игрок»): base = best green item per slot of the level; other qualities = base × measured step (best blue vs best green, items without Equip effects): blue 1 step, epic 2, legendary 2.25; grey measured. Ratios are in the JSON (`ratio`) and the evidence file. Full rebuild takes ~1 min.
- Engine: `CLASSIC_OUTFITS` and `companionOutfit(cls, spec, level, rarity)` in `060`; `applyClassicHero` uses it when the party arg `outfit` is set. Game: `companionRarity(k)` in `script-06/020` (undefined for the main hero), passed in `110-prep-roster` and `180-battle-start`. `core_sources.py` inlines `CLASSIC_OUTFITS`.
- Test `scripts/test_companion_outfit.cjs` (5 groups).

## Checks run (step 2)

- Step 3: `test_companion_outfit.cjs` passes; `build_classic_data.py --check` passes from a fresh download; same 15 red tests; browser tests below re-run after step 3.
- New `scripts/test_hero_classic.cjs` passes (9 groups). `test_neutral_training_runtime.cjs` updated (training dodge = Classic agility dodge) and passes. Test stubs of `test_arms_hero.cjs`, `test_spec15_transition.cjs` got `equippedWeapons`.
- 15 node tests red, expected until Э3 (list and triage in design section 15). With old HP/armor/damage scale temporarily restored (not committed) 7 stay red: `test_arms_proto` fingerprint, `test_early_classic` (training auto share), `test_class_rules` (1 new violation), `test_heal_forecast`, `test_warrior_31_60`, `test_warrior_tank`, plus the neutral training test that was then fixed. Re-check those after Э3, do not tune now.
- `check_source_edits.py`, `test_no_version_names.cjs`, `test_shared_modules.cjs` pass; `build_combined_preview.py` builds.
- Browser (Python Playwright 1.63.0 with `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers`): `test_world_map_saves.py`, `test_hero_stats_browser.py`, `test_equipment_browser.py`, `test_hero_card_browser.py` pass. New player path not run (expected to fail before Э3).

## Next

1. Owner to confirm the quality multipliers (design section 16).
2. Glancing blows: find the exact 1.12 emulator rule before adding.
3. Э2б (spells, heals, mana, spirit), Э2в (starter outfits, wands), Э3 (enemies) — then one PR chain, merge together.

## Notes

- MaNGOS Zero has Russian creature names only in `Translations/Translations/Russian/Russian_Creature.sql`.
- `git clone --filter=blob:none` of the MaNGOS repos hangs on blob fetches; use raw URLs for single files.
- Х12 (apt 403 on browser install in CI) still happens: re-run the failed job once.
