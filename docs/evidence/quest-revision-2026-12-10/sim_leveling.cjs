'use strict';
// Leveling simulator (owner 2026-12-10: «перенести квесты … запустить симулятор»). Not a test: an estimate of how far the quests carry a hero.
// Input: a runtime dump from dump_runtime_quests.cjs (built game, all quests after the quest machine). Engine XP rules from lib_engine_load.cjs.
// Model: one hero, quests taken in order of encounter level (lowest first) when prerequisites and the required level are met; daily and
// tutorial quests skipped. Quest XP = engine xpFor at the hero's level (Classic XP with the over-level cut). Kill XP: every enemy of a quest
// fight gives mob XP (B.mobXp); a fight quest kills max(sum of goal counts, enemies in one fight). When no quest is open and some wait for a
// level, the hero grinds same-level mobs; the simulator counts them. Mode «solo» skips group quests and Deadmines; mode «party» does them.
// Usage: node docs/evidence/quest-revision-2026-12-10/sim_leveling.cjs <dump.json> [out.md]
const fs = require('fs');
const path = require('path');
const B = require(path.resolve(__dirname, '../../../scripts/lib_engine_load.cjs'))();
const dump = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const ZONES = ['elwynn', 'westfall', 'redridge', 'duskwood', 'wetlands_route', 'hillsbrad', 'alterac'];
const NAMES = { elwynn: 'Элвинн', westfall: 'Западный край', redridge: 'Красногорье', duskwood: 'Сумеречный лес', wetlands_route: 'Болотина', hillsbrad: 'Хилсбрад', alterac: 'Альтерак' };
const zoneOf = q => (dump.places[q.t] || {}).z;
const all = dump.quests.filter(x => x.enc && !x.q.daily && !/^tutorial/.test(x.q.k) && ZONES.includes(zoneOf(x.q)));

function questXp(level, x) {
  const e = x.enc;
  if (x.q.k === 'dungeon:deadmines') return B.xpFor(level, e) + (B.CLASSIC_QUEST_XP[x.q.k] || 0);
  const quest = B.xpFor(level, Object.assign({}, e, { rooms: null }));
  if (e.type === 'talk' || !e.enemies || !e.enemies.length) return quest;
  const kills = Math.max((x.q.goals || []).reduce((a, g) => a + g.count, 0), e.enemies.length);
  return quest + kills * B.mobXp(level, e.level, false);
}

function run(mode) {
  const pool = all.filter(x => mode === 'party' || (x.enc.size === 1 && x.enc.type !== 'dungeon'));
  const done = new Set(); let xp = 0; const log = []; const grind = [];
  const level = () => B.levelOf(xp);
  for (;;) {
    const open = pool.filter(x => !done.has(x.q.k) && (x.q.need || []).every(k => done.has(k) || !pool.some(y => y.q.k === k)) && (x.q.minLevel || 0) <= level());
    if (!open.length) {
      const wait = pool.filter(x => !done.has(x.q.k) && (x.q.need || []).every(k => done.has(k) || !pool.some(y => y.q.k === k)));
      if (!wait.length) break;
      const target = Math.min(...wait.map(x => x.q.minLevel || 0)), from = level();
      let mobs = 0; while (level() < target) { xp += B.mobXp(level(), level(), false); mobs++; }
      grind.push({ from, to: target, mobs });
      continue;
    }
    open.sort((a, b) => a.enc.level - b.enc.level || ZONES.indexOf(zoneOf(a.q)) - ZONES.indexOf(zoneOf(b.q)));
    const x = open[0], l0 = level(), got = questXp(l0, x);
    xp += got; done.add(x.q.k);
    log.push({ k: x.q.k, name: x.enc.name, zone: zoneOf(x.q), qlvl: x.enc.level, at: l0, xp: got, after: level(), group: x.enc.size > 1 });
  }
  const left = pool.filter(x => !done.has(x.q.k)).map(x => x.q.k);
  return { mode, log, grind, left, level: level(), xp };
}

function zoneRows(r) {
  return ZONES.map(z => {
    const L = r.log.filter(e => e.zone === z);
    if (!L.length) return null;
    // a zone also holds a few late chain steps (Stalvan, Theocritus): the level at 90% of its quests reads better than the last one
    return { zone: NAMES[z], n: L.length, group: L.filter(e => e.group).length, first: L[0].at, p90: L[Math.ceil(L.length * 0.9) - 1].after, last: Math.max(...L.map(e => e.after)), xp: L.reduce((a, e) => a + e.xp, 0) };
  }).filter(Boolean);
}

const runs = ['solo', 'party'].map(run);
const out = ['# Симулятор прокачки', '', 'Сгенерировано `docs/evidence/quest-revision-2026-12-10/sim_leveling.cjs` из дампа собранной игры (' + all.length + ' квестов в пяти зонах, без ежедневных и обучения). Оценка, не тест: модель описана в начале скрипта.', ''];
for (const r of runs) {
  out.push('## ' + (r.mode === 'solo' ? 'Соло: без групповых квестов и Мёртвых копей' : 'С отрядом: все квесты, включая групповые и Мёртвые копи'), '');
  out.push('| Зона | Квестов | Из них групповых | Уровень на первом квесте | Уровень на 90% квестов зоны | На последнем | Опыт за зону |', '|---|---|---|---|---|---|---|');
  for (const z of zoneRows(r)) out.push(`| ${z.zone} | ${z.n} | ${z.group} | ${z.first} | ${z.p90} | ${z.last} | ${z.xp.toLocaleString('ru')} |`);
  out.push('', 'Уровень героя после всех квестов не выше уровня N: ' + [10, 15, 20, 25, 30].map(n => { const L = r.log.filter(e => e.qlvl <= n); return n + ' → ' + (L.length ? L[L.length - 1].after : '—'); }).join(', ') + '.');
  out.push('', `Итого: ${r.log.length} квестов, уровень ${r.level}, опыт ${r.xp.toLocaleString('ru')}.`);
  out.push(r.grind.length ? 'Гринд, когда квестов нет: ' + r.grind.map(g => `${g.from}→${g.to}: ${g.mobs} врагов своего уровня`).join('; ') + '.' : 'Гринда не понадобилось.');
  if (r.left.length) out.push('Не взяты (цепочка или уровень не открылись): ' + r.left.join(', ') + '.');
  out.push('');
}
const text = out.join('\n');
if (process.argv[3]) fs.writeFileSync(process.argv[3], text + '\n'); else console.log(text);
console.log(runs.map(r => r.mode + ': ' + r.log.length + ' quests, level ' + r.level + ', grind ' + r.grind.reduce((a, g) => a + g.mobs, 0) + ' mobs').join(' | '));
