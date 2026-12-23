'use strict';
/* Class features, PR 2 «Battle» (owner 2026-12-08, 2026-12-23): the choices before the fight. Priest — the Mind Control switch; warrior — the weapon
   style; druid — the backup role. Without a choice every fight is the same as before. */
const assert = require('node:assert/strict');
const B = require('./lib_engine_load.cjs')();
const mk = (s, level, prep, i) => { const [cls, spec] = s.split(':'); return { cls, spec, level, main: i === 0, race: 'human', outfit: 1, stars: 1, prep }; };
const fight = (list, level, prep, seed, encounter = 'gnolls') => B.createBattle({ encounter, seed, party: list.map((s, i) => mk(s, level, prep && prep[i], i)) });
const play = st => { const ev = []; while (!st.over) ev.push(...B.step(st)); return ev; };
const enc = Object.keys(B.ENCOUNTERS).filter(e => e !== 'test'), sum = st => [st.result, st.actions, st.heroes.map(h => Math.round(h.hp))].join();

// No choice, an empty choice and the default choice give the same fight.
for (const s of ['priest:shadow', 'warrior:arms', 'warrior:prot', 'druid:cat', 'druid:resto', 'paladin:ret', 'paladin:holy']) {
  const run = prep => { const st = fight([s, 'warrior:prot', 'priest:holy'], 40, prep, 7, enc[0]); play(st); return sum(st); };
  assert.equal(run([{}]), run(undefined), s); assert.equal(run([{ mc: true, backup: 'none' }]), run(undefined), s);
}
// Warrior: styles by the level of dual wielding; the set of a companion follows the style and nothing else is added.
assert.deepEqual([['arms', 40], ['prot', 40], ['fury', 40], ['fury', 19]].map(x => B.warriorStyle(x[0], x[1])), ['two', 'shield', 'dual', 'two']);
assert.equal(B.warriorStyle('arms', 19, 'dual'), 'two', 'dual wielding from 20'); assert.equal(B.warriorStyle('arms', 20, 'dual'), 'dual'); assert.equal(B.warriorStyle('arms', 40, 'junk'), 'two');
{ const kit = style => B.companionOutfit('warrior', 'arms', 40, 1, 1, null, style), two = kit('two'), sh = kit('shield'), dual = kit('dual');
  assert.deepEqual(kit(undefined), two); assert.ok(two.weapons.main.twoHand && !two.weapons.off && !two.bonuses.shield);
  assert.ok(!sh.weapons.main.twoHand && sh.bonuses.shield && sh.bonuses.block > 0 && sh.bonuses.armorFlat > two.bonuses.armorFlat);
  assert.ok(dual.weapons.main && dual.weapons.off && !dual.weapons.off.twoHand && !dual.bonuses.shield); assert.equal(dual.bonuses.armorFlat, two.bonuses.armorFlat, 'no invented bonus');
  assert.equal(B.companionOutfit('paladin', 'ret', 40, 1, 1, null, 'shield').bonuses.shield, undefined, 'warriors only');
  const knows = (level, style) => fight(['warrior:arms'], level, [{ style }], 1, enc[0]).heroes[0].skills.includes('shieldbash');
  assert.deepEqual([knows(11, 'shield'), knows(12, 'shield'), knows(12, 'two')], [false, true, false], 'Shield Bash: trainer level 12 and a shield'); }
// Priest: the switch forbids Mind Control and only it.
{ let on = 0, off = 0;
  for (const e of enc) { const E = B.ENCOUNTERS[e]; if (!E.enemies || E.enemies.length < 2 || E.enemies.length > 3) continue;
    for (const mc of [true, false]) { const n = play(fight(['priest:shadow', 'warrior:prot'], 45, [{ mc }], 3, e)).filter(x => x.t === 'eskill' && x.id === 'mc').length; if (mc) on += n; else off += n; } }
  assert.ok(on > 0, 'used when allowed'); assert.equal(off, 0); }
