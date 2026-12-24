"""Classic 1.12 tables for report.py: spells in words, loot chances, items (VMaNGOS database, client CSV of wago.tools). Copy of docs/evidence/dungeons-2026-12-24/classic.py of the branch claude/keen-sagan-l3vod7, unchanged except this line."""
from collections import defaultdict
from functools import lru_cache
from pathlib import Path
import csv
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / 'scripts'))
from build_creature_spells import sql  # noqa: E402

PATCH = 10
newest = lambda table, a, key='entry': f'{a}.patch = (select max(patch) from {table} x where x.{key} = {a}.{key} and x.patch <= {PATCH})'
num = lambda x: f'{x:.0f}' if abs(x - round(x)) < 0.05 or x >= 20 else f'{x:.1f}'.replace('.', ',')
MECH = {12: 'оглушение', 7: 'страх', 26: 'корни', 27: 'немота', 5: 'дезориентация', 67: 'разоружение', 6: 'подчинение', 25: 'усмирение', 60: 'немота и усмирение'}
PCT = {33: 'скорость бега', 31: 'скорость бега', 138: 'скорость атаки', 9: 'скорость атаки', 65: 'скорость заклинаний', 79: 'наносимый урон', 87: 'получаемый урон', 101: 'броня', 118: 'получаемое лечение', 216: 'скорость атаки и заклинаний'}
FLAT = {13: 'урон', 99: 'сила атаки', 22: 'сопротивление/броня', 14: 'получаемый урон', 29: 'характеристики', 54: 'меткость', 34: 'макс. здоровье', 52: 'крит %', 15: 'ответный урон', 49: 'уклонение %', 51: 'блок %', 47: 'парирование %'}
SCHOOL = {0: '', 1: 'Свет', 2: 'огонь', 3: 'природа', 4: 'лёд', 5: 'тьма', 6: 'тайная магия'}


class Spells:
    def __init__(self, db, folder):
        rd = lambda t: {int(r['ID']): r for r in csv.DictReader(open(Path(folder) / f'{t}.csv', encoding='utf-8'))}
        self.names, self.dur, self.cast = {k: v['Name_lang'] for k, v in rd('SpellName').items()}, rd('SpellDuration'), rd('SpellCastTimes')
        f = ['entry', 'name', 'durationIndex', 'castingTimeIndex', 'school', 'mechanic', 'attributes', 'spellLevel', 'baseLevel', 'maxLevel', 'procChance'] + [f'effect{a}{n}' for n in (1, 2, 3) for a in
             ('', 'BasePoints', 'DieSides', 'BaseDice', 'ApplyAuraName', 'Amplitude', 'TriggerSpell', 'MiscValue', 'ChainTarget', 'RealPointsPerLevel')]
        self.melee = [float(x) for x, in sql(db, 'select melee_damage from creature_classlevelstats where class = 1 order by level')]
        self.f, self.rows = f, {}
        for r in sql(db, f'select {", ".join(f)} from spell_template s where build = (select max(build) from spell_template x where x.entry = s.entry and x.build <= 5875)'):
            self.rows[int(r[0])] = dict(zip(f, r))

    def name(self, i):
        s = self.rows.get(i)
        return self.names.get(i) or (s and s['name']) or f'заклинание {i}'

    @lru_cache(None)
    def text(self, i, level=0, deep=0):
        """Name (id) and what it does when a creature of this level casts it (SpellCaster.cpp CalculateSpellEffectValue: points per level, SPELL_ATTR_SCALES_WITH_CREATURE_LEVEL)."""
        s = self.rows.get(i)
        if not s:
            return f'{self.name(i)} ({i})'
        d = self.dur.get(int(s['durationIndex']))
        sec = int(d['Duration']) / 1000 if d else 0
        during = '' if sec <= 0 else f' {num(sec)} с' if sec < 120 else f' {num(sec / 60)} мин'
        parts, at = [], max(int(s['baseLevel']), min(level, int(s['maxLevel']) or level)) - int(s['spellLevel'])
        scale = self.melee[level - 1] / self.melee[int(s['spellLevel']) - 1] if level and int(s['attributes']) & 0x80000 and int(s['spellLevel']) else 1
        for n in (1, 2, 3):
            g = lambda a: float(s[f'effect{a}{n}'])
            e, aura, more = int(g('')), int(g('ApplyAuraName')), g('RealPointsPerLevel') * at if level else 0
            k = 1 if e == 31 or aura in PCT or aura in MECH else scale
            low, high = (g('BasePoints') + g('BaseDice') + more) * k, (g('BasePoints') + max(g('DieSides'), g('BaseDice')) + more) * k
            amount = num(low) if low >= high else f'{num(low)}–{num(high)}'
            if not e:
                continue
            if e in (2, 9):
                parts.append(f'{amount} урона' + (f' ({SCHOOL[int(s["school"])]})' if int(s['school']) else '') + (', лечит себя' if e == 9 else '') + (f', до {int(g("ChainTarget"))} целей' if g('ChainTarget') > 1 else ''))
            elif e in (58, 17, 121):
                parts.append(f'удар оружием +{amount}')
            elif e == 31:
                parts.append(f'{amount}% урона оружия')
            elif e == 10:
                parts.append(f'лечит {amount}')
            elif e == 19:
                parts.append(f'доп. ударов: {amount}')
            elif e in (28, 41, 42, 56, 74, 87, 88, 89, 90, 112, 73, 75):
                parts.append(f'призыв существа {int(g("MiscValue"))}')
            elif e == 68:
                parts.append('прерывает заклинание')
            elif e == 62:
                parts.append(f'сжигает {amount} маны')
            elif e == 98:
                parts.append('отбрасывает')
            elif e == 64 and deep < 1:
                parts.append('→ ' + self.text(int(g('TriggerSpell')), level, 1))
            elif e in (6, 27, 35, 119, 128):
                if aura in MECH:
                    parts.append(MECH[aura] + during)
                elif aura in (3, 23, 89, 53):
                    tick = g('Amplitude') / 1000
                    trigger = int(g('TriggerSpell'))
                    if aura == 23:
                        parts.append(f'каждые {num(tick)} с' + (' → ' + self.text(trigger, level, 1) if trigger and deep < 1 else '') + during)
                    else:
                        parts.append(f'{amount} урона каждые {num(tick)} с{during}' if tick else f'периодический урон {amount}{during}')
                elif aura == 8:
                    parts.append(f'лечит {amount} каждые {num(g("Amplitude") / 1000)} с{during}')
                elif aura in PCT:
                    parts.append(f'{PCT[aura]} {"+" if low > 0 else "−"}{num(abs(low))}%{during}')
                elif aura in FLAT:
                    parts.append(f'{FLAT[aura]} {"+" if low > 0 else "−"}{num(abs(low))}{during}')
                elif aura == 42:
                    t = int(g('TriggerSpell'))
                    parts.append(f'при ударе {s["procChance"]}%' + (' → ' + self.text(t, level, 1) if t and deep < 1 else '') + during)
                elif aura == 69:
                    parts.append(f'щит на {amount}{during}')
                elif aura == 16:
                    parts.append('незаметность')
                elif aura == 36:
                    parts.append('облик или стойка')
        c = self.cast.get(int(s['castingTimeIndex']))
        cast = int(c['Base']) / 1000 if c else 0
        if cast > 0:
            parts.append(f'чтение {num(cast)} с')
        return f'{self.name(i)} ({i})' + (': ' + ', '.join(dict.fromkeys(parts)) if parts else '')


