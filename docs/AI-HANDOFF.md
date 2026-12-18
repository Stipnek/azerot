# AI handoff

Contents of the start documents with line ranges: `python3 scripts/doc_toc.py`. Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас» item 1, Э7). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-17, late night)

- main = `21a83ea`: #150 merged (warlock part 1).
- Branch `claude/compassionate-ritchie-2e7gqv`: **Э7 warlock part 2**, not merged, no PR yet (the owner merges only on a direct «да» after approving the phone screenshots). Contents:
  - generator: 13 new chains in `SPELL_CHAINS` (healthstone, soulstone, banish, drainmana, creckless, shadowward, exhaustion, sacrifice, soullink, four summons) and their numbers in `warlock_numbers`; old skills unchanged;
  - trainer list 27 skills (+ Create Healthstone 10, Curse of Recklessness 14, Create Soulstone 18, Drain Mana 24, Banish 28, Shadow Ward 32);
  - `229-warlock-classic.js`: healthstone for every party hero (used by itself below 35% health, once a fight), soulstone on the healer (no healer → the warlock; once a fight, in a dungeon once a run, carried by `soulstoneUsed`), dead demon resummoned (10 s cast as turn debt; Fel Domination, Master Summoner), Demonic Sacrifice below 20% demon health, Soul Link, Curses of Exhaustion and Recklessness, Banish, Drain Mana (creatures' Classic mana now on the enemy, `110`), Shadow Ward, Improved Healthstone and Drain Soul/Mana;
  - `090`: the invented 3-turn PET_REVIVE removed (a dead hunter pet waits for Revive Pet as before);
  - `120`: Demon Armor no longer adds an invented 15% damage reduction on top of its armor (bug: 1000 hit → 738 instead of 888);
  - Fel Concentration (with Drain Mana) and Intensity also keep a channel against blows during it (owner 2026-12-18), `warlockKeepChance` in `229`, used by `chanHits` in `130`;
  - effect names as in Classic: «Воскрешение камнем души» (20707) and the four Demonic Sacrifice buffs, with `effect:` entries in the icon registry (`script-04`), icon `spell_shadow_soulgem` vendored.
- Review fixes 2026-12-18 (branch `claude/cool-darwin-ra9y04`, on top of `f260bb9`): Curse of Exhaustion slows only running and is actually cast (`approachComing` in `160`); death ends a channel before the soulstone; the raised warlock gets Demon Skin/Armor back and loses Soul Link and Sacrifice; Soul Link breaks in `kill`. Owner 2026-12-18: no sacrifice with Soul Link; summons unlimited, Fel Domination once (a dungeon: once a run); the Sacrifice buff lasts its Classic 30 min (times from a minute shown in minutes). See the evidence file, section «Независимая проверка».
- Evidence: [evidence/stat-01-warlock-2-2026-12-17.md](evidence/stat-01-warlock-2-2026-12-17.md) (sources, adaptations, acceptance). Acceptance: the warlock's worst spec ≥ 90% at every level 2–20 (13: 69 → 90); all of the gain comes from the stones (with them switched off the output equals main line for line). Other classes line-for-line unchanged.
- Checks run: all 87 `scripts/test_*.cjs` green; `build_classic_data.py --check`, `build_talent_window.py --check`, `check_source_edits.py`, `icon_assets.py`, `test_coin_assets.py` clean; browser tests (python-playwright 1.56 linked to the preinstalled Chromium 1243) — see the evidence file. Screenshots: `test-results/warlock2-shots/` (412×915 ×2; not committed).

## Next

1. Warlock part 2 — PR #151 (owner 2026-12-18: «в лайв»: sacrifice buff holds the whole dungeon run, carried as `sacrificed`; Banish ending inside a turn works like a stun — the enemy acts the rest of the turn and takes damage in the same share, `banishCover` in `229`).
2. Then mage, druid, rogue (Э7); Э8 items (Firestone, Spellstone) and Э9 consumables after.

## Open owner questions

- (resolved 2026-12-18) The sacrifice buff holds the whole dungeon run; Banish partial turn symmetric.
- (resolved 2026-12-18) Demonic Sacrifice is the player's choice before the fight: block «Жертвоприношение до боя» in «Отряд» (save key `hero.sacrifices`, like `traps`); the chosen demon stays out, the buff runs 30 min; the AI never sacrifices in combat. Owner to approve the block's look (phone screenshot).

- Solo warlock (no healer in the party) puts the soulstone on himself. It is worth only 0–3% in acceptance (18–20). Keep, or soulstone only on another hero?
- Curse of Recklessness only on a boss with two physical fighters — fine as the rule?
- PLAN Х24 (rename «учебный набор» / `neutralTraining`) and Х25 (Mind Flay and Arcane Missiles still roll a miss every tick).

Future (PLAN «Записано на будущее», not now): one place for all pre-fight choices; companions' pre-fight choice easier to reach; warlock demon quests (10/20/30).
