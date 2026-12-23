# AI handoff

Contents of the start documents with line ranges: `python3 scripts/doc_toc.py`. Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас» item 1). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-23)

- Two chats work in parallel; who owns which files — PLAN «Сейчас», «Параллельная работа». Only chat А edits PLAN, AI-HANDOFF and OPEN-WORK.
- Merged: class features — dungeon (#186), battle (#187), the paladin's aura (#188); spell effects (#190: `src/core/spell-fx.js`, `script-06/150`; a new ability needs a recipe in `SKILL_FX`). Going in together (#189): spell sounds, class numbers and logic.
- **Class numbers and logic** ([audit](evidence/class-audit-2026-12-23.md), [what changed](evidence/class-numbers-2026-12-23.md)): 1082 ranks agree with VMaNGOS 1.12; stunned or unarmed heroes do not parry, movement slows take no turns, priest and paladin in Classic seconds, Disarm −60%, runners are hamstrung, Fury has no invented speed, Shadowmeld only before combat. Test: `scripts/test_battle_logic.cjs`.
- The warrior loses most fights against two enemies at 11–20 in quest gear: the weapon is twice weaker than a green one. Owner: wait for the loot, do not touch the numbers.
- Icons for the feature chat are in `src/assets/icons`: `spell_holy_resurrection`, `ability_druid_travelform`, `spell_nature_timestop`.
- `lib_engine_load.cjs` resolves sources from the current folder: to measure another worktree, run node **from inside it**. Measure balance with `outfit: 0`, otherwise the heroes are undressed.
- Python browser tests in the cloud: a venv with `playwright==<the Node version>`; `test_entry_preview.py` needs `build_entry_preview.py` first. `test_battle_turn_seconds_browser.py` alone: 1 of 4 runs failed on the enemy cast at x4 and then passed (random fight).
- A new interface icon goes to `UI_ICON` (`script-06/100`), a new effect name to the list in `script-06/230`; Rebirth stays out of the game.

## Next

1. Bugs from the owner's play — first.
2. Chat А: collect the weapon, ambience and music files with their table (data only) for chat Б, then LOOT-05 (world and Deadmines loot from Classic, random suffixes), then the warrior again, then LOOT-04.
3. Chat Б: variants of the [look of the battle](evidence/battle-look-sound-prompt-2026-12-23.md) → while the owner chooses, [features PR 3 «Map»](evidence/class-features-prompt-2026-12-23.md) → battle sound on the files of chat А.
4. After chat Б — how the classes look in battle (the part the audit did not check).

## Open owner questions

0. What in the look of the battle bothers most: background, tokens, target lines, icons above them or the bottom panel? Asked 2026-12-23, no answer.
1. Melon Juice (1205, level 15) and the tiers from 25: Russian text and icons from Wowhead are needed to sell them.
2. Teleport: Stormwind needs a Rune of Teleportation (17031) in Classic — skip or charge?
3. Redridge and Westfall harder after the Classic skills (ESK2 a, д) — accept as Classic or look in balance (item 6).
4. Since the fallen come back with 50%, the second rest (mage's water, food) adds almost nothing in the runs (evidence, last section): keep as is?
5. Still open: PLAN Х24, Х25.
