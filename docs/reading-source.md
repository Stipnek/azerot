# Reading the effective game source

Updated 2026-12-05 against main `fef9fe7`. Earlier versions (with `.parts` directories and ordered `*.edits.json` manifests) are in git history; both mechanisms were retired on 2026-12-03.

## Source layers

```text
src/template.html  (markup, order of style and script blocks)
  + src/styles.css, src/styles-N.css
  + src/scripts/script-NN.txt, or the folder src/scripts/script-NN/ (parts NNN-<system>.js glued in name order)
  + src/core/*.js           inlined at __AZEROT_CORE_*__   (ability progression, talent rules, world maps)
  + src/generated/*.json    inlined at __AZEROT_DATA_*__   (talent window, sounds, elite frame textures)
  -> preview/index.html     (scripts/build_game.py)
  -> preview/combined.html  (+ hero flag + entry screen; embedded files moved to preview/assets/ by externalize_assets.py)
```

- The script file or folder *is* the effective source: edit it directly. A script must not exist both as `.txt` and as a folder. `script-05` (engine) and `script-06` (interface) are folders; their parts share one closure, so a function in one part is visible in the others. Map of parts and systems: [source-map.md](source-map.md).
- `scripts/check_source_edits.py` rejects `*.edits.json` manifests and syntax-checks every script. The builder still reads manifests only for the frozen baseline round-trip (`browser-smoke.yml`, root `game-1.txt` + `game-2.txt`).
- `scripts/core_sources.py` inlines core modules and generated data; core modules must not contain the text of a core marker.
- Generated data changes only through its generator: `build_talent_window.py`, `build_level_sound.py`, `build_spec_sound.py`, `build_quest_sound.py`, `build_elite_frame.py` (each has `--check`). Vendored icons: `scripts/icon_assets.py` (`src/assets/icons`, manifest checked by the build).
- Node tests read a script exactly as the build assembles it through `scripts/lib_engine_load.cjs` (`.source(path)` for text, `()` for the engine). Tests cut pieces of the glued text by anchors such as `'  function X('`.
- `scripts/build_fingerprint.py` prints commit-independent SHA256 of the built outputs: equal fingerprints prove a change did not alter the game.

## Build variants

The following describes default invocations; `build_game.py --entry-screen` is a separate option that also adds the entry screen to the base output.

| Output | Builder | Added transformation |
|---|---|---|
| `preview/index.html` | `build_game.py` | Base source assembly. |
| `preview/arms-hero.html` | `build_arms_hero.py` | Rebuilds the base, then inserts `window.__AZEROT_ARMS_HERO__=true;` before its first script. |
| `preview/entry.html` | `build_entry_preview.py` | Rebuilds the base, then embeds the entry screen into a separate output. |
| `preview/combined.html` | `build_combined_preview.py` | Runs the hero builder, then embeds the entry screen into the hero variant. |

```text
Game sources -> base preview/index.html
  + entry screen -> preview/entry.html
  + hero flag -> preview/arms-hero.html
                   + entry screen -> preview/combined.html
                                      -> release checks and packaging
```

The inspected release workflow packages `preview/combined.html`, not the base or entry-only variant. When reporting a browser check, identify which output and source revision were tested. A result for one variant is not automatically acceptance of another.

The combined builder checks for exactly one entry overlay and hero flag, checks that combining does not modify the existing base and hero outputs, and records their hashes and source commit in `preview/combined-build.json`. These guards do not establish complete gameplay or save compatibility.

## Where to investigate an entry-screen fix

| Concern | Starting point |
|---|---|
| Markup | [Entry HTML](../src/entry/screen.html) |
| Layout and styling | [Entry CSS](../src/entry/screen.css) |
| Buttons and runtime behavior | [Entry JavaScript](../src/entry/screen.js) |
| Artwork selection and embedding | [Entry builder](../scripts/build_entry_preview.py) and `src/assets/entry/` |
| Hero-mode behavior | Find consumers of `__AZEROT_ARMS_HERO__`; the hero builder only enables the flag. |
| Release packaging | [Pages workflow](../.github/workflows/pages.yml) |

These entry source paths were identified from the builder; their contents and runtime correctness were not audited for this addition. The entry assembler embeds HTML, CSS and JavaScript and converts the selected PNGs to data URIs. It checks the selected images' format, dimensions and Git blob hashes. Do not silently substitute artwork or change these guards.

## Save-safety boundary

The hero builder inserts a flag; that alone does not prove save isolation or compatibility. Preview-only wording in a builder or manifest is not a safety guarantee, especially when the combined output is used by the release workflow. Trace flag consumers and save/load paths and run targeted acceptance before making claims about ordinary saves. No save behavior is changed or accepted by this documentation update.

## Before choosing where to fix a problem

1. Record the exact revision.
2. Read the script file or all its parts (see [source-map.md](source-map.md)).
3. Follow inlined core modules and generated data.
4. Inspect callers, data inputs, saved state, and related tests.
5. Identify later candidate-build transformations if the affected behavior depends on them.
6. Choose the owning source layer; do not default to editing generated HTML.
7. Report inspections, executed checks, and remaining uncertainty separately.
