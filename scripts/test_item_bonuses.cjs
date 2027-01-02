'use strict';
// What the worn things do, as in Classic 1.12 (docs/evidence/gear-power-2026-12-26): one sum of the items (src/core/item-bonuses.js) for the battle, the hero window,
// the tooltips and the advice; numbers from the item data (scripts/build_item_bonuses.py), formulas of the server.
const assert = require('node:assert/strict'), vm = require('node:vm'), L = require('./lib_engine_load.cjs'), B = L(), C = B.classic, plain = x => JSON.parse(JSON.stringify(x));
const near = (a, b, t, e) => assert.ok(Math.abs(a - b) < (e || 1e-9), t + ': ' + a + ' / ' + b);
let done = 0; const ok = (name, f) => { f(); done++; console.log('ok ' + name); };
const src = L.source('src/scripts/script-06.txt'), at = src.indexOf('  const gearItems='), S = { hero: null }, c = { B, S, esc: String };
require('./lib_hero_preview.cjs')(B, c, null); vm.createContext(c); vm.runInContext(src.slice(at, src.indexOf('  function hasMorbentsBane(', at)), c);
const run = e => vm.runInContext(e, c), item = id => run('suffixItem(' + id + ')') || run('gearItems.find(i=>i.id===' + id + ')');
const hero = (cls, level, gear, spec) => { S.hero = { cls, level, items: Object.fromEntries(Object.values(gear).map(id => [id, 1])), gear }; if (spec) c.specKey = () => spec; else c.specKey = () => B.CLASSES[cls].def; return S.hero; };
const fighter = (cls, spec, level, statBonuses, weapons, more) => B.createBattle(Object.assign({ main: cls, encounter: 'test', level, seed: 5, party: [{ cls, spec, level, main: true, statBonuses, weapons }] }, more)).heroes[0];
const ENC = Object.keys(B.ENCOUNTERS).find(k => B.ENCOUNTERS[k].enemies.length === 1 && B.ENEMIES[B.ENCOUNTERS[k].enemies[0]].ai === 'brute' && B.ENCOUNTERS[k].level >= 10); // a fight with one plain enemy
const SWORD = { main: { dmg: [20, 30], speed: 2.5, weaponType: 'sword', twoHand: false } };

