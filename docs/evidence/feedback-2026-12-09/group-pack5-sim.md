# Group goal quests: 3 → 5 enemies per fight (2026-12-09)

`node scripts/sim_campaign.cjs 30 --only group`, section 3. Before: `GROUP_PACK=3` (earlier game). After: 5 enemies, cl_worgen3 tune 0.89 → 0.82. Quest graph fixture regenerated (Night Watch 15+15 → 10+10, 20 → 10).

## Before (GROUP_PACK=3)

## 3. Group quests at the quest level (BAL-06; avg win over 8 main classes, worst class; main HP lost avg for the full party; * = outside target)

Size 3: full = 3 heroes, short = 2. Size 5: full = 5 heroes, short = 3, four = 4. Strong short: main 2 levels above with gear, companions legendary (rb 0.20) or epic (0.15).

| quest | size | lvl | enemies per fight | short: win | four: win | full: win (worst) | full: HP lost | strong short, legendary: win | strong short, epic: win |
|---|---|---|---|---|---|---|---|---|---|
| garrick | 3 | 3 | garrick, thief, thief | 0% | — | 96% (warrior 73%) | 16% | 83% | 78% |
| goldtooth | 3 | 5 | goldtooth, kobold, kobold | 0% | — | 87% * (warrior 20%) | 27% | 99% | 97% |
| gnolls | 3 | 6 | gnollBrute, gnollBrute, gnollMystic | 9% | — | 100% (warrior 100%) | 8% | 100% | 100% |
| princess | 3 | 6 | princess, boar, boar | 0% | — | 100% (druid 97%) | 4% | 100% | 100% |
| hogger | 3 | 7 | hogger | 11% | — | 75% * (mage 23%) | 84% | 97% | 98% |
| manhunt | 3 | 7 | pirate, pirate, pirate | 13% | — | 100% (warrior 100%) | 9% | 100% | 100% |
| wf_militia2 | 3 | 13 | moonChief, looter, trapper | 4% | — | 100% (warrior 100%) | 4% | 100% | 99% |
| wf_coast2 | 3 | 14 | brack, murlocWarrior, murlocShaman | 5% | — | 100% (warrior 100%) | 3% | 99% | 98% |
| rr_fangore | 3 | 16 | fangore, gnollRunt, gnollMiner | 10% | — | 99% (warrior 93%) | 8% | 100% | 100% |
| db4 | 3 | 17 | defiasCaptain, pillager, trapper | 12% | — | 99% (mage 93%) | 5% | 100% | 100% |
| rr_morganth | 3 | 17 | morganth, shadowServant, shadowServant | 21% * | — | 99% (warrior 93%) | 29% | 100% | 100% |
| rr_tharil | 3 | 17 | tharilzun, orcGrunt, orcGrunt | 25% * | — | 99% (warrior 90%) | 40% | 100% | 100% |
| wf_militia3 | 3 | 17 | looter, looter, looter | 75% * | — | 100% (warrior 100%) | 3% | 100% | 100% |
| wf_militia3 | 3 | 17 | trapper, trapper, trapper | 33% * | — | 100% (warrior 100%) | 9% | 100% | 100% |
| wf_militia3 | 3 | 17 | pillager, pillager, pillager | 77% * | — | 100% (warrior 100%) | 1% | 100% | 100% |
| wf_militia3 | 3 | 17 | pillager, pillager (last, smaller fight) | 100% | — | 100% (warrior 100%) | 1% | 100% | 100% |
| wf_silk | 3 | 17 | pillager, pillager, pillager | 23% * | — | 100% (warrior 100%) | 2% | 100% | 100% |
| wf_silk | 3 | 17 | pillager (last, smaller fight) | 100% | — | 100% (warrior 100%) | 2% | 100% | 100% |
| rr_howler | 3 | 21 | v56_howler | 70% * | — | 100% (mage 97%) | 5% | 100% | 100% |
| rr_shadow | 3 | 23 | orcGrunt, orcGrunt, orcGrunt | 23% * | — | 100% (hunter 97%) | 5% | 100% | 100% |
| cl_emb7 | 3 | 24 | dw_skeleton, dw_skeleton, dw_skeleton | 25% * | — | 100% (hunter 97%) | 3% | 100% | 100% |
| cl_emb7 | 3 | 24 | dw_skeleton, dw_skeleton (last, smaller fight) | 100% | — | 100% (warrior 100%) | 3% | 100% | 100% |
| cl_watch1 | 3 | 24 | v56_skw, v56_skw, v56_skw | 71% * | — | 100% (hunter 97%) | 2% | 100% | 100% |
| cl_watch1 | 3 | 24 | v56_skw, v56_skw, v56_skm | 66% * | — | 100% (warrior 100%) | 4% | 100% | 100% |
| cl_watch1 | 3 | 24 | v56_skm, v56_skm, v56_skm | 10% | — | 92% (warrior 70%) | 39% | 99% | 96% |
| cl_watch1 | 3 | 24 | v56_skm, v56_skm (last, smaller fight) | 92% | — | 100% (warrior 100%) | 12% | 100% | 100% |
| cl_stars3 | 3 | 25 | v56_insane | 55% * | — | 98% (mage 93%) | 9% | 100% | 100% |
| cl_totem | 3 | 25 | dw_ghoul, dw_ghoul, dw_ghoul | 15% | — | 100% (hunter 97%) | 4% | 100% | 100% |
| cl_totem | 3 | 25 | dw_ghoul, dw_skeleton, dw_skeleton | 23% * | — | 100% (hunter 97%) | 4% | 100% | 100% |
| cl_totem | 3 | 25 | dw_skeleton, dw_skeleton, dw_skeleton | 24% * | — | 100% (hunter 97%) | 4% | 100% | 100% |
| cl_totem | 3 | 25 | dw_skeleton, dw_skeleton, dw_spider | 43% * | — | 100% (warrior 100%) | 3% | 100% | 100% |
| cl_totem | 3 | 25 | dw_spider, dw_spider, dw_spider | 68% * | — | 100% (warrior 100%) | 2% | 100% | 100% |
| cl_totem | 3 | 25 | dw_spider (last, smaller fight) | 100% | — | 100% (warrior 100%) | 2% | 100% | 100% |
| cl_watch2 | 3 | 26 | v56_fiend, v56_fiend, v56_fiend | 23% * | — | 100% (hunter 97%) | 4% | 100% | 100% |
| cl_watch2 | 3 | 26 | v56_fiend, v56_horror, v56_horror | 23% * | — | 100% (hunter 97%) | 4% | 100% | 100% |
| cl_watch2 | 3 | 26 | v56_horror, v56_horror, v56_horror | 23% * | — | 100% (hunter 97%) | 4% | 100% | 100% |
| cl_watch2 | 3 | 26 | v56_horror, v56_horror (last, smaller fight) | 100% | — | 100% (warrior 100%) | 3% | 100% | 100% |
| rr_gath | 5 | 26 | v56_gath | 9% | 84% | 100% (warrior 100%) | 51% | 100% | 100% |
| cl_emb9 | 3 | 27 | dw_ghoul, dw_ghoul, dw_ghoul | 15% | — | 99% (hunter 93%) | 5% | 100% | 100% |
| cl_emb9 | 3 | 27 | dw_ghoul (last, smaller fight) | 100% | — | 100% (warrior 100%) | 3% | 100% | 100% |
| cl_sven8 | 3 | 28 | v56_raider, v56_raider, v56_raider | 85% * | — | 100% (hunter 97%) | 2% | 100% | 100% |
| cl_sven8 | 3 | 28 | v56_healer, v56_healer, v56_healer | 9% | — | 90% * (mage 57%) | 39% | 100% | 96% |
| cl_sven8 | 3 | 28 | v56_warder, v56_warder, v56_warder | 85% * | — | 100% (hunter 97%) | 2% | 100% | 100% |
| cl_worgen1 | 3 | 28 | v56_weaver, v56_weaver, v56_weaver | 22% * | — | 98% (hunter 90%) | 9% | 99% | 99% |
| cl_worgen2 | 3 | 29 | v56_runner, v56_runner, v56_runner | 23% * | — | 98% (hunter 90%) | 9% | 99% | 98% |
| cl_emb10 | 3 | 30 | dw_ogre | 63% * | — | 99% (mage 93%) | 36% | 100% | 100% |
| cl_emb15 | 3 | 30 | v56_eliza | 11% | — | 76% * (warrior 40%) | 56% | 100% | 100% |
| cl_stars4 | 3 | 30 | v56_zzarc | 58% * | — | 97% (mage 80%) | 42% | 100% | 100% |
| cl_watch3 | 3 | 30 | v56_plague, v56_plague, v56_plague | 10% | — | 100% (warrior 100%) | 5% | 97% | 95% |
| cl_watch3 | 3 | 30 | v56_plague (last, smaller fight) | 100% | — | 100% (warrior 100%) | 2% | 100% | 100% |
| cl_worgen3 | 3 | 31 | v56_fang, v56_fang, v56_fang | 9% | — | 100% (warrior 100%) | 7% | 96% | 95% |
| cl_worgen3 | 3 | 31 | v56_fang, v56_fang, v56_tainted | 19% * | — | 100% (warrior 100%) | 6% | 100% | 100% |
| cl_worgen3 | 3 | 31 | v56_tainted, v56_tainted, v56_tainted | 0% | — | 84% * (mage 53%) | 41% | 98% | 95% |
| cl_worgen3 | 3 | 31 | v56_tainted (last, smaller fight) | 100% | — | 100% (warrior 100%) | 7% | 100% | 100% |
| cl_sven15 | 5 | 32 | v56_morbent | 0% | 13% | 90% (mage 70%) | 52% | 95% | 91% |
| cl_grave3 | 5 | 35 | dw_morladim | 37% * | 83% | 100% (warrior 100%) | 5% | 100% | 100% |
| cl_stalvan13 | 5 | 35 | v56_stalvan | 81% * | 93% | 100% (warrior 100%) | 8% | 100% | 100% |

