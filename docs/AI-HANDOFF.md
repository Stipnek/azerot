# AI handoff

Contents of the start documents with line ranges: `python3 scripts/doc_toc.py`. Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас» item 1, Э7). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-16)

- main = `e657339` (#146 merged and deployed 2026-12-16: pets on Classic 1.12). Э4б (warrior) is done until items.
- Branch `claude/upbeat-dirac-t8xb21`, PR #147 (merge only on the owner's «да»): voidwalker Consume Shadows also in combat below half health (owner's option 2; Classic rank, 10 s across two turns); Torment on an enemy not held by a tank, Suffering (24+, Classic ranks) on all such enemies; an enemy a tank holds is left alone (owner 2026-12-17). Voidwalker acceptance 13: 58 → 66%, 16–20 still below 70%. Evidence items 5 and 8. Hunter Growl gets the same tank rule in the hunter PR (PLAN Х23).
- Branch `claude/e7-offline-data-1797392268` = Э7 step К2, **merged 2026-12-16** on the owner's «вливай в лайв» (check main and the Pages deploy at the start): three data commits (offline snapshots in `scripts/data/`: class trainers and pet skill lines, 1137 spell effects and durations, Wowhead tooltips of pet and class spells) and the K2 commit.
- K2 done in code: pets on Classic 1.12 — `pet_levelstats` of MaNGOS Zero (imp 416, voidwalker 1860, succubus 1863, felhunter 417, hunter pet entry 1) in `src/generated/classic-pets.json` (`scripts/build_classic_data.py`, `build_pets`); formulas Pet.cpp/StatSystem.cpp in `src/core/classic-stats.js` (`pet`, `petSpellRank`, mana/focus per turn); engine `script-05/090` (pet turn of 6 s, spells on Classic ranks), `120` (`opt.flat`, Furious Howl, pet crit ×2, Fire Shield per strike); the ×0.33 imp multiplier gone. Evidence and before/after table: [evidence/stat-01-pets-2026-12-16.md](evidence/stat-01-pets-2026-12-16.md). Test: `scripts/test_classic_pets.cjs`; all 85 node tests green; flag-off fingerprint regenerated (wins 205 → 202); `stun:Лик смерти` added to known class-rule violations (STAT01-K2, explained in the evidence).
- Acceptance after K2 is below 70%: hunter at 13 and 16, warlock with the imp at 13 and 16–20 (old invented pet bodies were 3–7× larger).

## Next

1. Owner answers 2026-12-16 done in the same PR: hunter pet always happy ×1.25, Tainted Blood instead of the felhunter bite, demons from their class quest level; the pet panel lists every pet like skills with its WoW summon icon, locked ones grey «с N ур.» (screens in `docs/evidence/stat-01-pets-screens/`). Felhunter Tainted Blood icon is a placeholder (verified:false) — the owner picks it. Open (evidence section «Решения владельца»): acceptance 70% (owner asked what it gives), demon spell power (MaNGOS has it, original 1.12 likely not), hunter pet from 10.
2. Э7 by class, one PR each, in the order hunter, warlock, mage, druid, rogue — trainer kit and ranks to 60, talents, AI, durations in seconds (Х17), as for the warrior; data are offline in `scripts/data/` (tooltips: reduce `[ S03 …]` notes with `classic_text`). PLAN Х23 (pet revive, demon spell power, pet talents) goes into the hunter and warlock PRs.

Owner asked «на подумать»: hunter pet training (Beast Training) and feeding (Feed Pet) as in Classic — recorded in PLAN «Записано на будущее», not now.

## Open from earlier sessions

- Protection with a shield 0–47% vs two enemies at 10–20 — owner question (loot LOOT-04/05, a solo rule for the Protection AI, or wait).
- Acceptance «worst spec ≥70%» for the warrior — repeat after LOOT-04/05, LOOT-02 and Э9 (owner 2026-12-14).
- Vendor shields (`vendorGear`) carry no block and no shield flag — LOOT-04 replaces them.
