"""WoW Classic sounds of weapon blows, places and zone music (PLAN item 7; used by the battle sound of chat Б).

Client tables (wago.tools): WeaponSwingSounds2 (swing by weapon size), WeaponImpactSounds (blow by weapon kind and target material, parry, shield block),
AreaTable -> SoundAmbience / ZoneMusic, SoundKitEntry -> FileDataID. The impact columns were read off the client file names:
0 flesh, 1 chain, 2 plate, 3 metal shield, 4 wooden shield, 5 parried by metal, 6 parried by wood (7 wood, 8 stone, 9 ethereal are left out: no such target data in the game).
Shots are not in a weapon table: the kits were found by their file names (sound/item/weapons/bow, gun, sound/spells/shootwandlaunch*).

Voices of the fighters (owner 2027-01-01: death, pain and attack of the enemies and the heroes): creature_template.ModelId1 (MaNGOS Zero, pinned in
build_classic_data.py) -> CreatureDisplayInfo.SoundID, or CreatureModelData.SoundID when it is 0 -> CreatureSoundData: aggro, exertion (the shout of a blow),
injury, death. A hero has the voice of the player model of its race and sex (ChrRaces), a druid in a form that of the form, a pet that of its creature or family.
An event the client leaves empty is left out here: a player model has no aggro but for the human man.

Output: scripts/data/classic-battle-sounds.json and src/assets/audio/{weapons,ambience,voices}/<FileDataID>.ogg, speech/<language><FileDataID>.ogg, music/<FileDataID>.mp3 (bytes unchanged; the site names the music .ogg, the bytes are MP3). Several files of one list are variants: play one at random.
Music: every track of a mood (owner 2026-12-24); MUSIC_FILES would limit it, the full list stays in "music[..].all".

Run (network, ffprobe):  mkdir D; for t in WeaponSwingSounds2 WeaponImpactSounds ItemSubClass SoundKitEntry AreaTable WMOAreaTable SoundAmbience ZoneMusic
  CreatureDisplayInfo CreatureModelData CreatureSoundData ChrRaces VocalUISounds;
  do curl -s "https://wago.tools/db2/$t/csv?build=1.15.9.71313" -o D/$t.csv; done;  python3 scripts/build_classic_battle_sounds.py D 1.15.9.71313
World of Warcraft sounds are copyright Blizzard Entertainment (src/assets/audio/NOTICE.md); no licence is granted.
"""
import collections
import concurrent.futures
import csv
import hashlib
import json
import subprocess
import sys
from pathlib import Path

from build_classic_data import FILES, download, sql_rows

ROOT = Path(__file__).resolve().parents[1]
OUT, AUDIO = ROOT / 'scripts/data/classic-battle-sounds.json', ROOT / 'src/assets/audio'
MUSIC_FILES = None  # tracks per mood; None = every one (owner 2026-12-24)
# weapon kind of the game (WEAPON_TYPES) -> Classic ItemSubClass, one-handed / two-handed
WEAPON = {'axe': 0, 'axe2h': 1, 'mace': 4, 'mace2h': 5, 'polearm': 6, 'sword': 7, 'sword2h': 8, 'staff': 10, 'fist': 13, 'dagger': 15}
COLUMN = {'flesh': 0, 'chain': 1, 'plate': 2, 'blockMetal': 3, 'blockWood': 4, 'parryMetal': 5, 'parryWood': 6}
SHOT = {'bow': {'load': 1144, 'fire': 1146, 'impact': 4296}, 'gun': {'load': 1147, 'fire': 1148},
        'wand': {'arcane': 5414, 'fire': 5415, 'holy': 5416, 'nature': 5418, 'frost': 5417, 'shadow': 5419}}
