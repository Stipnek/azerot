
  /* PLAY-18 (владелец, 27 ноября, вариант 1): стартовый белый комплект класса, как в WoW Classic, разложенный по нашим ячейкам
     (рубашка или роба — грудь, штаны — ноги, обувь — ступни, оружие класса — правая рука; в Classic ячеек больше).
     Названия — свой перевод по мотивам Classic (англ. в englishName), с базой предметов не сверены. Характеристики минимальные:
     немного брони, оружие даёт +1 к выносливости и главной характеристике. Цели баланса BAL-04/05 считаются «в стартовом комплекте».
     Новый герой получает комплект при создании, старый — один раз при загрузке (флаг starterKit: 1): предметы в сумку, надеваются только в пустые ячейки. */
  const STARTER_ICONS = { sword: 'M24 3h5v5L14 23l3 3-2 2-3-3-5 5-2-2 5-5-3-3 2-2 3 3z', staff: 'M23 3l6 6-3 1-17 19-3-3L25 7z', bow: 'M10 3c12 4 18 13 17 26l-3-1C25 17 20 10 8 6zM9 5l16 23', mace: 'M20 4l8 8-4 4-3-1-12 14-3-3L20 14l-1-3z', dagger: 'M25 4h3v3L16 19l2 2-2 2-2-2-6 6-2-2 6-6-2-2 2-2 2 2z' };
  const STARTER_KIT = {
    warrior: ['Новобранца', 'Recruit\'s', 'Рубаха', 'sword', 'Потёртый короткий меч', 'Worn Shortsword'],
    paladin: ['оруженосца', 'Squire\'s', 'Рубаха', 'mace', 'Потрёпанный молот', 'Battleworn Hammer'],
    druid: ['новичка', 'Novice\'s', 'Роба', 'staff', 'Потрёпанный посох', 'Battleworn Staff'],
    priest: ['послушника', 'Neophyte\'s', 'Роба', 'mace', 'Потёртая булава', 'Worn Mace'],
    mage: ['ученика', 'Apprentice\'s', 'Роба', 'staff', 'Кривой посох', 'Bent Staff'],
    hunter: ['зверолова', 'Rugged Trapper\'s', 'Рубаха', 'bow', 'Потёртый короткий лук', 'Worn Shortbow'],
    rogue: ['бродяги', 'Footpad\'s', 'Рубаха', 'dagger', 'Потёртый кинжал', 'Worn Dagger'],
    warlock: ['прислужника', 'Acolyte\'s', 'Роба', 'dagger', 'Потёртый кинжал', 'Worn Dagger']
  };
  Object.keys(STARTER_KIT).forEach(function (cls, ci) {
    const [who, en, top, weapon, wname, wen] = STARTER_KIT[cls], primary = B.primaryKey(cls, B.CLASSES[cls].def);
    const rows = [[1, 'chest', 'Грудь', top + ' ' + who.toLowerCase(), en + (top === 'Роба' ? ' Robe' : ' Shirt'), { armorFlat: 3 }, 'M9 4 4 8l3 8 4-2v13h10V14l4 2 3-8-5-4-4 4h-6z'],
      [2, 'legs', 'Ноги', 'Штаны ' + who.toLowerCase(), en + ' Pants', { armorFlat: 3 }, 'M7 5h18v22h-7l-2-13-2 13H7z'],
      [3, 'feet', 'Ступни', 'Обувь ' + who.toLowerCase(), en + ' Boots', { armorFlat: 2 }, 'M8 4h11v13l7 4v6H5v-8h3z'],
      [4, 'mainhand', 'Правая рука', wname, wen, { stamina: 1, [primary]: 1 }, STARTER_ICONS[weapon]]];
    rows.forEach(function (r) {
      gearItems.push(Object.assign({ id: 920000 + ci * 10 + r[0], slot: r[1], label: r[2], name: r[3], englishName: r[4], requiredLevel: 1, price: 1, color: '#ffffff',
        origin: 'azerot', starterKit: cls, allowedClasses: [cls], iconPath: r[6] }, r[1] === 'mainhand' ? { weaponType: weapon } : {}, r[5]));
    });
  });
  function starterKitItems(cls) { return gearItems.filter(function (i) { return i.starterKit === cls; }); }
  function withStarterKit(hero, raw) {
    if (!hero || !B.CLASSES[hero.cls]) return hero;
    if (raw && raw.starterKit === 1) { hero.starterKit = 1; return hero; }
    if (!hero.items || typeof hero.items !== 'object' || Array.isArray(hero.items)) hero.items = {};
    if (!hero.gear || typeof hero.gear !== 'object' || Array.isArray(hero.gear)) hero.gear = {};
    starterKitItems(hero.cls).forEach(function (i) {
      if (!(inventoryCount(hero.items, i.id) > 0)) hero.items[i.id] = 1;
      if (!hero.gear[i.slot]) hero.gear[i.slot] = i.id;
    });
    hero.starterKit = 1; return hero;
  }
  const TALENTS_V = 2; /* шаг 3б: правила талантов Classic (с 10, 5 очков на ряд); старые раскладки сбрасываются один раз. Объявлено до загрузки сохранений (cleanChar). */
  function cleanChar(h) {
    if (!h || typeof h.name !== 'string' || !RACES[h.race] || RACES[h.race].classes.indexOf(h.cls) === -1) return null;
    return migrateTav({ ...(function () {
      const p = h.autoSpec15, c = B.CLASSES[h.cls];
      if (!ARMS_HERO_MODE || !p || p.version !== 1 || !Number.isFinite(p.roll) || p.roll < 0 || p.roll >= 1) return {};
      if (p.chosen !== null && (typeof p.chosen !== 'string' || !c.specs[p.chosen])) return {}; /* шаг 3б: спек выбирает игрок в окне на 10 — любой, не только ДД */
      return { autoSpec15: { version: 1, roll: p.roll, chosen: p.chosen } };
    })(), ...(ARMS_HERO_MODE ? (h.talentsV === TALENTS_V /* шаг 3б (владелец 2026-12-03): как в WoW после патча талантов — при выкатке у всех героев таланты сброшены, очки по новым правилам распределяет игрок; спек остаётся */
      ? { talentsV: TALENTS_V, armsTalents: armsHeroData(h, B.levelOf(cleanHxp(h).me)), specTalents: specTalentsClean(h, B.levelOf(cleanHxp(h).me)) }
      : { talentsV: TALENTS_V, armsTalents: {}, specTalents: {} }) : {}), skillBars: typeof cleanSkillBars === 'function' ? cleanSkillBars(h.skillBars) : {}, fightCharges: typeof cleanFightCharges === 'function' ? cleanFightCharges(h.fightCharges) : {}, lastEntered: Number.isFinite(h.lastEntered) ? Math.max(0, h.lastEntered) : 0, id: typeof h.id === 'string' ? h.id : newId(), name: h.name.slice(0, 12), v57migrated:!!h.v57migrated, v57onboarding:!!h.v57onboarding, v57recruit:typeof h.v57recruit==='string'?h.v57recruit:null, qprog:cleanQuestProgress(h.qprog), items:cleanInventory(h.items), gear:cleanGear(h), race: h.race, cls: h.cls, look: h.look || {}, level: h.level >= 1 && h.level <= B.XPC.cap ? Math.round(h.level) : 1, party: Array.isArray(h.party) && h.party.length ? cleanParty(h.party, h.cls) : startParty(h.cls), specs: (function () { const sp = cleanSpecs(h.specs); if (!sp.me || !B.CLASSES[h.cls].specs[sp.me]) sp.me = sp[h.cls]; return sp; })(), q: h.q && typeof h.q === 'object' ? h.q : {}, rep: (function(){const r={};if(h.rep && typeof h.rep==='object') Object.keys(h.rep).forEach(function(k){if(Number.isFinite(+h.rep[k]) && +h.rep[k]>0) r[k]=Math.floor(+h.rep[k]);});return r;})(), intro: (function(){const r={};ZONE_KEYS.forEach(function(k){if(h.intro && h.intro[k]) r[k]=1;});return r;})(), hxp: cleanHxp(h), xpCurve: 2, ...(h.xpCurve === 2 ? (h.hxpLegacy && typeof h.hxpLegacy === 'object' ? { hxpLegacy: h.hxpLegacy } : {}) : (h.hxp && typeof h.hxp === 'object' ? { hxpLegacy: Object.assign({}, h.hxp) } : {})), names: cleanNames(h.names), tests: Array.isArray(h.tests) ? h.tests.slice(-8) : [], tav: cleanTav(h.tav), pets: h.pets && typeof h.pets === 'object' ? h.pets : (typeof h.pet === 'string' ? { me: h.pet } : {}), dly: h.dly && typeof h.dly === 'object' ? h.dly : {}, res: Math.max(0, Math.round(+h.res || 0)), money: h.money !== undefined && isFinite(+h.money) ? Math.max(0, Math.round(+h.money)) : null, pos: h.pos && isFinite(+h.pos.x) && isFinite(+h.pos.y) ? { x: +h.pos.x, y: +h.pos.y } : null, at: typeof h.at === 'string' ? h.at : null, zone: typeof h.zone === 'string' && ZONE_KEYS.indexOf(h.zone) !== -1 ? h.zone : 'elwynn', old: Math.round((+h.silver || 0) * 100) + Math.round(+h.copper || 0) });
  }
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved) {
      if (encOf(saved.enc)) S.enc = saved.enc;
      S.auto = !!saved.auto; S.testClear = !!saved.testClear; S.allQ = !!saved.allQ; S.allSpecs = !!saved.allSpecs; S.ambTest = !!saved.ambTest; S.compAll = saved.compAll !== false; S.sound = saved.sound !== false;
      if (Array.isArray(saved.chars)) S.chars = saved.chars.map(function (h) { const c = cleanChar(h); return c && withStarterKit(c, h); }).filter(Boolean); /* PLAY-18 */
      else if (saved.hero) { const c = cleanChar(Object.assign({}, saved.hero, { level: saved.level, party: saved.party, specs: saved.specs })); if (c) S.chars = [withStarterKit(c, saved.hero)]; }
      S.cur = S.chars.some(function (c) { return c.id === saved.cur; }) ? saved.cur : (S.chars[0] ? S.chars[0].id : null);
      /* Старые сохранения: общий кошелёк уходит активному персонажу. */
      const legacy = saved.money !== undefined && isFinite(+saved.money) ? Math.max(0, Math.round(+saved.money)) : S.chars.reduce(function (a, c) { return a + c.old; }, 0);
      const hasNew = S.chars.some(function (c) { return c.money !== null; });
      S.chars.forEach(function (c) { if (c.money === null) c.money = 0; delete c.old; });
      const ac = S.chars.find(function (c) { return c.id === S.cur; });
      if (!hasNew && ac) ac.money = legacy;
    }
  } catch (e) {}
  function save() {
    if (typeof AZ_BK !== 'undefined' && AZ_BK.locked()) return false; /* фикстуры вырезают save() без модуля копий */
    if (S.hero) { S.hero.party = S.party.slice(); S.hero.specs = Object.assign({}, S.specs); S.hero.level = S.level; }
    try { const data = JSON.stringify({ chars: S.chars, cur: S.cur, enc: S.enc, auto: S.auto, testClear: S.testClear, allQ: S.allQ, allSpecs: !!S.allSpecs, ambTest: !!S.ambTest, compAll: S.compAll !== false, sound: S.sound !== false }); if (typeof AZ_BK !== 'undefined') AZ_BK.write(KEY, data); else localStorage.setItem(KEY, data); return localStorage.getItem(KEY) === data; } catch (e) { return false; }
  }
