# AI handoff

Contents of the start documents with line ranges: `python3 scripts/doc_toc.py`. Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас» item 1). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-20)

- main = `4b332dc` (#167 ESK2 b merged; #166 Westfall and #165 Elwynn before it).
- Branch `claude/zealous-johnson-2tccrg`: **enemy skills PR 3 — Redridge** (VMaNGOS), waiting for the owner's «да» after the videos; no PR merge without it (a merge publishes). Evidence: [evidence/enemy-skills-redridge-2026-12-20.md](evidence/enemy-skills-redridge-2026-12-20.md).
- New generator effects (`scripts/build_creature_spells.py`): health leech (9) and mana burn (62) with `EffectMultipleValue` in the snapshot, heal (10), summon guardian/pet (42/56 — the summoned creature is its own Classic enemy from `classic-creatures.json`), party aura (35, self on a creature), auras 14 (taken +N physical), 22 (school resistance), 39 (school immunity, with the stun = Banish, mechanic 18), 99 (attack power ±N); ignored 61, 84. Targets `random`, `randomNotTop`. Data errors of VMaNGOS go to `DATA_ERRORS` (owner's decision each).
- Engine 165: Banish (stun + immunity, DR on players), summons into the fight (`foeSummon`, at the fight level), Enrage `dmgup` (+N every physical hit while up), attack speed up/down multiply (`swingSlowOf`), Classic enemy heals without the ±10% spread (110).
- Owner decisions 2026-12-20: Gath'Ilzogg's 11792 «Opening Cage» event dropped; Morganth's succubus is in the fight from the pull and the Minion joins at 50% (fight up to 5 enemies).
- Balance: Redridge casters harder (17: mage 78 → 34%, `rr_whelps` 68 → 0%) — tail ESK2 (д), Classic numbers, not tuned. The official simulator does not yet list Redridge as a Classic zone (the scratch copy does).
- The MariaDB of VMaNGOS and the wago CSVs are rebuilt per session (docs/source-map.md «Умения врагов», commands in the generator docstring); the snapshots reproduce byte for byte.

## Next

1. Owner: watch the Redridge videos; on «да» open/merge the PR (CI green first).
2. Next zone: **Duskwood** (24 enemies), new branch from fresh main after the Redridge merge; same steps (ZONES, unknown effects stop the build, drop old fields of bases whose clones all became Classic, tests, sim before/after, browser A/B with main, evidence, videos x1/x4 412×915, PLAN/HANDOFF). Then Wetlands route (29), Hillsbrad (7), Alterac (16), dungeon bosses separately.
3. Local browser tests: Python Playwright must match the preinstalled Chromium (1.63.0 locally; CI pins its own).
4. After the zones: druid, rogue (Э7); then Э8, Э9.

## Open owner questions

1. Redridge and Westfall harder after the Classic skills (ESK2 a, д) — accept as Classic or look in balance (item 6).
2. Still open: PLAN Х24, Х25.
