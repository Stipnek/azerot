"""What every enemy of the game holds in Classic 1.12: the sound of its blows and of its shield (script-06/175).

MaNGOS Zero, the commit pinned in scripts/build_classic_data.py: creature_template.EquipmentTemplateId -> creature_equip_template (main hand,
off hand, ranged) -> creature_item_template (weapons only creatures carry) or item_template. Weapon kinds are those of
scripts/data/classic-battle-sounds.json; an enemy that is not in the table fights with bare hands or claws. Class 2 subclass 14 (a tool: Cookie's
cleaver) has no row in the client's WeaponImpactSounds, so it is left out too. Every shield here and among the game's items is metal (Material 1).

  python3 scripts/build_creature_weapons.py [--check] [--raw DIR]   (DIR keeps the downloaded .sql files)
"""
import argparse
import hashlib
import json
import tempfile
import urllib.request
from pathlib import Path

from build_classic_data import FILES, RAW, REPO, COMMIT, sql_rows

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'scripts/data/classic-creature-weapons.json'
SOURCES = {'creature_template': FILES['creature_template'], 'item_template': FILES['item_template'],
           'creature_equip_template': ('World/Setup/FullDB/creature_equip_template.sql', 'a29985d69bfd22d5283518d58d4ded4e97c363432d3f38ef4bce7a4b260b7af2'),
           'creature_item_template': ('World/Setup/FullDB/creature_item_template.sql', 'c060e86253865f999844a047e099d4af10f8ab0b6e375a3e4d60b565e0619ff1')}
KIND = {0: 'axe', 1: 'axe2h', 2: 'bow', 3: 'gun', 4: 'mace', 5: 'mace2h', 6: 'polearm', 7: 'sword', 8: 'sword2h', 10: 'staff', 13: 'fist', 15: 'dagger', 16: 'thrown', 18: 'crossbow', 19: 'wand'}


def tables(raw):
    out = {}
    for name, (path, sha) in SOURCES.items():
        local = Path(raw) / Path(path).name
        if not local.exists():
            with urllib.request.urlopen(RAW + path, timeout=120) as response:
                local.write_bytes(response.read())
        data = local.read_bytes()
        if hashlib.sha256(data).hexdigest() != sha:
            raise SystemExit(f'{local}: SHA256 differs from the pinned file')
        out[name] = sql_rows(data.decode('utf-8'), name)
    return out


def held(item):
    if not item:
        return None
    if item['class'] == '4':
        return 'shield' if item['subclass'] == '6' else None
    return KIND.get(int(item['subclass'])) if item['class'] == '2' else None


def main():
    p = argparse.ArgumentParser(); p.add_argument('--check', action='store_true'); p.add_argument('--raw'); a = p.parse_args()
    with tempfile.TemporaryDirectory() as tmp:
        t = tables(a.raw or tmp)
    items = {r['entry']: r for r in t['item_template']}; items.update({r['entry']: r for r in t['creature_item_template']})
    template = {r['Entry']: r['EquipmentTemplateId'] for r in t['creature_template']}; equip = {r['entry']: r for r in t['creature_equip_template']}
    creatures, rows = json.loads((ROOT / 'src/generated/classic-creatures.json').read_text(encoding='utf-8'))['creatures'], {}
    for key, c in sorted(creatures.items()):
        row = equip.get(template[str(c['entry'])], {})
        hands = {hand: held(items.get(row.get('equipentry%d' % i))) for i, hand in ((1, 'main'), (2, 'off'), (3, 'ranged'))}
        if any(hands.values()):
            rows[key] = {hand: kind for hand, kind in hands.items() if kind}
    text = '{\n "source": %s,\n "creatures": {\n%s\n }\n}\n' % (
        json.dumps({'repo': REPO, 'commit': COMMIT, 'files': [s[0] for s in SOURCES.values()]}),
        ',\n'.join('  %s: %s' % (json.dumps(k), json.dumps(v)) for k, v in rows.items()))
    if a.check:
        if OUT.read_text(encoding='utf-8') != text:
            raise SystemExit(f'{OUT.relative_to(ROOT)} is out of date')
    else:
        OUT.write_text(text, encoding='utf-8')
    print(f'{len(rows)} of {len(creatures)} enemies hold something')


if __name__ == '__main__':
    main()
