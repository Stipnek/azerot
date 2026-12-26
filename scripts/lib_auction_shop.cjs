'use strict';
// The shop of src/core/auction.js for the Node tests and the economy measure: the items of the game as script-06/365 gives them to the rules.
const fs = require('node:fs'), path = require('node:path');
module.exports = function (B) {
  const A = B.auction, items = JSON.parse(fs.readFileSync(path.join(__dirname, '../src/generated/quest-data.json'), 'utf8')).items;
  const find = id => items[id % 100000];
  const cloth = i => !i.armorType || i.armorType === 'cloth'; // any rule of who wears what will do here
  return { items, find, fits: cloth, at: (level, fits = cloth) => ({ pool: A.pool(B.auctionGoods, find, level, fits), item: find,
    suffix: (id, r) => { const s = B.rollSuffix(id, () => r); return s ? s * 100000 + id : id; } }) };
};
