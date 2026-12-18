# AI handoff

Contents of the start documents with line ranges: `python3 scripts/doc_toc.py`. Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас» item 1, Э7). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-18)

- main = `4fb3a7e`: #151 merged (warlock part 2, live).
- PR [Stipnek/azerot#152](https://github.com/Stipnek/azerot/pull/152) (branch `claude/trusting-pascal-qp84fr`): small cleanup — PLAN journal wording (Curse of Exhaustion), «Записано на будущее» (no mage teleports/portals; walking between zones later), Э9 water note, browser test of the «Жертвоприношение до боя» block. Waits for the owner's «да» after the phone screenshot.
- Branch `claude/mage-classic-qp84fr` (from `4fb3a7e`): **Э7 mage part 1**, no PR yet (the owner merges only on a direct «да» after approving the phone screenshots). Contents:
  - generator: mage chains in `SPELL_CHAINS`, `MAGE_TALENTS`, `MAGE_NUMBERS`, `mage_numbers` (`scripts/build_classic_data.py`); `--check` clean, other classes unchanged; Frost Armor 168 tooltip added;
  - trainer list 16 skills to 34 (`MAGE_TRAINER`, `010`), the same for every spec; talent-only: Pyroblast, Blast Wave, Combustion, Presence of Mind, Arcane Power, Ice Barrier, Cold Snap, Ice Block;
  - three talent trees (49, `scripts/data/classic-mage-talents.json`, `MAGE_ARCANE/FIRE/FROST` in `240`, window `src/talents/mage.json`, backgrounds `bg-41/61/81`);
  - one AI `226-mage-classic.js` (old mage branches in `150` removed, `frostNova()` and the kite branch too); channels by `130`, Arcane Missiles roll to hit once (X25 closed for the mage); slows only on running; Frost Nova roots only enemies in melee with the mage; Blink only after the nova; Ice Block and Evocation once a fight / once a dungeon run (`iceBlockUsed`, `evocUsed` in carry, `180`, rest refreshes); armor by spec and level and Arcane Intellect (whole party, highest rank) the whole fight;
  - removed: invented spec passives (shatter, arcconc, arcinst), battle-start «Мана-щит» (`CLASS_TOOLS` now empty), mage training ward, old Presence of Mind (double damage), combust +40%, Arcane Power ×1.3 in `120`;
  - names ruRU (Чародейские снаряды, Чародейский взрыв, Мощь тайной магии; effect names from Wowhead locale 7), icons in `script-04` (`skill:`), `100`/`230` (`effect:`), 6 icons vendored.
- Evidence: [evidence/stat-01-mage-2026-12-18.md](evidence/stat-01-mage-2026-12-18.md). Acceptance: the mage's worst spec below 70% on 4 levels instead of 10 (55–67% instead of 21–68%); Fire below 70% on 2 levels instead of 10; Frost at 18–20 weaker than on main (55–68% vs 68–78%: the old frost lived on invented passives). Other classes line for line unchanged. Fingerprint: 105 of 300 rows changed, every one with a mage.
- Checks run: all `scripts/test_*.cjs` green (new `test_mage_classic.cjs`, 11 groups; 13 old tests updated for the 1.12 mage — see the evidence file); `build_classic_data.py --check`, `build_talent_window.py --check`, `check_source_edits.py`, `icon_assets.py`, `test_coin_assets.py` clean; `build_game.py`, `build_combined_preview.py` built; browser tests — see «Browser» below.
- Size: about 820 added / 170 removed lines of code and tests (without generated data and assets) — part 1 only; part 2 is a separate PR.

## Next

1. Owner: screenshots of PR #152 (sacrifice block) and of the mage (book, three trees, a fight with a channel and the summary) → «да» → open the mage PR.
2. Mage part 2: Polymorph (as Shackle: `brk`/`shackleUp`), Counterspell (as Shield Bash / Pummel), Mana Gem (as the healthstone: below 35% mana, once a fight, only the mage — Wowhead: BoP, Unique), Conjure Water/Food (book only; water is Э9), Mana Shield, Fire/Frost Ward, Amplify/Dampen Magic, Remove Lesser Curse, Slow Fall, Detect Magic (book, out of combat); PLAN Х26 (control on a burning target) with Polymorph.
3. Owner 2026-12-18: right after the mage — real-time battle (one timeline in seconds, everyone acts at once), two PRs (PLAN «Записано на будущее»). Then druid, rogue (Э7); Э8, Э9 after.

## Open owner questions

1. Frost Nova roots are not broken by damage — the existing rule for every root in the game (`160`). In Classic damage can break the nova. Keep the one rule or make all roots Classic?
2. Retreat from a rooted enemy happens at the start of the mage's next turn (`distanceTurn`, `160`), so a rooted enemy in melee hits once more. In Classic the mage walks away right after the nova.
3. Frost at 18–20 is weaker than before (no invented passives); balance is for the single balance pass (rule 14) — fine?
4. PLAN Х24 (rename «учебный набор» / `neutralTraining`), Х25 (Mind Flay still rolls a miss every tick), Х26 (Shackle broken by Flamestrike's burn).

## Browser

Python-playwright 1.56 with the preinstalled Chromium 1243 linked as 1194 (`PLAYWRIGHT_BROWSERS_PATH` to a folder of symlinks). Run on 2026-12-18: all 37 `scripts/test_*browser*.py` and the other python checks from CI (`test_combined_preview`, `test_dungeon_lobby`, `test_entry_preview`, `test_hero_layout`, `test_hero_skill_groups`, `test_hero_tree_navigation`, `test_mobile_art`, `test_neutral_training_combined`, `test_party_quest_ui`, `test_world_content_snapshot`, `test_world_map_saves`, `test_coin_assets`) — green.
- `test_entry_preview` needs `build_entry_preview.py` first; `test_hero_layout` needs the build made at the committed HEAD (build identity check).
- `test_hero_layout` updated for the mage: the «Таланты» tab is expected for every class with a 1.12 tree (`src/talents/<cls>.json`), and the book's expected list includes talent skills (Pyroblast, Blast Wave, Combustion), as for the other classes.
- Battle log fix found by the screenshots (`script-06/170-battle-playback.js`): the turn's damage is named after the main skill, not an instant off-GCD one (it read «Присутствие разума по 5 целям»; the same happened before with Inner Focus / Divine Favor); hits on one target (channel ticks) count as one target, not «по 5 целям». Battle browser tests re-run green after it.
- Phone screenshots (412×915 ×2, not committed): `test-results/mage-shots/` — book, three trees, Polygon fight with Arcane Missiles channelling, summary.
