'use strict';
// Battle seconds (owner 2026-12-18, real-time battle, PR 1): every battle event carries `at`, seconds from the start of the battle on one
// timeline (src/scripts/script-05/125-battle-clock.js). The stamps are data only: the fight itself is pinned by test_arms_proto.cjs
// (flag-off fingerprint) and by sim_player_path.cjs. Here: the stamps are plausible — a hero without haste turns every 6 s, an enemy every
// 6 s × 100 / speed; a cast of X seconds deals its effect X seconds after it starts; channel ticks come every duration / ticks; every
// action of a hero's turn starts inside its 6 s; time never goes back for one participant.
const assert = require('node:assert/strict');
const B = require('./lib_engine_load.cjs')();
const { green } = require('./lib_green_outfit.cjs');
let n = 0; const ok = (name, f) => { f(); n++; console.log('ok', name); };
const EPS = 1e-6, near = (a, b, m) => assert.ok(Math.abs(a - b) < 2e-3, m + ': ' + a + ' vs ' + b);

/* One battle: events with the actor of their step and whether they come after its 'act' (startTurn ticks come before). */
function run(opts, max) {
  const st = B.createBattle(opts), rows = []; let g = 0, cur = null, acted = false;
  while (!st.over && g++ < (max || 12000 / B.TURN_SEC)) for (const e of B.step(st)) {
    if (e.t === 'turn') { cur = e.id; acted = false; } if (e.t === 'act') acted = true;
    rows.push({ e, cur, acted, rate: e.t === 'turn' ? st.clockUnit.secRate : undefined }); /* secRate: 100 / скорость в начале хода */
  }
  return { st, rows };
}
const dummy = (cls, spec, level, extra) => run({ party: green([Object.assign({ cls, spec, level, main: true, race: 'human' }, extra || {})]), main: cls, level, encounter: 'test', seed: 77, test: { mode: 'dps', level, count: 1, limit: 30 } });
const specs = []; for (const c of Object.keys(B.CLASSES)) for (const s of Object.keys(B.CLASSES[c].specs)) specs.push([c, s]);
const pet = c => c === 'hunter' ? 'wolf' : c === 'warlock' ? 'voidwalker' : null;
const party = (i, lv) => green([specs[i], specs[(i + 5) % specs.length], specs[(i + 11) % specs.length]].map(([c, s], k) => ({ cls: c, spec: s, level: lv, main: !k, pet: pet(c) })));
const battles = [];
for (const [enc, lv] of [['daily_wf_coast', 15], ['vancleef', 19], ['dw_nightwatch', 30], ['dw_nightwatch', 60]]) for (let i = 0; i < specs.length; i++) battles.push(run({ encounter: enc, level: lv, main: specs[i][0], seed: i * 131 + lv, party: party(i, lv) }));
B.ENCOUNTERS.__bz = { name: 'bz', place: 'bz', type: 'group', size: 2, level: 30, enemies: ['looter', 'looter', 'looter', 'looter'] }; /* four enemies held by a tank: Blizzard */
for (let s = 1; s <= 6; s++) battles.push(run({ encounter: '__bz', level: 30, main: 'mage', seed: s, party: green([{ cls: 'mage', spec: 'frost', level: 30, main: true }, { cls: 'warrior', spec: 'prot', level: 30 }]) }));
B.ENCOUNTERS.__dl = { name: 'dl', place: 'dl', type: 'solo', size: 1, level: 20, enemies: ['timberWolf', 'timberWolf'] }; /* a warlock alone under blows: Drain Life */
for (let s = 1; s <= 12; s++) battles.push(run({ encounter: '__dl', level: 20, main: 'warlock', seed: s, party: green([{ cls: 'warlock', spec: 'aff', level: 20, main: true }]) }));

ok('every event has a battle second, a number from 0 up', () => {
  for (const { rows } of battles) for (const { e } of rows) assert.ok(typeof e.at === 'number' && Number.isFinite(e.at) && e.at >= 0, JSON.stringify(e));
});

