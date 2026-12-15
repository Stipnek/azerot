# AI handoff

Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас» item 1, Э4б). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-15)

- **Э4б part 1 merged into main** (PR #142, owner 2026-12-15: «записать, что сделано, что не сделано, и влить в лайв»), on top of `4d61a3f` (#141, Э4). Branch `claude/dreamy-hopper-os1xvy` = the Э4б spec and data + part 1.
- Before the merge CI `test (layout-battle)` was red: `test_battle_numbers_browser.py` met «Иммунитет» (diminishing stuns, approved style `.ffct.immune` #f2f2f2) and knew only four colours — the test now accepts it.
- Evidence: [evidence/stat-01-warrior-effects-2026-12-15.md](evidence/stat-01-warrior-effects-2026-12-15.md) — what changed (table), commands run, acceptance before/after.

## What part 1 did (code)

- Effect durations of the warrior in Classic seconds on the fight clock: field `sec` on an effect; `startTurn` sets `cover` (share of the bearer's turn), `effectsEnd` (120, called from `step`) takes 6 s at the end of the bearer's turn; a self-buff counts from its second in the turn (`addEffect`). Stuns shorter than a turn take their seconds from the enemy's turn (`turnFrac`); `stunned()` replaces the `kind === 'stun'` checks in `step`. Diminishing stuns against creatures (`stunSecs`, groups `trigger`/`control`). Other classes keep `turns` (X17).
- Battle Shout: `warriorShoutStart` in `warriorClassicSetup` (fight start, no rage, strongest on the party), attack power via `meleeAP(h)` in `classicHit` and Bloodthirst. Demoralizing Shout: effect `demo` with `ap`, `demoShare(e)` in `damage()` and the healer's hit guess; creature attack power `meleeAP` from `creatureInFight` (core). Mortal Strike −50% 10 s; Bloodthirst 5 hits × rank (`bloodthirstHeal`, white swings counted one by one); Death Wish −20% armor and resistances (`armorAfterSunder`, `resistOf`); Retaliation `retaliate` (counters = swings of the enemy's turn); Shield Wall −75% (+3/+5 s); Bloodrage 20% base health (`CLASSIC.baseHealth`), +10 now (+2/+5), `ragegen` +1/s; Disarm and Piercing Howl not used by the AI; Hamstring is a cheap strike at the end of the list.
- Generator `build_classic_data.py`: rank field `weapon` (`real` effect 17 / `normalized` 121); `rankHit` passes `real` to `classicHit`.
- UI: `B.effTimeText(f)` — seconds («8 с», non-breaking space) or turns on the figure badges and the hero card; card notes for `demo`, `retaliation`, `ragegen`.

## Next

1. **Э4б part 2, shield block value** (spec §5), a new branch from main: `block` field of shields from `scripts/data/classic-shield-block.json` through `build_quest_data.py` (`loot_item`: quest items are Classic entries), `build_start_outfits.py`, companion shields in `build_classic_data.py` (`item_template.block`); `equipmentStats` (script-06 020) → `classicHero` bonuses → hero block value = shield block + Str/20 − 1 (cmangos); `damage()` block removes the block value, not 30% (`PROT_CFG.blockReduction`); Shield Block 75% for 5 s, +1 attack and +0.5/1/2 s from Improved Shield Block (the spec's «+2 s a rank» is wrong — talent snapshot); Shield Slam + block value; reference gear of the simulator. Ask the owner first whether the paladin's block follows (plan rule 13).
2. Owner questions from part 1: Last Stand as in Classic (+30% max HP for 20 s)? Sweeping Strikes of the Arms prototype (6 turns cd, 4 turns) vs Classic (30 s cd, 20 s)?

## Open from earlier sessions

- Acceptance «worst spec ≥70% vs two enemies of its level» — the warrior is still below (10–67% at 10–20); repeat after LOOT-04/05, LOOT-02 and Э9 (owner 2026-12-14).
- Э7 (five old classes, pets К2), К3/К4/К7, Б3 remainder — as in PLAN «Сейчас» and «Висящие хвосты».
- Dead warrior code (`150-hero-ai.js` `warrior_prot`/`warrior_armsproto`, `armsProtoAct` in `220`) — separate cleanup PR (spec §7).
