# BAL-05 / BAL-06 evidence (2026-11-27)

> **Адреса в коде (2026-12-05):** номера строк и файлы `script-05.txt` / `script-06.txt` / `*.edits.json` ниже относятся к дате документа. Сейчас: квесты `QUESTS`, `V56_*`, места `NEWP` — `src/scripts/script-06/260-world-content.js`; враги и бои `ENEMIES`, `ENCOUNTERS` — `src/scripts/script-05/030-enemies-encounters.js`; кривая врагов `ENEMY_CURVE` — `050-enemy-curves.js`; `spawnEnemy` — `110-battle-setup.js`. Манифесты правок запечены в исходники 2026-12-03 ([source-map.md](../../source-map.md)).

Base: main `c56bd95`. Owner decisions 2026-11-27 (OPEN-WORK): BAL-05 the solo rule (one enemy easy, two same-level ≈ half HP without gear, three need gear or levels) at every level; BAL-06 group quests practically impossible with two heroes unless the companion is a strong epic/legendary and the main is levelled and geared, normal with three at the quest level.

Tool: `node scripts/sim_campaign.cjs 30` (engine via `lib_engine_load.cjs`, N = 30 seeds per class, seeds `s*7919+13`). Files:

| File | What |
|---|---|
| [sim-before-2026-11-27.md](sim-before-2026-11-27.md) | main `c56bd95` with its own simulator (feel 1–14, campaign) |
| [feel-before-2026-11-27.md](feel-before-2026-11-27.md) | new simulator, BAL-05 points off: levels 15–60 as on main |
| [group-before-2026-11-27.md](group-before-2026-11-27.md) | new simulator, BAL-06 curve off: group quests as on main |
| [sim-after-2026-11-27.md](sim-after-2026-11-27.md) | this change, all three sections |

## Change

Engine `src/scripts/script-05.zzzzzzzzz-bal05-06-curves.edits.json`, interface `src/scripts/script-06.~~bal05-06.edits.json`.

1. **BAL-05.** `SOLO_ENEMY_CURVE.high` continues the solo multipliers from level 15: HP 1.0, attack 1.3 at 15 → 1.5 at 17 → 1.75 from 20 (linear between points, flat after). The two-enemy cap of solo fights (static solo encounters and goal fights) now applies at every level; before, level-15 quests such as rr_assess, rr_goulash, rr_tools, rr_poach spawned three. Road ambushes were already capped.
2. **BAL-06.** Each group quest (size 3 or 5, not dungeons, not the training ground) gets a **power budget**. Before, the base strength of group-quest enemies differed ~90× (three 430-HP skeletons in Duskwood vs a boss with guards in Elwynn), so one level curve could not fit. Budget = damage the pack deals while it is killed one by one, weakest first (Σ atk_i × HP of enemies 1..i); a lone enemy counts ×0.8 (the whole party hits it). HP and attack are scaled by the same factor so the budget equals `target` (1.3 M base units, same for size 3 and 5), clamped to [0.75, 12]. On top: a level correction (2.7 at 1–6 falling to 1.1 from 16, because the general enemy curve halves early enemies and early kits are thin) and a per-quest correction `tune` (0.84–1.18, Hogger 0.64) found by `sim_campaign.cjs --calibrate`: three heroes of the quest level (main + prot warrior + holy priest, no gear) win the hardest full fight of the quest about 9 times in 10. Goal quests: the fight's average enemy × `packSize` (size of a full goal fight, set by `prepareQuestEnemies`), so the last, smaller goal fight is weaker, not scaled up.
3. `GROUP_ENEMY_CURVE.enabled = false` restores the old group fights; `SOLO_ENEMY_CURVE.high = [[15,1,1]]` the old 15+ solo fights.

## Result (N = 30)

**Solo, two same-level enemies, HP lost (avg of 8 classes):** before 14–47% at 15–60 (most 24–30%), after 25–68%, median ≈ 43%; one enemy still dies in 3.5–5 hits and costs 6–23%. Enemy types differ: Duskwood spiders stay easy (26%), orc grunts are hard (63–68%).

**Group quests at the quest level (47 full fights, 8 main classes):**

| | before | after | target |
|---|---|---|---|
| 2 common heroes (main + better of tank/healer) win | mostly 100%; on target in 5/47 | 0–18%; on target (≤15%) in 42/47 | ≤15% |
| 3 heroes (main + tank + healer) win | 100% everywhere, median main HP lost 3% | 87–100%, on target in 43/47 (misses: worst class below 60%), median main HP lost 16% | ≥80%, worst class ≥60% |
| strong 2: main +2 levels with best gear + legendary (rb 0.20) | 100% | 52–100%, on target 47/47 | ≥50% |
| strong 2 with an epic (rb 0.15) | 100% | 40–100% | (reported) |

