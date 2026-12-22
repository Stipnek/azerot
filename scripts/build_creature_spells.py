"""Classic 1.12 skills of the game's enemies (PLAN «Сейчас» п. 1, Slice 1 step 5; review docs/enemy-skills-2026-12-19.md).

Writes src/generated/classic-creature-spells.json (one line, inlined by scripts/core_sources.py): for every enemy of the fights of the
zones in ZONES, the skills its Classic creature uses and how, as VMaNGOS runs them (the reference, owner 2026-12-20):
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
  for t in SpellCastTimes SpellDuration SpellRange; do curl -o DIR/$t.csv "https://wago.tools/db2/$t/csv?build=1.15.9.71313"; done
  curl -o DIR/SpellName_ruRU.csv "https://wago.tools/db2/SpellName/csv?build=1.15.9.71313&locale=ruRU"
"""
from pathlib import Path
import argparse
import csv
import json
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
OUT = ROOT / 'src' / 'generated' / 'classic-creature-spells.json'
# Zones whose enemies use their Classic skills (one PR per zone, owner 2026-12-19); the enemies of other zones keep the old skills.
ZONES = ['elwynn', 'westfall', 'redridge', 'duskwood', 'wetlands_route', 'hillsbrad']
NOT_CREATURES = {'trainingDummy'}  # the training enemy of the tutorial (scripts/data/classic-creatures.json unmapped)

# creature_spells castTarget and script target_type (ScriptCommands.h ScriptTarget).
TARGETS = {0: 'self', 1: 'victim', 2: 'second', 3: 'last', 4: 'random', 5: 'randomNotTop', 17: 'friendInjured'}
# creature_spells castFlags (ScriptCommands.h CastFlags); the cast command of a script (eCastSpellFlags) uses the same bits.
CAST_FLAGS = {0x001: 'interrupt', 0x002: 'triggered', 0x004: 'force', 0x008: 'ranged', 0x010: 'unreachable', 0x020: 'auraNotPresent',
              0x040: 'onlyMelee', 0x080: 'notMelee', 0x100: 'targetCasting'}
# EventAI events the game runs (CreatureEventAI.h EventAI_Type) and their params (ms, %, yards, spell); event flags EFLAG_*.
EVENTS = {0: 'timer', 1: 'timerOoc', 2: 'hp', 4: 'aggro', 9: 'range', 11: 'spawn', 24: 'targetAura', 28: 'targetMissingAura'}
SKIP_EVENTS = {7: 'evade (back home)', 33: 'victim rooted: movement only (no positions in the game)'}
EVENT_FLAGS = {0x01: 'repeatable', 0x02: 'randomAction', 0x04: 'notCasting', 0x08: 'checkResult'}
# Script commands (ScriptCommands.h): 15 cast, 47 flee, 44 set phase; the rest speak, emote or move and do not touch the fight.
CMD_CAST, CMD_FLEE, CMD_PHASE = 15, 47, 44
CMD_REMOVE_AURA = 14  # removes the aura of a spell from the creature (with a spell of ADAPTED: skipped, its aura is never on the creature)
SKIP_COMMANDS = {0: 'talk', 1: 'emote', 19: 'set equipment (looks only)', 20: 'movement', 39: 'start a generic script (their words: talk only, checked at export)',
                 50: 'call for help (allies in range join the fight: in the game every enemy of the fight already fights)'}
