# AI handoff

Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас», «Очередь», rules 1–13). Requirements: [OPEN-WORK.md](OPEN-WORK.md). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-12, STAT-01 stage Э1)

main and live = `bfdfce4` (#135: STAT-01 design). This session: stage Э1 on branch `claude/great-mccarthy-k78dpy` (not merged; PR only on the owner's word). The game does not change: `scripts/build_fingerprint.py` gave the same three hashes before and after (`a807a95…`, `8fc0c61…`, `554b252…`).

- `scripts/build_classic_data.py`: MaNGOS Zero database pinned at `325948a` (SHA256 per file; downloads from raw.githubusercontent.com; `--raw DIR` to reuse a download; `--check` added to `scripts/check_source_edits.py`) → `src/generated/classic-stats.json` (40 race+class tables 1–60, class base HP/mana), `src/generated/classic-creatures.json` (creatures of our enemies, creature class base numbers 1–63).
- `scripts/data/classic-creatures.json`: enemy → Classic creature with basis (quest objective checked against `quest_template`, unique NPC, same ruRU name, English name); one rule: every fight level within ±4 of the creature's Classic range. 94 mapped, 29 `unmapped` with reasons.
- `src/core/classic-stats.js`: emulator formulas (server `b7fface`): HP/mana, attack power, weapon hit with normalization, crit/dodge/spell crit, armor, spirit mana per tick/turn, armor reduction, melee miss, spell hit, one-roll attack table, creature at level. Not inlined into the build yet.
- `scripts/test_classic_stats.cjs`: numbers from the emulator tables and code; mapping coverage and level rule; module absent from the build. Three deliberate formula breaks were each caught.
- Docs: design section 13 (what was done, emulator facts that differ from the game, two owner questions for Э3), PLAN «Сейчас», OPEN-WORK STAT-01, source-map, DEVELOPMENT.

## Checks run

All 79 `scripts/test_*.cjs` pass; `scripts/check_source_edits.py` passes; `build_classic_data.py --check` passes from a fresh download; `build_combined_preview.py` + `build_fingerprint.py` — same fingerprint. Browser tests not run (no game change).

## Next

1. Owner answered design section 13 (2026-12-12, «А, А»): unmapped enemies with a real Classic creature are split by zone into real creatures (zone quest edits), invented ones stay and are rescaled to the fight level; an enemy outside its Classic level takes damage and armor from the creature class base at the fight level (deliberately unlike the emulator). Owner asked for the PR of Э1.
2. Э2+Э3 (merge together): inline the module and data (`core_sources.py` + `lib_engine_load.cjs` markers), heroes then enemies on Classic numbers; battle fingerprint `test_arms_proto`, simulators before/after, new-player path.

## Notes

- MaNGOS Zero has Russian creature names only in `Translations/Translations/Russian/Russian_Creature.sql` (`locales_creature.sql` in FullDB is empty).
- `git clone --filter=blob:none` of the MaNGOS repos and then `git grep`/`ls-tree -l` fetches blobs one by one and hangs; check out single files or use raw URLs.
- Х12 (apt 403 on browser install) still happens: re-run the failed job once.
