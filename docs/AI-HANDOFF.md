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

1. PR 1 = #154 (CI green: 33 success, 1 skipped): merge on the owner's direct «да».
2. PR 2 — show each turn whole, in order, x1 = real time 1:1 (owner 2026-12-18 after the length estimate; not a shared live timeline, not team vs team). Units act one after another as the engine computes them; a hero turn plays its 6 s by the stamps (`at` − turn start): cast bar for the cast's seconds and damage at `skill.end`, channel ticks at their seconds, white swings and wand, off-GCD skills — every skill visible. A cast that runs past 6 s finishes in that turn's display; the next turn starts from its first event (debt). Enemy and pet turns: their blows at the turn start. x2/x4/x8 divide the same time; pause, «Стоп», «Полигон», summary as before; test mode stays fast. Files `script-06/170-battle-playback.js`, `180-battle-start.js`, if needed `150-battle-fx.js`; visual style is the owner's. All `scripts/test_*browser*.py` and the CI python checks (Playwright 1.56 linked to `/opt/pw-browsers`, see the archive handoff); phone video or screenshots 412×915 ×2 (mage Fireball and Arcane Missiles, hunter, warrior at x1 and x4).
   Estimate (150 battles, median, enemy turn 0.8 s): one hero ~44 s at x1, 11 s at x4, 6 s at x8; party of three ~52 s / 13 s / 7 s.
3. Then mage part 2, druid, rogue (Э7); Э8, Э9 after.

## Open owner questions

1. PLAN Х27: the paladin's seal right after Judgement starts up to 1 s past the turn (46 of 1134 paladin actions). Not needed for the display (Claude's recommendation); the owner decides whether to forbid starting actions after 6 s — now or with the balance pass.
2. Still open: PLAN Х24, Х25, Х26.

Answered 2026-12-18: death on a shared timeline — moot, the battle is shown turn by turn (a unit never acts after its death in the display order).
