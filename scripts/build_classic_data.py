"""Classic 1.12 numbers for STAT-01 (docs/stat-01-design-2026-12-12.md, stage E1) from the MaNGOS Zero database.

Writes, one line of JSON each (the form scripts/core_sources.py inlines):
  src/generated/classic-stats.json      hero base stats by race, class and level 1-60 (player_levelstats) and base
                                        health and mana by class and level (player_classlevelstats);
  src/generated/classic-outfits.json    a companion's full set (owner 2026-12-12: «как в полном комплекте своего качества
                                        и своего уровня»): armor, stats and weapons of real Classic items (item_template)
                                        by class, stat profile, quality and level; the items chosen are listed in
                                        docs/evidence/classic-outfits.md;
  src/generated/classic-cooldowns.json  Classic cooldown and cast time (s) of the rage and energy abilities (Wowhead tooltips,
                                        snapshot scripts/data/classic-resource-tooltips.json);
  src/generated/classic-resource-ranks.json  every trainer rank of the warrior's rage abilities (STAT-01 E4): level, rage and
                                        the rank's numbers (npc_trainer, scripts/data/classic-trainer-teach.json and the
                                        Wowhead tooltips of scripts/data/classic-resource-tooltips.json);
  src/generated/classic-creatures.json  the Classic creature of every enemy listed in scripts/data/classic-creatures.json
                                        (creature_template, ruRU name from the MaNGOS translation) and base creature
                                        health, mana, armor and attack power by unit class and level
                                        (creature_template_classlevelstats);
  src/generated/classic-pets.json       warlock demons and the hunter pet (pet_levelstats, creature_template) and the ranks of
                                        their spells (snapshots scripts/data/classic-class-trainers.json, classic-class-spell-misc.json,
                                        classic-pet-spell-tooltips.json).
The formulas that use these numbers live in src/core/classic-stats.js; scripts/test_classic_stats.cjs checks both.

The raw SQL is read from one pinned commit of github.com/mangoszero/database and checked against its SHA256, so a
rerun gives the same bytes. Files are downloaded into --raw DIR (default: a temporary directory) unless already there.

  python3 scripts/build_classic_data.py [--raw DIR] [--db SOCKET] [--bodies] [--check] [--refresh-tooltips] [--teach-csv SpellEffect.csv]

--check regenerates in memory and fails if the committed files differ.
"""
from pathlib import Path
import argparse
import functools
import hashlib
import http.client
import json
import re
import shutil
import sys
import tarfile
import tempfile
import time
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
COMMIT = '325948a78015794e6cc626212bc19fee70c805b2'
REPO = 'https://github.com/mangoszero/database'
RAW = 'https://raw.githubusercontent.com/mangoszero/database/' + COMMIT + '/'
ARCHIVE = 'https://codeload.github.com/mangoszero/database/tar.gz/' + COMMIT  # the same files, 36 MB
FILES = {
    'player_levelstats': ('World/Setup/FullDB/player_levelstats.sql', '98df0b74303c30f93c302304267d6d58a403aea1ff0fb7a37dd56da47a1266e2'),
    'player_classlevelstats': ('World/Setup/FullDB/player_classlevelstats.sql', 'b54dcc1e2a9e2c01f6984bb888878aae50646fb79da9c98cec39d11005f79e8d'),
    'creature_template': ('World/Setup/FullDB/creature_template.sql', '447f007c603f4e80fb6732ced568170414b25f6aa62e5eb13a16d9f05281a2cc'),
    'creature_template_classlevelstats': ('World/Setup/FullDB/creature_template_classlevelstats.sql', 'fc4db932f4aa0b1ad5ca52e456ddb66892ad3f0404b527547351e40c684cb24a'),
    'quest_template': ('World/Setup/FullDB/quest_template.sql', '3a738ffd4844b1009d670976ff033a0d2f6acfda6c4fe8a8b08dbdd73bea79f7'),
    'creature_names_ru': ('Translations/Translations/Russian/Russian_Creature.sql', 'e45bd5f739c074bc194133f5e4c08b04f80e363bfd7a14e8166347604323fb97'),
    'item_template': ('World/Setup/FullDB/item_template.sql', 'cbba79ec53c0bc451d75270d3ea3bc1264a6ae49ae60e7005cd6300a374a766b'),
    'spell_chain': ('World/Setup/FullDB/spell_chain.sql', 'f33c9bd7f6d0d9072ffd1d000a0ec583e0d75354b57028d513818deff598b812'),
    'npc_trainer': ('World/Setup/FullDB/npc_trainer.sql', '49bc3dcaa09e0b38de376cc117a816bcca79a90111412b9fa820c29a91f3f2cf'),
    'pet_levelstats': ('World/Setup/FullDB/pet_levelstats.sql', '7a2b9f9ce546319a1bc195ade70017aadc2ce2e36ed917f64a294b0a43639ff0'),
}
MAPPING = ROOT / 'scripts' / 'data' / 'classic-creatures.json'
OUT_STATS = ROOT / 'src' / 'generated' / 'classic-stats.json'
BODIES = ROOT / 'scripts' / 'data' / 'vmangos-creature-body.json'  # --db: numbers of the creatures marked body: vmangos
OUT_CREATURES = ROOT / 'src' / 'generated' / 'classic-creatures.json'
OUT_OUTFITS = ROOT / 'src' / 'generated' / 'classic-outfits.json'
OUT_OUTFITS_EVIDENCE = ROOT / 'docs' / 'evidence' / 'classic-outfits.md'
OUT_SPELLS = ROOT / 'src' / 'generated' / 'classic-spells.json'
OUT_COOLDOWNS = ROOT / 'src' / 'generated' / 'classic-cooldowns.json'
OUT_RESOURCE_RANKS = ROOT / 'src' / 'generated' / 'classic-resource-ranks.json'
TRAINER_TEACH = ROOT / 'scripts' / 'data' / 'classic-trainer-teach.json'
TEACH_BUILD = '1.15.9.71313'
TEACH_URL = 'https://wago.tools/db2/SpellEffect/csv?build=' + TEACH_BUILD
SPELL_TOOLTIPS = ROOT / 'scripts' / 'data' / 'classic-spell-tooltips.json'
HOLY_TOOLTIPS = ROOT / 'scripts' / 'data' / 'classic-holy-tooltips.json'  # paladin auras, Inner Fire, Desperate Prayer
OUT_OF_COMBAT = ROOT / 'scripts' / 'data' / 'classic-out-of-combat-spells.json'
ITEM_EFFECT_TOOLTIPS = ROOT / 'scripts' / 'data' / 'classic-item-effect-tooltips.json'
RESOURCE_TOOLTIPS = ROOT / 'scripts' / 'data' / 'classic-resource-tooltips.json'
WARRIOR_SPELL_MISC = ROOT / 'scripts' / 'data' / 'classic-warrior-spell-misc.json'  # durations and effects (client tables, snapshot)
TOOLTIP_URL = 'https://nether.wowhead.com/classic/tooltip/spell/%d?locale=0'
GEAR_SOURCE = ROOT / 'src' / 'scripts' / 'script-06' / '020-quest-gear-inventory.js'

# MaNGOS ids (SharedDefines.h) -> the game's keys (script-05 RACES and CLASSES; the four Horde races have no game key yet).
RACES = {1: 'human', 2: 'orc', 3: 'dwarf', 4: 'nelf', 5: 'undead', 6: 'tauren', 7: 'gnome', 8: 'troll'}
CLASSES = {1: 'warrior', 2: 'paladin', 3: 'hunter', 4: 'rogue', 5: 'priest', 7: 'shaman', 8: 'mage', 9: 'warlock', 11: 'druid'}
# creature_template.CreatureType -> the game's creature types (script-05/205-creature-schools.js CREATURE_TYPES; critter -> none).
CREATURE_TYPES = {0: 'none', 1: 'beast', 2: 'dragonkin', 3: 'demon', 4: 'elemental', 5: 'giant', 6: 'undead', 7: 'humanoid',
                  8: 'none', 9: 'mechanical', 10: 'none'}
SCHOOLS = {0: 'phys', 1: 'holy', 2: 'fire', 3: 'nature', 4: 'frost', 5: 'shadow', 6: 'arcane'}
RESISTANCES = (('ResistanceHoly', 'holy'), ('ResistanceFire', 'fire'), ('ResistanceNature', 'nature'),
               ('ResistanceFrost', 'frost'), ('ResistanceShadow', 'shadow'), ('ResistanceArcane', 'arcane'))
# creature_template.MechanicImmuneMask: bit mechanic - 1 (SharedDefines.h Mechanics) -> the name in mechanicImmune, for the mechanics the battle has.
MECHANICS = {1: 'charm', 3: 'disarm', 5: 'fear', 7: 'root', 10: 'sleep', 11: 'snare', 12: 'stun', 14: 'knockout', 15: 'bleed', 17: 'polymorph', 18: 'banish', 24: 'horror'}
RANKS = {0: 'normal', 1: 'elite', 2: 'rareelite', 3: 'worldboss', 4: 'rare'}
BASES = ('quest', 'named', 'name', 'name-en')


def get(url, target, pauses):
    """url -> target file. Tries again after each pause; the last error goes up, a missing file (4xx except 429) at once."""
    for pause in pauses + (None,):
        try:
            with urllib.request.urlopen(url, timeout=120) as response, open(target, 'wb') as out:
                shutil.copyfileobj(response, out)
            if response.length:
                raise OSError(f'{response.length} bytes are missing')
            return
        except (OSError, http.client.HTTPException) as error:
            code = getattr(error, 'code', None)
            if pause is None or (code is not None and 400 <= code < 500 and code != 429):
                raise
            time.sleep(pause)


def download(raw_dir, files):
    """The files of the pinned commit missing in raw_dir. raw.githubusercontent.com answers 503 at times for longer than a retry can
    wait (2026-12-25, twice in one day), so what it does not give is taken from the archive of the same commit on another GitHub host."""
    raw_dir = Path(raw_dir)
    missing = {path: raw_dir / Path(path).name for path, _ in files.values() if not (raw_dir / Path(path).name).exists()}
    part = raw_dir / 'download.part'
    try:
        for path, local in list(missing.items()):
            get(RAW + path, part, (3, 10))
            part.replace(local)
            del missing[path]
        return
    except (OSError, http.client.HTTPException) as error:
        print(f'cannot download {RAW + path}: {error}; taking the archive {ARCHIVE}', file=sys.stderr)
    try:
        get(ARCHIVE, part, (10, 30))
        with tarfile.open(part) as archive:
            for path, local in missing.items():
                local.write_bytes(archive.extractfile(f'database-{COMMIT}/{path}').read())
    except (OSError, http.client.HTTPException, tarfile.TarError, KeyError) as error:
        raise SystemExit(f'cannot download {ARCHIVE}: {error}') from error
    finally:
        part.unlink(missing_ok=True)


def fetch(raw_dir):
    download(raw_dir, FILES)
    texts = {}
    for key, (path, sha) in FILES.items():
        local = Path(raw_dir) / Path(path).name
        data = local.read_bytes()
        if hashlib.sha256(data).hexdigest() != sha:
            raise SystemExit(f'{local}: SHA256 differs from the pinned MaNGOS Zero file {path} at {COMMIT[:7]}')
        texts[key] = data.decode('utf-8')
    return texts


def sql_rows(text, table):
    """Rows of every INSERT INTO `table` (cols) VALUES (...),(...); statement, as dicts of strings."""
    rows = []
    for match in re.finditer(r'INSERT INTO `%s` \(([^)]*)\) VALUES\s*(.*?);\s*$' % table, text, re.S | re.M):
        cols = [c.strip(' `') for c in match.group(1).split(',')]
        body, i, n = match.group(2), 0, len(match.group(2))
        while i < n:
            if body[i] != '(':
                i += 1
                continue
            i += 1
            values, cur, quoted = [], [], False
            while True:
                ch = body[i]
                if quoted:
                    if ch == '\\':
                        cur.append(body[i + 1])
                        i += 2
                        continue
                    if ch == "'":
                        if body[i + 1] == "'":
                            cur.append("'")
                            i += 2
                            continue
                        quoted = False
                    else:
                        cur.append(ch)
                    i += 1
                    continue
                if ch == "'":
                    quoted = True
                elif ch == ',':
                    values.append(''.join(cur).strip())
                    cur = []
                elif ch == ')':
                    values.append(''.join(cur).strip())
                    i += 1
                    break
                else:
                    cur.append(ch)
                i += 1
            if len(values) != len(cols):
                raise SystemExit(f'{table}: row with {len(values)} values for {len(cols)} columns')
            rows.append(dict(zip(cols, values)))
    if not rows:
        raise SystemExit(f'{table}: no rows found')
    return rows


def ru_names(text):
    names = {}
    for match in re.finditer(r"SET `name_loc8`='((?:[^'\\]|\\.|'')*)' WHERE `entry`=(\d+);", text):
        names[int(match.group(2))] = match.group(1).replace("\\'", "'").replace("''", "'")
    return names


def number(value):
    f = float(value)
    return int(f) if f == int(f) else round(f, 6)


def build_stats(texts):
    level_stats = {}
    for r in sql_rows(texts['player_levelstats'], 'player_levelstats'):
        race, cls, level = int(r['race']), int(r['class']), int(r['level'])
        key = RACES[race] + '.' + CLASSES[cls]
        level_stats.setdefault(key, {})[level] = [int(r['str']), int(r['agi']), int(r['sta']), int(r['inte']), int(r['spi'])]
    class_level = {}
    for r in sql_rows(texts['player_classlevelstats'], 'player_classlevelstats'):
        class_level.setdefault(CLASSES[int(r['class'])], {})[int(r['level'])] = [int(r['basehp']), int(r['basemana'])]
    for name, table in list(level_stats.items()) + list(class_level.items()):
        if sorted(table) != list(range(1, 61)):
            raise SystemExit(f'{name}: levels must be exactly 1-60')
    return {
        'about': 'Classic 1.12 hero base numbers from MaNGOS Zero (scripts/build_classic_data.py; formulas: src/core/classic-stats.js).',
        'source': {'repo': REPO, 'commit': COMMIT, 'files': [FILES['player_levelstats'][0], FILES['player_classlevelstats'][0]]},
        'statOrder': ['str', 'agi', 'sta', 'int', 'spi'],
        'levelStats': {k: [v[l] for l in range(1, 61)] for k, v in sorted(level_stats.items())},
        'classLevel': {k: [v[l] for l in range(1, 61)] for k, v in sorted(class_level.items())},
    }