# zone or dungeon of the game -> AreaTable (all of them: scripts/test_battle_sound_tables.cjs); the clip of the ambience plays in a loop
AREA = {'elwynn': 12, 'redridge': 44, 'westfall': 40, 'lochmodan': 38, 'duskwood': 10, 'stormwind': 1519, 'wetlands_route': 11, 'hillsbrad': 267, 'alterac': 36, 'arathi': 45, 'stranglethorn': 33, 'dunmorogh': 1, 'tirisfal': 85, 'badlands': 3, 'teldrassil': 141, 'darkshore': 148, 'moonglade': 493, 'deadwind': 41, 'swampofsorrows': 8, 'deadmines': 1581}
# Places whose sounds the client keeps on the building (AreaTable is empty there): WMOAreaTable, WMOID and WMOGroupID; -1 is the whole building.
# The Stockade is building 723 (map 34, docs/evidence/dungeon-render-2026-12-24/README.md). Its boss rooms with music of their own: the part of the building
# (WMO group, MOGP uniqueID) the boss stands in (`creature` of VMaNGOS); Kam's and Bruegal's cells have none, there the music of the building plays.
# The Deadmines are building 500 (map 36, docs/evidence/deadmines-2026-12-25/README.md): the hall of Rhahk'Zor, the Mast Room, the Goblin Foundry and VanCleef's cabin.
# Gnomeregan is building 1220 (map 90, kz_gnomeragon.wmo): no room of it has music of its own.
WMO = {'gnomeregan': (1220, -1), 'stockade': (723, -1), 'stock_targorr': (723, 2815), 'stock_ward': (723, 7267), 'stock_hamhock': (723, 2821), 'stock_thredd': (723, 2822),
       # Scarlet Monastery (map 189): a building a wing, 1629 the Graveyard, 1631 the Library (docs/evidence/monastery-2027-01-02/README.md): the Forlorn Cloister,
       # the Honor's Tomb, the Huntsman's Cloister and Doan's Athenaeum.
       'monastery_graveyard': (1629, -1), 'smg_yard': (1629, 7897), 'smg_alley': (1629, 7897), 'smg_fallen': (1629, 7897), 'smg_ironspine': (1629, 7897), 'smg_azshir': (1629, 7897), 'smg_crypt': (1629, 7893), 'smg_thalnos': (1629, 7893),
       'monastery_library': (1631, -1), 'sml_kennel': (1631, 7947), 'sml_loksey': (1631, 7947), 'sml_doan': (1631, 7938),
       # 1632 the Armory: the Training Grounds, the Footman's Armory, the Crusader's Armory, the Hall of Champions; 1630 the Cathedral: the Chapel Gardens, the Crusader's Chapel.
       'monastery_armory': (1632, -1), 'sma_parade': (1632, 7959), 'sma_hall': (1632, 7957), 'sma_racks': (1632, 7957), 'sma_cannon': (1632, 7962), 'sma_herod': (1632, 7950),
       'monastery_cathedral': (1630, -1), 'smc_court': (1630, 7914), 'smc_fountain': (1630, 7914), 'smc_porch': (1630, 7914), 'smc_leftnave': (1630, 7905), 'smc_rightnave': (1630, 7905), 'smc_sacristy': (1630, 7905), 'smc_mograine': (1630, 7905), 'smc_fairbanks': (1630, 7905),
       'dm_rhahk': (500, 203), 'dm_sneed': (500, 246), 'dm_mast': (500, 246), 'dm_gilnid': (500, 214), 'vancleef': (500, 210)}

# Music that belongs to no area: the spirit runs to its body (script-06/187) -> ZoneMusic of the client, sound records 3820 and 3821. The ambience is the zone's.
STATE = {'spirit': 36}

# Voices: event of the game -> column of CreatureSoundData
VOICE = {'aggro': 'SoundAggroID', 'attack': 'SoundExertionID', 'attackCrit': 'SoundExertionCriticalID', 'hurt': 'SoundInjuryID', 'hurtCrit': 'SoundInjuryCriticalID', 'death': 'SoundDeathID'}
RACE = {'human': 1, 'orc': 2, 'dwarf': 3, 'nelf': 4, 'gnome': 7}  # the races of the game (RACES, script-05/090; the orc is Gul'dan of the tavern) -> ChrRaces
FORM = {'bear': 2281, 'cat': 892, 'moonkin': 15374}  # the night elf's forms -> CreatureDisplayInfo (Unit::GetModelForForm of the 1.12 servers)
LANG = {'ru': 'ruru', 'en': 'enus'}  # the languages of the spoken lines: the folder of the file -> the client
DEMON = {'imp': 416, 'voidwalker': 1860, 'succubus': 1863, 'felhunter': 417}  # creature_template
FAMILY = {'wolf': 1, 'cat': 2, 'turtle': 21, 'owl': 26}  # CreatureFamily: the voice most creatures of the family have


