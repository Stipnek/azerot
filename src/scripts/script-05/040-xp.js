  /* Опыт: на 1 уровень 350, дальше +10% от 350 за уровень; награда 100, +5% от 100 за уровень задания; уровень получателя не влияет */
  const XPC = { first: 350, step: 0.10, base: 100, rew: 0.05, cap: 30, talk: 0.6, elite: 2.5, group: 2, room: 0.6, mainPct: 1, fightPct: 1.25, rosterPct: 1 };
  /* Шаг 3б (2026-12-03): тестовые уровни 31–60 поверх XPC.cap — только для тестов и симуляторов (Battle.setTestCap); опыт и сохранения потолок не меняют. */
  const LEVEL_MAX = 60; let LEVEL_TEST_CAP = 0;
  function ownLevelCap() { return Math.max(XPC.cap, LEVEL_TEST_CAP); }
  /* Кривая опыта (26 ноября, по форме WoW Classic 1.12): сколько опыта нужно с уровня l на l+1. На 1 уровне хватает квеста и пары врагов,
     дальше на уровень нужно всё больше квестов (XP_CURVE.quests). Награда за обычный квест уровня l = XP_TABLE[l] / quests(l).
     Сохранения со старой линейной кривой переводятся при загрузке с сохранением уровня и доли прогресса (script-06, xpCurve: 2). */
  const XP_TABLE = [0, 400, 900, 1400, 2100, 2800, 3600, 4500, 5400, 6500, 7600, 8800, 10100, 11400, 12900, 14400, 16000, 17700, 19400, 21300, 23200, 25200, 27300, 29400, 31700, 34000, 36400, 38900, 41400, 44300];
  const XP_CURVE = { version: 2, quests: { first: 1.2, perLevel: 0.35 } };
  function xpNeed(l) { const L = Math.max(1, Math.min(XP_TABLE.length - 1, Math.round(l))); return XP_TABLE[L]; }
  function questsPerLevel(l) { return XP_CURVE.quests.first + XP_CURVE.quests.perLevel * (Math.max(1, l) - 1); }
  function xpReward(l) { const L = Math.max(1, Math.round(l)); return L < XP_TABLE.length ? XP_TABLE[L] / questsPerLevel(L) : XP_TABLE[XP_TABLE.length - 1] * Math.pow(1.07, L - XP_TABLE.length + 1) / questsPerLevel(L); }
  function xpAt(l) { let s = 0; for (let i = 1; i < l; i++) s += xpNeed(i); return s; }
  function levelOf(xp) { let l = 1, x = Math.max(0, xp); while (l < XPC.cap && x >= xpNeed(l)) { x -= xpNeed(l); l++; } return l; }
  function levelProgress(xp) { const l = levelOf(xp); return l >= XPC.cap ? { level: l, cur: 0, need: 0 } : { level: l, cur: Math.max(0, xp) - xpAt(l), need: xpNeed(l) }; }
  function xpFor(heroLvl, enc) {
    if (enc.rooms) return enc.rooms.reduce(function (a, r) { return a + xpFor(heroLvl, ENCOUNTERS[r]); }, 0);
    const rewardLevel = enc.level; // Reward belongs to the encounter, not its recipient.
    const mult = enc.xpMult != null ? enc.xpMult : (enc.type === 'talk' ? XPC.talk : enc.type === 'dungeon' ? XPC.room : enc.elite ? XPC.elite : 1);
    const grp = enc.size >= 3 && enc.type !== 'talk' ? XPC.group : 1; /* групповые бои: ×2 опыта (решение 16 ноября) */
    return Math.round(xpReward(rewardLevel) * mult * grp);
  }
  /* кто сколько получил за квест: мейн 100%, компаньон в бою 125% (пока ниже мейна), остальной ростер 100% */
  function xpShares(enc, heroes) {
    const mainLv = (heroes.find(function (h) { return h.main; }) || { level: 1 }).level;
    return heroes.map(function (h) {
      const k = h.main ? XPC.mainPct : (h.fights ? (h.level < mainLv ? XPC.fightPct : 1) : XPC.rosterPct);
      return { cls: h.cls, xp: Math.round(xpFor(h.level, enc) * k) };
    });
  }
