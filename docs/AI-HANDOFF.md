# AI handoff

Contents of the start documents with line ranges: `python3 scripts/doc_toc.py`. Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас» item 1). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-23)

- **The druid is on Classic 1.12**, the owner: «Как закончишь, вливай в лайв»: #180 — the trainer to 60, Balance, Restoration, Moonkin Form; #181 — Feral Combat, bear and cat; part 3 — the display (the form is the face of the figure, the cat walks behind the enemy: `script-06/155`, `test_druid_forms_browser.py`) — on the branch `claude/brave-heisenberg-oznog6`, frames sent to the owner 2026-12-23, waits for the «да». No class is left on the old rules. [Evidence](evidence/stat-01-druid-2026-12-23.md).
- Code: `script-05/221-druid-feral.js` (forms, bear, cat), `222-stealth-combo.js` (shared by the rogue and the cat: energy, combo points, stealth, `behindFoe`), `223-druid-classic.js` (casters). Test: `test_druid_classic.cjs`.
- Bear and cat share one talent tree; the talent window shows it under the id of the chosen spec (`talentTrees`, `script-06/330`), points are kept per spec.
- Acceptance (two enemies of the own level, threshold 70%): bear 67–100%, cat 63–100%, Balance 22–100%, Restoration 12–100% at 10–20; not tuned (rule 14) — balance, PLAN «Сейчас» item 6. The casters run out of the Classic mana pool.
- `lib_engine_load.cjs` resolves sources from the current folder: to measure another worktree, run node **from inside it**.
- Python browser tests in the cloud container: a venv in the scratchpad with `playwright==<the Node version>` finds the installed Chromium.

## Next

1. **Druid part 3** — the owner's «да» on the frames, then PR, green CI, merge.
2. Features of the other classes (PLAN «Сейчас» item 5: go through the recorded decisions with the owner first), LOOT-05 (with pickpocketing items and locked boxes) and LOOT-04.

## Open owner questions

1. Rebirth (druid, 20): a battle resurrection every 30 min in Classic; the decision of 2026-12-08 keeps battle resurrection for legendaries. Not in the game until the answer.
2. Druid recommendations in the game now: the cat spec fights as a bear until 20; the form is held all battle, left only to heal when the party has no healer; the cat opens from Prowl.
3. Redridge and Westfall harder after the Classic skills (ESK2 a, д) — accept as Classic or look in balance (item 6).
4. Still open: PLAN Х24, Х25.
