# Documentation index

The single catalogue of project documentation. Contents with line ranges: `python3 scripts/doc_toc.py <file>`; the plan itself is [PLAN.md](PLAN.md). Documents that only describe past work were moved to [archive/](archive/) on 2026-12-05; git history keeps everything.

## Start here

| Need | Read |
|---|---|
| What the project is, legal status | [README](../README.md) |
| **The single plan: now, next, open questions, loose ends, rules** | [PLAN.md](PLAN.md) |
| AI assistant rules and the current state | [CLAUDE.md](../CLAUDE.md), [AI handoff](AI-HANDOFF.md) |
| Slice 1 step details with code addresses (reference, not the queue) | [slice-1-work-map.md](slice-1-work-map.md) |
| How we work: branches, PRs, checks, release | [Workflow](WORKFLOW.md) |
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
| Battle look | [battle-interactions.md](battle-interactions.md) | Plan (owner 2026-12-29), not implemented | Weapon strokes, visible defence, states on the tokens, interactions; examples in [demos/battle-ideas](demos/battle-ideas/index.html). |
| Battle display | [battle-enemy-seconds-2026-12-19.md](battle-enemy-seconds-2026-12-19.md) | Task, owner 2026-12-19: mandatory, later | Enemy and pet turns in their own seconds, like the hero turn (#155); records: [battle-realtime-2026-12-18.md](evidence/battle-realtime-2026-12-18.md), [battle-turn-display-2026-12-19.md](evidence/battle-turn-display-2026-12-19.md). |
| Balance | [enemy-curve-2026-11-23.md](enemy-curve-2026-11-23.md) | Implemented report | Owner decisions BAL-01…03 open. |
| Quests | [quests/README.md](quests/README.md) first, then [ZONE-TEMPLATE](quests/ZONE-TEMPLATE.md), [audit](quests/quest-audit-2026-11-24.md), zones: [Elwynn](quests/elwynn.md), [Redridge](quests/redridge.md), [Wetlands](quests/wetlands.md) + [cards](quests/wetlands-cards.md), [Hillsbrad](quests/hillsbrad.md), [Tirisfal](quests/tirisfal.md), [Alterac](quests/alterac.md), [Silverpine](quests/silverpine.md); art prompts: [Hillsbrad](quests/hillsbrad-map-prompt.md), [Tirisfal](quests/tirisfal-map-prompt.md) | Research and templates | Westfall quests are step 6 of the work map. The audit corrects tirisfal.md (quests 367, 358). |
| Evidence | [evidence/](evidence/) | STAT-01 records per stage (`stat-01-<system>-<date>.md`: sources, before/after acceptance, owner decisions), Classic outfits | Numbers describe their revision. |
| Evidence without other links | [battle backgrounds](evidence/battle-backgrounds-2026-12-22.md), [battle look variants](evidence/battle-look-variants-2026-12-23.md), [battle sound](evidence/battle-sound-2026-12-23.md), [class features on the map](evidence/class-features-map-2026-12-23.md), [mind control](evidence/mind-control-2026-12-23.md), [project audit 2026-12-26](evidence/project-audit-2026-12-26/README.md) | Finished work | Numbers and owner decisions |

## Archive

[docs/archive/](archive/) keeps historical evidence. It is not a source of current requirements; anything still open is in OPEN-WORK or the work map.

| Document | What it is |
|---|---|
| [ai-handoff-history.md](archive/ai-handoff-history.md) | Session handoffs 2026-11-25 … 2026-12-04. |
| [REVIEW-LEDGER.md](archive/REVIEW-LEDGER.md) | Review coverage ledger of 2026-11-26. |
| [bug-hunt-2026-11-28.md](archive/bug-hunt-2026-11-28.md) | Class bug hunt; fixes released (PR #35 onward). Section 7 explains `test_class_rules.cjs`. |
| [architecture-proposal-2026-11-28.md](archive/architecture-proposal-2026-11-28.md), [architecture-analysis-2026-12-03.md](archive/architecture-analysis-2026-12-03.md), [modularization-notes.md](archive/modularization-notes.md), [core-module-contract.md](archive/core-module-contract.md) | Architecture proposal, analysis and plans; stages 1–3 done (manifests baked, script-05/06 split, `src/core/`), then paused by the owner 2026-12-04. Current layout: [source-map.md](source-map.md). |
| [arms-stage1-temporary-rules.md](archive/arms-stage1-temporary-rules.md), [arms-integration-gates-2026-11-21.md](archive/arms-integration-gates-2026-11-21.md), [spec15-transition-scope.md](archive/spec15-transition-scope.md), [prototype-arms-2026-11-21.md](archive/prototype-arms-2026-11-21.md) | Cap-30 Arms rules and the spec-at-15 transition; superseded by Classic talents from 10 (step 3b, PR #57) and CLASS-01. |
| [talent-abilities-audit-2026-11-27.md](archive/talent-abilities-audit-2026-11-27.md), [computer-talent-tree-task.md](archive/computer-talent-tree-task.md) | Talent audit and talent-window brief; done (TALENT-03, talent window released). |
| [helper-prompts-2026-11-29.md](archive/helper-prompts-2026-11-29.md), [owner-todo-2026-11-29.md](archive/owner-todo-2026-11-29.md), [pet-progression-review-prompt.md](archive/pet-progression-review-prompt.md) | One-off prompts and owner to-do lists. |
| [PROGRESSION-BALANCE-NOTES.md](archive/PROGRESSION-BALANCE-NOTES.md) | Reading notes of 2026-11-25. |
| [CHAT-AUDIT.md](archive/CHAT-AUDIT.md), [ui-review-register.md](archive/ui-review-register.md), [enemy-curve-sim-2026-11-23.md](archive/enemy-curve-sim-2026-11-23.md), [opus-audit.txt](archive/opus-audit.txt) (+ DOCX), [validation/](archive/validation/) | Older audits, registers and CI records. |
