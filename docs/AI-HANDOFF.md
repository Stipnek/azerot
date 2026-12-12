# AI handoff

Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас», «Очередь», rules 1–13). Requirements: [OPEN-WORK.md](OPEN-WORK.md). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-12 end of session)

main and live = `e5c548d`. Everything below is merged and published; no open PRs from this session.

- #121–#132 (cleanup chain, merged as one through #132):
  - tutorial quest actions as data (`quest.action`);
  - `370` split into `370/380/385/390`;
  - dead engine passes and data removed (`xpMult`, 56 unreachable fights, dailies);
  - every quest fight lives in its zone file (engine keeps only Deadmines, `test` and three arms-prototype fights);
  - the old two-enemy cap removed.
- Road ambush: 1–3 enemies (`AMBUSH_MAX` in `300`, same constant in the generator). A lost ambush costs nothing, and the new-player path accepts it.
- #133: a stack sells several items at once (◀ N ▶, «Все»).
- PLAN rule 13: consistency.

Enemy rules now (owner: only the latest decisions count): solo quest fight 1–3 random + Pull; group goal fight 5; boss fight its own list; road ambush 1–3.

## Next (PLAN «Сейчас», owner 2026-12-12)

1. STAT-01 in a new chat: weapon damage, spirit, hit, item effects. Design with Classic numbers for the owner first, then code.
2. Hunter to 60 with pets (4, no taming) and opening traps.
3. Class features for warrior, paladin and priest (`slice-1-work-map.md` «Фишки классов»).
4. Balance in one pass with the simulator.
5. Skill effects: proposal and demo frames for the owner (existing `150-battle-fx.js`).
6. Dungeon map icon.

Cleanup 2.5–2.11 waits. 2.6 (screenshot tests) goes before 2.5 (styles).

## Notes

- Simulation 2026-12-12: three same-level enemies beat most classes without gear (0–20% wins at level 2). Use `/tmp`-style scripts like `sim_early.cjs`'s `run()` for quick checks.
- Х12 (apt 403 on browser install) still happens: re-run the failed job once.
- File `230-acc-solo-cap.js` now holds only accuracy scales; renaming it needs the owner's «да».
