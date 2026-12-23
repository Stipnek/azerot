# AI handoff

Contents of the start documents with line ranges: `python3 scripts/doc_toc.py`. Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас» item 1). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-23)

- Two chats work in parallel; who owns which files — PLAN «Сейчас», «Параллельная работа». Only chat А edits PLAN, AI-HANDOFF and OPEN-WORK.
- Merged: class features — dungeon (#186), battle (#187), the paladin's aura (#188); spell effects (#190: `src/core/spell-fx.js`, `script-06/150`; a new ability needs a recipe in `SKILL_FX`). spell sounds, class numbers and logic (#189).
- **Class numbers and logic** ([audit](evidence/class-audit-2026-12-23.md), [what changed](evidence/class-numbers-2026-12-23.md)): 1082 ranks agree with VMaNGOS 1.12; stunned or unarmed heroes do not parry, movement slows take no turns, priest and paladin in Classic seconds, Disarm −60%, runners are hamstrung, Fury has no invented speed, Shadowmeld only before combat. Test: `scripts/test_battle_logic.cjs`.
- **Loot of the ordinary enemies** (LOOT-05, [evidence](evidence/world-loot-2026-12-23.md)): Classic tables of 145 enemies, random suffixes; merged (#192). Weapon, ambience and music files for chat Б came with it: `scripts/data/classic-battle-sounds.json`.
- The warrior loses most fights against two enemies at 11–20 in quest gear: the weapon is twice weaker than a green one. Owner: wait for the loot, do not touch the numbers. The loot adds 0–16 points and one green weapon per run: the vendor helps at 10–12 only; with the Deadmines gear Arms and Fury win 63–67% at 20 (Protection 30%).
- **Vendor and money** (LOOT-04, [evidence](evidence/vendor-money-2026-12-23.md)): prices, quest money and enemy coins are Classic 1.12; the gacha is no priority; a hard time is solved by farming dungeons (owner 2026-12-23).
- Icons for the feature chat are in `src/assets/icons`: `spell_holy_resurrection`, `ability_druid_travelform`, `spell_nature_timestop`.
- `lib_engine_load.cjs` resolves sources from the current folder: to measure another worktree, run node **from inside it**. Measure balance with `outfit: 0`, otherwise the heroes are undressed.
- Python browser tests in the cloud: a venv with `playwright==<the Node version>`; `test_entry_preview.py` needs `build_entry_preview.py` first. `test_battle_turn_seconds_browser.py` alone: 1 of 4 runs failed on the enemy cast at x4 and then passed (random fight).
- A new interface icon goes to `UI_ICON` (`script-06/100`), a new effect name to the list in `script-06/230`; Rebirth stays out of the game.

## Next

1. Bugs from the owner's play — first.
2. Chat А: merge LOOT-04 after the owner's «да»; then the Protection warrior (30% at 20 in Deadmines gear) and what the owner picks from PLAN.
3. Chat Б, one large job, reports to the owner once at the end: [prompt](evidence/battle-and-map-prompt-2026-12-23.md) — features «Map» → battle sound on the files of chat А → variants of the battle look.
4. After chat Б — how the classes look in battle (the part the audit did not check).

## Open owner questions

0. What in the look of the battle bothers most: background, tokens, target lines, icons above them or the bottom panel? Asked 2026-12-23, no answer.
1. Melon Juice (1205, level 15) and the tiers from 25: Russian text and icons from Wowhead are needed to sell them.
2. Teleport: Stormwind needs a Rune of Teleportation (17031) in Classic — skip or charge?
3. Redridge and Westfall harder after the Classic skills (ESK2 a, д) — accept as Classic or look in balance (item 6).
4. Since the fallen come back with 50%, the second rest (mage's water, food) adds almost nothing in the runs (evidence, last section): keep as is?
5. Still open: PLAN Х24, Х25.
