from pathlib import Path
import base64
import json
import struct

MARKER = b'__AZEROT_CORE_ABILITY_PROGRESSION__'
PREFIX = b'__AZEROT_CORE_'
MAP_ASSETS = {
    'ELWYNN': 'elwynn.png',  # owner's art, was a WebP in src/css-assets until 2026-12-11
    'REDRIDGE': 'redridge.png',  # owner's art, was a WebP in src/css-assets until 2026-12-11
    'WESTFALL': 'westfall.png',
    'LOCHMODAN': 'loch-modan.png',
    'WETLANDS': 'wetlands.png',
    'DUSKWOOD': 'duskwood.png',
    'CONTINENT': 'eastern-kingdoms.png',  # the world map
    'KALIMDOR': 'kalimdor.png',
    'TIRISFAL': 'tirisfal-glades.png',
    'HILLSBRAD': 'hillsbrad.png',
    'ALTERAC': 'alterac.png',  # owner's art since 2026-12-11
    'ARATHI': 'arathi.png',
    'STRANGLETHORN': 'stranglethorn.png',
    'DUNMOROGH': 'dun-morogh.png',
    'BADLANDS': 'badlands.png',
    'TELDRASSIL': 'teldrassil.png',
    'DARKSHORE': 'darkshore.png',
    'MOONGLADE': 'moonglade.png',
    'DEADWIND': 'deadwind-pass.png',
    'SWAMP_OF_SORROWS': 'swamp-of-sorrows.png',
}
# Generated data literals (scripts/build_talent_window.py, build_spec_sound.py, build_level_sound.py, build_quest_sound.py, build_elite_frame.py write these files).
DATA_PREFIX = b'__AZEROT_DATA_'
DATA_FILES = {
    'TALENT_WINDOW': 'talent-window.json',
    'SPEC_SOUND': 'spec-sound.json',
    'LEVEL_SOUND': 'level-sound.json',
    'QUEST_SOUND': 'quest-sound.json',
    'ELITE_FRAME': 'elite-frame.json',
    'QUEST_DATA': 'quest-data.json',  # scripts/build_quest_data.py (quest machine)
    'QUEST_XP': 'quest-xp.json',  # scripts/build_quest_data.py (quest machine)
    'QUEST_FIGHTS': 'quest-fights.json',  # scripts/build_quest_data.py (quest machine: fights for the engine)
    'WORLD_LOOT': 'world-loot.json',  # scripts/build_world_loot.py (LOOT-05: Classic loot tables of the ordinary enemies, random suffixes)
    'VENDOR_GOODS': 'vendor-goods.json',  # scripts/build_vendor_goods.py (LOOT-04: weapons and armour of the Classic vendors, prices)
    'DUNGEON_LOOT': 'dungeon-loot.json',  # scripts/build_dungeon_loot.py (LOOT-03: Classic loot tables of the dungeon bosses)
    'CLASSIC_STATS': 'classic-stats.json',  # scripts/build_classic_data.py (STAT-01: Classic hero numbers)
    'CLASSIC_CREATURES': 'classic-creatures.json',  # scripts/build_classic_data.py (STAT-01: Classic creatures of the enemies)
    'CLASSIC_OUTFITS': 'classic-outfits.json',  # scripts/build_classic_data.py (STAT-01: companion full sets from Classic items)
    'START_OUTFITS': 'start-outfits.json',  # scripts/build_start_outfits.py (STAT-01 E2v: Classic starting outfits by race and class)
    'RECOVERY': 'recovery.json',  # scripts/build_recovery_data.py (food and water a new hero starts with, a mage's conjured food and water)
    'GRAVEYARDS': 'graveyards.json',  # scripts/build_graveyards.py (Classic graveyards of the zones, the speed of a spirit)
    'CLASSIC_SPELLS': 'classic-spells.json',  # scripts/build_classic_data.py (STAT-01 E2b: Classic ranks of the anchor spells)
    'CLASSIC_COOLDOWNS': 'classic-cooldowns.json',  # scripts/build_classic_data.py (6 s turn budget: Classic cooldowns of rage and energy abilities)
    'CLASSIC_RESOURCE_RANKS': 'classic-resource-ranks.json',  # scripts/build_classic_data.py (STAT-01 E4: Classic trainer ranks of the warrior's rage abilities)
    'CLASSIC_PETS': 'classic-pets.json',  # scripts/build_classic_data.py (STAT-01 E7 K2: Classic pet bodies and pet spell ranks)
    'RARE_ENEMIES': 'rare-enemies.json',  # scripts/build_rare_enemies.py (rare enemies on the zone maps: places, respawn, bodies, skills, loot)
    'FLIGHT_PATHS': 'flight-paths.json',  # scripts/build_flight_paths.py (gryphons: flight points, direct flights, prices)
    'AUCTION_GOODS': 'auction-goods.json',  # scripts/build_auction_goods.py (LOOT-02: what the auction trades)
    'ITEM_BINDS': 'item-binds.json',  # scripts/build_item_binds.py (what Classic binds when picked up: the mail and the auction do not take it)
    'DURABILITY': 'durability.json',  # scripts/build_durability.py (Classic durability of weapons and armour, the price of a lost point)
    'CLASSIC_CREATURE_SPELLS': 'classic-creature-spells.json',  # scripts/build_creature_spells.py (Slice 1 step 5: Classic skills of the enemies)
}