def voice_tables(folder, rd, kit):
    download(folder, {'creature_template': FILES['creature_template']})
    path, sha = FILES['creature_template']; raw = (Path(folder) / Path(path).name).read_bytes()
    if hashlib.sha256(raw).hexdigest() != sha: raise SystemExit('creature_template: not the pinned file')
    template = {r['Entry']: r for r in sql_rows(raw.decode('utf-8'), 'creature_template')}
    display, model, sound = ({r['ID']: r for r in rd(t)} for t in ('CreatureDisplayInfo', 'CreatureModelData', 'CreatureSoundData'))
    of_display = lambda i: int(display[i]['SoundID'] if display[i]['SoundID'] != '0' else model[display[i]['ModelID']]['SoundID'])
    of = lambda entry: of_display(template[str(entry)]['ModelId1'])
    foes = {}
    for name in ('classic-creatures', 'rare-enemies'): foes.update(json.loads((ROOT / 'src/generated' / (name + '.json')).read_text(encoding='utf-8'))['creatures'])
    who = {'creature:' + k: of(c['entry']) for k, c in sorted(foes.items())}
    races = {int(r['ID']): r for r in rd('ChrRaces')}
    who.update({'hero:%s-%s' % (k, sex): of_display(races[i][column]) for k, i in RACE.items() for sex, column in (('male', 'MaleDisplayID'), ('female', 'FemaleDisplayID'))})
    who.update({'form:' + k: of_display(str(i)) for k, i in FORM.items()}); who.update({'pet:' + k: of(i) for k, i in DEMON.items()})
    for k, family in FAMILY.items():
        who['pet:' + k] = collections.Counter(of_display(r['ModelId1']) for r in template.values() if r['Family'] == str(family) and r['ModelId1'] in display).most_common(1)[0][0]
    voices = {str(i): {e: kit(sound[str(i)][c]) for e, c in VOICE.items() if kit(sound[str(i)][c])} for i in sorted(set(who.values()))}
    return who, voices


