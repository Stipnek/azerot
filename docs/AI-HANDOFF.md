# AI handoff

Contents of the start documents with line ranges: `python3 scripts/doc_toc.py`. Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас» item 1). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-19)

- main = `96d334f` (#155 merged and published).
- Branch `claude/brave-planck-mzy6hn` (from `96d334f`): **Э7 mage part 2** — the rest of the Classic 1.12 trainer list. PR open, **waiting for the owner's «да» after phone screenshots; do not merge without it**. Record: [evidence/stat-01-mage-2-2026-12-19.md](evidence/stat-01-mage-2-2026-12-19.md).
  - Generator: 16 chains in `SPELL_CHAINS`, numbers in `mage_numbers` (`secs`, `restore`, `school`, `drain`, `taken`/`heal`); `--check` clean, only `classic-spells.json` changed.
  - `010` `MAGE_TRAINER` 32 skills (no teleports/portals). `226`: Counterspell (off GCD, non-boss caster, silence 10 s), Polymorph after Frost Nova (`stun` + `brk` + `poly`, 2–3 foes, beast/humanoid, not boss/target, no hero DoTs), Mana Shield (`drain`), Fire/Frost Ward (shared cd, reflect from talents, `120`), Remove Lesser Curse, mana gem (`mageGemUse`, called from `170` like the healthstone).
  - Х26 resolved: `heroDotted` (`130`) — Polymorph and priest Shackle never pick a target with the party's own DoTs.
  - Acceptance: mage worst spec below 70% on no level (was 3); other classes row for row. Fingerprint: 83 of 300 rows changed, all with a mage. `class-rules-known.json`: 195 entries `STAT01-E7M2`.

## Next

1. Owner review of mage part 2 (screenshots sent); answer the open questions below; merge only on «да».
2. Enemy and pet turns in seconds ([battle-enemy-seconds-2026-12-19.md](battle-enemy-seconds-2026-12-19.md)) — after mage part 2 unless the owner reorders.
3. Druid, rogue (Э7); Э8, Э9 after.

## Open owner questions

1. Dampen/Amplify Magic — owner 2026-12-19: «да, делай по этой схеме». Done on branch `claude/mage-dampen-amplify-1797691196` (stacked on #159): before-fight buff by the fight make-up (`mageMagicSetup`, `226`, called after enemy spawn in `110`), Magic Attunement available. Merge order: #158 → #159 → this PR, each only on the owner's «да».
2. Х28 fixed on branch `claude/hunter-scare-dots-1797690375` (stacked on the mage part 2 branch): Scare Beast and the succubus Seduction skip a target with hero DoTs. Its PR waits for #158.
3. Place of «enemy turns in seconds» in the queue (proposed: right after mage part 2). Still open: PLAN Х24, Х25.
