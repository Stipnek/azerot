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
  assert.deepEqual([...KEYS].sort(), listed.sort()); assert.equal(KEYS.length, 121); assert.ok(Object.keys(SNAP).length > 0);
  for (const k of KEYS) {
    const r = B.rares[k], e = B.ENCOUNTERS[k], foe = B.ENEMIES[k];
    assert.ok(zones.has(r.zone), k); assert.ok(r.spots.length && r.spots.every(p => p.length === 2 && p.every(v => v > 0 && v < 100)), k);
    assert.ok(r.respawn[0] > 0 && r.respawn[1] >= r.respawn[0], k); assert.ok(B.ENEMIES[r.look] && !B.rares[r.look], k + ' look');
    assert.ok(e.rare && !e.boss && !foe.boss && e.enemies.length === 1 && e.enemies[0] === k, k); assert.equal(e.size, r.elite ? 3 : 1, k); assert.match(foe.name, k === 'rare_sevenxt' ? /^7:XT$/ /* так и в русском клиенте */ : /[а-яё]/i, k);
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
  assert.equal(KEYS.filter(k => own[k].offhand).sort().join(), 'rare_battlemaster,rare_butcher,rare_galgosh,rare_gnawbone,rare_rohh,rare_shovelphlange,rare_singer,rare_thuros,rare_zalas');
  for (const k of KEYS) if (own[k].weapon) assert.ok(arms[k].main, k); else assert.ok(!(arms[k] || {}).main, k);
});
ok('skills under their Russian client names, every one with its picture; what the engine cannot play is left out', () => {
  const D = B.enemySkills.DATA, own = read('src/generated/rare-enemies.json').skills, name = k => own.enemies[k].skills.filter(s => s.spell).map(s => D.spells[s.spell].nameRu);
  for (const [id, s] of Object.entries(own.spells)) { assert.match(s.nameRu, /^[А-ЯЁ]/, id); assert.ok(fs.existsSync(__dirname + '/../src/assets/icons/' + s.icon + '.jpg'), id + ' ' + s.icon); }
  assert.ok(name('rare_muad').includes('Шок')); assert.ok(name('rare_naraxis').includes('Паутина Нараксиса')); assert.ok(name('rare_ressan').includes('Грохот')); assert.ok(name('rare_leechwidow').includes('Яд смертоносной пиявки'));
  assert.deepEqual(KEYS.filter(k => own.enemies[k].skills.some(s => s.spell === 2601)).length, 2, 'Fire Shield III: Lo\'Grosh and the second bearer');
});
ok('Muad really casts Shock; damage ends Sleep and Crystal Flash (auraInterruptFlags), not the spells without that flag', () => {
  const D = B.enemySkills.DATA, wakes = id => D.spells[id].effects.find(e => e.type === 'stun').breakOnDamage; assert.equal(wakes(700), true); assert.equal(wakes(5106), true); assert.equal(wakes(6253), false);
  const st = B.createBattle({ encounter: 'rare_muad', level: 10, main: 'warrior', seed: 7, party: [{ cls: 'warrior', spec: 'arms', level: 10, main: true, race: 'human' }] }); st.enemies[0].hp = st.enemies[0].maxHp = 1e6; st.heroes[0].hp = st.heroes[0].maxHp = 1e6;
  const seen = []; for (let i = 0; i < 60; i++) seen.push(JSON.stringify(B.step(st) || ''), JSON.stringify(st.log || '')); assert.match(seen.join(), /Шок/);
});
const alone = (k, p, seed) => { const L = B.ENCOUNTERS[k].level; return B.createBattle({ encounter: k, level: L, main: 'warrior', seed: seed || 3, party: p || [{ cls: 'warrior', spec: 'arms', level: L, main: true, race: 'human' }] }); };
const trio = L => [['warrior', 'prot'], ['priest', 'holy'], ['mage', 'fire']].map(([cls, spec], i) => ({ cls, spec, level: L, main: !i, race: ['human', 'dwarf', 'gnome'][i] })); /* the human racial skill ends a stun: not the companions'' race */
const giant = u => { u.hp = u.maxHp = 1e8; }, until = (st, f, max) => { for (let i = 0; i < (max || 400) && !st.over; i++) { const ev = B.step(st); if (f(ev)) return true; } return false; };
const skillOf = (k, id) => alone(k).enemies[0].eskills.find(s => s.id === 'cs' + id), turnOf = (st, u) => { [...st.heroes, ...st.enemies].forEach(x => { x.tm = 0; }); u.tm = 1e9; return B.step(st); };
ok('Nimble Reflexes (3238): +50% parry of melee blows for 8 s, from the front only, never while stunned; spells are not parried', () => {
  const st = alone('rare_fedfennel'), e = st.enemies[0], h = st.heroes[0]; giant(e); giant(h); assert.ok(until(st, () => e.effects.some(f => f.kind === 'fparry'))); const f = e.effects.find(x => x.kind === 'fparry'); assert.equal(f.amt, .5); assert.ok(f.sec <= 8);
  const parried = (type, n) => { let c = 0; for (let i = 0; i < n; i++) { const from = st.events.length; B.creatureSchools.damage(st, h, e, 1, { flat: 1, type, school: type === 'magic' ? 'fire' : undefined, noMiss: true }); if (st.events.slice(from).some(x => x.t === 'dmg' && x.parry && x.tgt === e.id)) c++; } return c; };
  e.aggro = h.id; const share = parried('phys', 2000) / 2000; assert.ok(Math.abs(share - .5) < .05, 'parry ' + share); assert.equal(parried('magic', 300), 0);
  e.aggro = 'h9'; assert.equal(parried('phys', 300), 0, 'from behind'); e.aggro = h.id; e.effects.push({ kind: 'stun', sec: 5, src: h.id }); assert.equal(parried('phys', 300), 0, 'stunned');
});
ok('Veil of Shadow (7068): 75% less healing for 15 s, a curse', () => {
  const st = alone('rare_fellicent'), h = st.heroes[0]; giant(st.enemies[0]); giant(h); assert.ok(until(st, () => h.effects.some(f => f.spell === 7068))); const f = h.effects.find(x => x.spell === 7068);
  assert.equal(f.kind, 'healred'); assert.equal(f.amt, .75); assert.equal(f.curse, true); assert.match(skillOf('rare_fellicent', 7068).text, /на 75% меньше лечения, 15 с/);
});
ok('Wailing Dead (7713): every stat of those near falls by a share and comes back after 6 s', () => {
  const st = alone('rare_lostsoul'), h = st.heroes[0]; giant(st.enemies[0]); const was = h.maxHp; h.hp = h.maxHp; let low = was;
  const on = () => h.effects.find(f => f.spell === 7713); assert.ok(until(st, () => { h.hp = h.maxHp; return on(); })); const f = on(); assert.equal(f.kind, 'statloss'); assert.ok(f.pct > 0 && f.pct < .1); assert.equal(f.curse, true);
  assert.ok(until(st, () => { h.hp = Math.max(h.hp, h.maxHp - 1); low = Math.min(low, h.maxHp); return !on() && h.maxHp === was; }, 60)); assert.ok(low < was, 'health of the lost stamina');
});
ok('Dominate Mind (14515): 15 s the hero strikes his own, the enemy leaves him alone; ends with the death of the caster; a lone hero is never taken', () => {
  const L = B.ENCOUNTERS.rare_singer.level; let seen = 0;
  for (let seed = 1; seed < 60 && !seen; seed++) {
    const st = alone('rare_singer', trio(L), seed), e = st.enemies[0]; giant(e); st.heroes.forEach(giant); const held = () => st.heroes.find(h => h.effects.some(f => f.kind === 'herocharm'));
    if (!until(st, held, 300)) continue; seen++; const h = held(), f = h.effects.find(x => x.kind === 'herocharm'); assert.ok(f.sec > 13 && f.sec <= 15); assert.equal(f.magic, true); assert.notEqual(e.aggro, h.id);
    let blows = 0, foul = 0; for (let i = 0; i < 12 / B.TURN_SEC; i++) { e.foe.cast = null; for (const x of turnOf(st, h)) if (x.t === 'dmg' && x.src === h.id && !x.dot) { if (st.heroes.some(y => y.id === x.tgt && y !== h)) blows++; if (x.tgt === e.id && x.auto) foul++; } f.sec += B.TURN_SEC; }
    assert.ok(blows > 1, 'blows on his own'); assert.equal(foul, 0); for (let i = 0; i < 10 / B.TURN_SEC; i++) { f.sec = 15; for (const x of turnOf(st, e)) if (x.t === 'dmg' && x.src === e.id) assert.notEqual(x.tgt, h.id); }
    const other = st.heroes.find(x => x !== h); e.hp = 1; B.creatureSchools.damage(st, other, e, 1, { flat: 1e6, type: 'magic', school: 'fire', noMiss: true }); assert.ok(e.hp <= 0); assert.ok(!held(), 'free again');
  }
  assert.ok(seen); const st = alone('rare_singer'); st.heroes.concat(st.enemies).forEach(giant); assert.ok(!until(st, () => st.heroes[0].effects.some(f => f.kind === 'herocharm'), 600));
});
ok('the fight is for one hero: with a pet Dominate Mind takes the hero, who strikes the pet; the pet gone, he is free', () => {
  const L = B.ENCOUNTERS.rare_singer.level, st = alone('rare_singer', [{ cls: 'warlock', spec: 'demo', level: L, main: true, race: 'human', pet: 'voidwalker' }]), h = st.heroes[0], p = st.pets[0], e = st.enemies[0]; [h, p, e].forEach(giant); e.threat[p.id] = 1e12;
  const on = () => h.effects.find(f => f.kind === 'herocharm'); assert.ok(until(st, on, 900)); let blows = 0; for (let i = 0; i < 10 / B.TURN_SEC; i++) { on().sec += B.TURN_SEC; e.foe.cast = null; blows += turnOf(st, h).filter(x => x.t === 'dmg' && x.src === h.id && x.tgt === p.id).length; }
  assert.ok(blows > 1); p.hp = 1; B.creatureSchools.damage(st, e, p, 1, { flat: 1e6, type: 'magic', school: 'fire', noMiss: true }); assert.ok(p.hp <= 0); assert.ok(!on());
});
ok('Polymorph: Sheep (851): 10 s neither blows nor spells; the sheep still dodges; enemies leave it alone while there is anybody else; any damage ends it (owner 2026-12-31)', () => {
  const L = B.ENCOUNTERS.rare_zalas.level, st = alone('rare_zalas', trio(L), 2); st.heroes.concat(st.enemies).forEach(giant); const sheep = () => st.heroes.find(h => h.effects.some(f => f.pacify));
  assert.ok(until(st, sheep)); const h = sheep(), f = h.effects.find(x => x.pacify); assert.ok(f.sec <= 10 && f.brk && f.magic); assert.equal(turnOf(st, h).filter(x => x.src === h.id && (x.t === 'skill' || x.t === 'auto')).length, 0);
  const e = st.enemies[0], others = st.heroes.filter(x => x !== h); f.sec = 60; e.foe.cast = null; e.threat[h.id] = 1e6; B.step(st); assert.ok(e.aggro && e.aggro !== h.id, 'the sheep is not struck, though it has the most threat');
  others.forEach(x => { x.kept = x.effects; x.effects = x.effects.concat({ kind: 'stun', brk: true, sec: 60, src: e.id, name: 'Сон' }); }); B.step(st); e.threat[h.id] = 1e9; B.step(st); assert.equal(e.aggro, h.id, 'nobody else is free: the sheep it is'); others.forEach(x => { x.effects = x.kept; });
  h.dodgeBase = 1; const from = st.events.length; B.creatureSchools.damage(st, st.enemies[0], h, 1, { flat: 5, type: 'phys', blow: true, noMiss: true }); assert.ok(st.events.slice(from).some(x => x.dodge)); assert.ok(h.effects.includes(f), 'no damage, still a sheep');
  h.dodgeBase = 0; B.creatureSchools.damage(st, st.enemies[0], h, 1, { flat: 5, type: 'magic', school: 'fire', blow: true, noMiss: true }); assert.ok(!h.effects.includes(f), 'the first damage turns it back');
});
ok('Felstrom Resurrection (3488): at 10% health, after 3 s, a new Felstrom comes and the old one dies; loot and experience once', () => {
  const st = alone('rare_felstrom'), e = st.enemies[0]; giant(st.heroes[0]); giant(e); until(st, () => false, 6); e.hp = e.maxHp * .1; assert.ok(until(st, () => e.foe.cast, 20)); assert.equal(st.enemies.length, 1);
  assert.ok(until(st, () => st.enemies.length === 2, 40)); assert.ok(e.hp <= 0); const copy = st.enemies[1]; assert.equal(copy.key, 'rare_felstrom'); assert.ok(copy.hp > copy.maxHp * .5); assert.ok(!st.over);
  const quick = alone('rare_felstrom', null, 5), q = quick.enemies[0]; giant(quick.heroes[0]); q.hp = q.maxHp * .1; assert.ok(until(quick, () => q.foe.cast, 20)); B.creatureSchools.damage(quick, quick.heroes[0], q, 1, { flat: 1e6, type: 'magic', school: 'fire', noMiss: true }); B.step(quick); assert.equal(quick.enemies.length, 1); assert.equal(quick.result, 'win', 'killed before the cast ends: no copy');
  assert.equal(B.ENCOUNTERS.rare_felstrom.kills.length, 1);
});
ok('Minions of Malathrom (3537): Sloth and Sludge of level 31 with 1 health; Sloth slows the blows of whom it hits; no place, no fight, no loot of their own', () => {
  const st = alone('rare_malathrom'), h = st.heroes[0]; giant(st.enemies[0]); giant(h); assert.ok(until(st, () => st.enemies.length > 2)); const own = st.enemies.slice(1, 3);
  assert.equal(own.map(x => x.key).sort().join(), 'malathrom_sloth,malathrom_sludge'); for (const x of own) { assert.equal(x.maxHp, 1); assert.equal(x.level, 31); assert.ok(!B.rares[x.key] && !B.ENCOUNTERS[x.key] && !B.WORLD_LOOT.creatures[x.key]); x.hp = x.maxHp = 1e6; }
  assert.ok(until(st, () => h.effects.some(f => f.spell === 3510), 200)); assert.equal(h.effects.find(f => f.spell === 3510).amt, .67);
  /* their touch has no number and no mark to show: the engine tells the page about it, for the sound; a miss tells nothing, other triggers show themselves */
  const told = { 3510: 0, 3514: 0 }; let g = 0; while (!st.over && g++ < 4000 && !(told[3510] > 2 && told[3514] > 2)) { giant(h); for (const x of B.step(st)) if (x.t === 'trigger') { told[x.spell]++; assert.equal(x.tgt, h.id); assert.equal(B.byId(st, x.src).key, x.spell === 3510 ? 'malathrom_sloth' : 'malathrom_sludge'); } } assert.ok(told[3510] > 2 && told[3514] > 2, JSON.stringify(told));
});
ok('Nimar the Slayer: Execute only when his target has 30% health or less', () => {
  const st = alone('rare_nimar'), h = st.heroes[0]; giant(st.enemies[0]); giant(h); const cast = ev => ev.some(x => x.t === 'eskill' && x.id === 'cs7160'); assert.ok(!until(st, cast, 60)); h.hp = h.maxHp * .3; assert.ok(until(st, cast, 40)); assert.ok(!until(st, cast, 60), 'once'); assert.match(skillOf('rare_nimar', 7160).text, /не больше 30% здоровья/i);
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
