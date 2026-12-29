'use strict';
// Warrior trainer 31–60 (owner 2026-12-10, Classic 1.12 trainer): Berserker Rage 32 (partial: rage from damage taken ×2 for 3 turns),
// Whirlwind 36, Pummel 38, Recklessness 50 — for all three specs; Improved Berserker Rage opened.
const assert = require('node:assert/strict');
const B = require('./lib_engine_load.cjs')();
const { green } = require('./lib_green_outfit.cjs');
let n = 0; const ok = (name, f) => { B.setTestCap(60); try { f(); } finally { B.setTestCap(0); } n++; console.log('ok', name); };
const enc = (level, enemies) => { B.ENCOUNTERS.__w60 = { name: 'w60', place: 'w60', type: 'solo', size: 1, level, enemies }; return '__w60'; };
const solo = (spec, level, enemies, seed, talents) => B.createBattle({ encounter: enc(level, enemies), level, main: 'warrior', seed: seed || 17, party: green([{ cls: 'warrior', spec, level, race: 'human', main: !!talents, talents }]) });
const run = (st, f) => { let g = 0; while (!st.over && g++ < 4000) { const ev = B.step(st); if (f) f(ev); } };
const NEW = { berserkerrage: 32, whirlwind: 36, pummel: 38, recklessness: 50 };

