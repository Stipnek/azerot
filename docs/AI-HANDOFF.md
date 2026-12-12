# AI handoff

Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас», «Очередь», rules 1–13). Requirements: [OPEN-WORK.md](OPEN-WORK.md). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-12, STAT-01 design session)

main and live = `09079bd` (#134: plan reorder). This session changed documents only, on branch `claude/sweet-fermi-xxnd2c` (not merged, no PR yet): no source or script change, so nothing to build or release.

- [stat-01-design-2026-12-12.md](stat-01-design-2026-12-12.md): STAT-01 design with numbers. Principle: a naked hero (and every companion, who has no gear) stays exactly as now; an item adds the share it would add in Classic 1.12 to the same class and level (amounts as ratios, percentages as Classic points), because the game's base grows ×1.06 per level and raw Classic item numbers fade at high level (+25 stamina = +1% HP at 60 today, +10% in Classic).
- Covered: weapon damage + attack power against a white weapon of the level, weapon speed, wands (В28), stamina, intellect (stops boosting damage/healing — owner question), spirit (variant A five-second rule vs B soft), agility, the full Classic miss table for heroes and enemies, spell power, the 9 effect items in our data, the stats window lines, tooltip line removal, 4 PRs.
- PLAN «Сейчас» п. 1, OPEN-WORK STAT-01 and INDEX point to the design.

## Next

1. Owner answers the 7 open questions in section 12 of the design (second revision after the owner's answers: hit removed, wand rule, real Classic starter kits).
2. Then PR 1 (data from MaNGOS Zero `player_levelstats.sql` / `player_classlevelstats.sql` via `raw.githubusercontent.com/mangoszero/database/master/World/Setup/FullDB/`, generated into game data; module `src/core/classic-stats.js`; weapon damage, stamina, intellect, agility; Classic starter kits). The API and codeload for mangoszero are refused by the session's GitHub scope; raw file URLs work.
3. Then PLAN «Сейчас» п. 2 (hunter) and onward.

## Notes

- Classic item numbers for the design came from `nether.wowhead.com/tooltip/item/<id>?dataEnv=4&locale=0` (allowed host); warcraft.wiki.gg pages are mostly retail and have no Classic base stat tables.
- Scratch calculations (not in the repo) used `B.heroStats` for «now» and hand formulas for «proposed».
- Х12 (apt 403 on browser install) still happens: re-run the failed job once.
