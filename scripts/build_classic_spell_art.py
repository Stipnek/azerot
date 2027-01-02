"""WoW Classic pictures of the spells for the battle, class by class (owner 2027-01-02: «только оригиналы»): the client's own models are played and photographed frame by frame, nothing is drawn.

Chain (wago.tools): SpellXSpellVisual -> SpellVisualEvent -> SpellVisualKitEffect (type 2) -> SpellVisualKitModelAttach -> SpellVisualEffectName -> model file; docs/demos/paladin-originals.
Files of the build 1.13.0.28211, the oldest Classic there; every model names its own textures and skin. The camera looks down as the ground rings of the battle do (flat .42).
Light is added to what is behind it in the client, so a pixel keeps its colour and takes its brightness as transparency.

Output: src/assets/spells/<name>.webp and scripts/data/classic-spell-art.json:
  art:    name -> {file: model, w, h: a frame, x, y: the point of the model on the ground (or its middle) in the frame, yard: pixels, n, cols, fps; loop: [first, count] of what lasts, the rest before and after it}
  auras: ability id -> name of the strip
Run (network):  python3 -I scripts/build_classic_spell_art.py <empty folder for the client files outside the repository> [names: only these, the rest stay]
World of Warcraft art is copyright Blizzard Entertainment; no licence is granted.
"""
import json
import os
import subprocess
import sys
from multiprocessing import Pool
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from classic_spell_models import Canvas, Image, Model, Player, np, struct, view  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
OUT, TABLE, BUILD = ROOT / 'src/assets/spells', ROOT / 'scripts/data/classic-spell-art.json', '1.13.0.28211'
PITCH = 24.8  # sin = .42
# name: (model, kind, its sequence); an aura is a strip, one picture under another, that the page itself turns; a shield begins, lasts and ends; a loop is an endless turn; a missile is seen from above, flying up the picture, with what it leaves behind; a sweep flies down the picture, its clouds are plain squares in the client, here their edges melt away; ground is the consecrated earth, without the client's smoke (owner 2027-01-02: «только пол»)
ART = {
    'aura-devotion': (165948, 'aura', 0), 'aura-retribution': (166708, 'aura', 0), 'aura-concentration': (166557, 'aura', 0), 'aura-resistance': (166701, 'aura', 1),
    'seal': (166417, 'flash'), 'judgement': (166326, 'hit'),
    'bless-might': (166774, 'flash'), 'bless-wisdom': (166781, 'flash'), 'bless-salvation': (166779, 'flash'), 'bless-fury': (166772, 'flash'), 'bless-protection': (166776, 'flash'), 'fury': (166782, 'flash'),
    'shield-divine': (165961, 'shield'), 'shield-protection': (165700, 'shield'),
    'consecration': (165818, 'ground'), 'justice-cast': (166174, 'hit'), 'justice': (166175, 'hit'),
    'wrath': (166323, 'loop'), 'wrath-hit': (166329, 'hit'), 'wrath-sparks': (166328, 'flash'), 'exorcism': (166049, 'hit'),
    'holy-wrath-cast': (166732, 'hit'), 'holy-wrath-flight': (166332, 'loop'), 'holy-wrath': (166325, 'hit'), 'holy-sparks': (166324, 'flash'),
    'shock': (166354, 'hit'), 'shock-heal': (166292, 'flash'), 'holy-light': (166349, 'flash'), 'lay-hands': (166452, 'flash'), 'purify': (166667, 'flash'), 'cleanse': (165799, 'flash'),
    'turn-cast': (167141, 'hit'), 'turn': (166327, 'hit'), 'repentance': (166832, 'loop'), 'favor': (166419, 'hit'), 'hands': (166336, 'loop'), 'hands-high': (166337, 'loop'),
    'fear': (166066, 'shield'), 'fear-hit': (166065, 'hit'), 'fear-mind': (166067, 'flash'),
    # the mage
    'fire-hands': (166120, 'loop'), 'fire-throw': (166110, 'hit'), 'fireball': (166129, 'missile'), 'fire-hit': (166583, 'hit'), 'fireblast': (166113, 'hit'), 'scorch': (166766, 'hit'), 'pyroblast': (166674, 'missile'),
    'flamestrike': (166190, 'patch', 2000, 6500, 8400), 'burning': (166403, 'loop'), 'fire-ward': (166162, 'flash'), 'blastwave': (166144, 'area'),
    'frost-hands': (166381, 'loop'), 'frost-throw': (166382, 'loop'), 'frostbolt': (166214, 'missile'), 'frost-hit': (166370, 'hit'), 'chill': (166385, 'loop'), 'frostnova': (166210, 'area'), 'frozen': (166211, 'shield'),
    'cone': (165811, 'sweep'), 'blizzard': (165716, 'hit'), 'frost-armor': (166212, 'flash'), 'ice-armor': (166387, 'flash'), 'frost-ward': (166221, 'flash'), 'ice-barrier': (166392, 'shield'), 'ice-block': (166388, 'shield'),
    'arcane-hands': (166526, 'loop'), 'arcane-throw': (166524, 'hit'), 'arcane-missile': (165570, 'missile'), 'arcane-hit': (166525, 'hit'), 'intellect': (165585, 'flash'), 'polymorph': (166650, 'flash'), 'arcane-explosion': (165576, 'area'), 'arcane-explosion-hit': (165578, 'hit'),
    'dampen-magic': (165594, 'flash'), 'amplify-magic': (165562, 'flash'), 'remove-curse': (166695, 'flash'), 'counterspell': (165822, 'flash'), 'blink': (165715, 'hit'), 'evocation': (165873, 'loop'), 'storm-hands': (166492, 'loop'), 'mana-shield': (166540, 'shield'),
    'mage-armor': (166522, 'flash'), 'arcane-power': (165589, 'shield'), 'presence-of-mind': (166658, 'flash'), 'detect-magic': (165942, 'flash'), 'slow-fall': (166348, 'flash'), 'conjure': (165817, 'loop'),
    # the warlock and his demons
    'shadow-hands': (166807, 'loop'), 'shadowbolt': (165891, 'missile'), 'shadow-hit': (165890, 'hit'), 'shadowburn': (166558, 'hit'), 'conflagrate': (166115, 'hit'), 'immolate': (166401, 'hit'), 'corruption-hit': (166796, 'hit'), 'corruption': (166637, 'loop'),
    'curse-agony': (165852, 'flash'), 'curse-weakness': (165854, 'flash'), 'curse-elements': (165851, 'flash'), 'curse-recklessness': (165855, 'hit'), 'curse-exhaustion': (165853, 'flash'), 'curse-doom': (165858, 'flash'),
    'drain-life': (166471, 'shield'), 'drain-soul': (166923, 'shield'), 'drain-mana': (166538, 'shield'), 'rain-of-fire': (166677, 'hit', 450), 'hellfire': (166304, 'ring'), 'howl': (166427, 'area'), 'banish': (165648, 'shield'),
    'life-tap': (166470, 'flash'), 'dark-pact': (165762, 'flash'), 'dark-pact-head': (165763, 'flash'), 'shadow-ward': (166830, 'flash'), 'demon-skin': (165918, 'flash'),
    'summon-circle': (166994, 'loop'), 'summon': (166993, 'flash'), 'summon-hands': (166991, 'loop'), 'stone-hands': (165824, 'loop'),
    'fire-shield': (166157, 'flash'), 'blood-pact': (165722, 'flash'), 'blood-pact-hands': (165725, 'hit'), 'torment': (166835, 'hit'), 'consume': (166798, 'hit'), 'consume-hit': (166539, 'hit'), 'seduction': (166783, 'loop'), 'lash': (166443, 'flash'), 'lash-hit': (165646, 'hit'),
    'beam-life': (186214, 'ribbon'), 'beam-soul': (186185, 'ribbon'), 'beam-mana': (186202, 'ribbon'),  # the band of a drain: SpellVisualKitEffect type 1 -> SpellProceduralEffect type 0 -> SpellChainEffects 8 (Health Funnel 5), 10, 4 -> its texture
    # the priest
    'holy-fire': (166189, 'flash', 0, 2000), 'flash-heal': (166197, 'flash'), 'great-heal': (166273, 'flash'), 'lesser-heal': (166463, 'flash'), 'word-shield': (166342, 'shield'), 'renew-hit': (166697, 'flash'), 'renew': (166696, 'shield'), 'prayer': (166656, 'flash'),
    'dispel': (165955, 'flash'), 'cure': (166625, 'flash'), 'fortitude': (166356, 'flash'), 'spirit': (166351, 'flash'), 'fade': (166431, 'hit'), 'embrace': (166922, 'flash'), 'star-shards': (166980, 'loop'), 'mind-control': (166833, 'loop'), 'silence': (166836, 'loop'), 'shackle': (167144, 'shield'),
    'nova': (166350, 'area'), 'nova-cast': (166334, 'flash'), 'nova-hands': (166335, 'loop'), 'well': (166338, 'flash'), 'well-hands': (166339, 'loop'),
    'shadowform': (166808, 'cloak'), 'lightwell': (201046, 'loop', 3), 'stun': (166988, 'loop'), 'hellfire-hit': (166303, 'flash', 0, 1300),
    # the druid
    'wrath-hands': (167214, 'loop'), 'green-bolt': (167213, 'missile'), 'green-hit': (167212, 'flash', 0, 2200), 'nature-hands': (166605, 'loop'), 'nature-throw': (166602, 'flash'), 'healing-touch': (166703, 'flash'), 'paw': (166546, 'hit'), 'moonfire': (166593, 'flash', 0, 2000),
    'rejuvenation': (166694, 'flash'), 'thorns': (167114, 'flash'), 'thorn-sparks': (167115, 'flash'), 'roots': (166042, 'shield'), 'shapeshift': (165970, 'flash'), 'roar': (167093, 'hit'), 'maul': (166549, 'flash', 350), 'bleed': (165737, 'hit'), 'demo-wave': (165930, 'flash'), 'demo-mark': (165931, 'flash'),
    'rage-hands': (165728, 'loop'), 'cure-poison': (166626, 'flash'), 'swipe': (167004, 'flash', 600), 'faerie-fire': (166061, 'shield'), 'sleep': (166891, 'loop'), 'starfire': (166973, 'flash'), 'claws': (166550, 'flash', 100), 'rake': (166679, 'flash', 150), 'tiger-roar': (165672, 'hit'),
    'tiger-fury': (165673, 'shield'), 'cower': (167117, 'flash'), 'tranquility': (167134, 'loop'), 'tranquility-heal': (167135, 'flash'), 'bite': (166068, 'flash'), 'hurricane': (165768, 'flash'), 'barkskin': (165655, 'shield'), 'swarm': (166421, 'loop'), 'swiftness': (165987, 'flash', 0, 2200), 'charge-dust': (165976, 'flash'), 'charge-hold': (166898, 'shield'),
    # the hunter and his beast; a trap is an object of the world (gameobject_template → GameObjectDisplayInfo), its fourth movement is the spring going off
    'arcane-shot': (165592, 'missile'), 'volley-shot': (165596, 'missile'), 'serpent-shot': (166648, 'missile'), 'serpent-hit': (165679, 'flash', 0, 1900), 'scorpid-shot': (166767, 'missile'), 'scorpid-hit': (165821, 'flash', 0, 1700), 'multi-shot': (166598, 'missile'), 'multi-hit': (166597, 'hit'),
    'dazed': (166763, 'loop'), 'scattered': (165815, 'loop'), 'scatter-hit': (166131, 'flash'), 'hawk': (165615, 'hit'), 'monkey': (165616, 'hit'), 'cheetah': (165614, 'hit'), 'wild-aspect': (166664, 'hit'), 'trueshot': (166658, 'flash'), 'rapid-fire': (166682, 'flash'),
    'mark-arrow': (166363, 'loop'), 'mark-aim': (166362, 'flash'), 'wing-clip': (166534, 'hit'), 'strike-hit': (166986, 'hit'), 'counterattack': (166900, 'flash'), 'deterrence': (165947, 'flash'), 'deterring': (165947, 'loop'), 'pet-mend': (166696, 'flash'), 'pet-revive': (166709, 'flash'), 'raised': (166704, 'flash'),
    'trap-ice': (201008, 'trap'), 'trap-frost': (201009, 'trap'), 'trap-fire': (201049, 'trap'), 'trap-blast': (200981, 'trap'), 'immolation': (166401, 'flash'), 'shell-shield': (166359, 'loop'), 'screech-wave': (165658, 'flash'), 'screech-hit': (165646, 'flash'),
    # the rogue; the strokes of his blade hang before him in the client, here they lie on the one he strikes
    'sinister': (166878, 'flash'), 'finisher-hands': (166047, 'loop'), 'blade-stroke': (165645, 'flash'), 'gouge-hands': (166255, 'loop'), 'sprint': (166951, 'flash'), 'slice-dice': (166892, 'flash'), 'sap-stroke': (166761, 'flash'), 'kick': (166437, 'flash'),
    'armor-break': (166055, 'flash', 0, 2000), 'vanish-smoke': (167151, 'flash'), 'low-blow': (165786, 'flash'), 'kidney-stroke': (166438, 'flash'), 'poison-hit': (166643, 'flash', 0, 1200), 'adrenaline': (165554, 'loop'), 'ghost-hit': (166239, 'flash'), 'riposte-hit': (165949, 'flash'),
    # the warrior
    'thunder-ground': (167120, 'area', 0, 2000), 'thunder-hands': (166488, 'loop'), 'thunder-hit': (166496, 'flash'), 'sunder-hit': (166996, 'flash'), 'shield-hit': (166841, 'flash'), 'shield-block': (166842, 'flash'), 'cleave-stroke': (165796, 'flash'), 'cleave-hit': (165798, 'flash'),
    'retaliation': (166705, 'loop'), 'chall-wave': (165783, 'flash'), 'battle-shout': (165658, 'flash'), 'wall': (165914, 'flash'), 'slam-hit': (166890, 'flash'), 'whirl': (167199, 'flash', 300, 1300), 'reckless': (166685, 'loop'), 'deathwish-hands': (165908, 'loop'), 'slow-mark': (166638, 'flash'),
    # the enemies: only what no class has (scripts/build_classic_foe_looks.py says which spell shows what)
    'fire-stream': (166122, 'loop'), 'firebolt': (166128, 'missile'), 'fire-burst': (166134, 'flash', 0, 2200), 'fire-orbs': (166159, 'loop'), 'fire-breath': (165964, 'sweep'), 'fire-shock': (166186, 'flash', 0, 1700), 'ember-hands': (166402, 'loop'),
    'explosion': (166116, 'flash'), 'detonation': (166193, 'hit', 0, 1700), 'great-explosion': (165744, 'flash'), 'dynamite': (165980, 'missile'), 'small-shot': (166158, 'missile'), 'piercing-shot': (166331, 'missile'), 'boulder': (165756, 'missile'), 'wrench': (166579, 'missile'), 'spikes': (166571, 'missile'),
    'shock-hit': (166844, 'flash', 0, 1700), 'lightning-hit': (165780, 'flash', 0, 1700), 'lightning': (166497, 'missile'), 'lightning-arc': (166504, 'missile'), 'orbs-cast': (166499, 'flash'), 'lightning-orbs': (166500, 'loop'),
    'poison-burst': (166644, 'flash', 0, 1500), 'plague-burst': (165738, 'flash'), 'poison-bolt': (166254, 'missile'), 'acid-breath': (165552, 'sweep'), 'moss-glow': (166604, 'flash', 0, 1200), 'radiation': (166278, 'loop'),
    'net': (166616, 'shield'), 'net-throw': (166615, 'loop'), 'web': (167195, 'shield'), 'web-throw': (167194, 'loop'), 'frost-breath': (166215, 'sweep'), 'numbing': (166213, 'flash'), 'frost-guard': (166823, 'flash'),
    'guard-sign': (165915, 'flash'), 'gaze': (166762, 'flash'), 'hex-hands': (165563, 'loop'), 'hex-ward': (165564, 'shield'), 'blood-curse': (166794, 'flash'), 'curse-hands': (166811, 'loop'), 'shadow-burst': (165837, 'flash'), 'shadow-shroud': (165839, 'loop'), 'slime': (165838, 'loop'),
    'shadow-change': (166795, 'flash'), 'dead-howl': (166428, 'flash'), 'mana-burn': (166537, 'flash'), 'smoke-burst': (165958, 'flash'), 'smoke-flash': (166834, 'flash'), 'dust-wind': (165862, 'loop'), 'snowmane': (167143, 'flash'), 'mass-dispel': (166932, 'flash'), 'pacify': (166531, 'flash'), 'arcane-bolt': (165573, 'missile')}  # spell 724 summons an object: SpellEffect 50 -> object 181102 -> GameObjectDisplayInfo 6671
