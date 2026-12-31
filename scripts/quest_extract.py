"""Quest machine, step 1 — extractor: Classic 1.12 quests of a zone from warcraft.wiki.gg into a committed snapshot.

Owner 2026-12-10: «строй машину» (quest machine: extractor -> zone file -> generator -> checks -> report, docs/quests/MACHINE.md).
Reads the zone's quest list page (table: level, name, giver, subzone, prerequisite, flags) and each quest's Questbox
(id, level, required level, type, experience, start/end, class/race, objectives). Keeps Alliance and neutral quests,
marks post-Classic ones (patch 2.x and later «Added») with "postClassic": true instead of dropping them.

Output: src/quests/classic/<zone>.json (sorted by level, then title). The game never reads it; the zone file
(src/quests/zones/<zone>.json) refers to these quests by Classic id, and scripts/build_quest_data.py checks that.
Network: only this script fetches, and only when run by hand. Raw pages are cached in --cache (default: a temp folder).
Run: python3 scripts/quest_extract.py elwynn [--cache DIR]
"""
import hashlib
import json
import re
import sys
import tempfile
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
API = 'https://warcraft.wiki.gg/api.php'
# Quest pages without an id on the wiki (checked by hand; Classic quest ids).
ID_FIX = {'Rest and Relaxation': 2158, 'An Unwelcome Guest': 34, 'Princess Must Die!': 88,
          # Stranglethorn: the pages carry the id of the Cataclysm rework (or a copied one); the 1.12 ids are from quest_template of VMaNGOS.
          'Supply and Demand': 575, 'Some Assembly Required': 577, 'Excelsior (quest)': 628, 'Bad Medicine': 204, 'Troll Witchery': 205,
          "Krazek's Cookery": 210, 'Return to Corporal Kaleb': 622, 'Scaring Shaky': 606, 'Return to MacKinley': 607, 'Up to Snuff': 587,
          'Keep An Eye Out': 576, "The Captain's Chest (quest)": 8551, 'Hemet Nesingwary (quest)': 5762,
          # Teldrassil: since patch 1.1 the step of the Amethyst Phial is quest 7383; 934 is left without a goal and out of the chain (quest_template of VMaNGOS).
          'Crown of the Earth (5)': 7383,
          # Darkshore: the page carries the id of The Powers Below.
          'Tools of the Highborne': 958}
# Classic 1.12 quests that the zone page of the wiki does not list (found by their givers in the VMaNGOS 1.12 database): quest page titles.
UNLISTED = {'dun-morogh': ["Save Techbot's Brain!", 'Essential Artificials', 'Gyrodrillmatic Excavationators', 'The Grand Betrayal', 'Data Rescue', 'Grime-Encrusted Ring (quest)', 'Return of the Ring (Alliance)'],  # Gnomeregan: given next to its entrance (owner 2026-12-31)
            'elwynn': ['Quell The Uprising', 'The Color of Blood', 'The Stockade Riots'],  # Stormwind has no map in the game: the Stockade quests are given at its gate in Elwynn (owner 2026-12-24)
            'westfall': ['Collecting Memories', 'Oh Brother. . .', 'Underground Assault'],  # given in Stormwind too: in Moonbrook, at the entrance of the Deadmines (owner 2026-12-25)
            'duskwood': ['Awaiting Word'], 'stranglethorn': ['Hunting in Stranglethorn'],
            'badlands': ['Power Stones', 'Reclaimed Treasures (Alliance)', 'The Shattered Necklace', 'The Black Box']}  # their pages are of Uldaman or without a zone; objectives and givers stand in the Badlands (VMaNGOS)
# One wiki page for several Classic quests: the other ids (the three Heeding the Call differ by giver: Denatharion 5923, Theridran 5924, Kal 5925).
SHARED_PAGE = {'Heeding the Call (Alliance)': [5924, 5925]}
ZONES = {
    'elwynn': ('Elwynn Forest', 'Elwynn Forest (Classic) quests'),
    'westfall': ('Westfall', 'Westfall quests'),
    'redridge': ('Redridge Mountains', 'Redridge Mountains quests'),
    'duskwood': ('Duskwood', 'Duskwood quests'),
    'wetlands': ('Wetlands', 'Wetlands quests'),
    'hillsbrad': ('Hillsbrad Foothills', 'Hillsbrad Foothills quests'),
    'alterac': ('Alterac Mountains', 'Alterac Mountains quests'),
    'loch-modan': ('Loch Modan', 'Loch Modan quests'),
    'dun-morogh': ('Dun Morogh', 'Dun Morogh (Classic) quests'),
    'arathi': ('Arathi Highlands', 'Arathi Highlands quests'),
    'stranglethorn': ('Stranglethorn Vale', 'Stranglethorn Vale quests'),
    'badlands': ('Badlands', 'Badlands quests'),
    'teldrassil': ('Teldrassil', 'Teldrassil quests'),
    'darkshore': ('Darkshore', 'Darkshore quests'),
    'moonglade': ('Moonglade', 'Moonglade quests'),
    'swamp-of-sorrows': ('Swamp of Sorrows', 'Swamp of Sorrows quests'),
}


