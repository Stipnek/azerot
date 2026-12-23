# AI handoff

Contents of the start documents with line ranges: `python3 scripts/doc_toc.py`. Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас» item 1). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-23)

- Merged: class features — dungeon (#186), battle (#187), the paladin's aura (#188); Classic spell sounds (#185: files and table, not connected to the game).
- **Demo of the spell effects** (PLAN item 7, [prompt](evidence/battle-effects-prompt-2026-12-23.md)) is on `claude/charming-knuth-f4pjfu`, docs only, no game code: `docs/demos/battle-fx/spell-fx.js` (canvas engine and one recipe per ability, `SKILL_FX`) and `skills.html` (7 schools, 6 abilities per class, a fight 5 on 5). The videos went to the owner; **the owner's «да» is awaited**. [README](demos/battle-fx/README.md).
- For PR 1: today the battle shows a hit 0.19 s after the action on x1 (`animateStep`, `hitAt`, script-06/150); the demo flies missiles 0.24–0.45 s, so the delay of the number changes, the calculation does not. The remaining abilities (321 in `B.SKILLS`, 48 in the demo), pets and enemies need recipes. The real frame rate on a phone is not measured yet.
- Classic numbers of all three PRs (Divine Intervention, Teleport: Stormwind, Travel Form too): `scripts/data/classic-out-of-combat-spells.json`, read by the owner on Wowhead.
- Missing icon: `spell_holy_resurrection` — the book cards of the two spells wait for it. For PR 3 `ability_druid_travelform` is missing too. `spell_nature_timestop` (PR 2) is only in `src/assets/talents/icons`. The icon names are from memory: check them on Wowhead.
- `lib_engine_load.cjs` resolves sources from the current folder: to measure another worktree, run node **from inside it**.
- `newRun`/`createBattle` without `outfit` (or items) fights with undressed heroes: give `outfit: 0` when measuring balance.
- Python browser tests in the cloud container: a venv in the scratchpad with `playwright==<the Node version>` finds the installed Chromium. `test_entry_preview.py` needs `build_entry_preview.py` first.
- Rules that stay: a new interface icon goes to `UI_ICON` (`script-06/100`), a new effect name to the list in `script-06/230`; Rebirth stays out of the game.

## Next

1. The owner's answer on the demo → PR 1 «effects»: replace `projectile`, `ring`, `schoolFx`, `backSlash` in script-06/150 and 155 (no second layer); the engine goes to `src/core/`; reduced motion, x1–x8, frame rate in 5 on 5.
2. PR 2 «sounds» → class features PR 3 «Map» ([prompt](evidence/class-features-prompt-2026-12-23.md)). Each is merged only on the owner's «да».
3. **Audit of all classes and specs** (PLAN item 5а) in a separate chat: [prompt](evidence/class-audit-prompt-2026-12-23.md). Then LOOT-05 and LOOT-04.

## Open owner questions

1. Melon Juice (1205, level 15) and the tiers from 25: Russian text and icons from Wowhead are needed to sell them.
2. PR 2 and 3: the reagent of Teleport (Rune of Teleportation — from memory, not in the snapshot) — skip or charge?
3. Redridge and Westfall harder after the Classic skills (ESK2 a, д) — accept as Classic or look in balance (item 6).
4. Since the fallen come back with 50%, the second rest (mage's water, food) adds almost nothing in the runs (evidence, last section): keep as is?
5. Still open: PLAN Х24, Х25.