SCHOOLS = {1: 'phys', 2: 'holy', 4: 'fire', 8: 'nature', 16: 'frost', 32: 'shadow', 64: 'arcane'}
DISPEL = {0: None, 1: 'magic', 2: 'curse', 3: 'disease', 4: 'poison'}
POWERS = {0: 'mana', 1: 'rage', 3: 'energy'}  # spell_template.powerType. The rule is VMaNGOS (reference, owner 2026-12-20; RULES below):
# a creature casts energy and rage spells without that power, and mana spells without mana when it has none (warrior class); only a
# creature with mana (classlevelstats, src/core/classic-stats.js) pays mana. MaNGOS Zero checks every cost (Morgan would never gouge).
MECHANIC_KNOCKOUT = 14  # Gouge: «incapacitated», broken by damage (SpellCategories.Mechanic)
MECHANIC_BANISH = 18  # Banish: its own diminishing group (SpellEntry.cpp GetDiminishingReturnsGroupForSpell DIMINISHING_BANISH, DRTYPE_PLAYER)
ALL_SCHOOLS = 127  # school mask of every school (SPELL_SCHOOL_MASK_ALL)
# spell_template.attributes SPELL_ATTR_SCALES_WITH_CREATURE_LEVEL (SpellCaster.cpp CalculateSpellEffectValue): the amount x melee damage
# of a warrior creature of the caster's level / of the spell's level (creature_classlevelstats class 1), except weapon % damage.
SCALES_WITH_LEVEL = 0x80000
NEXT_SWING = 0x4 | 0x400  # SpellMisc Attributes_0 SPELL_ATTR_ON_NEXT_SWING_1 / _2: the spell replaces the next white swing (UnitCombat.cpp)
# SpellAuraOptions.ProcTypeMask: the aura's owner hits in melee (white or a melee skill) / is hit in melee.
PROC_HIT, PROC_STRUCK = 0x04 | 0x10, 0x08 | 0x20
# SpellEffect.ImplicitTarget: the caster; enemies in a radius around the caster (Frost Nova: TARGET_SRC_CASTER + TARGET_ALL_ENEMY_IN_AREA).
TARGET_SELF, AREA_AROUND_CASTER = 1, [22, 15]
DEFENSE_MELEE = 2  # SpellCategories.DefenseType: melee, so it can miss, be dodged or parried
# Shapeshift forms -> the passive spell the server casts on the bearer (SpellAuraMisc.cpp HandleShapeshiftBoosts), creatures too.
FORM_PASSIVE = {17: 7381, 18: 7376}  # Battle Stance, Defensive Stance
# Effects (SpellEffect.Effect) and auras (EffectAura) the game knows, with the field the amount goes into.
EFFECT_TYPES = {2: 'damage', 9: 'leech', 10: 'heal', 19: 'extraAttack', 31: 'weaponPct', 42: 'summon', 56: 'summon', 58: 'weapon', 62: 'manaBurn', 64: 'trigger',
                121: 'weapon', 17: 'weapon'}  # 17 WEAPON_DAMAGE_NOSCHOOL: weapon damage, physical, like 58 (Hamstring)
# SPELL_EFFECT_APPLY_AREA_AURA_PARTY: a creature that is no player's pet has no group, so the aura lands on itself (and its owner and pet,
# which wild creatures have not): SpellAuras.cpp AreaAura::Update, AREA_AURA_PARTY without a group.
AREA_AURA_PARTY = 35
# Effects whose amount scales by EffectMultipleValue: health leech heals the caster by damage x it (Spell::EffectHealthLeech), power burn
# deals mana burned x it (Spell::EffectPowerBurn).
MULTIPLE_VALUE = {9, 62}
AURA_TYPES = {3: 'dot', 7: 'fear', 8: 'hot', 12: 'stun', 13: 'dmgDone', 14: 'takenFlat', 22: 'armorFlat', 23: 'dot', 26: 'root', 28: 'spellReflect', 29: 'stat',
              36: 'stance', 39: 'immune', 42: 'proc', 51: 'blockPct', 52: 'critPct', 65: 'castSpeed', 67: 'disarm', 69: 'absorb', 79: 'dealtPct', 87: 'takenPct',
              99: 'apFlat', 101: 'armorPct', 138: 'atkSpeed'}
IGNORED_AURAS = {4: 'dummy (a server script; Net Guard keeps the net on the target: no movement in the game)', 31: 'run speed (no movement in the game)', 33: 'run speed (no movement in the game)', 10: 'threat the creature causes (it holds no threat list of its own in the game)',
                 108: 'modifiers of player spells', 61: 'model scale (looks only)', 56: 'transform into another model (looks only: Fiend Fury)',
                 84: 'health regeneration: only players regenerate by it (Player::RegenerateHealth; Creature::RegenerateHealth does not read it)'}
# SPELL_AURA_MOD_STAT misc: the stat (-1: all of them, Curse of Stalvan).
STATS = {-1: 'all', 0: 'str', 1: 'agi', 2: 'sta', 3: 'int', 4: 'spi'}
# SPELL_EFFECT_DUMMY (3) does what the server script of the spell does (VMaNGOS SpellEffects.cpp Spell::EffectDummy): spells it casts on the
# target (by the target's gender: the game picks male), and spells whose dummy has no script there (nothing happens).
EFFECT_INSTAKILL, EFFECT_DUMMY, EFFECT_INTERRUPT = 1, 3, 68
DUMMY_CASTS = {3360: (10651, 10653)}  # Curse of the Eye: Curse of the Eye of the male or female model
DUMMY_NONE = {3204: 'Sapper Explode: no dummy script in VMaNGOS SpellEffects.cpp'}
IGNORED_EFFECTS = {80: 'combo points (only players have them)', 328: 'added after 1.12 (Classic Era client)'}
# Errors of the VMaNGOS data, left out with the owner's decision (event of creature entry -> spell it casts by mistake).
# How a spell of the data plays in our fight, the owner's decision (creature entry, spell -> why it is left out of the creature's skills;
# a command removing that spell's aura goes with it).
ADAPTED = {(1200, 8909): "Morbent Fel's Unholy Shield (resistance 10000 to every school) is taken off by Morbent's Bane, the quest item; "
                         "in the fight the bane does it at the pull (owner 2026-12-22): the shield is never on him",
           }
