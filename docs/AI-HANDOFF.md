# AI handoff

Contents of the start documents with line ranges: `python3 scripts/doc_toc.py`. Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас» item 1). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-25)

- **The Stockade is live** (#219, #220, #221): 8 rooms and Bruegal (20%), six quests, the entrance in Elwynn from level 15, room pictures of the client at 45% brightness, 10 stones a boss here and in the Deadmines. [Plan and decisions](evidence/dungeons-2026-12-24/stockade-plan.md).
- **A turn is 2 seconds instead of 6** (owner 2026-12-25: «да, доводи ход 2 с до PR»): branch `claude/short-turns`, its PR waits for the owner's word. `CLASSIC.TURN_SECONDS` 2, `ROUND_SECONDS` 6 (`B.TURN_SEC`, `B.ROUND_SEC`). [Numbers and reasons](evidence/short-turns-2026-12-25/README.md). What a new session must know:
  - A cast longer than the turn runs over the turns of the others: `castHold`, `castRun`, `castReady`, `castElse`, `castCut` (`script-05/130`); events `cast` (start), then `skill` with `held` at the end. Every new class branch that casts goes through `use`.
  - Channel ticks come in the hero's own turns, before the `act` event; the display puts each at its second (`script-06/170` turnPlay).
  - In turns: hero and pet cooldowns, enemy `atk`, pet damage. In rounds of 6 s: hero `atk` and `healPow`, enemy cooldowns, effects with `turns`, the enrage of a battle, the Polygon history. Texts show seconds only.
  - A warrior keeps rage for a strong ready ability (`big`, `bigRage`, `script-05/220`): rage comes in small portions now.
- x1 is no longer real time: the display goes as many times faster as there are fighters taking turns (`battlePace`, `script-06/230`); a browser test that measures seconds must divide by it.
- What a new session must know:
  - Shared parts are the chapter «ОБЩИЕ ДЕТАЛИ ИНТЕРФЕЙСА» of `src/styles.css`; `scripts/test_ui_parts.cjs` stops a window that brings its own look. Where each part lives: [source-map.md](source-map.md).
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

## Next

1. Bugs from the owner's play — first.
2. **The PR of the 2 s turn**: merge only on the owner's word with green checks. After the new Deadmines are merged, measure the dungeons again (`sim_zone_balance.cjs`).
3. **The Deadmines again**: room pictures from the client model at 45%, the run's composition (questions 1–3 in [dungeons](evidence/dungeons-2026-12-24.md)).
4. Melee damage of the other enemies from VMaNGOS (PLAN Х31), a separate decision of the owner.
5. Item effects «Если на персонаже» (Э8, Ф4): [stat-01-design](stat-01-design-2026-12-12.md), rows 15–16. The leftovers of the interface: PLAN Х44.

## Open owner questions

- With a 2 s turn the rogue and the cat stay behind the enemy while they strike from there, instead of returning every turn: keep?
- The «rest» of Classic (double kill experience after an inn): make it?
1. Melon Juice (1205, level 15) and the tiers from 25: Russian text and icons from Wowhead are needed to sell them.
2. Teleport: Stormwind needs a Rune of Teleportation (17031) in Classic — skip or charge?
3. Redridge and Westfall harder after the Classic skills (ESK2 a, д) — accept as Classic or look in balance (item 6).
4. Since the fallen come back with 50%, the second rest (mage's water, food) adds almost nothing in the runs (evidence, last section): keep as is?
5. Still open: PLAN Х24, Х25.
