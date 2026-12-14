# AI handoff

Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас» item 0, rules 1–14). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-14, review of the player path after STAT-01)

- main = `21fa419`: #137 merged with the whole chain (#138 Э3, #139 6 s turn budget, channels, cast bar); the deploy job succeeded, so it is live.
- Branch `claude/modest-mccarthy-hdbq6b`: fix Б1 — a hero channel stays open when the fight ends in another unit's turn (the companion kills the last enemy during Arcane Missiles), and the green cast bar stays on the «Победа» screen. `chanEndAll` in `script-05/130-auto-use.js`, called at the end of `step` (`170-step.js`). Fix Б2 on the same branch — the main hero's skill bar (and «Пулл») is drawn when the fight starts and dimmed in enemy turns: `renderSkillBar` in `script-06/140-skill-bar.js`, called from `beginBattle` (`180-battle-start.js`); new `scripts/test_skill_bar_start_browser.py` (CI hero-layout, part icons-bar). Fix Б3 on the same branch — `test_quest_pull_browser.py` holds the fight before its first turn (`__pullStart`). Card К5 on the same branch — the vendor's generated weapons (no Classic damage numbers) are not for sale: flag `noDamage` in `vendorGear` (`script-06/020-quest-gear-inventory.js`), `vendorItemPrice` (`360-gear-vendor.js`); `lib_reference_gear.cjs` skips them.

## Review results (read-only, 2026-12-14, main `21fa419`)

Path sim over every Elwynn and Westfall quest, 8 classes, every spec from 10, 1/2/3 enemies, 20 seeds, three gear modes (starter kit; best quest armour + best real quest weapon; green outfit); group quests with 2 and 3 heroes. About 160k fights: no exceptions, no hangs, no «Бой затянулся». The two zones end at level 16. Scripts were scratch tools, not committed.

- Б2 (fixed): no skill bar and no «Пулл» until the hero's first turn (`180-battle-start.js` empties the bar; `140-skill-bar.js:118–119` keeps it empty in enemy turns).
- Б3 (fixed in the test): `test_quest_pull_browser.py` flaky locally (1 of 5 passed; green in CI): the pause comes after the hero turn is already computed; group part sometimes never shows «Пулл» in 60 s (cause not found).
- Tool: `scripts/lib_reference_gear.cjs` value ignores weapon damage and picks vendor weapons, which have no damage numbers.
- Cards for the owner: К1 class gap at 10–16 (rogue 7–15% and Arms warrior 32% win against 2 enemies in quest gear; warlock loses ~1% HP against 1); К2 pets on old rules (imp attack ×3.8 at 10, 60–68% of warlock damage; wolf HP 3× hunter); К3 group quests trivial (3 heroes 100%, Hogger included; 2 heroes ~100% in early ones, against BAL-06) — fight levels are 2–6 below the Classic quest levels (23/53 Elwynn, 13/27 Westfall); К4 Elwynn murlocs are Westfall's Murloc Coastrunner with an invented 170% skill; К5 (fixed) all 30 vendor weapons have no damage, buying one leaves the hero unarmed; К6 BAL-04 «3–5 hits» vs the 6 s budget (casters kill in their first turn); К7 zones cap at 16, wf_coast2 is a level-20 fight.

## Checks run (last commit)

- К5: Node 83 of 83 (`test_vendor_gear.cjs` fails without the fix); `test_vendor_frame_browser.py`, `test_equipment_browser.py`, `test_starter_kit_browser.py`, `test_hero_stats_browser.py` pass.

- Б3: `test_quest_pull_browser.py` 5 of 5 local runs pass (before: 1 of 5). Б2 also: `test_new_player_path_browser.py` 8 of 8.

- Б2: Node 83 of 83; `test_skill_bar_start_browser.py` fails without the fix (no bar before the first turn) and passes with it (phone and desktop); skill bar, unusable, icons, battle numbers, cast bar, battle summary, spec switch, fight charges, quest mechanics, quest pull pass.
- Б1: Node 83 of 83; new case in `test_turn_budget.cjs` fails without the fix (seed 5) and passes with it. `check_source_edits.py`, `build_classic_data.py --check` ok; build and combined preview ok.
- Browser: `test_cast_bar_browser.py`, `test_battle_summary_browser.py`, `test_new_player_path_browser.py` (8 of 8) pass; the scratch browser repro finds no such fight in 4000 seeds × 1–3 enemies after the fix (before: seed 16, bar «Чародейские стрелы 1 с» after the win).

## Next

1. PR of this branch (Б1–Б3, К5); merge only on the owner's explicit «yes». Then Э4 with the path simulator in its acceptance (PLAN «Сейчас»).
