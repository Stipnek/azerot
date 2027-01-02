"""WoW Classic sounds of every ability of the game and every Classic creature spell (owner 2026-12-23: «собери звуки для эффектов»).

Chain of the client tables (wago.tools): SpellXSpellVisual -> SpellVisualEvent -> SpellVisualKitEffect (type 5 = SoundKit) -> SoundKitEntry -> FileDataID;
the flight sound: SpellVisual.SpellVisualMissileSetID -> SpellVisualMissile.SoundEntriesID. Checked against the file the game already had: Holy Light -> 569383.
Files: wow.zamimg.com/sound-ids by FileDataID, bytes unchanged. Not wired into the game: PLAN item 7 («Эффекты умений») uses them.

Output: scripts/data/classic-spell-sounds.json
  skills:    ability id -> {spell, sounds: {event: [FileDataID, ...]}} (several files of one event are variants: play one at random)
  items:     item id of a consumable slot -> {spell, sounds}
  mounts:    mount of a flight -> {display, fly: the flight animation, sounds: {flap, glide}}
  summon:    moment of a summon in the tavern -> [FileDataID, ...]
  ui:        place of the interface -> [FileDataID, ...]
  things:    ItemGroupSounds id -> {items: [item id, ...], sounds: {take, put}}
  moments:   moment of the game -> {spell, sounds}
  creatures: Classic spell id -> {event: [...]}
  silent:    abilities without a sound in Classic;  files: FileDataID -> seconds
  events: precast (while casting, looped), cast (release), missile (in flight, looped), impact, aura (while it lasts), channel, area
and src/assets/audio/spells/<FileDataID>.ogg

Run (network, node, ffprobe):  mkdir D; for t in SpellVisual SpellVisualKitEffect SpellVisualEvent SoundKitEntry SpellXSpellVisual SpellVisualMissile CreatureDisplayInfo CreatureModelData CreatureSoundData Item ItemGroupSounds;
  do curl -s "https://wago.tools/db2/$t/csv?build=1.15.9.71313" -o D/$t.csv; done;  python3 scripts/build_classic_spell_sounds.py D 1.15.9.71313
World of Warcraft sounds are copyright Blizzard Entertainment (src/assets/audio/NOTICE.md); no licence is granted.
"""
import collections
import csv
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT, AUDIO = ROOT / 'scripts/data/classic-spell-sounds.json', ROOT / 'src/assets/audio/spells'
EVENTS = {'1': 'precast', '3': 'cast', '6': 'impact', '7': 'aura', '9': 'area', '11': 'channel'}
# Classic spell ids of the abilities that have no ranks in the engine tables (names checked on Wowhead Classic, ruRU, 2026-12-23)
SPELL = dict(
    heroic=78, heroicstrike=78, charge=100, revenge=6572, shieldslam=23922, taunt=355, thunder=6343, wall=871, slam=1464, intercept=20252, mortal=12294, cleave=845, rend=772,
    execute=5308, bloodthirst=23881, whirlwind=1680, berserkerrage=18499, pummel=6552, recklessness=1719, shieldblock=2565, hamstring=1715, sunder=7386, overpower=7384,
    demoshout=1160, mockingblow=694, disarm=676, retaliation=20230, intimshout=5246, challshout=1161, shieldbash=72, concussion=12809, piercinghowl=12323, deathwish=12328, sweeping=12292,
    consecrate=26573, layhands=633, rf=25780, devotion=465, retaura=7294, concaura=19746, shadowaura=19876, frostaura=19888, fireaura=19891, sanctaura=20218, pjudgement=20271,
    desperate=13908, elunegrace=2651, righteous=20154,
    pfireball=3110, pfireshield=2947, pbloodpact=6307, psacrifice=7812, ptorment=3716, psuffering=17735, pconsume=17767, pspelllock=19244, ptainted=19478, pseduction=6358, plash=7814,
    pbite=17253, pgrowl=2649, phowl=24604, pclaw=16827, pprowl=24450, pscreech=24423, r_emfh=20600, r_stoneform=20594, r_escape=20589, r_meld=20580,
    ultraise=7328, ulthunt=883, ultstars=20687, ultinfernal=1122, ultgrove=6913)  # the ultimates (script-05/237): Redemption, Call Pet, Starfall, Inferno, Force of Nature
