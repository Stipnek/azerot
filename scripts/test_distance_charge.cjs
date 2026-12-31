'use strict';
// Step 3b PR 2 (owner 2026-12-03/04): distance model without coordinates + warrior Charge. Rules only; balance is a later simulator pass.
const assert = require('node:assert/strict');
const B = require('./lib_engine_load.cjs')();
const { GREEN } = require('./lib_green_outfit.cjs');
let n = 0; const ok = (name, f) => { f(); n++; console.log('ok', name); };
const battle = (party, enc, seed) => B.createBattle({ encounter: enc || 'gnolls', level: party[0].level, seed: seed || 7, party });
/* A caster fight for the Charge and pushback checks: Elwynn «gnolls» has no healer since STAT-01 Э3 step 2 (owner); redridgeMystic casts
   Lightning Bolt and Healing Wave (Classic skills, 165). */
B.ENCOUNTERS.__dc_caster = { name: 'dc', place: 'dc', type: 'solo', size: 1, level: 12, enemies: ['riverpawRunt', 'riverpawRunt', 'redridgeMystic'] };
const until = (st, f, max) => { let g = 0; while (!st.over && g++ < (max || 200) * 2 / B.TURN_SEC) { B.step(st); if (f(st.events)) return st.events; } return null; };

ok('Charge opens at 4 like the Classic trainer', () => {
  assert.ok(!battle([{ cls: 'warrior', spec: 'arms', level: 3, main: true }]).heroes[0].skills.includes('charge'));
  for (const spec of ['arms', 'fury', 'prot']) assert.ok(battle([{ cls: 'warrior', spec, level: 4, main: true }]).heroes[0].skills.includes('charge'), spec);
  assert.equal(B.RAGE_COST.charge, 0);
});
ok('first warrior turn: Charge to the caster, +9 rage, 1-turn stun, no Charge damage, the swing follows on that target (6 s budget: the turn goes on after Charge)', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const st = battle([{ cls: 'warrior', spec: 'arms', level: 12, main: true, outfit: GREEN }, { cls: 'priest', spec: 'holy', level: 12, outfit: GREEN }], '__dc_caster', seed), h = st.heroes[0]; /* green set: equal hero speed (6 s budget) lets two runts act before a naked warrior */
    const mystic = st.enemies.find(e => e.key === 'redridgeMystic');
    let ev = null, g = 0;
    while (!st.over && g++ < 100 / B.TURN_SEC) { const before = h.rage, spent = h.totalRageSpent || 0; B.step(st); if (st.events.some(e => e.t === 'skill' && e.src === h.id && e.skill === 'charge')) { ev = st.events; h.chargeGain = h.rage - before + (h.totalRageSpent || 0) - spent; break; } /* 6 s budget: the warrior spends rage after Charge in the same turn */ assert.ok(!st.events.some(e => e.src === h.id && e.t === 'skill'), 'Charge is the first ability'); }
    assert.ok(ev, 'charged ' + seed);
    assert.equal(mystic.near, h.id);
    assert.ok(h.chargeGain >= 9, 'rage ' + h.chargeGain);
    assert.ok(!ev.some(e => e.t === 'dmg' && e.src === h.id && !e.auto && ev.indexOf(e) < ev.findIndex(x => x.t === 'auto')), 'Charge itself deals no damage');
    assert.ok(ev.filter(e => e.t === 'dmg' && e.src === h.id && e.auto).every(e => e.tgt === mystic.id), 'the auto attack follows on the Charge target');
    if (mystic.hp > 0) assert.ok(mystic.effects.some(f => f.kind === 'stun' && f.name === 'Рывок'));
    assert.ok(!until(st, evs => evs.some(e => e.t === 'skill' && e.src === h.id && e.skill === 'charge'), 60), 'once per battle');
  }
});
ok('Charge stuns a boss unless his creature is immune to stuns in Classic (owner 2026-12-31)', () => {
  B.ENCOUNTERS.__boss = { name: 'b', place: 'b', type: 'solo', size: 1, level: 10, enemies: ['hogger'] };
  const st = battle([{ cls: 'warrior', spec: 'arms', level: 10, main: true }], '__boss'), h = st.heroes[0];
  assert.ok(until(st, evs => evs.some(e => e.t === 'skill' && e.src === h.id && e.skill === 'charge'), 30));
  assert.ok(st.enemies[0].boss && st.enemies[0].effects.some(f => f.kind === 'stun'));
  const stun = key => { const e = Object.assign({}, st.enemies[0], { key, effects: [], immuneQ: [] }); B.addEffect(e, { kind: 'stun', sec: 3, src: h.id, name: 'x' }); return e.effects.length; };
  assert.equal(stun('vancleef'), 1); assert.equal(stun('bl_hematus'), 0, 'immune by the base'); assert.equal(stun('bl_blacklash'), 0);
});
ok('Improved Charge adds +3/+6 rage to Charge, not at battle start', () => {
  for (const r of [0, 1, 2]) {
    const st = B.createBattle({ encounter: 'daily_wf_coast', level: 20, seed: 13, party: [{ cls: 'warrior', spec: 'arms', level: 20, main: true, proto: 'arms', integratedArms: true, talents: r ? { impcharge: r, imprend: 3, deflection: 2 } : {} }] }), h = st.heroes[0];
    assert.equal(h.impCharge || 0, r); assert.equal(h.rage || 0, 0, 'no rage at battle start');
    let g = 0, gain = null;
    while (!st.over && g++ < 60 / B.TURN_SEC) { const was = h.charged, before = h.rage, spent = h.totalRageSpent || 0; B.step(st); if (!was && h.charged) { gain = h.rage - before + (h.totalRageSpent || 0) - spent; break; } }
    assert.ok(gain >= 9 + 3 * r, 'rage ' + gain + ' at rank ' + r);
  }
});
ok('approach: all-ranged party — the enemy runs up; aggro moving to another ranged hero makes it run again', () => {
  const st = battle([{ cls: 'mage', spec: 'frost', level: 12, main: true }, { cls: 'priest', spec: 'holy', level: 12 }], 'daily_wf_coast', 3);
  const brute = st.enemies.find(e => e.ai === 'brute' || e.ai === 'classic'); /* a melee enemy: Westfall murlocs run on their Classic skills (165) */
  assert.ok(until(st, evs => evs.some(e => e.t === 'eskill' && e.src === brute.id && e.id === 'approach'), 40), 'first approach');
  /* near '*' (just arrived at the party) lets the next target be hit without approach — switch only once the brute stands at a hero (Э7 mage: the RNG path moved) */
  until(st, evs => evs.some(e => e.t === 'dmg' && e.src === brute.id) && brute.near !== '*', 60);
  const other = st.heroes.find(h => h.hp > 0 && h.id !== brute.near);
  assert.ok(other && brute.hp > 0, "the switch check runs");
  if (other && brute.hp > 0) {
    brute.threat[other.id] = 1e9; brute.aggro = other.id;
    other.maxHp = other.hp = 1e7; /* step 4: another enemy's bolt could kill the new target before the brute's turn and hide the check */
    assert.ok(until(st, evs => evs.some(e => e.src === brute.id && (e.t === 'eskill' || e.t === 'dmg')), 20).some(e => e.src === brute.id && e.id === 'approach'), 'second approach after the aggro switch');
    assert.equal(brute.near, other.id);
  }
});
/* Seconds an enemy runs to a lone mage (25 yards at 8 yards a second, VMaNGOS speed_run 1.14286 x 7): prep sets the fight up, every(st, second) may change it. */
const runTime = (prep, every) => {
  B.ENCOUNTERS.__run = { name: 'run', place: 'dc', type: 'solo', size: 1, level: 20, enemies: ['riverpawRunt'] };
  const st = battle([{ cls: 'mage', spec: 'frost', level: 20, main: true }], '__run', 5), h = st.heroes[0], e = st.enemies[0]; h.skills = []; h.maxHp = h.hp = e.maxHp = e.hp = 1e7; h.atk = 0;
  prep(e, h, st); let from = null;
  for (let g = 0; g < 4000; g++) {
    B.step(st); const mine = st.events.filter(x => x.src === e.id); if (from === null && mine.some(x => x.id === 'approach')) from = st.sec;
    if (from !== null && every) every(e, st.sec - from, h);
    if (from !== null && !(e.approach > 0)) return st.sec - from;
  }
  throw new Error('never arrived');
};
const slowed = (e, pct, sec, src) => e.effects.push({ kind: 'slow', amt: 0, move: true, slowPct: pct, sec: sec || 99, src: src || 'h0', name: 'slow' + pct });
const within = (v, want, msg) => assert.ok(Math.abs(v - want) <= B.TURN_SEC + 0.05, msg + ': ' + v.toFixed(2) + ' for ' + want);
ok('approach in yards (owner 2026-12-25): 25 yards take 3.1 s; a slow stretches what is left, only the strongest counts, a boss is not slowed; roots and stuns stop the run; range talents add yards', () => {
  const run = 25 / 8;
  within(runTime(() => {}), run - B.TURN_SEC, 'plain'); /* the first half a second is run in the turn of the event */
  within(runTime(e => slowed(e, 50)), 2 * run - B.TURN_SEC, 'half the speed from the start');
  within(runTime(e => { slowed(e, 40); slowed(e, 50); }), 2 * run - B.TURN_SEC, 'slows do not stack');
  within(runTime(e => { e.boss = true; slowed(e, 50); }), run - B.TURN_SEC, 'a boss runs on');
  let once = false; within(runTime(() => { once = false; }, (e, t) => { if (!once && t >= 1) { once = true; slowed(e, 50); } }), 1 + 2 * (run - 1.5), 'a slow in the middle stretches only the rest');
  once = false; within(runTime(() => {}, (e, t) => { if (!once && t >= 1) { once = true; e.effects.push({ kind: 'root', sec: 4, src: 'h0', name: 'Кольцо льда' }); } }), run - B.TURN_SEC + 4, 'roots stop the timer');
  once = false; within(runTime(() => {}, (e, t) => { if (!once && t >= 1) { once = true; e.effects.push({ kind: 'stun', sec: 3, src: 'h0', name: 'Молот' }); } }), run - B.TURN_SEC + 3, 'a stun stops the timer');
  within(runTime((e, h) => { h.reach = 0.2; }), (25 + 6) / 8 - B.TURN_SEC, 'range +20% of 30 yards');
  within(runTime(e => { e.approach = 0; e.near = null; e.gap = 20; e.aggro = 'h0'; e.threat.h0 = 1; }), 20 / 8 - B.TURN_SEC, 'after Blink — 20 yards');
});
ok('party with a melee fighter: the first target is reached at once (as before)', () => {
  const st = battle([{ cls: 'rogue', spec: 'combat', level: 12, main: true }, { cls: 'priest', spec: 'holy', level: 12 }], 'daily_wf_coast', 3);
  assert.ok(!until(st, evs => evs.some(e => e.t === 'eskill' && e.id === 'approach'), 8));
});
ok('pushback: a melee hit on a caster is counted and is spent on its next turn', () => {
  const st = battle([{ cls: 'mage', spec: 'frost', level: 12, main: true }], 'daily_wf_coast', 7), m = st.heroes[0]; // step 4a: seed 5 -> 7, without the leader aura seed 5 has no melee hit on the mage within 60 steps
  assert.ok(until(st, evs => evs.some(e => e.t === 'dmg' && e.tgt === m.id && e.amt > 0 && st.enemies.some(x => x.id === e.src)), 60));
  assert.ok(m.pushback >= 1, 'hits counted: ' + m.pushback);
  until(st, evs => evs.some(e => e.t === 'turn' && e.id === m.id), 20);
  if (m.hp > 0) assert.ok(!m.pushback || m.pushNow >= 0, 'moved to the caster turn');
});
ok('pushback (owner 2026-12-10): a direct magic hit sets it too (was physical only); DoT ticks do not', () => {
  let magic = 0, dots = 0;
  for (let seed = 1; seed <= 30 && (!magic || !dots); seed++) {
    const st = battle([{ cls: 'mage', spec: 'frost', level: 12, main: true }], '__dc_caster', seed), m = st.heroes[0];
    const mystic = st.enemies.find(e => e.key === 'redridgeMystic');
    let g = 0;
    while (!st.over && g++ < 400 / B.TURN_SEC) {
      m.pushback = 0; B.step(st);
      const hits = st.events.filter(e => e.t === 'dmg' && e.tgt === m.id && e.amt > 0);
      if (hits.length === 1 && hits[0].src === mystic.id && !hits[0].dot && hits[0].fx) { assert.equal(m.pushback, 1, 'magic bolt seed ' + seed); magic++; }
      if (hits.length && hits.every(e => e.dot)) { assert.equal(m.pushback, 0, 'DoT seed ' + seed); dots++; }
      if (m.hp <= 0) break;
    }
  }
  assert.ok(magic > 0, 'a mystic bolt hit the mage');
});
ok('pushback as Classic (Spell::Delayed, 6 s budget): 1.0 s, then 0.2 s less per hit (not below 0.2), only on the first cast with a cast time; instants are not delayed; a channel is cut', () => {
  assert.deepEqual([0, 1, 2, 3, 5, 6].map(n => Math.round(B.pushbackDelay(n) * 10) / 10), [0, 1, 1.8, 2.4, 3, 3.2]);
  const one = (skill, hits, cls, spec) => {
    const st = battle([{ cls, spec, level: 40, main: true }], 'daily_wf_coast', 3), h = st.heroes[0];
    h.inTurn = true; h.clock = 0; h.pushNow = hits; try { B.use(st, h, skill); } catch (e) { if (!e.castHold) throw e; h.clock = h.casting.end; } /* a cast longer than the turn: its end */ return h;
  };
  for (const id of ['fireblast', 'cone']) { const h = one(id, 2, 'mage', 'fire'); assert.equal(h.clock, 1.5, id + ' instant: GCD only'); assert.equal(h.pushNow, 2, 'not spent by an instant'); }
  let h = one('frostbolt', 1, 'mage', 'frost'); assert.equal(h.clock, B.castSeconds(h, 'frostbolt') + 1, 'Frostbolt +1 s'); assert.equal(h.pushNow, 0);
  h = one('frostbolt', 2, 'mage', 'frost'); assert.ok(Math.abs(h.clock - B.castSeconds(h, 'frostbolt') - 1.8) < 1e-9, 'two hits +1.8 s');
  h = one('missiles', 1, 'mage', 'arcane'); assert.equal(h.clock, B.castSeconds(h, 'missiles') - 1, 'a pushed channel ends sooner (its time returns to the hero)'); assert.ok(Math.abs(h.pushMul - (1 - 1 / B.castSeconds(h, 'missiles'))) < 1e-9, 'but loses its pushed-back part');
});
ok('dead zone: a hunter of any spec with an enemy in melee deals less', () => {
  for (const [spec, want] of [['mm', true], ['surv', true]]) {
    const st = battle([{ cls: 'hunter', spec, level: 20, main: true }], 'gnolls', 9), h = st.heroes[0];
    let seen = false; until(st, evs => { if (evs.some(e => e.t === 'turn' && e.id === h.id) && h.deadZone) seen = true; return seen; }, 120);
    assert.equal(seen, want, spec);
  }
});

