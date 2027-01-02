"""WoW Classic pictures of the paladin's spells for the battle (owner 2027-01-02: «только оригиналы»): the client's own models are played and photographed frame by frame, nothing is drawn.

Chain (wago.tools): SpellXSpellVisual -> SpellVisualEvent -> SpellVisualKitEffect (type 2) -> SpellVisualKitModelAttach -> SpellVisualEffectName -> model file; docs/demos/paladin-originals.
Files of the build 1.13.0.28211, the oldest Classic there; every model names its own textures and skin. The camera looks down as the ground rings of the battle do (flat .42).
Light is added to what is behind it in the client, so a pixel keeps its colour and takes its brightness as transparency.

Output: src/assets/spells/<name>.webp and scripts/data/classic-spell-art.json:
  art:    name -> {file: model, w, h: a frame, x, y: the point of the model on the ground (or its middle) in the frame, yard: pixels, n, cols, fps; loop: [first, count] of what lasts, the rest before and after it}
  skills: ability id -> name;  auras: ability id -> name of the still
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
# name: (model, kind, ms); a still is the moment when its pattern is whole and bright
ART = {
    'aura-devotion': (165948, 'still', 0, 800), 'aura-retribution': (166708, 'still', 0, 800), 'aura-concentration': (166557, 'still', 0, 950), 'aura-resistance': (166701, 'still', 1, 750),
    'seal': (166417, 'flash', 2000), 'judgement': (166326, 'flash', 934),
    'bless-might': (166774, 'flash', 1900), 'bless-wisdom': (166781, 'flash', 1900), 'bless-salvation': (166779, 'flash', 1900), 'bless-fury': (166772, 'flash', 1900), 'bless-protection': (166776, 'flash', 1900),
    'shield-divine': (165961, 'shield'), 'shield-protection': (165700, 'shield')}
SKILLS = {'seal': 'righteous crusader seal sealcrusader sealjustice seallight sealwisdom', 'judgement': 'judgement pjudgement', 'bless-might': 'bmight', 'bless-wisdom': 'bwisdom bkings', 'bless-salvation': 'bsalv blight',
          'bless-fury': 'bfreedom bsacrifice bsanct', 'bless-protection': 'bprot'}
AURAS = {'aura-devotion': 'devotion', 'aura-retribution': 'retaura', 'aura-concentration': 'concaura', 'aura-resistance': 'sanctaura shadowaura frostaura fireaura'}
HOLD = 2.6
YARD = {'still': 120, 'flash': 64, 'shield': 60}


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
    folder, name = job; file, kind, *when = ART[name]; yard = YARD[kind]; model = Model(folder, file); eye = view(PITCH); play = Player(model, eye, 7); size = 8 * yard; dt = 1 / 120
    shots = []

    def shot():
        c = Canvas(size, size, yard, size / 2, size / 2, eye, 2); play.draw(c); shots.append(c.add.reshape(size, 2, size, 2, 3).mean((1, 3)).clip(0, 1))

    def run(seq, ms, fps, start=0):  # a picture every 1/fps of a second
        t, due = start, start
        while t < ms:
            play.step(seq, t, dt)
            if fps and t >= due: shot(); due += 1000 / fps
            t += dt * 1000
    info = {'file': file, 'yard': yard}
    if kind == 'still': run(when[0], when[1], 0); play.step(when[0], when[1], dt); shot()
    elif kind == 'flash': info['fps'] = 24 if name == 'judgement' else 15; run(0, when[0], info['fps'])
    else:  # the beginning, three turns of what lasts (made endless by melting its end into its start), the end
        info['fps'] = 15; run(0, model.seqs[0][2], 15); head = len(shots); turn = model.seqs[1][2]
        for _ in range(2): run(1, turn, 0)  # the falling lights are already on their way
        t, due = 0., 0.; n, melt = round(3 * turn * 15 / 1000), 8
        while len(shots) < head + n + melt:
            play.step(1, t % turn, dt)
            if t >= due: shot(); due += 3 * turn / n
            t += dt * 1000
        for i in range(melt): shots[head + i] = shots[head + n + i] * (1 - i / melt) + shots[head + i] * (i / melt)
        del shots[head + n:]; info['loop'] = [head, n]; run(2, model.seqs[2][2], 15)
    if kind == 'shield':  # the client adds this light to the scene, a canvas covers the scene with it: what lasts came out nearly unseen over the bright map, so it is made brighter, the drawing is the same
        for i in range(7, len(shots)): shots[i] = (shots[i] * (1 + (HOLD - 1) * min(1, (i - 6) / 4))).clip(0, 1)
    seen = np.max([s.max(2) for s in shots], 0) > .02; ys, xs = np.nonzero(seen.any(1))[0], np.nonzero(seen.any(0))[0]; x0, x1, y0, y1 = xs[0], xs[-1] + 1, ys[0], ys[-1] + 1
    w, h, n = int(x1 - x0), int(y1 - y0), len(shots); cols = min(n, max(1, round((n * h / w) ** .5))); sheet = np.zeros((h * -(-n // cols), w * cols, 4))
    for i, s in enumerate(shots):
        s = s[y0:y1, x0:x1]; a = s.max(2, keepdims=True); y, x = i // cols * h, i % cols * w; sheet[y:y + h, x:x + w] = np.concatenate([s / np.maximum(a, 1e-4), a], 2)
    Image.fromarray((sheet * 255).round().astype(np.uint8)).save(OUT / (name + '.webp'), quality=82, alpha_quality=85, method=6)
    middle = {'judgement': 0, 'shield': 1.13}.get(name if name == 'judgement' else kind)  # height of what stands at the middle of the fighter; else the ground
    return name, dict(info, w=w, h=h, x=int(size / 2 - x0), y=round(size / 2 - (middle or 0) * eye[1][2] * yard - y0), n=n, cols=cols)


def main(folder):
    folder = Path(folder); OUT.mkdir(parents=True, exist_ok=True)
    fetch(folder, ['%d.m2' % a[0] for a in ART.values()])
    fetch(folder, sorted({'%d.bin' % i for a in ART.values() for i in ids(folder / ('%d.m2' % a[0]))}))
    with Pool() as pool: art = dict(pool.map(frames, [(str(folder), n) for n in ART], 1))
    of = lambda d: {k: name for name, keys in d.items() for k in keys.split()}
    rows = lambda d: '{\n' + ',\n'.join('  %s: %s' % (json.dumps(k), json.dumps(v)) for k, v in d.items()) + '\n }'
    TABLE.write_text('{\n "source": "models and textures of the client, wago.tools/api/casc/<file>?version=%s",\n "art": %s,\n "skills": %s,\n "auras": %s\n}\n' % (BUILD, rows(art), rows(of(SKILLS)), rows(of(AURAS))), encoding='utf-8')
    for n in ART: print(n, art[n], (OUT / (n + '.webp')).stat().st_size)


if __name__ == '__main__':
    main(sys.argv[1])
