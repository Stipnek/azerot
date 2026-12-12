# AI handoff

Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас», «Очередь», rules 1–13). Requirements: [OPEN-WORK.md](OPEN-WORK.md). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-12, STAT-01 design session)

main and live = `09079bd` (#134: plan reorder). This session changed documents only, on branch `claude/sweet-fermi-xxnd2c` (not merged, no PR): no source or script change, nothing to build.

- [stat-01-design-2026-12-12.md](stat-01-design-2026-12-12.md): the owner went through a 20-card decision deck and chose **full Classic 1.12 emulation** (heroes and enemies on Classic numbers, real skill ranks), not the earlier «share of Classic» model; sections 3–5 are superseded as a principle, the Classic formulas in them stay. Decision table at the top, stages Э1–Э9 in section 11.
- PLAN «Сейчас»: п. 1 STAT-01 Э1–Э9 → п. 2 companion relic → п. 3 LOOT-04+05 vendor with refresh → hunter → class features → balance → skill effects. Journal row added. OPEN-WORK STAT-01, LOOT-02/04/05, PARTY-04 updated.

## Next

1. Э1: generator for MaNGOS Zero data (`player_levelstats`, `player_classlevelstats`, `creature_template` for our enemies; raw files at `raw.githubusercontent.com/mangoszero/database/master/World/Setup/FullDB/`) → `src/generated/classic-*.json`, module `src/core/classic-stats.js` with tests against emulator numbers; build fingerprint unchanged.
2. Then Э2+Э3 (merge together), Э4–Э9 one PR each.

## Notes

- Classic item numbers for the design came from `nether.wowhead.com/tooltip/item/<id>?dataEnv=4&locale=0` (allowed host); warcraft.wiki.gg pages are mostly retail and have no Classic base stat tables.
- Scratch calculations (not in the repo) used `B.heroStats` for «now» and hand formulas for «proposed».
- Х12 (apt 403 on browser install) still happens: re-run the failed job once.
