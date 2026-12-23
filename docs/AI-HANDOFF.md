# AI handoff

Contents of the start documents with line ranges: `python3 scripts/doc_toc.py`. Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас» item 1). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-23)

- **Class features, PR 1 «Dungeon»** is merged and published (#186, `538c7f0`): the mage's water (+1 rest), Redemption and Resurrection between rooms, a living priest, druid or paladin heals to 100%, food and water from the merchant are the second rest of a party without a mage (owner 2026-12-23).  Whom nobody raised comes back with 50%. [Evidence](evidence/class-features-dungeon-2026-12-23.md).
- **PR 2 «Battle»** is in progress on `claude/happy-meitner-vyj40s` ([evidence](evidence/class-features-battle-2026-12-23.md)): Mind Control switch, warrior style, druid backup, undead note are done (`script-06/182-class-choices.js`); Divine Intervention and the sheep choice are dropped (owner 2026-12-23). The PR waits for the owner's review: merge only on «да».
- Code of PR 1: `partyAid`, `dungeonRests`, `dungeonMeals` in `script-05/180-dungeons.js`; the bag — `dungeonSupplies`, `paySupplies` in `script-06/180`; what is sold — `src/quests/vendor-food.json`; the screen — `script-06/220-dungeon-run-ui.js`. Tests: `test_dungeon_aid.cjs`, `test_dungeon_aid_browser.py`.
- Classic numbers of all three PRs (Divine Intervention, Teleport: Stormwind, Travel Form too): `scripts/data/classic-out-of-combat-spells.json`, read by the owner on Wowhead.
- Missing icon: `spell_holy_resurrection` — the book cards of the two spells wait for it. For PR 3 `ability_druid_travelform` is missing too. `spell_nature_timestop` (PR 2) is only in `src/assets/talents/icons`. The icon names are from memory: check them on Wowhead.
- `lib_engine_load.cjs` resolves sources from the current folder: to measure another worktree, run node **from inside it**.
- `newRun`/`createBattle` without `outfit` (or items) fights with undressed heroes: give `outfit: 0` when measuring balance.
- Python browser tests in the cloud container: a venv in the scratchpad with `playwright==<the Node version>` finds the installed Chromium. `test_entry_preview.py` needs `build_entry_preview.py` first.
- Rules that stay: a new interface icon goes to `UI_ICON` (`script-06/100`), a new effect name to the list in `script-06/230`; Rebirth stays out of the game.

## Next

1. PR 2 «Battle»: the owner's review and merge → sounds and animation in a separate chat (PLAN item 7: [prompt](evidence/battle-effects-prompt-2026-12-23.md); the sounds are collected in `scripts/data/classic-spell-sounds.json`, not wired) → PR 3 «Map» (each merged only on the owner's «да») ([prompt](evidence/class-features-prompt-2026-12-23.md)).
2. **Audit of all classes and specs** (PLAN item 5а) in a separate chat, after the features: [prompt](evidence/class-audit-prompt-2026-12-23.md).
3. LOOT-05 (with pickpocketing items and locked boxes) and LOOT-04.

## Open owner questions

1. Melon Juice (1205, level 15) and the tiers from 25: Russian text and icons from Wowhead are needed to sell them.
2. PR 2 and 3: the reagent of Teleport (Rune of Teleportation — from memory, not in the snapshot) — skip or charge?
3. Redridge and Westfall harder after the Classic skills (ESK2 a, д) — accept as Classic or look in balance (item 6).
4. Since the fallen come back with 50%, the second rest (mage's water, food) adds almost nothing in the runs (evidence, last section): keep as is?
5. Still open: PLAN Х24, Х25.
