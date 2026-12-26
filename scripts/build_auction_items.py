"""Items the auction is to sell (plan 2.6, LOOT-02, owner 2026-12-26): green, blue and purple gear of Classic 1.12, bound when worn, up to level 45, that
the game lacked. No creature of the game drops them and no merchant sells them: they are game records waiting for the auction.

  scripts/data/missing-items.json          which items: id, display (item_template.display_id), icon — the name of the picture; null: the name the database gives
  scripts/data/vmangos-auction-items.json  the snapshot (--db): items made of the VMaNGOS database by item_records of scripts/build_rare_enemies.py
  -> auction_items() -> scripts/build_quest_data.py -> src/generated/quest-data.json «items»

An item whose picture is not in src/assets/icons shows the question mark and is printed. New pictures or names in the list: put the files into
src/assets/icons (scripts/icon_assets.py) and run this script without arguments — it writes quest-data.json too.
New items in the list: --db, then scripts/build_item_bonuses.py --db, then this script (docs/evidence/auction-2026-12-26/README.md).

Effects: the database has no Russian text of a spell. A text comes from an item with the same spell; without one the English description of the spell
(spell_template.description with its numbers) is put into the words the other items use (WORDS); what a weapon does when it hits is said by
scripts/build_item_bonuses.py. Left out: what no player of 1.12 could get (NOT_OBTAINABLE).

  python3 scripts/build_auction_items.py [--check] [--db SOCKET]
"""
from pathlib import Path
import argparse
import json
import re
import time

