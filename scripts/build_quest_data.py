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
ZONES = ['elwynn', 'westfall', 'redridge', 'duskwood', 'wetlands', 'hillsbrad', 'alterac']
OUT_DATA = ROOT / 'src/generated/quest-data.json'
OUT_XP = ROOT / 'src/generated/quest-xp.json'
REPORT = ROOT / 'docs/quests/machine'
STATUS = {'game': 'в игре', 'import': 'перенести', 'cut': 'не нужен', 'later': 'позже', 'class': 'классовый (D24)', 'doubt': 'решает владелец'}
GAME_FIELDS = {'k', 'classic', 'need', 'minLevel', 'restore', 'new', 'quest', 'enc', 'gather', 'escort', 'xp', 'note'}
GATHER_OPTIONAL = {'guard', 'guarded'}  # 2026-12-10: guarded nodes (Nek'rosh's Gambit): the first click on a node always fights its guard
ESCORT_KEYS = {'npc', 'waves', 'msg'}
ESCORT_MSG = {'start', 'wave', 'lost', 'safe'}
QUEST_KEYS = {'t', 'd', 'e', 'npc', 'goals', 'englishName'}  # quest record fields a zone file may set
ENC_KEYS = {'name', 'place', 'scene', 'level', 'size', 'type', 'elite', 'enemies', 'text', 'tip', 'verb', 'enrage'}
PLACE_KEYS = {'x', 'y', 'name', 'label', 'lx', 'ly', 'z'}  # a map pin: percent of the zone art, label offset, game zone key
GATHER_KEYS = {'item', 'name', 'short', 'icon', 'count', 'originalCount', 'nodes'}
GATHER_MSG = {'accept', 'pick', 'arrive', 'stop', 'pend', 'busy', 'saveFail', 'bring', 'inBag', 'won', 'ambush', 'lPend', 'lBusy', 'lTake',
              'toPlace', 'progress', 'progressTail', 'needA', 'needB'}
CLASSIC_FIELDS = {'id', 'title', 'level', 'status', 'key', 'why'}
KILL_CAP = 10  # owner rule В62, 2026-12-10


def load():
    zones = {z: json.loads((ROOT / 'src/quests/zones' / (z + '.json')).read_text(encoding='utf-8')) for z in ZONES}
    for z in ZONES:
        zones[z].setdefault('enemies', {})
        zones[z].setdefault('places', {})
        zones[z].setdefault('roads', [])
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
            errors += [f'{z}: {g["k"]}: {e}' for e in check_shape(g)]
            game[g['k']] = dict(g, zone=z)
        for k, p in zones[z]['places'].items():
            if set(p) != PLACE_KEYS or not all(isinstance(p[f], (int, float)) for f in ('x', 'y', 'lx', 'ly')) or not 0 <= p['x'] <= 100 or not 0 <= p['y'] <= 100:
                errors.append(f'{z}: place {k}: needs exactly {sorted(PLACE_KEYS)}, x and y in 0..100')
        for r in zones[z]['roads']:
            if not (isinstance(r, list) and len(r) == 2 and all(isinstance(x, str) for x in r)):
                errors.append(f'{z}: road {r}: a pair of place keys')
        for k, e in zones[z]['enemies'].items():
            if set(e) - {'base', 'set'} or not isinstance(e.get('base'), str) or not isinstance(e.get('set', {}), dict) or not e.get('set', {}).get('name'):
                errors.append(f'{z}: enemy {k}: needs base (enemy key) and set with a name')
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


