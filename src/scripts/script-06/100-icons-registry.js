  /* Перезарядка в кругах по 6 с (умения врагов и те, у которых нет числа Classic) — в секундах. Владелец 2026-12-06: cd 99 — «раз за бой», так и пишем. */
  function cdTxt(cd, brief) { return !cd ? (brief ? '' : 'без перезарядки') : cd >= 99 ? 'раз за бой' : 'перезарядка ' + secTxt(cd * B.ROUND_SEC); }
  /* Перезарядка умения героя (B.skillCooldown — то же, что считает бой): секунды Classic или круги игры. */
  function secTxt(sec) { return sec < 60 ? sec + ' с' : sec % 60 ? Math.floor(sec / 60) + ' мин ' + sec % 60 + ' с' : sec / 60 + ' мин'; }
  function skillCdTxt(id, brief) { const c = B.skillCooldown(id); return c.sec === undefined ? cdTxt(c.turns, brief) : !c.sec ? (brief ? '' : 'без перезарядки') : 'перезарядка ' + secTxt(c.sec); }
  function skillHasCd(id) { const c = B.skillCooldown(id); return !!(c.sec || c.turns); }
  function passivesOf(sp) { return sp.passives || (sp.passive ? [sp.passive] : []); }

  const AZ_SPEC_ICONS = {"warrior": {"prot": "ability_warrior_defensivestance", "arms": "ability_warrior_savageblow", "fury": "ability_warrior_innerrage"}, "paladin": {"holy": "spell_holy_holybolt", "prot": "spell_holy_devotionaura", "ret": "spell_holy_auraoflight"}, "druid": {"bear": "ability_racial_bearform", "cat": "ability_druid_catform", "resto": "spell_nature_healingtouch", "balance": "spell_nature_starfall"}, "priest": {"holy": "spell_holy_holybolt", "disc": "spell_holy_wordfortitude", "shadow": "spell_shadow_shadowwordpain"}, "mage": {"fire": "spell_fire_firebolt02", "arcane": "spell_holy_magicalsentry", "frost": "spell_frost_frostbolt02"}, "hunter": {"mm": "ability_marksmanship", "bm": "ability_hunter_beasttaming", "surv": "ability_hunter_swiftstrike"}, "rogue": {"combat": "ability_backstab", "assn": "ability_rogue_eviscerate", "subt": "ability_stealth"}, "warlock": {"aff": "spell_shadow_deathcoil", "demo": "spell_shadow_metamorphosis", "destro": "spell_shadow_rainoffire"}};
  const AZ_ICON_ROOT = 'https://wow.zamimg.com/images/wow/icons/large/';
  /* LOOT-01: значок предмета Classic (Wowhead, завендорен в src/assets/icons; сборка подставляет data: URI). */
  function azItemIconSrc(name) { return AZ_ICON_ROOT + name + '.jpg'; }
  function classBadge(cls, spec, face) { /* face — { icon, name } вместо значка класса: облик друида */
    const c = B.CLASSES[cls]; if (!c) return '';
    const sp = spec && c.specs[spec] ? c.specs[spec] : null;
    const icon = sp && AZ_SPEC_ICONS[cls][spec];
    const label = c.name + (sp ? ' · ' + sp.name : '');
    const img = function(name,alt) { return '<img class="az-icon-img" src="' + AZ_ICON_ROOT + name + '.jpg" width="56" height="56" alt="' + esc(alt) + '" decoding="async" referrerpolicy="no-referrer" onerror="this.hidden=true;this.parentElement.classList.add(&quot;az-icon-failed&quot;)">'; };
    return '<span class="az-badge" data-class="'+cls+'" data-spec="'+(sp?spec:'')+'" role="img" aria-label="'+esc(label)+'" title="'+esc(label)+'" style="--az-class-color:var(--c-'+cls+',#b89a5a)"><span class="az-class-face"><span class="az-icon-fallback" aria-hidden="true">'+esc(c.name.slice(0,2))+'</span>'+img(face ? face.icon : 'classicon_'+cls, face ? face.name : c.name)+'</span>'+(icon?'<span class="az-spec-face"><span class="az-icon-fallback" aria-hidden="true">'+esc(sp.name.slice(0,1))+'</span>'+img(icon,sp.name)+'</span>':'')+'</span>';
  }
  /* Иконки врагов WoW вместо эмодзи (владелец 2026-12-05, прототип одобрен: «так в целом мне нравится»). Ключ — тип врага (ENEMIES),
     значение — иконка WoW (src/assets/icons, icon_assets.py). Только показ, бой не меняется. Без иконки — прежний эмодзи. */
  /* Владелец 2026-12-05: иконки врагов — любые WoW до Cataclysm (портреты рас и боссов из достижений WotLK, питомцы охотника, заклинания),
     но не отрубленные головы (inv_misc_head_* — для квестовых предметов «принеси голову»): кобольды — свеча, мурлоки — Оракулы мурлоков,
     огры — Огры (репутация), гноллы — гиена, воргены — чёрный лютоволк, нежить — «Воскрешение мёртвых»/портреты нежити. Манекены — эмодзи. */
  const ENEMY_WOW_ICON = {
    infernal: 'spell_shadow_summoninfernal', /* позванные ультами (05/237) */ treant: 'spell_nature_naturetouchgrow',
    defiasThug: 'inv_leather_a_03defias', defiasBandit: 'inv_leather_a_03defias', defiasSmuggler: 'inv_leather_a_03defias', looter: 'inv_leather_a_03defias', pillager: 'inv_leather_a_03defias', trapper: 'inv_leather_a_03defias', courier: 'inv_leather_a_03defias',
    garrick: 'achievement_character_human_male', morgan: 'achievement_character_human_male', defiasHenchman: 'achievement_character_human_male',
    koboldVermin: 'inv_misc_candle_01', koboldWorker: 'inv_misc_candle_01', koboldLaborer: 'inv_misc_candle_01', koboldTunneler: 'inv_misc_candle_01', koboldMiner: 'inv_misc_candle_01', goldtooth: 'inv_misc_candle_01',
    murloc: 'achievement_reputation_murlocoracle', murlocWarrior: 'achievement_reputation_murlocoracle', murlocNetter: 'achievement_reputation_murlocoracle', murlocOracle: 'achievement_reputation_murlocoracle', oldMurkEye: 'achievement_reputation_murlocoracle', murlocTidehunter: 'achievement_reputation_murlocoracle', murlocShorestriker: 'achievement_reputation_murlocoracle', murlocFlesheater: 'achievement_reputation_murlocoracle', murlocNightcrawler: 'achievement_reputation_murlocoracle', murlocTidecaller: 'achievement_reputation_murlocoracle', bluegillRaider: 'achievement_reputation_murlocoracle',
    /* Тюрьма Штормграда: лицо с модели самого врага (владелец 2026-12-24), icon_assets.py --portrait */
    targorr: 'creature_517', dextrenWard: 'creature_2149', kamDeepfury: 'creature_825', hamhock: 'creature_3250', bazilThredd: 'creature_1621', bruegal: 'creature_2142', stockPrisoner: 'creature_2148', stockCaptive: 'creature_2144', stockInmate: 'creature_2146', stockConvict: 'creature_2145', stockInsurgent: 'creature_2147',
    /* Гномреган: то же */
    dun_techbot: 'creature_7288', dun_dupebug: 'spell_shadow_auraofdarkness', smScryer: 'creature_2518', smTorturer: 'creature_2607', vishas: 'creature_2044', smSpirit: 'creature_5430', smDead: 'creature_10255', smPhantasm: 'creature_4629', smIllusion: 'creature_146', thalnos: 'creature_11396', smFallen: 'creature_5230', ironspine: 'creature_5231', azshir: 'creature_5534', smGallant: 'creature_2463', smAdept: 'creature_5726', smBeastmaster: 'creature_2497', smHound: 'creature_2709', loksey: 'creature_2040', smWarHound: 'creature_2709', smChaplain: 'creature_2501', smMonk: 'creature_2603', smDiviner: 'creature_2507', doan: 'creature_5266', smConjuror: 'creature_2503', smElemental: 'creature_1405', smSoldier: 'creature_2522', smGuardsman: 'creature_2511', smProtector: 'creature_2476', smEvoker: 'creature_2509', smDefender: 'creature_2462', smMyrmidon: 'creature_2514', herod: 'creature_2041', smTrainee: 'creature_2467', smSorcerer: 'creature_2524', smCenturion: 'creature_2499', smChampion: 'creature_2460', smAbbot: 'creature_2492', smWizard: 'creature_2525', mograine: 'creature_2042', whitemane: 'creature_2043', fairbanks: 'creature_2605', gnBurrower: 'creature_830', gnAmbusher: 'creature_764', gnReaver: 'creature_10285', gnPillager: 'creature_976', grubbis: 'creature_6533', chomper: 'creature_4906', gnSlime: 'creature_358', gnLurker: 'creature_11137', gnHorror: 'creature_4907', fallout: 'creature_5497', gnDefender: 'creature_6982', gnAssistant: 'creature_6967', gnTechnician: 'creature_6932', gnMachinesmith: 'creature_6936', electrocutioner: 'creature_6915', gnSentry: 'creature_6978', gnGuardian: 'creature_6979', gnTank: 'creature_5926', gnPeacekeeper: 'creature_8369', pummeler: 'creature_6774', gnFlamewalker: 'creature_6890', gnFrostwalker: 'creature_6891', gnAgent: 'creature_3456', gnNullifier: 'creature_6889', gnAmbassador: 'creature_6669', thermaplugg: 'creature_6980', gnBomb: 'creature_6977', gnServant: 'spell_fire_lavaspawn', gnEmber: 'spell_fire_fire', gnMine: 'creature_6271',
    /* Мёртвые копи: то же (владелец 2026-12-25) */
    rhahkzor: 'creature_14403', shredder: 'creature_1269', sneed: 'creature_7125', gilnid: 'creature_7124', smite: 'creature_2026', greenskin: 'creature_7113', cookie: 'creature_1305', vancleef: 'creature_2029', minerJohnson: 'creature_556',
    wf_undeadMiner: 'creature_11402', wf_undeadExcavator: 'creature_10630', wf_undeadDynamiter: 'creature_829', wf_foreman: 'creature_10628',
    watchman: 'creature_184', vcBlackguard: 'creature_2314', pirate: 'creature_2347', dmMiner: 'creature_308', dmOverseer: 'creature_2316', dmEvoker: 'creature_2318', dmWoodcarver: 'creature_7111', dmCraftsman: 'creature_7110', dmShipbuilder: 'creature_7112', dmTaskmaster: 'creature_2440', dmWizard: 'creature_2447', dmSquallshaper: 'creature_2349',
    pirateCompanion: 'ability_eyeoftheowl', /* значок призыва 5172, как у суккуба Морганта */
    splinterFistWarrior: 'achievement_reputation_ogre', al_mage: 'achievement_reputation_ogre', zzarcVul: 'achievement_reputation_ogre', gathIlzogg: 'achievement_reputation_ogre',
    harvester: 'inv_gizmo_02',
    stonetuskBoar: 'ability_hunter_pet_boar', porcineEntourage: 'ability_hunter_pet_boar', princess: 'ability_hunter_pet_boar', youngGoretusk: 'ability_hunter_pet_boar',
    riverpawRunt: 'ability_hunter_pet_hyena', riverpawOutrunner: 'ability_hunter_pet_hyena', riverpawGnoll: 'ability_hunter_pet_hyena', riverpawMiner: 'ability_hunter_pet_hyena', redridgeMongrel: 'ability_hunter_pet_hyena', redridgePoacher: 'ability_hunter_pet_hyena', redridgeBrute: 'ability_hunter_pet_hyena', redridgeDrudger: 'ability_hunter_pet_hyena', redridgeMystic: 'ability_hunter_pet_hyena', shadowhideGnoll: 'ability_hunter_pet_hyena', shadowhideWarrior: 'ability_hunter_pet_hyena', shadowhideBrute: 'ability_hunter_pet_hyena', hogger: 'ability_hunter_pet_hyena', fangore: 'ability_hunter_pet_hyena',
    timberWolf: 'ability_hunter_pet_wolf', prowler: 'ability_hunter_pet_wolf', coyote: 'ability_hunter_pet_wolf', starvingDireWolf: 'ability_hunter_pet_wolf', blackRavager: 'ability_hunter_pet_wolf', rabidDireWolf: 'ability_hunter_pet_wolf', yowler: 'ability_hunter_pet_wolf',
    fleshripper: 'ability_hunter_pet_vulture',
    tarantula: 'ability_hunter_pet_spider', pygmyVenomSpider: 'ability_hunter_pet_spider', carrionRecluse: 'ability_hunter_pet_spider',
    youngForestBear: 'ability_hunter_pet_bear',
    whelp: 'achievement_boss_onyxia',
    blackrockGrunt: 'achievement_character_orc_male', blackrockSentry: 'achievement_character_orc_male', blackrockTracker: 'achievement_character_orc_male', blackrockShadowcaster: 'achievement_character_orc_male', tharilzun: 'achievement_character_orc_male',
    shadowServant: 'spell_shadow_summonvoidwalker',
    /* Владелец 2026-12-09: Моргант — человек-чернокнижник, портрет мужчины-человека (не иконка способности). */
    morganth: 'achievement_character_human_male',
    /* Призывы Морганта (2026-12-20): суккуб — значок призыва суккуба, как Слуга Илгалара — призыва демона Бездны; Прислужник (нежить) — портрет нежити, как у других мертвецов. */
    morganthSuccubus: 'spell_shadow_summonsuccubus', wt_balgarasVoid: 'spell_shadow_summonvoidwalker', morganthMinion: 'achievement_character_undead_male', elizaGuard: 'achievement_character_undead_male', morbentFel: 'spell_shadow_animatedead',
    dw_morladim: 'spell_shadow_raisedead', skeletalWarrior: 'spell_shadow_raisedead', skeletalMage: 'spell_shadow_raisedead', skeletalFiend: 'spell_shadow_raisedead', skeletalHorror: 'spell_shadow_raisedead', skeletalRaider: 'spell_shadow_raisedead', skeletalHealer: 'spell_shadow_raisedead', skeletalWarder: 'spell_shadow_raisedead',
    fleshEater: 'achievement_character_undead_male', fetidCorpse: 'achievement_character_undead_male', plagueSpreader: 'achievement_character_undead_male', insaneGhoul: 'achievement_character_undead_male',
    eliza: 'achievement_character_undead_female',
    stalvan: 'spell_holy_senseundead',
    nightbaneWorgen: 'ability_mount_blackdirewolf', nightbaneWeaver: 'ability_mount_blackdirewolf', nightbaneRunner: 'ability_mount_blackdirewolf', nightbaneVileFang: 'ability_mount_blackdirewolf', nightbaneTainted: 'ability_mount_blackdirewolf',
    /* 2026-12-10: враги квестовой машины (Красногорье, Болотина, Хилсбрад, Альтерак) — свои иконки по виду существа, не иконка базового врага. */
    rr_bellygrub: 'ability_hunter_pet_boar',
    rr_bchampion: 'achievement_character_orc_male', wt_dmscout: 'achievement_character_orc_male', wt_dmgrunt: 'achievement_character_orc_male', wt_dmraider: 'achievement_character_orc_male', wt_dmswamp: 'achievement_character_orc_male', wt_dmcenturion: 'achievement_character_orc_male', wt_dmshadow: 'achievement_character_orc_male', wt_nekrosh: 'achievement_character_orc_male',
    wt_bluegill: 'achievement_reputation_murlocoracle', wt_gobbler: 'achievement_reputation_murlocoracle', hb_tidehunter: 'achievement_reputation_murlocoracle', hb_oracle: 'achievement_reputation_murlocoracle', hb_muckdweller: 'achievement_reputation_murlocoracle', hb_coastrunner: 'achievement_reputation_murlocoracle', hb_shorehunter: 'inv_misc_nagamale', hb_siren: 'inv_misc_nagafemale',
    wt_sailor: 'spell_shadow_raisedead', wt_marine: 'spell_shadow_raisedead', wt_snellig: 'spell_shadow_raisedead', wt_halyndor: 'spell_shadow_raisedead',
    wt_mgnoll: 'ability_hunter_pet_hyena', wt_mongrel: 'ability_hunter_pet_hyena',
    wt_fen: 'spell_nature_naturetouchdecay',
    wt_ycroc: 'ability_hunter_pet_crocolisk', wt_gcroc: 'ability_hunter_pet_crocolisk',
    wt_ooze: 'inv_misc_slime_01', wt_ooze_crimson: 'inv_misc_slime_01', wt_ooze_monstrous: 'inv_misc_slime_01',
    wt_screecher: 'ability_hunter_pet_raptor', wt_mraptor: 'ability_hunter_pet_raptor', wt_scythe: 'ability_hunter_pet_raptor', wt_razormaw: 'ability_hunter_pet_raptor', wt_sarltooth: 'ability_hunter_pet_raptor',
    wt_diron: 'achievement_character_dwarf_male', wt_tunneler: 'achievement_character_dwarf_male', wt_saboteur: 'achievement_character_dwarf_male', wt_demolitionist: 'achievement_character_dwarf_male', wt_balgaras: 'achievement_character_dwarf_male',
    hb_footpad: 'achievement_character_human_male', hb_thief: 'achievement_character_human_male', al_spy: 'achievement_character_human_male', al_sentry: 'achievement_character_human_male', al_saboteur: 'achievement_character_human_male', al_assassin: 'achievement_character_human_male', al_shadowy: 'achievement_character_human_male', al_nagaz: 'achievement_character_human_male', al_vardus: 'achievement_character_human_male',
    al_argus: 'spell_shadow_shadowbolt',
    hb_lion: 'ability_hunter_pet_cat', hb_hlion: 'ability_hunter_pet_cat',
    hb_snapjaw: 'ability_hunter_pet_turtle',
    /* Манекены полигона: мишень. */
    dummy_dps: 'ability_marksmanship', dummy_tank: 'ability_marksmanship', dummy_src: 'ability_marksmanship', trainingDummy: 'ability_marksmanship',
    /* Тернистая долина: звери — по виду, тролли, огры и люди — портреты рас, гоблины Торговой компании — голова гоблина. */
    st_ytiger: 'ability_mount_jungletiger', st_tiger: 'ability_mount_jungletiger', st_etiger: 'ability_mount_jungletiger', st_sindall: 'ability_mount_jungletiger', st_ypanther: 'ability_mount_blackpanther', st_panther: 'ability_mount_blackpanther', st_shadowmaw: 'ability_mount_blackpanther', st_bhagthera: 'ability_mount_blackpanther', st_raptor: 'ability_hunter_pet_raptor', st_lashtail: 'ability_hunter_pet_raptor', st_stalker: 'ability_hunter_pet_raptor', st_tethis: 'ability_hunter_pet_raptor', st_bangalash: 'ability_mount_whitetiger', st_fighter: 'achievement_character_human_male', st_commando: 'achievement_character_human_male', st_headshrinker: 'achievement_character_human_male', st_guard: 'achievement_character_human_male', st_subchief: 'achievement_character_human_male', st_kurzen_boss: 'achievement_character_human_male', st_scout: 'achievement_character_troll_male', st_berserker: 'achievement_character_troll_male', st_mystic: 'achievement_character_troll_male', st_skullwar: 'achievement_character_troll_male', st_skullhunter: 'achievement_character_troll_male', st_splitpanther: 'ability_mount_blackpanther', st_maizoth: 'achievement_reputation_ogre', st_mauler: 'achievement_reputation_ogre', st_lord: 'achievement_reputation_ogre', st_geologist: 'achievement_goblinhead', st_miner: 'achievement_goblinhead', st_basilisk: 'inv_pet_-basilisk', st_croc: 'ability_hunter_pet_crocolisk', st_snapjaw: 'ability_hunter_pet_crocolisk', st_oldcroc: 'ability_hunter_pet_crocolisk', st_water: 'spell_frost_summonwaterelemental', st_gazban: 'spell_frost_summonwaterelemental', st_zombie: 'achievement_character_undead_male', st_maury: 'achievement_character_undead_male', st_jonjon: 'achievement_character_undead_male', st_chucky: 'achievement_character_undead_male', st_raider: 'achievement_character_human_male', st_swash: 'achievement_character_human_male', st_duncan: 'achievement_character_human_male', st_stillwater: 'achievement_character_human_male', st_keelhaul: 'achievement_character_human_male', st_firallon: 'achievement_character_human_male', st_gorilla: 'ability_hunter_pet_gorilla', st_ape: 'ability_hunter_pet_gorilla', st_konda: 'ability_hunter_pet_gorilla', st_mokk: 'ability_hunter_pet_gorilla', st_naga: 'inv_misc_nagamale', st_gorlash: 'achievement_reputation_ogre',
    /* Нагорье Арати: портреты рас; кобольды — свеча, каменный великан и водный элементаль — по своей стихии. */
    ar_dicaster: 'achievement_character_dwarf_male', ar_highwayman: 'achievement_character_human_male', ar_mercenary: 'achievement_character_human_male', ar_prowler: 'achievement_character_human_male', ar_conjuror: 'achievement_character_human_male', ar_magus: 'achievement_character_human_male', ar_marez: 'achievement_character_human_female', ar_otto: 'achievement_character_human_male', ar_falconcrest: 'achievement_character_human_male', ar_axe: 'achievement_character_troll_male', ar_doctor: 'achievement_character_troll_male', ar_shadow: 'achievement_character_troll_male', ar_korgresh: 'achievement_reputation_ogre', ar_shaman: 'achievement_reputation_ogre', ar_lord: 'achievement_reputation_ogre', ar_mauler: 'achievement_reputation_ogre', ar_courier: 'achievement_character_undead_female', ar_bodyguard: 'achievement_character_undead_male', ar_jorell: 'achievement_character_undead_male', ar_peon: 'achievement_character_orc_male', ar_grunt: 'achievement_character_orc_male', ar_kobold: 'inv_misc_candle_01', ar_digger: 'inv_misc_candle_01', ar_fozruk: 'spell_nature_earthquake', ar_sleeby: 'inv_misc_candle_01', ar_znort: 'inv_misc_candle_01', ar_raider: 'inv_misc_nagamale', ar_sorceress: 'inv_misc_nagafemale', ar_surge: 'spell_frost_summonwaterelemental',
    /* Дун Морог: белые трогги — головы своих моделей, тролли — портрет расы. */
    dun_crag: 'ability_hunter_pet_boar', dun_lcrag: 'ability_hunter_pet_boar', dun_ecrag: 'ability_hunter_pet_boar', dun_ybear: 'ability_hunter_pet_bear', dun_bear: 'ability_hunter_pet_bear', dun_leopard: 'ability_hunter_pet_cat', dun_ywendigo: 'creature_929', dun_wendigo: 'creature_950', dun_oldbeard: 'creature_1050', dun_vagashbeast: 'creature_1050', dun_mangeclaw: 'ability_hunter_pet_bear', dun_skull: 'creature_726', dun_bone: 'creature_726', dun_leper: 'creature_6921', dun_seer: 'achievement_character_troll_male', dun_hunter: 'achievement_character_troll_male',
    dun_ywolf: 'ability_hunter_pet_wolf', dun_wolf: 'ability_hunter_pet_wolf', dun_trogg: 'creature_606', dun_burly: 'creature_611', dun_boar: 'ability_hunter_pet_boar', dun_whelp: 'achievement_character_troll_male', dun_novice: 'achievement_character_troll_male', dun_griknir: 'achievement_character_troll_male',
    /* Лок Модан: у троггов значка в WoW нет — голова с картинки их модели на Wowhead (scripts/icon_assets.py --portrait), у кобольдов — свеча, как у других кобольдов. */
    lm_trogg: 'creature_763', lm_scout: 'creature_764', lm_skull: 'creature_160', lm_seer: 'creature_764', lm_shaman: 'creature_763', lm_bone: 'creature_722', lm_grawmug: 'creature_1194', lm_gnasher: 'creature_721', lm_brawler: 'creature_721', lm_digger: 'creature_722', lm_geomancer: 'creature_160', lm_vermin: 'inv_misc_candle_01', lm_ratscout: 'inv_misc_candle_01', lm_boar: 'ability_hunter_pet_boar', lm_oldboar: 'ability_hunter_pet_boar', lm_buzzard: 'ability_hunter_pet_vulture', lm_bear: 'ability_hunter_pet_bear', lm_spider: 'ability_hunter_pet_spider', lm_woodspider: 'ability_hunter_pet_spider', lm_croc: 'ability_hunter_pet_crocolisk', lm_sooty: 'ability_hunter_pet_bear', lm_ogre: 'achievement_reputation_ogre', lm_brute: 'achievement_reputation_ogre', lm_enforcer: 'achievement_reputation_ogre', lm_choksul: 'achievement_reputation_ogre', lm_raider: 'achievement_character_dwarf_male',
    ef_wolf: 'ability_hunter_pet_wolf', ef_murloc: 'achievement_reputation_murlocoracle', ef_lurker: 'achievement_reputation_murlocoracle', wf_highwayman: 'inv_leather_a_03defias', wf_pathstalker: 'inv_leather_a_03defias', wf_knuckle: 'inv_leather_a_03defias', rr_condor: 'ability_hunter_pet_vulture', rr_goretusk: 'ability_hunter_pet_boar',
    al_ogre: 'achievement_reputation_ogre', al_brute: 'achievement_reputation_ogre', al_warmonger: 'achievement_reputation_ogre', al_muckrake: 'achievement_reputation_ogre',
    /* Бесплодные земли: звери и огры — по виду, дворфы Кузни Теней, элементали, трогги и големы — головы своих моделей; у драконов на картинке модели головы не видно — значок дракона. */
    td_ysaber: 'ability_mount_blackpanther', td_msaber: 'ability_mount_blackpanther', td_saber: 'ability_mount_blackpanther', td_yboar: 'ability_hunter_pet_boar', td_boar: 'ability_hunter_pet_boar', td_webspider: 'ability_hunter_pet_spider', td_lurker: 'ability_hunter_pet_spider', td_githyiss: 'ability_hunter_pet_spider', td_sathrah: 'ability_hunter_pet_spider', td_owl: 'ability_hunter_pet_owl', td_grell: 'creature_6806', td_grellkin: 'creature_3023', td_vgrell: 'creature_6811', td_melenas: 'creature_1013', td_mystic: 'creature_6804', td_ambusher: 'creature_3024', td_shaman: 'creature_897', td_pathfinder: 'creature_6802', td_ferocitasboss: 'creature_1996', td_ursalboss: 'creature_6818', td_rageclaw: 'creature_6231', td_timberling: 'creature_3033', td_trampler: 'creature_3034', td_mire: 'creature_863', td_oakenboss: 'creature_2567', td_blackmoss: 'creature_1549', td_harpy: 'creature_3021', td_fury: 'creature_3022',
    bl_coyote: 'ability_hunter_pet_wolf', bl_fcoyote: 'ability_hunter_pet_wolf', bl_ecoyote: 'ability_hunter_pet_wolf', bl_rcoyote: 'ability_hunter_pet_wolf', bl_sbuzzard: 'ability_hunter_pet_vulture', bl_buzzard: 'ability_hunter_pet_vulture', bl_gbuzzard: 'ability_hunter_pet_vulture', bl_lelem: 'creature_1161', bl_elem: 'creature_171', bl_gelem: 'creature_14328', bl_eelem: 'creature_8550', bl_famretor: 'creature_1162', bl_tunneler: 'creature_4932', bl_darkweaver: 'creature_4933', bl_chanter: 'creature_4935', bl_warrior: 'creature_4936', bl_infernus: 'creature_5488', bl_owarrior: 'achievement_reputation_ogre', bl_mystic: 'achievement_reputation_ogre', bl_ogre: 'achievement_reputation_ogre', bl_brute: 'achievement_reputation_ogre', bl_wyrmhunter: 'achievement_reputation_ogre', bl_mauler: 'achievement_reputation_ogre', bl_oshaman: 'achievement_reputation_ogre', bl_ogremage: 'achievement_reputation_ogre', bl_thogrun: 'achievement_reputation_ogre', bl_bonesnapper: 'creature_1194', bl_murdaloc: 'creature_1194', bl_surveyor: 'creature_6051', bl_digger: 'creature_6052', bl_ruffian: 'creature_6053', bl_rockchewer: 'creature_721', bl_cavehunter: 'creature_722', bl_magregan: 'creature_4938', bl_obsidian: 'creature_2695', bl_whelp: 'creature_715', bl_guardian: 'achievement_boss_onyxia', bl_blacklash: 'achievement_boss_onyxia', bl_hematus: 'achievement_boss_onyxia', bl_exile: 'creature_9588', bl_myzrael: 'creature_1165',
    ds_crab: 'creature_1000', ds_raider: 'achievement_reputation_murlocoracle', ds_pathfinder: 'creature_1010', ds_windtalker: 'creature_6820', ds_rabidbear: 'ability_hunter_pet_bear', ds_cub: 'ability_hunter_pet_bear', ds_mother: 'ability_hunter_pet_bear', ds_sprite: 'creature_2452', ds_grell: 'creature_1015', ds_satyr: 'creature_1013', ds_cursed: 'creature_985', ds_writhing: 'creature_5430', ds_wailing: 'creature_10690', ds_anayaboss: 'creature_1937', ds_moonkin: 'creature_9389',
    sw_youngcroc: 'ability_hunter_pet_crocolisk', sw_spinner: 'ability_hunter_pet_spider', sw_jaguar: 'ability_hunter_pet_cat', sw_snapper: 'ability_hunter_pet_turtle', sw_muckdweller: 'creature_628', sw_mudlurker: 'creature_628', sw_hunter: 'creature_152', sw_fisherman: 'creature_152', sw_seer: 'creature_4688', sw_noboru: 'creature_10920', rare_wyrmak: 'creature_7976'
  };
  /* Владелец 2026-12-09: питомцы — иконки призыва WoW вместо смайликов (ключ — вид питомца, u.spec). */
  const PET_WOW_ICON = { imp: 'spell_shadow_summonimp', voidwalker: 'spell_shadow_summonvoidwalker', succubus: 'spell_shadow_summonsuccubus', felhunter: 'spell_shadow_summonfelhunter',
    turtle: 'ability_hunter_pet_turtle', cat: 'ability_hunter_pet_cat', wolf: 'ability_hunter_pet_wolf', owl: 'ability_hunter_pet_owl' };
  /* Значок питомца в блоке «Питомец» — та же иконка призыва Classic, что у питомца в бою (владелец 2026-12-16: демоны показаны как навыки). */
  function petWowIcon(k) { const n = PET_WOW_ICON[k]; return n ? '<span class="az-skill-icon" aria-hidden="true"><img src="https://wow.zamimg.com/images/wow/icons/large/' + n + '.jpg" alt="" draggable="false"></span>' : ''; }
  function enemyWowIcon(u) { const n = u && (u.totem ? B.enemySkills.DATA.spells[u.totem].icon : u.side === 'enemy' ? ENEMY_WOW_ICON[u.key] : u.pet && (ENEMY_WOW_ICON[u.called] || PET_WOW_ICON[u.spec])); return n ? '<span class="az-crw"><img src="https://wow.zamimg.com/images/wow/icons/large/' + n + '.jpg" alt="" draggable="false"></span>' : ''; }
  /* Значок WoW вместо смайлика (владелец 2026-12-23: «убирай смайлики везде — заменяй на аналоги из вов»): одно место, где назначение интерфейса
     связано с иконкой. unknown — «?», как в самом WoW, когда иконки нет. */
  const UI_ICON = { stone: 'inv_misc_gem_sapphire_02', lock: 'inv_misc_key_14', group: 'inv_misc_groupneedmore', fight: 'ability_dualwield', death: 'inv_misc_bone_humanskull_01', win: 'inv_misc_ribbon_01',
    wait: 'inv_misc_pocketwatch_01', skip: 'ability_rogue_sprint', tavern: 'inv_drink_04', coins: 'inv_misc_coin_02', target: 'ability_marksmanship', heal: 'spell_holy_flashheal', tank: 'ability_warrior_defensivestance',
    styleTwo: 'ability_warrior_savageblow', styleShield: 'inv_shield_05', unknown: 'inv_misc_questionmark',
    teleport: 'spell_arcane_teleportstormwind', flight: 'ability_mount_gryphon_01', ship: 'inv_misc_spyglass_03', hearth: 'inv_misc_rune_01', mail: 'inv_letter_15', shop: 'inv_misc_bag_10', talk: 'inv_misc_note_01', gather: 'inv_tradeskillitem_03', travelform: 'ability_druid_travelform', resurrection: 'spell_holy_resurrection' };
  /* Знак в строке и в журнале — без чёрного фона, если такая картинка есть (src/assets/icons/clear, владелец 2026-12-27); в ячейках фон остаётся. */
  function gameIcon(k, own) { const icon = own || UI_ICON[k], n = (window.AZ_ICON_DATA && window.AZ_ICON_DATA['clear_' + icon] ? 'clear_' : '') + icon; return '<img class="game-ic' + (k === 'stone' ? ' gem' : '') + '" src="https://wow.zamimg.com/images/wow/icons/large/' + n + '.jpg" alt="" draggable="false">'; }
  const UI_SIGN = { plus: 'M10 3v14M3 10h14', minus: 'M3 10h14', full: 'M3 7V3h4M13 3h4v4M17 13v4h-4M7 17H3v-4', exit: 'M7 3v4H3M17 7h-4V3M13 17v-4h4M3 13h4v4', here: 'M3 10a7 7 0 0 1 14 0a7 7 0 0 1-14 0M9.4 10a.6.6 0 0 1 1.2 0a.6.6 0 0 1-1.2 0', gear: 'M8.4 4.1L8.7 1.7L11.3 1.7L11.6 4.1L13.1 4.7L14.9 3.2L16.8 5.1L15.3 7.0L15.9 8.4L18.3 8.7L18.3 11.3L15.9 11.6L15.3 13.0L16.8 14.9L14.9 16.8L13.1 15.3L11.6 15.9L11.3 18.3L8.7 18.3L8.4 15.9L7.0 15.3L5.1 16.8L3.2 14.9L4.7 13.0L4.1 11.6L1.7 11.3L1.7 8.7L4.1 8.4L4.7 6.9L3.2 5.1L5.1 3.2L6.9 4.7zM7.4 10a2.6 2.6 0 0 1 5.2 0a2.6 2.6 0 0 1-5.2 0' }; /* знаки на кнопках рисунком: буква шрифта стоит не по центру */
  /* Кнопки на карте — простым контуром, как здания в меню «Город» (script-17), а не картинкой (владелец 2026-12-27). */
  const LINE_ICON = {
    sprint: 'M14.5 5.5a1.8 1.8 0 1 0 0-.01zM7 9.5l4-2 3 1.5-2.5 5 3.5 2.5V21M11.5 14l-2 3.5H5M14 9l2 2.5h3M2.5 7h3M2 11h3',
    worldmap: 'M3 6.5L9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20zM9 4v13.5M15 6.5V20',
    teleport: 'M12 3c4 0 6.5 4 6.5 9s-2.5 9-6.5 9-6.5-4-6.5-9S8 3 12 3zM12 7.5l1.2 3.3 3.3 1.2-3.3 1.2-1.2 3.3-1.2-3.3L7.5 12l3.3-1.2z',
    hearth: 'M9 3.5c3-.8 6.5 0 8.7 2.2 2.5 2.3 3.5 5.5 2.7 8.8-.8 3.5-3.9 6-7.9 6.2-4.2.2-7.8-1.7-8.8-5.2C2.6 11 4.6 4.7 9 3.5zM12 12.3a1 1 0 0 1 1.3-1.2 2.3 2.3 0 0 1 .3 3.7 3.4 3.4 0 0 1-5.2-2.6 4.4 4.4 0 0 1 4.6-4.6 4.9 4.9 0 0 1 4.3 3.4'
  };
  function lineIcon(k) { return '<svg class="line-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="' + LINE_ICON[k] + '"/></svg>'; }
  function signIcon(k) { return '<svg class="ui-sign" viewBox="0 0 20 20" aria-hidden="true"><path d="' + UI_SIGN[k] + '"/></svg>'; }
  function stonesHtml(n) { return n + ' ' + gameIcon('stone'); }
  function unitBadge(u) { return u && u.side === 'hero' && !u.pet && B.CLASSES[u.cls] ? classBadge(u.cls,u.spec,formFace(u.form)) : (enemyWowIcon(u) || (u ? gameIcon('unknown') : '')); }


  // Image metadata belongs to the presentation layer, never to Battle state.
  const AZ_ASSET_REGISTRY = JSON.parse(document.getElementById('az-asset-manifest').textContent);
  /* Владелец, 27 ноября: умения из поздних дополнений заменены классическими (ключи сохранены): «Удар воина Света» → «Печать праведности», «Верный выстрел» → «Шокирующий выстрел» (Э7: имя и иконка — в манифесте script-04). */
  (function () {
    const icon = function (name, file) { return { name: name, icon: file, url: 'https://wow.zamimg.com/images/wow/icons/large/' + file + '.jpg', category: 'active', verified: true }; };
    const fix = { crusader: icon('Печать праведности', 'ability_thunderbolt') }; /* steady — «Шокирующий выстрел» прямо в манифесте (script-04, Э7) */
    Object.keys(fix).forEach(function (k) {
      if (AZ_ASSET_REGISTRY.assets && AZ_ASSET_REGISTRY.assets['skill:' + k]) AZ_ASSET_REGISTRY.assets['skill:' + k] = fix[k];
      if (AZ_ASSET_REGISTRY.skills && AZ_ASSET_REGISTRY.skills[k]) AZ_ASSET_REGISTRY.skills[k] = fix[k];
    });
  })();
  /* TALENT-03: иконки Classic для новых умений и таланта «Шквал» (Wowhead, как остальные иконки умений). */
  [['ultraise', 'spell_holy_resurrection'], ['ulthunt', 'ability_mount_jungletiger'], ['ultstorm', 'spell_frost_icestorm'], ['ultstars', 'spell_nature_starfall'], ['ultinfernal', 'spell_shadow_summoninfernal'], ['ultavatar', 'ability_racial_avatar'], ['ultshade', 'ability_ambush'], ['ultgrove', 'spell_nature_forceofnature']].forEach(function (x) { /* ульты именных легенд (05/237) */
    AZ_ASSET_REGISTRY.assets['skill:' + x[0]] = { name: B.SKILLS[x[0]].name, icon: x[1], url: 'https://wow.zamimg.com/images/wow/icons/large/' + x[1] + '.jpg', category: 'active', verified: false };
  });
  AZ_ASSET_REGISTRY.assets["skill:shieldblock"] = { name: "Блок щитом", icon: "ability_defend", url: 'https://wow.zamimg.com/images/wow/icons/large/ability_defend.jpg', category: "active", verified: true };
  AZ_ASSET_REGISTRY.assets["skill:concussion"] = { name: "Оглушающий удар", icon: "ability_thunderbolt", url: 'https://wow.zamimg.com/images/wow/icons/large/ability_thunderbolt.jpg', category: "active", verified: true };
  /* CLASS-01 (owner 2026-11-28): Classic icons of the warrior trainer abilities, vendored by scripts/icon_assets.py */
  AZ_ASSET_REGISTRY.assets["skill:hamstring"] = { name: "Подрезать сухожилия", icon: "ability_shockwave", url: 'https://wow.zamimg.com/images/wow/icons/large/ability_shockwave.jpg', category: "active", verified: true };
  AZ_ASSET_REGISTRY.assets["skill:bloodrage"] = { name: "Кровавая ярость", icon: "ability_racial_bloodrage", url: 'https://wow.zamimg.com/images/wow/icons/large/ability_racial_bloodrage.jpg', category: "active", verified: true };
  AZ_ASSET_REGISTRY.assets["skill:sunder"] = { name: "Раскол брони", icon: "ability_warrior_sunder", url: 'https://wow.zamimg.com/images/wow/icons/large/ability_warrior_sunder.jpg', category: "active", verified: true };
  AZ_ASSET_REGISTRY.assets["skill:overpower"] = { name: "Превосходство", icon: "ability_meleedamage", url: 'https://wow.zamimg.com/images/wow/icons/large/ability_meleedamage.jpg', category: "active", verified: true };
  AZ_ASSET_REGISTRY.assets["skill:demoshout"] = { name: "Деморализующий крик", icon: "ability_warrior_warcry", url: 'https://wow.zamimg.com/images/wow/icons/large/ability_warrior_warcry.jpg', category: "active", verified: true };
  AZ_ASSET_REGISTRY.assets["skill:mockingblow"] = { name: "Дразнящий удар", icon: "ability_warrior_punishingblow", url: 'https://wow.zamimg.com/images/wow/icons/large/ability_warrior_punishingblow.jpg', category: "active", verified: true };
  AZ_ASSET_REGISTRY.assets["skill:disarm"] = { name: "Разоружение", icon: "ability_warrior_disarm", url: 'https://wow.zamimg.com/images/wow/icons/large/ability_warrior_disarm.jpg', category: "active", verified: true };
  AZ_ASSET_REGISTRY.assets["skill:retaliation"] = { name: "Возмездие", icon: "ability_warrior_challange", url: 'https://wow.zamimg.com/images/wow/icons/large/ability_warrior_challange.jpg', category: "active", verified: true };
  AZ_ASSET_REGISTRY.assets["skill:intimshout"] = { name: "Устрашающий крик", icon: "ability_golemthunderclap", url: 'https://wow.zamimg.com/images/wow/icons/large/ability_golemthunderclap.jpg', category: "active", verified: true };
  AZ_ASSET_REGISTRY.assets["skill:challshout"] = { name: "Вызывающий крик", icon: "ability_bullrush", url: 'https://wow.zamimg.com/images/wow/icons/large/ability_bullrush.jpg', category: "active", verified: true };
  AZ_ASSET_REGISTRY.assets["skill:shieldbash"] = { name: "Удар щитом", icon: "ability_warrior_shieldbash", url: 'https://wow.zamimg.com/images/wow/icons/large/ability_warrior_shieldbash.jpg', category: "active", verified: true };
  /* Воин 32–50 (владелец 2026-12-10): иконки Classic, вендорятся scripts/icon_assets.py */
  AZ_ASSET_REGISTRY.assets["skill:berserkerrage"] = { name: "Ярость берсерка", icon: "spell_nature_ancestralguardian", url: 'https://wow.zamimg.com/images/wow/icons/large/spell_nature_ancestralguardian.jpg', category: "active", verified: true };
  AZ_ASSET_REGISTRY.assets["skill:pummel"] = { name: "Зуботычина", icon: "inv_gauntlets_04", url: 'https://wow.zamimg.com/images/wow/icons/large/inv_gauntlets_04.jpg', category: "active", verified: true };
  AZ_ASSET_REGISTRY.assets["skill:recklessness"] = { name: "Безрассудство", icon: "ability_criticalstrike", url: 'https://wow.zamimg.com/images/wow/icons/large/ability_criticalstrike.jpg', category: "active", verified: true };
  /* Жрец 14–40 (владелец 2026-12-10): иконки Classic, вендорятся scripts/icon_assets.py */
  AZ_ASSET_REGISTRY.assets["skill:greatheal"] = { name: "Великое исцеление", icon: "spell_holy_greaterheal", url: 'https://wow.zamimg.com/images/wow/icons/large/spell_holy_greaterheal.jpg', category: "active", verified: true };
  AZ_ASSET_REGISTRY.assets["skill:shackle"] = { name: "Сковывание нежити", icon: "spell_nature_slow", url: 'https://wow.zamimg.com/images/wow/icons/large/spell_nature_slow.jpg', category: "active", verified: true };
  AZ_ASSET_REGISTRY.assets["skill:curedisease"] = { name: "Излечение болезни", icon: "spell_holy_nullifydisease", url: 'https://wow.zamimg.com/images/wow/icons/large/spell_holy_nullifydisease.jpg', category: "active", verified: true };
  AZ_ASSET_REGISTRY.assets["skill:abolishdisease"] = { name: "Устранение болезни", icon: "spell_nature_nullifydisease", url: 'https://wow.zamimg.com/images/wow/icons/large/spell_nature_nullifydisease.jpg', category: "active", verified: true };
  AZ_ASSET_REGISTRY.assets["skill:mindcontrol"] = { name: "Контроль над разумом", icon: "spell_shadow_shadowworddominate", url: 'https://wow.zamimg.com/images/wow/icons/large/spell_shadow_shadowworddominate.jpg', category: "active", verified: true };
  AZ_ASSET_REGISTRY.assets["skill:dispelmagic"] = { name: "Рассеивание заклинаний", icon: "spell_holy_dispelmagic", url: 'https://wow.zamimg.com/images/wow/icons/large/spell_holy_dispelmagic.jpg', category: "active", verified: true };
  AZ_ASSET_REGISTRY.assets["effect:battleshout"] = { name: "Боевой крик", icon: "ability_warrior_battleshout", url: 'https://wow.zamimg.com/images/wow/icons/large/ability_warrior_battleshout.jpg', category: "passive", verified: true };
  AZ_ASSET_REGISTRY.assets["effect:parry"] = { name: "Парирование", icon: "ability_parry", url: 'https://wow.zamimg.com/images/wow/icons/large/ability_parry.jpg', category: "passive", verified: true };
  AZ_ASSET_REGISTRY.assets["effect:battlestance"] = { name: "Боевая стойка", icon: "ability_warrior_offensivestance", url: 'https://wow.zamimg.com/images/wow/icons/large/ability_warrior_offensivestance.jpg', category: "passive", verified: true };
  AZ_ASSET_REGISTRY.assets["effect:defstance"] = { name: "Оборонительная стойка", icon: "ability_warrior_defensivestance", url: 'https://wow.zamimg.com/images/wow/icons/large/ability_warrior_defensivestance.jpg', category: "passive", verified: true };
  AZ_ASSET_REGISTRY.assets["effect:berserkerstance"] = { name: "Стойка берсерка", icon: "ability_racial_avatar", url: 'https://wow.zamimg.com/images/wow/icons/large/ability_racial_avatar.jpg', category: "passive", verified: true };
  AZ_ASSET_REGISTRY.assets["skill:laststand"] = { name: "Ни шагу назад", icon: "spell_holy_ashestoashes", url: 'https://wow.zamimg.com/images/wow/icons/large/spell_holy_ashestoashes.jpg', category: "active", verified: true };
  AZ_ASSET_REGISTRY.assets["skill:piercinghowl"] = { name: "Пронзительный вой", icon: "spell_shadow_deathscream", url: 'https://wow.zamimg.com/images/wow/icons/large/spell_shadow_deathscream.jpg', category: "active", verified: true };
  AZ_ASSET_REGISTRY.assets["talent:flurry"] = { name: "Шквал", icon: "ability_ghoulfrenzy", url: 'https://wow.zamimg.com/images/wow/icons/large/ability_ghoulfrenzy.jpg', category: "passive", verified: true };
  AZ_ASSET_REGISTRY.assets["skill:sweeping"] = { name: "Размашистые удары", icon: "ability_rogue_slicedice", url: 'https://wow.zamimg.com/images/wow/icons/large/ability_rogue_slicedice.jpg', category: "active", verified: true };
  /* Разбойник 1.12 (Э7): иконки Classic, вендорятся scripts/icon_assets.py */
  AZ_ASSET_REGISTRY.assets["skill:stealth"] = { name: "Незаметность", icon: "ability_stealth", url: 'https://wow.zamimg.com/images/wow/icons/large/ability_stealth.jpg', category: "active", verified: true };
  AZ_ASSET_REGISTRY.assets["skill:gouge"] = { name: "Парализующий удар", icon: "ability_gouge", url: 'https://wow.zamimg.com/images/wow/icons/large/ability_gouge.jpg', category: "active", verified: true };
  AZ_ASSET_REGISTRY.assets["skill:sprint"] = { name: "Спринт", icon: "ability_rogue_sprint", url: 'https://wow.zamimg.com/images/wow/icons/large/ability_rogue_sprint.jpg', category: "active", verified: true };
  AZ_ASSET_REGISTRY.assets["skill:sap"] = { name: "Ошеломление", icon: "ability_sap", url: 'https://wow.zamimg.com/images/wow/icons/large/ability_sap.jpg', category: "active", verified: true };
  AZ_ASSET_REGISTRY.assets["skill:kick"] = { name: "Пинок", icon: "ability_kick", url: 'https://wow.zamimg.com/images/wow/icons/large/ability_kick.jpg', category: "active", verified: true };
  AZ_ASSET_REGISTRY.assets["skill:garrote"] = { name: "Гаррота", icon: "ability_rogue_garrote", url: 'https://wow.zamimg.com/images/wow/icons/large/ability_rogue_garrote.jpg', category: "active", verified: true };
  AZ_ASSET_REGISTRY.assets["skill:exposearmor"] = { name: "Ослабление доспеха", icon: "ability_warrior_riposte", url: 'https://wow.zamimg.com/images/wow/icons/large/ability_warrior_riposte.jpg', category: "active", verified: true };
  AZ_ASSET_REGISTRY.assets["skill:feint"] = { name: "Ложный выпад", icon: "ability_rogue_feint", url: 'https://wow.zamimg.com/images/wow/icons/large/ability_rogue_feint.jpg', category: "active", verified: true };
  AZ_ASSET_REGISTRY.assets["skill:instantpoison"] = { name: "Быстродействующий яд", icon: "ability_poisons", url: 'https://wow.zamimg.com/images/wow/icons/large/ability_poisons.jpg', category: "active", verified: true };
  AZ_ASSET_REGISTRY.assets["skill:cripplingpoison"] = { name: "Калечащий яд", icon: "ability_poisonsting", url: 'https://wow.zamimg.com/images/wow/icons/large/ability_poisonsting.jpg', category: "active", verified: true };
  AZ_ASSET_REGISTRY.assets["skill:mindpoison"] = { name: "Дурманящий яд", icon: "spell_nature_nullifydisease", url: 'https://wow.zamimg.com/images/wow/icons/large/spell_nature_nullifydisease.jpg', category: "active", verified: true };
  AZ_ASSET_REGISTRY.assets["skill:woundpoison"] = { name: "Нейтрализующий яд", icon: "inv_misc_herb_16", url: 'https://wow.zamimg.com/images/wow/icons/large/inv_misc_herb_16.jpg', category: "active", verified: true };
  AZ_ASSET_REGISTRY.assets["skill:cheapshot"] = { name: "Подлый трюк", icon: "ability_cheapshot", url: 'https://wow.zamimg.com/images/wow/icons/large/ability_cheapshot.jpg', category: "active", verified: true };
  AZ_ASSET_REGISTRY.assets["skill:kidneyshot"] = { name: "Удар по почкам", icon: "ability_rogue_kidneyshot", url: 'https://wow.zamimg.com/images/wow/icons/large/ability_rogue_kidneyshot.jpg', category: "active", verified: true };
  AZ_ASSET_REGISTRY.assets["skill:blind"] = { name: "Ослепление", icon: "spell_shadow_mindsteal", url: 'https://wow.zamimg.com/images/wow/icons/large/spell_shadow_mindsteal.jpg', category: "active", verified: true };
  AZ_ASSET_REGISTRY.assets["skill:riposte"] = { name: "Ответный удар", icon: "ability_warrior_challange", url: 'https://wow.zamimg.com/images/wow/icons/large/ability_warrior_challange.jpg', category: "active", verified: true };
  AZ_ASSET_REGISTRY.assets["skill:adrenaline"] = { name: "Выброс адреналина", icon: "spell_shadow_shadowworddominate", url: 'https://wow.zamimg.com/images/wow/icons/large/spell_shadow_shadowworddominate.jpg', category: "active", verified: true };
  AZ_ASSET_REGISTRY.assets["skill:ghostlystrike"] = { name: "Призрачный удар", icon: "spell_shadow_curse", url: 'https://wow.zamimg.com/images/wow/icons/large/spell_shadow_curse.jpg', category: "active", verified: true };
  AZ_ASSET_REGISTRY.assets["skill:hemorrhage"] = { name: "Кровоизлияние", icon: "spell_shadow_lifedrain", url: 'https://wow.zamimg.com/images/wow/icons/large/spell_shadow_lifedrain.jpg', category: "active", verified: true };
  AZ_ASSET_REGISTRY.assets["skill:premeditation"] = { name: "Умысел", icon: "spell_shadow_possession", url: 'https://wow.zamimg.com/images/wow/icons/large/spell_shadow_possession.jpg', category: "active", verified: true };
  AZ_ASSET_REGISTRY.assets['effect:instantpoison'] = { name: 'Быстродействующий яд', icon: 'ability_poisons', url: 'https://wow.zamimg.com/images/wow/icons/large/ability_poisons.jpg', category: 'passive', verified: true };
  AZ_ASSET_REGISTRY.assets['effect:deadlypoison'] = { name: 'Смертельный яд', icon: 'ability_rogue_dualweild', url: 'https://wow.zamimg.com/images/wow/icons/large/ability_rogue_dualweild.jpg', category: 'passive', verified: true };
  AZ_ASSET_REGISTRY.assets['effect:cripplingpoison'] = { name: 'Калечащий яд', icon: 'ability_poisonsting', url: 'https://wow.zamimg.com/images/wow/icons/large/ability_poisonsting.jpg', category: 'passive', verified: true };
  AZ_ASSET_REGISTRY.assets['effect:mindpoison'] = { name: 'Дурманящий яд', icon: 'spell_nature_nullifydisease', url: 'https://wow.zamimg.com/images/wow/icons/large/spell_nature_nullifydisease.jpg', category: 'passive', verified: true };
  AZ_ASSET_REGISTRY.assets['effect:woundpoison'] = { name: 'Нейтрализующий яд', icon: 'inv_misc_herb_16', url: 'https://wow.zamimg.com/images/wow/icons/large/inv_misc_herb_16.jpg', category: 'passive', verified: true };
  AZ_ASSET_REGISTRY.assets["auto:druid:bear"] = { name: B.AUTO_NAME.melee, icon: "ability_racial_bearform", url: 'https://wow.zamimg.com/images/wow/icons/large/ability_racial_bearform.jpg', category: "auto", verified: false };
  const AZ_REFS = new WeakMap();
  function registerAz(obj,key) { if(obj && AZ_ASSET_REGISTRY.assets[key]) AZ_REFS.set(obj,key); }
  AZ_ASSET_REGISTRY.assets['skill:pbloodpact'] = { name: 'Кровавый договор', icon: 'spell_shadow_bloodboil', url: 'https://wow.zamimg.com/images/wow/icons/large/spell_shadow_bloodboil.jpg', category: 'active', verified: true };
  AZ_ASSET_REGISTRY.assets['skill:psacrifice'] = { name: 'Жертвоприношение', icon: 'spell_shadow_sacrificialshield', url: 'https://wow.zamimg.com/images/wow/icons/large/spell_shadow_sacrificialshield.jpg', category: 'active', verified: true };
  Object.keys(B.SKILLS).forEach(function(id) { registerAz(B.SKILLS[id],'skill:'+id); });
  Object.keys(B.AUTO).forEach(function(cls) { registerAz(B.AUTO[cls],'auto:'+cls); });
  registerAz(B.AUTO_DEFAULT,'auto:default');
  /* Bug hunt 2026-11-28: the training mage, priest and warlock staff swing uses the Classic staff icon (the druid staff), not an emoji. */
  AZ_ASSET_REGISTRY.assets['auto:training-staff'] = { name: B.AUTO_NAME.melee, icon: 'inv_staff_08', url: 'https://wow.zamimg.com/images/wow/icons/large/inv_staff_08.jpg', category: 'auto', verified: false };
  registerAz(B.autoOf('mage', null), 'auto:training-staff');
  /* Bug hunt 2026-11-28, finding 1.2: Classic icons for whole-fight effects shown in the hero tab. */
  AZ_ASSET_REGISTRY.assets['effect:frostarmor'] = { name: 'Морозный доспех', icon: 'spell_frost_frostarmor02', url: 'https://wow.zamimg.com/images/wow/icons/large/spell_frost_frostarmor02.jpg', category: 'passive', verified: true };
  /* Э7: маг 1.12 — доспех по спеку и уровню и Чародейский интеллект весь бой (magePermanent, 226); иконки Classic. */
  AZ_ASSET_REGISTRY.assets['effect:icearmor'] = { name: 'Ледяной доспех', icon: 'spell_frost_frostarmor02', url: 'https://wow.zamimg.com/images/wow/icons/large/spell_frost_frostarmor02.jpg', category: 'passive', verified: true };
  AZ_ASSET_REGISTRY.assets['effect:magearmor'] = { name: 'Магический доспех', icon: 'spell_magearmor', url: 'https://wow.zamimg.com/images/wow/icons/large/spell_magearmor.jpg', category: 'passive', verified: true };
  AZ_ASSET_REGISTRY.assets['effect:arcint'] = { name: 'Чародейский интеллект', icon: 'spell_holy_magicalsentry', url: 'https://wow.zamimg.com/images/wow/icons/large/spell_holy_magicalsentry.jpg', category: 'passive', verified: true };
  /* Э7: Шкура демона и Демонический доспех чернокнижника 1.12 — весь бой (warlockPermanent, 229); в Classic у обоих одна иконка. */
  AZ_ASSET_REGISTRY.assets['effect:demonskin'] = { name: 'Шкура демона', icon: 'spell_shadow_ragingscream', url: 'https://wow.zamimg.com/images/wow/icons/large/spell_shadow_ragingscream.jpg', category: 'passive', verified: true };
  AZ_ASSET_REGISTRY.assets['effect:demonarmor'] = { name: 'Демонический доспех', icon: 'spell_shadow_ragingscream', url: 'https://wow.zamimg.com/images/wow/icons/large/spell_shadow_ragingscream.jpg', category: 'passive', verified: true };
  /* Э7: друид 1.12 — иконки эффектов Classic (Wowhead); иконки умений — в реестре script-04. */
  AZ_ASSET_REGISTRY.assets['effect:thorns'] = { name: 'Шипы', icon: 'spell_nature_thorns', url: 'https://wow.zamimg.com/images/wow/icons/large/spell_nature_thorns.jpg', category: 'passive', verified: true };
  AZ_ASSET_REGISTRY.assets['effect:natgrace'] = { name: 'Благоволение природы', icon: 'spell_nature_naturesblessing', url: 'https://wow.zamimg.com/images/wow/icons/large/spell_nature_naturesblessing.jpg', category: 'passive', verified: true };
  AZ_ASSET_REGISTRY.assets['effect:motw'] = { name: 'Знак дикой природы', icon: 'spell_nature_regeneration', url: 'https://wow.zamimg.com/images/wow/icons/large/spell_nature_regeneration.jpg', category: 'passive', verified: true };
  AZ_ASSET_REGISTRY.assets['effect:pwsward'] = { name: 'Слово силы: Щит', icon: 'spell_holy_powerwordshield', url: 'https://wow.zamimg.com/images/wow/icons/large/spell_holy_powerwordshield.jpg', category: 'passive', verified: true };
  AZ_ASSET_REGISTRY.assets['effect:rf'] = { name: 'Праведное неистовство', icon: 'spell_holy_sealoffury', url: 'https://wow.zamimg.com/images/wow/icons/large/spell_holy_sealoffury.jpg', category: 'passive', verified: true };
  AZ_ASSET_REGISTRY.assets['effect:retaura'] = { name: 'Аура воздаяния', icon: 'spell_holy_auraoflight', url: 'https://wow.zamimg.com/images/wow/icons/large/spell_holy_auraoflight.jpg', category: 'passive', verified: true };
  /* Паладин 1.12 (владелец 2026-12-06): аура — состояние спека, как стойка воина; иконки Classic для окна героя и книги. */
  AZ_ASSET_REGISTRY.assets['effect:devotion'] = { name: 'Аура благочестия', icon: 'spell_holy_devotionaura', url: 'https://wow.zamimg.com/images/wow/icons/large/spell_holy_devotionaura.jpg', category: 'passive', verified: true };
  AZ_ASSET_REGISTRY.assets['effect:concaura'] = { name: 'Аура сосредоточенности', icon: 'spell_holy_mindsooth', url: 'https://wow.zamimg.com/images/wow/icons/large/spell_holy_mindsooth.jpg', category: 'passive', verified: true };
  AZ_ASSET_REGISTRY.assets['effect:sanctaura'] = { name: 'Аура святости', icon: 'spell_holy_mindvision', url: 'https://wow.zamimg.com/images/wow/icons/large/spell_holy_mindvision.jpg', category: 'passive', verified: true };
  AZ_ASSET_REGISTRY.assets['effect:sealright'] = { name: 'Печать праведности', icon: 'ability_thunderbolt', url: 'https://wow.zamimg.com/images/wow/icons/large/ability_thunderbolt.jpg', category: 'passive', verified: true };
  AZ_ASSET_REGISTRY.assets['effect:manashield'] = { name: 'Мана-щит', icon: 'spell_shadow_detectlesserinvisibility', url: 'https://wow.zamimg.com/images/wow/icons/large/spell_shadow_detectlesserinvisibility.jpg', category: 'passive', verified: true };
  /* Шаг 4: эффекты жреца (Внутренний огонь на весь бой, таланты) — иконки Classic. */
  AZ_ASSET_REGISTRY.assets['effect:innerfire'] = { name: 'Внутренний огонь', icon: 'spell_holy_innerfire', url: 'https://wow.zamimg.com/images/wow/icons/large/spell_holy_innerfire.jpg', category: 'passive', verified: true };
  AZ_ASSET_REGISTRY.assets['effect:blackout'] = { name: 'Затмение', icon: 'spell_shadow_gathershadows', url: 'https://wow.zamimg.com/images/wow/icons/large/spell_shadow_gathershadows.jpg', category: 'passive', verified: true };
  AZ_ASSET_REGISTRY.assets['effect:shweave'] = { name: 'Плетение теней', icon: 'spell_shadow_blackplague', url: 'https://wow.zamimg.com/images/wow/icons/large/spell_shadow_blackplague.jpg', category: 'passive', verified: true };
  AZ_ASSET_REGISTRY.assets['effect:spirittap'] = { name: 'Захват духа', icon: 'spell_shadow_requiem', url: 'https://wow.zamimg.com/images/wow/icons/large/spell_shadow_requiem.jpg', category: 'passive', verified: true };
  AZ_ASSET_REGISTRY.assets['effect:focused'] = { name: 'Сосредоточенное заклинание', icon: 'spell_arcane_blink', url: 'https://wow.zamimg.com/images/wow/icons/large/spell_arcane_blink.jpg', category: 'passive', verified: true };
  AZ_ASSET_REGISTRY.assets['effect:blessedrec'] = { name: 'Благословенное восстановление', icon: 'spell_holy_blessedrecovery', url: 'https://wow.zamimg.com/images/wow/icons/large/spell_holy_blessedrecovery.jpg', category: 'passive', verified: true };
  AZ_ASSET_REGISTRY.assets['effect:inspiration'] = { name: 'Вдохновение', icon: 'inv_shield_06', url: 'https://wow.zamimg.com/images/wow/icons/large/inv_shield_06.jpg', category: 'passive', verified: true };
  AZ_ASSET_REGISTRY.assets['effect:shadowform'] = { name: 'Облик Тьмы', icon: 'spell_shadow_shadowform', url: 'https://wow.zamimg.com/images/wow/icons/large/spell_shadow_shadowform.jpg', category: 'passive', verified: true };
  Object.keys(B.CLASSES).forEach(function(cls) {
    Object.keys(B.CLASSES[cls].specs).forEach(function(spec) {
      const sp = B.CLASSES[cls].specs[spec];
      registerAz(sp.auto,'auto:'+cls+':'+spec);
      passivesOf(sp).forEach(function(p,i) { registerAz(p,'passive:'+cls+':'+spec+':'+i); });
    });
  });
  Object.keys(B.RACES).forEach(function(race) { B.RACES[race].passives.forEach(function(p) { registerAz(p,'racepassive:'+p.id); }); });
  ['turtle', 'cat', 'owl'].forEach(function (pet) { AZ_ASSET_REGISTRY.assets['auto:pet:' + pet] = AZ_ASSET_REGISTRY.assets['auto:pet:wolf']; }); /* удар любого зверя — та же иконка */
  Object.keys(B.PETS).forEach(function(pet) { registerAz(B.PETS[pet].auto,'auto:pet:'+pet); });
  /* Заклинания существ Classic (165): иконка Wowhead Classic каждого (scripts/data/creature-spell-icons.json, вшиты icon_assets.py) — ключ cspell:<id>.
     Владелец 2026-12-22: «эмодзи надо убрать» — эффекты, умения и касты врагов показывают иконку заклинания. */
  Object.keys(B.enemySkills.DATA.spells).forEach(function (id) {
    const sp = B.enemySkills.DATA.spells[id], ic = sp.icon;
    if (ic) AZ_ASSET_REGISTRY.assets['cspell:' + id] = { name: sp.nameRu || sp.name, icon: ic, url: 'https://wow.zamimg.com/images/wow/icons/large/' + ic + '.jpg', category: 'enemy', verified: true };
  });
  /* Ключ иконки заклинания существа: эффект с номером заклинания (f.spell) или умение/событие врага с id cs<номер>. */
  /* Действия врагов без заклинания Classic (атака, бегство, отход, оглушение — события eskill с этими id): иконки WoW тех же действий. */
  const FOE_ACT_ICON = { atk: ['Атака', 'inv_sword_04'], flee: ['Бегство', 'ability_rogue_sprint'], approach: ['Сближение', 'ability_rogue_sprint'], retreat: ['Отход', 'ability_rogue_feint'],
    stun: ['Оглушён', 'spell_frost_stun'], root: ['Обездвижен', 'spell_nature_stranglevines'], wait: ['Ждёт танка', 'inv_misc_pocketwatch_01'], spotted: ['Замечен', 'ability_stealth'], bolt: ['Молния', 'spell_nature_lightning'], mcact: ['Под контролем', 'spell_shadow_shadowworddominate'],
    smash: ['Свирепый удар', 'ability_warrior_savageblow'], crush: ['Раздирающий удар', 'ability_gouge'],
    cs5200: ['Союзники ван Клифа', 'inv_misc_groupneedmore'], cs5402: ['Преображение Газбана', 'spell_frost_summonwaterelemental'], cs5404: ['Водяной облик Газбана', 'spell_frost_summonwaterelemental'] /* в Classic у заклинания нет своей иконки */ };
  Object.keys(FOE_ACT_ICON).forEach(function (id) { const r = FOE_ACT_ICON[id]; AZ_ASSET_REGISTRY.assets['foeact:' + id] = { name: r[0], icon: r[1], url: 'https://wow.zamimg.com/images/wow/icons/large/' + r[1] + '.jpg', category: 'enemy', verified: true }; });
  /* Ключ иконки действия врага: эффект с номером заклинания (f.spell), умение/событие с id cs<номер> или действие из FOE_ACT_ICON. */
  function creatureSpellKey(x) {
    if (!x) return null;
    const id = typeof x.spell === 'number' ? x.spell : (/^cs(\d+)$/.exec(x.id || '') || [])[1];
    if (id && AZ_ASSET_REGISTRY.assets['cspell:' + id]) return 'cspell:' + id;
    const act = id ? 'cs' + id : x.id;
    return act && FOE_ACT_ICON[act] ? 'foeact:' + act : null;
  }
  /* Иконка действия врага (плашка хода, полоса, карточка, снаряд). */
  function foeActIcon(x) { const k = creatureSpellKey(x); return k ? wowIcon({ name: x.name, icon: x.icon, azIconKey: k }) : x && x.icon ? cardEffIcon(x) : ''; }
  function azKey(d) { return d && (d.azIconKey || AZ_REFS.get(d)); }
  function wowIcon(d) {
    if(!d) return '';
    const key=azKey(d), a=key && AZ_ASSET_REGISTRY.assets[key];
    if(!a) return gameIcon('unknown');
    return '<span class="az-skill-icon" data-az-icon="'+key+'" title="'+esc(d.name || a.name)+'"><span class="az-skill-fallback" aria-hidden="true">·</span><img src="'+a.url+'" alt="'+esc(d.name || a.name)+'" width="36" height="36" decoding="async" referrerpolicy="no-referrer" onload="this.parentElement.classList.add(&quot;az-skill-loaded&quot;);this.parentElement.classList.remove(&quot;az-skill-unavailable&quot;)" onerror="this.hidden=true;this.parentElement.classList.remove(&quot;az-skill-loaded&quot;);this.parentElement.classList.add(&quot;az-skill-unavailable&quot;)"></span>';
  }
  function presentationAuto(u) {
    return u && u.pet && B.PETS[u.spec] ? B.PETS[u.spec].auto : B.autoOf(u.cls,u.spec);
  }
  function autoEventIcon(e,state) {
    if(!e) return '';
    const u = state && B.byId(state,e.src);
    if(u && !u.pet && u.role === 'heal' && (e.name === 'Вспышка Света' || e.name === 'Малое исцеление')) {
      const id=e.name === 'Вспышка Света' ? 'flash' : 'lesserheal';
      return wowIcon({azIconKey:'skill:'+id,name:e.name,icon:e.icon});
    }
    if(u && u.side === 'hero') {
      const a=presentationAuto(u);
      return wowIcon({azIconKey:azKey(a),name:e.name || a.name,icon:e.icon || a.icon});
    }
    return foeActIcon({id:'atk',name:e.name});
  }

  function integratedSkillsHtml(level, isMain) {
    const P = B.armsIntegrated, alloc = isMain && S.hero ? armsHeroData(S.hero, level) : P.line(level);
    const auto = B.autoOf('warrior','arms');
    const items = P.slots(level,alloc,isMain).map(function (slot) {
      const label = slot.source === 'talent' ? (slot.available ? 'талант' : 'талант, ряд с '+slot.unlockLevel+' ур.') : (slot.available ? 'с '+slot.unlockLevel+' ур.' : 'Откроется на '+slot.unlockLevel+' уровне');
      const cost = slot.id === 'execute' ? B.rageCostText(slot.id) : slot.rage;
      return '<li data-integrated-skill="'+slot.id+'" data-available="'+slot.available+'" data-own-level="'+level+'"'+(slot.available?'':' style="opacity:.55"')+'>'+wowIcon(B.SKILLS[slot.id])+' <b>'+esc(slot.name)+'</b> · '+esc(label)+' · ярость '+esc(cost)+' · перезарядка '+slot.cd+'<br>'+esc(slot.description)+'</li>';
    }).join('');
    const passives = P.passives(level,alloc).map(p=>'<li data-integrated-passive="'+p.id+'">'+wowIcon(p)+' <b>'+esc(p.name)+'</b><br>'+esc(p.text)+'</li>').join('') + (B.permanentEffects ? B.permanentEffects('warrior', level < SPEC_LEVEL ? null : 'arms', level < SPEC_LEVEL, level).map(function (e) { const on = level >= e.level; return '<li data-permanent-effect="' + esc(e.id) + '"' + (on ? '' : ' style="opacity:.55"') + '>' + (typeof permanentIcon === 'function' ? permanentIcon(e) : '') + ' <b>' + esc(e.name) + '</b> · ' + (on ? 'весь бой' : 'с ' + e.level + ' ур.') + '<br>' + esc(e.desc) + '</li>'; }).join('') : '');
    return '<details class="sk" open data-integrated-level="'+level+'"><summary>'+(level<SPEC_LEVEL?'Умения воина':'Умения Оружия')+'</summary><p>Автоатака: '+esc(auto.name)+'. '+(level<SPEC_LEVEL?'Пассивки специализации закрыты до '+SPEC_LEVEL+' уровня.':'')+'</p><ul>'+items+passives+'</ul></details>';
  }
  function integratedUnitPassives(u) { return u.neutralTraining ? [] : u.integratedArms ? B.armsIntegrated.passives(u.level,u.tal) : passivesOf(B.specOf(u.cls,u.spec)); }
  function integratedRageText(u,id) { const cost=u.integratedArms?B.armsIntegrated.cost(id,u.tal):undefined;return id==='execute'||cost===undefined?B.rageCostText(id):String(cost); }

  function skillsHtml(k, sp, c, isMain, ownLevel, poisons) { /* poisons — яды по выбору игрока (180) */
    if (isMain && k===S.main && armsLoadout('me').neutralTraining === true) return neutralTrainingSkillsHtml(k,ownLevel);
    const A = sp.auto || B.AUTO[k] || B.AUTO_DEFAULT, auKey = Object.keys(c.specs).find(function (x) { return c.specs[x] === sp; }) || c.def;
    /* PLAY-02: учебный набор воина до 15 — только у своего героя; спутник показывает умения выпавшей специализации. */
    if (k === 'warrior' && ((isMain && ownLevel < SPEC_LEVEL) || auKey === 'arms')) return integratedSkillsHtml(ownLevel,isMain);
    const autoLi = '<li><span class="sic" aria-hidden="true">' + wowIcon(A) + '</span><span><b>' + esc(A.name) + '</b> <span class="scd">автоатака</span><br>' + esc(B.autoAttackText(k, auKey, A)) + '</span></li>';
    const items = autoLi + B.abilityProgression.slots(k, auKey, ownLevel).slice().sort(function (a, b) { return (a.unlockLevel || 0) - (b.unlockLevel || 0); }).map(function (slot) { /* шаг 2: по уровню открытия */
      const s = slot.id, d = B.SKILLS[s];
      const unlock = slot.unlockLevel === null ? '' : (slot.available ? ' · с ' + slot.unlockLevel + ' ур.' : ' · Откроется на ' + slot.unlockLevel + ' уровне');
      const cd = (typeof fightChargeRule === 'function' && fightChargeRule(s)) || skillCdTxt(s);
      const mana = d.mana !== undefined && (k === 'druid' || B.resourceType(k, auKey) === 'mana') ? ', мана ' + d.mana : '';
      const rage = d.rage !== undefined && (k === 'druid' || B.resourceType(k, auKey) === 'rage') ? ', ярость ' + B.rageCostText(s) : '';
      const energy = d.energy !== undefined && (k === 'druid' || B.resourceType(k, auKey) === 'energy') ? ', энергия ' + d.energy : '';
      return '<li class="az-ability-row' + (slot.available ? '' : ' az-ability-locked') + '" data-skill="' + s + '" data-available="' + slot.available + '" data-own-level="' + ownLevel + '"' + (slot.available ? '' : ' style="opacity:.55;filter:grayscale(1)"') + '><span class="sic" aria-hidden="true">' + wowIcon(d) + '</span><span><b>' + esc(slot.name) + '</b> <span class="scd">' + cd + mana + rage + energy + esc(unlock) + '</span><br>' + esc(slot.description) + '</span></li>';
    }).join('') + (function () {
      /* TALENT-03: умения из талантов (у своего героя — по сохранённой раскладке, у спутника — по его линии). */
      const TR = B.specTalents ? B.specTalents.rules(k, auKey) : null;
      if (!TR) return '';
      const a = isMain && S.hero ? specTalentData(S.hero, auKey, ownLevel) : TR.line(ownLevel);
      return TR.slots(ownLevel, a).map(function (slot) {
        const d = B.SKILLS[slot.id], cd = (typeof fightChargeRule === 'function' && fightChargeRule(slot.id)) || skillCdTxt(slot.id), rage = d.rage !== undefined ? ', ярость ' + B.rageCostText(slot.id) : '';
        const note = slot.available ? ' · талант' : ' · талант, ряд с ' + slot.unlockLevel + ' ур.';
        return '<li class="az-ability-row' + (slot.available ? '' : ' az-ability-locked') + '" data-skill="' + slot.id + '" data-talent-skill="' + esc(slot.talent) + '" data-available="' + slot.available + '" data-own-level="' + ownLevel + '"' + (slot.available ? '' : ' style="opacity:.55;filter:grayscale(1)"') + '><span class="sic" aria-hidden="true">' + wowIcon(d) + '</span><span><b>' + esc(slot.name) + '</b> <span class="scd">' + cd + rage + esc(note) + '</span><br>' + esc(slot.description) + '</span></li>';
      }).join('') + (TR.rank(a, 'flurry') ? '<li class="au" data-talent-passive="flurry"><span class="sic" aria-hidden="true">' + wowIcon({ azIconKey: 'talent:flurry', name: 'Шквал' }) + '</span><span><b>Шквал</b> <span class="scd">талант</span><br>' + esc(TR.effect('flurry')) + '</span></li>' : '');
    })();
    return '<details class="sk" data-sk="' + k + '"' + (openSk[k] ? ' open' : '') + '><summary>Умения: ' + esc(sp.name) + '</summary><ul>' + items +
      passivesOf(sp).map(function (p) { return '<li class="au"><span class="sic" aria-hidden="true">' + wowIcon(p) + '</span><span><b>' + esc(p.name) + '</b> <span class="scd">пассивно</span><br>' + esc(p.text) + '</span></li>'; }).join('') + (typeof permanentSpecLis === 'function' ? permanentSpecLis(k, auKey, ownLevel, poisons) : '') +
      '</ul></details>';
  }

