"""What the gear of the game does besides its white numbers, as in Classic 1.12: resistances, «Если на персонаже», «При попадании».

Snapshot scripts/data/classic-item-spells.json: rows of the VMaNGOS database for every gear item of the game (item_template resistances and spells of
the patch of the game, spell_template of the last 1.12 build, spell_proc_event). Tooltip texts give no attacker's level, school mask or chance.
Used by scripts/build_quest_data.py (items) and scripts/build_world_loot.py (random suffixes, whose texts are in its own snapshot):
  resist   {school: n};
  bonus    typed numbers, added up over the worn items by src/core/item-bonuses.js: attackPower, rangedAttackPower, attackPowerVs {creature type: n},
           damageVs {creature type: n}, crit, hit, dodge, blockChance (percent), defense, weaponSkill {kind: n}, spellDamage {school or all: n},
           healing, manaPer5, healthPer5;
  procs    [{on: 'hit' | 'struck', name, ppm | chance, …what it does}] — on 'hit' it belongs to the weapon.
An effect the battle has no place for stays in its text only, marked idle there.

  python3 scripts/build_item_bonuses.py --db SOCKET   writes the snapshot; the items come from the rewards, the loot, the shop and the auction
  (the sources of scripts/build_quest_data.py), so a new zone needs it only once, before quest-data.json
"""
from pathlib import Path
import argparse
import json
import re
import time

ROOT = Path(__file__).resolve().parents[1]
SNAPSHOT = ROOT / 'scripts/data/classic-item-spells.json'
REWARDS = ROOT / 'src/quests/classic/rewards.json'
SCHOOLS = ['phys', 'holy', 'fire', 'nature', 'frost', 'shadow', 'arcane']
MAGIC = 126  # every school but the physical one
CREATURE = {1: 'beast', 32: 'undead'}  # creature type masks met on the items
WEAPON_SKILL = {43: ['sword'], 44: ['axe'], 160: ['mace2h'], 172: ['axe2h'], 173: ['dagger']}  # SkillLine; 95 — defense
# SpellDuration by index (ms), the indexes met on the items: the same table as in scripts/data/classic-class-spell-misc.json
DURATION = {0: 0, 1: 10000, 3: 60000, 4: 120000, 6: 600000, 8: 15000, 9: 30000, 18: 20000, 21: -1, 27: 3000, 28: 5000, 29: 12000, 31: 8000, 32: 6000, 35: 4000, 36: 1000, 39: 2000, 63: 25000, 105: 9000}
EQUIP, HIT = 1, 2  # item_template.spelltrigger
DONE = 0x4 | 0x10 | 0x40 | 0x100  # spell_template.procFlags: a melee or ranged blow or skill of the wearer (the next bit of each — taken)
PLAIN = {54: 'hit', 52: 'crit', 49: 'dodge', 51: 'blockChance', 99: 'attackPower', 124: 'rangedAttackPower', 135: 'healing', 85: 'manaPer5', 84: 'healthPer5', 161: 'healthPer5'}


