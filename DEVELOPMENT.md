# Azerot development guide

What is live, done now and next: [the plan](docs/PLAN.md); last session: [AI handoff](docs/AI-HANDOFF.md).

## Source of truth

Start with [the plan](docs/PLAN.md), [the documentation index](docs/INDEX.md) and [open requirements](docs/OPEN-WORK.md). Read current sources before editing; do not rebuild the project from old chat summaries. Technical documentation is maintained in English; existing Russian design records and game UI are preserved.

Historical requirements from the previous guide remain available in [its checkpoint version](https://github.com/Stipnek/azerot/blob/2c2fc62a4d6ebddaf8ac846f399a56fe3d1ee156/DEVELOPMENT.md). They are not cancelled by this rewrite. The old working-branch assignment, production architecture and blanket pending-implementation labels are not current status reports. Reconcile requirements individually in OPEN-WORK rather than copying a second backlog here.

## Source layout and builds

- `src/template.html` defines markup and source-block order.
- Styles and `src/scripts/script-NN.txt` contain the source blocks; since 2026-12-04 `script-05` (engine) and `script-06` (interface) are the folders `src/scripts/script-05/` and `src/scripts/script-06/` of parts `NNN-<system>.js`, glued in name order without separators by `scripts/split_script_sources.py` (`read_source`) and `scripts/lib_engine_load.cjs` (map: `docs/source-map.md`). Edit the source file or part directly: the ordered `.edits.json` manifests were baked into the sources on 2026-12-03 and `scripts/check_source_edits.py` rejects new ones (the builder still reads manifests only for the frozen baseline round-trip in `browser-smoke.yml`). Inspect script types and the assembler before changing blocks.
- The build inlines `src/core/*.js` (ability progression, talent rules, world maps) at `__AZEROT_CORE_*__` and `src/generated/*.json` at `__AZEROT_DATA_*__` (`scripts/core_sources.py`). Generated data (talent window art, level-up, quest and spec-switch sounds, elite boss frame textures) is written by `scripts/build_talent_window.py`, `build_level_sound.py`, `build_quest_sound.py`, `build_spec_sound.py`, `build_elite_frame.py` (each has `--check`); never edit it by hand. Classic 1.12 numbers for STAT-01 (`src/generated/classic-stats.json`, `classic-creatures.json`) come from the MaNGOS Zero database pinned in `scripts/build_classic_data.py`, which downloads it from raw.githubusercontent.com (its `--check` needs that host). WoW icons are vendored into `src/assets/icons` by `scripts/icon_assets.py` (the build fails on an unknown icon); the Forum / PT Sans fonts into `src/assets/fonts` by `scripts/remote_assets.py` (the game makes no runtime requests to other sites); Classic interface textures live in `src/assets/ui/` with their source in `NOTICE.md`.
- Node tests read a script exactly as the build assembles it through `scripts/lib_engine_load.cjs` (`.source(path)` for text, `()` for the engine).
- `scripts/build_fingerprint.py` prints commit-independent SHA256 of the three built outputs: equal fingerprints prove a refactor did not change the game.
- Preserve hashed resources, approved artwork, stable internal identifiers and save keys.
- `scripts/build_game.py` builds `preview/index.html` without publishing.
- `scripts/build_entry_preview.py` builds the separate entry preview.
- `scripts/build_combined_preview.py` builds the combined entry/hero candidate used by the release workflow and moves its embedded files into `preview/assets/` (serve the `preview/` folder, not the HTML file alone). `preview/index.html` stays self-contained: the same game without the entry screen (the old ordinary mode was removed on 2026-12-27).

Run from repository root:

```sh
python3 scripts/build_game.py
python3 -m http.server 8765 --directory preview
```

For the combined candidate, run `python3 scripts/build_combined_preview.py` and open `/combined.html`. Inspect builder flags and save-mode boundaries before testing. Localhost has a different origin from production; do not assume production saves are present. Back up saves before compatibility or migration tests.

## Production boundary

The release workflow is `.github/workflows/pages.yml`. Recheck its
triggers and build steps before integration; do not infer the current
release process from historical notes.

### Release triggers

Pushes to `main` and pull requests targeting `main` trigger this workflow
when changes match `src/**`, `scripts/**`, `index.html`, or the release
workflow itself.

Pull requests run checks and packaging without deployment. A matching
push to `main` can deploy after the build job succeeds.

Manual runs on `main` can deploy when the `publish` input is enabled.
Its default is false.

Changes only to this guide or `docs/**` do not match the current automatic
path filters. This does not prevent a separately requested manual run.

### Source build and packaging

The workflow runs source-edit checks, the coin asset test, the base game
build and selected browser checks. The Node tests run beside it in the job
`node-tests` (two machines), and deploy waits for them too. It creates
the combined entry-and-hero candidate with
`scripts/build_combined_preview.py`. Every workflow installs the browser
with `.github/actions/chromium`.

The release payload is `preview/combined.html`, not the repository-root
`game-1.txt` and `game-2.txt` concatenated directly by the packaging step.

Before packaging, the workflow verifies the candidate's source commit
and SHA256 against `preview/combined-build.json`, and checks required
integration markers.

Packaging (`scripts/package_site.py`, also used by `scripts/test_root_loader_browser.py`) writes:
- `_site/index.html`: the root loader with a build-specific version query, the entry-screen markup from `src/entry/screen.html` and the exact part sizes for the progress bar;
- `_site/entry/`: `screen.css` and the two approved entry images (portrait `image-2.png`, landscape `image-3.png`) shown while the game downloads;
- `_site/game-1.txt` and `_site/game-2.txt`: two parts generated from the
  combined candidate;
- `_site/assets/`: every picture, sound and font of the game as a file named by its content hash
  (since 2026-12-05: `scripts/externalize_assets.py` moves them out of `combined.html`, which shrank from ~62 MB to ~2 MB;
  `preview/combined-build.json` lists their SHA256 and packaging checks them);
- `_site/version.json`: the build hash and source commit.

It verifies that joining the generated parts reproduces the candidate
bytes. The `_site` directory is uploaded for Pages deployment.

Do not assume `preview/index.html` is the published candidate: the
workflow packages `preview/combined.html`.

### Safety and evidence

A successful workflow establishes only what its executed checks cover.
It does not by itself prove complete gameplay correctness or save
migration compatibility.

Older preview-only descriptions in builders or manifests must be
reconciled with their current release use. Do not treat publication as
proof that those descriptions or save-related assumptions are correct.

Review the full diff before integration. Changes under `src/**` or
`scripts/**` can trigger a release when pushed to `main`. Obtain separate
approval for merging and publishing.

This section describes the workflow configuration, not confirmation
that a particular deployment completed successfully.

The old assertion that production does not build from `src/` is obsolete. Root historical game parts and a local ordinary preview must not be assumed equal to the current combined release.

## Validation and reporting

Distinguish ordinary startup smoke, subsystem regressions, combined-candidate checks, deployment and live acceptance. Run targeted tests for the affected system; inspect actual results, failures and skips. Do not report proposed tests as executed. Chromium emulation is not physical-phone or Safari acceptance. Seeded isolated-save tests are not a full production-save migration audit.

For each change report source revision, files changed, tests actually run, CI result, deployment evidence and remaining acceptance. No background execution or monitoring between chat turns is implied.

### Browser tests

A browser test plays the time of the game, it does not wait for it (`scripts/browser_test_page.py`, `scripts/lib_game_clock.js`):
- `game_clock(page)` before the page is opened: timers, frames, dates and movements belong to the test. A fight, a road and a cast stand still until the test plays them, so nothing happens while the test is thinking, however slow the machine is. Chance starts anew with every load and press and is the same in every run.
- `later(page, ms)` plays so much of the game at once; `shown(locator)`, `play_until(page, check)` and `play_for(page, js)` play until something has come. `click` and `wait_for` do it by themselves: a press waits for its button as a player does. `expect(...)` of Playwright does not play the game.
- `hold(page)`: everything stands, not only a fight; `hold(page, False)`: nothing does, for sound, which is real. Both till the next load.
- `until(page, check)` waits in real time: files, a network answer, sound. `settle` and `still` wait for the end of a movement: call one before measuring a window.
- `scripts/test_browser_waits.cjs` fails on a new `wait_for_timeout` or `sleep` and on a page opened without `game_clock`; the few tests of real time are listed there with their reasons. Compare loot with what was there before, not with a number: an enemy may drop the same thing.
- A test of speed compares with known work on the same machine (`YARD` in `test_auction_browser.py`).

Where only the Node Playwright is installed (a cloud session), run a Python test through `scripts/local_playwright`, before a push:

```
python3 scripts/build_combined_preview.py
PYTHONPATH=scripts/local_playwright python3 scripts/test_hearth_browser.py
PW_SLOW=3 PYTHONPATH=scripts/local_playwright python3 scripts/test_hearth_browser.py   # a processor three times slower
```

`test_root_loader_browser.py` needs the real Python library and runs on GitHub only. A new test is run slowed down, with another luck (`TEST_SEED=101`), and once against a game broken on purpose: there it must fail.

## Safety and workflow

Use a focused branch from current main and a bounded issue. Preserve approved game design and original assets. Documentation cleanup does not authorize combat, XP, talent, quest, save-schema, localization or balance changes. Read the linked subsystem records before proposing changes; old pending labels alone do not prove a missing implementation.

External writes require exact-action confirmation. PR creation, merging and publication are separate actions. Do not close an issue merely because a documentation branch exists. Do not treat an archived PR as new release content when its head is already in main history.