def main(folder, build):
    rd = lambda t: list(csv.DictReader(open(Path(folder) / (t + '.csv'), encoding='utf-8')))
    kits = collections.defaultdict(list)
    for r in rd('SoundKitEntry'):
        if int(r['FileDataID']) not in kits[r['SoundKitID']]: kits[r['SoundKitID']].append(int(r['FileDataID']))
    kit = lambda i: kits.get(str(i), [])
    size = {int(r['SubClassID']): int(r['WeaponSwingSize']) for r in rd('ItemSubClass') if r['ClassID'] == '2'}
    swings = {(int(r['SwingType']), int(r['Crit'])): kit(r['SoundID']) for r in rd('WeaponSwingSounds2')}
    impacts = {(int(r['WeaponSubClassID']), int(r['ParrySoundType'])): r for r in rd('WeaponImpactSounds') if r['ImpactSource'] == '0'}
    weapons = {}
    for name, sub in WEAPON.items():
        rows = [impacts[k] for k in ((sub, 1), (sub, 0)) if k in impacts]  # the metal one first: a mace and a staff also have a wooden set
        row = rows[-1] if name == 'staff' else rows[0]
        weapons[name] = {'swing': swings[size[sub], 0], 'swingCrit': swings[size[sub], 1], **{k: kit(row['ImpactSoundID_%d' % c]) for k, c in COLUMN.items()},
                         **{k + 'Crit': kit(row['CritImpactSoundID_%d' % COLUMN[k]]) for k in ('flesh', 'chain', 'plate')}}
    shots = {w: {k: kit(i) for k, i in v.items()} for w, v in SHOT.items()}
    areas, amb, mus = ({r['ID']: r for r in rd(t)} for t in ('AreaTable', 'SoundAmbience', 'ZoneMusic'))
    zones, music = {}, {}
    parts = {(int(r['WMOID']), int(r['WMOGroupID'])): r for r in rd('WMOAreaTable') if r['NameSetID'] == '0'}
    for m in mus.values():  # a dungeon with one set of music plays it at night too (Gnomeregan)
        if m['SetName'] == 'Zone-Gnomeragon': m['Sounds_1'] = m['Sounds_0']
    for zone, area in [*AREA.items(), *WMO.items()]:
        a = areas[str(area)] if zone in AREA else parts[area]; whole = a if zone in AREA else parts[area[0], -1]
        s, m = amb[a['AmbienceID'] if a['AmbienceID'] != '0' else whole['AmbienceID']], mus[a['ZoneMusic'] if a['ZoneMusic'] != '0' else whole['ZoneMusic']];  # a part without its own sound has the building's
        mood = m['SetName'].replace('Zone-', '')
        zones[zone] = {'area': area, 'name': a['AreaName_lang'], 'day': kit(s['AmbienceID_0']), 'night': kit(s['AmbienceID_1']), 'music': mood}
        both = [kit(m['Sounds_0']), kit(m['Sounds_1'])]
        music[mood] = {'day': both[0], 'night': both[1], 'all': list(dict.fromkeys(both[0] + both[1]))}
    for state, row in STATE.items():
        m = mus[str(row)]; mood = m['SetName'].split(' (')[0]; both = [kit(m['Sounds_0']), kit(m['Sounds_1'])]
        zones[state] = {'zoneMusic': row, 'day': [], 'night': [], 'music': mood}
        music[mood] = {'day': both[0], 'night': both[1], 'all': list(dict.fromkeys(both[0] + both[1]))}
    # the game already has every track of these two moods (OWN_MUSIC of script-03, az-a1..7 = 53492..53494 and 53680..53683)
    take = {}
    for mood, m in music.items():
        m['files'] = [] if mood in ('Forest', 'Plains') else list(dict.fromkeys([m['day'][0], m['night'][0]] + m['all']))[:MUSIC_FILES]
        take.update({f: 'music' for f in m['files']})
    for z in zones.values(): take.update({f: 'ambience' for f in z['day'] + z['night']})
    for v in list(weapons.values()) + list(shots.values()):
        for name, l in v.items():
            if not l: raise SystemExit('empty sound kit: ' + name)
            take.update({f: 'weapons' for f in l})
    who, voices = voice_tables(folder, rd, kit)
    for v in voices.values(): take.update({f: 'voices' for l in v.values() for f in l if f not in take})

    # «Not enough mana» in the voice of the race and sex (VocalUISounds 15): the client has it in every language, the game keeps the Russian and the English record.
    speech = {}
    for r in rd('VocalUISounds'):
        race = {v: k for k, v in RACE.items()}.get(int(r['RaceID'])) if r['VocalUIEnum'] == '15' else None
        for n, sex in enumerate(('male', 'female')):
            if race: speech['%s-%s' % (race, sex)] = {lang: ['%s%d' % (lang, f) for f in kit(int(r['NormalSoundID_%d' % n]))] for lang in LANG}
    take.update({f: 'speech' for v in speech.values() for l in v.values() for f in l})

    def fetch(item):
        name, kind = item; lang, f = (name[:2], int(name[2:])) if kind == 'speech' else ('en', name); path = AUDIO / kind / ('%s.%s' % (name, 'mp3' if kind == 'music' else 'ogg')); path.parent.mkdir(parents=True, exist_ok=True)
        if not path.is_file() and not any(subprocess.run(['curl', '-sf', '-m', '100', '-o', str(path), 'https://wow.zamimg.com/sound-ids/%s/%s/%d/%d/%d.ogg' % (src, LANG[lang], f % 256, f, f)]).returncode == 0 for src in ('live', 'classic')):
            raise SystemExit('%d: not on wow.zamimg.com' % f)
        sec = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(path)], capture_output=True, text=True, check=True).stdout
        return str(name), [kind, round(float(sec), 2)]
    with concurrent.futures.ThreadPoolExecutor(8) as pool: files = dict(sorted(pool.map(fetch, take.items())))
    data = {'source': 'wago.tools db2, build ' + build + '; files wow.zamimg.com/sound-ids', 'retrieved': '2026-12-24', 'weapons': weapons, 'shots': shots, 'zones': zones, 'music': music, 'who': who, 'voices': voices, 'speech': speech, 'files': files}
    rows = lambda d: '{\n' + ',\n'.join('  %s: %s' % (json.dumps(k), json.dumps(v, separators=(',', ':'))) for k, v in d.items()) + '\n }'
    OUT.write_text('{\n' + ',\n'.join(' %s: %s' % (json.dumps(k), rows(v) if isinstance(v, dict) else json.dumps(v)) for k, v in data.items()) + '\n}\n', encoding='utf-8')
    print('%d weapon kinds, %d zones, %d voices, files: %s' % (len(weapons), len(zones), len(voices), dict(collections.Counter(v[0] for v in files.values()))))


if __name__ == '__main__':
    main(*sys.argv[1:3])