ok('one tick of readiness is a tenth of a turn: a hero without haste turns every TURN_SEC, an enemy every TURN_SEC × 100 / speed', () => {
  near(B.BATTLE_TICK_SEC, B.TURN_SEC / 10, 'tick');
  let heroGaps = 0, foeGaps = 0;
  for (const { st, rows } of battles) {
    /* Gaps between two turns that both start at the unit's own speed (no haste, slow, Flurry or Enrage around them). */
    const turns = {}; rows.forEach(r => { if (r.e.t === 'turn') (turns[r.e.id] = turns[r.e.id] || []).push(r); });
    const gaps = (u, sec) => { const t = turns[u.id] || []; let c = 0; for (let k = 1; k < t.length; k++) { if (Math.abs(t[k].rate - 100 / u.spd) > 1e-9 || Math.abs(t[k - 1].rate - 100 / u.spd) > 1e-9) continue; near(t[k].e.at - t[k - 1].e.at, sec, u.name + ' turn gap'); c++; } return c; };
    for (const h of st.heroes) if (!h.pet && !h.dummy && ['priest', 'mage', 'warlock', 'paladin', 'hunter'].includes(h.cls)) heroGaps += gaps(h, B.TURN_SEC); /* warrior, rogue, druid: Flurry and haste between turns */
    for (const e of st.enemies) if (!e.flags.enraged) foeGaps += gaps(e, B.TURN_SEC * 100 / e.spd);
  }
  assert.ok(heroGaps > 450 && foeGaps > 200, heroGaps + ' / ' + foeGaps); /* sample size; the coast fights act by Classic enemy skills since 2026-12-20 (498 hero gaps) */
});

ok('time never goes back for one participant: its own turn and its channel ticks', () => {
  let checked = 0;
  for (const { rows } of battles) {
    const last = {};
    for (const { e, cur, acted } of rows) {
      const who = e.chan ? e.src : acted && (e.src === cur || e.id === cur) ? cur : null;
      if (!who) continue;
      assert.ok(e.at >= (last[who] || 0) - EPS, who + ' ' + e.t + ' at ' + e.at + ' after ' + last[who]);
      last[who] = e.at; checked++;
    }
  }
  assert.ok(checked > 8000, String(checked));
});

/* A cast ends at most its own length later than it would (pushback, Spell::Delayed, is capped at the cast time: spendTime, 130).
   The one known exception (engine, not the stamps): the paladin AI judges and puts the seal back up in one decision (227 judge + sealUp),
   and the turn budget is checked before a decision, so a seal right after Judgement can start up to 1.5 s past the turn. */
/* The cast time without the effects the hero ended the fight with (Presence of Mind waiting for its spell makes the next cast instant). */
const castOf = (h, s) => B.castSeconds(Object.assign({}, h, { effects: [] }), s);
const SEALS = ['crusader', 'sealcrusader', 'seallight', 'sealwisdom', 'sealjustice', 'seal'];
ok('a hero turn: every action starts inside its turn (but a paladin seal right after Judgement); a cast that does not fit ends in the next turn', () => {
  let casts = 0, acts = 0, seals = 0;
  for (const { st, rows } of battles) {
    const start = {}, rate = {}, prev = {}, last = {}, over = {};
    for (const { e, cur, acted, rate: r } of rows) {
      if (e.t === 'turn') { start[e.id] = e.at; rate[e.id] = r; prev[e.id] = null; over[e.id] = Math.max(0, (last[e.id] || 0) - e.at); }
      const who = e.chan ? e.src : acted && (e.src === cur || e.id === cur) ? cur : null; if (who) last[who] = Math.max(last[who] || 0, e.end !== undefined ? e.end : e.at);
      if (e.t === 'cast' && e.id === cur) { casts++; const h = st.heroes.find(x => x.id === cur); assert.ok(e.end - e.at < (2 * castOf(h, e.skill)) * rate[cur] + 2e-3 && (e.end - start[cur]) / rate[cur] > B.TURN_SEC - 2e-3, h.cls + ' ' + e.skill + ' runs past its turn'); }
      if (e.t !== 'skill' || !acted || e.src !== cur) continue;
      const h = st.heroes.find(x => x.id === cur); if (!h || h.pet) continue;
      /* haste gained between turns can start a turn before the last cast or channel of the previous one ended: the stamps of this turn
         are then pushed by that overlap, time never goes back for one participant (heroSec, 125; stamps only, the fight is the same) */
      const off = (e.at - start[cur]) / rate[cur], push = over[cur] / rate[cur]; acts++;
      if (off >= B.TURN_SEC - EPS && h.cls === 'paladin' && SEALS.includes(e.skill) && prev[cur] && prev[cur].skill === 'judgement' && off < B.TURN_SEC + 1.5 + EPS) seals++;
      else assert.ok(off - push <= B.TURN_SEC + EPS, h.cls + ' ' + e.skill + ' starts at ' + off + ' (pushed by ' + push + ')');
      if (e.end !== undefined) { casts++; const end = (e.end - start[cur]) / rate[cur]; assert.ok(e.end >= e.at - EPS && end < off + 2 * castOf(h, e.skill) + 2e-3 /* the stamps are rounded to 1 ms (battleStamp, 125) */, h.cls + ' ' + e.skill + ' ends at ' + end + ' start ' + off + ' cast ' + castOf(h, e.skill) + ' rate ' + rate[cur]); }
      prev[cur] = e;
    }
  }
  assert.ok(acts > 2000 && casts > 300 && seals < acts / 20, acts + ' / ' + casts + ' / ' + seals);
});

