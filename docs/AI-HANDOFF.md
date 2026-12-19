# AI handoff

Contents of the start documents with line ranges: `python3 scripts/doc_toc.py`. Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас» item 1). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-19)

- main = `fe18fcd`: #155 merged and published («Publish Azerot» success; the live site itself not opened). A hero's turn plays in its own seconds, x1 = real time 1:1, x2–x8 speed up; white hits at weapon speed; same-second actions one after another; `?testspeed=N` for tests. Records: [evidence/battle-realtime-2026-12-18.md](evidence/battle-realtime-2026-12-18.md) (#154, battle seconds in the engine), [evidence/battle-turn-display-2026-12-19.md](evidence/battle-turn-display-2026-12-19.md) (#155).
- Owner 2026-12-19: enemy and pet turns in their own seconds, like the hero turn — **mandatory, later**: [battle-enemy-seconds-2026-12-19.md](battle-enemy-seconds-2026-12-19.md) (plan, length estimate: about twice as long). Х27 (paladin seal) — not fixed, owner decision.
- Battle browser tests that do not measure real seconds run with `combined.html?testspeed=64` (`script-06/230`). A new battle browser test should do the same unless it checks x1–x8 timing.

## Next

1. Э7 mage part 2 (owner: next task). Scope from the previous handoff: Polymorph (like Shackle: `brk`/`shackleUp`), Counterspell (like Shield Bash / Pummel), Mana Gem (like the healthstone: below 35% mana, once a fight, only the mage — BoP, Unique), Conjure Water/Food (book only; water is Э9), Mana Shield, Fire/Frost Ward, Amplify/Dampen Magic, Remove Lesser Curse, Slow Fall, Detect Magic (book, out of combat); PLAN Х26 (control on a burning target) together with Polymorph.
2. Enemy and pet turns in seconds (after mage part 2 unless the owner reorders).
3. Druid, rogue (Э7); Э8, Э9 after.

## Open owner questions

1. Place of «enemy turns in seconds» in the queue (proposed: right after mage part 2).
2. Still open: PLAN Х24, Х25, Х26 (Х26 — with Polymorph in mage part 2).
