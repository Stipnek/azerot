# AI handoff

Contents of the start documents with line ranges: `python3 scripts/doc_toc.py`. Start here after [CLAUDE.md](../CLAUDE.md) and [PLAN.md](PLAN.md) (the single plan: «Сейчас» item 1). Earlier handoffs: [archive/ai-handoff-history.md](archive/ai-handoff-history.md).

## State (2026-12-22, evening)

- main = `f7a185f`: #170 Duskwood, #171 battle backgrounds (darkened zone map, quest place in the centre, `script-06/240`; old backgrounds and the `scene` field removed), #172 browser tests faster (instrumented page served from disk — `scripts/browser_test_page.py`; `?testspeed` also shortens the world-entry splash; sum of the 39 browser tests by 4 in parallel 2749 → ~1780 s).
- Branch `claude/zealous-johnson-2tccrg`: **enemy skills PR 5 — Wetlands route** (VMaNGOS), pushed; waits for the owner's «да» (screenshots in `review-enemy-skills/wetlands/`, not in the repo). Evidence: [evidence/enemy-skills-wetlands-2026-12-22.md](evidence/enemy-skills-wetlands-2026-12-22.md).
- New generator/engine effects: remove own aura (event), absorb (aura 69 → `shield`), reflect spells (aura 28 → `spellreflect`, checked in `damage` 120), dummy with a server script (`DUMMY_CASTS`: Curse of the Eye → 10651) or none (`DUMMY_NONE`), casting speed (aura 65 → `castslow`, `castSeconds` 130), self instakill (Sapper Explode: area blast, caster dies), interrupt (68: only a hero's channel, its school locked 6 s by cooldowns). Enemy icons: every creature spell has its Wowhead Classic icon (`scripts/data/creature-spell-icons.json`, `--icons`), enemy actions without a spell use `FOE_ACT_ICON` (script-06/100) — no emoji left for enemies. Skipped commands: 19 set equipment, 50 call for help.
- Browser tests: **rebuild `preview/combined.html`** after any script-06 change. Run them by 4 in parallel (scratch runner idea: `xargs -P4`); `test_battle_turn_seconds` measures real time — run it alone.
- Database: the MariaDB VMaNGOS of this session lived in the scratchpad; a new spell that no snapshot holds (like 10651, cast by a server script) needs it rebuilt by docs/source-map.md («Умения врагов»).

## Next

1. Wetlands PR #173 (owner «да»): merge after green CI. Hillsbrad PR (7 enemies, no new effects; evidence enemy-skills-hillsbrad-2026-12-22.md) next.
2. **Alterac** (16) is done but not pushed (patch in the scratchpad of the 2026-12-22 session, `alterac.patch`; redo from it or anew): generator — START_SCRIPT with melee/chase on (42/43), CREATURE_SPELLS 0 (`clearList`: Argus Shadow Mage stops casting at 30 %), events DEATH (6) and SPELLHIT (8: a Crushridge dying casts the dummy 9144, the Crushridge Warmonger enrages with 8269), SET_FACTION (22) skipped, stealth aura 16 ignored, focus power; engine 165 `foeDeath` (called from `kill`, 120), `clearList`; ESK2 old fields off 6 more bases (defiasThug, looter, pillager, trapper, starvingDireWolf, splinterFistWarrior); 2 node tests. **Blocker**: `test_battle_turn_seconds_browser.py` checks an «old enemy» turn on `al_contract`; after Alterac no quest fight has old enemies (only the Deadmines and 8 enemies of no quest fight) — move that check to a Deadmines fight (lobby: `#dm-map-entry`, `[data-dm-start]`, see `test_dungeon_lobby.py`) or do Alterac together with the dungeon bosses and drop the old-enemy display with them (owner's call).
3. Then dungeon bosses (Deadmines: Rhahk'Zor, Sneed's Shredder, Sneed, Gilnid, Mr. Smite, Captain Greenskin, Cookie, VanCleef; `pirate`, `watchman`). `test_battle_turn_seconds_browser.py` «old enemy» is Alterac `al_contract` (move it when Alterac goes Classic).
4. Owner 2026-12-22: after the enemies, the classes go to other chats (druid, rogue — Э7); the full check of everything goes to the work chat.

## Open owner questions

1. Redridge and Westfall harder after the Classic skills (ESK2 a, д) — accept as Classic or look in balance (item 6).
2. Still open: PLAN Х24, Х25.