# Two ultimates share their spell with a common ability, so they are put together from fitting Classic sounds (owner 2026-12-31: «нужны подходящие замены»):
# ability -> (main spell, {event: the spell it is taken from}). Blizzard begins with the Cone of Cold; Vanish and the blow of Ambush.
# Premeditation is silent in the client and has no picture there; the owner asked for a sound (2027-01-02: «звук точно хотя бы надо»), so it sounds like Preparation.
# Frost Trap is silent in the client too: the ice of the Freezing Trap (owner 2027-01-02: «чтобы звуки были у всех скиллов»).
MIX = {'premeditation': (14183, {'cast': 14185}), 'frosttrap': (13810, {'aura': 3355}), 'ultstorm': (10, {'cast': 120}), 'ultshade': (1856, {'impact': 8676})}
# «Avatar» of Classic (19135) is silent in the client; the owner chose the warrior's Avatar of a later expansion (2026-12-31), the only sound here not
# from Classic: spell 107574 -> SoundKit 28525 -> file 620872 (wago.tools, the same in builds 5.5.0.61735 and 7.3.5.25864)
LATER = {'ultavatar': {'spell': 107574, 'sounds': {'cast': [620872]}}}
# Escape Artist has only the sound of its half a second of reading; in the game it works within the hero's own turn, without a cast bar, so the sound goes with the press
AT_ONCE = {'r_escape'}
# The sound hangs on the spell the ability triggers, not on the ability: Holy Shock damage, trap effects, Bloodrage, Last Stand, Shell Shield
SPELL.update(hshock=25912, immotrap=13797, freezetrap=3355, frosttrap=13810, explotrap=13812, bloodrage=29131, laststand=12976, pshell=26065)

# The use spell of every item of the consumable slots that is used up in a battle (item -> spell, Wowhead Classic, 2026-12-24)
ITEMS = {118: 439, 858: 440, 929: 441, 1710: 2024, 3928: 4042, 2455: 437, 3385: 438, 3827: 2023, 6149: 11903, 9144: 11387, 1127: 2120, 1322: 7396, 1191: 5917, 1434: 13424}
ITEMS[6948] = 8690  # the hearthstone, used on the map (script-06/189)

# Mounts on the map: the gryphon of the Alliance flights, CreatureDisplayInfo 1147 (model 124290). fly: the variants of its flight (animation 135 of the M2, same build):
# length, frequency of 32767, how many times in a row, and the ms of its sound events — $WNG (wing flap) and $WGG (wing glide). Read from the file by hand.
MOUNTS = {'gryphon': {'display': 1147, 'fly': [{'ms': 1500, 'frequency': 26214, 'repeat': [1, 5], 'flap': [600, 1334]}, {'ms': 3000, 'frequency': 6553, 'repeat': [1, 3], 'glide': [0]}]}}


# The summon of a hero in the tavern (script-06/190; the owner chose them by ear 2026-12-28): client sounds the game uses nowhere else, by their names in the client.
# paper, queue: while the card is closed; bell: before a legendary; reveal0-4: the card opens, by rarity; star: a repeat; coin: stones back
SUMMON = dict(paper=[567406],  # UnwrapGift
    queue=[568587],  # PVPEnterQueue
    bell=[566564],  # BellTollAlliance
    reveal0=[567472, 567502, 567457],  # iAbilitiesTurnPageA-C
    reveal1=[567451],  # iPlayerInviteA
    reveal2=[568016],  # ReputationLevelUp
    reveal3=[569543],  # PVPFlagCaptured
    reveal4=[569678],  # PVPVictoryAlliance
    star=[567568],  # PickUpGems
    coin=[567413])  # LootCoinLarge

# A letter taken from the mail (script-06/366, the owner from play 2026-12-31): the SoundKit of the client, names from SoundKitName 7.3.5.25864.
MAIL = {'coin': 120,  # LOOTWINDOWCOINSOUND: the coins of a corpse
    'item': 1200}  # PutDownBag: a thing goes into the bag


