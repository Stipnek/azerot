# AI handoff

Contents of the start documents with line ranges: `python3 scripts/doc_toc.py`. Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас» item 1). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-23)

- **The druid is on Classic 1.12**, the owner: «Как закончишь, вливай в лайв»: #180 — the trainer to 60, Balance, Restoration, Moonkin Form; #181 — Feral Combat, bear and cat; part 3 — the display (the form is the face of the figure, the cat walks behind the enemy: `script-06/155`, `test_druid_forms_browser.py`) — the owner's «да» on the frames 2026-12-23. No class is left on the old rules. [Evidence](evidence/stat-01-druid-2026-12-23.md).
- Code: `script-05/221-druid-feral.js` (forms, bear, cat), `222-stealth-combo.js` (shared by the rogue and the cat: energy, combo points, stealth, `behindFoe`), `223-druid-classic.js` (casters). Test: `test_druid_classic.cjs`.
- Bear and cat share one talent tree; the talent window shows it under the id of the chosen spec (`talentTrees`, `script-06/330`), points are kept per spec.
- Acceptance (two enemies of the own level, threshold 70%): bear 67–100%, cat 63–100%, Balance 22–100%, Restoration 12–100% at 10–20; not tuned (rule 14) — balance, PLAN «Сейчас» item 6. The casters run out of the Classic mana pool.
- `lib_engine_load.cjs` resolves sources from the current folder: to measure another worktree, run node **from inside it**.
- Python browser tests in the cloud container: a venv in the scratchpad with `playwright==<the Node version>` finds the installed Chromium.
- **Walking between zones and the Classic world map** are live (#183, [evidence](evidence/world-walk-2026-12-23.md)). **Land crests and WoW icons instead of emoji** are live too (#184, [evidence](evidence/map-crests-wow-icons-2026-12-23.md)): a new interface icon goes to `UI_ICON` (`script-06/100`), a new effect name to the list in `script-06/230`; `test_wow_icons_browser.py` fails when one is missing.
- Decided 2026-12-23: Rebirth stays out of the game; the cat spec is a bear until 20, the form is held all battle, the cat opens from Prowl.

## Next

1. **Features of all classes** (PLAN «Сейчас» item 5) in a separate chat, three PRs (dungeon, battle, map): [prompt](evidence/class-features-prompt-2026-12-23.md). The owner saw the table and said to start; no open questions.
2. **Audit of all classes and specs** (item 5а) in a separate chat, after the features: [prompt](evidence/class-audit-prompt-2026-12-23.md). The result is a document with findings and recommendations; fixes only after the owner picks them.
3. LOOT-05 (with pickpocketing items and locked boxes) and LOOT-04.
4. Battle effects and spell sounds (item 7), a separate chat after the features: [prompt](evidence/battle-effects-prompt-2026-12-23.md). The sounds are collected (`scripts/data/classic-spell-sounds.json`), not wired.

## Open owner questions

1. Redridge and Westfall harder after the Classic skills (ESK2 a, д) — accept as Classic or look in balance (item 6).
2. Still open: PLAN Х24, Х25.
