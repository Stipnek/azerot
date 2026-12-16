"""Table of contents with line numbers (owner 2026-12-16: «как книгу — содержание, и сразу на нужное место»).
Prints every Markdown heading of the given files with its line range, so a session reads only the part it needs
(Read with offset/limit) instead of the whole document. Counted on every run — never stale.
Usage: python3 scripts/doc_toc.py docs/PLAN.md [more files…]   (no arguments: the start documents)"""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
START = ['docs/AI-HANDOFF.md', 'docs/PLAN.md', 'docs/INDEX.md', 'docs/source-map.md', 'docs/OPEN-WORK.md', 'DEVELOPMENT.md']


def toc(path):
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
