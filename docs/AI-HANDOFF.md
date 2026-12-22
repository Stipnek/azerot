# AI handoff

Contents of the start documents with line ranges: `python3 scripts/doc_toc.py`. Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас» item 1). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-22, night)

- main = `8d8c210` (#174 Hillsbrad; #173 Wetlands route and WoW icons of enemy actions before it).
- Branch `claude/blissful-davinci-q9nw5n`: **the last enemy skills PR — Alterac and the Deadmines** (34 enemies, VMaNGOS), waits for the owner's «да». Evidence: [evidence/enemy-skills-alterac-deadmines-2026-12-22.md](evidence/enemy-skills-alterac-deadmines-2026-12-22.md).
- No enemy on invented skills is left on the quest path or in the dungeon; `test_enemy_skills_classic.cjs` checks it over quest fights, quest **goals** (they are put into the fight by `prepareQuestEnemies`, script-06/030 — six old enemies were alive there), escort waves, gather guards and dungeon rooms. Two are left in fights nothing reaches (PLAN Х33).
- Engine 165: `foeDeath` (called from `kill`), weapon swap of Mr. Smite (`SCRIPTED` in the generator, `foe.swap`, `foe.offhand`), `clearList`, summons with a master, chain targets, Shield Wall, Prowl opener; an aura without an end now stays (it fell off after one turn).
- The old-enemy turn display (equal shares, `classicCreature`) and the dead AI branches of 160 are removed.
- Python browser tests in the cloud container: it has Playwright for Node only; a venv in the scratchpad with `playwright==<the Node version>` finds the installed Chromium (no browser download).
- `lib_engine_load.cjs` resolves sources from the current folder: to measure another worktree, run node **from inside it**.

## Next

1. Owner «да» on the PR → green CI, squash merge (it publishes).
2. Then druid and rogue (Э7) — owner 2026-12-22: classes go to other chats; the full check of everything goes to the work chat.
3. Owner 2026-12-22: dungeon loot and drop rates «обязательно» as in WoW — PLAN LOOT-03 (its place in the queue is the owner's call); an optional difficulty modifier later (PLAN «Записано на будущее»), the easier Classic VanCleef stays.

## Open owner questions

1. Off-hand weapons of eight more enemies (PLAN Х34): turn them on as in Classic?
2. Redridge and Westfall harder after the Classic skills (ESK2 a, д) — accept as Classic or look in balance (item 6).
3. Still open: PLAN Х24, Х25.
