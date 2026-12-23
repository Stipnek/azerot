# AI handoff

Contents of the start documents with line ranges: `python3 scripts/doc_toc.py`. Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас» item 1). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-23)

- **The rogue is done** on Classic 1.12, three PRs, the owner: «делай всего разбойника полностью… потом вливай в лайв»: #177 the class, #178 the display (behind the enemy, WoW numbers), part 3 — travel in stealth, pickpocketing, poison choice. Evidence: [class](evidence/stat-01-rogue-2026-12-23.md), [display](evidence/rogue-behind-2026-12-23.md), [travel](evidence/rogue-travel-2026-12-23.md).
- Code: `script-05/224-rogue-classic.js`, `script-06/155-battle-behind.js`, `script-06/305-stealth-travel.js`, the poison panel in `script-06/180`. Tests: `test_rogue_classic.cjs`, `test_rogue_behind_browser.py`, `test_rogue_travel_browser.py`.
- The owner has not seen the frames before the merge: the display and the road card are a proposal, change them on feedback.
- Acceptance (two enemies of the own level) is 20–50% at 14–20, below the 70% threshold; not tuned (rule 14) — balance, PLAN «Сейчас» item 6.
- `lib_engine_load.cjs` resolves sources from the current folder: to measure another worktree, run node **from inside it**.
- Python browser tests in the cloud container: a venv in the scratchpad with `playwright==<the Node version>` finds the installed Chromium.

## Next

1. The owner's feedback on the rogue.
2. **The druid** — the last class on the old rules (PLAN «Сейчас» item 1).
3. Features of the other classes (item 5: go through the recorded decisions with the owner first), LOOT-05 (with pickpocketing items and locked boxes) and LOOT-04.

## Open owner questions

1. Redridge and Westfall harder after the Classic skills (ESK2 a, д) — accept as Classic or look in balance (item 6).
2. Still open: PLAN Х24, Х25.
