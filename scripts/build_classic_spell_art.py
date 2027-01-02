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
    'drain-life': (166471, 'shield'), 'drain-soul': (166923, 'shield'), 'drain-mana': (166538, 'shield'), 'rain-of-fire': (166677, 'hit', 450), 'hellfire': (166304, 'area'), 'howl': (166427, 'area'), 'banish': (165648, 'shield'),
    'life-tap': (166470, 'flash'), 'dark-pact': (165762, 'flash'), 'dark-pact-head': (165763, 'flash'), 'shadow-ward': (166830, 'flash'), 'demon-skin': (165918, 'flash'),
    'summon-circle': (166994, 'loop'), 'summon': (166993, 'flash'), 'summon-hands': (166991, 'loop'), 'stone-hands': (165824, 'loop'),
    'fire-shield': (166157, 'flash'), 'blood-pact': (165722, 'flash'), 'blood-pact-hands': (165725, 'hit'), 'torment': (166835, 'hit'), 'consume': (166798, 'hit'), 'consume-hit': (166539, 'hit'), 'seduction': (166783, 'loop'), 'lash': (166443, 'flash'), 'lash-hit': (165646, 'hit'),
    'beam-life': (186214, 'ribbon'), 'beam-soul': (186185, 'ribbon'), 'beam-mana': (186202, 'ribbon')}  # the band of a drain: SpellVisualKitEffect type 1 -> SpellProceduralEffect type 0 -> SpellChainEffects 8 (Health Funnel 5), 10, 4 -> its texture
DARK = 'shadow-hands shadow-hit shadowburn corruption-hit corruption curse-weakness curse-elements curse-exhaustion curse-doom drain-life drain-soul drain-mana life-tap demon-skin shadow-ward stone-hands torment consume'.split()  # black smoke covers what is behind it: these lie over the battle, the rest adds its light
AURAS = {'aura-devotion': 'devotion', 'aura-retribution': 'retaura', 'aura-concentration': 'concaura', 'aura-resistance': 'sanctaura shadowaura frostaura fireaura'}
HOLD, GAIN, FPS = 2.6, {'shock-heal': 2.6, 'fear': 1.7, 'consecration': 1.5, 'seduction': 2.2}, {'aura': 30, 'flash': 15, 'hit': 24, 'shield': 15, 'ground': 10, 'loop': 15, 'missile': 15, 'area': 20, 'sweep': 24, 'patch': 12}
SPARKS = {'fire-hit': (0, .55)}  # which particles are smaller than in the client, and how much (owner 2027-01-02: the sparks after a fireball)
WIDE = ('wrath-hit', 'holy-wrath', 'turn', 'turn-cast', 'exorcism', 'cleanse')
YARD = {'aura': 90, 'flash': 64, 'hit': 64, 'shield': 60, 'ground': 18, 'loop': 64, 'missile': 50, 'area': 20, 'sweep': 30, 'patch': 20}
SMALL, SLOW, LEAN = {'ice-block': 42, 'flamestrike': 16, 'blink': 40, 'frozen': 40, 'arcane-power': 40, 'blastwave': 16, 'frostnova': 16, 'drain-life': 44, 'drain-soul': 44, 'rain-of-fire': 40, 'banish': 40, 'conflagrate': 44, 'life-tap': 48, 'shadow-ward': 44}, {'ice-block': 10, 'flamestrike': 10, 'drain-life': 12, 'drain-soul': 12, 'drain-mana': 12, 'banish': 12}, 16  # a phone keeps the sheets unfolded, four bytes a pixel: the largest are kept smaller and slower. LEAN: pictures a second of the blows of the mage and of those after him: the battle melts one into another
ROUND = ('shield-divine', 'shield-protection', 'ice-barrier', 'mana-shield', 'ice-block')  # they stand on the ground round the fighter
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


