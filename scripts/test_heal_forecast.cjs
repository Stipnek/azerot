'use strict';
// Healer AI (owner 2026-12-09/10): the healer forecasts the damage until its own next turn; it heals when an ally would drop below
// HEAL_AI.pct (50%) by then, otherwise it attacks or controls (priest, paladin, druid). Forecast: healForecast/healNeedy in 150-hero-ai.js.
const assert = require('node:assert/strict');
const B = require('./lib_engine_load.cjs')();
const { green } = require('./lib_green_outfit.cjs');
let n = 0; const ok = (name, f) => { f(); n++; console.log('ok', name); };
B.ENCOUNTERS.__hf = { name: 'hf', place: 'hf', type: 'solo', size: 1, level: 20, enemies: ['riverpawRunt', 'riverpawRunt'] };
const party = (healer) => B.createBattle({ encounter: '__hf', level: 20, main: 'warrior', seed: 11, party: green([{ cls: 'warrior', spec: 'prot', level: 20, race: 'human' }, healer]) });
/* Advance until it is the healer's decision point: the step before its turn, then look at the forecast the AI will use. */
const toTurnOf = (st, h) => { let g = 0; while (!st.over && g++ < 400 / B.TURN_SEC) { const next = B.turnOrder(st, 1)[0]; if (next === h.id) return true; B.step(st); } return false; };

