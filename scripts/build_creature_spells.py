"""Classic 1.12 skills of the game's enemies (PLAN «Сейчас» п. 1, Slice 1 step 5; review docs/enemy-skills-2026-12-19.md).

Writes src/generated/classic-creature-spells.json (one line, inlined by scripts/core_sources.py): for every enemy of the fights of the
zones in ZONES and of the dungeon rooms, the skills its Classic creature uses and how, as VMaNGOS runs them (the reference, owner 2026-12-20):
  creature_template.spell_list_id -> creature_spells  up to 8 spells: chance, target, cast flags, first delay and repeat (s); the server
                                                      checks the list every 1.2 s (CreatureAI.cpp CREATURE_CASTING_DELAY);
  creature_ai_events -> creature_ai_scripts (EventAI) events (timers, health %, aggro, spawn, range, target casting, target auras) whose
                                                      scripts cast, flee or set the phase; checked every 0.5 s (CreatureEventAI.h).
The VMaNGOS world database is read from the snapshot scripts/data/vmangos-creature-ai.json (every creature of
src/generated/classic-creatures.json); --db SOCKET refreshes it from a MariaDB holding VMANGOS_DUMP with every world migration of
VMANGOS_CORE applied (how: docs/source-map.md, «Умения врагов»). Spell cooldowns do not apply to wild creatures, so a skill repeats
only by its creature_spells or EventAI delays. The numbers of the spells (school, mana, levels, effects, proc, stack, cast flags) are the
VMaNGOS spell_template row of the last 1.12 build (5875); its cast time, duration and range indexes are looked up in the Classic Era
client tables (the same records), Russian names from the client too; snapshot scripts/data/classic-creature-spell-misc.json. An effect amount is
BasePoints + 1 .. BasePoints + DieSides plus RealPointsPerLevel x (level clamped to BaseLevel..MaxLevel - SpellLevel)
(Unit::CalculateSpellDamage; the formula lives in src/core/classic-stats.js creatureSpellPoints).

Every effect of every spell an enemy uses is turned into a typed effect below (EFFECT_TYPES, AURA_TYPES); an effect the game does
not know stops the build, so the next zone cannot slip in an unhandled skill.

  python3 scripts/build_creature_spells.py [--check] [--db SOCKET [--spell-csv DIR]]

--db SOCKET with --spell-csv DIR also refreshes the spell snapshot (every creature of the VMaNGOS snapshot, all zones): spell_template from the database, the index tables downloaded from
wago.tools (SPELL_TABLES, build SPELL_BUILD) with curl into DIR (wago.tools refuses Python's own downloader):
  for t in SpellCastTimes SpellDuration SpellRange SpellRadius; do curl -o DIR/$t.csv "https://wago.tools/db2/$t/csv?build=1.15.9.71313"; done
  curl -o DIR/SpellName_ruRU.csv "https://wago.tools/db2/SpellName/csv?build=1.15.9.71313&locale=ruRU"
"""
from pathlib import Path
import argparse
import csv
import json
import re
import sys
import subprocess
import time

ROOT = Path(__file__).resolve().parents[1]
# VMaNGOS (owner 2026-12-20: the reference for patch 1.12). The world database is the dump of brotalnia/database with every world
# migration of vmangos/core up to VMANGOS_CORE applied in name order; the server rules (creature spell lists, EventAI, power costs) are
# the code of the same commit.
VMANGOS_DUMP = {'repo': 'https://github.com/brotalnia/database', 'commit': 'fc4af48', 'file': 'world_full_14_june_2021.7z',
                'sha256': '56040a3edecd9a9dabe328ba368f609933a2501a3ecabe68080892266f8c4212'}
VMANGOS_CORE = {'repo': 'https://github.com/vmangos/core', 'commit': '6ac8a74', 'migrations': 'sql/migrations/*_world.sql',
                'server': 'src/game/AI/CreatureAI.cpp, CreatureEventAI.cpp, Maps/ScriptCommands.cpp, Objects/Creature.cpp, Spells/Spell.cpp'}
DB_SNAPSHOT = ROOT / 'scripts' / 'data' / 'vmangos-creature-ai.json'
SPELL_BUILD = '1.15.9.71313'
SPELL_TABLES = 'https://wago.tools/db2/<table>/csv?build=' + SPELL_BUILD
SNAPSHOT = ROOT / 'scripts' / 'data' / 'classic-creature-spell-misc.json'
ICONS = ROOT / 'scripts' / 'data' / 'creature-spell-icons.json'  # Wowhead Classic icon of every snapshotted spell (--icons fetches the missing ones)
CREATURES = ROOT / 'src' / 'generated' / 'classic-creatures.json'
QUEST_FIGHTS = ROOT / 'src' / 'generated' / 'quest-fights.json'
QUEST_DATA = ROOT / 'src' / 'generated' / 'quest-data.json'
DAILY_FIGHTS = ROOT / 'src/scripts/script-05/190-zones-westfall-redridge.js'
AMBUSH = ROOT / 'src/scripts/script-06/300-ambush-quest-state-xp.js'
DUNGEON_FIGHTS = ROOT / 'src' / 'scripts' / 'script-05' / '030-enemies-encounters.js'  # the rooms of the dungeons (no quest place): ENCOUNTERS of type dungeon
OUT = ROOT / 'src' / 'generated' / 'classic-creature-spells.json'
# Zones whose enemies use their Classic skills (one PR per zone, owner 2026-12-19): every quest zone; the dungeon rooms go with them.
ZONES = ['elwynn', 'westfall', 'lochmodan', 'redridge', 'duskwood', 'wetlands_route', 'hillsbrad', 'alterac', 'arathi', 'stranglethorn', 'dunmorogh', 'badlands', 'teldrassil', 'darkshore', 'moonglade', 'swampofsorrows']
NOT_CREATURES = {'trainingDummy'}  # the training enemy of the tutorial (scripts/data/classic-creatures.json unmapped)

# creature_spells castTarget and script target_type (ScriptCommands.h ScriptTarget).
TARGETS = {0: 'self', 1: 'victim', 2: 'second', 3: 'last', 4: 'random', 5: 'randomNotTop', 17: 'friendInjured', 18: 'otherInjured', 19: 'friendMissingBuff'}
# creature_spells castFlags (ScriptCommands.h CastFlags); the cast command of a script (eCastSpellFlags) uses the same bits.
CAST_FLAGS = {0x001: 'interrupt', 0x002: 'triggered', 0x004: 'force', 0x008: 'ranged', 0x010: 'unreachable', 0x020: 'auraNotPresent',
              0x040: 'onlyMelee', 0x080: 'notMelee', 0x100: 'targetCasting'}
# EventAI events the game runs (CreatureEventAI.h EventAI_Type) and their params (ms, %, yards, spell); event flags EFLAG_*.
EVENTS = {0: 'timer', 1: 'timerOoc', 2: 'hp', 4: 'aggro', 6: 'death', 8: 'spellHit', 9: 'range', 11: 'spawn', 12: 'targetHp', 14: 'timer', 16: 'timer', 24: 'targetAura', 27: 'ownMissingAura', 28: 'targetMissingAura'}
EVENT_FRIEND_HP = 14  # EVENT_T_FRIENDLY_HP: a timer that waits until a friend within the range lacks so much health
EVENT_FRIEND_MISSING = 16  # EVENT_T_FRIENDLY_MISSING_BUFF: a timer that waits until a friend within the range lacks the aura
SKIP_EVENTS = {7: 'evade (back home)', 33: 'victim rooted: movement only (no positions in the game)'}
SKIP_HITS = {28441: 'AshBringer Effect: the order kneels to who wears the Corrupted Ashbringer, a sword of Naxxramas that is not in the game'}  # EVENT_T_SPELLHIT
SKIP_OWN_AURA = {636: 'Defias Blackguard goes back into Stealth'}
EVENT_FLAGS = {0x01: 'repeatable', 0x02: 'randomAction', 0x04: 'notCasting', 0x08: 'checkResult'}
# Script commands (ScriptCommands.h): 15 cast, 47 flee, 44 set phase; the rest speak, emote or move and do not touch the fight.
CMD_CAST, CMD_FLEE, CMD_PHASE = 15, 47, 44
CMD_GENERIC, CMD_SPELL_LIST = 39, 55  # start a generic script; replace the creature_spells list (no list: the creature stops casting it)
GENERIC_SKIP = {0, 1, 3, 20}  # words, emotes and moves of a generic script
FORM_LOOKS = {4933, 4934, 4935, 4936}  # Prismatic Form: Fire, Earth, Water, Thunder — a transform aura (56): only the model changes, the phase set with it changes the fight
GENERIC_ON = {42, 43}  # melee attack and combat movement switched on (datalong 1): what a creature without a ranged spell does in the game anyway
BY_GUID = 11  # target_type of a script: another creature, by its guid (Ursal's death frees the druids around him)
CMD_REMOVE_AURA = 14  # removes the aura of a spell from the creature (with a spell of ADAPTED: skipped, its aura is never on the creature)
SKIP_SUMMONS = {14693: 'Scorn rises from Thalnos only during the Scourge Invasion (conditions 14693: game_event 17)'}  # command 10, TEMP_SUMMON_CREATURE
SKIP_COMMANDS = {51: 'which weapon is in the hands (looks only)', 0: 'talk', 1: 'emote', 3: 'move to a point', 16: 'play a sound', 19: 'set equipment (looks only)', 20: 'movement', 22: 'set faction (every enemy of the fight is hostile already)', 39: 'start a generic script (generic_ok)',
                 50: 'call for help (allies in range join the fight: in the game every enemy of the fight already fights)'}