// Druid: takes the role only when the last one who had it is dead, and only the chosen role.
{ const st0 = (spec, backup, level = 40) => fight(['druid:' + spec, 'warrior:prot', 'priest:holy'], level, [{ backup }], 5, enc[0]);
  const die = (st, i) => { st.heroes[i].hp = 0; st.heroes[i].effects = []; };
  for (const spec of ['cat', 'balance', 'resto']) {
    let st = st0(spec, 'tank'), h = st.heroes[0]; assert.equal(B.druidBackup(st, h), false, 'the tank lives'); st.heroes[1].hp = 1; assert.equal(B.druidBackup(st, h), false, 'no health threshold');
    die(st, 2); assert.equal(B.druidBackup(st, h), false, 'the healer is not the chosen role'); die(st, 1);
    const share = h.hp / h.maxHp, mana = h.mana; assert.equal(B.druidBackup(st, h), true); assert.equal(h.role, 'tank'); assert.equal(h.beast, 'bear'); assert.equal(h.form, 'direbear'); assert.equal(h.resource, 'rage');
    assert.ok(h.mana < mana, 'the form costs mana'); assert.ok(h.skills.includes('roar') && Math.abs(h.hp / h.maxHp - share) < 0.01); assert.equal(B.druidBackup(st, h), false, 'once');
    play(st); }
  let st = st0('cat', 'heal'), h = st.heroes[0]; die(st, 2); assert.equal(B.druidBackup(st, h), false, 'leaving the form is free'); assert.equal(h.role, 'heal'); assert.equal(h.beast, null); assert.equal(h.form, null); assert.equal(h.resource, 'mana'); assert.ok(h.skills.includes('rejuv'));
  st.heroes[1].hp = Math.round(st.heroes[1].maxHp * 0.3); assert.ok(play(st).some(x => x.t === 'heal' && x.src === h.id && x.tgt === st.heroes[1].id), 'heals the tank');
  st = st0('cat', 'none'); die(st, 1); assert.equal(B.druidBackup(st, st.heroes[0]), false); assert.equal(st.heroes[0].role, 'dd');
  st = st0('resto', 'tank', 9); die(st, 1); assert.equal(B.druidBackup(st, st.heroes[0]), false, 'Bear Form from 10');
  st = st0('balance', 'tank'); die(st, 1); st.heroes[0].mana = 0; assert.equal(B.druidBackup(st, st.heroes[0]), false, 'no mana for the form'); assert.equal(st.heroes[0].role, 'dd'); assert.ok(!st.heroes[0].skills.includes('roar') || st0('balance', 'none').heroes[0].skills.includes('roar')); }
// Paladin (owner 2026-12-23): the aura of the player's choice, one for the party; without a choice — the aura of the spec; two paladins never the same.
{ const auras = (picks, level = 30, specs = ['holy', 'ret']) => fight(specs.map(s => 'paladin:' + s), level, picks.map(a => a && { aura: a }), 1).heroes.map(h => h.auraNow);
  const free = auras([]); assert.equal(auras(['junk'])[0], free[0]); assert.equal(auras(['devotion'])[0], 'devotion'); assert.deepEqual(auras([null, 'concaura'])[1], 'concaura', 'the chosen aura is not taken by the other paladin');
  for (const p of [[], ['devotion', 'devotion'], [null, 'concaura'], ['retaura', 'retaura']]) { const a = auras(p); assert.notEqual(a[0], a[1], p.join()); }
  assert.equal(auras(['concaura'], 21, ['ret'])[0], auras([], 21, ['ret'])[0], 'Concentration Aura from 22'); assert.equal(auras(['concaura'], 22, ['ret'])[0], 'concaura');
  const st = fight(['paladin:holy', 'warrior:prot'], 40, [{ aura: 'devotion' }], 1), on = st.heroes.map(h => h.effects.filter(f => f.kind === 'aura').map(f => f.aura).join()); assert.equal(on.join('|'), 'devotion|devotion', 'one aura on the whole party');
  const list = pick => B.permanentEffects('paladin', 'holy', false, 30, pick).filter(e => e.kind === 'aura').map(e => e.id); assert.equal(list({ aura: 'retaura' }).join(), 'retaura', 'the hero view shows the chosen aura'); assert.equal(list({}).join(), list(undefined).join()); }
console.log('Battle choices passed: the Mind Control switch, warrior styles, the druid backup, the paladin aura; no choice changes nothing.');
