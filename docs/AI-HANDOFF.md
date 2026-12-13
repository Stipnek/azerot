# AI handoff

Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас», «Очередь», rules 1–13). Requirements: [OPEN-WORK.md](OPEN-WORK.md). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md) (Э2а steps 2–3 in detail there).

## State (2026-12-13, STAT-01 Э2б steps 1–2 on a branch)

main = `e25a5e8` (#136, Э1). Branch `claude/great-mccarthy-k78dpy` = Э2 work, not merged, no PR (Э2 merges together with Э3, design section 14). On it: Э2а step 1 `ccdcf5b`, step 2 `1da416b`, step 3 `b269d71`/`242e0dc` (owner accepted the quality steps 2026-12-12: «звучит логично… проверить»), then Э2б step 1 `bd959d4` (anchors, mana, spirit) and step 2 (this session: Classic ranks for every spell; owner 2026-12-13 «делаем сразу как должно быть», ranks now instead of after merge).

Э2б step 1 — spells, heals, mana, spirit (design section 17):
- Data: `scripts/build_classic_data.py` reads `spell_chain` (pinned SHA256) and the tooltip snapshot `scripts/data/classic-spell-tooltips.json` (Wowhead Classic, refreshed only with `--refresh-tooltips`; a normal build is offline) → `src/generated/classic-spells.json` (ranks of the anchor chains: level, mana, cast, min/max with per-level growth). Book ranks (AQ40/Dire Maul books named in `item_template`) are dropped; ranks without their own `spell_chain` row are recovered from `prev_spell`. `core_sources.py` inlines `CLASSIC_SPELLS`.
- Module `src/core/classic-stats.js`: `spellRank(ranks, level)` (highest trainer rank, first rank below its level), `rankAmount(n, level)` (growth up to the rank top; top of a range rounds up like Wowhead).
- `script-05/060`: `CLASSIC_SPELL_ANCHORS` (class → damage/heal anchor `[skill, game multiplier, cost skill]`), `classicSpells(cls, role, level)` → `{dmg, heal, manaUnit}`; `classicHero` returns `mana`, `spellCrit`, `spiritMana`; `heroStats` returns spell power `atk` = rank average / multiplier, `heal` likewise, `mana` = Classic pool × `manaUnit` (game cost of the anchor / mana of its rank).
- `script-05/110`: `roleAtk`, `roleHeal`, solo-healer ×2.2 removed; `applyClassicHero` sets `spellCrit` (Classic from intellect), `maxMana`/`mana` (from outfit intellect for companions), `spiritMana`, `spellSpread`, `healSpread`.
- `script-05/120`: hero spell damage and heals spread like the rank; DoT/HoT ticks unspread; `startTurn` sets `manaMark` after regen.
- `script-05/225` `manaRegenOf`: full spirit mana unless mana fell during the last own turn, else `castRegen` share (Meditation 5/10/15% — talent text changed in `240`; Spirit Tap 50% and ×2).
- Hero tab (`330`): «Сила заклинаний» label for magic heroes, Classic help texts, resource line shows spirit mana and the five-second rule.
- API: `classicSpells`, `manaRegenOf`, `CLASSIC_SPELLS`, `CLASSIC_SPELL_ANCHORS`.

Э2б step 2 — Classic ranks for every spell (design section 18):
- Generator `SPELL_CHAINS`: 95 game skills with mana → Classic chain and tooltip mode (dmg, heal, over, dmg+over, heal+over, dmg+heal, tick, absorb, judge, cost); talent expressions read at no talents; foreign spells on a chain dropped by name; `manaPct` for "% of base mana" costs. Full `--refresh-tooltips` takes ~5 min.
- `script-05/060`: `CLASSIC_SPELL_PARTS` (game multipliers of each part, checked against the AI code by the test), `spellParts`, `classicSpellBook` → `h.spellBook` (per skill: rank, cost in mana units, parts d/o/h/a with `ref` = rank number per game multiplier unit); `manaCostOf(h, skill)` replaces `SKILLS[s].mana` at every cost site (100, 130 via priest/paladin cost, 150, 225, 227).
- `script-05/120`: `spellPart(src, opt, key)`; `damage()` uses part d (direct) or o (tick, `opt.skill` = `f.skill`), `heal()` part h; base scales by `atk/atkBase` (`healBase`) so tavern bonus, talents and race keep working. `130`: `hot()` scales by part o, `absorbOf()` for Power Word: Shield; dots carry `skill` (150, 100, `dot()`); Ice Barrier absorbs its rank.
- Test `scripts/test_spell_ranks.cjs` (7 groups) replaces `test_spell_anchors.cjs`.

## Checks run (Э2б steps 1–2)

- `scripts/test_spell_ranks.cjs` passes (7 groups). `test_neutral_training_runtime.cjs`: the «waits for its resource» case now also zeroes `spiritMana`; passes.
- All node tests: 67 pass, the same 15 red as after Э2а step 2 (enemy scale until Э3); no crashes (TypeError/NaN) in their logs.
- `build_classic_data.py --check` passes; `check_source_edits.py`, `test_no_version_names.cjs`, `test_shared_modules.cjs` pass; `build_combined_preview.py` builds.
- Browser (Python Playwright 1.63.0, `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers`): `test_world_map_saves.py`, `test_hero_stats_browser.py`, `test_equipment_browser.py`, `test_hero_card_browser.py` pass. New player path not run (fails before Э3).

## Open questions for the owner (design section 17)

1. Tavern bonus `rb` still multiplies a companion's spells, heals and mana — the only way rarity strengthens a caster companion's spells (the section 16 set has no «+N spell damage»). Keep, or give caster sets spell power?
2. Training ×1.2 on spells in the 1–9 set (PLAY-11/12) stays — Classic has no such thing.
3. Pets stay on game numbers until Э3.

## Next

0. Э2в: wands (section 21: one shot + spell per turn, caster sets carry Classic wands) and Classic starting outfits by race and class (section 22: `scripts/build_start_outfits.py`, wago.tools CharStartOutfit + Wowhead tooltips, checked against item_template; old ids 920001-920084 replaced on load). Hero items have no spell power yet (no such quest reward exists). Next: Э3.
0. Э2б step 3 (design section 19): caster companions wear spell power (blue Classic set × quality step; `classic-outfits.json spellPower`, `companionOutfit().power`, `spellCoef` in 060); tavern bonus `rb` off for companions with a set; training ×0.5/×1.2 removed. Step 4 (section 20): stars +1% per star after the first to the whole set; companion set capped by the main hero's items (`gearRatio` × `COMPANION_CAP`, floor 0.5); caps to tune by simulation after Э3.
1. Done: a new rank shows in «Новое умение» as «Огненный шар — ранг 2», the book card says «ранг N» (script-06/300, 340; test_level_notify_browser.py). Next: owner answers on the questions above, then Э2в, Э3.
2. Glancing blows: find the exact 1.12 emulator rule before adding.
3. Э2в (starter outfits, wands), Э3 (enemies) — then one PR chain, merge together.

## Notes

- Wowhead pages (`www.wowhead.com/classic/spell=…`) return an empty 202 to scripts; tooltips at `nether.wowhead.com/classic/tooltip/spell/<id>` work. Tooltip comments `<!--pplID:from:to:base:perLevel×100(:1)-->` carry the per-level growth.
- MaNGOS Zero `npc_trainer` lists teaching spells, not learned ones (no DBC here): trainer ranks are told apart by excluding book ranks.
- MaNGOS Zero has Russian creature names only in `Translations/Translations/Russian/Russian_Creature.sql`.
- `git clone --filter=blob:none` of the MaNGOS repos hangs on blob fetches; use raw URLs for single files.
- Х12 (apt 403 on browser install in CI) still happens: re-run the failed job once.
