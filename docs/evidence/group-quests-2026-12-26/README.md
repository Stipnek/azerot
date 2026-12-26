# Групповые задания: 3 героя против 3–5 врагов (2026-12-26)

Владелец: «можно сделать 3 на 5, если легко», потом «просто добавь таких же врагов».

## Правило

- Обычных врагов в начале боя пять, элитных три. Пять элитных отряд из трёх почти не проходит: 0–42% побед, четыре — 0–78%.
- Добавлены те же враги, что уже стояли в бою, без новых чисел. Именной враг один, двойников у него нет. Шесть именных стояли одни: к ним встали их же сородичи из этого места (гноллы к Дробителю и Изувою, рудокоп к бригадиру, пантеры и ящеры к вожакам).
- Списки — `enc.enemies` файлов зон, порядок боя — `src/core/quest-foes.js`.
- `wf_silk`, `lm_mercs`, `wt_grim`, `wt_ironwar`, `al_warmongers`, `ar_badges`, `ar_keystone`: списки уже были на троих элитных, теперь они и выходят втроём.

## Списки и замер

Победы / длина боя / здоровье в конце; пять ведущих героев по 10 боёв, спутники в белых вещах (`scripts/sim_elite_damage.cjs 10`).

| Задание | Враги | Ур. | На уровне | На 2 уровня ниже |
|---|---|---|---|---|
| `goldtooth` | goldtooth, koboldTunneler ×4 | 8 | 100% / 21 с / 96% | 100% / 25 с / 92% |
| `hogger` | hogger, riverpawOutrunner ×2, riverpawRunt ×2 | 11 | 100% / 50 с / 89% | 100% / 57 с / 72% |
| `rr_fangore` | fangore, shadowhideWarrior ×2, shadowhideBrute ×2 | 26 | 100% / 34 с / 93% | 100% / 43 с / 89% |
| `rr_morganth` | morganth, shadowServant ×4 | 27 | 100% / 74 с / 70% | 98% / 90 с / 57% |
| `rr_howler` | yowler, redridgeMystic ×4 | 25 | 100% / 19 с / 88% | 100% / 25 с / 86% |
| `rr_shadow` | blackrockShadowcaster ×3 | 23 | 86% / 78 с / 68% | 44% / 82 с / 61% |
| `wf_coast2` | oldMurkEye, murlocTidehunter ×2, murlocOracle ×2 | 20 | 100% / 26 с / 83% | 100% / 43 с / 62% |
| `wf_brother` | wf_foreman, wf_undeadMiner | 20 | 100% / 43 с / 88% | 98% / 60 с / 67% |
| `lm_choksul` | lm_choksul, lm_brute ×2 | 22 | 90% / 72 с / 79% | 66% / 87 с / 58% |
| `cl_stars3` | insaneGhoul ×5 | 25 | 100% / 42 с / 72% | 62% / 44 с / 66% |
| `wt_nekrosh` | wt_nekrosh, wt_dmcenturion ×2, wt_dmshadow ×2 | 32 | 100% / 58 с / 88% | 100% / 65 с / 85% |
| `ar_marez` | ar_marez, ar_prowler ×2 | 39 | 96% / 102 с / 86% | 92% / 116 с / 85% |
| `ar_agate` | ar_shaman, ar_mauler ×2 | 39 | 100% / 68 с / 87% | 98% / 88 с / 79% |
| `st_panther4` | st_bhagthera, st_shadowmaw ×2 | 40 | 100% / 43 с / 94% | 100% / 51 с / 92% |
| `st_raptor4` | st_tethis, st_stalker ×2 | 43 | 100% / 44 с / 88% | 100% / 50 с / 90% |
| `st_king` | st_bangalash, st_shadowmaw ×2 | 43 | 100% / 56 с / 91% | 100% / 61 с / 88% |
| `st_mind` | st_maizoth, st_mauler ×2 | 46 | 84% / 66 с / 84% | 80% / 72 с / 86% |
| `st_foot` | st_lord, st_mauler ×2 | 44 | 86% / 77 с / 85% | 54% / 105 с / 76% |
| `st_kurzenhead` | st_kurzen_boss, st_guard ×2, st_subchief ×2 | 40 | 100% / 53 с / 78% | 88% / 56 с / 74% |

У бригадира (`wf_brother`) помощник один: с двумя на −2 побед не было.

## Экран

Дробитель и Нек'рош с пятью врагами: 390×844, 320×640, 1366×768. Фигуры и полосы здоровья в пределах экрана и не закрывают друг друга (проверено координатами).

| 390×844 | 320×640 | 1366×768 |
|---|---|---|
| ![](hogger-phone.webp) | ![](hogger-narrow.webp) | ![](hogger-pc.webp) |
| ![](wt_nekrosh-phone.webp) | ![](wt_nekrosh-narrow.webp) | ![](wt_nekrosh-pc.webp) |
