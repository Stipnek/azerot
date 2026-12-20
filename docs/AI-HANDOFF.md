# AI handoff

Contents of the start documents with line ranges: `python3 scripts/doc_toc.py`. Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас» item 1). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-20)

- main = `a265c99` (#165 enemy skills PR 1 — base + Elwynn, merged and published).
- Branch `claude/confident-bell-j49xxh`: **PR 2 — Westfall** (enemy skills from Classic data, reference **VMaNGOS**), PR open, waits for the owner's «да» after videos. Evidence: [evidence/enemy-skills-westfall-2026-12-20.md](evidence/enemy-skills-westfall-2026-12-20.md); review and decisions В1–В14: [enemy-skills-2026-12-19.md](enemy-skills-2026-12-19.md).
- Data: `scripts/build_creature_spells.py` reads the VMaNGOS snapshot `scripts/data/vmangos-creature-ai.json` (rebuild with `--db SOCKET` from a MariaDB of `brotalnia/database` `fc4af48` + `vmangos/core` `6ac8a74` world migrations — docs/source-map.md, «Умения врагов»); spell numbers — `spell_template` snapshot `classic-creature-spell-misc.json`. `ZONES = ['elwynn', 'westfall']`.
- Engine `script-05/165-enemy-skills.js`: casts finish inside the enemy turn (seconds past 6 s are the next turn's `debt`, `e.secLast` keeps its clock monotonic), mob mana, scale-by-creature-level spells, ranged casters keep range (CF_MAIN_RANGED_SPELL), EventAI phases, roots/net, disarm, Frost Armor (+Chilled proc), Backstab only from behind (target hitting another), creature shield block, enemy crit ×2, flee help 50% (`FOE_FLEE_HELP`). School lock on a Classic enemy → «Прервано» (`lockQ` in `addEffect`, event `locked`, float in `150`). Enemy cast bar: `castFillFoe` (`script-06/130`), CSS `.tok.foe .cb`.
- Balance: Westfall 11–20 worst spec 60.8% → 50.5% (paladin 77% → 49%) — tail ESK2, not tuned (Classic numbers).

## Next

1. Owner review of PR 2 (videos in `review-enemy-skills/`), then merge only on «да» (merge publishes).
2. Then PLAN «Сейчас»: druid, rogue (Э7); other zones' enemy skills and dungeon bosses — later PRs; ESK2 (b): remove dead `ai/spd/skills` of Classic enemies in zone files.

## Open owner questions

1. Westfall harder after PR 2 (ESK2 a) — accept as Classic or look at it in balance (item 6).
2. Still open: PLAN Х24, Х25.
