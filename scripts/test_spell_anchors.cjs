'use strict';
// STAT-01 Э2б (docs/stat-01-design-2026-12-12.md, section 17): a hero's spells and heals go through the class's anchor spell —
// the anchor skill hits (heals) for exactly the highest Classic trainer rank of the hero's level, other spells keep the game's
// ratio of multipliers to it; mana is the Classic pool in units of the game's costs; spirit restores mana before a turn only
// after a turn without spending (decision 8). Expected values are computed here from the rank data and the emulator rules.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const load = require('./lib_engine_load.cjs');
const B = load();
const C = B.classic;
const ROOT = path.join(__dirname, '..');
let n = 0; const ok = (name, f) => { f(); n++; console.log('ok', name); };
const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-9, msg + ': ' + a + ' vs ' + b);
const SPELLS = B.CLASSIC_SPELLS, ANCHORS = B.CLASSIC_SPELL_ANCHORS;
const TIPS = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/data/classic-spell-tooltips.json'), 'utf8')).spells;
B.ENCOUNTERS.__sa = { name: 'sa', place: 'sa', type: 'solo', size: 1, level: 10, enemies: ['gnollRunt'] };
const battle = (hero, seed) => (B.ENCOUNTERS.__sa.level = hero.level, B.createBattle({ encounter: '__sa', level: hero.level, main: hero.cls, seed: seed || 7, party: [hero] }));
const amount = (x, l) => { if (!x.from) return x.base; const v = Math.round((x.base + x.perLevel * (Math.min(Math.max(l, x.from), x.to) - x.from)) * 1e6) / 1e6; return x.up ? Math.ceil(v) : Math.floor(v); };