ok('a cast of X seconds: the effect comes X seconds after the start (Fireball, Frostbolt, Shadow Bolt on a dummy)', () => {
  for (const [cls, spec, skill] of [['mage', 'fire', 'fireball'], ['mage', 'frost', 'frostbolt'], ['warlock', 'destro', 'shadowbolt']]) {
    const { st, rows } = dummy(cls, spec, 30), h = st.heroes[0], X = B.castSeconds(h, skill);
    assert.ok(X >= 2, skill + ' ' + X);
    const at = rows.findIndex(r => r.e.t === 'cast' && r.e.skill === skill && !rows.slice(rows.indexOf(r) + 1).slice(0, 40).some(x => x.e.t === 'castEnd')), s = rows[at].e; /* a cast longer than the turn: its start event */
    near(s.end - s.at, X, skill + ' cast');
    const done = rows.findIndex((r, i) => i > at && r.e.t === 'skill' && r.e.skill === skill), hit = rows.slice(done + 1).find(r => r.e.t === 'dmg' && r.e.src === h.id && !r.e.dot);
    near(hit.e.at, s.end, skill + ' damage at the end of the cast');
  }
});

ok('channel ticks: each at its own second of the channel, every duration / ticks (Arcane Missiles, Blizzard, Mind Flay, Drain Life…)', () => {
  const seen = {}; let pushed = 0;
  for (const { st, rows } of battles) {
    const rate = {}, last = {}, over = {};
    rows.forEach((r, i) => {
      if (r.e.t === 'turn') { rate[r.e.id] = r.rate; over[r.e.id] = (last[r.e.id] || 0) - r.e.at > EPS; }
      const who = r.e.chan ? r.e.src : r.acted && (r.e.src === r.cur || r.e.id === r.cur) ? r.cur : null; if (who) last[who] = Math.max(last[who] || 0, r.e.at);
      const c = r.e; if (c.t !== 'chan') return;
      const h = st.heroes.find(x => x.id === c.id), endRow = rows.slice(i + 1).find(x => x.e.t === 'chanEnd' && x.e.id === c.id);
      if (!h || !endRow || endRow.e.cut || c.left < c.dur - EPS || Math.abs(rate[c.id] - 1) > 1e-9) return; /* whole channels of a hero at its own speed */
      if (over[c.id]) { pushed++; return; } /* the previous channel's tick was shown ahead in an enemy turn, then that enemy's hits cut the channel: the stamps of this turn start after that tick (heroSec, 125), the channel end is counted from the turn start */
      const n = B.chanTicks(h, c.skill);
      near(c.end - c.at, c.dur, c.skill + ' channel end');
      const ticks = [...new Set(rows.slice(i + 1, rows.indexOf(endRow)).filter(x => x.e.chan === c.skill && x.e.src === c.id).map(x => x.e.at))];
      if (ticks.length !== n) return; /* the target died: the rest of the ticks is gone */
      ticks.forEach((t, k) => near(t - c.at, (k + 1) * c.dur / n, c.skill + ' tick ' + (k + 1)));
      seen[c.skill] = (seen[c.skill] || 0) + 1;
    });
  }
  for (const k of ['missiles', 'blizzard', 'mindflay', 'drainlife']) assert.ok(seen[k] > 0, k + ' ' + JSON.stringify(seen));
});

ok('blows of enemies on the old skills and pet actions are stamped at the start of their own turn', () => {
  let n2 = 0;
  for (const { st, rows } of battles) {
    const start = {};
    for (const { e, cur, acted } of rows) {
      if (e.t === 'turn') start[e.id] = e.at;
      const u = cur && (st.enemies.find(x => x.id === cur) || (st.pets || []).find(x => x.id === cur));
      if (!u || u.foe || !acted || e.chan || e.src !== cur) continue; /* a Classic enemy acts second by second in its turn (165; test_enemy_skills_classic) */
      near(e.at, start[cur], u.name + ' ' + e.t); n2++;
    }
  }
  assert.ok(n2 > 800, String(n2)); /* sample size: only pets and the enemies of dw_nightwatch without Classic skills are left (Deadmines Classic since 2026-12-22) */
});

console.log(n + ' checks passed');