ok('forecast: enemies that act before the healer hit their target; a stunned enemy does not count', () => {
  const st = party({ cls: 'priest', spec: 'holy', level: 20 }), [w, p] = st.heroes;
  st.enemies.forEach(e => { e.aggro = w.id; e.approach = 0; });
  const inc = B.healForecast(st, p);
  const order = B.turnOrder(st, 24), until = order.indexOf(p.id), acting = st.enemies.filter(e => order.slice(0, until).includes(e.id));
  assert.equal(inc[w.id] > 0, acting.length > 0);
  st.enemies.forEach(e => e.effects.push({ kind: 'stun', turns: 3, src: w.id, name: 'x' }));
  assert.equal(B.healForecast(st, p)[w.id] || 0, 0);
});
ok('healNeedy: an ally is in need only if the forecast puts it below 50% (a shield counts)', () => {
  const st = party({ cls: 'priest', spec: 'holy', level: 20 }), [w, p] = st.heroes;
  st.enemies.forEach(e => { e.aggro = w.id; e.approach = 0; e.effects.push({ kind: 'stun', turns: 3, src: w.id, name: 'x' }); });
  w.hp = Math.round(w.maxHp * 0.55); assert.equal(B.healNeedy(st, p, [w, p]).length, 0, 'no incoming: 55% is fine');
  w.hp = Math.round(w.maxHp * 0.45); assert.equal(B.healNeedy(st, p, [w, p])[0].x, w);
  w.effects.push({ kind: 'shield', amt: w.maxHp, turns: 3, src: p.id }); assert.equal(B.healNeedy(st, p, [w, p]).length, 0, 'shielded');
});
for (const [cls, spec, dmgSkills] of [['priest', 'holy', ['swp', 'holyfire', 'smiteh', 'psilence', 'pscream']], ['paladin', 'holy', ['judgement', 'hoj', 'exorcism', 'crusader', 'sealcrusader', 'seallight', 'sealwisdom']]]) {
  ok(cls + ' healer: tank healthy and no danger forecast -> attacks or controls instead of healing', () => {
    let attack = 0, heals = 0;
    for (let seed = 1; seed <= 10; seed++) {
      const st = B.createBattle({ encounter: '__hf', level: 20, main: 'warrior', seed, party: green([{ cls: 'warrior', spec: 'prot', level: 20, race: 'human' }, { cls, spec, level: 20 }]) }), [w, h] = st.heroes;
      w.maxHp = w.hp = 1e6; /* the tank can never fall below half: nothing to heal */
      /* 6 s budget: the healer casts 3-4 attack spells a turn and may pull an enemy onto itself; healing itself then is right.
         What must not happen is healing the tank that is never in danger (heal events on the tank; a shield is a skill without a heal event). */
      let g = 0; while (!st.over && g++ < 600 / B.TURN_SEC) for (const x of B.step(st)) { if (x.t === 'skill' && x.src === h.id) { if (dmgSkills.includes(x.skill)) attack++; if (x.skill === 'pws' && st.events.some(e => e.t === 'buff' && e.tgt === w.id)) heals++; } if (x.t === 'heal' && x.src === h.id && x.tgt === w.id && !x.hot) heals++; }
    }
    assert.ok(attack >= 10, 'attacks ' + attack); assert.equal(heals, 0, 'heals ' + heals);
  });
  ok(cls + ' healer: an ally forecast below half gets healed', () => {
    const st = B.createBattle({ encounter: '__hf', level: 20, main: 'warrior', seed: 3, party: green([{ cls: 'warrior', spec: 'prot', level: 20, race: 'human' }, { cls, spec, level: 20 }]) }), [w, h] = st.heroes;
    assert.ok(toTurnOf(st, h)); w.hp = Math.round(w.maxHp * 0.3); const before = w.hp;
    const ev = []; for (let g = 0, own = 0; g < 120 / B.TURN_SEC && own < 6 / B.TURN_SEC && !st.over && !ev.some(x => x.t === 'heal' && x.src === h.id && x.tgt === w.id) && !w.effects.some(f => f.kind === 'shield' && f.src === h.id); g++) { w.hp = before; const e = B.step(st); if (st.current === h.id) own++; ev.push(...e); } /* a heal may take a cast of several turns */
    assert.ok(ev.some(x => x.t === 'heal' && x.src === h.id && x.tgt === w.id) || w.effects.some(f => f.kind === 'shield' && f.src === h.id), JSON.stringify(ev.filter(x => x.src === h.id)));
    assert.ok(w.hp >= before || w.effects.some(f => f.kind === 'shield'));
  });
}
for (const [cls, spec] of [['priest', 'holy'], ['paladin', 'holy']]) ok(cls + ' healer: tank at 60% but every enemy stunned (no damage forecast) -> no heal spell this turn (old rule healed below 65-80%; the healer auto-heal is not a spell)', () => {
  let checked = 0;
  for (let seed = 1; seed <= 8; seed++) {
    const st = B.createBattle({ encounter: '__hf', level: 20, main: 'warrior', seed, party: green([{ cls: 'warrior', spec: 'prot', level: 20, race: 'human' }, { cls, spec, level: 20 }]) }), [w, h] = st.heroes;
    if (!toTurnOf(st, h)) continue;
    st.enemies.forEach(e => e.effects.push({ kind: 'stun', turns: 5, src: w.id, name: 'x' }));
    w.hp = Math.round(w.maxHp * 0.6); h.hp = h.maxHp;
    const ev = B.step(st); checked++;
    assert.ok(!ev.some(x => x.t === 'skill' && x.src === h.id && ['renew', 'pws', 'regrowth', 'flashheal', 'pheal', 'lesserheal', 'holylight', 'flash'].includes(x.skill)), cls + ' seed ' + seed + ': ' + JSON.stringify(ev.filter(x => x.src === h.id && x.t === 'skill')));
  }
  assert.ok(checked >= 5);
});
ok('druid healer (Э7): nothing to heal -> Entangling Roots on an enemy that beats the druid, and it steps back', () => {
  let roots = 0;
  for (let seed = 1; seed <= 10; seed++) {
    const st = B.createBattle({ encounter: '__hf', level: 20, main: 'warrior', seed, party: green([{ cls: 'warrior', spec: 'prot', level: 20, race: 'human' }, { cls: 'druid', spec: 'resto', level: 20 }]) }), [w, h] = st.heroes;
    w.maxHp = w.hp = 1e6; h.maxHp = h.hp = 1e6; const e = st.enemies[0]; e.approach = 0; e.near = h.id; e.aggro = h.id; e.threat[h.id] = 1e9; w.cd.taunt = w.cd.mockingblow = 999; /* the tank acts first and would take it back */ let g = 0; while (!st.over && g++ < 600 / B.TURN_SEC) for (const x of B.step(st)) if (x.t === 'skill' && x.src === h.id && x.skill === 'entangle') roots++;
  }
  assert.ok(roots >= 5, 'roots ' + roots);
});
console.log(n + ' tests passed');