// Step 3в (owner 2026-12-04, «как в WoW»): kiting of ranged heroes on the distance model.
ok('kite kits as in the Classic trainer: Frost Nova 10 / Blink 20 for every mage, Wing Clip 12 for every hunter, Fear 8, Entangling Roots 8', () => {
  const kit = (cls, spec, level) => battle([{ cls, spec, level, main: true }]).heroes[0].skills;
  for (const spec of ['fire', 'arcane']) { assert.ok(!kit('mage', spec, 9).includes('frostnova')); assert.ok(kit('mage', spec, 10).includes('frostnova')); }
  for (const spec of ['fire', 'arcane', 'frost']) { assert.ok(!kit('mage', spec, 19).includes('blink')); assert.ok(kit('mage', spec, 20).includes('blink'), spec); }
  for (const spec of ['mm', 'bm', 'surv']) assert.ok(kit('hunter', spec, 12).includes('wingclip') && !kit('hunter', spec, 11).includes('wingclip'), spec);
  for (const spec of ['aff', 'demo', 'destro']) assert.ok(kit('warlock', spec, 10).includes('fear'), spec);
  for (const spec of ['balance', 'resto']) assert.ok(kit('druid', spec, 10).includes('entangle'), spec);
});
const solo = (cls, spec, level, seed) => { const st = battle([{ cls, spec, level, main: true }], 'gnolls', seed || 3); st.enemies.forEach(e => { e.maxHp = e.hp = 1e6; }); return { st, h: st.heroes[0] }; }; /* 6 s budget: a hero kills a gnoll within one turn; these checks watch the enemy afterwards */
const heroTurn = (st, h) => until(st, evs => evs.some(e => e.t === 'turn' && e.id === h.id), 40);
/* The hero acts for some seconds: a cast runs over several turns. */
const heroFor = (st, h, secs) => { for (let t = 0; t < secs; t += B.TURN_SEC) heroTurn(st, h); };
ok('retreat: a held enemy in melee is left at the start of the ranged hero turn; it must approach again', () => {
  const { st, h } = solo('mage', 'fire', 20), e = st.enemies.find(x => x.ai === 'classic');
  e.near = h.id; e.approach = 0; e.aggro = h.id; e.threat[h.id] = 1e9; e.effects.push({ kind: 'root', turns: 3, src: h.id, name: 'Кольцо льда' });
  const ev = heroTurn(st, h);
  assert.ok(ev.some(x => x.t === 'eskill' && x.src === h.id && x.id === 'retreat'), 'retreat event');
  assert.ok(e.approach > 0 && e.approach < 1, 'half a second of running, not the whole gap');
  e.effects = e.effects.filter(f => f.kind !== 'root');
  assert.ok(until(st, evs => evs.some(x => x.src === e.id && (x.t === 'eskill' || x.t === 'dmg')), 20).some(x => x.src === e.id && x.id === 'approach'), 'approach again');
});
/* Owner 2026-12-25: the hero runs (7 yards a second, VMaNGOS baseMoveSpeed) and does not act meanwhile. The hero stands with the enemy at him; the run is watched to its end. */
const runAway = (cls, spec, kind, more, second) => {
  B.ENCOUNTERS.__away = { name: 'away', place: 'dc', type: 'solo', size: 1, level: 20, enemies: ['riverpawRunt', 'riverpawRunt'] };
  const st = battle([{ cls, spec, level: 20, main: true }], '__away', 5), h = st.heroes[0]; h.maxHp = h.hp = 1e7; h.skills = h.skills.filter(s => !['frostnova', 'blink', 'cone', 'polymorph', 'fear', 'howl', 'deathcoil', 'steady', 'scatter'].includes(s)); /* no other control */
  st.enemies.forEach((e, i) => { e.maxHp = e.hp = 1e7; e.near = h.id; e.approach = 0; e.aggro = h.id; e.threat[h.id] = 1e9; e.effects = i && second ? [] : [Object.assign({ kind, sec: 60, src: h.id, name: 'удержан' }, more)]; });
  let ran = 0, acts = 0, best = 0, started = false;
  for (let i = 0; i < 40; i++) { const ev = heroTurn(st, h); if (!h.running) { if (started) break; continue; } started = true; ran += B.TURN_SEC; acts += ev.filter(x => x.src === h.id && (x.t === 'skill' || x.t === 'auto' || x.t === 'dmg') || x.t === 'cast' && x.id === h.id).length; best = Math.max(best, st.enemies[0].approach * 8); }
  return { ran, acts, yards: best };
};
ok('the hero runs from held enemies for real seconds and neither casts nor shoots meanwhile', () => {
  let r = runAway('mage', 'fire', 'root'); within(r.ran, 25 / 7, 'rooted: the whole 25 yards'); assert.equal(r.acts, 0, 'no action while running'); assert.ok(Math.abs(r.yards - 25) < 0.01, 'yards ' + r.yards);
  r = runAway('mage', 'fire', 'stun', { brk: true, poly: true }); within(r.ran, 25 / 7, 'polymorphed'); assert.equal(r.acts, 0);
  r = runAway('hunter', 'mm', 'slow', { amt: 0, move: true, slowPct: 50 }); within(r.ran, 12 / (7 - 4), 'a slowed enemy runs after the hunter: 3 yards a second are won'); assert.equal(r.acts, 0);
  assert.equal(runAway('mage', 'fire', 'slow', { amt: 0, move: true, slowPct: 50 }).ran, 0, 'a caster does not run from a slowed enemy');
  assert.equal(runAway('mage', 'fire', 'stun', { fear: true }).ran, 0, 'a feared enemy runs away by itself');
  r = runAway('warlock', 'destro', 'root', {}, true); within(r.ran, 8 / 7, 'a free enemy stands near (owner 2026-12-28): only a step out of the reach of the rooted one'); assert.ok(r.yards >= 7.9 && r.yards < 12, 'yards ' + r.yards);
  assert.equal(runAway('warlock', 'destro', 'stun', {}, true).ran, 0, 'a stunned one does not hit: no step from it while a free enemy stands near');
});
ok('an enemy that reached a lone caster stays at him (no «возвращается»), and the log says «скован» once per roots, not every half a second', () => {
  const { st, h } = solo('mage', 'fire', 20); h.maxHp = h.hp = 1e7; h.skills = []; let back = 0, told = 0, hit = 0;
  for (let i = 0; i < 400 && !hit; i++) { B.step(st); st.events.forEach(x => { if (x.t === 'regroup') back++; if (x.t === 'dmg' && x.tgt === h.id && !x.dot) hit++; }); }
  assert.ok(hit); assert.equal(back, 0);
  const e = st.enemies.find(x => x.ai === 'classic'); st.enemies.forEach(x => { if (x !== e) x.hp = 0; }); e.near = h.id; e.approach = 3; e.aggro = h.id; e.effects = [{ kind: 'root', sec: 6, src: h.id, name: 'Кольцо льда' }];
  for (let i = 0; i < 16; i++) { B.step(st); told += st.events.filter(x => x.src === e.id && x.id === 'root').length; }
  assert.equal(told, 1);
});
ok('a rooted enemy cannot approach', () => {
  const { st, h } = solo('mage', 'fire', 20), e = st.enemies.find(x => x.ai === 'classic');
  e.near = null; e.approach = 0; e.aggro = h.id; e.threat[h.id] = 1e9; e.effects.push({ kind: 'root', turns: 9, src: h.id, name: 'Кольцо льда' });
  const ev = until(st, evs => evs.some(x => x.src === e.id && x.t === 'eskill'), 20);
  assert.ok(ev.some(x => x.src === e.id && x.id === 'root'), 'rooted'); assert.ok(e.approach > 0);
});
ok('mage: Frost Nova roots the enemies in melee with the mage (Classic: a 10-yard nova around the caster); Blink from a slowed one when it is on cooldown', () => {
  const { st, h } = solo('mage', 'arcane', 20), e = st.enemies.find(x => x.ai === 'classic');
  h.skills = h.skills.filter(s => s !== 'polymorph'); /* без Превращения (Э7 маг ч. 2): после Кольца маг превратил бы дальнего врага и ударил скованного — корни сняты уроном (brkHit); здесь проверяется Кольцо */
  e.near = h.id; e.approach = 0; e.aggro = h.id; e.threat[h.id] = 1e9; e.effects = [];
  const far = st.enemies.filter(x => x !== e); far.forEach(x => { x.near = null; x.approach = 2; x.effects = []; });
  heroTurn(st, h);
  assert.ok(e.effects.some(f => f.kind === 'root' && f.src === h.id && f.name === B.SKILLS.frostnova.name), 'nova roots');
  assert.ok(far.every(x => !x.effects.some(f => f.kind === 'root')), 'enemies still walking up are out of the nova');
  const { st: s2, h: m2 } = solo('mage', 'arcane', 20), e2 = s2.enemies.find(x => x.ai === 'classic');
  e2.near = m2.id; e2.approach = 0; e2.aggro = m2.id; e2.threat[m2.id] = 1e9; m2.cd.frostnova = 5;
  e2.effects = [{ kind: 'slow', amt: 0, move: true, slowPct: 40, sec: 10, src: m2.id, name: 'slow', icon: '' }]; /* Blink only from a slowed enemy */
  const ev = heroTurn(s2, m2);
  assert.ok(ev.some(x => x.t === 'skill' && x.skill === 'blink')); assert.equal(e2.near, null); assert.equal(e2.gap, 20, 'Blink: 20 yards to run again');
});
ok('warlock: Fear on an ordinary enemy in melee — it skips 2 turns «В страхе»; never on a boss', () => {
  const { st, h } = solo('warlock', 'destro', 20), e = st.enemies.find(x => x.ai === 'classic');
  e.near = h.id; e.approach = 0; e.aggro = h.id; e.threat[h.id] = 1e9; e.effects = [];
  for (let i = 0; i < 8 / B.TURN_SEC && !e.effects.some(f => f.fear); i++) heroTurn(st, h); /* 1.5 s of cast, a miss casts again */
  assert.ok(e.effects.some(f => f.kind === 'stun' && f.fear), 'feared');
  assert.ok(until(st, evs => evs.some(x => x.src === e.id && x.t === 'eskill'), 20).some(x => x.src === e.id && x.name === 'В страхе'));
  const b = battle([{ cls: 'warlock', spec: 'destro', level: 10, main: true }], 'hogger'), w = b.heroes[0], boss = b.enemies[0];
  boss.near = w.id; boss.approach = 0; boss.aggro = w.id; boss.threat[w.id] = 1e9;
  heroFor(b, w, 4); assert.ok(!boss.effects.some(f => f.fear));
});
ok('hunter: Wing Clip slows an enemy in melee, then the hunter steps back', () => {
  const { st, h } = solo('hunter', 'mm', 20), e = st.enemies.find(x => x.ai === 'classic');
  e.near = h.id; e.approach = 0; e.aggro = h.id; e.threat[h.id] = 1e9; e.effects = [];
  heroTurn(st, h);
  assert.ok(e.effects.some(f => f.kind === 'slow' && f.name === 'Подрезать крылья'));
  const ev = heroTurn(st, h); assert.ok(ev.some(x => x.t === 'eskill' && x.src === h.id && x.id === 'retreat'));
});
ok('owner 2026-12-05 (Goldtooth): no retreat from a slowed enemy that is still approaching; it arrives and is left only then', () => {
  const { st, h } = solo('hunter', 'mm', 20), e = st.enemies.find(x => x.ai === 'classic');
  e.near = h.id; e.approach = 1; e.aggro = h.id; e.threat[h.id] = 1e9; e.effects = [{ kind: 'slow', amt: 0.2, turns: 9, src: h.id, name: 'Оглушающий выстрел' }];
  const ev = heroTurn(st, h);
  assert.ok(!ev.some(x => x.t === 'eskill' && x.src === h.id && x.id === 'retreat'), 'no retreat while it approaches');
  assert.equal(e.near, h.id);
  e.approach = 0;
  assert.ok(heroTurn(st, h).some(x => x.t === 'eskill' && x.src === h.id && x.id === 'retreat'), 'retreat once it is in melee');
});
ok('Э7: Шокирующий выстрел (Concussive Shot 5116, trainer 8) — Classic cooldown 12 s, on an enemy walking up to the hunter', () => {
  assert.equal(B.skillCooldown('steady').sec, 12);
  const st = battle([{ cls: 'hunter', spec: 'bm', level: 8, main: true, weapons: { ranged: { dmg: [6, 12], speed: 2.8, weaponType: 'bow', twoHand: false } } }], 'gnolls', 3), h = st.heroes[0]; let casts = 0, last = -9, g = 0; /* Classic: a shot needs a ranged weapon */
  st.enemies.forEach(e => { e.maxHp = e.hp = 1e6; });
  while (!st.over && g++ < 400 / B.TURN_SEC) { const before = h.cd.steady || 0; B.step(st); if ((h.cd.steady || 0) > before) { assert.ok(st.actions - last > 1, 'not on consecutive turns'); last = st.actions; casts++; } }
  assert.ok(casts >= 1, 'used');
});
ok('owner 2026-12-05: kiting only when the enemy\'s aggro is on that ranged hero, and never a boss (bosses are immune)', () => {
  const { st, h } = solo('hunter', 'mm', 20), e = st.enemies.find(x => x.ai === 'classic'), other = st.enemies.find(x => x !== e);
  e.near = h.id; e.approach = 0; e.aggro = other ? other.id : 'nobody'; e.effects = [{ kind: 'slow', amt: 0.2, turns: 9, src: h.id, name: 'Оглушающий выстрел' }];
  assert.ok(!heroTurn(st, h).some(x => x.t === 'eskill' && x.src === h.id && x.id === 'retreat'), 'aggro elsewhere: no retreat');
  const b = battle([{ cls: 'hunter', spec: 'mm', level: 10, main: true }], 'hogger'), m = b.heroes[0], boss = b.enemies.find(x => x.boss);
  boss.near = m.id; boss.approach = 0; boss.aggro = m.id; boss.threat[m.id] = 1e9; boss.effects = [{ kind: 'root', turns: 9, src: m.id, name: 'Кольцо льда' }];
  assert.ok(!heroTurn(b, m).some(x => x.t === 'eskill' && x.src === m.id && x.id === 'retreat'), 'boss: no retreat');
  boss.near = null; boss.approach = 0; m.hp = m.maxHp;
  const ev = until(b, evs => evs.some(x => x.src === boss.id && x.t === 'eskill'), 20);
  assert.ok(!ev || !ev.some(x => x.src === boss.id && x.id === 'root'), 'roots do not hold a boss');
});
ok('owner 2026-12-05: bosses are immune to crowd control — no fear, sleep, root or slow ever lands on one, a true stun does (2026-12-31); «Иммунитет» event when one is tried', () => {
  let immune = 0;
  for (let seed = 1; seed <= 6; seed++) {
    const st = B.createBattle({ encounter: 'vancleef', level: 20, seed, party: [{ cls: 'warrior', spec: 'prot', level: 20, main: true }, { cls: 'mage', spec: 'frost', level: 20 }, { cls: 'hunter', spec: 'surv', level: 20 }] });
    const bosses = st.enemies.filter(e => e.boss); assert.ok(bosses.length);
    let g = 0, seen = false; while (!st.over && g++ < 800 / B.TURN_SEC) { if (g === 1) B.addEffect(bosses[0], { kind: 'root', sec: 5, src: st.heroes[1].id, name: 'Кольцо льда' }); B.step(st); if (st.events.some(x => x.t === 'immune' && bosses.some(b => b.id === x.tgt) && x.name)) immune++; if (st.enemies.some(e => !e.boss && e.effects.some(f => ['stun', 'root', 'slow'].includes(f.kind)))) seen = true;
      bosses.forEach(b => assert.ok(!b.effects.some(f => ['root', 'slow'].includes(f.kind) || f.kind === 'stun' && (f.fear || f.sleep || f.brk || f.wake || f.banish || f.frozen)), 'CC on a boss: ' + JSON.stringify(b.effects.map(f => f.name)))); }
  }
  assert.ok(immune > 0, 'immune events for the playback');
});
ok('owner 2026-12-09: a boss walked to the hunter; after the tank takes aggro back it returns to the tank (regroup event, no extra turn)', () => {
  let seen = 0;
  for (let seed = 1; seed <= 6; seed++) {
    const st = B.createBattle({ encounter: 'hogger', level: 12, seed, party: [{ cls: 'warrior', spec: 'prot', level: 12, main: true }, { cls: 'hunter', spec: 'mm', level: 12 }] });
    const [w, h] = st.heroes, boss = st.enemies.find(e => e.boss);
    /* the hunter pulled aggro and the boss walked to it */
    boss.near = h.id; boss.approach = 0; boss.aggro = h.id; boss.threat[h.id] = 1e9;
    h.maxHp = h.hp = 1e7; w.charged = true; boss.near = null; boss.tm = 1000; w.tm = 0; /* equal hero speed (6 s budget): the boss walks to the hunter first, before the warrior can Charge or taunt (with the old speed 115 the hunter moved first) */
    let ev = until(st, evs => evs.some(x => x.src === boss.id && (x.t === 'dmg' || x.t === 'eskill')), 20);
    assert.ok(ev && !ev.some(x => x.t === 'regroup' && x.id === boss.id), 'still on the hunter: no regroup');
    if (!ev.some(x => x.t === 'eskill' && x.src === boss.id && x.id === 'approach')) { assert.ok(!boss.walked); continue; } /* Charge reached it first: it never walked */
    /* the tank taunts it back */
    boss.threat[w.id] = 1e10; boss.aggro = w.id; w.maxHp = w.hp = 1e7;
    ev = until(st, evs => evs.some(x => x.src === boss.id && x.t === 'dmg') || evs.some(x => x.t === 'regroup' && x.id === boss.id), 20);
    if (!ev || boss.hp <= 0) continue;
    const rg = ev.filter(x => x.t === 'regroup' && x.id === boss.id);
    assert.equal(JSON.stringify(rg.map(x => [x.id, x.tgt])), JSON.stringify([[boss.id, w.id]]), 'one regroup to the tank');
    assert.ok(ev.findIndex(x => x.t === 'act' && x.id === boss.id) < ev.indexOf(rg[0]), 'shown during the boss turn');
    assert.ok(ev.some(x => x.t === 'dmg' && x.src === boss.id && x.tgt === w.id), 'and it attacks the tank on the same turn');
    assert.equal(boss.near, w.id);
    assert.ok(st.log.some(l => /возвращается к /.test(l.text)), 'log line');
    ev = until(st, evs => evs.some(x => x.src === boss.id && x.t === 'dmg'), 20);
    assert.ok(!ev || !ev.some(x => x.t === 'regroup' && x.id === boss.id), 'only once');
    seen++;
  }
  assert.ok(seen >= 4, 'checked in ' + seen + ' fights');
  /* the tank never left: no regroup in an ordinary fight with a melee party */
  const st = B.createBattle({ encounter: 'hogger', level: 12, seed: 2, party: [{ cls: 'warrior', spec: 'prot', level: 12, main: true }, { cls: 'paladin', spec: 'ret', level: 12 }] });
  let g = 0; while (!st.over && g++ < 600 / B.TURN_SEC) { B.step(st); assert.ok(!st.events.some(x => x.t === 'regroup'), 'melee party: nothing to return from'); }
});
console.log(n, 'distance/Charge/kite checks passed');