# Windows, money and the smith: the SoundKit the interface of Classic plays at that place (its own Lua, build 1.15.9: CharacterFrame, SpellBookFrame, Blizzard_TalentUI,
# ContainerFrame, MerchantFrame, QuestLogFrame, Blizzard_AuctionUI, MailFrame). coins: a sale, a purchase, the money of the dead.
UI = {'sheetOpen': 839, 'sheetClose': 840, 'sheetTab': 841, 'bookOpen': 829, 'bookClose': 830, 'talentOpen': 6144, 'talentClose': 6145, 'bagOpen': 862, 'bagClose': 863,
    'logOpen': 844, 'logClose': 845, 'auctionOpen': 5274, 'auctionClose': 5275, 'menuOpen': 850, 'menuClose': 851, 'repair': 7994, 'coins': 120}

# Moments of the game that are no ability of its tables (owner 2027-01-01): a fallen hero rises by the soulstone (its own spell, not the making of the stone), the priest and
# the paladin raise the fallen after a fight, a shadow priest takes the Shadowform. Spell ids of Classic.
MOMENTS = {'soulstone': 20707, 'resurrection': 2006, 'shadowform': 15473, 'battleshout': 6673, 'venom': 8680}  # venom: the poison of a rogue's weapon has worked; all five sound alike


