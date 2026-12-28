# AI handoff history (2026-11-25 … 2026-12-04)

## 2026-12-28 (before the Badlands zone)

### Next

**The Badlands are started** (branch `claude/badlands-zone`): only the facts of the database are gathered, [badlands-2026-12-28](../evidence/badlands-2026-12-28/README.md); no game file is changed. The zone needs wago.tools, wow.zamimg.com, Wowhead and warcraft.wiki.gg: open the session in the environment «azerot», in «Default» they are closed.

## 2026-12-26 (before the night work)

### State (2026-12-25)

- **Playthrough by one human warrior, levels 1 to 25, is done** (owner 2026-12-25), branch `claude/ecstatic-bell-9t41x6`, no PR: [report](../evidence/playthrough-2026-12-25/README.md) — 9 bugs with file and line, 14 nuisances, 10 improvements, ideas for the Classic spirit. No game code was changed. The owner accepted everything except city reputation (2026-12-26): the work goes in two other chats, [tasks, files and prompts](../evidence/playthrough-2026-12-25/next-work.md).
  - Already said by the owner: a quest for three takes the tank, the healer and the hero by itself and gives the party back afterwards («Да»); «продать весь хлам» with the buyback of 12; bag items out of the game (coins at the Classic price is a proposal); filters and separate shops at the vendor; group quests as hard as in Classic (PLAN Х31).
- **Health and mana outside battle** (owner 2026-12-25) is merged as #233. [Rules and numbers](../evidence/recovery-2026-12-25/README.md). What a new session must know:
  - The rules are `src/core/recovery.js` (`B.recovery`), the game side is `script-06/186`: `hero.vitals` (shares of the maximum, nobody in `who` = full), `hero.meals` (food, water), `starterMeals`. Time is counted lazily up to `Date.now()`; it stands during a fight and between the rooms of a dungeon.
  - The screen reads maximums from a preview battle (`partyHeroes`, `encounter: 'test', preview: true`) once a second while somebody is hurt: a test that hooks `createBattle` must skip `preview`.
  - A test that plays several fights in a row meets the next one wounded: move `Date.now` ahead as `test_new_player_path_browser.py` does. A synthetic save needs `starterMeals: 1`, or it gets the starter food.

