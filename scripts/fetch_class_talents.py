#!/usr/bin/env python3
"""Snapshot of one class's Classic talents: scripts/data/classic-<class>-talents.json (refresh only, not part of a build).

Sources (rule 14 of docs/PLAN.md): the Talent and TalentTab tables of the WoW Classic Era client, build CLIENT_BUILD
(wago.tools db2 CSV), and the Wowhead Classic tooltip of every rank (nether.wowhead.com/classic/tooltip/spell/<id>).
Season of Discovery notes "[ S03 ... : SoD text / Classic text]" are reduced to the Classic text (classic_text of
build_classic_data.py). Same format as classic-warrior-talents.json: trees {spec: tab id}, talents [{id, tree, tier,
column, name, ru, icon, prereq, ranks [{rank, spell, text}]}]; ru — the ruRU name of the talent (Wowhead Classic, locale 7).

wago.tools refuses Python's own downloader: download the two tables with curl first and pass the folder:
  curl -o Talent.csv 'https://wago.tools/db2/Talent/csv?build=1.15.9.71313'
  curl -o TalentTab.csv 'https://wago.tools/db2/TalentTab/csv?build=1.15.9.71313'
  python3 scripts/fetch_class_talents.py hunter <folder>
Tooltips are fetched from Wowhead (allowed host).
"""
import csv
import json
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_classic_data import TOOLTIP_URL, classic_text  # noqa: E402
import re  # noqa: E402
import urllib.request  # noqa: E402

CLIENT_BUILD = '1.15.9.71313'
ROOT = Path(__file__).resolve().parent.parent
# Our spec keys for the client's talent tabs (TalentTab.ID).
TABS = {
    'hunter': {'bm': 361, 'surv': 362, 'mm': 363},
    'warlock': {'aff': 302, 'demo': 303, 'destro': 301},
    'mage': {'arcane': 81, 'fire': 41, 'frost': 61},
    'druid': {'balance': 283, 'feral': 281, 'resto': 282},
    'rogue': {'assn': 182, 'combat': 181, 'subt': 183},
    'paladin': {'holy': 382, 'prot': 383, 'ret': 381},
    'priest': {'disc': 201, 'holy': 202, 'shadow': 203},
}


def fetch_tips(ids):
    """{spell: {name, text, icon}}: Wowhead Classic tooltips reduced as fetch_tooltips of build_classic_data.py, plus the icon name."""
    out = {}
    for sid in sorted(ids):
        with urllib.request.urlopen(TOOLTIP_URL % sid, timeout=60) as response:
            data = json.loads(response.read().decode('utf-8'))
        text = re.sub(r'\s+', ' ', re.sub(r'<(?!!--)[^>]+>', ' ', data['tooltip']).replace('&nbsp;', ' ')).strip()
        out[str(sid)] = {'name': data['name'], 'text': text, 'icon': data.get('icon')}
        time.sleep(0.3)
    return out


RU_URL = 'https://nether.wowhead.com/classic/tooltip/spell/%d?locale=7'


def fetch_ru(ids):
    """{spell: ruRU name} from Wowhead Classic (locale 7, as loot_extract.py)."""
    out = {}
    for sid in sorted(ids):
        with urllib.request.urlopen(RU_URL % sid, timeout=60) as response:
            out[str(sid)] = json.loads(response.read().decode('utf-8'))['name']
        time.sleep(0.3)
    return out


def add_ru(cls):
    """Adds ru to an existing snapshot without refetching the tables: python3 scripts/fetch_class_talents.py hunter --ru"""
    path = ROOT / 'scripts' / 'data' / ('classic-%s-talents.json' % cls)
    data = json.loads(path.read_text(encoding='utf-8'))
    ru = fetch_ru({t['ranks'][0]['spell'] for t in data['talents']})
    data['talents'] = [dict(list(t.items())[:5] + [('ru', ru[str(t['ranks'][0]['spell'])])] + [(k, v) for k, v in t.items() if k not in ('id', 'tree', 'tier', 'column', 'name', 'ru')]) for t in data['talents']]
    path.write_text(json.dumps(data, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print(path, len(data['talents']), 'ru names')


def main(cls, folder):
    folder = Path(folder)
    tabs = TABS[cls]
    tree_of = {v: k for k, v in tabs.items()}
    with open(folder / 'Talent.csv', encoding='utf-8', newline='') as f:
        rows = [r for r in csv.DictReader(f) if int(r['TabID']) in tree_of]
    talents = []
    for r in rows:
        spells = [int(r['SpellRank_%d' % i]) for i in range(9) if int(r['SpellRank_%d' % i])]
        prereq = [{'talent': int(r['PrereqTalent_%d' % i]), 'rank': int(r['PrereqRank_%d' % i]) + 1}
                  for i in range(3) if int(r['PrereqTalent_%d' % i])]
        talents.append({'id': int(r['ID']), 'tree': tree_of[int(r['TabID'])], 'tier': int(r['TierID']) + 1,
                        'column': int(r['ColumnIndex']) + 1, 'prereq': prereq, 'spells': spells})
    tips = fetch_tips({s for t in talents for s in t['spells']})
    ru = fetch_ru({t['spells'][0] for t in talents})
    out = []
    for t in sorted(talents, key=lambda t: (list(tabs).index(t['tree']), t['tier'], t['column'])):
        ranks = [{'rank': i + 1, 'spell': s, 'text': classic_text(tips[str(s)]['text'])} for i, s in enumerate(t['spells'])]
        out.append({'id': t['id'], 'tree': t['tree'], 'tier': t['tier'], 'column': t['column'],
                    'name': tips[str(t['spells'][0])]['name'], 'ru': ru[str(t['spells'][0])], 'icon': tips[str(t['spells'][0])]['icon'], 'prereq': t['prereq'], 'ranks': ranks})
    path = ROOT / 'scripts' / 'data' / ('classic-%s-talents.json' % cls)
    path.write_text(json.dumps({
        'source': 'Talent and TalentTab tables of the WoW Classic Era client, build %s (wago.tools db2 CSV); texts: Wowhead Classic '
                  'tooltips (nether.wowhead.com/classic/tooltip/spell/<id>, locale 0), Season of Discovery notes "[ S03 … : SoD text / '
                  'Classic text]" reduced to the Classic text' % CLIENT_BUILD,
        'fetched': time.strftime('%Y-%m-%d'), 'trees': tabs, 'talents': out}, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print(path, len(out), 'talents')


if __name__ == '__main__':
    if sys.argv[2] == '--ru':
        add_ru(sys.argv[1])
    else:
        main(sys.argv[1], sys.argv[2])
