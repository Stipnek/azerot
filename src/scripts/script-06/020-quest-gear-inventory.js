  const gearItems=[{id:57001,slot:'chest',label:'Грудь',name:'Потёртый жилет',armorFlat:1,price:5,color:'#aaa'},{id:2954,slot:'legs',label:'Ноги',name:'Штаны Ночного Дозора',armorFlat:39,stamina:9,intellect:8,price:0,color:'#1eff00'},{id:1433,slot:'chest',label:'Грудь',name:'Лоскутная броня',englishName:'Patchwork Armor',armorType:'cloth',armorFlat:13,requiredLevel:2,price:8,color:'#9d9d9d',worldDrop:true,dropMin:2,dropMax:10,source:'https://classicdb.ch/?item=1433',iconPath:'M9 4 4 8l3 8 4-2v13h10V14l4 2 3-8-5-4-4 4h-6z'},{id:1427,slot:'feet',label:'Ступни',name:'Лоскутные ботинки',englishName:'Patchwork Shoes',armorType:'cloth',armorFlat:12,requiredLevel:5,price:6,color:'#9d9d9d',worldDrop:true,dropMin:5,dropMax:10,source:'https://classicdb.ch/?item=1427',iconPath:'M8 4h11v13l7 4v6H5v-8h3z'}];
  // AZ_ELWYNN_QUEST_GEAR_BEGIN
  const questGearProfiles=[['mail:strength',['warrior','paladin'],'кольчуга','strength',32,20,45],['mail:intellect',['paladin'],'кольчуга Света','intellect',32,20,45],['leather:agility',['hunter','rogue','druid'],'кожа ловкости','agility',18,12,26],['leather:intellect',['druid'],'кожа природы','intellect',18,12,26],['cloth:intellect',['mage','priest','warlock'],'ткань','intellect',8,6,14]];
  questGearProfiles.forEach((profile,p)=>{
    const [key,classes,title,stat,chest,feet,legs]=profile;
    for(const [offset,quest,slot,label,name,armor,stamina,power,level] of [[1,'kobold_camp','chest','Грудь','Жилет Североземья',chest,1,1,1],[2,'wolves','feet','Ступни','Сапоги лесного дозора',feet,1,1,2],[3,'hogger','legs','Ноги','Штаны дозорного',legs,2,3,5],[4,'hogger','legs','Ноги','Укреплённые штаны дозорного',legs,5,0,5]]){
      const item={id:910000+p*10+offset,slot,label,name:name+' · '+title,armorFlat:armor,stamina,requiredLevel:level,price:offset===1?5:offset===2?6:12,color:'#1eff00',origin:'azerot',questProfile:key,questSource:quest,allowedClasses:classes,iconPath:slot==='feet'?'M8 4h11v13l7 4v6H5v-8h3z':slot==='legs'?'M7 5h18v22h-7l-2-13-2 13H7z':'M9 4 4 8l3 8 4-2v13h10V14l4 2 3-8-5-4-4 4h-6z'};
      if(power)item[stat]=power;gearItems.push(item);
    }
  });
  const elwynnQuestSelections = new WeakMap();
  function questGearProfile(hero) {
    const cls=hero?.cls;
    if(!['warrior','paladin','hunter','rogue','druid','mage','priest','warlock'].includes(cls))return null;
    const spec=S.hero===hero?S.specs?.me:hero.specs?.me;
    const primary=B.primaryKey(cls,spec||B.CLASSES[cls].def);
    const armor=['warrior','paladin'].includes(cls)?'mail':['hunter','rogue','druid'].includes(cls)?'leather':'cloth';
    return armor+':'+primary;
  }
  function canEquipQuestGear(hero,item) {
    if(item&&item.classic)return classicCanWear(hero,item);
    return !item.allowedClasses||item.allowedClasses.includes(hero?.cls);
  }
  /* LOOT-01 (владелец 2026-12-10): вещи наград Classic носят по правилам Classic 1.12 — броня и оружие, которыми класс владеет
     (все навыки тренера считаются выученными); кольчуга охотнику и латы воину и паладину с 40 ур. Что носить нельзя — красным в окне сдачи. */
  const CLASSIC_ARMOR={cloth:null,leather:['warrior','paladin','hunter','rogue','druid'],mail:['warrior','paladin','hunter'],plate:['warrior','paladin']};
  const CLASSIC_ARMOR_LEVEL={'hunter:mail':40,'warrior:plate':40,'paladin:plate':40};
  const CLASSIC_WEAPON={warrior:['axe','axe2h','mace','mace2h','sword','sword2h','polearm','staff','dagger','fist','bow','crossbow','gun','thrown'],
    paladin:['axe','axe2h','mace','mace2h','sword','sword2h','polearm'],hunter:['axe','axe2h','sword','sword2h','polearm','staff','dagger','fist','bow','crossbow','gun','thrown'],
    rogue:['dagger','fist','mace','sword','bow','crossbow','gun','thrown'],druid:['dagger','fist','mace','mace2h','staff'],mage:['dagger','sword','staff','wand'],
    priest:['dagger','mace','staff','wand'],warlock:['dagger','sword','staff','wand']};
  const CLASSIC_CLASS_RU={'Воин':'warrior','Паладин':'paladin','Охотник':'hunter','Разбойник':'rogue','Друид':'druid','Маг':'mage','Жрец':'priest','Чернокнижник':'warlock'};
  /* SLOT-01 (владелец 2026-12-10/11): 17 ячеек Classic без рубашки и гербовой накидки (D16, В47). hero.gear — {ячейка: id}; два кольца и два
     аксессуара — свои ячейки; одноручное оружие при бое двумя руками (Classic 1.12: разбойник с 10, воин и охотник с 20 — навык у тренера) — и в левую руку. */
  const GEAR_SLOTS=[['head','Голова'],['neck','Шея'],['shoulder','Плечи'],['back','Спина'],['chest','Грудь'],['wrist','Запястья'],['hands','Кисти рук'],['waist','Пояс'],
    ['legs','Ноги'],['feet','Ступни'],['finger1','Палец'],['finger2','Палец'],['trinket1','Аксессуар'],['trinket2','Аксессуар'],['mainhand','Правая рука'],['offhand','Левая рука'],['ranged','Дальний бой']];
  const GEAR_SLOT_KEYS=GEAR_SLOTS.map(pair=>pair[0]);
  const CLASSIC_DUAL_WIELD={rogue:10,warrior:20,hunter:20};
  const CLASSIC_SHIELD={classes:['warrior','paladin']}; /* щит в Classic 1.12 (у нас нет шамана); генератор комплектов спутников читает и эту таблицу */
  function canDualWield(hero){const from=CLASSIC_DUAL_WIELD[hero?.cls];return !!from&&classicHeroLevel(hero)>=from;}
  function gearSlotReady(item){return !!item&&['head','neck','shoulder','back','chest','wrist','hands','waist','legs','feet','finger','trinket','mainhand','offhand','ranged'].includes(item.slot);}
  /* Ячейки, куда вещь можно надеть по типу (без проверки класса). */
  function gearSlotKeysFor(item){
    if(!gearSlotReady(item))return [];
    if(item.slot==='finger')return ['finger1','finger2'];
    if(item.slot==='trinket')return ['trinket1','trinket2'];
    if(item.slot==='mainhand'&&item.hand==='Одноручное')return ['mainhand','offhand'];
    return [item.slot];
  }
  /* Оружие в левой руке (одноручное или «Левая рука» с типом оружия) требует боя двумя руками; щит и предметы «для левой руки» — нет. */
  function gearKeyAllowed(hero,item,key){
    if(!gearSlotKeysFor(item).includes(key))return false;
    if(key==='offhand'&&item.weaponType&&!item.shield&&!canDualWield(hero))return false;
    return true;
  }
  function gearEquipKeys(hero,item){return gearSlotKeysFor(item).filter(key=>gearKeyAllowed(hero,item,key));}
  function gearWornKeys(hero,item){return item&&hero?.gear?GEAR_SLOT_KEYS.filter(key=>hero.gear[key]===item.id):[];}
  function gearItemIn(hero,key){const id=hero?.gear?.[key];return id==null?null:gearItems.find(item=>item.id===id&&inventoryCount(hero.items,item.id)>0)||null;}
  /* Ячейка, куда вещь ляжет по умолчанию: свободная, иначе первая (как правый клик в Classic). */
  function gearKeyFree(hero,key){return !gearItemIn(hero,key)&&!(key==='offhand'&&gearItemIn(hero,'mainhand')?.twoHand);}
  function gearDefaultKey(hero,item){const keys=gearEquipKeys(hero,item);return keys.find(key=>gearKeyFree(hero,key))||keys[0]||null;}
  /* Надеть вещь в ячейку; false — нельзя. Двуручное оружие снимает левую руку, вещь в левой руке снимает двуручное. */
  function equipGear(hero,item,key){
    if(!hero||!item||!gearKeyAllowed(hero,item,key)||!canEquipQuestGear(hero,item)||(item.requiredLevel||0)>classicHeroLevel(hero))return false;
    if(inventoryCount(hero.items,item.id)<gearWornKeys(hero,item).filter(k=>k!==key).length+1)return false;
    if(!hero.gear||typeof hero.gear!=='object'||Array.isArray(hero.gear))hero.gear={};
    hero.gear[key]=item.id;
    if(key==='mainhand'&&item.twoHand)delete hero.gear.offhand;
    else if(key==='offhand'&&gearItemIn(hero,'mainhand')?.twoHand)delete hero.gear.mainhand;
    return true;
  }
  function unequipGear(hero,key){if(!hero?.gear||!(key in hero.gear))return false;delete hero.gear[key];return true;}
  function classicHeroLevel(hero){return typeof hLevel==='function'&&typeof S!=='undefined'&&S.hero===hero?hLevel('me'):(+hero?.level||1);}
  function classicCanWear(hero,item){
    const cls=hero?.cls;if(!cls||item.kind!=='gear'||!item.slot)return false;
    if(item.classes&&!item.classes.some(name=>CLASSIC_CLASS_RU[name]===cls))return false;
    if(item.armorType){const who=CLASSIC_ARMOR[item.armorType];if(who&&!who.includes(cls))return false;const from=CLASSIC_ARMOR_LEVEL[cls+':'+item.armorType];if(from&&classicHeroLevel(hero)<from)return false;}
    if(item.shield&&!CLASSIC_SHIELD.classes.includes(cls))return false;
    if(item.weaponType){const w=item.twoHand&&['axe','mace','sword'].includes(item.weaponType)?item.weaponType+'2h':item.weaponType;if(!(CLASSIC_WEAPON[cls]||[]).includes(w))return false;}
    return true;
  }
  function questLoot(key){const q=typeof QUEST_DATA!=='undefined'&&QUEST_DATA&&QUEST_DATA.quests&&QUEST_DATA.quests[key];return q?(q.loot||{choice:[],fixed:[]}):null;}
  function questLootItem(id){return gearItems.find(item=>item.id===id)||null;}
  function questFixedRewards(key){const loot=questLoot(key);return loot?loot.fixed.map(([id,count])=>({item:questLootItem(id),count})).filter(entry=>entry.item):[];}
  function questGearOptions(hero,key) {
    const loot=questLoot(key);if(loot)return loot.choice.map(questLootItem).filter(Boolean); /* LOOT-01: все варианты Classic, без фильтра по классу */
    const profile=questGearProfile(hero);
    if(!profile)return key==='kobold_camp'?gearItems.filter(item=>item.id===57001):[];
    return gearItems.filter(item=>item.questSource===key&&item.questProfile===profile&&canEquipQuestGear(hero,item));
  }
  function selectQuestGear(hero,key,id) {
    if(S.hero!==hero||qState(key)!==2||!questGearOptions(hero,key).some(item=>item.id===id))return false;
    let chosen=elwynnQuestSelections.get(hero);
    if(!chosen){chosen=new Map();elwynnQuestSelections.set(hero,chosen);}
    chosen.set(key,id);return true;
  }
  function resolveQuestGear(hero,key) {
    const options=questGearOptions(hero,key);
    if(!options.length)return null;
    if(options.length===1)return options[0];
    return options.find(item=>item.id===elwynnQuestSelections.get(hero)?.get(key))||false;
  }
  const LOOT_KIND={food:'Еда и питьё',recipe:'Рецепт',bag:'Сумка',buff:'Усилитель',misc:'Предмет'};
  /* Строки описания предмета награды Classic: [текст, класс] — класс 'r' красным (нельзя носить), 'n' — заметка. */
  function questLootLines(hero,item){
    const out=[],material={cloth:'Ткань',leather:'Кожа',mail:'Кольчуга',plate:'Латы'}[item.armorType||String(item.questProfile||'').split(':')[0]];
    const weapon=item.weaponType&&B.WEAPON_TYPES?B.WEAPON_TYPES[item.weaponType]:'';
    if(item.kind&&item.kind!=='gear')out.push([LOOT_KIND[item.kind]||'Предмет','']);
    else{const wear=canEquipQuestGear(hero,item);out.push([[item.hand&&item.hand!==item.label?item.hand:item.label,item.shield?'Щит':material||weapon].filter(Boolean).join(' · '),wear?'':'r']);}
    if(item.armorFlat)out.push(['Броня: '+item.armorFlat,'']);
    if(item.dmg)out.push(['Урон: '+item.dmg[0]+'–'+item.dmg[1]+(item.speed?' · скорость '+item.speed.toFixed(2):''),'']);
    for(const [stat,label] of [['stamina','к выносливости'],['strength','к силе'],['agility','к ловкости'],['intellect','к интеллекту'],['spirit','к духу']])if(item[stat])out.push(['+'+item[stat]+' '+label,'']);
    for(const [school,value] of Object.entries(item.resist||{}))out.push(['+'+value+' к сопротивлению: '+({fire:'огонь',frost:'лёд',nature:'природа',shadow:'тьма',arcane:'тайная магия'}[school]||school),'']);
    for(const effect of item.effects||[])out.push([(effect.kind==='use'?'Использование: ':effect.kind==='hit'?'При попадании: ':'Если на персонаже: ')+effect.text,'g']);
    if(item.requiredLevel)out.push(['Требуется уровень '+item.requiredLevel,item.requiredLevel>classicHeroLevel(hero)?'r':'']);
    if(item.kind==='gear'&&!canEquipQuestGear(hero,item))out.push(['Ваш класс не может это носить. Можно продать торговцу.','r']);
    else if(item.kind==='gear'&&!gearSlotReady(item))out.push(['Эту вещь пока нельзя надеть; она лежит в сумке.','n']);
    else if(item.kind==='gear'&&item.weaponType&&!item.shield&&item.slot==='offhand'&&!canDualWield(hero))out.push(['Оружие в левой руке — после навыка «Бой двумя оружиями».','n']);
    else if(item.kind&&item.kind!=='gear')out.push(['Пока лежит в сумке; можно продать торговцу.','n']);
    if(item.classic&&(item.spirit||item.dmg||item.resist||item.effects))out.push(['Дух, урон оружия и особые эффекты в бою пока не действуют.','n']);
    return out;
  }
  function questLootRow(hero,item,count,radio){
    const row=document.createElement('label'),wear=item.kind!=='gear'||canEquipQuestGear(hero,item);
    row.className='az-quest-loot'+(wear?'':' az-quest-loot-red');row.dataset.itemId=String(item.id);
    row.style.cssText='display:grid;grid-template-columns:'+(radio?'auto ':'')+'44px minmax(0,1fr);gap:8px;align-items:start;padding:8px;margin:6px 0;border:1px solid '+(wear?'#b89a5a66':'#c0392b')+';border-radius:6px;text-align:left';
    if(radio)row.append(radio);
    const icon=document.createElement('span');icon.style.cssText='position:relative;display:block;width:44px;height:44px;box-sizing:border-box;border:2px solid '+(wear?item.color:'#c0392b')+';border-radius:5px;background:#101215;overflow:hidden';
    icon.innerHTML=azItemIconHtml(item);if(!wear)icon.insertAdjacentHTML('beforeend','<span aria-hidden="true" style="position:absolute;inset:0;background:#c0392b66"></span>');
    if(count>1){const n=document.createElement('small');n.textContent='×'+count;n.style.cssText='position:absolute;right:1px;bottom:0;background:#101215;color:#fff;padding:0 2px';icon.append(n);}
    const text=document.createElement('span');text.style.cssText='min-width:0;overflow-wrap:anywhere';
    const name=document.createElement('strong');name.textContent=item.name+(count>1?' ×'+count:'');name.style.color=item.color;text.append(name);
    const worn=item.slot&&gearItemIn(hero,gearDefaultKey(hero,item));
    for(const [line,cls] of questLootLines(hero,item)){const node=document.createElement('small');node.style.cssText='display:block;line-height:1.35;color:'+(cls==='r'?'#b3261e':cls==='g'?'#1d7a2c':'inherit')+(cls==='n'?';opacity:.75':'');node.textContent=line;text.append(node);}
    if(worn&&worn.id!==item.id&&wear){for(const [stat,label] of [['armorFlat','Броня'],['stamina','Выносливость'],['strength','Сила'],['agility','Ловкость'],['intellect','Интеллект']]){const delta=(item[stat]||0)-(worn[stat]||0);if(!delta)continue;const node=document.createElement('small');node.className=delta>0?'compbag-up':'compbag-down';node.style.cssText='display:block;color:'+(delta>0?'#1d7a2c':'#b3261e');node.textContent=label+' '+(delta>0?'+':'')+delta+' к надетому';text.append(node);}}
    row.append(icon,text);return row;
  }
  function renderQuestGear(key) { if(S.hero?.qprog?.['az_test_paid:'+key]?.[0]===1)return;
    const hero=S.hero,options=questGearOptions(hero,key),fixed=questFixedRewards(key);
    if((!options.length&&!fixed.length)||qState(key)===3)return;
    const section=document.createElement('section');section.className='box az-quest-loot-box';section.setAttribute('aria-label','Предметная награда');
    const current=resolveQuestGear(hero,key),turn=document.getElementById('q-turn');
    if(options.length){
      const title=document.createElement('h4');title.textContent=options.length>1?'Выбери одну награду':'Предметная награда';section.append(title);
      const note=document.createElement('p');note.className='hint';note.textContent=options.length>1?'Можно взять любую. Что твой класс не носит — красным, такую вещь можно продать торговцу.':'Предмет попадёт в сумку, не надевается автоматически.';section.append(note);
      for(const item of options){
        let radio=null;
        if(options.length>1){radio=document.createElement('input');radio.type='radio';radio.name='elwynn-quest-gear';radio.checked=!!current&&current.id===item.id;radio.disabled=qState(key)!==2;radio.setAttribute('aria-label',item.name);radio.onchange=()=>{if(selectQuestGear(hero,key,item.id))renderJournal();};}
        section.append(item.classic?questLootRow(hero,item,1,radio):legacyQuestGearRow(hero,item,radio));
      }
    }
    if(fixed.length){
      const title=document.createElement('h4');title.textContent=options.length?'Ты также получишь':'Ты получишь';section.append(title);
      for(const entry of fixed)section.append(questLootRow(hero,entry.item,entry.count,null));
    }
    if(turn)turn.disabled=current===false;
    const rewards=$('jd').querySelector('.az-quest-rewards');
    if(rewards)rewards.append(section);else if(turn)turn.parentElement.before(section);else $('jd').append(section);
  }
  function legacyQuestGearRow(hero,item,radio){
    const row=document.createElement('label');row.style.cssText='display:block;padding:10px;margin:6px 0;border:1px solid #b89a5a66;border-radius:6px';
    if(radio)row.append(radio,' ');
    const name=document.createElement('strong');name.textContent=item.name;name.style.color=item.color;row.append(name,document.createElement('br'));
    const worn=gearItemIn(hero,gearDefaultKey(hero,item));
    row.append(item.label+' · Надеть с '+(item.requiredLevel||1)+' ур.',document.createElement('br'));
    for(const [stat,label] of [['armorFlat','Броня'],['stamina','Выносливость'],['strength','Сила'],['agility','Ловкость'],['intellect','Интеллект']]){
      const value=item[stat]||0,delta=value-(worn?.[stat]||0);if(!value&&!delta)continue;
      const line=document.createElement('span');line.className=delta>0?'compbag-up':delta<0?'compbag-down':'';line.textContent=label+' '+value+' ('+(delta>0?'+':'')+delta+' к надетому)';row.append(line,document.createElement('br'));
    }
    return row;
  }
  function azItemIconHtml(item){
    if(item&&item.icon&&typeof azItemIconSrc==='function')return '<img class="az-item-icon" src="'+esc(azItemIconSrc(item.icon))+'" width="40" height="40" alt="" aria-hidden="true" decoding="async" style="display:block;width:100%;height:100%;object-fit:cover">';
    const path=typeof azGearSlotIcon==='function'?azGearSlotIcon(item):'M5 5h22v22H5z';
    return '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="'+esc(path)+'" fill="currentColor" stroke="#c9ab79"/></svg>';
  }
  // AZ_ELWYNN_QUEST_GEAR_END
  // AZ_VENDOR_GEAR_BEGIN — владелец 2026-12-06: «нагенерить в магазин шмотки», вещи на все 6 ячеек. Белые вещи торговца на 5, 15 и 25 ур.;
  // броня — только броня, как у белых вещей Classic; оружие и левая рука дают характеристики (в движке нет урона оружия от предмета). Новые id 930000–932999.
  const VENDOR_GEAR_ICONS={head:'M5 18v-5a11 11 0 0 1 22 0v5l-5 3v7l-6-3-6 3v-7z',chest:'M9 4 4 8l3 8 4-2v13h10V14l4 2 3-8-5-4-4 4h-6z',legs:'M7 5h18v22h-7l-2-13-2 13H7z',feet:'M8 4h11v13l7 4v6H5v-8h3z',
    sword:'M24 3h5v5L14 23l3 3-2 2-3-3-5 5-2-2 5-5-3-3 2-2 3 3z',axe:'M17 3c6 0 11 4 11 10-4 0-7-2-9-4L8 29l-3-2 12-19c-2-1-2-3 0-5z',mace:'M20 4l8 8-4 4-3-1-12 14-3-3L20 14l-1-3z',staff:'M23 3l6 6-3 1-17 19-3-3L25 7z',
    dagger:'M25 4h3v3L16 19l2 2-2 2-2-2-6 6-2-2 6-6-2-2 2-2 2 2z',bow:'M10 3c12 4 18 13 17 26l-3-1C25 17 20 10 8 6zM9 5l16 23',shield:'M16 3l11 4v8c0 7-5 12-11 14C10 27 5 22 5 15V7z',orb:'M16 4a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM10 25h12v4H10z'};
  /* noDamage (разбор 2026-12-14, К5): у придуманного оружия торговца нет чисел урона Classic — надетое, оно снимает настоящее оружие и герой
     бьёт без оружия (equippedWeapons, script-05/060). Такие вещи не продаются (vendorItemPrice) до торговца с вещами Classic (LOOT-04);
     сами вещи остаются — они могут лежать в сумках и сохранениях, их можно продать. */
  const VENDOR_GEAR_TIERS=[[5,'путника',1,80],[15,'наёмника',1.3,300],[25,'ветерана',1.6,800]];
  (function vendorGear(){
    const slots=[['head','Голова',0.8],['chest','Грудь',1],['legs','Ноги',0.9],['feet','Ступни',0.65]];
    const armor=[['cloth',['mage','priest','warlock'],8,['Тканевый капюшон','Тканевая роба','Тканевые штаны','Тканевые туфли']],
      ['leather',['hunter','rogue','druid'],18,['Кожаный шлем','Кожаная куртка','Кожаные штаны','Кожаные сапоги']],
      ['mail',['warrior','paladin'],32,['Кольчужный шлем','Кольчужная рубаха','Кольчужные поножи','Кольчужные сапоги']]];
    const weapons=[['sword','strength',['warrior','paladin'],'Длинный меч'],['axe','strength',['warrior','paladin'],'Боевой топор'],['mace','strength',['warrior','paladin'],'Боевой молот'],
      ['mace','intellect',['paladin','priest','druid'],'Булава'],['staff','intellect',['mage','priest','druid','warlock'],'Посох'],['staff','agility',['druid'],'Дубовый посох'],
      ['dagger','agility',['rogue','hunter'],'Кинжал'],['dagger','intellect',['mage','warlock','priest','druid'],'Ритуальный кинжал'],['sword','agility',['rogue','hunter'],'Короткий меч'],['bow','agility',['hunter'],'Лук']];
    const offhands=[['shield','Щит',['warrior','paladin'],null],['orb','Сфера',['mage','priest','warlock','druid','paladin'],'intellect'],['dagger','Кинжал левой руки',['rogue','hunter'],'agility']];
    const base=(id,slot,label,name,level,buy,extra)=>gearItems.push(Object.assign({id,slot,label,name,requiredLevel:level,price:Math.max(1,Math.round(buy/8)),vendorPrice:buy,color:'#ffffff',origin:'azerot',vendorGear:true},extra));
    VENDOR_GEAR_TIERS.forEach(([level,who,mul,buy],t)=>{
      armor.forEach(([type,classes,chest,names],a)=>slots.forEach(([slot,label,ratio],k)=>base(930000+a*100+k*10+t+1,slot,label,names[k]+' '+who,level,buy,{armorType:type,armorFlat:Math.round(chest*mul*ratio),allowedClasses:classes,iconPath:VENDOR_GEAR_ICONS[slot]})));
      weapons.forEach(([type,stat,classes,noun],w)=>base(931000+w*10+t+1,'mainhand','Правая рука',noun+' '+who,level,Math.round(buy*1.5),{weaponType:type,[stat]:2*(t+1),stamina:t+1,allowedClasses:classes,iconPath:VENDOR_GEAR_ICONS[type],noDamage:true}));
      offhands.forEach(([icon,noun,classes,stat],o)=>base(932000+o*10+t+1,'offhand','Левая рука',noun+' '+who,level,Math.round(buy*1.25),Object.assign({allowedClasses:classes,iconPath:VENDOR_GEAR_ICONS[icon]},stat?{[stat]:t+2}:{armorFlat:Math.round(32*mul*0.6)},icon==='dagger'?{noDamage:true}:{})));
    });
  })();
  // AZ_VENDOR_GEAR_END
  gearItems.push(...dmCatalogue());
  function inventoryCount(items, id) {
    if (!items || typeof items !== 'object' || !Object.prototype.hasOwnProperty.call(items, id)) return 0;
    const raw = items[id], n = raw === true ? 1 : typeof raw === 'number' ? raw : typeof raw === 'string' && /^[0-9]+$/.test(raw) ? Number(raw) : 0;
    return Number.isSafeInteger(n) && n > 0 ? n : 0;
  }
  /* Квестовая машина (владелец 2026-12-10, docs/quests/MACHINE.md): данные квестов из файлов зон. var, а не const: загрузка сохранения (060)
     чистит инвентарь по worldQuestItems раньше, чем идут поздние проходы (370), и части скрипта проверяются в тестах по отдельности. */
  var QUEST_DATA = __AZEROT_DATA_QUEST_DATA__;
  /* The zones of the game, in order (src/quests/zones/*.json, map.key). Saves are read in 060: a hero standing in a zone missing here
     is moved to Elwynn. To add a zone: a zone file with map, places and roads (docs/quests/MACHINE.md), its art in src/core/world-maps.js. */
  const ZONE_KEYS = QUEST_DATA.zones.map(function (z) { return z.key; });
  /* LOOT-01: предметы наград Classic из квестовой машины (scripts/loot_extract.py → build_quest_data.py), id = id предмета Classic.
     Вещь с тем же id, что уже была в игре (Кюлоты Ночного Дозора 2954), получает данные Classic и остаётся на своём месте. */
  (function questLootItems(){
    if(typeof QUEST_DATA==='undefined'||!QUEST_DATA||!QUEST_DATA.items)return;
    for(const id of Object.keys(QUEST_DATA.items)){const item=Object.assign({},QUEST_DATA.items[id],{id:Number(id)}),at=gearItems.findIndex(x=>x.id===item.id);
      if(at>=0){const old=gearItems[at];delete old.iconPath;gearItems[at]=Object.assign(old,item);}else gearItems.push(item);}
  })();
  function worldQuestItems() {
    const wood = [{id:'quest:ef_bundle:wood',name:'Связка древесины',short:'Древесина',questKey:'ef_bundle',questItem:true}];
    if (typeof QUEST_DATA === 'undefined' || !QUEST_DATA) return wood;
    return wood.concat(Object.keys(QUEST_DATA.quests).filter(k=>QUEST_DATA.quests[k].gather).map(k=>{const g=QUEST_DATA.quests[k].gather;return {id:'quest:'+k+':'+g.item,name:g.name,short:g.short,questKey:k,questItem:true};}));
  }
  function cleanInventory(items) {
    return Object.fromEntries(gearItems.concat(worldQuestItems()).map(function (item) { return [item.id, inventoryCount(items, item.id)]; }).filter(function (entry) { return entry[1] > 0; }));
  }
  function bagItemCount(hero, item) {
    return Math.max(0, inventoryCount(hero.items, item.id) - gearWornKeys(hero, item).length);
  }
  function addInventoryItem(hero, id, count) {
    if (!hero || !gearItems.some(function (item) { return item.id === id; }) || !Number.isSafeInteger(count) || count <= 0) return false;
    const total = inventoryCount(hero.items, id) + count;
    if (!Number.isSafeInteger(total)) return false;
    if (!hero.items || typeof hero.items !== 'object' || Array.isArray(hero.items)) hero.items = {};
    hero.items[id] = total; return true;
  }
  /* Продажа count штук из сумки (владелец 2026-12-12: из стака продаётся сразу сколько нужно, не по одной). Надетые копии не продаются. */
  function sellInventoryItem(hero, id, count) {
    if (typeof vendorSavePending === 'boolean' && vendorSavePending) return false;
    const item = gearItems.find(function (entry) { return entry.id === id; }), n = count === undefined ? 1 : count;
    if (!hero || S.hero !== hero || !item || !Number.isSafeInteger(item.price) || item.price <= 0 || !Number.isSafeInteger(n) || n < 1 || n > bagItemCount(hero, item)) return false;
    const money = S.money + item.price * n;
    if (!Number.isSafeInteger(money)) return false;
    const left = inventoryCount(hero.items, id) - n;
    if (left) hero.items[id] = left; else delete hero.items[id];
    S.money = money; return true;
  }
  /* SLOT-01: старые сохранения (6 ячеек) переходят как есть — новые ячейки пусты. Вещь остаётся надетой, только если её тип подходит ячейке,
     класс её носит и копий хватает на все ячейки с ней. */
  function cleanGear(h){
    const items=cleanInventory(h.items),out={},used={},src=h&&h.gear&&typeof h.gear==='object'&&!Array.isArray(h.gear)?h.gear:{};
    for(const key of GEAR_SLOT_KEYS){const id=src[key],item=gearItems.find(i=>i.id===id);if(!item||!items[item.id]||!gearKeyAllowed(h,item,key)||!canEquipQuestGear(h,item))continue;
      if((used[item.id]||0)+1>items[item.id])continue;used[item.id]=(used[item.id]||0)+1;out[key]=item.id;}
    if(out.offhand&&gearItems.find(i=>i.id===out.mainhand)?.twoHand)delete out.offhand;return out;
  }
  function equipmentStats(k){const out={};if(k!=='me'||!S.hero)return out;for(const key of GEAR_SLOT_KEYS){const i=gearItemIn(S.hero,key);if(!i||!gearKeyAllowed(S.hero,i,key)||!canEquipQuestGear(S.hero,i))continue;for(const stat of ['armorFlat','stamina','strength','agility','intellect','block'])if(i[stat])out[stat]=(out[stat]||0)+i[stat];if(i.shield)out.shield=1;}return out;}
  /* Тип надетого оружия главного героя (шаг: типы оружия, 2026-12-04); у спутников снаряжения нет — движок берёт тип стартового оружия класса. */
  function equippedWeapon(k){if(k!=='me'||!S.hero)return undefined;const i=gearItems.find(x=>x.slot==='mainhand'&&S.hero.gear?.mainhand===x.id&&S.hero.items?.[x.id]&&canEquipQuestGear(S.hero,x));return i&&i.weaponType||null;}
  /* STAT-01 Э2а: числа надетого оружия главного героя (урон, скорость, тип) — движок считает удары Classic (classicWeapon, script-05/060).
     У спутников вещей нет; у вещи без чисел (стартовый комплект, оружие торговца) — null, движок бьёт без оружия, как в Classic. */
  function equippedWeapons(k){if(k!=='me'||!S.hero)return undefined;const out={};for(const [key,hand] of [['mainhand','main'],['offhand','off'],['ranged','ranged']]){const i=gearItemIn(S.hero,key);if(i&&i.weaponType&&!i.shield&&gearKeyAllowed(S.hero,i,key)&&canEquipQuestGear(S.hero,i)&&Array.isArray(i.dmg))out[hand]={dmg:i.dmg.slice(),speed:i.speed,weaponType:i.weaponType,twoHand:!!i.twoHand};}return out;}
  /* STAT-01 Э2а шаг 3: спутник одет в полный комплект Classic своего качества (редкость таверны, 0 — обычный); у главного героя — свои вещи. */
  function companionRarity(k){if(!S.hero||k==='me')return undefined;const g=tavRec(k);return g&&Number.isInteger(g.r)?g.r:0;}
  function hasMorbentsBane(){return !!S.hero&&[1,2].includes(qState('cl_sven15'));}
