# AI handoff

Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас», «Очередь», rules 1–12). Requirements: [OPEN-WORK.md](OPEN-WORK.md). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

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
