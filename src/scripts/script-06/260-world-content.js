  /* ---------- world: map, journal, nav ---------- */
  const PLACES = {
    /* Artwork-space anchors, percentages of the uncropped 4:5 map.
       These are illustration coordinates, not numeric coordinates in the WoW client. */
    echo: { x: 47.5, y: 32, name: 'Эхо-хребет', lx: 0, ly: -5 },
    valley: { x: 45, y: 37, name: 'Северная долина', label: 'Сев. долина', lx: 0, ly: -5 },
    abbey: { x: 48.5, y: 42, name: 'Североземье', lx: 0, ly: -5 },
    nvine: { x: 54, y: 48, name: 'Виноградники Североземья', label: 'Виноградники', lx: 0, ly: -5 },
    jasper: { x: 61, y: 53, name: 'Яшмовый рудник', lx: 0, ly: -5 },
    goldshire: { x: 41.8, y: 64.5, name: 'Златоземье', lx: 0, ly: -5 },
    westbrook: { x: 24.5, y: 73.5, name: 'Вестбрук', lx: 0, ly: -5 },
    fargo: { x: 38.8, y: 81, name: 'Шахта Фарго', lx: 0, ly: -5 },
    stonefield: { x: 33.5, y: 84, name: 'Ферма Стоунфилд', label: 'Стоунфилд', lx: 0, ly: -5 },
    maclure: { x: 43, y: 89, name: 'Виноградники Маклюр', label: 'Маклюр', lx: 0, ly: -5 },
    fedge: { x: 27, y: 86, name: 'Лесная окраина', lx: 0, ly: -5 },
    westfall: { x: 21, y: 80.5, name: 'Западный край', lx: 0, ly: -5 },
    thomas: { x: 74, y: 72, name: 'Пост стража Томаса', label: 'Страж Томас', lx: 0, ly: -5 },
    lake: { x: 74, y: 48, name: 'Озеро Стоун-Кэрн', label: 'Стоун-Кэрн', lx: 0, ly: -5, edge: 'right' },
    village: { x: 79, y: 44, name: 'Деревня мурлоков', label: 'Мурлоки', lx: 0, ly: -5, edge: 'right' },
    bpatch: { x: 69, y: 79, name: 'Тыквенная грядка Браквелл', label: 'Грядка Браквелл', lx: 0, ly: -5 },
    poly: { x: 24, y: 52, name: 'Штормград: полигон', label: 'Полигон', lx: 0, ly: -5 },
    tavern: { x: 30, y: 45, name: 'Таверна Златоземья', label: 'Таверна', lx: 0, ly: -5 },
    azora: { x: 64.8, y: 69, name: 'Башня Азоры', label: 'Башня Азоры', lx: 0, ly: -5 },
    mirror: { x: 24, y: 59, name: 'Сад Зеркального озера', label: 'Зеркальное оз.', lx: 0, ly: -5 },
    crystal: { x: 51, y: 66, name: 'Озеро Хрустальное', label: 'Хрустальное оз.', lx: 0, ly: -5 },
    eastvale: { x: 79.5, y: 67, name: 'Восточная лесопилка', label: 'Лесопилка', lx: 0, ly: -5, edge: 'right' },
  };
  const ROADS = [['abbey', 'echo'], ['abbey', 'valley'], ['valley', 'echo'], ['abbey', 'nvine'], ['abbey', 'goldshire'], ['nvine', 'jasper'], ['jasper', 'goldshire'], ['jasper', 'lake'],
    ['goldshire', 'westbrook'], ['goldshire', 'fargo'], ['goldshire', 'thomas'], ['fargo', 'stonefield'], ['fargo', 'maclure'], ['stonefield', 'maclure'], ['stonefield', 'fedge'], ['goldshire', 'azora'], ['goldshire', 'mirror'],
    ['westbrook', 'fedge'], ['westbrook', 'westfall'], ['fedge', 'westfall'], ['thomas', 'lake'], ['lake', 'village'], ['thomas', 'bpatch'], ['maclure', 'bpatch'],
    ['thomas', 'eastvale'], ['eastvale', 'village'], ['goldshire', 'crystal'], ['mirror', 'poly'], ['poly', 'tavern']];
  /* t: где квест берут («!»), d: где его выполняют, e: где сдают («?»), по умолчанию там же, где взяли. Источник: Classic WoW. */
  /* ЧИСТКА-1 (2026-12-11): every quest record comes from the quest machine (src/quests/zones/*.json → src/generated/quest-data.json,
     QUEST_DATA in 020-quest-gear-inventory.js), in its order. The old layers (this literal, the V56 additions and fixes, the V57 removal
     and the Eagan/bundle restores) are gone; scripts/test_world_content_snapshot.py proves the game ended up with the same quests. */
  const QUESTS = QUEST_DATA.order.map(function (k) { const d = QUEST_DATA.quests[k]; return Object.assign({ k: k }, JSON.parse(JSON.stringify(d.quest)), { need: d.need.slice(), minLevel: d.minLevel }); });
    /* ===== Зоны: Элвиннский лес, Западный край, Красногорье ===== */
  const ZONES = {
    elwynn: { name: 'Элвиннский лес', short: 'Элвинн', entry: 'goldshire', lv: '1–10', icon: '🌲', wm: [44, 69] },
    westfall: { name: 'Западный край', short: 'Зап. край', entry: 'sentinel', lv: '10–20', icon: '🌾', wm: [31, 73] },
    redridge: { name: 'Красногорье', short: 'Красногорье', entry: 'corners', lv: '15–25', icon: '⛰️', wm: [60, 67] },
  };
  Object.keys(PLACES).forEach(function (k) { PLACES[k].z = 'elwynn'; });
  PLACES.westfall.label = 'Западный край ›';
  const NEWP = {
    saldean: [52, 34, 'Ферма Сальдена', 'Сальдены', 0, -5, 'westfall'],
    furlbrow: [50, 21, 'Ферма Хмуроброва', 'Хмуроброва', 0, -5, 'westfall'],
    jangolode: [43, 26, 'Янголодский рудник', 'Янголод', 0, -5, 'westfall'],
    sentinel: [56, 48, 'Сторожевой холм', 'Сторожевой холм', 0, -5, 'westfall'],
    lighthouse: [31, 86, 'Маяк Западного края', 'Маяк', 0, -5, 'westfall'],
    beach: [30, 47, 'Золотое побережье', 'Побережье', 0, -5, 'westfall'],
    moonbrook: [42, 66, 'Луноречье', 'Луноречье', 0, -5, 'westfall'],
    deadm: [42, 72, 'Мёртвые копи', 'Мёртвые копи', 0, -5, 'westfall'],
    dagger: [47, 78, 'Кинжальные холмы', 'Кинжальные холмы', 0, -5, 'westfall'],
    jansen: [58, 17, 'Поля Янсена', 'Поля Янсена', 0, -5, 'westfall'],
    gnollcamp: [67, 72, 'Лагерь гноллов', 'Лагерь гноллов', 0, -5, 'westfall'],
    corners: [16.5, 70, 'Три Угла', 'Три Угла', 0, -5, 'redridge'],
    lakeshire: [25, 42, 'Приозерье', 'Приозерье', 0, -5, 'redridge'],
    rlake: [42, 55, 'Озеро Безмолвия', 'Озеро', 0, -5, 'redridge'],
    bridge: [32.5, 55, 'Мост Безмолвия', 'Мост', 0, -5, 'redridge'],
    sawmill: [52, 45, 'Лесопилка Альтера', 'Лесопилка', 0, -5, 'redridge'],
    keep: [66, 55, 'Каменный дозор', 'Каменный дозор', 0, -5, 'redridge'],
    tower: [79, 48, 'Башня Ильгалара', 'Башня Ильгалара', 0, -5, 'redridge'],
    rgnolls: [79, 40, 'Долина Галардель', 'Галардель', 0, -5, 'redridge'],
    orcs: [73, 74, 'Лагерь Чёрной горы', 'Лагерь Чёрной горы', 0, -5, 'redridge'],
    cave: [20, 26, 'Пещеры Ретбана', 'Пещеры Ретбана', 0, -5, 'redridge'],
    herb: [22, 59, 'Лес травницы', 'Лес травницы', 0, -5, 'redridge'],
  };
  Object.keys(NEWP).forEach(function (k) { const a = NEWP[k]; PLACES[k] = { x: a[0], y: a[1], name: a[2], label: a[3], lx: a[4], ly: a[5], z: a[6] }; });
  [['saldean', 'furlbrow'], ['saldean', 'sentinel'], ['furlbrow', 'jangolode'], ['furlbrow', 'jansen'], ['jansen', 'lighthouse'], ['jansen', 'beach'], ['sentinel', 'moonbrook'], ['sentinel', 'gnollcamp'],
    ['moonbrook', 'beach'], ['moonbrook', 'deadm'], ['moonbrook', 'dagger'], ['beach', 'lighthouse'], ['beach', 'deadm'],
    ['corners', 'lakeshire'], ['lakeshire', 'bridge'], ['lakeshire', 'rlake'], ['rlake', 'sawmill'], ['sawmill', 'keep'], ['keep', 'tower'], ['keep', 'rgnolls'], ['bridge', 'rgnolls'], ['bridge', 'orcs'], ['bridge', 'cave'], ['lakeshire', 'herb']
  ].forEach(function (r) { ROADS.push(r); });

  /* v55: register Duskwood using the existing quest/map pipeline. */
  ZONES.duskwood={name:'Сумеречный лес',short:'Сумеречный лес',entry:'dw_town',lv:'20–30',icon:'🌫️',wm:[41,78]};
  const DW_PLACES={"dw_town":[75,47,"Темнолесье","Темнолесье",0,-5,"duskwood"],"dw_cross":[45,67,"Перекрёсток Ночного Дозора","Перекрёсток",0,-5,"duskwood"],"dw_road":[60,67,"Дорога Ночного Дозора","Дорога Дозора",0,-5,"duskwood"],"dw_cemetery":[20,41,"Кладбище Вороньего Холма","Вороний Холм",0,-5,"duskwood"],"dw_raven":[19,56,"Развалины Вороньего Холма","Развалины",0,-5,"duskwood"],"dw_hermit":[28,31,"Лагерь отшельника","Отшельник",0,-5,"duskwood"],"dw_mine":[59,30,"Заброшенная шахта","Шахта",0,-5,"duskwood"],"dw_orchard":[66,73,"Гниющий сад","Гниющий сад",0,-5,"duskwood"],"dw_farm":[50,77,"Ферма Йоргена","Ферма",0,-5,"duskwood"],"dw_manor":[77,35,"Поместье Мистмантла","Поместье",0,-5,"duskwood"],"dw_hollow":[85,54,"Лощина Ночной Погибели","Лощина",0,-5,"duskwood"],"dw_ogres":[37,74,"Курган Вуль’Гол","Вуль’Гол",0,-5,"duskwood"],"dw_river":[55,18,"Берег Сумеречной реки","Берег реки",0,-5,"duskwood"]};
  Object.keys(DW_PLACES).forEach(function(k){const a=DW_PLACES[k];PLACES[k]={x:a[0],y:a[1],name:a[2],label:a[3],lx:a[4],ly:a[5],z:a[6]};});
  [["dw_town","dw_road"],["dw_road","dw_cross"],["dw_cross","dw_raven"],["dw_raven","dw_cemetery"],["dw_cemetery","dw_hermit"],["dw_cross","dw_mine"],["dw_cross","dw_manor"],["dw_road","dw_orchard"],["dw_road","dw_farm"],["dw_farm","dw_hollow"],["dw_cross","dw_ogres"],["dw_mine","dw_river"]].forEach(function(r){ROADS.push(r);});

  ZONES.stormwind={name:'Штормград',short:'Штормград',entry:'sw_gate',lv:'Обучение и поручения',icon:'🏰',wm:[38,67]};
  ZONES.wetlands_route={name:'Болотина',short:'Болотина',entry:'wt_inn',lv:'20–32',icon:'⚓',wm:[50,40]};
  const V56_PLACES={"sw_gate":[67,80,"Долина Героев","Ворота",9,3,"stormwind"],"sw_trade":[55,56,"Торговый квартал","Торговый",0,5,"stormwind"],"sw_flight":[64,65,"Башня грифонов","Грифоны",7,-3,"stormwind"],"sw_training":[77,48,"Учебный двор Штормграда","Учебный двор",10,2,"stormwind"],"sw_si7":[78,57,"ШРУ","ШРУ",8,4,"stormwind"],"sw_cathedral":[44,37,"Соборная площадь","Собор",-9,-5,"stormwind"],"sw_canals":[39,57,"Каналы: смотритель Фолсом","Каналы",-9,-5,"stormwind"],"sw_forge":[62,23,"Кузница Элмора","Кузница",9,-4,"stormwind"],"wt_inn":[11,58,"Гавань Менетилов: трактир","Гавань",0,-5,"wetlands_route"],"wt_wreck":[8,64,"Обломки «Летучей Скопы»","Кораблекрушение",0,-5,"wetlands_route"],"wt_shore":[20,35,"Берег Синежабрых","Синежабрые",0,-5,"wetlands_route"],"dw_sven":[7.5,34,"Лагерь Свена","Свен",0,-5,"duskwood"],"dw_mary":[81,62,"Дом Слепой Мэри","Мэри",0,-5,"duskwood"],"dw_tranquil":[80,70,"Кладбище Тихих Садов","Тихие Сады",0,-5,"duskwood"],"dw_forlorn":[16.5,33.5,"Дом Морбента","Морбент",0,-5,"duskwood"]};
  Object.keys(V56_PLACES).forEach(function(k){const a=V56_PLACES[k];PLACES[k]={x:a[0],y:a[1],name:a[2],label:a[3],lx:a[4],ly:a[5],z:a[6]};});
  ROADS.push.apply(ROADS,[["sw_gate","sw_trade"],["sw_gate","sw_flight"],["sw_trade","sw_canals"],["sw_trade","sw_si7"],["sw_trade","sw_training"],["sw_canals","sw_cathedral"],["sw_cathedral","sw_forge"],["sw_forge","sw_training"],["wt_inn","wt_wreck"],["wt_wreck","wt_shore"],["dw_sven","dw_river"],["dw_sven","dw_cemetery"],["dw_cemetery","dw_forlorn"],["dw_town","dw_mary"],["dw_mary","dw_tranquil"],["dw_tranquil","dw_hollow"]]);
  /* ЧИСТКА-1 PR 3 (2026-12-11): the fights of the quests (place, texts, tutorial fights, talk steps) are corrected or created by the
     quest machine (enc in src/quests/zones/*.json, applied in 370); kill goals are in the quest records. */

  const v57DisabledPlaces=new Set(Object.keys(PLACES).filter(k=>PLACES[k].z==='stormwind'||['poly','tavern'].includes(k)));
  delete ZONES.stormwind;
  for(let i=ZONE_KEYS.length-1;i>=0;i--)if(!ZONES[ZONE_KEYS[i]]&&ZONE_KEYS[i]!=='tirisfal')ZONE_KEYS.splice(i,1);
  for(const k of v57DisabledPlaces)delete PLACES[k];
  for(let i=ROADS.length-1;i>=0;i--)if(ROADS[i].some(k=>!PLACES[k]))ROADS.splice(i,1);
  function qDoneFor57(c,k){return c.q&&c.q[k]===3;}
  function migrateV57(c){if(!c)return;const invalid=c.zone==='stormwind'||v57DisabledPlaces.has(c.at);if(invalid){c.zone='elwynn';c.at='goldshire';c.pos=spot('goldshire');}if(!c.v57migrated){c.v57migrated=true;c.v57onboarding=!!c.v57onboarding;}return c;}
  function v57Hire(){
    if(tavBusy){tavBusy.skip();return;}if(!v571CanFree())return;
    const c=S.hero,cls=c.cls==='warrior'?'priest':'warrior',sp=cls==='priest'?'holy':'prot',id=newGid(),tv=tavOf(),br=1,s0=tv.st;
    const g=tv.coll[id]={cls,n:az54HeroName(cls,sp,br),sp,br,r:br,k:0,race:pickRace(cls,''),t:Date.now()};c.v57recruit=id;c.hxp[id]=0;S.specs[id]=sp;
    if(c.v57onboarding){setQ('tutorial57_hire',3);setQ('tutorial57_party',1);S.qsel='tutorial57_party';S.qopen=false;}save();renderHead();
    const o={free:true,rar:br,cls,sp,nm:g.n,kind:'new',msg:'Первый спутник получен бесплатно. Добавь его в отряд через пустой слот.',k0:0,r0:br,k1:0,r1:br,gain:0,id,joined:false};tavReveal(o,s0,tv);if(S.tab==='party')renderPrep();
  }
  function completeV57Party(){const c=S.hero;if(c?.v57onboarding&&c.v57recruit&&S.party.includes(c.v57recruit)&&qDone('tutorial57_hire')&&!qDone('tutorial57_party')){setQ('tutorial57_party',3);S.qsel='tutorial57_team';}}