SCHOOLS = {1: 'phys', 2: 'holy', 4: 'fire', 8: 'nature', 16: 'frost', 32: 'shadow', 64: 'arcane'}
DISPEL = {0: None, 1: 'magic', 2: 'curse', 3: 'disease', 4: 'poison'}
POWERS = {0: 'mana', 1: 'rage', 2: 'focus', 3: 'energy'}  # spell_template.powerType. The rule is VMaNGOS (reference, owner 2026-12-20; RULES below):
# a creature casts energy, focus and rage spells without that power, and mana spells without mana when it has none (warrior class); only a
# creature with mana (classlevelstats, src/core/classic-stats.js) pays mana. MaNGOS Zero checks every cost (Morgan would never gouge).
MECHANIC_POLYMORPH = 17
MECHANIC_KNOCKOUT = 14  # Gouge: «incapacitated», broken by damage (SpellCategories.Mechanic)
AURA_INTERRUPT_DAMAGE = 0x2  # spell_template.auraInterruptFlags: damage taken ends the aura (Sleep, Crystal Flash)
MECHANIC_STUN = 12
MECHANIC_SNARE = 11  # what Escape Artist ends (SPELL_EFFECT_DISPEL_MECHANIC)
MECHANIC_BLEED = 15  # what Stoneform ends
# Diminishing group of a stun aura by mechanic (SpellEntry.cpp GetDiminishingReturnsGroup); without one the engine takes «knockout» for a stun damage ends, else «control»
STUN_GROUP = {5: 'fear', 10: 'sleep', 17: 'polymorph', 18: 'banish'}
ALL_SCHOOLS = 127  # school mask of every school (SPELL_SCHOOL_MASK_ALL)
# spell_template.attributes SPELL_ATTR_SCALES_WITH_CREATURE_LEVEL (SpellCaster.cpp CalculateSpellEffectValue): the amount x melee damage
# of a warrior creature of the caster's level / of the spell's level (creature_classlevelstats class 1), except weapon % damage.
SCALES_WITH_LEVEL = 0x80000
NEXT_SWING = 0x4 | 0x400  # SpellMisc Attributes_0 SPELL_ATTR_ON_NEXT_SWING_1 / _2: the spell replaces the next white swing (UnitCombat.cpp)
# SpellAuraOptions.ProcTypeMask: the aura's owner hits in melee (white or a melee skill) / is hit in melee.
PROC_HIT, PROC_STRUCK = 0x04 | 0x10, 0x08 | 0x20
# SpellEffect.ImplicitTarget: the caster; enemies in a radius around the caster (Frost Nova: TARGET_SRC_CASTER + TARGET_ALL_ENEMY_IN_AREA).
TARGET_SELF, AREA_AROUND_CASTER, AREA_ON_GROUND, AREA_FRIENDS, TARGET_PET = 1, [22, 15], [18, 28], [22, 30], 5  # 5: the creature the caster summoned (Attack of the Defias Pirate)
DEFENSE_MELEE = 2  # SpellCategories.DefenseType: melee, so it can miss, be dodged or parried
# Shapeshift forms -> the passive spell the server casts on the bearer (SpellAuraMisc.cpp HandleShapeshiftBoosts), creatures too.
FORM_PASSIVE = {1: 3025, 17: 7381, 18: 7376, 19: 7381}  # Cat Form (attack power), Battle Stance, Defensive Stance, Berserker Stance
FORM_BARE = {14}  # the bear of a creature (Rageclaw): the server gives it no passive spell, only the model changes
# Effects (SpellEffect.Effect) and auras (EffectAura) the game knows, with the field the amount goes into.
EFFECT_TYPES = {38: 'dispel', 67: 'raise', 77: 'dropThreat', 28: 'summon', 2: 'damage', 9: 'leech', 10: 'heal', 19: 'extraAttack', 31: 'weaponPct', 41: 'summon', 42: 'summon', 56: 'summon', 58: 'weapon', 62: 'manaBurn', 64: 'trigger',
                121: 'weapon', 17: 'weapon'}  # 17 WEAPON_DAMAGE_NOSCHOOL: weapon damage, physical, like 58 (Hamstring)
THREAT_DROPS = {10101}  # SPELL_EFFECT_SCRIPT_EFFECT of Knock Away: the target loses all its threat (SpellEffects.cpp: modifyThreatPercent -100)
# SPELL_EFFECT_APPLY_AREA_AURA_PARTY: a creature that is no player's pet has no group, so the aura lands on itself (and its owner and pet,
# which wild creatures have not): SpellAuras.cpp AreaAura::Update, AREA_AURA_PARTY without a group.
AREA_AURA_PARTY = 35
# Effects whose amount scales by EffectMultipleValue: health leech heals the caster by damage x it (Spell::EffectHealthLeech), power burn
# deals mana burned x it (Spell::EffectPowerBurn).
MULTIPLE_VALUE = {9, 62}
AURA_TYPES = {25: 'pacify', 53: 'dot', 3: 'dot', 5: 'stun', 7: 'fear', 8: 'hot', 9: 'atkSpeed', 12: 'stun', 13: 'dmgDone', 14: 'takenFlat', 22: 'armorFlat', 23: 'dot', 26: 'root', 28: 'spellReflect', 29: 'stat',
              34: 'maxHp', 36: 'stance', 39: 'immune', 42: 'proc', 43: 'proc', 51: 'blockPct', 52: 'critPct', 54: 'missPct', 65: 'castSpeed', 67: 'disarm', 69: 'absorb', 79: 'dealtPct', 87: 'takenPct',
              27: 'silence', 6: 'charm', 47: 'parryPct', 60: 'stun', 118: 'healTaken', 137: 'statPct', 99: 'apFlat', 101: 'armorPct', 138: 'atkSpeed'}
AURA_STEALTH = 16
# SPELL_EFFECT_PERSISTENT_AREA_AURA: a burning spot on the ground (Flame Spike). Nobody walks in the fight, so its periodic damage stays on
# whom the spell hit for its whole time.
EFFECT_PERSISTENT_AREA = 27
# Colonel Kurzen's Smoke Bomb stuns those around him; its other effects make him run off and hide (fear and Stealth on himself): no positions
# and no sight in the fight, he comes out with Garrote (event ownMissingAura).
OWN_EFFECTS_SKIPPED = {8817}
# SPELL_EFFECT_SUMMON_TOTEM_SLOT1..4: the totem repeats its own spell (creature_template.totem_spell_id) until it ends or its owner dies
# (TotemAI: a periodic aura of the totem, or the spell cast again as soon as its cast ends).
EFFECT_TOTEM = {87, 88, 89, 90}


def is_totem(e):
    """A spell effect that sets a totem: of the totem slots, or a guardian that is one (its own spell and TotemAI: Earthgrab Totem of the Lost Ones)."""
    if e['effect'] in EFFECT_TOTEM:
        return True
    c = json.loads(DB_SNAPSHOT.read_text(encoding='utf-8'))['creatures'].get(str(e['misc'])) if EFFECT_TYPES.get(e['effect']) == 'summon' else None
    return bool(c and c['aiName'] == 'TotemAI' and c.get('totemSpell'))
IGNORED_AURAS = {88: 'health regeneration (none in a Classic fight)', AURA_STEALTH: 'stealth: the fight begins when the enemy is met (no positions, no sight in the game)', 4: 'dummy (a server script; Net Guard keeps the net on the target: no movement in the game)', 31: 'run speed (no movement in the game)', 33: 'run speed (no movement in the game)', 10: 'threat the creature causes (it holds no threat list of its own in the game)',
                 108: 'modifiers of player spells', 61: 'model scale (looks only)', 56: 'transform into another model (looks only: Fiend Fury)',
                 84: 'health regeneration: only players regenerate by it (Player::RegenerateHealth; Creature::RegenerateHealth does not read it)'}
# SPELL_AURA_MOD_STAT misc: the stat (-1: all of them, Curse of Stalvan).
STATS = {-1: 'all', 0: 'str', 1: 'agi', 2: 'sta', 3: 'int', 4: 'spi'}
# SPELL_EFFECT_DUMMY (3) does what the server script of the spell does (VMaNGOS SpellEffects.cpp Spell::EffectDummy): spells it casts on the
# target (by the target's gender: the game picks male), and spells whose dummy has no script there (nothing happens).
# The server casts another spell than the one the proc aura names (VMaNGOS UnitAuraProcHandler.cpp, Lightning Shield rank 5).
PROC_CASTS = {8134: 26369}
# Spells with nothing in them for a fight: a campfire put on the ground, the shadow around Marez Cowl's hands.
# 17174: Concussive Shot only slows, and nobody runs in the fight.
NOT_PLAYED = {25085, 12380, 17174}
EFFECT_INSTAKILL, EFFECT_DUMMY, EFFECT_INTERRUPT = 1, 3, 68
DUMMY_CASTS = {3360: (10651, 10653)}  # Curse of the Eye: Curse of the Eye of the male or female model
DUMMY_NONE = {9435: 'Detonation: the dummy does nothing on the server, the blast is its first effect', 4043: 'Detonation: no dummy script', 11504: 'Walking Bomb Effect: no dummy script', 9798: 'Radiation: no dummy script', 3204: 'Sapper Explode: no dummy script in VMaNGOS SpellEffects.cpp',
              7964: 'Smoke Bomb: no dummy script', 8822: 'Stealth: no dummy script', 8377: 'Earthgrab: no dummy script',
              9144: 'Crushridge Death: no script of its own, the ogres it hits react by EventAI (event spellHit: the Warmonger enrages)'}
IGNORED_EFFECTS = {30: 'energize of Scarlet Resurrection: the risen has full mana in the game (Lay on Hands 9257)', 98: 'knock back (no positions in the game: the damage of the spell stays)', 80: 'combo points (only players have them)', 40: 'dual wield (the off hand comes from the equipment: offhand)', 328: 'added after 1.12 (Classic Era client)'}
# Errors of the VMaNGOS data, left out with the owner's decision (event of creature entry -> spell it casts by mistake).
# Colonel Kurzen's scripts add to the phase, while their comments and masks are of two phases that follow each other (1: Smoke Bomb, 2: out of
# Stealth, Garrote and back to 1); adding would leave him in phase 4 and higher with Garrote every 0.1 s. The phase is set, as the comments say.
PHASE_SET = {813}
# How a spell of the data plays in our fight, the owner's decision (creature entry, spell -> why it is left out of the creature's skills;
# a command removing that spell's aura goes with it).
ADAPTED = {(1200, 8909): "Morbent Fel's Unholy Shield (resistance 10000 to every school) is taken off by Morbent's Bane, the quest item; "
                         "in the fight the bane does it at the pull (owner 2026-12-22): the shield is never on him",
           (12138, 18986): "Lunaclaw leaves his spirit (12144) when he falls: it only talks and ends quest 6001; in the game his death ends it",
           (6231, 10860): "Techbot's Patch only destroys his own Dupe Bugs (targets 7 and 8: script targets); the bugs live a minute at most",
           }
BANES = {1200: {'spell': 8909, 'item': 'Погибель Морбента'}}  # the shield taken off at the pull, for the fight log (165)
DATA_ERRORS = {(334, 11792): "Gath'Ilzogg casts Opening Cage (11792: open lock, activate object, send event; nothing in a fight) on his "
                             "victim in melee; the same row in CMaNGOS reads 'Cast Shield Bash' (owner 2026-12-20: leave the event out)"}