def fetch(params, cache, name):
    path = cache / (name + '.json')
    if path.exists():
        return json.loads(path.read_text(encoding='utf-8'))
    url = API + '?' + urllib.parse.urlencode(dict(params, format='json'))
    req = urllib.request.Request(url, headers={'User-Agent': 'quest-machine-extractor/1.0'})
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                data = json.loads(r.read().decode('utf-8'))
            break
        except OSError:
            if attempt == 3:
                raise
            time.sleep(2 ** attempt)
    path.write_text(json.dumps(data), encoding='utf-8')
    return data


def links(cell):
    return [m.split('|')[0].strip() for m in re.findall(r'\[\[([^\]]+)\]\]', cell)]


def parse_list(text, zone_name):
    """Rows of the darktable: faction/class icons, level, name, giver, subzone, prerequisite, flags."""
    rows = []
    # Most zone pages have one table with faction icons in the first column. Some (Alterac Mountains) have one
    # table per faction section and no icon column: level, name, giver, subzone, prerequisites, flags.
    section = ''
    parts = re.split(r'^(=+[^=\n]+=+)\s*$', text, flags=re.M)
    blocks = []
    for part in parts:
        if re.match(r'^=+[^=\n]+=+$', part):
            section = 'Alliance' if 'Alliance' in part else 'Horde' if 'Horde' in part else 'Neutral'
            continue
        blocks += [(section, b) for b in part.split('\n|-')[1:]]
    for section, block in blocks:
        cells = [c.strip() for c in re.split(r'\n\|', '\n' + block.strip())][1:]
        cells = [re.sub(r'^align="[^"]*"\|', '', c).strip() for c in cells]
        if len(cells) >= 2 and re.fullmatch(r'[0-9]+[A-Za-z+]*|\?|', cells[0]) and links(cells[1]) and '{{' not in cells[0]:
            icons = {'Alliance': '{{Alliance}}', 'Horde': '{{Horde}}'}.get(section, '')
            if section == 'Horde':
                continue
            cells = [icons] + cells
        if len(cells) < 6 or not links(cells[2]):
            continue
        icons = cells[0]
        if '{{Horde}}' in icons and '{{Alliance}}' not in icons:
            continue
        cls = re.search(r'\{\{ClassIcon\|([^|}]+)', icons)
        race = re.search(r'\{\{RaceIcon\|([^|}]+)', icons)
        npc = re.findall(r'\{\{NPC\|[^}]*\|([^|}]+)\}\}', cells[3])
        rows.append({
            'title': links(cells[2])[0],
            'listLevel': re.sub(r'[^0-9A-Za-z+]', '', cells[1]),
            'repeatable': '(repeatable)' in cells[2].lower(),
            'giver': npc[0] if npc else (links(cells[3]) or [''])[0],
            'subzone': (links(cells[4]) or [''])[0],
            'prereq': links(cells[5]) if len(cells) > 5 else [],
            'flags': cells[6] if len(cells) > 6 else '',
            'class': cls.group(1) if cls else '',
            'race': race.group(1) if race else '',
            'faction': 'Alliance' if '{{Alliance}}' in icons else 'Neutral',
            'zone': zone_name,
        })
    return rows


def field(box, name):
    m = re.search(r'\|\s*' + name + r'\s*=\s*([^\n]*)', box)
    return m.group(1).strip() if m else ''


def number(text):
    text = re.sub(r'\{\{[^{}]*\}\}', '', text or '')
    nums = [int(x.replace(',', '')) for x in re.findall(r'\d[\d,]*', text)]
    return max(nums) if nums else None


