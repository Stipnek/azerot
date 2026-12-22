# AI handoff

Contents of the start documents with line ranges: `python3 scripts/doc_toc.py`. Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас» item 1). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-22)

- main = `ac5931e` (#169 VMaNGOS snapshot of every creature of every zone; #168 Redridge before it).
- Branch `claude/zealous-johnson-2tccrg`: **enemy skills PR 4 — Duskwood** (VMaNGOS), pushed, PR not opened yet; waits for the owner's «да» (no video: owner 2026-12-22 «пару фоток и норм»; screenshots in `review-enemy-skills/duskwood/`, not in the repo). Evidence: [evidence/enemy-skills-duskwood-2026-12-22.md](evidence/enemy-skills-duskwood-2026-12-22.md).
- New generator effects: weapon damage (17), fear (aura 7), crit % (52), stats by kind (aura 29 misc -1..4), school immunity without stun, summon count (= points), `ADAPTED` (spell and its removal skipped) + `bane` (Morbent's Bane at the pull). Skipped: model change (56), a proc that recasts the same spell on a friend of the target (Wandering Plague spread).
- Engine 165: `statloss` by stat — AP on the fly (`foeStatAP`, `foeStatRAP`), health/mana/crit/spell crit/dodge/armor/spirit by `foeStatSync` (on apply and at every turn start, 170); fear = stun with `fear`, DR on players; `fimmune` (school immunity, checked in `damage`), `fcrit` (enemy crit), several summons.
- Display fix (script-06/170): an old enemy's turn damage splits into equal shares (differ by at most 1).
- Not converted: `nightbaneWorgen` — only in `dw_worgen1`, a fight no quest or screen reaches (tests only).
- Browser tests: **rebuild `preview/combined.html`** (`build_combined_preview.py`) after any script-06 change — the browser tests load it; `build_game.py` alone does not.
- No database needed for the next zones: every spell of every creature is in the snapshots (#169).

## Next

1. Owner «да» on the Duskwood PR → open PR, green CI, merge squash (merge publishes).
2. Owner 2026-12-22 («40 минут на x256? жесть»): **speed up the browser tests** as its own PR — only 5 of 39 use `?testspeed=N` (script-06/230, up to 256); the slowest (parallel run): neutral_training 322 s, new_player_path 237, skill_icons 231, elwynn_gather 164, talent_window 141, quest_gather 131, quest_loot 129 — mostly page work per class/spec, not battles. The alternating A/B with main is cancelled by the owner; run the branch 4 in parallel. `test_battle_turn_seconds_browser.py` measures real seconds and fails under parallel load — run it alone.
3. Then the next zone: **Wetlands route** (29 enemies), then Hillsbrad (7), Alterac (16), dungeon bosses. `test_battle_turn_seconds_browser.py` «old enemy» is Alterac `al_contract` (last zone — move it to its Classic part then).
4. After the zones: druid, rogue (Э7); then Э8, Э9.

## Open owner questions

1. Redridge and Westfall harder after the Classic skills (ESK2 a, д) — accept as Classic or look in balance (item 6).
2. Still open: PLAN Х24, Х25.