# Bosses run by a server script (C++) instead of creature_spells and EventAI: their skills copied from the script, numbers as in the source.
# Mr. Smite: below `below` % health he stomps (`open`), then does not fight for `pause` s — 5 s (3 s before the second swap) until he leaves for
# his chest, the run there (from his spawn point to the chest, game object 144111, 31.8 yards at his run speed of 8 yards/s: 4 s), 3 s kneeling, 1 s —
# and comes back with a weapon (its aura; `offhand`: an axe in each hand) chosen by his health at that moment. The timer of a weapon starts then; a cast
# that failed is tried again in 1 s.
SMITE_CPP = 'src/scripts/eastern_kingdoms/westfall/deadmines/boss_mr_smite.cpp'
SCRIPTED = {646: {'source': SMITE_CPP, 'skills': [
    {'spell': 6432, 'event': 'swapOpen', 'target': 'self', 'below': [66, 33]},
    {'spell': 6440, 'event': 'swap', 'target': 'self', 'open': 6432, 'below': 66, 'step': 1, 'pause': 5 + 4 + 3 + 1, 'offhand': True},
    {'spell': 3391, 'event': 'stepTimer', 'target': 'self', 'step': 1, 'init': [4, 4], 'repeat': [6, 16]},
    {'spell': 6436, 'event': 'swap', 'target': 'self', 'open': 6432, 'below': 33, 'step': 2, 'pause': 3 + 4 + 3 + 1},
    {'spell': 6435, 'event': 'stepTimer', 'target': 'victim', 'step': 2, 'init': [5, 5], 'repeat': [6, 15]}]}}

# Mekgineer Thermaplugg (EventAI, two lists of spells; the second one below 50 % health): spells 11511 / 11795 switch on a random face of the six on the walls
# (FACES), and one is on from the pull (instance_gnomeregan.cpp). In the lists of the database: 78000 and 78001.
FACES_CPP = 'src/scripts/eastern_kingdoms/dun_morogh/gnomeregan/instance_gnomeregan.cpp'
SCRIPTED[7800] = {'source': FACES_CPP, 'skills': [
    {'spell': 11511, 'event': 'aggro', 'target': 'self'},
    {'event': 'hp', 'hp': 50, 'hpMin': 0, 'phase': 1, 'phaseMode': 'set'},
    {'spell': 10101, 'event': 'timer', 'target': 'victim', 'init': [12, 20], 'repeat': [17, 20], 'eventFlags': ['repeatable', 'checkResult'], 'phaseMask': 2},
    {'spell': 11511, 'event': 'timer', 'target': 'self', 'init': [10, 15], 'repeat': [12, 17], 'eventFlags': ['repeatable'], 'phaseMask': 2},
    {'spell': 11130, 'event': 'timer', 'target': 'self', 'init': [12, 12], 'repeat': [12, 12], 'eventFlags': ['repeatable'], 'phaseMask': 1},
    {'spell': 11795, 'event': 'timer', 'target': 'self', 'init': [6, 12], 'repeat': [6, 12], 'eventFlags': ['repeatable'], 'phaseMask': 1}]}
# Scarlet Monastery: Interrogator Vishas, Houndmaster Loksey and Arcanist Doan. Loksey's hound comes as he is met; Doan's bubble and the blast under it come once, below half his health;
# waits: the timers of his other spells stand still while that aura is on him.
MONASTERY_CPP = 'src/scripts/eastern_kingdoms/tirisfal_glades/scarlet_monastery/boss_%s.cpp'
SCRIPTED[3983] = {'source': MONASTERY_CPP % 'interrogator_vishas', 'skills': [
    {'spell': 2767, 'event': 'timer', 'target': 'victim', 'init': [5, 5], 'repeat': [5, 15], 'eventFlags': ['repeatable']}]}
SCRIPTED[3974] = {'source': MONASTERY_CPP % 'houndmaster_loksey', 'skills': [
    {'spell': 17164, 'event': 'aggro', 'target': 'self'},
    {'spell': 6742, 'event': 'timer', 'target': 'self', 'init': [20, 20], 'repeat': [20, 20], 'eventFlags': ['repeatable']}]}
SCRIPTED[6487] = {'source': MONASTERY_CPP % 'arcanist_doan', 'skills': [
    {'spell': 9438, 'event': 'hp', 'hp': 50, 'hpMin': 0, 'target': 'self', 'eventFlags': ['checkResult']},
    {'spell': 9435, 'event': 'ownAura', 'aura': 9438, 'target': 'self'},
    {'spell': 13323, 'event': 'timer', 'target': 'randomNotTop', 'init': [20, 20], 'repeat': [20, 20], 'eventFlags': ['repeatable'], 'waits': 9438},
    {'spell': 8988, 'event': 'timer', 'target': 'victim', 'init': [15, 15], 'repeat': [15, 20], 'eventFlags': ['repeatable'], 'waits': 9438},
    {'spell': 9433, 'event': 'timer', 'target': 'victim', 'init': [3, 3], 'repeat': [8, 8], 'eventFlags': ['repeatable'], 'waits': 9438}]}
# Herod: Whirlwind holds him for 11 s (`holds`: no blow and no other skill while he spins); the Rushing Charge of a far victim is left out, his victim stands by him.
# His four myrmidons only watch: they join when he is pulled out of his hall (32 yards), and nobody walks in the fight.
SCRIPTED[3975] = {'source': MONASTERY_CPP % 'herod', 'skills': [
    {'spell': 8260, 'event': 'aggro', 'target': 'self'},
    {'spell': 15496, 'event': 'timer', 'target': 'victim', 'init': [12, 12], 'repeat': [12, 12], 'eventFlags': ['repeatable', 'checkResult']},
    {'spell': 8989, 'event': 'timer', 'target': 'self', 'init': [10, 20], 'repeat': [20, 30], 'eventFlags': ['repeatable'], 'holds': 11},
    {'spell': 8269, 'event': 'hp', 'hp': 50, 'hpMin': 0, 'target': 'self', 'eventFlags': ['checkResult']}]}
SCRIPTED[6575] = {'source': MONASTERY_CPP % 'herod', 'flee': 15, 'skills': []}
# High Inquisitor Fairbanks. His Dispel Magic (15090) is never cast: the script runs down another timer than the one it checks.
SCRIPTED[4542] = {'source': MONASTERY_CPP % 'high_inquisitor_fairbanks', 'skills': [
    {'spell': 12039, 'event': 'hp', 'hp': 25, 'hpMin': 0, 'target': 'self', 'repeat': [30, 30], 'eventFlags': ['repeatable', 'checkResult']},
    {'spell': 12096, 'event': 'timer', 'target': 'randomNotTop', 'init': [40, 40], 'repeat': [40, 40], 'eventFlags': ['repeatable']},
    {'spell': 8399, 'event': 'timer', 'target': 'victim', 'init': [30, 30], 'repeat': [30, 30], 'eventFlags': ['repeatable']},
    {'spell': 11647, 'event': 'hp', 'hp': 25, 'hpMin': 0, 'target': 'self', 'eventFlags': ['checkResult']},
    {'spell': 8282, 'event': 'timer', 'target': 'victim', 'init': [10, 10], 'repeat': [25, 25], 'eventFlags': ['repeatable']}]}
# Scarlet Commander Mograine and High Inquisitor Whitemane: creature_ai_events 3976xx and 3977xx, generic script 9232, and their lists of spells (`list`).
# He falls (at 1 health, unselectable) and she comes; at half health (she cannot die before it) she puts the party to Deep Sleep and reads Scarlet
# Resurrection, and `stand` s after it he is up with full health and mana (Lay on Hands). Phase 1 here: he is risen; only then Divine Shield at half health.
PAIR_EVENTS = 'creature_ai_events 3976xx, 3977xx; generic_scripts 9232'
SCRIPTED[3976] = {'source': PAIR_EVENTS, 'list': True, 'skills': [
    {'spell': 8990, 'event': 'spawn', 'target': 'self'},
    {'spell': 1020, 'event': 'hp', 'hp': 50, 'hpMin': 0, 'phaseMask': 1, 'target': 'self', 'eventFlags': ['checkResult']}]}
SCRIPTED[3977] = {'source': PAIR_EVENTS, 'list': True, 'skills': [
    {'spell': 9256, 'event': 'raise', 'below': 50, 'open': 9232, 'stand': 4, 'target': 'self'},
    {'spell': 9232, 'event': 'raised', 'target': 'self'}]}
# Creatures a boss brings without a spell: `falls` — who comes when he falls and raises him; `waves` — who runs in when he dies. Twenty trainees
# (boss_herod.cpp JustDied) come at once in Classic, here five at a time: the fight has five seats.
FALLS, WAVES = {3976: 3977}, {3975: {'creature': 6575, 'count': 20, 'by': 5}}
# A face drops a walking bomb 0.5-2.5 s after it is switched on and every 21 s after that. The buttons that switch a face off are not in the game (owner 2026-12-31).
FACES = {sid: {'faces': 6, 'first': [0.5, 2.5], 'every': 21, 'creature': 7915} for sid in (11511, 11795)}
# Creatures that neither move at the heroes nor strike: they blow up when their time is out and are gone. The bomb walks 32.5 yards to Thermaplugg at 6 yards/s
# (65 % of the way from a face, speed_walk 2.4), so a held bomb stands still; the mine of the Dark Iron Agent arms for 15 s (EventAI 803504, 803505).
FUSES = {7915: {'spell': 11504, 'secs': [5, 6], 'walks': True}, 8035: {'spell': 4043, 'secs': [15, 15]}}
# Spells cast at the nearest creature of a list (spell_script_target): Tune Up and Supercharge of the leper gnomes at their machines.
SCRIPT_TARGETS = {10348: [6225, 6226, 6227], 10732: [6225, 6226, 6227, 6230, 6232]}
# A cloud left on the ground: the heroes step out of it (seconds they stand in it), as nobody walks in the fight by himself. Radiation Cloud of a dead slime: 30 s in Classic.
CLOUDS = {10341: 6}

# Server scripts that leave the fight to the ordinary list of spells: the trap of quest 2118 (src/scripts/kalimdor/darkshore/darkshore.cpp of the core).
LIST_SCRIPTS = {'npc_rabid_thistle_bear'}


def sql(socket, query):
    """Rows of a query on the VMaNGOS MariaDB (mariadb client, tab-separated, NULL as None)."""
    out = subprocess.run(['mariadb', '--default-character-set=utf8', '-S', socket, '-u', 'root', 'vm', '-N', '-B', '-e', query], check=True, capture_output=True, text=True).stdout
    return [[None if v == 'NULL' else v for v in line.split('\t')] for line in out.splitlines()]


