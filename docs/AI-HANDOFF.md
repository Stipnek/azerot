# AI handoff

Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас» item 1, Э4б). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-15)

- main = `eefd616` (#142, Э4б part 1: warrior effects and durations as in Classic; deployed).
- Branch `claude/confident-carson-yjleey` = **Э4б part 2, shield block value** — PR to main, waits for green checks and the owner's «да»; do not merge without it.
- Evidence: [evidence/stat-01-warrior-shield-2026-12-15.md](evidence/stat-01-warrior-shield-2026-12-15.md) — table, commands run, acceptance before/after, not done.
- Owner 2026-12-15: «да делай все по войну» — paladin block stays −30% until Э6 (option «б»); Last Stand and Sweeping Strikes go to Classic; dead warrior code is cleaned; one PR per step (plan rule 2).

## What part 2 did (code)

- `CLASSIC.shieldBlockValue(block, str)` (core): shield block + Str / 20 − 1, ≥ 0 (cmangos `Player::GetShieldBlockValue`).
- Data through generators only: `build_quest_data.py` puts `block` on every shield from `scripts/data/classic-shield-block.json` (an unknown shield fails the build); `build_start_outfits.py` takes it and checks it against `item_template.block`; `build_classic_data.py` adds the shield block as the 7th number of a companion shield (`shieldOrder`), scaled by a quality step measured on Classic shields (`ratio.*.block`).
- Hero: `script-06/020 equipmentStats` passes `block` and `shield`; `classicHero` returns `shield`, `blockValue`; `h.classic.shield/blockValue` (110). Companions: `outfitSet` sets them from the set's shield.
- Fight: a warrior with a shield blocks (5% + talents, +75% under Shield Block); the block takes the block value off the hit after armor and Shield Wall, a full block deals 0 (event `blocked`, «Блок» over the figure). No shield → no block, and `has()` in `warriorTurn` hides Shield Bash/Block/Slam. Shield Block: 5 s from the rank's `secs`, 1 attack, Improved +1 attack and +0.5/1/2 s (`SHIELD_BLOCK`). Shield Slam: rank + block value (`rankHit`).
- Paladin block untouched (`paladinBlockChance`, −30% × `blockMul`).

## Next

1. Owner: review the PR, «да» to merge (checks must be green).
2. After the merge — **Last Stand as in Classic** (12975: +30% max health for 20 s, lost after; today «Ни шагу назад», immortal on a lethal hit, `120` `damage()` and `240` talent text) and **Sweeping Strikes as in Classic** (12292: 30 rage, 30 s cooldown, the next 5 melee hits strike one more target, 20 s; today `ARMS_PROTO.sweeping` in `210-arms-proto.js`, 6 turns cd, 4 turns). One PR, new branch from main.
3. Then — the dead warrior code cleanup (`150-hero-ai.js` `warrior_prot`/`warrior_armsproto`, `armsProtoAct` in `220`, `SHIELD_BLOCK.turns`), proving with the `test_arms_proto.cjs` fingerprint that the game does not change.
4. Owner questions: should the simulator's reference set of Protection take a shield (today it picks a two-hander at 10–20, so Protection there never blocks)? Show the block value on the hero card (design)?

## Open from earlier sessions

- Acceptance «worst spec ≥70% vs two enemies of its level» — the warrior is still below; repeat after LOOT-04/05, LOOT-02 and Э9 (owner 2026-12-14).
- Vendor shields (`vendorGear`, azerot items) carry no block and no shield flag — LOOT-04 replaces them with Classic vendor items.
- Э7 (five old classes, pets К2), К3/К4/К7, Б3 remainder, X17 for other classes — as in PLAN «Сейчас» and «Висящие хвосты».