def export(socket):
    from build_creature_spells import VMANGOS_CORE, VMANGOS_DUMP, sql
    from build_dungeon_loot import PATCH
    import build_quest_data as game  # that module reads this one
    rewards = json.loads(REWARDS.read_text(encoding='utf-8'))['items']
    sources = [rewards, game.dungeon_items(), game.world_items(), game.rare_items(), game.vendor_items(), game.auction_items()]
    ids = sorted({int(i) for items in sources for i, d in items.items() if game.loot_kind(d) == 'gear'})
    res = [f'{s}_res' for s in SCHOOLS[1:]]
    cols = res + [f'{c}_{n}' for n in range(1, 6) for c in ('spellid', 'spelltrigger', 'spellppmRate')]
    items = {}
    for row in sql(socket, f'select entry, {", ".join(cols)} from item_template i where entry in ({",".join(map(str, ids))}) and patch = '
                           f'(select max(patch) from item_template x where x.entry = i.entry and x.patch <= {PATCH}) order by entry'):
        d, v = {}, dict(zip(cols, row[1:]))
        resist = {s: int(v[f'{s}_res']) for s in SCHOOLS[1:] if int(v[f'{s}_res'])}
        if resist:
            d['resist'] = resist
        spells = [[int(v[f'spellid_{n}']), int(v[f'spelltrigger_{n}']), float(v[f'spellppmRate_{n}'])] for n in range(1, 6) if int(v[f'spellid_{n}'])]
        if spells:
            d['spells'] = spells
        items[int(row[0])] = d
    spells, todo = {}, sorted({s[0] for d in items.values() for s in d.get('spells', []) if s[1] in (EQUIP, HIT)})
    fields = ['name', 'school', 'dmgClass', 'procChance', 'durationIndex', 'procFlags', 'equippedItemClass'] + [f'{c}{n}' for n in (1, 2, 3) for c in
              ('effect', 'effectApplyAuraName', 'effectBasePoints', 'effectDieSides', 'effectAmplitude', 'effectMiscValue', 'effectTriggerSpell')]
    while todo:
        for row in sql(socket, f'select entry, {", ".join(fields)} from spell_template s where entry in ({",".join(map(str, todo))}) and build = (select max(build) from spell_template x where x.entry = s.entry and x.build <= 5875)'):
            v = dict(zip(fields, row[1:]))
            rows = [[int(v[f'{c}{n}']) for c in ('effect', 'effectApplyAuraName', 'effectBasePoints', 'effectDieSides', 'effectAmplitude', 'effectMiscValue', 'effectTriggerSpell')] for n in (1, 2, 3) if int(v[f'effect{n}'])]
            spells[int(row[0])] = {'name': v['name'], 'school': int(v['school']), 'dmgClass': int(v['dmgClass']), 'procChance': int(v['procChance']), 'durationMs': DURATION[int(v['durationIndex'])], 'effects': rows}
            if any(e[1] == 42 for e in rows) and int(v['procFlags']) & DONE:
                spells[int(row[0])]['on'] = 'hit'  # the wearer strikes; without it — when struck
            if int(v['equippedItemClass']) >= 0:
                spells[int(row[0])]['weaponOnly'] = True  # counts for some kinds of weapon only
        todo = sorted({e[6] for s in spells.values() for e in s['effects'] if e[6]} - set(spells))
    for entry, ppm in sql(socket, f'select entry, ppmRate from spell_proc_event where entry in ({",".join(map(str, spells))}) and ppmRate > 0'):
        spells[int(entry)]['ppm'] = float(ppm)
    data = {'source': {'dump': VMANGOS_DUMP, 'core': VMANGOS_CORE, 'patch': PATCH, 'build': 5875, 'retrieved': time.strftime('%Y-%m-%d'), 'spells of an item': ['spell', 'trigger: 0 use, 1 equip, 2 hit', 'procs per minute'],
                       'effects': ['effect', 'aura', 'base points', 'die sides', 'amplitude, ms', 'misc value', 'triggered spell']}, 'plain': {'items without resistances and spells': [i for i, d in items.items() if not d]}, 'items': {i: d for i, d in items.items() if d}, 'spells': spells}
    line = lambda d: '{\n' + ',\n'.join('  %s: %s' % (json.dumps(str(k)), json.dumps(v, ensure_ascii=False, separators=(',', ':'))) for k, v in sorted(d.items())) + '\n }'
    SNAPSHOT.write_text('{\n' + ',\n'.join(' %s: %s' % (json.dumps(k), line(v)) for k, v in data.items()) + '\n}\n', encoding='utf-8')
    print(f'{SNAPSHOT.relative_to(ROOT)}: {len(items)} items, {len(spells)} spells')


def add(bonus, key, n, part=None):
    if part is None:
        bonus[key] = bonus.get(key, 0) + n
    else:
        bonus.setdefault(key, {})[part] = bonus.get(key, {}).get(part, 0) + n


