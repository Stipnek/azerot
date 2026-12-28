# AI handoff

Contents of the start documents with line ranges: `python3 scripts/doc_toc.py`. Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас» item 1). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-27)

- **Night of 2026-12-26: the fixes after the playthrough.** #235 to #248 are merged. Rare enemies, death (the spirit's run) and gryphons go in as one PR, #253, approved by the owner on the morning of 2026-12-26; #249–#251 are closed in its favour. Missing client files (death music, flight prices, icons, Russian spell names): [client-files-wanted.md](client-files-wanted.md), for a chat with access. What each does: [PLAN.md](PLAN.md), «Сейчас»; tasks and rules: [next-work.md](evidence/playthrough-2026-12-25/next-work.md).
  - The owner's measure for every choice: content and numbers as in Classic, convenience as in the best phone game of 2026.
  - That night the owner allowed merging own green PRs, new look included («Я тебе доверяю, все вливай»). It is not a standing permission: ask again.
  - «Better than worn» is one rule: `gearVerdict`, `gearBetterKeys`, `gearWearKey` (`script-06/020`), a forecast by the battle's own calculation. A vm test of `script-06/020` needs `scripts/lib_hero_preview.cjs`, or it fails by chance when a weapon comes up.
  - A quest for fewer than five: `battleParty()` → `questParty()` (`script-06/070`); `S.party` and the save stay whole. The choice for one quest is `questPicks`, kept until reload.
  - What worn items give is added up in one place, `src/core/item-bonuses.js`. After new items: `build_item_bonuses.py --db SOCKET`, then `build_quest_data.py`.
  - Rested experience: `src/core/rest.js` (`B.rest`), `script-06/188`, `hero.rest = { at, xp }`, the field `rest` of a place in the zone file.
  - Elite damage (1.5) is fixed (#244): mark an enemy `"body": "vmangos"` in `scripts/data/classic-creatures.json`, then `build_classic_data.py --db SOCKET --bodies`. The VMaNGOS dump and the core sources are assets of the DRAFT release `classic-data` of this repository (`gh api repos/{owner}/{repo}/releases`, then `releases/assets/{id}` with `Accept: application/octet-stream`); in the cloud `apt-get install mariadb-server p7zip-full`, run `mariadbd --skip-networking`, load the dump and the 1160 `*_world.sql`. The [report](evidence/elite-damage-2026-12-26/README.md) describes the state BEFORE the fix; the numbers after it are in PLAN.md.
  - Waiting for the owner: the Deadmines (0 of 30 at level 19); items that do nothing (recipes, materials, lockboxes, 6 «Использование»: the table in next-work.md); the look of the rare enemies, the death and the gryphons before their merge.
- **The auction** (#263): rules `src/core/auction.js` (`B.auction`), window `script-06/365`, `hero.auction`; worn pieces are bound, `hero.bound` (`script-06/020`): a preview that calls `equipGear` on the real hero must restore it. The browser test runs on `combined.html`, whose save key is `azeroth-arms-hero-v1`. [Numbers](evidence/auction-2026-12-26/README.md).
- **The mail** (#269): rules `src/core/mail.js` (`MAIL`, not `B.mail`: `script-06/060`), window `script-06/366`, letters in `hero.mail` of the receiver; what may be given away is one rule for auction and mail, `tradeBag`/`tradeFree`/`tradePart` (`020`); the way to the nearest town service is `script-06/362`. Summoning stones are `tav.st`, `res` is the old «Ресурсы».
- **#290 is merged and live** (walking is stopped, not skipped; towns by the Classic database).
- **The cloud save** (owner 2026-12-27, «через Gist секретный только»; #291 and #292 merged and live; it is also in «Настройки» of the first screen, opened by the gear `#settings-open` on the creation and choice of a hero too (`src/entry/screen.js`)): `script-06/387-cloud-save.js`, the file is that of the export (`AZ_BK.pack`). The key lives in `localStorage['azeroth-cloud-save']`, never in a save. One rule: another version in the cloud replaces the local save silently only if nothing changed here since the last check, else the window asks. `test_cloud_save_browser.py` uses a fake GitHub; with the real one the owner moved a save between devices.
- **Bugs from play, 2026-12-27** (#287 and #289, merged and live; the list is in the PLAN journal):
  - On a dense large screen (4K at 150–200%) the interface is `--pc: .625` / `.75` (`styles-29.css`), on other computers 1; the battle unit `--u` is half of what it was. Text is not selectable outside fields (`styles.css`): the caret in headings was the browser's caret browsing (F7).
  - Off a place the hero walks to the nearest road: `nearRoad`, `offRoadLine` (`script-06/280`), used by `rareGo` (`307`) both ways.
  - The training stands where heroes begin: Northshire (`START_AT`) or `map.training` (Coldridge Valley); Thelsamar and Goldshire have none.
  - The druid shows three trees only in the overview of the class (`skillinfoSpecs`, `250`); the engine and saves still keep `bear` and `cat` apart, see the open questions.
  - Shop and auction: everything is in sight at once («Могу носить» starts off), what the hero cannot use is red; the auction holds 70-80 lots, 65% of any level up to 45 (`FAR`, `src/core/auction.js`). The tooltip compares with an empty slot too.
  - After a fight in the world a healer heals nobody any more (`partyAid(…, rooms)`, `script-05/180`); between the rooms of a dungeon as before.
  - Effect badges stand over every enemy, all of them, in rows upward (`paintTokens`, `130`); over allies only the own hero.
  - Battle bar: at least four rotation places (`BAR_SHOW`), a line, two situational cells. Skill book: a skill that works by itself is one card (`test_book_unique_browser.py`).
  - Map names: the Ponomar font, no plate (`--ui-map`, `--ui-map-ink` in `styles.css`); a place with `rest: inn` has a mug at its name, a tap walks the hero there and opens «Город» (`innGo`, `script-06/362`). Alterac and Arathi have no innkeeper of the Alliance in Classic, so no mug. No name over another in any zone: `test_map_names_browser.py`.
  - Supplies go into their slots from the bag card too: `slotActs` (`script-06/184`) gives the buttons, `SLOT_IN`/`SLOT_OUT` are the words of both windows.
  - Water begun before a battle goes on in it: `carry[i].drink` (`vitalsFight`, `script-06/186`) → the effect `drink` → `drinkMana` (`script-05/225`); what is left goes on afterwards. A battle never starts a new one.
  - Druid: one «Сила зверя» on screen (`FERAL_FORMS`, `script-06/040`), forms `bear`/`cat` inside; one talent build (`feralTalents`, 050).
  - «Город»: every service stands at a place (`TOWN_SERVICES`, `script-06/362`), the hero walks to the nearest; merchants — `sellers` in the zone file, signs on the map — `townSign`.
  - What an item does is said by one function, `itemEffectLines` (`script-06/020`): food, water and consumables from the numbers of the battle, mana times `manaUnit`. The icon of a taken quest: `questWork` (`script-06/300`).
  - Rare enemy window: type, nearest place, health, respawn, what its Classic skills do (`rareFact`, `script-06/307`).
- **Walking is not skipped** (branch `claude/walk-stop-zone-rule`, owner 2026-12-27): `S.walk.stop` instead of a skip. `walkTo` (`script-06/280`) leaves the hero on the road (`pos.road`, `at: null`); `walkContinent` (`200`) turns him back, or lands a gryphon at the next point (`leg.early`, `B.flights.nextStop`). Tests walk faster with `?testwalk=N`. Services of the towns are checked against the database: `scripts/test_zone_services.cjs`.
- **Health and mana outside battle** (owner 2026-12-25) is merged as #233. [Rules and numbers](evidence/recovery-2026-12-25/README.md). What a new session must know:
  - The rules are `src/core/recovery.js` (`B.recovery`), the game side is `script-06/186`: `hero.vitals` (shares of the maximum, nobody in `who` = full), `hero.meals` (food, water), `starterMeals`. Time is counted lazily up to `Date.now()`; it stands during a fight and between the rooms of a dungeon.
  - The screen reads maximums from a preview battle (`partyHeroes`, `encounter: 'test', preview: true`) once a second while somebody is hurt: a test that hooks `createBattle` must skip `preview`.
  - A test that plays several fights in a row meets the next one wounded: move `Date.now` ahead as `test_new_player_path_browser.py` does. A synthetic save needs `starterMeals: 1`, or it gets the starter food.

- **The Stockade is live** (#219, #220, #221, #246): 10 rooms, one with four ordinary enemies before every boss, and Bruegal (20%), six quests, the entrance in Elwynn from level 15, room pictures of the client at 45% brightness, 10 stones a boss here and in the Deadmines. [Plan and decisions](evidence/dungeons-2026-12-24/stockade-plan.md).
- **The battle is live** (owner 2026-12-25): everybody acts at once, x1 is one second for a second. Merged as #225; #223 (the 2 s turn) is closed, it was inside. [Numbers and reasons](evidence/live-battle-2026-12-25/README.md). What a new session must know:
  - `CLASSIC.TURN_SECONDS` 0.5 (`B.TURN_SEC`), `ROUND_SECONDS` 6 (`B.ROUND_SEC`), 12 turns a round. The engine still goes by turns of half a second; every event carries its battle second `at`, a cast and a channel also `end`.
  - The display (`playBattle`, `script-06/170`) steps the engine a little ahead and shows the parts of all fighters on one clock `now`; the pause stops the clock; the dead are cut off (`down`). There is no turn queue, `battlePace`, `playTurn` or dimmed skill bar any more: the bar is always the main hero's.
  - A cast runs over the turns of the others: `castHold`, `castRun`, `castReady`, `castElse`, `castCut` (`script-05/130`). Every new class branch that casts goes through `use`.
  - The run to a ranged hero is in yards (`APPROACH`, `setOff`, `runRate`, `script-05/160`): `e.approach` is the seconds of running left; slows stretch it, roots and stuns stop it, Blink gives 20 yards (`e.gap`), range talents add `h.reach`.
  - A ranged hero's retreat (`runFrom`, `distanceTurn`, `runTurn`, `script-05/160`): he runs 7 yards a second and does nothing meanwhile (`u.running`); from rooted, stunned or sleeping enemies the whole 25 yards, from slowed ones only the hunter (12 yards); a feared enemy runs away by itself. `pinned` is «cannot move», `heldByHeroes` also counts slows.
  - In turns: hero and pet cooldowns, enemy `atk`. In rounds of 6 s: hero `atk` and `healPow`, enemy cooldowns, effects with `turns`, the enrage. Texts and tests count seconds, never turns (`N * 2 / B.TURN_SEC`).
  - `?testspeed=256` is now really 256 times: a test that looks at the screen takes 8-32.
- **The battle screen is calmer** (owner 2026-12-25; [decisions, bugs, frame rates](evidence/calm-battle-2026-12-25/README.md)). What a new session must know:
  - No action banner. The main hero's cast bar is `#cast` above the skill bar, with the portrait of the target; companions have no cast bars. The red ring is his target, arrows come only from enemies on him, effect icons are over him and his target.
  - Numbers and flashes are only his, his pet's and those on him (`isMine`, `script-06/130`); the effects of the others are drawn soft (`fxDo(fn, own)`, `fx.soft` in `src/core/spell-fx.js`). A browser test must wait for the main hero's numbers.
  - The engine runs ahead of the screen: what the screen shows comes from the snapshot of its second (`seenShot`, `seen`), never from the live state.
  - Tokens are painted once a frame (`paintTokens`). The live log keeps the last 100 lines, the whole log is in the results window.
  - A browser test that looks inside a fight takes `?testspeed=4`-`8` (the x4/x8 button multiplies it): at 16-32 a slow CI machine sees the fight already over. To check, throttle the page with CDP `Emulation.setCPUThrottlingRate` 4.
  - No frame rate lock: the owner wants smoothness. A desktop at x8 still had 22% of frames over 34 ms without a video card.
- What a new session must know:
  - Shared parts are the chapter «ОБЩИЕ ДЕТАЛИ ИНТЕРФЕЙСА» of `src/styles.css`; `scripts/test_ui_parts.cjs` stops a window that brings its own look. Where each part lives: [source-map.md](source-map.md).
  - The dark stone of all windows (`--ui-wall`, `scripts/build_window_stone.py`) is approved by the owner in this tone: do not change it.
  - The game shows 3x copies of the 1.12 textures: `src/assets/ui/sharp`, `src/assets/talents/sharp`, `src/assets/icons/sharp` (portraits only), made by `scripts/sharpen_ui_textures.py` with the tool of the maps. A new texture, enemy or class icon needs its copy: the build stops without it. Slices of `border-image` are 3x the 1.12 numbers.
  - Creation: race, class, then «Внешность и имя» (gender and five looks); the Horde is shown and answers «в разработке». Test: `scripts/test_hero_creation_browser.py`.
  - Checked by eye in Chromium only, 320 to 1366 wide, upright and on the side. Safari was not available.
- Owner's decisions not to propose again: no city reputation; no warning before a fight with little health; no hero, party or pet frames in battle; the look of the battle field stays; no emoji; the small boss frame on phones; «Характеристики» window as it is.
- **Owner's rule: every check of experience and levelling takes at least three runs of each dungeon and its quests** (`sim_zone_balance.cjs`, `--runs 3` by default). Experience is 100% of Classic (`XP_GAIN` 1).
- A synthetic save of level 10+ in the hero build needs `hardcoreTold: true`, or the hint covers the page.
- Run all Node tests with `node scripts/run_node_tests.cjs`; a browser test of `index.html` serves it through `scripts/browser_test_page.py`. Python browser tests in the cloud: a venv with `playwright==<the Node version>`; `test_entry_preview.py` needs `build_entry_preview.py` first. Tests that measure real time fail when the machine is busy: run them alone before calling them broken.
- `lib_engine_load.cjs` resolves sources from the current folder: to measure another worktree, run node **from inside it**. Measure balance with `outfit: 0`, otherwise the heroes are undressed.
- A new zone or dungeon without sound fails `scripts/test_battle_sound_tables.cjs`; the order is PLAN rule 12. A new interface icon goes to `UI_ICON` (`script-06/100`), a new effect name to the list in `script-06/230`, a new ability needs a recipe in `SKILL_FX`.

## Next

**The Badlands are started** (branch `claude/badlands-zone`): only the facts of the database are gathered, [badlands-2026-12-28](evidence/badlands-2026-12-28/README.md); no game file is changed. The zone needs wago.tools, wow.zamimg.com, Wowhead and warcraft.wiki.gg: open the session in the environment «azerot», in «Default» they are closed.

**Now (owner 2026-12-27): finish all zones of the Eastern Kingdoms**, after bugs and gaps of the core game; the order is the first table of PLAN «Сейчас», next: the Badlands (Бесплодные земли, PLAN rule 12), the Scarlet Monastery, the Swamp of Sorrows, Gnomeregan; between them durability, the mount, the companions' relic. The bugs from play of 2026-12-27 are merged (#287); #289 (one feral spec, Classic taverns and merchants, icons without background) goes right after it, approved by the owner. Food breaks off when a battle starts, water goes on (owner 2026-12-27).

1. Bugs from the owner's play — first.
   - **After the playthrough**, by [next-work.md](evidence/playthrough-2026-12-25/next-work.md): the state of the branches is in PLAN «Сейчас» («День 2026-12-26»); everything up to #281 is merged and live, the auction (#263) and the mail between heroes (#269) included; the mark «better than worn» (Х47) is merged (#271); so are the outline buttons of the map (#275) and the choice of the city for the mage (#276); the smooth interface of the other chat (#272–#274, #279–#281) and the whole cleanup (#277 old game mode, #278 old build, prototype, dead code) are merged; next: the table of stages 1–10 at the start of PLAN «Сейчас» (stage 1, the summons, is merged and live, #283; stage 2, the reward for a whole dungeon run, is live too, #285; PvP, the arena and the daily tasks are put off as a later expansion); professions are put off by the owner. One session leads the work and alone edits PLAN and this file.
   - Smoothness of the battle (owner 2026-12-25: «чтобы не дергалось и плавно было»): #231 is live; next, measure the places of the tokens less often (`getBoundingClientRect` took about 1 s of 6 on a desktop at x8), a separate PR with the frame rates before and after.
2. After the new Deadmines (live, #224 and #230), measure the dungeons again (`sim_zone_balance.cjs`).
3. **The Deadmines again** is live: PR 1 (four rooms of five elites and six bosses with their Classic neighbours, VMaNGOS data, faces, room pictures) is live (#224); PR 2 is quests 167, 168, 2040 given in Moonbrook, the bandanas of 214 inside, and three interface fixes (equal buttons of the results, empty slots of the bag, why food does not go into a slot): merged as #230. The run is harder than the first targets; the owner keeps it («для первого инста это норм») ([decisions and numbers](evidence/deadmines-2026-12-25/README.md)).
4. Melee damage of the other enemies from VMaNGOS (PLAN Х31), a separate decision of the owner.
5. Item effects «Если на персонаже» (Э8, Ф4): [stat-01-design](stat-01-design-2026-12-12.md), rows 15–16. The leftovers of the interface: PLAN Х44.

## Open owner questions

- The rogue and the cat stay behind the enemy while they strike from there: keep?
- The druid in the game itself (choice at level 10, «Умения», «Отряд»): join bear and cat into one «Сила зверя» with a switch of the form? It touches saves, roles and talent points: a separate PR.
2. Teleport: Stormwind needs a Rune of Teleportation (17031) in Classic — skip or charge?
3. Redridge and Westfall harder after the Classic skills (ESK2 a, д) — accept as Classic or look in balance (item 6).
4. Since the fallen come back with 50%, the second rest (mage's water, food) adds almost nothing in the runs (evidence, last section): keep as is?
5. Still open: PLAN Х24, Х25.
