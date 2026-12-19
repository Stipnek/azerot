# AI handoff

Contents of the start documents with line ranges: `python3 scripts/doc_toc.py`. Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас» item 1). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-19)

- main = `65a8931`. Merged and published (owner: «если всё норм — вливай в лайв»): #158 mage part 2 (the rest of the Classic 1.12 trainer list, Polymorph, Counterspell, mana gem, Mana Shield, wards, Remove Lesser Curse; Х26), #159 Х28 (Scare Beast and succubus Seduction skip a target with hero DoTs), #160 Dampen/Amplify Magic before the fight by its make-up (`mageMagicSetup`, `226`, called after enemy spawn in `110`), Magic Attunement available. «Publish Azerot» succeeded for all three; the live build contains the new code. Record: [evidence/stat-01-mage-2-2026-12-19.md](evidence/stat-01-mage-2-2026-12-19.md).
- The mage is complete for Э7. Acceptance: mage worst spec ≥ 78% on every level 9–20.
- Stacked PRs merged with squash: each next branch needed `git merge origin/main` (docs conflicts; code identical). Next time prefer one branch per PR from fresh main.

## Next

1. Enemy and pet turns in seconds ([battle-enemy-seconds-2026-12-19.md](battle-enemy-seconds-2026-12-19.md)), unless the owner reorders.
2. Druid, rogue (Э7); Э8, Э9 after.

## Open owner questions

1. Still open: PLAN Х24, Х25.
