# AI handoff

Start here after [CLAUDE.md](../CLAUDE.md). Current plan: [slice-1-work-map.md](slice-1-work-map.md); requirements: [OPEN-WORK.md](OPEN-WORK.md); prompt for a new session: [next-session-prompt.md](next-session-prompt.md). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## Next action (2026-12-11): SLOT-01 released (PR #102, live `b1cc3c2`)

SLOT-01 on branch `claude/brave-curie-j21ct5` (from main `f771f11`; merged as PR #102, live `b1cc3c2` since 2026-12-11): PR 1 (17 slots, Classic dual wield, ring/trinket choice, D4 doll) done with tests, see the SLOT-01 row of [OPEN-WORK.md](OPEN-WORK.md); window remade as the WoW 1.12 CharacterFrame and bag (owner 2026-12-11); PR 2 (solo enemy attack in the reference gear of the level) done, see [evidence/slot-01/enemy-tuning-2026-12-11.md](evidence/slot-01/enemy-tuning-2026-12-11.md) (owner answered its questions 2026-12-11: keep, `rr_menace` one orc at a time, groups after LOOT-03/04/05, shirt/tabard frames removed). Next (owner order): LOOT-03 Deadmines loot as in Classic; then retune enemies and group quests with the new items.

Owner input 2026-12-11 (interface, not yet scheduled): «делай красиво и по классике», use the best mobile interface ideas — references Raid: Shadow Legends and AFK Journey (vertical, closest to our game); WoW UI pieces from the texture/FrameXML repositories may be used; always show before/after screenshots; remember it is a pocket WoW. Visual direction stays with the owner: propose concrete changes with before/after, do not restyle on our own.

Branch `claude/elegant-faraday-hkc6fo` (from main `e192112`; merged as PR #100, live `f771f11` since 2026-12-11): LOOT-01 Classic quest rewards — see the LOOT-01 row of [OPEN-WORK.md](OPEN-WORK.md) and [MACHINE.md](quests/MACHINE.md#награды-loot-01-2026-12-11). Owner check in play of the reward list (`docs/quests/machine/loot.md`) is still open. Next (owner 2026-12-11): SLOT-01 (all equipment slots) → LOOT-03 Deadmines loot as in Classic → LOOT-04 vendor → LOOT-05 world loot; also STAT-01 (spirit for healers, hit; design first) and LOOT-02 (buffs, auction house).

## Next action (2026-12-10, late night): quest revision, then step 5

**Step 1 done (read-only), branch `claude/dreamy-fermi-5r8cl2`:** [evidence/quest-revision-2026-12-10](evidence/quest-revision-2026-12-10/README.md) — six confirmed bugs (Б1 Westfall locked behind Hogger, Б2 Defias chain needs Redridge 21, Б3 simulators miss `V56_LEVELS`, Б4 Eagan does not open Wolves, Б5 goal labels ≠ fight enemies, Б6 Redridge 18–26 visible from level 1), doc drift, nine owner questions and a per-quest table vs Classic. No fixes until the owner approves.

**Done later the same day on the branch (owner approved each step):** bugs Б1–Б6; Classic XP table and cap 60, Classic quest and mob XP (every kill in a quest fight, pull grinding included); kill goals ≤ 10; 18 Elwynn quests back; talk quests complete on arrival; **quest machine** built ([docs/quests/MACHINE.md](quests/MACHINE.md): extractor `scripts/quest_extract.py` → zone files `src/quests/zones/` → generator `scripts/build_quest_data.py` → `src/generated/quest-data.json`, `quest-xp.json`, report `docs/quests/machine/`). Next: teach the machine new quests (place, NPC, text, goals, fight) and a shared gather mechanic, then import Westfall, Redridge, Duskwood through it and rerun the simulator. Then (owner: «еще одну зону чтобы мы закрыли пробелы в прокачке») Wetlands: 32 Classic quests, places and roads from the zone file, official ruRU names from Wowhead. Then Hillsbrad Foothills on the owner's map art (`src/assets/hillsbrad.png`, zone `hillsbrad` in `src/core/world-maps.js`): 9 quests; most Southshore quests belong to Alterac Mountains and Arathi, still to do. Not merged, not live.

**Import through the machine (2026-12-10, owner «гоу учи машину и переноси квесты»):** the machine now restores with overrides, builds new quests (`new`, `quest`, `enc`, enemy clones) and shared map gathering (`gather`; Milly's Harvest and Poor Old Blanchy, Wowhead item icons vendored). 169 quests in game (83 restored, 5 new); every Classic quest of the four zones has a decision, Season of Discovery quests cut by the generator. Leveling simulator: `docs/evidence/quest-revision-2026-12-10/sim_leveling.cjs` → `leveling-sim.md` (quests alone reach about 18–21 by quest level 25; gaps need grinding). Open: balance of the new fights (Грубобрюх name and stats are a guess), restored talk steps that are fights in Classic.

Owner 2026-12-10: «давай ревизию сделаем, а потом мобы». Order:
1. **Quest revision, read-only.** All 81 runtime quests (`scripts/fixtures/quest-graph.json`: Elwynn 27, Duskwood 21, Redridge 17, Westfall 16) against Classic 1.12 and the zone cards in `docs/quests/`. Check chains, levels and level gaps (PLAY-15), XP to the next zone, kill counts, solo/group split, places, layered patches (V56/V57 overrides in `260-world-content.js`). Output: one table for the owner «как у нас / как в Classic / что не так», confirmed bugs separate from design questions.
2. **Quest machine, proposal for approval.** One data file per zone (places, NPCs, quests, goals, enemies, levels, rewards) in the `ZONE-TEMPLATE.md` format, a generator into game data (no hand-edited quest code), automatic checks (chains, level gaps, XP, fight sims, solo/group), a one-table report per zone.
3. Step 5 (mobs) goes into the same zone files.
Maps: the owner has map art for all these zones, in different formats (2026-12-10). In the repo only Westfall, Duskwood, Wetlands, Tirisfal are wired (`scripts/core_sources.py`, `src/core/world-maps.js`); Elwynn and Redridge are not. Ask the owner to upload the rest; art and style stay the owner's.

## Previous next action (2026-12-10, night): step 5

PR #95 was merged and published on 2026-12-10 (`8a4a60b`). It held the tank and healer AI, cast pushback, warrior 32–50 and priest 14–40 with Mind Control. Start step 5 from main on a new branch; merge or publish only on «вливай» / «в лайв».

Next: **step 5, Elwynn and Westfall mobs** ([slice-1-work-map.md](slice-1-work-map.md), «Шаг 5»). Hooks left open by the warrior/priest work, which step 5 must feed:
- enemy diseases and magic debuffs, so that Cure/Abolish Disease and Dispel Magic (priest 14/18/32) and the paladin cleanses have something to remove (now they only fire on the few existing debuffs);
- enemy mana for casters and healers, and the priest's Mana Burn 24 (not done);
- enemy fears and stuns on heroes; then Berserker Rage gets its fear immunity (now only rage ×2 from damage taken), and Iron Will / Unbreakable Will can open;
- casts as an event «Готовится» with a banner, interruptible by Pummel / Shield Bash / Kick.
Also in step 5 (owner 2026-12-10): DoT ticks must not roll the level-gap miss (Classic rolls once on application). Later, after slice 1: an audit of combat rules the owner cannot see (misses, crits, resists, avoidance, threat, ticks) against Classic 1.12 — «Потом» in the work map.
Start by reading the step 5 section and asking the owner short questions; numbers before/after, one commit per item with a test.

## Earlier next action (2026-12-10, evening)

Branch `claude/eager-darwin-qnherr` (merged later, PR #95–#97), on top of the tank/healer work: warrior 32–50 and priest 14–40 trainer abilities (commit 083eb85) and priest Mind Control 30, AI-driven (08520d8). Numbers, new class-rule ids and three open owner questions (AoE vs Shackle, Mind Control strength, Greater Heal priority): [evidence/warrior-priest-31-60-2026-12-10](evidence/warrior-priest-31-60-2026-12-10/README.md). Merge only on the owner's command.

## Earlier next action (2026-12-10, later)

Branch `claude/eager-darwin-qnherr` (merged later, PR #95–#97): pushback by any direct hit (instants exempt), Defensive Stance −10% taken, Protection AI and attack 62 → 75, healer AI by damage forecast (priest, paladin, druid), Reach fix — one commit per item with a test; numbers in [evidence/tank-healer-2026-12-10](evidence/tank-healer-2026-12-10/README.md). Next on the same branch: warrior and priest 31–60 by Classic 1.12 (trainer verified against warcraft.wiki.gg, talents, AI, book, tests). Merge only on the owner's command.

## Earlier next action (2026-12-10)

The 2026-12-09 quick fix pack (items а–ж) is done on branch `claude/blissful-brown-lctdkg` (merged later, PR #94): one commit per item with a test, details in «Шаг 4к» of [slice-1-work-map.md](slice-1-work-map.md). Waiting for the owner: review of the screenshots (stats sheet in two columns, pet icons) and the group-quest numbers ([evidence](evidence/feedback-2026-12-09/group-pack5-sim.md)), then PR / merge only on the owner's command. Next: warrior and priest to 60 with the tank and healer-AI work folded in.

## Previous next action (2026-12-09)

When the owner says «продолжить работу», start with the quick fix pack from the 2026-12-09 feedback (seven items а–ж in [next-session-prompt.md](next-session-prompt.md); details, files and lines in «Шаг 4к» of [slice-1-work-map.md](slice-1-work-map.md)), then warrior and priest to 60 with the tank and healer-AI work folded in.

## Current state (2026-12-06, PR #89)

Live after PR #87 (paladin 1.12 to 60, vendor gear), PR #88 (post-play fixes, fight charges, class window at creation) and PR #89 (merchant window as WoW 1.12 MerchantFrame, test `test_vendor_frame_browser.py`). Details: steps «4д»–«4з» in [slice-1-work-map.md](slice-1-work-map.md). Owner is play-testing. Next: warrior and priest to 60 by Classic 1.12 (like the paladin), then step 5; Classic items after all quests («Потом»). Prompt for a new session: [next-session-prompt.md](next-session-prompt.md).

## Paladin 1.12 (2026-12-06, branch `ccr-3e6aaf91-p1mh4s`, merged in PR #87)

Paladin by Classic 1.12 to 60 and removal of the general magic resistance `res` — see «Шаг 4д» in [slice-1-work-map.md](slice-1-work-map.md) and [paladin-classic-2026-12-05.md](paladin-classic-2026-12-05.md). All `scripts/test_*.cjs` pass; fingerprint baseline regenerated. Owner 2026-12-06: auras work like warrior stances (spec state, no picker, resistance auras removed) — done; merge after the owner sees the answers. Next after the owner: warrior and priest to 60, then step 5.

## Vendor gear (2026-12-06, merged in PR #87)

Merchant sells 75 generated white items for all six slots, and the equipment window shows worn items as icon cells in the slot buttons. See «Шаг 4е» in [slice-1-work-map.md](slice-1-work-map.md).

## Current state (2026-12-05 evening, live `74bb141`)

Main = live = `74bb141` (PR #83). Every PR up to #83 is merged except the obsolete draft #11.

Released 2026-12-05 (owner «в лайв» / «вливай после тестов» each time):
- **PR #77–#79:** Classic textures (elite boss frame, UI-StatusBar bars), «Пулл» lit while fewer than 5 enemies, hero badge the size of a skill cell.
- **PR #81:** five browser tests in CI (`stats-notify-starter` shard of `hero-layout.yml`), two flaky tests fixed.
- **PR #82** (`f05836f`): pictures, sounds and fonts out of the HTML into `assets/` (`scripts/externalize_assets.py`, `scripts/remote_assets.py`, fonts in `src/assets/fonts`); no runtime requests to other sites.
- **PR #83** (`74bb141`): boss frame on phones half size, centred under the turn order (`styles-29.css`); «Пулл» stays bright on enemy turns; **off-heal** — paladin Holy Light and druid Healing Touch in every spec from 1, a non-healer heals the most wounded hero below 40% HP, a non-healer priest in a party shields/heals such an ally at most every 2 turns (`OFF_HEAL`, `offHealAct` in `script-05/150-hero-ai.js`; `225-priest-classic.js`), fight fingerprint 178 → 186 wins of 300; level-up sound after the audible part of the quest turn-in sound (`questTail` in `script-06/300-ambush-quest-state-xp.js`); **enemy icons** for all 77 enemies (WoW icons up to Cataclysm, no severed heads `inv_misc_head_*`; kobolds — candle for now), test `test_enemy_icons_browser.py`.

Owner decisions 2026-12-05: reference is **patch 1.12.1** (last before TBC) for mechanics; icons may come from any WoW set up to Cataclysm, combined, but no severed heads (those are for «bring the head» quest items). «Учебный набор» goes away entirely: before 10 as in Classic (no spec, trainer abilities by level, class AI) — work map «Шаг 4г», PR B.

Next: the owner is play-testing and will bring bugs and questions to a new session (prompt in [next-session-prompt.md](next-session-prompt.md)); then «Шаг 4г» PR B, step 5, step 6.

Branch `ccr-cb950983-oeleah` (not merged): owner decision on hybrid talents recorded (work map, «Потом»); «Шаг 4г» PR B — the term «Учебный набор» removed from every screen, battle unchanged (see work map).

**Branch `ccr-cb950983-oeleah` after PR #85 (not merged, 2026-12-05 night):** `2c6ceb3` — Classic creature types for all 81 enemies (enemy card shows «24 ур. · Нежить»), magic schools and per-school resistances, bleeds do not stick to mechanicals/elementals (new part `script-05/205-creature-schools.js`, test `test_creature_schools.cjs`; all `test_*.cjs` green, battle fingerprint unchanged). Docs: owner decisions (hybrid talents, levelling pace, all Classic dungeons, the Stockade right after step 6, types/schools/paladin order) in the work map; paladin plan with 1.12 trainer, talents and tree layout in [paladin-classic-2026-12-05.md](paladin-classic-2026-12-05.md). Then resistances (Classic ratings, 0/25/50/75% steps, racial: dwarf frost 10, night elf nature 10, gnome arcane 10; «Сопротивления» block in the hero sheet with the 1.12 icons; cards show non-zero values). Next: the whole paladin (trainer, auras with player choice, blessings, Exorcism/Turn Undead, three talent trees) — released only when complete.

Known flaky test: `test_dot_death_browser.py` failed once in CI on `265e683` (the dummy died from a wand hit before the Corruption tick; rerun passed).

## Working facts

- **Local browser runs (owner 2026-12-10):** do not run `scripts/test_new_player_path_browser.py` locally unless the owner asks or the change touches the start of the game (character creation, levels 1–10, first quests, saves). It took ~20 of ~35 minutes here. It stays the release gate in `pages.yml` and runs on GitHub for every PR. Run the other browser tests in parallel, 3–4 at a time.

- Release: a push to `main` touching `src/**`, `scripts/**`, `index.html` or `pages.yml` publishes `preview/combined.html` (Publish Azerot, ~15 min). Check `https://stipnek.github.io/azerot/version.json` → `sourceCommit`. Merge and publish only on the owner's explicit command.
- Saves: `azeroth-arms-hero-v1` (hero mode, the released game), `azeroth-ab-setup-v5` (ordinary preview). Browser tests use synthetic saves only.
- Local browser tests: `pip install playwright==1.63.0` (matches the preinstalled Chromium). A hero below 10 in hero mode needs `autoSpec15: {version: 1, chosen: null, roll: <0..1>}` to get the neutral training set.
- Sources of Classic data: `nether.wowhead.com/classic/tooltip/item|spell/<id>` works from the cloud (www.wowhead.com answers 403); original 1.12 FrameXML: `AtheneGenesis/Vanilla_enUS_FrameXML`; textures: `Gethe/wow-ui-textures`, branch `classic`.
- Serve the `preview/` folder (not `combined.html` alone): the released build loads `assets/`.
- Every browser test runs in CI (2026-12-05: five tests moved into the `stats-notify-starter` shard of `hero-layout.yml`; the flaky hero-card and DoT-death tests fixed).
