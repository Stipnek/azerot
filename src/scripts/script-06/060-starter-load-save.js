
  /* Стартовые вещи (STAT-01 Э2в, решение 13; владелец 2026-12-13: «по расе и классу»): настоящий комплект Classic расы и класса —
     таблица клиента CharStartOutfit (wago.tools) и подсказки Wowhead Classic, числа сверены с item_template MaNGOS Zero
     (scripts/build_start_outfits.py → src/generated/start-outfits.json). Только надеваемые вещи: рубашек нет (LOOT-01, решение 3),
     еда, вода, боеприпасы и камень возвращения — с расходниками. id — id предмета Classic. Новый герой получает комплект при
     создании, старый — один раз при загрузке (флаг starterKit: 1): вещи в сумку, надеваются только в пустые ячейки.
     До 2026-12-13 у классов был один придуманный комплект на все расы (id 920001–920084): у героя они заменяются комплектом его расы. */
  const START_OUTFITS = __AZEROT_DATA_START_OUTFITS__;
  const OLD_STARTER = function (id) { return Number(id) >= 920001 && Number(id) <= 920084; };
  Object.keys(START_OUTFITS).forEach(function (race) {
    Object.keys(START_OUTFITS[race]).forEach(function (cls) {
      START_OUTFITS[race][cls].forEach(function (item) { if (!gearItems.some(function (x) { return x.id === item.id; })) gearItems.push(Object.assign({ starterKit: true }, item)); });
    });
  });
  function starterKitItems(hero) {
    const kit = hero && START_OUTFITS[hero.race] && START_OUTFITS[hero.race][hero.cls] || [];
    return kit.map(function (k) { return gearItems.find(function (x) { return x.id === k.id; }); }).filter(Boolean);
  }
  function withStarterKit(hero, raw) {
    if (!hero || !B.CLASSES[hero.cls]) return hero;
    withStarterMeals(hero);
    const old = raw && raw.items && typeof raw.items === 'object' ? Object.keys(raw.items).filter(OLD_STARTER) : [];
    if (raw && raw.starterKit === 1 && !old.length) { hero.starterKit = 1; return hero; }
    if (!hero.items || typeof hero.items !== 'object' || Array.isArray(hero.items)) hero.items = {};
    if (!hero.gear || typeof hero.gear !== 'object' || Array.isArray(hero.gear)) hero.gear = {};
    Object.keys(hero.gear).forEach(function (slot) { if (OLD_STARTER(hero.gear[slot])) delete hero.gear[slot]; }); /* старый придуманный комплект */
    old.forEach(function (id) { delete hero.items[id]; });
    starterKitItems(hero).forEach(function (i) {
      if (!(inventoryCount(hero.items, i.id) > 0)) hero.items[i.id] = 1;
      if (!hero.gear[i.slot]) hero.gear[i.slot] = i.id;
    });
    hero.starterKit = 1; return hero;
  }
  const AUTO_RULES = [['hp', 'Ждать полного здоровья', true], ['mana', 'Ждать полной маны', true], ['buy', 'Докупать еду и воду', true], ['rise', 'После гибели продолжать', true], ['turn', 'Сдать готовое задание', false]]; /* условия «Авто» (225): [ключ, подпись, по умолчанию]; здесь, потому что сохранение читается сразу */
  const MEAL_KINDS = ['health', 'mana'], MEAL_SLOTS = ['meal0', 'meal1'], MEAL_FIELD = { health: 'food', mana: 'water' }; /* еда и вода после боя (186); нужны до загрузки сохранений */
  const TALENTS_V = 2; /* шаг 3б: правила талантов Classic (с 10, 5 очков на ряд); старые раскладки сбрасываются один раз. Объявлено до загрузки сохранений (cleanChar). */
  const MAIL = __AZEROT_CORE_MAIL__; /* src/core/mail.js: письма между героями; нужен до загрузки сохранений (cleanMail) */
  function cleanMail(box) { return MAIL.clean(box, function (id) { return !!suffixItem(id); }); }
  function cleanChar(h) {
    if (!h || typeof h.name !== 'string' || !RACES[h.race] || RACES[h.race].classes.indexOf(h.cls) === -1) return null;
    return migrateTav({ ...(function () {
      const p = h.autoSpec15, c = B.CLASSES[h.cls];
      if (!p || p.version !== 1 || !Number.isFinite(p.roll) || p.roll < 0 || p.roll >= 1) return {};
      if (p.chosen !== null && (typeof p.chosen !== 'string' || !c.specs[p.chosen])) return {}; /* шаг 3б: спек выбирает игрок в окне на 10 — любой, не только ДД */
      return { autoSpec15: { version: 1, roll: p.roll, chosen: p.chosen } };
    })(), ...(h.talentsV === TALENTS_V /* шаг 3б (владелец 2026-12-03): как в WoW после патча талантов — при выкатке у всех героев таланты сброшены, очки по новым правилам распределяет игрок; спек остаётся */
      ? { talentsV: TALENTS_V, armsTalents: armsHeroData(h, B.levelOf(cleanHxp(h).me)), specTalents: specTalentsClean(h, B.levelOf(cleanHxp(h).me)) }
      : { talentsV: TALENTS_V, armsTalents: {}, specTalents: {} }), skillBars: typeof cleanSkillBars === 'function' ? cleanSkillBars(h.skillBars) : {}, fightCharges: typeof cleanFightCharges === 'function' ? cleanFightCharges(h.fightCharges) : {}, lastEntered: Number.isFinite(h.lastEntered) ? Math.max(0, h.lastEntered) : 0, id: typeof h.id === 'string' ? h.id : newId(), name: h.name.slice(0, 12), onboarding:!!h.onboarding, firstRecruit:typeof h.firstRecruit==='string'?h.firstRecruit:null, qprog:cleanQuestProgress(h.qprog), items:cleanInventory(h.items), gear:cleanGear(h), race: h.race, cls: h.cls, look: {}, ...(typeof cleanLook === 'function' ? cleanLook(h) : {}), level: h.level >= 1 && h.level <= B.XPC.cap ? Math.round(h.level) : 1, party: Array.isArray(h.party) && h.party.length ? cleanParty(h.party, h.cls) : startParty(h.cls), specs: (function () { const sp = cleanSpecs(h.specs); if (!sp.me || !B.CLASSES[h.cls].specs[sp.me]) sp.me = sp[h.cls]; return sp; })(), q: h.q && typeof h.q === 'object' ? h.q : {}, rep: (function(){const r={};if(h.rep && typeof h.rep==='object') Object.keys(h.rep).forEach(function(k){if(Number.isFinite(+h.rep[k]) && +h.rep[k]>0) r[k]=Math.floor(+h.rep[k]);});return r;})(), intro: (function(){const r={};ZONE_KEYS.forEach(function(k){if(h.intro && h.intro[k]) r[k]=1;});return r;})(), explored: (function(){const r={};if(h.explored && typeof h.explored==='object') Object.keys(h.explored).forEach(function(k){if(h.explored[k]) r[k]=1;});return r;})(), hxp: cleanHxp(h), xpCurve: 2, ...(h.xpCurve === 2 ? (h.hxpLegacy && typeof h.hxpLegacy === 'object' ? { hxpLegacy: h.hxpLegacy } : {}) : (h.hxp && typeof h.hxp === 'object' ? { hxpLegacy: Object.assign({}, h.hxp) } : {})), names: cleanNames(h.names), tests: Array.isArray(h.tests) ? h.tests.slice(-8) : [], tav: cleanTav(h.tav), pets: h.pets && typeof h.pets === 'object' ? h.pets : (typeof h.pet === 'string' ? { me: h.pet } : {}), traps: h.traps && typeof h.traps === 'object' && !Array.isArray(h.traps) ? h.traps : {}, poisons: h.poisons && typeof h.poisons === 'object' && !Array.isArray(h.poisons) ? h.poisons : {}, prep: h.prep && typeof h.prep === 'object' && !Array.isArray(h.prep) ? h.prep : {}, slots: typeof cleanSlots === 'function' ? cleanSlots(h) : undefined, meals: typeof cleanMeals === 'function' ? cleanMeals(h) : undefined, ...(h.cls === 'druid' && typeof cleanBear === 'function' ? { bear: cleanBear(h, B.levelOf(cleanHxp(h).me)) } : {}), vitals: typeof cleanVitals === 'function' ? cleanVitals(h.vitals) : undefined, starterMeals: h.starterMeals === 1 ? 1 : 0, rest: typeof cleanRest === 'function' ? cleanRest(h.rest) : undefined, hearth: typeof cleanHearth === 'function' ? cleanHearth(h.hearth) : undefined, rares: typeof cleanRares === 'function' ? cleanRares(h.rares) : undefined, spirit: typeof cleanSpirit === 'function' ? cleanSpirit(h.spirit) : undefined, dungeon: typeof cleanDungeon === 'function' ? cleanDungeon(h.dungeon) : undefined, flights: typeof cleanFlights === 'function' ? cleanFlights(h.flights) : undefined, bound: typeof cleanBound === 'function' ? cleanBound(h) : undefined, auction: typeof cleanAuction === 'function' ? cleanAuction(h.auction) : undefined, mail: typeof cleanMail === 'function' ? cleanMail(h.mail) : undefined, buffs: typeof cleanBuffs === 'function' ? cleanBuffs(h.buffs) : [], charges: typeof cleanCharges === 'function' ? cleanCharges(h.charges) : {}, sneak: h.sneak === true, sacrifices: h.sacrifices && typeof h.sacrifices === 'object' && !Array.isArray(h.sacrifices) ? h.sacrifices : {}, dly: h.dly && typeof h.dly === 'object' ? h.dly : {}, res: Math.max(0, Math.round(+h.res || 0)), money: h.money !== undefined && isFinite(+h.money) ? Math.max(0, Math.round(+h.money)) : null, pos: h.pos && isFinite(+h.pos.x) && isFinite(+h.pos.y) ? { x: +h.pos.x, y: +h.pos.y, ...(h.pos.road ? { road: 1 } : {}) } : null, at: typeof h.at === 'string' ? h.at : null, zone: typeof h.zone === 'string' && ZONE_KEYS.indexOf(h.zone) !== -1 ? h.zone : 'elwynn', old: Math.round((+h.silver || 0) * 100) + Math.round(+h.copper || 0) });
  }
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved) {
      const loaded = new Map(); /* герой → его запись в сохранении */
      if (encOf(saved.enc)) S.enc = saved.enc;
      S.auto = !!saved.auto; S.testClear = !!saved.testClear; S.allQ = !!saved.allQ; S.allSpecs = !!saved.allSpecs; S.ambTest = !!saved.ambTest; S.fightFull = !!saved.fightFull; S.logAway = !!saved.logAway; S.compAll = saved.compAll !== false; S.sound = saved.sound !== false; S.autoRules = cleanAutoRules(saved.autoRules); S.hardcore = !!saved.hardcore; S.hardcoreTold = !!saved.hardcoreTold; S.speed = [1, 2, 4, 8].indexOf(saved.speed) !== -1 ? saved.speed : 1;
      if (Array.isArray(saved.chars)) S.chars = saved.chars.map(function (h) { const c = cleanChar(h); if (c) loaded.set(c, h); return c && withStarterKit(c, h); }).filter(Boolean); /* PLAY-18 */
      else if (saved.hero) { const c = cleanChar(Object.assign({}, saved.hero, { level: saved.level, party: saved.party, specs: saved.specs })); if (c) { loaded.set(c, saved.hero); S.chars = [withStarterKit(c, saved.hero)]; } }
      S.cur = S.chars.some(function (c) { return c.id === saved.cur; }) ? saved.cur : (S.chars[0] ? S.chars[0].id : null);
      /* Старые сохранения: общий кошелёк уходит активному персонажу. */
      const legacy = saved.money !== undefined && isFinite(+saved.money) ? Math.max(0, Math.round(+saved.money)) : S.chars.reduce(function (a, c) { return a + c.old; }, 0);
      const hasNew = S.chars.some(function (c) { return c.money !== null; });
      S.chars.forEach(function (c) { if (c.money === null) c.money = 0; delete c.old; });
      const ac = S.chars.find(function (c) { return c.id === S.cur; });
      if (!hasNew && ac) ac.money = legacy;
      loaded.forEach(function (raw, c) { sellOldBags(c, raw); }); /* после кошельков: деньги у каждого уже свои */
    }
  } catch (e) {}
  function save() {
    if (typeof AZ_BK !== 'undefined' && AZ_BK.locked()) return false; /* фикстуры вырезают save() без модуля копий */
    if (S.hero) { S.hero.party = (S.pick && S.pick.own ? S.pick.prev : S.party).slice(); /* состав задания (130) — не отряд */ S.hero.specs = Object.assign({}, S.specs); S.hero.level = S.level; }
    try { const data = JSON.stringify({ chars: S.chars, cur: S.cur, enc: S.enc, auto: S.auto, testClear: S.testClear, allQ: S.allQ, allSpecs: !!S.allSpecs, ambTest: !!S.ambTest, fightFull: !!S.fightFull, logAway: !!S.logAway, compAll: S.compAll !== false, sound: S.sound !== false, autoRules: S.autoRules, hardcore: !!S.hardcore, hardcoreTold: !!S.hardcoreTold, speed: S.speed }); if (typeof AZ_BK !== 'undefined') AZ_BK.write(KEY, data); else localStorage.setItem(KEY, data); return localStorage.getItem(KEY) === data; } catch (e) { return false; }
  }
