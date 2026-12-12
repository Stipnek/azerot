# AI handoff

Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас», «Очередь», rules 1–13). Requirements: [OPEN-WORK.md](OPEN-WORK.md). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-12, STAT-01 Э1 merged, Э2 started)

main = `e25a5e8` (#136 Э1 merged on the owner's word after green CI; pages publish follows, the game is unchanged). Э1 was built on branch `claude/great-mccarthy-k78dpy`; the branch was restarted from main for Э2. The game does not change: `scripts/build_fingerprint.py` gave the same three hashes before and after (`a807a95…`, `8fc0c61…`, `554b252…`).

- `scripts/build_classic_data.py`: MaNGOS Zero database pinned at `325948a` (SHA256 per file; downloads from raw.githubusercontent.com; `--raw DIR` to reuse a download; `--check` added to `scripts/check_source_edits.py`) → `src/generated/classic-stats.json` (40 race+class tables 1–60, class base HP/mana), `src/generated/classic-creatures.json` (creatures of our enemies, creature class base numbers 1–63).
- `scripts/data/classic-creatures.json`: enemy → Classic creature with basis (quest objective checked against `quest_template`, unique NPC, same ruRU name, English name); one rule: every fight level within ±4 of the creature's Classic range. 94 mapped, 29 `unmapped` with reasons.
- `src/core/classic-stats.js`: emulator formulas (server `b7fface`): HP/mana, attack power, weapon hit with normalization, crit/dodge/spell crit, armor, spirit mana per tick/turn, armor reduction, melee miss, spell hit, one-roll attack table, creature at level. Not inlined into the build yet.
- `scripts/test_classic_stats.cjs`: numbers from the emulator tables and code; mapping coverage and level rule; module absent from the build. Three deliberate formula breaks were each caught.
- Docs: design section 13 (what was done, emulator facts that differ from the game, two owner questions for Э3), PLAN «Сейчас», OPEN-WORK STAT-01, source-map, DEVELOPMENT.

## Checks run

All 79 `scripts/test_*.cjs` pass; `scripts/check_source_edits.py` passes; `build_classic_data.py --check` passes from a fresh download; `build_combined_preview.py` + `build_fingerprint.py` — same fingerprint. Browser tests not run (no game change).

## Э2 (started)

- Plan and bridges: design section 14 (PRs Э2а hero numbers, Э2б spells/heals via Classic reference spells, Э2в starter outfits and wands; all merge together with Э3).
- Э2а step 1 done on `claude/great-mccarthy-k78dpy` (`ccdcf5b`): module and data inlined (`core_sources.py`), `const CLASSIC` in `script-05/060`, `Battle.classic`; all 79 node tests pass, battle fingerprint unchanged.
- Owner decisions after the plan (design sections 14 and after, PLAN journal 2026-12-12):
  - «не придумывай своего — как в Classic; недостающие факты искать в интернете (Wowhead, warcraft.wiki.gg, код MaNGOS Zero); если что-то не работает — спрашивать, будем адаптировать»;
  - companions (no gear): as if wearing a full set of their own quality at their level (grey/green/blue…), numbers from real Classic items of that quality and level (Wowhead);
  - Classic spell ranks for all classes, copied from WoW (Wowhead) by a generator; the hero always uses the highest available rank (AI never picks a rank); a new rank is announced like a new spell («Огненный шар — ранг 3»); no retail-style percentages. Physical skills without rank numbers: percent of the Classic weapon hit;
  - the owner plays after Э2–Э7 (not after Э3); mana, mana costs and spirit move to Э2б as one system.
- Next (Э2а): hero HP, armor, crit, miss, auto-attack and physical skills on Classic numbers — only Classic rules (remove role multipliers `roleHp`/`roleAtk`, `heroDmgMod`, warrior-only `enemyDodge`; melee miss shown as dodge, decision 11). Weapon numbers: gear items carry `dmg`, `speed`, `weaponType`, `twoHand` (script-06/020 `equippedWeapon` passes only the type today; party args in 110-prep-roster and 180-battle-start). Armor: hero absolute armor (items + 2×agility) → `CLASSIC.armorReduction` by attacker level in `damage()` (120, line ~140). Miss: 120 line ~66 (`lvlMiss`). Auto-attack: 130 `autoAttack` (`AUTO_MULT` × atk today). Users of the old numbers: `heroStats` (110, 225, 227, 100, 150, 250, script-06/330, 350), `AUTO_MULT` (130, 210, script-06/100, 230, 340), `ATKMUL`, `MANA_CFG`, `lvlMiss` (120), `critMul`, `healPow`.

## Done earlier this session

1. Owner answered design section 13 (2026-12-12, «А, А»): unmapped enemies with a real Classic creature are split by zone into real creatures (zone quest edits), invented ones stay and are rescaled to the fight level; an enemy outside its Classic level takes damage and armor from the creature class base at the fight level (deliberately unlike the emulator). Owner asked for the PR of Э1.
2. Э2+Э3 (merge together): inline the module and data (`core_sources.py` + `lib_engine_load.cjs` markers), heroes then enemies on Classic numbers; battle fingerprint `test_arms_proto`, simulators before/after, new-player path.

## Notes

- MaNGOS Zero has Russian creature names only in `Translations/Translations/Russian/Russian_Creature.sql` (`locales_creature.sql` in FullDB is empty).
- `git clone --filter=blob:none` of the MaNGOS repos and then `git grep`/`ls-tree -l` fetches blobs one by one and hangs; check out single files or use raw URLs.
- Х12 (apt 403 on browser install) still happens: re-run the failed job once.
