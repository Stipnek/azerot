# AI handoff

Contents of the start documents with line ranges: `python3 scripts/doc_toc.py`. Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас» item 1). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-20)

- main = `d7ff6ed` (#166 enemy skills PR 2 — Westfall, VMaNGOS — merged and published 2026-12-20; #165 base + Elwynn before it).
- Branch `claude/confident-bell-j49xxh`: **PR 2 — Westfall** (enemy skills from Classic data, reference **VMaNGOS**) merged as #166; the branch is restarted from main for the plan record only. Evidence: [evidence/enemy-skills-westfall-2026-12-20.md](evidence/enemy-skills-westfall-2026-12-20.md); review and decisions В1–В14: [enemy-skills-2026-12-19.md](enemy-skills-2026-12-19.md).
- Data: `scripts/build_creature_spells.py` reads the VMaNGOS snapshot `scripts/data/vmangos-creature-ai.json` (rebuild with `--db SOCKET` from a MariaDB of `brotalnia/database` `fc4af48` + `vmangos/core` `6ac8a74` world migrations — docs/source-map.md, «Умения врагов»); spell numbers — `spell_template` snapshot `classic-creature-spell-misc.json`. `ZONES = ['elwynn', 'westfall']`.
- Engine `script-05/165-enemy-skills.js`: casts finish inside the enemy turn (seconds past 6 s are the next turn's `debt`, `e.secLast` keeps its clock monotonic), mob mana, scale-by-creature-level spells, ranged casters keep range (CF_MAIN_RANGED_SPELL), EventAI phases, roots/net, disarm, Frost Armor (+Chilled proc), Backstab only from behind (target hitting another), creature shield block, enemy crit ×2, flee help 50% (`FOE_FLEE_HELP`). School lock on a Classic enemy → «Прервано» (`lockQ` in `addEffect`, event `locked`, float in `150`). Enemy cast bar: `castFillFoe` (`script-06/130`), CSS `.tok.foe .cb`.
- Balance: Westfall 11–20 worst spec 60.8% → 50.5% (paladin 77% → 49%) — tail ESK2, not tuned (Classic numbers).

## Next (owner 2026-12-20: «Переводи все зоны на классик», in a new chat)

1. Enemy skills from VMaNGOS for **every remaining zone**, one PR per zone, before the druid: Redridge (23 enemies), Duskwood (24), Wetlands route (29), Hillsbrad (7), Alterac (16); dungeon bosses — separately. Same workflow as Westfall (#166): add the zone to `ZONES` in `scripts/build_creature_spells.py`, the generator stops on every effect type it does not know — add it to the generator and the engine (`165`), node tests in `test_enemy_skills_classic.cjs`, sim before/after (`sim_player_path.cjs 20 --only accept`), browser tests (time A/B against main, `run_ab` style), videos x1/x4 on a phone, evidence `docs/evidence/enemy-skills-<zone>-<date>.md`.
2. PR #167 (ESK2 b: dead `ai/spd/skills/phases` of 11 Classic enemies, guard test) is **not merged** by the owner's word: build the first zone (Redridge) on this branch `claude/confident-bell-j49xxh` so #167 becomes part of it, or close #167 and carry its commits. Each zone also drops the old fields of the bases whose clones become Classic (the guard test checks it).
3. The VMaNGOS snapshot `scripts/data/vmangos-creature-ai.json` already holds all 152 creatures of `classic-creatures.json`, so the lists and EventAI of every zone work offline. Spells not yet in `classic-creature-spell-misc.json` need `--db SOCKET --spell-csv DIR`: rebuild the MariaDB as in docs/source-map.md («Умения врагов»; the old scratch database is gone with this container) and download the four wago CSVs (commands in the generator docstring).
4. After the zones: druid, rogue (Э7); then Э8, Э9.

## Open owner questions

1. Westfall harder after PR 2 (ESK2 a) — accept as Classic or look at it in balance (item 6).
2. Still open: PLAN Х24, Х25.
