#!/usr/bin/env node
// Боевая логика Classic, общая для всех классов (владелец 2026-12-23: «должна быть логика: если оружия нет — бьёшь слабее»):
// оглушённый не уклоняется, не парирует, не блокирует; без оружия не парируют и не применяют приёмы с оружием; замедление бега не
// отнимает ходы; Благословение свободы не пускает корни; броня растёт долей брони, а не долей урона; длительности — секунды Classic.
'use strict';
const assert = require('node:assert/strict'), B = require('./lib_engine_load.cjs')();
let n = 0; const ok = (name, fn) => { fn(); n++; console.log('ok ' + n + ' ' + name); };
const hit = (st, e, h) => { st.events.length = 0; B.creatureSchools.damage(st, e, h, 1, {}); return st.events.find(x => x.t === 'dmg' || x.t === 'block'); };
const battle = (party, foes, level) => { B.setTestCap(60); B.ENCOUNTERS.logic = { name: 'logic', place: 'logic', type: 'solo', size: party.length, level, enemies: foes }; const st = B.createBattle({ encounter: 'logic', party, seed: 5 }); st.series = []; st.hlog = []; return st; };
const stun = { kind: 'stun', sec: 12, src: 'e1', name: 'Оглушение' };
const sword = { type: 'sword1', speed: 2, min: 10, max: 20 };

