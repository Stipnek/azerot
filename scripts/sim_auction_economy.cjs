'use strict';
// How rich the auction makes a hero (owner 2026-12-26; docs/evidence/auction-2026-12-26/README.md): the money of one level at 10, 16, 20, 30 and 40 when the
// loot goes to the merchant, and when what the auction takes is sold there (half of the buyout less 5%, the rest to the merchant).
//   node scripts/sim_auction_economy.cjs [kills=20000]
// A level: every quest of the game of this level (Classic money and experience; the mean of five levels around), the rest of the experience — kills of the
// ordinary enemies of these quests, at least those the quests ask for. Coins and loot: src/generated/world-loot.json, as in the game. Without dungeons,
// rested experience, reward items and what the hero spends. An item not sold in eight hours is put up again, so every one is sold in the end.
const B = require('./lib_engine_load.cjs')(), A = B.auction, shop = require('./lib_auction_shop.cjs')(B), QUESTS = require('../src/generated/quest-data.json').quests;
const KILLS = +process.argv[2] || 20000, LEVELS = [10, 16, 20, 30, 40], NEAR = 2, goods = new Set(B.auctionGoods.gear.concat(B.auctionGoods.use));
let seed = 11; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const money = c => (c = Math.round(c), c >= 10000 ? Math.floor(c / 10000) + ' з ' : '') + (c >= 100 ? Math.floor(c % 10000 / 100) + ' с' : c + ' м');
const median = list => list.sort((a, b) => a - b)[list.length >> 1] || 0;
const fights = Object.keys(QUESTS).map(k => [k, B.ENCOUNTERS[k]]).filter(([, e]) => e && e.type !== 'dungeon' && !e.elite);

console.log('| Уровень | Задания | Убийств | Монеты | Добыча торговцу | Всего | Добыча через аукцион | Всего | Во сколько раз | Вещей на аукцион | Выкуп: зелёная | синяя | Зелёных на доход |\n|' + '---|'.repeat(13));
const ASK = Number((process.argv.find(x => x.startsWith('--ask=')) || '--ask=1').slice(6)); // the price of the hero: 0 cheaper, 1 usual, 2 dearer
const CHANCE = [[.92, .99, 1], [.69, .86, .95], [.33, .49, .64]], LOST = CHANCE.map(c => ({ 2: 1 / c[0] - 1, 3: 1 / c[1] - 1, 4: 1 / c[2] - 1 })); // deposits lost before the piece is bought: it is put up again until then (test_auction.cjs, the own item)
for (const level of LEVELS) {
  const near = fights.filter(([, e]) => Math.abs(e.level - level) <= NEAR), span = 2 * NEAR + 1, foes = near.flatMap(([, e]) => (e.enemies || []).filter(k => B.WORLD_LOOT.creatures[k]));
  const quest = near.reduce((a, [k]) => a + (QUESTS[k].money || 0), 0) / span, questXp = near.reduce((a, [k, e]) => a + (e.classicXp || B.CLASSIC_QUEST_XP[k] || 0), 0) / span;
  const asked = near.reduce((a, [k]) => a + ((QUESTS[k].quest || {}).goals || []).reduce((n, g) => n + (g.count || 0), 0), 0) / span;
  const kills = Math.max(asked, (B.xpNeed(level) - questXp) / B.mobXp(level, level));
  let coins = 0, plain = 0, vendor = 0, auction = 0, count = 0;
  for (let n = 0; n < KILLS; n++) {
    const foe = foes[Math.floor(rnd() * foes.length)]; coins += B.rollEnemyCoins(foe, rnd);
    for (const [id, many] of B.rollEnemyLoot(foe, rnd)) {
      const i = shop.find(id); if (!i || !i.price) continue;
      plain += i.price * many; if (goods.has(id)) { count++; auction += A.pay(i, many, ASK) - A.deposit(i, many) * LOST[ASK][A.quality(i)]; } else vendor += i.price * many;
    }
  }
  const per = x => x / KILLS * kills, was = quest + per(coins + plain), now = quest + per(coins + vendor + auction), pool = shop.at(level).pool, price = q => median(pool[q].map(id => A.buyPrice(shop.find(id), 1)));
  console.log('| ' + [level, money(quest), Math.round(kills), money(per(coins)), money(per(plain)), money(was), money(per(vendor + auction)), money(now), '×' + (now / was).toFixed(2), per(count).toFixed(1), money(price(2)), price(3) ? money(price(3)) : '—', (now / price(2)).toFixed(1)].join(' | ') + ' |');
}
