"""Where every track of the zone music and ambience is heard: seconds of silence at its start and the second where it dies away.

The game starts the next track a little before the end of this one, so that there is no pause (owner 2026-12-29; «Loop Music» of the Classic sound options);
the client's files have up to 7 seconds of silence at the end, so the length of the file is not enough. Used by src/scripts/script-03.txt (PLACE.edges).

Output: scripts/data/sound-edges.json: file name (or az-a0..7, the tracks of src/template.html) -> [start, end]. After new music or ambience:
  python3 scripts/build_track_edges.py      (needs ffmpeg; --check compares the names only)
"""
import base64
import concurrent.futures
import json
import re
import subprocess
import sys
from pathlib import Path

import numpy

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'scripts/data/sound-edges.json'
RATE, STEP = 8000, 400  # a window of 50 ms
QUIET = 26  # dB under the usual loudness of the track: under it the end of a track is not heard beside the ambience


def sources():
    out = {p.stem: p for folder in ('music', 'ambience') for p in sorted((ROOT / 'src/assets/audio' / folder).iterdir())}
    html = (ROOT / 'src/template.html').read_text(encoding='utf-8')
    out.update({name: ROOT / 'src/html-assets' / (key + '.b64') for name, key in re.findall(r'id="(az-a\d)"[^>]*?__AZEROT_HTML_ASSET_(\w{64})__', html)})
    return out


def edges(path):
    raw = base64.b64decode(path.read_bytes()) if path.suffix == '.b64' else path.read_bytes()
    pcm = subprocess.run(['ffmpeg', '-v', 'error', '-i', 'pipe:0', '-ac', '1', '-ar', str(RATE), '-f', 'f32le', 'pipe:1'], input=raw, stdout=subprocess.PIPE, check=True).stdout
    x = numpy.frombuffer(pcm, '<f4'); n = len(x) // STEP
    level = numpy.sqrt((x[:n * STEP].reshape(n, STEP) ** 2).mean(axis=1))
    heard = numpy.flatnonzero(level > numpy.sqrt((level ** 2).mean()) * 10 ** (-QUIET / 20))
    return [round(float(heard[0]) * STEP / RATE, 2), round(float(heard[-1] + 1) * STEP / RATE, 2)]


if __name__ == '__main__':
    files = sources()
    if '--check' in sys.argv:
        assert sorted(json.loads(OUT.read_text(encoding='utf-8'))) == sorted(files), 'run python3 scripts/build_track_edges.py'
    else:
        with concurrent.futures.ThreadPoolExecutor(4) as pool:
            rows = dict(zip(files, pool.map(edges, files.values())))
        OUT.write_text('{\n' + ',\n'.join(' %s: %s' % (json.dumps(k), json.dumps(rows[k])) for k in sorted(rows)) + '\n}\n', encoding='utf-8')
        print(len(rows), 'tracks')
