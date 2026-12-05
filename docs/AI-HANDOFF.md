# AI handoff

Start here after [CLAUDE.md](../CLAUDE.md). Current plan: [slice-1-work-map.md](slice-1-work-map.md); requirements: [OPEN-WORK.md](OPEN-WORK.md); prompt for a new session: [next-session-prompt.md](next-session-prompt.md). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## Current state (2026-12-05, live `fef9fe7`)

Main = live = `fef9fe7` (PR #79). Every PR up to #79 is merged except the obsolete draft #11; no open feature branches are pending.

Released 2026-12-05 (owner «в лайв» each time):
- **PR #77** (`4a79771`): Classic interface textures from `Gethe/wow-ui-textures` (`classic` branch): elite boss frame, UI-StatusBar texture on every bar, name background, skull when the boss is 10+ levels above the hero (`src/assets/ui/`, generator `scripts/build_elite_frame.py` → `src/generated/elite-frame.json`). WoW icons for kobolds, murlocs, VanCleef and the Defias (`ENEMY_WOW_ICON` in `src/scripts/script-06/100-icons-registry.js`). The boss portrait no longer sticks from the previous battle. «Умения» scrolls and its tiles are even. Presentation only.
- **PR #78** (`8ff5cb3`): the «Пулл» button is lit whenever fewer than 5 enemies are on the field (`questPullKey` in `030-quest-progress.js` falls back to the first goal), has the label «Пулл» and is larger than the other cells. Gameplay accepted by the owner: a quest fight can be continued with pulls indefinitely (farming, as in WoW).
- **PR #79** (`fef9fe7`): the hero badge in the battle bar is the size of a skill cell and has no second ring; on phones the cells are square at a fixed 9.2cqw (the bar height does not change between party turns). Test `test_skill_bar_browser.py`.

After that (owner «да», 2026-12-05): **PR #81** — five browser tests in CI, two flaky tests fixed; then **assets out of the HTML** (work map «Шаг 4в»): `combined.html` ~2 MB, pictures, sounds and fonts in `assets/` (`scripts/externalize_assets.py`, `remote_assets.py`), no runtime requests to other sites. Owner plays that build before step 5.

Quest kills already count the moment an enemy dies (`questSyncKills`, battle log line «Задание: … n / N», saved). There is no on-screen quest counter or «Задание выполнено» notice: planned for step 6.

Next by plan: step 5 (mobs of Elwynn and Westfall), then step 6 (Westfall quests). The ready prompt is in [next-session-prompt.md](next-session-prompt.md).

## Working facts

- Release: a push to `main` touching `src/**`, `scripts/**`, `index.html` or `pages.yml` publishes `preview/combined.html` (Publish Azerot, ~15 min). Check `https://stipnek.github.io/azerot/version.json` → `sourceCommit`. Merge and publish only on the owner's explicit command.
- Saves: `azeroth-arms-hero-v1` (hero mode, the released game), `azeroth-ab-setup-v5` (ordinary preview). Browser tests use synthetic saves only.
- Local browser tests: `pip install playwright==1.63.0` (matches the preinstalled Chromium). A hero below 10 in hero mode needs `autoSpec15: {version: 1, chosen: null, roll: <0..1>}` to get the neutral training set.
- Sources of Classic data: `nether.wowhead.com/classic/tooltip/item|spell/<id>` works from the cloud (www.wowhead.com answers 403); original 1.12 FrameXML: `AtheneGenesis/Vanilla_enUS_FrameXML`; textures: `Gethe/wow-ui-textures`, branch `classic`.
- Serve the `preview/` folder (not `combined.html` alone): the released build loads `assets/`.
- Every browser test runs in CI (2026-12-05: five tests moved into the `stats-notify-starter` shard of `hero-layout.yml`; the flaky hero-card and DoT-death tests fixed).