On target (full fights): short party <=15% 20/48; full party 43/48; strong short with legendary >=50% 48/48; full party: median main HP lost 5%

## After (5 enemies)

## 3. Group quests at the quest level (BAL-06; avg win over 8 main classes, worst class; main HP lost avg for the full party; * = outside target)

Size 3: full = 3 heroes, short = 2. Size 5: full = 5 heroes, short = 3, four = 4. Strong short: main 2 levels above with gear, companions legendary (rb 0.20) or epic (0.15).

| quest | size | lvl | enemies per fight | short: win | four: win | full: win (worst) | full: HP lost | strong short, legendary: win | strong short, epic: win |
|---|---|---|---|---|---|---|---|---|---|
| garrick | 3 | 3 | garrick, thief, thief | 0% | — | 96% (warrior 73%) | 16% | 83% | 78% |
| goldtooth | 3 | 5 | goldtooth, kobold, kobold | 0% | — | 87% * (warrior 20%) | 27% | 99% | 97% |
| gnolls | 3 | 6 | gnollBrute, gnollBrute, gnollMystic | 9% | — | 100% (warrior 100%) | 8% | 100% | 100% |
| princess | 3 | 6 | princess, boar, boar | 0% | — | 100% (druid 97%) | 4% | 100% | 100% |
| hogger | 3 | 7 | hogger | 11% | — | 75% * (mage 23%) | 84% | 97% | 98% |
| manhunt | 3 | 7 | pirate, pirate, pirate | 13% | — | 100% (warrior 100%) | 9% | 100% | 100% |
| wf_militia2 | 3 | 13 | moonChief, looter, trapper | 4% | — | 100% (warrior 100%) | 4% | 100% | 99% |
| wf_coast2 | 3 | 14 | brack, murlocWarrior, murlocShaman | 5% | — | 100% (warrior 100%) | 3% | 99% | 98% |
| rr_fangore | 3 | 16 | fangore, gnollRunt, gnollMiner | 10% | — | 99% (warrior 93%) | 8% | 100% | 100% |
| db4 | 3 | 17 | defiasCaptain, pillager, trapper | 12% | — | 99% (mage 93%) | 5% | 100% | 100% |
| rr_morganth | 3 | 17 | morganth, shadowServant, shadowServant | 21% * | — | 99% (warrior 93%) | 29% | 100% | 100% |
| rr_tharil | 3 | 17 | tharilzun, orcGrunt, orcGrunt | 25% * | — | 99% (warrior 90%) | 40% | 100% | 100% |
| wf_militia3 | 3 | 17 | looter, looter, looter, looter, looter | 35% * | — | 100% (warrior 100%) | 3% | 100% | 100% |
| wf_militia3 | 3 | 17 | trapper, trapper, trapper, trapper, trapper | 10% | — | 100% (warrior 100%) | 8% | 100% | 100% |
| wf_militia3 | 3 | 17 | pillager, pillager, pillager, pillager, pillager | 45% * | — | 100% (warrior 100%) | 2% | 100% | 100% |
| wf_silk | 3 | 17 | pillager, pillager, pillager, pillager, pillager | 5% | — | 100% (warrior 100%) | 3% | 100% | 100% |
| rr_howler | 3 | 21 | v56_howler | 70% * | — | 100% (mage 97%) | 5% | 100% | 100% |
| rr_shadow | 3 | 23 | orcGrunt, orcGrunt, orcGrunt | 23% * | — | 100% (hunter 97%) | 5% | 100% | 100% |
| cl_emb7 | 3 | 24 | dw_skeleton, dw_skeleton, dw_skeleton, dw_skeleton, dw_skeleton | 12% | — | 100% (warrior 100%) | 2% | 100% | 100% |
| cl_emb7 | 3 | 24 | dw_skeleton, dw_skeleton, dw_skeleton (last, smaller fight) | 100% | — | 100% (warrior 100%) | 2% | 100% | 100% |
| cl_watch1 | 3 | 24 | v56_skw, v56_skw, v56_skw, v56_skw, v56_skw | 58% * | — | 100% (warrior 100%) | 1% | 100% | 100% |
| cl_watch1 | 3 | 24 | v56_skw, v56_skw, v56_skw, v56_skm, v56_skm | 20% * | — | 100% (warrior 100%) | 5% | 100% | 100% |
| cl_watch1 | 3 | 24 | v56_skm, v56_skm, v56_skm, v56_skm (last, smaller fight) | 47% | — | 100% (warrior 100%) | 17% | 100% | 100% |
| cl_stars3 | 3 | 25 | v56_insane | 55% * | — | 98% (mage 93%) | 9% | 100% | 100% |
| cl_totem | 3 | 25 | dw_ghoul, dw_ghoul, dw_ghoul, dw_ghoul, dw_ghoul | 8% | — | 100% (warrior 100%) | 4% | 100% | 100% |
| cl_totem | 3 | 25 | dw_skeleton, dw_skeleton, dw_skeleton, dw_skeleton, dw_skeleton | 13% | — | 100% (warrior 100%) | 2% | 100% | 100% |
| cl_totem | 3 | 25 | dw_spider, dw_spider, dw_spider, dw_spider, dw_spider | 26% * | — | 100% (warrior 100%) | 2% | 95% | 96% |
| cl_watch2 | 3 | 26 | v56_fiend, v56_fiend, v56_fiend, v56_fiend, v56_fiend | 14% | — | 100% (warrior 100%) | 3% | 100% | 100% |
| cl_watch2 | 3 | 26 | v56_horror, v56_horror, v56_horror, v56_horror, v56_horror | 14% | — | 100% (warrior 100%) | 3% | 100% | 100% |
| rr_gath | 5 | 26 | v56_gath | 9% | 84% | 100% (warrior 100%) | 51% | 100% | 100% |
| cl_emb9 | 3 | 27 | dw_ghoul, dw_ghoul, dw_ghoul, dw_ghoul, dw_ghoul | 8% | — | 100% (warrior 100%) | 4% | 100% | 100% |
| cl_emb9 | 3 | 27 | dw_ghoul, dw_ghoul (last, smaller fight) | 100% | — | 100% (warrior 100%) | 2% | 100% | 100% |
| cl_sven8 | 3 | 28 | v56_raider, v56_raider, v56_raider, v56_raider, v56_raider | 75% * | — | 100% (warrior 100%) | 2% | 100% | 100% |
| cl_sven8 | 3 | 28 | v56_healer, v56_healer, v56_healer, v56_warder, v56_warder | 18% * | — | 100% (warrior 100%) | 9% | 100% | 100% |
| cl_sven8 | 3 | 28 | v56_warder (last, smaller fight) | 100% | — | 100% (warrior 100%) | 2% | 100% | 100% |
| cl_worgen1 | 3 | 28 | v56_weaver, v56_weaver, v56_weaver, v56_weaver, v56_weaver | 15% | — | 100% (warrior 100%) | 6% | 100% | 100% |
| cl_worgen1 | 3 | 28 | v56_weaver (last, smaller fight) | 100% | — | 100% (warrior 100%) | 3% | 100% | 100% |
| cl_worgen2 | 3 | 29 | v56_runner, v56_runner, v56_runner, v56_runner, v56_runner | 15% * | — | 100% (warrior 100%) | 6% | 100% | 100% |
| cl_worgen2 | 3 | 29 | v56_runner, v56_runner (last, smaller fight) | 100% | — | 100% (warrior 100%) | 3% | 100% | 100% |
| cl_emb10 | 3 | 30 | dw_ogre | 63% * | — | 99% (mage 93%) | 36% | 100% | 100% |
| cl_emb15 | 3 | 30 | v56_eliza | 11% | — | 76% * (warrior 40%) | 56% | 100% | 100% |
| cl_stars4 | 3 | 30 | v56_zzarc | 58% * | — | 97% (mage 80%) | 42% | 100% | 100% |
| cl_watch3 | 3 | 30 | v56_plague, v56_plague, v56_plague, v56_plague, v56_plague | 1% | — | 100% (hunter 97%) | 4% | 99% | 98% |
| cl_worgen3 | 3 | 31 | v56_fang, v56_fang, v56_fang, v56_fang, v56_fang | 18% * | — | 100% (warrior 100%) | 2% | 100% | 100% |
| cl_worgen3 | 3 | 31 | v56_fang, v56_fang, v56_fang, v56_tainted, v56_tainted | 11% | — | 100% (warrior 100%) | 4% | 100% | 100% |
| cl_worgen3 | 3 | 31 | v56_tainted, v56_tainted, v56_tainted, v56_tainted, v56_tainted | 1% | — | 89% (mage 63%) | 36% | 96% | 94% |
| cl_worgen3 | 3 | 31 | v56_tainted (last, smaller fight) | 100% | — | 100% (warrior 100%) | 4% | 100% | 100% |
| cl_sven15 | 5 | 32 | v56_morbent | 0% | 13% | 90% (mage 70%) | 52% | 95% | 91% |
| cl_grave3 | 5 | 35 | dw_morladim | 37% * | 83% | 100% (warrior 100%) | 5% | 100% | 100% |
| cl_stalvan13 | 5 | 35 | v56_stalvan | 81% * | 93% | 100% (warrior 100%) | 8% | 100% | 100% |

On target (full fights): short party <=15% 25/43; full party 40/43; strong short with legendary >=50% 43/43; full party: median main HP lost 5%
