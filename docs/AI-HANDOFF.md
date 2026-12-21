# AI handoff

Contents of the start documents with line ranges: `python3 scripts/doc_toc.py`. Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас» item 1). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-20)

- main = `1a573fb` (#168 enemy skills PR 3 — Redridge — merged and published 2026-12-20; #167, #166, #165 before it).
- Branch `claude/zealous-johnson-2tccrg`: **enemy skills PR 3 — Redridge** (VMaNGOS) merged as #168; the branch is restarted from main for the plan record only. Effects of one spell from one caster show as one badge/one card row (`effAuras`, script-06/230). Evidence: [evidence/enemy-skills-redridge-2026-12-20.md](evidence/enemy-skills-redridge-2026-12-20.md).
- New generator effects (`scripts/build_creature_spells.py`): health leech (9) and mana burn (62) with `EffectMultipleValue` in the snapshot, heal (10), summon guardian/pet (42/56 — the summoned creature is its own Classic enemy from `classic-creatures.json`), party aura (35, self on a creature), auras 14 (taken +N physical), 22 (school resistance), 39 (school immunity, with the stun = Banish, mechanic 18), 99 (attack power ±N); ignored 61, 84. Targets `random`, `randomNotTop`. Data errors of VMaNGOS go to `DATA_ERRORS` (owner's decision each).
- Engine 165: Banish (stun + immunity, DR on players), summons into the fight (`foeSummon`, at the fight level), Enrage `dmgup` (+N every physical hit while up), attack speed up/down multiply (`swingSlowOf`), Classic enemy heals without the ±10% spread (110).
- Owner decisions 2026-12-20: Gath'Ilzogg's 11792 «Opening Cage» event dropped; Morganth's succubus is in the fight from the pull and the Minion joins at 50% (fight up to 5 enemies).
- Balance: Redridge casters harder (17: mage 78 → 34%, `rr_whelps` 68 → 0%) — tail ESK2 (д), Classic numbers, not tuned. The official simulator does not yet list Redridge as a Classic zone (the scratch copy does).
- **No database needed for the next zones** (owner 2026-12-21: the other chat has no access to it): since branch `claude/vmangos-snapshot-all-zones` the snapshots hold every spell of every creature in `scripts/data/vmangos-creature-ai.json` (all 154 enemies of all zones and dungeons + 4 creatures their spells summon: 636 Defias Blackguard, 1871 Eliza's Guard, 3450 Defias Companion, 8996 Voidwalker Minion; 136 spells). A zone only needs `ZONES` + its new effects in the generator and 165. A summoned creature still needs its game enemy in `scripts/data/classic-creatures.json` (`build_classic_data.py --raw DIR`, MaNGOS Zero from github). The MariaDB is needed again only for a creature outside the snapshot (docs/source-map.md «Умения врагов»).

## Next

1. Next zone: **Duskwood** (24 enemies), new branch from fresh main after the Redridge merge; same steps (ZONES, unknown effects stop the build, drop old fields of bases whose clones all became Classic, tests, sim before/after, browser A/B with main, evidence, videos x1/x4 412×915, PLAN/HANDOFF). Then Wetlands route (29), Hillsbrad (7), Alterac (16), dungeon bosses separately.
2. Local browser tests: Python Playwright must match the preinstalled Chromium (1.63.0 locally; CI pins its own).
3. After the zones: druid, rogue (Э7); then Э8, Э9.

## Open owner questions

1. Redridge and Westfall harder after the Classic skills (ESK2 a, д) — accept as Classic or look in balance (item 6).
2. Still open: PLAN Х24, Х25.
