'use strict';
// The party died in a dungeon (owner 2026-12-26: «да, как в классик»): src/core/dungeon-run.js and the run of script-05/180 in the built engine. The screens: test_dungeon_death_browser.py.
const assert = require('node:assert/strict'), fs = require('node:fs');
const B = require('./lib_engine_load.cjs')(), R = B.dungeonRun, plain = v => JSON.parse(JSON.stringify(v)), same = (a, b, m) => assert.deepEqual(plain(a), b, m);
let n = 0; const ok = (name, fn) => { fn(); n++; console.log('ok ' + name); };
const party = L => [['warrior', 'prot'], ['priest', 'holy'], ['mage', 'fire'], ['rogue', 'combat'], ['hunter', 'mm']].map(([cls, spec], i) => ({ cls, spec, level: L, outfit: 0, main: !i, key: i ? cls : 'me' }));
const clean = r => R.clean(r, B.DUNGEONS, B.ENEMIES, B.SKILLS);
const win = run => { const st = B.startRoom(run); st.enemies.forEach(e => { e.hp = 0; }); st.over = true; st.result = 'win'; B.endRoom(run, st); if (run.state === 'between') run.state = 'room'; return st; };
const lose = (run, dead) => { const st = B.startRoom(run); st.heroes.forEach(h => { h.hp = 0; }); st.enemies.forEach((e, i) => { e.hp = dead.includes(i) ? 0 : 1; }); st.over = true; st.result = 'lose'; B.endRoom(run, st); return st; };
const at = (dk, room) => { const run = B.newRun(dk, party(24), 'warrior', 24, 5); while (B.roomKey(run) !== room) win(run); return run; };
ok('a wipe keeps the rooms, the loot and the dead enemies; the living ones are whole again; everybody has a half', () => {
  const run = at('stockade', 'stock_ward'), before = plain({ idx: run.idx, xp: run.xp, kills: run.kills, loot: run.loot }); lose(run, [1]);
  assert.equal(run.state, 'wipe'); same({ idx: run.idx, xp: run.xp, kills: run.kills, loot: run.loot }, before); assert.equal(run.kills, 3);
  same(run.left.stock_ward, ['dextrenWard', 'stockInmate']); run.carry.forEach(c => { assert.equal(c.hp, c.maxHp / 2); assert.equal(c.mana, c.maxMana / 2); });
  const again = B.startRoom(run); same(again.enemies.map(e => e.key), ['dextrenWard', 'stockInmate']); assert.ok(again.enemies.every(e => e.hp === e.maxHp)); same(again.fallen, ['stockPrisoner']);
  win(run); assert.equal(B.roomKey(run), 'stock_south'); assert.equal(run.xp, before.xp + B.xpFor(24, B.ENCOUNTERS.stock_ward), 'the experience of the room once');
  assert.equal(B.startRoom(run).enemies.length, B.ENCOUNTERS.stock_south.enemies.length); assert.equal(B.startRoom(run).fallen, undefined);
});
ok('who is left: the enemies of the room; else the one that came out in the fight; no totems, no pets without a master', () => {
  const e = (key, hp, more) => Object.assign({ key, hp }, more);
  same(R.left({ enemies: [e('a', 0, { first: true }), e('b', 5, { first: true }), e('b', 5), e(null, 5, { totem: 1 })] }), ['b'], 'the one called for help goes back');
  same(R.left({ enemies: [e('shredder', 0, { first: true }), e('sneed', 5)] }), ['sneed']); same(R.left({ enemies: [e('greenskin', 0, { first: true }), e('parrot', 3, { summoner: 'e1' }), e('sneed', 5)] }), ['sneed']);
  same(R.fallen(['a', 'b', 'b'], ['b']), ['a', 'b']); same(R.fallen(['shredder'], ['sneed']), ['shredder']);
  const run = at('deadmines', 'dm_sneed'), st = B.startRoom(run); st.enemies[0].hp = 0; st.enemies.push(e('sneed', 9)); st.heroes.forEach(h => { h.hp = 0; }); st.result = 'lose'; B.endRoom(run, st); same(B.startRoom(run).enemies.map(x => x.key), ['sneed']);
});
ok('the save: the same run after a reload; the rests, the long cooldowns and an extra room stay', () => {
  const run = at('deadmines', 'vancleef'); run.rooms.splice(run.idx, 0, 'dm_cookie'); win(run); B.restRun(run); const st = B.startRoom(run); st.heroes[0].lastStandUsed = true; st.heroes[3].longUsed = { evasion: true };
  st.heroes.forEach(h => { h.hp = 0; }); st.enemies[2].hp = 0; st.result = 'lose'; B.endRoom(run, st);
  const rec = R.keep(run), read = clean(plain(rec)); same(read, plain(rec)); assert.equal(read.idx, 10); same(read.cd, { me: ['lastStandUsed'], rogue: ['evasion'] });
  const back = R.resume(B.newRun('deadmines', party(24), 'warrior', 24, 77), read, () => ({ hp: 50, maxHp: 100, mana: 0, maxMana: 0, unit: 1 }));
  assert.equal(B.roomKey(back), 'vancleef'); assert.equal(back.state, 'between'); assert.equal(back.rests, run.rests); assert.equal(back.usedRest, 1); same(back.loot.map(l => [l.room, l.itemId, l.count]), plain(rec.loot)); same(R.keep(back), plain(rec));
  const next = B.startRoom(back); same(next.enemies.map(e => e.key), ['vancleef', 'vcBlackguard']); assert.equal(next.heroes[0].lastStandUsed, true); assert.ok(next.heroes[3].cd.evasion > 0); assert.equal(next.heroes[0].hp, 50);
});
ok('no rest out of nothing: food found on the way is not a second one, and the food eaten is not eaten twice', () => {
  const run = B.newRun('stockade', party(24).filter(p => p.cls !== 'mage'), 'warrior', 24, 5), food = { items: [[1, 4]], give: { health: [], mana: [] } }, vit = () => ({ hp: 1, maxHp: 2, mana: 0, maxMana: 0 }); lose(run, []); assert.equal(run.restsMax, 1);
  const own = () => B.newRun('stockade', run.party, 'warrior', 24, 6, food); let back = R.resume(own(), clean(plain(R.keep(run))), vit); assert.equal(back.rests, 1); assert.equal(back.supplies, null);
  const fed = own(); lose(fed, []); B.restRun(fed); back = R.resume(own(), clean(plain(R.keep(fed))), vit); assert.equal(back.rests, 1); assert.ok(back.supplies); B.restRun(fed); assert.equal(R.resume(own(), clean(plain(R.keep(fed))), vit).rests, 0);
});
ok('a broken record or other rooms after an update: no run, and nothing falls', () => {
  const run = at('deadmines', 'dm_sneed'); lose(run, []); const rec = plain(R.keep(run));
  for (const bad of [undefined, null, 'x', 7, [], {}, { ...rec, dk: 'nowhere' }, { ...rec, dk: 'toString' }, { ...rec, rooms: rec.rooms.slice(1) }, { ...rec, rooms: [...rec.rooms, 'stock_hall'] }, { ...rec, rooms: ['dm_cookie', 'dm_cookie', ...rec.rooms] }, { ...rec, idx: 10 }, { ...rec, idx: -1 }, { ...rec, idx: '1' }, { ...rec, used: null }, { ...rec, xp: NaN }]) assert.equal(clean(bad), null, JSON.stringify(bad));
  const odd = clean({ ...rec, left: { dm_sneed: ['nobody', 5], dm_mast: 'x' }, found: ['dm_cookie', 'zzz'], loot: [['dm_mine', 'x', 1], ['zzz', 1, 1], ['dm_mine', 2589, 2]], cd: { me: ['zzz', 'evasion'], x: 5 } });
  same(odd.left, {}); same(odd.found, ['dm_cookie']); same(odd.loot, [['dm_mine', 2589, 2]]); same(odd.cd, { me: ['evasion'] });
});
ok('the graveyards of the entrances, as the server picks them (game_graveyard_zone 1581 and 717, map_template.ghost_entrance): Westfall 4, Goldshire 106', () => {
  const G = JSON.parse(fs.readFileSync(__dirname + '/../src/generated/graveyards.json', 'utf8')), P = JSON.parse(fs.readFileSync(__dirname + '/../src/generated/quest-data.json', 'utf8')).places;
  for (const [dk, id] of [['deadmines', 4], ['stockade', 106]]) { const k = B.DUNGEONS[dk].at; same(B.spirit.yard(P[k].z, k, P[k]), G.yards[id], dk); }
});
ok('simulateRun: a skipped run ends with the wipe; with retries it goes on', () => {
  const a = B.newRun('deadmines', party(18), 'warrior', 18, 3), b = B.newRun('deadmines', party(18), 'warrior', 18, 3); B.simulateRun(a); assert.equal(a.state, 'wipe'); assert.equal(a.wipes, 1); B.simulateRun(b, 3); assert.ok(b.wipes > 1 && b.kills >= a.kills);
});
console.log(n + ' dungeon run rules passed');
