'use strict';
// STAT-01 turn budget (owner 2026-12-13, docs/stat-01-design-2026-12-12.md section 23) on the turns of the live battle (owner 2026-12-25): a hero turn is B.TURN_SEC of Classic time, a round is 6 s.
// A cast that does not fit goes on through the next turns (B.casting).
// A spell costs its Classic cast time, an instant the 1.5 s global cooldown (1 s for energy skills); Heroic Strike, Cleave, Maul and
// Raptor Strike wait for the next swing and spend no time; Classic cooldowns run on the turn clock in seconds; energy +20 per 2 s,
// rage by the Classic 1.12 formula (MaNGOS Zero Player::RewardRage); all heroes act at speed 100; no free healer heal; DoT classes
// spread their DoT to enemies that live long enough.
const assert = require('node:assert/strict');
const B = require('./lib_engine_load.cjs')();
const { green } = require('./lib_green_outfit.cjs');
let n = 0; const ok = (name, f) => { f(); n++; console.log('ok', name); };
const battle = (party, enc, seed) => B.createBattle({ encounter: enc || 'daily_wf_coast', level: party[0].level, seed: seed || 7, party: green(party) });
const hero = (cls, spec, level, enc) => { const st = battle([{ cls, spec, level, main: true }], enc); st.enemies.forEach(e => { e.hp = e.maxHp = 1e6; }); return { st, h: st.heroes[0] }; };
const near = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-9, m + ': ' + a + ' vs ' + b);

ok('time of an action: Classic cast time, 1.5 s GCD for an instant, 1 s for energy, nothing for next-swing and off-GCD skills', () => {
  const mage = hero('mage', 'fire', 30).h;
  assert.equal(B.actionSeconds(mage, 'fireball'), 3.5, 'Fireball rank 6: 3.5 s');
  assert.equal(B.actionSeconds(mage, 'fireblast'), 1.5, 'Fire Blast: instant, GCD');
  const rogue = hero('rogue', 'combat', 20).h;
  assert.equal(B.actionSeconds(rogue, 'sinister'), 1, 'energy skill: 1 s GCD');
  const war = hero('warrior', 'arms', 20).h;
  for (const s of ['heroicstrike', 'cleave', 'bloodrage']) assert.equal(B.actionSeconds(war, s), 0, s);
  assert.equal(B.actionSeconds(hero('priest', 'disc', 30).h, 'innerfocus'), 0, 'Inner Focus is off the GCD');
});

ok('cooldowns on the turn clock: Fire Blast (8 s) used at 0 s is ready 8 s later; talent cuts are Classic seconds', () => {
  const { st, h } = hero('mage', 'fire', 30);
  h.inTurn = true; h.clock = 0; h.cd = {}; h.mana = h.maxMana;
  assert.notEqual(B.use(st, h, 'fireblast'), false);
  near(h.clock, 1.5, 'clock after an instant'); near(h.cd.fireblast * B.TURN_SEC, 6.5, 'cooldown left after the GCD');
  near(B.cdTurns(h, 'fireblast'), 8 / B.TURN_SEC, 'Classic 8 s in turns');
  B.cdCut(h, 'fireblast', 2); near(h.cd.fireblast * B.TURN_SEC, 4.5, 'a 2 s cut');
});

ok('energy 20 per 2 s = 20 a turn; rage by the Classic formula (7.5 x damage / conversion dealt, 2.5 x taken, Berserker Rage x1.3)', () => {
  assert.equal(B.ENERGY_CFG.regen, 20 * B.TURN_SEC / 2);
  assert.equal(B.RAGE_CFG.autoFactor, 7.5); assert.equal(B.RAGE_CFG.takenFactor, 2.5); assert.equal(B.RAGE_CFG.berserkTaken, 1.3);
  near(B.rageConversion(60), 0.0091107836 * 3600 + 3.225598133 * 60 + 4.2652911, 'conversion at 60');
});

ok('all heroes act at speed 100 (night elf: Quickness is +1% dodge, not speed)', () => {
  for (const race of ['human', 'dwarf', 'nelf', 'gnome']) {
    const st = battle([{ cls: 'rogue', spec: 'combat', level: 20, main: true, race }, { cls: 'mage', spec: 'fire', level: 20, race: race === 'dwarf' ? 'human' : race }]);
    st.heroes.filter(h => !h.pet).forEach(h => assert.equal(h.spd, 100, race + ' ' + h.cls));
  }
});

