"""Read a script source: src/scripts/script-NN.txt or the folder of its parts."""
import re

# Architecture stage 3 (2026-12-04): a script may be a folder of ordered parts, src/scripts/script-NN/NNN-<system>.js,
# glued in name order without separators (docs/source-map.md). Same rules in scripts/lib_engine_load.cjs.
PART_NAME = re.compile(r'^([0-9]{3})-[a-z0-9]+(?:-[a-z0-9]+)*\.js$')

def read_folder(folder):
    names = sorted(p.name for p in folder.iterdir())
    if not names:
        raise ValueError('Empty source folder: ' + str(folder))
    bad = [n for n in names if not PART_NAME.match(n) or not (folder / n).is_file()]
    if bad:
        raise ValueError('Unexpected entries in source folder ' + str(folder) + ': ' + ', '.join(bad))
    numbers = [PART_NAME.match(n)[1] for n in names]
    if len(set(numbers)) != len(numbers):
        raise ValueError('Duplicate part numbers in ' + str(folder))
    chunks = []
    for name in names:
        data = (folder / name).read_bytes()
        data.decode('utf-8')
        if not data.strip() or not data.endswith(b'\n'):
            raise ValueError('Source part must be nonempty and end with a newline: ' + name)
        chunks.append(data)
    return b''.join(chunks)

def read_source(path):
    split = path.with_suffix('')
    if split.is_dir():
        if path.exists():
            raise ValueError('Two sources for one script: ' + str(path) + ' and ' + str(split))
        return read_folder(split)
    return path.read_bytes()
