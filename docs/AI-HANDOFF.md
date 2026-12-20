# AI handoff

Contents of the start documents with line ranges: `python3 scripts/doc_toc.py`. Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас» item 1). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-19)

- main = `a265c99` (#165 enemy skills PR 1 — base + Elwynn, merged and published 2026-12-20).
- Branch `claude/confident-bell-j49xxh`: enemy skills from Classic data, **PR 1 — engine base + Elwynn** (#165) merged; next is PR 2 (Westfall) from fresh main. Review and owner decisions В1–В14: [enemy-skills-2026-12-19.md](enemy-skills-2026-12-19.md) (section 8а). Evidence: [evidence/enemy-skills-elwynn-2026-12-19.md](evidence/enemy-skills-elwynn-2026-12-19.md).
- Data: `scripts/build_creature_spells.py` (MaNGOS Zero database `325948a`, files pinned by SHA256; client 1.15.9 tables snapshot `scripts/data/classic-creature-spell-misc.json`) → `src/generated/classic-creature-spells.json`, embedded as `__AZEROT_DATA_CLASSIC_CREATURE_SPELLS__`. `ZONES = ['elwynn']` — PR 2 adds `westfall`.
- Engine: `src/scripts/script-05/165-enemy-skills.js`. A creature listed in the data (`classicFoe`) gets `ai: 'classic'`, hero speed (6 s turn), no invented `skills`; `foeTurnBegin`/`foeTurn` (step 0.1 s, list every 1.2 s, events every 0.5 s, `CreatureAI::DoSpellsListCasts` failure rules), swings one by one (`foeSwing`, damage from `e.atk` × attackTime / 6 with `swingSpread`), next-swing skills, casts with `end` (path covered only by a synthetic node test: Elwynn has no cast-time spells), power cost and regen, hero stuns by Classic seconds with DR (`heroClockStart` partial stun), flee with copy-help (`foeFlee`/`foeReturn`, held by hero slows/roots/stuns).
- Enemies not in the data (Westfall except the shared murloc, dungeons) keep the old invented skills until their PR.

## Next

1. PR 2 — Westfall (rules and data checked against VMaNGOS, crit ×2 for enemies): Pillager casts (Fireball, Frost Armor with melee slow), mob mana (server values, e.g. Pillager 779), cast bar over the enemy (`castFill`, `script-06/130`), interrupt = school lock icon with seconds (В6), disarm 6 s (В4), browser test of the enemy cast bar at x1 and x4.
2. Druid, rogue (Э7); Э8, Э9 after.

## Owner decisions on PR 1 (2026-12-20)

«Всё как в Classic»; reference for enemy rules is **VMaNGOS** (owner «да»: same creature_spells as MaNGOS Zero; its `Spell::CheckPower` lets creatures cast energy/rage spells without that power, so Morgan gouges every 11–13 s — fixed in #165; only creatures with mana pay mana). CMaNGOS classic-db is a cross-check only. Goldtooth flees without help, the help copy counts as a quest kill, Holy paladin 8/14 accepted. Enemy crit ×2 instead of ×1.5 — do in PR 2. PR #165 is watched (CI, comments); merge only after the owner's «да».

## Open owner questions

1. Still open: PLAN Х24, Х25.