# Classic spell sounds for the battle (script-06/175): the table and its files, assembled at build time — no copy in src/generated.
def spell_sounds(root):
    table = json.loads((Path(root) / 'scripts/data/classic-spell-sounds.json').read_text(encoding='utf-8'))
    files = {}
    for name in table['files']:
        raw = (Path(root) / 'src/assets/audio/spells' / (name + '.ogg')).read_bytes()
        if raw[:4] != b'OggS':
            raise ValueError('Spell sound must be Ogg: ' + name)
        files[name] = 'data:audio/ogg;base64,' + base64.b64encode(raw).decode('ascii')
    # Every section goes into the game: a list of them by hand lost the mail (2027-01-01).
    return json.dumps({**{k: v for k, v in table.items() if k not in ('source', 'retrieved', 'silent')}, 'files': files}, separators=(',', ':')).encode()

# Classic weapon blows (script-06/175), ambience and zone music (script-03): the tables of scripts/data and only the files they use.
def sound_files(root, folder, ids):
    kinds = {'music': ('mp3', 'audio/mpeg', (b'ID3', b'\xff\xfb')), 'weapons': ('ogg', 'audio/ogg', (b'OggS',)), 'ambience': ('ogg', 'audio/ogg', (b'OggS',)), 'voices': ('ogg', 'audio/ogg', (b'OggS',)), 'speech': ('ogg', 'audio/ogg', (b'OggS',))}
    ext, mime, heads = kinds[folder]
    files = {}
    for name in sorted(ids):
        raw = (Path(root) / 'src/assets/audio' / folder / ('%s.%s' % (name, ext))).read_bytes()
        if not raw.lstrip(b'\0').startswith(heads):  # 53301: the client's own file begins with silence
            raise ValueError('Not a sound: %s/%s.%s' % (folder, name, ext))
        files[name] = 'data:' + mime + ';base64,' + base64.b64encode(raw).decode('ascii')
    return files

def battle_sounds(root):
    data = Path(root) / 'scripts/data'
    table = json.loads((data / 'classic-battle-sounds.json').read_text(encoding='utf-8'))
    # every shield of the game is metal (scripts/build_creature_weapons.py): the wooden block stays out of the build
    weapons = {k: {event: ids for event, ids in v.items() if event != 'blockWood'} for k, v in table['weapons'].items()}
    used = {f for group in (weapons, table['shots']) for v in group.values() for ids in v.values() for f in ids}
    creatures = json.loads((data / 'classic-creature-weapons.json').read_text(encoding='utf-8'))['creatures']
    creatures.update(json.loads((Path(root) / 'src/generated/rare-enemies.json').read_text(encoding='utf-8'))['weapons'])
    files = sound_files(root, 'weapons', used)
    files.update(sound_files(root, 'voices', {f for v in table['voices'].values() for ids in v.values() for f in ids} - used))
    files.update(sound_files(root, 'speech', {f for v in table['speech'].values() for ids in v.values() for f in ids}))
    return json.dumps({'weapons': weapons, 'shots': table['shots'], 'creatures': creatures, 'who': table['who'], 'voices': table['voices'], 'speech': table['speech'], 'files': files}, separators=(',', ':')).encode()