ROOT = Path(__file__).resolve().parents[1]
LIST = ROOT / 'scripts/data/missing-items.json'
SNAPSHOT = ROOT / 'scripts/data/vmangos-auction-items.json'
ICONS = ROOT / 'src/assets/icons'
MAX_LEVEL = 45
# item_template.extra_flags: never obtainable by a player. 3441 rows have it, «Test», «Deprecated», «Monster -» items among them, and no gear of the game.
NOT_OBTAINABLE = 4
ALL_RACES = 255
SCHOOL = {'Arcane': 'тайной магии', 'Fire': 'огня', 'Frost': 'льда', 'Nature': 'сил природы', 'Shadow': 'темной магии'}
SECONDS = r'(\d+) sec'
# English description of a spell with its numbers -> the words of the tooltip; {0}, {1}… are the numbers (or the school) of the description
WORDS = [
    (r'\+(\d+) Attack Power\.', 'Увеличивает силу атаки на {0}.'),
    (r'\+(\d+) ranged Attack Power\.', 'Увеличение силы атаки дальнего боя на {0} ед.'),
    (r'Increases damage and healing done by magical spells and effects by up to (\d+)\.', 'Увеличение урона и целительного действия магических заклинаний и эффектов не более чем на {0} ед.'),
    (r'Increases damage done by (\w+) spells and effects by up to (\d+)\.', 'Увеличение урона, наносимого заклинаниями и эффектами {0}, на {1} ед.'),
    (r'Increases healing done by spells and effects by up to (\d+)\.', 'Усиливает исцеление от заклинаний и эффектов максимум на {0} ед.'),
    (r'Increases your chance to dodge an attack by (\d+)%\.', 'Увеличение вероятности уклонения от атаки на {0}%.'),
    (r'Increases your chance to block attacks with a shield by (\d+)%\.', 'Увеличение вероятности блокирования атаки щитом на {0}%.'),
    (r'Decreases your chance to parry an attack by (\d+)%\.', 'Уменьшение вероятности парирования атаки на {0}%.'),
    (r'Improves your chance to get a critical strike with spells by (\d+)%\.', 'Увеличение вероятности критического эффекта заклинаний на {0}%.'),
    (r'Improves your chance to get a critical strike with missile weapons by (\d+)%\.', 'Увеличение вероятности критического удара оружием дальнего боя на {0}%.'),
    (r'Increases your resistance to silence effects by (\d+)%\.', 'Увеличение сопротивления эффектам немоты на {0}%.'),
    (r'Increases swim speed by (\d+)%\.', 'Увеличение скорости плавания на {0}%.'),
    (r'Allows underwater breathing\.', 'Позволяет дышать под водой.'),
    (r'Increases your stealth detection\.', 'Помогает обнаруживать скрытых противников.'),
    (r'Increases your effective stealth level by (\d+)\.', 'Повышение уровня незаметности на {0}.'),
    (r'Increases your lockpicking skill slightly\.', 'Немного повышает навык взлома замков.'),
    (r'Herbalism \+(\d+)\.', 'Травничество +{0}.'),
    (r'When shapeshifting into Cat form the Druid gains (\d+) energy, when shapeshifting into Bear form the Druid gains (\d+) rage\.',
     'При превращении в кошку друид получает {0} ед. энергии, при превращении в медведя – {1} ед. ярости.'),
    (r'When struck by a melee attacker, that attacker has a (\d+)% chance of being put to sleep for ' + SECONDS + r'\. +Only affects enemies level (\d+) and below\.',
     '{0}% шанс усыпить на {1} сек. противника, нанесшего удар в ближнем бою. Действует на противников не выше {2} уровня.'),
    (r'(\d+)% chance of dealing (\d+) to (\d+) Fire damage on a successful melee attack\.', '{0}% шанс нанести от {1} до {2} ед. урона от огня при удачной атаке в ближнем бою.'),
    (r'When struck in combat has a (\d+)% chance to heal you for (\d+) to (\d+)\.', '{0}% шанс восстановить владельцу от {1} до {2} ед. здоровья при получении удара в бою.'),
    (r'When struck in combat has a (\d+)% chance to encase the caster in bone, increasing armor by (\d+) for ' + SECONDS + r'\.',
     '{0}% шанс при получении удара в бою покрыть владельца костями: броня увеличивается на {1} ед. на {2} сек.'),
    (r'Chance to strike your ranged target with a Quill Shot for (\d+) to (\d+) Nature damage\.', 'Шанс поразить дальнюю цель иглой с нанесением от {0} до {1} ед. урона от сил природы.'),
    (r'Gives (\d+) additional stamina to party members within (\d+) yards\.', 'Увеличение выносливости участников группы в радиусе {1} м на {0} ед.'),
    (r'Increase Rage by (\d+)\.', 'Увеличение ярости на {0} ед.'),
    (r"Increases time between target's attacks by (\d+)% for " + SECONDS + r'\.', 'Увеличение времени между атаками цели на {0}% на {1} сек.'),
    (r'Restores (\d+) to (\d+) mana\.', 'Восстановление от {0} до {1} ед. маны.'),
    (r'Heal friendly target for (\d+) to (\d+)\.', 'Исцеление дружественной цели на {0} – {1} ед.'),
    (r'Heal yourself for (\d+) to (\d+)\.', 'Исцеление владельца на {0} – {1} ед.'),
    (r'A shield of force protects you from the next (\d+) damage done over the next (\d+) min\..*', 'Силовой щит поглощает {0} ед. урона в течение {1} мин. Щит может перегрузиться от удара и на время убрать владельца из этого измерения.'),
    (r'Engage in mental combat with a humanoid target .* you will control the mind of the target for ' + SECONDS + r'.*', 'Попытка подчинить разум гуманоида на {0} сек. Может обернуться против владельца.'),
    (r'These boots significantly increase your run speed for ' + SECONDS + r'\..*', 'Значительно увеличивают скорость бега на {0} сек. Работают не всегда так, как задумано.'),
    (r'These dangerous looking boots significantly increase your run speed for ' + SECONDS + r'\..*', 'Значительно увеличивают скорость бега на {0} сек. Могут взорваться.'),
    (r'Charge an enemy, knocking it silly for (\d+) seconds\..*', 'Рывок к противнику, оглушающий его на {0} сек. Ненадолго оглушает и владельца. Полученный урон приводит цель в чувство.'),
    (r'Hurls a fiery ball that causes (\d+) to (\d+) Fire damage and an additional (\d+) damage over ' + SECONDS + r'\.', 'Огненный шар: от {0} до {1} ед. урона от огня и еще {2} ед. урона за {3} сек.'),
    (r'Reduces your fall speed for ' + SECONDS + r'\.', 'Замедляет падение на {0} сек.'),
    (r'Removes existing Immobilizing effects and makes you immune to Immobilizing effects for ' + SECONDS + r'\.', 'Снимает обездвиживание и дает невосприимчивость к нему на {0} сек.'),
    (r'Conjures food to eat\.', 'Сотворение еды.'),
    (r'Increases run speed by (\d+)% for ' + SECONDS + r'\.', 'Увеличение скорости бега на {0}% на {1} сек.'),
]
# SpellRadius by index (yards), the one met here; the same row as in scripts/data/classic-creature-spell-misc.json
RADIUS = {'10': 30}


