'use strict';
// STAT-01 Э2б (docs/stat-01-design-2026-12-12.md, section 18): every hero spell with a Classic counterpart casts the highest Classic
// trainer rank of the hero's level — its own damage, healing, damage or healing over time, shield and mana cost; the game's
// multipliers and talents work from the rank's number. The class anchor spell (section 17) remains the power of everything without
// Classic numbers and the mana unit. Spirit restores mana before a turn only after a turn without spending (decision 8).
// Expected values are computed here from the rank data and the emulator rules, not read back from the engine.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const load = require('./lib_engine_load.cjs');
const B = load();
const C = B.classic;
const ROOT = path.join(__dirname, '..');
let n = 0; const ok = (name, f) => { f(); n++; console.log('ok', name); };
const near = (a, b, msg, eps) => assert.ok(Math.abs(a - b) < (eps || 1e-9), msg + ': ' + a + ' vs ' + b);
const SPELLS = B.CLASSIC_SPELLS, ANCHORS = B.CLASSIC_SPELL_ANCHORS, PARTS = B.CLASSIC_SPELL_PARTS;
const TIPS = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/data/classic-spell-tooltips.json'), 'utf8')).spells;
/* Э7: the hunter's, the warlock's and the mage's ranks also come from the class tooltips, the quest spells (Revive Pet) and the talent snapshot (build_hunter_spells). */
const readTips = f => JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/data', f), 'utf8')).spells;
const MORE_TIPS = Object.assign({}, readTips('classic-class-spell-tooltips.json'), readTips('classic-quest-spell-tooltips.json'), readTips('classic-holy-tooltips.json'));
['hunter', 'warlock', 'mage', 'rogue', 'druid'].forEach(c => JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/data/classic-' + c + '-talents.json'), 'utf8')).talents.forEach(t => t.ranks.forEach(r => { MORE_TIPS[String(r.spell)] = MORE_TIPS[String(r.spell)] || { text: r.text }; })));
const tipOf = id => (TIPS[String(id)] || MORE_TIPS[String(id)]).text;
B.ENCOUNTERS.__sr = { name: 'sr', place: 'sr', type: 'solo', size: 1, level: 10, enemies: ['riverpawRunt'] };
const battle = (hero, seed) => (B.ENCOUNTERS.__sr.level = hero.level, B.createBattle({ encounter: '__sr', level: hero.level, main: hero.cls, seed: seed || 7, party: [hero] }));
const amount = (x, l) => { if (!x.from) return x.base; const v = Math.round((x.base + x.perLevel * (Math.min(Math.max(l, x.from), x.to) - x.from)) * 1e6) / 1e6; return x.up ? Math.ceil(v) : Math.floor(v); };
const avg = (r, l) => (amount(r.min, l) + amount(r.max, l)) / 2;
const plain = t => t.replace(/<!--(?!ppl)[^>]*-->/g, '').replace(/\[\s*((?:<!--ppl[^>]*-->)?\d+)\s*\*\s*[()\s]*1[()\s]*\]/g, '$1').replace(/<!--ppl[^>]*-->/g, '');

ok('rank data: every game skill with mana has its Classic chain; trainer ranks in level order; numbers at the rank top are the ones Wowhead shows', () => {
  for (const k of Object.keys(B.SKILLS).filter(k => B.SKILLS[k].mana > 0 && !['consecrate', 'pjudgement'].includes(k))) assert.ok(SPELLS[k], k + ' has a Classic chain');
  for (const [skill, d] of Object.entries(SPELLS)) {
    assert.ok(d.ranks.length > 0, skill);
    d.ranks.forEach((r, i) => {
      if (i) assert.ok(r.level >= d.ranks[i - 1].level && r.rank > d.ranks[i - 1].rank, skill + ' ranks in order'); /* Печать праведности: ранги 1 и 2 — оба с 1 уровня */
      if (d.mode === 'resurrect') return; /* no tooltip text in the repository: test_dungeon_aid.cjs checks these against their own snapshot */
      const text = plain(tipOf(r.spell));
      assert.ok(r.mana > 0 || r.manaPct > 0 || !/\d+ Mana|% of base mana/.test(text), skill + ' rank ' + r.rank + ' cost');
      const top = r.direct && (r.direct.min.to || r.level);
      if (r.direct && d.mode !== 'judge') {
        const lo = amount(r.direct.min, 60), hi = amount(r.direct.max, 60);
        assert.ok(text.includes(lo === hi ? String(lo) : lo + ' to ' + hi), skill + ' rank ' + r.rank + ' direct ' + lo + '-' + hi + ' in ' + text.slice(0, 160));
      }
      if (r.over && !r.over.ticks) assert.ok(new RegExp('\\b' + (typeof r.over === 'number' ? r.over : amount(r.over, 60)) + '(?: [A-Za-z]+)*? over').test(text), skill + ' over in tooltip');
      if (r.absorb) assert.ok(new RegExp('[Aa]bsorb(?:ing|s)? ' + (typeof r.absorb === 'number' ? r.absorb : amount(r.absorb, 60)) + '\\b').test(text), skill + ' absorb in tooltip'); /* «absorbing N» (Слово силы: Щит), «Absorbs N» (Щит маны, защиты мага) */
      assert.ok(top === undefined || top >= 1);
    });
  }
  // Book ranks (AQ40 drops) are not trainer ranks: Fireball tops at rank 11, Greater Heal at 4, Holy Light at 8, Healing Touch at 10, Shadow Bolt at 9.
  assert.equal([SPELLS.fireball, SPELLS.greatheal, SPELLS.holylight, SPELLS.htouch, SPELLS.shadowbolt].map(d => d.ranks[d.ranks.length - 1].rank).join(), '11,4,8,10,9');
  // Seal of Righteousness rank 1 has no judgement; rank 2 (no spell_chain row of its own) is recovered from rank 3's prev_spell.
  assert.equal(JSON.stringify(SPELLS.jor.ranks.slice(0, 2).map(r => [r.rank, r.spell, r.level])), '[[2,21084,1],[3,20287,10]]');
});

ok('rank at a level: the highest trainer rank learned, the first rank below its level; amounts grow up to the rank top', () => {
  const fb = SPELLS.fireball.ranks;
  assert.equal(C.spellRank(fb, 1).rank, 1); assert.equal(C.spellRank(fb, 5).rank, 1); assert.equal(C.spellRank(fb, 6).rank, 2); assert.equal(C.spellRank(fb, 60).rank, 11);
  assert.equal(C.spellRank(SPELLS.deathcoil.ranks, 30).rank, 1, 'Death Coil (42) stands in at its first rank');
  assert.equal(C.rankAmount(fb[0].direct.min, 3), Math.floor(14 + 0.6 * 2)); assert.equal(C.rankAmount(fb[0].direct.min, 30), Math.floor(14 + 0.6 * 4)); assert.equal(C.rankAmount(fb[0].direct.max, 30), Math.ceil(22 + 0.6 * 4));
});

ok('game multipliers of the parts and anchors are the ones the AI casts with', () => {
  const src = f => fs.readFileSync(path.join(ROOT, 'src/scripts/script-05', f), 'utf8');
  const ai = src('150-hero-ai.js'), pr = src('225-priest-classic.js'), pal = src('227-paladin-classic.js');
  const has = (text, re, msg) => assert.ok(re.test(text), msg);
  const num = x => String(x).replace('.', '\\.');
  /* Э7: the druid casts in 223-druid-classic.js with the part of its skill, the whole rank (part 1). */
  const dr = src('223-druid-classic.js');
  for (const k of ['starfire', 'moonfire', 'wrath', 'hurricane']) assert.equal(PARTS[k].d, 1, k);
  has(dr, /hit\(main, t, P\[main\]\.d\)/, 'wrath and starfire'); has(dr, /hit\('moonfire', burn, P\.moonfire\.d\)/, 'moonfire'); has(dr, /hit\('hurricane', e, P\.hurricane\.d \* f/, 'hurricane: the part over the channel ticks');
  /* Э7: the mage casts in 226-mage-classic.js with the part of its skill (CLASSIC_SPELL_PARTS); burns over their Classic seconds. */
  const mg = src('226-mage-classic.js');
  for (const [k, m] of [['fireball', 1.3], ['frostbolt', 1.2], ['scorch', 0.8], ['fireblast', 1.6], ['frostnova', 0.3], ['arcexplosion', 0.9], ['pyroblast', 1], ['blastwave', 1]]) {
    has(mg, new RegExp("hit\\('" + k + "', \\w+, P\\." + k + "\\.d\\)"), k + ' cast with its part'); assert.equal(PARTS[k].d, m, k);
  }
  has(mg, /hit\(sl, e, P\[sl\]\.d\)/, 'cone of cold / blast wave in melee with their part'); assert.equal(PARTS.cone.d, 0.6);
  has(mg, /hit\('missiles', t, P\.missiles\.d \* f/, 'arcane missiles: the part over the channel ticks');
  has(mg, /kind: 'dot', mult: \(P\[s\] && P\[s\]\.o\) \|\| 1, sec: r\.dur/, 'mage burns: the whole over part across the rank duration'); assert.equal(PARTS.fireball.o, 0.9);
  /* Э7: the warlock casts in 229-warlock-classic.js with the part of its skill (CLASSIC_SPELL_PARTS), DoTs over their Classic seconds. */
  const wl = src('229-warlock-classic.js');
  for (const [k, m] of [['shadowbolt', 1.3], ['shadowburn', 1.8], ['conflag', 2.2], ['searing', 1.1], ['deathcoil', 1.0], ['immolate', 0.7], ['soulfire', 1]]) {
    has(wl, new RegExp("hit\\('" + k + "', \\w+, P\\." + k + "\\.d\\)"), k + ' cast with its part'); assert.equal(PARTS[k].d, m, k);
  }
  has(wl, /kind: 'dot', mult: \(P\[s\] && P\[s\]\.o\) \|\| 1, sec: r\.dur/, 'DoTs: the whole over part across the rank duration');
  assert.equal(PARTS.corruption.o, 1.5); near(PARTS.agony.o, 1.4, 'agony'); assert.equal(PARTS.immolate.o, 1.25);
  /* Э7: the hunter casts in 228-hunter-classic.js — Arcane Shot ×1.2 of its anchor part, Serpent Sting the whole rank over its 15 s (mult 1). */
  const hu = src('228-hunter-classic.js');
  has(hu, /use\(st, h, 'arcshot'\); shot\('arcshot', t, 1\.2,/, 'arcane shot 1.2'); assert.equal(PARTS.arcshot.d, 1.2);
  has(hu, /kind: 'dot', mult: 1, sec: r\.dur, dur: r\.dur, src: h\.id, skill: 'serpent'/, 'serpent: whole rank'); assert.equal(PARTS.serpent.o, 1); assert.equal(PARTS.serpent.d, undefined);
  has(dr, /mult: CLASSIC_SPELL_PARTS\.entangle\.o \* CLASSIC\.rankAmount\(r\.over, h\.level\)/, 'roots over their Classic seconds'); assert.equal(PARTS.entangle.o, 1);
  has(dr, /kind: 'dot', mult: P\[s\]\.o, sec: r\.dur/, 'moonfire and insect swarm: the whole over part across the rank duration'); assert.equal(PARTS.moonfire.o, 1); assert.equal(PARTS.insectswarm.o, 1);
  has(dr, /healOut\(s, x, h\.healPow \* P\[s\]\.h\)/, 'direct heals'); assert.equal(PARTS.regrowth.h, 1); assert.equal(PARTS.regrowth.o, 1); assert.equal(PARTS.rejuv.o, 1);
  assert.equal(PARTS.missiles.d, 2.0); /* Э7: the training mage casts with the mage AI too (226); missiles 2.0 over the ticks checked above */
  assert.equal(PARTS.htouch.h, 1.8); /* direct heals of the druid: healPow x P[s].h, checked above */
  for (const [k, m] of [['smiteh', '1.2'], ['mindblast', '1.7'], ['holyfire', '2.0']]) { has(pr, new RegExp("hit\\('" + k + "', t, " + num(m) + '\\)'), k); assert.equal(PARTS[k].d, Number(m)); }
  has(pr, /mult: CLASSIC_SPELL_PARTS\.holyfire\.o, sec: d, dur: d/, 'holy fire: the whole over part across the rank duration'); near(PARTS.holyfire.o, 2.4, 'holy fire');
  has(pr, /d = full \+ 3 \* \(T\.impswp \|\| 0\)[^\n]*mult: CLASSIC_SPELL_PARTS\.swp\.o \* d \/ full, sec: d, dur: d/, 'pain: the whole over part, Improved +3 s per rank'); assert.equal(PARTS.swp.o, 1.5);
  has(pr, /channel\(st, h, 'mindflay', function \(f\) \{ if \(t\.hp <= 0\) return false; hit\('mindflay', t, 1\.2 \* f[,)]/, 'mind flay 1.2 over the ticks'); near(PARTS.mindflay.d, 1.2, 'mind flay');
  has(pr, /channel\(st, h, 'starshards', function \(f\) \{ if \(t\.hp <= 0\) return false; hit\('starshards', t, 1\.5 \* f[,)]/, 'starshards 1.5 over the ticks'); assert.equal(PARTS.starshards.d, 1.5);
  has(pr, /healCast\('holynova', a, 0\.4\)[^\n]*hit\('holynova', e, 0\.5/, 'holy nova'); assert.equal(PARTS.holynova.h, 0.4); assert.equal(PARTS.holynova.d, 0.5);
  for (const [k, m] of [['lesserheal', 0.7], ['pheal', 1.2], ['greatheal', 1.6], ['flashheal', 0.9], ['prayer', 0.65]]) { has(pr, new RegExp("healCast\\('" + k + "', [ax], " + num(m) + "\\)|\\['" + k + "', " + num(m) + '\\]'), k); assert.equal(PARTS[k].h, m); }
  has(pr, /renew: 0\.55,/, 'renew 3 x 0.55'); near(PARTS.renew.o, 1.65, 'renew'); has(pr, /shield: 1\.9,/, 'shield 1.9'); assert.equal(PARTS.pws.a, 1.9);
  for (const [k, m, h] of [['holylight', '1.6', 1], ['flash', '0.85', 1], ['exorcism', '2.2'], ['hammer', '2.0'], ['holywrath', '1.2']]) { has(pal, new RegExp(k + ': ' + num(m) + ','), k); assert.equal(PARTS[k][h ? 'h' : 'd'], Number(m)); }
  has(pal, /hshockHeal: 1\.3, hshockDmg: 1\.4,/, 'holy shock'); assert.equal(PARTS.hshock.h, 1.3); assert.equal(PARTS.hshock.d, 1.4); has(pal, /mult: CLASSIC_SPELL_PARTS\.pconsecrate\.o, sec: d, dur: d/, 'consecration: the whole rank over 8 s'); near(PARTS.pconsecrate.o, 0.85, 'consecration'); assert.equal(PARTS.pconsecrate.d, undefined);
  has(pal, /jor: 1\.0,/, 'judgement of righteousness 1.0'); assert.equal(ANCHORS.paladin.dmg[0][1], 1.0);
  for (const a of Object.values(ANCHORS)) for (const list of [a.dmg, a.heal || []]) for (const x of list) assert.ok(B.SKILLS[x[2]] && B.SKILLS[x[2]].mana > 0, x[2] + ' has a game cost');
});

ok('each spell does its own rank: direct, over time, heal, shield; a part without a Classic counterpart shares the Classic number', () => {
  const unit = (h, k) => h.spellBook[k];
  const mage = battle({ cls: 'mage', spec: 'fire', level: 40, race: 'human' }).heroes[0], fb = C.spellRank(SPELLS.fireball.ranks, 40), fr = C.spellRank(SPELLS.frostbolt.ranks, 40);
  near(unit(mage, 'fireball').d.ref * 1.3, avg(fb.direct, 40), 'Fireball direct = rank');
  near(unit(mage, 'fireball').o.ref * 0.9, amount(fb.over, 40), 'Fireball burn = the rank\'s damage over time');
  near(unit(mage, 'frostbolt').d.ref * 1.2, avg(fr.direct, 40), 'Frostbolt = its own rank, not Fireball\'s');
  const am = C.spellRank(SPELLS.missiles.ranks, 40); near(unit(mage, 'missiles').d.ref * 2.0, amount(am.over, 40) * am.over.ticks, 'Arcane Missiles: five game hits share the channel total');
  const ib = C.spellRank(SPELLS.icebarrier.ranks, 40); near(unit(mage, 'icebarrier').a.ref, amount(ib.absorb, 40), 'Ice Barrier absorbs its rank');
  const hunter = battle({ cls: 'hunter', spec: 'surv', level: 30, race: 'dwarf' }).heroes[0], ss = C.spellRank(SPELLS.serpent.ranks, 30);
  near(unit(hunter, 'serpent').o.ref, amount(ss.over, 30), 'Serpent Sting: the whole Classic poison over 15 s (Э7: no game hit)');
  const pri = battle({ cls: 'priest', spec: 'holy', level: 30, race: 'human' }).heroes[0];
  for (const [k, part, m] of [['renew', 'o', 1.65], ['flashheal', 'h', 0.9], ['pheal', 'h', 1.2], ['pws', 'a', 1.9], ['swp', 'o', 1.5]]) {
    const r = C.spellRank(SPELLS[k].ranks, 30), want = part === 'h' ? avg(r.direct, 30) : part === 'a' ? amount(r.absorb, 30) : amount(r.over, 30);
    near(unit(pri, k)[part].ref * m, want, 'priest ' + k);
  }
  const nova = C.spellRank(SPELLS.holynova.ranks, 30); near(unit(pri, 'holynova').h.ref * 0.4, avg(nova.heal, 30), 'Holy Nova heal'); near(unit(pri, 'holynova').d.ref * 0.5, avg(nova.direct, 30), 'Holy Nova damage');
  const dru = battle({ cls: 'druid', spec: 'resto', level: 30, race: 'nelf' }).heroes[0], rg = C.spellRank(SPELLS.regrowth.ranks, 30);
  near(unit(dru, 'regrowth').h.ref, avg(rg.direct, 30), 'Regrowth heal'); near(unit(dru, 'regrowth').o.ref, amount(rg.over, 30), 'Regrowth over time');
});

ok('in a fight: a spell hits within its own rank, a dot ticks its rank, the cost is the rank\'s', () => {
  const st = battle({ cls: 'mage', spec: 'frost', level: 30, race: 'human' }), h = st.heroes[0], e = st.enemies[0];
  st.test = { mode: 'none' }; st.series = []; h.wt = null; /* без расы и талантов: только ранг */ e.maxHp = e.hp = 1e9; e.resist = {}; h.effects = []; e.effects = [];
  const fr = C.spellRank(SPELLS.frostbolt.ranks, 30), lo = amount(fr.direct.min, 30), hi = amount(fr.direct.max, 30);
  for (let i = 0; i < 40; i++) { h.curSkill = 'frostbolt'; const d = B.creatureSchools.damage(st, h, e, 1.2, { type: 'magic', noCrit: true }); assert.ok(d >= Math.round(lo) - 1 && d <= Math.round(hi) + 1, 'Frostbolt ' + d + ' within ' + lo + '-' + hi); }
  const wl = battle({ cls: 'warlock', spec: 'aff', level: 30, race: 'human' }), w = wl.heroes[0], t = wl.enemies[0];
  wl.test = { mode: 'none' }; wl.series = []; w.wt = null; t.maxHp = t.hp = 1e9; t.resist = {}; t.effects = [];
  const co = C.spellRank(SPELLS.corruption.ranks, 30), tick = B.creatureSchools.damage(wl, w, t, 0.3, { type: 'magic', dot: true, noCrit: true, skill: 'corruption' });
  near(tick, Math.round(amount(co.over, 30) / 5), 'Corruption tick = rank total / 5', 1.01);
  const pr = battle({ cls: 'priest', spec: 'holy', level: 30, race: 'human' }), p = pr.heroes[0];
  const fh = C.spellRank(SPELLS.flashheal.ranks, 30);
  assert.equal(B.manaCostOf(p, 'flashheal'), fh.mana * p.manaUnit, 'Flash Heal costs its rank');
  assert.equal(B.manaCostOf(p, 'smiteh'), C.spellRank(SPELLS.smiteh.ranks, 30).mana * p.manaUnit, 'Smite costs its rank');
  const k = C.spellRank(SPELLS.dispelmagic.ranks, 30); near(B.manaCostOf(p, 'dispelmagic'), k.manaPct / 100 * C.mana('priest', 30, 0) * p.manaUnit, 'a percent cost of base mana');
});

ok('mana: the Classic pool in units of game costs — the anchor skill costs its Classic share; spell crit from intellect', () => {
  for (const [cls, spec, role, l] of [['mage', 'fire', 'dmg', 1], ['mage', 'arcane', 'dmg', 44], ['priest', 'holy', 'heal', 20], ['priest', 'shadow', 'dmg', 20], ['paladin', 'holy', 'heal', 38], ['druid', 'resto', 'heal', 12]]) {
    const race = cls === 'druid' ? 'nelf' : 'human', st = battle({ cls, spec, level: l, race, statBonuses: { intellect: 7, spirit: 5 } }), h = st.heroes[0];
    const ai = h.effects.find(f => f.kind === 'arcint'); /* Э7: Arcane Intellect of the mage (Classic rank) adds to Intellect: pool and crit */
    const b = C.baseStats(h.classic.race, cls, l), mark = h.effects.some(f => f.kind === 'motw') ? C.spellRank(SPELLS.motw.ranks, l).stats || 0 : 0, /* Э7: Mark of the Wild adds to every attribute */
      int = b.int + 7 + (ai ? ai.amt : 0) + mark, spi = (race === 'human' ? Math.floor((b.spi + 5) * 1.05) : b.spi + 5) + mark /* The Human Spirit 20598: +5% */, sp = B.classicSpells(cls, role === 'heal' ? 'heal' : 'dd', l);
    const anchor = role === 'heal' ? sp.heal : sp.dmg;
    const T = h.wt || {}, divine = 1 + 0.02 * (T.divintellect || 0) /* Божественный интеллект: интеллект +2% за очко */, talent = 1 + 0.02 * (T.mentalstrength || 0) + 0.02 * (T.arcmind || 0); /* Сила разума: +2% маны за очко, как в Classic */
    const pool = Math.round(Math.round(C.mana(cls, l, int * divine) * anchor.gameMana / anchor.mana) * talent);
    assert.ok(Math.abs(h.maxMana - pool) <= (ai || mark || divine > 1 ? 1 : 0), cls + ' ' + spec + ' pool ' + h.maxMana + ' vs ' + pool); /* Arcane Intellect adds its own rounded share */
    const share = anchor.gameMana * talent / h.maxMana, classicShare = anchor.mana / C.mana(cls, l, int * divine);
    assert.ok(Math.abs(share - classicShare) < 0.02, cls + ' anchor costs its Classic share: ' + share + ' vs ' + classicShare);
    near(h.spiritMana, C.spiritManaPerTurn(cls, spi) * anchor.gameMana / anchor.mana, cls + ' spirit mana per turn');
    near(h.spellCrit, C.spellCrit(cls, l, int * divine) / 100, cls + ' spell crit from intellect', 1e-6); /* Э7: Arcane Instability adds its crit on the cast (mageCritBonus), the old invented arcane +3% is gone */
  }
});

ok('spirit before a turn (decision 8, the five-second rule): full when nothing was spent for five seconds, the talent share before that', () => {
  const h = battle({ cls: 'priest', spec: 'holy', level: 30, race: 'human' }).heroes[0];
  h.castRegen = 0; h.manaAgo = 5 + B.TURN_SEC;
  near(B.manaRegenOf(h), h.spiritMana, 'no spending: full spirit mana');
  h.manaAgo = 5 + B.TURN_SEC / 2; near(B.manaRegenOf(h), h.spiritMana / 2, 'the five seconds ended in the middle of the turn');
  h.manaAgo = 5;
  near(B.manaRegenOf(h), 0, 'spent: nothing without talents');
  h.castRegen = 0.15;
  near(B.manaRegenOf(h), h.spiritMana * 0.15, 'Meditation 3/3: 15% while casting');
  const core = fs.readFileSync(path.join(ROOT, 'src/scripts/script-05/120-battle-core.js'), 'utf8');
  assert.ok(/u\.mana = Math\.min\(u\.maxMana, u\.mana \+ manaRegenOf\(u\)\);/.test(core), 'the turn start brings it');
});

ok('spell power coefficients (Classic 1.12): cast/3.5, duration/15, hybrids split, area a third, below 20 a penalty', () => {
  const P = { dmg: 100, heal: 100 }, gain = (cls, sk, part, l) => (B.spellParts(cls, sk, l || 60, P)[part].ref - B.spellParts(cls, sk, l || 60)[part].ref) * B.CLASSIC_SPELL_PARTS[sk][part];
  near(gain('mage', 'frostbolt', 'd'), 100 * 3 / 3.5, 'Frostbolt 3 s', 1e-6);
  near(gain('priest', 'swp', 'o'), 100 * 18 / 15, 'Shadow Word: Pain 18 s', 1e-6);
  near(gain('warlock', 'immolate', 'd') + gain('warlock', 'immolate', 'o'), 100 * (Math.pow(2 / 3.5, 2) + 1) / (2 / 3.5 + 1), 'Immolate 0.21 + 0.64', 1e-6);
  near(gain('mage', 'arcexplosion', 'd'), 100 * 1.5 / 3.5 / 3, 'Arcane Explosion: a third', 1e-6);
  const r8 = C.spellRank(B.CLASSIC_SPELLS.frostbolt.ranks, 8);
  near(gain('mage', 'frostbolt', 'd', 8), 100 * Math.min(Math.max(r8.cast, 1.5), 3.5) / 3.5 * (1 - (20 - r8.level) * 0.0375), 'rank below 20: 3.75% less per level', 1e-6);
  near(gain('priest', 'pws', 'a'), 10, 'Power Word: Shield 0.1 of healing power', 1e-6);
});

console.log('Spell ranks passed: ' + n + ' groups');
