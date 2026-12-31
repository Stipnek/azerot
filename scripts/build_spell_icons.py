#!/usr/bin/env python3
"""Snapshot «ability -> Classic spell -> icon» of the icon registry and the talent windows: scripts/data/classic-spell-icons.json
(refresh only, not part of a build; the check is scripts/test_spell_icons.cjs).

Sources (rule 14 of docs/PLAN.md), always by the number of the spell, never by its name:
  spell -> icon number   spell_template.spellIconId of VMaNGOS, the last row of the spell up to build 5875 (1.12.1);
  icon number -> file    the 1.12 client table SpellIcon is not on wago.tools; it is put together from the earliest Classic client there
                         (1.13.0.28211: SpellMisc.SpellIconFileDataID -> ManifestInterfaceData), and the build stops if two files claim one number;
  talent cell -> spell   Talent of the client 1.15.9.71313 (tab, tier, column), first rank.
Wowhead calls a file classic_<name> where the modern game has redrawn it: the test takes both names as one.

The number of an ability: its first rank in the engine, else SPELL below, else SPELL of build_classic_spell_sounds.py. OWN: icons that are not of a spell, and why.

Run (the database: docs/source-map.md, «Умения врагов»; wago.tools refuses Python's own downloader):
  mkdir D; curl -o D/SpellMisc.csv 'https://wago.tools/db2/SpellMisc/csv?build=1.13.0.28211'
  curl -o D/ManifestInterfaceData.csv 'https://wago.tools/db2/ManifestInterfaceData/csv?build=1.13.0.28211'
  curl -o D/Talent.csv 'https://wago.tools/db2/Talent/csv?build=1.15.9.71313'
  python3 scripts/build_spell_icons.py D --db <socket>
"""
import argparse
import csv
import json
import subprocess
from pathlib import Path

from build_classic_spell_sounds import SPELL as SOUND_SPELL

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'scripts/data/classic-spell-icons.json'
PLACEHOLDER = 1  # icon number 1 is the «no icon» of the client

# abilities whose sound hangs on another spell than the ability itself
SPELL = {'skill:' + k: v for k, v in dict(bloodrage=2687, laststand=12975).items()}
SPELL.update({'effect:' + k: v for k, v in dict(
    battleshout=6673, parry=3127, battlestance=2457, defstance=71, berserkerstance=2458, instantpoison=8680, deadlypoison=2818, cripplingpoison=3409, mindpoison=5760, woundpoison=13218,
    frostarmor=168, icearmor=7302, magearmor=6117, arcint=1459, demonskin=687, demonarmor=706, thorns=467, natgrace=16886, motw=1126, pwsward=17, rf=25780, retaura=7294, devotion=465,
    concaura=19746, sanctaura=20218, sealright=20154, manashield=1463, innerfire=588, blackout=15269, shweave=15258, spirittap=15271, focused=14743, blessedrec=27813, inspiration=14893,
    shadowform=15473, soulstone=20707, burningwish=18789, felstamina=18790, touchofshadow=18791, felenergy=18792,  # Demonic Sacrifice 18788, not the talent Fel Stamina 18748
    manaruby=10054, manacitrine=10053, manajade=3552, manaagate=759, wchill=12579, ignite=12654, impact=12355, frostbite=12494, clearcast=12536, chilled=12484, forbear=25771,
    moonkinaura=24907, packleader=24932, starfirestun=16922, vengeance=20050, implay=20233, remorseless=14143, quickshots=6150, petfrenzy=19615, impwingclip=19229, entrapment=19185,
    impconcussive=19407, pyroclasm=18093, isb=17794, aftermath=18118, manaburn=8129, spellstone=128, redoubt=20128, shadowtrance=17941, macestun=5530,
    weakened=6788, wtenrage=12880, bloodcraze=16488, stealth=1784, exposearmor=8647, firevuln=22959).items()})
SPELL.update({'passive:' + k: v for k, v in {
    'warrior:prot:0': 107, 'warrior:prot:1': 3127, 'warrior:arms:0': 12834, 'warrior:fury:0': 12317, 'warrior:fury:1': 12319, 'paladin:holy:0': 20210, 'paladin:prot:0': 20177, 'paladin:ret:0': 20049,
    'druid:bear:0': 16929, 'druid:resto:0': 17104, 'druid:cat:0': 16958, 'druid:balance:0': 16880, 'priest:holy:0': 14893, 'priest:disc:0': 14748, 'priest:shadow:0': 15473,
    'mage:fire:0': 11119, 'mage:arcane:0': 11213, 'mage:arcane:1': 15058, 'mage:frost:0': 11170, 'hunter:mm:0': 19485, 'hunter:bm:0': 19621, 'hunter:surv:0': 3127, 'rogue:combat:0': 13715,
    'rogue:assn:0': 14156, 'rogue:subt:0': 14057, 'rogue:subt:1': 13976, 'warlock:aff:0': 18094, 'warlock:demo:0': 23785, 'warlock:demo:1': 18769, 'warlock:destro:0': 17959}.items()})
SPELL.update({'racepassive:' + k: v for k, v in dict(humanspirit=20598, swordspec=20597, macespec=20864, frostresistance=20596, gunspec=20595, expansivemind=20591, arcaneresistance=20592,
                                                     quickness=20582, natureresistance=20583, wispspirit=20585).items()})
SPELL.update({'talent:flurry': 12319,
              'auto:mage': 5019, 'auto:priest': 5019, 'auto:warlock': 5019, 'auto:warrior:fury': 674, 'auto:rogue:combat': 674, 'auto:pet:imp': 3110})

