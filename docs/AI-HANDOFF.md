# AI handoff

Contents of the start documents with line ranges: `python3 scripts/doc_toc.py`. Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас» item 1, Э7). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-17, night)

- main = `4a1a3ec`: #149 merged (hunter parts 2–3).
- Branch `claude/wizardly-pasteur-6d6bvd`: **Э7 warlock part 1**, not merged, no PR yet (the owner merges only on a direct «да» after approving the phone screenshots). Contents:
  - Classic 1.12 trainer list to 60 (`WARLOCK_TRAINER`, `010`; 21 skills, the same for every spec) and ranks from `src/generated/classic-spells.json` (`SPELL_CHAINS` and `warlock_numbers` in `scripts/build_classic_data.py`);
  - three talent trees (50 nodes, `scripts/data/classic-warlock-talents.json`, `WARLOCK_AFF/DEMO/DESTRO` in `240`, window `src/talents/warlock.json`, backgrounds 301–303);
  - one AI with durations in seconds in `229-warlock-classic.js`: Demon Skin/Armor the whole fight, curses (one per enemy), DoTs, Fear and Howl holding their seconds, Death Coil, Drain Life/Soul (one hit roll at application), Life Tap, Dark Pact, Health Funnel, Hellfire, Rain of Fire, finishers;
  - demon talents act on the demon (`090`: `skillMul`, `castCut`, `cdCut`).
- Owner decisions 2026-12-17: no soul shards; a healthstone for every party hero; the soulstone on the healer, once a fight; Firestone/Spellstone in Э8; a dead demon is resummoned in combat.
- Evidence: [evidence/stat-01-warlock-2026-12-17.md](evidence/stat-01-warlock-2026-12-17.md). Acceptance: the warlock is below 70% only at 13 (Destruction 69%; before 45–65% at 13 and 16–20). The other classes are line-for-line unchanged.
- Checks run: all `scripts/test_*.cjs` green (new `test_warlock_classic.cjs`); `build_classic_data.py --check`, `build_talent_window.py --check`, `check_source_edits.py` and `icon_assets.py` clean; 16 browser tests passed locally (python-playwright 1.63 on the preinstalled Chromium; CI uses 1.56). Screenshots: `test-results/warlock-shots/` (412×915 ×2; not committed).

## Next

1. The owner approves the screenshots, then «да» → PR, CI green → merge.
2. Warlock part 2 (second PR): healthstone and soulstone, demon resummon in combat (instead of the invented 3-turn return in `090` PET_REVIVE) with Fel Domination and Master Summoner, Demonic Sacrifice, Soul Link, Curse of Exhaustion, Improved Healthstone/Drain Soul, Banish, Drain Mana, Curse of Recklessness, Shadow Ward.
3. Then mage, druid, rogue; Э8 items and Э9 consumables after.

## Open owner questions

- Warlock at 13, Destruction 69% (threshold 70%): numbers were not tuned.
- Searing Pain «high threat»: no number in MaNGOS `spell_threat` or the client SpellEffect, so its threat is ordinary. Is a number needed?
- Improved Succubus: the 1.15 client renamed it Improved Sayaad and changed the icon. The game uses the 1.12 name; the icon is still the client's — the owner picks.
- Demon spell power +15% of the warlock's (MaNGOS has it, original 1.12 likely not).
- Felhunter Tainted Blood icon: placeholder, the owner picks.
- Hunter pet happiness ×1.25 applies to white damage only — check against Classic.
- PLAN Х24 (rename «учебный набор» / `neutralTraining`) and Х25 (Mind Flay and Arcane Missiles still roll a miss every tick).

Future (PLAN «Записано на будущее», not now): one place for all pre-fight choices; companions' pre-fight choice easier to reach; warlock demon quests (10/20/30).