ok('rank data: trainer ranks in level order, amounts at level 60 equal the numbers Wowhead shows', () => {
  for (const [skill, d] of Object.entries(SPELLS)) {
    assert.ok(d.ranks.length > 0, skill);
    d.ranks.forEach((r, i) => {
      if (i) assert.ok(r.level > d.ranks[i - 1].level && r.rank > d.ranks[i - 1].rank, skill + ' ranks in order');
      const shown = [...TIPS[String(r.spell)].text.matchAll(/(?:<!--ppl\d+:\d+:\d+:\d+:\d+(?::1)?-->)?(\d+)/g)];
      assert.ok(r.mana > 0 && r.level >= 1 && r.level <= 60, skill + ' rank ' + r.rank);
      const want = [amount(r.min, 60), amount(r.max, 60)];
      const text = TIPS[String(r.spell)].text;
      const m = skill === 'jor' ? text.split('Unleashing')[1] : text.split('Requires level')[1];
      const nums = [...m.matchAll(/(?:<!--ppl[^>]*-->)?(\d+)(?: to (?:<!--ppl[^>]*-->)?(\d+))?/g)].find(x => x[0].includes(' to ') || /causes? $/.test(m.slice(0, x.index)));
      assert.ok(nums, skill + ' amount in tooltip');
      assert.equal(want[0], Number(nums[1]), skill + ' rank ' + r.rank + ' min shown at 60');
      assert.equal(want[1], Number(nums[2] || nums[1]), skill + ' rank ' + r.rank + ' max shown at 60');
      assert.ok(shown.length > 0);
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
  assert.equal(C.spellRank(SPELLS.arcshot.ranks, 3).rank, 1, 'Arcane Shot (level 6) stands in at its first rank');
  assert.equal(C.rankAmount(fb[0].min, 1), 14); assert.equal(C.rankAmount(fb[0].min, 3), Math.floor(14 + 0.6 * 2)); assert.equal(C.rankAmount(fb[0].min, 30), Math.floor(14 + 0.6 * 4)); assert.equal(C.rankAmount(fb[0].max, 30), Math.ceil(22 + 0.6 * 4));
});

ok('anchor multipliers are the ones the game casts the anchor skill with', () => {
  const src = f => fs.readFileSync(path.join(ROOT, 'src/scripts/script-05', f), 'utf8');
  const ai = src('150-hero-ai.js'), pr = src('225-priest-classic.js'), pal = src('227-paladin-classic.js');
  const has = (text, re, msg) => assert.ok(re.test(text), msg);
  has(ai, /use\(st, h, 'fireball'\); damage\(st, h, t, 1\.3,/, 'fireball 1.3'); assert.equal(ANCHORS.mage.dmg[0][1], 1.3);
  has(ai, /use\(st, h, 'shadowbolt'\); damage\(st, h, t, 1\.3,/, 'shadow bolt 1.3'); assert.equal(ANCHORS.warlock.dmg[0][1], 1.3);
  has(ai, /use\(st, h, 'wrath'\); damage\(st, h, t, 1\.0\)/, 'wrath 1.0'); assert.equal(ANCHORS.druid.dmg[0][1], 1.0);
  has(ai, /use\(st, h, 'arcshot'\); damage\(st, h, t, 1\.2,/, 'arcane shot 1.2'); assert.equal(ANCHORS.hunter.dmg[0][1], 1.2);
  has(ai, /mul: \{ holylight: [\d.]+, htouch: 1\.8 \}/, 'off-heal Healing Touch 1.8'); assert.equal(ANCHORS.druid.heal[0][1], 1.8);
  has(pr, /hit\('smiteh', t, 1\.2\)/, 'smite 1.2'); assert.equal(ANCHORS.priest.dmg[0][1], 1.2);
  for (const [id, m] of [['lesserheal', 0.7], ['pheal', 1.2], ['greatheal', 1.6]]) {
    has(pr, new RegExp("healCast\\('" + id + "', x, " + String(m).replace('.', '\\.') + '\\)'), id + ' ' + m);
    assert.equal(ANCHORS.priest.heal.find(a => a[0] === id)[1], m);
  }
  has(pal, /jor: 1\.0,/, 'judgement of righteousness 1.0'); assert.equal(ANCHORS.paladin.dmg[0][1], 1.0);
  has(pal, /holylight: 1\.6,/, 'holy light 1.6'); assert.equal(ANCHORS.paladin.heal[0][1], 1.6);
  for (const a of Object.values(ANCHORS)) for (const list of [a.dmg, a.heal || []]) for (const x of list) assert.ok(B.SKILLS[x[2]] && B.SKILLS[x[2]].mana > 0, x[2] + ' has a game cost');
});

ok('spell and heal power: the anchor skill does exactly its Classic rank, the priest heals along Lesser Heal, Heal, Greater Heal', () => {
  for (const [cls, spec, l, skill] of [['mage', 'fire', 1, 'fireball'], ['mage', 'frost', 33, 'fireball'], ['warlock', 'aff', 47, 'shadowbolt'], ['druid', 'balance', 22, 'wrath'], ['paladin', 'ret', 12, 'jor'], ['priest', 'shadow', 60, 'smiteh'], ['hunter', 'mm', 3, 'arcshot']]) {
    const h = battle({ cls, spec, level: l, race: 'human' }).heroes[0], a = ANCHORS[cls].dmg[0], r = C.spellRank(SPELLS[skill].ranks, l);
    near(h.atk, (amount(r.min, l) + amount(r.max, l)) / 2 / a[1], cls + ' ' + l + ' spell power');
    near(h.spellSpread, (amount(r.max, l) - amount(r.min, l)) / (amount(r.max, l) + amount(r.min, l)), cls + ' spread of the rank');
  }
  for (const [l, skill, m] of [[9, 'lesserheal', 0.7], [10, 'lesserheal', 0.7], [16, 'pheal', 1.2], [39, 'pheal', 1.2], [40, 'greatheal', 1.6], [60, 'greatheal', 1.6]]) {
    const h = battle({ cls: 'priest', spec: 'disc', level: l, race: 'human' }).heroes[0], r = C.spellRank(SPELLS[skill].ranks, l);
    near(h.healPow, (amount(r.min, l) + amount(r.max, l)) / 2 / m, 'priest ' + l + ' heals with ' + skill);
  }
  const pal = battle({ cls: 'paladin', spec: 'holy', level: 30, race: 'human' }).heroes[0], hl = C.spellRank(SPELLS.holylight.ranks, 30);
  near(pal.healPow, (amount(hl.min, 30) + amount(hl.max, 30)) / 2 / 1.6, 'paladin Holy Light');
});

ok('mana: the Classic pool in units of game costs — the anchor skill costs its Classic share; spell crit from intellect', () => {
  for (const [cls, spec, role, l] of [['mage', 'fire', 'dmg', 1], ['mage', 'arcane', 'dmg', 44], ['priest', 'holy', 'heal', 20], ['priest', 'shadow', 'dmg', 20], ['paladin', 'holy', 'heal', 38], ['druid', 'resto', 'heal', 12]]) {
    const st = battle({ cls, spec, level: l, race: 'human', statBonuses: { intellect: 7, spirit: 5 } }), h = st.heroes[0];
    const b = C.baseStats(h.classic.race, cls, l), int = b.int + 7, spi = b.spi + 5, sp = B.classicSpells(cls, role === 'heal' ? 'heal' : 'dd', l);
    const anchor = role === 'heal' ? sp.heal : sp.dmg;
    const T = h.wt || {}, talent = 1 + 0.02 * (T.divintellect || 0) + 0.02 * (T.mentalstrength || 0); /* Божественный интеллект, Сила разума: +2% маны за очко, как в Classic */
    assert.equal(h.maxMana, Math.round(Math.round(C.mana(cls, l, int) * anchor.gameMana / anchor.mana) * talent), cls + ' ' + spec + ' pool');
    const share = anchor.gameMana * talent / h.maxMana, classicShare = anchor.mana / C.mana(cls, l, int);
    assert.ok(Math.abs(share - classicShare) < 0.02, cls + ' anchor costs its Classic share: ' + share + ' vs ' + classicShare);
    near(h.spiritMana, C.spiritManaPerTurn(cls, spi) * anchor.gameMana / anchor.mana, cls + ' spirit mana per turn');
    near(h.spellCrit, C.spellCrit(cls, l, int) / 100 + (cls === 'mage' && spec === 'arcane' ? 0.03 : 0), cls + ' spell crit from intellect');
  }
});

ok('spirit before a turn (decision 8): full after a turn without spending, the talent share after spending', () => {
  const h = battle({ cls: 'priest', spec: 'holy', level: 30, race: 'human' }).heroes[0];
  h.castRegen = 0; h.manaMark = 40; h.mana = 40;
  near(B.manaRegenOf(h), h.spiritMana, 'no spending: full spirit mana');
  h.mana = 30;
  near(B.manaRegenOf(h), 0, 'spent: nothing without talents');
  h.castRegen = 0.15;
  near(B.manaRegenOf(h), h.spiritMana * 0.15, 'Meditation 3/3: 15% while casting');
  const core = fs.readFileSync(path.join(ROOT, 'src/scripts/script-05/120-battle-core.js'), 'utf8');
  assert.ok(/u\.mana = Math\.min\(u\.maxMana, u\.mana \+ manaRegenOf\(u\)\); u\.manaMark = u\.mana;/.test(core), 'the turn start marks the mana the turn begins with');
});

console.log('Spell anchors passed: ' + n + ' groups');
