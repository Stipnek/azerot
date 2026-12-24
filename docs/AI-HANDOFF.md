# AI handoff

Contents of the start documents with line ranges: `python3 scripts/doc_toc.py`. Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас» item 1). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-24, morning, after Stranglethorn)

- **Night task of the owner: zones, so that levelling has no gaps** — Loch Modan → the 25–31 hole in the old zones → Arathi → Stranglethorn. Several zones in a row are allowed for this night only (PLAN journal). Nothing is merged or published before the owner's «да».
- **Loch Modan (10–20)** is ready on the branch, PR open: 29 quests, 21 places, 24 enemies, sounds. Extra kills on the route 902 → 620; nothing is missing on levels 17–27. [Evidence](evidence/loch-modan-2026-12-24.md): what is skipped and why.
- **The 25–31 hole in the old zones** is checked (commit `a6ba1fe`, branch `claude/zone-quests-25-31`): two quests added, nothing else fits; extra kills 620 → 600. [Evidence](evidence/quest-hole-25-31-2026-12-24.md).
- **Arathi (30–40)** is ready (branch `claude/zone-arathi`): 24 quests, 19 places, 28 enemies, sounds; new enemy mechanics: totems, silence, Lightning Shield. Level 31 is closed, 28 (177) and 30 (323) stay, 35 is new (925). [Evidence](evidence/arathi-2026-12-24.md).
- **Stranglethorn (30–45)** is ready (branch `claude/zone-stranglethorn`): 59 quests, 31 places, 49 enemies, sounds; extra kills 28: 168, 30: 46, 35: 422, 37: 471, 38: 223; the heroes come 6.5 levels below the quests. New enemy mechanics: ward on a friend, Whirlwind, Colonel Kurzen's bomb and Garrote, Gazban's water form. [Evidence](evidence/stranglethorn-2026-12-24.md).
- The branches lie one over another: Loch Modan (PR #204) → 25–31 → Arathi → Stranglethorn. Open the next PR only after the previous one is merged.
- Consumables (#203) are merged.
- **Sounds of all places** ([evidence](evidence/zone-sounds-2026-12-24.md)): Hillsbrad, Alterac and Tirisfal have ambience and music, seven enemies got their lost weapons back; every Classic track of a mood is in (29 files); Mr. Smite sounds as a scimitar, two axes, a hammer (`steps`, `foeArms`). Merged and live (#201). A new zone or dungeon without sound fails `scripts/test_battle_sound_tables.cjs`; the order is PLAN rule 12, step 5.
- **Tests are faster** ([evidence](evidence/test-speed-2026-12-24.md)): run all Node tests with `node scripts/run_node_tests.cjs`; a browser test of `index.html` or `arms-hero.html` serves it through `scripts/browser_test_page.py`, never from `preview/` itself.
- Merged since: vendor and money (#193), map, battle sound and Protection (#194), fight rules by Classic (#195–#198), the check that abilities are heard (#199), small fixes (#200, [evidence](evidence/small-fixes-2026-12-24.md)).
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
2. The night task is done: open the PRs of the ready branches one by one, each after the previous one is merged.
3. Item effects «Если на персонаже» (Э8, Ф4): [stat-01-design](stat-01-design-2026-12-12.md), rows 15–16. Owner rule: reuse the windows the game already has.
4. Classic dungeons by level, each with its bosses, loot and sounds; first the list and the check of unobtainable items. The Stockade (22–30) is what Classic itself has for the 25–31 hole.

## Open owner questions

0. What in the look of the battle bothers most: background, tokens, target lines, icons above them or the bottom panel? Asked 2026-12-23, no answer.
1. Melon Juice (1205, level 15) and the tiers from 25: Russian text and icons from Wowhead are needed to sell them.
2. Teleport: Stormwind needs a Rune of Teleportation (17031) in Classic — skip or charge?
3. Redridge and Westfall harder after the Classic skills (ESK2 a, д) — accept as Classic or look in balance (item 6).
4. Since the fallen come back with 50%, the second rest (mage's water, food) adds almost nothing in the runs (evidence, last section): keep as is?
5. Still open: PLAN Х24, Х25.
6. Timed quests (257, 258 in Loch Modan): add a timer to the quest machine, or let them in without one, as `hb_moonshine` is now?
7. The merchant's stock (`build_vendor_goods.py` AREAS) has no vendors of Loch Modan, Arathi and Stranglethorn: add them?
8. WoW has no trogg portrait: the stone tooth is used. Fine?
9. XP of 31 old quests differs from Classic 1.12 (wiki typos, [list](evidence/quest-hole-25-31-2026-12-24.md)): fix?
10. Arathi 696 needs chests guarded by elites (the machine has none): add this? Enemy totems cannot be broken: make them targets?
11. The «Пропавший дипломат» chain goes without its capital steps; the title of 236 is our translation. Fine?
12. Teach the machine a quest that has both a fight and things to pick up (Stranglethorn 204, 604) and waves in place (667, 349)?
13. `entry.html` is 142 MB (129 MB after Arathi; maps, music and icons grow it): fine for a phone?
