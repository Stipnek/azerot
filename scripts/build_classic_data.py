"""Classic 1.12 numbers for STAT-01 (docs/stat-01-design-2026-12-12.md, stage E1) from the MaNGOS Zero database.

Writes, one line of JSON each (the form scripts/core_sources.py inlines):
  src/generated/classic-stats.json      hero base stats by race, class and level 1-60 (player_levelstats) and base
                                        health and mana by class and level (player_classlevelstats);
  src/generated/classic-creatures.json  the Classic creature of every enemy listed in scripts/data/classic-creatures.json
                                        (creature_template, ruRU name from the MaNGOS translation) and base creature
                                        health, mana, armor and attack power by unit class and level
                                        (creature_template_classlevelstats).
The formulas that use these numbers live in src/core/classic-stats.js; scripts/test_classic_stats.cjs checks both.

The raw SQL is read from one pinned commit of github.com/mangoszero/database and checked against its SHA256, so a
rerun gives the same bytes. Files are downloaded into --raw DIR (default: a temporary directory) unless already there.

  python3 scripts/build_classic_data.py [--raw DIR] [--check]

--check regenerates in memory and fails if the committed files differ.
"""
from pathlib import Path
import argparse
import hashlib
import json
import re
import sys
import tempfile
import time
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
COMMIT = '325948a78015794e6cc626212bc19fee70c805b2'
REPO = 'https://github.com/mangoszero/database'
RAW = 'https://raw.githubusercontent.com/mangoszero/database/' + COMMIT + '/'
FILES = {
    'player_levelstats': ('World/Setup/FullDB/player_levelstats.sql', '98df0b74303c30f93c302304267d6d58a403aea1ff0fb7a37dd56da47a1266e2'),
    'player_classlevelstats': ('World/Setup/FullDB/player_classlevelstats.sql', 'b54dcc1e2a9e2c01f6984bb888878aae50646fb79da9c98cec39d11005f79e8d'),
    'creature_template': ('World/Setup/FullDB/creature_template.sql', '447f007c603f4e80fb6732ced568170414b25f6aa62e5eb13a16d9f05281a2cc'),
    'creature_template_classlevelstats': ('World/Setup/FullDB/creature_template_classlevelstats.sql', 'fc4db932f4aa0b1ad5ca52e456ddb66892ad3f0404b527547351e40c684cb24a'),
    'quest_template': ('World/Setup/FullDB/quest_template.sql', '3a738ffd4844b1009d670976ff033a0d2f6acfda6c4fe8a8b08dbdd73bea79f7'),
    'creature_names_ru': ('Translations/Translations/Russian/Russian_Creature.sql', 'e45bd5f739c074bc194133f5e4c08b04f80e363bfd7a14e8166347604323fb97'),
}
MAPPING = ROOT / 'scripts' / 'data' / 'classic-creatures.json'
OUT_STATS = ROOT / 'src' / 'generated' / 'classic-stats.json'
OUT_CREATURES = ROOT / 'src' / 'generated' / 'classic-creatures.json'

# MaNGOS ids (SharedDefines.h) -> the game's keys (script-05 RACES and CLASSES; the four Horde races have no game key yet).
RACES = {1: 'human', 2: 'orc', 3: 'dwarf', 4: 'nelf', 5: 'undead', 6: 'tauren', 7: 'gnome', 8: 'troll'}
CLASSES = {1: 'warrior', 2: 'paladin', 3: 'hunter', 4: 'rogue', 5: 'priest', 7: 'shaman', 8: 'mage', 9: 'warlock', 11: 'druid'}
# creature_template.CreatureType -> the game's creature types (script-05/205-creature-schools.js CREATURE_TYPES; critter -> none).
CREATURE_TYPES = {0: 'none', 1: 'beast', 2: 'dragonkin', 3: 'demon', 4: 'elemental', 5: 'giant', 6: 'undead', 7: 'humanoid',
                  8: 'none', 9: 'mechanical', 10: 'none'}
SCHOOLS = {0: 'phys', 1: 'holy', 2: 'fire', 3: 'nature', 4: 'frost', 5: 'shadow', 6: 'arcane'}
RESISTANCES = (('ResistanceHoly', 'holy'), ('ResistanceFire', 'fire'), ('ResistanceNature', 'nature'),
               ('ResistanceFrost', 'frost'), ('ResistanceShadow', 'shadow'), ('ResistanceArcane', 'arcane'))