ok('trainer levels as Classic: Berserker Rage 32, Whirlwind 36, Pummel 38, Recklessness 50, all three specs', () => {
  for (const spec of ['arms', 'fury', 'prot']) for (const [id, lv] of Object.entries(NEW)) {
    assert.equal(B.ABILITY_UNLOCKS['warrior:' + spec][id], lv, spec + ' ' + id);
    assert.ok(!solo(spec, lv - 1, ['looter']).heroes[0].skills.includes(id), spec + ' ' + id + ' before ' + lv);
    assert.ok(solo(spec, lv, ['looter']).heroes[0].skills.includes(id), spec + ' ' + id + ' at ' + lv);
  }
});
ok('Berserker Rage: rage from damage taken ×1.3 while the effect lasts (Player::RewardRage, MaNGOS Zero); no per-turn cap (Classic)', () => {
  const h = solo('fury', 40, ['looter']).heroes[0];
  h.rage = 0; assert.equal(B.gainRage(h, 10, 'taken'), 10);
  h.rage = 0; h.effects.push({ kind: 'berserkrage', turns: 3 }); assert.equal(B.gainRage(h, 10, 'taken'), 13);
  h.rage = 0; assert.ok(Math.abs(B.gainRage(h, 40, 'taken') - 52) < 1e-9, 'no cap');
  h.rage = 0; assert.equal(B.gainRage(h, 10, 'auto'), 10, 'own hits unchanged');
});
ok('Berserker Rage in a fight: used when the warrior is hit, does not take the turn; Improved Berserker Rage +10 rage', () => {
  // Berserker Rage comes only below 60 rage; with the old rage formula a fury warrior at 40 sits at 70-100 (Classic rage: 6 s turn budget PR), and Battle Shout in combat (owner 2026-12-13) takes one early chance.
  let used = 0, sameTurn = 0;
  for (let s = 1; s <= 10; s++) { const st = solo('fury', 40, ['looter', 'looter'], s), id = st.heroes[0].id; st.enemies.forEach(e => { e.maxHp = e.hp = e.hp * 5; }); run(st, ev => { const mine = ev.filter(e => e.t === 'skill' && e.src === id).map(e => e.skill); if (mine.includes('berserkerrage')) { used++; if (mine.length > 1) sameTurn++; } }); }
  assert.ok(used >= 2, 'used ' + used); /* only below 60 rage: a fury warrior at 40 is usually above */ assert.ok(sameTurn >= used * 0.5, 'acts in the same turn ' + sameTurn + '/' + used);
  const after = (rank) => { const st = solo('fury', 60, ['looter'], 3), h = st.heroes[0]; assert.equal(h.wt.impberserker, 2, 'companion line takes 2/2 by 60');
    h.wt.impberserker = rank; h.skills = ['berserkerrage']; st.enemies.forEach(e => { e.maxHp = e.hp = e.hp * 5; });
    let g = 0; while (!st.over && g++ < 400 / B.TURN_SEC) { h.rage = 0; const ev = B.step(st); if (ev.some(e => e.t === 'skill' && e.skill === 'berserkerrage')) return h.rage; } return -1; };
  const r0 = after(0), r2 = after(2); assert.ok(r0 >= 0 && Math.abs(r2 - r0 - 10) < 1e-6, r0 + ' → ' + r2);
});
ok('Whirlwind: weapon damage to at most 4 enemies, the target first; tank only against 3+', () => {
  let casts = 0, maxHit = 0;
  for (let s = 1; s <= 12; s++) {
    const st = solo('fury', 40, ['looter', 'looter', 'looter', 'looter', 'looter'], s), id = st.heroes[0].id; st.heroes[0].maxHp = st.heroes[0].hp = 1e6;
    run(st, ev => { const i = ev.findIndex(e => e.t === 'skill' && e.skill === 'whirlwind' && e.src === id); if (i < 0) return; casts++; const rest = ev.slice(i + 1), j = rest.findIndex(e => e.t === 'skill'), hit = new Set((j < 0 ? rest : rest.slice(0, j)).filter(e => e.t === 'dmg' && e.src === id && !e.dot && !e.auto).map(e => e.tgt)); /* 6 s budget: other abilities follow in the same turn */ maxHit = Math.max(maxHit, hit.size); });
  }
  assert.ok(casts >= 8, 'casts ' + casts); assert.ok(maxHit <= 4 && maxHit >= 3, 'targets ' + maxHit);
  let tank2 = 0; for (let s = 1; s <= 8; s++) { const st = solo('prot', 40, ['looter', 'looter'], s), id = st.heroes[0].id; run(st, ev => { tank2 += ev.filter(e => e.t === 'skill' && e.skill === 'whirlwind' && e.src === id).length; }); }
  assert.equal(tank2, 0, 'tank does not Whirlwind two enemies');
});
/* A geared warrior kills a plain caster before it has the rage for Pummel: the caster gets 5x health, the check is the AI rule. */
const tough = st => { const e = st.enemies[0]; e.maxHp = e.hp = e.maxHp * 5; return st; };
ok('Pummel: silences a caster for 2 turns when there is no Shield Bash (fury, arms), not before 38, never a boss', () => {
  for (const spec of ['fury', 'arms']) {
    let sil = 0, early = 0;
    for (let s = 1; s <= 10; s++) {
      const st = tough(solo(spec, 38, ['murlocOracle', 'looter'], s)), id = st.heroes[0].id;
      run(st, ev => { if (ev.some(e => e.t === 'skill' && e.skill === 'pummel' && e.src === id)) sil += st.enemies.filter(e => e.effects.some(f => f.kind === 'silence' && f.name === B.SKILLS.pummel.name)).length; });
      const st2 = tough(solo(spec, 37, ['murlocOracle', 'looter'], s)), id2 = st2.heroes[0].id;
      run(st2, ev => { early += ev.filter(e => e.t === 'skill' && e.skill === 'pummel' && e.src === id2).length; });
    }
    assert.ok(sil >= 5, spec + ' silenced ' + sil); assert.equal(early, 0, spec + ' before 38');
  }
});
ok('Recklessness: every hit crits for its time, damage taken +20%; once per fight', () => {
  const st = solo('fury', 50, ['looter'], 5), h = st.heroes[0], e = st.enemies[0];
  h.crit = 0; e.maxHp = e.hp = 1e7; h.effects.push({ kind: 'reckless', turns: 3 });
  const before = e.hp;
  let crits = 0, hits = 0; let g = 0;
  const on = () => h.effects.some(f => f.kind === 'reckless');
  while (g++ < 180 / B.TURN_SEC && !st.over && on()) { const ev = B.step(st); if (!on()) break; for (const x of ev) if (x.t === 'dmg' && x.src === h.id && !x.dot && x.amt > 0) { hits++; if (x.crit) crits++; } }
  assert.ok(hits >= 2 && crits === hits, crits + '/' + hits); assert.ok(e.hp < before);
  const take = (rk) => { let sum = 0, hits = 0; for (let seed = 9; seed <= 14; seed++) { const s2 = solo('fury', 50, ['looter'], seed), x = s2.heroes[0]; x.maxHp = x.hp = 1e7; s2.enemies[0].maxHp = s2.enemies[0].hp = 1e7; if (rk) x.effects.push({ kind: 'reckless', turns: 999 }); x.skills = x.skills.filter(k => k !== 'recklessness'); let k = 0; while (!s2.over && k++ < 240) for (const v of B.step(s2)) if (v.t === 'dmg' && v.tgt === x.id && v.amt > 0) { sum += v.amt; hits++; } } return sum / hits; }; /* per landed hit over 6 fights: how often the enemy lands depends on the warrior's rage and choices */
  const a = take(false), b = take(true); assert.ok(b > a * 1.1 && b < a * 1.35, a + ' ' + b);
  let per = 0; for (let s = 1; s <= 6; s++) { const s3 = solo('fury', 50, ['looter', 'looter', 'looter'], s), id = s3.heroes[0].id; let c = 0; run(s3, ev => { c += ev.filter(v => v.t === 'skill' && v.skill === 'recklessness' && v.src === id).length; }); assert.ok(c <= 1, 'once ' + c); per += c; }
  assert.ok(per >= 3, 'used vs 3 enemies ' + per);
});
console.log('warrior 31-60 passed:', n);
