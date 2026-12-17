#!/usr/bin/env python3
"""Add spells to the client-table snapshot scripts/data/classic-class-spell-misc.json (refresh only, not part of a build).

Source: SpellMisc, SpellEffect and SpellDuration of the WoW Classic Era client, build 1.15.9.71313 (wago.tools db2 CSV), the same
tables the snapshot was taken from. Every spell already in the snapshot is rebuilt from the downloaded tables first and must come out
the same, so the added rows are read the same way. wago.tools refuses Python's own downloader: download with curl first:
  for t in SpellMisc SpellEffect SpellDuration; do curl -o $t.csv "https://wago.tools/db2/$t/csv?build=1.15.9.71313"; done
  python3 scripts/fetch_spell_misc.py <folder> <spell id> [<spell id> ...]
"""
import csv
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PATH = ROOT / 'scripts' / 'data' / 'classic-class-spell-misc.json'
FIELDS = ('EffectIndex', 'Effect', 'EffectAura', 'EffectBasePoints', 'EffectDieSides', 'EffectAuraPeriod', 'EffectTriggerSpell', 'EffectMiscValue_0')


def read(folder, name):
    with open(Path(folder) / (name + '.csv'), encoding='utf-8', newline='') as f:
        return list(csv.DictReader(f))


def tables(folder):
    misc = {int(r['SpellID']): r for r in read(folder, 'SpellMisc') if r['DifficultyID'] == '0'}
    dur = {int(r['ID']): int(r['Duration']) for r in read(folder, 'SpellDuration')}
    eff = {}
    for r in read(folder, 'SpellEffect'):
        if r['DifficultyID'] == '0':
            eff.setdefault(int(r['SpellID']), []).append(r)
    return misc, dur, eff


def entry(sid, misc, dur, eff):
    m = misc[sid]
    effects = sorted(eff.get(sid, []), key=lambda r: int(r['EffectIndex']))
    return {'durationMs': dur.get(int(m['DurationIndex']), 0), 'castMs': m['CastingTimeIndex'], 'rangeIndex': m['RangeIndex'],
            'effects': [{k: r[k] for k in FIELDS} for r in effects]}


def main(folder, ids):
    data = json.loads(PATH.read_text(encoding='utf-8'))
    misc, dur, eff = tables(folder)
    wrong = [k for k, v in data['spells'].items() if entry(int(k), misc, dur, eff) != v]
    if wrong:
        raise SystemExit('snapshot rows differ from the downloaded tables: ' + ', '.join(wrong[:10]))
    for sid in ids:
        data['spells'][str(sid)] = entry(sid, misc, dur, eff)
    data['spells'] = {k: data['spells'][k] for k in sorted(data['spells'], key=int)}
    PATH.write_text(json.dumps(data, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print(PATH, len(data['spells']), 'spells')


if __name__ == '__main__':
    main(sys.argv[1], [int(x) for x in sys.argv[2:]])
