'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const {spawnSync} = require('node:child_process');
const code = `
from pathlib import Path
from tempfile import TemporaryDirectory
import sys
sys.path.insert(0, 'scripts')
from split_script_sources import read_source, split_source

def rejects(path, message):
    try:
        read_source(path)
    except ValueError as error:
        assert message in str(error), str(error)
    else:
        raise AssertionError('Invalid source was accepted: ' + message)

mirrors = 0
for folder in Path('src/scripts').glob('script-*.parts'):
    source = folder.with_suffix('.txt')
    assert source.is_file(), 'Retained test source is missing: ' + str(source)
    assert read_source(source) == source.read_bytes()
    mirrors += 1
# Owner 2026-12-03: script-06.parts removed; the reader keeps supporting split sources (checked below).
with TemporaryDirectory() as directory:
    source = Path(directory) / 'script-06.txt'
    raw = (('строка' + chr(10)) * 4000 + 'Ж' * 8000).encode('utf-8')
    source.write_bytes(raw)
    assert read_source(source) == raw
    folder = split_source(source)
    assert read_source(source) == raw
    assert split_source(source) == folder
    source.write_bytes(raw + b'// changed retained source')
    rejects(source, 'Split source differs from retained original')
    source.write_bytes(raw)
    extra = folder / 'part-999.txt'
    extra.write_bytes(b'extra')
    rejects(source, 'Missing or extra source parts')
    extra.unlink()
    first = folder / 'part-001.txt'
    saved = first.read_bytes()
    first.write_bytes(saved + b'x')
    rejects(source, 'Corrupt source part')
    first.write_bytes(saved)
    assert read_source(source) == raw
# Stage 3 (2026-12-04): a script may be a folder of NNN-<system>.js parts glued in name order (docs/source-map.md).
folders = 0
for folder in sorted(p for p in Path('src/scripts').glob('script-*') if p.is_dir() and p.suffix != '.parts'):
    source = folder.with_suffix('.txt')
    assert not source.exists(), 'Two sources for one script: ' + str(folder)
    assert read_source(source) == b''.join((folder / n).read_bytes() for n in sorted(x.name for x in folder.iterdir()))
    folders += 1
assert folders >= 1, 'script-05 is expected as a folder of parts'
with TemporaryDirectory() as directory:
    folder = Path(directory) / 'script-09'
    folder.mkdir()
    source = folder.with_suffix('.txt')
    rejects(source, 'Empty source folder')
    (folder / '010-b.js').write_bytes('второй\\n'.encode('utf-8'))
    (folder / '000-a.js').write_bytes(b'(function () {\\n')
    assert read_source(source) == '(function () {\\nвторой\\n'.encode('utf-8')
    source.write_bytes(b'x')
    rejects(source, 'Two sources for one script')
    source.unlink()
    for name, data, message in (('020-c.txt', b'x\\n', 'Unexpected entries'), ('020-C.js', b'x\\n', 'Unexpected entries'),
                                ('010-c.js', b'x\\n', 'Duplicate part numbers'), ('020-c.js', b'x', 'end with a newline'),
                                ('020-c.js', b'  \\n', 'nonempty')):
        (folder / name).write_bytes(data)
        rejects(source, message)
        (folder / name).unlink()
    assert read_source(source) == '(function () {\\nвторой\\n'.encode('utf-8')
print('PASS: repository mirrors=' + str(mirrors) + ', part folders=' + str(folders) + '; fallback, UTF-8 round-trip, idempotence, drift, extra part, corrupt part, recovery; folder order, two sources, names, duplicates, newline, empty')
`;
const result = spawnSync('python3', ['-c', code], {cwd: path.resolve(__dirname, '..'), encoding: 'utf8'});
assert.equal(result.status, 0, result.stderr || result.stdout || String(result.error));
process.stdout.write(result.stdout);
// The Node loader must read a part folder exactly as the Python reader does.
const loader = require('./lib_engine_load.cjs');
const py = spawnSync('python3', ['-c', 'import sys; sys.path.insert(0, "scripts"); from pathlib import Path; from split_script_sources import read_source; sys.stdout.buffer.write(read_source(Path("src/scripts/script-05.txt")))'], {cwd: path.resolve(__dirname, '..'), maxBuffer: 64 * 1024 * 1024});
assert.equal(py.status, 0, String(py.stderr));
assert.equal(loader.readSource(path.resolve(__dirname, '../src/scripts/script-05.txt')), py.stdout.toString('utf8'));
console.log('PASS: Node and Python readers agree on script-05');
