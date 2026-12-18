# AI handoff

Contents of the start documents with line ranges: `python3 scripts/doc_toc.py`. Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас» item 1, real-time battle). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-18)

- main = `e0d3b25`: #153 merged (Э7 mage part 1). The live deploy of #153 was not checked in this session.
- Branch `claude/beautiful-davinci-2vn4vq` (from `e0d3b25`): **real-time battle, PR 1 — battle seconds in the engine**. Not pushed as a PR yet: the owner opens/merges only on a direct «да». Contents:
  - new part `src/scripts/script-05/125-battle-clock.js`, the one source of the battle second: one readiness tick = 6 s × `HERO_SPEED` / `TM` = 0.6 s; a turn starts at (ticks − overshoot / effSpd) × 0.6; inside a hero turn — `h.clock` × `secRate` (100 / effSpd at the turn start); channel ticks at their own second; time never goes back for one participant;
  - `emit` (`120`) stamps every event with `at` (seconds from the start, 1 ms); `skill` with a cast and `chan` also carry `end`; hooks in `nextActor`, `step`, `spendTime`, `spendGcd`, `autoAttack`, `use`, `channel`, `chanRun`, `heroClockStart/End` (`130`); API: `BATTLE_TICK_SEC`, `chanTicks`;
  - new test `scripts/test_battle_timeline.cjs` (7 checks); `docs/source-map.md` row for `125`.
- Proof that the battle did not change: [evidence/battle-realtime-2026-12-18.md](evidence/battle-realtime-2026-12-18.md) — 450 battles, 65 448 events and the battle log byte for byte without `at`/`end`; `test_arms_proto` sha the same; `sim_player_path.cjs 20 --only accept` line for line; the HTML fingerprint differs only by this PR's code.
- Checks run: all 89 `scripts/test_*.cjs`, `build_classic_data.py --check`, `build_talent_window.py --check`, `check_source_edits.py`, `icon_assets.py` — green. Browser tests not run (the UI does not read `at` yet; they are part of PR 2).
- Size: about 60 lines of engine code and 130 lines of test.

## Next

1. PR 1: owner «да» → open the PR, green CI, merge.
2. PR 2 — show the battle on the timeline (`script-06/170-battle-playback.js`, `180-battle-start.js`, if needed `150-battle-fx.js`): the player runs on a clock, events with `at` ≤ now × speed appear, cast bar and channel bar in real seconds (`skill.end`, `chan.end`), x2/x4/x8 speed the same timeline; pause, «Стоп», «Полигон», the summary as before; test mode stays fast. All `scripts/test_*browser*.py` and the CI python checks (Playwright 1.56 linked to `/opt/pw-browsers`, see the archive handoff); phone video or screenshots 412×915 ×2 to the owner (mage Fireball and Arcane Missiles, hunter, warrior at x1 and x4).
3. Then mage part 2, druid, rogue (Э7); Э8, Э9 after.

## Open owner questions

1. **Death on the timeline (before PR 2).** The engine runs a unit's whole 6 s turn at once, so on the shared timeline a unit can be hit or act after the moment it died (300 battles: 45% of deaths get a later hit, 18% a later own action, up to 6.6 s). The engine cannot change (the outcome must stay). Display options: (a) a unit falls no earlier than its last event — recommended; (b) show as is.
2. PLAN Х27 (a paladin seal right after Judgement starts past the 6 s turn, pre-existing, changes the paladin's fight if fixed) — fix now or with the balance pass?
3. Still open: PLAN Х24, Х25, Х26.
