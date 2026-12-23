# AI handoff

Contents of the start documents with line ranges: `python3 scripts/doc_toc.py`. Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас» item 1). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-23)

- Merged: class features — dungeon (#186), battle (#187), the paladin's aura (#188); Classic spell sounds (#185: files and table).
- **Spell effects are in the battle** (PLAN item 7; #190 merged, `b8e805a`): engine and recipes `src/core/spell-fx.js` (`SKILL_FX`, `foeRecipe`), the link with the battle `script-06/150` (`playAction`, `fxDo`, `hpHold`: number, bar and death wait for the missile). All 321 abilities, pets, 132 enemy spells. [Evidence](evidence/spell-effects-2026-12-23.md). Not measured on a phone; the owner plays and judges the look.
- **Spell sounds are ready but not merged**: branch `claude/charming-knuth-f4pjfu`, no PR, no owner's «да» yet; the full test set was not run after the melee hits were added (`script-06/175`, table `scripts/data/classic-spell-sounds.json`, inlined by `core_sources.py`): cast loop, release, flight, impact, channel; five voices at once; silent at x4/x8. Plain hits use WoW recordings of the melee abilities (`SWING_SOUND`); the per-weapon files of the client are not collected (`wow.zamimg.com` is blocked in the cloud environment). No mp3 for old Safari.
- A new ability needs a recipe in `SKILL_FX` (`scripts/test_spell_fx.cjs` fails without it). Tests see what played in `#fx-over` `data-play` («recipe, who, targets»).
- Classic numbers of all three PRs (Divine Intervention, Teleport: Stormwind, Travel Form too): `scripts/data/classic-out-of-combat-spells.json`, read by the owner on Wowhead.
- Missing icon: `spell_holy_resurrection` — the book cards of the two spells wait for it. For PR 3 `ability_druid_travelform` is missing too. `spell_nature_timestop` (PR 2) is only in `src/assets/talents/icons`. The icon names are from memory: check them on Wowhead.
- `lib_engine_load.cjs` resolves sources from the current folder: to measure another worktree, run node **from inside it**.
- `newRun`/`createBattle` without `outfit` (or items) fights with undressed heroes: give `outfit: 0` when measuring balance.
- Python browser tests in the cloud container: a venv in the scratchpad with `playwright==<the Node version>` finds the installed Chromium. `test_entry_preview.py` needs `build_entry_preview.py` first.
- Rules that stay: a new interface icon goes to `UI_ICON` (`script-06/100`), a new effect name to the list in `script-06/230`; Rebirth stays out of the game.

## Next

1. Bugs and wishes from the owner's play with the effects — first.
2. **Look and sound of the battle** (owner 2026-12-23) in a chat with access to wago.tools and wow.zamimg.com: [prompt](evidence/battle-look-sound-prompt-2026-12-23.md). It continues from the sounds branch: hits by weapon, ambience, music; then variants of the look for the owner. After it — class features PR 3 «Map» ([prompt](evidence/class-features-prompt-2026-12-23.md)).
3. **Audit of all classes and specs** (PLAN item 5а) in a separate chat: [prompt](evidence/class-audit-prompt-2026-12-23.md). Then LOOT-05 and LOOT-04.

## Open owner questions

0. What in the look of the battle bothers most: background, tokens, target lines, icons above them or the bottom panel? Asked 2026-12-23, no answer.
1. Melon Juice (1205, level 15) and the tiers from 25: Russian text and icons from Wowhead are needed to sell them.
2. PR 2 and 3: the reagent of Teleport (Rune of Teleportation — from memory, not in the snapshot) — skip or charge?
3. Redridge and Westfall harder after the Classic skills (ESK2 a, д) — accept as Classic or look in balance (item 6).
4. Since the fallen come back with 50%, the second rest (mage's water, food) adds almost nothing in the runs (evidence, last section): keep as is?
5. Still open: PLAN Х24, Х25.