WEAPON = 'an auto attack: «Attack» 6603 has no icon in Classic, the client shows the weapon in the hand'
OWN = {'skill:r_emfh': '«Every Man for Himself» is ours, the owner 2026-12-31: keep as it is', 'effect:enrage': 'the rage of Brack and Hogger, the owner 2026-12-09, variant 1', 'effect:flee': 'an action of an enemy, not a spell',
       'auto:hunter': 'Auto Shot 75: the client shows the ranged weapon in the hand'}
OWN.update({'auto:' + k: WEAPON for k in ('warrior', 'paladin', 'rogue', 'druid', 'default', 'druid:cat', 'druid:bear', 'druid:balance', 'hunter:surv', 'training-staff', 'pet:voidwalker', 'pet:felhunter', 'pet:succubus', 'pet:wolf')})
OWN.update({'effect:bd-' + k: 'a line of the battle summary, not a spell' for k in ('attack', 'dmg', 'heal', 'taken', 'dot', 'hot', 'other')})
OWN.update({'raceportrait:' + k: 'a portrait of a race' for k in ('human', 'dwarf', 'gnome', 'nelf', 'orc', 'undead', 'tauren', 'troll')})
OWN.update({'skill:' + k: 'an ultimate of a legend, ours (script-05/237)' for k in ('ultraise', 'ulthunt', 'ultstorm', 'ultstars', 'ultinfernal', 'ultavatar', 'ultshade', 'ultgrove')})


def rows(path):
    with open(path, encoding='utf-8', newline='') as f:
        return list(csv.DictReader(f))


def spells_of(socket):
    """{spell: (name, icon number)} of 1.12.1."""
    sql = "select entry, spellIconId, replace(name, '\\t', ' ') from spell_template where build <= 5875 order by entry, build"
    text = subprocess.run(['mariadb', '--no-defaults', '-S', socket, '--default-character-set=utf8', '-N', '-B', 'vm', '-e', sql], capture_output=True, text=True, check=True).stdout
    return {int(e): (name, int(icon)) for e, icon, name in (line.split('\t') for line in text.splitlines())}


def files_of(folder, spells):
    """{icon number of 1.12: file name}"""
    name = {r['ID']: r['FileName'].rsplit('.', 1)[0].lower().replace(' ', '-') for r in rows(folder / 'ManifestInterfaceData.csv') if 'icons' in r['FilePath'].lower()}
    out = {}
    for r in rows(folder / 'SpellMisc.csv'):
        spell = spells.get(int(r['SpellID']))
        if not spell or spell[1] == PLACEHOLDER or r['DifficultyID'] != '0':
            continue
        file = name.get(r['SpellIconFileDataID'])
        if out.setdefault(spell[1], file) != file:
            raise SystemExit('icon %d is both %s and %s (spell %s)' % (spell[1], out[spell[1]], file, r['SpellID']))
    return out


def main(folder, socket):
    spells = spells_of(socket)
    files = files_of(folder, spells)

    def row(spell):
        name, icon = spells[spell]
        if not files.get(icon):
            raise SystemExit('spell %d %s has no icon of its own' % (spell, name))
        return {'spell': spell, 'name': name, 'icon': files[icon]}

    js = ("const B=require('./scripts/lib_engine_load.cjs')();const o={};for(const k in B.SKILLS){const r=B.CLASSIC_SPELLS[k]&&B.CLASSIC_SPELLS[k].ranks;"
          "o[k]=r?r.map(x=>x.spell).filter(Boolean):[]}console.log(JSON.stringify(o))")
    ranks = json.loads(subprocess.run(['node', '-e', js], capture_output=True, text=True, check=True, cwd=ROOT).stdout)
    ids = dict(SPELL)
    for k in ranks:
        key = 'skill:' + k
        if key in OWN or key in ids:
            continue
        ids[key] = (ranks[k] or [SOUND_SPELL.get(k)])[0]
        if not ids[key]:
            raise SystemExit(k + ': no Classic spell, add it to SPELL or OWN')
    cells = {(int(r['TabID']), int(r['TierID']) + 1, int(r['ColumnIndex']) + 1): int(r['SpellRank_0']) for r in rows(folder / 'Talent.csv')}
    talents = {}
    for path in sorted((ROOT / 'src/talents').glob('*.json')):
        data = json.loads(path.read_text(encoding='utf-8'))
        for tree in data['trees']:
            for n in tree['nodes']:
                talents['%s:%s:%s' % (data['class'], tree['id'], n['id'])] = row(cells[tree['background'], n['row'], n['col']])
    data = {'source': 'spell_template.spellIconId of VMaNGOS (1.12.1, build 5875); names of the files: client 1.13.0.28211, talent cells: client 1.15.9.71313 (wago.tools); scripts/build_spell_icons.py',
            'registry': {k: row(ids[k]) for k in sorted(ids)}, 'talents': talents, 'own': dict(sorted(OWN.items()))}
    lines = lambda d: '{\n' + ',\n'.join('  %s: %s' % (json.dumps(k), json.dumps(v, ensure_ascii=False)) for k, v in d.items()) + '\n }'
    OUT.write_text('{\n' + ',\n'.join(' %s: %s' % (json.dumps(k), lines(v) if isinstance(v, dict) else json.dumps(v)) for k, v in data.items()) + '\n}\n', encoding='utf-8')
    print('%d of the registry, %d talents, %d own' % (len(ids), len(talents), len(OWN)))


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('folder', type=Path)
    ap.add_argument('--db', required=True, help='socket of the MariaDB with VMaNGOS (database vm)')
    a = ap.parse_args()
    main(a.folder, a.db)