def place_sounds(root):
    table = json.loads((Path(root) / 'scripts/data/classic-battle-sounds.json').read_text(encoding='utf-8'))
    zones = {k: {**{time: z[time][0] for time in ('day', 'night') if z[time]}, 'music': z['music']} for k, z in table['zones'].items()}
    music = {mood: {time: [f for f in m[time] if f in m['files']] for time in ('day', 'night')} for mood, m in table['music'].items() if m['files']}
    files = sound_files(root, 'ambience', {z[time] for z in zones.values() for time in ('day', 'night') if time in z})
    files.update(sound_files(root, 'music', {f for m in music.values() for ids in m.values() for f in ids}))
    edges = json.loads((Path(root) / 'scripts/data/sound-edges.json').read_text(encoding='utf-8'))  # where a track is heard: scripts/build_track_edges.py
    edges = {k: v for k, v in edges.items() if k.startswith('az-') or int(k) in files}
    return json.dumps({'zones': zones, 'music': music, 'edges': edges, 'files': files}, separators=(',', ':')).encode()

# Pictures of the dungeon rooms behind the battle (script-06/240): src/assets/rooms/<ENCOUNTERS key>-{phone,pc}.webp, renders of the client's 3D model
# of the room (docs/evidence/dungeon-render-2026-12-24/README.md, final.py), not darkened: the style does that.
def room_art(root):
    art = {}
    for path in sorted((Path(root) / 'src/assets/rooms').glob('*.webp')):
        room, _, screen = path.stem.rpartition('-')
        raw = path.read_bytes()
        if screen not in ('phone', 'pc') or raw[:4] != b'RIFF' or raw[8:12] != b'WEBP':
            raise ValueError('Not a room picture: ' + path.name)
        art.setdefault(room, {})[screen] = 'data:image/webp;base64,' + base64.b64encode(raw).decode('ascii')
    for room, pictures in art.items():
        if len(pictures) != 2:
            raise ValueError('A room needs a phone and a PC picture: ' + room)
    return json.dumps(art, separators=(',', ':')).encode()

# Pictures of the wings of a dungeon and its loading screen (script-06/221): src/assets/wings.
def wing_art(root):
    art = {}
    for path in sorted((Path(root) / 'src/assets/wings').glob('*.webp')):
        raw = path.read_bytes()
        if raw[:4] != b'RIFF' or raw[8:12] != b'WEBP':
            raise ValueError('Not a picture of a wing: ' + path.name)
        art[path.stem] = 'data:image/webp;base64,' + base64.b64encode(raw).decode('ascii')
    return json.dumps(art, separators=(',', ':')).encode()

# Pictures of the client's own spell models (scripts/build_classic_spell_art.py): the table and its files.
def spell_art(root):
    table = json.loads((Path(root) / 'scripts/data/classic-spell-art.json').read_text(encoding='utf-8'))
    for name, a in table['art'].items():
        raw = (Path(root) / 'src/assets/spells' / (name + '.webp')).read_bytes()
        if raw[:4] != b'RIFF' or raw[8:12] != b'WEBP':
            raise ValueError('Not a spell picture: ' + name)
        a['src'] = 'data:image/webp;base64,' + base64.b64encode(raw).decode('ascii')
    table['foes'] = json.loads((Path(root) / 'scripts/data/classic-foe-looks.json').read_text(encoding='utf-8'))['looks']
    return json.dumps({k: table[k] for k in ('art', 'auras', 'foes')}, separators=(',', ':')).encode()

ASSET_TABLES = {'SPELL_ART': spell_art, 'SPELL_SOUND': spell_sounds, 'BATTLE_SOUND': battle_sounds, 'PLACE_SOUND': place_sounds, 'ROOM_ART': room_art, 'WING_ART': wing_art}

def inline_data(data, root):
    for key, table in ASSET_TABLES.items():
        marker = DATA_PREFIX + key.encode() + b'__'
        if data.count(marker) > 1:
            raise ValueError('Duplicate data marker: ' + key)
        if marker in data:
            data = data.replace(marker, table(root), 1)
    for key, filename in DATA_FILES.items():
        marker = DATA_PREFIX + key.encode() + b'__'
        if marker not in data:
            continue
        if data.count(marker) != 1:
            raise ValueError('Duplicate data marker: ' + key)
        payload = (Path(root) / 'src' / 'generated' / filename).read_bytes()
        if not payload.strip() or b'\n' in payload or b'</script' in payload.lower() or b'__AZEROT_' in payload:
            raise ValueError('Unsafe generated data: ' + filename)
        data = data.replace(marker, payload, 1)
    if DATA_PREFIX in data:
        raise ValueError('Unresolved data marker')
    return data

