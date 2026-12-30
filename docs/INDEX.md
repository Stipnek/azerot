# Documentation index

The single catalogue of project documentation. Contents with line ranges: `python3 scripts/doc_toc.py <file>`; the plan itself is [PLAN.md](PLAN.md). Past work lives in git history (see «History» below).

## Start here

| Need | Read |
|---|---|
| What the project is, legal status | [README](../README.md) |
| **The single plan: now, next, open questions, loose ends, rules** | [PLAN.md](PLAN.md) |
| AI assistant rules and the current state | [CLAUDE.md](../CLAUDE.md), [AI handoff](AI-HANDOFF.md) |
| Slice 1 step details with code addresses (reference, not the queue) | [slice-1-work-map.md](slice-1-work-map.md) |
| How we work: branches, PRs, checks, release | [Workflow](WORKFLOW.md) |
| The rules of the game in plain words, for a player (never as text inside the game, owner 2026-12-30) | [Player guide](player-guide.md) |
| Build, source layout, release pipeline | [Development guide](../DEVELOPMENT.md), [reading the effective source](reading-source.md), [source map](source-map.md) |
| Requirements register (IDs, decisions, status) | [Open work](OPEN-WORK.md) |
| Where code and tests live | [Review map](REVIEW-MAP.md), [source map](source-map.md) |
| Missing client files (sounds, icons, flight prices), for a chat with access | [client-files-wanted.md](client-files-wanted.md) |

## Status vocabulary

Keep these separate in every document: **proposed** → **approved design** → **implemented** at a revision → **tested** (with scope) → **merged** → **released** (deployed revision) → **accepted** by the owner in play. A passing check or a merged PR proves only its own step.

Release fact: the Pages workflow publishes `preview/combined.html` (entry screen + integrated hero mode, save key `azeroth-arms-hero-v1`). The owner is currently the only player.

## Owner decisions

| Document | Role |
|---|---|
| [owner-feedback-2026-11-29.md](owner-feedback-2026-11-29.md) | Play-test feedback with decisions D1–D30; Slice 1 is built from it. |
| [questions-2026-11-29.md](questions-2026-11-29.md) | 96 clarifying questions, all answered 2026-11-29 (В1–В96). |
| [slice-1-work-map.md](slice-1-work-map.md) | Later owner decisions are recorded in its memo and step notes. |

## Design and decision documents

