'use strict';
// Spell effects (src/core/spell-fx.js, PLAN item 7): every ability and every Classic enemy spell has a recipe; each recipe plays from
// cast to the end without errors or broken coordinates, and leaves nothing behind.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const B = require('./lib_engine_load.cjs')();
let bad = '';
const ctx = new Proxy({}, {
  get: (o, k) => k in o ? o[k] : /Gradient$/.test(k) ? (...a) => { check(k, a); return { addColorStop() {} }; } : (...a) => check(k, a),
  set: (o, k, v) => { if (typeof v === 'number' && !Number.isFinite(v)) bad = String(k) + '=' + v; o[k] = v; return true; }
});
function check(k, a) { a.forEach(v => { if (typeof v === 'number' && !Number.isFinite(v)) bad = k + '(' + a.join(', ') + ')'; if (v === undefined) bad = k + ' got undefined'; }); if (/^(arc|ellipse)$/.test(k) && a[2] < 0) bad = k + ' with a negative radius'; }
global.document = { createElement: () => ({ getContext: () => ctx }) };
const U = { me: [206, 645], pal: [91, 645], a: [206, 425], b: [99, 425], c: [313, 425] };
/* The client's pictures come at once here: what is checked is the drawing of them. */
const now = v => ({ then: f => { const x = f(v); return x && x.then ? x : now(x); } });
const create = (0, eval)('(Promise, fetch, createImageBitmap) => ' + fs.readFileSync(path.join(__dirname, '../src/core/spell-fx.js'), 'utf8'))({ resolve: now }, () => now({ ok: true, blob: () => now({}) }), () => now({}));
const PICTURES = JSON.parse(fs.readFileSync(path.join(__dirname, 'data/classic-spell-art.json'), 'utf8')), ART = PICTURES.art, FOES = JSON.parse(fs.readFileSync(path.join(__dirname, 'data/classic-foe-looks.json'), 'utf8')); PICTURES.foes = FOES.looks;
const fx = create(id => ({ id, x: U[id][0], y: U[id][1], r: 32 }), PICTURES);
// Every paladin spell shows the client's own model (owner 2027-01-02: only originals); every picture is on disk and is used by something.
// Every spell of an enemy shows what it shows in the client (owner 2027-01-02: «начинай заклинания врагов») or is listed as one that shows nothing there.
const spells = B.enemySkills.DATA.spells; for (const id of Object.keys(spells)) { assert.ok(!!FOES.looks[id] !== FOES.bare.includes(id), 'run scripts/build_classic_foe_looks.py: ' + id + ' ' + spells[id].nameRu); fx.foe(id, spells[id]); }
for (const [id, l] of Object.entries(FOES.looks)) { assert.ok(fx.skills['foe:' + id].art.length, 'an enemy spell without the original: ' + id); if (l.state) assert.ok(fx.foeSign(id), id + ': nothing holds ' + l.state); }
assert.equal(fx.foe('6435', spells['6435']), 'swing', 'Smite Slam has no picture in the client: a blow of the weapon'); assert.equal(fx.skills['foe:9053'].bolt, 'firebolt');
const used = new Set(['shadowform', 'stun', 'fear', 'fear-hit', 'fear-mind'].concat(Object.values(PICTURES.auras)));
for (const k of Object.keys(fx.skills)) (fx.skills[k].art || []).forEach(a => { assert.ok(ART[a], k + ' names a picture that is not there: ' + a); used.add(a); });
const PALADIN = B.paladinClassic.TRAINER.map(x => x[0]).filter(k => fx.skills[k]); assert.ok(PALADIN.length > 20, 'paladin spells: ' + PALADIN.length);
for (const k of PALADIN) assert.ok(PICTURES.auras[k] || (fx.skills[k].art || []).length, 'paladin spell without the original: ' + k);
const MAGE = B.mageClassic && B.mageClassic.TRAINER ? B.mageClassic.TRAINER.map(x => x[0]) : ['fireball', 'frostbolt', 'missiles', 'blizzard', 'flamestrike', 'frostnova', 'cone', 'polymorph', 'evocation', 'manashield'];
for (const k of MAGE.concat(['pyroblast', 'blastwave', 'combustion', 'arcpower', 'pom', 'coldsnap', 'iceblock', 'icebarrier'])) assert.ok((fx.skills[k].art || []).length, 'mage spell without the original: ' + k);
const WARLOCK = 'shadowbolt soulfire shadowburn searing conflag immolate corruption siphon agony weakness elements cshadow creckless exhaustion doom drainlife drainsoul drainmana healthfunnel rainfire hellfire fear howl deathcoil banish lifetap darkpact amplify feldom sacrifice soullink shadowward demonskin demonarmor summonimp summonvoid summonsuccubus summonfelhunter healthstone soulstone firestone spellstone pfireball pfireshield pbloodpact psacrifice ptorment psuffering pconsume pspelllock ptainted pseduction plash'.split(' ');
for (const k of WARLOCK) assert.ok(B.SKILLS[k] && (fx.skills[k].art || []).length, 'warlock spell without the original: ' + k);
const PRIEST = B.CLASSES.priest.specs.holy.skills.concat('holynova mindflay vampembrace psilence starshards desperate elunegrace powerinf innerfocus divinespirit lightwell'.split(' '));
for (const k of PRIEST) assert.ok(B.SKILLS[k] && (fx.skills[k].art || []).length, 'priest spell without the original: ' + k);
const DRUID = 'wrath starfire moonfire entangle hurricane insectswarm hibernate faeriefire feralfire htouch regrowth swiftmend innervate rejuv natswift curepoison abolishpoison decurse motw thorns natgrasp tranq barkskin bearform direbear catform moonkin regen bearenrage tigersfury maul claw shred ravage rip rake swipe bite pounce bash bearcharge roar challroar demoroar cower'.split(' ');
for (const k of DRUID) assert.ok(B.SKILLS[k] && (fx.skills[k].art || []).length, 'druid spell without the original: ' + k);
const HUNTER = 'arcshot aimed distract steady multishot serpent scorpid wyvern scatter volley freezetrap frosttrap immotrap explotrap raptor mongoose wingclip counterattack disengage deterrence huntersmark hawk monkey cheetah wild trueshot rapidfire bwrath intimidation mendpet revivepet scarebeast pgrowl pclaw pbite pshell pscreech'.split(' ');
for (const k of HUNTER) assert.ok(B.SKILLS[k] && (fx.skills[k].art || []).length, 'hunter spell without the original: ' + k);
const ROGUE = 'sinister eviscerate backstab ambush hemorrhage garrote rupture ghostlystrike riposte feint exposearmor kick cheapshot kidneyshot sap gouge blind vanish evasion sprint sliceanddice flurry adrenaline coldblood instantpoison deadlypoison cripplingpoison mindpoison woundpoison'.split(' ');
for (const k of ROGUE) assert.ok(B.SKILLS[k] && (fx.skills[k].art || []).length, 'rogue spell without the original: ' + k);
const WARRIOR = 'heroicstrike rend charge thunder hamstring bloodrage taunt sunder overpower shieldbash demoshout revenge mockingblow shieldblock disarm cleave retaliation intimshout execute challshout wall slam intercept berserkerrage whirlwind pummel recklessness mortal bloodthirst shieldslam concussion deathwish sweeping piercinghowl laststand'.split(' ');
assert.ok(fx.skills.battleshout.art.includes('battle-shout'), 'the shout of the start');
for (const k of WARRIOR) assert.ok(B.SKILLS[k] && (fx.skills[k].art || []).length, 'warrior spell without the original: ' + k);
for (const k of Object.keys(fx.skills)) assert.ok(!fx.skills[k].bolt || fx.skills[k].missile, 'a bolt that does not fly: ' + k);
for (const a of Object.keys(ART)) { assert.ok(used.has(a), 'a picture nothing shows: ' + a); assert.ok(fs.existsSync(path.join(__dirname, '../src/assets/spells', a + '.webp')), a + '.webp'); }