def check_shape(g):
    """Fields of restored, new and gather quests."""
    out = []
    q, e = g.get('quest', {}), g.get('enc', {})
    if set(q) - QUEST_KEYS:
        out.append(f'unknown quest fields {sorted(set(q) - QUEST_KEYS)}')
    if set(e) - ENC_KEYS:
        out.append(f'unknown enc fields {sorted(set(e) - ENC_KEYS)}')
    if (q or e) and not (g.get('restore') or g.get('new')):
        out.append('quest/enc need restore or new')
    if g.get('restore') and g.get('new'):
        out.append('restore and new are exclusive')
    if g.get('new'):
        if not all(isinstance(q.get(f), str) and q[f] for f in ('t', 'd', 'npc')):
            out.append('a new quest needs quest.t, quest.d and quest.npc')
        if not all(e.get(f) not in (None, '') for f in ('name', 'level', 'size', 'type', 'text')) or not isinstance(e.get('enemies'), list):
            out.append('a new quest needs enc.name, level, size, type, text and enemies')
        elif e['type'] != 'talk' and not e['enemies']:
            out.append('a fight needs enemies')
        elif e['type'] == 'solo' and e['size'] == 1 and not q.get('goals'):
            out.append('a one-hero solo fight needs goals (owner 2026-12-05: every solo quest counts kills; test_quest_pull_browser.py)')
    for goal in q.get('goals', []):
        if set(goal) != {'enemy', 'count', 'label', 'kind'} or goal['kind'] not in ('kill', 'collect') or not 0 < goal['count'] <= KILL_CAP:
            out.append(f'goal {goal}: enemy, count 1..{KILL_CAP}, label, kind kill|collect')
    gt = g.get('gather')
    if gt is not None:
        if not (g.get('restore') or g.get('new')):
            out.append('gather needs restore or new')
        if gt.get('guarded') is not None and (not isinstance(gt['guarded'], bool) or not isinstance(gt.get('guard'), list) or not 1 <= len(gt['guard']) <= 3):
            out.append('gather.guarded needs gather.guard: 1..3 enemy keys')
        if set(gt) - GATHER_KEYS - GATHER_OPTIONAL - {'msg'} or GATHER_KEYS - set(gt):
            out.append(f'gather needs exactly {sorted(GATHER_KEYS | {"msg"})}')
        elif not (0 < gt['count'] <= gt['originalCount']) or not gt['nodes'] or len(gt['nodes']) > 16:
            out.append('gather: 0 < count <= originalCount, 1..16 nodes')
        elif any(set(n) != {'at', 'dx', 'dy'} for n in gt['nodes']):
            out.append('gather nodes are {at, dx, dy}')
        if set(gt.get('msg', {})) != GATHER_MSG:
            out.append(f'gather.msg needs exactly {sorted(GATHER_MSG)}')
    es = g.get('escort')
    if es is not None:
        if not g.get('new') or e.get('type') != 'talk' or q.get('goals'):
            out.append('escort is a new talk quest without goals')
        if set(es) != ESCORT_KEYS or set(es.get('msg', {})) != ESCORT_MSG:
            out.append(f'escort needs exactly {sorted(ESCORT_KEYS)} and msg {sorted(ESCORT_MSG)}')
        elif not 1 <= len(es['waves']) <= 3 or any(not isinstance(w, list) or not 1 <= len(w) <= 3 for w in es['waves']):
            out.append('escort.waves: 1..3 waves of 1..3 enemy keys')
        elif q.get('d') == q.get('e'):
            out.append('escort leads from quest.d to another quest.e')
    return out


def build(game, classic, enemies, places=None, roads=None):
    quests, xp = {}, {}
    for k, g in sorted(game.items()):
        value = g.get('xp')
        if value is None and g.get('classic') in classic:
            value = classic[g['classic']].get('xp')
        d = {'need': g['need'], 'minLevel': g['minLevel']}
        for f in ('restore', 'new'):
            if g.get(f):
                d[f] = True
        for f in ('quest', 'enc'):
            if g.get(f):
                d[f] = g[f]
        if g.get('gather'):
            d['gather'] = dict(g['gather'], classicId=g.get('classic'))
        if g.get('escort'):
            d['escort'] = g['escort']
        quests[k] = d
        if value:
            xp[k] = value
    data = json.dumps({'v': 1, 'killCap': KILL_CAP, 'places': places or {}, 'roads': roads or [], 'enemies': enemies, 'quests': quests}, ensure_ascii=False, separators=(',', ':'))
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
    enemies = {}
    for z in ZONES:
        for k, e in zones[z]['enemies'].items():
            if k in enemies:
                raise SystemExit(f'Quest machine checks failed:\n{z}: enemy {k} defined twice')
            enemies[k] = e
    places, roads = {}, []
    for z in ZONES:
        for k, p in zones[z]['places'].items():
            if k in places:
                raise SystemExit(f'Quest machine checks failed:\n{z}: place {k} defined twice')
            places[k] = p
        roads += zones[z]['roads']
    data, xp = build(game, classic, enemies, places, roads)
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
