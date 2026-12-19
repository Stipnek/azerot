# AI handoff

Contents of the start documents with line ranges: `python3 scripts/doc_toc.py`. Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас» item 1). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-19)

- main = `a1aade6` (#158–#160 mage part 2, Х28, Dampen/Amplify; #162 plan).
- Branch `claude/vibrant-albattani-ud7p1k` (pushed, **no PR yet**): enemy and pet turns in seconds ([task](battle-enemy-seconds-2026-12-19.md), [evidence](evidence/battle-enemy-seconds-2026-12-19.md)). One display `turnPlay` (`script-06/170`) for hero, enemy and pet; `swingMark` (`script-05/130`, called in `170-step` and `090 petAct`) marks from which second and how often a fighter hits — display only. Engine unchanged: event stream without `at`/`end` byte-identical (`5b503dde…`; after the white-hit renames — also without the `auto` event name, `3e242972…`), acceptance identical, arms baseline unchanged. Browser tests 2267 s vs 2304 s on main (all 39 green; `test_quest_pull_browser.py` moved to `?testspeed=64`).
- Owner after the videos (2026-12-19): one pause for actions and turns (`actionGap`, `170`), Classic names of white hits (`AUTO_NAME`, `010`: «Атака», «Автоматическая стрельба», «Выстрел»), no x16, no cast bars for pets — done on the branch. Browser tests 2146 s vs 2304 s on main.
- Videos x1/x4 and screenshots were sent to the owner (phone 412×915 ×2, `test-results/enemy-seconds/`, not in git).

## Next

1. Open ONE PR from this branch; merge only after the owner's explicit «да» and green CI (merge publishes via `pages.yml`).
2. Enemy skills from Classic data (Slice 1 step 5) — another chat, after this PR is merged. An enemy skill event with `end` already plays as a cast on its own seconds in `foeTurnParts`; a cast bar for enemies still needs `castFill` (`script-06/130`) to accept non-hero units. Tail Х29 (mind-controlled enemy swing rate).
3. Druid, rogue (Э7); Э8, Э9 after.

## Open owner questions

1. Still open: PLAN Х24, Х25.
