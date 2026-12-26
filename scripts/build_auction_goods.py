"""What the auction trades (plan 2.6, LOOT-02, owner 2026-12-26): the items of the game that Classic 1.12 binds only when worn, and potions with scrolls.

Writes src/generated/auction-goods.json (one line, inlined by scripts/core_sources.py): {gear: [ids], use: [ids]}. The items themselves are records of
src/generated/quest-data.json — run scripts/build_quest_data.py first. The hero sells the same items the auction does; which of them are on sale for a
hero of some level is decided by src/core/auction.js.

Snapshot scripts/data/vmangos-auction-goods.json: item_template of the VMaNGOS database, patch 1.12.
  gear    green, blue and purple weapons and armour with bonding 2 (binds when equipped), without a profession and not marked as never obtainable;
          the rest of the list has bonding 1 (binds when picked up: quest rewards, bosses) or another quality
  random  those of them that get a random property («of the Bear») when they are made
Left out: a random property whose list the game lacks (printed), an item without a required level (its level of the auction is unknown, printed), no price.

  python3 scripts/build_auction_goods.py [--check] [--db SOCKET]
"""
from pathlib import Path
import argparse
import json
import time

ROOT = Path(__file__).resolve().parents[1]
SNAPSHOT = ROOT / 'scripts/data/vmangos-auction-goods.json'
OUT = ROOT / 'src/generated/auction-goods.json'
QUALITY = {'#1eff00': 2, '#0070dd': 3, '#a335ee': 4}


def load(path):
    return json.loads(path.read_text(encoding='utf-8'))


def export(socket):
    from build_auction_items import NOT_OBTAINABLE
    from build_creature_spells import VMANGOS_CORE, VMANGOS_DUMP, sql
    from build_dungeon_loot import PATCH
    rows = sql(socket, f'select entry, random_property from item_template i where class in (2, 4) and quality in (2, 3, 4) and bonding = 2 and required_skill = 0 and not extra_flags & {NOT_OBTAINABLE} '
                       f'and patch = (select max(patch) from item_template x where x.entry = i.entry and x.patch <= {PATCH}) order by entry')
    source = {'dump': VMANGOS_DUMP, 'core': VMANGOS_CORE, 'table': 'item_template, patch 1.12', 'retrieved': time.strftime('%Y-%m-%d')}
    data = {'source': source, 'gear': [int(r[0]) for r in rows], 'random': [int(r[0]) for r in rows if int(r[1])]}
    SNAPSHOT.write_text('{\n' + ',\n'.join(f' "{k}": {json.dumps(v)}' for k, v in data.items()) + '\n}\n', encoding='utf-8')
    print(SNAPSHOT.relative_to(ROOT), len(data['gear']), 'items')


def goods():
    """({gear, use}, [(why, item)] left out)."""
    snap, items = load(SNAPSHOT), load(ROOT / 'src/generated/quest-data.json')['items']
    lists, unbound, random = load(ROOT / 'src/generated/world-loot.json')['random'], set(snap['gear']), set(snap['random'])
    out, left = {'gear': [], 'use': []}, []
    for it in sorted(items.values(), key=lambda i: i['id']):
        if it['kind'] == 'gear' and it['id'] in unbound and it['color'] in QUALITY:
            why = 'a random property without a list' if it['id'] in random and str(it['id']) not in lists else 'no required level' if not it.get('requiredLevel') else 'no price' if not it.get('price') else None
            if why:
                left.append((why, it))
            else:
                out['gear'].append(it['id'])
        elif it.get('price') and (it['kind'] == 'potion' or it['kind'] == 'buff' and it.get('consumable', {}).get('type') == 'buff'):
            out['use'].append(it['id'])
    return out, left


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--check', action='store_true')
    p.add_argument('--db', metavar='SOCKET')
    a = p.parse_args()
    if a.db:
        export(a.db)
    out, left = goods()
    text = json.dumps(out, separators=(',', ':'))
    if a.check:
        if not OUT.exists() or OUT.read_text(encoding='utf-8') != text:
            raise SystemExit('Auction goods are out of date: run python3 scripts/build_auction_goods.py')
        print('auction goods up to date')
        return
    OUT.write_text(text, encoding='utf-8')
    print('wrote', OUT.relative_to(ROOT), {k: len(v) for k, v in out.items()})
    print('left out:', *[f'{it["id"]} {it["name"]}: {why}' for why, it in left], sep='\n  ')


if __name__ == '__main__':
    main()