def load(path):
    return json.loads(path.read_text(encoding='utf-8'))


# ---- snapshot (--db) ----

def descriptions(socket, ids):
    """Spell id -> its English description with the numbers in it: $s1 the points, $o1 the total of a periodic effect, $d the duration, $a1 the radius, $123s1 of another spell."""
    from build_creature_spells import sql
    from build_item_bonuses import DURATION
    rows = {}
    cols = [f'{c}{n}' for n in (1, 2, 3) for c in ('effectBasePoints', 'effectDieSides', 'effectAmplitude', 'effectRadiusIndex')]

    def row(sid):
        if sid not in rows:
            r = sql(socket, f'select description, durationIndex, {", ".join(cols)} from spell_template s where entry = {sid} and build = (select max(build) from spell_template x where x.entry = s.entry and x.build <= 5875)')[0]
            rows[sid] = dict(zip(['text', 'duration', *cols], r))
        return rows[sid]

    def value(m, sid):
        r, what, n = row(m[1] or sid), m[2].lower(), m[3] or '1'
        low, die = int(r['effectBasePoints' + n]) + 1, int(r['effectDieSides' + n])
        if what == 'd':
            secs = DURATION[int(r['duration'])] // 1000
            return f'{secs // 60} min' if secs >= 60 else f'{secs} sec'
        if what == 'o':
            return str(low * round(DURATION[int(r['duration'])] / int(r['effectAmplitude' + n])))
        if what == 'a':
            return str(RADIUS[r['effectRadiusIndex' + n]])
        return f'{abs(low)} to {low + die - 1}' if die > 1 and m[2] != 'M' else str(abs(low))
    return {sid: re.sub(r'\$(\d*)([sSmModa])(\d?)', lambda m: value(m, sid), row(sid)['text']) for sid in ids}


def export(socket):
    import build_rare_enemies as rare
    from build_creature_spells import VMANGOS_CORE, VMANGOS_DUMP, sql
    ids = [r['id'] for r in load(LIST)]
    items = rare.item_records(socket, ids, rare.known_items())
    cooldown = {}
    cols = [f'{c}_{n}' for n in range(1, 6) for c in ('spellid', 'spelltrigger', 'spellcooldown')]
    for r in sql(socket, f'select entry, bonding, display_id, allowable_race, required_skill, required_skill_rank, set_id, extra_flags, dmg_min2, dmg_max2, dmg_type2, {", ".join(cols)} from item_template i '
                         f'where entry in ({",".join(map(str, ids))}) and patch = {rare.NEWEST.format("item_template", "i")}'):
        if r[3] not in ('-1', str(ALL_RACES)):
            raise SystemExit(f'item {r[0]}: for some races only ({r[3]}), the game has no such rule')
        extra = {'display': int(r[2]), 'skill': [int(r[4]), int(r[5])] if int(r[4]) else 0, 'set': int(r[6]), 'notObtainable': bool(int(r[7]) & NOT_OBTAINABLE),
                 'moreDamage': [int(float(r[8])), int(float(r[9])), int(r[10])] if float(r[9]) else 0}
        items[r[0]]['server'].update({k: v for k, v in extra.items() if v})
        order = [(int(s), rare.TRIGGER[int(t)]) for s, t in zip(r[11::3], r[12::3]) if int(s)]
        cooldown.update({(r[0], int(s)): int(ms) for s, ms in zip(r[11::3], r[13::3]) if int(s) and int(ms) > 0})
        items[r[0]]['spells'] = [[kind, sid] for sid, kind in order]
    english = descriptions(socket, sorted({u.split()[1] for it in items.values() for u in it.get('untold', []) if not u.startswith('hit ')}))
    for i, it in items.items():
        # the lines in the order of the spells: those another item tells, then the English ones; «hit» lines are made by build_item_bonuses.py
        untold, told, lines = it.pop('untold', []), iter(it.pop('effects', [])), []
        for kind, sid in it.pop('spells'):
            if f'{kind} {sid}' not in untold:
                lines.append(next(told))
            elif kind != 'hit':
                lines.append({'kind': kind, 'english': english[str(sid)], **({'cooldownMs': cooldown[i, sid]} if kind == 'use' and (i, sid) in cooldown else {})})
        if lines:
            it['effects'] = lines
    data = {'source': {'dump': VMANGOS_DUMP, 'core': VMANGOS_CORE, 'retrieved': time.strftime('%Y-%m-%d'), 'skill': '[required_skill, required_skill_rank]', 'moreDamage': '[dmg_min2, dmg_max2, dmg_type2]'}, 'items': items}
    lines = lambda d: '{\n' + ',\n'.join('  %s: %s' % (json.dumps(str(k)), json.dumps(v, ensure_ascii=False, separators=(',', ':'))) for k, v in d.items()) + '\n }'
    SNAPSHOT.write_text('{\n' + ',\n'.join(' %s: %s' % (json.dumps(k), lines(v)) for k, v in data.items()) + '\n}\n', encoding='utf-8')
    print(f'{SNAPSHOT.relative_to(ROOT)}: {len(items)} items, {len(english)} effects put into our words')