DARK = 'shadow-hands shadow-hit shadowburn corruption-hit corruption curse-weakness curse-elements curse-exhaustion curse-doom drain-life drain-soul drain-mana life-tap demon-skin shadow-ward stone-hands torment vanish-smoke poison-hit consume silence shackle mind-control shadowform lightwell shadow-shroud shadow-change frost-guard mana-burn blood-curse dust-wind slime curse-hands'.split()  # black smoke covers what is behind it: these lie over the battle, the rest adds its light
AURAS = {'aura-devotion': 'devotion', 'aura-retribution': 'retaura', 'aura-concentration': 'concaura', 'aura-resistance': 'sanctaura shadowaura frostaura fireaura'}
HOLD, GAIN, FPS = 2.6, {'shock-heal': 2.6, 'fear': 1.7, 'consecration': 1.5, 'seduction': 2.2, 'word-shield': 1.8, 'renew': 1.8, 'lightwell': .8, 'stun': 1.8, 'tranquility': 1.8, 'tranquility-heal': 1.5, 'roar': 1.8, 'deterrence': 2.6, 'deterring': 2.6, 'adrenaline': 2.6, 'sprint': 1.8, 'poison-hit': 1.7, 'riposte-hit': 2, 'sunder-hit': 2.4, 'blade-stroke': 1.8, 'sap-stroke': 1.8, 'screech-wave': 2.4, 'screech-hit': 1.6, 'shell-shield': 1.4}, {'aura': 30, 'flash': 24, 'trap': 24, 'hit': 30, 'shield': 24, 'ground': 20, 'loop': 30, 'missile': 30, 'area': 30, 'sweep': 30, 'patch': 20, 'ring': 30, 'cloak': 15}  # the owner, 2027-01-02: 10-16 pictures a second looked jerky
BLOWS = 'judgement justice exorcism wrath-hit wrath-sparks holy-wrath holy-sparks shock turn fire-hit fireblast scorch frost-hit arcane-hit arcane-explosion-hit shadow-hit conflagrate corruption-hit hellfire-hit torment green-hit starfire bite bleed maul serpent-hit scorpid-hit scatter-hit wing-clip hurricane sinister low-blow lash-hit thunder-hit shield-hit slam-hit cleave-hit'.split()
SPARK, BRIEF = .55, {'wrath-sparks': 1.4, 'holy-sparks': 1.4, 'serpent-hit': 1.2, 'scorpid-hit': 1.2, 'shield-hit': 1.3, 'slam-hit': 1.3}  # what flares on the one who is hit: its flying sparks are about half the client's, and it is over in .9 s (owner 2027-01-02: after a fireball, then for every class: they annoy)
WIDE = ('wrath-hit', 'holy-wrath', 'turn', 'turn-cast', 'exorcism', 'cleanse')
YARD = {'aura': 90, 'flash': 64, 'hit': 64, 'shield': 60, 'ground': 18, 'loop': 64, 'missile': 50, 'area': 20, 'sweep': 30, 'patch': 20, 'ring': 20, 'cloak': 48, 'trap': 44}
SPAN, MELT = {'fade': 5}, ('holy-fire', 'nova-cast', 'well', 'embrace', 'hellfire-hit', 'rejuvenation', 'swiftness', 'bite', 'charge-dust', 'moonfire', 'serpent-hit', 'scorpid-hit', 'pet-revive', 'raised', 'armor-break', 'poison-hit', 'thunder-ground', 'whirl')  # yards of the picture, where a few sparks fly far and the emptiness would weigh tens of megabytes; what the client cuts off while it still burns goes out in a third of a second
BURIED, CENTRE = ('roots', 'pet-revive', 'raised'), ('blade-stroke', 'sap-stroke', 'kidney-stroke', 'cleave-stroke', 'slow-mark', 'hawk', 'monkey', 'cheetah', 'mark-arrow', 'swipe', 'claws', 'rake', 'maul', 'roar', 'demo-mark', 'cower', 'paw', 'guard-sign', 'hex-ward')  # what grows out of the ground is cut at the ground; the client shows a claw in front of the beast, here it strikes the very target
SMALL, SLOW = {'detonation': 36, 'fire-breath': 20, 'frost-breath': 20, 'acid-breath': 24, 'lightning-hit': 48, 'dust-wind': 34, 'hex-ward': 40, 'blood-curse': 44, 'shadow-shroud': 44, 'thunder-ground': 24, 'whirl': 40, 'retaliation': 40, 'cleave-hit': 44, 'pet-revive': 30, 'scorpid-hit': 44, 'trap-ice': 32, 'trap-frost': 36, 'trap-fire': 36, 'trap-blast': 36, 'roots': 34, 'shapeshift': 44, 'tranquility': 20, 'swiftness': 44, 'bite': 44, 'moonfire': 48, 'hellfire-hit': 44, 'fade': 48, 'shackle': 48, 'hellfire': 15, 'evocation': 44, 'ice-block': 42, 'flamestrike': 16, 'blink': 40, 'frozen': 40, 'arcane-power': 40, 'blastwave': 16, 'frostnova': 16, 'drain-life': 44, 'drain-soul': 44, 'rain-of-fire': 40, 'banish': 40, 'conflagrate': 44, 'life-tap': 48, 'shadow-ward': 44}, {'hex-ward': 15, 'dust-wind': 20, 'shadow-shroud': 20, 'ice-block': 20, 'flamestrike': 20, 'drain-life': 20, 'drain-soul': 20, 'drain-mana': 20, 'banish': 20, 'shackle': 20, 'roots': 15, 'retaliation': 20}  # a phone keeps the sheets unfolded, four bytes a pixel: the largest are kept smaller and slower.
JET = ('fire-breath', 'frost-breath')  # they blow forward: seen from above and turned over, they fly down the picture like the other sweeps
SOFT = {'cone': (1,), 'whirl': (0,), 'dust-wind': (0, 1)}  # the numbers of its textures with a square edge
ROUND = ('shield-divine', 'shield-protection', 'ice-barrier', 'mana-shield', 'ice-block', 'word-shield')  # they stand on the ground round the fighter
STEEP = 53.1  # sin = .8: our fighters stand one row above another, a wave that reaches the other row is seen from higher up
SPEED = 14  # yards a second of a missile on our field: 0.4 s to an enemy