ok('one sum: numbers, schools and what happens when struck; a suffix adds to the base', () => {
  const sum = B.itemBonuses.sum([{ spirit: 5, armorFlat: 10, bonus: { defense: 4, spellDamage: { fire: 6 } }, resist: { fire: 5 } }, { spirit: 2, shield: true, block: 7, bonus: { spellDamage: { fire: 1, all: 3 } }, resist: { fire: 5, frost: 1 }, procs: [{ on: 'struck', chance: 1 }, { on: 'hit', ppm: 1 }] }]);
  assert.deepEqual(plain(sum), { spirit: 7, armorFlat: 10, defense: 4, spellDamage: { fire: 7, all: 3 }, resist: { fire: 10, frost: 1 }, block: 7, shield: 1, struck: [{ on: 'struck', chance: 1 }] });
  const s = B.itemBonuses.withSuffix({ spirit: 1, resist: { fire: 5 }, bonus: { crit: 1 } }, { spirit: 3, resist: { fire: 2 }, bonus: { crit: 1, dodge: 1 } });
  assert.deepEqual(plain(s), { spirit: 4, resist: { fire: 7 }, bonus: { crit: 2, dodge: 1 } });
  assert.deepEqual(plain(B.itemBonuses.sum([])), {});
});
ok('the numbers of the items: the effect texts agree with them, every working text has its number', () => {
  const items = run('gearItems').filter(i => i.slot);
  assert.ok(items.filter(i => i.spirit).length > 300);
  for (const i of items) for (const e of (i.effects || []).filter(e => e.kind === 'equip' && !e.idle)) {
    const n = (e.text.match(/\d+/g) || []).map(Number), all = JSON.stringify([i.bonus, i.procs]).match(/\d+(\.\d+)?/g).map(Number);
    assert.ok(n.some(x => all.includes(x)), i.id + ' ' + e.text + ' ' + JSON.stringify([i.bonus, i.procs]));
  }
  const idle = items.filter(i => (i.effects || []).some(e => e.idle)).map(i => i.id).sort((a, b) => a - b);
  assert.deepEqual(plain(idle), [647, 880, 934, 940, 942, 1315, 1447, 1713, 1727, 1933, 1979, 2802, 2820, 4248, 4262, 4264, 4328, 5079, 6331, 6366, 6660, 7052, 7189, 7284, 7344, 7348, 7349, 7375, 7391, 7717, 7734, 7936,
    7939, 7954, 8197, 8223, 8345, 8346, 8348, 9397, 9423, 9449, 9452, 9492, 9608, 10030, 10501, 10506, 10518, 10588, 10625, 10626, 10627, 10721, 10724, 10726, 11302, 16009, 18709], 'without a place in the battle: ' + idle);
  for (const s of Object.values(B.WORLD_LOOT.suffixes)) assert.ok(!s.effects || s.bonus && !s.effects.some(e => e.idle), JSON.stringify(s));
});
ok('spirit of the things: mana in the battle, health and mana between the battles', () => {
  const a = fighter('priest', 'holy', 20, {}), b = fighter('priest', 'holy', 20, { spirit: 10 });
  assert.equal(b.classic.stats.spi - a.classic.stats.spi, 10); near(b.spiritMana / a.spiritMana, C.spiritManaPerTurn('priest', b.classic.stats.spi) / C.spiritManaPerTurn('priest', a.classic.stats.spi), 'mana of a turn');
  assert.ok(C.spiritHealthPerTick('priest', b.classic.stats.spi) > C.spiritHealthPerTick('priest', a.classic.stats.spi));
  const ring = run('gearItems').find(i => i.spirit && i.slot === 'finger' && !i.bonus); hero('mage', 60, { finger1: ring.id }); assert.equal(run("equipmentStats('me')").spirit, ring.spirit);
});
ok('attack power, critical strike, dodge and defense', () => {
  const a = fighter('warrior', 'fury', 20, {}, SWORD), b = fighter('warrior', 'fury', 20, { attackPower: 28, crit: 1, dodge: 2, defense: 10 }, SWORD), half = { rnd: () => 0.5 };
  assert.equal(b.classic.ap - a.classic.ap, 28); near(b.crit - a.crit, 0.01, 'crit'); near(b.dodgeBase - a.dodgeBase, 0.02 + 0.004, 'dodge and 0.04% for a point of defense');
  near(b.parryBase - a.parryBase, 0.004, 'parry'); near((b.critCut || 0) - (a.critCut || 0), 0.004, 'crit of the enemies');
  near(B.classicHit(half, b, { real: true }) - B.classicHit(half, a, { real: true }), 28 / 14 * 2.5, 'a blow: attack power / 14 x speed');
  const h = fighter('hunter', 'mm', 20, { rangedAttackPower: 14 }), h0 = fighter('hunter', 'mm', 20, {}); assert.equal(h.classic.rap - h0.classic.rap, 14); assert.equal(h.classic.ap, h0.classic.ap);
  assert.equal(fighter('mage', 'fire', 20, { defense: 10 }).parryBase, undefined, 'a mage does not parry');
});
ok('hit and weapon skill: the server\'s miss', () => {
  near(C.meleeMissChance(20, 20, { hitBonus: 1 }), 4, 'hit'); near(C.meleeMissChance(20, 20, { weaponSkill: 7 }), 4.3, 'skill +7'); near(C.meleeMissChance(20, 23, { weaponSkill: 7 }), 5 + 0.8, 'skill +7 against +3 levels');
  near(C.meleeMissChance(20, 20, { victimIsPlayer: true, defense: 10 }), 5.4, 'defense +10'); near(C.meleeMissChance(20, 20), 5, 'without them');
  const w = { weaponSkill: { sword: 7, axe2h: 2 } }, two = { main: { dmg: [30, 40], speed: 3, weaponType: 'axe', twoHand: true } };
  assert.equal(fighter('warrior', 'arms', 20, w, SWORD).classic.main.skill, 7); assert.equal(fighter('warrior', 'arms', 20, w, two).classic.main.skill, 2, 'a two-handed axe has its own skill'); assert.equal(fighter('warrior', 'arms', 20, { weaponSkill: { axe: 7 } }, two).classic.main.skill, undefined);
});
ok('spell damage by school and healing, with the coefficients of the ranks', () => {
  const book = b => fighter('mage', 'fire', 20, b).spellBook, a = book({}), fire = book({ spellDamage: { fire: 20 } }), all = book({ spellDamage: { all: 20 } });
  assert.ok(fire.fireball.d.ref > a.fireball.d.ref); assert.equal(fire.frostbolt.d.ref, a.frostbolt.d.ref, 'fire does nothing to a frostbolt'); assert.equal(all.fireball.d.ref, fire.fireball.d.ref); assert.ok(all.frostbolt.d.ref > a.frostbolt.d.ref);
  const p = fighter('priest', 'holy', 20, { healing: 33 }), q = fighter('priest', 'holy', 20, {}); assert.ok(p.spellBook.lesserheal.h.ref > q.spellBook.lesserheal.h.ref); assert.equal(p.spellBook.smiteh.d.ref, q.spellBook.smiteh.d.ref, 'healing does nothing to damage');
  near(p.healPow / p.healBase, q.healPow / q.healBase, 'the strength and its base grow together: no bonus twice');
  const ret = fighter('paladin', 'ret', 20, { healing: 33 }), ret0 = fighter('paladin', 'ret', 20, {}); assert.ok(ret.healPow > ret0.healPow, 'the heal of a paladin who does not heal'); near(ret.healPow / ret.healBase, ret0.healPow / ret0.healBase, 'the same for him');
});
ok('mana and health every 5 seconds', () => {
  const m = fighter('mage', 'fire', 20, { manaPer5: 10 }); near(m.itemMana, 10 / 5 * C.TURN_SECONDS * m.manaUnit, 'mana of a turn');
  const dry = opt => { const st = B.createBattle({ main: 'warrior', encounter: ENC, level: 20, seed: 5, party: [{ cls: 'warrior', spec: 'arms', level: 20, main: true, statBonuses: opt }] }), h = st.heroes[0]; st.enemies.forEach(e => { e.atk = 0; e.hp = e.maxHp = 1e9; }); h.hp = 10; let g = 0; while ((st.sec || 0) < 20 && !st.over && g++ < 5000) B.step(st); return h; };
  const got = dry({ healthPer5: 5 }).hp - dry({}).hp; assert.ok(got >= 18 && got <= 21, 'about 20 health in 20 seconds of a battle: ' + got);
});
ok('resistances join those of the race', () => {
  const st = B.createBattle({ main: 'mage', encounter: 'test', level: 20, seed: 1, party: [{ cls: 'mage', spec: 'fire', level: 20, main: true, race: 'gnome', statBonuses: { resist: { fire: 10, arcane: 5 } } }] }), r = st.heroes[0].resist, bare = B.createBattle({ main: 'mage', encounter: 'test', level: 20, seed: 1, party: [{ cls: 'mage', spec: 'fire', level: 20, main: true, race: 'gnome', statBonuses: {} }] }).heroes[0].resist;
  assert.equal(r.fire - (bare.fire || 0), 10); assert.equal(r.arcane - bare.arcane, 5);
  assert.deepEqual(plain(B.creatureSchools.heroResist('gnome', { arcane: 5 }).arcane), { value: 15, sources: [{ name: 'Гном', value: 10 }, { name: 'Вещи', value: 5 }] });
});
ok('against a kind of creature only', () => {
  const beast = Object.keys(B.ENEMIES).find(k => B.ENEMIES[k].creature === 'beast'), human = Object.keys(B.ENEMIES).find(k => B.ENEMIES[k].creature === 'humanoid'), half = { rnd: () => 0.5 };
  const h = fighter('warrior', 'fury', 20, { attackPowerVs: { beast: 28 }, damageVs: { beast: 4 } }, SWORD), a = fighter('warrior', 'fury', 20, {}, SWORD), e = key => ({ side: 'enemy', key, effects: [] });
  near(B.classicHit(half, h, { real: true }, e(beast)) - B.classicHit(half, a, { real: true }, e(beast)), 28 / 14 * 2.5 + 4, 'a beast'); near(B.classicHit(half, h, { real: true }, e(human)), B.classicHit(half, a, { real: true }, e(human)), 'a man');
});
ok('chance on hit: once a minute for most weapons, more for the Flurry Axe; when struck — 1%', () => {
  const nightblade = item(1982), procs = nightblade.procs; assert.equal(procs[0].ppm, 1); assert.equal(item(871).procs[0].ppm, 1.8);
  const fight = w => { let n = 0, sec = 0, dmg = 0; for (let s = 0; s < 40; s++) { const st = B.createBattle({ main: 'warrior', encounter: ENC, level: 40, seed: s * 7919 + 13, party: [{ cls: 'warrior', spec: 'arms', level: 40, main: true, statBonuses: { stamina: 9000 }, weapons: { main: w } }] });
    st.enemies.forEach(e => { e.hp = e.maxHp = 1e8; }); let g = 0; while ((st.sec || 0) < 60 && g++ < 2000) { const at = st.events.length; const ev = B.step(st) || st.events.slice(at); (Array.isArray(ev) ? ev : st.events).forEach(e => { if (e.t === 'dmg' && e.fx === procs[0].name) { n++; dmg += e.amt; } }); } sec += st.sec; } return { perMinute: n / sec * 60, dmg: dmg / Math.max(1, n) }; };
  const w = B.itemBonuses.weapons({ mainhand: nightblade }).main, r = fight(w); assert.ok(r.perMinute > 0.6 && r.perMinute < 2, 'a minute: ' + r.perMinute); assert.ok(r.dmg > 60, 'its damage ' + r.dmg);
  const no = Object.assign({}, w); delete no.procs; assert.equal(fight(no).perMinute, 0);
  assert.deepEqual(plain(B.itemBonuses.sum([item(1131)]).struck.map(p => [p.chance, p.min, p.max, p.school])), [[1, 75, 125, 'shadow']]);
});
ok('the effects of the things have Russian names (owner 2027-01-02)', () => {
  const procs = run('gearItems').flatMap(i => (i.procs || []).map(p => [i.id, p.name])); assert.ok(procs.length > 60);
  assert.deepEqual(plain(procs.filter(p => !/[А-Яа-яё]/.test(p[1]) || /[A-Za-z]/.test(p[1]))), []); assert.equal(item(1982).procs[0].name, 'Стрела Тьмы');
});
ok('an effect of a weapon named as a skill of the hero does not stand for the skill: both bleed', () => {
  const rend = { on: 'hit', name: B.SKILLS.rend.name, chance: 100, school: 'phys', over: { total: 30, secs: 30 } }, w = { main: Object.assign({}, SWORD.main, { procs: [rend] }) };
  const st = B.createBattle({ main: 'warrior', encounter: ENC, level: 20, seed: 5, party: [{ cls: 'warrior', spec: 'arms', level: 20, main: true, weapons: w }] }); st.enemies.forEach(e => { e.hp = e.maxHp = 1e6; e.atk = 0; });
  let both = false; for (let i = 0; i < 40 && !both; i++) { B.step(st); const b = st.enemies[0].effects.filter(f => f.bleed && f.name === rend.name); both = b.some(f => f.gear) && b.some(f => !f.gear); }
  assert.ok(both, 'Rend of the warrior and of the weapon together');
});
ok('the tooltip says what does not work, the comparison names every number, the advice counts them', () => {
  const h = hero('warrior', 60, {}); const lines = id => { c.id = id; return plain(run('questLootLines(S.hero,gearItems.find(i=>i.id===id))')).map(x => x[0]); };
  assert.ok(!lines(868).some(x => /не действует/.test(x))); assert.ok(lines(1447).some(x => /не действует/.test(x))); assert.ok(lines(1982).some(x => /^При попадании: 125–275/.test(x)));
  const d = plain(B.itemBonuses.diff({ spirit: 3, bonus: { crit: 1, attackPower: 10, rangedAttackPower: 10 }, resist: { fire: 5 } }, {})); assert.deepEqual(d, [['Дух', 3, ''], ['Сила атаки', 10, ''], ['Крит', 1, '%'], ['Сопротивление огню', 5, '']]); assert.deepEqual(plain(B.itemBonuses.diff(item(13030), { resist: { fire: 1, nature: 1, frost: 1, shadow: 1, arcane: 1 } })).pop(), ['Все сопротивления', 5, '']);
  const force = (cls, spec, b, w) => { c.u = fighter(cls, spec, 20, b, w); return plain(run('heroForce(u)')); };
  assert.ok(force('priest', 'holy', { spirit: 10 }).mana > force('priest', 'holy', {}).mana); assert.ok(force('priest', 'holy', { healing: 20 }).power > force('priest', 'holy', {}).power);
  for (const [k, b] of [['damage', { attackPower: 10 }], ['damage', { crit: 1 }], ['damage', { hit: 1 }], ['damage', { weaponSkill: { sword: 7 } }], ['life', { defense: 9 }], ['life', { dodge: 2 }], ['ward', { resist: { fire: 10 } }], ['hp', { healthPer5: 3 }]])
    assert.ok(force('warrior', 'arms', b, SWORD)[k] > force('warrior', 'arms', {}, SWORD)[k], k + ' ' + JSON.stringify(b));
  const pro = { main: Object.assign({}, SWORD.main, { procs: item(1982).procs }) }; near(force('warrior', 'arms', {}, pro).damage - force('warrior', 'arms', {}, SWORD).damage, 200 / 60 * 0.95, '200 once a minute', 1e-6);
  void h;
});
ok('without such things the battle does not change: no new random numbers', () => {
  const play = (b, w) => { const st = B.createBattle({ main: 'warrior', encounter: ENC, level: 20, seed: 77, party: [{ cls: 'warrior', spec: 'arms', level: 20, main: true, statBonuses: b, weapons: w }, { cls: 'priest', spec: 'holy', level: 20, outfit: 1 }] }); let g = 0; while (!st.over && (st.sec || 0) < 60 && g++ < 3000) B.step(st); return JSON.stringify([st.heroes.map(h => h.stats), st.enemies.map(e => e.hp)]); };
  assert.equal(play({ strength: 5 }, SWORD), play({ strength: 5, spirit: 9 }, SWORD), 'spirit of a warrior is for the time between the battles');
});
console.log(done + ' passed');
