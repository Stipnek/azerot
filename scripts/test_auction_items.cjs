'use strict';
// The items the auction is to sell (scripts/build_auction_items.py): all of the list are in the game but those no player of 1.12 could get, as in the database;
// nothing sells them yet; every one has the picture named in the list.
const assert = require('node:assert/strict'), { spawnSync } = require('node:child_process'), path = require('node:path'), fs = require('node:fs');
const ROOT = path.join(__dirname, '..'), read = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const run = spawnSync('python3', [path.join(__dirname, 'build_auction_items.py'), '--check'], { encoding: 'utf8' });
assert.equal(run.status, 0, run.stdout + run.stderr);
const list = read('scripts/data/missing-items.json'), snap = read('scripts/data/vmangos-auction-items.json').items, items = read('src/generated/quest-data.json').items, goods = read('src/generated/vendor-goods.json');
const COLOR = { 2: '#1eff00', 3: '#0070dd', 4: '#a335ee' }, taken = list.filter(r => !snap[r.id].server.notObtainable);
assert.equal(list.length - taken.length, 13, 'never obtainable in 1.12');
for (const r of list.filter(r => !taken.includes(r))) assert.ok(!items[r.id], 'left out: ' + r.name);
for (const r of taken) {
  const i = items[r.id], s = snap[r.id], at = r.id + ' ' + r.name;
  assert.ok(i && i.kind === 'gear' && i.slot && i.classic, at);
  assert.equal(i.name, r.name, at); assert.equal(i.englishName, r.en, at); assert.equal(i.color, COLOR[s.quality], at);
  assert.ok(r.icon && r.icon === s.icon && i.icon === r.icon, at + ': picture'); assert.ok(fs.existsSync(path.join(ROOT, 'src/assets/icons', i.icon + '.jpg')), at + ': ' + i.icon);
  assert.equal(i.price, s.sellPrice, at); assert.ok((i.requiredLevel || 0) <= 45, at);
  for (const [to, from] of [['armorFlat', 'armor'], ['stamina', 'stamina'], ['strength', 'strength'], ['agility', 'agility'], ['intellect', 'intellect'], ['spirit', 'spirit'], ['speed', 'speed'], ['dmg', 'dmg'], ['classes', 'classes'], ['resist', 'resist']]) assert.deepEqual(i[to], s[from], at + ': ' + to);
  assert.equal(!!i.dmg, !!i.weaponType, at + ': a weapon has damage'); assert.equal(!!i.shield, !!i.block, at + ': a shield has a block');
  assert.ok(!goods[r.id] && !i.buy && !i.consumable, at + ': not for sale at the merchant');
  // an effect of the database is told: a line of the tooltip for every number and every blow
  if (i.bonus || i.procs) assert.ok((i.effects || []).some(e => !e.idle), at + ': an effect without a text');
}
assert.deepEqual([items[9391].classes, items[10572].classes, items[8345].classes], [['Воин'], ['Маг'], ['Друид']]);
// spot numbers of 1.12: Shadowfang, Bloodrazor
assert.deepEqual([items[1482].dmg, items[1482].speed, items[1482].requiredLevel, items[809].procs[0].over], [[29, 55], 2.7, 19, { total: 120, secs: 30 }]);
console.log('Auction items passed: ' + taken.length + ' of ' + list.length + ' in the game, every one with its picture.');
