#!/usr/bin/env python3
"""What every spell of an enemy shows in WoW Classic: which pictures of scripts/build_classic_spell_art.py, and where.

Run: python3 -I scripts/build_classic_foe_looks.py <folder with the tables of wago.tools, build 1.13.0.28211 like the pictures, as csv>
Tables: SpellXSpellVisual -> SpellVisualEvent -> SpellVisualKitEffect (type 2) -> SpellVisualKitModelAttach -> SpellVisualEffectName; what flies: SpellVisual -> SpellVisualMissile.
Output: scripts/data/classic-foe-looks.json, spell -> {hands, palms, self, mark, bolt, fly, state} (src/core/spell-fx.js draws them like the spells of the classes).
A spell that shows nothing in the client is in "bare": it stays a plain blow, a shot of ours or nothing."""
import csv
import json
import sys
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'scripts/data/classic-foe-looks.json'
UNSEEN = {166936: 'a net in the hand, a point', 165981: 'dynamite in the hand, a point', 166204: 'crumbs of a muffin', 166654: 'a muffin in the hand', 166147: 'sparks of a ring of fire, a point', 165913: 'empty', 166951: 'dust behind a charge'}
ROLE = {1: 'pre', 2: 'pre', 3: 'cast', 4: 'cast', 5: 'cast', 6: 'mark', 7: 'state', 8: 'state', 9: 'mark', 10: 'mark', 11: 'chan', 12: 'chan', 13: 'cast'}
HAND = {17, 18, 21, 22, 23}  # the hands, and the mouth of a beast


def main(folder):
    def rows(t, key):
        out = defaultdict(list)
        for r in csv.DictReader(open(Path(folder) / (t + '.csv'), encoding='utf-8')): out[r[key]].append(r)
        return out
    visual, events, kits = rows('SpellXSpellVisual', 'SpellID'), rows('SpellVisualEvent', 'SpellVisualID'), rows('SpellVisualKitEffect', 'ParentSpellVisualKitID')
    attach, names, looks, flies = rows('SpellVisualKitModelAttach', 'ID'), rows('SpellVisualEffectName', 'ID'), rows('SpellVisual', 'ID'), rows('SpellVisualMissile', 'SpellVisualMissileSetID')
    art = json.loads((ROOT / 'scripts/data/classic-spell-art.json').read_text(encoding='utf-8'))['art']; sheets = defaultdict(list)
    for n, a in art.items(): sheets[a['file']].append(n)
    model = lambda e: int(names[e][0]['ModelFileDataID']) if names.get(e) else 0
    spells = dict(json.loads((ROOT / 'src/generated/classic-creature-spells.json').read_text(encoding='utf-8'))['spells'], **json.loads((ROOT / 'src/generated/rare-enemies.json').read_text(encoding='utf-8'))['skills']['spells'])
    missiles = {n for n, a in art.items() if a['yard'] == 50}  # they are seen from above and turned to the target
    table, bare, lost = {}, [], defaultdict(set)

    def sheet(file, endless, spell):
        if file in UNSEEN or file not in sheets:
            if file and file not in UNSEEN: lost[file].add(spell)
            return None
        fit = [n for n in sheets[file] if ('loop' in art[n]) == endless]; return (fit or sheets[file])[0]

    for spell in sorted(spells, key=int):
        seen = defaultdict(list); best = sorted(visual[spell], key=lambda r: -int(r['Priority']))[:1]
        def put(role, n):
            if n and n not in seen[role]: seen[role].append(n)
        for v in best:
            for e in events[v['SpellVisualID']]:
                role = ROLE.get(int(e['StartEvent']))
                for k in kits[e['SpellVisualKitID']]:
                    a = attach.get(k['Effect']) if k['EffectType'] == '2' else None
                    if not a or not role: continue
                    place, file = int(a[0]['AttachmentID']), model(a[0]['SpellVisualEffectNameID'])
                    if role in ('pre', 'chan'): n = sheet(file, True, spell); put(('hands' if role == 'pre' and n and 'loop' in art[n] else 'palms' if role == 'pre' else 'stream') if place in HAND else 'self', n); continue
                    if role == 'state': n = sheet(file, True, spell); put('state' if n and 'loop' in art[n] else 'mark', n); continue
                    n = sheet(file, False, spell); put('palms' if role == 'cast' and place in HAND and not n.endswith('breath') else 'self' if role == 'cast' else 'state' if 'loop' in art[n] else 'mark', n) if n else None
            for m in flies[looks[v['SpellVisualID']][0]['SpellVisualMissileSetID']] if looks.get(v['SpellVisualID']) else []:
                if m['SpellVisualMissileSetID'] == '0': continue
                n = sheet(model(m['SpellVisualEffectNameID']), True, spell); put('fly' if n and 'loop' in art[n] and n not in missiles else 'bolt', n)
        seen['self'] = [n for n in seen['self'] if not ('loop' in art[n])] + [n for n in seen['self'] if 'loop' in art[n] and n == 'summon-circle']
        if seen['stream']: seen['palms'] = seen['stream']  # what burns in the hands while the spell lasts, rather than the throw
        row = {k: seen[k] if k in ('self', 'mark', 'state') else seen[k][0] for k in ('hands', 'palms', 'self', 'mark', 'bolt', 'fly', 'state') if seen[k]}
        if row: table[spell] = row
        else: bare.append(spell)
    if lost: raise SystemExit('models without a picture: %s' % {m: sorted(s) for m, s in lost.items()})
    OUT.write_text('{\n "source": "tables of WoW Classic 1.15.9.71313, wago.tools/db2/<table>/csv",\n "looks": {\n%s\n },\n "bare": %s\n}\n' % (',\n'.join('  "%s": %s' % (k, json.dumps(v)) for k, v in table.items()), json.dumps(bare)), encoding='utf-8')
    print(len(table), 'spells show', len({n for r in table.values() for v in r.values() for n in ([v] if isinstance(v, str) else v)}), 'pictures,', len(bare), 'show nothing')


if __name__ == '__main__':
    main(sys.argv[1])