def main(folder, build):
    rd = lambda t: list(csv.DictReader(open(Path(folder) / (t + '.csv'), encoding='utf-8')))
    by = lambda rows, key: [d := collections.defaultdict(list), [d[r[key]].append(r) for r in rows]][0]
    visual, sv = by(rd('SpellXSpellVisual'), 'SpellID'), {r['ID']: r for r in rd('SpellVisual')}
    event, effect = by(rd('SpellVisualEvent'), 'SpellVisualID'), by(rd('SpellVisualKitEffect'), 'ParentSpellVisualKitID')
    entry, missile = by(rd('SoundKitEntry'), 'SoundKitID'), by(rd('SpellVisualMissile'), 'SpellVisualMissileSetID')

    def sounds(spell):
        out = {}
        for r in sorted(visual[str(spell)], key=lambda r: -int(r['Priority']))[:1]:
            kits = [(EVENTS[e['StartEvent']], k['Effect']) for e in event[r['SpellVisualID']] if e['StartEvent'] in EVENTS for k in effect[e['SpellVisualKitID']] if k['EffectType'] == '5']
            kits += [('missile', m['SoundEntriesID']) for m in missile[sv.get(r['SpellVisualID'], {}).get('SpellVisualMissileSetID', '')]]
            for name, kit in kits:
                for f in entry[kit]:
                    if int(f['FileDataID']) not in out.setdefault(name, []): out[name].append(int(f['FileDataID']))
        return {k: v for k, v in out.items() if v}

    js = ("const B=require('./scripts/lib_engine_load.cjs')();const o={};for(const k in B.SKILLS){const r=B.CLASSIC_SPELLS[k]&&B.CLASSIC_SPELLS[k].ranks;"
          "o[k]=r?r.map(x=>x.spell).filter(Boolean):[]}console.log(JSON.stringify(o))")
    ranks = json.loads(subprocess.run(['node', '-e', js], capture_output=True, text=True, check=True, cwd=ROOT).stdout)
    skills, silent = {}, []
    for k in sorted(ranks):
        if k in LATER: skills[k] = LATER[k]; continue
        spell = SPELL.get(k) or MIX.get(k, (None,))[0] or (ranks[k] or [None])[0]
        if not spell: raise SystemExit(k + ': no Classic spell id, add it to SPELL')
        s = sounds(spell)
        if k in AT_ONCE: s = {'cast': s['precast']}
        for moment, other in MIX.get(k, (0, {}))[1].items(): s[moment] = sounds(other)[moment]
        if k not in SPELL and k not in MIX and any(sounds(i) != s for i in ranks[k]): raise SystemExit(k + ': the ranks sound different, choose per rank')
        if s: skills[k] = {'spell': spell, 'sounds': s}
        else: silent.append(k)
    spells = json.loads((ROOT / 'src/generated/classic-creature-spells.json').read_text(encoding='utf-8'))['spells']
    spells |= json.loads((ROOT / 'src/generated/rare-enemies.json').read_text(encoding='utf-8'))['skills']['spells']  # those only the rare enemies have
    creatures = {i: s for i in sorted(spells, key=int) for s in [sounds(i)] if s}
    quest = json.loads((ROOT / 'src/generated/quest-data.json').read_text(encoding='utf-8'))['items']
    missing = [i for i, x in quest.items() if x.get('consumable', {}).get('type') in ('potion', 'use') and int(i) not in ITEMS]
    if missing: raise SystemExit('no spell for the items %s, add them to ITEMS' % missing)
    items = {str(i): {'spell': spell, 'sounds': sounds(spell)} for i, spell in ITEMS.items()}
    display, model, voice = ({r['ID']: r for r in rd(t)} for t in ('CreatureDisplayInfo', 'CreatureModelData', 'CreatureSoundData'))
    mounts = {}
    for k, m in MOUNTS.items():
        d = display[str(m['display'])]
        own = voice[d['SoundID'] if d['SoundID'] != '0' else model[d['ModelID']]['SoundID']]
        mounts[k] = dict(m, sounds={e: [int(f['FileDataID']) for f in entry[own[c]]] for e, c in (('flap', 'SoundWingFlapID'), ('glide', 'SoundWingGlideID'))})
    mail = {event: [int(f['FileDataID']) for f in entry[str(kit)]] for event, kit in MAIL.items()}
    moments = {k: {'spell': spell, 'sounds': sounds(spell)} for k, spell in MOMENTS.items()}
    ui = {k: [int(f['FileDataID']) for f in entry[str(kit)]] for k, kit in UI.items()}
    # A thing in the hand: Item.ItemGroupSoundsID -> ItemGroupSounds (0 taken, 1 put down), for every item of the game
    group, own = {r['ID']: r['ItemGroupSoundsID'] for r in rd('Item')}, {r['ID']: r for r in rd('ItemGroupSounds')}; of = collections.defaultdict(list)
    for i in sorted(quest, key=int): of[group[i]].append(int(i))
    things = {g: {'items': of[g], 'sounds': {e: [int(f['FileDataID']) for f in entry[own[g]['Sound_%d' % n]]] for n, e in enumerate(('take', 'put'))}} for g in sorted(of, key=int)}
    ids = sorted({f for s in [x['sounds'] for x in list(things.values()) + list(moments.values()) + list(skills.values()) + list(items.values()) + list(mounts.values())] + list(creatures.values()) + [SUMMON, mail, ui] for v in s.values() for f in v})
    AUDIO.mkdir(parents=True, exist_ok=True); files = {}
    for f in ids:
        path = AUDIO / (str(f) + '.ogg')
        if not path.is_file() and not any(subprocess.run(['curl', '-sf', '-m', '60', '-o', str(path), 'https://wow.zamimg.com/sound-ids/%s/enus/%d/%d/%d.ogg' % (src, f % 256, f, f)]).returncode == 0 for src in ('live', 'classic')):
            raise SystemExit('%d: not on wow.zamimg.com' % f)
        files[str(f)] = round(float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(path)], capture_output=True, text=True, check=True).stdout), 2)
    data = {'source': 'wago.tools db2, build ' + build + '; files wow.zamimg.com/sound-ids', 'retrieved': '2026-12-23', 'skills': skills, 'silent': silent, 'items': items, 'mounts': mounts, 'summon': SUMMON, 'mail': mail, 'moments': moments, 'ui': ui, 'things': things, 'creatures': creatures, 'files': files}
    rows = lambda d: '{\n' + ',\n'.join('  %s: %s' % (json.dumps(k), json.dumps(v, separators=(',', ':'))) for k, v in d.items()) + '\n }'
    OUT.write_text('{\n' + ',\n'.join(' %s: %s' % (json.dumps(k), rows(v) if isinstance(v, dict) else json.dumps(v)) for k, v in data.items()) + '\n}\n', encoding='utf-8')
    print({i: x['sounds'] for i, x in items.items()})
    print('%d abilities, %d silent %s, %d creature spells, %d files' % (len(skills), len(silent), silent, len(creatures), len(files)))


if __name__ == '__main__':
    main(*sys.argv[1:3])
