# AI handoff

Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас» items 0–1, rules 1–14). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-14)

- main = `cea132f`: PR #140 merged on the owner's «да» (review fixes after STAT-01: Б1 channel bar after the win, Б2 skill bar from the start of the fight, Б3 pull test, К5 vendor weapons without damage are not for sale, neutral training browser test waits for the first action). All 34 checks of #140 were green.
- Branch `claude/stat-01-warrior-ranks-1797210506` (Э4, from #140; no PR yet): commit `2638045` — `scripts/lib_reference_gear.cjs` values fighters by Classic white damage with weapons (`R.weapons()`), new report `scripts/sim_player_path.cjs` (Elwynn + Westfall path 1–20 and the Э4/Э7 acceptance). Node 83 of 83.

## Blocked: Classic numbers of rage and energy abilities

- `scripts/build_classic_data.py` takes rank numbers from Wowhead Classic tooltips (`TOOLTIP_URL`, `nether.wowhead.com`). This environment's network refuses that host (and www.wowhead.com, classicdb.ch); the owner cannot change it and will get the data elsewhere.
- The pinned MaNGOS Zero `spell_chain.sql` has no warrior or rogue chains (no 284/285 for Heroic Strike, no 1757 for Sinister Strike). Known: only rank 1 of the 34 warrior abilities (`RESOURCE_SPELLS`, line 755). Needed per ability: every rank's spell id, trainer level and tooltip text.
- Do not fill the numbers by hand or from unsourced repositories (PLAN rule 14).

## Facts found, not done yet

- Skill lists (`script-05/070-ability-progression.js`): warrior, paladin, priest get the Classic trainer abilities at Classic levels; druid, mage, hunter, rogue, warlock still have the old 4–6 abilities with invented levels 23 and 30 (rogue Slice and Dice at 23, Classic 10; Subtlety Eviscerate at 20, Classic 1). This is Э7.
- Warrior rage abilities have invented numbers (Heroic Strike «100% атаки», `010-classes-skills.js:78`; Classic rank 1: +11 damage). This is Э4.
- Mana spells of every class are on Classic trainer ranks (Э2б step 2, 95 abilities).
- Acceptance run (`node scripts/sim_player_path.cjs 10 --only accept`, branch Э4): below 70% — rogue all specs (0–33%), Arms warrior (8–53%), druid Restoration and Balance, Fire mage (25–67%), paladin and priest at some levels 13–16. Hunter and warlock pass at every level. N=10 is noisy.
- Path run (`--only path`, N=5): 0 exceptions, 0 hangs; goal fights always at the most enemies (worst case).
- Pets on old rules (К2, first step of Э7): imp attack ×3.8 at 10 (pet 0.33 in `TRAINING_SHAPE`, `100-neutral-training.js:26`, `110-battle-setup.js:83`), wolf HP 3× the hunter.
- К3: fight levels 2–6 below the Classic quest levels (23 of 53 Elwynn, 13 of 27 Westfall; Hogger 7, Classic 11); group quests won without effort. К4: Elwynn murlocs are Westfall's Murloc Coastrunner (entry 126, Classic 11–13) with an invented «Удар копьём 170%». Both after Э7, before balance.
- К7: the two zones end at 16; check 17–20 with the simulator after Э4.
- Б3 remainder: the group part of `test_quest_pull_browser.py` sometimes never showed «Пулл» in 60 s before the fix (cause not found).

## Next

1. When the owner brings the warrior rank data: add warrior chains to the generator (its own snapshot under `scripts/data/`, with the source), rage abilities on Classic ranks in the engine, tests; acceptance by `sim_player_path.cjs`; PR of the Э4 branch.
2. Then Э5/Э6 per PLAN, Э7 (pets first, then trainer lists and numbers of the five old classes).
