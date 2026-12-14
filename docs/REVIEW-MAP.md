# Review map: where code and tests live

Updated 2026-12-11 against main `b48b69c`. Navigation aid, not a completed audit: verify callers and tests before relying on an entry. For the part-by-part map of the engine and interface see [source-map.md](source-map.md); for how the build assembles sources see [reading-source.md](reading-source.md).

## Read economically

Start with [CLAUDE.md](../CLAUDE.md), [PLAN.md](PLAN.md), [AI-HANDOFF.md](AI-HANDOFF.md) and the relevant step of [slice-1-work-map.md](slice-1-work-map.md) (it names functions and files per step). Locate symbols first, then read whole functions, their callers and the tests that cover them. Do not dump generated HTML, assets or archives into context.

## Source entry points

| Concern | Starting points |
|---|---|
| HTML shell | `src/template.html` |
| Styles | `src/styles.css`, then `src/styles-N.css` in template order (later files override; `styles-29.css` holds most 2026-12 interface work) |
| Engine (battle, classes, talents, AI) | `src/scripts/script-05/` (parts by system, see source-map §3) |
| Interface (map, quests, battle view, book, hero, saves) | `src/scripts/script-06/` (source-map §4) |
| Other script blocks | `src/scripts/script-NN.txt` (e.g. `script-16` equipment and windows) |
| Core modules | `src/core/ability-progression.js`, `talents.js`, `world-maps.js`; `scripts/core_sources.py` |
| Zone maps | `src/assets/<zone>.png` (1122×1402, shared frame by `scripts/apply_map_frame.py`), listed in `MAP_ASSETS` (`scripts/core_sources.py`) and `WORLD_MAP_ART` (`src/core/world-maps.js`); test `test_world_map_inlining.cjs` |
| Quest machine | `src/quests/zones/*.json` → `scripts/build_quest_data.py` → `src/generated/quest-data.json`, `quest-xp.json`; [MACHINE.md](quests/MACHINE.md) |
| Generated data | `src/generated/*.json` and their generators `scripts/build_*.py` |
| Assets | `src/assets/` (icons, talents, ui textures, entry art), `src/css-assets/`, `src/html-assets/`; `scripts/icon_assets.py`, `coin_assets.py`, `css_assets.py`, `html_assets.py` |
| Entry screen | `src/entry/`; `scripts/build_entry_preview.py`; [ENTRY-SCREEN.md](ENTRY-SCREEN.md) |
| Build variants | `build_game.py` (index), `build_arms_hero.py`, `build_entry_preview.py`, `build_combined_preview.py` (released), `build_arms_proto.py`, `build_classic_art_preview.py` |
| Release | `.github/workflows/pages.yml`, `scripts/package_site.py`; [DEVELOPMENT.md](../DEVELOPMENT.md) |

## Tests

All under `scripts/`. Node tests (`test_*.cjs`, 74 on 2026-12-11) run in CI as a whole (`for test in scripts/test_*.cjs`). Browser tests (`test_*.py`, Playwright) run in named jobs of `.github/workflows/*.yml`. See `scripts/CI_POLICY.md`.

| Area | Files |
|---|---|
| Source integrity | `check_source_edits.py`, `test_core_inlining.cjs`, `test_world_map_inlining.cjs`, `build_fingerprint.py` |
| Release gate | `test_new_player_path_browser.py` (every class from a fresh save), `test_class_rules.cjs` + `fixtures/class-rules-known.json` (known violations only shrink) |
| Battle fingerprint | `test_arms_proto.cjs` + `fixtures/arms-proto-flagoff-baseline.json` (recompute on every battle change and record which fights changed) |
| Classes and talents | `test_class_rules.cjs`, `test_priest_classic.cjs`, `test_warrior_talents_weapons.cjs`, `test_core_talents.cjs`, `test_talent_window.cjs`, `test_neutral_training*` |
| Battle view | `test_skill_bar*_browser.py`, `test_battle_numbers_browser.py`, `test_battle_summary*`, `test_elite_frame_browser.py`, `test_hero_card_browser.py`, `test_battle_log_short.cjs` |
| Quests and pulls | `test_quest_pull_browser.py`, `test_party_quest_ui.py`, `test_quest_*.cjs` |
| Book and hero | `test_book_scroll_browser.py`, `test_book_texts.cjs`, `test_skill_icons_browser.py`, `test_hero_*.py`, `test_spec_pick_browser.py` |
| Saves | `test_save_backup_browser.py`, `test_arms_save_missing.cjs`, `test_world_map_saves.py` |
| Gear, dungeon, loot | `test_quest_receipts.cjs`, `test_quest_loot_browser.py` (LOOT-01), `test_equipment_browser.py`, `test_inventory*`, `test_deadmines_loot.cjs`, `test_dungeon_lobby.py` |
| Balance simulators | `sim_early.cjs` (1–14), `sim_class_audit.cjs` (15–30), `sim_campaign.cjs` (`--calibrate` for groups), `sim_enemy_curve.cjs`, `sim_player_path.cjs` (Elwynn + Westfall path 1–20, acceptance of Э4/Э7) |