def parse_quest(title, text):
    i = text.lower().find('{{questbox')
    end = re.compile(r'\n\s*\}\}').search(text, i) if i >= 0 else None
    box = text[i:end.end()] if end else ''
    obj = ''
    m = re.search(r'==\s*Objectives\s*==\n(.*?)(\n==|$)', text, re.S)
    if m:
        obj = re.sub(r'\[\[(?:[^\]|]*\|)?([^\]]+)\]\]', r'\1', m.group(1)).strip()
    level = field(box, 'level')
    return {
        # Elinks-quest/cr|<Classic id>|<Cataclysm id>: the box id is the later one (Patch 4.0.3a «Quest ID changed»).
        'id': number((re.search(r'Elinks-quest/cr\|(\d+)', text) or [None, ''])[1]) or number(field(box, 'id'))
              or number((re.search(r'Elinks-quest\|(\d+)', text) or [None, ''])[1]),
        'name': field(box, 'name') or title,
        'level': int(level) if level.isdigit() else None,
        'req': number(field(box, 'levelreq')),
        'type': re.sub(r'[\[\]{}]', '', field(box, 'type')),
        'xp': number(field(box, 'experience')),
        'start': re.sub(r'[\[\]]', '', field(box, 'start')),
        'end': re.sub(r'[\[\]]', '', field(box, 'end')),
        'objectives': obj[:600],
        # 2.x and later, and 1.15.x (Season of Discovery) «Added» are not Classic 1.12.
        'postClassic': bool(re.search(r'\{\{Patch (?:[2-9]|1\d|1\.1[5-9])\.[^|}]*\|[^}]*note=Added', text)),
    }


def extract(zone, cache):
    zone_name, page = ZONES[zone]
    listing = fetch({'action': 'parse', 'page': page, 'prop': 'wikitext', 'redirects': 1}, cache, 'list-' + zone)
    rows = parse_list(listing['parse']['wikitext']['*'], zone_name)
    rows += [{'title': t, 'listLevel': '', 'repeatable': False, 'giver': '', 'subzone': '', 'prereq': [], 'flags': '', 'class': '', 'race': '', 'faction': 'Alliance', 'zone': zone_name}
             for t in UNLISTED.get(zone, [])]
    titles = sorted({r['title'] for r in rows})
    pages = {}
    for n in range(0, len(titles), 40):
        part = titles[n:n + 40]
        data = fetch({'action': 'query', 'prop': 'revisions', 'rvprop': 'content', 'rvslots': 'main', 'redirects': 1,
                      'titles': '|'.join(part)}, cache, 'q-' + zone + '-' + hashlib.sha1('|'.join(part).encode()).hexdigest()[:12])
        alias = {r['from']: r['to'] for r in data['query'].get('redirects', [])}
        alias.update({r['from']: r['to'] for r in data['query'].get('normalized', [])})
        got = {p['title']: p for p in data['query']['pages'].values()}
        for t in part:
            target = alias.get(alias.get(t, t), alias.get(t, t))
            p = got.get(target)
            if p and 'revisions' in p:
                pages[t] = p['revisions'][0]['slots']['main']['*']
    out, skipped = [], []
    for r in rows:
        q = dict(r)
        q.update(parse_quest(r['title'], pages.get(r['title'], '')))
        q['id'] = ID_FIX.get(r['title']) or q['id']
        if q['id'] is None:  # a row that links an item or object page, not a quest (Alterac: Elegant Letter)
            skipped.append(r['title'])
            continue
        if q['level'] is None and r['listLevel'].isdigit():
            q['level'] = int(r['listLevel'])
        q['postClassic'] = r['title'] not in ID_FIX and (q['postClassic'] or 'Patch 2.' in r['flags'])  # a page with a corrected id is a 1.12 quest
        out += [q, *(dict(q, id=i) for i in SHARED_PAGE.get(r['title'], []))]
    out.sort(key=lambda q: (q['level'] or 0, q['title']))
    data = {'zone': zone, 'source': API.replace('/api.php', '/wiki/') + page.replace(' ', '_'),
            'retrieved': time.strftime('%Y-%m-%d'), 'quests': out}
    if skipped:
        data['skipped'] = sorted(set(skipped))
    return data


def main(argv):
    if not argv or argv[0] not in ZONES:
        raise SystemExit('Usage: python3 scripts/quest_extract.py <' + '|'.join(ZONES) + '> [--cache DIR]')
    cache = Path(argv[argv.index('--cache') + 1]) if '--cache' in argv else Path(tempfile.gettempdir()) / 'azerot-quest-extract'
    cache.mkdir(parents=True, exist_ok=True)
    data = extract(argv[0], cache)
    out = ROOT / 'src/quests/classic' / (argv[0] + '.json')
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(data, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print('wrote', out.relative_to(ROOT), len(data['quests']), 'quests')


if __name__ == '__main__':
    main(sys.argv[1:])