def frames(job):
    folder, name = job; file, kind, *when = ART[name]
    if kind == 'ribbon':  # a flat picture, its light becomes its transparency
        t = np.asarray(Image.open(folder + '/%d.blp' % file).convert('RGB'), float) / 255; a = t.max(2, keepdims=True); Image.fromarray((np.concatenate([t / np.maximum(a, 1e-4), a], 2) * 255).round().astype(np.uint8)).save(OUT / (name + '.webp'), quality=82, alpha_quality=85, method=6)
        return name, {'file': file, 'yard': 64, 'fps': 1, 'w': t.shape[1], 'h': t.shape[0], 'x': 0, 'y': t.shape[0] // 2, 'n': 1, 'cols': 1}
    yard = SMALL.get(name) or (40 if name in WIDE else YARD[kind]); model = Model(folder, file); eye = view({'missile': 90, 'sweep': 0, 'area': STEEP}.get(kind, PITCH)); play = Player(model, eye, 7, SPEED if kind == 'missile' else 0.); model.parts = [] if kind == 'ground' else model.parts; soften(model, 1) if kind == 'sweep' else None; model.parts[SPARKS[name][0]].update(small=SPARKS[name][1]) if name in SPARKS else None; size = (28 if kind in ('ground', 'area', 'sweep', 'patch') else 10) * yard; dt = 1 / 120
    shots = []

    def shot():
        c = Canvas(size, size, yard, size / 2, size / 2, eye, 2); play.draw(c); shots.append(np.concatenate([c.add, 1 - c.keep], 2).reshape(size, 2, size, 2, 4).mean((1, 3)).clip(0, 1))

    def run(seq, ms, fps, start=0):  # a picture every 1/fps of a second
        t, due = start, start
        while t < ms:
            play.step(seq, t, dt)
            if fps and t >= due: shot(); due += 1000 / fps
            t += dt * 1000
    def hold(first, seq, start, turn, n):  # an endless piece: its end melts into its beginning (only what flies by chance needs it)
        melt = min(8, n // 2) if model.parts else 0; t, due = 0., 0.
        while len(shots) < first + n + melt:
            play.step(seq, start + t % turn, dt)
            if t >= due: shot(); due += 1000 / fps
            t += dt * 1000
        for i in range(melt): shots[first + i] = shots[first + n + i] * (1 - i / melt) + shots[first + i] * (i / melt)
        del shots[first + n:]; info['loop'] = [first, n]
    info = dict({'file': file, 'yard': yard}, **({'dark': 1} if name in DARK else {})); fps = SLOW[name] if name in SLOW else LEAN if kind == 'hit' and list(ART).index(name) > list(ART).index('fear-mind') else FPS.get(kind); length = model.seqs[0][2]
    if kind == 'aura': run(when[0], model.seqs[when[0]][2], fps)
    elif kind in ('flash', 'hit', 'area', 'sweep'): run(0, length, fps, *when)
    elif kind in ('loop', 'missile'):
        seq = 1 if len(model.seqs) > 1 and model.seqs[1][0] == 158 else 0; turn = length = min(2000, model.seqs[seq][2]); fps = 24 if length < 500 else fps
        if model.parts: run(seq, turn, 0)
        hold(0, seq, 0, turn, round(turn * fps / 1000))
    elif kind == 'patch': a, b, c = when; run(0, a, fps); hold(len(shots), 0, a, 2000, 2 * fps); run(0, c, fps, b)  # fire flares up, glows with a turn of two seconds and dies
    elif kind == 'ground': run(0, 2500, fps); hold(len(shots), 0, 2500, 2000, 20); run(0, 9600, fps, 7500)  # its light breathes every two seconds
    else: run(0, length, fps); [run(1, model.seqs[1][2], 0) for _ in range(2)]; turn = (1 if name in SLOW else 3) * model.seqs[1][2]; hold(len(shots), 1, 0, model.seqs[1][2], round(turn * fps / 1000)); run(2, model.seqs[2][2], fps)
    info['fps'] = fps
    if name == 'rain-of-fire':  # it comes from the sky, above the picture: the cut edge melts
        top = np.nonzero(np.max([s.max(2) for s in shots], 0).max(1) > .02)[0][0]; shots = [s * np.clip((np.arange(len(s)) - top) / (1.6 * yard), 0, 1)[:, None, None] for s in shots]
    if name in GAIN: shots = [(s * GAIN[name]).clip(0, 1) for s in shots]  # the same reason as below
    if name in ROUND and name != 'ice-block':  # the client adds this light to the scene, a canvas covers the scene with it: what lasts came out nearly unseen over the bright map, so it is made brighter, the drawing is the same
        for i in range(7, len(shots)): shots[i] = (shots[i] * (1 + (HOLD - 1) * min(1, (i - 6) / 4))).clip(0, 1)
    seen = np.max([s.max(2) for s in shots], 0) > .02; last = max(i for i, s in enumerate(shots) if s.max() > .03) + 1; shots = shots if 'loop' in info else shots[:last]; ys, xs = np.nonzero(seen.any(1))[0], np.nonzero(seen.any(0))[0]; x0, x1, y0, y1 = xs[0], xs[-1] + 1, ys[0], ys[-1] + 1
    w, h, n = int(x1 - x0), int(y1 - y0), len(shots); cols = 1 if kind == 'aura' else min(n, max(1, round((n * h / w) ** .5))); sheet = np.zeros((h * -(-n // cols), w * cols, 4))
    for i, s in enumerate(shots):
        s = s[y0:y1, x0:x1]; a = s.max(2, keepdims=True); y, x = i // cols * h, i % cols * w; sheet[y:y + h, x:x + w] = np.concatenate([s[..., :3] / np.maximum(a, 1e-4), a], 2)
    Image.fromarray((sheet * 255).round().astype(np.uint8)).save(OUT / (name + '.webp'), quality=82, alpha_quality=85, method=6)
    middle = 1.13 if name in ROUND else 3.85 if name == 'fear' else 0  # these stand on the ground: a shield's middle is the fighter's picture, the skull of fear hangs over the head
    return name, dict(info, w=w, h=h, x=int(size / 2 - x0), y=round(size / 2 - middle * eye[1][2] * yard - y0), n=n, cols=cols)


def boxes(name, a):
    """[x, y, w, h] of what every frame really holds, with one empty point around it: the page does not paint the emptiness."""
    alpha = np.asarray(Image.open(OUT / (name + '.webp')).convert('RGBA'))[..., 3]; out = []
    for i in range(a['n']):
        y, x = i // a['cols'] * a['h'], i % a['cols'] * a['w']; cell = alpha[y:y + a['h'], x:x + a['w']] > 0; ys, xs = np.nonzero(cell.any(1))[0], np.nonzero(cell.any(0))[0]
        if not len(ys): out.append([0, 0, 0, 0]); continue
        x0, y0 = max(0, int(xs[0]) - 1), max(0, int(ys[0]) - 1); out.append([x0, y0, min(a['w'], int(xs[-1]) + 2) - x0, min(a['h'], int(ys[-1]) + 2) - y0])
    return out


def main(folder, *only):
    folder = Path(folder); OUT.mkdir(parents=True, exist_ok=True)
    asked = {n: a for n, a in ART.items() if not only or n in only}; fetch(folder, ['%d.%s' % (a[0], 'blp' if a[1] == 'ribbon' else 'm2') for a in asked.values()])
    fetch(folder, sorted({'%d.bin' % i for a in asked.values() if a[1] != 'ribbon' for i in ids(folder / ('%d.m2' % a[0]))}))
    with Pool() as pool: new = dict(pool.map(frames, [(str(folder), n) for n in only or ART], 1))
    old = json.loads(TABLE.read_text(encoding='utf-8'))['art'] if only else {}; art = {n: new.get(n) or old[n] for n in ART if n in new or n in old}
    for n in art: art[n] = dict(art[n], box=boxes(n, art[n]))
    of = lambda d: {k: name for name, keys in d.items() for k in keys.split()}
    rows = lambda d: '{\n' + ',\n'.join('  %s: %s' % (json.dumps(k), json.dumps(v)) for k, v in d.items()) + '\n }'
    TABLE.write_text('{\n "source": "models and textures of the client, wago.tools/api/casc/<file>?version=%s",\n "art": %s,\n "auras": %s\n}\n' % (BUILD, rows(art), rows(of(AURAS))), encoding='utf-8')
    for n in new: print(n, {k: v for k, v in art[n].items() if k != 'box'}, (OUT / (n + '.webp')).stat().st_size)


if __name__ == '__main__':
    main(*sys.argv[1:])