def passive(spell, bonus):
    """Adds the constant effects of an equip spell; False — the battle has no place for one of them (then nothing is added)."""
    out = {}
    for effect, aura, base, die, period, misc, _ in spell['effects']:
        n = base + 1 if die else base
        if effect != 6 or spell.get('weaponOnly'):
            return False
        if aura in PLAIN:
            add(out, PLAIN[aura], n)
        elif aura in (102, 131) and misc in CREATURE:
            add(out, 'attackPowerVs' if aura == 102 else 'rangedAttackPowerVs', n, CREATURE[misc])
        elif aura == 30 and misc == 95:
            add(out, 'defense', n)
        elif aura == 30 and misc in WEAPON_SKILL:
            for kind in WEAPON_SKILL[misc]:
                add(out, 'weaponSkill', n, kind)
        elif aura == 13:
            for s in ['all'] if misc == MAGIC else [SCHOOLS[b] for b in range(1, 7) if misc >> b & 1]:
                add(out, 'spellDamage', n, s)
        elif aura == 8:  # periodic heal without an end (Lifestone)
            add(out, 'healthPer5', n * 5000 // period)
        elif aura != 4:  # 4 — dummy: a second line of the tooltip
            return False
    for k, v in out.items():
        for part, n in v.items() if isinstance(v, dict) else [(None, v)]:
            add(bonus, k, n, part)
    return bool(out)


def strike(spell):
    """What a triggered spell does, in the words of script-05/236-item-effects.js; None — the battle has no place for it."""
    out, secs = {}, spell['durationMs'] / 1000
    for effect, aura, base, die, period, misc, _ in spell['effects']:
        low, high = base + 1, base + max(die, 1)
        if effect == 2:
            out.update(min=low, max=high)
        elif effect == 6 and aura == 3:  # periodic damage
            out['over'] = {'total': low * round(spell['durationMs'] / period), 'secs': secs}
        elif effect == 6 and aura == 15:  # damage shield
            out['thorns'] = {'amt': low, 'secs': secs}
        elif effect == 6 and aura == 22 and misc == 1 and low < 0:
            out['armor'] = {'amt': low, 'secs': secs}
        elif effect == 6 and aura == 22 and misc in (2, 4, 8, 16, 32, 64):
            out['resist'] = {'school': SCHOOLS[misc.bit_length() - 1], 'amt': low, 'secs': secs}
        elif effect == 6 and aura == 33:
            out['slow'] = {'pct': abs(low), 'secs': secs}
        elif effect == 68:
            out['interrupt'] = secs
        elif effect == 19:
            out['swings'] = low
        elif not (effect == 6 and aura == 41):  # 41 — no stealth: the enemies of the game have none
            return None
    return dict(out, school=SCHOOLS[spell['school']], cls=spell['dmgClass']) if out else None


DAMAGE_RU = {'phys': 'физического урона', 'holy': 'урона Светом', 'fire': 'урона огнём', 'nature': 'урона силами природы', 'frost': 'урона льдом', 'shadow': 'урона Тьмой', 'arcane': 'урона тайной магией'}


def strike_text(spell, rate):
    """Line «При попадании» of a weapon: the Russian tooltips of our source have none, so the numbers of the spell are said in our words."""
    what, out, school = strike(spell), [], DAMAGE_RU[SCHOOLS[spell['school']]]
    if what is None:  # the battle has no place for these
        for effect, aura, base, die, period, misc, _ in spell['effects']:
            n, secs = base + 1, f'{spell["durationMs"] // 1000} с'
            out.append({13: f'урон врага −{abs(n)} на {secs}', 29: f'{"сила" if misc == 0 else "характеристики"} {"врага −" if n < 0 else "+"}{abs(n)} на {secs}',
                        8: f'{n} здоровья каждые {period // 1000} с, {secs}',
                        99: f'сила атаки {"врага −" if n < 0 else "+"}{abs(n)} на {secs}', 138: f'скорость атаки +{n}% на {secs}', 30: f'защита +{n} на {secs}',
                        103: f'угроза −{abs(n)} на {secs}', 12: f'оглушает врага на {secs}', 67: f'обезоруживает врага на {secs}',
                        23: f'вихрь по всем врагам рядом раз в {period // 1000} с, {secs}', 26: 'сам стоит на месте'}[aura if aura != 30 or misc == 95 else None])  # 95 — defense
        what = {}
    if 'min' in what:
        out.append((str(what['min']) if what['min'] == what['max'] else f'{what["min"]}–{what["max"]}') + ' ' + school)
    if 'over' in what:
        out.append(f'{what["over"]["total"]} {school} за {what["over"]["secs"]:g} с')
    if 'armor' in what:
        out.append(f'броня врага −{abs(what["armor"]["amt"])} на {what["armor"]["secs"]:g} с')
    if 'slow' in what:
        out.append(f'враг бежит на {what["slow"]["pct"]}% медленнее {what["slow"]["secs"]:g} с')
    if 'interrupt' in what:
        out.append(f'прерывает заклинание на {what["interrupt"]:g} с')
    if 'swings' in what:
        out.append('ещё один удар этим оружием')
    text = ', '.join(out)
    return text[0].upper() + text[1:] + (f' (примерно {rate["ppm"]:g} {"раз" if rate["ppm"] >= 5 and rate["ppm"] % 1 == 0 else "раза"} в минуту)'.replace('.', ',') if rate.get('ppm', 1) != 1 else ' (примерно раз в минуту)' if 'ppm' in rate else f' (шанс {rate["chance"]}%)')


# Names of the Russian client, shown in the battle. The same spells of creatures and heroes in our snapshots (nameRu); Frost Arrow and Searing Arrow —
# the Russian tooltips of the bows 2824 and 2825; Poison Cloud — https://www.wowhead.com/wotlk/ru/spell=49548. Another name is not invented:
# while its Russian one is not found, the effect is called by its weapon.
NAME_RU = {
    'Corruption': 'Порча', 'Faerie Fire': 'Волшебный огонь', 'Fireball': 'Огненный шар',
    'Frost Arrow': 'Ледяной дротик', 'Frostbolt': 'Ледяная стрела', 'Holy Smite': 'Божественная кара', 'Lightning Bolt': 'Молния', 'Poison': 'Яд',
    'Poison Cloud': 'Ядовитое облако', 'Pummel': 'Зуботычина', 'Rend': 'Кровопускание', 'Searing Arrow': 'Жгучая стрела', 'Shadow Bolt': 'Стрела Тьмы',
    'Wrath': 'Гнев',
}


def item_bonuses(iid, texts, item_name):
    """{resist, bonus, procs, effects} of an item: effects are its texts, idle marks the ones that do nothing in the battle."""
    snap = snapshot()
    if str(iid) not in snap['items'] and iid not in snap['plain']['items without resistances and spells']:
        raise SystemExit(f'item {iid} is not in {SNAPSHOT.relative_to(ROOT)}: run scripts/build_item_bonuses.py --db SOCKET')
    row, bonus, procs, blows = snap['items'].get(str(iid), {}), {}, [], []
    works = {'equip': [], 'hit': [], 'use': []}
    for spell_id, trigger, ppm in row.get('spells', []):
        spell = snap['spells'].get(str(spell_id))
        if trigger == HIT:
            what = strike(spell)
            works['hit'].append(bool(what))
            # Player::CastItemCombatSpell: a chance above 100% means one a minute unless the item gives its own rate
            rate = {'ppm': ppm or 1} if ppm or spell['procChance'] > 100 else {'chance': spell['procChance']}
            blows.append({'kind': 'hit', 'text': strike_text(spell, rate)})
            if what:
                procs.append({'on': 'hit', 'name': NAME_RU.get(spell['name'], item_name), **rate, **what})
        elif trigger == EQUIP:
            aura = next((e for e in spell['effects'] if e[1] == 42), None)
            if aura:
                what = strike(snap['spells'][str(aura[6])]) if spell.get('ppm') or spell.get('on') != 'hit' else None  # a blow of the wearer without a rate of its own: no place
                works['equip'].append(bool(what))
                if what:
                    procs.append({'on': 'hit' if spell.get('ppm') else 'struck', 'name': NAME_RU.get(spell['name'], item_name), **({'ppm': spell['ppm']} if spell.get('ppm') else {'chance': spell['procChance']}), **what})
            else:
                works['equip'].append(passive(spell, bonus))
        elif trigger == 0:
            works['use'].append(False)
    effects, seen = [], {}
    texts = texts if any(e['kind'] == 'hit' for e in texts) else texts + blows
    for e in texts:
        n = seen[e['kind']] = seen.get(e['kind'], -1) + 1
        done = works[e['kind']]
        # a line of the tooltip per spell, in the same order; two spells of one line (spell damage and healing) are merged there
        ok = done[n] if len(done) == sum(x['kind'] == e['kind'] for x in texts) else all(done) and bool(done)
        effects.append(e if ok else {**e, 'idle': True})
    return {k: v for k, v in (('resist', {s: n for s, n in row.get('resist', {}).items()}), ('bonus', bonus), ('procs', procs), ('effects', effects)) if v}


SUFFIX = [(r'\+(\d+) к защите', ['defense'], None), (r'\+(\d+) к силе атаки', ['attackPower', 'rangedAttackPower'], None), (r'\+(\d+) к силе атаки дальнего боя', ['rangedAttackPower'], None),
          (r'\+(\d+)% к вероятности блока', ['blockChance'], None), (r'\+(\d+)% к уклонению', ['dodge'], None), (r'\+(\d+) к исцеляющим заклинаниям', ['healing'], None),
          (r'\+(\d+) ед\. маны каждые 5 секунд', ['manaPer5'], None), (r'\+(\d+) ед\. здоровья каждые 5 секунд', ['healthPer5'], None),
          (r'\+(\d+) к убийству животных', ['damageVs'], 'beast'),  # spells 7590…7596 «Increased Damage - Beast 02…14»: damage of every blow and spell, not attack power
          (r'\+(\d+) к урону от заклинаний тайной магии', ['spellDamage'], 'arcane'), (r'\+(\d+) к урону от заклинаний темной магии', ['spellDamage'], 'shadow'),
          (r'\+(\d+) к урону от заклинаний огня', ['spellDamage'], 'fire'), (r'\+(\d+) к урону от заклинаний магии льда', ['spellDamage'], 'frost'), (r'\+(\d+) к урону от сил природы', ['spellDamage'], 'nature')]


def suffix_bonus(text, bonus):
    """Adds the numbers of one enchantment text of a random suffix; False — unknown text."""
    for pattern, keys, part in SUFFIX:
        m = re.fullmatch(pattern, text)
        if m:
            for k in keys:
                add(bonus, k, int(m[1]), part)
            return True
    return False


_snap = {}


def snapshot():
    if not _snap:
        _snap.update(json.loads(SNAPSHOT.read_text(encoding='utf-8')))
    return _snap


if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('--db', metavar='SOCKET', required=True)
    export(p.parse_args().db)
