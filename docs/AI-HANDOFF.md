# AI handoff

Contents of the start documents with line ranges: `python3 scripts/doc_toc.py`. Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас» item 1, Э7). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-17, evening)

- main = `95363df`: **#148 merged** by the owner's «да» (Э7 hunter part 1: Classic 1.12 trainer list and ranks to 60, three talent trees, AI `228-hunter-classic.js`, seconds, pet Growl on Classic threat ranks only on an enemy that does not hit the tank, Revive Pet). Pages publish started on `95363df` — check it went green.
- **#149 open** (branch `claude/wizardly-newton-jqqcw4`, now based on main): hunter part 2 and 3 — four pet families (turtle, cat, wolf, owl; Classic skills, 1.12 family modifiers per Wowpedia), no hunter pet before 10, pet and trap chosen before the fight in «Отряд» (companions in their catalog card), Frost Trap, Distracting Shot with AI, Aspect of the Wild vs nature bosses, Scorpid Sting for future PvP, Aspect of the Cheetah ×1.3 on the map; new save field `traps`; docs tidy (PLAN facts as of 2026-12-17, INDEX, next-session prompt). Merge only on the owner's direct «да»; the session watching it may be gone — check CI yourself.
- Evidence: [evidence/stat-01-hunter-2026-12-17.md](evidence/stat-01-hunter-2026-12-17.md) (parts 1–3, acceptance before/after). Hunter below 70% at 5, 8, 9 (no pet before 10): owner — keep, «так игралось в Classic».

## Next

1. #149: CI green → owner «да» → merge.
2. **Э7 warlock** (new chat, one PR ≤ ~1500 lines): Classic 1.12 trainer and ranks to 60 from the offline snapshots (`scripts/data/`, generator `scripts/build_classic_data.py`), three talent trees (`scripts/fetch_class_talents.py warlock --ru`), AI in its own part like `228-hunter-classic.js`, durations in seconds (Х17); the pattern is [warrior-classic-spec.md](warrior-classic-spec.md) and the hunter evidence. Demons already on Classic bodies (К2, #146/#147).
3. Then mage, druid, rogue (owner 2026-12-17: all classes this week); Э8 items and Э9 consumables after.

## Open owner questions

- Warlock acceptance below 70% at 13 and 16–20 (with the imp and the voidwalker).
- Demon spell power +15% of the warlock's (MaNGOS has it, original 1.12 likely not).
- Felhunter Tainted Blood icon: placeholder, the owner picks.
- Hunter pet happiness ×1.25 applies to white damage only, the family modifier to all pet damage — check against Classic.
- Protection with a shield 0–47% vs two enemies at 10–20; warrior acceptance repeat after LOOT-04/05, LOOT-02 and Э9.

Future (PLAN «Записано на будущее», not now): one place and style for all pre-fight choices; companions' pre-fight choice easier to reach; hunter pet training and Feed Pet; warlock demon quests (10/20/30); at most two enemies before 10 (idea).
