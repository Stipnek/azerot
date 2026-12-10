"""Quest machine, step 3 — generator and checks: zone files -> game quest data, plus a per-zone report.

Owner 2026-12-10: «строй машину». Pipeline (docs/quests/MACHINE.md):
  scripts/quest_extract.py   wiki -> src/quests/classic/<zone>.json   (Classic snapshot, by hand, network)
  src/quests/zones/<zone>.json                                       (zone file: our quests and a decision per Classic quest)
  scripts/build_quest_data.py -> src/generated/quest-data.json        (prerequisites, required level, restore list; script-06)
                              -> src/generated/quest-xp.json          (Classic XP per quest key; script-05 engine)
                              -> docs/quests/machine/<zone>.md        (one-table report, with --report)
Checks (the build fails on any): unique keys; every prerequisite is a game quest; no prerequisite cycles; every Classic id
in a zone file exists in a snapshot; every snapshot quest has exactly one decision; a «game» decision names a game quest
mapped to that id; a post-Classic quest is «cut»; statuses and fields are known. Level gaps are reported, not failed.
Run: python3 scripts/build_quest_data.py [--check] [--report]
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ZONES = ['elwynn', 'westfall', 'redridge', 'duskwood']
OUT_DATA = ROOT / 'src/generated/quest-data.json'
OUT_XP = ROOT / 'src/generated/quest-xp.json'
REPORT = ROOT / 'docs/quests/machine'
STATUS = {'game': 'в игре', 'import': 'перенести', 'cut': 'не нужен', 'later': 'позже', 'class': 'классовый (D24)', 'doubt': 'решает владелец'}
GAME_FIELDS = {'k', 'classic', 'need', 'minLevel', 'restore', 'xp', 'note'}
CLASSIC_FIELDS = {'id', 'title', 'level', 'status', 'key', 'why'}
KILL_CAP = 10  # owner rule В62, 2026-12-10


def load():
    zones = {z: json.loads((ROOT / 'src/quests/zones' / (z + '.json')).read_text(encoding='utf-8')) for z in ZONES}
    snaps = {z: json.loads((ROOT / 'src/quests/classic' / (z + '.json')).read_text(encoding='utf-8')) for z in ZONES}
    return zones, snaps


def check(zones, snaps):
    errors = []
    classic = {}
    for z in ZONES:
        for q in snaps[z]['quests']:
            if q['id']:
                classic.setdefault(q['id'], q)
    game = {}
    for z in ZONES:
        for g in zones[z]['game']:
            extra = set(g) - GAME_FIELDS
            if extra:
                errors.append(f'{z}: {g.get("k")}: unknown fields {sorted(extra)}')
            if g['k'] in game:
                errors.append(f'{z}: duplicate quest key {g["k"]}')
            if g.get('classic') is not None and g['classic'] not in classic:
                errors.append(f'{z}: {g["k"]}: Classic id {g["classic"]} is in no snapshot')
            if not isinstance(g.get('need'), list) or not isinstance(g.get('minLevel'), int):
                errors.append(f'{z}: {g["k"]}: need (list) and minLevel (int) are required')
            game[g['k']] = dict(g, zone=z)
    for k, g in game.items():
        for n in g.get('need', []):
            if n not in game:
                errors.append(f'{g["zone"]}: {k}: prerequisite {n} is not a game quest')
    state = {}

    def visit(k, path):
        if state.get(k) == 1:
            errors.append('prerequisite cycle: ' + ' -> '.join(path + [k]))
            return
        if state.get(k) == 2:
            return
        state[k] = 1
        for n in game[k].get('need', []):
            if n in game:
                visit(n, path + [k])
        state[k] = 2
    for k in game:
        visit(k, [])
    decided = {}
    for z in ZONES:
        for c in zones[z]['classic']:
            extra = set(c) - CLASSIC_FIELDS
            if extra:
                errors.append(f'{z}: Classic {c.get("id")}: unknown fields {sorted(extra)}')
            if c.get('status') not in STATUS:
                errors.append(f'{z}: Classic {c.get("id")}: unknown status {c.get("status")}')
            if c['id'] in decided:
                errors.append(f'{z}: Classic {c["id"]} has two decisions')
            decided[c['id']] = c
            if c['id'] not in classic:
                errors.append(f'{z}: Classic {c["id"]} is in no snapshot')
            elif classic[c['id']].get('postClassic') and c.get('status') != 'cut':
                errors.append(f'{z}: Classic {c["id"]} is post-Classic (2.x+ or Season of Discovery) and must be «cut»')
            if c.get('status') == 'game':
                g = game.get(c.get('key'))
                if not g or g.get('classic') != c['id']:
                    errors.append(f'{z}: Classic {c["id"]} «game» but no game quest {c.get("key")} mapped to it')
    for cid, q in classic.items():
        if cid not in decided:
            errors.append(f'Classic {cid} «{q["title"]}» has no decision in any zone file')
    return errors, game, classic


def build(game, classic):
    quests, xp = {}, {}
    for k, g in sorted(game.items()):
        value = g.get('xp')
        if value is None and g.get('classic') in classic:
            value = classic[g['classic']].get('xp')
        d = {'need': g['need'], 'minLevel': g['minLevel']}
        if g.get('restore'):
            d['restore'] = True
        quests[k] = d
        if value:
            xp[k] = value
    data = json.dumps({'v': 1, 'killCap': KILL_CAP, 'quests': quests}, ensure_ascii=False, separators=(',', ':'))
    return data, json.dumps(xp, separators=(',', ':'))


def report(zones, game, classic):
    REPORT.mkdir(parents=True, exist_ok=True)
    for z in ZONES:
        rows = sorted((g for g in game.values() if g['zone'] == z), key=lambda g: (classic.get(g.get('classic'), {}).get('level') or 0, g['k']))
        lines = [f'# Квестовая машина: {z}', '', 'Сгенерировано `scripts/build_quest_data.py --report` из `src/quests/zones/' + z + '.json` и снимка Classic `src/quests/classic/' + z + '.json`. Не править руками.', '',
                 '## Квесты в игре', '', '| Ключ | Classic | Ур. Classic | Треб. ур. у нас | Нужны | Опыт |', '|---|---|---|---|---|---|']
        for g in rows:
            c = classic.get(g.get('classic'), {})
            xp = g.get('xp') or c.get('xp') or '—'
            lines.append(f'| `{g["k"]}`{" (возвращён)" if g.get("restore") else ""} | {c.get("title", "—")} | {c.get("level") or "—"} | {g["minLevel"] or "—"} | {", ".join(g["need"]) or "—"} | {xp} |')
        counts = {}
        lines += ['', '## Квесты Classic зоны и решения', '', '| Classic | Ур. | Решение | Ключ | Почему |', '|---|---|---|---|---|']
        for c in sorted(zones[z]['classic'], key=lambda c: (c.get('level') or 0, c['title'])):
            counts[c['status']] = counts.get(c['status'], 0) + 1
            lines.append(f'| {c["title"]} ({c["id"]}) | {c.get("level") or "—"} | {STATUS[c["status"]]} | {("`" + c["key"] + "`") if c.get("key") else "—"} | {c.get("why", "")} |')
        lines += ['', 'Итого: ' + ', '.join(f'{STATUS[s]} {n}' for s, n in sorted(counts.items())) + '.', '']
        (REPORT / (z + '.md')).write_text('\n'.join(lines), encoding='utf-8')


def main(argv):
    zones, snaps = load()
    errors, game, classic = check(zones, snaps)
    if errors:
        raise SystemExit('Quest machine checks failed:\n' + '\n'.join(errors))
    data, xp = build(game, classic)
    if '--check' in argv:
        if not OUT_DATA.exists() or OUT_DATA.read_text(encoding='utf-8') != data or not OUT_XP.exists() or OUT_XP.read_text(encoding='utf-8') != xp:
            raise SystemExit('Quest data is out of date: run python3 scripts/build_quest_data.py')
        print('quest data up to date')
        return
    OUT_DATA.write_text(data, encoding='utf-8')
    OUT_XP.write_text(xp, encoding='utf-8')
    if '--report' in argv:
        report(zones, game, classic)
    print('wrote', OUT_DATA.relative_to(ROOT), len(game), 'quests;', OUT_XP.relative_to(ROOT), len(json.loads(xp)), 'XP values')


if __name__ == '__main__':
    main(sys.argv[1:])
