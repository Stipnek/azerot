"""Classic 1.12 skills of the game's enemies (PLAN «Сейчас» п. 1, Slice 1 step 5; review docs/enemy-skills-2026-12-19.md).

Writes src/generated/classic-creature-spells.json (one line, inlined by scripts/core_sources.py): for every enemy of the fights of the
zones in ZONES, the skills its Classic creature uses and how, as MaNGOS Zero runs them:
  creature_template.SpellListId -> creature_spells   up to 8 spells: chance, target, cast flags, first delay and repeat (s); the server
                                                     checks the list every 1.2 s (CreatureAI.cpp CREATURE_CASTING_DELAY);
  creature_ai_scripts (EventAI)                      events (timer in combat, health %, aggro, spawn) with a cast or a flee action;
                                                     checked every 0.5 s (CreatureEventAI.h EVENT_UPDATE_TIME).
Spell cooldowns of the client tables do not apply to wild creatures (MaNGOS Zero adds them for pets only, PetAI.cpp), so a skill
repeats only by its creature_spells or EventAI delays. The numbers of the spells (cast time, duration, school, mana, levels, effects)
come from the Classic Era client tables, snapshot scripts/data/classic-creature-spell-misc.json; an effect amount is
BasePoints + 1 .. BasePoints + DieSides plus RealPointsPerLevel x (level clamped to BaseLevel..MaxLevel - SpellLevel)
(Unit::CalculateSpellDamage; the formula lives in src/core/classic-stats.js creatureSpellPoints).

Every effect of every spell an enemy uses is turned into a typed effect below (EFFECT_TYPES, AURA_TYPES); an effect the game does
not know stops the build, so the next zone cannot slip in an unhandled skill.

  python3 scripts/build_creature_spells.py [--raw DIR] [--check] [--spell-csv DIR]

--spell-csv DIR reads the client tables downloaded from wago.tools (SPELL_TABLES, build SPELL_BUILD) with curl into DIR and refreshes
the snapshot (wago.tools refuses Python's own downloader):
  for t in SpellName SpellMisc SpellEffect SpellCastTimes SpellDuration SpellCategories SpellRange SpellPower SpellLevels SpellAuraOptions;
  do curl -o DIR/$t.csv "https://wago.tools/db2/$t/csv?build=1.15.9.71313"; done
  curl -o DIR/SpellName_ruRU.csv "https://wago.tools/db2/SpellName/csv?build=1.15.9.71313&locale=ruRU"
"""
from pathlib import Path
import argparse
import csv
import hashlib
import json
import sys
import tempfile
import time
import urllib.request

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_classic_data import COMMIT, REPO, RAW, sql_rows  # noqa: E402  the same pinned MaNGOS Zero commit

ROOT = Path(__file__).resolve().parents[1]
FILES = {
    'creature_template': ('World/Setup/FullDB/creature_template.sql', '447f007c603f4e80fb6732ced568170414b25f6aa62e5eb13a16d9f05281a2cc'),
    'creature_ai_scripts': ('World/Setup/FullDB/creature_ai_scripts.sql', '396b2f891febc4c9e5b3f612885b1b206a0cbdc52c4a484a6e6dd1a12e2790ff'),
    'creature_spells': ('World/Setup/FullDB/creature_spells.sql', 'd4dd671d7bbc467243e9dfa7c0e411e368e941a22ec8c5af98c2765ad0fbd810'),
}
SERVER = 'https://github.com/mangoszero/server b7fface (src/game/Object/CreatureAI.cpp, CreatureEventAI.cpp, Creature.cpp, Unit.cpp)'
# Reference for the rules (owner 2026-12-20): VMaNGOS, the project aimed at patch 1.12. Its world database (brotalnia/database
# world_full_14_june_2021) has the same creature_spells lists, chances and delays for these creatures; where the server code differs, the
# engine follows VMaNGOS. CMaNGOS classic-db is only a cross-check.
RULES = 'https://github.com/vmangos/core 6ac8a74 (src/game/Spells/Spell.cpp Spell::CheckPower: creature power costs)'
SPELL_BUILD = '1.15.9.71313'
SPELL_TABLES = 'https://wago.tools/db2/<table>/csv?build=' + SPELL_BUILD
SNAPSHOT = ROOT / 'scripts' / 'data' / 'classic-creature-spell-misc.json'
CREATURES = ROOT / 'src' / 'generated' / 'classic-creatures.json'
QUEST_FIGHTS = ROOT / 'src' / 'generated' / 'quest-fights.json'
QUEST_DATA = ROOT / 'src' / 'generated' / 'quest-data.json'
OUT = ROOT / 'src' / 'generated' / 'classic-creature-spells.json'
# Zones whose enemies use their Classic skills (one PR per zone, owner 2026-12-19); the enemies of other zones keep the old skills.
ZONES = ['elwynn']
NOT_CREATURES = {'trainingDummy'}  # the training enemy of the tutorial (scripts/data/classic-creatures.json unmapped)

