# AI handoff

Contents of the start documents with line ranges: `python3 scripts/doc_toc.py`. Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас» item 1, Э7). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-17)

- main = `9dadbba`: #146 (pets on Classic 1.12) and #147 (voidwalker Consume Shadows in combat, Torment and Suffering without pulling an enemy off the tank) both merged and deployed; pages.yml runs on `9dadbba` green.
- Branch `claude/wizardly-newton-jqqcw4` = **Э7 hunter**, waiting for the owner's phone-screenshot approval and a direct «да»; no PR yet unless the owner asked for one (check). Trainer list Classic 1.12 (`HUNTER_TRAINER` in `010`, 20 abilities, ranks to 60 from `src/generated/classic-spells.json`), three talent trees 1.12 (`240`, snapshot `scripts/data/classic-hunter-talents.json`, window `src/talents/hunter.json`), AI and mechanics in `script-05/228-hunter-classic.js`, durations in seconds, ranged weapon required for shots. Pet: Growl (Classic threat ranks) only on an enemy that does not hit the tank — shared helpers with Torment in `090`; a dead hunter pet stays dead until Revive Pet; BM talents act on the pet (1.12 has no pet talents). The invented free pet taunt on hunter retreat (`160`) is gone.
- Evidence and acceptance before/after: [evidence/stat-01-hunter-2026-12-17.md](evidence/stat-01-hunter-2026-12-17.md). Hunter worst spec now ≥ 70% at 1–20 (13: 63 → 74%, 16: 67 → 75%); every other class unchanged line for line. All 86 node tests and the browser tests listed in the evidence green; flag-off fingerprint wins 202 → 202.

## Next

1. Owner: screenshots → «да» → merge (only then). If something is off, fix on the same branch.
2. Questions for the owner from this PR (evidence «Адаптации»): Scorpid Sting, Aspect of the Wild, Distracting Shot not used (Classic creature hit model / pre-fight choice).
3. Э7 warlock next (one PR): trainer and ranks to 60, talents, AI, seconds; open owner questions below apply.

## Open owner questions

- Acceptance 70%: warlock below 70% at 13 and 16–20 with the imp and with the voidwalker; hunter now passes.
- Demon spell power +15% of the warlock's (MaNGOS has it, original 1.12 likely not).
- Hunter pet from level 10 as in Classic (now from the start).
- Felhunter Tainted Blood icon: placeholder, the owner picks.
- Protection with a shield 0–47% vs two enemies at 10–20; warrior acceptance repeat after LOOT-04/05, LOOT-02 and Э9.

Future (PLAN «Записано на будущее», not now): one place and style for all pre-fight choices (like the «Питомец» block); hunter pet training and Feed Pet after Э7 hunter and food loot; warlock demon quests (10/20/30).
