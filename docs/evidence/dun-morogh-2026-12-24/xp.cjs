'use strict';
// Is the experience of Dun Morogh enough for levels 1-10 (../dun-morogh-2026-12-24.md, part 8): node docs/evidence/dun-morogh-2026-12-24/xp.cjs
// The route of scripts/sim_zone_balance.cjs (lowest quest first, every quest fights its own enemies, a place gives its experience once), with quests the game does not have yet.
// quest: [Classic id, level, minLevel, experience, needs, kills [[level, count, elite]]]. Numbers: quests.md, enemies.md (VMaNGOS 1.12); a drop goal takes count / chance kills; the level of a kill is the middle of the range.
// Not counted: ambushes, «Пулл» beyond the goals, dungeons, the enemies around a goal.
const B = require('../../../scripts/lib_engine_load.cjs')(), G = require('../../../scripts/fixtures/quest-graph.json'), W = require('../../../src/generated/quest-data.json');
const DM = [
  [179, 1, 1, 80, [], [[1, 8], [2, 2]]], [233, 3, 1, 190, [], []], [234, 4, 1, 270, [233], []], [170, 2, 1, 170, [179], [[2, 12]]], [183, 3, 1, 250, [], [[3, 12]]], [3361, 3, 3, 250, [], []],
  [182, 4, 1, 355, [], [[4, 14]]], [218, 5, 1, 560, [182], [[5, 1]]], [282, 5, 1, 335, [218], []], [420, 5, 1, 335, [282], []], [3364, 5, 4, 225, [], []], [3365, 5, 4, 450, [3364], []],
  [400, 5, 2, 110, [], []], [2160, 5, 1, 110, [], []], [317, 6, 2, 680, [], [[6, 12]]], [318, 7, 2, 160, [317], []], [319, 8, 2, 530, [318], [[8, 22]]], [320, 8, 2, 880, [319], []], [5541, 6, 5, 540, [], []],
  [313, 7, 4, 630, [], [[6, 10]]], [310, 6, 2, 135, [], []], [311, 7, 2, 630, [310], []], [315, 9, 5, 780, [], []], [413, 10, 8, 420, [315], []], [414, 10, 8, 630, [413], []], [432, 9, 5, 590, [], [[9, 6]]],
  [433, 11, 6, 660, [], [[10, 10]]], [287, 9, 7, 590, [420], [[9, 5]]], [412, 10, 7, 840, [], [[9, 10]]], [419, 10, 8, 420, [], []], [417, 11, 8, 660, [419], [[11, 1]]], [312, 12, 7, 910, [], [[11, 1, 1]]], [314, 12, 6, 910, [], [[11, 1, 1]]]];
const EXTRA = [[384, 7, 5, 630, [], [[7, 12]]], [415, 10, 8, 85, [315], []], [291, 10, 1, 420, [287], []]];
const AREAS = [5, 10, 10, 7, 5, 7, 7, 5, 7, 8, 4, 8, 8, 7, 8, 12, 11, 7]; // area_level of the areas with a level: 131 133 134 135 136 137 138 189 211 212 800 801 802 803 804 806 808 809
const inGame = (zone, max, own) => G.quests.filter(q => (q.z === zone || own && q.k.startsWith(own)) && B.ENCOUNTERS[q.k] && B.ENCOUNTERS[q.k].level <= max && !q.intro).map(q => { const e = B.ENCOUNTERS[q.k];
  return [q.k, e.level, q.minLevel || 0, e.classicXp || 0, q.need, (q.goals || []).map(g => { const f = B.foeKill(e, g.enemy); return [f.level, g.foes, f.elite]; })]; });
const areasOf = zone => Object.values(W.places).filter(p => p.z === zone && p.explore).map(p => p.explore);
function route(name, list, areas) {
  let xp = 0, ground = {}; const done = new Set(), ids = new Set(list.map(q => q[0])), at = {}, part = { quests: 0, kills: 0, places: 0, ground: 0 }, L = () => B.levelOf(xp), add = (k, v) => { xp += v; part[k] += v; }, left = areas.slice().sort((a, b) => a - b);
  for (;;) {
    const ready = q => !done.has(q[0]) && q[4].every(n => done.has(n) || !ids.has(n)), open = list.filter(q => ready(q) && L() >= q[2]).sort((a, b) => a[1] - b[1]);
    if (!open.length) { const next = Math.min(...list.filter(ready).map(q => q[2])); if (!Number.isFinite(next)) break; while (L() < next) { add('ground', B.mobXp(L(), L())); ground[next] = (ground[next] || 0) + 1; } continue; }
    const q = open[0]; while (left.length && left[0] <= q[1]) add('places', B.exploreXp(L(), left.shift()));
    at[q[0]] = L() - q[1];
    for (const [lv, n, elite] of q[5]) for (let i = 0; i < n; i++) add('kills', B.mobXp(L(), lv, !!elite));
    add('quests', B.xpFor(L(), { level: q[1], classicXp: q[3] })); done.add(q[0]);
  }
  for (const a of left) add('places', B.exploreXp(L(), a));
  const p = B.levelProgress(xp), kills = Math.ceil(Math.max(0, B.xpAt(10) - xp) / B.mobXp(9, 9)), d = Object.values(at);
  console.log(`${name}: ${list.length} quests, experience ${xp} (quests ${part.quests}, their enemies ${part.kills}, places ${part.places}, extra enemies ${part.ground}); level ${p.level} + ${p.need ? Math.round(100 * p.cur / p.need) : 0}%; level 10 needs ${B.xpAt(10)}, missing enemies of level 9: ${kills}; extra kills on the way ${JSON.stringify(ground)}; hero minus quest level ${(d.reduce((a, b) => a + b, 0) / d.length).toFixed(1)}, worst ${Math.min(...d)}`);
  return at;
}
route('Dun Morogh, advised', DM, AREAS);
route('Dun Morogh, with 384, 415, 291', DM.concat(EXTRA), AREAS);
route('Dun Morogh, with 384', DM.concat(EXTRA.slice(0, 1)), AREAS);
route('Dun Morogh, without the elites 312, 314', DM.filter(q => q[0] !== 312 && q[0] !== 314), AREAS);
route('Dun Morogh, quests to level 9', DM.filter(q => q[1] <= 9), AREAS.filter(a => a <= 9));
route('Dun Morogh in the game', inGame('dunmorogh', 12, 'dun_'), areasOf('dunmorogh'));
route('Elwynn in the game', inGame('elwynn', 11), areasOf('elwynn'));
route('Coldridge Valley only', DM.filter(q => [179, 233, 234, 170, 183, 3361, 182, 218, 282, 420, 3364, 3365].includes(q[0])), [4]);
if (process.argv.includes('--quests')) console.log(route('again', DM, AREAS));