# creature_spells castTarget / EventAI action target (CreatureEventAI.h enum Target).
TARGETS = {0: 'self', 1: 'victim', 2: 'second', 4: 'random', 5: 'randomNotTop', 6: 'invoker'}
# creature_spells castFlags (CreatureAI.h SpellListCastFlags); EventAI cast flags differ (CastFlags) and are read separately.
LIST_FLAGS = {0x01: 'interrupt', 0x02: 'triggered', 0x04: 'force', 0x08: 'ranged', 0x10: 'unreachable', 0x20: 'auraNotPresent', 0x40: 'onlyMelee', 0x80: 'notMelee'}
EAI_FLAGS = {0x01: 'interrupt', 0x02: 'triggered', 0x04: 'force', 0x08: 'noMeleeIfOom', 0x10: 'self', 0x20: 'auraNotPresent'}
# EventAI events the game runs (CreatureEventAI.h EventAI_Type); their params: timer InitialMin, InitialMax, RepeatMin, RepeatMax (ms),
# health HPMax%, HPMin%, RepeatMin, RepeatMax. Out-of-combat timers, aggro says and evade only shape the world, not the fight.
EVENTS = {0: 'timer', 2: 'hp', 4: 'aggro', 11: 'spawn'}
SKIP_EVENTS = {1: 'timer out of combat', 7: 'evade'}
# EventAI actions (CreatureEventAI.h EventAI_ActionType): 11 cast, 25 flee for assistance; the rest are words, emotes and phases.
ACTION_CAST, ACTION_FLEE = 11, 25
SKIP_ACTIONS = {0: 'none', 1: 'say', 4: 'sound', 5: 'emote', 22: 'set phase', 23: 'increment phase'}
SCHOOLS = {1: 'phys', 2: 'holy', 4: 'fire', 8: 'nature', 16: 'frost', 32: 'shadow', 64: 'arcane'}
DISPEL = {0: None, 1: 'magic', 2: 'curse', 3: 'disease', 4: 'poison'}
POWERS = {0: 'mana', 1: 'rage', 3: 'energy'}  # SpellPower.PowerType. The rule is VMaNGOS (reference, owner 2026-12-20; RULES below):
# a creature casts energy and rage spells without that power, and mana spells without mana when it has none (warrior class); only a
# creature with mana (classlevelstats, src/core/classic-stats.js) pays mana. MaNGOS Zero checks every cost (Morgan would never gouge).
MECHANIC_KNOCKOUT = 14  # Gouge: «incapacitated», broken by damage (SpellCategories.Mechanic)
NEXT_SWING = 0x4 | 0x400  # SpellMisc Attributes_0 SPELL_ATTR_ON_NEXT_SWING_1 / _2: the spell replaces the next white swing (UnitCombat.cpp)
DEFENSE_MELEE = 2  # SpellCategories.DefenseType: melee, so it can miss, be dodged or parried
# Shapeshift forms -> the passive spell the server casts on the bearer (SpellAuraMisc.cpp HandleShapeshiftBoosts), creatures too.
FORM_PASSIVE = {17: 7381, 18: 7376}  # Battle Stance, Defensive Stance
# Effects (SpellEffect.Effect) and auras (EffectAura) the game knows, with the field the amount goes into.
EFFECT_TYPES = {2: 'damage', 19: 'extraAttack', 58: 'weapon'}
AURA_TYPES = {3: 'dot', 12: 'stun', 13: 'dmgDone', 36: 'stance', 42: 'proc', 79: 'dealtPct', 87: 'takenPct', 101: 'armorPct', 138: 'atkSpeed'}
IGNORED_AURAS = {31: 'run speed (no movement in the game)', 33: 'run speed (no movement in the game)', 10: 'threat the creature causes (it holds no threat list of its own in the game)',
                 108: 'modifiers of player spells'}