| Area | Document | Role | Notes |
|---|---|---|---|
| Interface, dungeon | [design.md](design.md) | Approved baseline (2026-11-19) | Service-menu placement superseded by the layout correction; the bottom menu, skill book and battle bar are described in the work map (step 3). |
| Interface | [design-layout-correction.md](design-layout-correction.md) | Approved correction | Takes precedence over design.md for the service menu and dungeon layout. |
| Interface | [design-world-travel.md](design-world-travel.md) | Approved supplement | World-map hint rules. |
| Entry screen | [ENTRY-SCREEN.md](ENTRY-SCREEN.md), [ENTRY-ARTWORK.md](ENTRY-ARTWORK.md), [ENTRY-POLISH.md](ENTRY-POLISH.md) | Implemented, released | ARTWORK supersedes the art description in SCREEN. |
| Branding | [BRANDING.md](BRANDING.md) | Approved decision | Pocket Azeroth; keep repo name, save keys, identifiers. |
| Loot | [loot/deadmines.md](loot/deadmines.md) | Approved spec, implemented | |
| Combat (base) | [combat-decisions-2026-11-21.md](combat-decisions-2026-11-21.md) | Approved design | Voidwalker level superseded by the pets addendum. Leader auras were removed 2026-12-04 (work map, step 4a). |
| Combat addenda | [training](combat-training-2026-11-21.md), [passives](combat-passives-2026-11-21.md), [interrupts](combat-interrupts-2026-11-21.md), [Beast Mastery](combat-bm-2026-11-21.md), [pets](combat-pets-2026-11-21.md) | Approved addenda | Spec choice moved from 15 to 10 on 2026-12-03 (step 3b); statements about 15 in these files describe their date. |
| Classes | [class-trainer-abilities-2026-11-28.md](class-trainer-abilities-2026-11-28.md) | Approved (CLASS-01) | Classic trainer abilities per class. |
| Warrior and priest | [warrior-priest-to-60-2026-12-04.md](warrior-priest-to-60-2026-12-04.md) | Design to 60 | Warrior and priest released (steps 4, 4b); Mana Burn and Unbreakable Will wait for step 5. |
| Paladin | [paladin-classic-2026-12-05.md](paladin-classic-2026-12-05.md) | Plan + Classic 1.12 data, implemented (Э6) | Trainer and talents from warcraft.wiki.gg; owner decisions 2026-12-05. |
| Warrior on Classic | [warrior-classic-spec.md](warrior-classic-spec.md) | Implemented (Э4, Э4б) | The pattern for every class in Э7: trainer, talents, AI, seconds. |
| Classic numbers (STAT-01) | [stat-01-design-2026-12-12.md](stat-01-design-2026-12-12.md) | Approved, Э1–Э6 and К2 implemented; Э7 (classes) in progress, Э8 items and Э9 consumables next | Decision table and stages: section 11. |
| Enemy skills | [enemy-skills-2026-12-19.md](enemy-skills-2026-12-19.md), [evidence PR 1 (Elwynn)](evidence/enemy-skills-elwynn-2026-12-19.md), [evidence PR 2 (Westfall)](evidence/enemy-skills-westfall-2026-12-20.md) | PR 1 (#165) merged; PR 2 Westfall (VMaNGOS) on review | Elwynn and Westfall enemies: ours vs Classic (MaNGOS Zero `creature_spells` + EventAI), engine changes, mechanics, owner decisions. |
| Battle display | [battle-enemy-seconds-2026-12-19.md](battle-enemy-seconds-2026-12-19.md) | Task, owner 2026-12-19: mandatory, later | Enemy and pet turns in their own seconds, like the hero turn (#155); records: [battle-realtime-2026-12-18.md](https://github.com/Stipnek/azerot/blob/afea7c647757/docs/evidence/battle-realtime-2026-12-18.md), [battle-turn-display-2026-12-19.md](https://github.com/Stipnek/azerot/blob/afea7c647757/docs/evidence/battle-turn-display-2026-12-19.md). |
| Balance | [enemy-curve-2026-11-23.md](enemy-curve-2026-11-23.md) | Implemented report | Owner decisions BAL-01…03 open. |
| Quests | [quests/README.md](quests/README.md) first, then [ZONE-TEMPLATE](quests/ZONE-TEMPLATE.md), [audit](quests/quest-audit-2026-11-24.md), zones: [Elwynn](quests/elwynn.md), [Redridge](quests/redridge.md), [Wetlands](quests/wetlands.md) + [cards](quests/wetlands-cards.md), [Hillsbrad](quests/hillsbrad.md), [Tirisfal](quests/tirisfal.md), [Alterac](quests/alterac.md), [Silverpine](quests/silverpine.md); art prompts: [Hillsbrad](quests/hillsbrad-map-prompt.md), [Tirisfal](quests/tirisfal-map-prompt.md) | Research and templates | Westfall quests are step 6 of the work map. The audit corrects tirisfal.md (quests 367, 358). |
| Evidence | [evidence/](evidence/) | STAT-01 records per stage (`stat-01-<system>-<date>.md`: sources, before/after acceptance, owner decisions), Classic outfits | Numbers describe their revision. |
| Reports without other links | [project audit 2026-12-26](evidence/project-audit-2026-12-26/README.md) | | |

## History

Documents that only describe past work are not kept in the tree (owner 2026-12-29). `docs/archive/`, the finished reports and all pictures of `docs/evidence/` were removed after commit [afea7c6](https://github.com/Stipnek/azerot/tree/afea7c647757/docs): links to them lead to that commit. What stays in `evidence/`: reports the code names as the source of its numbers, and reports of unfinished work. A finished report nothing refers to is deleted; screenshots for the owner go to the chat, not into the repository.