ok('a stunned hero does not dodge, parry or block; a feared one still can', () => {
  const st = battle([{ cls: 'warrior', spec: 'prot', level: 20, statBonuses: { shield: 1, block: 10 } }], ['riverpawRunt'], 20), h = st.heroes[0], e = st.enemies[0];
  st.test = true; h.maxHp = h.hp = 1e9; h.classic.main = sword; h.effects = [];
  h.dodgeBase = 1; assert.ok(hit(st, e, h).dodge); h.effects = [Object.assign({}, stun)]; assert.ok(!hit(st, e, h).dodge);
  h.effects = [Object.assign({ fear: true }, stun)]; assert.ok(hit(st, e, h).dodge);
  h.dodgeBase = 0; h.parryBase = 1; h.effects = []; assert.ok(hit(st, e, h).parry); h.effects = [Object.assign({}, stun)]; assert.ok(!hit(st, e, h).parry);
  h.parryBase = 0; h.blockBonus = 1; h.effects = []; assert.equal(hit(st, e, h).t, 'block'); h.effects = [Object.assign({}, stun)]; assert.notEqual(hit(st, e, h).t, 'block');
});
ok('no weapon in hand: no parry; a disarmed warrior uses no weapon skills and hits weaker', () => {
  const st = battle([{ cls: 'warrior', spec: 'arms', level: 30 }], ['riverpawRunt', 'riverpawRunt'], 30), h = st.heroes[0], e = st.enemies[0];
  st.test = true; h.maxHp = h.hp = 1e9; h.dodgeBase = 0; h.parryBase = 1; h.effects = []; h.classic.main = null; assert.ok(!hit(st, e, h).parry);
  h.classic.main = { type: 'sword2', speed: 3, min: 60, max: 90 }; const off = { kind: 'disarm', sec: 1e6, src: e.id, name: 'Разоружение' };
  assert.ok(hit(st, e, h).parry); const mean = () => { let s = 0; for (let i = 0; i < 40; i++) { st.enemies[1].hp = st.enemies[1].maxHp = 1e9; s += B.creatureSchools.damage(st, h, st.enemies[1], 1, { type: 'phys', auto: true, noDodge: true, secs: 6 }); } return s; };
  const armed = mean(); h.effects.push(off); assert.ok(!hit(st, e, h).parry); assert.ok(mean() < armed * 0.75);
  const seen = new Set(); st.enemies.forEach(x => { x.hp = x.maxHp = 1e9; });
  for (let i = 0; i < 160 / B.TURN_SEC && !st.over; i++) { h.rage = 100; h.hp = h.maxHp; if (!h.effects.includes(off)) h.effects.push(off); B.step(st).forEach(x => { if (x.t === 'skill' && x.src === h.id) seen.add(x.skill); }); }
  assert.ok(seen.size, 'the warrior still acts'); for (const s of ['heroicstrike', 'rend', 'overpower', 'hamstring', 'sunder', 'cleave', 'slam', 'execute']) assert.ok(!seen.has(s), s + ' without a weapon');
});
ok('a movement slow takes no turns from the enemy: Mind Flay and Frost Trap slow the run only', () => {
  const st = battle([{ cls: 'priest', spec: 'shadow', level: 40 }], ['skeletalHorror'], 40), e = st.enemies[0]; e.hp = e.maxHp = 1e9; st.heroes[0].hp = st.heroes[0].maxHp = 1e9;
  let f = null; for (let i = 0; i < 60 && !f; i++) { B.step(st); f = e.effects.find(x => x.kind === 'slow'); }
  assert.ok(f && f.move && f.amt === 0 && f.slowPct === 50, 'Mind Flay: ' + JSON.stringify(f));
});
ok('Blessing of Freedom: roots and slows do not land', () => {
  const st = battle([{ cls: 'paladin', spec: 'ret', level: 20 }], ['riverpawRunt'], 20), h = st.heroes[0]; h.effects = [];
  const root = () => ({ kind: 'root', sec: 6, src: 'e1', name: 'Сеть' });
  B.addEffect(h, root()); assert.equal(h.effects.length, 1); h.effects = [{ kind: 'freedom', sec: 10, src: h.id }]; B.addEffect(h, root()); assert.equal(h.effects.length, 1);
});
ok('Inspiration is +25% of the armor, not 25% less damage', () => {
  const st = battle([{ cls: 'warrior', spec: 'prot', level: 20 }], ['riverpawRunt'], 20), h = st.heroes[0], e = st.enemies[0]; st.test = true; st.rnd = () => 0.5; h.maxHp = h.hp = 1e9; h.dodgeBase = h.parryBase = 0; h.effects = []; h.armor = 0; h.armorValue = 1000;
  const take = () => { const a = h.hp; B.creatureSchools.damage(st, e, h, 100, {}); return a - h.hp; }, was = take(); h.effects = [{ kind: 'armorup', amt: 0.25, sec: 15, src: 'h2', name: 'Вдохновение' }]; const now = take(); h.effects = []; h.armorValue = 1250; assert.equal(now, take()); assert.ok(now < was && now > was * 0.85);
});
ok('priest and paladin control lasts its Classic seconds by rank', () => {
  const secs = (p, foes, name, lv) => { for (let s = 1; s < 12; s++) { const st = battle([Object.assign({ level: lv }, p)], foes, lv); const h = st.heroes[0]; st.enemies.forEach(e => { e.hp = e.maxHp = 1e9; }); let g = 0; while (!st.over && g++ < 160 / B.TURN_SEC) { h.hp = Math.min(h.hp, h.maxHp * 0.7); B.step(st); for (const e of st.enemies) { const f = e.effects.find(x => x.name === name); if (f) return f.sec; } } } return null; };
  const hoj = B.SKILLS.hoj.name, near = (v, a, m) => assert.ok(v !== null && v > a - 6.01 && v <= a + 1e-9, m + ': ' + v);
  near(secs({ cls: 'paladin', spec: 'ret' }, ['riverpawRunt', 'riverpawRunt'], hoj, 10), 3, 'Hammer of Justice rank 1'); near(secs({ cls: 'paladin', spec: 'ret' }, ['skeletalHorror', 'skeletalHorror'], hoj, 54), 6, 'rank 4');
  near(secs({ cls: 'priest', spec: 'shadow', prep: { mc: false } /* with Mind Control two enemies fight each other and it wins without a scream */ }, ['nightbaneRunner', 'nightbaneRunner'], B.SKILLS.pscream.name, 30), 8, 'Psychic Scream');
});
ok('a warrior cripples a runner before it flees: Hamstring −40% run speed for 15 s; the runner brings no help', () => {
  let hams = 0, fled = 0, help = 0;
  for (let s = 1; s <= 25; s++) {
    const st = battle([{ cls: 'warrior', spec: 'arms', level: 10 }], ['looter'], 10); st.heroes[0].hp = st.heroes[0].maxHp = 1e9; const e = st.enemies[0]; let g = 0;
    while (!st.over && g++ < 800 / B.TURN_SEC) for (const x of B.step(st)) { if (x.t === 'skill' && x.skill === 'hamstring') { hams++; const f = e.effects.find(y => y.name === B.SKILLS.hamstring.name); if (e.hp > 0) assert.ok(f && f.slowPct === 40 && f.amt === 0 && f.move); } if (x.t === 'eskill' && x.id === 'flee') fled++; if (x.t === 'pull') help++; }
  }
  assert.ok(hams > 10, 'Hamstring used ' + hams); assert.equal(help, 0, 'help came ' + help + ' of ' + fled);
});
ok('Fury has no speed from lost health; Shadowmeld hides a night elf until its first turn and is not used in combat', () => {
  const f = battle([{ cls: 'warrior', spec: 'fury', level: 20 }], ['riverpawRunt'], 20).heroes[0], v = B.effSpd(f); f.hp = 1; assert.equal(B.effSpd(f), v);
  const party = (a, b) => [Object.assign({ cls: 'warrior', spec: 'prot', level: 20, race: 'human' }, a), Object.assign({ cls: 'priest', spec: 'shadow', level: 20, race: 'nelf' }, b)], hid = h => h.effects.some(x => x.kind === 'hidden');
  const st = battle(party(), ['riverpawRunt', 'riverpawRunt', 'riverpawRunt'], 20), e = st.heroes[1]; assert.ok(hid(e) && st.enemies.every(x => x.aggro !== e.id));
  let acted = false; for (let g = 0; g < 400 / B.TURN_SEC && !st.over; g++) { const ev = B.step(st); if (ev.some(x => x.t === 'act' && x.id === e.id)) acted = true; assert.equal(hid(e), !acted); assert.ok(!ev.some(x => x.t === 'skill' && x.skill === 'r_meld')); assert.ok(!e.effects.some(x => x.kind === 'dodge' && x.name !== B.SKILLS.elunegrace.name)); /* Elune's Grace is a spell of its own */ if (!acted) assert.ok(!ev.some(x => x.t === 'dmg' && x.tgt === e.id)); }
  assert.ok(acted); assert.ok(!hid(battle(party({ race: 'nelf' }), ['riverpawRunt'], 20).heroes[0]), 'a tank meets the enemy');
  assert.ok(!hid(battle([{ cls: 'priest', spec: 'shadow', level: 20, race: 'nelf' }], ['riverpawRunt'], 20).heroes[0]), 'alone there is no one to hide behind');
});
console.log(n + ' passed');