EVENT = {0: 'в бою', 1: 'до боя', 2: 'здоровье', 3: 'мана', 4: 'в начале боя', 5: 'убил цель', 6: 'при смерти', 8: 'от заклинания', 9: 'на дистанции', 11: 'при появлении', 12: 'у цели мало здоровья', 13: 'цель читает заклинание',
         14: 'союзник ранен', 16: 'союзник без баффа', 24: 'на цели эффект', 27: 'нет своего эффекта', 28: 'на цели нет эффекта', 32: 'погиб союзник', 34: 'получил эффект', 36: 'заклинание попало'}


def span(a, b):
    return num(a) if a == b else f'{num(a)}–{num(b)}'


class Skills:
    """What a creature does in a fight: creature_spells list and EventAI (scripts of the type cast, flee, set phase)."""
    def __init__(self, db, spells):
        self.s = spells
        cols = [f'{c}_{n}' for n in range(1, 9) for c in ('spellId', 'probability', 'delayInitialMin', 'delayInitialMax', 'delayRepeatMin', 'delayRepeatMax')]
        self.lists = {int(r[0]): [list(map(int, r[1:][k:k + 6])) for k in range(0, 48, 6) if int(r[1 + k])] for r in sql(db, f'select entry, {", ".join(cols)} from creature_spells')}
        self.events, self.scripts = defaultdict(list), defaultdict(list)
        for c, t, chance, flags, a, b, c3, d, *acts in sql(db, 'select creature_id, event_type, event_chance, event_flags, event_param1, event_param2, event_param3, event_param4, action1_script, action2_script, action3_script from creature_ai_events order by id'):
            self.events[int(c)].append([int(t), int(chance), int(flags), int(a), int(b), int(c3), int(d), [int(x) for x in acts if int(x)]])
        for i, cmd, a in sql(db, 'select id, command, datalong from creature_ai_scripts order by id, delay, priority'):
            self.scripts[int(i)].append([int(cmd), int(a)])

    def of(self, c):
        """[text, ...] of a creature row of collect.py."""
        out = []
        for spell, chance, i0, i1, r0, r1 in self.lists.get(c['spell_list_id'], []):
            out.append(self.s.text(spell, c['level_max']) + f' — раз в {span(r0, r1)} с' + (f', шанс {chance}%' if chance < 100 else ''))
        if c['ai_name'] == 'EventAI' or not c['ai_name']:
            for t, chance, flags, p1, p2, p3, p4, acts in self.events.get(c['entry'], []):
                if t in (7, 10, 21, 22):
                    continue
                when = {2: f'ниже {p1}% здоровья', 12: f'у цели ниже {p1}% здоровья', 0: f'раз в {span(p3 / 1000, p4 / 1000)} с' if flags & 1 and p4 else f'через {span(p1 / 1000, p2 / 1000)} с боя'}.get(t, EVENT.get(t, f'событие {t}'))
                for a in acts:
                    for cmd, x in self.scripts.get(a, []):
                        if cmd == 15:
                            out.append(self.s.text(x, c['level_max']) + f' — {when}' + (f', шанс {chance}%' if chance < 100 else ''))
                        elif cmd == 47:
                            out.append(f'бежит за подмогой — {when}')
                        elif cmd == 10:
                            out.append(f'призывает существо {x} — {when}')
        return list(dict.fromkeys(out))


