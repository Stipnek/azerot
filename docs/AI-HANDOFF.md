# AI handoff

Contents of the start documents with line ranges: `python3 scripts/doc_toc.py`. Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас» item 1, Э7 next). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-16)

- main = `644f78d` (#144 merged and deployed: shorter session start, plan journal archive, `scripts/doc_toc.py`). Before it `8bcfeac` (#143, Э4б part 2).
- Branch `claude/confident-carson-yjleey` = **PR #145, open, not merged**: Improved Cleave as in Classic — only the Cleave bonus grows, +40/80/120% (`WARRIOR_IMP_CLEAVE` in 220, `rankHit` in 120; the old whole-blow multiplier removed from 240 `talentDmgMul`); test group 20 in `test_warrior_ranks.cjs`; PLAN Х19 closed. Owner 2026-12-16: keep working in this one branch, merge everything together later — merge only on the owner's direct «да».
- Э4б (warrior) is done until items.

## Next

1. Э7 step К2 — pets on Classic bodies, in the same branch. Not started in the code (owner 2026-12-16: «делай только то, что можешь на 100%»). What is known:
   - Bodies (health, mana, armor, stats per level) are in MaNGOS Zero `World/Setup/FullDB/pet_levelstats.sql` (offline, raw.githubusercontent.com works): imp 416, voidwalker 1860, succubus 1863, felhunter 417, hunter pets entry 1 (creature 69 Timber Wolf). Generator: add to `scripts/build_classic_data.py`, output `src/generated/classic-pets.json`.
   - Check before trusting: in the draft the succubus health fell between some levels — read the source rows first.
   - Formulas (mangoszero Pet.cpp `InitStatsForLevel`, StatSystem.cpp): armor = row armor + 2 × agi; AP = 2 × str − 20 (imp: str − 10); melee = (lvl − lvl/4 … lvl + lvl/4) + AP / 14 × attack time; hunter pet ×1.25 happy / ×0.75 unhappy (happiness — a rule 15 question to the owner); warlock pet +15% of the owner's max(fire, shadow) spell damage.
   - Pet spells (Firebolt, Torment, Lash of Pain, Bite…) need `nether.wowhead.com` / `wago.tools`, closed here — ask the owner to open them, or leave spells as they are and record it.
2. Owner question: Protection with a shield wins 0–47% vs two enemies at 10–20 (weak quest one-handers, small block) — raise it through loot (LOOT-04/05), a solo rule for the Protection AI, or wait?

## Open from earlier sessions

- Acceptance «worst spec ≥70% vs two enemies of its level» — the warrior is still below; repeat after LOOT-04/05, LOOT-02 and Э9 (owner 2026-12-14).
- Vendor shields (`vendorGear`) carry no block and no shield flag — LOOT-04 replaces them.
- Э7 (five old classes), К3/К4/К7, Б3 remainder, X17 for other classes — as in PLAN «Сейчас» and «Висящие хвосты».

## Offline data for Э7 (2026-12-16, network session)
- PR #145 is merged (main 38e5256); the "open" note above is stale.
- `scripts/data/classic-class-trainers.json`: trainers of the five classes (mage 5497, rogue 917, hunter 5516, warlock 906, druid 5504; MaNGOS Zero), teach spell → learned spell (792), learned spells per class, pet skill lines (warlock demons and hunter families → spell ids).
- `scripts/data/classic-class-spell-misc.json`: 1137 spells, durations, cast/range indexes, effects (base points, aura, period, trigger) from client tables.
- `scripts/data/classic-pet-spell-tooltips.json`: Wowhead tooltips of all 345 pet spells (K2 needs no network). `scripts/data/classic-class-spell-tooltips.json`: Wowhead tooltips of the 461 class spells that were missing; with what the repo already had, Э7 needs no network. Numbers come from effects (EffectBasePoints+1 … +DieSides); texts in the next network session.
