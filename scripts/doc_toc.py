"""Table of contents with line numbers (owner 2026-12-16: «как книгу — содержание, и сразу на нужное место»).
Prints every Markdown heading of the given files with its line range, so a session reads only the part it needs
(Read with offset/limit) instead of the whole document. Counted on every run — never stale.
A JavaScript file (an engine part, src/core) gets its functions and constants with line numbers instead; a folder — every file in it.
Usage: python3 scripts/doc_toc.py docs/PLAN.md [src/scripts/script-05/220-warrior-classic.js …]   (no arguments: the start documents)"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
START = ['docs/AI-HANDOFF.md', 'docs/PLAN.md', 'docs/INDEX.md', 'docs/source-map.md', 'docs/OPEN-WORK.md', 'DEVELOPMENT.md']


JS_DEF = re.compile(r'^\s{0,4}(?:function\s+(\w+)|const\s+([A-Z][A-Z0-9_]+)\s*=)')


def js_toc(path):
    lines = (ROOT / path).read_text(encoding='utf-8').split('\n')
    out = [f'{path} ({len(lines)} lines)']
    for n, line in enumerate(lines, 1):
        m = JS_DEF.match(line)
        if m:
            out.append(f'  {n}  {m.group(1) or m.group(2)}')
    return '\n'.join(out)


def toc(path):
    if (ROOT / path).is_dir():
        return '\n\n'.join(toc(str(f.relative_to(ROOT))) for f in sorted((ROOT / path).iterdir()) if f.suffix in ('.md', '.js'))
    if path.endswith('.js'):
        return js_toc(path)
    lines = (ROOT / path).read_text(encoding='utf-8').split('\n')
    heads, fence = [], False
    for n, line in enumerate(lines, 1):
        if line.startswith('```'):
            fence = not fence
        elif not fence and line.startswith('#'):
            heads.append((n, line))
    out = [f'{path} ({len(lines)} lines)']
    for i, (n, line) in enumerate(heads):
        end = heads[i + 1][0] - 1 if i + 1 < len(heads) else len(lines)
        level = len(line) - len(line.lstrip('#'))
        out.append(f"{'  ' * (level - 1)}{n}-{end}  {line.lstrip('#').strip()[:100]}")
    return '\n'.join(out)


if __name__ == '__main__':
    print('\n\n'.join(toc(p) for p in (sys.argv[1:] or START) if (ROOT / p).exists()))
