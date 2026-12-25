// scripts/build_classic_data.py download(): a file GitHub's raw host does not give is retried, then taken from the archive of the same commit;
// a wrong archive and a missing file stay errors. No network: urlopen is replaced.
'use strict';
const { execFileSync } = require('child_process');
execFileSync('python3', ['-c', `
import io, sys, tarfile, tempfile, contextlib
from pathlib import Path
from urllib.error import HTTPError
sys.path.insert(0, 'scripts')
import build_classic_data as d
FILES = {'a': ('World/a.sql', ''), 'b': ('World/b.sql', '')}
class Answer(io.BytesIO):
    length = 0
def archive(names):
    out = io.BytesIO()
    with tarfile.open(fileobj=out, mode='w:gz') as tar:
        for n in names:
            info = tarfile.TarInfo(f'database-{d.COMMIT}/World/{n}.sql'); info.size = 4; tar.addfile(info, io.BytesIO(b'arc' + n.encode()))
    return out.getvalue()
def run(answers):
    """answers: url -> list of bytes, an HTTP code or 'cut'; the files, the calls and the pauses, or the message of the failure"""
    calls, pauses = [], []
    def urlopen(url, timeout):
        calls.append(url); a = answers[url].pop(0)
        if isinstance(a, int): raise HTTPError(url, a, 'Backend.max_conn reached', None, None)
        r = Answer(b'x' if a == 'cut' else a); r.length = 5 if a == 'cut' else 0
        return r
    d.urllib.request.urlopen, d.time.sleep = urlopen, pauses.append
    with tempfile.TemporaryDirectory() as t, contextlib.redirect_stderr(io.StringIO()):
        try: d.download(t, FILES)
        except SystemExit as e: return str(e), calls, pauses
        return {p.name: p.read_bytes() for p in Path(t).iterdir()}, calls, pauses
A, B, Z = d.RAW + 'World/a.sql', d.RAW + 'World/b.sql', d.ARCHIVE
assert run({A: [b'rawa'], B: [b'rawb']}) == ({'a.sql': b'rawa', 'b.sql': b'rawb'}, [A, B], []), 'plain download'
assert run({A: [503, b'rawa'], B: ['cut', b'rawb']}) == ({'a.sql': b'rawa', 'b.sql': b'rawb'}, [A, A, B, B], [3, 3]), 'retry after 503 and after a cut answer'
assert run({A: [b'rawa'], B: [503] * 3, Z: [503, archive('ab')]}) == ({'a.sql': b'rawa', 'b.sql': b'arcb'}, [A, B, B, B, Z, Z], [3, 10, 10]), 'archive for what is missing'
got = run({A: [404], Z: [archive('b')]}); assert 'cannot download' in got[0] and got[1:] == ([A, Z], []), got
got = run({A: [503] * 3, Z: [503] * 3}); assert 'cannot download' in got[0] and got[2] == [3, 10, 10, 30], got
got = run({A: [503] * 3, Z: [b'not an archive']}); assert 'cannot download' in got[0], got
`], { cwd: require('path').join(__dirname, '..'), stdio: 'inherit' });
console.log('Classic data download: retry, archive of the same commit, clear errors.');