ok('a cast lasts its Classic seconds over the turns, blows only lengthen it; the global cooldown is carried into the next turn; no free healer heal', () => {
  assert.equal(B.HEALAUTO, undefined);
  const { st, h } = hero('mage', 'fire', 30);
  h.hp = h.maxHp = 1e6; h.mana = h.maxMana = 1e6;
  let on = null, casts = 0, exact = 0, debt = 0;
  for (let i = 0; i < 240 / B.TURN_SEC && !st.over; i++) {
    for (const e of B.step(st)) {
      if (e.t === 'cast' && e.id === h.id) on = { skill: e.skill, at: e.at, secs: B.castSeconds(h, e.skill) };
      if (e.t === 'castEnd' && e.id === h.id) on = null;
      if (e.t === 'skill' && e.src === h.id && e.held) {
        assert.ok(on && on.skill === e.skill, 'the end of a cast has its start: ' + e.skill); const secs = e.at - on.at; casts++;
        assert.ok(secs >= on.secs - 2e-3, e.skill + ' in ' + secs + ' s'); if (Math.abs(secs - on.secs) < 2e-3) exact++; on = null;
      }
    }
    if ((h.debt || 0) > 0) debt++;
  }
  assert.ok(casts >= 5, 'casts: ' + casts); assert.ok(exact >= 1, 'casts without a delay: ' + exact); assert.ok(debt >= 1, 'turns ending in debt: ' + debt);
});

ok('Heroic Strike waits for the next swing: the warrior still has time for an instant in the same turn', () => {
  const { st, h } = hero('warrior', 'arms', 20);
  h.inTurn = true; h.clock = 0; h.cd = {}; h.rage = 100; h.swingNow = true; /* the moment of the swing */
  B.use(st, h, 'heroicstrike'); h.swingNow = false; near(h.clock, 0, 'no time spent');
  B.ENCOUNTERS.__one = { name: 'one', place: 'test', type: 'solo', size: 1, level: 20, enemies: ['skeletalHorror'] };
  const sw = hero('warrior', 'arms', 20, '__one'), every = B.autoSwingSec(sw.h); sw.h.maxHp = sw.h.hp = 1e7; sw.h.parryBase = 0; /* a parry hastens the swing */ let last = -1, strikes = 0;
  for (let i = 0; i < 400 / B.TURN_SEC; i++) { sw.h.rage = 100; const ev = B.step(sw.st), hs = ev.filter(e => e.t === 'skill' && e.skill === 'heroicstrike'), au = ev.filter(e => e.t === 'auto' && e.src === sw.h.id); strikes += hs.length; for (const e of hs) { assert.ok(!au.some(a => Math.abs(a.at - e.at) < 1e-3), 'instead of the white blow, not with it'); last = e.at; } }
  assert.ok(strikes > 10 && strikes <= last / every + 1, 'once a swing: ' + strikes + ' in ' + last + ' s');
});

ok('multi-DoT: a warlock puts Corruption on a second enemy that lives long enough, a healer only on the party target', () => {
  const st = battle([{ cls: 'warlock', spec: 'aff', level: 20, main: true }, { cls: 'priest', spec: 'holy', level: 20 }], 'daily_wf_coast');
  const [w, p] = st.heroes; const foes = st.enemies.filter(e => e.hp > 0);
  assert.ok(foes.length >= 2, 'two enemies');
  foes.forEach(e => { e.hp = e.maxHp = 1e5; });
  const first = B.dotTarget(st, w, 'Порча', 5); assert.ok(first);
  first.effects.push({ kind: 'dot', src: w.id, name: 'Порча', turns: 5, mult: 0.3 });
  const second = B.dotTarget(st, w, 'Порча', 5); assert.ok(second && second !== first, 'a second enemy');
  p.role = 'heal'; first.effects.push({ kind: 'dot', src: p.id, name: 'Слово Тьмы: Боль', turns: 3, mult: 0.5 });
  assert.equal(B.dotTarget(st, p, 'Слово Тьмы: Боль', 3), null, 'a healer does not spread DoTs');
});