- **The Stockade is live** (#219, #220, #221): 8 rooms and Bruegal (20%), six quests, the entrance in Elwynn from level 15, room pictures of the client at 45% brightness, 10 stones a boss here and in the Deadmines. [Plan and decisions](../evidence/dungeons-2026-12-24/stockade-plan.md).
- **The battle is live** (owner 2026-12-25): everybody acts at once, x1 is one second for a second. Merged as #225; #223 (the 2 s turn) is closed, it was inside. [Numbers and reasons](../evidence/live-battle-2026-12-25/README.md). What a new session must know:
  - `CLASSIC.TURN_SECONDS` 0.5 (`B.TURN_SEC`), `ROUND_SECONDS` 6 (`B.ROUND_SEC`), 12 turns a round. The engine still goes by turns of half a second; every event carries its battle second `at`, a cast and a channel also `end`.
  - The display (`playBattle`, `script-06/170`) steps the engine a little ahead and shows the parts of all fighters on one clock `now`; the pause stops the clock; the dead are cut off (`down`). There is no turn queue, `battlePace`, `playTurn` or dimmed skill bar any more: the bar is always the main hero's.
  - A cast runs over the turns of the others: `castHold`, `castRun`, `castReady`, `castElse`, `castCut` (`script-05/130`). Every new class branch that casts goes through `use`.
  - The run to a ranged hero is in yards (`APPROACH`, `setOff`, `runRate`, `script-05/160`): `e.approach` is the seconds of running left; slows stretch it, roots and stuns stop it, Blink gives 20 yards (`e.gap`), range talents add `h.reach`.
  - A ranged hero's retreat (`runFrom`, `distanceTurn`, `runTurn`, `script-05/160`): he runs 7 yards a second and does nothing meanwhile (`u.running`); from rooted, stunned or sleeping enemies the whole 25 yards, from slowed ones only the hunter (12 yards); a feared enemy runs away by itself. `pinned` is «cannot move», `heldByHeroes` also counts slows.
  - In turns: hero and pet cooldowns, enemy `atk`. In rounds of 6 s: hero `atk` and `healPow`, enemy cooldowns, effects with `turns`, the enrage. Texts and tests count seconds, never turns (`N * 2 / B.TURN_SEC`).
  - `?testspeed=256` is now really 256 times: a test that looks at the screen takes 8-32.
- **The battle screen is calmer** (owner 2026-12-25; [decisions, bugs, frame rates](../evidence/calm-battle-2026-12-25/README.md)). What a new session must know:
  - No action banner. The main hero's cast bar is `#cast` above the skill bar, with the portrait of the target; companions have no cast bars. The red ring is his target, arrows come only from enemies on him, effect icons are over him and his target.
  - Numbers and flashes are only his, his pet's and those on him (`isMine`, `script-06/130`); the effects of the others are drawn soft (`fxDo(fn, own)`, `fx.soft` in `src/core/spell-fx.js`). A browser test must wait for the main hero's numbers.
  - The engine runs ahead of the screen: what the screen shows comes from the snapshot of its second (`seenShot`, `seen`), never from the live state.
  - Tokens are painted once a frame (`paintTokens`). The live log keeps the last 100 lines, the whole log is in the results window.
  - A browser test that looks inside a fight takes `?testspeed=4`-`8` (the x4/x8 button multiplies it): at 16-32 a slow CI machine sees the fight already over. To check, throttle the page with CDP `Emulation.setCPUThrottlingRate` 4.
  - No frame rate lock: the owner wants smoothness. A desktop at x8 still had 22% of frames over 34 ms without a video card.
- What a new session must know:
  - Shared parts are the chapter «ОБЩИЕ ДЕТАЛИ ИНТЕРФЕЙСА» of `src/styles.css`; `scripts/test_ui_parts.cjs` stops a window that brings its own look. Where each part lives: [source-map.md](../source-map.md).
  - The dark stone of all windows (`--ui-wall`, `scripts/build_window_stone.py`) is approved by the owner in this tone: do not change it.
  - The game shows 3x copies of the 1.12 textures: `src/assets/ui/sharp`, `src/assets/talents/sharp`, `src/assets/icons/sharp` (portraits only), made by `scripts/sharpen_ui_textures.py` with the tool of the maps. A new texture, enemy or class icon needs its copy: the build stops without it. Slices of `border-image` are 3x the 1.12 numbers.
  - Creation: race, class, then «Внешность и имя» (gender and five looks); the Horde is shown and answers «в разработке». Test: `scripts/test_hero_creation_browser.py`.
  - Checked by eye in Chromium only, 320 to 1366 wide, upright and on the side. Safari was not available.
- Owner's decisions not to propose again: no city reputation; no warning before a fight with little health; no hero, party or pet frames in battle; the look of the battle field stays; no emoji; the small boss frame on phones; «Характеристики» window as it is.
- **Owner's rule: every check of experience and levelling takes at least three runs of each dungeon and its quests** (`sim_zone_balance.cjs`, `--runs 3` by default). Experience is 100% of Classic (`XP_GAIN` 1).
- A synthetic save of level 10+ in the hero build needs `hardcoreTold: true`, or the hint covers the page.
- Run all Node tests with `node scripts/run_node_tests.cjs`; a browser test of `index.html` or `arms-hero.html` serves it through `scripts/browser_test_page.py`. Python browser tests in the cloud: a venv with `playwright==<the Node version>`; `test_entry_preview.py` needs `build_entry_preview.py` first. Tests that measure real time fail when the machine is busy: run them alone before calling them broken.
- `lib_engine_load.cjs` resolves sources from the current folder: to measure another worktree, run node **from inside it**. Measure balance with `outfit: 0`, otherwise the heroes are undressed.
- A new zone or dungeon without sound fails `scripts/test_battle_sound_tables.cjs`; the order is PLAN rule 12. A new interface icon goes to `UI_ICON` (`script-06/100`), a new effect name to the list in `script-06/230`, a new ability needs a recipe in `SKILL_FX`.

### Next

1. Bugs from the owner's play — first.
   - **After the playthrough**: two chats by [next-work.md](../evidence/playthrough-2026-12-25/next-work.md); chat 1 starts with PR 1.1, chat 2 with PR 2.1. The session that wrote the report leads both chats and alone edits PLAN and this file.
   - Smoothness of the battle (owner 2026-12-25: «чтобы не дергалось и плавно было»): #231 is live; next, measure the places of the tokens less often (`getBoundingClientRect` took about 1 s of 6 on a desktop at x8), a separate PR with the frame rates before and after.
2. After the new Deadmines (live, #224 and #230), measure the dungeons again (`sim_zone_balance.cjs`).
3. **The Deadmines again** is live: PR 1 (four rooms of five elites and six bosses with their Classic neighbours, VMaNGOS data, faces, room pictures) is live (#224); PR 2 is quests 167, 168, 2040 given in Moonbrook, the bandanas of 214 inside, and three interface fixes (equal buttons of the results, empty slots of the bag, why food does not go into a slot): merged as #230. The run is harder than the first targets; the owner keeps it («для первого инста это норм») ([decisions and numbers](../evidence/deadmines-2026-12-25/README.md)).
4. Melee damage of the other enemies from VMaNGOS (PLAN Х31), a separate decision of the owner.
5. Item effects «Если на персонаже» (Э8, Ф4): [stat-01-design](../stat-01-design-2026-12-12.md), rows 15–16. The leftovers of the interface: PLAN Х44.

### Open owner questions

- The rogue and the cat stay behind the enemy while they strike from there: keep?
2. Teleport: Stormwind needs a Rune of Teleportation (17031) in Classic — skip or charge?
3. Redridge and Westfall harder after the Classic skills (ESK2 a, д) — accept as Classic or look in balance (item 6).
4. Since the fallen come back with 50%, the second rest (mage's water, food) adds almost nothing in the runs (evidence, last section): keep as is?
5. Still open: PLAN Х24, Х25.

## 2026-12-25 (before the playthrough report)

### State (2026-12-25)

- **Health and mana outside battle** (owner 2026-12-25), branch `claude/sleepy-clarke-q17bfu`: ready, no PR yet. [Rules and numbers](../evidence/recovery-2026-12-25/README.md). What a new session must know:
  - The rules are `src/core/recovery.js` (`B.recovery`), the game side is `script-06/186`: `hero.vitals` (shares of the maximum, nobody in `who` = full), `hero.meals` (food, water), `starterMeals`. Time is counted lazily up to `Date.now()`; it stands during a fight and between the rooms of a dungeon.
  - The screen reads maximums from a preview battle (`partyHeroes`, `encounter: 'test', preview: true`) once a second while somebody is hurt: a test that hooks `createBattle` must skip `preview`.
  - A test that plays several fights in a row meets the next one wounded: move `Date.now` ahead as `test_new_player_path_browser.py` does. A synthetic save needs `starterMeals: 1`, or it gets the starter food.

- **The Stockade is live** (#219, #220, #221): 8 rooms and Bruegal (20%), six quests, the entrance in Elwynn from level 15, room pictures of the client at 45% brightness, 10 stones a boss here and in the Deadmines. [Plan and decisions](../evidence/dungeons-2026-12-24/stockade-plan.md).
- **The battle is live** (owner 2026-12-25): everybody acts at once, x1 is one second for a second. Merged as #225; #223 (the 2 s turn) is closed, it was inside. [Numbers and reasons](../evidence/live-battle-2026-12-25/README.md). What a new session must know:
  - `CLASSIC.TURN_SECONDS` 0.5 (`B.TURN_SEC`), `ROUND_SECONDS` 6 (`B.ROUND_SEC`), 12 turns a round. The engine still goes by turns of half a second; every event carries its battle second `at`, a cast and a channel also `end`.
  - The display (`playBattle`, `script-06/170`) steps the engine a little ahead and shows the parts of all fighters on one clock `now`; the pause stops the clock; the dead are cut off (`down`). There is no turn queue, `battlePace`, `playTurn` or dimmed skill bar any more: the bar is always the main hero's.
  - A cast runs over the turns of the others: `castHold`, `castRun`, `castReady`, `castElse`, `castCut` (`script-05/130`). Every new class branch that casts goes through `use`.
  - The run to a ranged hero is in yards (`APPROACH`, `setOff`, `runRate`, `script-05/160`): `e.approach` is the seconds of running left; slows stretch it, roots and stuns stop it, Blink gives 20 yards (`e.gap`), range talents add `h.reach`.
  - A ranged hero's retreat (`runFrom`, `distanceTurn`, `runTurn`, `script-05/160`): he runs 7 yards a second and does nothing meanwhile (`u.running`); from rooted, stunned or sleeping enemies the whole 25 yards, from slowed ones only the hunter (12 yards); a feared enemy runs away by itself. `pinned` is «cannot move», `heldByHeroes` also counts slows.
  - In turns: hero and pet cooldowns, enemy `atk`. In rounds of 6 s: hero `atk` and `healPow`, enemy cooldowns, effects with `turns`, the enrage. Texts and tests count seconds, never turns (`N * 2 / B.TURN_SEC`).
  - `?testspeed=256` is now really 256 times: a test that looks at the screen takes 8-32.
- **The battle screen is calmer** (owner 2026-12-25; [decisions, bugs, frame rates](../evidence/calm-battle-2026-12-25/README.md)). What a new session must know:
  - No action banner. The main hero's cast bar is `#cast` above the skill bar, with the portrait of the target; companions have no cast bars. The red ring is his target, arrows come only from enemies on him, effect icons are over him and his target.
  - Numbers and flashes are only his, his pet's and those on him (`isMine`, `script-06/130`); the effects of the others are drawn soft (`fxDo(fn, own)`, `fx.soft` in `src/core/spell-fx.js`). A browser test must wait for the main hero's numbers.
  - The engine runs ahead of the screen: what the screen shows comes from the snapshot of its second (`seenShot`, `seen`), never from the live state.
  - Tokens are painted once a frame (`paintTokens`). The live log keeps the last 100 lines, the whole log is in the results window.
  - A browser test that looks inside a fight takes `?testspeed=4`-`8` (the x4/x8 button multiplies it): at 16-32 a slow CI machine sees the fight already over. To check, throttle the page with CDP `Emulation.setCPUThrottlingRate` 4.
  - No frame rate lock: the owner wants smoothness. A desktop at x8 still had 22% of frames over 34 ms without a video card.
- What a new session must know:
  - Shared parts are the chapter «ОБЩИЕ ДЕТАЛИ ИНТЕРФЕЙСА» of `src/styles.css`; `scripts/test_ui_parts.cjs` stops a window that brings its own look. Where each part lives: [source-map.md](../source-map.md).
  - The dark stone of all windows (`--ui-wall`, `scripts/build_window_stone.py`) is approved by the owner in this tone: do not change it.
  - The game shows 3x copies of the 1.12 textures: `src/assets/ui/sharp`, `src/assets/talents/sharp`, `src/assets/icons/sharp` (portraits only), made by `scripts/sharpen_ui_textures.py` with the tool of the maps. A new texture, enemy or class icon needs its copy: the build stops without it. Slices of `border-image` are 3x the 1.12 numbers.
  - Creation: race, class, then «Внешность и имя» (gender and five looks); the Horde is shown and answers «в разработке». Test: `scripts/test_hero_creation_browser.py`.
  - Checked by eye in Chromium only, 320 to 1366 wide, upright and on the side. Safari was not available.
- Owner's decisions not to propose again: no warning before a fight with little health; no hero, party or pet frames in battle; the look of the battle field stays; no emoji; the small boss frame on phones; «Характеристики» window as it is.
- **Owner's rule: every check of experience and levelling takes at least three runs of each dungeon and its quests** (`sim_zone_balance.cjs`, `--runs 3` by default). Experience is 100% of Classic (`XP_GAIN` 1).
- A synthetic save of level 10+ in the hero build needs `hardcoreTold: true`, or the hint covers the page.
- Run all Node tests with `node scripts/run_node_tests.cjs`; a browser test of `index.html` or `arms-hero.html` serves it through `scripts/browser_test_page.py`. Python browser tests in the cloud: a venv with `playwright==<the Node version>`; `test_entry_preview.py` needs `build_entry_preview.py` first. Tests that measure real time fail when the machine is busy: run them alone before calling them broken.
- `lib_engine_load.cjs` resolves sources from the current folder: to measure another worktree, run node **from inside it**. Measure balance with `outfit: 0`, otherwise the heroes are undressed.
- A new zone or dungeon without sound fails `scripts/test_battle_sound_tables.cjs`; the order is PLAN rule 12. A new interface icon goes to `UI_ICON` (`script-06/100`), a new effect name to the list in `script-06/230`, a new ability needs a recipe in `SKILL_FX`.

### Next

1. Bugs from the owner's play — first.
   - **The PR of health and mana outside battle**: open and merge only on the owner's word.
   - Smoothness of the battle (owner 2026-12-25: «чтобы не дергалось и плавно было»): #231 is live; next, measure the places of the tokens less often (`getBoundingClientRect` took about 1 s of 6 on a desktop at x8), a separate PR with the frame rates before and after.
2. After the new Deadmines (live, #224 and #230), measure the dungeons again (`sim_zone_balance.cjs`).
3. **The Deadmines again** is live: PR 1 (four rooms of five elites and six bosses with their Classic neighbours, VMaNGOS data, faces, room pictures) is live (#224); PR 2 is quests 167, 168, 2040 given in Moonbrook, the bandanas of 214 inside, and three interface fixes (equal buttons of the results, empty slots of the bag, why food does not go into a slot): merged as #230. The run is harder than the first targets; the owner keeps it («для первого инста это норм») ([decisions and numbers](../evidence/deadmines-2026-12-25/README.md)).
4. Melee damage of the other enemies from VMaNGOS (PLAN Х31), a separate decision of the owner.
5. Item effects «Если на персонаже» (Э8, Ф4): [stat-01-design](../stat-01-design-2026-12-12.md), rows 15–16. The leftovers of the interface: PLAN Х44.

### Open owner questions

- The rogue and the cat stay behind the enemy while they strike from there: keep?
- The «rest» of Classic (double kill experience after an inn): make it?
2. Teleport: Stormwind needs a Rune of Teleportation (17031) in Classic — skip or charge?
3. Redridge and Westfall harder after the Classic skills (ESK2 a, д) — accept as Classic or look in balance (item 6).
4. Since the fallen come back with 50%, the second rest (mage's water, food) adds almost nothing in the runs (evidence, last section): keep as is?
5. Still open: PLAN Х24, Х25.

## 2026-12-25 (before the calmer battle screen)

### State (2026-12-25)

- **The Stockade is live** (#219, #220, #221): 8 rooms and Bruegal (20%), six quests, the entrance in Elwynn from level 15, room pictures of the client at 45% brightness, 10 stones a boss here and in the Deadmines. [Plan and decisions](../evidence/dungeons-2026-12-24/stockade-plan.md).
- **The battle is live** (owner 2026-12-25): everybody acts at once, x1 is one second for a second. Merged as #225; #223 (the 2 s turn) is closed, it was inside. [Numbers and reasons](../evidence/live-battle-2026-12-25/README.md). What a new session must know:
  - `CLASSIC.TURN_SECONDS` 0.5 (`B.TURN_SEC`), `ROUND_SECONDS` 6 (`B.ROUND_SEC`), 12 turns a round. The engine still goes by turns of half a second; every event carries its battle second `at`, a cast and a channel also `end`.
  - The display (`playBattle`, `script-06/170`) steps the engine a little ahead and shows the parts of all fighters on one clock `now`; the pause stops the clock; the dead are cut off (`down`). There is no turn queue, `battlePace`, `playTurn` or dimmed skill bar any more: the bar is always the main hero's.
  - A cast runs over the turns of the others: `castHold`, `castRun`, `castReady`, `castElse`, `castCut` (`script-05/130`). Every new class branch that casts goes through `use`.
  - The run to a ranged hero is in yards (`APPROACH`, `setOff`, `runRate`, `script-05/160`): `e.approach` is the seconds of running left; slows stretch it, roots and stuns stop it, Blink gives 20 yards (`e.gap`), range talents add `h.reach`.
  - A ranged hero's retreat (`runFrom`, `distanceTurn`, `runTurn`, `script-05/160`): he runs 7 yards a second and does nothing meanwhile (`u.running`); from rooted, stunned or sleeping enemies the whole 25 yards, from slowed ones only the hunter (12 yards); a feared enemy runs away by itself. `pinned` is «cannot move», `heldByHeroes` also counts slows.
  - In turns: hero and pet cooldowns, enemy `atk`. In rounds of 6 s: hero `atk` and `healPow`, enemy cooldowns, effects with `turns`, the enrage. Texts and tests count seconds, never turns (`N * 2 / B.TURN_SEC`).
  - `?testspeed=256` is now really 256 times: a test that looks at the screen takes 8-32.
- What a new session must know:
  - Shared parts are the chapter «ОБЩИЕ ДЕТАЛИ ИНТЕРФЕЙСА» of `src/styles.css`; `scripts/test_ui_parts.cjs` stops a window that brings its own look. Where each part lives: [source-map.md](../source-map.md).
  - The dark stone of all windows (`--ui-wall`, `scripts/build_window_stone.py`) is approved by the owner in this tone: do not change it.
  - The game shows 3x copies of the 1.12 textures: `src/assets/ui/sharp`, `src/assets/talents/sharp`, `src/assets/icons/sharp` (portraits only), made by `scripts/sharpen_ui_textures.py` with the tool of the maps. A new texture, enemy or class icon needs its copy: the build stops without it. Slices of `border-image` are 3x the 1.12 numbers.
  - Creation: race, class, then «Внешность и имя» (gender and five looks); the Horde is shown and answers «в разработке». Test: `scripts/test_hero_creation_browser.py`.
  - Checked by eye in Chromium only, 320 to 1366 wide, upright and on the side. Safari was not available.
- Owner's decisions not to propose again: no hero, party or pet frames in battle; the look of the battle field stays; no emoji; the small boss frame on phones; «Характеристики» window as it is.
- **Owner's rule: every check of experience and levelling takes at least three runs of each dungeon and its quests** (`sim_zone_balance.cjs`, `--runs 3` by default). Experience is 100% of Classic (`XP_GAIN` 1).
- A synthetic save of level 10+ in the hero build needs `hardcoreTold: true`, or the hint covers the page.
- Run all Node tests with `node scripts/run_node_tests.cjs`; a browser test of `index.html` or `arms-hero.html` serves it through `scripts/browser_test_page.py`. Python browser tests in the cloud: a venv with `playwright==<the Node version>`; `test_entry_preview.py` needs `build_entry_preview.py` first. Tests that measure real time fail when the machine is busy: run them alone before calling them broken.
- `lib_engine_load.cjs` resolves sources from the current folder: to measure another worktree, run node **from inside it**. Measure balance with `outfit: 0`, otherwise the heroes are undressed.
- A new zone or dungeon without sound fails `scripts/test_battle_sound_tables.cjs`; the order is PLAN rule 12. A new interface icon goes to `UI_ICON` (`script-06/100`), a new effect name to the list in `script-06/230`, a new ability needs a recipe in `SKILL_FX`.

### Next

1. Bugs from the owner's play — first.
2. **The PR of the honest retreat** (branch `claude/live-battle`): merge only on the owner's word with green checks. After the new Deadmines are merged, measure the dungeons again (`sim_zone_balance.cjs`).
   - **Another chat gets the full check of the battle and a calmer interface** (owner 2026-12-25: «чтобы не овервелмило»). Where it is crowded and which files own it: [live battle](../evidence/live-battle-2026-12-25/README.md), «Для чата об интерфейсе боя».
3. **The Deadmines again**, branch `claude/deadmines-redo`: PR 1 (four rooms of five elites and six bosses with their Classic neighbours, VMaNGOS data, faces, room pictures) is live (#224); PR 2 is quests 167, 168, 2040 given in Moonbrook, the bandanas of 214 inside, and three interface fixes (equal buttons of the results, empty slots of the bag, why food does not go into a slot): ready, waits for the owner's word. The run is harder than the first targets; the owner keeps it («для первого инста это норм») ([decisions and numbers](../evidence/deadmines-2026-12-25/README.md)).
4. Melee damage of the other enemies from VMaNGOS (PLAN Х31), a separate decision of the owner.
5. Item effects «Если на персонаже» (Э8, Ф4): [stat-01-design](../stat-01-design-2026-12-12.md), rows 15–16. The leftovers of the interface: PLAN Х44.

### Open owner questions

- The rogue and the cat stay behind the enemy while they strike from there: keep?
- The «rest» of Classic (double kill experience after an inn): make it?
1. Melon Juice (1205, level 15) and the tiers from 25: Russian text and icons from Wowhead are needed to sell them.
2. Teleport: Stormwind needs a Rune of Teleportation (17031) in Classic — skip or charge?
3. Redridge and Westfall harder after the Classic skills (ESK2 a, д) — accept as Classic or look in balance (item 6).
4. Since the fallen come back with 50%, the second rest (mage's water, food) adds almost nothing in the runs (evidence, last section): keep as is?
5. Still open: PLAN Х24, Х25.

## 2026-12-25 (the 2 s turn, before the live battle)

- **A turn is 2 seconds instead of 6** (owner 2026-12-25: «да, доводи ход 2 с до PR»): branch `claude/short-turns`, its PR waits for the owner's word. `CLASSIC.TURN_SECONDS` 2, `ROUND_SECONDS` 6 (`B.TURN_SEC`, `B.ROUND_SEC`). [Numbers and reasons](../evidence/short-turns-2026-12-25/README.md). What a new session must know:
  - A cast longer than the turn runs over the turns of the others: `castHold`, `castRun`, `castReady`, `castElse`, `castCut` (`script-05/130`); events `cast` (start), then `skill` with `held` at the end. Every new class branch that casts goes through `use`.
  - Channel ticks come in the hero's own turns, before the `act` event; the display puts each at its second (`script-06/170` turnPlay).
  - In turns: hero and pet cooldowns, enemy `atk`, pet damage. In rounds of 6 s: hero `atk` and `healPow`, enemy cooldowns, effects with `turns`, the enrage of a battle, the Polygon history. Texts show seconds only.
  - A warrior keeps rage for a strong ready ability (`big`, `bigRage`, `script-05/220`): rage comes in small portions now.
- x1 is no longer real time: the display goes as many times faster as there are fighters taking turns (`battlePace`, `script-06/230`); a browser test that measures seconds must divide by it.

## 2026-12-25 (before the short turns)

### State (2026-12-25)

- **The Stockade is live** (#219, #220, #221): 8 rooms and Bruegal (20%), six quests, the entrance in Elwynn from level 15, room pictures of the client at 45% brightness, 10 stones a boss here and in the Deadmines. [Plan and decisions](../evidence/dungeons-2026-12-24/stockade-plan.md).
- **The battle does not feel like WoW** (owner 2026-12-25), measured in [battle-feel](../evidence/battle-feel-2026-12-25.md): a monster dies before it can answer, because a hero acts 6 seconds in a row. The pace of the display and the damage of two monsters are fixed in the pace PR (branch `claude/fervent-bardeen-63l449`). The short turns are the current task, in a chat of their own.
- x1 is no longer real time: the display goes as many times faster as there are fighters taking turns (`battlePace`, `script-06/230`); a browser test that measures seconds must divide by it.
- What a new session must know:
  - Shared parts are the chapter «ОБЩИЕ ДЕТАЛИ ИНТЕРФЕЙСА» of `src/styles.css`; `scripts/test_ui_parts.cjs` stops a window that brings its own look. Where each part lives: [source-map.md](../source-map.md).
  - The dark stone of all windows (`--ui-wall`, `scripts/build_window_stone.py`) is approved by the owner in this tone: do not change it.
  - The game shows 3x copies of the 1.12 textures: `src/assets/ui/sharp`, `src/assets/talents/sharp`, `src/assets/icons/sharp` (portraits only), made by `scripts/sharpen_ui_textures.py` with the tool of the maps. A new texture, enemy or class icon needs its copy: the build stops without it. Slices of `border-image` are 3x the 1.12 numbers.
  - Creation: race, class, then «Внешность и имя» (gender and five looks); the Horde is shown and answers «в разработке». Test: `scripts/test_hero_creation_browser.py`.
  - Checked by eye in Chromium only, 320 to 1366 wide, upright and on the side. Safari was not available.
- Owner's decisions not to propose again: no hero, party or pet frames in battle; the look of the battle field stays; no emoji; the small boss frame on phones; «Характеристики» window as it is.
- **Owner's rule: every check of experience and levelling takes at least three runs of each dungeon and its quests** (`sim_zone_balance.cjs`, `--runs 3` by default). Experience is 100% of Classic (`XP_GAIN` 1).
- A synthetic save of level 10+ in the hero build needs `hardcoreTold: true`, or the hint covers the page.
- Run all Node tests with `node scripts/run_node_tests.cjs`; a browser test of `index.html` or `arms-hero.html` serves it through `scripts/browser_test_page.py`. Python browser tests in the cloud: a venv with `playwright==<the Node version>`; `test_entry_preview.py` needs `build_entry_preview.py` first. Tests that measure real time fail when the machine is busy: run them alone before calling them broken.
- `lib_engine_load.cjs` resolves sources from the current folder: to measure another worktree, run node **from inside it**. Measure balance with `outfit: 0`, otherwise the heroes are undressed.
- A new zone or dungeon without sound fails `scripts/test_battle_sound_tables.cjs`; the order is PLAN rule 12. A new interface icon goes to `UI_ICON` (`script-06/100`), a new effect name to the list in `script-06/230`, a new ability needs a recipe in `SKILL_FX`.

### Next

1. Bugs from the owner's play — first.
2. **Short turns** of about 1.5–2 s: chapter 4 of [battle-feel](../evidence/battle-feel-2026-12-25.md). A trial fight and numbers go to the owner before any merge.
3. **The Deadmines again**: room pictures from the client model at 45%, the run's composition (questions 1–3 in [dungeons](../evidence/dungeons-2026-12-24.md)).
4. Melee damage of the other enemies from VMaNGOS (PLAN Х31), a separate decision of the owner.
5. Item effects «Если на персонаже» (Э8, Ф4): [stat-01-design](../stat-01-design-2026-12-12.md), rows 15–16. The leftovers of the interface: PLAN Х44.

### Open owner questions

- The «rest» of Classic (double kill experience after an inn): make it?
1. Melon Juice (1205, level 15) and the tiers from 25: Russian text and icons from Wowhead are needed to sell them.
2. Teleport: Stormwind needs a Rune of Teleportation (17031) in Classic — skip or charge?
3. Redridge and Westfall harder after the Classic skills (ESK2 a, д) — accept as Classic or look in balance (item 6).
4. Since the fallen come back with 50%, the second rest (mage's water, food) adds almost nothing in the runs (evidence, last section): keep as is?
5. Still open: PLAN Х24, Х25.

## 2026-12-24 (night, the interface and the start of the Stockade)

### State (2026-12-24, night)

- **The interface in one WoW Classic 1.12 look is PR #211** (PLAN «Сейчас» item 0, parts 1–9; rule 16). The owner approved merging it as one pull request (2026-12-24). It was reviewed first: 15 findings fixed, small leftovers are PLAN Х44. Game rules, ids and save keys are unchanged. New save fields: `hero.gender`, `hero.look` (`'female-2'`), `speed`; old saves open as before.
- What a new session must know:
  - Shared parts are the chapter «ОБЩИЕ ДЕТАЛИ ИНТЕРФЕЙСА» of `src/styles.css`; `scripts/test_ui_parts.cjs` stops a window that brings its own look. Where each part lives: [source-map.md](../source-map.md).
  - The dark stone of all windows (`--ui-wall`, `scripts/build_window_stone.py`) is approved by the owner in this tone: do not change it.
  - The game shows 3x copies of the 1.12 textures: `src/assets/ui/sharp`, `src/assets/talents/sharp`, `src/assets/icons/sharp` (portraits only), made by `scripts/sharpen_ui_textures.py` with the tool of the maps. A new texture, enemy or class icon needs its copy: the build stops without it. Slices of `border-image` are 3x the 1.12 numbers.
  - Creation: race, class, then «Внешность и имя» (gender and five looks); the Horde is shown and answers «в разработке». Test: `scripts/test_hero_creation_browser.py`.
  - Checked by eye in Chromium only, 320 to 1366 wide, upright and on the side. Safari was not available.
- Owner's decisions not to propose again: no hero, party or pet frames in battle; the look of the battle field stays; no emoji; the small boss frame on phones; «Характеристики» window as it is.
- **The Stockade is in work** (owner 2026-12-24, the ban is lifted). The owner's decisions are at the top of the [plan](../evidence/dungeons-2026-12-24/stockade-plan.md). PR 1 (dungeons on `DUNGEONS` data, the game unchanged) is on branch `claude/fervent-bardeen-63l449`, not opened, waits for the owner's «да». The room pictures for the fights are shown, not in the game yet ([render](../evidence/dungeon-render-2026-12-24/README.md)). Next: PR 2 (enemies, skills, weapons, loot, sounds, rooms, pictures, portraits, 10 stones a boss here and in the Deadmines, balance), then PR 3 (quests, the entrance at Stormwind gates from level 15).
- **Owner's rule: every check of experience and levelling takes at least three runs of each dungeon and its quests** (`sim_zone_balance.cjs`, `--runs 3` by default). Experience is 100% of Classic (`XP_GAIN` 1).
- A synthetic save of level 10+ in the hero build needs `hardcoreTold: true`, or the hint covers the page.
- Run all Node tests with `node scripts/run_node_tests.cjs`; a browser test of `index.html` or `arms-hero.html` serves it through `scripts/browser_test_page.py`. Python browser tests in the cloud: a venv with `playwright==<the Node version>`; `test_entry_preview.py` needs `build_entry_preview.py` first. Tests that measure real time fail when the machine is busy: run them alone before calling them broken.
- `lib_engine_load.cjs` resolves sources from the current folder: to measure another worktree, run node **from inside it**. Measure balance with `outfit: 0`, otherwise the heroes are undressed.
- A new zone or dungeon without sound fails `scripts/test_battle_sound_tables.cjs`; the order is PLAN rule 12. A new interface icon goes to `UI_ICON` (`script-06/100`), a new effect name to the list in `script-06/230`, a new ability needs a recipe in `SKILL_FX`.

### Next

1. Bugs from the owner's play — first.
2. The interface: #211 is merged. The computer layout is PR #215 (PLAN «Сейчас» item 0; chapter «КОМПЬЮТЕР» of `styles-29.css`), approved by the owner to go live after Dun Morogh PR 3 (#216). Then the small leftovers, PLAN Х44. Later the findings of the night report: enemy damage in the log and banner (Б2, Б4), «Герой» shows the old strength, agility and intellect (Б3), new skills are not shown at 10 (Б5), melee damage of enemies from VMaNGOS (Г1).
3. Item effects «Если на персонаже» (Э8, Ф4): [stat-01-design](../stat-01-design-2026-12-12.md), rows 15–16. Owner rule: reuse the windows the game already has.
4. Classic dungeons by level, each with its bosses, loot and sounds; first the list and the check of unobtainable items. The Stockade (22–30) is what Classic itself has for the 25–31 hole.

### Open owner questions

- The «rest» of Classic (double kill experience after an inn): make it?
- Summoning stones in a dungeon run: only 1% per enemy (0.11 a run), the vendor sells them for the loot (up to 133 a run). Proposed: 1 stone from every boss; the rule of 16 November gives none for repeats.
1. Melon Juice (1205, level 15) and the tiers from 25: Russian text and icons from Wowhead are needed to sell them.
2. Teleport: Stormwind needs a Rune of Teleportation (17031) in Classic — skip or charge?
3. Redridge and Westfall harder after the Classic skills (ESK2 a, д) — accept as Classic or look in balance (item 6).
4. Since the fallen come back with 50%, the second rest (mage's water, food) adds almost nothing in the runs (evidence, last section): keep as is?
5. Still open: PLAN Х24, Х25.

## 2026-12-24 (evening, experience and the start of the interface)

### State (2026-12-24, evening)

- **The interface moves to one WoW Classic 1.12 look** (PLAN «Сейчас» item 0, rule 16; owner 2026-12-24 «влито, начинай», mock-ups approved). Part 1 (branch `claude/fervent-euler-i1qxuf`): one button `.btn`/`.go`, tab `.ui-tab`, cross `.ui-close`, bar `.ui-bar` and two fonts in the chapter «ОБЩИЕ ДЕТАЛИ ИНТЕРФЕЙСА» of `src/styles.css`; the old looks are deleted from the window styles and from the css inside scripts; `scripts/test_ui_parts.cjs` stops a window from restyling them. Logic, ids and save are unchanged. Next: window frames and choice cards, then the equipment window and the bag (cells only for the items, «11 / 80»; the consumable picker must count without the worn items).

- **Night play check** ([report](../evidence/night-play-2026-12-24.md)) and **levelling 1–40** ([report](../evidence/leveling-1-40-2026-12-24.md)). Done by the owner's «да»: the Deadmines quest no longer turns the party's experience into `NaN` (`recordQuestVictory`); a solo quest and an ambush start with 1–2 enemies, «Хардкор» in «Ещё» makes it 1–3 (`soloPack`, `S.hardcore`), one hint from level 10 (`hardcoreHint`, `script-06/350`). A synthetic save of level 10+ in the hero build needs `hardcoreTold: true`, or the hint covers the page.

- **Experience (#210, merged)** ([report](../evidence/leveling-1-40-2026-12-24.md), part 1): the Classic curve was right; the hero lagged because the game has 2–4 times fewer quests per level than the whole Classic world (of its own zones it has 312 of 415 quests to level 40, 74% of their experience; the largest part left out is 42 capital errands), ordinary elites of quests gave single experience and discovering places gave none. Now: ×2 by the Classic rank (`foeKill`), 119 places give their Classic experience once (`area` in the zone files, `explored` in the save). Experience is 100% of Classic by the owner's word (`XP_GAIN` 1, the temporary +10% is removed); +20% and a softer curve after 25 were measured and not taken («инсты все вырулят»). **Owner's rule: every check of experience and levelling takes at least three runs of each dungeon and its quests** (`sim_zone_balance.cjs`, `--runs 3` by default). The Deadmines, Stockade, Gnomeregan, Monastery and Downs, three runs each with their quests, close the gap; until they exist 989 enemies are missing at 36–40. Make a dungeon together with its quests: they are half of its experience (the Deadmines lack 167, 168 and 2040). «Следующий бой» after a victory while goals are left (`questNextFight`). Route check: `node scripts/sim_zone_balance.cjs --route`. A new zone: give its places their `area`, run `scripts/explore_areas.py`.

- **The night task is done and merged: #204 (Loch Modan), #205 (quests checked against the database), #206 (Arathi), #207 (Stranglethorn; also the health in the battle card, `hpOf`).**
- **Merged (#208)** (owner 2026-12-24: «вернем как в классике все»): goal counts and drop chances of Classic (`drop`, `questGoalHits`), all XP +10% (removed in #210). Missing enemies 1853 → 762, the rest waits for new zones and dungeons ([evidence](../evidence/classic-quest-goals-2026-12-24.md)). Merged (#209): one item from several kinds of enemies (`also`, quest 470).
- Quest machine: fight + pick-up in one quest, guarded chests fought by the party, waves at one place (`escort.stay`), enemy totems as targets; enemies of waves and guards have their own Classic levels ([evidence](../evidence/stranglethorn-2026-12-24.md)).
- **All 253 quests are checked against the 1.12 database** ([evidence](../evidence/quest-check-2026-12-24.md)), 162 fixed. Money, XP, levels and rewards come from `scripts/quest_numbers.py`; the build stops when a quest level differs from Classic. An enemy of a quest fight has its own Classic level (`foeLevel`).
- Owner's answers of 2026-12-24: the PLAN journal. The Stockade is made by the owner in another chat: do not touch.
- Consumables (#203) are merged.
- **Sounds of all places** ([evidence](../evidence/zone-sounds-2026-12-24.md)): Hillsbrad, Alterac and Tirisfal have ambience and music, seven enemies got their lost weapons back; every Classic track of a mood is in (29 files); Mr. Smite sounds as a scimitar, two axes, a hammer (`steps`, `foeArms`). Merged and live (#201). A new zone or dungeon without sound fails `scripts/test_battle_sound_tables.cjs`; the order is PLAN rule 12, step 5.
- **Tests are faster** ([evidence](../evidence/test-speed-2026-12-24.md)): run all Node tests with `node scripts/run_node_tests.cjs`; a browser test of `index.html` or `arms-hero.html` serves it through `scripts/browser_test_page.py`, never from `preview/` itself.
- Merged since: vendor and money (#193), map, battle sound and Protection (#194), fight rules by Classic (#195–#198), the check that abilities are heard (#199), small fixes (#200, [evidence](../evidence/small-fixes-2026-12-24.md)).
- Merged: class features — dungeon (#186), battle (#187), the paladin's aura (#188); spell effects (#190: `src/core/spell-fx.js`, `script-06/150`; a new ability needs a recipe in `SKILL_FX`). spell sounds, class numbers and logic (#189).
- **Class numbers and logic** ([audit](../evidence/class-audit-2026-12-23.md), [what changed](../evidence/class-numbers-2026-12-23.md)): 1082 ranks agree with VMaNGOS 1.12; stunned or unarmed heroes do not parry, movement slows take no turns, priest and paladin in Classic seconds, Disarm −60%, runners are hamstrung, Fury has no invented speed, Shadowmeld only before combat. Test: `scripts/test_battle_logic.cjs`.
- **Loot of the ordinary enemies** (LOOT-05, [evidence](../evidence/world-loot-2026-12-23.md)): Classic tables of 145 enemies, random suffixes; merged (#192). Weapon, ambience and music files for chat Б came with it: `scripts/data/classic-battle-sounds.json`.
- The warrior loses most fights against two enemies at 11–20 in quest gear: the weapon is twice weaker than a green one. Owner: wait for the loot, do not touch the numbers. The loot adds 0–16 points and one green weapon per run: the vendor helps at 10–12 only; with the Deadmines gear Arms and Fury win 63–67% at 20 (Protection 30%).
- **Vendor and money** (LOOT-04, [evidence](../evidence/vendor-money-2026-12-23.md)): prices, quest money and enemy coins are Classic 1.12; the gacha is no priority; a hard time is solved by farming dungeons (owner 2026-12-23).
- Icons for the feature chat are in `src/assets/icons`: `spell_holy_resurrection`, `ability_druid_travelform`, `spell_nature_timestop`.
- `lib_engine_load.cjs` resolves sources from the current folder: to measure another worktree, run node **from inside it**. Measure balance with `outfit: 0`, otherwise the heroes are undressed.
- Python browser tests in the cloud: a venv with `playwright==<the Node version>`; `test_entry_preview.py` needs `build_entry_preview.py` first. `test_battle_turn_seconds_browser.py` alone: 1 of 4 runs failed on the enemy cast at x4 and then passed (random fight).
- A new interface icon goes to `UI_ICON` (`script-06/100`), a new effect name to the list in `script-06/230`; Rebirth stays out of the game.

### Next

1. Bugs from the owner's play — first.
2. The interface, part by part (PLAN «Сейчас» item 0), each part a PR with «было → стало» for the owner. Later the findings of the night report: enemy damage in the log and banner (Б2, Б4), «Герой» shows the old strength, agility and intellect (Б3), new skills are not shown at 10 (Б5), melee damage of enemies from VMaNGOS (Г1).
3. Item effects «Если на персонаже» (Э8, Ф4): [stat-01-design](../stat-01-design-2026-12-12.md), rows 15–16. Owner rule: reuse the windows the game already has.
4. Classic dungeons by level, each with its bosses, loot and sounds; first the list and the check of unobtainable items. The Stockade (22–30) is what Classic itself has for the 25–31 hole.

### Open owner questions

- The «rest» of Classic (double kill experience after an inn): make it?
- Summoning stones in a dungeon run: only 1% per enemy (0.11 a run), the vendor sells them for the loot (up to 133 a run). Proposed: 1 stone from every boss; the rule of 16 November gives none for repeats.
0. What in the look of the battle bothers most: background, tokens, target lines, icons above them or the bottom panel? Asked 2026-12-23, no answer.
1. Melon Juice (1205, level 15) and the tiers from 25: Russian text and icons from Wowhead are needed to sell them.
2. Teleport: Stormwind needs a Rune of Teleportation (17031) in Classic — skip or charge?
3. Redridge and Westfall harder after the Classic skills (ESK2 a, д) — accept as Classic or look in balance (item 6).
4. Since the fallen come back with 50%, the second rest (mage's water, food) adds almost nothing in the runs (evidence, last section): keep as is?
5. Still open: PLAN Х24, Х25.

## 2026-12-24 (day, Classic quest goals)

### State (2026-12-24, day)

- **The night task is done and merged: #204 (Loch Modan), #205 (quests checked against the database), #206 (Arathi), #207 (Stranglethorn; also the health in the battle card, `hpOf`).**
- **Merged (#208)** (owner 2026-12-24: «вернем как в классике все»): goal counts and drop chances of Classic (`drop`, `questGoalHits`), all XP +10% (`XP_GAIN`, temporary by the owner's decision: measure again when there are more zones). Missing enemies 1853 → 762, the rest waits for new zones and dungeons ([evidence](../evidence/classic-quest-goals-2026-12-24.md)). The branch `claude/quest-three-oozes`: one item from several kinds of enemies (`also`, quest 470), a PR. Then come XP changes from another chat, bugs and a new interface.
- Quest machine: fight + pick-up in one quest, guarded chests fought by the party, waves at one place (`escort.stay`), enemy totems as targets; enemies of waves and guards have their own Classic levels ([evidence](../evidence/stranglethorn-2026-12-24.md)).
- **All 253 quests are checked against the 1.12 database** ([evidence](../evidence/quest-check-2026-12-24.md)), 162 fixed. Money, XP, levels and rewards come from `scripts/quest_numbers.py`; the build stops when a quest level differs from Classic. An enemy of a quest fight has its own Classic level (`foeLevel`).
- Owner's answers of 2026-12-24: the PLAN journal. The Stockade is made by the owner in another chat: do not touch.
- Consumables (#203) are merged.
- **Sounds of all places** ([evidence](../evidence/zone-sounds-2026-12-24.md)): Hillsbrad, Alterac and Tirisfal have ambience and music, seven enemies got their lost weapons back; every Classic track of a mood is in (29 files); Mr. Smite sounds as a scimitar, two axes, a hammer (`steps`, `foeArms`). Merged and live (#201). A new zone or dungeon without sound fails `scripts/test_battle_sound_tables.cjs`; the order is PLAN rule 12, step 5.
- **Tests are faster** ([evidence](../evidence/test-speed-2026-12-24.md)): run all Node tests with `node scripts/run_node_tests.cjs`; a browser test of `index.html` or `arms-hero.html` serves it through `scripts/browser_test_page.py`, never from `preview/` itself.
- Merged since: vendor and money (#193), map, battle sound and Protection (#194), fight rules by Classic (#195–#198), the check that abilities are heard (#199), small fixes (#200, [evidence](../evidence/small-fixes-2026-12-24.md)).
- Merged: class features — dungeon (#186), battle (#187), the paladin's aura (#188); spell effects (#190: `src/core/spell-fx.js`, `script-06/150`; a new ability needs a recipe in `SKILL_FX`). spell sounds, class numbers and logic (#189).
- **Class numbers and logic** ([audit](../evidence/class-audit-2026-12-23.md), [what changed](../evidence/class-numbers-2026-12-23.md)): 1082 ranks agree with VMaNGOS 1.12; stunned or unarmed heroes do not parry, movement slows take no turns, priest and paladin in Classic seconds, Disarm −60%, runners are hamstrung, Fury has no invented speed, Shadowmeld only before combat. Test: `scripts/test_battle_logic.cjs`.
- **Loot of the ordinary enemies** (LOOT-05, [evidence](../evidence/world-loot-2026-12-23.md)): Classic tables of 145 enemies, random suffixes; merged (#192). Weapon, ambience and music files for chat Б came with it: `scripts/data/classic-battle-sounds.json`.
- The warrior loses most fights against two enemies at 11–20 in quest gear: the weapon is twice weaker than a green one. Owner: wait for the loot, do not touch the numbers. The loot adds 0–16 points and one green weapon per run: the vendor helps at 10–12 only; with the Deadmines gear Arms and Fury win 63–67% at 20 (Protection 30%).
- **Vendor and money** (LOOT-04, [evidence](../evidence/vendor-money-2026-12-23.md)): prices, quest money and enemy coins are Classic 1.12; the gacha is no priority; a hard time is solved by farming dungeons (owner 2026-12-23).
- Icons for the feature chat are in `src/assets/icons`: `spell_holy_resurrection`, `ability_druid_travelform`, `spell_nature_timestop`.
- `lib_engine_load.cjs` resolves sources from the current folder: to measure another worktree, run node **from inside it**. Measure balance with `outfit: 0`, otherwise the heroes are undressed.
- Python browser tests in the cloud: a venv with `playwright==<the Node version>`; `test_entry_preview.py` needs `build_entry_preview.py` first. `test_battle_turn_seconds_browser.py` alone: 1 of 4 runs failed on the enemy cast at x4 and then passed (random fight).
- A new interface icon goes to `UI_ICON` (`script-06/100`), a new effect name to the list in `script-06/230`; Rebirth stays out of the game.

### Next

1. Bugs from the owner's play — first.
2. The branch `claude/quest-three-oozes` (470): the owner approved the merge after green CI (#209); then see how the Classic goals play.
3. Item effects «Если на персонаже» (Э8, Ф4): [stat-01-design](../stat-01-design-2026-12-12.md), rows 15–16. Owner rule: reuse the windows the game already has.
4. Classic dungeons by level, each with its bosses, loot and sounds; first the list and the check of unobtainable items. The Stockade (22–30) is what Classic itself has for the 25–31 hole.

### Open owner questions

0. What in the look of the battle bothers most: background, tokens, target lines, icons above them or the bottom panel? Asked 2026-12-23, no answer.
1. Melon Juice (1205, level 15) and the tiers from 25: Russian text and icons from Wowhead are needed to sell them.
2. Teleport: Stormwind needs a Rune of Teleportation (17031) in Classic — skip or charge?
3. Redridge and Westfall harder after the Classic skills (ESK2 a, д) — accept as Classic or look in balance (item 6).
4. Since the fallen come back with 50%, the second rest (mage's water, food) adds almost nothing in the runs (evidence, last section): keep as is?
5. Still open: PLAN Х24, Х25.

## 2026-12-24 (night, Arathi)

### State (2026-12-24, night, after Arathi)

- **Night task of the owner: zones, so that levelling has no gaps** — Loch Modan → the 25–31 hole in the old zones → Arathi → Stranglethorn. Several zones in a row are allowed for this night only (PLAN journal). Nothing is merged or published before the owner's «да».
- **Loch Modan (10–20)** is ready on the branch, PR open: 29 quests, 21 places, 24 enemies, sounds. Extra kills on the route 902 → 620; nothing is missing on levels 17–27. [Evidence](../evidence/loch-modan-2026-12-24.md): what is skipped and why.
- **The 25–31 hole in the old zones** is checked (commit `a6ba1fe`, branch `claude/zone-quests-25-31`): two quests added, nothing else fits; extra kills 620 → 600. [Evidence](../evidence/quest-hole-25-31-2026-12-24.md).
- **Arathi (30–40)** is ready (branch `claude/zone-arathi`): 24 quests, 19 places, 28 enemies, sounds; new enemy mechanics: totems, silence, Lightning Shield. Level 31 is closed, 28 (177) and 30 (323) stay, 35 is new (925). [Evidence](../evidence/arathi-2026-12-24.md).
- The branches lie one over another: Loch Modan (PR #204) → 25–31 → Arathi. Open the next PR only after the previous one is merged.
- Consumables (#203) are merged.
- **Sounds of all places** ([evidence](../evidence/zone-sounds-2026-12-24.md)): Hillsbrad, Alterac and Tirisfal have ambience and music, seven enemies got their lost weapons back; every Classic track of a mood is in (29 files); Mr. Smite sounds as a scimitar, two axes, a hammer (`steps`, `foeArms`). Merged and live (#201). A new zone or dungeon without sound fails `scripts/test_battle_sound_tables.cjs`; the order is PLAN rule 12, step 5.
- **Tests are faster** ([evidence](../evidence/test-speed-2026-12-24.md)): run all Node tests with `node scripts/run_node_tests.cjs`; a browser test of `index.html` or `arms-hero.html` serves it through `scripts/browser_test_page.py`, never from `preview/` itself.
- Merged since: vendor and money (#193), map, battle sound and Protection (#194), fight rules by Classic (#195–#198), the check that abilities are heard (#199), small fixes (#200, [evidence](../evidence/small-fixes-2026-12-24.md)).
- Merged: class features — dungeon (#186), battle (#187), the paladin's aura (#188); spell effects (#190: `src/core/spell-fx.js`, `script-06/150`; a new ability needs a recipe in `SKILL_FX`). spell sounds, class numbers and logic (#189).
- **Class numbers and logic** ([audit](../evidence/class-audit-2026-12-23.md), [what changed](../evidence/class-numbers-2026-12-23.md)): 1082 ranks agree with VMaNGOS 1.12; stunned or unarmed heroes do not parry, movement slows take no turns, priest and paladin in Classic seconds, Disarm −60%, runners are hamstrung, Fury has no invented speed, Shadowmeld only before combat. Test: `scripts/test_battle_logic.cjs`.
- **Loot of the ordinary enemies** (LOOT-05, [evidence](../evidence/world-loot-2026-12-23.md)): Classic tables of 145 enemies, random suffixes; merged (#192). Weapon, ambience and music files for chat Б came with it: `scripts/data/classic-battle-sounds.json`.
- The warrior loses most fights against two enemies at 11–20 in quest gear: the weapon is twice weaker than a green one. Owner: wait for the loot, do not touch the numbers. The loot adds 0–16 points and one green weapon per run: the vendor helps at 10–12 only; with the Deadmines gear Arms and Fury win 63–67% at 20 (Protection 30%).
- **Vendor and money** (LOOT-04, [evidence](../evidence/vendor-money-2026-12-23.md)): prices, quest money and enemy coins are Classic 1.12; the gacha is no priority; a hard time is solved by farming dungeons (owner 2026-12-23).
- Icons for the feature chat are in `src/assets/icons`: `spell_holy_resurrection`, `ability_druid_travelform`, `spell_nature_timestop`.
- `lib_engine_load.cjs` resolves sources from the current folder: to measure another worktree, run node **from inside it**. Measure balance with `outfit: 0`, otherwise the heroes are undressed.
- Python browser tests in the cloud: a venv with `playwright==<the Node version>`; `test_entry_preview.py` needs `build_entry_preview.py` first. `test_battle_turn_seconds_browser.py` alone: 1 of 4 runs failed on the enemy cast at x4 and then passed (random fight).
- A new interface icon goes to `UI_ICON` (`script-06/100`), a new effect name to the list in `script-06/230`; Rebirth stays out of the game.

### Next

1. Bugs from the owner's play — first.
2. The rest of the night task: Stranglethorn with 1041, 1042, 669, 670, 667 (PLAN «Что делаем сейчас», item 2). One PR per zone, in turn.
3. Item effects «Если на персонаже» (Э8, Ф4): [stat-01-design](../stat-01-design-2026-12-12.md), rows 15–16. Owner rule: reuse the windows the game already has.
4. Classic dungeons by level, each with its bosses, loot and sounds; first the list and the check of unobtainable items. The Stockade (22–30) is what Classic itself has for the 25–31 hole.

### Open owner questions

0. What in the look of the battle bothers most: background, tokens, target lines, icons above them or the bottom panel? Asked 2026-12-23, no answer.
1. Melon Juice (1205, level 15) and the tiers from 25: Russian text and icons from Wowhead are needed to sell them.
2. Teleport: Stormwind needs a Rune of Teleportation (17031) in Classic — skip or charge?
3. Redridge and Westfall harder after the Classic skills (ESK2 a, д) — accept as Classic or look in balance (item 6).
4. Since the fallen come back with 50%, the second rest (mage's water, food) adds almost nothing in the runs (evidence, last section): keep as is?
5. Still open: PLAN Х24, Х25.
6. Timed quests (257, 258 in Loch Modan): add a timer to the quest machine, or let them in without one, as `hb_moonshine` is now?
7. The merchant's stock (`build_vendor_goods.py` AREAS) has no vendors of Loch Modan and Arathi: add them?
8. WoW has no trogg portrait: the stone tooth is used. Fine?
9. XP of 31 old quests differs from Classic 1.12 (wiki typos, [list](../evidence/quest-hole-25-31-2026-12-24.md)): fix?
10. Arathi 696 needs chests guarded by elites (the machine has none): add this? Enemy totems cannot be broken: make them targets?
11. The «Пропавший дипломат» chain goes without its capital steps; the title of 236 is our translation. Fine?

## 2026-12-24 (night, Loch Modan)

### State (2026-12-24, night)

- **Night task of the owner: zones, so that levelling has no gaps** — Loch Modan → the 25–31 hole in the old zones → Arathi → Stranglethorn. Several zones in a row are allowed for this night only (PLAN journal). Nothing is merged or published before the owner's «да».
- **Loch Modan (10–20)** is ready on the branch, PR open: 29 quests, 21 places, 24 enemies, sounds. Extra kills on the route 902 → 620; nothing is missing on levels 17–27. [Evidence](../evidence/loch-modan-2026-12-24.md): what is skipped and why.
- Consumables (#203) are merged.
- **Sounds of all places** ([evidence](../evidence/zone-sounds-2026-12-24.md)): Hillsbrad, Alterac and Tirisfal have ambience and music, seven enemies got their lost weapons back; every Classic track of a mood is in (29 files); Mr. Smite sounds as a scimitar, two axes, a hammer (`steps`, `foeArms`). Merged and live (#201). A new zone or dungeon without sound fails `scripts/test_battle_sound_tables.cjs`; the order is PLAN rule 12, step 5.
- **Tests are faster** ([evidence](../evidence/test-speed-2026-12-24.md)): run all Node tests with `node scripts/run_node_tests.cjs`; a browser test of `index.html` or `arms-hero.html` serves it through `scripts/browser_test_page.py`, never from `preview/` itself.
- Merged since: vendor and money (#193), map, battle sound and Protection (#194), fight rules by Classic (#195–#198), the check that abilities are heard (#199), small fixes (#200, [evidence](../evidence/small-fixes-2026-12-24.md)).
- Merged: class features — dungeon (#186), battle (#187), the paladin's aura (#188); spell effects (#190: `src/core/spell-fx.js`, `script-06/150`; a new ability needs a recipe in `SKILL_FX`). spell sounds, class numbers and logic (#189).
- **Class numbers and logic** ([audit](../evidence/class-audit-2026-12-23.md), [what changed](../evidence/class-numbers-2026-12-23.md)): 1082 ranks agree with VMaNGOS 1.12; stunned or unarmed heroes do not parry, movement slows take no turns, priest and paladin in Classic seconds, Disarm −60%, runners are hamstrung, Fury has no invented speed, Shadowmeld only before combat. Test: `scripts/test_battle_logic.cjs`.
- **Loot of the ordinary enemies** (LOOT-05, [evidence](../evidence/world-loot-2026-12-23.md)): Classic tables of 145 enemies, random suffixes; merged (#192). Weapon, ambience and music files for chat Б came with it: `scripts/data/classic-battle-sounds.json`.
- The warrior loses most fights against two enemies at 11–20 in quest gear: the weapon is twice weaker than a green one. Owner: wait for the loot, do not touch the numbers. The loot adds 0–16 points and one green weapon per run: the vendor helps at 10–12 only; with the Deadmines gear Arms and Fury win 63–67% at 20 (Protection 30%).
- **Vendor and money** (LOOT-04, [evidence](../evidence/vendor-money-2026-12-23.md)): prices, quest money and enemy coins are Classic 1.12; the gacha is no priority; a hard time is solved by farming dungeons (owner 2026-12-23).
- Icons for the feature chat are in `src/assets/icons`: `spell_holy_resurrection`, `ability_druid_travelform`, `spell_nature_timestop`.
- `lib_engine_load.cjs` resolves sources from the current folder: to measure another worktree, run node **from inside it**. Measure balance with `outfit: 0`, otherwise the heroes are undressed.
- Python browser tests in the cloud: a venv with `playwright==<the Node version>`; `test_entry_preview.py` needs `build_entry_preview.py` first. `test_battle_turn_seconds_browser.py` alone: 1 of 4 runs failed on the enemy cast at x4 and then passed (random fight).
- A new interface icon goes to `UI_ICON` (`script-06/100`), a new effect name to the list in `script-06/230`; Rebirth stays out of the game.

### Next

1. Bugs from the owner's play — first.
2. The rest of the night task: the hole 25–31, Arathi, Stranglethorn (PLAN «Что делаем сейчас», item 2). One PR per zone, in turn.
3. Item effects «Если на персонаже» (Э8, Ф4): [stat-01-design](../stat-01-design-2026-12-12.md), rows 15–16. Owner rule: reuse the windows the game already has.
4. Classic dungeons by level, each with its bosses, loot and sounds; first the list and the check of unobtainable items. The Stockade (22–30) is what Classic itself has for the 25–31 hole.

### Open owner questions

0. What in the look of the battle bothers most: background, tokens, target lines, icons above them or the bottom panel? Asked 2026-12-23, no answer.
1. Melon Juice (1205, level 15) and the tiers from 25: Russian text and icons from Wowhead are needed to sell them.
2. Teleport: Stormwind needs a Rune of Teleportation (17031) in Classic — skip or charge?
3. Redridge and Westfall harder after the Classic skills (ESK2 a, д) — accept as Classic or look in balance (item 6).
4. Since the fallen come back with 50%, the second rest (mage's water, food) adds almost nothing in the runs (evidence, last section): keep as is?
5. Still open: PLAN Х24, Х25.
6. Timed quests (257, 258 in Loch Modan): add a timer to the quest machine, or let them in without one, as `hb_moonshine` is now?
7. The merchant's stock (`build_vendor_goods.py` AREAS) has no vendors of Loch Modan: add them?
8. WoW has no trogg portrait: the stone tooth is used. Fine?

## 2026-12-24 (sounds, consumables)

### State (2026-12-24)

- **Sounds of all places** ([evidence](../evidence/zone-sounds-2026-12-24.md)): Hillsbrad, Alterac and Tirisfal have ambience and music, seven enemies got their lost weapons back; every Classic track of a mood is in (29 files); Mr. Smite sounds as a scimitar, two axes, a hammer (`steps`, `foeArms`). Merged and live (#201). A new zone or dungeon without sound fails `scripts/test_battle_sound_tables.cjs`; the order is PLAN rule 12, step 5.
- **Tests are faster** ([evidence](../evidence/test-speed-2026-12-24.md)): run all Node tests with `node scripts/run_node_tests.cjs`; a browser test of `index.html` or `arms-hero.html` serves it through `scripts/browser_test_page.py`, never from `preview/` itself.
- Merged since: vendor and money (#193), map, battle sound and Protection (#194), fight rules by Classic (#195–#198), the check that abilities are heard (#199), small fixes (#200, [evidence](../evidence/small-fixes-2026-12-24.md)).
- Merged: class features — dungeon (#186), battle (#187), the paladin's aura (#188); spell effects (#190: `src/core/spell-fx.js`, `script-06/150`; a new ability needs a recipe in `SKILL_FX`). spell sounds, class numbers and logic (#189).
- **Class numbers and logic** ([audit](../evidence/class-audit-2026-12-23.md), [what changed](../evidence/class-numbers-2026-12-23.md)): 1082 ranks agree with VMaNGOS 1.12; stunned or unarmed heroes do not parry, movement slows take no turns, priest and paladin in Classic seconds, Disarm −60%, runners are hamstrung, Fury has no invented speed, Shadowmeld only before combat. Test: `scripts/test_battle_logic.cjs`.
- **Loot of the ordinary enemies** (LOOT-05, [evidence](../evidence/world-loot-2026-12-23.md)): Classic tables of 145 enemies, random suffixes; merged (#192). Weapon, ambience and music files for chat Б came with it: `scripts/data/classic-battle-sounds.json`.
- The warrior loses most fights against two enemies at 11–20 in quest gear: the weapon is twice weaker than a green one. Owner: wait for the loot, do not touch the numbers. The loot adds 0–16 points and one green weapon per run: the vendor helps at 10–12 only; with the Deadmines gear Arms and Fury win 63–67% at 20 (Protection 30%).
- **Vendor and money** (LOOT-04, [evidence](../evidence/vendor-money-2026-12-23.md)): prices, quest money and enemy coins are Classic 1.12; the gacha is no priority; a hard time is solved by farming dungeons (owner 2026-12-23).
- Icons for the feature chat are in `src/assets/icons`: `spell_holy_resurrection`, `ability_druid_travelform`, `spell_nature_timestop`.
- `lib_engine_load.cjs` resolves sources from the current folder: to measure another worktree, run node **from inside it**. Measure balance with `outfit: 0`, otherwise the heroes are undressed.
- Python browser tests in the cloud: a venv with `playwright==<the Node version>`; `test_entry_preview.py` needs `build_entry_preview.py` first. `test_battle_turn_seconds_browser.py` alone: 1 of 4 runs failed on the enemy cast at x4 and then passed (random fight).
- A new interface icon goes to `UI_ICON` (`script-06/100`), a new effect name to the list in `script-06/230`; Rebirth stays out of the game.

### Next

One chat, one task (owner 2026-12-24). The order is PLAN «Сейчас», «Что делаем сейчас»:
1. Bugs from the owner's play — first.
2. **Consumables (STAT-01 Э9), then item effects (Э8, Ф4)** — in progress. Decisions: [stat-01-design](../stat-01-design-2026-12-12.md), rows 15–16, stages Э8–Э9. Consumables are done on the working branch, not merged: [evidence](../evidence/consumables-2026-12-24.md) (`235-consumables`, `184-consumable-slots`, `bagFrame` in `360`). Next: item effects «Если на персонаже» (Э8, Ф4). Owner rule: reuse the windows the game already has, no second look of the same thing.
3. Loch Modan (PLAN rule 12), then `sim_zone_balance.cjs --arrive` again.
4. Classic dungeons by level, each with its bosses, loot and sounds; first the list and the check of unobtainable items.

### Open owner questions

0. What in the look of the battle bothers most: background, tokens, target lines, icons above them or the bottom panel? Asked 2026-12-23, no answer.
1. Melon Juice (1205, level 15) and the tiers from 25: Russian text and icons from Wowhead are needed to sell them.
2. Teleport: Stormwind needs a Rune of Teleportation (17031) in Classic — skip or charge?
3. Redridge and Westfall harder after the Classic skills (ESK2 a, д) — accept as Classic or look in balance (item 6).
4. Since the fallen come back with 50%, the second rest (mage's water, food) adds almost nothing in the runs (evidence, last section): keep as is?
5. Still open: PLAN Х24, Х25.

## 2026-12-23 (vendor, class numbers)

### State (2026-12-23)

- Two chats work in parallel; who owns which files — PLAN «Сейчас», «Параллельная работа». Only chat А edits PLAN, AI-HANDOFF and OPEN-WORK.
- Merged: class features — dungeon (#186), battle (#187), the paladin's aura (#188); spell effects (#190: `src/core/spell-fx.js`, `script-06/150`; a new ability needs a recipe in `SKILL_FX`). spell sounds, class numbers and logic (#189).
- **Class numbers and logic** ([audit](../evidence/class-audit-2026-12-23.md), [what changed](../evidence/class-numbers-2026-12-23.md)): 1082 ranks agree with VMaNGOS 1.12; stunned or unarmed heroes do not parry, movement slows take no turns, priest and paladin in Classic seconds, Disarm −60%, runners are hamstrung, Fury has no invented speed, Shadowmeld only before combat. Test: `scripts/test_battle_logic.cjs`.
- **Loot of the ordinary enemies** (LOOT-05, [evidence](../evidence/world-loot-2026-12-23.md)): Classic tables of 145 enemies, random suffixes; merged (#192). Weapon, ambience and music files for chat Б came with it: `scripts/data/classic-battle-sounds.json`.
- The warrior loses most fights against two enemies at 11–20 in quest gear: the weapon is twice weaker than a green one. Owner: wait for the loot, do not touch the numbers. The loot adds 0–16 points and one green weapon per run: the vendor helps at 10–12 only; with the Deadmines gear Arms and Fury win 63–67% at 20 (Protection 30%).
- **Vendor and money** (LOOT-04, [evidence](../evidence/vendor-money-2026-12-23.md)): prices, quest money and enemy coins are Classic 1.12; the gacha is no priority; a hard time is solved by farming dungeons (owner 2026-12-23).
- Icons for the feature chat are in `src/assets/icons`: `spell_holy_resurrection`, `ability_druid_travelform`, `spell_nature_timestop`.
- `lib_engine_load.cjs` resolves sources from the current folder: to measure another worktree, run node **from inside it**. Measure balance with `outfit: 0`, otherwise the heroes are undressed.
- Python browser tests in the cloud: a venv with `playwright==<the Node version>`; `test_entry_preview.py` needs `build_entry_preview.py` first. `test_battle_turn_seconds_browser.py` alone: 1 of 4 runs failed on the enemy cast at x4 and then passed (random fight).
- A new interface icon goes to `UI_ICON` (`script-06/100`), a new effect name to the list in `script-06/230`; Rebirth stays out of the game.

### Next

1. Bugs from the owner's play — first.
2. Chat А: merge LOOT-04 after the owner's «да»; then the Protection warrior (30% at 20 in Deadmines gear) and what the owner picks from PLAN.
3. Chat Б, one large job, reports to the owner once at the end: [prompt](battle-and-map-prompt-2026-12-23.md) — features «Map» → battle sound on the files of chat А → variants of the battle look.
4. After chat Б — how the classes look in battle (the part the audit did not check).

### Open owner questions

0. What in the look of the battle bothers most: background, tokens, target lines, icons above them or the bottom panel? Asked 2026-12-23, no answer.
1. Melon Juice (1205, level 15) and the tiers from 25: Russian text and icons from Wowhead are needed to sell them.
2. Teleport: Stormwind needs a Rune of Teleportation (17031) in Classic — skip or charge?
3. Redridge and Westfall harder after the Classic skills (ESK2 a, д) — accept as Classic or look in balance (item 6).
4. Since the fallen come back with 50%, the second rest (mage's water, food) adds almost nothing in the runs (evidence, last section): keep as is?
5. Still open: PLAN Х24, Х25.

## 2026-12-23 (spell effects)

### State (2026-12-23)

- Merged: class features — dungeon (#186), battle (#187), the paladin's aura (#188); Classic spell sounds (#185: files and table).
- **Spell effects are in the battle** (PLAN item 7; #190 merged, `b8e805a`): engine and recipes `src/core/spell-fx.js` (`SKILL_FX`, `foeRecipe`), the link with the battle `script-06/150` (`playAction`, `fxDo`, `hpHold`: number, bar and death wait for the missile). All 321 abilities, pets, 132 enemy spells. [Evidence](../evidence/spell-effects-2026-12-23.md). Not measured on a phone; the owner plays and judges the look.
- **Spell sounds are ready but not merged**: branch `claude/charming-knuth-f4pjfu`, no PR, no owner's «да» yet; the full test set was not run after the melee hits were added (`script-06/175`, table `scripts/data/classic-spell-sounds.json`, inlined by `core_sources.py`): cast loop, release, flight, impact, channel; five voices at once; silent at x4/x8. Plain hits use WoW recordings of the melee abilities (`SWING_SOUND`); the per-weapon files of the client are not collected (`wow.zamimg.com` is blocked in the cloud environment). No mp3 for old Safari.
- A new ability needs a recipe in `SKILL_FX` (`scripts/test_spell_fx.cjs` fails without it). Tests see what played in `#fx-over` `data-play` («recipe, who, targets»).
- Classic numbers of all three PRs (Divine Intervention, Teleport: Stormwind, Travel Form too): `scripts/data/classic-out-of-combat-spells.json`, read by the owner on Wowhead.
- Missing icon: `spell_holy_resurrection` — the book cards of the two spells wait for it. For PR 3 `ability_druid_travelform` is missing too. `spell_nature_timestop` (PR 2) is only in `src/assets/talents/icons`. The icon names are from memory: check them on Wowhead.
- `lib_engine_load.cjs` resolves sources from the current folder: to measure another worktree, run node **from inside it**.
- `newRun`/`createBattle` without `outfit` (or items) fights with undressed heroes: give `outfit: 0` when measuring balance.
- Python browser tests in the cloud container: a venv in the scratchpad with `playwright==<the Node version>` finds the installed Chromium. `test_entry_preview.py` needs `build_entry_preview.py` first.
- Rules that stay: a new interface icon goes to `UI_ICON` (`script-06/100`), a new effect name to the list in `script-06/230`; Rebirth stays out of the game.

### Next

1. Bugs and wishes from the owner's play with the effects — first.
2. **Look and sound of the battle** (owner 2026-12-23) in a chat with access to wago.tools and wow.zamimg.com: [prompt](battle-look-sound-prompt-2026-12-23.md). It continues from the sounds branch: hits by weapon, ambience, music; then variants of the look for the owner. After it — class features PR 3 «Map» ([prompt](class-features-prompt-2026-12-23.md)).
3. **Audit of all classes and specs** (PLAN item 5а) in a separate chat: [prompt](class-audit-prompt-2026-12-23.md). Then LOOT-05 and LOOT-04.

## 2026-12-23 (class features, dungeon and battle)

### State (2026-12-23)

- **Class features, PR 1 «Dungeon»** is merged and published (#186, `538c7f0`): the mage's water (+1 rest), Redemption and Resurrection between rooms, a living priest, druid or paladin heals to 100%, food and water from the merchant are the second rest of a party without a mage (owner 2026-12-23).  Whom nobody raised comes back with 50%. [Evidence](../evidence/class-features-dungeon-2026-12-23.md).
- **PR 2 «Battle»** is merged (#187, `0486d09`) ([evidence](../evidence/class-features-battle-2026-12-23.md)): Mind Control switch, warrior style, druid backup, undead note are done (`script-06/182-class-choices.js`); Divine Intervention and the sheep choice are dropped (owner 2026-12-23). The paladin's aura choice (`prep.aura`, 227 and 182) is the next small PR on `claude/happy-meitner-vyj40s`: merge only on «да».
- Code of PR 1: `partyAid`, `dungeonRests`, `dungeonMeals` in `script-05/180-dungeons.js`; the bag — `dungeonSupplies`, `paySupplies` in `script-06/180`; what is sold — `src/quests/vendor-food.json`; the screen — `script-06/220-dungeon-run-ui.js`. Tests: `test_dungeon_aid.cjs`, `test_dungeon_aid_browser.py`.
- Classic numbers of all three PRs (Divine Intervention, Teleport: Stormwind, Travel Form too): `scripts/data/classic-out-of-combat-spells.json`, read by the owner on Wowhead.
- Missing icon: `spell_holy_resurrection` — the book cards of the two spells wait for it. For PR 3 `ability_druid_travelform` is missing too. `spell_nature_timestop` (PR 2) is only in `src/assets/talents/icons`. The icon names are from memory: check them on Wowhead.
- `lib_engine_load.cjs` resolves sources from the current folder: to measure another worktree, run node **from inside it**.
- `newRun`/`createBattle` without `outfit` (or items) fights with undressed heroes: give `outfit: 0` when measuring balance.
- Python browser tests in the cloud container: a venv in the scratchpad with `playwright==<the Node version>` finds the installed Chromium. `test_entry_preview.py` needs `build_entry_preview.py` first.
- Rules that stay: a new interface icon goes to `UI_ICON` (`script-06/100`), a new effect name to the list in `script-06/230`; Rebirth stays out of the game.

### Next

1. The paladin aura PR: the owner's «да» and merge → sounds and animation in a separate chat (PLAN item 7, write its prompt) → PR 3 «Map» (each merged only on the owner's «да») ([prompt](class-features-prompt-2026-12-23.md)).
2. **Audit of all classes and specs** (PLAN item 5а) in a separate chat, after the features: [prompt](class-audit-prompt-2026-12-23.md).
3. LOOT-05 (with pickpocketing items and locked boxes) and LOOT-04.

### Open owner questions

1. Melon Juice (1205, level 15) and the tiers from 25: Russian text and icons from Wowhead are needed to sell them.
2. PR 2 and 3: the reagent of Teleport (Rune of Teleportation — from memory, not in the snapshot) — skip or charge?
3. Redridge and Westfall harder after the Classic skills (ESK2 a, д) — accept as Classic or look in balance (item 6).
4. Since the fallen come back with 50%, the second rest (mage's water, food) adds almost nothing in the runs (evidence, last section): keep as is?
5. Still open: PLAN Х24, Х25.

## 2026-12-23 (druid done, map crests)

### State (2026-12-23)

- **The druid is on Classic 1.12**, the owner: «Как закончишь, вливай в лайв»: #180 — the trainer to 60, Balance, Restoration, Moonkin Form; #181 — Feral Combat, bear and cat; part 3 — the display (the form is the face of the figure, the cat walks behind the enemy: `script-06/155`, `test_druid_forms_browser.py`) — the owner's «да» on the frames 2026-12-23. No class is left on the old rules. [Evidence](../evidence/stat-01-druid-2026-12-23.md).
- Code: `script-05/221-druid-feral.js` (forms, bear, cat), `222-stealth-combo.js` (shared by the rogue and the cat: energy, combo points, stealth, `behindFoe`), `223-druid-classic.js` (casters). Test: `test_druid_classic.cjs`.
- Bear and cat share one talent tree; the talent window shows it under the id of the chosen spec (`talentTrees`, `script-06/330`), points are kept per spec.
- Acceptance (two enemies of the own level, threshold 70%): bear 67–100%, cat 63–100%, Balance 22–100%, Restoration 12–100% at 10–20; not tuned (rule 14) — balance, PLAN «Сейчас» item 6. The casters run out of the Classic mana pool.
- `lib_engine_load.cjs` resolves sources from the current folder: to measure another worktree, run node **from inside it**.
- Python browser tests in the cloud container: a venv in the scratchpad with `playwright==<the Node version>` finds the installed Chromium.
- **Walking between zones and the Classic world map** are live (#183, [evidence](../evidence/world-walk-2026-12-23.md)). **Land crests and WoW icons instead of emoji** — the PR after it, the owner approved the merge on green tests ([evidence](../evidence/map-crests-wow-icons-2026-12-23.md)): a new interface icon goes to `UI_ICON` (`script-06/100`), a new effect name to the list in `script-06/230`; `test_wow_icons_browser.py` fails when one is missing.
- Decided 2026-12-23: Rebirth stays out of the game; the cat spec is a bear until 20, the form is held all battle, the cat opens from Prowl.

### Next

1. **Features of all classes** (PLAN «Сейчас» item 5) in a separate chat, three PRs (dungeon, battle, map): [prompt](class-features-prompt-2026-12-23.md). The owner saw the table and said to start; no open questions.
2. **Audit of all classes and specs** (item 5а) in a separate chat, after the features: [prompt](class-audit-prompt-2026-12-23.md). The result is a document with findings and recommendations; fixes only after the owner picks them.
3. LOOT-05 (with pickpocketing items and locked boxes) and LOOT-04.

### Open owner questions

1. Redridge and Westfall harder after the Classic skills (ESK2 a, д) — accept as Classic or look in balance (item 6).
2. Still open: PLAN Х24, Х25.

## 2026-12-23 (rogue done)

### State (2026-12-23)

- **The rogue is done** on Classic 1.12, three PRs, the owner: «делай всего разбойника полностью… потом вливай в лайв»: #177 the class, #178 the display (behind the enemy, WoW numbers), part 3 — travel in stealth, pickpocketing, poison choice. Evidence: [class](../evidence/stat-01-rogue-2026-12-23.md), [display](../evidence/rogue-behind-2026-12-23.md), [travel](../evidence/rogue-travel-2026-12-23.md).
- Code: `script-05/224-rogue-classic.js`, `script-06/155-battle-behind.js`, `script-06/305-stealth-travel.js`, the poison panel in `script-06/180`. Tests: `test_rogue_classic.cjs`, `test_rogue_behind_browser.py`, `test_rogue_travel_browser.py`.
- The owner has not seen the frames before the merge: the display and the road card are a proposal, change them on feedback.
- Acceptance (two enemies of the own level) is 20–50% at 14–20, below the 70% threshold; not tuned (rule 14) — balance, PLAN «Сейчас» item 6.
- `lib_engine_load.cjs` resolves sources from the current folder: to measure another worktree, run node **from inside it**.
- Python browser tests in the cloud container: a venv in the scratchpad with `playwright==<the Node version>` finds the installed Chromium.

### Next

1. The owner's feedback on the rogue.
2. **The druid** — the last class on the old rules (PLAN «Сейчас» item 1).
3. Features of the other classes (item 5: go through the recorded decisions with the owner first), LOOT-05 (with pickpocketing items and locked boxes) and LOOT-04.

### Open owner questions

1. Redridge and Westfall harder after the Classic skills (ESK2 a, д) — accept as Classic or look in balance (item 6).
2. Still open: PLAN Х24, Х25.

## 2026-12-23 (rogue part 1)

### State (2026-12-23)

- main = `dc4af44` (#176 Deadmines loot, merged).
- Branch `claude/youthful-lamport-eouxtx`: **rogue on Classic 1.12, part 1 of 3** (trainer to 60, 51 talents, energy ticks, combo points on a target, poisons, the fight opens from stealth, one AI). Waits for the owner's «да» (merging publishes). Evidence: [evidence/stat-01-rogue-2026-12-23.md](../evidence/stat-01-rogue-2026-12-23.md); prompt with the owner's decisions: [evidence/class-rogue-prompt-2026-12-23.md](class-rogue-prompt-2026-12-23.md).
- Code: `script-05/224-rogue-classic.js`; test `scripts/test_rogue_classic.cjs`. A main hero without `talents` in `createBattle` has no talents, a companion gets the line.
- `lib_reference_gear.cjs` now puts the better one-hander into the main hand (only the rogue at 10-11 changed).
- `lib_engine_load.cjs` resolves sources from the current folder: to measure another worktree, run node **from inside it**.
- Python browser tests in the cloud container: a venv in the scratchpad with `playwright==<the Node version>` finds the installed Chromium.

### Next

1. Rogue part 1: owner's «да» → green CI, squash merge, check the publish run.
2. **Rogue part 2**: stealth toggle in «Отряд» (slower travel, no ambushes, the «green ambush»: attack, pickpocket or leave), poison choice before the fight (Crippling, Mind-numbing and Wound already work in the engine: `h.coat`, `roguePoison`), Distract; chests — when they exist in loot.
3. **Rogue part 3**: the display of the rogue behind the enemy — frames to the owner first. The engine rule is `behindFoe` (224).
4. Then the druid (the last class on the old rules), then class features for all classes (PLAN «Сейчас» item 5), LOOT-05 and LOOT-04.

### Open owner questions

1. Redridge and Westfall harder after the Classic skills (ESK2 a, д) — accept as Classic or look in balance (item 6).
2. Still open: PLAN Х24, Х25.

## Handoff replaced 2026-12-23 (rogue PR 1)

### State (2026-12-23)

- main = `28c0306` (#175 Alterac and Deadmines enemy skills, merged).
- Branch `claude/gallant-ramanujan-buo3v3`: **LOOT-03, Deadmines boss loot by the Classic tables** (VMaNGOS), and **every invented item removed** (owner 2026-12-23: «Удали все ненастоящие вещи»; 117 items, also out of saves). Owner «да» 2026-12-23, #176. Evidence: [evidence/dungeon-loot-2026-12-23.md](../evidence/dungeon-loot-2026-12-23.md); table and how to add a dungeon: [loot/deadmines.md](../loot/deadmines.md).
- Order of generators: `build_dungeon_loot.py`, then `build_quest_data.py` (it makes the items).
- `lib_reference_gear.cjs`: boss items only with `{ dungeons: true }` (`sim_campaign.cjs` «best Deadmines gear»); the enemy-tuning set stays without them.
- `lib_engine_load.cjs` resolves sources from the current folder: to measure another worktree, run node **from inside it**.
- Python browser tests in the cloud container: a venv in the scratchpad with `playwright==<the Node version>` finds the installed Chromium. Database: docs/source-map.md «Умения врагов» (loads in about 2 minutes with `--innodb-flush-log-at-trx-commit=0 --innodb-doublewrite=0`).

### Next

1. #176: owner said «да» (2026-12-23) → green CI, squash merge, check the publish run.
2. **Rogue (Э7) in a separate chat**: [evidence/class-rogue-prompt-2026-12-23.md](class-rogue-prompt-2026-12-23.md). Then the druid.
3. Class features (PLAN «Сейчас» item 5): all classes at once; first go through the recorded decisions (`docs/slice-1-work-map.md`, «Фишки классов») with the owner, some may change.
4. After the classes: LOOT-05 (world loot, with random suffixes and the ordinary Deadmines enemies; chances in the evidence), then LOOT-04 (merchant; now two grey items and summon stones) — two tasks (owner 2026-12-23).

### Open owner questions

1. Redridge and Westfall harder after the Classic skills (ESK2 a, д) — accept as Classic or look in balance (item 6).
2. Still open: PLAN Х24, Х25.

## Handoff replaced 2026-12-23 (LOOT-03 PR)

### State (2026-12-22, night)

- main = `8d8c210` (#174 Hillsbrad; #173 Wetlands route and WoW icons of enemy actions before it).
- Branch `claude/blissful-davinci-q9nw5n`: **the last enemy skills PR — Alterac and the Deadmines** (34 enemies, VMaNGOS), waits for the owner's «да». Evidence: [evidence/enemy-skills-alterac-deadmines-2026-12-22.md](../evidence/enemy-skills-alterac-deadmines-2026-12-22.md).
- No enemy on invented skills is left on the quest path or in the dungeon; `test_enemy_skills_classic.cjs` checks it over quest fights, quest **goals** (they are put into the fight by `prepareQuestEnemies`, script-06/030 — six old enemies were alive there), escort waves, gather guards and dungeon rooms. Two are left in fights nothing reaches (PLAN Х33).
- Engine 165: `foeDeath` (called from `kill`), weapon swap of Mr. Smite (`SCRIPTED` in the generator, `foe.swap`, `foe.offhand`), `clearList`, summons with a master, chain targets, Shield Wall, Prowl opener; an aura without an end now stays (it fell off after one turn).
- The old-enemy turn display (equal shares, `classicCreature`) and the dead AI branches of 160 are removed.
- Python browser tests in the cloud container: it has Playwright for Node only; a venv in the scratchpad with `playwright==<the Node version>` finds the installed Chromium (no browser download).
- `lib_engine_load.cjs` resolves sources from the current folder: to measure another worktree, run node **from inside it**.

### Next

1. PR stipnek/azerot#175: owner «да» given 2026-12-22 → green CI, squash merge (it publishes), check the publish run.
2. Then druid and rogue (Э7) — owner 2026-12-22: classes go to other chats; the full check of everything goes to the work chat.
3. Next chat: dungeon loot as in WoW (LOOT-03), prompt in docs/evidence/loot-dungeons-prompt-2026-12-23.md (owner 2026-12-22: «промпт для чата на лут»); an optional difficulty modifier later (PLAN «Записано на будущее»), the easier Classic VanCleef stays.

### Open owner questions

1. Redridge and Westfall harder after the Classic skills (ESK2 a, д) — accept as Classic or look in balance (item 6).
2. Still open: PLAN Х24, Х25.

## Handoff replaced 2026-12-22 (Alterac and Deadmines PR)

### State (2026-12-22, evening)

- main = `f7a185f`: #170 Duskwood, #171 battle backgrounds (darkened zone map, quest place in the centre, `script-06/240`; old backgrounds and the `scene` field removed), #172 browser tests faster (instrumented page served from disk — `scripts/browser_test_page.py`; `?testspeed` also shortens the world-entry splash; sum of the 39 browser tests by 4 in parallel 2749 → ~1780 s).
- Branch `claude/zealous-johnson-2tccrg`: **enemy skills PR 5 — Wetlands route** (VMaNGOS), pushed; waits for the owner's «да» (screenshots in `review-enemy-skills/wetlands/`, not in the repo). Evidence: [evidence/enemy-skills-wetlands-2026-12-22.md](../evidence/enemy-skills-wetlands-2026-12-22.md).
- New generator/engine effects: remove own aura (event), absorb (aura 69 → `shield`), reflect spells (aura 28 → `spellreflect`, checked in `damage` 120), dummy with a server script (`DUMMY_CASTS`: Curse of the Eye → 10651) or none (`DUMMY_NONE`), casting speed (aura 65 → `castslow`, `castSeconds` 130), self instakill (Sapper Explode: area blast, caster dies), interrupt (68: only a hero's channel, its school locked 6 s by cooldowns). Enemy icons: every creature spell has its Wowhead Classic icon (`scripts/data/creature-spell-icons.json`, `--icons`), enemy actions without a spell use `FOE_ACT_ICON` (script-06/100) — no emoji left for enemies. Skipped commands: 19 set equipment, 50 call for help.
- Browser tests: **rebuild `preview/combined.html`** after any script-06 change. Run them by 4 in parallel (scratch runner idea: `xargs -P4`); `test_battle_turn_seconds` measures real time — run it alone.
- Database: the MariaDB VMaNGOS of this session lived in the scratchpad; a new spell that no snapshot holds (like 10651, cast by a server script) needs it rebuilt by docs/source-map.md («Умения врагов»).

### Next

1. Wetlands PR #173 (owner «да»): merge after green CI. Hillsbrad PR (7 enemies, no new effects; evidence enemy-skills-hillsbrad-2026-12-22.md) next.
2. **Alterac** (16) is done but not pushed (patch in the scratchpad of the 2026-12-22 session, `alterac.patch`; redo from it or anew): generator — START_SCRIPT with melee/chase on (42/43), CREATURE_SPELLS 0 (`clearList`: Argus Shadow Mage stops casting at 30 %), events DEATH (6) and SPELLHIT (8: a Crushridge dying casts the dummy 9144, the Crushridge Warmonger enrages with 8269), SET_FACTION (22) skipped, stealth aura 16 ignored, focus power; engine 165 `foeDeath` (called from `kill`, 120), `clearList`; ESK2 old fields off 6 more bases (defiasThug, looter, pillager, trapper, starvingDireWolf, splinterFistWarrior); 2 node tests. **Blocker**: `test_battle_turn_seconds_browser.py` checks an «old enemy» turn on `al_contract`; after Alterac no quest fight has old enemies (only the Deadmines and 8 enemies of no quest fight) — move that check to a Deadmines fight (lobby: `#dm-map-entry`, `[data-dm-start]`, see `test_dungeon_lobby.py`) or do Alterac together with the dungeon bosses and drop the old-enemy display with them (owner's call).
3. Then dungeon bosses (Deadmines: Rhahk'Zor, Sneed's Shredder, Sneed, Gilnid, Mr. Smite, Captain Greenskin, Cookie, VanCleef; `pirate`, `watchman`). `test_battle_turn_seconds_browser.py` «old enemy» is Alterac `al_contract` (move it when Alterac goes Classic).
4. Owner 2026-12-22: after the enemies, the classes go to other chats (druid, rogue — Э7); the full check of everything goes to the work chat.

### Open owner questions

1. Redridge and Westfall harder after the Classic skills (ESK2 a, д) — accept as Classic or look in balance (item 6).
2. Still open: PLAN Х24, Х25.

## Handoff replaced 2026-12-22 (Duskwood PR)

### State (2026-12-22)

- main = `ac5931e` (#169 VMaNGOS snapshot of every creature of every zone; #168 Redridge before it).
- Branch `claude/zealous-johnson-2tccrg`: **enemy skills PR 4 — Duskwood** (VMaNGOS), pushed, PR not opened yet; waits for the owner's «да» (no video: owner 2026-12-22 «пару фоток и норм»; screenshots in `review-enemy-skills/duskwood/`, not in the repo). Evidence: [evidence/enemy-skills-duskwood-2026-12-22.md](../evidence/enemy-skills-duskwood-2026-12-22.md).
- New generator effects: weapon damage (17), fear (aura 7), crit % (52), stats by kind (aura 29 misc -1..4), school immunity without stun, summon count (= points), `ADAPTED` (spell and its removal skipped) + `bane` (Morbent's Bane at the pull). Skipped: model change (56), a proc that recasts the same spell on a friend of the target (Wandering Plague spread).
- Engine 165: `statloss` by stat — AP on the fly (`foeStatAP`, `foeStatRAP`), health/mana/crit/spell crit/dodge/armor/spirit by `foeStatSync` (on apply and at every turn start, 170); fear = stun with `fear`, DR on players; `fimmune` (school immunity, checked in `damage`), `fcrit` (enemy crit), several summons.
- Display fix (script-06/170): an old enemy's turn damage splits into equal shares (differ by at most 1).
- Not converted: `nightbaneWorgen` — only in `dw_worgen1`, a fight no quest or screen reaches (tests only).
- Browser tests: **rebuild `preview/combined.html`** (`build_combined_preview.py`) after any script-06 change — the browser tests load it; `build_game.py` alone does not.
- No database needed for the next zones: every spell of every creature is in the snapshots (#169).

### Next

1. Owner «да» on the Duskwood PR → open PR, green CI, merge squash (merge publishes).
2. Owner 2026-12-22 («40 минут на x256? жесть»): **speed up the browser tests** as its own PR — only 5 of 39 use `?testspeed=N` (script-06/230, up to 256); the slowest (parallel run): neutral_training 322 s, new_player_path 237, skill_icons 231, elwynn_gather 164, talent_window 141, quest_gather 131, quest_loot 129 — mostly page work per class/spec, not battles. The alternating A/B with main is cancelled by the owner; run the branch 4 in parallel. `test_battle_turn_seconds_browser.py` measures real seconds and fails under parallel load — run it alone.
3. Then the next zone: **Wetlands route** (29 enemies), then Hillsbrad (7), Alterac (16), dungeon bosses. `test_battle_turn_seconds_browser.py` «old enemy» is Alterac `al_contract` (last zone — move it to its Classic part then).
4. After the zones: druid, rogue (Э7); then Э8, Э9.

### Open owner questions

1. Redridge and Westfall harder after the Classic skills (ESK2 a, д) — accept as Classic or look in balance (item 6).
2. Still open: PLAN Х24, Х25.

## Handoff 2026-12-20 (after #168 Redridge and #169 snapshot, before Duskwood)

### State (2026-12-20)

- main = `1a573fb` (#168 enemy skills PR 3 — Redridge — merged and published 2026-12-20; #167, #166, #165 before it).
- Branch `claude/zealous-johnson-2tccrg`: **enemy skills PR 3 — Redridge** (VMaNGOS) merged as #168; the branch is restarted from main for the plan record only. Effects of one spell from one caster show as one badge/one card row (`effAuras`, script-06/230). Evidence: [evidence/enemy-skills-redridge-2026-12-20.md](../evidence/enemy-skills-redridge-2026-12-20.md).
- New generator effects (`scripts/build_creature_spells.py`): health leech (9) and mana burn (62) with `EffectMultipleValue` in the snapshot, heal (10), summon guardian/pet (42/56 — the summoned creature is its own Classic enemy from `classic-creatures.json`), party aura (35, self on a creature), auras 14 (taken +N physical), 22 (school resistance), 39 (school immunity, with the stun = Banish, mechanic 18), 99 (attack power ±N); ignored 61, 84. Targets `random`, `randomNotTop`. Data errors of VMaNGOS go to `DATA_ERRORS` (owner's decision each).
- Engine 165: Banish (stun + immunity, DR on players), summons into the fight (`foeSummon`, at the fight level), Enrage `dmgup` (+N every physical hit while up), attack speed up/down multiply (`swingSlowOf`), Classic enemy heals without the ±10% spread (110).
- Owner decisions 2026-12-20: Gath'Ilzogg's 11792 «Opening Cage» event dropped; Morganth's succubus is in the fight from the pull and the Minion joins at 50% (fight up to 5 enemies).
- Balance: Redridge casters harder (17: mage 78 → 34%, `rr_whelps` 68 → 0%) — tail ESK2 (д), Classic numbers, not tuned. The official simulator does not yet list Redridge as a Classic zone (the scratch copy does).
- **No database needed for the next zones** (owner 2026-12-21: the other chat has no access to it): since branch `claude/vmangos-snapshot-all-zones` the snapshots hold every spell of every creature in `scripts/data/vmangos-creature-ai.json` (all 154 enemies of all zones and dungeons + 4 creatures their spells summon: 636 Defias Blackguard, 1871 Eliza's Guard, 3450 Defias Companion, 8996 Voidwalker Minion; 136 spells). A zone only needs `ZONES` + its new effects in the generator and 165. A summoned creature still needs its game enemy in `scripts/data/classic-creatures.json` (`build_classic_data.py --raw DIR`, MaNGOS Zero from github). The MariaDB is needed again only for a creature outside the snapshot (docs/source-map.md «Умения врагов»).

### Next

1. Next zone: **Duskwood** (24 enemies), new branch from fresh main after the Redridge merge; same steps (ZONES, unknown effects stop the build, drop old fields of bases whose clones all became Classic, tests, sim before/after, browser A/B with main, evidence, videos x1/x4 412×915, PLAN/HANDOFF). Then Wetlands route (29), Hillsbrad (7), Alterac (16), dungeon bosses separately.
2. Local browser tests: Python Playwright must match the preinstalled Chromium (1.63.0 locally; CI pins its own).
3. After the zones: druid, rogue (Э7); then Э8, Э9.

### Open owner questions

1. Redridge and Westfall harder after the Classic skills (ESK2 a, д) — accept as Classic or look in balance (item 6).
2. Still open: PLAN Х24, Х25.


## Handoff 2026-12-20 (after #166 Westfall, before the remaining zones)

## State (2026-12-20)

- main = `d7ff6ed` (#166 enemy skills PR 2 — Westfall, VMaNGOS — merged and published 2026-12-20; #165 base + Elwynn before it).
- Branch `claude/confident-bell-j49xxh`: **PR 2 — Westfall** (enemy skills from Classic data, reference **VMaNGOS**) merged as #166; the branch is restarted from main for the plan record only. Evidence: [evidence/enemy-skills-westfall-2026-12-20.md](../evidence/enemy-skills-westfall-2026-12-20.md); review and decisions В1–В14: [enemy-skills-2026-12-19.md](../enemy-skills-2026-12-19.md).
- Data: `scripts/build_creature_spells.py` reads the VMaNGOS snapshot `scripts/data/vmangos-creature-ai.json` (rebuild with `--db SOCKET` from a MariaDB of `brotalnia/database` `fc4af48` + `vmangos/core` `6ac8a74` world migrations — docs/source-map.md, «Умения врагов»); spell numbers — `spell_template` snapshot `classic-creature-spell-misc.json`. `ZONES = ['elwynn', 'westfall']`.
- Engine `script-05/165-enemy-skills.js`: casts finish inside the enemy turn (seconds past 6 s are the next turn's `debt`, `e.secLast` keeps its clock monotonic), mob mana, scale-by-creature-level spells, ranged casters keep range (CF_MAIN_RANGED_SPELL), EventAI phases, roots/net, disarm, Frost Armor (+Chilled proc), Backstab only from behind (target hitting another), creature shield block, enemy crit ×2, flee help 50% (`FOE_FLEE_HELP`). School lock on a Classic enemy → «Прервано» (`lockQ` in `addEffect`, event `locked`, float in `150`). Enemy cast bar: `castFillFoe` (`script-06/130`), CSS `.tok.foe .cb`.
- Balance: Westfall 11–20 worst spec 60.8% → 50.5% (paladin 77% → 49%) — tail ESK2, not tuned (Classic numbers).

## Next (owner 2026-12-20: «Переводи все зоны на классик», in a new chat)

1. Enemy skills from VMaNGOS for **every remaining zone**, one PR per zone, before the druid: Redridge (23 enemies), Duskwood (24), Wetlands route (29), Hillsbrad (7), Alterac (16); dungeon bosses — separately. Same workflow as Westfall (#166): add the zone to `ZONES` in `scripts/build_creature_spells.py`, the generator stops on every effect type it does not know — add it to the generator and the engine (`165`), node tests in `test_enemy_skills_classic.cjs`, sim before/after (`sim_player_path.cjs 20 --only accept`), browser tests (time A/B against main, `run_ab` style), videos x1/x4 on a phone, evidence `docs/evidence/enemy-skills-<zone>-<date>.md`.
2. PR #167 (ESK2 b: dead `ai/spd/skills/phases` of 11 Classic enemies, guard test) is **not merged** by the owner's word: build the first zone (Redridge) on this branch `claude/confident-bell-j49xxh` so #167 becomes part of it, or close #167 and carry its commits. Each zone also drops the old fields of the bases whose clones become Classic (the guard test checks it).
3. The VMaNGOS snapshot `scripts/data/vmangos-creature-ai.json` already holds all 152 creatures of `classic-creatures.json`, so the lists and EventAI of every zone work offline. Spells not yet in `classic-creature-spell-misc.json` need `--db SOCKET --spell-csv DIR`: rebuild the MariaDB as in docs/source-map.md («Умения врагов»; the old scratch database is gone with this container) and download the four wago CSVs (commands in the generator docstring).
4. After the zones: druid, rogue (Э7); then Э8, Э9.

## Open owner questions

1. Westfall harder after PR 2 (ESK2 a) — accept as Classic or look at it in balance (item 6).
2. Still open: PLAN Х24, Х25.

## Handoff 2026-12-19 (enemy skills review, before PR 1 code)

Contents of the start documents with line ranges: `python3 scripts/doc_toc.py`. Start here after [CLAUDE.md](../../CLAUDE.md) and [PLAN.md](../PLAN.md) (the single plan: «Сейчас» item 1). Earlier handoffs: [archive/ai-handoff-history.md](ai-handoff-history.md).

## State (2026-12-19)

- main = `af7b67c` (#163 enemy seconds, #164 plan). Nothing new merged.
- Branch `claude/confident-bell-j49xxh`: review only, **no code**: [enemy-skills-2026-12-19.md](../enemy-skills-2026-12-19.md) — every enemy of Elwynn and Westfall fights, ours vs Classic with sources (MaNGOS Zero `325948a` `creature_spells` + `creature_ai_scripts`, server `b7fface`, client 1.15.9 spell tables), what changes in the engine, mechanics needed, 14 owner questions.
- Key findings: MaNGOS Zero has no `spell1–4`; mob spells are `SpellListId` → `creature_spells` (delays in seconds, checked every 1.2 s) plus EventAI (every 0.5 s); Spell.dbc cooldowns do not apply to wild mobs; mob mana regen in combat is 17 per 2 s after 5 s; flee without help nearby = 7 s panic. 9 of 19 Elwynn enemies and 4 of 16 Westfall enemies have no skills in Classic. Enemy `spd` (88–125) is invented and changes how often an enemy turn comes (question В2). Hogger's and Old Murk-Eye's enrage are not in Classic.

## Next

1. Wait for the owner's answers В1–В14 in the review; then code from fresh main (PR 1: generator data, enemy clock, single swings, casts with a cast bar over the enemy, mob mana, Elwynn; PR 2: Westfall), with before/after acceptance, tests, videos x1/x4 and screenshots (412×915) before any merge.
2. Druid, rogue (Э7); Э8, Э9 after.

## Open owner questions

1. Enemy skills review В1–В14 ([enemy-skills-2026-12-19.md](../enemy-skills-2026-12-19.md), section 8).
2. Still open: PLAN Х24, Х25.

## Handoff 2026-12-19 (after #163 merged, before the enemy skills review)

Contents of the start documents with line ranges: `python3 scripts/doc_toc.py`. Start here after [CLAUDE.md](../../CLAUDE.md) and [PLAN.md](../PLAN.md) (the single plan: «Сейчас» item 1). Earlier handoffs: [archive/ai-handoff-history.md](ai-handoff-history.md).

### State (2026-12-19)

- main = `421f68f`: #163 merged and published (owner: «открывай PR вливай»; 34 checks green, «Publish Azerot» succeeded). Enemy and pet turns in seconds: one display `turnPlay` (`script-06/170`) for hero, enemy and pet; a turn lasts the fighter's 6 s × `secRate`; the turn damage of an enemy (`perTurn`) and a pet's white hits are split into round(6 / attack time) equal hits one Classic attack time apart (`swingMark`, `script-05/130`); one pause `actionGap` between actions and turns; white hits named as in Classic (`AUTO_NAME`, `010`: «Атака», «Автоматическая стрельба», «Выстрел»). Engine unchanged (proof: [evidence/battle-enemy-seconds-2026-12-19.md](../evidence/battle-enemy-seconds-2026-12-19.md)).
- Owner decisions: no x16; no cast bars for pets («никогда такого не было»).

### Next

1. Enemy skills from Classic data (Slice 1 step 5; another chat): mob spells, cast times, cooldowns, health thresholds from MaNGOS Zero `creature_ai_scripts`; per-zone PRs, Elwynn and Westfall first. An enemy skill event with `end` already plays as a cast on its own seconds in `foeTurnParts` (`170`); a cast bar over an enemy still needs `castFill` (`script-06/130`) to accept non-hero units. Tail Х29 (a mind-controlled enemy hits 25% less often in the engine, the display splits by its normal attack time).
2. Druid, rogue (Э7); Э8, Э9 after.

### Open owner questions

1. Still open: PLAN Х24, Х25.

## Handoff 2026-12-19 (enemy seconds on the branch, before #163)

Contents of the start documents with line ranges: `python3 scripts/doc_toc.py`. Start here after [CLAUDE.md](../../CLAUDE.md) and [PLAN.md](../PLAN.md) (the single plan: «Сейчас» item 1). Earlier handoffs: [archive/ai-handoff-history.md](ai-handoff-history.md).

### State (2026-12-19)

- main = `a1aade6` (#158–#160 mage part 2, Х28, Dampen/Amplify; #162 plan).
- Branch `claude/vibrant-albattani-ud7p1k` (pushed, **no PR yet**): enemy and pet turns in seconds ([task](../battle-enemy-seconds-2026-12-19.md), [evidence](../evidence/battle-enemy-seconds-2026-12-19.md)). One display `turnPlay` (`script-06/170`) for hero, enemy and pet; `swingMark` (`script-05/130`, called in `170-step` and `090 petAct`) marks from which second and how often a fighter hits — display only. Engine unchanged: event stream without `at`/`end` byte-identical (`5b503dde…`; after the white-hit renames — also without the `auto` event name, `3e242972…`), acceptance identical, arms baseline unchanged. Browser tests 2267 s vs 2304 s on main (all 39 green; `test_quest_pull_browser.py` moved to `?testspeed=64`).
- Owner after the videos (2026-12-19): one pause for actions and turns (`actionGap`, `170`), Classic names of white hits (`AUTO_NAME`, `010`: «Атака», «Автоматическая стрельба», «Выстрел»), no x16, no cast bars for pets — done on the branch. Browser tests 2146 s vs 2304 s on main.
- Videos x1/x4 and screenshots were sent to the owner (phone 412×915 ×2, `test-results/enemy-seconds/`, not in git).

### Next

1. Open ONE PR from this branch; merge only after the owner's explicit «да» and green CI (merge publishes via `pages.yml`).
2. Enemy skills from Classic data (Slice 1 step 5) — another chat, after this PR is merged. An enemy skill event with `end` already plays as a cast on its own seconds in `foeTurnParts`; a cast bar for enemies still needs `castFill` (`script-06/130`) to accept non-hero units. Tail Х29 (mind-controlled enemy swing rate).
3. Druid, rogue (Э7); Э8, Э9 after.

### Open owner questions

1. Still open: PLAN Х24, Х25.

## Handoff 2026-12-19 (after #158–#160 merged; next: enemy seconds)

Contents of the start documents with line ranges: `python3 scripts/doc_toc.py`. Start here after [CLAUDE.md](../../CLAUDE.md) and [PLAN.md](../PLAN.md) (the single plan: «Сейчас» item 1). Earlier handoffs: [archive/ai-handoff-history.md](ai-handoff-history.md).

### State (2026-12-19)

- main = `65a8931`. Merged and published (owner: «если всё норм — вливай в лайв»): #158 mage part 2 (the rest of the Classic 1.12 trainer list, Polymorph, Counterspell, mana gem, Mana Shield, wards, Remove Lesser Curse; Х26), #159 Х28 (Scare Beast and succubus Seduction skip a target with hero DoTs), #160 Dampen/Amplify Magic before the fight by its make-up (`mageMagicSetup`, `226`, called after enemy spawn in `110`), Magic Attunement available. «Publish Azerot» succeeded for all three; the live build contains the new code. Record: [evidence/stat-01-mage-2-2026-12-19.md](../evidence/stat-01-mage-2-2026-12-19.md).
- The mage is complete for Э7. Acceptance: mage worst spec ≥ 78% on every level 9–20.
- Stacked PRs merged with squash: each next branch needed `git merge origin/main` (docs conflicts; code identical). Next time prefer one branch per PR from fresh main.

### Next

1. Enemy and pet turns in seconds ([battle-enemy-seconds-2026-12-19.md](../battle-enemy-seconds-2026-12-19.md)) — done in a separate chat (prompt given 2026-12-19).
2. Enemy skills from Classic data (Slice 1 step 5; owner 2026-12-19: before the druid): mob spells, cast times, cooldowns, health thresholds from MaNGOS Zero `creature_ai_scripts`; per-zone PRs, Elwynn and Westfall first; enemy casts as a cast bar in the enemy turn. Start only after the enemy-seconds PR is merged (same battle files). Now 151 of 156 enemies have one skill.
3. Druid, rogue (Э7); Э8, Э9 after.

### Open owner questions

1. Still open: PLAN Х24, Х25.

## Handoff 2026-12-19 (mage part 2, Х28, Dampen/Amplify — before merge)

Contents of the start documents with line ranges: `python3 scripts/doc_toc.py`. Start here after [CLAUDE.md](../../CLAUDE.md) and [PLAN.md](../PLAN.md) (the single plan: «Сейчас» item 1). Earlier handoffs: [archive/ai-handoff-history.md](ai-handoff-history.md).

### State (2026-12-19)

- main = `96d334f` (#155 merged and published).
- Branch `claude/brave-planck-mzy6hn` (from `96d334f`): **Э7 mage part 2** — the rest of the Classic 1.12 trainer list. PR open, **waiting for the owner's «да» after phone screenshots; do not merge without it**. Record: [evidence/stat-01-mage-2-2026-12-19.md](../evidence/stat-01-mage-2-2026-12-19.md).
  - Generator: 16 chains in `SPELL_CHAINS`, numbers in `mage_numbers` (`secs`, `restore`, `school`, `drain`, `taken`/`heal`); `--check` clean, only `classic-spells.json` changed.
  - `010` `MAGE_TRAINER` 32 skills (no teleports/portals). `226`: Counterspell (off GCD, non-boss caster, silence 10 s), Polymorph after Frost Nova (`stun` + `brk` + `poly`, 2–3 foes, beast/humanoid, not boss/target, no hero DoTs), Mana Shield (`drain`), Fire/Frost Ward (shared cd, reflect from talents, `120`), Remove Lesser Curse, mana gem (`mageGemUse`, called from `170` like the healthstone).
  - Х26 resolved: `heroDotted` (`130`) — Polymorph and priest Shackle never pick a target with the party's own DoTs.
  - Acceptance: mage worst spec below 70% on no level (was 3); other classes row for row. Fingerprint: 83 of 300 rows changed, all with a mage. `class-rules-known.json`: 195 entries `STAT01-E7M2`.

### Next

1. Owner review of mage part 2 (screenshots sent); answer the open questions below; merge only on «да».
2. Enemy and pet turns in seconds ([battle-enemy-seconds-2026-12-19.md](../battle-enemy-seconds-2026-12-19.md)) — after mage part 2 unless the owner reorders.
3. Druid, rogue (Э7); Э8, Э9 after.

### Open owner questions

1. Dampen/Amplify Magic — owner 2026-12-19: «да, делай по этой схеме». Done on branch `claude/mage-dampen-amplify-1797691196` (stacked on #159): before-fight buff by the fight make-up (`mageMagicSetup`, `226`, called after enemy spawn in `110`), Magic Attunement available. Merge order: #158 → #159 → this PR, each only on the owner's «да».
2. Х28 fixed on branch `claude/hunter-scare-dots-1797690375` (stacked on the mage part 2 branch): Scare Beast and the succubus Seduction skip a target with hero DoTs. Its PR waits for #158.
3. Place of «enemy turns in seconds» in the queue (proposed: right after mage part 2). Still open: PLAN Х24, Х25.

## Handoff 2026-12-19 (after #155 merged; next: mage part 2)

Contents of the start documents with line ranges: `python3 scripts/doc_toc.py`. Start here after [CLAUDE.md](../../CLAUDE.md) and [PLAN.md](../PLAN.md) (the single plan: «Сейчас» item 1). Earlier handoffs: [archive/ai-handoff-history.md](ai-handoff-history.md).

### State (2026-12-19)

- main = `fe18fcd`: #155 merged and published («Publish Azerot» success; the live site itself not opened). A hero's turn plays in its own seconds, x1 = real time 1:1, x2–x8 speed up; white hits at weapon speed; same-second actions one after another; `?testspeed=N` for tests. Records: [evidence/battle-realtime-2026-12-18.md](../evidence/battle-realtime-2026-12-18.md) (#154, battle seconds in the engine), [evidence/battle-turn-display-2026-12-19.md](../evidence/battle-turn-display-2026-12-19.md) (#155).
- Owner 2026-12-19: enemy and pet turns in their own seconds, like the hero turn — **mandatory, later**: [battle-enemy-seconds-2026-12-19.md](../battle-enemy-seconds-2026-12-19.md) (plan, length estimate: about twice as long). Х27 (paladin seal) — not fixed, owner decision.
- Battle browser tests that do not measure real seconds run with `combined.html?testspeed=64` (`script-06/230`). A new battle browser test should do the same unless it checks x1–x8 timing.

### Next

1. Э7 mage part 2 (owner: next task). Scope from the previous handoff: Polymorph (like Shackle: `brk`/`shackleUp`), Counterspell (like Shield Bash / Pummel), Mana Gem (like the healthstone: below 35% mana, once a fight, only the mage — BoP, Unique), Conjure Water/Food (book only; water is Э9), Mana Shield, Fire/Frost Ward, Amplify/Dampen Magic, Remove Lesser Curse, Slow Fall, Detect Magic (book, out of combat); PLAN Х26 (control on a burning target) together with Polymorph.
2. Enemy and pet turns in seconds (after mage part 2 unless the owner reorders).
3. Druid, rogue (Э7); Э8, Э9 after.

### Open owner questions

1. Place of «enemy turns in seconds» in the queue (proposed: right after mage part 2).
2. Still open: PLAN Х24, Х25, Х26 (Х26 — with Polymorph in mage part 2).

## Handoff 2026-12-19 (turn display PR 2, later merged as #155)

Contents of the start documents with line ranges: `python3 scripts/doc_toc.py`. Start here after [CLAUDE.md](../../CLAUDE.md) and [PLAN.md](../PLAN.md) (the single plan: «Сейчас» item 1). Earlier handoffs: [archive/ai-handoff-history.md](ai-handoff-history.md).

### State (2026-12-19)

- main = `ed9995f`: #154 merged (battle second `at`/`end` on every event; the deploy «Publish Azerot» succeeded).
- Branch `claude/beautiful-davinci-2vn4vq` (from `ed9995f`): **PR 2 — a hero's turn shown whole, x1 = real time 1:1**. Owner 2026-12-19: «да на PR» (open the PR; merging needs a separate «да»). Details and numbers: [evidence/battle-turn-display-2026-12-19.md](../evidence/battle-turn-display-2026-12-19.md).
  - `script-06/170` `heroTurnPlay`: a hero's turn plays by the stamps on a display clock (speed x1–x8, pause stops it): telegraph before instants, cast bar for the cast's seconds, damage at `end`, channel ticks at their seconds, 0.5 s damage banner hold, carry of a cast past 6 s into the next turn. White hits (one number in the engine) split into equal swings at weapon speed in the seconds free of casts (`B.autoSwingSec`, `script-05/130`); the summary counts the original events once. Instants of the same second come at least 0.3 s apart.
  - `130` `hpView`: HP bars at the moment of the shown event. `150`: channel tick with its channel icon. `230`: `?testspeed=N` — test-only battle speed.
  - Engine unchanged: 450 battles, 65 448 events, hash `b227a7dd…` as on main.
  - New `scripts/test_battle_turn_seconds_browser.py` (real x1/x4); four battle tests run at `?testspeed=64`.
- Owner decisions 2026-12-19: А (white hits at weapon speed) and Г (same-second actions one after another); animations and effects come last, in CSS — until then the display must be clear without them; tests x32+; Х27 paladin seal — not fixed.

### Next

1. PR 2: open after the full browser run, CI green; merge only on the owner's «да».
2. Then mage part 2, druid, rogue (Э7); Э8, Э9 after.

### Open owner questions

1. Claude's proposal, not in the plan: enemy turns in seconds too (in Classic mobs swing at weapon speed; now an enemy turn is one blow at its start, ~1.4 s against a hero's 6 s). Would need a plan entry and owner agreement.
2. Still open: PLAN Х24, Х25, Х26.

## Handoff 2026-12-18 (real-time battle PR 1, later merged as #154)

Contents of the start documents with line ranges: `python3 scripts/doc_toc.py`. Start here after [CLAUDE.md](../../CLAUDE.md) and [PLAN.md](../PLAN.md) (the single plan: «Сейчас» item 1, real-time battle). Earlier handoffs: [archive/ai-handoff-history.md](ai-handoff-history.md).

### State (2026-12-18)

- main = `e0d3b25`: #153 merged (Э7 mage part 1). The live deploy of #153 was not checked in this session.
- Branch `claude/beautiful-davinci-2vn4vq` (from `e0d3b25`): **real-time battle, PR 1 — battle seconds in the engine**. Not pushed as a PR yet: the owner opens/merges only on a direct «да». Contents:
  - new part `src/scripts/script-05/125-battle-clock.js`, the one source of the battle second: one readiness tick = 6 s × `HERO_SPEED` / `TM` = 0.6 s; a turn starts at (ticks − overshoot / effSpd) × 0.6; inside a hero turn — `h.clock` × `secRate` (100 / effSpd at the turn start); channel ticks at their own second; time never goes back for one participant;
  - `emit` (`120`) stamps every event with `at` (seconds from the start, 1 ms); `skill` with a cast and `chan` also carry `end`; hooks in `nextActor`, `step`, `spendTime`, `spendGcd`, `autoAttack`, `use`, `channel`, `chanRun`, `heroClockStart/End` (`130`); API: `BATTLE_TICK_SEC`, `chanTicks`;
  - new test `scripts/test_battle_timeline.cjs` (7 checks); `docs/source-map.md` row for `125`.
- Proof that the battle did not change: [evidence/battle-realtime-2026-12-18.md](../evidence/battle-realtime-2026-12-18.md) — 450 battles, 65 448 events and the battle log byte for byte without `at`/`end`; `test_arms_proto` sha the same; `sim_player_path.cjs 20 --only accept` line for line; the HTML fingerprint differs only by this PR's code.
- Checks run: all 89 `scripts/test_*.cjs`, `build_classic_data.py --check`, `build_talent_window.py --check`, `check_source_edits.py`, `icon_assets.py` — green. Browser tests not run (the UI does not read `at` yet; they are part of PR 2).
- Size: about 60 lines of engine code and 130 lines of test.

### Next

1. PR 1 = #154 (CI green: 33 success, 1 skipped): merge on the owner's direct «да».
2. PR 2 — show each turn whole, in order, x1 = real time 1:1 (owner 2026-12-18 after the length estimate; not a shared live timeline, not team vs team). Units act one after another as the engine computes them; a hero turn plays its 6 s by the stamps (`at` − turn start): cast bar for the cast's seconds and damage at `skill.end`, channel ticks at their seconds, white swings and wand, off-GCD skills — every skill visible. A cast that runs past 6 s finishes in that turn's display; the next turn starts from its first event (debt). Enemy and pet turns: their blows at the turn start. x2/x4/x8 divide the same time; pause, «Стоп», «Полигон», summary as before; test mode stays fast. Files `script-06/170-battle-playback.js`, `180-battle-start.js`, if needed `150-battle-fx.js`; visual style is the owner's. All `scripts/test_*browser*.py` and the CI python checks (Playwright 1.56 linked to `/opt/pw-browsers`, see the archive handoff); phone video or screenshots 412×915 ×2 (mage Fireball and Arcane Missiles, hunter, warrior at x1 and x4).
   Estimate (150 battles, median, enemy turn 0.8 s): one hero ~44 s at x1, 11 s at x4, 6 s at x8; party of three ~52 s / 13 s / 7 s.
3. Then mage part 2, druid, rogue (Э7); Э8, Э9 after.

### Open owner questions

1. PLAN Х27: the paladin's seal right after Judgement starts up to 1 s past the turn (46 of 1134 paladin actions). Not needed for the display (Claude's recommendation); the owner decides whether to forbid starting actions after 6 s — now or with the balance pass.
2. Still open: PLAN Х24, Х25, Х26.

Answered 2026-12-18: death on a shared timeline — moot, the battle is shown turn by turn (a unit never acts after its death in the display order).

## Handoff 2026-12-18 (mage part 1, later merged as #153)

Contents of the start documents with line ranges: `python3 scripts/doc_toc.py`. Start here after [CLAUDE.md](../../CLAUDE.md) and [PLAN.md](../PLAN.md) (the single plan: «Сейчас» item 1, Э7). Earlier handoffs: [archive/ai-handoff-history.md](ai-handoff-history.md).

### State (2026-12-18)

- main = `36d7349`: #152 merged (cleanup: PLAN wording, mage teleports note, Э9 water, browser test of the sacrifice block).
- Branch `claude/mage-classic-qp84fr` (from `4fb3a7e`, main `36d7349` merged in): **Э7 mage part 1**; owner 2026-12-18 «Фикс и в лайв» after the screenshots and answers below. Contents:
  - generator: mage chains in `SPELL_CHAINS`, `MAGE_TALENTS`, `MAGE_NUMBERS`, `mage_numbers` (`scripts/build_classic_data.py`); `--check` clean, other classes unchanged; Frost Armor 168 tooltip added;
  - trainer list 16 skills to 34 (`MAGE_TRAINER`, `010`), the same for every spec; talent-only: Pyroblast, Blast Wave, Combustion, Presence of Mind, Arcane Power, Ice Barrier, Cold Snap, Ice Block;
  - three talent trees (49, `scripts/data/classic-mage-talents.json`, `MAGE_ARCANE/FIRE/FROST` in `240`, window `src/talents/mage.json`, backgrounds `bg-41/61/81`);
  - one AI `226-mage-classic.js` (old mage branches in `150` removed, `frostNova()` and the kite branch too); channels by `130`, Arcane Missiles roll to hit once (X25 closed for the mage); slows only on running; Frost Nova roots only enemies in melee with the mage; Blink only after the nova; Ice Block and Evocation once a fight / once a dungeon run (`iceBlockUsed`, `evocUsed` in carry, `180`, rest refreshes); armor by spec and level and Arcane Intellect (whole party, highest rank) the whole fight;
  - removed: invented spec passives (shatter, arcconc, arcinst), battle-start «Мана-щит» (`CLASS_TOOLS` now empty), mage training ward, old Presence of Mind (double damage), combust +40%, Arcane Power ×1.3 in `120`;
  - Frost Nova roots: direct damage breaks them (`brkHit`, `120`; Classic 122 «Damage caused may interrupt the effect»; DB2 has no flag or threshold, so «direct damage always» is the adaptation), DoT ticks and Blizzard (`periodic`) do not; the mage steps out of melee right after the nova (during its GCD); other roots unchanged (no damage clause in Classic);
  - names ruRU (Чародейские снаряды, Чародейский взрыв, Мощь тайной магии; effect names from Wowhead locale 7), icons in `script-04` (`skill:`), `100`/`230` (`effect:`), 6 icons vendored.
- Evidence: [evidence/stat-01-mage-2026-12-18.md](../evidence/stat-01-mage-2026-12-18.md). Acceptance: the mage's worst spec below 70% on 3 levels instead of 10 (18–20: 62–68% instead of 21–68%); Fire below 70% only at 20 (67%); Frost at 18–20 weaker than on main (62–70% vs 72–78%: the old frost lived on invented passives; owner: keep until the balance pass). Other classes line for line unchanged. Fingerprint: 105 of 300 rows changed, every one with a mage.
- Checks run: all `scripts/test_*.cjs` green (new `test_mage_classic.cjs`, 11 groups; 13 old tests updated for the 1.12 mage — see the evidence file); `build_classic_data.py --check`, `build_talent_window.py --check`, `check_source_edits.py`, `icon_assets.py`, `test_coin_assets.py` clean; `build_game.py`, `build_combined_preview.py` built; browser tests — see «Browser» below.
- Size: about 820 added / 170 removed lines of code and tests (without generated data and assets) — part 1 only; part 2 is a separate PR.

### Next

1. Mage part 1 PR: open, green CI, merge (owner «Фикс и в лайв» 2026-12-18), check the live deploy.
2. Mage part 2: Polymorph (as Shackle: `brk`/`shackleUp`), Counterspell (as Shield Bash / Pummel), Mana Gem (as the healthstone: below 35% mana, once a fight, only the mage — Wowhead: BoP, Unique), Conjure Water/Food (book only; water is Э9), Mana Shield, Fire/Frost Ward, Amplify/Dampen Magic, Remove Lesser Curse, Slow Fall, Detect Magic (book, out of combat); PLAN Х26 (control on a burning target) with Polymorph.
3. Owner 2026-12-18: right after the mage — real-time battle (one timeline in seconds, everyone acts at once), two PRs (PLAN «Записано на будущее»). Then druid, rogue (Э7); Э8, Э9 after.

### Open owner questions

1. PLAN Х24 (rename «учебный набор» / `neutralTraining`), Х25 (Mind Flay still rolls a miss every tick), Х26 (Shackle broken by Flamestrike's burn — decide with Polymorph in part 2).

Answered 2026-12-18: Frost Nova roots as in Classic (direct damage breaks), the mage steps out right after the nova, Frost at 18–20 weaker is fine until the balance pass.

### Browser

Python-playwright 1.56 with the preinstalled Chromium 1243 linked as 1194 (`PLAYWRIGHT_BROWSERS_PATH` to a folder of symlinks). Run on 2026-12-18: all 37 `scripts/test_*browser*.py` and the other python checks from CI (`test_combined_preview`, `test_dungeon_lobby`, `test_entry_preview`, `test_hero_layout`, `test_hero_skill_groups`, `test_hero_tree_navigation`, `test_mobile_art`, `test_neutral_training_combined`, `test_party_quest_ui`, `test_world_content_snapshot`, `test_world_map_saves`, `test_coin_assets`) — green.
- `test_entry_preview` needs `build_entry_preview.py` first; `test_hero_layout` needs the build made at the committed HEAD (build identity check).
- `test_hero_layout` updated for the mage: the «Таланты» tab is expected for every class with a 1.12 tree (`src/talents/<cls>.json`), and the book's expected list includes talent skills (Pyroblast, Blast Wave, Combustion), as for the other classes.
- Battle log fix found by the screenshots (`script-06/170-battle-playback.js`): the turn's damage is named after the main skill, not an instant off-GCD one (it read «Присутствие разума по 5 целям»; the same happened before with Inner Focus / Divine Favor); hits on one target (channel ticks) count as one target, not «по 5 целям». Battle browser tests re-run green after it.
- Phone screenshots (412×915 ×2, not committed): `test-results/mage-shots/` — book, three trees, Polygon fight with Arcane Missiles channelling, summary.


## Handoff 2026-12-17 late night (warlock part 2, later merged as #151)

Contents of the start documents with line ranges: `python3 scripts/doc_toc.py`. Start here after [CLAUDE.md](../../CLAUDE.md) and [PLAN.md](../PLAN.md) (the single plan: «Сейчас» item 1, Э7). Earlier handoffs: [archive/ai-handoff-history.md](ai-handoff-history.md).

### State (2026-12-17, late night)

- main = `21a83ea`: #150 merged (warlock part 1).
- Branch `claude/compassionate-ritchie-2e7gqv`: **Э7 warlock part 2**, not merged, no PR yet (the owner merges only on a direct «да» after approving the phone screenshots). Contents:
  - generator: 13 new chains in `SPELL_CHAINS` (healthstone, soulstone, banish, drainmana, creckless, shadowward, exhaustion, sacrifice, soullink, four summons) and their numbers in `warlock_numbers`; old skills unchanged;
  - trainer list 27 skills (+ Create Healthstone 10, Curse of Recklessness 14, Create Soulstone 18, Drain Mana 24, Banish 28, Shadow Ward 32);
  - `229-warlock-classic.js`: healthstone for every party hero (used by itself below 35% health, once a fight), soulstone on the healer (no healer → the warlock; once a fight, in a dungeon once a run, carried by `soulstoneUsed`), dead demon resummoned (10 s cast as turn debt; Fel Domination, Master Summoner), Demonic Sacrifice below 20% demon health, Soul Link, Curses of Exhaustion and Recklessness, Banish, Drain Mana (creatures' Classic mana now on the enemy, `110`), Shadow Ward, Improved Healthstone and Drain Soul/Mana;
  - `090`: the invented 3-turn PET_REVIVE removed (a dead hunter pet waits for Revive Pet as before);
  - `120`: Demon Armor no longer adds an invented 15% damage reduction on top of its armor (bug: 1000 hit → 738 instead of 888);
  - Fel Concentration (with Drain Mana) and Intensity also keep a channel against blows during it (owner 2026-12-18), `warlockKeepChance` in `229`, used by `chanHits` in `130`;
  - effect names as in Classic: «Воскрешение камнем души» (20707) and the four Demonic Sacrifice buffs, with `effect:` entries in the icon registry (`script-04`), icon `spell_shadow_soulgem` vendored.
- Review fixes 2026-12-18 (branch `claude/cool-darwin-ra9y04`, on top of `f260bb9`): Curse of Exhaustion slows only running and is actually cast (`approachComing` in `160`); death ends a channel before the soulstone; the raised warlock gets Demon Skin/Armor back and loses Soul Link and Sacrifice; Soul Link breaks in `kill`. Owner 2026-12-18: no sacrifice with Soul Link; summons unlimited, Fel Domination once (a dungeon: once a run); the Sacrifice buff lasts its Classic 30 min (times from a minute shown in minutes). See the evidence file, section «Независимая проверка».
- Evidence: [evidence/stat-01-warlock-2-2026-12-17.md](../evidence/stat-01-warlock-2-2026-12-17.md) (sources, adaptations, acceptance). Acceptance: the warlock's worst spec ≥ 90% at every level 2–20 (13: 69 → 90); all of the gain comes from the stones (with them switched off the output equals main line for line). Other classes line-for-line unchanged.
- Checks run: all 87 `scripts/test_*.cjs` green; `build_classic_data.py --check`, `build_talent_window.py --check`, `check_source_edits.py`, `icon_assets.py`, `test_coin_assets.py` clean; browser tests (python-playwright 1.56 linked to the preinstalled Chromium 1243) — see the evidence file. Screenshots: `test-results/warlock2-shots/` (412×915 ×2; not committed).

### Next

1. Warlock part 2 — PR #151 (owner 2026-12-18: «в лайв»: sacrifice buff holds the whole dungeon run, carried as `sacrificed`; Banish ending inside a turn works like a stun — the enemy acts the rest of the turn and takes damage in the same share, `banishCover` in `229`).
2. Then mage, druid, rogue (Э7); Э8 items (Firestone, Spellstone) and Э9 consumables after.

### Open owner questions

- (resolved 2026-12-18) The sacrifice buff holds the whole dungeon run; Banish partial turn symmetric.
- (resolved 2026-12-18) Demonic Sacrifice is the player's choice before the fight: block «Жертвоприношение до боя» in «Отряд» (save key `hero.sacrifices`, like `traps`); the chosen demon stays out, the buff runs 30 min; the AI never sacrifices in combat. Owner to approve the block's look (phone screenshot).

- Solo warlock (no healer in the party) puts the soulstone on himself. It is worth only 0–3% in acceptance (18–20). Keep, or soulstone only on another hero?
- Curse of Recklessness only on a boss with two physical fighters — fine as the rule?
- PLAN Х24 (rename «учебный набор» / `neutralTraining`) and Х25 (Mind Flay and Arcane Missiles still roll a miss every tick).

Future (PLAN «Записано на будущее», not now): one place for all pre-fight choices; companions' pre-fight choice easier to reach; warlock demon quests (10/20/30).

## Handoff 2026-12-17 night (warlock part 1 on its branch, later merged as #150)

Contents of the start documents with line ranges: `python3 scripts/doc_toc.py`. Start here after [CLAUDE.md](../../CLAUDE.md) and [PLAN.md](../PLAN.md) (the single plan: «Сейчас» item 1, Э7). Earlier handoffs: [archive/ai-handoff-history.md](ai-handoff-history.md).

### State (2026-12-17, night)

- main = `4a1a3ec`: #149 merged (hunter parts 2–3).
- Branch `claude/wizardly-pasteur-6d6bvd`: **Э7 warlock part 1**, not merged, no PR yet (the owner merges only on a direct «да» after approving the phone screenshots). Contents:
  - Classic 1.12 trainer list to 60 (`WARLOCK_TRAINER`, `010`; 21 skills, the same for every spec) and ranks from `src/generated/classic-spells.json` (`SPELL_CHAINS` and `warlock_numbers` in `scripts/build_classic_data.py`);
  - three talent trees (50 nodes, `scripts/data/classic-warlock-talents.json`, `WARLOCK_AFF/DEMO/DESTRO` in `240`, window `src/talents/warlock.json`, backgrounds 301–303);
  - one AI with durations in seconds in `229-warlock-classic.js`: Demon Skin/Armor the whole fight, curses (one per enemy), DoTs, Fear and Howl holding their seconds, Death Coil, Drain Life/Soul (one hit roll at application), Life Tap, Dark Pact, Health Funnel, Hellfire, Rain of Fire, finishers;
  - demon talents act on the demon (`090`: `skillMul`, `castCut`, `cdCut`).
- Owner decisions 2026-12-17: no soul shards; a healthstone for every party hero; the soulstone on the healer, once a fight; Firestone/Spellstone in Э8; a dead demon is resummoned in combat.
- Evidence: [evidence/stat-01-warlock-2026-12-17.md](../evidence/stat-01-warlock-2026-12-17.md). Acceptance: the warlock is below 70% only at 13 (Destruction 69%; before 45–65% at 13 and 16–20). The other classes are line-for-line unchanged.
- After the owner's answers: 1.12 icons for Improved Succubus and Tainted Blood; hunter pet happiness ×1.25 on its spells too (hunter acceptance ±1–3%, all ≥ 70%).
- Checks run: all `scripts/test_*.cjs` green (new `test_warlock_classic.cjs`); `build_classic_data.py --check`, `build_talent_window.py --check`, `check_source_edits.py` and `icon_assets.py` clean; 16 browser tests passed locally (python-playwright 1.63 on the preinstalled Chromium; CI uses 1.56). Screenshots: `test-results/warlock-shots/` (412×915 ×2; not committed).

### Next

1. The owner approves the screenshots, then «да» → PR, CI green → merge.
2. Warlock part 2 (second PR): healthstone and soulstone, demon resummon in combat (instead of the invented 3-turn return in `090` PET_REVIVE) with Fel Domination and Master Summoner, Demonic Sacrifice, Soul Link, Curse of Exhaustion, Improved Healthstone/Drain Soul, Banish, Drain Mana, Curse of Recklessness, Shadow Ward.
3. Then mage, druid, rogue; Э8 items and Э9 consumables after.

### Open owner questions

- PLAN Х24 (rename «учебный набор» / `neutralTraining`) and Х25 (Mind Flay and Arcane Missiles still roll a miss every tick).
- Answered 2026-12-17 (see the evidence file): 13 ur. 69% stays; Searing Pain threat unchanged; Improved Succubus and Tainted Blood icons as in 1.12; no +15% spell power for demons (pets scale only from 2.0.1); hunter pet happiness ×1.25 on all its damage.

Future (PLAN «Записано на будущее», not now): one place for all pre-fight choices; companions' pre-fight choice easier to reach; warlock demon quests (10/20/30).

## Handoff 2026-12-17 evening (#148 merged, #149 open)

Contents of the start documents with line ranges: `python3 scripts/doc_toc.py`. Start here after [CLAUDE.md](../../CLAUDE.md) and [PLAN.md](../PLAN.md) (the single plan: «Сейчас» item 1, Э7). Earlier handoffs: [archive/ai-handoff-history.md](ai-handoff-history.md).

### State (2026-12-17, evening)

- main = `95363df`: **#148 merged** by the owner's «да» (Э7 hunter part 1: Classic 1.12 trainer list and ranks to 60, three talent trees, AI `228-hunter-classic.js`, seconds, pet Growl on Classic threat ranks only on an enemy that does not hit the tank, Revive Pet). Pages publish started on `95363df` — check it went green.
- **#149 open** (branch `claude/wizardly-newton-jqqcw4`, now based on main): hunter part 2 and 3 — four pet families (turtle, cat, wolf, owl; Classic skills, 1.12 family modifiers per Wowpedia), no hunter pet before 10, pet and trap chosen before the fight in «Отряд» (companions in their catalog card), Frost Trap, Distracting Shot with AI, Aspect of the Wild vs nature bosses, Scorpid Sting for future PvP, Aspect of the Cheetah ×1.3 on the map; new save field `traps`; docs tidy (PLAN facts as of 2026-12-17, INDEX, next-session prompt). Merge only on the owner's direct «да»; the session watching it may be gone — check CI yourself.
- Evidence: [evidence/stat-01-hunter-2026-12-17.md](../evidence/stat-01-hunter-2026-12-17.md) (parts 1–3, acceptance before/after). Hunter below 70% at 5, 8, 9 (no pet before 10): owner — keep, «так игралось в Classic».

### Next

1. #149: CI green → owner «да» → merge.
2. **Э7 warlock** (new chat, one PR ≤ ~1500 lines): Classic 1.12 trainer and ranks to 60 from the offline snapshots (`scripts/data/`, generator `scripts/build_classic_data.py`), three talent trees (`scripts/fetch_class_talents.py warlock --ru`), AI in its own part like `228-hunter-classic.js`, durations in seconds (Х17); the pattern is [warrior-classic-spec.md](../warrior-classic-spec.md) and the hunter evidence. Demons already on Classic bodies (К2, #146/#147).
3. Then mage, druid, rogue (owner 2026-12-17: all classes this week); Э8 items and Э9 consumables after.

### Open owner questions

- Warlock acceptance below 70% at 13 and 16–20 (with the imp and the voidwalker).
- Demon spell power +15% of the warlock's (MaNGOS has it, original 1.12 likely not).
- Felhunter Tainted Blood icon: placeholder, the owner picks.
- Hunter pet happiness ×1.25 applies to white damage only, the family modifier to all pet damage — check against Classic.
- Protection with a shield 0–47% vs two enemies at 10–20; warrior acceptance repeat after LOOT-04/05, LOOT-02 and Э9.

Future (PLAN «Записано на будущее», not now): one place and style for all pre-fight choices; companions' pre-fight choice easier to reach; hunter pet training and Feed Pet; warlock demon quests (10/20/30); at most two enemies before 10 (idea).

## Handoff 2026-12-16 (Э7 data snapshots, before K2)

Contents of the start documents with line ranges: `python3 scripts/doc_toc.py`. Start here after [CLAUDE.md](../../CLAUDE.md) and [PLAN.md](../PLAN.md) (the single plan: «Сейчас» item 1, Э7 next). Earlier handoffs: [archive/ai-handoff-history.md](ai-handoff-history.md).

## State (2026-12-16)

- main = `644f78d` (#144 merged and deployed: shorter session start, plan journal archive, `scripts/doc_toc.py`). Before it `8bcfeac` (#143, Э4б part 2).
- Branch `claude/confident-carson-yjleey` = **PR #145, open, not merged**: Improved Cleave as in Classic — only the Cleave bonus grows, +40/80/120% (`WARRIOR_IMP_CLEAVE` in 220, `rankHit` in 120; the old whole-blow multiplier removed from 240 `talentDmgMul`); test group 20 in `test_warrior_ranks.cjs`; PLAN Х19 closed. Owner 2026-12-16: keep working in this one branch, merge everything together later — merge only on the owner's direct «да».
- Э4б (warrior) is done until items.

## Next

1. Э7 step К2 — pets on Classic bodies, in the same branch. Not started in the code (owner 2026-12-16: «делай только то, что можешь на 100%»). What is known:
   - Bodies (health, mana, armor, stats per level) are in MaNGOS Zero `World/Setup/FullDB/pet_levelstats.sql` (offline, raw.githubusercontent.com works): imp 416, voidwalker 1860, succubus 1863, felhunter 417, hunter pets entry 1 (creature 69 Timber Wolf). Generator: add to `scripts/build_classic_data.py`, output `src/generated/classic-pets.json`.
   - Check before trusting: in the draft the succubus health fell between some levels — read the source rows first.
   - Formulas (mangoszero Pet.cpp `InitStatsForLevel`, StatSystem.cpp): armor = row armor + 2 × agi; AP = 2 × str − 20 (imp: str − 10); melee = (lvl − lvl/4 … lvl + lvl/4) + AP / 14 × attack time; hunter pet ×1.25 happy / ×0.75 unhappy (happiness — a rule 15 question to the owner); warlock pet +15% of the owner's max(fire, shadow) spell damage.
   - Pet spells (Firebolt, Torment, Lash of Pain, Bite…) need `nether.wowhead.com` / `wago.tools`, closed here — ask the owner to open them, or leave spells as they are and record it.
2. Owner question: Protection with a shield wins 0–47% vs two enemies at 10–20 (weak quest one-handers, small block) — raise it through loot (LOOT-04/05), a solo rule for the Protection AI, or wait?

## Open from earlier sessions

- Acceptance «worst spec ≥70% vs two enemies of its level» — the warrior is still below; repeat after LOOT-04/05, LOOT-02 and Э9 (owner 2026-12-14).
- Vendor shields (`vendorGear`) carry no block and no shield flag — LOOT-04 replaces them.
- Э7 (five old classes), К3/К4/К7, Б3 remainder, X17 for other classes — as in PLAN «Сейчас» and «Висящие хвосты».

## Offline data for Э7 (2026-12-16, network session)
- PR #145 is merged (main 38e5256); the "open" note above is stale.
- `scripts/data/classic-class-trainers.json`: trainers of the five classes (mage 5497, rogue 917, hunter 5516, warlock 906, druid 5504; MaNGOS Zero), teach spell → learned spell (792), learned spells per class, pet skill lines (warlock demons and hunter families → spell ids).
- `scripts/data/classic-class-spell-misc.json`: 1137 spells, durations, cast/range indexes, effects (base points, aura, period, trigger) from client tables.
- `scripts/data/classic-pet-spell-tooltips.json`: Wowhead tooltips of all 345 pet spells (K2 needs no network). `scripts/data/classic-class-spell-tooltips.json`: Wowhead tooltips of the 461 class spells that were missing; with what the repo already had, Э7 needs no network. Numbers come from effects (EffectBasePoints+1 … +DieSides); texts in the next network session.

## Handoff 2026-12-15 (after #143, Э4б part 2 merged)

Contents of the start documents with line ranges: `python3 scripts/doc_toc.py`. Start here after [CLAUDE.md](../../CLAUDE.md) and [PLAN.md](../PLAN.md) (the single plan: «Сейчас» item 1, Э4б). Earlier handoffs: [archive/ai-handoff-history.md](ai-handoff-history.md).

### State (2026-12-15)

- main = `8bcfeac` (#143 merged and deployed 2026-12-15 on the owner's «да»: Э4б part 2 — shield block value, Last Stand, Sweeping Strikes, dead warrior AI removed; plan rule 15). Before it `eefd616` (#142, Э4б part 1).
- Branch `claude/confident-carson-yjleey` = **Э4б part 2** — merged as PR #143: shield block value, Last Stand and Sweeping Strikes as in Classic, dead warrior AI removed, block value on the hero card, a shield in the simulator's Protection set.
- Evidence: [evidence/stat-01-warrior-shield-2026-12-15.md](../evidence/stat-01-warrior-shield-2026-12-15.md) — table, commands run, acceptance before/after, not done.
- Owner 2026-12-15: «да делай все по войну» — paladin block stays −30% until Э6 (option «б»); «Доделывай все здесь» — all of it in PR #143; «по вопросам да и да» — a shield in the simulator's Protection set from 10, the block value on the hero card.

### What part 2 did (code)

- `CLASSIC.shieldBlockValue(block, str)` (core): shield block + Str / 20 − 1, ≥ 0 (cmangos `Player::GetShieldBlockValue`).
- Data through generators only: `build_quest_data.py` puts `block` on every shield from `scripts/data/classic-shield-block.json` (an unknown shield fails the build); `build_start_outfits.py` takes it and checks it against `item_template.block`; `build_classic_data.py` adds the shield block as the 7th number of a companion shield (`shieldOrder`), scaled by a quality step measured on Classic shields (`ratio.*.block`).
- Hero: `script-06/020 equipmentStats` passes `block` and `shield`; `classicHero` returns `shield`, `blockValue`; `h.classic.shield/blockValue` (110). Companions: `outfitSet` sets them from the set's shield.
- Fight: a warrior with a shield blocks (5% + talents, +75% under Shield Block); the block takes the block value off the hit after armor and Shield Wall, a full block deals 0 (event `blocked`, «Блок» over the figure). No shield → no block, and `has()` in `warriorTurn` hides Shield Bash/Block/Slam. Shield Block: 5 s from the rank's `secs`, 1 attack, Improved +1 attack and +0.5/1/2 s (`SHIELD_BLOCK`). Shield Slam: rank + block value (`rankHit`).
- Paladin block untouched (`paladinBlockChance`, −30% × `blockMul`).

### Also in PR #143

- Last Stand: `lastStandOn`/`lastStandOff` (220) — +30% max and current health for 20 s; at the end health − bonus, never below 1, nothing for the dead (cmangos `Aura::HandleAuraModIncreaseHealth`, 12976); `effectsEnd` (120) calls `lastStandOff`, a dungeon room end too (180). The AI presses it under 40% health; `lastStandUsed` keeps once per fight / dungeon run. The old auto-immortality (`undying`) is gone.
- Sweeping Strikes: `ARMS_PROTO.sweeping` {rage 30, cd 5 turns = 30 s, charges 5, secs 20}; `h.sweepSec` runs down in `effectsEnd`.
- Removed: `warrior_*` cases of `heroActCore` (150), `armsProtoAct` (220), `SHIELD_BLOCK.turns` — unreachable (`heroAct` sends every warrior to `warriorTurn`); fingerprint unchanged.
- Hero card (script-06 230): «Значение блока: N» for a warrior with a shield, in the «Цель» line style.
- `lib_reference_gear.cjs`: from level 10 Protection wears a one-hander and a shield.

### Next

1. The warrior is done until items (owner 2026-12-15): next by the plan — Э7, pets first (К2), one class per PR. Data needs `nether.wowhead.com` and `wago.tools`, closed in the current environment's network — ask the owner to open them.
2. Owner question: Protection with a shield wins 0–47% vs two enemies at 10–20 in the report (weak quest one-handers, small shield block) — raise it through loot (LOOT-04/05), a solo rule for the Protection AI, or wait?
3. Then the plan: Э7 (five old classes, pets К2), X17 for the other classes with Э5–Э7.

### Open from earlier sessions

- Acceptance «worst spec ≥70% vs two enemies of its level» — the warrior is still below; repeat after LOOT-04/05, LOOT-02 and Э9 (owner 2026-12-14).
- Vendor shields (`vendorGear`, azerot items) carry no block and no shield flag — LOOT-04 replaces them with Classic vendor items.
- Э7 (five old classes, pets К2), К3/К4/К7, Б3 remainder, X17 for other classes — as in PLAN «Сейчас» and «Висящие хвосты».

## Handoff 2026-12-15 (after #142, Э4б part 1 merged)


### State (2026-12-15)

- **Э4б part 1 merged into main** (PR #142, owner 2026-12-15: «записать, что сделано, что не сделано, и влить в лайв»), on top of `4d61a3f` (#141, Э4). Branch `claude/dreamy-hopper-os1xvy` = the Э4б spec and data + part 1.
- Before the merge CI `test (layout-battle)` was red: `test_battle_numbers_browser.py` met «Иммунитет» (diminishing stuns, approved style `.ffct.immune` #f2f2f2) and knew only four colours — the test now accepts it.
- Evidence: [evidence/stat-01-warrior-effects-2026-12-15.md](../evidence/stat-01-warrior-effects-2026-12-15.md) — what changed (table), commands run, acceptance before/after.

### What part 1 did (code)

- Effect durations of the warrior in Classic seconds on the fight clock: field `sec` on an effect; `startTurn` sets `cover` (share of the bearer's turn), `effectsEnd` (120, called from `step`) takes 6 s at the end of the bearer's turn; a self-buff counts from its second in the turn (`addEffect`). Stuns shorter than a turn take their seconds from the enemy's turn (`turnFrac`); `stunned()` replaces the `kind === 'stun'` checks in `step`. Diminishing stuns against creatures (`stunSecs`, groups `trigger`/`control`). Other classes keep `turns` (X17).
- Battle Shout: `warriorShoutStart` in `warriorClassicSetup` (fight start, no rage, strongest on the party), attack power via `meleeAP(h)` in `classicHit` and Bloodthirst. Demoralizing Shout: effect `demo` with `ap`, `demoShare(e)` in `damage()` and the healer's hit guess; creature attack power `meleeAP` from `creatureInFight` (core). Mortal Strike −50% 10 s; Bloodthirst 5 hits × rank (`bloodthirstHeal`, white swings counted one by one); Death Wish −20% armor and resistances (`armorAfterSunder`, `resistOf`); Retaliation `retaliate` (counters = swings of the enemy's turn); Shield Wall −75% (+3/+5 s); Bloodrage 20% base health (`CLASSIC.baseHealth`), +10 now (+2/+5), `ragegen` +1/s; Disarm and Piercing Howl not used by the AI; Hamstring is a cheap strike at the end of the list.
- Generator `build_classic_data.py`: rank field `weapon` (`real` effect 17 / `normalized` 121); `rankHit` passes `real` to `classicHit`.
- UI: `B.effTimeText(f)` — seconds («8 с», non-breaking space) or turns on the figure badges and the hero card; card notes for `demo`, `retaliation`, `ragegen`.

### Next

1. **Э4б part 2, shield block value** (spec §5), a new branch from main: `block` field of shields from `scripts/data/classic-shield-block.json` through `build_quest_data.py` (`loot_item`: quest items are Classic entries), `build_start_outfits.py`, companion shields in `build_classic_data.py` (`item_template.block`); `equipmentStats` (script-06 020) → `classicHero` bonuses → hero block value = shield block + Str/20 − 1 (cmangos); `damage()` block removes the block value, not 30% (`PROT_CFG.blockReduction`); Shield Block 75% for 5 s, +1 attack and +0.5/1/2 s from Improved Shield Block (the spec's «+2 s a rank» is wrong — talent snapshot); Shield Slam + block value; reference gear of the simulator. Ask the owner first whether the paladin's block follows (plan rule 13).
2. Owner questions from part 1: Last Stand as in Classic (+30% max HP for 20 s)? Sweeping Strikes of the Arms prototype (6 turns cd, 4 turns) vs Classic (30 s cd, 20 s)?

### Open from earlier sessions

- Acceptance «worst spec ≥70% vs two enemies of its level» — the warrior is still below (10–67% at 10–20); repeat after LOOT-04/05, LOOT-02 and Э9 (owner 2026-12-14).
- Э7 (five old classes, pets К2), К3/К4/К7, Б3 remainder — as in PLAN «Сейчас» and «Висящие хвосты».
- Dead warrior code (`150-hero-ai.js` `warrior_prot`/`warrior_armsproto`, `armsProtoAct` in `220`) — separate cleanup PR (spec §7).

## Handoff 2026-12-14 (after #141, Э4б data and spec ready)

### State (2026-12-14, after #141)

- main = `4d61a3f`: PR #141 (Э4) merged on the owner's «да». Warrior rage abilities deal Classic rank damage and cost Classic rage; data `src/generated/classic-resource-ranks.json`, engine `resourceRank` (`script-05/060`), `rankHit` (`120`). Evidence: [evidence/stat-01-warrior-ranks-2026-12-14.md](../evidence/stat-01-warrior-ranks-2026-12-14.md).
- Also in #141: `scripts/test_hero_card_browser.py` was flaky on main too (an open card holds the fight, so the enemy-card retries never let an effect land); the retry now closes the card and lets a turn play (8/8 local runs green).
- Branch `claude/dreamy-hopper-os1xvy` on top of `4d61a3f`: data and docs for Э4б, no engine change (the `test_arms_proto.cjs` fight fingerprint is unchanged) — [warrior-classic-spec.md](../warrior-classic-spec.md), generator fields `secs`/`ap`/`heals` in `classic-resource-ranks.json`, snapshots `classic-warrior-spell-misc.json`, `classic-shield-block.json`, `classic-warrior-talents.json`. No PR yet: Э4б's PR is opened from this branch.

### Next: Э4б — the warrior's effects as in Classic

The owner (2026-12-14): «вар уже должен быть на рельсах Classic» — Э4 moved only damage and rage; buffs, debuffs and durations are still the old ones. Everything needed is in [warrior-classic-spec.md](../warrior-classic-spec.md): every mismatch with file:line, the Classic number and spell id, the sources inside the repository (no network needed), the MaNGOS creature-damage formula for Demoralizing Shout, weapon normalization per ability, diminishing returns of stuns, and the owner's answers (§6). All of §6 is decided (item 1, durations in seconds on the fight clock — owner «да» 2026-12-14). Buffs carried between fights and rebuffing are tail Х22, not Э4б.

Also recorded this session: tails Х20 (fleeing mobs, Hamstring/Piercing Howl) and Х21 (Disarm after К4) in PLAN; world PvP stays the idea IDEA-01 in OPEN-WORK (figures walk in from the map edge, tap to fight, Classic PvP rules).

### Prompt for the next session (works without external databases)

```
Прочитай CLAUDE.md, docs/PLAN.md, docs/AI-HANDOFF.md и docs/warrior-classic-spec.md.
Задача — Э4б: эффекты и длительности воина по Classic 1.12 в движке (spec §3–6). Данные уже готовы и перегенерированы
(src/generated/classic-resource-ranks.json: secs, ap, heals; scripts/data/classic-warrior-spell-misc.json,
classic-shield-block.json, classic-warrior-talents.json) — генератор и сеть не нужны. Ничего не выдумывай (правило 14).
Ответы владельца — spec §6, все решены (длительности — секундами по часам боя; сухожилия/вой — Х20; разоружение — Х21);
перенос баффов между боями — Х22, не в этой задаче.
1. Работай поверх ветки claude/dreamy-hopper-os1xvy (на ней спецификация и данные; в main их ещё нет), PR из неё.
2. Движок script-05 (220-warrior-classic.js, 120-battle-core.js, 130-auto-use.js):
   Боевой крик → сила атаки ранга (в начале боя, без ярости, у спутника тоже; не складывается — сильнейший),
   Деморализующий → −min(X, сила атаки существа)×6/14 урона за ход, Смертельный удар −50%, Кровожадность 5 ударов по N,
   Жажда смерти −20% брони, Возмездие ответным ударом, Глухая оборона −75%, Кровавая ярость 20% базового здоровья
   (+10 сразу, +10 за 10 с), Разоружение без снижения урона и без применения ИИ (Х21), сухожилия и вой без
   замедления атак (Х20), длительности из secs,
   нормализация только у Смертельного удара/Превосходства/Вихря (spec §4). Значение блока щита (spec §5) —
   поле block в данных вещей из scripts/data/classic-shield-block.json через их генераторы, Блок щитом и Мощный удар щитом.
   Если PR выходит больше ~1500 строк — раздели (например, щит отдельно).
3. Тесты: расширь scripts/test_warrior_ranks.cjs; все scripts/test_*.cjs; браузерные test_hero_card_browser.py,
   test_level_notify_browser.py, test_new_player_path_browser.py (pip install playwright==1.63.0).
   Если сменится отпечаток test_arms_proto.cjs — обнови фикстуру с записью, почему.
4. Приёмка: node scripts/sim_player_path.cjs 20 --only accept — таблица до/после для воина в docs/evidence/.
5. Жди зелёных проверок, вливать только по прямому «да» владельца.
В конце обнови PLAN.md (Э4б, хвосты Х17/Х19 для воина) и замени AI-HANDOFF.md.
```

### Open from earlier sessions

- Acceptance «worst spec ≥70% vs two enemies of its level» — repeat for the warrior after LOOT-04/05, LOOT-02 (auction with crafted items) and Э9 (owner 2026-12-14).
- Э7 (five old classes, pets К2), К3/К4/К7, Б3 remainder — as in PLAN «Сейчас» and «Висящие хвосты».
- Dead warrior code (`150-hero-ai.js` `warrior_prot`/`warrior_armsproto`, `armsProtoAct` in `220`) — separate cleanup PR (spec §7).

## Handoff 2026-12-14 (Э4 done, PR #141)

### State (2026-12-14, Э4)

- main = `cea132f` (#140 merged).
- Branch `claude/dreamy-hopper-os1xvy` = the Э4 branch `claude/stat-01-warrior-ranks-1797210506` (simulator `sim_player_path.cjs`, `lib_reference_gear.cjs` fix) + Э4 itself. PR opened for the owner; merge only on the owner's explicit «да».
- Э4 done in code: warrior rage abilities on Classic trainer ranks. Data: `scripts/build_classic_data.py` reads MaNGOS `npc_trainer` (pinned, SHA256), teaching spell → rank from `scripts/data/classic-trainer-teach.json` (Classic Era SpellEffect on wago.tools; the generator reads a curl-downloaded CSV via `--teach-csv`, wago refuses Python's downloader), numbers from Wowhead Classic tooltips (`nether.wowhead.com` is now reachable; snapshot `classic-resource-tooltips.json`) → `src/generated/classic-resource-ranks.json`. Engine: `resourceRank` (`script-05/060`), `rankHit` (`120`), callers in `220` use multiplier 1. Details and the before/after table: [evidence/stat-01-warrior-ranks-2026-12-14.md](../evidence/stat-01-warrior-ranks-2026-12-14.md).
- Tests: all 84 node tests green; `test_level_notify_browser.py` (with a warrior 7→8 «Удар героя — ранг 2» case) green; `sim_player_path.cjs 5 --only path` 0 errors, 0 hangs. Python Playwright locally: `pip install playwright==1.63.0` matches the preinstalled Chromium.

### Open: Э4 acceptance failed

- Owner 2026-12-14 («да, придётся»): Э4 accepted on Classic numbers; repeat the warrior acceptance after LOOT-04/05, the auction with crafted Classic items (LOOT-02: listed «as if by a player», bought for gold; gold easier to farm than Classic — the goal is the gacha, levelling to 60, a raid later) and Э9 consumables. Main gap is the weapon: the best quest reward from 8 to 16 is staff 6215 (≈8.9 DPS); with a green Classic 2H at 15, Fury 55 → 84%, Arms 15 → 43%.
- Worst warrior spec alone vs two enemies of its level: 4–50% at 9–20 (before Э4: 9–57%). The cause is the Classic numbers themselves (Thunder Clap rank 1 = 10 damage, Revenge 12–14; ~80% of warrior damage is white swings), not a calculation error (per-skill breakdown in the evidence). Owner decides: keep Classic and change the acceptance target / enemy counts, or what else; do not tune numbers without the owner (rule 14).
- Х19 in PLAN: Classic warrior mechanics not ported (shield block value, MS −50% healing, shouts in attack power, Improved Cleave, normalization) and dead warrior code in `150`/`220`.

### Next

1. Merge PR #141 only on the owner's explicit «да» to merging.
2. Э5/Э6 per PLAN, Э7 (pets first; rogue and druid energy ranks can reuse `RAGE_CHAINS`/`CLASS_TRAINERS` in the generator: add the rogue trainer entry and its teaching spells).

## Handoff 2026-12-14 (after merging #140; Э4 blocked on data)

### State (2026-12-14)

- main = `cea132f`: PR #140 merged on the owner's «да» (review fixes after STAT-01: Б1 channel bar after the win, Б2 skill bar from the start of the fight, Б3 pull test, К5 vendor weapons without damage are not for sale, neutral training browser test waits for the first action). All 34 checks of #140 were green.
- Branch `claude/stat-01-warrior-ranks-1797210506` (Э4, from #140; no PR yet): commit `2638045` — `scripts/lib_reference_gear.cjs` values fighters by Classic white damage with weapons (`R.weapons()`), new report `scripts/sim_player_path.cjs` (Elwynn + Westfall path 1–20 and the Э4/Э7 acceptance). Node 83 of 83.

### Blocked: Classic numbers of rage and energy abilities

- `scripts/build_classic_data.py` takes rank numbers from Wowhead Classic tooltips (`TOOLTIP_URL`, `nether.wowhead.com`). This environment's network refuses that host (and www.wowhead.com, classicdb.ch); the owner cannot change it and will get the data elsewhere.
- The pinned MaNGOS Zero `spell_chain.sql` has no warrior or rogue chains (no 284/285 for Heroic Strike, no 1757 for Sinister Strike). Known: only rank 1 of the 34 warrior abilities (`RESOURCE_SPELLS`, line 755). Needed per ability: every rank's spell id, trainer level and tooltip text.
- Do not fill the numbers by hand or from unsourced repositories (PLAN rule 14).

### Facts found, not done yet

- Skill lists (`script-05/070-ability-progression.js`): warrior, paladin, priest get the Classic trainer abilities at Classic levels; druid, mage, hunter, rogue, warlock still have the old 4–6 abilities with invented levels 23 and 30 (rogue Slice and Dice at 23, Classic 10; Subtlety Eviscerate at 20, Classic 1). This is Э7.
- Warrior rage abilities have invented numbers (Heroic Strike «100% атаки», `010-classes-skills.js:78`; Classic rank 1: +11 damage). This is Э4.
- Mana spells of every class are on Classic trainer ranks (Э2б step 2, 95 abilities).
- Acceptance run (`node scripts/sim_player_path.cjs 10 --only accept`, branch Э4): below 70% — rogue all specs (0–33%), Arms warrior (8–53%), druid Restoration and Balance, Fire mage (25–67%), paladin and priest at some levels 13–16. Hunter and warlock pass at every level. N=10 is noisy.
- Path run (`--only path`, N=5): 0 exceptions, 0 hangs; goal fights always at the most enemies (worst case).
- Pets on old rules (К2, first step of Э7): imp attack ×3.8 at 10 (pet 0.33 in `TRAINING_SHAPE`, `100-neutral-training.js:26`, `110-battle-setup.js:83`), wolf HP 3× the hunter.
- К3: fight levels 2–6 below the Classic quest levels (23 of 53 Elwynn, 13 of 27 Westfall; Hogger 7, Classic 11); group quests won without effort. К4: Elwynn murlocs are Westfall's Murloc Coastrunner (entry 126, Classic 11–13) with an invented «Удар копьём 170%». Both after Э7, before balance.
- К7: the two zones end at 16; check 17–20 with the simulator after Э4.
- Б3 remainder: the group part of `test_quest_pull_browser.py` sometimes never showed «Пулл» in 60 s before the fix (cause not found).

### Next

1. When the owner brings the warrior rank data: add warrior chains to the generator (its own snapshot under `scripts/data/`, with the source), rage abilities on Classic ranks in the engine, tests; acceptance by `sim_player_path.cjs`; PR of the Э4 branch.
2. Then Э5/Э6 per PLAN, Э7 (pets first, then trainer lists and numbers of the five old classes).

## Handoff 2026-12-14 (review of the player path after STAT-01, fixes Б1–Б3, К5)

### State (2026-12-14, review of the player path after STAT-01)

- main = `21fa419`: #137 merged with the whole chain (#138 Э3, #139 6 s turn budget, channels, cast bar); the deploy job succeeded, so it is live.
- Branch `claude/modest-mccarthy-hdbq6b`: fix Б1 — a hero channel stays open when the fight ends in another unit's turn (the companion kills the last enemy during Arcane Missiles), and the green cast bar stays on the «Победа» screen. `chanEndAll` in `script-05/130-auto-use.js`, called at the end of `step` (`170-step.js`). Fix Б2 on the same branch — the main hero's skill bar (and «Пулл») is drawn when the fight starts and dimmed in enemy turns: `renderSkillBar` in `script-06/140-skill-bar.js`, called from `beginBattle` (`180-battle-start.js`); new `scripts/test_skill_bar_start_browser.py` (CI hero-layout, part icons-bar). Fix Б3 on the same branch — `test_quest_pull_browser.py` holds the fight before its first turn (`__pullStart`). Card К5 on the same branch — the vendor's generated weapons (no Classic damage numbers) are not for sale: flag `noDamage` in `vendorGear` (`script-06/020-quest-gear-inventory.js`), `vendorItemPrice` (`360-gear-vendor.js`); `lib_reference_gear.cjs` skips them.

### Review results (read-only, 2026-12-14, main `21fa419`)

Path sim over every Elwynn and Westfall quest, 8 classes, every spec from 10, 1/2/3 enemies, 20 seeds, three gear modes (starter kit; best quest armour + best real quest weapon; green outfit); group quests with 2 and 3 heroes. About 160k fights: no exceptions, no hangs, no «Бой затянулся». The two zones end at level 16. Scripts were scratch tools, not committed.

- Б2 (fixed): no skill bar and no «Пулл» until the hero's first turn (`180-battle-start.js` empties the bar; `140-skill-bar.js:118–119` keeps it empty in enemy turns).
- Б3 (fixed in the test): `test_quest_pull_browser.py` flaky locally (1 of 5 passed; green in CI): the pause comes after the hero turn is already computed; group part sometimes never shows «Пулл» in 60 s (cause not found).
- Tool: `scripts/lib_reference_gear.cjs` value ignores weapon damage and picks vendor weapons, which have no damage numbers.
- Cards for the owner: К1 class gap at 10–16 (rogue 7–15% and Arms warrior 32% win against 2 enemies in quest gear; warlock loses ~1% HP against 1); К2 pets on old rules (imp attack ×3.8 at 10, 60–68% of warlock damage; wolf HP 3× hunter); К3 group quests trivial (3 heroes 100%, Hogger included; 2 heroes ~100% in early ones, against BAL-06) — fight levels are 2–6 below the Classic quest levels (23/53 Elwynn, 13/27 Westfall); К4 Elwynn murlocs are Westfall's Murloc Coastrunner with an invented 170% skill; К5 (fixed) all 30 vendor weapons have no damage, buying one leaves the hero unarmed; К6 BAL-04 «3–5 hits» vs the 6 s budget (casters kill in their first turn); К7 zones cap at 16, wf_coast2 is a level-20 fight.

### Checks run (last commit)

- К5: Node 83 of 83 (`test_vendor_gear.cjs` fails without the fix); `test_vendor_frame_browser.py`, `test_equipment_browser.py`, `test_starter_kit_browser.py`, `test_hero_stats_browser.py` pass.

- Б3: `test_quest_pull_browser.py` 5 of 5 local runs pass (before: 1 of 5). Б2 also: `test_new_player_path_browser.py` 8 of 8.

- Б2: Node 83 of 83; `test_skill_bar_start_browser.py` fails without the fix (no bar before the first turn) and passes with it (phone and desktop); skill bar, unusable, icons, battle numbers, cast bar, battle summary, spec switch, fight charges, quest mechanics, quest pull pass.
- Б1: Node 83 of 83; new case in `test_turn_budget.cjs` fails without the fix (seed 5) and passes with it. `check_source_edits.py`, `build_classic_data.py --check` ok; build and combined preview ok.
- Browser: `test_cast_bar_browser.py`, `test_battle_summary_browser.py`, `test_new_player_path_browser.py` (8 of 8) pass; the scratch browser repro finds no such fight in 4000 seeds × 1–3 enemies after the fix (before: seed 16, bar «Чародейские стрелы 1 с» after the win).

### Next

1. PR of this branch (Б1–Б3, К5); merge only on the owner's explicit «yes». Then Э4 with the path simulator in its acceptance (PLAN «Сейчас»).

Earlier handoffs moved from [AI-HANDOFF.md](../AI-HANDOFF.md) on 2026-12-05. Historical: branch names, PR states and "next" items describe their own date. Every branch named here is merged (PRs up to #79) or obsolete.


## Handoff 2026-12-13 (6 s review done, cards А–Г)

Start here after [CLAUDE.md](../../CLAUDE.md) and [PLAN.md](../PLAN.md) (the single plan: «Сейчас», «Очередь», rules 1–14). Requirements: [OPEN-WORK.md](../OPEN-WORK.md). Design: [stat-01-design-2026-12-12.md](../stat-01-design-2026-12-12.md), section 23 (turn budget, review table). Evidence: [evidence/stat-01-turn-budget-2026-12-13.md](../evidence/stat-01-turn-budget-2026-12-13.md). Earlier handoffs: [archive/ai-handoff-history.md](ai-handoff-history.md).

### State (2026-12-13, 6 s turn budget: review done, cards А–Г done)

- main = `e25a5e8` (#136, Э1). Chain of drafts: #139 (`claude/stat-01-turn-budget-1797188396`) → #138 Э3 (`claude/stat-01-enemies-1797177483`) → #137 Э2 (`claude/great-mccarthy-k78dpy`) → main. Nothing is live. Merge only on the owner's explicit «yes» to that exact action.
- #137 head `62e6ed4` has red checks: `build`, `source-and-modules`, «New player path for every class (release gate)», `party-quest-ui (test_quest_pull_browser.py)`, `test (card-summary-spec)`. Not looked into; red stops the merge (PLAN rule). Check whether the same checks are green on #138/#139 heads before deciding where to fix.
- Card Г and Х18 (а), (в): channels (Hurricane, Arcane Missiles, Mind Flay, Starshards) tick over their Classic time — `channel`, `chanRun`, `chanGap`, `chanHits`, `chanFree`, `chanState` in `script-05/130-auto-use.js`; `chanGap` from `170-step.js` gives off-turn ticks before each other unit's turn (6 s split evenly over the N other turns and the hero's next turn start). Hits during a channel cut it (pushbackDelay steps), stun stops it, a dead target frees the hero's time (clock or debt). Off-turn tick events carry `chan: skill`; the battle summary books them under the channel's name.
- Cast bar under the hero: the spec-switch bar (`.az-spec-bar`, rules moved from the JS-injected style of `040-spec-switch.js` to `src/styles.css`), `castBarSet`/`castBarSync`/`castFill` in `script-06/130-battle-view.js`, `castFill` called from the turn telegraph in `170-battle-playback.js`. Yellow fills during the cast telegraph; green drains with name and seconds, visible in other units' turns. Owner: «выглядит как надо, ничего лишнего».

### Checks run (last commit)

- Node `scripts/test_*.cjs`: 83 of 83 (turn budget now 12 groups). `build_classic_data.py --check`, `check_source_edits.py`, `test_no_version_names.cjs` ok. Fingerprint wins 100/4/100, average actions 25.3 (baseline regenerated).
- Browser (after `build_combined_preview.py`): new `test_cast_bar_browser.py` (phone and desktop), spec_switch, talent_activate, battle_summary pass. Screenshots: `test-results/cast-bar/`.

### Next

1. Red checks on #137 (above), then the owner decides on merging the chain.
2. PLAN Х18 (б), (г); Х17, Х14. Yellow bar shows only the first cast of a multi-cast turn (playback shows one skill per turn).

## Handoff 2026-12-13 (6 s turn budget ready, before the review)

Start here after [CLAUDE.md](../../CLAUDE.md) and [PLAN.md](../PLAN.md) (the single plan: «Сейчас», «Очередь», rules 1–14). Requirements: [OPEN-WORK.md](../OPEN-WORK.md). Design of this work: [stat-01-design-2026-12-12.md](../stat-01-design-2026-12-12.md), section 23 for the turn budget. Earlier handoffs: [archive/ai-handoff-history.md](ai-handoff-history.md).

### State (2026-12-13, STAT-01: 6 s turn budget ready on its branch)

- main = `e25a5e8` (#136, Э1). PR #137 (draft) = Э2; PR #138 (draft) = Э3 on branch `claude/stat-01-enemies-1797177483`; they merge together on the owner's word.
- **Branch `claude/stat-01-turn-budget-1797188396`** (from Э3 `4eaf1ac`) = 6 s turn budget for all classes; draft PR into the Э3 branch. Owner decisions (7 cards) are in the PLAN journal and the table of design section 23.
- Engine: hero turn clock in `script-05/130-auto-use.js` (`spendTime`, `spendGcd`, `heroClockStart`/`heroClockEnd`, `heroTurnLoop`, `casterTurn`, `wandTail`, `swingSeconds`, `cdTurns`/`cdTick`/`cdCut`, `dotTarget`); `170-step.js` starts and ends the clock; Classic energy and rage in `120-battle-core.js` (`ENERGY_CFG`, `RAGE_CFG`, `gainRage`); spell pushback is the Classic delay (`pushbackDelay`, `pushMul`), `CAST_INSTANT`/`castPushed`/`castNow` are gone; `HEALAUTO` is gone (UI text from `autoAttackText`); all heroes speed 100 (`HERO_SPEED`).
- Data: `scripts/build_classic_data.py` now keeps `cd` (seconds) and `channel` per rank; `src/generated/classic-spells.json` regenerated (`--check` passes).
- Class-rule probe: 10 known entries gone, 10 new as `STAT01-TURN` with reasons in [evidence/stat-01-turn-budget-2026-12-13.md](../evidence/stat-01-turn-budget-2026-12-13.md). Fingerprint baseline regenerated (300 of 300 changed, wins 204 → 204). A priest healer holds its damage filler on a live tank's target while its threat is at least half the tank's.

### Checks run (on the last commit)

- Node `scripts/test_*.cjs`: 83 of 83 pass (new: `test_turn_budget.cjs`). `build_game.py`, `test_world_content_snapshot.py` (matches), `check_source_edits.py`, `test_no_version_names.cjs`, `build_classic_data.py --check` ok.
- Browser (after `python3 scripts/build_combined_preview.py`): 34 of 35 `scripts/test_*browser*.py` pass; `test_quest_pull_browser.py` red already on Э3. Run them one by one or few at a time: six in parallel time out quest tests.
- Python Playwright 1.63.0 matches the preinstalled Chromium locally (CI pins 1.56.0).

### Next

1. Owner looks at the game (asked by card: built file or merge).
2. Х16: when `nether.wowhead.com` opens, refresh the tooltip snapshot with rage/energy skills (Classic cooldowns for warrior, rogue, feral druid).
3. Х17 (effect durations still in game turns), Х14.

### Data

MaNGOS Zero DB pinned at commit 325948a (raw SQL is downloaded by the generators and checked by SHA256). MaNGOS Zero server sources used for the turn budget rules: `PlayerRegen.cpp` (RewardRage, energy), `Spell.h` (pushback), `SpellCooldown.cpp` (GCD), server commit `b7fface`.

## Handoff 2026-12-13 (STAT-01 Э3: all node tests green)

Start here after [CLAUDE.md](../../CLAUDE.md) and [PLAN.md](../PLAN.md) (the single plan: «Сейчас», «Очередь», rules 1–14). Requirements: [OPEN-WORK.md](../OPEN-WORK.md). Design of this work: [stat-01-design-2026-12-12.md](../stat-01-design-2026-12-12.md). Earlier handoffs: [archive/ai-handoff-history.md](ai-handoff-history.md).

### State (2026-12-13, STAT-01 Э3: all node tests green)

- main = `e25a5e8` (#136, Э1). **PR #137** (draft) = Э2, merges together with Э3 on the owner's word.
- **Branch `claude/stat-01-enemies-1797177483`** = Э3 (steps 1–2, see the archive). No PR yet (owner has not asked).
- Scenario heroes wear the green Classic set of their level (`scripts/lib_green_outfit.cjs`); details of the first six fixed tests in the archive.
- Owner answers 2026-12-13 (journal in PLAN), done in the last commit:
  1. `test_early_classic`: level-2 melee auto-attack share band 0.45–0.95 (Classic numbers give 0.71–0.91).
  2. Priest heal choice (`script-05/225-priest-classic.js`, `bestHeal`): the cheapest heal that covers the wound (urgent: Flash Heal → Heal → Greater Heal; otherwise Lesser Heal → Heal → Greater Heal), the biggest when none covers it. The separate Greater Heal branch and the low-mana Lesser Heal override are gone.
  3. One buff rule (owner: «будь последовательным»): long buffs free at the start, as if cast before the fight — Power Word: Fortitude, Divine Spirit (healer, every mana ally), Inner Fire. Exceptions are the short ones: paladin blessings cost mana, last 50 turns (`PALADIN_CLASSIC.blessTurns`, 5 min), expire through `paladinUnbless` (called from `startTurn` in `120-battle-core.js`) and are renewed by the paladin in its turn after healing; Battle Shout (`warriorShout`, `220-warrior-classic.js`) is shouted in combat for 10 rage, lasts 20 turns, a stronger shout (Improved Battle Shout) replaces a weaker one.
  4. `test_arms_proto` accessory experiment: role output changes, health and mana do not (Classic HP since Э2 has no tavern bonus).
  5. Class-rule probe (`scripts/lib_class_probe.cjs`): heroes in the green set (old `starter()` removed), hard context enemies ×1.5 attack (`atkMul`). 7 known entries no longer occur (removed), 14 new recorded as `STAT01-GREEN` with reasons one by one in [evidence/stat-01-green-probe-2026-12-13.md](../evidence/stat-01-green-probe-2026-12-13.md): group heals need area damage the probe lacks; Fear and Blessing of Protection are panic buttons; warrior Cleave/Hamstring/Thunder Clap and Hurricane wait for the Classic rage formula and the 6 s budget.
- Other test updates: `test_spell_ranks` accepts the heal multipliers in the `bestHeal` list (`['pheal', 1.2]`); `test_warrior_tank` Sunder-in-party check over 10 fights (tank short of rage until Classic rage); arms-proto flag-off baseline regenerated twice (heal rule: 26 of 300 changed, wins 202 → 204; buff rule: 123 changed, wins 204 → 204). Battle Shout in combat moved a few warrior tests (each commented): Overpower crits over 100 fights, Berserker Rage ≥ 2 of 10, Improved Rend with only Rend in the kit, rage smoke test by peak rage, neutral training accepts the shout as the level-1 ability and free Fortitude without mana.

### Checks run (on the last commit)

- Node `scripts/test_*.cjs`: **82 of 82 pass**. `build_game.py`, `test_world_content_snapshot.py` (matches), `check_source_edits.py`, `test_no_version_names.cjs` ok.
- Browser suites `scripts/test_*browser*.py` on `4ad26fa` (synthetic saves): **33 of 35 pass**. `test_elite_frame_browser` expected the old db4 leader «Капитан Братства»; fixed (`4eaf1ac`, now Defias Henchman). **`test_quest_pull_browser` red, already before the buff change** (same failure on `88e5fd7`): the test hero is a level-24 Protection warrior in the level-1 starter kit (Worn Shortsword); on Classic numbers it deals ~71 per turn and wins only about half of the fights against five level-7 Kobold Miners (node: 5 of 10), so the pull fight (3 + 2 + 1) is lost. Not tuned: the game has no real level-appropriate warrior items yet (vendor and Deadmines catalogue items are invented, rule 14; real items come with Э8 / LOOT-04). Tail Х15 in PLAN.

### Next

1. PR for Э3 on top of #137 when the owner asks.
2. 6 s turn budget for all classes (separate PR, owner 2026-12-13): a spell costs its cast time, instant 1.5 s, an unfinished cast carries over, healers may heal several per turn; melee: energy 60 per 6 s (now `ENERGY_CFG` 35), Classic rage formula (now `RAGE_CFG` autoFactor 15 / takenFactor 5), several instants per turn. Then the owner looks at the game (ask how: build file or merge). Re-check the STAT01-GREEN entries after it.
3. Tail Х14 (PLAN).

**Warlock note (owner 2026-12-13, for Э7):** with the 6 s budget an affliction warlock puts one instant DoT (1.5 s) on up to 4 targets per turn; Corruption is instant only with Improved Corruption 5/5. Decide then whether DoTs on several targets in one turn work like a healer's several heals.

### Data

MaNGOS Zero DB pinned at commit 325948a (raw SQL is downloaded by the generators and checked by SHA256). Python Playwright 1.63.0 matches the preinstalled Chromium locally (CI pins 1.56.0).

## Handoff 2026-12-13 (STAT-01 Э3: red tests, 4 left for the owner)

Start here after [CLAUDE.md](../../CLAUDE.md) and [PLAN.md](../PLAN.md) (the single plan: «Сейчас», «Очередь», rules 1–14). Requirements: [OPEN-WORK.md](../OPEN-WORK.md). Design of this work: [stat-01-design-2026-12-12.md](../stat-01-design-2026-12-12.md). Earlier handoffs: [archive/ai-handoff-history.md](ai-handoff-history.md).

### State (2026-12-13, STAT-01 Э3: red tests, 4 left for the owner)

- main = `e25a5e8` (#136, Э1). **PR #137** (draft) = Э2, merges together with Э3 on the owner's word.
- **Branch `claude/stat-01-enemies-1797177483`** = Э3 (step 1, step 2 with data, snapshot and renamed tests: see the archive). No PR yet (owner has not asked).
- Red tests (`c9d0890`, `6a9c109`): scenario heroes wear the green Classic set of their level — `scripts/lib_green_outfit.cjs` (`green(party)` / `dress(p)`: engine `outfit: 1`, the green companion set of real Classic items; a member that brings `statBonuses`, `weapons` or an outfit is kept). Now green: `test_warrior_tank`, `test_warrior_31_60`, `test_warrior_talents_weapons`, `test_heal_forecast`, `test_priest_classic`, `test_priest_mind_control`. Beyond dressing, scenario fixes (each commented in the test):
  - warrior_tank levelling: green set instead of SLOT-01 reference gear (stats, no weapon); at 14 Defias Looter (13–14) instead of Murloc Warrior (15–16, hits 30% above the level).
  - warrior_31_60: Pummel caster ×5 health; Recklessness taken damage per landed hit over 6 fights vs an unkillable enemy.
  - warrior_talents_weapons: Improved Hamstring check leaves out Heroic Strike and Thunder Clap (with 50+ rage they come first).
  - priest_classic Inner Focus: enemies ×2 attack; the mana check allows the healer free heal in the same step (`HEALAUTO` exported in `script-05/250-api.js`, no game change). The old failure was that 3-mana free heal, not a charged spell.
  - priest_mind_control: a hit before a re-cast in the same turn lands on a free enemy (wand shot opening a caster's turn, owner decision 5); HoT/DoT ticks are not actions.
  - arms_proto: flag-off fingerprint scenarios dressed, baseline regenerated (wins 179 → 202 of 300); Improved Rend on one enemy; the `rb`/`acc` checks keep undressed heroes (an outfit replaces `rb`).

### Checks run (on `6a9c109`)

- Node `scripts/test_*.cjs`: **78 pass, 4 red**: `test_arms_proto`, `test_class_rules`, `test_early_classic`, `test_priest_14_40`. `build_game.py`, `test_world_content_snapshot.py` (matches), `check_source_edits.py` ok.
- Not run this round: browser suites (only a one-line API export changed in the engine), CI.

### Questions for the owner (the 4 red tests; not scenario problems, the AI or the requirement would change)

1. `test_early_classic`: auto-attack share of melee at level 2 must be 45–75% (PLAY-11, 2026-11-27). On Classic numbers it is 0.69–0.91 naked and 0.71–0.91 green (paladin uses no ability at 2; warrior's Heroic Strike is rage-bound). Raise the band (e.g. up to 0.95) or keep it and change the kit?
2. `test_priest_14_40` Greater Heal at 40: the priest AI picks it only for a non-urgent wound bigger than Heal; with Classic heal sizes such a wound is almost always urgent, so 0 casts in 6 heavy fights (the priest also spends a third of its mana on Power Word: Fortitude in combat). Change the heal choice rule?
3. `test_class_rules`: priest Heal / Holy Nova / Prayer of Healing never cast at 20–30, paladin Consecration once per long fight (10 new, already naked). With the green set in the probe it gets 16 (also warlock Fear, warrior Hamstring/Cleave, paladin Blessing of Protection): green fights lack pressure. Probe stays on the old starter bonuses until decided: dress the probe and make its hard contexts harder, or accept some as known?
4. `test_arms_proto` accessory experiment: HP ×(1 + rb + acc) of a companion. Since Э2 the hero's HP is Classic (`applyClassicHero`), the tavern bonus no longer reaches HP. Drop HP from the experiment or apply the bonus to Classic HP?

### Next

1. The owner's answers to the 4 questions, then those tests.
2. `test_new_player_path_browser.py`, party sims by zone; PR for Э3 on top of #137 when the owner asks.
3. After Э3: 6 s turn budget (separate PR). Tail Х14 (PLAN).

**Warlock note (owner 2026-12-13, for Э7):** with the 6 s budget an affliction warlock puts one instant DoT (1.5 s) on up to 4 targets per turn; Corruption is instant only with Improved Corruption 5/5. Decide then whether DoTs on several targets in one turn work like a healer's several heals.

### Data

MaNGOS Zero DB pinned at commit 325948a (raw SQL is downloaded by the generators and checked by SHA256). Python Playwright 1.63.0 matches the preinstalled Chromium locally (CI pins 1.56.0).

## Handoff 2026-12-13 (STAT-01 Э3 step 2 done)

Start here after [CLAUDE.md](../../CLAUDE.md) and [PLAN.md](../PLAN.md) (the single plan: «Сейчас», «Очередь», rules 1–14). Requirements: [OPEN-WORK.md](../OPEN-WORK.md). Design of this work: [stat-01-design-2026-12-12.md](../stat-01-design-2026-12-12.md). Earlier handoffs: [archive/ai-handoff-history.md](ai-handoff-history.md).

### State (2026-12-13, STAT-01 Э3 step 2 done)

- main = `e25a5e8` (#136, Э1).
- **PR #137** (draft, head `claude/great-mccarthy-k78dpy`) = Э2. Not merged alone: it merges together with Э3 on the owner's word.
- **Branch `claude/stat-01-enemies-1797177483`** (on top of Э2) = Э3, no PR yet (owner has not asked):
  - step 1 (`0bcd30c`, `7748678`): enemies on Classic creature numbers; curves removed.
  - step 2 content (`bd77134`): 29 invented and aggregate enemies replaced by real Classic creatures of their zone and level, by the owner's answers in [evidence/stat-01-enemy-replacements-2026-12-13.md](../evidence/stat-01-enemy-replacements-2026-12-13.md).
  - step 2 data (`8554087`): `build_classic_data.py` (152 mapped, only `trainingDummy` unmapped), `build_quest_data.py`, world snapshot. **Bug found and fixed:** clone `wt_mgnoll` still had base `gnollRunt` (removed key), so the game rejected wt_paws and wt_flint; base is now `riverpawRunt`. Snapshot diff checked field by field: only enemy replacements with their labels, texts and tips, wf_coast2 level 14 → 20, rr_howler 21 → 25, rr_assess 9 → 6+3, rr_baying 10 → 6+4; 220 quests, places, roads, zones unchanged.
  - step 2 tests (`763fd92`): old keys renamed in tests, simulators and `test_quest_mechanics_browser.py`; hunter pet `wolf` kept. Not a plain rename: probe mobs at 4/5 → Kobold Laborer / Tunneler (Vermin 1–2 is grey there); Pummel test uses `murlocOracle` (Riverpaw Outrunner is a brute); `test_distance_charge` has its own caster fight (Elwynn gnolls lost their healer); unmapped case in `test_classic_stats` uses `trainingDummy`; `test_battle_log_short` counts a unit name as at most 16 characters (real names are long); oracle tips counted by name; Keeshan's waves are Blackrock Trackers, catapult guards Dragonmaw Centurions; `fixtures/quest-graph.json` regenerated (was 81 quests; `sim_campaign` crashed).

### Checks run (2026-12-13, on `763fd92`)

- `build_classic_data.py --raw <tmp>` and `--check` (exit 0); `build_quest_data.py`; `build_game.py`; `test_world_content_snapshot.py` matches (220 quests, 219 encounters); `check_source_edits.py` ok.
- Node `scripts/test_*.cjs`: **72 pass, 10 red** — the same 10 as before step 2: `test_arms_proto`, `test_class_rules`, `test_early_classic`, `test_heal_forecast`, `test_priest_14_40`, `test_priest_classic`, `test_priest_mind_control`, `test_warrior_31_60`, `test_warrior_talents_weapons`, `test_warrior_tank`. Compared with a run at `5cf5a1e` (before step 2): same first failing assertion in each, except `test_warrior_talents_weapons`, which now stops earlier at «demoralizing shout with the talents seen» — at `5cf5a1e` that check passed on 1 of 12 seeds by luck (the near-naked fury warrior loses every fight there too). `test_class_rules`: 10 new violations (was 12; warrior Sunder Armor now cast).
- Browser: `test_enemy_icons_browser.py` (152 enemies) and `test_quest_mechanics_browser.py` pass. Python Playwright 1.63.0 installed locally to match the preinstalled Chromium (CI pins 1.56.0).
- Simulators start without errors (`sim_early`, `sim_tank`, `sim_class_audit`, `sim_arms_proto` finish; `sim_campaign`, `sim_enemy_curve` were stopped by a 60–90 s timeout, as at the base).
- Not run: `test_new_player_path_browser.py`, other browser suites, CI.

### Next

1. Fix the 10 red tests: their scenarios use near-naked heroes (`lib_class_probe` starter bonuses) against Classic creatures, so panic buttons fire every fight. Give heroes the green outfit of their level rather than changing an AI that is right; regenerate the arms flag-off baseline (`test_arms_proto`). Then `test_new_player_path_browser.py` and party sims by zone.
2. PR for Э3 on top of #137 when the owner asks; both merge together on the owner's word.
3. Right after Э3 (owner): 6 s turn budget per hero turn, separate PR.
4. Tail Х14 (PLAN): `build_quest_data.py` should reject a clone whose `base` is missing; `quest-graph.json` has no freshness check.

**Warlock note (owner 2026-12-13, for Э7):** with the 6 s budget an affliction warlock puts one instant DoT (1.5 s) on up to 4 targets per turn; Corruption is instant only with Improved Corruption 5/5. Decide then whether DoTs on several targets in one turn work like a healer's several heals.

### Data

MaNGOS Zero DB pinned at commit 325948a (raw SQL is downloaded by the generators and checked by SHA256). CMaNGOS classic-db was used only to cross-check the boss placeholder. wago.tools is allowed in the environment (starting outfits).

## Handoff 2026-12-13 (STAT-01 Э3 step 1 and step 2 WIP)

Start here after [CLAUDE.md](../../CLAUDE.md) and [PLAN.md](../PLAN.md) (the single plan: «Сейчас», «Очередь», rules 1–14). Requirements: [OPEN-WORK.md](../OPEN-WORK.md). Design of this work: [stat-01-design-2026-12-12.md](../stat-01-design-2026-12-12.md). Earlier handoffs: [archive/ai-handoff-history.md](ai-handoff-history.md).

### State (2026-12-13, STAT-01 Э3 step 1 done)

- main = `e25a5e8` (#136, Э1).
- **PR #137** (draft, head `claude/great-mccarthy-k78dpy`) = Э2 (heroes, spells by Classic ranks, companion sets with stars and the hero-gear cap, wands, Classic starting outfits). Do not merge alone: red until Э3. The new-player release gate fails there as expected (commented on the PR).
- **Branch `claude/stat-01-enemies-1797177483`** (on top of Э2) = Э3:
  - `0bcd30c` step 1: enemies take health, damage per turn and armor from Classic creatures (`CLASSIC.creatureInFight`, `src/core/classic-stats.js`); outside a creature's Classic levels damage and armor follow the class base (decision 2). Curves BAL-04/05/06, group budget, dungeon curve, group scale and `foeDmgMod` removed; `test_bal05_06_curves.cjs` and `lib_legacy_solo_curve.cjs` deleted. Sunder Armor removes Classic armor per stack by rank (90–450). UI enemy preview (`script-06/080`) shows the same numbers.
  - `7748678`: Eliza, Morbent Fel, Balgaras — placeholder melee in MaNGOS Zero and CMaNGOS (193–249 at 1341 ms) → class-level formula (`meleeFromClassBase` in `scripts/data/classic-creatures.json`, owner).
  - Plan rule 14 (nothing invented where an original exists) in PLAN and CLAUDE.md.

### Checks run (Э3 step 1)

- Node: 9 red (were 15): `test_arms_proto` (flag-off fingerprint baseline — regenerate once Э3 balance settles), `test_class_rules` (12 new: priest pheal/holynova/prayer not cast at 20–30, warrior sunder at 30, paladin consecrate at 30), `test_early_classic` (warrior auto-attack share 0.83), `test_heal_forecast`, `test_priest_14_40`, `test_priest_classic`, `test_priest_mind_control`, `test_warrior_31_60`, `test_warrior_talents_weapons`, `test_warrior_tank`. Their scenarios use near-naked heroes (`lib_class_probe` starter bonuses) against Classic creatures: panic buttons fire every fight. Fix the scenarios (give heroes the green outfit of their level) rather than the AI where the AI is right.
- Pass: `test_classic_stats` (new `creatureInFight` and placeholder cases), `build_classic_data --check`, rules checks, browser `test_combined_preview`, `test_world_map_saves`, `test_hero_card_browser`, `test_party_quest_ui`.
- Sim (hero in the green set of level 30, 20 seeds, generic level-30 creature 955 HP / 175 per turn): one enemy — everyone wins (mage loses ~60% HP); two enemies — hunter, paladin, druid, warlock 20/20, warrior and rogue 11/20, priest 4/20, mage 0/20; three enemies vs hero + tank + healer — 20/20. Scratch scripts are not in the repo.

### Next

**WIP `bd77134` (2026-12-13, not built or tested):** Э3 step 2 applied by the owner's answers (owner: fight at the creature's Classic level — wf_coast2 → 20, rr_howler → 25; goals split rr_assess 6+3, rr_baying 6+4; Elwynn gnoll healer removed; «Койот» from Wowhead ruRU; Defias Henchman as group boss). Done: engine enemies renamed to real creatures (script-05 030, 190, 200), types/schools (205), icons (script-06 100), ambush pools (300), summoner without default add (160), zone files (clones via base/set, fights, goals, labels, texts), mapping `scripts/data/classic-creatures.json` (only `trainingDummy` unmapped). Proposal and evidence: [evidence/stat-01-enemy-replacements-2026-12-13.md](../evidence/stat-01-enemy-replacements-2026-12-13.md). Left: `build_classic_data.py`, `build_quest_data.py`, `test_world_content_snapshot.py --update`, build; rename old enemy keys in tests and sims (`lib_class_probe` MOBS etc.; `wolf` is also the hunter pet — keep it); all tests (baseline before step 2: 72 pass, the 10 red listed below).

**Warlock note (owner 2026-12-13, for Э7):** with the 6 s budget an affliction warlock puts one instant DoT (1.5 s) on up to 4 targets per turn; Corruption is instant only with Improved Corruption 5/5. Decide then whether DoTs on several targets in one turn work like a healer's several heals.


1. **Э3 step 2 — no invented enemies (owner, rule 14).** Proposal for the owner (2026-12-13, no code yet, waiting for answers to its 5 questions): [evidence/stat-01-enemy-replacements-2026-12-13.md](../evidence/stat-01-enemy-replacements-2026-12-13.md). 29 keys in `unmapped` of `scripts/data/classic-creatures.json` (list with candidates there). Each encounter use (about 90, zone quest files) gets the real Classic creature of its zone and level: split aggregate keys (e.g. `kobold` → Kobold Vermin 6 / Worker 257 / Laborer 80; `gnollRunt`, `thief`, `wolf`, `boar` → Stonetusk Boar 113, `pirate`), replace invented ones (`bloodhowl`, `defiasCaptain`, `moonChief`, `vulture`, `dw_shade`, `dw_ghoul`, …) with the creature Classic has there. Names in Russian from the Classic ruRU client where the generator has them. A change of enemy name or count in a quest is content — show the owner the list before coding. `trainingDummy` stays (tutorial target).
2. Fix the 9 red tests; regenerate the arms flag-off baseline; run `test_new_player_path_browser.py`; party sims by zone.
3. Merge path: PR for Э3 on top of #137; both merge together on the owner's word.
4. Right after Э3 (owner 2026-12-13): **6 s turn budget** for every hero — a spell costs its cast time, an instant 1.5 s, an unfinished cast carries into the next turn; healers can heal several targets per turn. Separate PR.
5. Later: enemy abilities from Classic spells (bosses' spells are invented now), pets on Classic, glancing/crushing blows, hunter shots and seals without Classic numbers, tuning companion caps.

### Data

MaNGOS Zero DB pinned at commit 325948a (raw SQL is downloaded by the generators and checked by SHA256). CMaNGOS classic-db (`Full_DB/ClassicDB_1_12_1_z2815.sql.gz`) was used only to cross-check the boss placeholder. wago.tools is allowed in the environment (starting outfits).

## Handoff 2026-12-12 (STAT-01 Э2а steps 2–3)

### State (2026-12-12, STAT-01 Э2а steps 2–3 on a branch)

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

## Handoff 2026-12-12 (STAT-01 Э1 merged, Э2 started)

Start here after [CLAUDE.md](../../CLAUDE.md) and [PLAN.md](../PLAN.md) (the single plan: «Сейчас», «Очередь», rules 1–13). Requirements: [OPEN-WORK.md](../OPEN-WORK.md). Earlier handoffs: [archive/ai-handoff-history.md](ai-handoff-history.md).

### State (2026-12-12, STAT-01 Э1 merged, Э2 started)

main = `e25a5e8` (#136 Э1 merged on the owner's word after green CI; pages publish follows, the game is unchanged). Э1 was built on branch `claude/great-mccarthy-k78dpy`; the branch was restarted from main for Э2. The game does not change: `scripts/build_fingerprint.py` gave the same three hashes before and after (`a807a95…`, `8fc0c61…`, `554b252…`).

- `scripts/build_classic_data.py`: MaNGOS Zero database pinned at `325948a` (SHA256 per file; downloads from raw.githubusercontent.com; `--raw DIR` to reuse a download; `--check` added to `scripts/check_source_edits.py`) → `src/generated/classic-stats.json` (40 race+class tables 1–60, class base HP/mana), `src/generated/classic-creatures.json` (creatures of our enemies, creature class base numbers 1–63).
- `scripts/data/classic-creatures.json`: enemy → Classic creature with basis (quest objective checked against `quest_template`, unique NPC, same ruRU name, English name); one rule: every fight level within ±4 of the creature's Classic range. 94 mapped, 29 `unmapped` with reasons.
- `src/core/classic-stats.js`: emulator formulas (server `b7fface`): HP/mana, attack power, weapon hit with normalization, crit/dodge/spell crit, armor, spirit mana per tick/turn, armor reduction, melee miss, spell hit, one-roll attack table, creature at level. Not inlined into the build yet.
- `scripts/test_classic_stats.cjs`: numbers from the emulator tables and code; mapping coverage and level rule; module absent from the build. Three deliberate formula breaks were each caught.
- Docs: design section 13 (what was done, emulator facts that differ from the game, two owner questions for Э3), PLAN «Сейчас», OPEN-WORK STAT-01, source-map, DEVELOPMENT.

### Checks run

All 79 `scripts/test_*.cjs` pass; `scripts/check_source_edits.py` passes; `build_classic_data.py --check` passes from a fresh download; `build_combined_preview.py` + `build_fingerprint.py` — same fingerprint. Browser tests not run (no game change).

### Э2 (started)

- Plan and bridges: design section 14 (PRs Э2а hero numbers, Э2б spells/heals via Classic reference spells, Э2в starter outfits and wands; all merge together with Э3).
- Э2а step 1 done on `claude/great-mccarthy-k78dpy` (`ccdcf5b`): module and data inlined (`core_sources.py`), `const CLASSIC` in `script-05/060`, `Battle.classic`; all 79 node tests pass, battle fingerprint unchanged.
- Owner decisions after the plan (design sections 14 and after, PLAN journal 2026-12-12):
  - «не придумывай своего — как в Classic; недостающие факты искать в интернете (Wowhead, warcraft.wiki.gg, код MaNGOS Zero); если что-то не работает — спрашивать, будем адаптировать»;
  - companions (no gear): as if wearing a full set of their own quality at their level (grey/green/blue…), numbers from real Classic items of that quality and level (Wowhead);
  - Classic spell ranks for all classes, copied from WoW (Wowhead) by a generator; the hero always uses the highest available rank (AI never picks a rank); a new rank is announced like a new spell («Огненный шар — ранг 3»); no retail-style percentages. Physical skills without rank numbers: percent of the Classic weapon hit;
  - the owner plays after Э2–Э7 (not after Э3); mana, mana costs and spirit move to Э2б as one system.
- Next (Э2а): hero HP, armor, crit, miss, auto-attack and physical skills on Classic numbers — only Classic rules (remove role multipliers `roleHp`/`roleAtk`, `heroDmgMod`, warrior-only `enemyDodge`; melee miss shown as dodge, decision 11). Weapon numbers: gear items carry `dmg`, `speed`, `weaponType`, `twoHand` (script-06/020 `equippedWeapon` passes only the type today; party args in 110-prep-roster and 180-battle-start). Armor: hero absolute armor (items + 2×agility) → `CLASSIC.armorReduction` by attacker level in `damage()` (120, line ~140). Miss: 120 line ~66 (`lvlMiss`). Auto-attack: 130 `autoAttack` (`AUTO_MULT` × atk today). Users of the old numbers: `heroStats` (110, 225, 227, 100, 150, 250, script-06/330, 350), `AUTO_MULT` (130, 210, script-06/100, 230, 340), `ATKMUL`, `MANA_CFG`, `lvlMiss` (120), `critMul`, `healPow`.

### Done earlier this session

1. Owner answered design section 13 (2026-12-12, «А, А»): unmapped enemies with a real Classic creature are split by zone into real creatures (zone quest edits), invented ones stay and are rescaled to the fight level; an enemy outside its Classic level takes damage and armor from the creature class base at the fight level (deliberately unlike the emulator). Owner asked for the PR of Э1.
2. Э2+Э3 (merge together): inline the module and data (`core_sources.py` + `lib_engine_load.cjs` markers), heroes then enemies on Classic numbers; battle fingerprint `test_arms_proto`, simulators before/after, new-player path.

### Notes

- MaNGOS Zero has Russian creature names only in `Translations/Translations/Russian/Russian_Creature.sql` (`locales_creature.sql` in FullDB is empty).
- `git clone --filter=blob:none` of the MaNGOS repos and then `git grep`/`ls-tree -l` fetches blobs one by one and hangs; check out single files or use raw URLs.
- Х12 (apt 403 on browser install) still happens: re-run the failed job once.

## Handoff 2026-12-12 (STAT-01 design session)

main and live = `09079bd` (#134: plan reorder). This session changed documents only, on branch `claude/sweet-fermi-xxnd2c` (not merged, no PR): no source or script change, nothing to build.

- [stat-01-design-2026-12-12.md](../stat-01-design-2026-12-12.md): the owner went through a 20-card decision deck and chose **full Classic 1.12 emulation** (heroes and enemies on Classic numbers, real skill ranks), not the earlier «share of Classic» model; sections 3–5 are superseded as a principle, the Classic formulas in them stay. Decision table at the top, stages Э1–Э9 in section 11.
- PLAN «Сейчас»: п. 1 STAT-01 Э1–Э9 → п. 2 companion relic → п. 3 LOOT-04+05 vendor with refresh → hunter → class features → balance → skill effects. Journal row added. OPEN-WORK STAT-01, LOOT-02/04/05, PARTY-04 updated.

## Next

1. Э1: generator for MaNGOS Zero data (`player_levelstats`, `player_classlevelstats`, `creature_template` for our enemies; raw files at `raw.githubusercontent.com/mangoszero/database/master/World/Setup/FullDB/`) → `src/generated/classic-*.json`, module `src/core/classic-stats.js` with tests against emulator numbers; build fingerprint unchanged.
2. Then Э2+Э3 (merge together), Э4–Э9 one PR each.

## Notes

- Classic item numbers for the design came from `nether.wowhead.com/tooltip/item/<id>?dataEnv=4&locale=0` (allowed host); warcraft.wiki.gg pages are mostly retail and have no Classic base stat tables.
- Scratch calculations (not in the repo) used `B.heroStats` for «now» and hand formulas for «proposed».
- Х12 (apt 403 on browser install) still happens: re-run the failed job once.

## Handoff 2026-12-12 (cleanup chain #121–#133, plan reorder)

Start here after [CLAUDE.md](../../CLAUDE.md) and [PLAN.md](../PLAN.md) (the single plan: «Сейчас», «Очередь», rules 1–13). Requirements: [OPEN-WORK.md](../OPEN-WORK.md). Earlier handoffs: [archive/ai-handoff-history.md](ai-handoff-history.md).

### State (2026-12-12 end of session)

main and live = `e5c548d`. Everything below is merged and published; no open PRs from this session.

- #121–#132 (cleanup chain, merged as one through #132):
  - tutorial quest actions as data (`quest.action`);
  - `370` split into `370/380/385/390`;
  - dead engine passes and data removed (`xpMult`, 56 unreachable fights, dailies);
  - every quest fight lives in its zone file (engine keeps only Deadmines, `test` and three arms-prototype fights);
  - the old two-enemy cap removed.
- Road ambush: 1–3 enemies (`AMBUSH_MAX` in `300`, same constant in the generator). A lost ambush costs nothing, and the new-player path accepts it.
- #133: a stack sells several items at once (◀ N ▶, «Все»).
- PLAN rule 13: consistency.

Enemy rules now (owner: only the latest decisions count): solo quest fight 1–3 random + Pull; group goal fight 5; boss fight its own list; road ambush 1–3.

### Next (PLAN «Сейчас», owner 2026-12-12)

1. STAT-01 in a new chat: weapon damage, spirit, hit, item effects. Design with Classic numbers for the owner first, then code.
2. Hunter to 60 with pets (4, no taming) and opening traps.
3. Class features for warrior, paladin and priest (`slice-1-work-map.md` «Фишки классов»).
4. Balance in one pass with the simulator.
5. Skill effects: proposal and demo frames for the owner (existing `150-battle-fx.js`).
6. Dungeon map icon.

Cleanup 2.5–2.11 waits. 2.6 (screenshot tests) goes before 2.5 (styles).

### Notes

- Simulation 2026-12-12: three same-level enemies beat most classes without gear (0–20% wins at level 2). Use `/tmp`-style scripts like `sim_early.cjs`'s `run()` for quick checks.
- Х12 (apt 403 on browser install) still happens: re-run the failed job once.
- File `230-acc-solo-cap.js` now holds only accuracy scales; renaming it needs the owner's «да».

## Previous handoff (2026-12-11/12, КАРТА-1 part 1)


Merged into main before this session's map work: plan PLAN.md (#112), original Classic maps with zoom (#105), tests cleanup (#106), quest layers into the quest machine (#107–#109), names by system (#110), world map from zone files and `src/core/enemies.js` (#111).

КАРТА-1 part 1, after the owner played (three stacked PRs; owner approved merging them in order once CI is green):

- **#114 `claude/map-walk`** — a map touch no longer skips the walk (only «Пропустить»); camera follows the hero, «◎» returns; walk time by path length; road waypoints along Classic roads (`roads` third element, 58 roads in 7 zones; nvine–jasper removed), `scripts/draw_zone_roads.py`; test `scripts/test_map_walk_browser.py`.
- **#115 `claude/map-sheet`** — phone (portrait ≤720 px or landscape ≤599 px high): map fills the screen, journal is a bottom sheet (`#jhandle`); map ratio only from zone data (`--map-ratio`), old phone and 4:5 map rules removed from `styles.css`, `styles-2.css`, `styles-3.css`; desktop/tablet unchanged by screenshot.
- **#116 `claude/map-sharp`** — `scripts/sharpen_zone_maps.py` (Real-ESRGAN x4plus → ×3, 50/50 with the original, owner's choice) → `src/assets/<zone>.webp`, inlined by `scripts/core_sources.py`; build 46.4 → 40.8 MB. Needs PyTorch locally, not in CI. Also PLAN.md rule 12 (new zone order), this handoff.
- PR #113 (plan order, docs) is superseded by #116's PLAN.md.

## Next

Owner plays (bugs first, rule 6). Meanwhile the whole cleanup, item 1 first: tutorial quest actions as data (`290`/`310`). See PLAN.md «Очередь».

Known weak spots: Alterac road Dalaran–Gallows still crosses a ridge (no visible path on the Classic map); the tablet layout (721–999 px) is unchanged and poor.

After it (no handoff written): #117 (plan tail Х12), #118 (hero stands on the place, walks on the road), #119 (owner play feedback Ф1–Ф8 in PLAN.md), #120 (one walk speed `WALK_SPEED`, tavern and training ground in Stormwind on their place points via `svc`, gear title axis, autobalance removed from the training ground). Live `a97085a`.

## Previous handoff (2026-12-04, step 4a: leader auras removed)

Branch `claude/youthful-johnson-x5umku` from main `0df02e0` (PR #70 merged). Owner decision: leader auras (`AURAS`, `leaderAura`, `st.aura`, resonances) are gone from the engine and the interface; no balance compensation. Paladin Classic abilities (Retribution Aura `retaura`) stay. Saves never stored the aura; no migration, keys unchanged. Battle fingerprint regenerated: 300/300 changed, wins 212 → 197; `sim_early` unchanged; `sim_class_audit` party 15 dropped most (Arms 57% → 10%). The part file name `080-battle-consts-auras.js` was kept (no renames). Details, numbers and the Classic comparison: [slice-1-work-map.md](../slice-1-work-map.md) «Шаг 4а». Same PR: short battle log and turn banner, skill book texts as WoW tooltips (tests `test_battle_log_short.cjs`, `test_book_texts.cjs`). Owner said «ок» 2026-12-04; PR #71 open, merge only on the owner's separate command.

## Previous handoff (2026-12-04, step 4: priest by Classic, CLASS-01)

Branch `claude/festive-maxwell-a98uju` from main `5291ff4` (PR #69). Step 4 is done and waits for the owner's «ок»; no PR yet. New engine part `src/scripts/script-05/225-priest-classic.js` (trainer list, Fortitude, Inner Fire, racials, `priestTurn`); priest talents in `240-spec-talents.js`, window data `src/talents/priest.json` (generated `talent-window.json` rebuilt by its generator); new test `scripts/test_priest_classic.cjs`. Battle fingerprint recomputed (108/300 changed, all with a priest). Class-rule exceptions 4V1–4V4. Details, numbers, adaptations and the Classic comparison: [slice-1-work-map.md](../slice-1-work-map.md) «Шаг 4». Next: owner review, then step 5.

Also on this branch (owner 2026-12-04, «всё что можно сделать уже делай»), step 4б: 11 warrior talents opened on existing mechanics (`WARRIOR_TALENT_FX` in `220-warrior-classic.js`, `talentRageNeed` sunder, `weak.amt` and `bshout.amt` in `120-battle-core.js`), weapon types (`WEAPON_TYPES`/`HERO_WEAPON` in `110`, `WEAPON_SPEC`/`weaponSpecAfterHit` in `210`, `equippedWeapon` in `script-06/020`), test `test_warrior_talents_weapons.cjs`. Intercept added as a trainer ability at 30 (owner chose Classic variant A; `intercept` in `220-warrior-classic.js`), fingerprint regenerated (5/300 changed, wins 212 → 212). Talent tooltips are short in-game text; Classic/adaptation notes live in the `note` field. Holy/Shadow Reach opened (extra approach turn, `h.reach`). Owner said «ок» to steps 4 and 4б on 2026-12-04; Mana Burn and Unbreakable Will go with step 5. Design: `docs/warrior-priest-to-60-2026-12-04.md`.

## Previous handoff (2026-12-04, step 3в)

Step 3b PR 2 (#67) and CI shards (#66) are merged and live; test heroes are PR #68 (open, green). Step 3в (kiting) is committed locally on top of #68; push after #68 merges. Details and numbers: [slice-1-work-map.md](../slice-1-work-map.md) «Шаг 3в», «Сделано». Next by plan: step 4 (priest by Classic).

## Previous handoff (2026-12-04, step 3b PR 2)

Branch with step 3b PR 2 (distance model + warrior Charge; details and numbers in [slice-1-work-map.md](../slice-1-work-map.md) «Шаг 3б», «PR 2 сделан»). Battle fingerprint recomputed (241/300 battles changed, wins 168 → 174). The warrior Classic check in «Потом» is corrected: Battle Shout and stances exist (`WARRIOR_PERMANENT`, `WARRIOR_STANCES`); the earlier note said they did not. Working mode (whole steps, one report, targeted tests, docs in the same push) is in the memo. Next by plan: test-save buttons PR (warrior 10/20/30 in «Ещё»), then step 3в.

## Previous handoff (2026-12-04, after PRs #63–#65)

Merged and live: **PR #63** (`4203ad0`, Publish green incl. deploy): the spec selector moved from «Герой» to the «Умения» book header (same cards and 2 s cast as «Отряд», no talents button there — the book has its «Таланты» tab; before 10 the line «Специализация — на 10 уровне»; «Отряд» unchanged; `script-16` finds the non-hero-mode spec box by `data-hero-spec`). **PR #64** (`ef91c4c`): `script-06` split into 38 parts `src/scripts/script-06/` (byte-identical build). **PR #65** (open at handoff, CI running): talent rules core `src/core/talents.js` (marker `__AZEROT_CORE_TALENTS__`, test `test_core_talents.cjs`; behaviour proven identical by a full rules dump and the battle fingerprint; HTML fingerprints changed). Owner decision 2026-12-04: stop architecture after #65 (the combat module is not needed now; extract modules only where a change runs into the code structure) and go to step 3b PR 2 (distance model + Charge). Next: [next-session-prompt.md](next-session-prompt.md).

## Previous handoff (2026-12-04, after PR #62, main `4092eca`)

Steps 1–2 of stage 3 merged. Owner decision 2026-12-04: first move the spec selector out of «Герой» (it makes the hero tab shift on phones) into «Умения» (same cards as in «Отряд», in the book header); «Отряд» unchanged. Then split `script-06`. Details: [next-session-prompt.md](next-session-prompt.md). No workflow ran on `4092eca` after the merge (publish did not run; site build is byte-identical).

## Previous handoff (2026-12-04, architecture stage 3 step 2, branch `claude/eager-carson-7cddv9`)

`script-05` is now the folder `src/scripts/script-05/` (26 parts, boundaries of [source-map.md](../source-map.md) §3), glued byte-identically by `read_source` / `lib_engine_load.readSource`. Fingerprints unchanged (`1dadbee8…`, `4e0f739d…`, `f0c716e2…`), 54/54 Node tests. `build_arms_proto.py` now inlines the core (arms-proto preview runs again). Next: step 3, split `script-06` the same way (38 parts, §4).

## Previous handoff (2026-12-04, architecture stage 3 step 1)

Document only: [source-map.md](../source-map.md) maps `script-05` (26 proposed parts) and `script-06` (38 parts) by system with line ranges, sizes, cross-part references (TypeScript parser) and the tests that cut each part. Proposed format `src/scripts/script-NN/NNN-<system>.js`, glued in name order, byte-identical. Found: `preview/arms-proto.html` does not run (unresolved core marker, pre-existing since before stage 2). Baseline at `096c463`: fingerprints equal `a990238`, 54/54 Node tests green. Waiting for the owner to approve boundaries before step 2.

## Previous handoff (2026-12-03, architecture stage 2, branch `claude/arch-bake-edits`)

Stage 1 analysis: [architecture-analysis-2026-12-03.md](architecture-analysis-2026-12-03.md) (PR #59). Owner chose option A, removal of `script-06.parts`, one HTML. Stage 2 baked all 166 manifests into the script sources; generated data (talent window, two sounds) moved to `src/generated/` with `__AZEROT_DATA_*__` markers; 20 tests moved to the shared loader (T1–T4 fixed); `check_source_edits.py` now rejects manifests and syntax-checks every script; new `scripts/build_fingerprint.py`. Proof: commit-independent SHA256 of `index.html`, `arms-hero.html`, `combined.html` equal to main `36dd2e2`. Next: stage 3, modules one per PR.

## Previous handoff (2026-12-03, main `98ed53e`)

**Released:** step 3b PR 1 (PR #57). **Owner decision: architecture first, then step 3b PR 2–3.** Stages, each its own PR: (1) read-only analysis of the edits manifests, build size and source-slicing tests, reconciled with the unfinished [architecture proposal](architecture-proposal-2026-11-28.md), [modularization notes](modularization-notes.md) and [core module contract](core-module-contract.md); (2) bake edits into the base with byte-identical built HTML (SHA256) and unchanged fight fingerprint; (3) modules into `src/core/` one per PR; (4) trimming only by an owner-approved list. **Next session: [next-session-prompt.md](next-session-prompt.md).**

## Current handoff (2026-12-03 late night, merged as PR #57)

**Step 3b PR 1 (owner «ок» 2026-12-03, not merged yet):** spec and talents from level 10 as in Classic — 1 point per level from 10, 5 points per tier; companion lines recomputed (tier 5 at 30, tier 7 — Mortal Strike, Bloodthirst, Shield Slam — at 40, beyond the cap of 30); spec choice window at 10 instead of the random spec; one-time talent reset for every hero on rollout (`talentsV: 2`), the spec stays; `Battle.setTestCap(60)` for test levels; with a spec the Heroic Strike rage dump no longer waits for MS/BT. Fingerprint: 74 of 300 battles changed, all with a warrior. Details in the [work map](../slice-1-work-map.md), step 3b. Next: PR 2 (distance model + Charge).

## Current handoff (2026-12-03 night, main `28c42a7`)

**Released 2026-12-03 (PR #54, Publish green):** step 3 sectors 7–8. Sector 7: «Новый уровень» plays the owner's WoW Level Up sound via the WebAudio effects bus (`scripts/build_level_sound.py`, `--check`); after it a centred «Новое умение» (WoW icon, name, button «Умения» — named like the menu tab, owner: names must be consistent everywhere) opens the book on that section, new tiles glow until their card is opened. Sector 8: hero stats as the Classic character sheet (Основные / Атака / Защита / Ресурс), base = hero alone without items and party effects, green/red with the difference in brackets, «От экипировки» removed. Tests `test_level_notify_browser.py`, `test_hero_stats_browser.py`. The live check from the session environment failed (`stipnek.github.io` unreachable); the owner will look in the live game later. Owner decision for step 3b: when the new talent rules (points from 10, 5 per tier) go live, **every existing hero's talents are reset, as in WoW after a talent patch**: points are refunded under the new rules and the player spends them again; the chosen spec stays. Heroes at 10–14 (no spec yet under the old rule) get the spec choice window. No conversion of old talent picks. **Next session: [next-session-prompt.md](next-session-prompt.md)**, step 3b.

## Current handoff (2026-12-03 evening, live `d92f62d`)

**Released 2026-12-03 (PR #52, Publish green):** step 3 sector 6 — battle summary (В96): deaths in order with the enemy ability, damage and turn; tabs Урон / Лечение / Получено with WoW icons; tap a hero → skills with uses and amounts. DoT/HoT events carry the effect name `fx` (presentation only, fingerprint unchanged). Tests `test_battle_summary.cjs`, `test_battle_summary_browser.py`. Notes for later in the work map (enemy abilities without WoW icons — Wowhead was blocked in this session; «Без танка» hint before spec 10). **Next session: [next-session-prompt.md](next-session-prompt.md)**, sector 7.

## Current handoff (2026-12-03, live `701faf4`)

**Released 2026-12-03 (PR #50, Publish green, live `version.json` = `701faf4`):** step 3 sector 5 — battle card for heroes, pets and enemies (bars, effects with WoW icons, «Умения» opens the book over the card, fight paused; enemies show target and abilities). Earlier the same day: «Активировать» in the talent window (PR #48) and full-cell battle bar icons (PR #49). Owner decisions recorded in the work map: a distance model (far / approaching / in melee) for the warrior's Charge in step 3b, then ranged retreat and kiting (step 3c); quests in step 6 with packs of 3–5 instead of fights of 2 and progress by map points. **Next session: [next-session-prompt.md](next-session-prompt.md)**, sector 6 (battle summary).

## Current handoff (2026-12-02 late night, live `1d36732`)

**Released 2026-12-02 (PR #46, Publish green, live `version.json` = `1d36732`):** two small fixes from the owner: Improved Heroic Strike now has its Classic icon `ability_rogue_ambush`, and the «Таланты» tab in the skill book is shown only when the talent window can be opened (never for companions). Step 3 sector 4: floating numbers like WoW (white damage, yellow crit, green heal; damage taken by own heroes stays red, as in Classic, owner decision) and flashes in the WoW school colour on the target (presentation only, `FX_SCHOOL` in `script-06.…step3-numbers-fx`). A parry now floats «Парирование» instead of «щит 0». Fix found on the owner's video: the screen jumped on a pet's turn (an invisible passive-row placeholder on the pet's bar). New test `test_battle_numbers_browser.py`. **Next session: [next-session-prompt.md](next-session-prompt.md)**, sector 5 (hero card in battle) onward. Local browser tests need `pip install playwright==1.63.0`. A short video (Playwright `record_video_dir`) caught a bug the screenshots missed: keep sending video for battle sectors.

## Current handoff (2026-12-02 night, live `5f56733`)

**Released 2026-12-02 (PR #43, Publish green, live `version.json` = `5f56733`):** step 3 sectors 1–3 — bottom menu with WoW icons, skill book («Умения»: sections, cards with «У нас» / «Когда применяет» / «В WoW Classic», companions' books), battle skill bar 6 + 1 with the gold next-skill frame (D6), talents from «Отряд», spec selector without captions, tap a companion to remove it, Classic icons for every skill/aura/auto-attack. **Next session: [next-session-prompt.md](next-session-prompt.md)** — step 3 sector 4 (numbers and school flashes) onward. Note: on 2026-12-02 GitHub delivered push/PR events to Actions with a long delay; manual `workflow_dispatch` runs worked meanwhile.

## Current handoff (2026-12-02, live `6e32d1d`)

**Next session starts here:** [slice-1-work-map.md](../slice-1-work-map.md), step 3. Done 2026-12-01: step 1 (save backup/export/import/restore, PR #38), most of step 2 (PR #38, #40; remaining items listed under step 2), CI speed-up (PR #39: Publish ~6–8 min, three heavy browser checks in parallel). New owner rules in the work map memo: fast path for small UI changes, and screenshot/video approval before every merge. The session environment allows `stipnek.github.io` for live checks.

## Handoff (2026-11-29, main docs `344bc76`+, live game `52adb08`)

**Next session starts here:** [slice-1-work-map.md](../slice-1-work-map.md) (how to work + Slice 1 steps with code addresses), decisions D1–D30 in [owner-feedback-2026-11-29.md](../owner-feedback-2026-11-29.md), answers В1–В96 in [questions-2026-11-29.md](../questions-2026-11-29.md). Helper research tasks for Wednesday: [helper-prompts-2026-11-29.md](helper-prompts-2026-11-29.md); owner inputs: [owner-todo-2026-11-29.md](owner-todo-2026-11-29.md). Work method: vertical slice (D30).

## Handoff (2026-11-29, main `52adb08`, live)

Released 2026-11-28: release gate, bug-hunt fixes, vendored icons, warlock 1–14 nerf (`90a20dd`); CLASS-01 warrior with the Classic trainer list (PR #36); warrior stances without switching (PR #37). Owner play-test feedback 2026-11-29 is recorded in [owner-feedback-2026-11-29.md](../owner-feedback-2026-11-29.md) with decisions D1–D5 and a proposed order; **the owner asked to wait before starting** (usage limit). Rule from the owner: what he writes is to be done; if it contradicts an earlier decision, say so and say which idea is better; never raise the legal topic.

## Handoff (2026-11-28 late, branch `claude/pocket-azeroth-continue-50hrxf`)

Done in order of the plan below (details: [bug hunt section 9](bug-hunt-2026-11-28.md), OPEN-WORK REL-GATE, ICON-01, CLASS-01):
(1) release gate `scripts/test_new_player_path_browser.py` in pages.yml (all classes, ~4 min with 4 processes); (2) P1, W1–W8, R1, D1, 3.6, 3.7 and a spec badge before 15 in the party tab; (3) Wowhead icons vendored (`scripts/icon_assets.py`, `src/assets/icons`), warlock 1–14 training imp at a third; (4) design doc [class-trainer-abilities-2026-11-28.md](../class-trainer-abilities-2026-11-28.md) awaiting the owner (lists from memory, verify against a Classic database per class before code).
Owner 2026-11-28 night: publish when the checks are green. Open: race portraits from art.hearthstonejson.com (host blocked here), Assassination weak at 25–30, then CLASS-01 after approval.

## Handoff (2026-11-28; main `fd0203b`, live after the Publish run)

Released 2026-11-27/28: warrior Classic talents + spec selector with the WotLK switch sound (#33), Last Stand rework and one Deadmines rest (#34), the owner's bug-hunt fixes (#35: casters keep range, whole-fight effects shown, worn gear visible, no talent stub, visible approach). Bug list still open: [bug-hunt-2026-11-28.md](bug-hunt-2026-11-28.md) (sections 2–4).

**Owner direction 2026-11-28 (answers to the bug-hunt questions):**
1. **Remove the training kits; abilities exactly like WoW Classic trainers.** Every class learns its Classic trainer abilities by own level (same for all specs), learned abilities are never lost (nothing is lost at 15); the spec gives the role and the talent tree; ability talents only through talents (done for the warrior). No limit on the number of abilities (auto-battle AI chooses). Restoration druid keeps Wrath, hunters keep Serpent Sting, etc. Deviations from Classic only where our format needs them, labelled «адаптация».
2. **Spec passives come from talents, as in Classic** (Thick Hide, Deep Wounds…); companions get them when their talent line reaches that row.
3. **Bear: Growl with bear form** (Classic), not at 23.
4. Covered by 1 (Wrath stays for Restoration).
5. **Hunter pets like warlock demons** by own level: Turtle 10 (tanks solo), Cat 20, Wolf 30, Owl 40 ([pets](../combat-pets-2026-11-21.md), PET-01); no pet before 10 as in Classic. First re-measure hunter 1–9 without a pet *with* the PLAY-19 approach turn before adding any compensation.
6. **Warlock 1–9 too easy after the imp change: nerf** (HP and similar) to the BAL-04/05 target (two enemies ≈ half HP).
7. **Vendor all icons into the build** (no runtime Wowhead/hearthstonejson loads), like `src/assets/talents/`.
8. **Architecture proposal approved** ([proposal](architecture-proposal-2026-11-28.md)), after stabilisation.

**Owner complaint:** new player play keeps hitting bugs. Agreed process: feature freeze (steps 4–6 gathering, Loch Modan, class preview wait); before every release a gate: `test_class_rules.cjs` (no new violations, known list only shrinks) + a new browser test «new player path» (create each class from a fresh save, first fights, hero/equipment/talents/party tabs); short «what to look at» report per release.

**Plan in order:** (1) the new-player-path gate; (2) obvious bugs from the report: Holy Shield never cast (P1), Whirlwind once per fight (W1), stuns lasting one turn less (W2/W3), Shield Wall text (W4), Assassination without finishers (R1), bear staff auto (D1), stale texts (W6–W8, 3.6); (3) vendored icons and the warlock nerf; (4) design doc «Classic trainer abilities to level 30 per class» for owner approval (lists, AI changes, what replaces training kits and spec passives); (5) after approval, rebuild class by class (warrior first) with hunter pets and Growl.

Local browser tests: Python Playwright 1.63.0 matches the preinstalled Chromium.

## Previous handoff (2026-11-27 late)

Step 3 (TALENT-03 + TALENT-01, warrior) on the branch, details in OPEN-WORK: COMBAT-02 shield-block fix; Classic talents for Arms/Fury/Protection with 3-point tiers (`B.specTalents` for Fury/Protection, `B.armsIntegrated` for Arms); ability talents only through talents (companions take them on their line); kits refilled with trainer abilities; per-spec saves (`armsTalents`, new `specTalents[spec]`); all three trees live in the talent window (TALENT-04 tree id fix). Simulators give mains the companion line as build; evidence in `docs/evidence/talent-03/`.
Spec selector (mock-up A, owner-approved): one selector in the hero tab (small spec icon, role, points, talents button for classes with the talent window) and the party tab (spec only); switch = 5 s cancellable cast with a bar, out of combat only; the owner-supplied WotLK sound `UI_DualTalentSpecilization` plays on completion (`scripts/build_spec_sound.py`). Wetlands map lost the leftover placeholder frame and label. Last Stand reworked by the owner: automatic immortality on a lethal hit until the next own turn, once per fight / per dungeon run (duos at 24–30 still above the BAL-06 target: follow-up). Next: other classes' trees (TALENT-03), then steps 4–6 (gathering PLAY-14, Loch Modan PLAY-15 research, class preview PLAY-07) and quest loot.
Local browser tests need Python Playwright 1.63.0 (matches the preinstalled Chromium 1243), not the 1.56.0 pinned in pages.yml.

## Earlier handoff (2026-11-27 night)

Done on the branch (each a commit, details in OPEN-WORK): step 1 UI/text fixes PLAY-05, 06, 08, 09, 10, 13, 16, 17 + PARTY-02; step 2 PLAY-11/12 (Classic level-1 abilities, trainer levels, training damage shape, level-1 solo curve); PLAY-18 Classic starter set (new save field `starterKit`); PLAY-19 approach turn + Classic wards for casters. New tools: `scripts/sim_early.cjs`; tests `test_quest_text_counts.cjs`, `test_early_classic.cjs`, `test_caster_range.cjs`, `test_starter_kit_browser.py` (the browser test is not in pages.yml yet). Nothing published; merge to main only with the owner's «да».

Checks at `30fb5d7` (2026-11-27): source edits, all `scripts/test_*.cjs`, coin test and every browser test of `pages.yml` plus equipment, party picker, starter kit, hero layout, talent window, world map saves pass locally (Chromium, synthetic saves). Test fixtures that check exact bag contents need `starterKit: 1` (otherwise the starter set is added). Owner is play-testing the live build meanwhile; branch changes are not live.

Next: step 3 TALENT-03, owner chose real Classic effects tree by tree, warrior first. Code facts: only Arms is live (`B.armsIntegrated`, save `hero.armsTalents`, tiers 5×(t−1) in `armsValidate`, points level−9 from 15, Mortal Strike is `baseline: 15` in `src/talents/warrior.json` and `mortal@15` in the integrated base kit). Fury/Protection nodes in the JSON have no engine effects; their kits still give Bloodthirst, Death Wish, Shield Slam for free. Plan: (1) compressed tiers 3×(t−1) while the cap is 30 (tier 7 at 18 points = level 27) for Arms, Mortal Strike only via the talent, companions' line reaches it automatically, refill the Arms kit with a trainer ability; (2) a generic per-spec talent store and validation (new save field per spec, keep `armsTalents`); (3) Fury then Protection effects, kits without talent abilities, AI; (4) rerun `sim_campaign.cjs` and `sim_class_audit.cjs`. Then steps 4–6 (gathering PLAY-14, Loch Modan PLAY-15, class preview PLAY-07) and quest loot (owner).

## Previous handoff (2026-11-27 evening)

Released today (owner approved each publish): BAL-05/06 (solo rule at every level, group quests need three, size-5 quests need five), Deadmines ×1.15, QUEST-07 (quest card only, short retellings), developer notes removed, ability unlock schedule to 30 (two core abilities from 1, the rest 15–30), Shadowform at 30 (KEY_TALENT_LEVEL), Classic order for Bear / Protection paladin / Shadow, Classic class tools (Protection paladin Righteous Fury + holy damage back, Holy paladin Seal of Righteousness, Arcane Mana Shield), Tactical Mastery and Anger Management learnable, desktop quest journal fix, the Classic talent window (`scripts/build_talent_window.py`, data in `src/talents/`, art in `src/assets/talents/`), Crusader Strike → Seal of Righteousness and Steady Shot → Concussive Shot (ids kept). Issues #24, #22, #13, #12 closed.

Tools: `scripts/sim_campaign.cjs` (feel, campaign, group with `--calibrate`, Deadmines), `scripts/sim_class_audit.cjs` (every spec in its role at 15/20/25/30).

Next session (owner, TALENT-03, decision B): talent trees for all 25 specs in the talent window; abilities that were Classic talents only through talents (22 listed in [talent-abilities-audit](talent-abilities-audit-2026-11-27.md)), companions take ability talents automatically; compressed tiers while the cap is 30 (e.g. 3 points per tier, back to 5 at the 60 cap); kits refilled with Classic trainer abilities; Mortal Strike is a stop-gap «learned at 15» in the window until then; rebalance with both simulators. Open: rename «Таланты и дополнительные сведения» (talents moved out), Holy paladin solo and Protection paladin tank at 30 still weak (BAL-07), issues #23 and #3 closed 2026-11-27 (Shadowform portrait idea → OPEN-WORK UI-10).

Prepared: 2026-11-25. Bounded handoff, not a completed audit or a replacement requirements register.

## Goal

Help the owner and another AI understand where code lives, how effective behavior is assembled, why decisions exist, where to fix problems and how to verify them. Finish documentation discovery before proposing moves, merges or removals of files. Open requirements stay in docs/OPEN-WORK.md. For a targeted source and test index see docs/REVIEW-MAP.md.

## Recorded checkpoints

- PR #27 merged to main as 204f22da1114e75f1723ab04ea9d562ace2f4f63: onboarding, corrected release guidance, initial index and source-reading guide. No gameplay change.
- Index relationships committed on work/docs-release-guide as 16513013d739763ff38305b173ea43fcaf48a64c; AI entry files at 2acb455044f6b8135a3b882b4ada5973b7deb5ca; review map at 222d96346f2024dc5c3ec6b2aabf4d5075d7c855. These may not be merged into main; recheck.
- main was inspected at 2f4296dcf3fc3c3caf652d192f6aaeecfe873669 (entry documents) and 9938f081b7d6ac15705b27dd0893f9218653cb0a on 2026-11-25. It has moved on from this working branch; compare before use and never overwrite newer files.
- At 9938f08 scripts/lib_engine_load.cjs delegates world-map core inlining to Python via scripts/core_sources.py. Earlier descriptions covering only the ability-progression marker are incomplete.

## Document relationships established by reading

- design-layout-correction.md explicitly corrects the service-menu placement in design.md; the correction is scoped.
- design-world-travel.md supplements design.md with world-map hint rules.
- OPEN-WORK.md is the existing requirements register. Open means reconciliation or acceptance remains. Its PR #7 checkpoint is historical.
- ui-review-register.md and validation records are bounded historical checks, not acceptance of the current game.
- ENTRY-ARTWORK.md supersedes the low-resolution artwork description in ENTRY-SCREEN.md; ENTRY-POLISH.md adds a later polish step.
- ENTRY-SCREEN.md says the preview is not published. The inspected workflow packages preview/combined.html with the entry overlay and hero flag, so preview-only language is historical. Workflow configuration does not prove a particular deployment succeeded.

## Not yet verified

Combat and progression documents, remaining quest documents, archived audits (opus-audit.txt and the DOCX archive; presence is not review) and validation records are unread. There is no completed system-to-function map, no test-assertion review, and no conclusion about unused files, save migration safety, live sourceCommit, physical-device acceptance or complete dungeon runs. No builds, link checks, browser tests or deployments were executed for these handoff files.

## Requested output

1. Revision, working tree state and divergence from these checkpoints.
2. Document inventory with roles, supersession and unresolved conflicts.
3. Systems traced to sources, applied edits, core, callers and tests, with partial coverage marked.
4. Findings by category with file/line evidence.
5. A fix plan awaiting the owner's approval.


## Handoff replaced 2026-12-12 (moved here as written)

# AI handoff

Start here after [CLAUDE.md](../../CLAUDE.md). Current plan: [slice-1-work-map.md](../slice-1-work-map.md); requirements: [OPEN-WORK.md](../OPEN-WORK.md); prompt for a new session: [next-session-prompt.md](next-session-prompt.md). Earlier handoffs: [archive/ai-handoff-history.md](ai-handoff-history.md).

## Next action (2026-12-11): SLOT-01 (LOOT-01 released)

SLOT-01 on branch `claude/brave-curie-j21ct5` (from main `f771f11`, not merged, not live): PR 1 (17 slots, Classic dual wield, ring/trinket choice, D4 doll) done with tests, see the SLOT-01 row of [OPEN-WORK.md](../OPEN-WORK.md); window remade as the WoW 1.12 CharacterFrame and bag (owner 2026-12-11); PR 2 (solo enemy attack in the reference gear of the level) done, see [evidence/slot-01/enemy-tuning-2026-12-11.md](../evidence/slot-01/enemy-tuning-2026-12-11.md) (owner answered its questions 2026-12-11: keep, `rr_menace` one orc at a time, groups after LOOT-03/04/05, shirt/tabard frames removed). Next: owner review of the SLOT-01 pull request (no merge without approval).

Owner input 2026-12-11 (interface, not yet scheduled): «делай красиво и по классике», use the best mobile interface ideas — references Raid: Shadow Legends and AFK Journey (vertical, closest to our game); WoW UI pieces from the texture/FrameXML repositories may be used; always show before/after screenshots; remember it is a pocket WoW. Visual direction stays with the owner: propose concrete changes with before/after, do not restyle on our own.

Branch `claude/elegant-faraday-hkc6fo` (from main `e192112`; merged as PR #100, live `f771f11` since 2026-12-11): LOOT-01 Classic quest rewards — see the LOOT-01 row of [OPEN-WORK.md](../OPEN-WORK.md) and [MACHINE.md](../quests/MACHINE.md#награды-loot-01-2026-12-11). Owner check in play of the reward list (`docs/quests/machine/loot.md`) is still open. Next (owner 2026-12-11): SLOT-01 (all equipment slots) → LOOT-03 Deadmines loot as in Classic → LOOT-04 vendor → LOOT-05 world loot; also STAT-01 (spirit for healers, hit; design first) and LOOT-02 (buffs, auction house).

## Next action (2026-12-10, late night): quest revision, then step 5

**Step 1 done (read-only), branch `claude/dreamy-fermi-5r8cl2`:** [evidence/quest-revision-2026-12-10](../evidence/quest-revision-2026-12-10/README.md) — six confirmed bugs (Б1 Westfall locked behind Hogger, Б2 Defias chain needs Redridge 21, Б3 simulators miss `V56_LEVELS`, Б4 Eagan does not open Wolves, Б5 goal labels ≠ fight enemies, Б6 Redridge 18–26 visible from level 1), doc drift, nine owner questions and a per-quest table vs Classic. No fixes until the owner approves.

**Done later the same day on the branch (owner approved each step):** bugs Б1–Б6; Classic XP table and cap 60, Classic quest and mob XP (every kill in a quest fight, pull grinding included); kill goals ≤ 10; 18 Elwynn quests back; talk quests complete on arrival; **quest machine** built ([docs/quests/MACHINE.md](../quests/MACHINE.md): extractor `scripts/quest_extract.py` → zone files `src/quests/zones/` → generator `scripts/build_quest_data.py` → `src/generated/quest-data.json`, `quest-xp.json`, report `docs/quests/machine/`). Next: teach the machine new quests (place, NPC, text, goals, fight) and a shared gather mechanic, then import Westfall, Redridge, Duskwood through it and rerun the simulator. Then (owner: «еще одну зону чтобы мы закрыли пробелы в прокачке») Wetlands: 32 Classic quests, places and roads from the zone file, official ruRU names from Wowhead. Then Hillsbrad Foothills on the owner's map art (`src/assets/hillsbrad.png`, zone `hillsbrad` in `src/core/world-maps.js`): 9 quests; most Southshore quests belong to Alterac Mountains and Arathi, still to do. Not merged, not live.

**Import through the machine (2026-12-10, owner «гоу учи машину и переноси квесты»):** the machine now restores with overrides, builds new quests (`new`, `quest`, `enc`, enemy clones) and shared map gathering (`gather`; Milly's Harvest and Poor Old Blanchy, Wowhead item icons vendored). 169 quests in game (83 restored, 5 new); every Classic quest of the four zones has a decision, Season of Discovery quests cut by the generator. Leveling simulator: `docs/evidence/quest-revision-2026-12-10/sim_leveling.cjs` → `leveling-sim.md` (quests alone reach about 18–21 by quest level 25; gaps need grinding). Open: balance of the new fights (Грубобрюх name and stats are a guess), restored talk steps that are fights in Classic.

Owner 2026-12-10: «давай ревизию сделаем, а потом мобы». Order:
1. **Quest revision, read-only.** All 81 runtime quests (`scripts/fixtures/quest-graph.json`: Elwynn 27, Duskwood 21, Redridge 17, Westfall 16) against Classic 1.12 and the zone cards in `docs/quests/`. Check chains, levels and level gaps (PLAY-15), XP to the next zone, kill counts, solo/group split, places, layered patches (V56/V57 overrides in `260-world-content.js`). Output: one table for the owner «как у нас / как в Classic / что не так», confirmed bugs separate from design questions.
2. **Quest machine, proposal for approval.** One data file per zone (places, NPCs, quests, goals, enemies, levels, rewards) in the `ZONE-TEMPLATE.md` format, a generator into game data (no hand-edited quest code), automatic checks (chains, level gaps, XP, fight sims, solo/group), a one-table report per zone.
3. Step 5 (mobs) goes into the same zone files.
Maps: the owner has map art for all these zones, in different formats (2026-12-10). In the repo only Westfall, Duskwood, Wetlands, Tirisfal are wired (`scripts/core_sources.py`, `src/core/world-maps.js`); Elwynn and Redridge are not. Ask the owner to upload the rest; art and style stay the owner's.

## Previous next action (2026-12-10, night): step 5

PR #95 was merged and published on 2026-12-10 (`8a4a60b`). It held the tank and healer AI, cast pushback, warrior 32–50 and priest 14–40 with Mind Control. Start step 5 from main on a new branch; merge or publish only on «вливай» / «в лайв».

Next: **step 5, Elwynn and Westfall mobs** ([slice-1-work-map.md](../slice-1-work-map.md), «Шаг 5»). Hooks left open by the warrior/priest work, which step 5 must feed:
- enemy diseases and magic debuffs, so that Cure/Abolish Disease and Dispel Magic (priest 14/18/32) and the paladin cleanses have something to remove (now they only fire on the few existing debuffs);
- enemy mana for casters and healers, and the priest's Mana Burn 24 (not done);
- enemy fears and stuns on heroes; then Berserker Rage gets its fear immunity (now only rage ×2 from damage taken), and Iron Will / Unbreakable Will can open;
- casts as an event «Готовится» with a banner, interruptible by Pummel / Shield Bash / Kick.
Also in step 5 (owner 2026-12-10): DoT ticks must not roll the level-gap miss (Classic rolls once on application). Later, after slice 1: an audit of combat rules the owner cannot see (misses, crits, resists, avoidance, threat, ticks) against Classic 1.12 — «Потом» in the work map.
Start by reading the step 5 section and asking the owner short questions; numbers before/after, one commit per item with a test.

## Earlier next action (2026-12-10, evening)

Branch `claude/eager-darwin-qnherr` (merged later, PR #95–#97), on top of the tank/healer work: warrior 32–50 and priest 14–40 trainer abilities (commit 083eb85) and priest Mind Control 30, AI-driven (08520d8). Numbers, new class-rule ids and three open owner questions (AoE vs Shackle, Mind Control strength, Greater Heal priority): [evidence/warrior-priest-31-60-2026-12-10](../evidence/warrior-priest-31-60-2026-12-10/README.md). Merge only on the owner's command.

## Earlier next action (2026-12-10, later)

Branch `claude/eager-darwin-qnherr` (merged later, PR #95–#97): pushback by any direct hit (instants exempt), Defensive Stance −10% taken, Protection AI and attack 62 → 75, healer AI by damage forecast (priest, paladin, druid), Reach fix — one commit per item with a test; numbers in [evidence/tank-healer-2026-12-10](../evidence/tank-healer-2026-12-10/README.md). Next on the same branch: warrior and priest 31–60 by Classic 1.12 (trainer verified against warcraft.wiki.gg, talents, AI, book, tests). Merge only on the owner's command.

## Earlier next action (2026-12-10)

The 2026-12-09 quick fix pack (items а–ж) is done on branch `claude/blissful-brown-lctdkg` (merged later, PR #94): one commit per item with a test, details in «Шаг 4к» of [slice-1-work-map.md](../slice-1-work-map.md). Waiting for the owner: review of the screenshots (stats sheet in two columns, pet icons) and the group-quest numbers ([evidence](../evidence/feedback-2026-12-09/group-pack5-sim.md)), then PR / merge only on the owner's command. Next: warrior and priest to 60 with the tank and healer-AI work folded in.

## Previous next action (2026-12-09)

When the owner says «продолжить работу», start with the quick fix pack from the 2026-12-09 feedback (seven items а–ж in [next-session-prompt.md](next-session-prompt.md); details, files and lines in «Шаг 4к» of [slice-1-work-map.md](../slice-1-work-map.md)), then warrior and priest to 60 with the tank and healer-AI work folded in.

## Current state (2026-12-06, PR #89)

Live after PR #87 (paladin 1.12 to 60, vendor gear), PR #88 (post-play fixes, fight charges, class window at creation) and PR #89 (merchant window as WoW 1.12 MerchantFrame, test `test_vendor_frame_browser.py`). Details: steps «4д»–«4з» in [slice-1-work-map.md](../slice-1-work-map.md). Owner is play-testing. Next: warrior and priest to 60 by Classic 1.12 (like the paladin), then step 5; Classic items after all quests («Потом»). Prompt for a new session: [next-session-prompt.md](next-session-prompt.md).

## Paladin 1.12 (2026-12-06, branch `ccr-3e6aaf91-p1mh4s`, merged in PR #87)

Paladin by Classic 1.12 to 60 and removal of the general magic resistance `res` — see «Шаг 4д» in [slice-1-work-map.md](../slice-1-work-map.md) and [paladin-classic-2026-12-05.md](../paladin-classic-2026-12-05.md). All `scripts/test_*.cjs` pass; fingerprint baseline regenerated. Owner 2026-12-06: auras work like warrior stances (spec state, no picker, resistance auras removed) — done; merge after the owner sees the answers. Next after the owner: warrior and priest to 60, then step 5.

## Vendor gear (2026-12-06, merged in PR #87)

Merchant sells 75 generated white items for all six slots, and the equipment window shows worn items as icon cells in the slot buttons. See «Шаг 4е» in [slice-1-work-map.md](../slice-1-work-map.md).

## Current state (2026-12-05 evening, live `74bb141`)

Main = live = `74bb141` (PR #83). Every PR up to #83 is merged except the obsolete draft #11.

Released 2026-12-05 (owner «в лайв» / «вливай после тестов» each time):
- **PR #77–#79:** Classic textures (elite boss frame, UI-StatusBar bars), «Пулл» lit while fewer than 5 enemies, hero badge the size of a skill cell.
- **PR #81:** five browser tests in CI (`stats-notify-starter` shard of `hero-layout.yml`), two flaky tests fixed.
- **PR #82** (`f05836f`): pictures, sounds and fonts out of the HTML into `assets/` (`scripts/externalize_assets.py`, `scripts/remote_assets.py`, fonts in `src/assets/fonts`); no runtime requests to other sites.
- **PR #83** (`74bb141`): boss frame on phones half size, centred under the turn order (`styles-29.css`); «Пулл» stays bright on enemy turns; **off-heal** — paladin Holy Light and druid Healing Touch in every spec from 1, a non-healer heals the most wounded hero below 40% HP, a non-healer priest in a party shields/heals such an ally at most every 2 turns (`OFF_HEAL`, `offHealAct` in `script-05/150-hero-ai.js`; `225-priest-classic.js`), fight fingerprint 178 → 186 wins of 300; level-up sound after the audible part of the quest turn-in sound (`questTail` in `script-06/300-ambush-quest-state-xp.js`); **enemy icons** for all 77 enemies (WoW icons up to Cataclysm, no severed heads `inv_misc_head_*`; kobolds — candle for now), test `test_enemy_icons_browser.py`.

Owner decisions 2026-12-05: reference is **patch 1.12.1** (last before TBC) for mechanics; icons may come from any WoW set up to Cataclysm, combined, but no severed heads (those are for «bring the head» quest items). «Учебный набор» goes away entirely: before 10 as in Classic (no spec, trainer abilities by level, class AI) — work map «Шаг 4г», PR B.

Next: the owner is play-testing and will bring bugs and questions to a new session (prompt in [next-session-prompt.md](next-session-prompt.md)); then «Шаг 4г» PR B, step 5, step 6.

Branch `ccr-cb950983-oeleah` (not merged): owner decision on hybrid talents recorded (work map, «Потом»); «Шаг 4г» PR B — the term «Учебный набор» removed from every screen, battle unchanged (see work map).

**Branch `ccr-cb950983-oeleah` after PR #85 (not merged, 2026-12-05 night):** `2c6ceb3` — Classic creature types for all 81 enemies (enemy card shows «24 ур. · Нежить»), magic schools and per-school resistances, bleeds do not stick to mechanicals/elementals (new part `script-05/205-creature-schools.js`, test `test_creature_schools.cjs`; all `test_*.cjs` green, battle fingerprint unchanged). Docs: owner decisions (hybrid talents, levelling pace, all Classic dungeons, the Stockade right after step 6, types/schools/paladin order) in the work map; paladin plan with 1.12 trainer, talents and tree layout in [paladin-classic-2026-12-05.md](../paladin-classic-2026-12-05.md). Then resistances (Classic ratings, 0/25/50/75% steps, racial: dwarf frost 10, night elf nature 10, gnome arcane 10; «Сопротивления» block in the hero sheet with the 1.12 icons; cards show non-zero values). Next: the whole paladin (trainer, auras with player choice, blessings, Exorcism/Turn Undead, three talent trees) — released only when complete.

Known flaky test: `test_dot_death_browser.py` failed once in CI on `265e683` (the dummy died from a wand hit before the Corruption tick; rerun passed).

## Working facts

- **Local browser runs (owner 2026-12-10):** do not run `scripts/test_new_player_path_browser.py` locally unless the owner asks or the change touches the start of the game (character creation, levels 1–10, first quests, saves). It took ~20 of ~35 minutes here. It stays the release gate in `pages.yml` and runs on GitHub for every PR. Run the other browser tests in parallel, 3–4 at a time.

- Release: a push to `main` touching `src/**`, `scripts/**`, `index.html` or `pages.yml` publishes `preview/combined.html` (Publish Azerot, ~15 min). Check `https://stipnek.github.io/azerot/version.json` → `sourceCommit`. Merge and publish only on the owner's explicit command.
- Saves: `azeroth-arms-hero-v1` (hero mode, the released game), `azeroth-ab-setup-v5` (ordinary preview). Browser tests use synthetic saves only.
- Local browser tests: `pip install playwright==1.63.0` (matches the preinstalled Chromium). A hero below 10 in hero mode needs `autoSpec15: {version: 1, chosen: null, roll: <0..1>}` to get the neutral training set.
- Sources of Classic data: `nether.wowhead.com/classic/tooltip/item|spell/<id>` works from the cloud (www.wowhead.com answers 403); original 1.12 FrameXML: `AtheneGenesis/Vanilla_enUS_FrameXML`; textures: `Gethe/wow-ui-textures`, branch `classic`.
- Serve the `preview/` folder (not `combined.html` alone): the released build loads `assets/`.
- Every browser test runs in CI (2026-12-05: five tests moved into the `stats-notify-starter` shard of `hero-layout.yml`; the flaky hero-card and DoT-death tests fixed).

## Handoff replaced 2026-12-12 (cleanup chain #121–#133)

Start here after [CLAUDE.md](../../CLAUDE.md) and [PLAN.md](../PLAN.md) (the single plan: «Сейчас», «Очередь», rules 1–12). Requirements: [OPEN-WORK.md](../OPEN-WORK.md). Earlier handoffs: [archive/ai-handoff-history.md](ai-handoff-history.md).

## Last session (2026-12-12, cleanup item 2.1)

Start: main and live `a97085a` (#120 merged). Between the previous handoff and this one #117–#120 were merged (summary in the archive).

Branch `claude/vigilant-heisenberg-v50cz4` (PR #121, not merged; owner's «да» and green CI needed):

- Tutorial quest actions are data: `quest.action` in `src/quests/zones/elwynn.json` (`tutorial_hire`: `tavern`, `tutorial_party`: `party`); the generator (`scripts/build_quest_data.py`) accepts only `tavern`/`party` on a talk quest. `QUEST_ACTIONS` and `runQuestAction(k, onTurnIn)` in `script-06/260-world-content.js`; «go» (`290`, `legacyElwynnGoDo`) and turn-in (`310`, `legacyGatherTurnIn`) call it instead of key conditions. Behaviour kept: on turn-in the party window opens only while the step is not done.
- Evidence: world snapshot diff is only the new field on the two quests (`--update` committed); new `scripts/test_quest_actions.cjs` (fails on the old 290); all 77 `test_*.cjs`; `test_new_player_path_browser.py` (8 classes), `test_party_quest_ui.py`, `test_world_map_saves.py` passed locally. The build fingerprint changes (source text changed), by design.
- Docs: `docs/quests/MACHINE.md` (field), PLAN.md («Сейчас», «Очередь» 2.1, journal).

Owner 2026-12-12: «в лайв не кидать, работать дальше» — cleanup PRs are chained (each from the previous branch), merged only on the owner's word.

Branch `claude/cleanup-late-passes` (from #121, PR open, not merged): cleanup item 2.2. `script-06/370-late-passes-boot.js` split by system on line boundaries: `370-quest-machine` (quest machine applies `QUEST_DATA`), `380-boot-start` (tavern services, desktop journal style, free Deadmines, hero places), `385-soft-update` (version check and «Обновить»), `390-first-screen`; `window.AzerotGear` moved to the end of `360-gear-vendor`. Glued `script-06` sha256 identical, build fingerprint identical (`16947d0a…`, `28f70a95…`, `e3257ccb…`); all `test_*.cjs`, world snapshot, `test_world_map_saves.py` pass. `docs/source-map.md` updated.

Branch `claude/cleanup-engine-passes` (from #122, PR open, not merged): cleanup 2.3 а+б+в. Dead `xpMult` removed everywhere (pass ×1.15 in `190`, the field in engine fights, ambush, Stonetalon rooms, Elwynn zone file, generator `ENC_KEYS`); BAL-04 cap written into 22 engine fights, pass removed from `230`, generator checks machine solo fights (exception `wt_crew`, owner); `applyClassicQuestXp` (040) called from `250` and `370`. World snapshot equal once `xpMult` and `uncappedEnemies` are stripped from the old one; all `test_*.cjs`, new player path (8 classes), world map saves, quest pull, quest mechanics pass.

Branch `claude/cleanup-dead-engine-data` (from #123, PR open, not merged): cleanup 2.3 д+ж. 56 unreachable engine fights and 4 enemies only they used removed (with their creature-type and icon rows); kept `dw_nightwatch`, `dw_worgen1`, `daily_wf_coast` (arms prototype and battle fingerprint). Version-name test now catches a build number before «_» (`tutorial56_1`). World snapshot unchanged; build −28 KB; all `test_*.cjs`, world map saves, new player path, dungeon lobby, enemy icons pass. Owner question (PLAN 2.3 з): the daily-quest system is dead (no machine quest is daily) — remove or keep.

Branch `claude/cleanup-machine-fights` (from #124, PR open, not merged): cleanup 2.3 г step 0. The engine builds quest-machine fights and enemy clones (`script-05/245-quest-fights.js`, data `src/generated/quest-fights.json` written by `build_quest_data.py`; `enemies` and `enc` moved out of `quest-data.json`, not copied); `370` only validates quests (`B.QUEST_FIGHTS_REJECTED`), the second `classicXp` call is gone. World snapshot unchanged; all 126 game enemies equal (JSON dump before/after); all `test_*.cjs` and the browser tests world map saves, quest mechanics, quest pull, new player path pass. Engine-only simulators now see the corrected quest fights (their numbers may move).

Branch `claude/cleanup-daily-system` (from #125, PR open, not merged): the daily-quest system removed on the owner's word (no machine quest was daily; none in Classic): 5 `daily_*` fights, the «waves» and murloc dungeons, `DAY`, `applyDailyLevels`, `dlyLeft`, `qCool`, `leftTxt`, daily branches in stones, money, turn-in, journal and the minute timer, `.daily`/`.cool` styles. Kept: `daily_wf_coast` (arms prototype test fight), save field `dly` (save keys need approval; old Deadmines saves migrate from it), repeatable `rep`. World snapshot unchanged; all `test_*.cjs` and 7 browser tests pass.

Branch `claude/cleanup-elwynn-fights` (from #126, PR open, not merged): cleanup 2.3 г for Elwynn. All 50 Elwynn quests that used an engine fight now carry the whole fight in `src/quests/zones/elwynn.json` (`new`, final values: engine record + its corrections + the old `070` level −1); 26 records removed from `030`, 24 from `200`; the `070` level pass removed. World snapshot unchanged (full deep compare), game enemies equal; all `test_*.cjs` and new player path, quest pull, Elwynn gather and dialogue, world map saves, quest mechanics pass.

Branch `claude/cleanup-westfall-fights` (from #127, PR open, not merged): cleanup 2.3 г for Westfall — 26 quests carry the whole fight in `westfall.json`, 19 records removed from `190`, 7 from `200` (helper: same procedure as Elwynn). World snapshot unchanged, the 26 fights deep-equal in the engine, game enemies equal; all `test_*.cjs` and gather, quest mechanics, quest pull, dungeon lobby, world map saves, new player path pass.

Branch `claude/cleanup-redridge-fights` (from #128, PR open, not merged): cleanup 2.3 г for Redridge — 24 quests carry the whole fight in `redridge.json`, 10 records removed from `190`, 14 from `200`. World snapshot unchanged, the 24 fights deep-equal in the engine, game enemies equal; all `test_*.cjs` green.

Branch `claude/cleanup-duskwood-fights` (from #129, PR open, not merged): cleanup 2.3 г for Duskwood — 57 quests carry the whole fight in `duskwood.json`, 57 records removed from `200`. World snapshot unchanged, fights deep-equal, game enemies equal; all `test_*.cjs` green.

Branch `claude/ambush-one-to-three` (from #130, PR #131 open, not merged): the old two-enemy cap `SOLO_MAX_ENEMIES` removed from engine, API, generator (with the `wt_crew` exception), tests and `sim_campaign.cjs`; solo fights get no `packSize`. Road ambush 1–3 (`AMBUSH_MAX` = 3 in `300`; owner: «в квестах 3 бьёшь… одеваться надо лучше»): gameplay change. Three same-level enemies often beat a hero without gear (simulation 2026-12-12), a lost ambush costs nothing; the new-player path accepts a lost ambush, quest fights must still be won. Escort waves and guards are checked against the same `AMBUSH_MAX` in the generator. `scripts/test_ambush_size.cjs`. Current enemy rules (owner 2026-12-12: only the latest decisions count): solo quest fight 1–3 random + Pull, group goal fight 5, boss fight its own list, road ambush 1–3.

## Next

Owner plays; bugs first (rule 6). Next: cleanup 2.3 г for the other zones (Wetlands, Tirisfal, Hillsbrad, Alterac), one zone per PR; 2.3 з done (dailies removed). Left from 2.1: the tutorial reward line in the journal is still patched by quest key after render (`350-head-map-journal-more.js:119`).


---

# AI handoff

Start here after [CLAUDE.md](../../CLAUDE.md) and [PLAN.md](../PLAN.md) (the single plan: «Сейчас», «Очередь», rules 1–13). Requirements: [OPEN-WORK.md](../OPEN-WORK.md). Earlier handoffs: [archive/ai-handoff-history.md](ai-handoff-history.md) (Э2а steps 2–3 in detail there).

## State (2026-12-13, STAT-01 Э2б steps 1–2 on a branch)

main = `e25a5e8` (#136, Э1). Branch `claude/great-mccarthy-k78dpy` = Э2 work, not merged, no PR (Э2 merges together with Э3, design section 14). On it: Э2а step 1 `ccdcf5b`, step 2 `1da416b`, step 3 `b269d71`/`242e0dc` (owner accepted the quality steps 2026-12-12: «звучит логично… проверить»), then Э2б step 1 `bd959d4` (anchors, mana, spirit) and step 2 (this session: Classic ranks for every spell; owner 2026-12-13 «делаем сразу как должно быть», ranks now instead of after merge).

Э2б step 1 — spells, heals, mana, spirit (design section 17):
- Data: `scripts/build_classic_data.py` reads `spell_chain` (pinned SHA256) and the tooltip snapshot `scripts/data/classic-spell-tooltips.json` (Wowhead Classic, refreshed only with `--refresh-tooltips`; a normal build is offline) → `src/generated/classic-spells.json` (ranks of the anchor chains: level, mana, cast, min/max with per-level growth). Book ranks (AQ40/Dire Maul books named in `item_template`) are dropped; ranks without their own `spell_chain` row are recovered from `prev_spell`. `core_sources.py` inlines `CLASSIC_SPELLS`.
- Module `src/core/classic-stats.js`: `spellRank(ranks, level)` (highest trainer rank, first rank below its level), `rankAmount(n, level)` (growth up to the rank top; top of a range rounds up like Wowhead).
- `script-05/060`: `CLASSIC_SPELL_ANCHORS` (class → damage/heal anchor `[skill, game multiplier, cost skill]`), `classicSpells(cls, role, level)` → `{dmg, heal, manaUnit}`; `classicHero` returns `mana`, `spellCrit`, `spiritMana`; `heroStats` returns spell power `atk` = rank average / multiplier, `heal` likewise, `mana` = Classic pool × `manaUnit` (game cost of the anchor / mana of its rank).
- `script-05/110`: `roleAtk`, `roleHeal`, solo-healer ×2.2 removed; `applyClassicHero` sets `spellCrit` (Classic from intellect), `maxMana`/`mana` (from outfit intellect for companions), `spiritMana`, `spellSpread`, `healSpread`.
- `script-05/120`: hero spell damage and heals spread like the rank; DoT/HoT ticks unspread; `startTurn` sets `manaMark` after regen.
- `script-05/225` `manaRegenOf`: full spirit mana unless mana fell during the last own turn, else `castRegen` share (Meditation 5/10/15% — talent text changed in `240`; Spirit Tap 50% and ×2).
- Hero tab (`330`): «Сила заклинаний» label for magic heroes, Classic help texts, resource line shows spirit mana and the five-second rule.
- API: `classicSpells`, `manaRegenOf`, `CLASSIC_SPELLS`, `CLASSIC_SPELL_ANCHORS`.

Э2б step 2 — Classic ranks for every spell (design section 18):
- Generator `SPELL_CHAINS`: 95 game skills with mana → Classic chain and tooltip mode (dmg, heal, over, dmg+over, heal+over, dmg+heal, tick, absorb, judge, cost); talent expressions read at no talents; foreign spells on a chain dropped by name; `manaPct` for "% of base mana" costs. Full `--refresh-tooltips` takes ~5 min.
- `script-05/060`: `CLASSIC_SPELL_PARTS` (game multipliers of each part, checked against the AI code by the test), `spellParts`, `classicSpellBook` → `h.spellBook` (per skill: rank, cost in mana units, parts d/o/h/a with `ref` = rank number per game multiplier unit); `manaCostOf(h, skill)` replaces `SKILLS[s].mana` at every cost site (100, 130 via priest/paladin cost, 150, 225, 227).
- `script-05/120`: `spellPart(src, opt, key)`; `damage()` uses part d (direct) or o (tick, `opt.skill` = `f.skill`), `heal()` part h; base scales by `atk/atkBase` (`healBase`) so tavern bonus, talents and race keep working. `130`: `hot()` scales by part o, `absorbOf()` for Power Word: Shield; dots carry `skill` (150, 100, `dot()`); Ice Barrier absorbs its rank.
- Test `scripts/test_spell_ranks.cjs` (7 groups) replaces `test_spell_anchors.cjs`.

## Checks run (Э2б steps 1–2)

- `scripts/test_spell_ranks.cjs` passes (7 groups). `test_neutral_training_runtime.cjs`: the «waits for its resource» case now also zeroes `spiritMana`; passes.
- All node tests: 67 pass, the same 15 red as after Э2а step 2 (enemy scale until Э3); no crashes (TypeError/NaN) in their logs.
- `build_classic_data.py --check` passes; `check_source_edits.py`, `test_no_version_names.cjs`, `test_shared_modules.cjs` pass; `build_combined_preview.py` builds.
- Browser (Python Playwright 1.63.0, `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers`): `test_world_map_saves.py`, `test_hero_stats_browser.py`, `test_equipment_browser.py`, `test_hero_card_browser.py` pass. New player path not run (fails before Э3).

## Open questions for the owner (design section 17)

1. Tavern bonus `rb` still multiplies a companion's spells, heals and mana — the only way rarity strengthens a caster companion's spells (the section 16 set has no «+N spell damage»). Keep, or give caster sets spell power?
2. Training ×1.2 on spells in the 1–9 set (PLAY-11/12) stays — Classic has no such thing.
3. Pets stay on game numbers until Э3.

## Next

0. Э2в: wands (section 21: one shot + spell per turn, caster sets carry Classic wands) and Classic starting outfits by race and class (section 22: `scripts/build_start_outfits.py`, wago.tools CharStartOutfit + Wowhead tooltips, checked against item_template; old ids 920001-920084 replaced on load). Hero items have no spell power yet (no such quest reward exists). Next: Э3.
0. Э2б step 3 (design section 19): caster companions wear spell power (blue Classic set × quality step; `classic-outfits.json spellPower`, `companionOutfit().power`, `spellCoef` in 060); tavern bonus `rb` off for companions with a set; training ×0.5/×1.2 removed. Step 4 (section 20): stars +1% per star after the first to the whole set; companion set capped by the main hero's items (`gearRatio` × `COMPANION_CAP`, floor 0.5); caps to tune by simulation after Э3.
1. Done: a new rank shows in «Новое умение» as «Огненный шар — ранг 2», the book card says «ранг N» (script-06/300, 340; test_level_notify_browser.py). Next: owner answers on the questions above, then Э2в, Э3.
2. Glancing blows: find the exact 1.12 emulator rule before adding.
3. Э2в (starter outfits, wands), Э3 (enemies) — then one PR chain, merge together.

## Notes

- Wowhead pages (`www.wowhead.com/classic/spell=…`) return an empty 202 to scripts; tooltips at `nether.wowhead.com/classic/tooltip/spell/<id>` work. Tooltip comments `<!--pplID:from:to:base:perLevel×100(:1)-->` carry the per-level growth.
- MaNGOS Zero `npc_trainer` lists teaching spells, not learned ones (no DBC here): trainer ranks are told apart by excluding book ranks.
- MaNGOS Zero has Russian creature names only in `Translations/Translations/Russian/Russian_Creature.sql`.
- `git clone --filter=blob:none` of the MaNGOS repos hangs on blob fetches; use raw URLs for single files.
- Х12 (apt 403 on browser install in CI) still happens: re-run the failed job once.

---

## Handoff replaced 2026-12-13 (channels and cast bar)

# AI handoff

Start here after [CLAUDE.md](../../CLAUDE.md) and [PLAN.md](../PLAN.md) (the single plan: «Сейчас», «Очередь», rules 1–14). Requirements: [OPEN-WORK.md](../OPEN-WORK.md). Design: [stat-01-design-2026-12-12.md](../stat-01-design-2026-12-12.md), section 23 (turn budget, review table). Evidence: [evidence/stat-01-turn-budget-2026-12-13.md](../evidence/stat-01-turn-budget-2026-12-13.md). Earlier handoffs: [archive/ai-handoff-history.md](ai-handoff-history.md).

## State (2026-12-13, 6 s turn budget: review done, cards А–Б–В fixed, Г waits for the owner)

- main = `e25a5e8` (#136, Э1). PR #137 (draft) = Э2; PR #138 (draft) = Э3 on `claude/stat-01-enemies-1797177483`; they merge together on the owner's word.
- **Branch `claude/stat-01-turn-budget-1797188396`**, draft PR #139 into the Э3 branch. Review of the turn budget found 5 bugs, 4 owner cards (PLAN journal 2026-12-13). Fixed, one commit each with a test in `scripts/test_turn_budget.cjs` (11 groups): interface cooldowns from the fight (`skillCooldown`, `skillCdTxt`); waiting within the turn for a cooldown (`cdWait`, `waitFor`); paladin blessings without turn time at the start; bear tank stays in form with a healer, Mauls when Swipe is short; Х16 rage and energy cooldowns (`src/generated/classic-cooldowns.json`, `RESOURCE_SPELLS` in `build_classic_data.py`).
- Not fixed: PLAN Х18 (channel effect at the cast, healer wand tail and threat, `pushMul` left on the hero, solo bear after Healing Touch), Х17 (effect durations in game turns).

## Checks run (last commit)

- Node `scripts/test_*.cjs`: 83 of 83. `build_classic_data.py --check`, `build_game.py`, `check_source_edits.py`, `test_no_version_names.cjs` ok. Fingerprint wins 100/4/100, average actions 25.1. Class-rule probe: 112 violations, all known.
- Browser (after `python3 scripts/build_combined_preview.py`, one to three at a time; Python Playwright 1.63.0 had to be installed with pip): battle_summary, skill_bar, battle_numbers, hero_card, skill_bar_unusable, fight_charges, hero_skill_groups pass. The rest not rerun this session.

## Next

1. Card Г (owner: a channel shows its time «как каст в обратную сторону»): there is no cast bar in the battle view today — ask the owner where and how it looks before building; with it decide Х18 (а), channel damage over ticks.
2. Owner looks at the game (built file or merge — ask by card).
3. Х18 (б)–(г), Х17, Х14.

## Handoff of 2026-12-16 (replaced 2026-12-17)

## State (2026-12-16)

- main = `e657339` (#146 merged and deployed 2026-12-16: pets on Classic 1.12). Э4б (warrior) is done until items.
- Branch `claude/upbeat-dirac-t8xb21`, PR #147 (merge only on the owner's «да»): voidwalker Consume Shadows also in combat below half health (owner's option 2; Classic rank, 10 s across two turns); Torment on an enemy not held by a tank, Suffering (24+, Classic ranks) on all such enemies; an enemy a tank holds is left alone (owner 2026-12-17). Voidwalker acceptance 13: 58 → 66%, 16–20 still below 70%. Evidence items 5 and 8. Hunter Growl gets the same tank rule in the hunter PR (PLAN Х23).
- Branch `claude/e7-offline-data-1797392268` = Э7 step К2, **merged 2026-12-16** on the owner's «вливай в лайв» (check main and the Pages deploy at the start): three data commits (offline snapshots in `scripts/data/`: class trainers and pet skill lines, 1137 spell effects and durations, Wowhead tooltips of pet and class spells) and the K2 commit.
- K2 done in code: pets on Classic 1.12 — `pet_levelstats` of MaNGOS Zero (imp 416, voidwalker 1860, succubus 1863, felhunter 417, hunter pet entry 1) in `src/generated/classic-pets.json` (`scripts/build_classic_data.py`, `build_pets`); formulas Pet.cpp/StatSystem.cpp in `src/core/classic-stats.js` (`pet`, `petSpellRank`, mana/focus per turn); engine `script-05/090` (pet turn of 6 s, spells on Classic ranks), `120` (`opt.flat`, Furious Howl, pet crit ×2, Fire Shield per strike); the ×0.33 imp multiplier gone. Evidence and before/after table: [evidence/stat-01-pets-2026-12-16.md](../evidence/stat-01-pets-2026-12-16.md). Test: `scripts/test_classic_pets.cjs`; all 85 node tests green; flag-off fingerprint regenerated (wins 205 → 202); `stun:Лик смерти` added to known class-rule violations (STAT01-K2, explained in the evidence).
- Acceptance after K2 is below 70%: hunter at 13 and 16, warlock with the imp at 13 and 16–20 (old invented pet bodies were 3–7× larger).

## Next

1. Owner answers 2026-12-16 done in the same PR: hunter pet always happy ×1.25, Tainted Blood instead of the felhunter bite, demons from their class quest level; the pet panel lists every pet like skills with its WoW summon icon, locked ones grey «с N ур.» (screens in `docs/evidence/stat-01-pets-screens/`). Felhunter Tainted Blood icon is a placeholder (verified:false) — the owner picks it. Open (evidence section «Решения владельца»): acceptance 70% (owner asked what it gives), demon spell power (MaNGOS has it, original 1.12 likely not), hunter pet from 10.
2. Э7 by class, one PR each, in the order hunter, warlock, mage, druid, rogue — trainer kit and ranks to 60, talents, AI, durations in seconds (Х17), as for the warrior; data are offline in `scripts/data/` (tooltips: reduce `[ S03 …]` notes with `classic_text`). PLAN Х23 (pet revive, demon spell power, pet talents) goes into the hunter and warlock PRs.

Owner asked «на подумать»: hunter pet training (Beast Training) and feeding (Feed Pet) as in Classic — recorded in PLAN «Записано на будущее», not now.

## Open from earlier sessions

- Protection with a shield 0–47% vs two enemies at 10–20 — owner question (loot LOOT-04/05, a solo rule for the Protection AI, or wait).
- Acceptance «worst spec ≥70%» for the warrior — repeat after LOOT-04/05, LOOT-02 and Э9 (owner 2026-12-14).
- Vendor shields (`vendorGear`) carry no block and no shield flag — LOOT-04 replaces them.

## Handoff of 2026-12-17, morning (replaced 2026-12-17 evening)

Contents of the start documents with line ranges: `python3 scripts/doc_toc.py`. Start here after [CLAUDE.md](../../CLAUDE.md) and [PLAN.md](../PLAN.md) (the single plan: «Сейчас» item 1, Э7). Earlier handoffs: [archive/ai-handoff-history.md](ai-handoff-history.md).

### State (2026-12-17)

- main = `9dadbba`: #146 (pets on Classic 1.12) and #147 (voidwalker Consume Shadows in combat, Torment and Suffering without pulling an enemy off the tank) both merged and deployed; pages.yml runs on `9dadbba` green.
- Branch `claude/wizardly-newton-jqqcw4` = **Э7 hunter**, waiting for the owner's phone-screenshot approval and a direct «да»; no PR yet unless the owner asked for one (check). Trainer list Classic 1.12 (`HUNTER_TRAINER` in `010`, 20 abilities, ranks to 60 from `src/generated/classic-spells.json`), three talent trees 1.12 (`240`, snapshot `scripts/data/classic-hunter-talents.json`, window `src/talents/hunter.json`), AI and mechanics in `script-05/228-hunter-classic.js`, durations in seconds, ranged weapon required for shots. Pet: Growl (Classic threat ranks) only on an enemy that does not hit the tank — shared helpers with Torment in `090`; a dead hunter pet stays dead until Revive Pet; BM talents act on the pet (1.12 has no pet talents). The invented free pet taunt on hunter retreat (`160`) is gone.
- Part 2 (on top of commit `562af61`, same branch; owner answers 2026-12-17): four families — turtle, cat, wolf, owl (`PETS` in `090`, `scripts/data/classic-pet-families.json` with warcraft.wiki.gg sources; family health/armor/damage modifiers 1.12 per Wowpedia, applied in `CLASSIC.pet()`); no hunter pet before level 10 (turtle from 15 — Classic creature level); Claw, Prowl, Shell Shield, Screech by Classic ranks; Frost Trap (28) added. Pre-fight choice of pet and trap moved out of the Hero tab into «Отряд» (`180-battle-start.js`: `petPanel`, `trapPanel`, skill popup `openPrepSkill`); a companion hunter chooses in its card (long press in «Каталог», `azInspectFill` in `120`). New save field `traps` (object per hero key) — owner informed.
- Evidence and acceptance before/after: [evidence/stat-01-hunter-2026-12-17.md](../evidence/stat-01-hunter-2026-12-17.md). After part 1 hunter worst spec ≥ 70% at 1–20 (13: 63 → 74%, 16: 67 → 75%); after part 2 (no pet before 10) 50% at 5, 57% at 8, 33% at 9 — owner 2026-12-17: not adapted, «так игралось в Classic»; every other class unchanged line for line. All 86 node tests and the browser tests listed in the evidence green; flag-off fingerprint wins 202 → 202.

### Next

1. Owner: screenshots → «да» → merge (only then). Diff of both parts is over ~1500 lines: propose two PRs (part 1 = `562af61`, part 2 on top). If something is off, fix on the same branch.
2. Done on owner's answer (part 3, evidence): Distracting Shot with AI (Growl rule), Aspect of the Wild vs nature bosses, Scorpid Sting in the kit for future PvP, Aspect of the Cheetah on the map (×1.3 walking); Aspect of the Pack not needed. Still open: happiness ×1.25 applies to white damage only while the family damage modifier applies to all pet damage (check against Classic).
3. Owner 2026-12-17: all classes as in Classic this week, items and consumables (Э8, Э9) after. Э7 warlock next (one PR): trainer and ranks to 60, talents, AI, seconds; open owner questions below apply.

### Open owner questions

- Acceptance 70%: warlock below 70% at 13 and 16–20 with the imp and with the voidwalker; hunter now passes.
- Demon spell power +15% of the warlock's (MaNGOS has it, original 1.12 likely not).
- Felhunter Tainted Blood icon: placeholder, the owner picks.
- Protection with a shield 0–47% vs two enemies at 10–20; warrior acceptance repeat after LOOT-04/05, LOOT-02 and Э9.

Future (PLAN «Записано на будущее», not now): one place and style for all pre-fight choices (like the «Питомец» block); hunter pet training and Feed Pet after Э7 hunter and food loot; warlock demon quests (10/20/30).

---

## Handoff replaced 2026-12-20 (PR 2 Westfall)

### AI handoff (2026-12-19/20)

Contents of the start documents with line ranges: `python3 scripts/doc_toc.py`. Start here after [CLAUDE.md](../../CLAUDE.md) and [PLAN.md](../PLAN.md) (the single plan: «Сейчас» item 1). Earlier handoffs: [archive/ai-handoff-history.md](ai-handoff-history.md).

## State (2026-12-19)

- main = `a265c99` (#165 enemy skills PR 1 — base + Elwynn, merged and published 2026-12-20).
- Branch `claude/confident-bell-j49xxh`: enemy skills from Classic data, **PR 1 — engine base + Elwynn** (#165) merged; next is PR 2 (Westfall) from fresh main. Review and owner decisions В1–В14: [enemy-skills-2026-12-19.md](../enemy-skills-2026-12-19.md) (section 8а). Evidence: [evidence/enemy-skills-elwynn-2026-12-19.md](../evidence/enemy-skills-elwynn-2026-12-19.md).
- Data: `scripts/build_creature_spells.py` (MaNGOS Zero database `325948a`, files pinned by SHA256; client 1.15.9 tables snapshot `scripts/data/classic-creature-spell-misc.json`) → `src/generated/classic-creature-spells.json`, embedded as `__AZEROT_DATA_CLASSIC_CREATURE_SPELLS__`. `ZONES = ['elwynn']` — PR 2 adds `westfall`.
- Engine: `src/scripts/script-05/165-enemy-skills.js`. A creature listed in the data (`classicFoe`) gets `ai: 'classic'`, hero speed (6 s turn), no invented `skills`; `foeTurnBegin`/`foeTurn` (step 0.1 s, list every 1.2 s, events every 0.5 s, `CreatureAI::DoSpellsListCasts` failure rules), swings one by one (`foeSwing`, damage from `e.atk` × attackTime / 6 with `swingSpread`), next-swing skills, casts with `end` (path covered only by a synthetic node test: Elwynn has no cast-time spells), power cost and regen, hero stuns by Classic seconds with DR (`heroClockStart` partial stun), flee with copy-help (`foeFlee`/`foeReturn`, held by hero slows/roots/stuns).
- Enemies not in the data (Westfall except the shared murloc, dungeons) keep the old invented skills until their PR.

## Next

1. PR 2 — Westfall (rules and data checked against VMaNGOS, crit ×2 for enemies): Pillager casts (Fireball, Frost Armor with melee slow), mob mana (server values, e.g. Pillager 779), cast bar over the enemy (`castFill`, `script-06/130`), interrupt = school lock icon with seconds (В6), disarm 6 s (В4), browser test of the enemy cast bar at x1 and x4.
2. Druid, rogue (Э7); Э8, Э9 after.

## Owner decisions on PR 1 (2026-12-20)

«Всё как в Classic»; reference for enemy rules is **VMaNGOS** (owner «да»: same creature_spells as MaNGOS Zero; its `Spell::CheckPower` lets creatures cast energy/rage spells without that power, so Morgan gouges every 11–13 s — fixed in #165; only creatures with mana pay mana). CMaNGOS classic-db is a cross-check only. Goldtooth flees without help, the help copy counts as a quest kill, Holy paladin 8/14 accepted. Enemy crit ×2 instead of ×1.5 — do in PR 2. PR #165 is watched (CI, comments); merge only after the owner's «да».

## Open owner questions

1. Still open: PLAN Х24, Х25.

