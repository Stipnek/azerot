  /* Владелец 2026-12-05 («как в Classic, последний патч до TBC»): типы существ и школы магии с сопротивлениями.
     Типы — как в WoW 1.12 (warcraft.wiki.gg «Creature type»): гуманоид, животное, нежить, демон, элементаль, великан, дракон, механизм;
     «не указано» — у тренировочных манекенов (в Classic так у мелких зверьков). Правило Classic: на механизмы и элементалей
     не действуют кровотечения (Кровопускание, Разрыв, Глубокая рана, Разорвать, Глубокие раны).
     Школы — физический урон отдельно (type 'phys'), магический делится на Свет, огонь, лёд, природу, Тьму и тайную магию.
     Сопротивление школе — число, как в Classic (`resist[школа]`): средняя доля отражённого урона = 0,75 × сопротивление / (5 × уровень атакующего),
     не больше 75%; каждый удар отражается ступенью 0/25/50/75% (владелец 2026-12-05: «как в классике»). Невосприимчивость — отдельный флаг
     `immune[школа]` (Рагнарос к огню, элементаль к своей стихии), не сопротивление. Общего магического `res` больше нет (владелец 2026-12-05, вместе с паладином): магический урон снижают только сопротивление школе и невосприимчивость. */
  const CREATURE_TYPES = Object.freeze({ humanoid: 'Гуманоид', beast: 'Животное', undead: 'Нежить', demon: 'Демон', elemental: 'Элементаль',
    giant: 'Великан', dragonkin: 'Дракон', mechanical: 'Механизм', none: 'Не указано' });
  const BLEED_IMMUNE_TYPES = Object.freeze({ mechanical: true, elemental: true });
  const MAGIC_SCHOOLS = Object.freeze({ holy: 'Свет', fire: 'Огонь', frost: 'Лёд', nature: 'Природа', shadow: 'Тьма', arcane: 'Тайная магия' });
  /* Типы по Classic: Братство, кобольды, гноллы, мурлоки, орки, огры, воргены Ночной Погибели — гуманоиды; Дозорный полей, Жнец-4000 и
     Крошшер Снида — механизмы; скелеты, вурдалаки и Сшиватель — нежить; Чёрный дракончик — дракон. Слуга Илгалара (819) — демон,
     Морбент Скверн (1200) — гуманоид: CreatureType в MaNGOS Zero, как в classic-creatures.json. */
  const ENEMY_CREATURE = {
    dummy_dps: 'none', dummy_tank: 'none', dummy_src: 'none', trainingDummy: 'none',
    watchman: 'humanoid', vcBlackguard: 'humanoid', pirateCompanion: 'beast', rhahkzor: 'humanoid', shredder: 'mechanical', sneed: 'humanoid', gilnid: 'humanoid', smite: 'humanoid', greenskin: 'humanoid', cookie: 'humanoid',
    stonetuskBoar: 'beast', koboldVermin: 'humanoid', timberWolf: 'beast', defiasThug: 'humanoid', murloc: 'humanoid', riverpawRunt: 'humanoid',
    dmMiner: 'humanoid', dmOverseer: 'humanoid', dmEvoker: 'humanoid', dmWoodcarver: 'humanoid', dmCraftsman: 'humanoid', dmShipbuilder: 'humanoid', dmTaskmaster: 'humanoid', dmWizard: 'humanoid', dmSquallshaper: 'humanoid', minerJohnson: 'humanoid',
    stockPrisoner: 'humanoid', stockCaptive: 'humanoid', stockInmate: 'humanoid', stockConvict: 'humanoid', stockInsurgent: 'humanoid', targorr: 'humanoid', dextrenWard: 'humanoid', kamDeepfury: 'humanoid', hamhock: 'humanoid', bazilThredd: 'humanoid', bruegal: 'humanoid',
    smScryer: 'humanoid', smTorturer: 'humanoid', vishas: 'humanoid', smSpirit: 'undead', smDead: 'undead', smPhantasm: 'undead', smIllusion: 'undead', thalnos: 'undead', smFallen: 'undead', ironspine: 'undead', azshir: 'undead', smGallant: 'humanoid', smAdept: 'humanoid', smBeastmaster: 'humanoid', smHound: 'beast', loksey: 'humanoid', smWarHound: 'beast', smChaplain: 'humanoid', smMonk: 'humanoid', smDiviner: 'humanoid', doan: 'humanoid', smConjuror: 'humanoid', smElemental: 'elemental', smSoldier: 'humanoid', smGuardsman: 'humanoid', smProtector: 'humanoid', smEvoker: 'humanoid', smDefender: 'humanoid', smMyrmidon: 'humanoid', herod: 'humanoid', smTrainee: 'humanoid', smSorcerer: 'humanoid', smCenturion: 'humanoid', smChampion: 'humanoid', smAbbot: 'humanoid', smWizard: 'humanoid', mograine: 'humanoid', whitemane: 'humanoid', fairbanks: 'undead',
    gnBurrower: 'humanoid', gnAmbusher: 'humanoid', gnReaver: 'humanoid', gnPillager: 'humanoid', grubbis: 'humanoid', chomper: 'beast', gnSlime: 'none', gnLurker: 'none', gnHorror: 'elemental', fallout: 'elemental', gnDefender: 'humanoid', gnAssistant: 'humanoid', gnTechnician: 'humanoid', gnMachinesmith: 'humanoid', electrocutioner: 'mechanical', gnSentry: 'mechanical', gnGuardian: 'mechanical', gnTank: 'mechanical', gnPeacekeeper: 'mechanical', pummeler: 'mechanical', gnFlamewalker: 'mechanical', gnFrostwalker: 'mechanical', gnAgent: 'humanoid', gnNullifier: 'mechanical', gnAmbassador: 'humanoid', thermaplugg: 'mechanical', gnBomb: 'mechanical', gnServant: 'elemental', gnEmber: 'elemental', gnMine: 'mechanical',
    garrick: 'humanoid', goldtooth: 'humanoid', princess: 'beast', hogger: 'humanoid', vancleef: 'humanoid', pirate: 'humanoid', youngGoretusk: 'beast', fleshripper: 'beast',
    harvester: 'mechanical', looter: 'humanoid', pillager: 'humanoid', trapper: 'humanoid', riverpawMiner: 'humanoid', murlocWarrior: 'humanoid', murlocNetter: 'humanoid',
    murlocOracle: 'humanoid', tarantula: 'beast', whelp: 'dragonkin', blackrockGrunt: 'humanoid', shadowServant: 'demon', courier: 'humanoid',
    oldMurkEye: 'humanoid', defiasHenchman: 'humanoid', fangore: 'humanoid', tharilzun: 'humanoid', morganth: 'humanoid', morganthMinion: 'undead', morganthSuccubus: 'demon', wt_balgarasVoid: 'demon',
    starvingDireWolf: 'beast', pygmyVenomSpider: 'beast', fleshEater: 'undead', nightbaneWorgen: 'humanoid', splinterFistWarrior: 'humanoid',
    dw_morladim: 'undead', elizaGuard: 'undead',
    skeletalWarrior: 'undead', skeletalMage: 'undead', skeletalFiend: 'undead', skeletalHorror: 'undead', plagueSpreader: 'undead', skeletalRaider: 'undead', skeletalHealer: 'undead', skeletalWarder: 'undead',
    nightbaneWeaver: 'humanoid', nightbaneRunner: 'humanoid', nightbaneVileFang: 'humanoid', nightbaneTainted: 'humanoid', rabidDireWolf: 'beast', eliza: 'undead', stalvan: 'undead',
    morbentFel: 'humanoid', zzarcVul: 'humanoid', insaneGhoul: 'undead', bluegillRaider: 'humanoid', youngForestBear: 'beast', yowler: 'humanoid', gathIlzogg: 'humanoid' };
  /* Школа заклинаний врага (у кого есть магический урон): мурлок-оракул — Молния (природа), Гилнид — расплавленный металл (огонь),
     Кук — варево (огонь), Моргант и Морбент — Тьма, скелет-маг и Элиза — лёд (Ледяная стрела), скелет-лекарь и Нечистый — Тьма. */
  const ENEMY_SCHOOL = { murlocOracle: 'nature', gilnid: 'fire', cookie: 'fire', morganth: 'shadow', skeletalMage: 'frost',
    skeletalHealer: 'shadow', nightbaneTainted: 'shadow', eliza: 'frost', morbentFel: 'shadow' };
  Object.keys(ENEMIES).forEach(function (k) {
    const c = ENEMY_CREATURE[k];
    if (!c || !CREATURE_TYPES[c]) throw new Error('Enemy without a Classic creature type: ' + k);
    ENEMIES[k].creature = c;
    if (ENEMY_SCHOOL[k]) ENEMIES[k].school = ENEMY_SCHOOL[k];
  });
  /* Школы умений героев и питомцев (Classic 1.12): Лунный огонь, Звёздный огонь и Звёздные осколки — тайная магия; Священный огонь — Свет; яды — природа. */
  const SKILL_SCHOOL = {};
  [['holy', 'flash hshock holylight consecrate layhands righteous pconsecrate holyshield seal holyfire crusader judgement hammer pjudgement smiteh holynova lightwell desperate lesserheal renew prayer pheal flashheal exorcism holywrath turnundead sealcrusader sealjustice seallight sealwisdom'],
   ['fire', 'fireball scorch fireblast combustion flamestrike pyroblast blastwave fireward immotrap explotrap searing immolate conflag rainfire hellfire soulfire pfireball pfireshield'],
   ['frost', 'frostbolt icebarrier cone blizzard frostnova iceblock coldsnap frostarmor icearmor frostward'],
   ['arcane', 'arcexplosion missiles arcpower pom blink evocation magearmor arcint arcshot volley moonfire starfire decurse starshards counterspell polymorph manashield amplifymagic dampenmagic removecurse slowfall detectmagic conjurewater conjurefood manaagate manajade manacitrine manaruby'],
   ['nature', 'wrath entangle hurricane hibernate faeriefire insectswarm natgrasp thorns serpent wyvern instantpoison deadlypoison cripplingpoison mindpoison woundpoison tranq'],
   ['shadow', 'mindflay swp mindblast vampembrace shadowbolt agony deathcoil corruption shadowburn drainlife drainsoul siphon doom ptorment psuffering pconsume psacrifice plash fear']
  ].forEach(function (r) { r[1].split(' ').forEach(function (id) { if (!SKILLS[id]) throw new Error('School for unknown skill: ' + id); SKILL_SCHOOL[id] = r[0]; }); });
  const SCHOOL_BY_NAME = {}; Object.keys(SKILL_SCHOOL).forEach(function (id) { SCHOOL_BY_NAME[SKILLS[id].name] = SKILL_SCHOOL[id]; });
  SCHOOL_BY_NAME['Проклятие тени'] = 'shadow'; SCHOOL_BY_NAME['Горение'] = 'fire'; SCHOOL_BY_NAME['Воспламенение'] = 'fire'; /* горение таланта мага (226) */
  /* Магия без названного умения (автоатака жезлом/посохом, общие удары заклинателя) — школа класса и спека. */
  const CLASS_SCHOOL = { priest: 'holy', paladin: 'holy', druid: 'nature', mage: 'arcane', warlock: 'shadow', hunter: 'arcane', rogue: 'nature', warrior: 'holy' };
  const SPEC_SCHOOL = { 'priest:shadow': 'shadow', 'mage:fire': 'fire', 'mage:frost': 'frost', 'warlock:destro': 'fire', 'druid:balance': 'arcane' };
  function schoolOf(src, opt) {
    if (opt.school) return opt.school;
    if (opt.skill && SKILL_SCHOOL[opt.skill]) return SKILL_SCHOOL[opt.skill];
    if (opt.fx && SCHOOL_BY_NAME[opt.fx]) return SCHOOL_BY_NAME[opt.fx];
    if (!opt.dot && !opt.auto && src.curSkill && SKILL_SCHOOL[src.curSkill]) return SKILL_SCHOOL[src.curSkill];
    if (src.side === 'enemy') return (src.key && ENEMIES[src.key] && ENEMIES[src.key].school) || 'shadow';
    return SPEC_SCHOOL[src.cls + ':' + src.spec] || CLASS_SCHOOL[src.cls] || 'arcane';
  }
  /* Расовые сопротивления Classic 1.12: дворф — лёд +10, ночной эльф — природа +10, гном — тайная магия +10 (у человека нет). */
  const RACE_RESIST = { dwarf: { frost: 10 }, nelf: { nature: 10 }, gnome: { arcane: 10 } };
  const RESIST_SCHOOLS = ['arcane', 'fire', 'nature', 'frost', 'shadow']; /* порядок окна персонажа 1.12; сопротивления Свету в окне нет */
  function resistOf(u, school) { return Math.max(0, (((u.resist && u.resist[school]) || 0) + foeResistOf(u, school)) * (u.effects && u.effects.some(function (f) { return f.kind === 'deathwish'; }) ? DEATHWISH.armor : 1) - warlockResistCut(u, school)); } /* проклятия стихий и Тьмы снижают сопротивление (229) */
  function immuneTo(u, school) { return !!(u.immune && u.immune[school]); }
  function resistAvg(rating, level) { return rating > 0 ? Math.min(0.75, 0.75 * rating / (5 * Math.max(1, level || 1))) : 0; }
  /* Ступень отражения 0/25/50/75% со средним resistAvg (без броска при нулевом сопротивлении — ход случайных чисел не меняется). */
  function resistRoll(st, rating, level) {
    const avg = resistAvg(rating, level); if (!avg) return 0;
    const x = avg / 0.25, lo = Math.floor(x);
    return Math.min(3, lo + (st.rnd() < x - lo ? 1 : 0)) * 0.25;
  }
  /* Сопротивления героя вне боя (окно героя): по школам — значение и источники. */
  function heroResist(race, items) {
    const out = {}; RESIST_SCHOOLS.forEach(function (s) { out[s] = { value: 0, sources: [] }; });
    const r = RACE_RESIST[race]; if (r) Object.keys(r).forEach(function (s) { out[s].value += r[s]; out[s].sources.push({ name: RACES[race].name, value: r[s] }); });
    Object.keys(items || {}).forEach(function (s) { if (out[s] && items[s]) { out[s].value += items[s]; out[s].sources.push({ name: 'Вещи', value: items[s] }); } });
    return out;
  }
  function creatureOf(u) { return u && u.side === 'enemy' && u.key && ENEMIES[u.key] ? ENEMIES[u.key].creature : null; }
  function bleedImmune(u) { return !!BLEED_IMMUNE_TYPES[creatureOf(u)]; }
  /* Невосприимчивость к страху и ужасу — по базе существ Classic (mechanicImmune, creature_template.MechanicImmuneMask): вся нежить игры и боссы Мёртвых копей. */
  function mechanicImmune(u, name) { const c = u && u.side === 'enemy' && u.key ? CLASSIC.creature(u.key) : null; return !!(c && c.mechanicImmune && c.mechanicImmune.indexOf(name) !== -1); }
  function fearImmune(u) { return mechanicImmune(u, 'fear'); }
  /* Оглушение (механика 12) — тоже по базе существа, и у босса (владелец 2026-12-31). Сон, овца, страх, корни, замедление на босса не ложатся (BOSS_IMMUNE, 120). */
  function stunImmune(u) { return mechanicImmune(u, 'stun'); }
  function trueStun(f) { return f.kind === 'stun' && !(f.fear || f.sleep || f.brk || f.wake || f.banish || f.frozen || f.turn); }