ok('the interface reads the cooldown the fight counts (skillCooldown = cdTurns): Classic seconds, or game turns without a Classic number', () => {
  const { h } = hero('mage', 'fire', 40);
  for (const s of ['fireblast', 'combustion', 'fireball', 'frostnova']) near(B.skillCooldown(s).sec / B.TURN_SEC, B.cdTurns(h, s), s);
  const cd = s => JSON.stringify(B.skillCooldown(s)); /* object from the engine's vm realm */
  assert.equal(cd('combustion'), '{"sec":180}'); assert.equal(cd('fireball'), '{"sec":0}');
  /* Х16: rage and energy abilities on Classic seconds (classic-cooldowns.json from Wowhead Classic tooltips) */
  assert.equal(cd('sinister'), '{"sec":0}', 'Sinister Strike: no cooldown'); assert.equal(cd('mortal'), '{"sec":6}'); assert.equal(cd('whirlwind'), '{"sec":10}');
  assert.equal(cd('deathwish'), '{"sec":180}'); assert.equal(cd('roar'), '{"sec":10}', 'Growl');
  assert.equal(cd('kick'), JSON.stringify({ sec: 10 }), 'Kick: Classic seconds (rogue 1.12)');
  assert.equal(B.actionSeconds(hero('warrior', 'arms', 30).h, 'slam'), 1.5, 'Slam: 1.5 s cast');
  const src = ['100-icons-registry', '180-battle-start', '230-battle-cards', '250-create-select', '340-skill-book'].map(f => require('fs').readFileSync(__dirname + '/../src/scripts/script-06/' + f + '.js', 'utf8')).join('\n');
  assert.equal(src.split('cdTxt(d.cd').length - 1, 1, 'SKILLS-style turns text only for enemy skills (battle card)');
  const ui = require('./lib_engine_load.cjs').readSource(require('path').resolve(__dirname, '../src/scripts/script-06.txt'));
  new (require('vm').Script)(ui, { filename: 'script-06' }); /* the interface script still parses */
});

ok('a hero waits within the turn for a cooldown that comes off before its end (owner card А) and then uses it', () => {
  B.ENCOUNTERS.__wait = { name: 'wait', place: 'test', type: 'solo', size: 1, level: 20, enemies: ['skeletalHorror'] }; /* a melee foe: no root */
  const { st, h } = hero('rogue', 'combat', 20, '__wait');
  h.skills = ['sinister']; h.effects = h.effects.filter(f => f.kind !== 'hidden'); /* only the ability on cooldown, already out of stealth (rogue 1.12) */
  let seen = false;
  for (let i = 0; i < 12 && !seen; i++) {
    h.cd = { sinister: 0.5 }; h.energy = 100; h.cp = 0; const w = h.stats.waitSec || 0;
    const ev = B.step(st); if (!ev.some(e => e.t === 'turn' && e.id === h.id)) continue;
    seen = true;
    assert.ok(ev.some(e => e.t === 'skill' && e.src === h.id && e.skill === 'sinister'), 'Sinister Strike used in the same turn');
    near(h.stats.waitSec - w, B.TURN_SEC / 2, 'waited half a turn');
  }
  assert.ok(seen, 'the rogue had a turn');
  h.inTurn = true; h.clock = B.TURN_SEC * 0.75; h.cd = { sinister: 0.5 };
  assert.equal(B.cdWait(h), 0, 'no wait past the end of the turn');
  h.cd = {}; h.clock = 0; h.energy = 30; h.energyT = 2 - B.TURN_SEC / 2; h.wantEnergy = 45; assert.equal(B.cdWait(h), B.TURN_SEC / 2, 'without the energy — until the tick that brings it (+20 every 2 s, rogue 1.12)');
  h.energy = 10; assert.equal(B.cdWait(h), 0, 'not past the end of the turn');
});

ok('paladin blessings at the start of a fight take no turn time (owner card Б): white swings and the turn stay', () => {
  B.ENCOUNTERS.__bless = { name: 'bless', place: 'test', type: 'group', size: 5, level: 20, enemies: ['skeletalHorror', 'skeletalHorror'] }; /* melee foes: no root on the paladin */
  const st = battle([{ cls: 'paladin', spec: 'prot', level: 20, main: true }, { cls: 'warrior', spec: 'arms', level: 20 }, { cls: 'priest', spec: 'holy', level: 20 }, { cls: 'mage', spec: 'fire', level: 20 }, { cls: 'rogue', spec: 'combat', level: 20 }], '__bless');
  st.enemies.forEach(e => { e.hp = e.maxHp = 1e6; });
  const p = st.heroes[0]; let ev = [];
  for (let i = 0; i < 20; i++) { ev = B.step(st); if (ev.some(e => e.t === 'turn' && e.id === p.id)) break; }
  assert.ok(ev.some(e => e.t === 'skill' && e.src === p.id && /^b(might|wisdom|kings|salv|light|sanct)$/.test(e.skill)), 'blessings on the first turn');
  assert.ok(ev.some(e => e.t === 'auto' && e.src === p.id), 'white swings in the same turn');
  const own = ev.filter(e => e.t === 'skill' && e.src === p.id && !/^b(might|wisdom|kings|salv|light|sanct)$/.test(e.skill)).length;
  assert.ok((p.actSec || 0) <= own * 1.5 + 1e-9, 'the time went to the other spells: ' + p.actSec + ' s for ' + own);
});

