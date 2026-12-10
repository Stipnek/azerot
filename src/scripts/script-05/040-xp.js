  /* Опыт: на 1 уровень 350, дальше +10% от 350 за уровень; награда 100, +5% от 100 за уровень задания; уровень получателя не влияет */
  const XPC = { first: 350, step: 0.10, base: 100, rew: 0.05, cap: 60, talk: 0.6, elite: 2.5, group: 2, room: 0.6, mainPct: 1, fightPct: 1.25, rosterPct: 1 };
  /* Шаг 3б (2026-12-03): тестовые уровни 31–60 поверх XPC.cap (Battle.setTestCap). С 2026-12-10 потолок 60 (владелец), тестовый потолок ничего не добавляет. */
  const LEVEL_MAX = 60; let LEVEL_TEST_CAP = 0;
  function ownLevelCap() { return Math.max(XPC.cap, LEVEL_TEST_CAP); }
  /* Кривая опыта (26 ноября, по форме WoW Classic 1.12): сколько опыта нужно с уровня l на l+1. На 1 уровне хватает квеста и пары врагов,
     дальше на уровень нужно всё больше квестов (XP_CURVE.quests). Награда за обычный квест уровня l = XP_TABLE[l] / quests(l).
     Сохранения со старой линейной кривой переводятся при загрузке с сохранением уровня и доли прогресса (script-06, xpCurve: 2). */
  const XP_TABLE = [0, 400, 900, 1400, 2100, 2800, 3600, 4500, 5400, 6500, 7600, 8800, 10100, 11400, 12900, 14400, 16000, 17700, 19400, 21300, 23200, 25200, 27300, 29400, 31700, 34000, 36400, 38900, 41400, 44300,
    47400, 50800, 54500, 58600, 62800, 67100, 71600, 76100, 80800, 85700, 90700, 95800, 101000, 106300, 111800, 117500, 123200, 129100, 135100, 141200, 147500, 153900, 160400, 167100, 173900, 180800, 187900, 195000, 202300, 209800]; /* 2026-12-10: Classic 1.12 to level 60 (warcraft.wiki.gg, Experience to level) */
  const XP_CURVE = { version: 2, quests: { first: 1.2, perLevel: 0.35 } };
  function xpNeed(l) { const L = Math.max(1, Math.min(XP_TABLE.length - 1, Math.round(l))); return XP_TABLE[L]; }
  function questsPerLevel(l) { return XP_CURVE.quests.first + XP_CURVE.quests.perLevel * (Math.max(1, l) - 1); }
  function xpReward(l) { const L = Math.max(1, Math.round(l)); return L < XP_TABLE.length ? XP_TABLE[L] / questsPerLevel(L) : XP_TABLE[XP_TABLE.length - 1] * Math.pow(1.07, L - XP_TABLE.length + 1) / questsPerLevel(L); }
  function xpAt(l) { let s = 0; for (let i = 1; i < l; i++) s += xpNeed(i); return s; }
  function levelOf(xp) { let l = 1, x = Math.max(0, xp); while (l < XPC.cap && x >= xpNeed(l)) { x -= xpNeed(l); l++; } return l; }
  function levelProgress(xp) { const l = levelOf(xp); return l >= XPC.cap ? { level: l, cur: 0, need: 0 } : { level: l, cur: Math.max(0, xp) - xpAt(l), need: xpNeed(l) }; }
  /* Опыт как в Classic 1.12 (владелец 2026-12-10, docs/evidence/quest-revision-2026-12-10/xp-classic.md).
     Квест: опыт карточки Classic (CLASSIC_QUEST_XP, по ключу; иначе типичный квест его уровня), меньше, если получатель на 6+ уровней выше.
     Враг: 45 + 5 × уровень, элитный ×2, выше получателя +5% за уровень (до 4), ниже — × (1 − разница / ZD), серый — 0.
     Множители группы (×2), элитного квеста (×2,5), разговора (×0,6), комнаты (×0,6) и xpMult больше не действуют. */
  const CLASSIC_QUEST_XP = {"kobold_camp":170,"wolves":170,"thieves":360,"echo_scout":250,"echo_raid":450,"garrick":340,"necklace":135,"pie":540,"goldtooth":200,"fargo":630,"gold_dust":625,"jasper":850,"princess":200,"gnolls":200,"manhunt":840,"hogger":875,"ef_candles":630,"ef_kelp":341,"ef_linen":775,"ef_frontier":150,"ef_bounty":200,"ef_eagan":85,"ef_bundle":775,"dungeon:deadmines":2600,"wf_pie":900,"wf_heirloom":900,"wf_killing":1050,"wf_militia1":910,"wf_patrol":975,"wf_stew2":900,"wf_bandanas":1050,"wf_militia2":980,"wf_coast1":1450,"wf_sander4":1150,"wf_coast2":1550,"wf_militia3":1600,"wf_silk":1250,"db3":1350,"db4":1700,"rr_gnolls":290,"rr_tools":875,"rr_assess":950,"rr_goulash":1350,"rr_poach":1550,"rr_menace":1650,"rr_whelps":1700,"rr_fangore":2650,"rr_tharil":2550,"rr_morganth":2750,"rr_baying":1150,"rr_howler":2000,"rr_bridge":1550,"rr_fish":1250,"rr_shadow":2300,"rr_law":1850,"rr_gath":2650,"cl_watch1":1450,"cl_watch2":2100,"cl_watch3":2450,"cl_cakes":775,"cl_spiders":1250,"cl_wolves":1250,"cl_totem":2550,"cl_kabobs":2000,"cl_emb7":1750,"cl_emb9":1650,"cl_emb10":1200,"cl_emb15":365,"cl_stalvan13":4100,"cl_grave3":1500,"cl_worgen1":1150,"cl_worgen2":1750,"cl_worgen3":1900,"cl_sven8":230,"cl_sven15":3850,"cl_stars3":1500,"cl_stars4":2450};
  /* Типичный квест уровня L в Classic (опорные точки по карточкам зон 1–30, выше — по немногим карточкам 44 и 54): для квестов без карточки. */
  const QUEST_XP_POINTS = [[1, 100], [2, 170], [4, 360], [5, 450], [7, 630], [9, 775], [10, 840], [12, 910], [15, 1050], [18, 1350], [20, 1550], [23, 1850], [25, 2050], [30, 2450], [40, 3500], [44, 4000], [50, 4800], [54, 5450], [60, 6300]];
  function questXpAt(l) { const P = QUEST_XP_POINTS, L = Math.max(1, Math.min(LEVEL_MAX, l)); for (let i = 1; i < P.length; i++) if (L <= P[i][0]) { const a = P[i - 1], b = P[i]; return Math.round(a[1] + (b[1] - a[1]) * (L - a[0]) / (b[0] - a[0])); } return P[P.length - 1][1]; }
  function questXpBase(enc) { return enc.classicXp != null ? enc.classicXp : questXpAt(enc.level); }
  /* Classic: квест на 6+ уровней ниже получателя даёт 80/60/40/20%, на 10+ — 10%. */
  function questOverLevel(heroLvl, questLvl) { const d = Math.round(heroLvl) - Math.round(questLvl); return d <= 5 ? 1 : d >= 10 ? 0.1 : 1 - 0.2 * (d - 5); }
  function grayLevel(l) { return l <= 5 ? 0 : l <= 39 ? l - Math.floor(l / 10) - 5 : l <= 59 ? l - Math.floor(l / 5) - 1 : l - 9; }
  function zeroDiff(l) { return l <= 7 ? 5 : l <= 9 ? 6 : l <= 11 ? 7 : l <= 15 ? 8 : l <= 19 ? 9 : l <= 29 ? 11 : l <= 39 ? 12 : l <= 44 ? 13 : l <= 49 ? 14 : l <= 54 ? 15 : l <= 59 ? 16 : 17; }
  function mobXp(heroLvl, mobLvl, elite) {
    const h = Math.max(1, Math.round(heroLvl)), m = Math.max(1, Math.round(mobLvl));
    if (m <= grayLevel(h)) return 0;
    const base = 45 + 5 * h;
    const x = m >= h ? base * (1 + 0.05 * Math.min(4, m - h)) : base * Math.max(0, 1 - (h - m) / zeroDiff(h));
    return Math.round(x * (elite ? 2 : 1));
  }
  function xpFor(heroLvl, enc) {
    if (!enc) return 0;
    if (enc.rooms) return enc.rooms.reduce(function (a, r) { return a + xpFor(heroLvl, ENCOUNTERS[r]); }, 0);
    if (enc.kills) return enc.kills.reduce(function (a, k) { return a + mobXp(heroLvl, enc.level, k.elite); }, 0); /* убийства целей квеста */
    if (enc.room) return (enc.enemies || []).reduce(function (a, k) { return a + mobXp(heroLvl, enc.level, !!enc.elite); }, 0); /* комната подземелья, засада */
    return Math.round(questXpBase(enc) * questOverLevel(heroLvl, enc.level));
  }
  /* кто сколько получил за квест: мейн 100%, компаньон в бою 125% (пока ниже мейна), остальной ростер 100% */
  function xpShares(enc, heroes) {
    const mainLv = (heroes.find(function (h) { return h.main; }) || { level: 1 }).level;
    return heroes.map(function (h) {
      const k = h.main ? XPC.mainPct : (h.fights ? (h.level < mainLv ? XPC.fightPct : 1) : XPC.rosterPct);
      return { cls: h.cls, xp: Math.round(xpFor(h.level, enc) * k) };
    });
  }
