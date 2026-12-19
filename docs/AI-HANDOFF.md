# AI handoff

Contents of the start documents with line ranges: `python3 scripts/doc_toc.py`. Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас» item 1). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-19)

- main = `ed9995f`: #154 merged (battle second `at`/`end` on every event; the deploy «Publish Azerot» succeeded).
- Branch `claude/beautiful-davinci-2vn4vq` (from `ed9995f`): **PR 2 — a hero's turn shown whole, x1 = real time 1:1**. Owner 2026-12-19: «да на PR» (open the PR; merging needs a separate «да»). Details and numbers: [evidence/battle-turn-display-2026-12-19.md](evidence/battle-turn-display-2026-12-19.md).
  - `script-06/170` `heroTurnPlay`: a hero's turn plays by the stamps on a display clock (speed x1–x8, pause stops it): telegraph before instants, cast bar for the cast's seconds, damage at `end`, channel ticks at their seconds, 0.5 s damage banner hold, carry of a cast past 6 s into the next turn. White hits (one number in the engine) split into equal swings at weapon speed in the seconds free of casts (`B.autoSwingSec`, `script-05/130`); the summary counts the original events once. Instants of the same second come at least 0.3 s apart.
  - `130` `hpView`: HP bars at the moment of the shown event. `150`: channel tick with its channel icon. `230`: `?testspeed=N` — test-only battle speed.
  - Engine unchanged: 450 battles, 65 448 events, hash `b227a7dd…` as on main.
  - New `scripts/test_battle_turn_seconds_browser.py` (real x1/x4); four battle tests run at `?testspeed=64`.
- Owner decisions 2026-12-19: А (white hits at weapon speed) and Г (same-second actions one after another); animations and effects come last, in CSS — until then the display must be clear without them; tests x32+; Х27 paladin seal — not fixed.

## Next

1. PR 2: open after the full browser run, CI green; merge only on the owner's «да».
2. Then mage part 2, druid, rogue (Э7); Э8, Э9 after.

## Open owner questions

1. Claude's proposal, not in the plan: enemy turns in seconds too (in Classic mobs swing at weapon speed; now an enemy turn is one blow at its start, ~1.4 s against a hero's 6 s). Would need a plan entry and owner agreement.
2. Still open: PLAN Х24, Х25, Х26.