const none = Object.keys(B.SKILLS).filter(k => !fx.skills[k]);
assert.deepEqual(none, [], 'abilities without an effect recipe (SKILL_FX in src/core/spell-fx.js)');
const ids = Object.keys(fx.skills);
assert.equal(fx.foe('9613', spells['9613']), 'foe:9613'); assert.equal(fx.skills['foe:9613'].missile, 'shadow', 'enemy Shadow Bolt flies as a Shadow Bolt');
assert.equal(fx.skills['foe:20822'].missile, 'frost'); assert.equal(fx.skills['foe:6660'].missile, 'arrow', 'enemy Shoot is an arrow');
let n = 0, most = 0;
for (const id of ids) for (const crit of [false, true]) {
  const s = fx.skills[id]; bad = ''; fx.clear();
  const play = sec => { for (let t = 0; t < sec; t += 1 / 30) { fx.step(1 / 30); fx.draw(ctx, 'under'); fx.draw(ctx, 'over'); most = Math.max(most, fx.load()); } };
  const tgts = s.me ? ['me'] : s.ally ? ['pal'] : s.area || s.rain ? ['a', 'b', 'c'] : ['a'];
  fx.cast('me', id, 1); play(.5);
  if (s.beam || s.rain) { fx.channel(id, 'me', tgts, 1); play(.5); const load = fx.load(); fx.channel(id, 'me', tgts, 1); assert.ok(fx.load() === load, id + ': a repeated channel extends, not doubles'); }
  const travel = fx.launch(id, 'me', tgts); assert.ok(travel >= 0 && travel <= .5, id + ': hits within half a second, got ' + travel);
  play(travel); tgts.forEach(t => fx.land(id, 'me', t, { crit })); if (s.tone) tgts.forEach(t => fx.tick(t, s.tone));
  play(5); assert.equal(bad, '', id + ': ' + bad); assert.equal(fx.load(), 0, id + ': everything ends within 5 s'); n++;
}
{ // Volley: arrows fly to two enemies at a time and flash on the same two, next time on the others (owner 2027-01-02)
  const all = ['a', 'b', 'c'], after = f => { const n = fx.load(); f(); return fx.load() - n; }; fx.clear(); const two = after(() => fx.launch('volley', 'me', all.slice(0, 2))); fx.clear();
  const shown = () => { const more = after(() => fx.launch('volley', 'me', all)); assert.equal(more, two, 'Volley to three enemies draws as much as to two'); return all.filter(t => after(() => fx.land('volley', 'me', t, { many: 3 })) > 0).join(); };
  const a = shown(), b = shown(); assert.equal(a.split(',').length, 2, a); assert.notEqual(a, b, 'the next volley flashes on the others'); fx.clear();
}
assert.ok(most < 900, 'particles stay under the cap: ' + most);
// Whoever cannot act keeps his sign for as long as he is held (owner 2026-12-31: a stunned party looked like a frozen game), one sign, not one over another.
for (const kind of ['stun', 'fear', 'roots', 'frozen', 'bubble', 'divine', 'protection', 'repentance', 'ground', 'flames', 'burning', 'chill', 'iceblock', 'barrier', 'manashield', 'arcpower', 'evocation', 'corruption', 'banish', 'seduction', 'wordshield', 'renew', 'shackle', 'silence', 'mindcontrol', 'lightwell', 'sleep', 'swarm', 'faerie', 'bark', 'tigerfury', 'charged', 'huntersmark', 'dazed', 'scattered', 'deter', 'shell', 'adrenaline', 'coldblood', 'rage', 'deathwish', 'reckless', 'retaliation', 'sheet-net', 'sheet-web', 'sheet-radiation', 'sheet-lightning-orbs', 'sheet-hex-ward', 'sheet-shadow-shroud', 'sheet-slime', 'sheet-dust-wind']) {
  const more = kind === 'ground' || kind === 'flames' ? ['a', 'b'] : 'shadow';
  fx.clear(); bad = ''; fx.state('a', kind, 1.6, more); const one = kind === 'flames' || kind === 'evocation' ? 2 : 1; /* the pillar over the figures and the burning earth under them; the whirl and the light in the hands */ let least = 99;
  for (let t = 0; t < 10; t += .2) { fx.held([['a', kind, more]], .7); for (let i = 0; i < 6; i++) { fx.step(1 / 30); fx.draw(ctx, 'under'); fx.draw(ctx, 'over'); } least = Math.min(least, fx.signs('a')); assert.equal(fx.signs('a'), one, kind + ': one sign at ' + t.toFixed(1)); }
  assert.equal(least, one, kind + ' burns for all 10 s'); fx.held([], .7); for (let i = 0; i < 9; i++) fx.step(1 / 30);
  assert.equal(fx.signs('a'), 0, kind + ' goes out with the effect'); assert.equal(bad, '', kind + ': ' + bad);
}
console.log('Spell effects: ' + Object.keys(B.SKILLS).length + ' abilities and ' + Object.keys(spells).length + ' enemy spells have recipes; ' + n + ' plays, at most ' + most + ' objects.');
