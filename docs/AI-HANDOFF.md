# AI handoff

Contents of the start documents with line ranges: `python3 scripts/doc_toc.py`. Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас» item 1, Э4б). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-15)

- main = `8bcfeac` (#143 merged and deployed 2026-12-15 on the owner's «да»: Э4б part 2 — shield block value, Last Stand, Sweeping Strikes, dead warrior AI removed; plan rule 15). Before it `eefd616` (#142, Э4б part 1).
- Branch `claude/confident-carson-yjleey` = **Э4б part 2** — merged as PR #143: shield block value, Last Stand and Sweeping Strikes as in Classic, dead warrior AI removed, block value on the hero card, a shield in the simulator's Protection set.
- Evidence: [evidence/stat-01-warrior-shield-2026-12-15.md](evidence/stat-01-warrior-shield-2026-12-15.md) — table, commands run, acceptance before/after, not done.
- Owner 2026-12-15: «да делай все по войну» — paladin block stays −30% until Э6 (option «б»); «Доделывай все здесь» — all of it in PR #143; «по вопросам да и да» — a shield in the simulator's Protection set from 10, the block value on the hero card.

## What part 2 did (code)

- `CLASSIC.shieldBlockValue(block, str)` (core): shield block + Str / 20 − 1, ≥ 0 (cmangos `Player::GetShieldBlockValue`).
- Data through generators only: `build_quest_data.py` puts `block` on every shield from `scripts/data/classic-shield-block.json` (an unknown shield fails the build); `build_start_outfits.py` takes it and checks it against `item_template.block`; `build_classic_data.py` adds the shield block as the 7th number of a companion shield (`shieldOrder`), scaled by a quality step measured on Classic shields (`ratio.*.block`).
- Hero: `script-06/020 equipmentStats` passes `block` and `shield`; `classicHero` returns `shield`, `blockValue`; `h.classic.shield/blockValue` (110). Companions: `outfitSet` sets them from the set's shield.
- Fight: a warrior with a shield blocks (5% + talents, +75% under Shield Block); the block takes the block value off the hit after armor and Shield Wall, a full block deals 0 (event `blocked`, «Блок» over the figure). No shield → no block, and `has()` in `warriorTurn` hides Shield Bash/Block/Slam. Shield Block: 5 s from the rank's `secs`, 1 attack, Improved +1 attack and +0.5/1/2 s (`SHIELD_BLOCK`). Shield Slam: rank + block value (`rankHit`).
- Paladin block untouched (`paladinBlockChance`, −30% × `blockMul`).

## Also in PR #143

- Last Stand: `lastStandOn`/`lastStandOff` (220) — +30% max and current health for 20 s; at the end health − bonus, never below 1, nothing for the dead (cmangos `Aura::HandleAuraModIncreaseHealth`, 12976); `effectsEnd` (120) calls `lastStandOff`, a dungeon room end too (180). The AI presses it under 40% health; `lastStandUsed` keeps once per fight / dungeon run. The old auto-immortality (`undying`) is gone.
- Sweeping Strikes: `ARMS_PROTO.sweeping` {rage 30, cd 5 turns = 30 s, charges 5, secs 20}; `h.sweepSec` runs down in `effectsEnd`.
- Removed: `warrior_*` cases of `heroActCore` (150), `armsProtoAct` (220), `SHIELD_BLOCK.turns` — unreachable (`heroAct` sends every warrior to `warriorTurn`); fingerprint unchanged.
- Hero card (script-06 230): «Значение блока: N» for a warrior with a shield, in the «Цель» line style.
- `lib_reference_gear.cjs`: from level 10 Protection wears a one-hander and a shield.

## Next

1. The warrior is done until items (owner 2026-12-15): next by the plan — Э7, pets first (К2), one class per PR. Data needs `nether.wowhead.com` and `wago.tools`, closed in the current environment's network — ask the owner to open them.
2. Owner question: Protection with a shield wins 0–47% vs two enemies at 10–20 in the report (weak quest one-handers, small shield block) — raise it through loot (LOOT-04/05), a solo rule for the Protection AI, or wait?
3. Then the plan: Э7 (five old classes, pets К2), X17 for the other classes with Э5–Э7.

## Open from earlier sessions

- Acceptance «worst spec ≥70% vs two enemies of its level» — the warrior is still below; repeat after LOOT-04/05, LOOT-02 and Э9 (owner 2026-12-14).
- Vendor shields (`vendorGear`, azerot items) carry no block and no shield flag — LOOT-04 replaces them with Classic vendor items.
- Э7 (five old classes, pets К2), К3/К4/К7, Б3 remainder, X17 for other classes — as in PLAN «Сейчас» and «Висящие хвосты».