IGNORED_EFFECTS = {328: 'added after 1.12 (Classic Era client)'}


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


def list_skills(row):
    out = []
    for i in range(1, 9):
        sid = int(row[f'spellId_{i}'])
        if not sid:
            continue
        prob = int(row[f'probability_{i}'])
        out.append({'spell': sid, 'via': 'list', 'chance': prob if 0 < prob <= 100 else 100,  # ObjectMgr.cpp: 0 or >100 means 100
                    'target': TARGETS[int(row[f'castTarget_{i}'])], 'flags': flags_of(row[f'castFlags_{i}'], LIST_FLAGS),
                    'init': [int(row[f'delayInitialMin_{i}']), int(row[f'delayInitialMax_{i}'])],
                    'repeat': [int(row[f'delayRepeatMin_{i}']), int(row[f'delayRepeatMax_{i}'])]})
    return out


def event_skills(rows, entry):
    """Cast and flee actions of the creature's EventAI rows. The game runs the rows that are on in phase 0, where every creature starts
    (Garrick Padfoot's stance on aggro; his later phase only speaks); a cast or flee row that is off in phase 0 stops the build, so the
    phases of such an enemy get handled when it arrives (Westfall: Defias Smuggler, Defias Pillager)."""
    skills, flee = [], None
    for r in rows:
        ev = int(r['event_type'])
        actions = [(int(r[f'action{i}_type']), int(r[f'action{i}_param1']), int(r[f'action{i}_param2']), int(r[f'action{i}_param3'])) for i in (1, 2, 3)]
        real = [a for a in actions if a[0] not in SKIP_ACTIONS]
        if not real:
            continue
        if ev in SKIP_EVENTS:
            continue
        if ev not in EVENTS:
            raise SystemExit(f'creature {entry}: EventAI row {r["id"]} has event {ev} the game does not run yet ({r["comment"]})')
        if int(r['event_inverse_phase_mask']) & 1:
            raise SystemExit(f'creature {entry}: EventAI row {r["id"]} is off in phase 0 ({r["comment"]}); handle its phases first')
        p = [int(r[f'event_param{i}']) for i in (1, 2, 3, 4)]
        event = {'event': EVENTS[ev], 'chance': int(r['event_chance']), 'repeatable': bool(int(r['event_flags']) & 1)}
        if ev == 0:
            event.update({'init': [p[0] / 1000, p[1] / 1000], 'repeat': [p[2] / 1000, p[3] / 1000]})
        elif ev == 2:
            event.update({'hp': p[0], 'hpMin': p[1], 'repeat': [p[2] / 1000, p[3] / 1000]})
        for a in real:
            if a[0] == ACTION_CAST:
                skills.append(dict(event, spell=a[1], via='event', target=TARGETS[a[2]], flags=flags_of(a[3], EAI_FLAGS)))
            elif a[0] == ACTION_FLEE:
                if ev != 2:
                    raise SystemExit(f'creature {entry}: flee outside a health event (row {r["id"]})')
                flee = {'hp': p[0]}
            else:
                raise SystemExit(f'creature {entry}: EventAI row {r["id"]} has action {a[0]} the game does not run yet ({r["comment"]})')
    return skills, flee