class Loot:
    """creature_loot_template and the references: the chance to get at least one of an item, by the rules of LootMgr.cpp."""
    def __init__(self, db):
        self.t = {}
        for name in ('creature', 'reference', 'gameobject', 'item', 'skinning', 'pickpocketing', 'fishing', 'disenchant', 'mail'):
            rows = self.t[name] = defaultdict(list)
            for e, item, chance, group, low, high, cond in sql(db, f'select entry, item, ChanceOrQuestChance, groupid, mincountOrRef, maxcount, condition_id from {name}_loot_template where patch_min <= {PATCH} and patch_max >= {PATCH}'):
                rows[int(e)].append((int(item), float(chance), int(group), int(low), int(high), int(cond)))
        self.forbidden = {int(i) for i, in sql(db, f'select entry from forbidden_items where (after_or_before = 0 and patch <= {PATCH}) or (after_or_before = 1 and patch >= {PATCH})')}
        self.memo = {}

    def rows(self, kind, e):
        return [r for r in self.t[kind].get(e, []) if r[3] < 0 or r[0] not in self.forbidden]

    def chances(self, kind, e, only=0):
        """item -> [chance of at least one, is it a quest drop, comes from a reference]"""
        key = (kind, e, only)
        if key in self.memo:
            return self.memo[key]
        self.memo[key] = {}
        out, groups = {}, defaultdict(list)

        def add(item, p, quest, ref):
            old = out.get(item)
            out[item] = [1 - (1 - old[0]) * (1 - p) if old else p, quest and (not old or old[1]), ref if not old else old[2] or ref]
        for item, chance, group, low, high, _ in self.rows(kind, e):
            if low < 0:
                if only:
                    continue
                for i, (p, q, _r) in self.chances('reference', -low, group).items():
                    add(i, 1 - (1 - abs(chance) / 100 * p) ** 1 if high <= 1 else abs(chance) / 100 * (1 - (1 - p) ** high), q or chance < 0, -low)
            elif group:
                groups[group].append((item, chance))
            elif not only:
                add(item, min(1, abs(chance) / 100), chance < 0, 0)
        for g, members in groups.items():
            if only and g != only:
                continue
            rest, equal = max(0, 100 - sum(abs(c) for _, c in members)), sum(1 for _, c in members if not c)
            for item, c in members:
                add(item, (abs(c) if c else rest / equal) / 100, c < 0, 0)
        self.memo[key] = out
        return out


def item_rows(db):
    f = ['entry', 'name', 'class', 'subclass', 'quality', 'inventory_type', 'item_level', 'required_level', 'sell_price', 'buy_price', 'armor', 'delay', 'dmg_min1', 'dmg_max1', 'random_property', 'start_quest', 'bonding', 'required_skill',
         'required_reputation_faction', 'required_honor_rank', 'allowable_class', 'allowable_race', 'flags', 'container_slots', 'block', 'set_id', 'extra_flags'] + [f'{k}{n}' for n in range(1, 11) for k in ('stat_type', 'stat_value')] + [f'{k}_{n}' for n in (1, 2, 3) for k in ('spellid', 'spelltrigger')] + ['holy_res', 'fire_res', 'nature_res', 'frost_res', 'shadow_res', 'arcane_res', 'display_id']
    ru = dict(sql(db, 'select entry, name_loc8 from locales_item'))
    out = {}
    for r in sql(db, f'select {", ".join(f)} from item_template i where {newest("item_template", "i")}'):
        d = {k: v if k == 'name' else float(v) if '.' in v else int(v) for k, v in zip(f, r)}
        d['ru'] = ru.get(r[0]) or d['name']
        out[d['entry']] = d
    return out