ok('bear tank (druid 1.12, 221): no Healing Touch with a healer in the party (stays in bear form), solo it leaves the form to heal; Maul when Swipe is short of rage', () => {
  B.ENCOUNTERS.__bear = { name: 'bear', place: 'test', type: 'group', size: 2, level: 30, enemies: ['skeletalHorror', 'skeletalHorror'] };
  const turnOf = (st, h, prep) => { for (let i = 0; i < 20; i++) { prep(); const ev = B.step(st); if (ev.some(e => e.t === 'turn' && e.id === h.id)) return ev; } throw new Error('no turn'); };
  const grp = battle([{ cls: 'druid', spec: 'bear', level: 30, main: true }, { cls: 'priest', spec: 'holy', level: 30 }], '__bear');
  grp.enemies.forEach(e => { e.hp = e.maxHp = 1e6; });
  const b = grp.heroes[0];
  const ev = turnOf(grp, b, () => { b.hp = Math.round(b.maxHp * 0.2); b.cd = {}; });
  const mine = ev.filter(e => e.t === 'skill' && e.src === b.id).map(e => e.skill);
  assert.ok(!mine.includes('htouch'), 'no Healing Touch with a healer: ' + mine);
  const ev3 = turnOf(grp, b, () => { b.hp = b.maxHp; b.rage = B.RAGE_COST.maul; b.debt = b.swingAt = 0; /* the moment of a swing */ b.cd = { bearenrage: 9, demoroar: 9 }; b.lastMainRageSkill = 'maul'; grp.enemies.forEach(e => { e.aggro = b.id; }); });
  const m3 = ev3.filter(e => e.t === 'skill' && e.src === b.id).map(e => e.skill);
  assert.ok(m3.includes('maul') && !m3.includes('swipe'), 'Maul with rage short of Swipe: ' + m3);
  const solo = battle([{ cls: 'druid', spec: 'bear', level: 30, main: true }], '__bear');
  solo.enemies.forEach(e => { e.hp = e.maxHp = 1e6; e.atk = 1; });
  const s1 = solo.heroes[0];
  const low = () => { s1.hp = Math.round(s1.maxHp * 0.2); s1.cd = {}; }, ev2 = []; for (let i = 0; i < 6 / B.TURN_SEC; i++) ev2.push(...turnOf(solo, s1, low)); /* 6 s: a 3.5 s cast fits */
  assert.ok(ev2.some(e => e.t === 'skill' && e.src === s1.id && e.skill === 'htouch'), 'solo bear heals itself');
});

