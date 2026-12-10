# Classic quest import plan (2026-12-10)

Status: **proposal for the owner**. Nothing here has been implemented. Source data: warcraft.wiki.gg zone quest lists (Elwynn Forest (Classic), Westfall, Redridge Mountains, Duskwood) with questbox wikitext, retrieved 2026-12-10. Snapshot of the 77 matched quests: `classic-wiki-2026-12-10.json`. The full parsed list of 260 Alliance quests was a working file and is not committed. The XP figures are the largest number in the wiki «experience» field (the at-level reward), so the sums are approximate.

## Owner decisions (2026-12-10)

- Import every Classic quest that works in our game. Removed quests also correct the XP total (see below).
- This replaces D25 («около 40–50% квестов зоны») and XP-03 («fewer quests than Classic»).
- Every Classic elite or group quest is a group quest here. Quests we made group on our own stay group.
- The level cap goes up to 60. It does not matter that 5 classes have no abilities after 30.
- XP follows Classic: the per-level table up to 60, quest XP and mob XP (see `xp-classic.md`).
- Gather quests come back. Their map icons show the item being picked up, as `ef_bundle` (wood) does now.
- Talk and delivery quests come back.

## Classification of 250 Alliance quests (BC-era entries excluded)

| Category | Count | ≈ Classic XP | Meaning |
|---|---|---|---|
| есть | 77 | 89 586 | Already in the game (see `table.md`) |
| вернуть | 108 | 67 451 | Import: chains, deliveries, talk, gather. Stormwind errands are cut (below): 8 dropped plus 7 chain steps, so 93 remain |
| классовый | 36 | 23 410 | Class/race quests: separate list, D24 |
| позже | 23 | 55 165 | Level 30+ or needs content we do not have |
| выкинуть | 6 | 3 045 | Do not work here or are not needed |

Per zone (count / ≈XP):

| Zone | есть | вернуть | классовый | позже | выкинуть |
|---|---|---|---|---|---|
| Elwynn | 24 / 10 036 | 37 / 16 546 | 25 / 10 200 | 1 / 110 | — |
| Westfall | 16 / 18 865 | 16 / 10 500 | 5 / 7 890 | 5 / 23 300 | 5 / 1 895 |
| Redridge | 16 / 26 315 | 13 / 11 970 | 6 / 5 320 | 5 / 19 800 | 1 / 1 150 |
| Duskwood | 21 / 34 370 | 42 / 28 435 | — | 12 / 11 955 | — |

### Drop (6 quests, ≈3 045 XP)

| Quest | Reason |
|---|---|
| CLUCK! | Needs the /chicken emote. 5 XP |
| A Swift Message → Continue to Stormwind → Dungar Longdrink → Return to Lewis | Teaches gryphon flight. Travel is free here |
| Gearing Redridge | Profession quest |

### Later (23 quests, ≈55 165 XP)

| Quest | Reason |
|---|---|
| Sweet Amber 1–5 (44) | Level 44, Feralas/Tanaris |
| The True Masters (54) | Level 54, Blackrock |
| Vital Supplies, Supplies for Nethergarde (45) | Blasted Lands |
| Shrouded in Nightmare, The Nightmare's Corruption (60R) | Raid |
| What Comes Around…, Crime and Punishment | Stockade: no dungeon yet |
| The Caravan Road, The Carevin Family, The Scythe of Elune, Answered Questions (30) | The Worgen chain past level 30. Could be imported once the cap is 60 |
| The Missing Diplomat 4–6 | Chain spans Stormwind, Duskwood and Wetlands, mostly past 30 |
| Elmore's Task | Starts the Stockade chain |

### Doubtful (owner decides)

- Dry Times, Thunderbrew: need vendor-bought drinks.
- Give Gerard a Drink: needs spring water, which is not in our game.

Both could become «bring N» with a quest item.

### Class quests (36)

Separate list: letters for level 1, Tome of Divinity/Valor, Gakin, SI:7, Mirror Lake, Alther's Mill, Horns of Nez'ra, Rethban Gauntlet, Shieldsmith, and others. They depend on D24 (per-class quests). They are not in the main import.

## XP correction

With Classic XP and every quest at its at-level reward, quests found across the four zones total ≈157 000 XP (есть + вернуть). That alone reaches about level 19–20 by the Classic table (145 900 XP to reach 19, 167 200 to reach 20); mob XP comes on top. Dropped quests remove only 3 045 XP (about 2 %), so no correction is needed for them. The real gap is the «позже» Worgen and Diplomat chains, plus missing zones (Loch Modan, Wetlands, Stockade). Recheck with `scripts/sim_campaign.cjs` after the import.

## Capital errands cut (owner 2026-12-10)

Owner: «надо убрать квесты на беготню по столицам, они не нужны и скучные». There is no Stormwind point on the map; the earlier idea of one is withdrawn.

Dropped outright (pure errands, ≈6 500 XP, about 4 % of the import):

| Quest | Why |
|---|---|
| Shipment to Stormwind | Delivery to the Trade District |
| Brother Paxton → Ink Supplies → Rethban Ore → Return to Kristoff | Errand chain from the Stormwind library to Northshire, Lakeshire and back |
| Messenger to Stormwind (1, 2) | Letter to General Jonathan and back |
| Humble Beginnings | Giver and turn-in in Cathedral Square |

Shortened chains (the story stays, the Stormwind step goes; the cut step's XP moves to the next step):

| Chain | Cut | Link instead |
|---|---|---|
| The Defias Brotherhood | (3) to Shaw, (4) back | Gryan sends the player to the Deadmines straight after Wiley's note |
| The Legend of Stalvan | (5) letter to the Canal District, (6) possessions there | The letter from the Goldshire chest leads straight to the torn journal page and Marshal Haggard (7) |
| Morbent's Bane | Seeking Wisdom, The Doomed Fleet, Blessed Arm (Bishop Farthing, Grimand Elmore) | Sven sends the player to the Wetlands wreck for the Lightforge ingots (Lightforge Iron, The Lost Ingots, existing wetlands route), then Armed and Ready returns Morbent's Bane to Sven |

The two wreck quests in the Wetlands are field work and stay. Whether the Morbent chain should skip the Wetlands too (Sven hands Morbent's Bane over directly) is an owner question.

## Owner answers (2026-12-10, later)

- Morbent chain: the Wetlands ingot quests stay («это не сложно»).
- Kill counts: no more than 10 (В62 stands), «а то скучно будет».
- No temporary XP multiplier. If the curve runs short, add the Wetlands zone.
- Order: bugs Б1–Б6 first, then Classic XP and cap 60, then the quest import.
