# AI handoff

Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас», «Очередь», rules 1–12). Requirements: [OPEN-WORK.md](OPEN-WORK.md). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## Last session (2026-12-11/12)

Merged into main before this session's map work: plan PLAN.md (#112), original Classic maps with zoom (#105), tests cleanup (#106), quest layers into the quest machine (#107–#109), names by system (#110), world map from zone files and `src/core/enemies.js` (#111).

КАРТА-1 part 1, after the owner played (three stacked PRs; owner approved merging them in order once CI is green):

- **#114 `claude/map-walk`** — a map touch no longer skips the walk (only «Пропустить»); camera follows the hero, «◎» returns; walk time by path length; road waypoints along Classic roads (`roads` third element, 58 roads in 7 zones; nvine–jasper removed), `scripts/draw_zone_roads.py`; test `scripts/test_map_walk_browser.py`.
- **#115 `claude/map-sheet`** — phone (portrait ≤720 px or landscape ≤599 px high): map fills the screen, journal is a bottom sheet (`#jhandle`); map ratio only from zone data (`--map-ratio`), old phone and 4:5 map rules removed from `styles.css`, `styles-2.css`, `styles-3.css`; desktop/tablet unchanged by screenshot.
- **#116 `claude/map-sharp`** — `scripts/sharpen_zone_maps.py` (Real-ESRGAN x4plus → ×3, 50/50 with the original, owner's choice) → `src/assets/<zone>.webp`, inlined by `scripts/core_sources.py`; build 46.4 → 40.8 MB. Needs PyTorch locally, not in CI. Also PLAN.md rule 12 (new zone order), this handoff.
- PR #113 (plan order, docs) is superseded by #116's PLAN.md.

## Next

Owner plays (bugs first, rule 6). Meanwhile the whole cleanup, item 1 first: tutorial quest actions as data (`290`/`310`). See PLAN.md «Очередь».

Known weak spots: Alterac road Dalaran–Gallows still crosses a ridge (no visible path on the Classic map); the tablet layout (721–999 px) is unchanged and poor.