BANES = {1200: {'spell': 8909, 'item': 'Погибель Морбента'}}  # the shield taken off at the pull, for the fight log (165)
DATA_ERRORS = {(334, 11792): "Gath'Ilzogg casts Opening Cage (11792: open lock, activate object, send event; nothing in a fight) on his "
                             "victim in melee; the same row in CMaNGOS reads 'Cast Shield Bash' (owner 2026-12-20: leave the event out)"}


def sql(socket, query):
    """Rows of a query on the VMaNGOS MariaDB (mariadb client, tab-separated, NULL as None)."""
    out = subprocess.run(['mariadb', '-S', socket, '-u', 'root', 'vm', '-N', '-B', '-e', query], check=True, capture_output=True, text=True).stdout
    return [[None if v == 'NULL' else v for v in line.split('\t')] for line in out.splitlines()]


def export_db(socket, extra=()):
    """Snapshot the VMaNGOS world database for every creature of src/generated/classic-creatures.json and the creatures their spells
    summon (extra): template fields the fight uses, its creature_spells list and its EventAI events with their script commands (generic
    scripts they start, followed one level)."""
    entries = sorted({c['entry'] for c in json.loads(CREATURES.read_text(encoding='utf-8'))['creatures'].values()} | set(extra))
    ids = ','.join(map(str, entries))
    creatures = {}
    for e, patch, name, cls, list_id, ai in sql(socket, f'select entry, patch, name, unit_class, spell_list_id, ai_name from creature_template '
                                                         f'where entry in ({ids}) and patch <= 10 order by entry, patch'):
        creatures[e] = {'name': name, 'unitClass': int(cls), 'spellListId': int(list_id), 'aiName': ai or '', 'list': [], 'events': []}  # the highest patch (1.12) wins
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
                if c['command'] == 39:  # generic scripts it may start: only words are allowed (the build checks the commands)
                    c['generic'] = [script('generic_scripts', g) for g in (c['datalong'], c['datalong2'], c['datalong3'], c['datalong4']) if g]
            acts.append(cmds)
        creatures[r[0]]['events'].append({'id': int(r[1]), 'type': int(r[2]), 'phaseMask': int(r[3]), 'chance': int(r[4]), 'flags': int(r[5]),
                                          'params': [int(x) for x in r[6:10]], 'actions': acts})
    melee = [float(m) for _, m in sql(socket, 'select level, melee_damage from creature_classlevelstats where class = 1 order by level')]
    DB_SNAPSHOT.write_text(json.dumps({'source': {'dump': VMANGOS_DUMP, 'core': VMANGOS_CORE, 'retrieved': time.strftime('%Y-%m-%d')}, 'warriorMeleeDamage': melee,
                                       'creatures': dict(sorted(creatures.items(), key=lambda kv: int(kv[0])))}, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print(f'{DB_SNAPSHOT.relative_to(ROOT)}: {len(creatures)} creatures')


def flags_of(value, names):
    return [name for bit, name in names.items() if int(value) & bit]


def zone_enemies():
    """Enemy keys of the fights whose quest place is in ZONES (quest-fights.json, quest-data.json), training enemy excluded."""
    fights = json.loads(QUEST_FIGHTS.read_text(encoding='utf-8'))['fights']
    data = json.loads(QUEST_DATA.read_text(encoding='utf-8'))
    places, quests = data['places'], data['quests']
    keys = set()
    for k, v in fights.items():
        q = quests.get(k, {}).get('quest', {})
        place = places.get(q.get('d') or q.get('t'), {})
        if place.get('z') in ZONES:
            keys.update(e for e in v['enc']['enemies'] if e not in NOT_CREATURES)
    return sorted(keys)


def list_skills(rows):
    out = []
    for r in rows:
        prob = r['probability']
        if r['scriptId'] or (r['targetParam1'] and r['castTarget'] != 17):
            raise SystemExit(f'spell list row {r}: a script or a target search radius (not run by the game yet)')
        extra = {'hpMissing': r['targetParam2'] or 50} if r['castTarget'] == 17 else {}  # ScriptMgr.cpp: missing more than param2 % (default 50)
        out.append(dict(extra, **{'spell': r['spellId'], 'via': 'list', 'chance': prob if 0 < prob <= 100 else 100,  # 0 or >100 means 100 (ObjectMgr.cpp)
                    'target': TARGETS[r['castTarget']], 'flags': flags_of(r['castFlags'], CAST_FLAGS),
                    'init': [r['delayInitialMin'], r['delayInitialMax']], 'repeat': [r['delayRepeatMin'], r['delayRepeatMax']]}))
    return out


def event_skills(events, entry):
    """The creature's EventAI events as the game runs them: every event keeps its type, params, chance, flags and inverse phase mask
    (CreatureEventAI: an event is off while the creature's phase bit is set in it; every creature starts in phase 0), and its fight
    commands: cast, flee, set phase. Words, emotes and moves are left out; anything else stops the build."""
    out, flee = [], None
    for ev in events:
        typ, p = ev['type'], ev['params']
        cmds = [c for act in ev['actions'] for c in act]
        for c in cmds:
            if c['command'] == 39 and any(g['command'] not in (0, 1) for s in c.get('generic', []) for g in s):
                raise SystemExit(f'creature {entry}: event {ev["id"]} starts a generic script that does more than speak')
        real = [c for c in cmds if c['command'] not in SKIP_COMMANDS and not (c['command'] in (CMD_CAST, CMD_REMOVE_AURA)
                                                                              and ((int(entry), c['datalong']) in DATA_ERRORS or (int(entry), c['datalong']) in ADAPTED))]
        if not real or typ in SKIP_EVENTS:
            continue
        if typ not in EVENTS:
            raise SystemExit(f'creature {entry}: EventAI event {ev["id"]} of type {typ} is not run by the game yet')
        if ev['flags'] & 0x02 and len(real) > 1:
            raise SystemExit(f'creature {entry}: event {ev["id"]} picks one random action (not run by the game yet)')
        base = {'event': EVENTS[typ], 'chance': ev['chance'], 'eventFlags': flags_of(ev['flags'], EVENT_FLAGS)}
        if ev['phaseMask']:
            base['phaseMask'] = ev['phaseMask']
        if typ in (0, 1):
            base.update(init=[p[0] / 1000, p[1] / 1000], repeat=[p[2] / 1000, p[3] / 1000])
        elif typ == 2:
            base.update(hp=p[0], hpMin=p[1], repeat=[p[2] / 1000, p[3] / 1000])
        elif typ == 9:
            base.update(range=[p[0], p[1]], repeat=[p[2] / 1000, p[3] / 1000])
        elif typ in (24, 28):
            base.update(aura=p[0], stacks=p[1], repeat=[p[2] / 1000, p[3] / 1000])
        for c in real:
            if c['delay']:
                raise SystemExit(f'creature {entry}: event {ev["id"]} has a delayed command (not run by the game yet)')
            if c['command'] == CMD_CAST:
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
            elif c['command'] == CMD_PHASE:
                out.append(dict(base, via='event', flags=[], phase=c['datalong'], phaseMode=['set', 'add', 'sub'][c['datalong2']]))
            else:
                raise SystemExit(f'creature {entry}: event {ev["id"]} has script command {c["command"]} (not run by the game yet)')
    return out, flee


def read_tables(folder):
    folder = Path(folder)

    def table(name):
        with open(folder / (name + '.csv'), encoding='utf-8') as f:
            return {r['ID']: r for r in csv.DictReader(f)}
    return {'ru': table('SpellName_ruRU'), 'cast': table('SpellCastTimes'), 'duration': table('SpellDuration'), 'range': table('SpellRange')}


SPELL_BUILD_MAX = 5875  # 1.12.1: the spell_template row of the highest build not above it


def snapshot_spell(t, socket, sid):
    eff = [f'{c}{n}' for n in (1, 2, 3) for c in ('effect', 'effectApplyAuraName', 'effectBasePoints', 'effectBaseDice', 'effectDieSides', 'effectDicePerLevel', 'effectRealPointsPerLevel',
                                                    'effectAmplitude', 'effectTriggerSpell', 'effectMiscValue', 'effectImplicitTargetA', 'effectImplicitTargetB', 'effectMultipleValue')]
    cols = ['name', 'school', 'dispel', 'mechanic', 'dmgClass', 'attributes', 'attributesEx', 'attributesEx2', 'customFlags', 'castingTimeIndex', 'durationIndex',
            'rangeIndex', 'powerType', 'manaCost', 'baseLevel', 'spellLevel', 'maxLevel', 'procFlags', 'procChance', 'procCharges', 'stackAmount'] + eff
    rows = sql(socket, f'select {", ".join(cols)} from spell_template where entry = {sid} and build <= {SPELL_BUILD_MAX} order by build desc limit 1')
    if not rows:
        raise SystemExit(f'spell {sid} is not in the VMaNGOS spell_template')
    r = dict(zip(cols, rows[0]))
    n = {k: (v if k == 'name' else float(v) if 'PerLevel' in k or 'MultipleValue' in k else int(v)) for k, v in r.items()}
    dur = t['duration'].get(str(n['durationIndex']), {})
    rng = t['range'].get(str(n['rangeIndex']), {})
    effects = []
    for k in (1, 2, 3):
        if not n[f'effect{k}']:
            continue
        if n[f'effectBaseDice{k}'] != 1 and n[f'effectDieSides{k}'] > 0 or n[f'effectDicePerLevel{k}']:
            raise SystemExit(f'spell {sid}: base dice {n[f"effectBaseDice{k}"]} or dice per level (the amount formula expects 1 and none)')
        effects.append({'effect': n[f'effect{k}'], 'aura': n[f'effectApplyAuraName{k}'], 'bp': n[f'effectBasePoints{k}'], 'die': n[f'effectDieSides{k}'],
                        'perLevel': n[f'effectRealPointsPerLevel{k}'], 'period': n[f'effectAmplitude{k}'], 'trigger': n[f'effectTriggerSpell{k}'],
                        'misc': n[f'effectMiscValue{k}'], 'targets': [n[f'effectImplicitTargetA{k}'], n[f'effectImplicitTargetB{k}']],
                        **({'mult': n[f'effectMultipleValue{k}']} if n[f'effect{k}'] in MULTIPLE_VALUE else {})})
    return {
        'name': n['name'], 'nameRu': t['ru'].get(str(sid), {}).get('Name_lang', ''),
        'castMs': int(t['cast'].get(str(n['castingTimeIndex']), {}).get('Base') or 0), 'durationMs': int(dur.get('Duration') or 0),
        'range': [float(rng.get('RangeMin_0') or 0), float(rng.get('RangeMax_0') or 0)], 'schoolMask': 1 << n['school'], 'attributes0': n['attributes'],
        'behind': (n['attributesEx2'] == 0x100000 and n['attributesEx'] & 0x200 == 0x200) or bool(n['customFlags'] & 0x40),  # SpellEntry.h IsFromBehindOnlySpell
        'dispel': n['dispel'], 'mechanic': n['mechanic'], 'defense': n['dmgClass'], 'mana': n['manaCost'], 'powerType': n['powerType'],
        'levels': [n['baseLevel'], n['spellLevel'], n['maxLevel']], 'procChance': n['procChance'], 'procCharges': n['procCharges'], 'procMask': n['procFlags'],
        'stack': n['stackAmount'], 'effects': effects,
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
    return seen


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
        if e['effect'] == EFFECT_INSTAKILL:
            if e['targets'][0] != TARGET_SELF:
                raise SystemExit(f'spell {sid}: instant kill of another unit')
            out.append({'type': 'suicide'})  # Sapper Explode: the caster dies
            continue
        if e['effect'] == EFFECT_INTERRUPT:  # SPELL_EFFECT_INTERRUPT_CAST: the target's spell is interrupted, its school locked for the duration
            out.append({'type': 'interrupt', 'secs': secs})
            continue
        if e['effect'] in (6, AREA_AURA_PARTY):  # SPELL_EFFECT_APPLY_AURA; the party aura of a wild creature lands on itself (AREA_AURA_PARTY)
            if e['effect'] == AREA_AURA_PARTY and e['targets'][0] != TARGET_SELF:
                raise SystemExit(f'spell {sid}: party aura not cast on the caster')
            if e['aura'] in IGNORED_AURAS:
                continue
            kind = AURA_TYPES.get(e['aura'])
            if not kind:
                raise SystemExit(f'spell {sid} ({d["name"]}): aura {e["aura"]} is not handled by the game yet')
            x = {'type': kind, 'secs': secs}
            if e['aura'] == 23:  # periodic trigger: the triggered spell's damage every period (Volatile Infection)
                tr = snap[str(e['trigger'])]
                hits = [y for y in tr['effects'] if y['effect'] == 2]
                if len(hits) != 1 or len(tr['effects']) != 1:
                    raise SystemExit(f'spell {sid}: periodic trigger of {e["trigger"]} that does more than damage')
                h = hits[0]
                x.update(bp=h['bp'], die=h['die'], perLevel=h['perLevel'], levels=tr['levels'], period=e['period'] / 1000)
            elif kind in ('dot', 'hot'):
                x.update(pts, period=e['period'] / 1000)
            elif kind == 'stun':
                x['breakOnDamage'] = d['mechanic'] == MECHANIC_KNOCKOUT
                if d['mechanic'] == MECHANIC_BANISH:
                    x['group'] = 'banish'
            elif kind == 'immune':  # SPELL_AURA_SCHOOL_IMMUNITY: with a stun of the same spell, Banish (out of the fight, no damage)
                if e['misc'] != ALL_SCHOOLS or not any(y['effect'] == 6 and y['aura'] == 12 for y in d['effects']):
                    x.update(type='schoolImmune', schools=[SCHOOLS.get(b, 'phys') for b in SCHOOLS if e['misc'] & b])  # Quick Flame Ward: fire
                    if e['misc'] & 1:
                        raise SystemExit(f'spell {sid}: immunity to physical damage')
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
            elif kind == 'stat':
                if e['misc'] not in STATS:
                    raise SystemExit(f'spell {sid}: stat {e["misc"]}')
                x.update(pts, stat=STATS[e['misc']])
            elif kind in ('takenFlat', 'apFlat'):
                if kind == 'takenFlat' and e['misc'] != 1:
                    raise SystemExit(f'spell {sid}: damage taken of school mask {e["misc"]} (only physical is handled)')
                x.update(pts)
                if d['stack'] > 1:
                    x['stacks'] = d['stack']
            elif kind == 'absorb':  # SPELL_AURA_SCHOOL_ABSORB: absorbs damage of the school mask up to the amount (Moss Hide: physical)
                if e['misc'] != 1:
                    raise SystemExit(f'spell {sid}: absorb of school mask {e["misc"]} (only physical is handled)')
                x.update(pts)
            elif kind == 'spellReflect':  # SPELL_AURA_REFLECT_SPELLS: chance (amount %) to reflect a spell cast at the bearer (Ward of the Eye)
                x.update(pts)
            elif kind in ('dmgDone', 'atkSpeed', 'dealtPct', 'takenPct', 'blockPct', 'critPct', 'castSpeed'):
                x.update(pts)
                if kind == 'dmgDone':
                    x['charges'] = d['procCharges']
            elif kind == 'proc':
                tr = snap.get(str(e['trigger']))
                if tr and tr['name'] == d['name'] and e['targets'][0] != TARGET_SELF:
                    continue  # it jumps to a friend of its bearer (Wandering Plague): only on the infected, like Volatile Infection (owner 2026-12-22)
                on = 'hit' if d['procMask'] & PROC_HIT else 'struck' if d['procMask'] & PROC_STRUCK else None
                if not on:
                    raise SystemExit(f'spell {sid}: proc on {d["procMask"]} (only melee hits done or taken are handled)')
                x.update(chance=d['procChance'], spell=e['trigger'], on=on)
            elif kind == 'stance':
                if e['misc'] not in FORM_PASSIVE:
                    raise SystemExit(f'spell {sid}: shapeshift form {e["misc"]} is not handled')
                x['passive'] = FORM_PASSIVE[e['misc']]
            out.append(x)
            continue
        kind = EFFECT_TYPES.get(e['effect'])
        if not kind:
            raise SystemExit(f'spell {sid} ({d["name"]}): effect {e["effect"]} is not handled by the game yet')
        if kind == 'trigger':
            out.append({'type': kind, 'spell': e['trigger']})
        elif kind == 'summon':  # the creature joins its summoner's fight (owner 2026-12-20: Morganth's Succubus and Minion)
            out.append({'type': kind, 'enemy': summoned_enemy(sid, e['misc']), 'pet': e['effect'] == 56, 'count': e['bp'] + e['die']})  # amount = creatures
        else:
            out.append(dict(pts, type=kind, **({'mult': e['mult']} if e['effect'] in MULTIPLE_VALUE else {})))
    return out


def summoned_enemy(sid, entry):
    """The game's enemy that is the summoned creature (scripts/data/classic-creatures.json)."""
    keys = [k for k, c in json.loads(CREATURES.read_text(encoding='utf-8'))['creatures'].items() if c['entry'] == entry]
    if len(keys) != 1:
        raise SystemExit(f'spell {sid}: summoned creature {entry} is {len(keys)} enemies of the game (map it in scripts/data/classic-creatures.json)')
    return keys[0]


def spell_target(sid, d):
    """Who the spell lands on (SpellEffect.ImplicitTarget): self, enemies around the caster (area), or the target it was cast at."""
    effs = [e for e in d['effects'] if e['effect'] not in IGNORED_EFFECTS and not (e['effect'] == EFFECT_DUMMY and sid in DUMMY_NONE)]
    t0 = {e['targets'][0] for e in effs}
    if t0 <= {TARGET_SELF}:
        return 'self'
    effs = [e for e in effs if e['effect'] != EFFECT_INSTAKILL]  # the caster's own death goes with the area blast (Sapper Explode)
    if all(e['targets'] == AREA_AROUND_CASTER for e in effs):
        return 'area'
    return 'target'


def zone_skills(db, creatures, extra=()):
    """key -> (entry, skills, flee) for every enemy of ZONES and the creatures they summon (extra)."""
    out = {}
    for key in sorted(set(zone_enemies()) | set(extra)):
        if key not in creatures:
            raise SystemExit(f'{key}: no Classic creature in scripts/data/classic-creatures.json')
        entry = creatures[key]['entry']
        c = db.get(str(entry))
        if not c:
            raise SystemExit(f'{key}: creature {entry} is not in {DB_SNAPSHOT.relative_to(ROOT)}: refresh it with --db')
        skills = list_skills(c['list'])
        ev, flee = event_skills(c['events'], entry) if c['aiName'] == 'EventAI' else ([], None)
        out[key] = (entry, skills + ev, flee)
    return out


def summons_of(ids, snap):
    """Enemies of the game the spells summon (a summoned creature fights as a Classic enemy too)."""
    return {summoned_enemy(sid, e['misc']) for sid in ids if str(sid) in snap for e in snap[str(sid)]['effects'] if EFFECT_TYPES.get(e['effect']) == 'summon'}


def all_skills(db, creatures, snap):
    """zone_skills with the summoned creatures added until none is new; the spell ids they use."""
    extra = set()
    while True:
        zs = zone_skills(db, creatures, extra)
        ids = spell_ids_of([{'spell': s['spell']} for _, skills, _ in zs.values() for s in skills if 'spell' in s], snap)
        more = summons_of(ids, snap) - set(zs)
        if not more:
            return zs, ids
        extra |= more


def spell_icon(sid, icons={}):
    if not icons:
        icons.update(json.loads(ICONS.read_text(encoding='utf-8'))['icons'])
    if str(sid) not in icons:
        raise SystemExit(f'spell {sid} has no icon in {ICONS.relative_to(ROOT)}: run python3 scripts/build_creature_spells.py --icons')
    return icons[str(sid)]


def fetch_icons():
    """Icon names of the snapshotted spells that the icon file lacks, from the Wowhead Classic tooltip (curl: the proxy refuses Python's downloader)."""
    import subprocess
    data = json.loads(ICONS.read_text(encoding='utf-8'))
    for sid in json.loads(SNAPSHOT.read_text(encoding='utf-8'))['spells']:
        if sid not in data['icons']:
            out = subprocess.run(['curl', '-s', '--max-time', '20', f'https://nether.wowhead.com/classic/tooltip/spell/{sid}?locale=0'], capture_output=True, text=True, check=True).stdout
            icon = json.loads(out)['icon']
            data['icons'][sid] = None if icon == 'classic_temp' else icon
            print(f'spell {sid}: {icon} (vendor it: python3 scripts/icon_assets.py --fetch {icon})')
    data['icons'] = dict(sorted(data['icons'].items(), key=lambda kv: int(kv[0])))
    ICONS.write_text(json.dumps(data, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')


def build(db, snap, db_melee):
    creatures = json.loads(CREATURES.read_text(encoding='utf-8'))['creatures']
    zs, ids = all_skills(db, creatures, snap)
    enemies = {key: dict({'entry': entry, 'skills': skills, 'flee': flee}, **({'bane': dict(BANES[entry], name=snap[str(BANES[entry]['spell'])]['nameRu'])} if entry in BANES else {})) for key, (entry, skills, flee) in zs.items()}
    missing = [s for s in ids if str(s) not in snap]
    if missing:
        raise SystemExit(f'{SNAPSHOT.relative_to(ROOT)} lacks spells {missing}: refresh it with --spell-csv')
    spells = {}
    for sid in ids:
        d = snap[str(sid)]
        spells[str(sid)] = {'name': d['name'], 'nameRu': d['nameRu'], 'icon': spell_icon(sid), 'cast': d['castMs'] / 1000, 'school': SCHOOLS.get(d['schoolMask'], 'phys'),
                            'cost': {'power': POWERS[d['powerType']], 'amount': d['mana']}, 'range': d['range'], 'levels': d['levels'], 'dispel': DISPEL.get(d['dispel']),
                            'melee': d['defense'] == DEFENSE_MELEE, 'nextSwing': bool(d['attributes0'] & NEXT_SWING), 'lands': spell_target(sid, d),
                            'behind': d['behind'] or None, 'scales': bool(d['attributes0'] & SCALES_WITH_LEVEL) or None,
                            'effects': typed_effects(sid, d, snap)}
    return {
        'about': 'Classic 1.12 skills of the enemies of ' + ', '.join(ZONES) + ' as VMaNGOS runs them (scripts/build_creature_spells.py; review '
                 'docs/enemy-skills-2026-12-19.md). skills: via list = creature_spells (seconds; checked every 1.2 s), via event = EventAI (checked every '
                 '0.5 s; phaseMask = phases it is off in, phase = the phase it sets); flee = EventAI flee at hp %. Effect amounts: points for '
                 'creatureSpellPoints (src/core/classic-stats.js).',
        'source': {'world': VMANGOS_DUMP, 'core': VMANGOS_CORE, 'snapshot': str(DB_SNAPSHOT.relative_to(ROOT)),
                   'spells': str(SNAPSHOT.relative_to(ROOT)) + ' (Classic Era client ' + SPELL_BUILD + ', ' + SPELL_TABLES + ')'},
        'zones': ZONES, 'enemies': enemies, 'spells': spells, 'warriorMeleeDamage': db_melee,
    }


def creature_spell_ids(c):
    """Every spell a snapshotted creature casts: its creature_spells list and the cast commands of its EventAI (whatever zone it is in)."""
    ids = [r['spellId'] for r in c['list']]
    ids += [cmd['datalong'] for ev in c['events'] for act in ev['actions'] for cmd in act if cmd['command'] == CMD_CAST]
    return ids


def summoned_entries(snap):
    """Creatures the snapshotted spells summon (SUMMON_GUARDIAN, SUMMON_PET)."""
    return {e['misc'] for d in snap.values() for e in d['effects'] if EFFECT_TYPES.get(e['effect']) == 'summon'}


def refresh_snapshot(folder, socket, db):
    """Snapshot every spell of every creature in the VMaNGOS snapshot (all zones and dungeons, not only ZONES: owner 2026-12-21, the
    next zones need no database while their creatures are in it), with the spells they trigger and the spells of the creatures they
    summon. Returns the summoned creatures that are not in the VMaNGOS snapshot yet."""
    tables = read_tables(folder)
    snap = {}  # every spell is read again
    probe = [sid for c in db.values() for sid in creature_spell_ids(c)]
    while True:
        for sid in probe:
            if str(sid) not in snap:
                snap[str(sid)] = snapshot_spell(tables, socket, sid)
        more = [x for x in spell_ids_of([{'spell': x} for x in probe], snap) if str(x) not in snap]
        more += [x for e in summoned_entries(snap) if str(e) in db for x in creature_spell_ids(db[str(e)]) if str(x) not in snap and x not in more]
        if not more:
            break
        probe = probe + more
    SNAPSHOT.write_text(json.dumps({'source': 'VMaNGOS spell_template (' + VMANGOS_CORE['repo'] + ' ' + VMANGOS_CORE['commit'] + ', world dump and migrations as in '
                                    + str(DB_SNAPSHOT.relative_to(ROOT)) + '), the row of the highest build up to ' + str(SPELL_BUILD_MAX) + '; cast time, duration and '
                                    'range by their index and Russian names from the Classic Era client ' + SPELL_BUILD + ' tables (' + SPELL_TABLES + ': SpellCastTimes, '
                                    'SpellDuration, SpellRange, SpellName ruRU)',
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