Over target for two heroes: fights that are the easiest pack of a goal quest (3 looters, 3 raiders, 3 skeletons: 16–18%), because calibration uses the hardest pack of the quest.

**Campaign path** (section 2; group quests with main + free companion = two heroes): every group quest on the path now fails with two heroes except the last, smaller goal fights. Solo quests 15+ on the real path: 54–100% average wins; db3 (courier + trapper at own level 15) 54% and rr_menace (two orc grunts) 69%, both pulled down by fire mage and druid at 0–5% (see gaps).

## Known gaps and findings (not changed here)

- **Fire mage at 15–18 and cat druid at 15** lose most two-enemy solo fights against strong types (orc grunts, gnoll runts, courier + trapper) — already 0–10% before this change (BAL-03).
- **Protection paladin tanks much worse than Protection warrior**: same party (fire mage + tank + holy priest) vs three Duskwood skeleton mages: 15% wins with a paladin, 60% with a warrior. The simulator uses a warrior tank for every main (AUDIT-01 lists paladin strength as unverified).
- Size-5 group quests (rr_gath, cl_sven15, cl_grave3, cl_stalvan13) use the same three-hero target; whether they should need more heroes is an owner question.
- `foeLine()` (encounter enemy summary in script-06, edited by the enemy-curve-summary and bal04 edits) has no caller in the assembled source; not updated.
- The simulator does not model gear on companions, tavern stars above 1, ambush XP or real play pacing; the arrival levels come from the campaign path.

## Update 2026-11-27 (owner answers)

- **Size-5 group quests need five heroes.** There are four: rr_gath (26), cl_sven15 (32), cl_grave3 (35), cl_stalvan13 (35). `GROUP_ENEMY_CURVE.target[5]` = 2.4 M (size 3: 1.3 M) and the per-quest tune was recalibrated with a full party of five (main + prot warrior + holy priest + fire mage + combat rogue). Result: three heroes win 0–3%, four 6–26%, five 89–91%; main 2 levels above with gear plus legendary tank and healer (three heroes) 91–100%.
- **Deadmines are harder.** `DUNGEON_CURVE.deadmines` multiplies HP and attack of every room (optional Cookie included) by 1.3. Party of five, cleared share (section 4 of sim-after):

| party | 18 | 19 | 20 | 21 | 24+ |
|---|---|---|---|---|---|
| no gear, common companions (before: 69% / 100% / 100%) | 0% | 48% | 89% | 100% | 100% |
| main in the best Deadmines gear | 2% | 64% | 96% | 100% | 100% |
| main geared, rare companions | 16% | 84% | 98% | 100% | 100% |

  Repeat runs for XP above level 21 stay easy (Classic-like: an over-levelled party farms the dungeon). The campaign path now retries the first run at 19 (48%); the simulator treats 20–50% clears as retries and stops only below 20%.
- Developer notes removed from player-facing quest texts (db4, wf_silk, rr_shadow, cl_sven15, cl_emb15, ef_bundle, gather progress, quest-gear reward note).

## Update 2026-11-27, later (ability unlock schedule)

Owner 2026-11-27: every specialization opens its whole kit by own level 30 (test cap; later 50). `ABILITY_UNLOCKS` (script-05, unlock-schedule-30 edit): two core abilities from 1, the rest over 15–30, last at 30; order from the archived unlock table (docs/archive, Opus table C, 2026-11-20); Arms as the integrated warrior (Cleave 20, Execute 24, Slam 30). Shadowform (key talent-state) opens at `KEY_TALENT_LEVEL` = 30 while the cap is 30 (Classic: 31-point talent at 40).

Heroes 15–29 now have fewer abilities, so the balance was remeasured (sim-after is regenerated with the schedule):
- Solo 15+: almost unchanged (two enemies 24–71%, median ≈ 42%). Shadow priest at 15 loses two-enemy fights against strong types (0% vs orc grunts, courier + trapper): only Mind Flay and Shadow Word: Pain until 22, no Shadowform until 30.
- Group quests: per-quest tune recalibrated (0.57–1.18). Full party wins ~90% on average; the worst main class is often warrior (Arms main with Mortal Strike and Rend only until 20) at 30–55%. Two common heroes 0–23%.
- Deadmines: multiplier lowered from 1.3 to 1.15 to keep the same feel: no gear at 19 46%, at 20 86%, main geared + rare companions at 19 88%.