def export_db(socket, extra=()):
    """Snapshot the VMaNGOS world database for every creature of src/generated/classic-creatures.json and the creatures their spells
    summon (extra): template fields the fight uses (scriptName: a server script instead of the lists), its creature_spells list and its EventAI events with their script commands (generic
    scripts they start, followed one level)."""
    entries = sorted({c['entry'] for c in json.loads(CREATURES.read_text(encoding='utf-8'))['creatures'].values()} | set(extra))
    creatures = creatures_ai(socket, entries)
    melee = [float(m) for _, m in sql(socket, 'select level, melee_damage from creature_classlevelstats where class = 1 order by level')]
    DB_SNAPSHOT.write_text(json.dumps({'source': {'dump': VMANGOS_DUMP, 'core': VMANGOS_CORE, 'retrieved': time.strftime('%Y-%m-%d')}, 'warriorMeleeDamage': melee,
                                       'creatures': creatures}, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print(f'{DB_SNAPSHOT.relative_to(ROOT)}: {len(creatures)} creatures')


def creatures_ai(socket, entries):
    """What export_db keeps of every creature; also for scripts/build_rare_enemies.py."""
    ids = ','.join(map(str, entries))
    creatures = {}
    for e, patch, name, cls, list_id, ai, cpp, totem in sql(socket, f'select entry, patch, name, unit_class, spell_list_id, ai_name, script_name, totem_spell_id from creature_template '
                                                         f'where entry in ({ids}) and patch <= 10 order by entry, patch'):
        creatures[e] = {'name': name, 'unitClass': int(cls), 'spellListId': int(list_id), 'aiName': ai or '', **({'scriptName': cpp} if cpp else {}), **({'totemSpell': int(totem)} if int(totem) else {}), 'list': [], 'events': []}  # the highest patch (1.12) wins
    for e, hp in sql(socket, f"select t.entry, max(round(s.health * t.health_multiplier)) from creature_template t join creature_classlevelstats s on s.class = t.unit_class and s.level = t.level_max "
                             f"where t.entry in ({ids}) and t.patch <= 10 and t.ai_name = 'TotemAI' and t.totem_spell_id > 0 group by t.entry"):
        creatures[e]['totemHealth'] = int(hp)
    lists = {int(c['spellListId']) for c in creatures.values() if c['spellListId']}
    cols = ['spellId', 'probability', 'castTarget', 'targetParam1', 'targetParam2', 'castFlags', 'delayInitialMin', 'delayInitialMax', 'delayRepeatMin',
            'delayRepeatMax', 'scriptId']
    rows = {}
    if lists:
        sel = ', '.join(f'{c}_{i}' for i in range(1, 9) for c in cols)
        for r in sql(socket, f'select entry, {sel} from creature_spells where entry in ({",".join(map(str, sorted(lists)))})'):
            rows[int(r[0])] = [dict(zip(cols, map(int, r[1 + k * len(cols):1 + (k + 1) * len(cols)]))) for k in range(8)]
    for c in creatures.values():
        c['list'] = [x for x in rows.get(c['spellListId'], []) if x['spellId']]
    scols = ['delay', 'command', 'datalong', 'datalong2', 'datalong3', 'datalong4', 'target_type', 'data_flags', 'dataint', 'dataint2', 'dataint3', 'dataint4']

    def script(table, sid):
        return [dict(zip(scols, map(int, r))) for r in sql(socket, f'select {", ".join(scols)} from {table} where id = {sid} order by delay, priority')]
    for r in sql(socket, f'select creature_id, id, event_type, event_inverse_phase_mask, event_chance, event_flags, event_param1, event_param2, '
                         f'event_param3, event_param4, action1_script, action2_script, action3_script from creature_ai_events where creature_id in ({ids}) order by id'):
        acts = []
        for sid in map(int, r[10:13]):
            if not sid:
                continue
            cmds = script('creature_ai_scripts', sid)
            for c in cmds:
                if c['command'] == CMD_GENERIC:  # generic scripts it may start (the build checks their commands: generic_ok)
                    c['generic'] = [script('generic_scripts', g) for g in (c['datalong'], c['datalong2'], c['datalong3'], c['datalong4']) if g]
            acts.append(cmds)
        creatures[r[0]]['events'].append({'id': int(r[1]), 'type': int(r[2]), 'phaseMask': int(r[3]), 'chance': int(r[4]), 'flags': int(r[5]),
                                          'params': [int(x) for x in r[6:10]], 'actions': acts})
    # A weapon in the off hand (Unit::HaveOffhandWeapon): the sets the server may pick (probability > 0, ChooseEquipmentEntry) hold a weapon (item class 2) as item2.
    hands = {}
    for e, off in sql(socket, f'select c.entry, exists(select 1 from item_template i where i.entry = q.item2 and i.class = 2) from creature_template c join creature_equip_template q '
                              f'on q.entry = c.equipment_id where c.entry in ({ids}) and c.patch = (select max(patch) from creature_template x where x.entry = c.entry and x.patch <= 10) '
                              f'and q.probability > 0 and q.patch_min <= 10 and q.patch_max >= 10'):
        hands.setdefault(e, set()).add(int(off))
    for e, h in hands.items():
        if len(h) > 1:
            raise SystemExit(f'creature {e}: only some of its weapon sets have an off-hand weapon')
        if h == {1}:
            creatures[e]['offhand'] = True
    # A weapon in the main hand (Creature::HasWeapon: item class 2 as item1), what Disarm needs; `some` = only some of the sets the server may pick.
    armed = {}
    for e, w in sql(socket, f'select c.entry, exists(select 1 from item_template i where i.entry = q.item1 and i.class = 2) from creature_template c join creature_equip_template q '
                            f'on q.entry = c.equipment_id where c.entry in ({ids}) and c.patch = (select max(patch) from creature_template x where x.entry = c.entry and x.patch <= 10) '
                            f'and q.probability > 0 and q.patch_min <= 10 and q.patch_max >= 10'):
        armed.setdefault(e, set()).add(int(w))
    for e, w in armed.items():
        if 1 in w:
            creatures[e]['weapon'] = 'some' if 0 in w else True
    return dict(sorted(creatures.items(), key=lambda kv: int(kv[0])))


def flags_of(value, names):
    return [name for bit, name in names.items() if int(value) & bit]


def dungeon_enemies():
    """Enemy keys of the dungeon rooms (ENCOUNTERS of type dungeon)."""
    text = DUNGEON_FIGHTS.read_text(encoding='utf-8')
    rooms = re.findall(r"type: 'dungeon', size: \d+, level: \d+, elite: true, xp: \d+,.*?enemies: \[([^\]]*)\]", text, re.S)
    if len(rooms) != len(re.findall(r'\{ room: true', text)) or not rooms:
        raise SystemExit(f'{DUNGEON_FIGHTS.relative_to(ROOT)}: dungeon rooms not read')
    return {k for r in rooms for k in re.findall(r"'(\w+)'", r)}


def daily_enemies():
    """Enemy keys of the daily fights (ENCOUNTERS with daily: true)."""
    rows = [x for x in DAILY_FIGHTS.read_text(encoding='utf-8').splitlines() if 'daily: true' in x]
    keys = {k for x in rows for k in re.findall(r"'(\w+)'", re.search(r'enemies: \[([^\]]*)\]', x)[1])}
    if not keys:
        raise SystemExit(f'{DAILY_FIGHTS.relative_to(ROOT)}: daily fights not read')
    return keys


def ambush_enemies():
    """Enemy keys of the road ambushes with their own lists (script-06/300 ambushFoes); the other zones take them from their quests."""
    row = re.search(r'const pools = own \|\| (.*)', AMBUSH.read_text(encoding='utf-8'))
    keys = {k for pool in re.findall(r'\[([^\]]*)\]', row[1]) for k in re.findall(r"'(\w+)'", pool)} if row else set()
    if not keys:
        raise SystemExit(f'{AMBUSH.relative_to(ROOT)}: ambush lists not read')
    return keys


def zone_enemies():
    """Enemy keys of the quests whose place is in ZONES — the fight (quest-fights.json), the goals (script-06/030 prepareQuestEnemies puts
    them into the fight), escort waves and gather guards (quest-data.json) — and of the dungeon rooms, daily fights and road ambushes, training enemy excluded."""
    fights = json.loads(QUEST_FIGHTS.read_text(encoding='utf-8'))['fights']
    data = json.loads(QUEST_DATA.read_text(encoding='utf-8'))
    places, quests = data['places'], data['quests']
    keys = dungeon_enemies() | daily_enemies() | ambush_enemies()
    for k, v in quests.items():
        q = v.get('quest', {})
        if places.get(q.get('d') or q.get('t'), {}).get('z') not in ZONES:
            continue
        own = fights.get(k, {}).get('enc', {}).get('enemies', []) + [e for g in q.get('goals') or [] if g.get('enemy') for e in [g['enemy'], *g.get('also', [])]]
        own += [e for w in (v.get('escort') or {}).get('waves', []) for e in w] + ((v.get('gather') or {}).get('guard') or [])
        keys.update(e for e in own if e not in NOT_CREATURES)
    return sorted(keys)


def list_skills(rows):
    out = []
    for r in rows:
        prob = r['probability']
        if r['scriptId'] or (r['targetParam1'] and r['castTarget'] not in (17, 19)):  # a friend within so many yards: there are no positions, any friend
            raise SystemExit(f'spell list row {r}: a script or a target search radius (not run by the game yet)')
        extra = {'hpMissing': r['targetParam2'] or 50} if r['castTarget'] in (17, 18) else {}  # ScriptMgr.cpp: missing more than param2 % (default 50)
        if r['castTarget'] == 18 and r['spellId'] not in SCRIPT_TARGETS:
            raise SystemExit(f'spell list row {r}: cast on an injured friend except itself (not run by the game yet)')
        if r['castTarget'] == 19 and r['targetParam2'] not in (0, r['spellId']):  # 0: any friend; in the game one without this buff.  ScriptMgr.cpp: a friend without the aura of spell param2
            raise SystemExit(f'spell list row {r}: it looks for the aura of another spell')
        out.append(dict(extra, **{'spell': r['spellId'], 'via': 'list', 'chance': prob if 0 < prob <= 100 else 100,  # 0 or >100 means 100 (ObjectMgr.cpp)
                    'target': TARGETS[r['castTarget']], 'flags': flags_of(r['castFlags'], CAST_FLAGS),
                    'init': [r['delayInitialMin'], r['delayInitialMax']], 'repeat': [r['delayRepeatMin'], r['delayRepeatMax']]}))
    return out


def generic_ok(c):
    """A started generic script that does not change the fight: words, emotes, melee and chase switched on."""
    return all(g['command'] in GENERIC_SKIP or (g['command'] in GENERIC_ON and g['datalong'] == 1) for s in c.get('generic', []) for g in s)


def generic_phases(c):
    """The phases of the generic scripts a command starts at random (each: one form of FORM_LOOKS and its phase), or None."""
    out = [[g['datalong'] for g in s if g['command'] == CMD_PHASE and not g['datalong2']] for s in c.get('generic', [])]
    looks = all(len(s) == 2 and any(g['command'] == CMD_CAST and g['datalong'] in FORM_LOOKS for g in s) for s in c.get('generic', []))
    return [x[0] for x in out] if out and looks and all(len(x) == 1 for x in out) and len({c[f'dataint{n}'] for n in ('', 2, 3, 4)[:len(out)]}) == 1 else None


def event_skills(events, entry):
    """The creature's EventAI events as the game runs them: every event keeps its type, params, chance, flags and inverse phase mask
    (CreatureEventAI: an event is off while the creature's phase bit is set in it; every creature starts in phase 0), and its fight
    commands: cast, flee, set phase. Words, emotes and moves are left out; anything else stops the build."""
    out, flee = [], None
    for ev in events:
        typ, p = ev['type'], ev['params']
        if EVENTS.get(typ) == 'spellHit' and p[0] in SKIP_HITS:
            continue
        cmds = [c for act in ev['actions'] for c in act]
        for c in cmds:
            if c['command'] == CMD_GENERIC and c['target_type'] != BY_GUID and not generic_ok(c) and not generic_phases(c):
                raise SystemExit(f'creature {entry}: event {ev["id"]} starts a generic script that changes the fight (not run by the game yet)')
        real = [c for c in cmds if not (c['command'] == 10 and c['datalong'] in SKIP_SUMMONS) and not (c['command'] in GENERIC_ON and c['datalong'] == 1) and (c['command'] not in SKIP_COMMANDS or generic_phases(c)) and not (c['command'] in (CMD_CAST, CMD_REMOVE_AURA)
                                                                              and ((int(entry), c['datalong']) in DATA_ERRORS or (int(entry), c['datalong']) in ADAPTED))]
        if not real or typ in SKIP_EVENTS or (typ == 27 and int(entry) in SKIP_OWN_AURA):
            continue
        if typ not in EVENTS:
            raise SystemExit(f'creature {entry}: EventAI event {ev["id"]} of type {typ} is not run by the game yet')
        if ev['flags'] & 0x02 and len(real) > 1:
            raise SystemExit(f'creature {entry}: event {ev["id"]} picks one random action (not run by the game yet)')
        base = {'event': EVENTS[typ], 'chance': ev['chance'], 'eventFlags': flags_of(ev['flags'], EVENT_FLAGS)}
        if ev['phaseMask']:
            base['phaseMask'] = ev['phaseMask']
        if typ == EVENT_FRIEND_MISSING:  # tried until a friend lacks the aura, then every p[2]..p[3] ms; p[1] is the search radius
            if any(c['command'] != CMD_CAST or c['datalong'] != p[0] or c['target_type'] or c['data_flags'] for c in real):
                raise SystemExit(f'creature {entry}: event {ev["id"]} does something else than cast the missing buff on the friend it found')
            out += [dict(base, init=[0, 0], repeat=[p[2] / 1000, p[3] / 1000], eventFlags=base['eventFlags'] + ['checkResult'], spell=c['datalong'], via='event', target='friendMissingBuff', flags=flags_of(c['datalong2'], CAST_FLAGS)) for c in real]
            continue
        if typ == EVENT_FRIEND_HP:  # tried until a friend lacks p[0] health (p[1] is the search radius), then every p[2]..p[3] ms
            if any(c['command'] != CMD_CAST or c['target_type'] or c['data_flags'] for c in real):
                raise SystemExit(f'creature {entry}: event {ev["id"]} does something else than cast on the injured friend it found')
            out += [dict(base, init=[0, 0], repeat=[p[2] / 1000, p[3] / 1000], eventFlags=base['eventFlags'] + ['checkResult'], spell=c['datalong'], via='event', target='friendInjured', hpLost=p[0], flags=flags_of(c['datalong2'], CAST_FLAGS)) for c in real]
            continue
        if typ in (0, 1):
            base.update(init=[p[0] / 1000, p[1] / 1000], repeat=[p[2] / 1000, p[3] / 1000])
        elif typ in (2, 12):  # 12: health of the target
            base.update(hp=p[0], hpMin=p[1], repeat=[p[2] / 1000, p[3] / 1000])
        elif typ == 8:
            if p[1] != -1:
                raise SystemExit(f'creature {entry}: event {ev["id"]} waits for a spell of school mask {p[1]} (only a spell id is handled)')
            base.update(hitBy=p[0])
        elif typ == 9:
            base.update(range=[p[0], p[1]], repeat=[p[2] / 1000, p[3] / 1000])
        elif typ in (24, 27, 28):
            base.update(aura=p[0], stacks=p[1], repeat=[p[2] / 1000, p[3] / 1000])
        first = len(out)
        for c in real:
            if c['delay']:
                raise SystemExit(f'creature {entry}: event {ev["id"]} has a delayed command (not run by the game yet)')
            if c['command'] == CMD_GENERIC:
                out.append(dict(base, via='event', flags=[], phase=generic_phases(c), phaseMode='pick'))
            elif c['command'] == CMD_CAST:
                target = 'self' if c['data_flags'] & 0x04 else TARGETS[c['target_type']]  # SF_GENERAL_TARGET_SELF
                out.append(dict(base, spell=c['datalong'], via='event', target=target, flags=flags_of(c['datalong2'], CAST_FLAGS)))
            elif c['command'] == CMD_FLEE:
                if typ != 2:
                    raise SystemExit(f'creature {entry}: flee outside a health event ({ev["id"]})')
                flee = {'hp': p[0], 'seekHelp': bool(c['datalong'])}
            elif c['command'] == CMD_REMOVE_AURA:
                if c['data_flags'] & 0x02 or c['target_type']:  # SF_GENERAL_SWAP_INITIAL_TARGETS / another target: only the creature itself
                    raise SystemExit(f'creature {entry}: event {ev["id"]} removes an aura from another unit')
                out.append(dict(base, via='event', flags=[], removeAura=c['datalong']))
            elif c['command'] == CMD_SPELL_LIST:
                if any(c[x] for x in ('datalong', 'datalong2', 'datalong3', 'datalong4')):
                    raise SystemExit(f'creature {entry}: event {ev["id"]} switches to another spell list (only taking the list away is run by the game)')
                out.append(dict(base, via='event', flags=[], clearList=True))
            elif c['command'] == CMD_PHASE:
                out.append(dict(base, via='event', flags=[], phase=c['datalong'], phaseMode='set' if int(entry) in PHASE_SET else ['set', 'add', 'sub'][c['datalong2']]))
            else:
                raise SystemExit(f'creature {entry}: event {ev["id"]} has script command {c["command"]} (not run by the game yet)')
        if ev['chance'] < 100 and len(out) - first > 1:  # one roll for the whole script: the first command sets the phase the rest wait for
            if any(e['phaseMask'] for e in events) or any('phase' in x for x in out) or 'spell' not in out[first]:
                raise SystemExit(f'creature {entry}: event {ev["id"]} rolls its chance once for several commands and the phase is taken (not run by the game yet)')
            out[first].update(phase=1, phaseMode='set')
            for x in out[first + 1:]:
                x.update(chance=100, phaseMask=1)
    if int(entry) in PHASE_SET:  # one event sets the phase and casts: one skill, so that its timer and mask are the same for both
        casts = [x for x in out if 'spell' in x and x.get('phaseMask')]
        for x in casts:
            y = next(y for y in out if 'phase' in y and y.get('phaseMask') == x['phaseMask'] and y['event'] == x['event'])
            x.update(phase=y['phase'], phaseMode=y['phaseMode'])
            out.remove(y)
    return out, flee


def read_tables(folder):
    folder = Path(folder)

    def table(name):
        with open(folder / (name + '.csv'), encoding='utf-8') as f:
            return {r['ID']: r for r in csv.DictReader(f)}
    return {'ru': table('SpellName_ruRU'), 'cast': table('SpellCastTimes'), 'duration': table('SpellDuration'), 'range': table('SpellRange'),
            'radius': table('SpellRadius')}


SPELL_BUILD_MAX = 5875  # 1.12.1: the spell_template row of the highest build not above it


def snapshot_spell(t, socket, sid):
    eff = [f'{c}{n}' for n in (1, 2, 3) for c in ('effect', 'effectApplyAuraName', 'effectBasePoints', 'effectBaseDice', 'effectDieSides', 'effectDicePerLevel', 'effectRealPointsPerLevel',
                                                    'effectAmplitude', 'effectMechanic', 'effectTriggerSpell', 'effectMiscValue', 'effectImplicitTargetA', 'effectImplicitTargetB', 'effectMultipleValue', 'effectRadiusIndex', 'effectChainTarget', 'dmgMultiplier')]
    cols = ['name', 'school', 'dispel', 'mechanic', 'dmgClass', 'attributes', 'attributesEx', 'attributesEx2', 'customFlags', 'auraInterruptFlags', 'castingTimeIndex', 'durationIndex',
            'rangeIndex', 'powerType', 'manaCost', 'baseLevel', 'spellLevel', 'maxLevel', 'procFlags', 'procChance', 'procCharges', 'stackAmount'] + eff
    rows = sql(socket, f'select {", ".join(cols)} from spell_template where entry = {sid} and build <= {SPELL_BUILD_MAX} order by build desc limit 1')
    if not rows:
        raise SystemExit(f'spell {sid} is not in the VMaNGOS spell_template')
    r = dict(zip(cols, rows[0]))
    n = {k: (v if k == 'name' else float(v) if 'PerLevel' in k or 'MultipleValue' in k or 'dmgMultiplier' in k else int(v)) for k, v in r.items()}
    dur = t['duration'].get(str(n['durationIndex']), {})
    rng = t['range'].get(str(n['rangeIndex']), {})
    effects = []
    for k in (1, 2, 3):
        if not n[f'effect{k}']:
            continue
        if n[f'effectBaseDice{k}'] != 1 and n[f'effectDieSides{k}'] > 0 or n[f'effectDicePerLevel{k}']:
            raise SystemExit(f'spell {sid}: base dice {n[f"effectBaseDice{k}"]} or dice per level (the amount formula expects 1 and none)')
        effects.append({'effect': n[f'effect{k}'], 'aura': n[f'effectApplyAuraName{k}'], 'bp': n[f'effectBasePoints{k}'], 'die': n[f'effectDieSides{k}'],
                        'perLevel': n[f'effectRealPointsPerLevel{k}'], 'period': n[f'effectAmplitude{k}'], 'trigger': PROC_CASTS.get(sid, n[f'effectTriggerSpell{k}']),
                        'misc': n[f'effectMiscValue{k}'], 'targets': [n[f'effectImplicitTargetA{k}'], n[f'effectImplicitTargetB{k}']],
                        **({'mult': n[f'effectMultipleValue{k}']} if n[f'effect{k}'] in MULTIPLE_VALUE else {}),
                        **({'mechanic': n[f'effectMechanic{k}']} if n[f'effectMechanic{k}'] else {}),
                        **({'radius': float(t['radius'][str(n[f'effectRadiusIndex{k}'])]['Radius'])} if n[f'effectRadiusIndex{k}'] else {}),
                        **({'chain': n[f'effectChainTarget{k}']} if n[f'effectChainTarget{k}'] > 1 else {}),
                        **({'chainMult': n[f'dmgMultiplier{k}']} if n[f'effectChainTarget{k}'] > 1 and n[f'dmgMultiplier{k}'] != 1 else {})})
    return {
        'name': n['name'], 'nameRu': t['ru'].get(str(sid), {}).get('Name_lang', ''),
        'castMs': int(t['cast'].get(str(n['castingTimeIndex']), {}).get('Base') or 0), 'durationMs': int(dur.get('Duration') or 0),
        'range': [float(rng.get('RangeMin_0') or 0), float(rng.get('RangeMax_0') or 0)], 'schoolMask': 1 << n['school'], 'attributes0': n['attributes'],
        'behind': (n['attributesEx2'] == 0x100000 and n['attributesEx'] & 0x200 == 0x200) or bool(n['customFlags'] & 0x40),  # SpellEntry.h IsFromBehindOnlySpell
        'dispel': n['dispel'], 'mechanic': n['mechanic'], 'defense': n['dmgClass'], 'mana': n['manaCost'], 'powerType': n['powerType'],
        'levels': [n['baseLevel'], n['spellLevel'], n['maxLevel']], 'procChance': n['procChance'], 'procCharges': n['procCharges'], 'procMask': n['procFlags'],
        'stack': n['stackAmount'], **({'wakes': True} if n['auraInterruptFlags'] & AURA_INTERRUPT_DAMAGE else {}), 'effects': effects,
    }


def spell_ids_of(skills, snap=None):
    """The spells the skills cast and the spells those trigger (procs, stance passives), in the order met."""
    todo, seen = [s['spell'] for s in skills], []
    while todo:
        sid = todo.pop(0)
        if sid in seen:
            continue
        seen.append(sid)
        if snap is None or str(sid) not in snap:
            continue
        for e in snap[str(sid)]['effects']:
            if e['trigger']:
                todo.append(e['trigger'])
            if e['aura'] == 36 and e['misc'] in FORM_PASSIVE:
                todo.append(FORM_PASSIVE[e['misc']])
        todo += [x for x in DUMMY_CASTS.get(sid, ())]
        todo += [totem_pulse(sid, e['misc'], snap)[0] for e in snap[str(sid)]['effects'] if is_totem(e) and totem_spell(e['misc'], snap)]
    return seen


def totem_spell(entry, snap):
    """The spell of the totem creature, if the database snapshot and the spell snapshot have it already."""
    c = json.loads(DB_SNAPSHOT.read_text(encoding='utf-8'))['creatures'].get(str(entry))
    if c and not c.get('totemSpell'):
        raise SystemExit(f'totem {entry} ({c["name"]}) has no spell')
    return c['totemSpell'] if c and str(c['totemSpell']) in snap else None


def totem_pulse(sid, entry, snap):
    """(spell, seconds between its casts) of a totem: the triggered spell of its periodic aura, else its spell cast again when the cast ends."""
    t = totem_spell(entry, snap)
    if t is None:
        raise SystemExit(f'spell {sid}: totem {entry} is not in the snapshots: refresh them with --db and --spell-csv')
    aura = [e for e in snap[str(t)]['effects'] if e['effect'] == 6 and e['aura'] == 23]
    spell, every = (aura[0]['trigger'], aura[0]['period'] / 1000) if aura else (t, snap[str(t)]['castMs'] / 1000)
    if not every > 0:
        raise SystemExit(f'totem {entry}: spell {t} has neither a period nor a cast time')
    return spell, every


def typed_effects(sid, d, snap):
    """The spell's effects the game applies; amounts as points (bp, die, perLevel) for creatureSpellPoints."""
    secs = d['durationMs'] / 1000 if d['durationMs'] > 0 else None
    out = []
    for e in d['effects']:
        pts = {'bp': e['bp'], 'die': e['die'], 'perLevel': e['perLevel']}
        if e['effect'] in IGNORED_EFFECTS or (e['effect'] == EFFECT_DUMMY and sid in DUMMY_NONE):
            continue
        if e['effect'] == EFFECT_DUMMY and sid in DUMMY_CASTS:  # the spell its server script casts on the target (male model)
            out.append({'type': 'trigger', 'spell': DUMMY_CASTS[sid][0]})
            continue
        if e['effect'] == EFFECT_DUMMY and sid in FACES:
            f = FACES[sid]
            out.append({'type': 'face', 'enemy': summoned_enemy(sid, f['creature']), **{k: f[k] for k in ('faces', 'first', 'every')}})
            continue
        if e['effect'] == 77 and sid not in THREAT_DROPS:
            raise SystemExit(f'spell {sid} ({d["name"]}): a script effect is not handled by the game yet')
        if e['effect'] == EFFECT_INSTAKILL:
            if e['targets'][0] != TARGET_SELF:
                raise SystemExit(f'spell {sid}: instant kill of another unit')
            out.append({'type': 'suicide'})  # Sapper Explode: the caster dies
            continue
        if e['effect'] == EFFECT_INTERRUPT:  # SPELL_EFFECT_INTERRUPT_CAST: the target's spell is interrupted, its school locked for the duration
            out.append({'type': 'interrupt', 'secs': secs})
            continue
        if sid in OWN_EFFECTS_SKIPPED and e['targets'][0] == TARGET_SELF:
            continue
        if e['effect'] in (6, AREA_AURA_PARTY, EFFECT_PERSISTENT_AREA):  # SPELL_EFFECT_APPLY_AURA; the party aura of a wild creature lands on itself (AREA_AURA_PARTY)
            if e['effect'] == AREA_AURA_PARTY and e['targets'][0] != TARGET_SELF:
                raise SystemExit(f'spell {sid}: party aura not cast on the caster')
            if e['aura'] in IGNORED_AURAS or e['aura'] == 41 and e['misc'] in (5, 6):  # SPELL_AURA_DISPEL_IMMUNITY to stealth and invisibility (Faerie Fire): neither in a fight with enemies
                continue
            if e['aura'] == 79 and any(y['aura'] == AURA_STEALTH for y in d['effects']):  # Prowl: +N% until the first attack or damage ends the stealth (AuraInterruptFlags)
                out.append(dict(pts, type='openerPct', secs=secs))
                continue
            if e['aura'] == 15:  # SPELL_AURA_DAMAGE_SHIELD (Retribution Aura of Mograine): who strikes him in melee is hurt
                out.append(dict(pts, type='proc', secs=secs, chance=100, on='struck'))
                continue
            kind = AURA_TYPES.get(e['aura'])
            if not kind:
                raise SystemExit(f'spell {sid} ({d["name"]}): aura {e["aura"]} is not handled by the game yet')
            x = {'type': kind, 'secs': CLOUDS.get(sid, secs)}
            if e['targets'] == AREA_AROUND_CASTER and spell_target(sid, d) == 'target':
                x['area'] = True  # Intimidating Shout: the target is stunned, everyone around is feared
            if e['aura'] == 23:  # periodic trigger: the triggered spell's damage every period (Volatile Infection)
                tr = snap[str(e['trigger'])]
                if e['period'] == d['durationMs']:  # one pulse: the triggered spell itself (Whirlwind of the Kurzen Elite)
                    out.append({'type': 'trigger', 'spell': e['trigger']})
                    continue
                if d['durationMs'] < 2 * e['period'] and all(y['effect'] == 6 and y['aura'] == 12 for y in tr['effects']):  # one late pulse: a stun if the aura is still there (Techbot's Lag)
                    out.append({'type': 'late', 'spell': e['trigger'], 'after': e['period'] / 1000})
                    continue
                hits = [y for y in tr['effects'] if y['effect'] == 2 or y['effect'] == 17 and y['targets'] == AREA_AROUND_CASTER]  # 17: blows of the weapon around him (Whirlwind of Herod)
                if len(hits) != 1 or any(y is not hits[0] and y['aura'] not in IGNORED_AURAS for y in tr['effects']):
                    raise SystemExit(f'spell {sid}: periodic trigger of {e["trigger"]} that does more than damage')
                h = hits[0]
                if h['targets'] == AREA_AROUND_CASTER:  # Fire Shield: burns those around its bearer, not the bearer
                    out.append({'type': 'pulse', 'spell': e['trigger'], 'every': e['period'] / 1000, 'secs': secs})
                    continue
                x.update(bp=h['bp'], die=h['die'], perLevel=h['perLevel'], levels=tr['levels'], period=e['period'] / 1000)
            elif kind in ('dot', 'hot'):
                x.update(pts, period=e['period'] / 1000)
                if e['aura'] == 53:  # SPELL_AURA_PERIODIC_LEECH: the caster is healed by the damage dealt (Draw of Thistlenettle)
                    x['leech'] = True
            elif kind == 'stun':
                if e['aura'] == 60:  # SPELL_AURA_MOD_PACIFY_SILENCE (Polymorph: Sheep): neither blows nor spells, but it is no stun, the target still dodges
                    x['pacify'] = True
                # A sheep is a sheep: any damage turns it back, as the mage's Polymorph says (owner 2026-12-31), though 851 has no flag in spell_template
                x['breakOnDamage'] = d['mechanic'] in (MECHANIC_KNOCKOUT, MECHANIC_POLYMORPH) or d.get('wakes', False)
                if d['mechanic'] in STUN_GROUP or x['breakOnDamage'] and d['mechanic'] == MECHANIC_STUN:
                    x['group'] = STUN_GROUP.get(d['mechanic'], 'control')
            elif kind == 'immune':  # SPELL_AURA_SCHOOL_IMMUNITY: with a stun of the same spell, Banish (out of the fight, no damage)
                if e['misc'] & 1 and not any(y['effect'] == 6 and y['aura'] == 12 for y in d['effects']):  # Arcane Bubble: one immunity per half of the schools, physical and magic
                    mask = 0
                    for y in d['effects']:
                        mask |= y['misc'] if y['aura'] == 39 else 0
                    if mask != ALL_SCHOOLS:
                        raise SystemExit(f'spell {sid}: immunity to physical damage')
                    x.update(type='schoolImmune', schools=list(SCHOOLS.values()))
                elif any(y['aura'] == 39 and y['misc'] & 1 for y in d['effects'] if y is not e):
                    continue  # the other half of it
                elif e['misc'] != ALL_SCHOOLS or not any(y['effect'] == 6 and y['aura'] == 12 for y in d['effects']):
                    x.update(type='schoolImmune', schools=[SCHOOLS[b] for b in SCHOOLS if e['misc'] & b])  # Quick Flame Ward: fire
            elif kind == 'armorFlat' and e['misc'] != 1:  # SPELL_AURA_MOD_RESISTANCE of magic schools (Demon Armor: shadow)
                if e['misc'] & 1:
                    raise SystemExit(f'spell {sid}: resistance of school mask {e["misc"]} with armor in it')
                x.update(pts, type='resist', schools=[SCHOOLS[b] for b in SCHOOLS if e['misc'] & b])
            elif kind in ('armorPct', 'armorFlat'):
                if e['misc'] != 1:
                    raise SystemExit(f'spell {sid}: resistance of school mask {e["misc"]} (only armor is handled)')
                x.update(pts)
                if kind == 'armorFlat' and d['stack'] > 1:
                    x['stacks'] = d['stack']
            elif kind in ('stat', 'statPct'):
                if e['misc'] not in STATS:
                    raise SystemExit(f'spell {sid}: stat {e["misc"]}')
                x.update(pts, stat=STATS[e['misc']])
            elif kind in ('takenFlat', 'apFlat'):
                if kind == 'takenFlat' and e['misc'] not in SCHOOLS:
                    raise SystemExit(f'spell {sid}: damage taken of school mask {e["misc"]} (only one school is handled)')
                x.update(pts)
                if kind == 'takenFlat' and e['misc'] != 1:  # Amplify Flames: fire
                    x['school'] = SCHOOLS[e['misc']]
                if d['stack'] > 1:
                    x['stacks'] = d['stack']
            elif kind == 'absorb':  # SPELL_AURA_SCHOOL_ABSORB: absorbs damage of the school mask up to the amount (Moss Hide: physical; Power Word: Shield: all of them)
                if e['misc'] not in (1, ALL_SCHOOLS):
                    raise SystemExit(f'spell {sid}: absorb of school mask {e["misc"]} (only physical or every school is handled)')
                x.update(pts)
                if e['misc'] == ALL_SCHOOLS:
                    x['all'] = True
            elif kind == 'spellReflect':  # SPELL_AURA_REFLECT_SPELLS: chance (amount %) to reflect a spell cast at the bearer (Ward of the Eye)
                x.update(pts)
            elif kind in ('dmgDone', 'atkSpeed', 'dealtPct', 'takenPct', 'blockPct', 'critPct', 'castSpeed', 'maxHp', 'charm', 'parryPct', 'missPct', 'healTaken'):  # charm: the highest level of the target
                if kind == 'healTaken' and e['misc'] & (ALL_SCHOOLS - 1) != ALL_SCHOOLS - 1:
                    raise SystemExit(f'spell {sid}: healing taken of school mask {e["misc"]} (only every school is handled)')
                x.update(pts)
                if kind == 'dmgDone':
                    x['charges'] = d['procCharges']
            elif kind == 'proc':
                tr = snap.get(str(e['trigger'])) if e['aura'] == 42 else None  # 43, SPELL_AURA_PROC_TRIGGER_DAMAGE: the damage is its own (Lightning Shield)
                if tr and tr['name'] == d['name'] and e['targets'][0] != TARGET_SELF:
                    continue  # it jumps to a friend of its bearer (Wandering Plague): only on the infected, like Volatile Infection (owner 2026-12-22)
                on = 'hit' if d['procMask'] & PROC_HIT else 'struck' if d['procMask'] & PROC_STRUCK else None
                if not on:
                    raise SystemExit(f'spell {sid}: proc on {d["procMask"]} (only melee hits done or taken are handled)')
                x.update({'spell': e['trigger']} if e['aura'] == 42 else pts, chance=d['procChance'], on=on, **({'charges': d['procCharges']} if d['procCharges'] else {}))
            elif kind == 'stance':
                if e['misc'] in FORM_BARE:
                    continue
                if e['misc'] not in FORM_PASSIVE:
                    raise SystemExit(f'spell {sid}: shapeshift form {e["misc"]} is not handled')
                x['passive'] = FORM_PASSIVE[e['misc']]
            out.append(x)
            continue
        if is_totem(e):
            spell, every = totem_pulse(sid, e['misc'], snap)
            hp = e['bp'] + e['die'] if e['effect'] in EFFECT_TOTEM else json.loads(DB_SNAPSHOT.read_text(encoding='utf-8'))['creatures'][str(e['misc'])]['totemHealth']
            out.append({'type': 'totem', 'spell': spell, 'every': every, 'secs': secs, 'hp': hp})  # SpellEffects.cpp EffectSummonTotem: the effect's points are its health; a guardian has that of its creature
            continue
        kind = EFFECT_TYPES.get(e['effect'])
        if not kind:
            raise SystemExit(f'spell {sid} ({d["name"]}): effect {e["effect"]} is not handled by the game yet')
        if kind == 'trigger':
            out.append({'type': kind, 'spell': e['trigger']})
        elif kind == 'dropThreat':
            out.append({'type': kind})
        elif kind == 'dispel':  # SPELL_EFFECT_DISPEL on friends: up to N of the spells on each (Mass Nullify: 100, so all of them)
            if spell_target(sid, d) != 'allies' or e['misc'] != 7:
                raise SystemExit(f'spell {sid}: dispel of {e["misc"]}, not of everything on friends')
            out.append({'type': kind})
        elif kind == 'summon':  # the creature joins its summoner's fight (owner 2026-12-20: Morganth's Succubus and Minion)
            out.append({'type': kind, 'enemy': summoned_enemy(sid, e['misc']), 'pet': e['effect'] == 56, 'count': e['bp'] + e['die']})  # amount = creatures
        else:
            out.append(dict(pts, type=kind, **{k: e[k] for k in ('chain', 'chainMult') if e.get(k)}, **({'mult': e['mult']} if e['effect'] in MULTIPLE_VALUE else {})))
    return out


OWN_ENEMIES = {}  # creature entry -> enemy of a list of its own (scripts/build_rare_enemies.py)


def summoned_enemy(sid, entry):
    """The game's enemy that is the summoned creature (scripts/data/classic-creatures.json)."""
    keys = [OWN_ENEMIES[entry]] if entry in OWN_ENEMIES else [k for k, c in json.loads(CREATURES.read_text(encoding='utf-8'))['creatures'].items() if c['entry'] == entry]
    if len(keys) != 1:
        raise SystemExit(f'spell {sid}: summoned creature {entry} is {len(keys)} enemies of the game (map it in scripts/data/classic-creatures.json)')
    return keys[0]


def spell_target(sid, d):
    """Who the spell lands on (SpellEffect.ImplicitTarget): self, enemies around the caster (area), or the target it was cast at."""
    effs = [e for e in d['effects'] if e['effect'] not in IGNORED_EFFECTS and not (e['effect'] == EFFECT_DUMMY and sid in DUMMY_NONE)]
    if sid in OWN_EFFECTS_SKIPPED:
        effs = [e for e in effs if e['targets'][0] != TARGET_SELF]
    t0 = {e['targets'][0] for e in effs}
    if t0 <= {TARGET_SELF}:
        return 'self'
    if t0 == {TARGET_PET}:
        return 'pet'
    if all(is_totem(e) for e in effs):  # the totem stands at the caster's feet
        return 'self'
    if all(e['targets'] == AREA_FRIENDS for e in effs):
        return 'allies'
    effs = [e for e in effs if e['effect'] != EFFECT_INSTAKILL]  # the caster's own death goes with the area blast (Sapper Explode)
    if all(e['targets'] in (AREA_AROUND_CASTER, AREA_ON_GROUND) for e in effs):
        return 'area'
    return 'target'


def has_mechanic(d, mechanic):
    """Has the spell or one of its effects the mechanic (SpellEntry.h GetAllSpellMechanicMask)."""
    return d['mechanic'] == mechanic or any(e.get('mechanic') == mechanic for e in d['effects'])


def area_radius(d):
    """Radius (yards) of a spell around the caster."""
    return max(e.get('radius', 0) for e in d['effects'])


def scripted_skills(c, entry):
    """Skills of a boss run by a server script (SCRIPTED); a script not copied yet stops the build."""
    if entry not in SCRIPTED:
        raise SystemExit(f'creature {entry} ({c["name"]}) is run by the server script {c["scriptName"]}: copy its skills into SCRIPTED')
    return [dict({'via': 'script', 'chance': 100, 'flags': []}, **s) for s in SCRIPTED[entry]['skills']] + (list_skills(c['list']) if SCRIPTED[entry].get('list') else [])


def plays(s, snap):
    """Is the skill played: stealth with nothing else in it (Sneak) is not, the fight begins when the enemy is met; nor is NOT_PLAYED."""
    d = snap.get(str(s.get('spell')))
    return s.get('spell') not in NOT_PLAYED and (not d or not any(e['aura'] == AURA_STEALTH for e in d['effects']) or bool(typed_effects(s['spell'], d, snap)))


def zone_skills(db, creatures, snap, extra=()):
    """key -> (entry, skills, flee) for every enemy of ZONES and the creatures they summon (extra)."""
    out = {}
    for key in sorted(set(zone_enemies()) | set(extra)):
        if key not in creatures:
            raise SystemExit(f'{key}: no Classic creature in scripts/data/classic-creatures.json')
        entry = creatures[key]['entry']
        c = db.get(str(entry))
        if entry in FUSES:
            out[key] = (entry, [{'spell': FUSES[entry]['spell'], 'event': 'fuse', 'via': 'script', 'chance': 100, 'target': 'self', 'flags': []}], None)
            continue
        if not c:
            raise SystemExit(f'{key}: creature {entry} is not in {DB_SNAPSHOT.relative_to(ROOT)}: refresh it with --db')
        if entry in SCRIPTED or c.get('scriptName') and c['scriptName'] not in LIST_SCRIPTS:
            flee = SCRIPTED.get(entry, {}).get('flee')
            out[key] = (entry, scripted_skills(c, entry), {'hp': flee} if flee else None)
            continue
        skills = list_skills([r for r in c['list'] if (entry, r['spellId']) not in ADAPTED])
        ev, flee = event_skills(c['events'], entry) if c['aiName'] == 'EventAI' else ([], None)
        for s in skills + ev:
            if s.get('spell') in SCRIPT_TARGETS:
                s.update(target='friendOf', friends=[k for k, x in creatures.items() if x['entry'] in SCRIPT_TARGETS[s['spell']]])
        out[key] = (entry, [s for s in skills + ev if plays(s, snap)], flee)
    return out


def summons_of(ids, snap):
    """Enemies of the game the spells summon (a summoned creature fights as a Classic enemy too)."""
    return {summoned_enemy(sid, e['misc']) for sid in ids if str(sid) in snap for e in snap[str(sid)]['effects'] if EFFECT_TYPES.get(e['effect']) == 'summon' and not is_totem(e)} | {summoned_enemy(sid, FACES[sid]['creature']) for sid in ids if sid in FACES}


def called_by(entries, creatures):
    """Enemies of the game these creatures bring without a spell (FALLS, WAVES)."""
    come = {FALLS[e] for e in entries if e in FALLS} | {WAVES[e]['creature'] for e in entries if e in WAVES}
    return {k for k, c in creatures.items() if c['entry'] in come}


def all_skills(db, creatures, snap):
    """zone_skills with the summoned creatures added until none is new; the spell ids they use."""
    extra = set()
    while True:
        zs = zone_skills(db, creatures, snap, extra)
        ids = spell_ids_of([{'spell': s['spell']} for _, skills, _ in zs.values() for s in skills if 'spell' in s], snap)
        more = (summons_of(ids, snap) | called_by({entry for entry, _, _ in zs.values()}, creatures)) - set(zs)
        if not more:
            return zs, ids
        extra |= more


def spell_icon(sid, icons={}):
    if not icons:
        icons.update(json.loads(ICONS.read_text(encoding='utf-8'))['icons'])
    if str(sid) not in icons:
        raise SystemExit(f'spell {sid} has no icon in {ICONS.relative_to(ROOT)}: run python3 scripts/build_creature_spells.py --icons')
    return icons[str(sid)]


def wowhead_icon(sid):
    """Icon name in the Wowhead Classic tooltip, None for its placeholder (curl: the proxy refuses Python's downloader)."""
    out = subprocess.run(['curl', '-s', '--max-time', '20', f'https://nether.wowhead.com/classic/tooltip/spell/{sid}?locale=0'], capture_output=True, text=True, check=True).stdout
    icon = json.loads(out)['icon']
    return None if icon == 'classic_temp' else icon


def fetch_icons():
    """Icon names of the snapshotted spells that the icon file lacks."""
    data = json.loads(ICONS.read_text(encoding='utf-8'))
    for sid in json.loads(SNAPSHOT.read_text(encoding='utf-8'))['spells']:
        if sid not in data['icons']:
            data['icons'][sid] = icon = wowhead_icon(sid)
            print(f'spell {sid}: {icon} (vendor it: python3 scripts/icon_assets.py --fetch {icon})')
    data['icons'] = dict(sorted(data['icons'].items(), key=lambda kv: int(kv[0])))
    ICONS.write_text(json.dumps(data, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')


def spell_record(sid, snap):
    """The spell as the engine reads it (generated «spells»)."""
    d = snap[str(sid)]
    return {'name': d['name'], 'nameRu': d['nameRu'], 'icon': spell_icon(sid), 'cast': d['castMs'] / 1000, 'school': SCHOOLS.get(d['schoolMask'], 'phys'),
                    'cost': {'power': POWERS[d['powerType']], 'amount': d['mana']}, 'range': d['range'], 'levels': d['levels'], 'dispel': DISPEL.get(d['dispel']),
                    'melee': d['defense'] == DEFENSE_MELEE, 'nextSwing': bool(d['attributes0'] & NEXT_SWING), 'lands': spell_target(sid, d),
                    **({'radius': area_radius(d)} if spell_target(sid, d) == 'area' else {}),
                    **{k: True for k, m in (('bleed', MECHANIC_BLEED), ('snare', MECHANIC_SNARE)) if has_mechanic(d, m)},
                    'behind': d['behind'] or None, 'scales': bool(d['attributes0'] & SCALES_WITH_LEVEL) or None,
                    'effects': typed_effects(sid, d, snap)}


def key_of(entry, creatures):
    return next(k for k, c in creatures.items() if c['entry'] == entry)


def build(db, snap, db_melee):
    creatures = json.loads(CREATURES.read_text(encoding='utf-8'))['creatures']
    zs, ids = all_skills(db, creatures, snap)
    enemies = {key: dict({'entry': entry, 'skills': skills, 'flee': flee}, **({'bane': dict(BANES[entry], name=snap[str(BANES[entry]['spell'])]['nameRu'])} if entry in BANES else {}), **({'falls': key_of(FALLS[entry], creatures)} if entry in FALLS else {}), **({'waves': {'enemy': key_of(WAVES[entry]['creature'], creatures), 'count': WAVES[entry]['count'], 'by': WAVES[entry]['by']}} if entry in WAVES else {}), **({'fuse': {k: v for k, v in FUSES[entry].items() if k != 'spell'}} if entry in FUSES else {}), **({'offhand': True} if db[str(entry)].get('offhand') else {}), **({'weapon': True} if db[str(entry)].get('weapon') else {})) for key, (entry, skills, flee) in zs.items()}
    missing = [s for s in ids if str(s) not in snap]
    if missing:
        raise SystemExit(f'{SNAPSHOT.relative_to(ROOT)} lacks spells {missing}: refresh it with --spell-csv')
    spells = {str(sid): spell_record(sid, snap) for sid in ids}
    return {
        'about': 'Classic 1.12 skills of the enemies of ' + ', '.join(ZONES) + ' and the dungeons as VMaNGOS runs them (scripts/build_creature_spells.py; review '
                 'docs/enemy-skills-2026-12-19.md). skills: via list = creature_spells (seconds; checked every 1.2 s), via event = EventAI (checked every '
                 '0.5 s; phaseMask = phases it is off in, phase = the phase it sets, one of them at random with phaseMode pick), via script = a server script of a boss (SCRIPTED of the generator); flee = EventAI flee at hp %; offhand = fights with a weapon in each hand; weapon = a weapon in the main hand (Disarm). Effect amounts: points for '
                 'creatureSpellPoints (src/core/classic-stats.js).',
        'source': {'world': VMANGOS_DUMP, 'core': VMANGOS_CORE, 'snapshot': str(DB_SNAPSHOT.relative_to(ROOT)),
                   'spells': str(SNAPSHOT.relative_to(ROOT)) + ' (Classic Era client ' + SPELL_BUILD + ', ' + SPELL_TABLES + ')'},
        'zones': ZONES, 'enemies': enemies, 'spells': spells, 'warriorMeleeDamage': db_melee,
    }


def creature_spell_ids(c):
    """Every spell a snapshotted creature casts: its creature_spells list and the cast commands of its EventAI (whatever zone it is in)."""
    if c['entry'] in FUSES:
        return [FUSES[c['entry']]['spell']]
    if c['entry'] in SCRIPTED or c.get('scriptName'):
        own = SCRIPTED.get(c['entry'], {'skills': []})
        return [s['spell'] for s in own['skills'] if 'spell' in s] + ([r['spellId'] for r in c['list']] if own.get('list') else [])
    ids = [r['spellId'] for r in c['list']]
    ids += [cmd['datalong'] for ev in c['events'] for act in ev['actions'] for cmd in act if cmd['command'] == CMD_CAST]
    return ids


def summoned_entries(snap):
    """Creatures the snapshotted spells summon (SUMMON_GUARDIAN, SUMMON_PET)."""
    return {e['misc'] for d in snap.values() for e in d['effects'] if EFFECT_TYPES.get(e['effect']) == 'summon' or e['effect'] in EFFECT_TOTEM} | {f['creature'] for sid, f in FACES.items() if str(sid) in snap}


def refresh_snapshot(folder, socket, db):
    """Snapshot every spell of every creature in the VMaNGOS snapshot (all zones and dungeons, not only ZONES: owner 2026-12-21, the
    next zones need no database while their creatures are in it), with the spells they trigger and the spells of the creatures they
    summon. Returns the summoned creatures that are not in the VMaNGOS snapshot yet."""
    tables = read_tables(folder)
    snap = {}  # every spell is read again
    db = {e: dict(c, entry=int(e)) for e, c in db.items()}
    probe = [sid for c in db.values() for sid in creature_spell_ids(c)]
    while True:
        for sid in probe:
            if str(sid) not in snap:
                snap[str(sid)] = snapshot_spell(tables, socket, sid)
        more = [x for x in spell_ids_of([{'spell': x} for x in probe], snap) if str(x) not in snap]
        more += [c['totemSpell'] for e in summoned_entries(snap) if (c := db.get(str(e))) and c.get('totemSpell') and str(c['totemSpell']) not in snap and c['totemSpell'] not in more]
        more += [x for e in summoned_entries(snap) if str(e) in db for x in creature_spell_ids(db[str(e)]) if str(x) not in snap and x not in more]
        if not more:
            break
        probe = probe + more
    SNAPSHOT.write_text(json.dumps({'source': 'VMaNGOS spell_template (' + VMANGOS_CORE['repo'] + ' ' + VMANGOS_CORE['commit'] + ', world dump and migrations as in '
                                    + str(DB_SNAPSHOT.relative_to(ROOT)) + '), the row of the highest build up to ' + str(SPELL_BUILD_MAX) + '; cast time, duration and '
                                    'range by their index and Russian names from the Classic Era client ' + SPELL_BUILD + ' tables (' + SPELL_TABLES + ': SpellCastTimes, '
                                    'SpellDuration, SpellRange, SpellRadius, SpellName ruRU)',
                                    'retrieved': time.strftime('%Y-%m-%d'), 'spells': dict(sorted(snap.items(), key=lambda kv: int(kv[0])))},
                                   ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    return sorted(e for e in summoned_entries(snap) if str(e) not in db)


def main():
    parser = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    parser.add_argument('--check', action='store_true', help='fail if the committed file differs from a fresh build')
    parser.add_argument('--spell-csv', help='directory with the client tables from wago.tools to refresh ' + str(SNAPSHOT.relative_to(ROOT)))
    parser.add_argument('--db', help='socket of a MariaDB with the VMaNGOS world database (database vm) to refresh ' + str(DB_SNAPSHOT.relative_to(ROOT)))
    parser.add_argument('--icons', action='store_true', help='fetch the Wowhead Classic icon names the icon file lacks into ' + str(ICONS.relative_to(ROOT)))
    args = parser.parse_args()
    if args.icons:
        fetch_icons()
    if args.spell_csv and not args.db:
        raise SystemExit('--spell-csv needs --db: the spell numbers come from the VMaNGOS spell_template')
    extra = set()
    while True:
        if args.db:
            export_db(args.db, extra)
        dbs = json.loads(DB_SNAPSHOT.read_text(encoding='utf-8'))
        db = dbs['creatures']
        if not args.spell_csv:
            break
        new = set(refresh_snapshot(args.spell_csv, args.db, db)) - extra
        if not new:
            break
        extra |= new  # a summoned creature is snapshotted too, then its spells
    snap = json.loads(SNAPSHOT.read_text(encoding='utf-8'))['spells']
    text = json.dumps(build(db, snap, dbs['warriorMeleeDamage']), ensure_ascii=False, separators=(',', ':'))
    if args.check:
        if not OUT.exists() or OUT.read_text(encoding='utf-8') != text:
            raise SystemExit(f'{OUT.relative_to(ROOT)} differs from a fresh build: run python3 scripts/build_creature_spells.py')
    else:
        OUT.write_text(text, encoding='utf-8')
    print(f'{OUT.relative_to(ROOT)}: {len(text.encode())} bytes')


if __name__ == '__main__':
    sys.exit(main())