RANKS = {0: 'normal', 1: 'elite', 2: 'rareelite', 3: 'worldboss', 4: 'rare'}
BASES = ('quest', 'named', 'name', 'name-en')


def fetch(raw_dir):
    texts = {}
    for key, (path, sha) in FILES.items():
        local = Path(raw_dir) / Path(path).name
        for attempt in range(3):
            if local.exists():
                break
            try:
                with urllib.request.urlopen(RAW + path, timeout=120) as response:
                    local.write_bytes(response.read())
            except OSError as error:
                if attempt == 2:
                    raise SystemExit(f'cannot download {RAW + path}: {error}') from error
                time.sleep(5 * (attempt + 1))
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


def build_creatures(texts, mapping):
    templates = {int(r['Entry']): r for r in sql_rows(texts['creature_template'], 'creature_template')}
    quests = {int(r['entry']): {int(r['ReqCreatureOrGOId%d' % i]) for i in range(1, 5)} for r in sql_rows(texts['quest_template'], 'quest_template')}
    names = ru_names(texts['creature_names_ru'])
    creatures, unit_classes = {}, set()
    if set(mapping['creatures']) & set(mapping['unmapped']):
        raise SystemExit('an enemy is both mapped and unmapped: ' + ', '.join(sorted(set(mapping['creatures']) & set(mapping['unmapped']))))
    for key, link in sorted(mapping['creatures'].items()):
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
        if basis == 'quest':
            record['quest'] = link['quest']
        creatures[key] = record
    class_level = {}
    for r in sql_rows(texts['creature_template_classlevelstats'], 'creature_template_classlevelstats'):
        cls = int(r['Class'])
        if cls in unit_classes:
            class_level.setdefault(str(cls), {})[int(r['Level'])] = [int(r['BaseHealthExp0']), int(r['BaseMana']), int(r['BaseArmor']), int(r['BaseMeleeAttackPower'])]
    for cls, table in class_level.items():
        if sorted(table)[:63] != list(range(1, 64)):
            raise SystemExit(f'creature class {cls}: levels must start at 1-63')
    return {
        'about': 'Classic 1.12 creatures of the game\'s enemies from MaNGOS Zero (scripts/build_classic_data.py from scripts/data/classic-creatures.json; formulas: src/core/classic-stats.js).',
        'source': {'repo': REPO, 'commit': COMMIT, 'files': [FILES[k][0] for k in ('creature_template', 'creature_template_classlevelstats', 'quest_template', 'creature_names_ru')]},
        'classLevelOrder': ['health', 'mana', 'armor', 'meleeAttackPower'],
        'classLevel': {cls: [table[l] for l in range(1, 64)] for cls, table in sorted(class_level.items())},
        'creatures': creatures,
    }


def dump(value):
    return json.dumps(value, ensure_ascii=False, separators=(',', ':'))  # no newline: core_sources.py inlines one line


def main():
    parser = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    parser.add_argument('--raw', help='directory for the downloaded MaNGOS Zero SQL files')
    parser.add_argument('--check', action='store_true', help='fail if the committed files differ from a fresh build')
    args = parser.parse_args()
    mapping = json.loads(MAPPING.read_text(encoding='utf-8'))
    with tempfile.TemporaryDirectory() as tmp:
        raw = Path(args.raw) if args.raw else Path(tmp)
        raw.mkdir(parents=True, exist_ok=True)
        texts = fetch(raw)
    outputs = {OUT_STATS: dump(build_stats(texts)), OUT_CREATURES: dump(build_creatures(texts, mapping))}
    for path, text in outputs.items():
        if args.check:
            if not path.exists() or path.read_text(encoding='utf-8') != text:
                raise SystemExit(f'{path.relative_to(ROOT)} differs from a fresh build: run python3 scripts/build_classic_data.py')
        else:
            path.write_text(text, encoding='utf-8')
        print(f'{path.relative_to(ROOT)}: {len(text.encode())} bytes')
    print(f'creatures: {len(mapping["creatures"])} mapped, {len(mapping["unmapped"])} unmapped (scripts/data/classic-creatures.json)')


if __name__ == '__main__':
    sys.exit(main())
