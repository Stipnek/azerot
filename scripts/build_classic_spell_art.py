"""WoW Classic pictures of the paladin's spells and of fear for the battle (owner 2027-01-02: «только оригиналы»): the client's own models are played and photographed frame by frame, nothing is drawn.

Chain (wago.tools): SpellXSpellVisual -> SpellVisualEvent -> SpellVisualKitEffect (type 2) -> SpellVisualKitModelAttach -> SpellVisualEffectName -> model file; docs/demos/paladin-originals.
Files of the build 1.13.0.28211, the oldest Classic there; every model names its own textures and skin. The camera looks down as the ground rings of the battle do (flat .42).
Light is added to what is behind it in the client, so a pixel keeps its colour and takes its brightness as transparency.

Output: src/assets/spells/<name>.webp and scripts/data/classic-spell-art.json:
  art:    name -> {file: model, w, h: a frame, x, y: the point of the model on the ground (or its middle) in the frame, yard: pixels, n, cols, fps; loop: [first, count] of what lasts, the rest before and after it}
  auras: ability id -> name of the strip
Run (network):  python3 -I scripts/build_classic_spell_art.py <empty folder for the client files outside the repository>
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
# name: (model, kind, its sequence); an aura is a strip, one picture under another, that the page itself turns; a shield begins, lasts and ends; a loop is an endless turn; ground is the consecrated earth, without the client's smoke (owner 2027-01-02: «только пол»)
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
    'fear': (166066, 'shield'), 'fear-hit': (166065, 'hit'), 'fear-mind': (166067, 'flash')}
AURAS = {'aura-devotion': 'devotion', 'aura-retribution': 'retaura', 'aura-concentration': 'concaura', 'aura-resistance': 'sanctaura shadowaura frostaura fireaura'}
HOLD, GAIN, FPS = 2.6, {'shock-heal': 2.6, 'fear': 1.7, 'consecration': 1.5}, {'aura': 30, 'flash': 15, 'hit': 24, 'shield': 15, 'ground': 10, 'loop': 15}
WIDE = ('wrath-hit', 'holy-wrath', 'turn', 'turn-cast', 'exorcism', 'cleanse')
YARD = {'aura': 90, 'flash': 64, 'hit': 64, 'shield': 60, 'ground': 18, 'loop': 64}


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


def frames(job):
    folder, name = job; file, kind, *when = ART[name]; yard = 40 if name in WIDE else YARD[kind]; model = Model(folder, file); eye = view(PITCH); play = Player(model, eye, 7); model.parts = [] if kind == 'ground' else model.parts; size = (28 if kind == 'ground' else 10) * yard; dt = 1 / 120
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
    info = {'file': file, 'yard': yard}; fps = FPS.get(kind); length = model.seqs[0][2]
    if kind == 'aura': run(when[0], model.seqs[when[0]][2], fps)
    elif kind in ('flash', 'hit'): run(0, length, fps)
    elif kind == 'loop':
        turn = length; fps = 24 if length < 500 else fps
        if model.parts: run(0, turn, 0)
        hold(0, 0, 0, turn, round(turn * fps / 1000))
    elif kind == 'ground': run(0, 2500, fps); hold(len(shots), 0, 2500, 2000, 20); run(0, 9600, fps, 7500)  # its light breathes every two seconds
    else: run(0, length, fps); [run(1, model.seqs[1][2], 0) for _ in range(2)]; turn = 3 * model.seqs[1][2]; hold(len(shots), 1, 0, model.seqs[1][2], round(turn * fps / 1000)); run(2, model.seqs[2][2], fps)
    info['fps'] = fps
    if name in GAIN: shots = [(s * GAIN[name]).clip(0, 1) for s in shots]  # the same reason as below
    if name.startswith('shield'):  # the client adds this light to the scene, a canvas covers the scene with it: what lasts came out nearly unseen over the bright map, so it is made brighter, the drawing is the same
        for i in range(7, len(shots)): shots[i] = (shots[i] * (1 + (HOLD - 1) * min(1, (i - 6) / 4))).clip(0, 1)
    seen = np.max([s.max(2) for s in shots], 0) > .02; last = max(i for i, s in enumerate(shots) if s.max() > .03) + 1; shots = shots if 'loop' in info else shots[:last]; ys, xs = np.nonzero(seen.any(1))[0], np.nonzero(seen.any(0))[0]; x0, x1, y0, y1 = xs[0], xs[-1] + 1, ys[0], ys[-1] + 1
    w, h, n = int(x1 - x0), int(y1 - y0), len(shots); cols = 1 if kind == 'aura' else min(n, max(1, round((n * h / w) ** .5))); sheet = np.zeros((h * -(-n // cols), w * cols, 4))
    for i, s in enumerate(shots):
        s = s[y0:y1, x0:x1]; a = s.max(2, keepdims=True); y, x = i // cols * h, i % cols * w; sheet[y:y + h, x:x + w] = np.concatenate([s[..., :3] / np.maximum(a, 1e-4), a], 2)
    Image.fromarray((sheet * 255).round().astype(np.uint8)).save(OUT / (name + '.webp'), quality=82, alpha_quality=85, method=6)
    middle = 1.13 if name.startswith('shield') else 3.85 if name == 'fear' else 0  # these stand on the ground: a shield's middle is the fighter's picture, the skull of fear hangs over the head
    return name, dict(info, w=w, h=h, x=int(size / 2 - x0), y=round(size / 2 - middle * eye[1][2] * yard - y0), n=n, cols=cols)


def main(folder):
    folder = Path(folder); OUT.mkdir(parents=True, exist_ok=True)
    fetch(folder, ['%d.m2' % a[0] for a in ART.values()])
    fetch(folder, sorted({'%d.bin' % i for a in ART.values() for i in ids(folder / ('%d.m2' % a[0]))}))
    with Pool() as pool: art = dict(pool.map(frames, [(str(folder), n) for n in ART], 1))
    of = lambda d: {k: name for name, keys in d.items() for k in keys.split()}
    rows = lambda d: '{\n' + ',\n'.join('  %s: %s' % (json.dumps(k), json.dumps(v)) for k, v in d.items()) + '\n }'
    TABLE.write_text('{\n "source": "models and textures of the client, wago.tools/api/casc/<file>?version=%s",\n "art": %s,\n "auras": %s\n}\n' % (BUILD, rows(art), rows(of(AURAS))), encoding='utf-8')
    for n in ART: print(n, art[n], (OUT / (n + '.webp')).stat().st_size)


if __name__ == '__main__':
    main(sys.argv[1])