def read_tables(folder):
    folder = Path(folder)

    def table(name, key='SpellID', multi=False):
        rows = {}
        with open(folder / (name + '.csv'), encoding='utf-8') as f:
            for r in csv.DictReader(f):
                if multi:
                    rows.setdefault(r[key], []).append(r)
                else:
                    rows[r[key]] = r
        return rows
    return {'name': table('SpellName', 'ID'), 'ru': table('SpellName_ruRU', 'ID'), 'misc': table('SpellMisc'), 'effect': table('SpellEffect', multi=True),
            'cast': table('SpellCastTimes', 'ID'), 'duration': table('SpellDuration', 'ID'), 'cat': table('SpellCategories'), 'range': table('SpellRange', 'ID'),
            'power': table('SpellPower'), 'levels': table('SpellLevels'), 'aura': table('SpellAuraOptions')}


def snapshot_spell(t, sid):
    s = str(sid)
    if s not in t['misc']:
        raise SystemExit(f'spell {sid} is not in the client SpellMisc table')
    m, c, lv, a, p = t['misc'][s], t['cat'].get(s, {}), t['levels'].get(s, {}), t['aura'].get(s, {}), t['power'].get(s, {})
    dur = t['duration'].get(m['DurationIndex'], {})
    rng = t['range'].get(m['RangeIndex'], {})
    return {
        'name': t['name'][s]['Name_lang'], 'nameRu': t['ru'].get(s, {}).get('Name_lang', ''),
        'castMs': int(t['cast'].get(m['CastingTimeIndex'], {}).get('Base') or 0), 'durationMs': int(dur.get('Duration') or 0),
        'range': [float(rng.get('RangeMin_0') or 0), float(rng.get('RangeMax_0') or 0)], 'schoolMask': int(m['SchoolMask']), 'attributes0': int(m['Attributes_0']),
        'dispel': int(c.get('DispelType') or 0), 'mechanic': int(c.get('Mechanic') or 0), 'defense': int(c.get('DefenseType') or 0),
        'mana': int(p.get('ManaCost') or 0), 'powerType': int(p.get('PowerType') or 0), 'levels': [int(lv.get('BaseLevel') or 0), int(lv.get('SpellLevel') or 0), int(lv.get('MaxLevel') or 0)],
        'procChance': int(a.get('ProcChance') or 0), 'procCharges': int(a.get('ProcCharges') or 0), 'stack': int(a.get('CumulativeAura') or 0),
        'effects': [{'effect': int(e['Effect']), 'aura': int(e['EffectAura']), 'bp': int(e['EffectBasePoints']), 'die': int(e['EffectDieSides']),
                     'perLevel': float(e['EffectRealPointsPerLevel']), 'period': int(e['EffectAuraPeriod']), 'trigger': int(e['EffectTriggerSpell']),
                     'misc': int(e['EffectMiscValue_0'])} for e in sorted(t['effect'].get(s, []), key=lambda e: int(e['EffectIndex']))],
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
    return seen


def typed_effects(sid, d):
    """The spell's effects the game applies; amounts as points (bp, die, perLevel) for creatureSpellPoints."""
    secs = d['durationMs'] / 1000 if d['durationMs'] > 0 else None
    out = []
    for e in d['effects']:
        pts = {'bp': e['bp'], 'die': e['die'], 'perLevel': e['perLevel']}
        if e['effect'] in IGNORED_EFFECTS:
            continue
        if e['effect'] == 6:  # SPELL_EFFECT_APPLY_AURA
            if e['aura'] in IGNORED_AURAS:
                continue
            kind = AURA_TYPES.get(e['aura'])
            if not kind:
                raise SystemExit(f'spell {sid} ({d["name"]}): aura {e["aura"]} is not handled by the game yet')
            x = {'type': kind, 'secs': secs}
            if kind == 'dot':
                x.update(pts, period=e['period'] / 1000)
            elif kind == 'stun':
                x['breakOnDamage'] = d['mechanic'] == MECHANIC_KNOCKOUT
            elif kind == 'armorPct':
                if e['misc'] != 1:
                    raise SystemExit(f'spell {sid}: resistance % of school mask {e["misc"]} (only armor is handled)')
                x.update(pts)
            elif kind in ('dmgDone', 'atkSpeed', 'dealtPct', 'takenPct'):
                x.update(pts)
                if kind == 'dmgDone':
                    x['charges'] = d['procCharges']
            elif kind == 'proc':
                x.update(chance=d['procChance'], spell=e['trigger'])
            elif kind == 'stance':
                if e['misc'] not in FORM_PASSIVE:
                    raise SystemExit(f'spell {sid}: shapeshift form {e["misc"]} is not handled')
                x['passive'] = FORM_PASSIVE[e['misc']]
            out.append(x)
            continue
        kind = EFFECT_TYPES.get(e['effect'])
        if not kind:
            raise SystemExit(f'spell {sid} ({d["name"]}): effect {e["effect"]} is not handled by the game yet')
        out.append(dict(pts, type=kind))
    return out


def build(texts, snap):
    templates = {int(r['Entry']): r for r in sql_rows(texts['creature_template'], 'creature_template')}
    lists = {int(r['entry']): r for r in sql_rows(texts['creature_spells'], 'creature_spells')}
    eai = {}
    for r in sql_rows(texts['creature_ai_scripts'], 'creature_ai_scripts'):
        eai.setdefault(int(r['creature_id']), []).append(r)
    creatures = json.loads(CREATURES.read_text(encoding='utf-8'))['creatures']
    enemies, used = {}, []
    for key in zone_enemies():
        if key not in creatures:
            raise SystemExit(f'{key}: no Classic creature in scripts/data/classic-creatures.json')
        entry = creatures[key]['entry']
        t = templates[entry]
        skills = list_skills(lists[int(t['SpellListId'])]) if int(t['SpellListId']) else []
        ev_skills, flee = event_skills(eai.get(entry, []), entry) if t['AIName'] == 'EventAI' else ([], None)
        skills += ev_skills
        enemies[key] = {'entry': entry, 'skills': skills, 'flee': flee}
        used += [s['spell'] for s in skills]
    ids = spell_ids_of([{'spell': s} for s in used], snap)
    missing = [s for s in ids if str(s) not in snap]
    if missing:
        raise SystemExit(f'{SNAPSHOT.relative_to(ROOT)} lacks spells {missing}: refresh it with --spell-csv')
    spells = {}
    for sid in ids:
        d = snap[str(sid)]
        spells[str(sid)] = {'name': d['name'], 'nameRu': d['nameRu'], 'cast': d['castMs'] / 1000, 'school': SCHOOLS.get(d['schoolMask'], 'phys'),
                            'cost': {'power': POWERS[d['powerType']], 'amount': d['mana']}, 'range': d['range'], 'levels': d['levels'], 'dispel': DISPEL.get(d['dispel']),
                            'melee': d['defense'] == DEFENSE_MELEE, 'nextSwing': bool(d['attributes0'] & NEXT_SWING), 'effects': typed_effects(sid, d)}
    return {
        'about': 'Classic 1.12 skills of the enemies of ' + ', '.join(ZONES) + ' (scripts/build_creature_spells.py; review docs/enemy-skills-2026-12-19.md). '
                 'skills: via list = creature_spells (seconds; checked every 1.2 s), via event = EventAI (checked every 0.5 s); flee = EventAI flee for '
                 'assistance at hp %. Effect amounts: points for creatureSpellPoints (src/core/classic-stats.js).',
        'source': {'repo': REPO, 'commit': COMMIT, 'files': [v[0] for v in FILES.values()], 'server': SERVER, 'rules': RULES,
                   'spells': str(SNAPSHOT.relative_to(ROOT)) + ' (Classic Era client ' + SPELL_BUILD + ', ' + SPELL_TABLES + ')'},
        'zones': ZONES, 'enemies': enemies, 'spells': spells,
    }


def refresh_snapshot(folder, texts):
    """Snapshot every spell the creature lists and EventAI of the zones' enemies use, with the spells they trigger."""
    tables = read_tables(folder)
    snap = json.loads(SNAPSHOT.read_text(encoding='utf-8'))['spells'] if SNAPSHOT.exists() else {}
    probe = build_ids(texts)
    while True:
        for sid in probe:
            if str(sid) not in snap:
                snap[str(sid)] = snapshot_spell(tables, sid)
        more = [s for s in spell_ids_of([{'spell': s} for s in probe], snap) if str(s) not in snap]
        if not more:
            break
        probe = probe + more
    SNAPSHOT.write_text(json.dumps({'source': 'Classic Era client ' + SPELL_BUILD + ' tables from wago.tools (' + SPELL_TABLES + '): SpellName (enUS, ruRU), SpellMisc, '
                                    'SpellEffect, SpellCastTimes, SpellDuration, SpellCategories, SpellRange, SpellPower, SpellLevels, SpellAuraOptions',
                                    'retrieved': time.strftime('%Y-%m-%d'), 'spells': dict(sorted(snap.items(), key=lambda kv: int(kv[0])))},
                                   ensure_ascii=False, indent=1) + '\n', encoding='utf-8')


def build_ids(texts):
    templates = {int(r['Entry']): r for r in sql_rows(texts['creature_template'], 'creature_template')}
    lists = {int(r['entry']): r for r in sql_rows(texts['creature_spells'], 'creature_spells')}
    eai = {}
    for r in sql_rows(texts['creature_ai_scripts'], 'creature_ai_scripts'):
        eai.setdefault(int(r['creature_id']), []).append(r)
    creatures = json.loads(CREATURES.read_text(encoding='utf-8'))['creatures']
    ids = []
    for key in zone_enemies():
        t = templates[creatures[key]['entry']]
        skills = list_skills(lists[int(t['SpellListId'])]) if int(t['SpellListId']) else []
        if t['AIName'] == 'EventAI':
            skills += event_skills(eai.get(int(t['Entry']), []), int(t['Entry']))[0]
        ids += [s['spell'] for s in skills]
    return ids


def main():
    parser = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    parser.add_argument('--raw', help='directory for the downloaded MaNGOS Zero SQL files')
    parser.add_argument('--check', action='store_true', help='fail if the committed file differs from a fresh build')
    parser.add_argument('--spell-csv', help='directory with the client tables from wago.tools to refresh ' + str(SNAPSHOT.relative_to(ROOT)))
    args = parser.parse_args()
    with tempfile.TemporaryDirectory() as tmp:
        raw = Path(args.raw) if args.raw else Path(tmp)
        raw.mkdir(parents=True, exist_ok=True)
        texts = fetch(raw)
    if args.spell_csv:
        refresh_snapshot(args.spell_csv, texts)
    snap = json.loads(SNAPSHOT.read_text(encoding='utf-8'))['spells']
    text = json.dumps(build(texts, snap), ensure_ascii=False, separators=(',', ':'))
    if args.check:
        if not OUT.exists() or OUT.read_text(encoding='utf-8') != text:
            raise SystemExit(f'{OUT.relative_to(ROOT)} differs from a fresh build: run python3 scripts/build_creature_spells.py')
    else:
        OUT.write_text(text, encoding='utf-8')
    print(f'{OUT.relative_to(ROOT)}: {len(text.encode())} bytes')


if __name__ == '__main__':
    sys.exit(main())