ok('channels tick over their time (owner cards Г and Х18 а): Hurricane from 0.5 s ticks in the enemy turns and the next turns; hits cut it; a dead target frees the hero', () => {
  B.ENCOUNTERS.__chan = { name: 'chan', place: 'test', type: 'group', size: 5, level: 40, enemies: ['skeletalHorror', 'skeletalHorror', 'skeletalHorror'] };
  const start = (cls, spec, skill, at) => {
    const { st, h } = hero(cls, spec, 40, '__chan'); st.events = [];
    h.inTurn = true; h.clock = at; h.cd = {}; h.mana = h.maxMana; h.pushNow = 0;
    const ticks = []; assert.notEqual(B.use(st, h, skill), false, skill);
    B.channel(st, h, skill, f => { ticks.push(f); }); return { st, h, ticks };
  };
  const next = (st, h) => { B.heroClockStart(st, h); const full = h.clock; B.heroClockEnd(h); for (const e of st.enemies) B.chanGap(st, e); return full; };
  const AT = B.TURN_SEC / 2, { st, h, ticks } = start('druid', 'balance', 'hurricane', AT), done = k => Math.max(0, Math.min(10, Math.floor(k * B.TURN_SEC - AT + 1e-9)));
  assert.equal(B.castSeconds(h, 'hurricane'), 10);
  assert.ok(st.events.some(e => e.t === 'chan' && e.skill === 'hurricane' && e.dur === 10), 'chan event with the channel time');
  B.heroClockEnd(h); assert.equal(ticks.length, done(1), 'ticks inside the turn'); near(h.debt, AT + 10 - B.TURN_SEC, 'the rest of the channel is the debt of the next turns');
  for (const e of st.enemies) B.chanGap(st, e);
  assert.equal(ticks.length, done(1), 'no ticks in the turns of the others: every tick comes in the hero turn at its own second');
  const all = Math.floor((AT + 10) / B.TURN_SEC); st.events = [];
  for (let k = 2; k <= all; k++) { assert.ok(next(st, h) >= B.TURN_SEC - 1e-9, 'the whole turn is channelled'); assert.equal(ticks.length, done(k), 'ticks after turn ' + k); near(h.debt, AT + 10 - k * B.TURN_SEC, 'debt after turn ' + k); }
  B.heroClockStart(st, h);
  assert.equal(ticks.length, 10, 'all ten ticks'); near(ticks[0], 0.1, 'a tick is a tenth'); assert.ok(st.events.some(e => e.t === 'chanEnd' && !e.cut), 'chanEnd'); assert.equal(h.chan, null);
  near(h.clock, AT, 'the hero acts after the channel ends');

  const p = start('druid', 'balance', 'hurricane', 0);
  B.heroClockEnd(p.h); near(p.h.debt, 10 - B.TURN_SEC, 'debt');
  p.h.pushback = 2; p.st.events = []; B.chanGap(p.st, p.st.enemies[0]);
  near(p.h.debt, 10 - B.TURN_SEC - 1.8, 'two hits cut 1.0 + 0.8 s'); for (const e of p.st.enemies.slice(1)) B.chanGap(p.st, e);
  for (let i = 0; i < 12 / B.TURN_SEC && p.h.chan; i++) next(p.st, p.h);
  assert.equal(p.ticks.length, 8, 'the cut channel loses its last ticks'); assert.ok(p.st.events.some(e => e.t === 'chanEnd' && e.cut), 'cut chanEnd'); assert.equal(p.h.pushNow, 0, 'the hits do not also delay the next cast');

  const m = (() => { const { st, h } = hero('priest', 'shadow', 40, '__chan'); h.inTurn = true; h.clock = 0; h.cd = {}; h.mana = h.maxMana; B.use(st, h, 'mindflay'); let k = 0, turns = 0; B.channel(st, h, 'mindflay', () => (++k === 1 ? undefined : false)); while (h.chan && turns++ < 20) { B.heroClockEnd(h); B.heroClockStart(st, h); } return { h, k, secs: turns * B.TURN_SEC + h.clock }; })();
  assert.equal(m.k, 2, 'Mind Flay stops when its target is gone'); near(m.secs, 2, 'the hero gets the rest of the channel back');
});

ok('a fight that ends in another unit turn closes the hero channel (review 2026-12-14: the green bar stayed on the «Победа» screen)', () => {
  // Mage 20 Frost (Blizzard, an 8 s channel: Э7 mage 1.12) with a Protection warrior companion against three murlocs: the companion kills
  // the last enemy while the blizzard still ticks into the other turns. The engine must close the channel when the fight ends.
  // While the channel runs the enemies have one health in the companions' turns and full health in the mage's, so that a companion strikes last.
  B.ENCOUNTERS.__chanEnd = { name: 'chan end', place: 'test', type: 'group', size: 3, level: 20, enemies: ['murloc', 'murloc', 'murloc'] };
  let covered = 0;
  for (let s = 0; s < 120; s++) {
    const st = B.createBattle({ encounter: '__chanEnd', level: 20, seed: s * 7919 + 13, party: green([{ cls: 'mage', spec: 'frost', level: 20, main: true }, { cls: 'warrior', spec: 'prot', level: 20 }, { cls: 'warrior', spec: 'arms', level: 20 }]) });
    const mage = st.heroes[0]; let g = 0, last = [];
    mage.maxMana = mage.mana = 1e5; /* keep it casting */
    mage.skills = mage.skills.filter(x => x !== 'polymorph'); /* Превращение (Э7 маг ч. 2) закрыло бы площадь — здесь проверяется канал Снежной бури */
    while (!st.over && g++ < 20000) { last = B.step(st); const id = (last.find(e => e.t === 'turn') || {}).id; if (mage.chan) st.enemies.forEach(e => { if (e.hp > 0) e.hp = id === mage.id || id === st.heroes[1].id ? 1 : e.maxHp; }); }
    assert.equal(mage.chan, null, 'seed ' + s + ': no channel after the end'); assert.equal(B.chanState(mage), null, 'seed ' + s + ': no channel bar');
    const turn = last.find(e => e.t === 'turn');
    if (st.result === 'win' && turn && turn.id !== mage.id && last.some(e => e.t === 'chanEnd' && e.id === mage.id && e.cut)) covered++; /* ended in the companion's or an enemy's turn mid-channel */
  }
  assert.ok(covered > 0, 'the seeds include a fight that ends during the channel');
  delete B.ENCOUNTERS.__chanEnd;
});

console.log('turn budget passed:', n);