def refresh_bodies(socket, mapping):
    """Snapshot BODIES: the creatures marked body: vmangos at every level of theirs, as Creature::SelectLevel of vmangos/core sets them (Creature.cpp):
    health, mana, armor and attack power = creature_classlevelstats x the multipliers of creature_template, a swing = melee_damage x damage_multiplier -+ damage_variance.
    petOf: a pet an enemy summons (SPELL_EFFECT_SUMMON_PET) has its master's level instead of its own (SpellEffects.cpp EffectSummonPet, Pet.cpp InitStatsForLevel)."""
    from build_creature_spells import VMANGOS_CORE, VMANGOS_DUMP
    marked = [c for c in (*mapping['creatures'].values(), *mapping['called'].values()) if c.get('body') == 'vmangos']
    entries, master = sorted(c['entry'] for c in marked), {c['entry']: mapping['creatures'][c['petOf']]['entry'] for c in marked if 'petOf' in c}
    out = body_rows(socket, entries, master)
    BODIES.write_text(json.dumps({'source': {'dump': VMANGOS_DUMP, 'core': dict(VMANGOS_CORE, server='src/game/Objects/Creature.cpp SelectLevel')}, 'creatures': out}, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')


def body_rows(socket, entries, master=()):
    """entry -> its VMaNGOS body (refresh_bodies; also for scripts/build_rare_enemies.py); master: pet entry -> its summoner."""
    from build_creature_spells import sql
    master = dict(master)
    level_of = 'case c.entry ' + ' '.join(f'when {pet} then {owner}' for pet, owner in master.items()) + ' else c.entry end' if master else 'c.entry'
    newest = '(select max(patch) from creature_template x where x.entry = {0}.entry and x.patch <= 10)'
    out = {}
    for r in sql(socket, 'select c.entry, c.unit_class, c.base_attack_time, c.health_multiplier, c.mechanic_immune_mask, l.level, l.health, l.mana * c.mana_multiplier, l.armor * c.armor_multiplier, l.attack_power, '
                         'l.melee_damage * c.damage_multiplier, c.damage_variance from creature_template c '
                         f'join creature_template o on o.entry = {level_of} and o.patch = {newest.format("o")} join creature_classlevelstats l on l.class = c.unit_class and l.level between o.level_min and o.level_max '
                         f'where c.entry in ({",".join(map(str, entries))}) and c.patch = {newest.format("c")} order by c.entry, l.level'):
        entry, cls, time = map(int, r[:3])
        health_mult, mask, level, health, mana, armor, ap, dmg, variance = map(float, r[3:])
        immune = [name for m, name in MECHANICS.items() if int(mask) >> (m - 1) & 1]
        body = out.setdefault(str(entry), {'unitClass': cls, 'attackTime': time, 'healthMultiplier': health_mult, **({'mechanicImmune': immune} if immune else {}), 'levels': {}})
        body['levels'][str(int(level))] = {'health': int(health * health_mult + .5), 'mana': int(mana + .5), 'minDamage': round(dmg * (1 - variance), 2), 'maxDamage': round(dmg * (1 + variance), 2),
                                           'armor': int(armor + .5), 'meleeAP': int(ap)}
    if sorted(map(int, out)) != entries:
        raise SystemExit('not in the VMaNGOS creature_template: ' + str(set(entries) - set(map(int, out))))
    return out


def vmangos_body(record, key, bodies=None):
    """The creature with its VMaNGOS numbers; levels: every level of its range, VMaNGOS's too (MaNGOS Zero has the Defias Evoker at 16-18, VMaNGOS at 17-18),
    and the unit class (Morganth's Succubus: 8 in MaNGOS Zero, 2 in VMaNGOS)."""
    body = (bodies or json.loads(BODIES.read_text(encoding='utf-8'))['creatures']).get(str(record['entry']))
    if not body:
        raise SystemExit(f'{key}: creature {record["entry"]} is not in {BODIES.relative_to(ROOT)}: run --db')
    record.update(unitClass=body['unitClass'], minLevel=min(map(int, body['levels'])), maxLevel=max(map(int, body['levels'])))
    for field in ('mechanicImmune', 'levels'):  # set again below, in the same order in a full build and in --bodies
        record.pop(field, None)
    if body.get('mechanicImmune'):
        record['mechanicImmune'] = body['mechanicImmune']
    low = body['levels'][str(record['minLevel'])]
    record.update(healthMultiplier=number(body['healthMultiplier']), damageMultiplier=1, minMeleeDmg=low['minDamage'], maxMeleeDmg=low['maxDamage'], attackTime=body['attackTime'],
                  armor=low['armor'], meleeAttackPower=low['meleeAP'], levels=body['levels'])


def build_creatures(texts, mapping):
    templates = {int(r['Entry']): r for r in sql_rows(texts['creature_template'], 'creature_template')}
    quests = {int(r['entry']): {int(r['ReqCreatureOrGOId%d' % i]) for i in range(1, 5)} for r in sql_rows(texts['quest_template'], 'quest_template')}
    names = ru_names(texts['creature_names_ru'])
    names.setdefault(6231, 'Техбот'); names.setdefault(7732, 'Баг')  # Techbot, Dupe Bug: the same
    names.setdefault(7361, 'Грязнюк')  # Grubbis: absent from the MaNGOS Zero translation, locales_creature of VMaNGOS has him
    creatures, unit_classes = {}, set()
    if set(mapping['creatures']) & set(mapping['unmapped']):
        raise SystemExit('an enemy is both mapped and unmapped: ' + ', '.join(sorted(set(mapping['creatures']) & set(mapping['unmapped']))))
    for key, link in sorted({**mapping['creatures'], **mapping['called']}.items()):
        entry, basis = link['entry'], link['basis']
        t = templates.get(entry)
        if t is None:
            raise SystemExit(f'{key}: creature {entry} is not in creature_template')
        if basis not in BASES:
            raise SystemExit(f'{key}: unknown basis {basis}')
        if basis == 'quest' and entry not in quests.get(link.get('quest'), ()):
            raise SystemExit(f'{key}: creature {entry} is not an objective of Classic quest {link.get("quest")}')
        if float(t['ArmorMultiplier']) <= 0:
            # Creature::SelectLevel takes health from creature_template_classlevelstats only when ArmorMultiplier > 0.
            raise SystemExit(f'{key}: creature {entry} has no class-level health (ArmorMultiplier 0)')
        unit_classes.add(int(t['UnitClass']))
        record = {
            'entry': entry, 'name': t['Name'], 'nameRu': names.get(entry, ''), 'basis': basis,
            'minLevel': int(t['MinLevel']), 'maxLevel': int(t['MaxLevel']), 'unitClass': int(t['UnitClass']),
            'rank': RANKS[int(t['Rank'])], 'type': CREATURE_TYPES[int(t['CreatureType'])],
            'healthMultiplier': number(t['HealthMultiplier']), 'powerMultiplier': number(t['PowerMultiplier']),
            'damageMultiplier': number(t['DamageMultiplier']),
            'minMeleeDmg': number(t['MinMeleeDmg']), 'maxMeleeDmg': number(t['MaxMeleeDmg']), 'attackTime': int(t['MeleeBaseAttackTime']),
            'minRangedDmg': number(t['MinRangedDmg']), 'maxRangedDmg': number(t['MaxRangedDmg']), 'rangedAttackTime': int(t['RangedBaseAttackTime']),
            'armor': int(t['Armor']), 'meleeAttackPower': int(t['MeleeAttackPower']), 'school': SCHOOLS[int(t['DamageSchool'])],
        }
        resist = {school: int(t[col]) for col, school in RESISTANCES if int(t[col])}
        if resist:
            record['resist'] = resist
        immune = [name for m, name in MECHANICS.items() if int(t['MechanicImmuneMask']) >> (m - 1) & 1]
        if immune:
            record['mechanicImmune'] = immune
        if basis == 'quest':
            record['quest'] = link['quest']
        if link.get('body') == 'vmangos':
            vmangos_body(record, key)
            unit_classes.add(record['unitClass'])
        creatures[key] = record
    class_level = {}
    for r in sql_rows(texts['creature_template_classlevelstats'], 'creature_template_classlevelstats'):
        cls = int(r['Class'])
        if cls in unit_classes:
            class_level.setdefault(str(cls), {})[int(r['Level'])] = [int(r['BaseHealthExp0']), int(r['BaseMana']), int(r['BaseArmor']), int(r['BaseMeleeAttackPower']), round(float(r['BaseDamageExp0']), 4)]
    for cls, table in class_level.items():
        if sorted(table)[:63] != list(range(1, 64)):
            raise SystemExit(f'creature class {cls}: levels must start at 1-63')
    return {
        'about': 'Classic 1.12 creatures of the game\'s enemies from MaNGOS Zero, those with levels from VMaNGOS (scripts/build_classic_data.py from scripts/data/classic-creatures.json; formulas: src/core/classic-stats.js).',
        'source': {'repo': REPO, 'commit': COMMIT, 'files': [FILES[k][0] for k in ('creature_template', 'creature_template_classlevelstats', 'quest_template', 'creature_names_ru')]},
        'classLevelOrder': ['health', 'mana', 'armor', 'meleeAttackPower', 'damage'],
        'classLevel': {cls: [table[l] for l in range(1, 64)] for cls, table in sorted(class_level.items())},
        'creatures': creatures,
    }


# ---- Companion outfits (STAT-01 Э2а step 3, design section 16) ----
# Companion rarity (script-06/010 RAR: Обычный grey, Необычный green, Редкий blue, Эпический, Легендарный) -> item Quality.
RARITY_QUALITY = (0, 2, 3, 4, 5)
QUALITY_NAMES = {0: 'poor', 1: 'common', 2: 'uncommon', 3: 'rare', 4: 'epic', 5: 'legendary'}
CLASS_IDS = {v: k for k, v in CLASSES.items()}
# The stat profiles a class needs: the main stat of its specs (script-05/060 primaryKey; scripts/test_companion_outfit.cjs
# checks every class and spec of the game has its profile here).
PROFILES = {'warrior': ['strength'], 'paladin': ['strength', 'intellect'], 'hunter': ['agility'], 'rogue': ['agility'],
            'druid': ['agility', 'intellect'], 'mage': ['intellect'], 'priest': ['intellect'], 'warlock': ['intellect']}
STAT_TYPES = {3: 'agi', 4: 'str', 5: 'int', 6: 'spi', 7: 'sta'}   # ItemModType (ItemPrototype.h)
STAT_ORDER = ('str', 'agi', 'sta', 'int', 'spi')
PROFILE_STATS = {'strength': ('str', 'agi', 'sta'), 'agility': ('agi', 'str', 'sta'), 'intellect': ('int', 'spi', 'sta')}
# InventoryType (ItemPrototype.h) of each armor slot; two rings are worn. Trinkets and shirts give no armor or stats here (trinket effects: Э8).
ARMOR_SLOTS = (('head', (1,)), ('neck', (2,)), ('shoulder', (3,)), ('back', (16,)), ('chest', (5, 20)), ('wrist', (9,)), ('hands', (10,)),
               ('waist', (6,)), ('legs', (7,)), ('feet', (8,)), ('finger', (11,)), ('finger', (11,)))
ARMOR_SUBCLASS = {'cloth': 1, 'leather': 2, 'mail': 3, 'plate': 4}
WEAPON_SUBCLASS = {0: 'axe', 1: 'axe2h', 2: 'bow', 3: 'gun', 4: 'mace', 5: 'mace2h', 6: 'polearm', 7: 'sword', 8: 'sword2h',
                   10: 'staff', 13: 'fist', 15: 'dagger', 18: 'crossbow', 19: 'wand'}
WEAPON_KIND = {'axe2h': 'axe', 'mace2h': 'mace', 'sword2h': 'sword'}   # the game's weaponType of an item
TWO_HAND = {'axe2h', 'mace2h', 'sword2h', 'polearm', 'staff'}
RANGED = {'bow', 'gun', 'crossbow', 'wand'}
EVIDENCE_LEVELS = (10, 30, 60)
JUNK = re.compile(r'Monster - |Gamemaster|\bGM\b|Deprecated|\bTest\b|\bTEST\b|\[PH\]|\bOLD\b|\bUnused\b', re.I)


def rebuild_bodies(mapping):
    """OUT_CREATURES with the VMaNGOS numbers of BODIES and everything else as committed: the bytes of a full build without the MaNGOS Zero files.
    Only the body marks of the mapping may have changed since the last full build."""
    data = json.loads(OUT_CREATURES.read_text(encoding='utf-8'))
    links = {**mapping['creatures'], **mapping['called']}
    if set(data['creatures']) != set(links):
        raise SystemExit('enemies were added or removed: this needs a full build')
    for key, link in links.items():
        record, vm = data['creatures'][key], link.get('body') == 'vmangos'
        if (record['entry'], record['basis'], record.get('quest')) != (link['entry'], link['basis'], link.get('quest')) or ('levels' in record and not vm):
            raise SystemExit(f'{key}: more than the body mark has changed: this needs a full build')
        if vm:
            vmangos_body(record, key)
            if str(record['unitClass']) not in data['classLevel']:
                raise SystemExit(f'{key}: no base numbers of class {record["unitClass"]}: this needs a full build')
    return data


def js_object(name):
    """A constant object literal of script-06/020 (the game's own Classic wear rules), read as data: one source for both."""
    text = GEAR_SOURCE.read_text(encoding='utf-8')
    match = re.search(r'const %s=(\{.*?\});' % name, text, re.S)
    if not match:
        raise SystemExit(f'{GEAR_SOURCE.relative_to(ROOT)}: no const {name}')
    literal = re.sub(r"([{,])\s*([A-Za-z_][A-Za-z0-9_]*|'[^']*')\s*:", lambda m: m.group(1) + '"' + m.group(2).strip("'") + '":', match.group(1))
    return json.loads(literal.replace("'", '"'))


def item_level(r):
    """The level an item belongs to: its required level, or its item level when it has none."""
    return int(r['RequiredLevel']) or int(r['ItemLevel'])


def item_stats(r):
    out = dict.fromkeys(STAT_ORDER, 0)
    for i in range(1, 11):
        kind = STAT_TYPES.get(int(r['stat_type%d' % i]))
        if kind:
            out[kind] += int(r['stat_value%d' % i])
    return out


# Spell power (owner 2026-12-13): Classic items carry it as an 'Equip:' spell ("Increases damage and healing done by magical
# spells and effects by up to N", "Increases healing done by spells and effects by up to N"), read from the Wowhead Classic
# tooltip of that spell (snapshot ITEM_EFFECT_TOOLTIPS, refreshed with --refresh-tooltips). Spells for one school, one class or
# against Undead only are left out: a companion's set gives power to all its spells.
SPELL_POWER = re.compile(r'^Increases damage and healing done by magical spells and effects by up to (\d+)\.$')
HEAL_POWER = re.compile(r'^Increases healing done by spells and effects by up to (\d+)\.$')


def equip_spell_ids(texts):
    ids = set()
    for r in sql_rows(texts['item_template'], 'item_template'):
        if r['class'] in ('2', '4') and int(r['Quality']) >= 2:
            ids |= {int(r['spellid_%d' % i]) for i in range(1, 6) if r['spelltrigger_%d' % i] == '1' and r['spellid_%d' % i] != '0'}
    return ids


def item_effects(texts, refresh=False):
    """Spell id -> (spell power, healing power) of the 'Equip:' spells of items."""
    ids = equip_spell_ids(texts)
    if refresh:
        tips = fetch_tooltips(ids)
        ITEM_EFFECT_TOOLTIPS.write_text(json.dumps({'source': TOOLTIP_URL, 'fetched': time.strftime('%Y-%m-%d'), 'spells': {
            k: {'name': v['name'], 'text': re.sub(r'<!--.*?-->', '', v['text']).split('Item Effect', 1)[-1].strip()} for k, v in sorted(tips.items(), key=lambda x: int(x[0]))}},
            ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    tips = json.loads(ITEM_EFFECT_TOOLTIPS.read_text(encoding='utf-8'))['spells']
    missing = sorted(i for i in ids if str(i) not in tips)
    if missing:
        raise SystemExit(f'{ITEM_EFFECT_TOOLTIPS.relative_to(ROOT)} lacks spells {missing[:10]}: run with --refresh-tooltips')
    out = {}
    for k, v in tips.items():
        a, b = SPELL_POWER.match(v['text']), HEAL_POWER.match(v['text'])
        if a or b:
            out[k] = (int(a.group(1)), int(a.group(1))) if a else (0, int(b.group(1)))
    return out


def build_outfits(texts, effects):
    armor_rule, armor_level, weapon_rule = js_object('CLASSIC_ARMOR'), js_object('CLASSIC_ARMOR_LEVEL'), js_object('CLASSIC_WEAPON')
    shield_classes = js_object('CLASSIC_SHIELD')['classes']
    items = []
    for r in sql_rows(texts['item_template'], 'item_template'):
        if r['class'] not in ('2', '4') or r['RandomProperty'] != '0' or JUNK.search(r['name']) or int(r['ItemLevel']) < 1:
            continue  # random "of the ..." items have no fixed stats in the template
        items.append(r)
    known = {id(r): item_stats(r) for r in items}  # counted once: the picks below ask for them millions of times

    def stats_of(r):
        return known[id(r)]

    def allowed(r, cls):
        mask = int(r['AllowableClass'])
        return mask in (-1, 0) or mask & (1 << (CLASS_IDS[cls] - 1)) != 0

    def armor_types(cls, level):
        """The armor the class wears at the level, heaviest first (script-06/020 CLASSIC_ARMOR, CLASSIC_ARMOR_LEVEL)."""
        out = ['cloth']
        for kind in ('leather', 'mail', 'plate'):
            who = armor_rule[kind]
            if who is not None and cls in who and level >= armor_level.get(cls + ':' + kind, 1):
                out.insert(0, kind)
        return out

    def score(stats, profile):
        a, b, c = PROFILE_STATS[profile]
        return 2 * stats[a] + stats[b] + stats[c]

    def fits(stats, profile):
        """Made for this kind of hero: the profile's stats at least as many as the others."""
        own = sum(stats[k] for k in PROFILE_STATS[profile])
        return own >= sum(stats.values()) - own

    def best(pool, level, quality, key, prefer=None):
        """The best item of one quality for a slot at the level: items the hero can wear (required level up to its own) within 5
        levels of the closest one, those with the class's main stat first, the highest by key. None when the quality has none."""
        cands = [r for r in pool if int(r['Quality']) == quality and item_level(r) <= level]
        if not cands:
            return None
        top = max(item_level(r) for r in cands)
        near = [r for r in cands if item_level(r) >= top - 5]
        if prefer and any(prefer(r) for r in near):
            near = [r for r in near if prefer(r)]
        return max(near, key=lambda r: (key(r), -int(r['entry'])))

    def stats_only(r):
        """No 'Equip:' effect (crit, hit, attack power, spell damage are spells on the item, not stats)."""
        return all(int(r['spellid_%d' % i]) == 0 for i in range(1, 6))

    @functools.cache
    def armor_pool(cls, profile, sub, inv, plain):
        """Armor of one subclass and slot made for this kind of hero; the same for every level and quality."""
        return [r for r in items if r['class'] == '4' and int(r['subclass']) == sub and int(r['InventoryType']) in inv
                and allowed(r, cls) and fits(stats_of(r), profile) and (not plain or stats_only(r))]

    def armor_pick(cls, profile, slot, inv, level, quality, plain=False):
        key = lambda r: (score(stats_of(r), profile), int(r['armor']))
        prefer = lambda r: stats_of(r)[PROFILE_STATS[profile][0]] > 0
        for kind in (['cloth'] if slot == 'back' else ['misc'] if slot in ('neck', 'finger') else armor_types(cls, level)):
            sub = 0 if kind == 'misc' else ARMOR_SUBCLASS[kind]
            pick = best(armor_pool(cls, profile, sub, tuple(inv), plain), level, quality, key, prefer)
            if pick is not None:
                return pick  # the heaviest armor that has an item
        return None

    def weapon_pool(cls, hand):
        test = {'twoHand': lambda w: w in TWO_HAND, 'oneHand': lambda w: w not in TWO_HAND and w not in RANGED, 'ranged': lambda w: w in RANGED,
                'dagger': lambda w: w == 'dagger'}[hand]
        kinds = {w for w in weapon_rule[cls] if w in WEAPON_SUBCLASS.values() and test(w)}
        profile = PROFILES[cls][0]
        return [r for r in items if r['class'] == '2' and WEAPON_SUBCLASS.get(int(r['subclass'])) in kinds and allowed(r, cls)
                and int(r['delay']) > 0 and float(r['dmg_max1']) > 0 and (hand not in ('oneHand', 'dagger') or int(r['InventoryType']) in (13, 21))
                and fits(stats_of(r), profile)] if kinds else None

    def dps(r):
        return (float(r['dmg_min1']) + float(r['dmg_max1'])) / 2 / (int(r['delay']) / 1000)

    shield_pool = [r for r in items if r['class'] == '4' and r['subclass'] == '6' and int(r['InventoryType']) == 14 and fits(stats_of(r), 'strength')]

    # 1. The base: a full set of the best green items of the level for the class (empty where Classic has no green item yet).
    base_armor, base_weapons, base_shield, evidence = {}, {}, [], {}
    for cls in sorted(PROFILES):
        for profile in PROFILES[cls]:
            rows = []
            for level in range(1, 61):
                total, picked = dict.fromkeys(('armor',) + STAT_ORDER, 0), []
                for slot, inv in ARMOR_SLOTS:
                    pick = armor_pick(cls, profile, slot, inv, level, 2)
                    if pick is None:
                        continue
                    st = stats_of(pick)
                    total['armor'] += int(pick['armor'])
                    for k in STAT_ORDER:
                        total[k] += st[k]
                    picked.append((slot, pick))
                rows.append(total)
                if level in EVIDENCE_LEVELS:
                    evidence[(cls + ' ' + profile, level)] = picked
            base_armor[cls + '.' + profile] = rows
        base_weapons[cls] = {}
        # Assassination and Subtlety rogues fight with daggers (Backstab and Ambush need one in the main hand); the ratios below do not read them.
        for hand in ('twoHand', 'oneHand', 'ranged') + (('dagger',) if cls == 'rogue' else ()):
            pool = weapon_pool(cls, hand)
            if pool is None:
                continue
            rows = []
            for level in range(1, 61):
                pick = best(pool, level, 2, dps) or best(pool, level, 1, dps)  # level 1-2: no green weapon in Classic yet
                rows.append(pick)
                if level in EVIDENCE_LEVELS and pick is not None:
                    evidence.setdefault((cls + ' weapons', level), []).append((hand, pick))
            base_weapons[cls][hand] = rows
    for level in range(1, 61):
        base_shield.append(best(shield_pool, level, 2, lambda r: int(r['armor'])) or best(shield_pool, level, 1, lambda r: int(r['armor'])))

    # 2. One step of quality per kind of number (armor, stats, weapon DPS), measured on real items: the best blue item against the
    #    best green one of the same class, slot and level, wherever both exist within 5 levels of the hero's level (items whose
    #    power is in stats, without 'Equip:' effects). Blue = green x step, epic = one more step (step^2; real epics hide much of
    #    their power in Equip effects a companion has no use for), legendary (owner 2026-12-12: «чуть мощнее, чем фиолетовый»,
    #    «максимум чуть сильнее, чем игрок» — the player at best wears a full epic set) = a quarter step more (step^2.25). Grey: the best grey item against the best green one.
    against = {0: 2, 3: 2}  # grey and blue against green: both exist at almost every level
    sums = {q: {'armor': [0, 0], 'stats': [0, 0], 'dps': [0, 0], 'block': [0, 0]} for q in against}
    for cls in sorted(PROFILES):
        for profile in PROFILES[cls]:
            for level in range(1, 61):
                for slot, inv in ARMOR_SLOTS:
                    for q in sums:
                        green = armor_pick(cls, profile, slot, inv, level, against[q], True)
                        if green is None or item_level(green) < level - 5:
                            continue
                        other = armor_pick(cls, profile, slot, inv, level, q, True)
                        if other is None or item_level(other) < level - 5:
                            continue
                        sums[q]['armor'][0] += int(other['armor']); sums[q]['armor'][1] += int(green['armor'])
                        sums[q]['stats'][0] += score(stats_of(other), profile); sums[q]['stats'][1] += score(stats_of(green), profile)
        for hand in ('twoHand', 'oneHand', 'ranged'):
            pool = weapon_pool(cls, hand)
            if pool is None:
                continue
            for level in range(1, 61):
                for q in sums:
                    green = best(pool, level, against[q], dps)
                    if green is None or item_level(green) < level - 5:
                        continue
                    other = best(pool, level, q, dps)
                    if other is not None and item_level(other) >= level - 5:
                        sums[q]['dps'][0] += dps(other); sums[q]['dps'][1] += dps(green)
    # Shield block value (E4b part 2): the same step measured on shields — the best-armored shield of the quality against the green one.
    for level in range(1, 61):
        for q in sums:
            green = best(shield_pool, level, against[q], lambda r: int(r['armor']))
            other = best(shield_pool, level, q, lambda r: int(r['armor']))
            if green is not None and other is not None and item_level(green) >= level - 5 and item_level(other) >= level - 5 and int(green['block']) > 0:
                sums[q]['block'][0] += int(other['block']); sums[q]['block'][1] += int(green['block'])
    step = {q: {k: v[0] / v[1] for k, v in sums[q].items()} for q in sums}
    ratio = {'poor': {k: round(step[0][k], 3) for k in step[0]}, 'uncommon': {'armor': 1, 'stats': 1, 'dps': 1, 'block': 1},
             'rare': {k: round(step[3][k], 3) for k in step[3]}, 'epic': {k: round(step[3][k] ** 2, 3) for k in step[3]},
             'legendary': {k: round(step[3][k] ** 2.25, 3) for k in step[3]}}

    # 3. Spell power of a caster's set (owner 2026-12-13: «сила заклинаний в комплектах»). Green Classic items with fixed spell
    #    power are rare (greens carry it as random suffixes), so the base is the blue set: for every slot the most spell power
    #    (damage set) or healing power (healing set) on a blue item of the level, within 8 levels, never less than a level below.
    #    Other qualities: the blue set times the stats ratio of the quality against blue.
    def power(r):
        sp = hp = 0
        for i in range(1, 6):
            e = effects.get(r['spellid_%d' % i]) if r['spelltrigger_%d' % i] == '1' else None
            if e:
                sp += e[0]; hp += e[1]
        return sp, hp
    powered = [(r, power(r)) for r in items if r['class'] in ('2', '4') and int(r['Quality']) == 3]
    powered = [(r, p) for r, p in powered if p[0] or p[1]]
    slot_of = lambda r: {20: 5, 15: 17, 26: 17, 21: 13, 22: 13, 23: 13, 14: 13}.get(int(r['InventoryType']), int(r['InventoryType']))
    power_base = {'dmg': [], 'heal': [], 'healDmg': []}  # healDmg: the spell damage the healing set's items carry
    for key, idx in (('dmg', 0), ('heal', 1)):
        last = (0, 0)
        for level in range(1, 61):
            slots = {}
            for r, p in powered:
                if level - 8 <= item_level(r) <= level and p[idx]:
                    inv = slot_of(r)
                    slots.setdefault(13 if inv == 17 else inv, []).append((p[idx], p[0]))  # a two-hander is both hands
            picks = [max(v) for inv, v in slots.items() if inv != 11] + sorted(slots.get(11, []))[-2:]
            total = (sum(x[0] for x in picks), sum(x[1] for x in picks))
            last = max(last, total)
            power_base[key].append(last[0])
            if key == 'heal':
                power_base['healDmg'].append(last[1])
    blue = ratio['rare']['stats']
    spell_power = {key: [[round(v * ratio[QUALITY_NAMES[q]]['stats'] / blue) for v in rows] for q in RARITY_QUALITY] for key, rows in power_base.items()}

    armor_out, weapon_out, shields = {}, {}, []
    for key, rows in base_armor.items():
        armor_out[key] = [[[round(t['armor'] * ratio[QUALITY_NAMES[q]]['armor'])] + [round(t[k] * ratio[QUALITY_NAMES[q]]['stats']) for k in STAT_ORDER]
                           for t in rows] for q in RARITY_QUALITY]
    for cls, hands in base_weapons.items():
        weapon_out[cls] = {}
        for hand, rows in hands.items():
            weapon_out[cls][hand] = [[None if r is None else [round(float(r['dmg_min1']) * ratio[QUALITY_NAMES[q]]['dps'], 1), round(float(r['dmg_max1']) * ratio[QUALITY_NAMES[q]]['dps'], 1),
                                      int(r['delay']) / 1000, WEAPON_KIND.get(WEAPON_SUBCLASS[int(r['subclass'])], WEAPON_SUBCLASS[int(r['subclass'])]), int(r['entry'])]
                                      for r in rows] for q in RARITY_QUALITY]
    for q in RARITY_QUALITY:
        rq = ratio[QUALITY_NAMES[q]]
        shields.append([None if r is None else [round(int(r['armor']) * rq['armor'])] + [round(stats_of(r)[k] * rq['stats']) for k in STAT_ORDER] + [round(int(r['block']) * rq['block'])]
                        for r in base_shield])
    data = {
        'about': 'Companion full sets (STAT-01 Э2а, owner 2026-12-12): the best green Classic items of the level (MaNGOS Zero item_template) times the ratio of each quality (scripts/build_classic_data.py; items and ratios: docs/evidence/classic-outfits.md).',
        'source': {'repo': REPO, 'commit': COMMIT, 'files': [FILES['item_template'][0]]},
        'rarityQuality': list(RARITY_QUALITY), 'ratio': ratio, 'armorOrder': ['armor'] + list(STAT_ORDER), 'shieldOrder': ['armor'] + list(STAT_ORDER) + ['block'], 'weaponOrder': ['min', 'max', 'speed', 'weaponType', 'entry'],
        'shieldClasses': shield_classes, 'dualWield': js_object('CLASSIC_DUAL_WIELD'), 'armor': armor_out, 'weapons': weapon_out, 'shield': shields, 'spellPower': spell_power,
    }
    sp_lines = ['', '## Spell power of a caster set', '', 'The blue base: per slot the most spell power (damage set) or healing power (healing set) on a blue item within 8 levels '
                '(Equip spells «Increases damage and healing done by magical spells and effects by up to N» and «Increases healing done by spells and effects by up to N»); '
                'other qualities: the base times the stats ratio of the quality against blue.', '', '| Set | Quality | L10 | L20 | L30 | L40 | L50 | L60 |', '|---|---|---|---|---|---|---|---|']
    for key, rows in spell_power.items():
        for q, row in zip(RARITY_QUALITY, rows):
            sp_lines.append(f"| {key} | {QUALITY_NAMES[q]} | " + ' | '.join(str(row[l - 1]) for l in (10, 20, 30, 40, 50, 60)) + ' |')
    return data, outfit_evidence(evidence, ratio, sums) + '\n'.join(sp_lines) + '\n'


def outfit_evidence(evidence, ratio, sums):
    lines = ['# Companion full sets: the Classic items and quality ratios', '',
             'Generated by `scripts/build_classic_data.py` from MaNGOS Zero `item_template` at `' + COMMIT[:7] + '` (STAT-01 Э2а, design section 16).', '',
             'Owner 2026-12-12: a companion is as strong as if fully dressed in its quality — green, blue, epic; legendary a little stronger than epic. '
             'Base: the best green item of the level for every slot (the class\'s main stat first; weapons by DPS). Other qualities: the base times one ratio '
             'per kind of number. One quality step = the best blue item against the best green one of the same class, slot and level, wherever both exist '
             'within 5 levels (items without Equip effects). Blue = one step, epic = two steps, legendary = a quarter step over epic (owner: at most a little stronger than the player in full epic). Grey: the best grey item against the best green one.', '',
             'Shield block value (STAT-01 E4b): the same step measured on shields (the best-armored shield of the quality against the green one).', '',
             '| Quality | Armor | Stats | Weapon DPS | Shield block | How |', '|---|---|---|---|---|---|']
    for name in ('poor', 'uncommon', 'rare', 'epic', 'legendary'):
        r = ratio[name]
        lines.append(f"| {name} | ×{r['armor']} | ×{r['stats']} | ×{r['dps']} | ×{r['block']} | {'base' if name == 'uncommon' else 'one step' if name == 'rare' else 'two steps' if name == 'epic' else '2.25 steps' if name == 'legendary' else 'measured'} |")
    lines += ['', 'The best green items (`#N` — item entry, Wowhead Classic https://www.wowhead.com/classic/item=N; `LN` — item level; levels 10, 30, 60):', '']
    for (who, level), picked in sorted(evidence.items()):
        names = '; '.join(f"{slot} {p['name']} #{p['entry']} L{item_level(p)}" for slot, p in picked)
        lines.append(f'- {who}, L{level}: {names or "—"}')
    return '\n'.join(lines) + '\n'


# STAT-01 E2b spell ranks (docs/stat-01-design-2026-12-12.md section 18): every game skill with mana and its Classic spell chain
# (spell_chain.first_spell; a spell without ranks is its own chain) and what the tooltip gives:
#   dmg / heal       the first "X to Y" (direct damage or healing);   over   the amount before "over N sec" (DoT / HoT total);
#   dmg+over, heal+over  both;   dmg+heal   the first range is damage, the second healing (Holy Nova, Holy Shock);
#   tick             an amount "each second" / "every N sec" times the ticks of its duration (a total);
#   absorb           "absorbing N";   judge   the seal's judgement damage;   cost   mana and level only.
# The game multipliers each part matches live in script-05 CLASSIC_SPELL_PARTS.
SPELL_CHAINS = {
    # mage
    'fireball': (133, 'dmg+over'), 'frostbolt': (116, 'dmg'), 'scorch': (2948, 'dmg'), 'fireblast': (2136, 'dmg'), 'cone': (120, 'dmg'),
    'arcexplosion': (1449, 'dmg'), 'missiles': (5143, 'tick'), 'frostnova': (122, 'dmg'), 'icebarrier': (11426, 'absorb'),
    'combustion': (11129, 'cost'), 'arcpower': (12042, 'cost'), 'pom': (12043, 'cost'), 'blink': (1953, 'cost'),
    # mage 1.12 (E7): the rest of the trainer's combat spells to 60 and the talents' spells (rank 1 of a talent: its tooltip from
    # scripts/data/classic-mage-talents.json); the numbers a tooltip mode does not give: MAGE_NUMBERS below
    'frostarmor': (168, 'cost'), 'icearmor': (7302, 'cost'), 'magearmor': (6117, 'cost'), 'arcint': (1459, 'cost'),
    'flamestrike': (2120, 'dmg+over'), 'blizzard': (10, 'cost'), 'evocation': (12051, 'cost'), 'pyroblast': (11366, 'dmg+over'),
    'blastwave': (11113, 'dmg'), 'coldsnap': (12472, 'cost'), 'iceblock': (11958, 'cost'),
    # mage 1.12 part 2 (E7): the rest of the trainer list (no teleports or portals, owner 2026-12-18); the four mana gems are four
    # spells of their own (a new rank shows as a new spell, owner 2026-12-12): spell_chain hangs Jade, Citrine and Ruby on Agate
    'polymorph': (118, 'cost'), 'counterspell': (2139, 'cost'), 'manaagate': (759, 'cost'), 'manajade': (3552, 'cost'),
    'manacitrine': (10053, 'cost'), 'manaruby': (10054, 'cost'), 'conjurewater': (5504, 'cost'), 'conjurefood': (587, 'cost'),
    'manashield': (1463, 'absorb'), 'fireward': (543, 'absorb'), 'frostward': (6143, 'absorb'), 'amplifymagic': (1008, 'cost'),
    'dampenmagic': (604, 'cost'), 'removecurse': (475, 'cost'), 'slowfall': (130, 'cost'), 'detectmagic': (2855, 'cost'),
    # warlock
    'shadowbolt': (686, 'dmg'), 'corruption': (172, 'over'), 'agony': (980, 'over'), 'immolate': (348, 'dmg+over'),
    'searing': (5676, 'dmg'), 'conflag': (17962, 'dmg'), 'shadowburn': (17877, 'dmg'), 'deathcoil': (6789, 'dmg'),
    'fear': (5782, 'cost'), 'demonarmor': (706, 'cost'), 'feldom': (18708, 'cost'),
    # warlock 1.12 (E7): the rest of the trainer's combat spells to 60 and the talents' spells (rank 1 of a talent: its tooltip from
    # scripts/data/classic-warlock-talents.json); the numbers a tooltip mode does not give: WARLOCK_NUMBERS below
    'demonskin': (687, 'cost'), 'weakness': (702, 'cost'), 'lifetap': (1454, 'cost'), 'drainsoul': (1120, 'over'),
    'healthfunnel': (755, 'cost'), 'drainlife': (689, 'tick'), 'rainfire': (5740, 'over'), 'hellfire': (1949, 'tick'),
    'siphon': (18265, 'tick'), 'howl': (5484, 'cost'), 'elements': (1490, 'cost'), 'cshadow': (17862, 'cost'),
    'soulfire': (6353, 'dmg'), 'darkpact': (18220, 'cost'), 'doom': (603, 'dmg'), 'amplify': (18288, 'cost'),
    # warlock 1.12 part 2 (E7): stones, Banish, Drain Mana, Curse of Recklessness, Shadow Ward, the talents' spells and the four summons
    # (class quests: scripts/data/classic-quest-spell-tooltips.json)
    'healthstone': (6201, 'cost'), 'soulstone': (693, 'cost'), 'banish': (710, 'cost'), 'drainmana': (5138, 'tick'),
    'creckless': (704, 'cost'), 'shadowward': (6229, 'cost'), 'exhaustion': (18223, 'cost'), 'sacrifice': (18788, 'cost'),
    'soullink': (19028, 'cost'), 'summonimp': (688, 'cost'), 'summonvoid': (697, 'cost'), 'summonsuccubus': (712, 'cost'),
    'summonfelhunter': (691, 'cost'),
    'firestone': (6366, 'cost'), 'spellstone': (2362, 'cost'),
    # druid
    'wrath': (5176, 'dmg'), 'moonfire': (8921, 'dmg+over'), 'starfire': (2912, 'dmg'), 'hurricane': (16914, 'tick'),
    'entangle': (339, 'over'), 'rejuv': (774, 'over'), 'regrowth': (8936, 'heal+over'), 'htouch': (5185, 'heal'),
    'tranq': (740, 'tick'), 'innervate': (29166, 'cost'),
    # druid 1.12 (E7): the rest of the trainer's caster spells to 60 and the talents' spells (rank 1 of a talent: its tooltip from
    # scripts/data/classic-druid-talents.json); the numbers a tooltip mode does not give: DRUID_NUMBERS below. Cure Poison is the
    # druid's class quest at 14 (scripts/data/classic-quest-spell-tooltips.json)
    'motw': (1126, 'cost'), 'thorns': (467, 'cost'), 'curepoison': (8946, 'cost'), 'faeriefire': (770, 'cost'), 'hibernate': (2637, 'cost'),
    'decurse': (2782, 'cost'), 'abolishpoison': (2893, 'cost'), 'barkskin': (22812, 'cost'), 'natgrasp': (16689, 'cost'),
    'insectswarm': (5570, 'over'), 'natswift': (17116, 'cost'), 'swiftmend': (18562, 'cost'), 'moonkin': (24858, 'cost'),
    # priest
    'smiteh': (585, 'dmg'), 'mindblast': (8092, 'dmg'), 'swp': (589, 'over'), 'holyfire': (14914, 'dmg+over'),
    'mindflay': (15407, 'over'), 'holynova': (15237, 'dmg+heal'), 'starshards': (10797, 'over'), 'lesserheal': (2050, 'heal'),
    'pheal': (2054, 'heal'), 'greatheal': (2060, 'heal'), 'flashheal': (2061, 'heal'), 'renew': (139, 'over'), 'prayer': (596, 'heal'),
    'pws': (17, 'absorb'), 'lightwell': (724, 'cost'), 'pwf': (1243, 'cost'), 'fade': (586, 'cost'), 'pscream': (8122, 'cost'),
    'shackle': (9484, 'cost'), 'curedisease': (528, 'cost'), 'abolishdisease': (552, 'cost'), 'mindcontrol': (605, 'cost'),
    'dispelmagic': (527, 'cost'), 'divinespirit': (14752, 'cost'), 'psilence': (15487, 'cost'), 'powerinf': (10060, 'cost'),
    'vampembrace': (15286, 'cost'), 'innerfocus': (14751, 'cost'), 'innerfire': (588, 'cost'), 'desperate': (13908, 'heal'),
    'manaburn': (8129, 'cost'),
    # paladin
    'holylight': (635, 'heal'), 'flash': (19750, 'heal'), 'exorcism': (879, 'dmg'), 'hammer': (24275, 'dmg'), 'holywrath': (2812, 'dmg'),
    'hshock': (20473, 'dmg+heal'), 'pconsecrate': (26573, 'over'), 'jor': (20154, 'judge'), 'crusader': (20154, 'cost'),
    'judgement': (20271, 'cost'), 'holyshield': (20925, 'cost'), 'seal': (20375, 'cost'), 'hoj': (853, 'cost'),
    'bmight': (19740, 'cost'), 'bwisdom': (19742, 'cost'), 'bsalv': (1038, 'cost'), 'blight': (19977, 'cost'), 'bkings': (20217, 'cost'),
    'bsanct': (20911, 'cost'), 'bprot': (1022, 'cost'), 'bfreedom': (1044, 'cost'), 'bsacrifice': (6940, 'cost'),
    'sealcrusader': (21082, 'cost'), 'sealjustice': (20164, 'cost'), 'seallight': (20165, 'cost'), 'sealwisdom': (20166, 'cost'),
    'divprot': (498, 'cost'), 'divshield': (642, 'cost'), 'purify': (1152, 'cost'), 'cleanse': (4987, 'cost'),
    'turnundead': (2878, 'cost'), 'repentance': (20066, 'cost'), 'divinefavor': (20216, 'cost'),
    'devotion': (465, 'cost'), 'retaura': (7294, 'cost'),
    # hunter: Arcane Shot and Serpent Sting are spells with an amount; the other hunter skills: HUNTER_SPELLS (build_hunter_spells)
    'arcshot': (3044, 'dmg'), 'serpent': (1978, 'over'),
}
# Auras have no rows in MaNGOS spell_chain: their ranks in the order of the trainer levels.
AURA_CHAINS = {465: (465, 10290, 643, 10291, 1032, 10292, 10293), 7294: (7294, 10298, 10299, 10300, 10301)}
# A rank taught by a book item (AQ40 and Dire Maul drops such as Tome of Fireball XII) is not a trainer rank: the hero never has it.
BOOK = re.compile(r'^(?:Tome|Grimoire|Codex|Libram|Book|Manual|Handbook|Guide|Tablet)(?: of|:) (.+) ([IVXL]+)$')
ROMAN = {'I': 1, 'V': 5, 'X': 10, 'L': 50}
NUM = r'(?:<!--ppl\d+:(\d+):(\d+):(\d+):(\d+)(:1)?-->)?(\d+)'


def roman(text):
    total = 0
    for i, ch in enumerate(text):
        v = ROMAN[ch]
        total += -v if i + 1 < len(text) and ROMAN[text[i + 1]] > v else v
    return total


def spell_chains(texts):
    """{first_spell: [(rank, spell_id), ...]} from spell_chain, ranks in order. Some ranks have no row of their own (Seal of
    Righteousness ranks 1 and 2): they are recovered from the next rank's prev_spell."""
    rows = sql_rows(texts['spell_chain'], 'spell_chain')
    out = {}
    for r in rows:
        out.setdefault(int(r['first_spell']), {})[int(r['spell_id'])] = int(r['rank'])
    for r in sorted(rows, key=lambda r: -int(r['rank'])):
        ranks, prev = out[int(r['first_spell'])], int(r['prev_spell'])
        if prev and prev not in ranks:
            ranks[prev] = int(r['rank']) - 1
    for first, ranks in out.items():
        ranks.setdefault(first, 1)
    return {first: sorted((rank, sid) for sid, rank in ranks.items()) for first, ranks in out.items()}


def book_ranks(texts):
    """(spell name, rank) taught by book items (item class 9, Recipe) of item_template."""
    out = set()
    for r in sql_rows(texts['item_template'], 'item_template'):
        m = BOOK.match(r['name']) if r['class'] == '9' else None
        if m:
            out.add((m.group(1), roman(m.group(2))))
    return out


def fetch_tooltips(ids):
    """Wowhead Classic tooltips of these spells, reduced to the fields the build reads (refresh only: not part of a normal build)."""
    out = {}
    for sid in sorted(ids):
        with urllib.request.urlopen(TOOLTIP_URL % sid, timeout=60) as response:
            data = json.loads(response.read().decode('utf-8'))
        tip = data['tooltip']
        text = re.sub(r'<(?!!--)[^>]+>', ' ', tip).replace('&nbsp;', ' ')
        text = re.sub(r'\s+', ' ', text).strip()
        out[str(sid)] = {'name': data['name'], 'text': text}
        time.sleep(0.3)
    return out


def tooltip_number(m):
    """One tooltip number: base, points per level, the rank's base and top level (Wowhead ppl comment) or a constant."""
    if m.group(1):  # Wowhead rounds the top of a range up (the comment's ':1'), the bottom down
        return {'base': int(m.group(3)), 'perLevel': int(m.group(4)) / 100, 'from': int(m.group(1)), 'to': int(m.group(2)), 'up': bool(m.group(5))}
    return {'base': int(m.group(6)), 'perLevel': 0, 'from': 0, 'to': 0, 'up': False}


def spell_range(text):
    """The first "X to Y" of a text as {min, max}, or None."""
    m = re.search(NUM + r' to ' + NUM, text)
    if not m:
        return None
    parts = list(re.finditer(NUM, m.group(0)))
    return {'min': tooltip_number(parts[0]), 'max': tooltip_number(parts[-1])}, m.end()


def tooltip_text(text):
    """Wowhead's talent-dependent expressions at no talents: comments other than ppl dropped, "[19 * (1)]" -> 19."""
    text = re.sub(r'<!--(?!ppl)[^>]*-->', '', text)
    return re.sub(r'\[\s*((?:<!--ppl[^>]*-->)?\d+)\s*\*\s*[()\s]*1[()\s]*\]', r'\1', text)


def spell_rank(tip, mode):
    text = tooltip_text(tip['text'])
    level = re.search(r'Requires level (\d+)', text)
    first_ppl = re.search(r'<!--ppl\d+:(\d+):', text)
    mana = re.search(r'(\d+) Mana', text)
    pct = re.search(r'(\d+)% of base mana', text)
    cast = re.search(r'([\d.]+) sec cast', text)
    # Cooldown of the rank (owner 2026-12-13, 6 s turn budget: Classic cooldowns run on the hero's turn clock), in seconds.
    cooldown = re.search(r'([\d.]+) (sec|min) cooldown', text)
    out = {'level': int(level.group(1)) if level else int(first_ppl.group(1)) if first_ppl else 1,
           'mana': int(mana.group(1)) if mana else 0, 'cast': float(cast.group(1)) if cast else 0,
           'cd': float(cooldown.group(1)) * (60 if cooldown.group(2) == 'min' else 1) if cooldown else 0}
    if 'Channeled' in text:
        out['channel'] = True
    if pct:
        out['manaPct'] = int(pct.group(1))
    if mode == 'judge':
        if 'Unleashing' not in text:
            return None  # Seal of Righteousness rank 1 has no judgement
        body = text.split('Unleashing', 1)[1]
        r = spell_range(body)
        if r:
            out['direct'] = r[0]
        else:
            m = re.search(r'causes? ' + NUM, body)
            n = tooltip_number(m)
            out['direct'] = {'min': n, 'max': n}
        return out
    body = text.split('Requires level', 1)[-1] if level else text
    if mode == 'cost':
        return out
    if mode in ('dmg', 'heal', 'dmg+over', 'heal+over', 'dmg+heal'):
        r = spell_range(body)
        if not r:
            m = re.search(r'(?:causes?|causing|inflicting) ' + NUM, body) or re.search(r'for ' + NUM + r'(?! sec)', body)
            if not m:
                raise SystemExit(f'tooltip of {tip["name"]}: no amount: {text[:240]}')
            n = tooltip_number(m)
            r = ({'min': n, 'max': n}, m.end())
        out['direct'] = r[0]
        if mode == 'dmg+heal':
            r2 = spell_range(body[r[1]:])
            if not r2:
                raise SystemExit(f'tooltip of {tip["name"]}: no second range: {text[:240]}')
            out['heal'] = r2[0]
    if mode in ('over', 'dmg+over', 'heal+over'):
        m = re.search(NUM + r'(?: [A-Za-z]+)*? over ([\d.]+) sec', body)
        if not m:
            raise SystemExit(f'tooltip of {tip["name"]}: no amount over time: {text[:240]}')
        out['over'] = tooltip_number(m)
        out['dur'] = float(m.group(7))
    if mode == 'tick':
        m = re.search(NUM + r'(?: [A-Za-z]+)*? (?:each second|every second|every (\d+) sec)', body)
        dur = re.search(r'(?:for|Lasts) (\d+) sec', body[m.end():] if m else body)
        if not (m and dur):
            raise SystemExit(f'tooltip of {tip["name"]}: no tick or duration: {text[:240]}')
        out['over'] = dict(tooltip_number(m), ticks=int(dur.group(1)) // int(m.group(7) or 1))
        out['dur'] = float(dur.group(1))
    if mode == 'absorb':
        m = re.search(r'[Aa]bsorb\w* ' + NUM, body)  # «absorbing N» (Power Word: Shield), «Absorbs N» (Mana Shield, wards)
        if not m:
            raise SystemExit(f'tooltip of {tip["name"]}: no absorb: {text[:240]}')
        out['absorb'] = tooltip_number(m)
    return out


def chain_name(name):
    """A rank's spell name without its size word: Create Healthstone (Minor) ... (Major) are one chain (warlock stones)."""
    return re.sub(r' \((?:Minor|Lesser|Greater|Major)\)$', '', name)


def build_spells(texts, refresh=False):
    chains, books = spell_chains(texts), book_ranks(texts)
    chains.update({first: [(i + 1, sid) for i, sid in enumerate(ids)] for first, ids in AURA_CHAINS.items()})
    chain = lambda first: chains.get(first) or [(1, first)]  # a spell without ranks is its own chain
    ids = {sid for first, _ in SPELL_CHAINS.values() for _, sid in chain(first)}
    if refresh:
        SPELL_TOOLTIPS.write_text(json.dumps({'source': TOOLTIP_URL, 'fetched': time.strftime('%Y-%m-%d'),
                                              'spells': fetch_tooltips(ids)}, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    tips = json.loads(SPELL_TOOLTIPS.read_text(encoding='utf-8'))['spells']
    for path in (CLASS_TOOLTIPS, QUEST_TOOLTIPS, HOLY_TOOLTIPS):  # trainer ranks that had no tooltip in SPELL_TOOLTIPS (warlock E7 ranks among them), quest spells
        for k, v in json.loads(path.read_text(encoding='utf-8'))['spells'].items():
            tips.setdefault(k, v)
    for path in (WARLOCK_TALENTS, MAGE_TALENTS, DRUID_TALENTS):  # a talent's spell: rank 1 of its chain
        for t in json.loads(path.read_text(encoding='utf-8'))['talents']:
            for r in t['ranks']:
                tips.setdefault(str(r['spell']), {'name': t['name'], 'text': r['text']})
    missing = sorted(i for i in ids if str(i) not in tips)
    if missing:
        raise SystemExit(f'{SPELL_TOOLTIPS.relative_to(ROOT)} lacks spells {missing}: run with --refresh-tooltips')
    out = {}
    for skill, (first, mode) in SPELL_CHAINS.items():
        ranks = []
        for rank, sid in chain(first):
            tip = tips[str(sid)]
            if (tip['name'], rank) in books or chain_name(tip['name']) != chain_name(tips[str(first)]['name']):
                continue  # a book rank, or another spell hung on the chain (Prayer of Spirit on Divine Spirit)
            r = spell_rank(dict(tip, text=classic_text(tip['text'])), mode)
            if r:
                if skill in WARLOCK_NUMBERS:
                    r.update(warlock_numbers(skill, classic_text(tooltip_text(tip['text']))))
                if skill in MAGE_NUMBERS:
                    r.update(mage_numbers(skill, classic_text(tooltip_text(tip['text']))))
                if skill in DRUID_NUMBERS:
                    r.update(druid_numbers(skill, classic_text(tooltip_text(tip['text']))))
                if skill in HOLY_NUMBERS:
                    r.update(holy_numbers(skill, classic_text(tooltip_text(tip['text']))))
                ranks.append(dict(r, rank=rank, spell=sid))
        if not ranks:
            raise SystemExit(f'{skill}: no trainer rank')
        out[skill] = {'name': chain_name(tips[str(first)]['name']), 'mode': mode, 'ranks': ranks}
    out.update(build_hunter_spells())
    out.update(build_rogue_spells())
    out.update(build_feral_spells())
    out.update(build_resurrections(chains))
    return out


# Class features, the dungeon part: the two resurrections cast between dungeon rooms (script-05/180-dungeons.js). Not skills of the
# battle: they are in no trainer snapshot, so their numbers come from the owner's reading of Wowhead Classic (OUT_OF_COMBAT).
def build_resurrections(chains):
    data, out = json.loads(OUT_OF_COMBAT.read_text(encoding='utf-8'))['spells'], {}
    for key in ('redemption', 'resurrection'):
        d = data[key]
        if [r['spell'] for r in d['ranks']] != [sid for _, sid in chains[d['ranks'][0]['spell']]]:
            raise SystemExit(f'{key}: the ranks of {OUT_OF_COMBAT.relative_to(ROOT)} differ from spell_chain')
        out[key] = {'name': d['name'], 'ru': d['ru'], 'mode': 'resurrect',
                    'ranks': [{'level': r['level'], 'mana': 0, 'manaPct': d['manaPct'], 'cast': d['cast'], 'cd': 0, 'rank': i + 1,
                               'spell': r['spell'], 'hp': r['hp'], 'resMana': r['resMana']} for i, r in enumerate(d['ranks'])]}
    return out


# ---- Warlock (STAT-01 E7, warlock PR) ----
# What a warlock rank's tooltip says beyond its tooltip mode (the game applies it in script-05/229-warlock-classic.js):
#   secs     the effect's seconds (Fear, Howl of Terror, Death Coil's horror, curses, Health Funnel);   count  enemies a Howl feareds;
#   armor / regen   armor and health per 5 sec (Demon Skin, Demon Armor);   reduce  damage the target's blows lose (Curse of Weakness);
#   tap      health turned into mana (Life Tap);   heal  health the pet gets per second (Health Funnel), its cost in health: cost + costPer;
#   resist / pct  resistances lowered and % more damage of two schools (Curse of the Elements: fire, frost; Curse of Shadow: shadow, arcane);
#   mana     mana drained from the pet (Dark Pact);   pct  % more effect of the next curse (Amplify Curse);   delay  seconds before Doom hits;
#   self     Hellfire's fire damage to the warlock per second.
# Part 2: heal  health a Healthstone restores;   hp / resMana  what a Soulstone resurrects with;   secs  Banish, Curse of Recklessness,
#   Shadow Ward, Curse of Exhaustion;   fire  fire spell damage of a Firestone;   absorb / crit  a Spellstone;   ap / armor  Curse of Recklessness;   ward  shadow damage Shadow Ward absorbs;   slow  % movement
#   speed (Curse of Exhaustion);   fire / shadow / hpRegen / manaRegen / period  Demonic Sacrifice (% fire or shadow damage; % of
#   health or mana every period sec; secs  its duration);   share / dmg  Soul Link (% of the warlock's damage taken by the demon; % more damage of both).
WARLOCK_TALENTS = ROOT / 'scripts' / 'data' / 'classic-warlock-talents.json'
WARLOCK_NUMBERS = {'fear', 'howl', 'deathcoil', 'demonskin', 'demonarmor', 'weakness', 'lifetap', 'healthfunnel', 'elements', 'cshadow',
                   'darkpact', 'amplify', 'doom', 'hellfire', 'healthstone', 'soulstone', 'banish', 'creckless', 'shadowward',
                   'exhaustion', 'sacrifice', 'soullink', 'firestone', 'spellstone'}


def warlock_numbers(skill, text):
    body = text.split('Requires level', 1)[-1] if 'Requires level' in text else text
    out = {}
    num = lambda pattern: tooltip_number(re.search(pattern, body))
    if skill == 'fear':
        out['secs'] = int(re.search(r'for up to (\d+) sec', body).group(1))
    elif skill == 'howl':
        m = re.search(r'causing (\d+) enemies .* for (\d+) sec', body)
        out['count'], out['secs'] = int(m.group(1)), int(m.group(2))
    elif skill == 'deathcoil':
        out['secs'] = int(re.search(r'run in horror for (\d+) sec', body).group(1))
    elif skill in ('demonskin', 'demonarmor'):
        out['armor'] = num(r'armor by ' + NUM)
        out['regen'] = num(r'restores ' + NUM + r' [Hh]ealth')
        if 'Shadow resistance' in body:
            out['shadowRes'] = num(r'Shadow resistance by ' + NUM)
    elif skill == 'weakness':
        out['reduce'] = num(r'reduced by ' + NUM)
        out['secs'] = 120 if 'for 2 min' in body else int(re.search(r'for (\d+) sec', body).group(1))
    elif skill == 'lifetap':
        out['tap'] = num(r'Converts ' + NUM)
    elif skill == 'healthfunnel':
        out['heal'] = num(r'Gives ' + NUM)
        out['secs'] = int(re.search(r'every second for (\d+) sec', body).group(1))
        out['cost'] = int(re.search(r'(\d+) Health, plus', text).group(1))
        out['costPer'] = int(re.search(r'plus (\d+) per sec', text).group(1))
    elif skill in ('elements', 'cshadow'):
        out['resist'] = num(r'resistances by ' + NUM)
        out['pct'] = int(re.search(r'damage taken by (\d+)%', body).group(1))
        out['secs'] = int(re.search(r'for (\d+) min', body).group(1)) * 60
    elif skill == 'darkpact':
        out['drain'] = num(r'Drains ' + NUM)
    elif skill == 'amplify':
        out['pct'] = int(re.search(r'Agony by (\d+)%', body).group(1))
        out['secs'] = int(re.search(r'Lasts (\d+) sec', body).group(1))
    elif skill == 'doom':
        out['delay'] = int(re.search(r'after (\d+) min', body).group(1)) * 60
    elif skill == 'hellfire':
        out['self'] = num(r'causing ' + NUM + r' Fire damage to himself')
    elif skill == 'healthstone':
        out['heal'] = int(re.search(r'instantly restore (\d+) health', body).group(1))
    elif skill == 'firestone':
        out['fire'] = int(re.search(r'done by fire spells by (\d+)', body).group(1))
    elif skill == 'spellstone':
        out['absorb'] = int(re.search(r'absorb (\d+) magic damage for 1 min', body).group(1))
        out['crit'] = int(re.search(r'critical strike with spells by (\d+)%', body).group(1))
        out['secs'] = 60
    elif skill == 'soulstone':
        m = re.search(r'resurrect with (\d+) health and (\d+) mana', body)
        out['hp'], out['resMana'] = int(m.group(1)), int(m.group(2))
    elif skill == 'banish':
        out['secs'] = int(re.search(r'for up to (\d+) sec', body).group(1))
    elif skill == 'creckless':
        out['ap'] = int(re.search(r'attack power by (\d+)', body).group(1))
        out['armor'] = int(re.search(r'reducing armor by (\d+)', body).group(1))
        out['secs'] = int(re.search(r'for (\d+) min', body).group(1)) * 60
    elif skill == 'shadowward':
        out['ward'] = int(re.search(r'Absorbs (\d+) shadow damage', body).group(1))
        out['secs'] = int(re.search(r'Lasts (\d+) sec', body).group(1))
    elif skill == 'exhaustion':
        m = re.search(r'movement speed by (\d+)% for (\d+) sec', body)
        out['slow'], out['secs'] = int(m.group(1)), int(m.group(2))
    elif skill == 'sacrifice':
        out['fire'] = int(re.search(r'Imp: Increases your Fire damage by (\d+)%', body).group(1))
        out['shadow'] = int(re.search(r'Increases your Shadow damage by (\d+)%', body).group(1))
        out['hpRegen'] = int(re.search(r'Voidwalker: Restores (\d+)% of total Health', body).group(1))
        out['manaRegen'] = int(re.search(r'Felhunter: Restores (\d+)% of total Mana', body).group(1))
        out['period'] = int(re.search(r'Health every (\d+) sec', body).group(1))
        out['secs'] = int(re.search(r'lasts (\d+) min', body).group(1)) * 60  # the effect's own duration, 30 min
    elif skill == 'soullink':
        out['share'] = int(re.search(r'(\d+)% of all damage taken by the caster', body).group(1))
        out['dmg'] = int(re.search(r'inflict (\d+)% more damage', body).group(1))
    return out


# ---- Mage (STAT-01 E7, mage PR) ----
# What a mage rank's tooltip says beyond its tooltip mode (the game applies it in script-05/226-mage-classic.js):
#   slow / secs   % movement speed and seconds of a chill or daze (Frostbolt, Cone of Cold, Blast Wave);   secs  Frost Nova's freeze,
#   Arcane Power, Ice Block, Evocation;   armor / frostRes  Frost and Ice Armor;   resist  Mage Armor's resistance to all magic and
#   castRegen its % of mana regeneration while casting;   int  Arcane Intellect;   pct  Arcane Power's % more damage and mana,
#   Combustion's % crit per Fire hit and Evocation's % more mana regeneration;   crits  Combustion's critical strikes;
#   over / dur   Blizzard: damage a second ("[N * 8 * (1)] Frost damage over 8 sec") and its seconds.
# Part 2: secs  Polymorph's seconds, Counterspell's school lockout, Mana Shield's and the wards' duration;   restore  a mana gem's
#   mana ("restore X to Y mana");   drain  Mana Shield's mana per point of damage absorbed;   school  what a shield absorbs
#   (Mana Shield: physical, the wards: fire / frost);   taken / heal  Amplify and Dampen Magic: spell damage and healing taken
#   (Amplify: more, Dampen: less).
MAGE_TALENTS = ROOT / 'scripts' / 'data' / 'classic-mage-talents.json'
MAGE_NUMBERS = {'frostbolt', 'cone', 'blastwave', 'frostnova', 'frostarmor', 'icearmor', 'magearmor', 'arcint', 'arcpower', 'combustion',
                'iceblock', 'evocation', 'blizzard', 'polymorph', 'counterspell', 'manaagate', 'manajade', 'manacitrine', 'manaruby',
                'manashield', 'fireward', 'frostward', 'amplifymagic', 'dampenmagic'}


def mage_numbers(skill, text):
    body = text.split('Requires level', 1)[-1] if 'Requires level' in text else text
    out = {}
    num = lambda pattern: tooltip_number(re.search(pattern, body))
    if skill in ('frostbolt', 'cone'):
        m = re.search(r'(?:slowing movement speed|are slowed) by (\d+)% for (\d+) sec', body)
        out['slow'], out['secs'] = int(m.group(1)), int(m.group(2))
    elif skill == 'blastwave':
        out['slow'], out['secs'] = 50, int(re.search(r'dazing them for (\d+) sec', body).group(1))  # Dazed: movement speed -50% (Classic)
    elif skill == 'frostnova':
        out['secs'] = int(re.search(r'for up to (\d+) sec', body).group(1))
    elif skill in ('frostarmor', 'icearmor'):
        out['armor'] = num(r'Armor by ' + NUM)
        if 'frost resistance' in body:
            out['frostRes'] = num(r'frost resistance by ' + NUM)
    elif skill == 'magearmor':
        out['resist'] = num(r'resistance to all magic by ' + NUM)
        out['castRegen'] = int(re.search(r'allows (\d+)% of your mana regeneration', body).group(1))
    elif skill == 'arcint':
        out['int'] = num(r'Intellect by ' + NUM)
    elif skill == 'arcpower':
        out['pct'] = int(re.search(r'deal (\d+)% more damage', body).group(1))
        out['secs'] = int(re.search(r'lasts (\d+) sec', body).group(1))
    elif skill == 'combustion':
        out['pct'] = int(re.search(r'Fire damage spells by (\d+)%', body).group(1))
        out['crits'] = int(re.search(r'caused (\d+) critical strikes', body).group(1))
    elif skill == 'iceblock':
        out['secs'] = int(re.search(r'for (\d+) sec', body).group(1))
    elif skill == 'evocation':
        out['pct'] = int(re.search(r'increased by (\d+)%', body).group(1))
        out['secs'] = int(re.search(r'Lasts (\d+) sec', body).group(1))
    elif skill == 'blizzard':
        m = re.search(r'\[' + NUM + r' \* (\d+) \* \(1\)\] Frost damage over (\d+) sec', body)
        out['over'] = dict(tooltip_number(m), ticks=int(m.group(7)))
        out['dur'] = float(m.group(8))
    elif skill in ('polymorph', 'counterspell'):
        out['secs'] = int(re.search(r'for (?:up to )?(\d+) sec', body).group(1))
    elif skill in ('manaagate', 'manajade', 'manacitrine', 'manaruby'):
        out['restore'] = spell_range(re.search(r'restore (.*?) mana', body).group(1))[0]
    elif skill in ('manashield', 'fireward', 'frostward'):
        m = re.search(r'Absorbs ' + NUM + r' (Physical|Fire|Frost) damage', body, re.I)
        out['school'] = {'physical': 'phys', 'fire': 'fire', 'frost': 'frost'}[m.group(7).lower()]
        lasts = re.search(r'Lasts (\d+) (sec|min)', body)
        out['secs'] = int(lasts.group(1)) * (60 if lasts.group(2) == 'min' else 1)
        if skill == 'manashield':
            out['drain'] = int(re.search(r'Drains (\d+) mana per damage', body).group(1))
    elif skill in ('amplifymagic', 'dampenmagic'):
        out['taken'] = tooltip_number(re.search(r'damage taken from spells by up to ' + NUM, body))
        out['heal'] = tooltip_number(re.search(r'healing spells by up to ' + NUM, body))
    return out


# ---- Druid (STAT-01 E7, druid PR) ----
# What a druid rank's tooltip says beyond its tooltip mode (the game applies it in script-05/223-druid-classic.js):
#   armor / stats / resist  Mark of the Wild: armor, all attributes, all resistances;   thorns  Nature damage to an attacker per hit;
#   armor    armor Faerie Fire takes away;   secs  the effect's seconds;   chance  % to root an attacker (Nature's Grasp; roots: rank);
#   pct      % more mana regeneration (Innervate);   reduce  % less physical damage (Barkskin), slower  seconds added to a cast;
#   miss     % less chance to hit (Insect Swarm);   haste  % longer time between attacks (Hurricane);
#   itemArmor / crit  Moonkin Form: % more armor from items, % spell crit of the party;   rejuv / regrowth  seconds Swiftmend turns into healing.
DRUID_TALENTS = ROOT / 'scripts' / 'data' / 'classic-druid-talents.json'
DRUID_NUMBERS = {'motw', 'thorns', 'faeriefire', 'hibernate', 'natgrasp', 'innervate', 'barkskin', 'insectswarm', 'hurricane', 'moonkin', 'swiftmend', 'abolishpoison'}


def druid_numbers(skill, text):
    body = text.split('Requires level', 1)[-1] if 'Requires level' in text else text
    out = {}
    num = lambda pattern: int(re.search(pattern, body).group(1))
    if skill == 'motw':
        out['armor'] = num(r'armor by (\d+)')
        if 'all attributes' in body:
            out['stats'] = num(r'all attributes by (\d+)')
        if 'all resistances' in body:
            out['resist'] = num(r'all resistances by (\d+)')
    elif skill == 'thorns':
        out['thorns'] = num(r'causing (\d+) Nature damage')
    elif skill == 'faeriefire':
        out['armor'], out['secs'] = num(r'armor of the target by (\d+)'), num(r'for (\d+) sec')
    elif skill == 'hibernate':
        out['secs'] = num(r'for up to (\d+) sec')
    elif skill == 'natgrasp':
        out['chance'], out['roots'], out['secs'] = num(r'(\d+)% chance'), num(r'Entangling Roots \(Rank (\d+)\)'), num(r'Lasts (\d+) sec')
    elif skill == 'innervate':
        out['pct'], out['secs'] = num(r'regeneration by (\d+)%'), num(r'Lasts (\d+) sec')
    elif skill == 'barkskin':
        out['reduce'], out['slower'], out['secs'] = num(r'reduced by (\d+)%'), num(r'take (\d+) sec longer'), num(r'Lasts (\d+) sec')
    elif skill == 'insectswarm':
        out['miss'] = num(r'chance to hit by (\d+)%')
    elif skill == 'hurricane':
        out['haste'] = num(r'time between attacks(?: of enemies)? by (\d+)%')
    elif skill == 'moonkin':
        out['itemArmor'], out['crit'] = num(r'items is increased by (\d+)%'), num(r'chance increased by (\d+)%')
    elif skill == 'swiftmend':
        out['rejuv'], out['regrowth'] = num(r'(\d+) sec\. of Rejuvenation'), num(r'(\d+) sec\. of Regrowth')
    elif skill == 'abolishpoison':
        out['secs'] = num(r'for (\d+) sec')
    return out


# ---- Priest and paladin: buffs, seals and shields on the numbers of their ranks (the game applies them in 225 and 227) ----
#   sta / spi / armor / ap / mp5  what a buff gives (stamina, spirit, armor, attack power, mana per 5 sec);   pct  %;   secs  seconds;
#   reduce / block  Blessing of Sanctuary: damage off every hit, Holy damage to the blocked attacker;   hl / fl  Blessing of Light;
#   swing    Seal of Righteousness: Holy damage added to a swing, fast weapon .. slow weapon;   heal / gain  what a seal's proc gives (health, mana);
#   jheal / jmana / jholy / judge / judgeStun  what the seal's judgement does;   dmg / charges / chance  Holy Shield, Retribution Aura;
#   share    damage per hit Blessing of Sacrifice moves to the paladin;   ward  health one use of the Lightwell restores over secs.
HOLY_PATTERNS = {
    'pwf': {'sta': r'Stamina by (\d+)'}, 'divinespirit': {'spi': r'Spirit by (\d+)'}, 'innerfire': {'armor': r'armor by (\d+)'},
    'powerinf': {'pct': r'healing by (\d+)%', 'secs': r'Lasts (\d+) sec'}, 'lightwell': {'ward': r'restore (\d+) health', 'secs': r'health over (\d+) sec'},
    'devotion': {'armor': r'Gives (\d+) additional armor'}, 'retaura': {'dmg': r'Causes (\d+) Holy damage'},
    'bmight': {'ap': r'attack power by (\d+)'}, 'bwisdom': {'mp5': r'restoring (\d+) mana every 5'}, 'bkings': {'pct': r'total stats by (\d+)%'},
    'bsanct': {'reduce': r'sources by up to (\d+)', 'block': r'will take (\d+) Holy'}, 'bsacrifice': {'share': r'transfering (\d+) damage', 'secs': r'Lasts (\d+) sec'},
    'blight': {'hl': r'Holy Light spells used on the target by up to (\d+)', 'fl': r'Flash of Light spells used on the target by up to (\d+)'},
    'seallight': {'heal': r'heal the Paladin for (\d+)', 'jheal': r'healing the attacker for (\d+)'},
    'sealwisdom': {'gain': r"restore (\d+) of the Paladin's mana", 'jmana': r'restore (\d+) mana to the attacker'},
    'sealcrusader': {'ap': r'granting ' + NUM + r' melee attack power', 'jholy': r'Holy damage taken by up to (\d+)'},
    'seal': {'pct': r'equal to (\d+)% of normal weapon'},
    'holyshield': {'chance': r'chance to block by (\d+)%', 'secs': r'% for (\d+) sec', 'dmg': r'deals (\d+) Holy', 'charges': r'(\d+) charges'},
    'crusader': {},
    'manaburn': {},  # Mana Burn: drain - mana burnt (0.5 Shadow damage for each)
}
HOLY_NUMBERS = set(HOLY_PATTERNS)


def holy_numbers(skill, text):
    out = {}
    for key, pattern in HOLY_PATTERNS[skill].items():
        m = re.search(pattern, text)
        if not m:
            raise SystemExit(f'tooltip of {skill}: no {key}: {text[:240]}')
        out[key] = tooltip_number(m) if len(m.groups()) == 6 else int(m.group(1))
    if skill == 'crusader':
        out['swing'] = spell_range(text)[0]
    if skill == 'manaburn':
        out['drain'] = spell_range(text)[0]
    if skill == 'seal':
        a, b = spell_range(text.split('Unleashing', 1)[1]), spell_range(re.split(r'Holy damage, ', text.split('Unleashing', 1)[1], maxsplit=1)[1])
        out['judge'], out['judgeStun'] = a[0], b[0]
    return out


# ---- Hunter (STAT-01 E7, hunter PR) ----
# Ranks of the hunter's skills: rank 1 of a talent (Talent table, scripts/data/classic-hunter-talents.json) or the trainer ranks of
# MaNGOS Zero npc_trainer (scripts/data/classic-class-trainers.json: teaching spell -> learned spell, reqlevel), Revive Pet from the
# hunter's class quest (scripts/data/classic-quest-spell-tooltips.json). Level is the trainer's (a talent rank 1: level 1, like every
# talent skill); mana, cooldown and cast time from the rank's Wowhead Classic tooltip; the numbers from the rank's client effects
# (SpellEffect amount = EffectBasePoints + 1, scripts/data/classic-class-spell-misc.json) or, for traps and Wyvern Sting whose damage
# lives in a game object's spell, from the tooltip text. Every rank has secs: its SpellDuration (an aura's own duration) when it has one.
#   bonus  weapon damage plus N (121 normalized: Aimed Shot, Multi-Shot; 58 the weapon's own speed: Raptor Strike) and weapon;
#   hit    N damage without the weapon (2: Mongoose Bite, Wing Clip, Counterattack);   threat  SPELL_EFFECT_THREAT (63) N;
#   rap    ranged attack power given (124: Aspect of the Hawk) or against the target (127: Hunter's Mark);   ap  melee attack power (99);
#   dodge / parry  % (49 / 47);   haste  ranged attack speed % (140: Rapid Fire);   pct  % (Bestial Wrath damage 61, Scatter Shot weapon 31);
#   tick + period  amount per tick (Volley 27/3, Mend Pet 8);   health  % a revived pet comes back with (109);
#   over   total over secs (Immolation Trap, Explosive Trap, Wyvern Sting from the tooltip);  min/max  Explosive Trap's blast;
#   stun   seconds of the stun a talent's triggered spell gives (Intimidation 24394).
HUNTER_TALENTS = ROOT / 'scripts' / 'data' / 'classic-hunter-talents.json'
QUEST_TOOLTIPS = ROOT / 'scripts' / 'data' / 'classic-quest-spell-tooltips.json'
CLASS_TOOLTIPS = ROOT / 'scripts' / 'data' / 'classic-class-spell-tooltips.json'
HUNTER_SPELLS = {  # game skill: (Classic name, rank 1 when it is not taught by the trainer)
    'raptor': ('Raptor Strike', 2973), 'steady': ('Concussive Shot', None), 'aimed': ('Aimed Shot', 19434), 'multishot': ('Multi-Shot', None),
    'wingclip': ('Wing Clip', None), 'mongoose': ('Mongoose Bite', None), 'huntersmark': ("Hunter's Mark", None), 'hawk': ('Aspect of the Hawk', None),
    'monkey': ('Aspect of the Monkey', None), 'mendpet': ('Mend Pet', None), 'scarebeast': ('Scare Beast', None), 'immotrap': ('Immolation Trap', None),
    'freezetrap': ('Freezing Trap', None), 'frosttrap': ('Frost Trap', None), 'explotrap': ('Explosive Trap', None), 'disengage': ('Disengage', None), 'rapidfire': ('Rapid Fire', None),
    'feign': ('Feign Death', None), 'volley': ('Volley', None), 'counterattack': ('Counterattack', 19306), 'wyvern': ('Wyvern Sting', 19386),
    'trueshot': ('Trueshot Aura', 19506), 'intimidation': ('Intimidation', 19577), 'bwrath': ('Bestial Wrath', 19574), 'scatter': ('Scatter Shot', 19503),
    'deterrence': ('Deterrence', 19263), 'revivepet': ('Revive Pet', 982),
    # owner 2026-12-17: Scorpid Sting (for PvP later), Distracting Shot, Aspect of the Wild, Aspect of the Cheetah (map walking)
    'scorpid': ('Scorpid Sting', None), 'distract': ('Distracting Shot', None), 'wild': ('Aspect of the Wild', None), 'cheetah': ('Aspect of the Cheetah', None),
}
TRIGGERED_STUN = {19577: 24394}  # Intimidation: the pet's next hit stuns (24394: threat and a 3 s stun)


def flat(n):
    """A constant amount in the tooltip-number shape CLASSIC.rankAmount reads."""
    return {'base': n, 'perLevel': 0, 'from': 0, 'to': 0, 'up': False}


def hunter_numbers(skill, sid, misc, text):
    """The numbers of one hunter rank (see HUNTER_SPELLS above)."""
    out, m = {}, misc[str(sid)]
    if m['durationMs'] > 0:
        out['secs'] = m['durationMs'] / 1000
    for e in m['effects']:
        kind, aura, lo = int(e['Effect']), int(e['EffectAura']), int(e['EffectBasePoints']) + 1
        if kind in (121, 58):
            out['bonus'], out['weapon'] = flat(lo), 'normalized' if kind == 121 else 'real'
        elif kind == 2:
            out['hit'] = {'min': flat(lo), 'max': flat(int(e['EffectBasePoints']) + max(1, int(e['EffectDieSides'])))}
        elif kind == 63:
            out['threat'] = lo
        elif kind == 109:
            out['health'] = lo
        elif kind == 31:
            out['pct'] = lo
        elif kind in (6, 35, 27):
            if aura == 124 and kind == 6 and int(e['EffectDieSides']) == 0:
                continue  # Trueshot Aura's third effect: no amount of its own (the party's 50 is in the two area auras, 35)
            if aura in (124, 127):
                out['rap'] = lo
            elif aura == 99:
                out['ap'] = lo
            elif aura == 49:
                out['dodge'] = lo
            elif aura == 47:
                out['parry'] = lo
            elif aura == 140:
                out['haste'] = lo
            elif aura == 61:
                out['pct'] = lo
            elif aura == 29 and kind == 6:
                out['stat'] = -lo  # Scorpid Sting: Strength and Agility minus N
            elif aura == 31:
                out['speed'] = lo  # Aspect of the Cheetah: +N% movement speed
            elif aura in (3, 8) and int(e['EffectAuraPeriod']):
                out['tick'], out['period'] = lo, int(e['EffectAuraPeriod']) / 1000
    if sid in TRIGGERED_STUN:
        t = misc[str(TRIGGERED_STUN[sid])]
        out['stun'] = t['durationMs'] / 1000
        out['threat'] = next(int(e['EffectBasePoints']) + 1 for e in t['effects'] if e['Effect'] == '63')
    body = text.split('Requires level', 1)[-1]
    if skill in ('immotrap', 'explotrap', 'wyvern'):
        o = re.search(NUM + r' (?:additional )?(?:Fire|Nature) damage over (\d+) sec', body)
        out['over'], out['overSecs'] = tooltip_number(o), int(o.group(7))
    if skill == 'explotrap':
        r = spell_range(body)
        out['min'], out['max'] = r[0]['min'], r[0]['max']
    if skill in ('freezetrap', 'scarebeast'):
        f = re.search(r'for up to (\d+) sec', body)
        out['secs'] = int(f.group(1))
    if skill == 'wyvern':
        out['secs'] = int(re.search(r'to sleep for (\d+) sec', body).group(1))
    if skill == 'wild':  # area aura: Nature resistance of the hunter and party members within 30 yd
        out['resist'] = int(re.search(r'Nature resistance by (\d+)', body).group(1))
    if skill == 'frosttrap':  # an ice slick for N sec: every enemy in it is slowed by P% (movement only)
        f = re.search(r'ice slick around itself for (\d+) sec.*slowed by (\d+)%', body)
        out['secs'], out['slow'] = int(f.group(1)), int(f.group(2))
    return out


def build_hunter_spells():
    """{skill: {name, mode: 'hunter', ranks: [{level, mana | manaPct, cd, cast, rank, spell, ...numbers}]}}."""
    trainers = json.loads(CLASS_TRAINERS_DATA.read_text(encoding='utf-8'))
    misc = json.loads(PET_SPELL_MISC.read_text(encoding='utf-8'))['spells']
    tips = {}
    for path in (SPELL_TOOLTIPS, CLASS_TOOLTIPS, QUEST_TOOLTIPS):
        tips.update(json.loads(path.read_text(encoding='utf-8'))['spells'])
    for t in json.loads(HUNTER_TALENTS.read_text(encoding='utf-8'))['talents']:
        tips.setdefault(str(t['ranks'][0]['spell']), {'name': t['name'], 'text': t['ranks'][0]['text']})
    quest = json.loads(QUEST_TOOLTIPS.read_text(encoding='utf-8'))['spells']
    taught = {}
    for teach, level in trainers['trainers']['hunter'].items():
        sid = trainers['teach'][teach]
        if str(sid) not in tips:
            continue  # Dual Wield, Mail: a skill, not a spell of the game
        taught.setdefault(tips[str(sid)]['name'], []).append((level, sid))
    out = {}
    for skill, (name, first) in HUNTER_SPELLS.items():
        chain = ([(1, first)] if first else []) + sorted(taught.get(name, []))
        ranks = []
        for i, (level, sid) in enumerate(chain, 1):
            tip = tips[str(sid)]
            if tip['name'] != name:
                raise SystemExit(f'{skill}: spell {sid} is {tip["name"]}, not {name}')
            text = classic_text(tooltip_text(tip['text']))
            r = spell_rank({'text': text}, 'cost')
            r = dict(r, level=r['level'] if str(sid) in quest else level, rank=i, spell=sid)  # a quest spell: its tooltip's level
            r.update(hunter_numbers(skill, sid, misc, text))
            ranks.append(r)
        if not ranks or any(a['level'] >= b['level'] for a, b in zip(ranks, ranks[1:])):
            raise SystemExit(f'{skill}: ranks not in level order: {chain}')
        out[skill] = {'name': name, 'mode': 'hunter', 'ranks': ranks}
    return out


# ---- Rogue (STAT-01 E7, rogue PR) ----
# Ranks of the rogue's skills, as the hunter's above: rank 1 from the Talent table (scripts/data/classic-rogue-talents.json) or known at
# level 1 (Sinister Strike, Eviscerate), the rest from the trainer (MaNGOS Zero npc_trainer); Instant Poison rank 1 is the class quest
# «Poisons» (its tooltip's level 20). Energy, cooldown: the rank's Wowhead Classic tooltip. Numbers: the rank's client effects:
#   combo  combo points given (328);   bonus + weapon  weapon damage plus N (121 normalized; 17 the weapon's own speed);
#   pct    % of the weapon blow, the bonus included (31), alone: the weapon's own speed (Riposte, Ghostly Strike);
#   hit    N damage without the weapon (2);   tick + period  a bleed (3);   threat (63);   dodge % (49);   haste % (138);   run % (31);
#   taken  physical damage taken +N (14: Hemorrhage) and charges;   regen  energy regeneration +% (110: Adrenaline Rush).
# Finishing moves give points[combo points - 1] from the tooltip («N points: ...»), checked against the client effect of one point.
# A poison (Effect 24, an item): chance per strike and what it does, from the tooltip of the spell that makes it; stacks up to N.
ROGUE_TALENTS = ROOT / 'scripts' / 'data' / 'classic-rogue-talents.json'
ROGUE_SPELLS = {  # game skill: (Classic name, rank 1 when it is not taught by the trainer)
    'sinister': ('Sinister Strike', 1752), 'eviscerate': ('Eviscerate', 2098), 'stealth': ('Stealth', None), 'backstab': ('Backstab', None),
    'gouge': ('Gouge', None), 'evasion': ('Evasion', None), 'sprint': ('Sprint', None), 'sliceanddice': ('Slice and Dice', None), 'sap': ('Sap', None),
    'kick': ('Kick', None), 'garrote': ('Garrote', None), 'exposearmor': ('Expose Armor', None), 'feint': ('Feint', None), 'ambush': ('Ambush', None),
    'rupture': ('Rupture', None), 'vanish': ('Vanish', None), 'cheapshot': ('Cheap Shot', None), 'kidneyshot': ('Kidney Shot', None), 'blind': ('Blind', None),
    'instantpoison': ('Instant Poison', 8681), 'deadlypoison': ('Deadly Poison', None), 'cripplingpoison': ('Crippling Poison', None),
    'mindpoison': ('Mind-numbing Poison', None), 'woundpoison': ('Wound Poison', None),
    'riposte': ('Riposte', 14251), 'flurry': ('Blade Flurry', 13877), 'adrenaline': ('Adrenaline Rush', 13750), 'coldblood': ('Cold Blood', 14177),
    'ghostlystrike': ('Ghostly Strike', 14278), 'preparation': ('Preparation', 14185), 'hemorrhage': ('Hemorrhage', 16511), 'premeditation': ('Premeditation', 14183),
}
ROGUE_FINISHERS = {  # what one «N points: ...» line of the tooltip says
    'eviscerate': r'(\d+)-(\d+) damage', 'rupture': r'(\d+) damage over (\d+) secs', 'sliceanddice': r'(\d+) seconds', 'exposearmor': r'(\d+) armor',
    'kidneyshot': r'(\d+) seconds?',
}
ROGUE_POISONS = {
    'instantpoison': (r'inflicts (\d+) to (\d+) Nature damage', ('min', 'max')), 'deadlypoison': (r'for (\d+) Nature damage over (\d+) sec', ('over', 'secs')),
    'cripplingpoison': (r'movement speed by (\d+)% for (\d+) sec', ('slow', 'secs')), 'mindpoison': (r'casting time by (\d+)% for (\d+) sec', ('casting', 'secs')),
    'woundpoison': (r'used on them by (\d+) for (\d+) sec', ('healing', 'secs')),
}


def rogue_numbers(skill, sid, misc, text):
    """The numbers of one rogue rank (see ROGUE_SPELLS above)."""
    out, m = {}, misc[str(sid)]
    body = text.split('Requires level', 1)[-1]
    if m['durationMs'] > 0:
        out['secs'] = m['durationMs'] / 1000
    if skill in ROGUE_POISONS:
        pattern, keys = ROGUE_POISONS[skill]
        r = re.search(pattern, body)
        out.update({k: int(v) for k, v in zip(keys, r.groups())}, chance=int(re.search(r'(\d+)% chance', body).group(1)))
        stacks = re.search(r'Stacks up to (\d+) times', body)
        if stacks:
            out['stacks'] = int(stacks.group(1))
        return out
    if skill == 'stealth':  # walking hidden on the map (script-06/305)
        out['slow'] = int(re.search(r'reduces your speed by (\d+)%', body).group(1))
    for e in m['effects']:
        kind, aura, lo = int(e['Effect']), int(e['EffectAura']), int(e['EffectBasePoints']) + 1
        if kind == 328:
            out['combo'] = lo
        elif kind in (121, 17):
            out['bonus'], out['weapon'] = lo, 'normalized' if kind == 121 else 'real'
        elif kind == 31:
            out['pct'] = lo
            out.setdefault('weapon', 'real')
        elif kind == 2 and skill not in ROGUE_FINISHERS:
            out['hit'] = lo
        elif kind == 63:
            out['threat'] = lo
        elif kind == 6 and skill not in ROGUE_FINISHERS or aura == 138:
            key = {3: 'tick', 49: 'dodge', 138: 'haste', 14: 'taken', 110: 'regen'}.get(aura) or ('run' if aura == 31 else None)
            if key:
                out[key] = lo
            if aura == 3:
                out['period'] = int(e['EffectAuraPeriod']) / 1000
    if skill in ROGUE_FINISHERS:
        points = [[int(x) for x in p] for p in re.findall(r'\d points? ?: ' + ROGUE_FINISHERS[skill], body) for p in [p if isinstance(p, tuple) else (p,)]]
        if len(points) != 5:
            raise SystemExit(f'{skill} {sid}: {len(points)} combo point lines: {body}')
        out['points'] = [p if len(p) > 1 else p[0] for p in points]
        first = m['effects'][0]
        if skill == 'rupture':
            out['period'] = int(first['EffectAuraPeriod']) / 1000
        if skill != 'exposearmor':
            out.pop('secs', None)
    if skill == 'hemorrhage':
        out['charges'] = int(re.search(r'Lasts (\d+) charges', body).group(1))
    return out


def build_rogue_spells():
    """{skill: {name, mode: 'rogue', ranks: [{level, mana: 0, energy, cd, cast, rank, spell, ...numbers}]}}."""
    trainers = json.loads(CLASS_TRAINERS_DATA.read_text(encoding='utf-8'))
    misc = json.loads(PET_SPELL_MISC.read_text(encoding='utf-8'))['spells']
    tips = {}
    for path in (RESOURCE_TOOLTIPS, SPELL_TOOLTIPS, CLASS_TOOLTIPS):
        tips.update(json.loads(path.read_text(encoding='utf-8'))['spells'])
    for t in json.loads(ROGUE_TALENTS.read_text(encoding='utf-8'))['talents']:
        tips.setdefault(str(t['ranks'][0]['spell']), {'name': t['name'], 'text': t['ranks'][0]['text']})
    taught = {}
    for teach, level in trainers['trainers']['rogue'].items():
        sid = trainers['teach'][teach]
        name = re.sub(r' (?:I|II|III|IV|V|VI)$', '', tips[str(sid)]['name'])  # Instant Poison II: a rank of its own name
        taught.setdefault(name, []).append((level, sid))
    out = {}
    for skill, (name, first) in ROGUE_SPELLS.items():
        chain = sorted(taught.get(name, []))
        if first:
            chain = [(20 if first == 8681 else 1, first)] + [c for c in chain if c[1] != first]
        ranks = []
        for i, (level, sid) in enumerate(chain, 1):
            text = classic_text(tooltip_text(tips[str(sid)]['text']))
            energy = re.search(r'(\d+) Energy', text)
            r = dict(spell_rank({'text': text}, 'cost'), level=level, energy=int(energy.group(1)) if energy else 0, rank=i, spell=sid)
            r.update(rogue_numbers(skill, sid, misc, text))
            if skill in ROGUE_POISONS:
                r['cast'] = 0  # the cast makes the vial out of combat; the strike applies it
            ranks.append(r)
        if not ranks or any(a['level'] >= b['level'] for a, b in zip(ranks, ranks[1:])):
            raise SystemExit(f'{skill}: ranks not in level order: {chain}')
        out[skill] = {'name': name, 'mode': 'rogue', 'ranks': ranks}
    return out


# ---- Druid in bear and cat form (STAT-01 E7, druid PR part 2) ----
# Ranks as the rogue's above: the trainer (MaNGOS Zero npc_trainer), rank 1 of a talent from the Talent table; Bear Form, Growl and Maul rank 1
# come with the class quest at 10. Rage, energy, mana %, cooldown: the rank's Wowhead Classic tooltip. Numbers: the rank's client effects:
#   bonus + weapon + pct  (blow of the form + N) x pct (58, 31);   hit  N damage without it (2);   tick + period  a bleed (3);   combo (328);
#   stun  seconds (12);   threat  (63);   dmg  damage done +N (13: Tiger's Fury);   armor  Faerie Fire (22);   gain  rage over secs (24).
# From the tooltip: a form's ap, health, itemArmor (its passive spell: 1178, 9635, 3025); Demoralizing Roar's ap; Enrage's armor cut by form; Pounce's
# bleed; Frenzied Regeneration's heal per rage; finishing moves' points; Ferocious Bite's damage per extra energy; Feral Charge's seconds.
# flatThreat: World/Setup/FullDB/spell_threat.sql of MaNGOS Zero (COMMIT above); a rank it does not list has the value of rank 1
# (SpellMgr::LoadSpellThreats). modThreat: SPELL_AURA_MOD_THREAT of the form's passive spell (21178 bear and dire bear, 3025 cat).
FERAL_SPELLS = {  # game skill: (Classic name, rank 1 when it is not taught by the trainer: spell, level)
    'bearform': ('Bear Form', (5487, 10)), 'roar': ('Growl', (6795, 10)), 'maul': ('Maul', (6807, 10)), 'demoroar': ('Demoralizing Roar', None),
    'bearenrage': ('Enrage', None), 'bash': ('Bash', None), 'swipe': ('Swipe', None), 'challroar': ('Challenging Roar', None),
    'regen': ('Frenzied Regeneration', None), 'direbear': ('Dire Bear Form', None), 'bearcharge': ('Feral Charge', (16979, 1)),
    'catform': ('Cat Form', None), 'prowl': ('Prowl', None), 'claw': ('Claw', None), 'rip': ('Rip', None), 'shred': ('Shred', None),
    'rake': ('Rake', None), 'tigersfury': ("Tiger's Fury", None), 'cower': ('Cower', None), 'ravage': ('Ravage', None), 'bite': ('Ferocious Bite', None),
    'pounce': ('Pounce', None), 'feralfire': ('Faerie Fire (Feral)', (16857, 1)),
}
FERAL_THREAT = {6807: 59, 6809: 89, 8972: 118, 9745: 148, 9880: 178, 9881: 207, 99: 15, 1735: 25, 9490: 29, 9747: 36, 9898: 42, 16857: 108}
FERAL_FORM_THREAT = {'bearform': 30, 'direbear': 30, 'catform': -29}


def feral_numbers(skill, sid, misc, text):
    """The numbers of one rank of a bear or cat skill (see FERAL_SPELLS above)."""
    out, m = {}, misc[str(sid)]
    body = text.split('Requires level', 1)[-1] if 'Requires level' in text else text
    num = lambda pattern: float(re.search(pattern, body).group(1))
    whole = lambda n: int(n) if n == int(n) else n
    if m['durationMs'] > 0:
        out['secs'] = m['durationMs'] / 1000
    if skill in FERAL_FORM_THREAT:
        out['ap'] = tooltip_number(re.search(r'attack power by ' + NUM, body))
        out['modThreat'] = FERAL_FORM_THREAT[skill]
        if skill != 'catform':
            out['itemArmor'], out['health'] = int(num(r'items by (\d+)%')), tooltip_number(re.search(r'health by ' + NUM, body))
        return out
    for e in m['effects']:
        kind, aura, lo = int(e['Effect']), int(e['EffectAura']), int(e['EffectBasePoints']) + 1
        if kind == 328:
            out['combo'] = max(1, lo)
        elif kind == 58:
            out['bonus'], out['weapon'] = lo, 'real'
        elif kind == 31:
            out['pct'] = lo
        elif kind == 63:
            out['threat'] = lo
        elif kind == 2 and skill != 'bite':
            out['hit'] = lo
        elif kind == 6 and skill != 'rip':
            key = {3: 'tick', 13: 'dmg', 24: 'gain'}.get(aura)
            if key:
                out[key] = lo
            if aura == 3:
                out['period'] = int(e['EffectAuraPeriod']) / 1000
            if aura == 12:
                out['stun'] = out['secs']
    if skill == 'demoroar':
        out['ap'] = tooltip_number(re.search(r'attack power by ' + NUM, body))
    elif skill == 'bearenrage':
        out['cut'], out['cutDire'] = int(num(r'armor by (\d+)% in Bear Form')), int(num(r'and (\d+)% in Dire Bear Form'))
    elif skill == 'swipe':
        out['targets'] = int(num(r'Swipe (\d+) nearby'))
    elif skill == 'regen':
        out['perSec'], out['heal'] = int(num(r'up to (\d+) rage per second')), int(num(r'converted into (\d+) health'))
    elif skill == 'pounce':
        out['over'], out['dur'] = int(num(r'causing (\d+) damage over')), int(num(r'damage over (\d+) sec'))
    elif skill == 'bearcharge':
        out['secs'] = num(r'for (\d+) sec')
    elif skill == 'feralfire':
        out['armor'] = int(num(r'armor of the target by (\d+)'))
    elif skill == 'rip':
        ticks, first = [(int(a), int(b)) for a, b in re.findall(r'\[(\d+) \* 1 \* \((\d+)\)\]', body)], m['effects'][0]
        if len(ticks) != 5 or ticks[0][0] * int(first['EffectAuraPeriod']) != m['durationMs']:
            raise SystemExit(f'rip {sid}: {ticks}')
        out['points'], out['period'] = [a * b for a, b in ticks], int(first['EffectAuraPeriod']) / 1000
    elif skill == 'bite':
        out['points'] = [[int(a), int(b)] for a, b in re.findall(r'\d points? ?: (\d+)-(\d+) damage', body)]
        out['perEnergy'] = whole(num(r'extra point of energy into ([\d.]+) additional'))
        if len(out['points']) != 5:
            raise SystemExit(f'bite {sid}: {body}')
    return out


def build_feral_spells():
    """{skill: {name, mode: 'feral', ranks: [{level, mana, manaPct, rage or energy, cd, cast, rank, spell, ...numbers}]}}."""
    trainers = json.loads(CLASS_TRAINERS_DATA.read_text(encoding='utf-8'))
    misc = json.loads(PET_SPELL_MISC.read_text(encoding='utf-8'))['spells']
    tips = {}
    for path in (RESOURCE_TOOLTIPS, SPELL_TOOLTIPS, CLASS_TOOLTIPS, QUEST_TOOLTIPS):
        tips.update(json.loads(path.read_text(encoding='utf-8'))['spells'])
    for t in json.loads(DRUID_TALENTS.read_text(encoding='utf-8'))['talents']:
        tips.setdefault(str(t['ranks'][0]['spell']), {'name': t['name'], 'text': t['ranks'][0]['text']})
    taught = {}
    for teach, level in trainers['trainers']['druid'].items():
        sid = trainers['teach'][teach]
        taught.setdefault(tips[str(sid)]['name'], []).append((level, sid))
    out = {}
    for skill, (name, first) in FERAL_SPELLS.items():
        chain = sorted(taught.get(name, []))
        if first:
            chain = [(first[1], first[0])] + [c for c in chain if c[1] != first[0]]
        ranks, threat = [], FERAL_THREAT.get(chain[0][1])
        for i, (level, sid) in enumerate(chain, 1):
            text = classic_text(tooltip_text(tips[str(sid)]['text']))
            r = dict(spell_rank({'text': text}, 'cost'), level=level, rank=i, spell=sid)
            for power in ('Rage', 'Energy'):
                cost = re.search(r'(?<![-\d])(\d+) ' + power + r'\b', text.split('Requires', 1)[0])
                if cost:
                    r[power.lower()] = int(cost.group(1))
            r.update(feral_numbers(skill, sid, misc, text))
            if threat:
                r['flatThreat'] = FERAL_THREAT.get(sid, threat)
            ranks.append(r)
        if not ranks or any(a['level'] >= b['level'] for a, b in zip(ranks, ranks[1:])):
            raise SystemExit(f'{skill}: ranks not in level order: {chain}')
        out[skill] = {'name': name, 'mode': 'feral', 'ranks': ranks}
    return out


# Rage and energy abilities (owner 2026-12-13, 6 s turn budget, tail Х16): their Classic cooldown and cast time in seconds, from the
# Wowhead Classic tooltip of rank 1 (cooldowns are the same for every rank). Game skill -> Classic spell id. The rogue's: ROGUE_SPELLS, the druid's: FERAL_SPELLS.
RESOURCE_SPELLS = {
    # warrior
    'charge': 100, 'heroicstrike': 78, 'revenge': 6572, 'shieldslam': 23922, 'taunt': 355, 'thunder': 6343, 'wall': 871, 'mortal': 12294,
    'slam': 1464, 'rend': 772, 'cleave': 845, 'execute': 5308, 'bloodthirst': 23881, 'whirlwind': 1680, 'deathwish': 12328,
    'shieldblock': 2565, 'concussion': 12809, 'laststand': 12975, 'piercinghowl': 12323, 'hamstring': 1715, 'bloodrage': 2687,
    'sunder': 7386, 'overpower': 7384, 'demoshout': 1160, 'mockingblow': 694, 'disarm': 676, 'retaliation': 20230, 'intimshout': 5246,
    'challshout': 1161, 'shieldbash': 72, 'intercept': 20252, 'berserkerrage': 18499, 'pummel': 6552, 'recklessness': 1719, 'battleshout': 6673,
}


# The active racials (script-05/090): cooldown and cast time like the abilities above. The human one is not Classic (docs/PLAN.md).
RACE_SPELLS = {'r_stoneform': 20594, 'r_escape': 20589, 'r_meld': 20580}


# STAT-01 E4 (warrior ranks): a rage ability's ranks are its rank 1 (RESOURCE_SPELLS) and the spells of the same name the class
# trainer teaches (MaNGOS Zero npc_trainer; the trainer's row holds the teaching spell, which learns the rank through its
# SPELL_EFFECT_LEARN_SPELL: scripts/data/classic-trainer-teach.json from the Classic Era client's SpellEffect table on wago.tools).
# Ander Germaine of Stormwind (914) teaches the same 99 spells as every full warrior trainer of the pinned database.
CLASS_TRAINERS = {'warrior': 914}
# What the rank's tooltip gives (the game applies it in script-05, 120 rankHit):
#   bonus    weapon damage plus N ("increases melee damage by N", "weapon damage plus N");   hit   N or "X to Y" damage without the weapon;
#   over     N damage over T sec (a bleed);   execute   N damage plus M per extra point of rage;   apct   N% of the attack power;
#   armor    armor removed per application (Sunder Armor);   charge   rage generated;   ap   melee attack power given or taken (shouts);
#   cost     level and rage only.
# Every rank also gets secs: its duration in seconds from the client's SpellMisc/SpellDuration (snapshot WARRIOR_SPELL_MISC), or of the
# spell it triggers (Charge Stun, Bloodrage); none when the spell has no duration of its own.
# A rank that strikes with the weapon gets weapon: 'real' for SPELL_EFFECT_WEAPON_DAMAGE_NOSCHOOL (17, the weapon's own speed: Heroic Strike,
# Cleave, Slam) or 'normalized' for SPELL_EFFECT_NORMALIZED_WEAPON_DMG (121: Mortal Strike, Overpower, Whirlwind), from the same snapshot.
WEAPON_EFFECTS = {17: 'real', 121: 'normalized'}  # SpellEffect.Effect of a weapon blow
RAGE_CHAINS = {
    'heroicstrike': 'bonus', 'cleave': 'bonus', 'slam': 'bonus', 'mortal': 'bonus', 'overpower': 'bonus',
    'revenge': 'hit', 'shieldslam': 'hit', 'thunder': 'hit', 'hamstring': 'hit', 'intercept': 'hit', 'shieldbash': 'hit', 'pummel': 'hit',
    'mockingblow': 'hit', 'rend': 'over', 'execute': 'execute', 'bloodthirst': 'apct', 'sunder': 'armor', 'charge': 'charge',
    'taunt': 'cost', 'wall': 'cost', 'whirlwind': 'cost', 'deathwish': 'cost', 'shieldblock': 'cost', 'concussion': 'cost', 'laststand': 'cost',
    'piercinghowl': 'cost', 'bloodrage': 'cost', 'demoshout': 'ap', 'battleshout': 'ap', 'disarm': 'cost', 'retaliation': 'cost', 'intimshout': 'cost',
    'challshout': 'cost', 'berserkerrage': 'cost', 'recklessness': 'cost',
}
SEASON = re.compile(r'\[\s*S03 - [^\]]*\]')  # Season of Discovery overrides Wowhead's Classic tooltip shows in brackets
SEASON_SPLIT = re.compile(r'\[\s*S03 - [^\]]*? / ([^\]]*)\]')  # "[ S03 … : SoD text / Classic text]": the Classic text stays


def classic_text(text):
    """A tooltip text without the Season of Discovery notes; where a note replaces the Classic words, they stay."""
    return SEASON.sub('', SEASON_SPLIT.sub(r'\1', text))


def trainer_spells(texts, entry):
    """{teaching spell: trainer level} of one trainer (npc_trainer)."""
    return {int(r['spell']): int(r['reqlevel']) for r in sql_rows(texts['npc_trainer'], 'npc_trainer') if int(r['entry']) == entry}


def read_teach(path, ids):
    """{teaching spell: learned spell} from SPELL_EFFECT_LEARN_SPELL (36) rows of SpellEffect (refresh only). The table is
    downloaded first with curl: curl -o SpellEffect.csv '<TEACH_URL>' (wago.tools refuses Python's own downloader)."""
    import csv
    with open(path, encoding='utf-8', newline='') as f:
        out = {int(r['SpellID']): int(r['EffectTriggerSpell']) for r in csv.DictReader(f) if r['Effect'] == '36' and int(r['SpellID']) in ids}
    return {str(k): out[k] for k in sorted(out)}


def resource_chains(texts, teach_csv=None):
    """{class: {learned spell: trainer level}} of the class trainers; teach_csv: a downloaded SpellEffect table to refresh the snapshot."""
    taught = {cls: trainer_spells(texts, entry) for cls, entry in CLASS_TRAINERS.items()}
    ids = {sid for spells in taught.values() for sid in spells}
    if teach_csv:
        TRAINER_TEACH.write_text(json.dumps({'source': TEACH_URL, 'about': 'SpellEffect rows with Effect 36 (SPELL_EFFECT_LEARN_SPELL): teaching spell of npc_trainer -> the spell it teaches',
                                             'fetched': time.strftime('%Y-%m-%d'), 'teach': read_teach(teach_csv, ids)}, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    teach = json.loads(TRAINER_TEACH.read_text(encoding='utf-8'))['teach']
    missing = sorted(i for i in ids if str(i) not in teach)
    if missing:
        raise SystemExit(f'{TRAINER_TEACH.relative_to(ROOT)} lacks teaching spells {missing}: run with --teach-csv')
    return {cls: {teach[str(sid)]: level for sid, level in spells.items()} for cls, spells in taught.items()}


def resource_ids(learned):
    return set(RESOURCE_SPELLS.values()) | set(RACE_SPELLS.values()) | {sid for spells in learned.values() for sid in spells}


def rage_rank(tip, mode):
    text = classic_text(tooltip_text(tip['text']))
    level, rage = re.search(r'Requires level (\d+)', text), re.search(r'(\d+) Rage', text)
    out = {'level': int(level.group(1)) if level else 1, 'rage': int(rage.group(1)) if rage else 0}
    body = text.split('Requires level', 1)[-1] if level else text
    lasts = re.search(r'(?:[Ll]asts|for) (\d+) sec(?:onds)?', body)
    if lasts:
        out['tipSecs'] = int(lasts.group(1))  # used when the client tables give the spell no duration (server-scripted effects)
    if mode == 'cost':
        return out
    if mode == 'bonus':
        m = re.search(r'(?:increases melee damage by|weapon damage plus) ' + NUM, body)
        key = 'bonus'
    elif mode == 'hit':
        r = spell_range(body)
        if r:
            out['hit'] = r[0]
            return out
        m = re.search(r'(?:causing|causes|doing|for) ' + NUM + r' damage', body)
        key = 'hit'
    elif mode == 'over':
        m = re.search(r'bleed for ' + NUM + r' damage over (\d+) sec', body)
        if m:
            out['dur'] = int(m.group(7))
        key = 'over'
    elif mode == 'execute':
        m = re.search(r'causing ' + NUM + r' damage and converting each extra point of rage into ' + NUM, body)
        if m:
            out['perRage'] = tooltip_number(re.match(NUM, m.group(0).split('into ', 1)[1]))
        key = 'base'
    elif mode == 'apct':
        m = re.search(r'equal to ' + NUM + r'% of your attack power', body)
        key = 'apPct'
        h, amount = re.search(r'next (\d+) successful melee attacks', body), re.search(r'will restore ' + NUM + r' health', body)
        if h and amount:  # Bloodthirst: the next N melee hits heal M
            out['heals'] = {'hits': int(h.group(1)), 'amount': tooltip_number(amount)}
    elif mode == 'armor':
        m = re.search(r'reducing it by ' + NUM + r' per', body)
        key = 'armor'
    elif mode == 'charge':
        m = re.search(r'generate ' + NUM + r' rage', body)
        key = 'gain'
    elif mode == 'ap':
        m = re.search(r'melee attack power[^.]*? by ' + NUM, body)
        key = 'ap'
    if not m:
        raise SystemExit(f'tooltip of {tip["name"]} ({mode}): no amount: {text[:240]}')
    n = tooltip_number(m)
    out[key] = {'min': n, 'max': n} if key == 'hit' else n
    return out


def build_cooldowns(texts, refresh=False, teach_csv=None):
    """{skill: {name, spell, cd, cast}} in seconds for the rage and energy abilities (snapshot RESOURCE_TOOLTIPS), and
    {skill: {name, mode, ranks}} of the warrior's rage abilities (RAGE_CHAINS)."""
    learned = resource_chains(texts, teach_csv)
    ids = resource_ids(learned)
    if refresh:
        RESOURCE_TOOLTIPS.write_text(json.dumps({'source': TOOLTIP_URL, 'fetched': time.strftime('%Y-%m-%d'),
                                                 'spells': fetch_tooltips(ids)}, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    tips = json.loads(RESOURCE_TOOLTIPS.read_text(encoding='utf-8'))['spells']
    missing = sorted(i for i in ids if str(i) not in tips)
    if missing:
        raise SystemExit(f'{RESOURCE_TOOLTIPS.relative_to(ROOT)} lacks spells {missing}: run with --refresh-tooltips')
    out = {}
    for skill, sid in {**RESOURCE_SPELLS, **RACE_SPELLS}.items():
        text = tooltip_text(tips[str(sid)]['text'])
        cd = re.search(r'([\d.]+) (sec|min) cooldown', text)
        cast = re.search(r'([\d.]+) sec cast', text)
        out[skill] = {'name': tips[str(sid)]['name'], 'spell': sid, 'cd': float(cd.group(1)) * (60 if cd.group(2) == 'min' else 1) if cd else 0,
                      'cast': float(cast.group(1)) if cast else 0}
    trainer = learned['warrior']
    misc = json.loads(WARRIOR_SPELL_MISC.read_text(encoding='utf-8'))['spells']

    def secs(sid):
        """Duration in seconds of a spell, or of the first spell it triggers; None without one."""
        m = misc.get(str(sid))
        if m is None:
            raise SystemExit(f'{WARRIOR_SPELL_MISC.relative_to(ROOT)} lacks spell {sid}')
        if m['durationMs'] is None:
            m = next((misc.get(str(e[3])) for e in m['effects'] if e[3] and misc.get(str(e[3]), {}).get('durationMs')), m)
        return m['durationMs'] / 1000 if m['durationMs'] else None
    ranks = {}
    for skill, mode in RAGE_CHAINS.items():
        first = RESOURCE_SPELLS[skill]
        name = tips[str(first)]['name']
        chain = [first] + sorted((sid for sid in trainer if sid != first and tips[str(sid)]['name'] == name), key=lambda sid: (trainer[sid], sid))
        rows = []
        for rank, sid in enumerate(chain, 1):
            r = rage_rank(tips[str(sid)], mode)
            tip_secs = r.pop('tipSecs', None)
            if secs(sid) or tip_secs:
                r['secs'] = secs(sid) or tip_secs
            kinds = {e[0] for e in misc[str(sid)]['effects']} & set(WEAPON_EFFECTS)
            if len(kinds) > 1:
                raise SystemExit(f'{skill} rank {rank} ({sid}): both weapon effects {sorted(kinds)}')
            if kinds:
                r['weapon'] = WEAPON_EFFECTS[kinds.pop()]
            if sid in trainer:
                r['level'] = trainer[sid]  # the trainer's level (MaNGOS Zero), not Wowhead's (Intimidating Shout: 20 and 22)
            rows.append(dict(r, rank=rank, spell=sid))
        if any(a['level'] >= b['level'] for a, b in zip(rows, rows[1:])):
            raise SystemExit(f'{skill}: ranks not in level order: {[(r["spell"], r["level"]) for r in rows]}')
        ranks[skill] = {'name': name, 'mode': mode, 'ranks': rows}
    return out, ranks


# ---- Pets (STAT-01 E7 step K2) ----
# Bodies: pet_levelstats of MaNGOS Zero, one row per level 1-60: health, mana, armor and the five stats the emulator gives the pet
# (Pet::InitStatsForLevel, github.com/mangoszero/server b7fface src/game/Object/Pet.cpp). A hunter pet without a row of its own
# falls back to its family, then to entry 1 (ObjectMgr::GetPetLevelInfo, ObjectMgrPlayerInfo.cpp): the families have no rows,
# so every hunter pet stands on entry 1. Attack time and damage school come from the pet's creature_template (the wolf: creature
# 69 Timber Wolf, family 1). The derived numbers (armor + 2 x agility, attack power, weapon damage) are formulas of
# src/core/classic-stats.js (StatSystem.cpp Pet::Update*). The rows are taken as the database gives them, dips included (the imp's
# stamina 20 -> 2 at level 2, the succubus' health 728 -> 661 at 34): docs/evidence/stat-01-pets-2026-12-16.md lists them.
PET_SPELL_MISC = ROOT / 'scripts' / 'data' / 'classic-class-spell-misc.json'   # client tables, snapshot 2026-12-16
PET_TOOLTIPS = ROOT / 'scripts' / 'data' / 'classic-pet-spell-tooltips.json'   # Wowhead Classic, snapshot 2026-12-16
CLASS_TRAINERS_DATA = ROOT / 'scripts' / 'data' / 'classic-class-trainers.json'
OUT_PETS = ROOT / 'src' / 'generated' / 'classic-pets.json'
PET_FAMILIES = ROOT / 'scripts' / 'data' / 'classic-pet-families.json'   # hunter pet families: modifiers and creatures (warcraft.wiki.gg, 2026-12-17)
_FAMILIES = json.loads(PET_FAMILIES.read_text(encoding='utf-8'))['families']
# game key: (pet_levelstats entry, creature); every hunter family is pet_levelstats entry 1 with its own creature (owner 2026-12-17: Turtle, Cat, Wolf, Owl)
PET_ENTRIES = {'imp': (416, 416), 'voidwalker': (1860, 1860), 'succubus': (1863, 1863), 'felhunter': (417, 417),
               **{k: (1, f['creature']) for k, f in _FAMILIES.items()}}
PET_STAT_COLS = ('hp', 'mana', 'armor', 'str', 'agi', 'sta', 'inte', 'spi')
# The game's pet skills and their Classic spells (the pet's skill line in the client's SkillLineAbility, snapshot petSkillLines):
#   range  "X to Y" damage (Firebolt, Bite) or bonus damage (Furious Howl);   hit  "causing N damage" (Lash of Pain);
#   strike "causes N Fire damage to the attacker" per strike (Fire Shield);    over "recovering N health over T sec" (Consume Shadows);
#   threat the threat of SPELL_EFFECT_THREAT (63) from the client effect (Torment, Growl: the tooltip gives no number);
#   silence "Silences the enemy for N sec" (Spell Lock);   cost  level, cost and duration only (Seduction).
#   taint  "the attacker will lose N melee attack power for T sec. Stacks up to S" (Tainted Blood; owner 2026-12-16: instead of the
#          felhunter's invented bite).
#   screech "X to Y" damage and the melee attack power the enemies lose (SPELL_AURA_MOD_ATTACK_POWER 99) for the duration (Screech);
#   prowl  the damage bonus of the first attack from stealth (SPELL_AURA_MOD_DAMAGE_PERCENT_DONE 79) (Prowl);
#   stamina the party's stamina while the imp is out (SPELL_AURA_MOD_STAT 29, SPELL_EFFECT_APPLY_AREA_AURA_PARTY 35) (Blood Pact);
#   absorb the owner's shield bought with the demon's life (SPELL_AURA_SCHOOL_ABSORB 69) (Sacrifice);
#   shell  damage taken and attack time (SPELL_AURA_MOD_DAMAGE_PERCENT_TAKEN 87, SPELL_AURA_MOD_MELEE_HASTE 138) for the duration (Shell Shield).
# The level a pet is first had: the class quest of quest_template that rewards its summon spell (RewSpell; the lowest MinLevel):
# Summon Imp 688, Voidwalker 697, Succubus 712, Felhunter 691 (warlock quests «The Binding»), Taming the Beast 23356 (hunter).
PET_SUMMON = {'imp': 688, 'voidwalker': 697, 'succubus': 712, 'felhunter': 691, **{k: 23356 for k in _FAMILIES}}
PET_SPELLS = {
    'pfireball': ('Pet - Imp', 'Firebolt', 'range'), 'pfireshield': ('Pet - Imp', 'Fire Shield', 'strike'), 'pbloodpact': ('Pet - Imp', 'Blood Pact', 'stamina'),
    'ptorment': ('Pet - Voidwalker', 'Torment', 'threat'), 'psuffering': ('Pet - Voidwalker', 'Suffering', 'threat'), 'pconsume': ('Pet - Voidwalker', 'Consume Shadows', 'over'),
    'psacrifice': ('Pet - Voidwalker', 'Sacrifice', 'absorb'),
    'pspelllock': ('Pet - Felhunter', 'Spell Lock', 'silence'), 'ptainted': ('Pet - Felhunter', 'Tainted Blood', 'taint'), 'pseduction': ('Pet - Succubus', 'Seduction', 'cost'),
    'plash': ('Pet - Succubus', 'Lash of Pain', 'hit'), 'pbite': ('Pet - Wolf', 'Bite', 'range'), 'phowl': ('Pet - Wolf', 'Furious Howl', 'range'),
    'pclaw': ('Pet - Cat', 'Claw', 'range'), 'pprowl': ('Pet - Cat', 'Prowl', 'prowl'), 'pshell': ('Pet - Turtle', 'Shell Shield', 'shell'),
    'pscreech': ('Pet - Owl', 'Screech', 'screech'),
    'pgrowl': ('Pet - Generic', 'Growl', 'threat'),
}


def effect_amount(e):
    """SpellEffect amount at the spell's base level: EffectBasePoints + 1 ... EffectBasePoints + EffectDieSides."""
    bp, die = int(e['EffectBasePoints']), int(e['EffectDieSides'])
    return bp + 1, bp + max(1, die)


def pet_rank(sid, tip, misc, mode):
    """One rank of a pet spell: level, cost, cooldown, cast, duration and the rank's numbers; tooltip numbers are checked against
    the client effect (EffectBasePoints + 1 ... + EffectDieSides) at the rank's base level."""
    raw = classic_text(tip['text'])
    cd = re.search(r'([\d.]+) (sec|min) cooldown', raw)
    text = classic_text(tooltip_text(tip['text']))
    level, cost, cast = re.search(r'Requires level (\d+)', text), re.search(r'(\d+) (Mana|Focus)', text), re.search(r'([\d.]+) sec cast', text)
    share = re.search(r'(\d+)% of base mana', text)  # Seduction: a share of the pet's base mana (the pet_levelstats row)
    out = {'spell': sid, 'level': int(level.group(1)), 'cost': int(cost.group(1)) if cost else 0, 'power': cost.group(2).lower() if cost else 'mana',
           'cd': float(cd.group(1)) * (60 if cd.group(2) == 'min' else 1) if cd else 0, 'cast': float(cast.group(1)) if cast else 0}
    if share:
        out['costPct'] = int(share.group(1))
    if misc['durationMs'] > 0:  # -1: until cancelled (Prowl)
        out['secs'] = misc['durationMs'] / 1000
    body = text.split('Requires level', 1)[1]
    effects = [e for e in misc['effects'] if e['Effect'] != '0']
    first = effect_amount(effects[0])
    if mode == 'range':
        r = spell_range(body)
        if not r:
            raise SystemExit(f'pet spell {sid} ({tip["name"]}): no "X to Y": {body[:200]}')
        out['min'], out['max'] = r[0]['min'], r[0]['max']
        if (out['min']['base'], out['max']['base']) != first:
            raise SystemExit(f'pet spell {sid}: tooltip {out["min"]["base"]}-{out["max"]["base"]} differs from the effect {first}')
    elif mode in ('hit', 'strike'):
        m = re.search((r'causing ' if mode == 'hit' else r'causes ') + NUM + r' \w+ damage', body)
        if not m:
            raise SystemExit(f'pet spell {sid} ({tip["name"]}): no amount: {body[:200]}')
        n = tooltip_number(m)
        if (n['base'], n['base']) != first:
            raise SystemExit(f'pet spell {sid}: tooltip {n["base"]} differs from the effect {first}')
        out['min'] = out['max'] = n
    elif mode == 'over':
        m = re.search(r'recovering ' + NUM + r' health over (\d+) sec', body)
        n, e = tooltip_number(m), effects[0]
        ticks = misc['durationMs'] // int(e['EffectAuraPeriod'])
        if n['base'] != first[0] * ticks or first[0] != first[1]:
            raise SystemExit(f'pet spell {sid}: tooltip {n["base"]} differs from {ticks} ticks of the effect {first}')
        out['total'], out['tick'], out['period'] = n, first[0], int(e['EffectAuraPeriod']) / 1000
    elif mode == 'threat':
        e = next(e for e in effects if e['Effect'] == '63')  # SPELL_EFFECT_THREAT
        out['threat'] = effect_amount(e)[1]
    elif mode == 'taint':
        m = re.search(r'lose ' + NUM + r' melee attack power for (\d+) sec\. Stacks up to (\d+) times', body)
        out['ap'], out['apSecs'], out['stacks'] = tooltip_number(m), int(m.group(7)), int(m.group(8))
    elif mode == 'screech':
        r, ap = spell_range(body), next(e for e in effects if e.get('EffectAura') == '99')
        if not r or (r[0]['min']['base'], r[0]['max']['base']) != first:
            raise SystemExit(f'pet spell {sid}: tooltip damage differs from the effect {first}')
        out['min'], out['max'], out['ap'] = r[0]['min'], r[0]['max'], -effect_amount(ap)[0]
        if not re.search(r'by %d\.' % out['ap'], body):
            raise SystemExit(f'pet spell {sid}: tooltip attack power differs from the effect {out["ap"]}')
    elif mode == 'prowl':
        e = next(e for e in effects if e.get('EffectAura') == '79')
        out['pct'] = effect_amount(e)[0]
        if f'receives a {out["pct"]}% bonus' not in body:
            raise SystemExit(f'pet spell {sid}: tooltip bonus differs from the effect {out["pct"]}')
    elif mode == 'shell':
        t, h = (next(e for e in effects if e.get('EffectAura') == a) for a in ('87', '138'))
        out['taken'], out['slower'] = -effect_amount(t)[0], -effect_amount(h)[0]
        if f'by {out["taken"]}%' not in body or f'by {out["slower"]}%' not in body:
            raise SystemExit(f'pet spell {sid}: tooltip differs from the effects {out["taken"]}%, {out["slower"]}%')
    elif mode in ('stamina', 'absorb'):
        key, aura, pattern = ('sta', '29', r"party members' Stamina by ") if mode == 'stamina' else ('absorb', '69', r'shield that will absorb ')
        n = tooltip_number(re.search(pattern + NUM, body))
        amount = effect_amount(next(e for e in effects if e.get('EffectAura') == aura))
        if (n['base'], n['base']) != amount:
            raise SystemExit(f'pet spell {sid}: tooltip {n["base"]} differs from the effect {amount}')
        out[key] = n
    elif mode == 'silence':
        m = re.search(r'Silences the enemy for (\d+) sec', body)
        out['silence'] = int(m.group(1))
    return out


def build_pets(texts):
    """{about, pets: {key: {entry, creature, name, attackTime, school, levels: [[hp, mana, armor, str, agi, sta, int, spi] x 60]}},
    spells: {skill: {name, mode, ranks}}} (STAT-01 E7 step K2)."""
    rows = sql_rows(texts['pet_levelstats'], 'pet_levelstats')
    creatures = {int(r['Entry']): r for r in sql_rows(texts['creature_template'], 'creature_template')}
    quests = sql_rows(texts['quest_template'], 'quest_template')
    pets = {}
    for key, (entry, creature) in PET_ENTRIES.items():
        got = [int(q['MinLevel']) for q in quests if int(q['RewSpell']) == PET_SUMMON[key]]
        if not got:
            raise SystemExit(f'{key}: no quest rewards spell {PET_SUMMON[key]}')
        mine = sorted((r for r in rows if int(r['creature_entry']) == entry), key=lambda r: int(r['level']))
        if [int(r['level']) for r in mine] != list(range(1, 61)):
            raise SystemExit(f'pet_levelstats {entry}: levels are not 1-60')
        c = creatures[creature]
        pets[key] = {'entry': entry, 'creature': creature, 'name': c['Name'], 'attackTime': int(c['MeleeBaseAttackTime']) / 1000,
                     'school': SCHOOLS[int(c['DamageSchool'])], 'level': min(got), 'levels': [[int(r[k]) for k in PET_STAT_COLS] for r in mine]}
        if key in _FAMILIES:  # hunter: Tame Beast takes a beast of the hunter's level or lower; family modifiers of 1.12
            f = _FAMILIES[key]
            if int(c['Family']) != f['family'] or not int(c['CreatureTypeFlags']) & 1:
                raise SystemExit(f'{key}: creature {creature} is not a tameable beast of family {f["family"]}')
            pets[key]['level'] = max(min(got), int(c['MinLevel']))
            pets[key]['mods'] = {k: f[k] for k in ('hp', 'armor', 'dmg')}
    lines = json.loads(CLASS_TRAINERS_DATA.read_text(encoding='utf-8'))['petSkillLines']
    misc = json.loads(PET_SPELL_MISC.read_text(encoding='utf-8'))['spells']
    tips = json.loads(PET_TOOLTIPS.read_text(encoding='utf-8'))['spells']
    spells = {}
    for skill, (line, name, mode) in PET_SPELLS.items():
        ids = [sid for sid in lines[line] if tips[str(sid)]['name'] == name]
        ranks = sorted((pet_rank(sid, tips[str(sid)], misc[str(sid)], mode) for sid in ids), key=lambda r: (r['level'], r['spell']))
        if not ranks or any(a['level'] >= b['level'] for a, b in zip(ranks, ranks[1:])):
            raise SystemExit(f'{skill}: ranks not in level order: {[(r["spell"], r["level"]) for r in ranks]}')
        spells[skill] = {'name': name, 'mode': mode, 'ranks': [dict(r, rank=i) for i, r in enumerate(ranks, 1)]}
    return {'about': 'Classic 1.12 pets from MaNGOS Zero pet_levelstats and creature_template, pet spells from the client tables and Wowhead '
                     '(scripts/build_classic_data.py; formulas: src/core/classic-stats.js). levels: [hp, mana, armor, str, agi, sta, int, spi].',
            'source': {'repo': REPO, 'commit': COMMIT, 'files': [FILES[k][0] for k in ('pet_levelstats', 'creature_template', 'quest_template')],
                       'spells': [str(p.relative_to(ROOT)) for p in (CLASS_TRAINERS_DATA, PET_SPELL_MISC, PET_TOOLTIPS)], 'families': str(PET_FAMILIES.relative_to(ROOT))},
            'pets': pets, 'spells': spells}


def dump(value):
    return json.dumps(value, ensure_ascii=False, separators=(',', ':'))  # no newline: core_sources.py inlines one line


def write_outputs(outputs, check):
    for path, text in outputs.items():
        if check:
            if not path.exists() or path.read_text(encoding='utf-8') != text:
                raise SystemExit(f'{path.relative_to(ROOT)} differs from a fresh build: run python3 scripts/build_classic_data.py')
        else:
            path.write_text(text, encoding='utf-8')
        print(f'{path.relative_to(ROOT)}: {len(text.encode())} bytes')


def main():
    parser = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    parser.add_argument('--raw', help='directory for the downloaded MaNGOS Zero SQL files')
    parser.add_argument('--db', help='socket of a MariaDB with the VMaNGOS world database (docs/source-map.md) to refresh ' + str(BODIES.relative_to(ROOT)))
    parser.add_argument('--bodies', action='store_true', help='rewrite only the creatures marked body: vmangos, without the MaNGOS Zero files (after a change of the marks or --db)')
    parser.add_argument('--check', action='store_true', help='fail if the committed files differ from a fresh build')
    parser.add_argument('--refresh-tooltips', action='store_true', help='download the Wowhead Classic spell tooltips again into ' + str(SPELL_TOOLTIPS.relative_to(ROOT)))
    parser.add_argument('--teach-csv', help='SpellEffect table downloaded from ' + TEACH_URL + ' to refresh ' + str(TRAINER_TEACH.relative_to(ROOT)))
    args = parser.parse_args()
    mapping = json.loads(MAPPING.read_text(encoding='utf-8'))
    if args.db:
        refresh_bodies(args.db, mapping)
    if args.bodies:
        write_outputs({OUT_CREATURES: dump(rebuild_bodies(mapping))}, args.check)
        return
    with tempfile.TemporaryDirectory() as tmp:
        raw = Path(args.raw) if args.raw else Path(tmp)
        raw.mkdir(parents=True, exist_ok=True)
        texts = fetch(raw)
    outfits, evidence = build_outfits(texts, item_effects(texts, args.refresh_tooltips))
    cooldowns, resource_ranks = build_cooldowns(texts, args.refresh_tooltips, args.teach_csv)
    outputs = {OUT_STATS: dump(build_stats(texts)), OUT_CREATURES: dump(build_creatures(texts, mapping)), OUT_OUTFITS: dump(outfits), OUT_OUTFITS_EVIDENCE: evidence,
               OUT_SPELLS: dump(build_spells(texts, args.refresh_tooltips)), OUT_COOLDOWNS: dump(cooldowns), OUT_RESOURCE_RANKS: dump(resource_ranks),
               OUT_PETS: dump(build_pets(texts))}
    write_outputs(outputs, args.check)
    print(f'creatures: {len(mapping["creatures"])} mapped, {len(mapping["unmapped"])} unmapped (scripts/data/classic-creatures.json)')


if __name__ == '__main__':
    sys.exit(main())
