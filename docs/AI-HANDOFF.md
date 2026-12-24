# AI handoff

Contents of the start documents with line ranges: `python3 scripts/doc_toc.py`. Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас» item 1). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-24, evening)

- **The interface moves to one WoW Classic 1.12 look** (PLAN «Сейчас» item 0, rule 16; owner 2026-12-24 «влито, начинай», mock-ups approved). Part 1 (branch `claude/fervent-euler-i1qxuf`): one button `.btn`/`.go`, tab `.ui-tab`, cross `.ui-close`, bar `.ui-bar` and two fonts in the chapter «ОБЩИЕ ДЕТАЛИ ИНТЕРФЕЙСА» of `src/styles.css`; the old looks are deleted from the window styles and from the css inside scripts; `scripts/test_ui_parts.cjs` stops a window from restyling them. Logic, ids and save are unchanged. Next: window frames and choice cards, then the equipment window and the bag (cells only for the items, «11 / 80»; the consumable picker must count without the worn items).

- **Night play check** ([report](evidence/night-play-2026-12-24.md)) and **levelling 1–40** ([report](evidence/leveling-1-40-2026-12-24.md)). Done by the owner's «да»: the Deadmines quest no longer turns the party's experience into `NaN` (`recordQuestVictory`); a solo quest and an ambush start with 1–2 enemies, «Хардкор» in «Ещё» makes it 1–3 (`soloPack`, `S.hardcore`), one hint from level 10 (`hardcoreHint`, `script-06/350`). A synthetic save of level 10+ in the hero build needs `hardcoreTold: true`, or the hint covers the page.

- **Experience (#210, merged)** ([report](evidence/leveling-1-40-2026-12-24.md), part 1): the Classic curve was right; the hero lagged because the game has 2–4 times fewer quests per level than the whole Classic world (of its own zones it has 312 of 415 quests to level 40, 74% of their experience; the largest part left out is 42 capital errands), ordinary elites of quests gave single experience and discovering places gave none. Now: ×2 by the Classic rank (`foeKill`), 119 places give their Classic experience once (`area` in the zone files, `explored` in the save). Experience is 100% of Classic by the owner's word (`XP_GAIN` 1, the temporary +10% is removed); +20% and a softer curve after 25 were measured and not taken («инсты все вырулят»). **Owner's rule: every check of experience and levelling takes at least three runs of each dungeon and its quests** (`sim_zone_balance.cjs`, `--runs 3` by default). The Deadmines, Stockade, Gnomeregan, Monastery and Downs, three runs each with their quests, close the gap; until they exist 989 enemies are missing at 36–40. Make a dungeon together with its quests: they are half of its experience (the Deadmines lack 167, 168 and 2040). «Следующий бой» after a victory while goals are left (`questNextFight`). Route check: `node scripts/sim_zone_balance.cjs --route`. A new zone: give its places their `area`, run `scripts/explore_areas.py`.

- **The night task is done and merged: #204 (Loch Modan), #205 (quests checked against the database), #206 (Arathi), #207 (Stranglethorn; also the health in the battle card, `hpOf`).**
- **Merged (#208)** (owner 2026-12-24: «вернем как в классике все»): goal counts and drop chances of Classic (`drop`, `questGoalHits`), all XP +10% (removed in #210). Missing enemies 1853 → 762, the rest waits for new zones and dungeons ([evidence](evidence/classic-quest-goals-2026-12-24.md)). Merged (#209): one item from several kinds of enemies (`also`, quest 470).
- Quest machine: fight + pick-up in one quest, guarded chests fought by the party, waves at one place (`escort.stay`), enemy totems as targets; enemies of waves and guards have their own Classic levels ([evidence](evidence/stranglethorn-2026-12-24.md)).
- **All 253 quests are checked against the 1.12 database** ([evidence](evidence/quest-check-2026-12-24.md)), 162 fixed. Money, XP, levels and rewards come from `scripts/quest_numbers.py`; the build stops when a quest level differs from Classic. An enemy of a quest fight has its own Classic level (`foeLevel`).
- Owner's answers of 2026-12-24: the PLAN journal. The Stockade is made by the owner in another chat: do not touch.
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
2. The interface, part by part (PLAN «Сейчас» item 0), each part a PR with «было → стало» for the owner. Later the findings of the night report: enemy damage in the log and banner (Б2, Б4), «Герой» shows the old strength, agility and intellect (Б3), new skills are not shown at 10 (Б5), melee damage of enemies from VMaNGOS (Г1).
3. Item effects «Если на персонаже» (Э8, Ф4): [stat-01-design](stat-01-design-2026-12-12.md), rows 15–16. Owner rule: reuse the windows the game already has.
4. Classic dungeons by level, each with its bosses, loot and sounds; first the list and the check of unobtainable items. The Stockade (22–30) is what Classic itself has for the 25–31 hole.

## Open owner questions

- The «rest» of Classic (double kill experience after an inn): make it?
- Summoning stones in a dungeon run: only 1% per enemy (0.11 a run), the vendor sells them for the loot (up to 133 a run). Proposed: 1 stone from every boss; the rule of 16 November gives none for repeats.
0. What in the look of the battle bothers most: background, tokens, target lines, icons above them or the bottom panel? Asked 2026-12-23, no answer.
1. Melon Juice (1205, level 15) and the tiers from 25: Russian text and icons from Wowhead are needed to sell them.
2. Teleport: Stormwind needs a Rune of Teleportation (17031) in Classic — skip or charge?
3. Redridge and Westfall harder after the Classic skills (ESK2 a, д) — accept as Classic or look in balance (item 6).
4. Since the fallen come back with 50%, the second rest (mage's water, food) adds almost nothing in the runs (evidence, last section): keep as is?
5. Still open: PLAN Х24, Х25.