def fetch(folder, names):
    got = lambda n: (folder / n).is_file() and (folder / n).stat().st_size > 0
    jobs = [subprocess.Popen(['curl', '-sf', '-m', '60', 'https://wago.tools/api/casc/%d?version=%s' % (int(n.split('.')[0]), BUILD), '-o', str(folder / n)]) for n in names if not got(n)]
    if any([j.wait() for j in jobs]): raise SystemExit('a file did not come from wago.tools')


def ids(path):
    data, at, out = path.read_bytes(), 0, []
    while at + 8 <= len(data):
        tag, size = data[at:at + 4], struct.unpack_from('<I', data, at + 4)[0]
        if tag in (b'TXID', b'SFID'): out += struct.unpack_from('<%dI' % (size // 4 if tag == b'TXID' else 1), data, at + 8)
        at += 8 + size
    return [i for i in out if i]


def soften(model, i):  # the same picture, fading to its edges
    t = model.tex(i); y, x = np.mgrid[0:t.shape[0], 0:t.shape[1]]; far = np.hypot(x / (t.shape[1] - 1) - .5, y / (t.shape[0] - 1) - .5) * 2; t[..., 3] *= np.clip((1 - far) / .7, 0, 1) ** 1.5


def most(track): return max(np.max(np.abs(v)) for _, v in track)  # the greatest value of a model's track


def frames(job):
    folder, name = job; file, kind, *when = ART[name]
    if kind == 'ribbon':  # a flat picture, its light becomes its transparency
        t = np.asarray(Image.open(folder + '/%d.blp' % file).convert('RGB'), float) / 255; a = t.max(2, keepdims=True); Image.fromarray((np.concatenate([t / np.maximum(a, 1e-4), a], 2) * 255).round().astype(np.uint8)).save(OUT / (name + '.webp'), quality=82, alpha_quality=85, method=6)
        return name, {'file': file, 'yard': 64, 'fps': 1, 'w': t.shape[1], 'h': t.shape[0], 'x': 0, 'y': t.shape[0] // 2, 'n': 1, 'sw': t.shape[1], 'sh': t.shape[0], 'box': [[0, 0, t.shape[1], t.shape[0], 0, 0]]}
    yard = SMALL.get(name) or (40 if name in WIDE else YARD[kind]); model = Model(folder, file); eye = view(90 if name in JET else {'missile': 90, 'sweep': 0, 'area': STEEP, 'ring': STEEP}.get(kind, PITCH)); play = Player(model, eye, 7, SPEED if kind == 'missile' else 0.); model.parts = [] if kind == 'ground' else model.parts; [soften(model, i) for i in SOFT.get(name, ())]; [p.update(small=SPARK) for p in model.parts if name in BLOWS and most(p['speed'][2]) >= 1.5 and np.max(p['scale'][1]) <= .33]; size = (28 if kind in ('ground', 'area', 'sweep', 'patch', 'ring') else SPAN.get(name, 10)) * yard; dt = 1 / 120
    shots = []

    def shot():
        c = Canvas(size, size, yard, size / 2, size / 2, eye, 2); play.draw(c); s = np.concatenate([c.add, 1 - c.keep], 2).reshape(size, 2, size, 2, 4).mean((1, 3)).clip(0, 1); shots.append(s[::-1] if name in JET else s)

    def run(seq, ms, fps, start=0):  # a picture every 1/fps of a second
        t, due = start, start
        while t < ms:
            play.step(seq, t, dt)
            if fps and t >= due: shot(); due += 1000 / fps
            t += dt * 1000
    def hold(first, seq, start, turn, n):  # an endless piece: its end melts into its beginning (what flies by chance and the breathing ground need it)
        melt = min(fps // 2, n // 2) if model.parts or kind in ('ground', 'patch') else 0; t, due = 0., 0.
        while len(shots) < first + n + melt:
            play.step(seq, start + (t if kind in ('ground', 'patch') else t % turn), dt)
            if t >= due: shot(); due += 1000 / fps
            t += dt * 1000
        for i in range(melt): shots[first + i] = shots[first + n + i] * (1 - i / melt) + shots[first + i] * (i / melt)
        del shots[first + n:]; info['loop'] = [first, n]
    info = dict({'file': file, 'yard': yard}, **({'dark': 1} if name in DARK else {})); fps = SLOW.get(name) or FPS[kind]; length = model.seqs[0][2]
    if kind == 'aura': run(when[0], model.seqs[when[0]][2], fps)
    elif kind in ('flash', 'hit', 'area', 'sweep'): run(0, when[1] if len(when) > 1 else length, fps, *when[:1])
    elif kind == 'trap': run(3, model.seqs[3][2], fps)
    elif kind in ('loop', 'missile', 'ring', 'cloak'):
        seq = when[0] if when else 1 if len(model.seqs) > 1 and model.seqs[1][0] == 158 else 0; turn = model.seqs[seq][2]; turn = 3000 if kind == 'cloak' else turn if turn <= 3300 else 2000
        if model.parts: run(seq, turn, 0)
        hold(0, seq, 0, turn, round(turn * fps / 1000))
    elif kind == 'patch': a, b, c = when; run(0, a, fps); hold(len(shots), 0, a, 2000, 2 * fps); run(0, c, fps, b)  # fire flares up, glows with a turn of two seconds and dies
    elif kind == 'ground': run(0, 2500, fps); hold(len(shots), 0, 2500, 2000, 2 * fps); run(0, 9600, fps, 7500)  # its light breathes every two seconds
    else: run(0, length, fps); [run(1, model.seqs[1][2], 0) for _ in range(2)]; turn = (1 if name in SLOW else 3) * model.seqs[1][2]; hold(len(shots), 1, 0, model.seqs[1][2], round(turn * fps / 1000)); run(2, model.seqs[2][2], fps) if len(model.seqs) > 2 else None
    info['fps'] = fps
    if name in BLOWS: shots = shots[:round(BRIEF.get(name, .9) * fps)]
    if name in MELT or name in BLOWS: shots = [s * min(1, (len(shots) - i) / (fps / 3 + 1)) for i, s in enumerate(shots)]
    if name in ('rain-of-fire', 'star-shards', 'moonfire', 'starfire', 'hurricane', 'pet-revive', 'raised'):  # it comes from the sky, above the picture: the cut edge melts
        top = np.nonzero(np.max([s.max(2) for s in shots], 0).max(1) > .02)[0][0]; shots = [s * np.clip((np.arange(len(s)) - top) / (1.6 * yard), 0, 1)[:, None, None] for s in shots]
    if name in BURIED:
        shots = [s * np.clip((size / 2 + .55 * yard - np.arange(len(s))) / (.3 * yard), 0, 1)[:, None, None] for s in shots]
    if name == 'tranquility':  # it rains over the whole place: no edges
        q = np.abs(np.arange(size) / (size - 1) - .5) * 2; q = np.clip((1 - q) / .5, 0, 1); shots = [s * (q[:, None] * q[None])[..., None] for s in shots]
    if name in GAIN: shots = [(s * GAIN[name]).clip(0, 1) for s in shots]  # the same reason as below
    if name in ROUND and name != 'ice-block':  # the client adds this light to the scene, a canvas covers the scene with it: what lasts came out nearly unseen over the bright map, so it is made brighter, the drawing is the same
        for i in range(len(shots)): shots[i] = (shots[i] * (1 + (HOLD - 1) * min(1, max(0, i * 15 / fps - 6) / 4))).clip(0, 1)
    seen = np.max([s.max(2) for s in shots], 0) > .02; last = max(i for i, s in enumerate(shots) if s.max() > .03) + 1; shots = shots if 'loop' in info else shots[:last]; ys, xs = np.nonzero(seen.any(1))[0], np.nonzero(seen.any(0))[0]; x0, x1, y0, y1 = xs[0], xs[-1] + 1, ys[0], ys[-1] + 1
    w, h, n = int(x1 - x0), int(y1 - y0), len(shots); shots = [s[y0:y1, x0:x1] for s in shots]; box, sw, sh = grid(w, h, n) if kind in ('aura', 'cloak') else pack(shots); sheet = np.zeros((sh, sw, 4))
    for s, (l, t, bw, bh, x, y) in zip(shots, box):
        s = s[t:t + bh, l:l + bw]; a = s.max(2, keepdims=True); sheet[y:y + bh, x:x + bw] = np.concatenate([s[..., :3] / np.maximum(a, 1e-4), a], 2)
    Image.fromarray((sheet * 255).round().astype(np.uint8)).save(OUT / (name + '.webp'), quality=78, alpha_quality=80, method=6)
    middle = 1.13 if name in ROUND else 3.85 if name == 'fear' else 0  # these stand on the ground: a shield's middle is the fighter's picture, the skull of fear hangs over the head
    lit = sum(f.sum(2) for f in shots); mid = [(lit.sum(1 - k) * np.arange(lit.shape[k])).sum() / lit.sum() for k in (0, 1)]
    return name, dict(info, w=w, h=h, x=int(mid[1]) if name in CENTRE else int(size / 2 - x0), y=int(mid[0]) if name in CENTRE else round(size / 2 - middle * eye[1][2] * yard - y0), n=n, sw=sw, sh=sh, box=box)


def grid(w, h, n):
    """An aura is a strip one frame wide: the page scrolls it by itself."""
    return [[0, 0, w, h, 0, i * h] for i in range(n)], w, h * n


def pack(shots):
    """Only what every frame really holds goes on the sheet, in rows by height: half of a plain grid was emptiness, and a phone pays four bytes for every point of it.
    A frame: [its place in the picture x, y, width, height, its place on the sheet x, y]."""
    box = []
    for s in shots:
        seen = s.max(2) >= .5 / 255; ys, xs = np.nonzero(seen.any(1))[0], np.nonzero(seen.any(0))[0]; box.append([int(xs[0]), int(ys[0]), int(xs[-1] - xs[0]) + 1, int(ys[-1] - ys[0]) + 1, 0, 0] if len(ys) else [0, 0, 0, 0, 0, 0])
    sw = max(max(b[2] for b in box), int((sum(b[2] * b[3] for b in box) * 1.1) ** .5)); x = y = row = 0
    for b in sorted(box, key=lambda b: -b[3]):
        if x + b[2] > sw: x, y, row = 0, y + row + 1, 0
        b[4:] = x, y; x += b[2] + 1; row = max(row, b[3])
    return box, sw, max(1, y + row)


def main(folder, *only):
    folder = Path(folder); OUT.mkdir(parents=True, exist_ok=True)
    asked = {n: a for n, a in ART.items() if not only or n in only}; fetch(folder, ['%d.%s' % (a[0], 'blp' if a[1] == 'ribbon' else 'm2') for a in asked.values()])
    fetch(folder, sorted({'%d.bin' % i for a in asked.values() if a[1] != 'ribbon' for i in ids(folder / ('%d.m2' % a[0]))}))
    with Pool(int(os.environ.get("JOBS", 0)) or None) as pool: new = dict(pool.map(frames, [(str(folder), n) for n in only or ART], 1))
    old = json.loads(TABLE.read_text(encoding='utf-8'))['art'] if only else {}; art = {n: new.get(n) or old[n] for n in ART if n in new or n in old}
    of = lambda d: {k: name for name, keys in d.items() for k in keys.split()}
    rows = lambda d: '{\n' + ',\n'.join('  %s: %s' % (json.dumps(k), json.dumps(v)) for k, v in d.items()) + '\n }'
    TABLE.write_text('{\n "source": "models and textures of the client, wago.tools/api/casc/<file>?version=%s",\n "art": %s,\n "auras": %s\n}\n' % (BUILD, rows(art), rows(of(AURAS))), encoding='utf-8')
    for n in new: print(n, {k: v for k, v in art[n].items() if k != 'box'}, (OUT / (n + '.webp')).stat().st_size)


if __name__ == '__main__':
    main(*sys.argv[1:])
