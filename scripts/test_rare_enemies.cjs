'use strict';
// Rare enemies on the map (plan 2.4): the data of scripts/build_rare_enemies.py in the built engine and the rule of src/core/rare-spawns.js with a set clock.
// Sources and the rule: docs/evidence/rare-enemies-2026-12-26/README.md. The screen: test_rare_enemies_browser.py.
const assert = require('node:assert/strict'), fs = require('node:fs');
const B = require('./lib_engine_load.cjs')(), R = B.rareSpawns, read = p => JSON.parse(fs.readFileSync(__dirname + '/../' + p, 'utf8'));
const WORLD = read('src/generated/quest-data.json'), SNAP = read('scripts/data/vmangos-rare-enemies.json'), MAP = read('scripts/data/classic-rare-enemies.json');
const KEYS = Object.keys(B.rares), HOUR = 3600000, T = 1.798e12;
let n = 0; const ok = (name, fn) => { fn(); n++; console.log('ok ' + name); };
ok('every enemy of the list: a zone of the game, places inside its map, a respawn time, a fight', () => {
  const zones = new Set(WORLD.zones.map(z => z.key)), listed = Object.values(MAP.zones).flatMap(z => Object.keys(z.enemies));
  assert.deepEqual([...KEYS].sort(), listed.sort()); assert.equal(KEYS.length, 90); assert.ok(Object.keys(SNAP).length > 0);
  for (const k of KEYS) {
    const r = B.rares[k], e = B.ENCOUNTERS[k], foe = B.ENEMIES[k];
    assert.ok(zones.has(r.zone), k); assert.ok(r.spots.length && r.spots.every(p => p.length === 2 && p.every(v => v > 0 && v < 100)), k);
    assert.ok(r.respawn[0] > 0 && r.respawn[1] >= r.respawn[0], k); assert.ok(B.ENEMIES[r.look] && !B.rares[r.look], k + ' look');
    assert.ok(e.rare && !e.boss && !foe.boss && e.enemies.length === 1 && e.enemies[0] === k, k); assert.equal(e.size, r.elite ? 3 : 1, k); assert.match(foe.name, /[а-яё]/i, k);
    assert.ok(!WORLD.quests[k], k + ' is not a quest');
  }
});
ok('numbers of Classic: Thuros Lightfingers, Narillasanz', () => {
  const thuros = B.rares.rare_thuros; assert.equal(MAP.zones.elwynn.enemies.rare_thuros.entry, 61); assert.equal(B.ENCOUNTERS.rare_thuros.level, 11); assert.equal(thuros.zone, 'elwynn'); assert.ok(!thuros.elite);
  const fight = (k, level) => B.createBattle({ encounter: k, level, main: 'warrior', seed: 5, party: [{ cls: 'warrior', spec: 'arms', level, main: true, race: 'human' }] }).enemies.map(e => e.maxHp + ":" + e.level).join();
  assert.equal(fight('rare_thuros', 11), "222:11"); assert.equal(B.xpFor(11, B.ENCOUNTERS.rare_thuros), 100);
  assert.equal(fight('rare_narillasanz', 44), "12121:44"); assert.ok(B.rares.rare_narillasanz.elite);
});
ok('a weapon in each hand, as in creature_equip_template', () => {
  const own = B.enemySkills.DATA.enemies, arms = read('src/generated/rare-enemies.json').weapons;
  assert.equal(KEYS.filter(k => own[k].offhand).sort().join(), 'rare_battlemaster,rare_butcher,rare_galgosh,rare_gnawbone,rare_rohh,rare_singer,rare_thuros,rare_zalas');
  for (const k of KEYS) if (own[k].weapon) assert.ok(arms[k].main, k); else assert.ok(!(arms[k] || {}).main, k);
});
ok('skills under their Russian client names, every one with its picture; what the engine cannot play is left out', () => {
  const D = B.enemySkills.DATA, own = read('src/generated/rare-enemies.json').skills, name = k => own.enemies[k].skills.filter(s => s.spell).map(s => D.spells[s.spell].nameRu);
  for (const [id, s] of Object.entries(own.spells)) { assert.match(s.nameRu, /^[А-ЯЁ]/, id); assert.ok(fs.existsSync(__dirname + '/../src/assets/icons/' + s.icon + '.jpg'), id + ' ' + s.icon); }
  assert.ok(name('rare_muad').includes('Шок')); assert.ok(name('rare_naraxis').includes('Паутина Нараксиса')); assert.ok(name('rare_ressan').includes('Грохот')); assert.ok(name('rare_leechwidow').includes('Яд смертоносной пиявки'));
  // Fire Shield III would burn its own bearer: held back until the engine is right (heldBack of classic-rare-enemies.json)
  for (const k of KEYS) assert.ok(own.enemies[k].skills.every(s => !MAP.heldBack[s.spell]), k);
});
ok('Muad really casts Shock; damage ends Sleep and Crystal Flash (auraInterruptFlags), not the spells without that flag', () => {
  const D = B.enemySkills.DATA, wakes = id => D.spells[id].effects.find(e => e.type === 'stun').breakOnDamage; assert.equal(wakes(700), true); assert.equal(wakes(5106), true); assert.equal(wakes(6253), false);
  const st = B.createBattle({ encounter: 'rare_muad', level: 10, main: 'warrior', seed: 7, party: [{ cls: 'warrior', spec: 'arms', level: 10, main: true, race: 'human' }] }); st.enemies[0].hp = st.enemies[0].maxHp = 1e6; st.heroes[0].hp = st.heroes[0].maxHp = 1e6;
  const seen = []; for (let i = 0; i < 60; i++) seen.push(JSON.stringify(B.step(st) || ''), JSON.stringify(st.log || '')); assert.match(seen.join(), /Шок/);
});
ok('no item of a rare enemy is a question mark', () => { for (const k of KEYS) for (const [id] of B.rollEnemyLoot(k, () => 0)) if (WORLD.items[id]) assert.notEqual(WORLD.items[id].icon, 'inv_misc_questionmark', id); assert.deepEqual(Object.keys(WORLD.items).filter(i => WORLD.items[i].icon === 'inv_misc_questionmark'), []); });
ok('a rare is worth an ordinary enemy of its level, a rare elite twice as much', () => {
  for (const k of KEYS) { const L = B.ENCOUNTERS[k].level, xp = B.xpFor(L, B.ENCOUNTERS[k]); assert.equal(xp, (L * 5 + 45) * (B.rares[k].elite ? 2 : 1), k); }
});
ok('loot: every enemy has a table but Geomancer Flintdagger (loot_id 0 in the base: coins only), every item is known to the game', () => {
  assert.deepEqual(KEYS.filter(k => !B.WORLD_LOOT.creatures[k]), ['rare_flintdagger']); assert.ok(B.WORLD_LOOT.coins.rare_flintdagger);
  const known = new Set(Object.keys(WORLD.items).map(Number)), rnd = (s => () => (s = s * 16807 % 2147483647) / 2147483647)(11);
  for (const k of KEYS) { for (let i = 0; i < 40; i++) for (const [id, count] of B.rollEnemyLoot(k, rnd)) { assert.ok(count > 0 && (known.has(id) || B.WORLD_LOOT.items?.[id]), k + ' ' + id); } }
});
ok('the enemy is there a quarter of the time, in one stretch of every respawn period, in all of its places in turn', () => {
  for (const k of KEYS) {
    const r = B.rares[k], span = r.respawn[1] * 1000, first = Math.floor(T / span), seen = new Set(); let there = 0;
    for (let i = 0; i < 200; i++) {
      let runs = 0, was = -1; for (let j = 0; j < 40; j++) { const s = R.spot(k, r, {}, (first + i) * span + j * span / 40); if (s >= 0) { there++; seen.add(s); if (was < 0) runs++; else assert.equal(s, was, k + ' stays'); } was = s; }
      assert.equal(runs, 1, k);
    }
    assert.ok(Math.abs(there / 8000 - R.SHARE) < .02, k + ' ' + there / 8000); assert.equal(seen.size, r.spots.length, k);
  }
});
ok('after a win it is away for the Classic respawn time, then comes as usual', () => {
  for (const k of KEYS) {
    const r = B.rares[k], killed = {}; R.kill(killed, k, T); assert.deepEqual(killed, { [k]: T });
    for (let at = T; at < T + r.respawn[0] * 1000; at += r.respawn[0] * 20) assert.equal(R.spot(k, r, killed, at), -1, k);
    assert.deepEqual({ ...R.clean(killed, B.rares, T + r.respawn[0] * 1000 - 1) }, { [k]: T }, k);
    const after = T + r.respawn[1] * 1000 + 1; assert.deepEqual({ ...R.clean(killed, B.rares, after) }, {}, k);
    for (let i = 0; i < 100; i++) assert.equal(R.spot(k, r, killed, after + i * HOUR), R.spot(k, r, {}, after + i * HOUR), k);
  }
});
ok('one win touches nobody else', () => { const killed = {}; R.kill(killed, 'rare_thuros', T); for (const k of KEYS) if (k !== 'rare_thuros') assert.equal(R.spot(k, B.rares[k], killed, T), R.spot(k, B.rares[k], {}, T)); });
ok('the clock turned back: the respawn counts from now, never longer', () => {
  const r = B.rares.rare_thuros, killed = { rare_thuros: T + 9000 * HOUR }; assert.equal(R.spot('rare_thuros', r, killed, T), -1); assert.equal(killed.rare_thuros, T);
});
ok('an old or a broken save', () => {
  for (const bad of [undefined, null, 5, 'x', [], {}, { nobody: T }, { rare_thuros: 'x' }, { rare_thuros: -1 }, { rare_thuros: NaN }, { rare_thuros: null }]) assert.deepEqual({ ...R.clean(bad, B.rares, T) }, {});
});
console.log('rare enemies: ' + n + ' checks');