# ---- build ----

def in_words(line):
    """A line of the tooltip from the English description of its spell."""
    if 'english' not in line:
        return line
    for pattern, words in WORDS:
        m = re.fullmatch(pattern, line['english'])
        if m:
            text = words.format(*(SCHOOL.get(g, g) for g in m.groups()))
            ms = line.get('cooldownMs')
            return {'kind': line['kind'], 'text': text + (f' ({ms // 60000} Мин Восстановление)' if ms else '')}
    raise SystemExit(f'effect without words: «{line["english"]}» — add it to WORDS')


def picture(row, it):
    """(name of the picture, is it in the game)."""
    name = row['icon'] or it['icon']
    return name, bool(name) and (ICONS / f'{name}.jpg').is_file()


def checked():
    """[(row of the list, its snapshot)] of the items that go into the game, those left out; stops when the list and the snapshot disagree."""
    rows, items = load(LIST), load(SNAPSHOT)['items']
    ids = [str(r['id']) for r in rows]
    if len(set(ids)) != len(ids) or set(ids) != set(items):
        raise SystemExit(f'{LIST.name} and {SNAPSHOT.name} hold different items {sorted(set(ids) ^ set(items))[:10]}: run python3 scripts/build_auction_items.py --db SOCKET')
    taken, left = [], []
    for r in rows:
        it = items[str(r['id'])]
        if r['display'] != it['server']['display'] or it.get('bind') != 'equip' or it['quality'] not in (2, 3, 4) or it.get('requiredLevel', 0) > MAX_LEVEL:
            raise SystemExit(f'item {r["id"]} {it["name"]}: not an item of the auction, or another picture than in the database ({it["server"]["display"]})')
        (left if it['server'].get('notObtainable') else taken).append((r, it))
    return taken, left


def auction_items():
    """Items for scripts/build_quest_data.py."""
    from build_rare_enemies import UNKNOWN_ICON
    out = {}
    for r, it in checked()[0]:
        name, there = picture(r, it)
        out[r['id']] = dict(it, icon=name if there else UNKNOWN_ICON, **({'effects': [in_words(e) for e in it['effects']]} if 'effects' in it else {}))
    return out


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--check', action='store_true')
    p.add_argument('--db', metavar='SOCKET')
    a = p.parse_args()
    if a.db:
        export(a.db)
        print('now python3 scripts/build_item_bonuses.py --db SOCKET, then python3 scripts/build_auction_items.py')
        return
    taken, left = checked()
    auction_items()
    lacking = [(r, picture(r, it)[0]) for r, it in taken if not picture(r, it)[1]]
    print(f'auction items: {len(taken)}, without a picture {len(lacking)}')
    if a.check:
        return
    print(*[f'  {r["id"]} {r["name"]}: {name}' for r, name in lacking], sep='\n')
    if lacking:
        print('python3 scripts/icon_assets.py --fetch', *sorted({name for _, name in lacking}))
    print('left out, no player of 1.12 could get them:', *[f'{r["id"]} {r["name"]}' for r, _ in left], sep='\n  ')
    other = [f'{r["id"]} {r["name"]}: {r["icon"]}, in the database {it["icon"]}' for r, it in taken if r['icon'] and r['icon'] != it['icon']]
    if other:
        print('the list and the database name different pictures, the list is taken:', *other, sep='\n  ')
    import build_quest_data
    build_quest_data.main([])


if __name__ == '__main__':
    main()