def inline_core(data, root):
    data = inline_data(data, root)
    modules = {MARKER: 'ability-progression.js', b'__AZEROT_CORE_TALENTS__': 'talents.js', b'__AZEROT_CORE_WORLD_MAPS__': 'world-maps.js', b'__AZEROT_CORE_ENEMIES__': 'enemies.js', b'__AZEROT_CORE_CLASSIC_STATS__': 'classic-stats.js', b'__AZEROT_CORE_SPELL_FX__': 'spell-fx.js', b'__AZEROT_CORE_WEAPON_BLOWS__': 'weapon-blows.js', b'__AZEROT_CORE_RECOVERY__': 'recovery.js', b'__AZEROT_CORE_REST__': 'rest.js', b'__AZEROT_CORE_HEARTH__': 'hearth.js', b'__AZEROT_CORE_ITEM_BONUSES__': 'item-bonuses.js', b'__AZEROT_CORE_RARE_SPAWNS__': 'rare-spawns.js', b'__AZEROT_CORE_SPIRIT__': 'spirit.js', b'__AZEROT_CORE_DURABILITY__': 'durability.js', b'__AZEROT_CORE_FLIGHTS__': 'flights.js', b'__AZEROT_CORE_TRAVEL__': 'travel.js', b'__AZEROT_CORE_AUCTION__': 'auction.js', b'__AZEROT_CORE_MAIL__': 'mail.js', b'__AZEROT_CORE_SUMMON__': 'summon.js', b'__AZEROT_CORE_MOTION__': 'motion.js', b'__AZEROT_CORE_DUNGEON_RUN__': 'dungeon-run.js', b'__AZEROT_CORE_QUEST_FOES__': 'quest-foes.js'}
    for marker, filename in modules.items():
        if marker not in data:
            continue
        if data.count(marker) != 1:
            raise ValueError('Duplicate core module marker')
        payload = (Path(root) / 'src' / 'core' / filename).read_bytes()
        if not payload.strip() or b'</script' in payload.lower() or PREFIX in payload:
            raise ValueError('Unsafe or recursive core module source')
        if filename == 'world-maps.js':
            for key, image in MAP_ASSETS.items():
                raw = (Path(root) / 'src' / 'assets' / image).read_bytes()
                if raw[:8] != b'\x89PNG\r\n\x1a\n' or len(raw) < 24 or raw[12:16] != b'IHDR':
                    raise ValueError('Zone map must be a real PNG: ' + image)
                width, height = struct.unpack('>II', raw[16:24])
                if not width or not height:
                    raise ValueError('Invalid PNG dimensions: ' + image)
                # The game shows the sharp map (scripts/sharpen_zone_maps.py: 3x, 50/50 with the original); the PNG is its source and gives the ratio.
                sharp = (Path(root) / 'src' / 'assets' / (image[:-4] + '.webp')).read_bytes()
                if sharp[:4] != b'RIFF' or sharp[8:16] != b'WEBPVP8 ' or sharp[23:26] != b'\x9d\x01\x2a':
                    raise ValueError('Sharp zone map must be a lossy WebP: ' + image[:-4] + '.webp')
                sw, sh = struct.unpack('<HH', sharp[26:30])
                if (sw & 0x3fff, sh & 0x3fff) != (width * 3, height * 3):
                    raise ValueError('Sharp zone map must be 3x its PNG (rerun scripts/sharpen_zone_maps.py): ' + image[:-4] + '.webp')
                replacements = {
                    ('__AZEROT_WORLD_MAP_' + key + '__').encode(): b'data:image/webp;base64,' + base64.b64encode(sharp),
                    ('__AZEROT_WORLD_RATIO_' + key + '__').encode(): str(width).encode() + b' / ' + str(height).encode(),
                }
                for token, value in replacements.items():
                    if payload.count(token) != 1:
                        raise ValueError('Missing or duplicate map marker: ' + key)
                    payload = payload.replace(token, value)
            if b'__AZEROT_WORLD_' in payload:
                raise ValueError('Unresolved world-map marker')
        data = data.replace(marker, payload, 1)
    if PREFIX in data:
        raise ValueError('Unresolved core module marker')
    return data
