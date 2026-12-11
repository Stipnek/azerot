# SLOT-01 PR 2: solo enemy attack in the reference gear of the level (2026-12-11)

Branch `claude/brave-curie-j21ct5` (base main `f771f11`, on top of SLOT-01 PR 1 `a1009dd`/`9aa2857`). Not merged, not live.

## Owner decisions this follows

- SLOT-01 row (owner 2026-12-10/11): items keep real Classic numbers; enemies are tuned with the simulators so a hero in a full set of the level meets the intended difficulty; numbers before/after in the PR.
- Reference «full set of the level» (owner 2026-12-11): the best items a hero of that class can really get in the game at that level — LOOT-01 quest rewards + vendor; empty slots stay empty; retune after LOOT-03/04/05.
- Intended difficulty: BAL-04/05 (one enemy dies in 3–5 hits; two enemies of the hero's level ≈ half HP and stay winnable; three need gear or levels).

## What changed

- `src/scripts/script-05/050-enemy-curves.js`: solo attack multiplier (`SOLO_ENEMY_CURVE.atk` levels 6–14 and `.high` from 15). HP multipliers, group curve, dungeon curve, `SOLO_MAX_ENEMIES` unchanged.

| level | 1–5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 17 | 20 | 25 | 30 | 35+ |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| before | 1.2 / 2.2 / 2.3 / 2.3 / 2.3 | 2.3 | 2.2 | 2.2 | 2.2 | 2.2 | 2.0 | 1.9 | 1.9 | 1.9 | 1.30 | 1.50 | 1.75 | 1.75 | 1.75 | 1.75 |
| after | unchanged | 2.65 | 3.4 | 3.2 | 2.75 | 2.65 | 2.9 | 2.9 | 2.6 | 2.4 | 2.4 | 2.5 | 2.6 | 3.0 | 3.1 | 3.2 |

- `scripts/lib_reference_gear.cjs` (new): the reference set per class, spec and level, built from the runtime catalogue (`gearItems`, `QUEST_DATA` loot) with the game's own wear rules (`equipGear`: class proficiency, required level, dual wield, two-hand vs off hand). A quest reward counts from the quest's encounter level, one item per choice, fixed rewards once; vendor white gear from its required level (two copies for dual wield); the PLAY-18 starter set. Not included: Deadmines boss items (LOOT-03 will replace them), random world drops (LOOT-05), old azerot quest-profile items. The set is the local maximum of `atk × hp / (1 − armor)` (heal for healers) of `heroStats`. Examples: warrior L10 armour 420, strength 5, stamina 1 (starter: 8/1/1); L20 916/11/7; L30 1395, strength 34, stamina 29; mage L20 armour 127, intellect 10, stamina 6.
- `scripts/sim_campaign.cjs`, `sim_early.cjs`, `sim_tank.cjs`: `--ref-gear` puts the main hero in the reference set; `sim_campaign` also takes `FEEL_LEVELS` and `FEEL_MOBS` env for one-level runs.

## How the values were chosen

Per level, bisection on the attack multiplier with `sim_campaign.cjs --only feel --ref-gear` (N=24, both zone enemies of the level): the highest attack at which the average HP lost against two enemies is ≤ 50% **and** the worst class still wins ≥ 75%. Then smoothed and checked against the real quest path (`--only campaign`):

- Levels 1–5 are left as they were: there the reference set is almost the starter set, and the first candidate (attack up to 1.8 at level 1) made the new-player browser path lose tutorial fights (priest vs wolves, druid ambush). The two-enemy fights at 1–5 stay below half HP as before (pocket game: the tutorial must stay safe).
- 13–17 lowered from the bisection values (2.95 → 2.6 at 13, 3.36 → 2.4 at 15): the real path arrives in Redridge one level below its quests (rr_gnolls: hero 15, enemies 16) and the first candidate left the mage at 35% there; two trappers at 13 left the priest at 5%.
- 9 lowered to 2.75 (priest vs two thieves 65% → 93%).
- orcGrunt was ignored at 16/18 (in the simulator it stands in for level-16/18 enemies, in the game it appears solo only in `rr_menace` at 21) — see open questions.

## Before / after: two enemies of the hero's level (sim_campaign --only feel, N=40, average HP lost over 8 classes and the worst class's win rate; * = outside the BAL target)

Summary (median HP lost against two enemies; number of rows where the worst class wins < 70%):

| | 1–5 | 6–14 | 15–60 |
|---|---|---|---|
| before, starter set (what BAL-04/05 measured) | 40%, 2/10 | 43%, 0/18 | 34%, 1/25 |
| before, reference gear (the game after SLOT-01 PR 1 without this PR) | 38%, 1/10 | 35%, 0/18 | 26%, 0/25 |
| **after, reference gear** | 38%, 1/10 | **47%**, 0/18 | **46%**, 2/25 |
| after, starter set only (a player who wears nothing new) | 40%, 2/10 | 58%, 6/18 | 60%, 13/25 |

The last row is the price of the owner's choice: a hero who does not put on quest rewards and vendor gear now loses more often (warrior in the starter set vs two gnoll runts at 20: 20% wins; vs two skeletons at 25–30: 10–15%). That is the BAL-05 intent («the reason to buy gear»), but it is a real change for players.

| lvl | enemy | before: starter set | before: reference gear | after: reference gear | after: starter set |
|---|---|---|---|---|---|
| 1 | wolf | 31% * (worst warrior 100%) | 30% * (worst warrior 100%) | 30% * (worst warrior 100%) | 31% * (worst warrior 100%) |
| 1 | thief | 39% * (worst warrior 100%) | 38% * (worst warrior 100%) | 38% * (worst warrior 100%) | 39% * (worst warrior 100%) |
| 2 | kobold | 37% * (worst warrior 100%) | 35% * (worst warrior 100%) | 35% * (worst warrior 100%) | 37% * (worst warrior 100%) |
| 2 | wolf | 50% (worst warrior 100%) | 47% (worst warrior 100%) | 47% (worst warrior 100%) | 50% (worst warrior 100%) |
| 3 | kobold | 39% * (worst warrior 100%) | 36% * (worst warrior 100%) | 36% * (worst warrior 100%) | 39% * (worst warrior 100%) |
| 3 | boar | 57% (worst warrior 95%) | 52% (worst mage 98%) | 52% (worst mage 98%) | 57% (worst warrior 95%) |
| 4 | kobold | 40% * (worst warrior 100%) | 36% * (worst warrior 100%) | 36% * (worst warrior 100%) | 40% * (worst warrior 100%) |
| 4 | thief | 63% * (worst warrior 65%) | 56% (worst warrior 100%) | 56% (worst warrior 100%) | 63% * (worst warrior 65%) |
| 5 | kobold | 39% * (worst warrior 100%) | 32% * (worst warrior 100%) | 32% * (worst warrior 100%) | 39% * (worst warrior 100%) |
| 5 | gnollRunt | 86% * (worst warrior 0%) | 76% * (worst warrior 50%) | 76% * (worst warrior 50%) | 86% * (worst warrior 0%) |
| 6 | murloc | 49% (worst warrior 100%) | 41% (worst warrior 100%) | 47% (worst warrior 100%) | 56% (worst warrior 98%) |
| 6 | boar | 55% (worst warrior 100%) | 46% (worst warrior 100%) | 52% (worst warrior 100%) | 63% (worst warrior 93%) |
| 7 | murloc | 44% (worst warrior 100%) | 35% * (worst warrior 100%) | 54% (worst priest 98%) | 67% * (worst hunter 85%) |
| 7 | kobold | 35% * (worst warrior 100%) | 28% * (worst warrior 100%) | 43% (worst warrior 100%) | 54% (worst hunter 95%) |
| 8 | murloc | 41% (worst warrior 100%) | 32% * (worst warrior 100%) | 48% (worst priest 90%) | 61% (worst priest 70%) |
| 8 | wolf | 39% * (worst warrior 100%) | 31% * (worst warrior 100%) | 46% (worst priest 85%) | 58% * (worst priest 35%) |
| 9 | thief | 47% (worst warrior 100%) | 38% * (worst warrior 100%) | 47% (worst priest 93%) | 60% * (worst priest 55%) |
| 9 | murloc | 39% * (worst warrior 100%) | 31% * (worst warrior 100%) | 39% * (worst warrior 100%) | 49% (worst warrior 98%) |
| 10 | goretusk | 42% (worst warrior 100%) | 35% * (worst warrior 100%) | 41% (worst warrior 100%) | 50% (worst hunter 95%) |
| 10 | gnollRunt | 60% (worst warrior 85%) | 50% (worst warrior 100%) | 59% (worst hunter 85%) | 69% * (worst warrior 20%) |
| 11 | looter | 44% (worst warrior 100%) | 36% * (worst warrior 100%) | 51% (worst warrior 100%) | 62% * (worst priest 63%) |
| 11 | harvester | 42% (worst warrior 100%) | 35% * (worst warrior 100%) | 48% (worst warrior 100%) | 55% * (worst warrior 53%) |
| 12 | looter | 41% (worst warrior 100%) | 34% * (worst warrior 100%) | 49% (worst warrior 100%) | 59% (worst priest 93%) |
| 12 | gnollMiner | 39% * (worst warrior 100%) | 31% * (worst warrior 100%) | 45% (worst warrior 100%) | 56% (worst warrior 95%) |
| 13 | murlocWarrior | 43% (worst warrior 100%) | 35% * (worst warrior 100%) | 46% (worst warrior 100%) | 57% (worst warrior 98%) |
| 13 | looter | 39% * (worst warrior 100%) | 31% * (worst warrior 100%) | 42% (worst warrior 100%) | 53% (worst warrior 100%) |
| 14 | murlocWarrior | 43% (worst warrior 100%) | 33% * (worst warrior 100%) | 39% * (worst warrior 100%) | 51% (worst warrior 100%) |
| 14 | pillager | 55% (worst warrior 80%) | 42% (worst warrior 100%) | 51% (worst hunter 85%) | 66% * (worst warrior 35%) |
| 15 | gnollMiner | 27% * (worst warrior 100%) | 20% * (worst warrior 100%) | 35% * (worst warrior 100%) | 46% (worst warrior 100%) |
| 15 | tarantula | 29% * (worst warrior 100%) | 21% * (worst warrior 100%) | 37% * (worst warrior 100%) | 49% (worst hunter 98%) |
| 16 | orcGrunt | 54% (worst warrior 90%) | 41% (worst warrior 100%) | 68% * (worst druid 30%) | 78% * (worst druid 0%) |
| 16 | murlocWarrior | 34% * (worst warrior 100%) | 26% * (worst warrior 100%) | 42% (worst warrior 100%) | 55% (worst hunter 80%) |
| 17 | gnollRunt | 42% (worst warrior 100%) | 32% * (worst warrior 100%) | 50% (worst hunter 93%) | 64% * (worst warrior 45%) |
| 17 | tarantula | 33% * (worst warrior 100%) | 24% * (worst warrior 100%) | 38% * (worst warrior 100%) | 51% (worst hunter 98%) |
| 18 | orcGrunt | 60% * (worst warrior 33%) | 47% (worst warrior 100%) | 70% * (worst druid 20%) | 78% * (worst warrior 0%) |
| 18 | gnollMiner | 33% * (worst warrior 100%) | 24% * (worst warrior 100%) | 36% * (worst warrior 100%) | 48% (worst warrior 83%) |
| 20 | dw_spider | 21% * (worst warrior 100%) | 15% * (worst warrior 100%) | 23% * (worst warrior 100%) | 33% * (worst warrior 100%) |
| 20 | gnollRunt | 52% (worst hunter 95%) | 41% (worst warrior 100%) | 57% (worst hunter 73%) | 70% * (worst warrior 20%) |
| 21 | dw_wolf | 34% * (worst warrior 100%) | 25% * (worst warrior 100%) | 36% * (worst warrior 100%) | 48% (worst warrior 100%) |
| 21 | murlocWarrior | 46% (worst warrior 100%) | 34% * (worst warrior 100%) | 49% (worst warrior 100%) | 66% * (worst hunter 40%) |
| 23 | gnollMiner | 38% * (worst warrior 100%) | 30% * (worst warrior 100%) | 47% (worst warrior 100%) | 60% * (worst warrior 65%) |
| 23 | dw_spider | 22% * (worst warrior 100%) | 16% * (worst warrior 100%) | 27% * (worst warrior 100%) | 37% * (worst warrior 100%) |
| 25 | dw_wolf | 34% * (worst warrior 100%) | 25% * (worst warrior 100%) | 41% (worst warrior 100%) | 56% (worst warrior 83%) |
| 25 | dw_skeleton | 42% (worst warrior 100%) | 31% * (worst warrior 100%) | 54% (worst hunter 78%) | 68% * (worst warrior 15%) |
| 28 | dw_spider | 22% * (worst warrior 100%) | 16% * (worst warrior 100%) | 27% * (worst warrior 100%) | 39% * (worst warrior 98%) |
| 28 | dw_skeleton | 42% (worst warrior 100%) | 31% * (worst warrior 100%) | 54% (worst hunter 78%) | 69% * (worst warrior 10%) |
| 30 | dw_wolf | 36% * (worst warrior 100%) | 27% * (worst warrior 100%) | 46% (worst warrior 100%) | 61% * (worst warrior 65%) |
| 30 | dw_skeleton | 39% * (worst warrior 100%) | 29% * (worst warrior 100%) | 51% (worst hunter 88%) | 68% * (worst warrior 15%) |
| 35 | dw_spider | 23% * (worst warrior 100%) | 16% * (worst warrior 100%) | 32% * (worst warrior 100%) | 43% (worst warrior 78%) |
| 35 | dw_wolf | 35% * (worst warrior 100%) | 27% * (worst warrior 100%) | 47% (worst priest 98%) | 62% * (worst warrior 57%) |
| 40 | dw_wolf | 34% * (worst warrior 100%) | 26% * (worst warrior 100%) | 47% (worst warrior 100%) | 60% * (worst warrior 63%) |
| 50 | dw_skeleton | 36% * (worst warrior 100%) | 28% * (worst warrior 100%) | 51% (worst mage 80%) | 61% * (worst warrior 23%) |
| 60 | dw_spider | 21% * (worst warrior 100%) | 18% * (worst warrior 100%) | 34% * (worst warrior 100%) | 41% (worst warrior 83%) |

## Before / after: the real quest path (sim_campaign --only campaign, N=20; solo fights only; win avg, worst class, HP lost avg)

The path still ends at 17 in both runs (group quests with main + one free companion and the Deadmines are not won — unchanged, pre-existing: BAL-06, LOOT-03).

| quest | own lvl | enemies | before: starter win (worst), HP lost | after: reference gear | after: starter set |
|---|---|---|---|---|---|
| kobold_camp | 1/1 | kobold, kobold ×2 fights | 100% (warrior 100%), 25% | 100% (warrior 100%), 24% | 100% (warrior 100%), 25% |
| thieves | 2/2 | thief, thief ×2 fights | 100% (warrior 100%), 29% | 100% (warrior 100%), 28% | 100% (warrior 100%), 29% |
| wolves | 3/3 | wolf, wolf ×2 fights | 100% (warrior 100%), 20% | 100% (warrior 100%), 18% | 100% (warrior 100%), 20% |
| echo_scout | 3/3 | kobold, kobold ×3 fights | 100% (warrior 100%), 28% | 100% (warrior 100%), 26% | 100% (warrior 100%), 28% |
| echo_raid | 4/4 | kobold, kobold ×2 fights | 100% (warrior 100%), 22% | 100% (warrior 100%), 20% | 100% (warrior 100%), 22% |
| echo_raid | 4/4 | thief, thief | 100% (warrior 100%), 36% | 100% (warrior 100%), 32% | 100% (warrior 100%), 36% |
| fargo | 5/5 | kobold, kobold ×3 fights | 100% (warrior 100%), 24% | 100% (warrior 100%), 20% | 100% (warrior 100%), 24% |
| necklace | 6/6 | boar, boar ×2 fights | 100% (warrior 100%), 23% | 100% (warrior 100%), 19% | 100% (warrior 100%), 23% |
| pie | 6/6 | boar, boar ×2 fights | 100% (warrior 100%), 23% | 100% (warrior 100%), 19% | 100% (warrior 100%), 23% |
| gold_dust | 6/6 | kobold, kobold ×2 fights | 100% (warrior 100%), 25% | 100% (warrior 100%), 20% | 100% (warrior 100%), 25% |
| gold_dust | 6/6 | thief, thief | 100% (warrior 100%), 38% | 100% (warrior 100%), 32% | 100% (warrior 100%), 38% |
| jasper | 7/7 | kobold, kobold ×3 fights | 100% (warrior 100%), 17% | 100% (warrior 100%), 13% | 100% (warrior 100%), 17% |
| ef_candles | 8/8 | kobold, kobold ×4 fights | 100% (warrior 100%), 25% | 100% (warrior 100%), 31% | 100% (warrior 100%), 39% |
| ef_kelp | 8/8 | murloc, murloc ×2 fights | 100% (warrior 100%), 32% | 100% (warrior 100%), 39% | 98% (warrior 95%), 50% |
| ef_linen | 9/9 | thief, thief ×3 fights | 100% (warrior 100%), 48% | 98% (priest 85%), 47% | 93% (priest 50%), 61% |
| ef_bounty | 9/9 | murloc, murloc ×4 fights | 99% (warrior 95%), 50% | 98% (priest 90%), 50% | 89% (priest 60%), 62% |
| ef_frontier | 9/9 | wolf, wolf ×4 fights | 100% (warrior 100%), 50% | 98% (priest 85%), 49% | 89% (priest 25%), 63% |
| ef_frontier | 10/9 | v56_bear, v56_bear ×2 fights | 100% (warrior 100%), 39% | 100% (warrior 100%), 38% | 100% (warrior 100%), 46% |
| wf_heirloom | 10/10 | gnollRunt, gnollRunt ×3 fights | 99% (warrior 90%), 59% | 98% (warrior 95%), 58% | 84% (warrior 15%), 67% |
| wf_heirloom | 10/10 | wolf, wolf | 100% (warrior 100%), 34% | 100% (warrior 100%), 32% | 100% (warrior 100%), 39% |
| wf_pie | 10/10 | goretusk, goretusk ×2 fights | 100% (warrior 100%), 42% | 100% (warrior 100%), 40% | 100% (warrior 100%), 50% |
| wf_pie | 11/10 | goretusk, goretusk ×2 fights | 100% (warrior 100%), 34% | 100% (warrior 100%), 32% | 100% (warrior 100%), 40% |
| wf_killing | 11/11 | harvester, harvester ×4 fights | 100% (warrior 100%), 41% | 100% (warrior 100%), 48% | 92% (warrior 55%), 55% |
| wf_militia1 | 12/12 | looter, looter ×4 fights | 100% (warrior 100%), 36% | 100% (warrior 100%), 40% | 100% (warrior 100%), 51% |
| wf_patrol | 12/12 | gnollRunt, gnollRunt | 100% (warrior 100%), 51% | 98% (mage 90%), 61% | 76% (warrior 25%), 70% |
| wf_patrol | 12/12 | gnollRunt, gnollMiner | 100% (warrior 100%), 45% | 99% (mage 90%), 53% | 93% (warrior 60%), 66% |
| wf_patrol | 12/12 | gnollMiner, gnollMiner | 100% (warrior 100%), 39% | 100% (warrior 100%), 45% | 99% (warrior 90%), 56% |
| wf_patrol | 12/12 | wolf, wolf | 100% (warrior 100%), 28% | 100% (warrior 100%), 32% | 100% (warrior 100%), 41% |
| wf_stew2 | 13/13 | vulture, vulture | 100% (warrior 100%), 35% | 100% (warrior 100%), 38% | 100% (warrior 100%), 51% |
| wf_stew2 | 13/13 | vulture, goretusk | 100% (warrior 100%), 30% | 100% (warrior 100%), 33% | 100% (warrior 100%), 43% |
| wf_stew2 | 13/13 | goretusk, goretusk | 100% (warrior 100%), 28% | 100% (warrior 100%), 32% | 100% (warrior 100%), 41% |
| wf_stew2 | 13/13 | murloc, murloc | 100% (warrior 100%), 24% | 100% (warrior 100%), 27% | 100% (warrior 100%), 35% |
| wf_bandanas | 13/13 | looter, looter | 100% (warrior 100%), 40% | 100% (warrior 100%), 42% | 100% (warrior 100%), 53% |
| wf_bandanas | 13/13 | looter, trapper | 100% (warrior 100%), 44% | 99% (mage 95%), 48% | 96% (druid 85%), 58% |
| wf_bandanas | 13/13 | trapper, trapper | 98% (druid 90%), 60% | 84% (mage 50%), 66% | 59% (priest 0%), 77% |
| wf_bandanas | 13/13 | thief, thief | 100% (warrior 100%), 34% | 100% (warrior 100%), 33% | 100% (warrior 100%), 44% |
| wf_coast1 | 14/14 | murlocWarrior, murlocWarrior | 100% (warrior 100%), 35% | 100% (warrior 100%), 33% | 100% (warrior 100%), 45% |
| wf_coast1 | 14/14 | murlocWarrior, murloc | 100% (warrior 100%), 30% | 100% (warrior 100%), 29% | 100% (warrior 100%), 38% |
| wf_coast1 | 14/14 | murloc, murloc | 100% (warrior 100%), 22% | 100% (warrior 100%), 21% | 100% (warrior 100%), 30% |
| wf_coast1 | 14/14 | murlocShaman, murlocShaman | 100% (warrior 100%), 30% | 100% (warrior 100%), 38% | 99% (priest 95%), 41% |
| wf_sander4 | 15/15 | pillager, pillager | 100% (warrior 100%), 42% | 100% (warrior 100%), 38% | 98% (warrior 80%), 50% |
| wf_sander4 | 15/15 | pillager, thief | 100% (warrior 100%), 34% | 100% (warrior 100%), 31% | 100% (warrior 100%), 42% |
| wf_sander4 | 15/15 | thief, thief ×2 fights | 100% (warrior 100%), 25% | 100% (warrior 100%), 21% | 100% (warrior 100%), 29% |
| rr_gnolls | 15/15 | gnollRunt, gnollRunt | 99% (warrior 95%), 50% | 87% (hunter 70%), 63% | 59% (warrior 15%), 74% |
| rr_gnolls | 15/15 | gnollRunt, gnollMiner | 100% (warrior 100%), 46% | 93% (hunter 75%), 57% | 69% (warrior 5%), 70% |
| rr_gnolls | 15/15 | gnollMiner, gnollMiner ×2 fights | 100% (warrior 100%), 39% | 99% (hunter 95%), 46% | 89% (warrior 50%), 62% |
| rr_tools | 15/15 | murlocWarrior, murlocWarrior ×3 fights | 100% (warrior 100%), 45% | 97% (hunter 85%), 56% | 76% (warrior 25%), 69% |
| rr_tools | 15/15 | murloc, murloc | 100% (warrior 100%), 31% | 100% (warrior 100%), 37% | 99% (rogue 95%), 50% |
| rr_assess | 16/16 | gnollMiner, gnollMiner ×4 fights | 100% (warrior 100%), 41% | 99% (hunter 95%), 48% | 88% (warrior 40%), 62% |

## Group quests and dungeons

Not retuned: the group curve (`GROUP_ENEMY_CURVE`) and the Deadmines curve are separate from the solo curve. The battle fingerprint `scripts/fixtures/arms-proto-flagoff-baseline.json` (group and dungeon fights) is unchanged: `test_arms_proto.cjs` passes without regenerating it.

With the main hero in the reference gear (`sim_campaign --only group --ref-gear`, N=12): full parties on target 40/43 (before 39/43); strong short party with a legendary companion 43/43 (43/43); but the short party (main + one companion) wins ≤ 15% in only 7/43 full fights (before 17/43): a geared main makes group quests easier with two heroes. Not changed here — open question.

## Tests changed and why

- `test_warrior_tank.cjs`: the «Protection levels alone» check (two enemies at 10/14/20, ≥ 70% wins) now runs in the reference gear (the owner's reference), not the starter set (11/30 wins at 20 in the starter set after the retune).
- `test_warrior_talents_weapons.cjs`, `test_warrior_31_60.cjs`, `test_priest_14_40.cjs`: ability-mechanics scenarios built on synthetic solo fights; they now pin the earlier solo attack via `scripts/lib_legacy_solo_curve.cjs` so the scenarios stay as designed (harder enemies changed which abilities the AI reached: Improved Hamstring root, Shield Bash silence, Berserker Rage below 60 rage, Greater Heal). Mechanics unchanged.
- `test_priest_mind_control.cjs`: the check «only enemies hit the controlled one» took the held enemy before the step; with harder hits the priest now often releases control in its own turn (wounded < 35%, documented in `225-priest-classic.js`) and then attacks it, as designed. The check now counts only steps that end still holding. Engine unchanged (`120-battle-core.js` already gives 0 damage from heroes to a held enemy).
- `scripts/fixtures/class-rules-known.json` (id **SLOT01-PR2**): the class-rule probe fights are synthetic solo fights, so the retune changed them. 21 known violations no longer occur (emergency abilities are now used: Desperate Prayer, Lesser/Flash Heal, Holy Nova, Blessing of Protection, Lay on Hands, Divine Protection; area abilities against three enemies). 4 new ones listed: `aoe-once:companion:warrior:fury:30:thunder` (Thunder Clap once per long fight vs three), `stun:Лик смерти` (0.58 skipped enemy turns per stun), `cast:main:paladin:20:bprot`, `cast:main:priest:23:pheal` (never cast in the probe at that level). These are AI-choice findings to look at with the class work, not caused by new code.
- `scripts/test_new_player_path_browser.py`: the equipment check looked for the old «Надето» label; since the 1.12 CharacterFrame (SLOT-01 PR 1) it checks that the starter chest/legs/feet/main hand are in their slots and names are shown.

## Checks run (2026-12-11)

- All 64 `scripts/test_*.cjs`: pass. `scripts/check_source_edits.py`: pass.
- Browser (Chromium, synthetic saves, `preview/` build): `test_new_player_path_browser.py` all 8 classes to level 10 — no lost tutorial fight; the warlock run twice hit a 30 s click timeout on a map quest button (`wolves`, then `threat`), a third run passed: flaky map click, not a fight. `test_combined_preview.py`, `test_equipment_browser.py`: pass.
- Not done: real-device play; levels 18+ along the real path (the simulated path stops at 17); group-quest recalibration.

## Owner answers (2026-12-11)

1. Players who wear nothing new: **keep** (BAL-05: gear is the reason to dress).
2. `rr_menace`: **as in Classic** — Classic «Blackrock Menace» (quest 20, level 21, required 18): 10 Battleworn Axes from ordinary Blackrock orcs, pulled one at a time. The goal fight now starts with **one** orc (`QUEST_ONE_AT_A_TIME` in `script-06/030-quest-progress.js`), more only with the pull button. One orc in the reference set: 23% HP lost, win 100% (was two at once: 75% HP lost, druid 3%). Other quests keep 1–3 random enemies.
3. Group quests: recalibrate **after LOOT-03/04/05**.
4. Window: shirt and tabard frames **removed** (wrist moves up to the sixth place of the left column); weapon names stay in the tooltip.

Later checks: all 64 node tests pass; browser `test_equipment_browser.py`, `test_combined_preview.py` pass; `test_quest_loot_browser.py` timed out once at the Morbent Fel turn-in save (line 96) and passed on the rerun (flaky, not investigated).
