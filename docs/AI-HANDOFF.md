# AI handoff

Contents of the start documents with line ranges: `python3 scripts/doc_toc.py`. Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас» item 1, Э7). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-17)

- main = `9dadbba`: #146 (pets on Classic 1.12) and #147 (voidwalker Consume Shadows in combat, Torment and Suffering without pulling an enemy off the tank) both merged and deployed; pages.yml runs on `9dadbba` green.
- Branch `claude/wizardly-newton-jqqcw4` = **Э7 hunter**, waiting for the owner's phone-screenshot approval and a direct «да»; no PR yet unless the owner asked for one (check). Trainer list Classic 1.12 (`HUNTER_TRAINER` in `010`, 20 abilities, ranks to 60 from `src/generated/classic-spells.json`), three talent trees 1.12 (`240`, snapshot `scripts/data/classic-hunter-talents.json`, window `src/talents/hunter.json`), AI and mechanics in `script-05/228-hunter-classic.js`, durations in seconds, ranged weapon required for shots. Pet: Growl (Classic threat ranks) only on an enemy that does not hit the tank — shared helpers with Torment in `090`; a dead hunter pet stays dead until Revive Pet; BM talents act on the pet (1.12 has no pet talents). The invented free pet taunt on hunter retreat (`160`) is gone.
- Part 2 (on top of commit `562af61`, same branch; owner answers 2026-12-17): four families — turtle, cat, wolf, owl (`PETS` in `090`, `scripts/data/classic-pet-families.json` with warcraft.wiki.gg sources; family health/armor/damage modifiers 1.12 per Wowpedia, applied in `CLASSIC.pet()`); no hunter pet before level 10 (turtle from 15 — Classic creature level); Claw, Prowl, Shell Shield, Screech by Classic ranks; Frost Trap (28) added. Pre-fight choice of pet and trap moved out of the Hero tab into «Отряд» (`180-battle-start.js`: `petPanel`, `trapPanel`, skill popup `openPrepSkill`); a companion hunter chooses in its card (long press in «Каталог», `azInspectFill` in `120`). New save field `traps` (object per hero key) — owner informed.
- Evidence and acceptance before/after: [evidence/stat-01-hunter-2026-12-17.md](evidence/stat-01-hunter-2026-12-17.md). After part 1 hunter worst spec ≥ 70% at 1–20 (13: 63 → 74%, 16: 67 → 75%); after part 2 (no pet before 10) 50% at 5, 57% at 8, 33% at 9 — owner 2026-12-17: not adapted, «так игралось в Classic»; every other class unchanged line for line. All 86 node tests and the browser tests listed in the evidence green; flag-off fingerprint wins 202 → 202.

## Next

1. Owner: screenshots → «да» → merge (only then). Diff of both parts is over ~1500 lines: propose two PRs (part 1 = `562af61`, part 2 on top). If something is off, fix on the same branch.
2. Done on owner's answer (part 3, evidence): Distracting Shot with AI (Growl rule), Aspect of the Wild vs nature bosses, Scorpid Sting in the kit for future PvP, Aspect of the Cheetah on the map (×1.3 walking); Aspect of the Pack not needed. Still open: happiness ×1.25 applies to white damage only while the family damage modifier applies to all pet damage (check against Classic).
3. Owner 2026-12-17: all classes as in Classic this week, items and consumables (Э8, Э9) after. Э7 warlock next (one PR): trainer and ranks to 60, talents, AI, seconds; open owner questions below apply.

## Open owner questions

- Acceptance 70%: warlock below 70% at 13 and 16–20 with the imp and with the voidwalker; hunter now passes.
- Demon spell power +15% of the warlock's (MaNGOS has it, original 1.12 likely not).
- Felhunter Tainted Blood icon: placeholder, the owner picks.
- Protection with a shield 0–47% vs two enemies at 10–20; warrior acceptance repeat after LOOT-04/05, LOOT-02 and Э9.

Future (PLAN «Записано на будущее», not now): one place and style for all pre-fight choices (like the «Питомец» block); hunter pet training and Feed Pet after Э7 hunter and food loot; warlock demon quests (10/20/30).
