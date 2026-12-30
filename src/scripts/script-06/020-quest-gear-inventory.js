  const gearItems=[{id:2954,slot:'legs',label:'Ноги',name:'Штаны Ночного Дозора',armorFlat:39,stamina:9,intellect:8,price:0,color:'#1eff00'},{id:1433,slot:'chest',label:'Грудь',name:'Лоскутная броня',englishName:'Patchwork Armor',armorType:'cloth',armorFlat:13,requiredLevel:2,price:14,color:'#9d9d9d',worldDrop:true,dropMin:2,dropMax:10,source:'https://classicdb.ch/?item=1433',icon:'inv_shirt_06'},{id:1427,slot:'feet',label:'Ступни',name:'Лоскутные ботинки',englishName:'Patchwork Shoes',armorType:'cloth',armorFlat:12,requiredLevel:5,price:29,color:'#9d9d9d',worldDrop:true,dropMin:5,dropMax:10,source:'https://classicdb.ch/?item=1427',icon:'inv_boots_09'}];
  // AZ_ELWYNN_QUEST_GEAR_BEGIN
  const elwynnQuestSelections = new WeakMap();
  function canEquipQuestGear(hero,item) {
    return !item.classic||classicCanWear(hero,item);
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
  function gearKeyFits(hero,item,key){
    if(!gearSlotKeysFor(item).includes(key))return false;
    if(key==='offhand'&&item.weaponType&&!item.shield&&!canDualWield(hero))return false;
    return true;
  }
  /* Уникальную вещь Classic («Уникальный») второй раз не надеть (владелец 2026-12-30: «одинаковые айтемы носить нельзя»). */
  function gearTwin(hero,item,key){return gearUnique(item)&&GEAR_SLOT_KEYS.some(k=>k!==key&&hero?.gear?.[k]===item.id);}
  function gearKeyAllowed(hero,item,key){return gearKeyFits(hero,item,key)&&!gearTwin(hero,item,key);}
  function gearEquipKeys(hero,item){return gearSlotKeysFor(item).filter(key=>gearKeyAllowed(hero,item,key));}
  function gearWornKeys(hero,item){return item&&hero?.gear?GEAR_SLOT_KEYS.filter(key=>hero.gear[key]===item.id):[];}
  /* Вещь по номеру без поиска по всему каталогу: о надетых спрашивают сотни раз за одно окно. Каталог только растёт (вещи со свойством, стартовый набор). */
  const gearIndex={at:0,by:new Map()};
  function gearById(id){for(;gearIndex.at<gearItems.length;gearIndex.at++){const i=gearItems[gearIndex.at];if(!gearIndex.by.has(i.id))gearIndex.by.set(i.id,i);}return gearIndex.by.get(id);}
  function gearItemIn(hero,key){const id=hero?.gear?.[key],item=id==null?null:gearById(id);return item&&inventoryCount(hero.items,id)>0?item:null;}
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
    if(gearBinds(item))hero.bound=Object.assign({},hero.bound,{[item.id]:boundCount(hero,item)});
    return true;
  }
  /* Привязка Classic (владелец 2026-12-26): вещь «при надевании» после первого надевания персональная, на аукцион её не выставить.
     hero.bound — { вещь: сколько штук уже надевали }; одинаковые вещи неразличимы, надевается сначала привязанная. Проданная торговцу и выкупленная остаётся персональной. */
  /* ITEM_BINDS (scripts/build_item_binds.py): pickup — персональные при получении, equip — «при надевании», которых нет среди вещей аукциона; unique — уникальные кольца, аксессуары и одноручное оружие. */
  const ITEM_BINDS=__AZEROT_DATA_ITEM_BINDS__;
  let bindIds=null;
  function gearUnique(item){return ITEM_BINDS.unique.includes(item.baseId||item.id);}
  function gearBinds(item){bindIds=bindIds||new Set(B.auctionGoods.gear.concat(ITEM_BINDS.equip));return bindIds.has(item.baseId||item.id);}
  /* Строка привязки подсказки 1.12: у вещи героя — персональная ли она (такую не продать на аукционе), у чужой — когда станет. */
  function gearBindLine(hero,item){
    const have=inventoryCount(hero.items,item.id);
    if(ITEM_BINDS.pickup.includes(item.baseId||item.id))return have?'Персональный предмет':'Становится персональным при получении';
    return !gearBinds(item)?'':have&&boundCount(hero,item)>=have?'Персональный предмет':'Становится персональным при надевании';
  }
  function boundCount(hero,item){return Math.min(inventoryCount(hero.items,item.id),Math.max(hero.bound&&hero.bound[item.id]||0,gearWornKeys(hero,item).length));}
  function cleanBound(h){
    const raw=h.bound&&typeof h.bound==='object'&&!Array.isArray(h.bound)?h.bound:{},hero={items:cleanInventory(h.items),gear:cleanGear(h),bound:{}},out={};
    Object.keys(raw).forEach(id=>{if(Number.isSafeInteger(raw[id])&&raw[id]>0)hero.bound[id]=raw[id];});
    new Set(Object.keys(hero.bound).map(Number).concat(Object.values(hero.gear))).forEach(id=>{const item=suffixItem(id),n=item&&gearBinds(item)?boundCount(hero,item):0;if(n)out[id]=n;});
    return out;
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
  function questLootItem(id){return gearById(id)||null;}
  function questFixedRewards(key){const loot=questLoot(key);return loot?loot.fixed.map(([id,count])=>({item:questLootItem(id),count})).filter(entry=>entry.item):[];}
  function questGearOptions(hero,key) {
    const loot=questLoot(key);if(loot)return loot.choice.map(questLootItem).filter(Boolean); /* LOOT-01: все варианты Classic, без фильтра по классу */
    return [];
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
  const LOOT_KIND={food:'Еда и питьё',recipe:'Рецепт',buff:'Усилитель',potion:'Зелье',misc:'Предмет'};
  /* Строки описания предмета награды Classic: [текст, класс] — класс 'r' красным (нельзя носить), 'n' — заметка. */
  function itemDps(item){return Array.isArray(item.dmg)&&item.speed?(item.dmg[0]+item.dmg[1])/2/item.speed:0;}
  /* Чем вещь отличается от надетой — одно место для наград, сумки и торговца: [{label, value, up}]. Урон в секунду — только оружие против
     оружия, разница тех же округлённых чисел, что стоят в подсказках. */
  function gearDiff(item,worn){
    const rows=B.itemBonuses.diff(item,worn);
    const dps=[itemDps(item),itemDps(worn)].map(v=>Number(v.toFixed(1)));
    if(dps[0]&&(dps[1]||!worn.id))rows.unshift(['Урон в секунду',Math.round((dps[0]-dps[1])*10)/10]);
    return rows.filter(row=>row[1]).map(([label,d,unit])=>({label,value:label==='Мана за 5 с'?manaPer5Text(d):(d>0?'+':'')+String(d).replace('.',',')+(unit||''),up:d>0}));
  }
  /* Что вещь делает у нас (владелец 2026-12-27: «чтобы тексты совпадали с тем, что реально делает айтем»): строки [текст, класс] для всех окон. Еда, вода и расходники — из
     чисел, которые берёт бой (235, src/core/recovery.js), мана — в единицах маны героя, а не Classic; у остального — текст Classic, серым то, что в игре не действует. */
  function heroManaUnit(){return S.hero?partyHeroes(['me'])[0].manaUnit||0:0;}
  function itemUseText(item){
    const u=item.consumable,n=x=>String(Math.round(x)),span=r=>n(r[0])+'–'+n(r[1]),every=s=>', раз в '+(s>60?n(s/60)+' мин':'минуту');
    if(item.meal){const [amount,secs]=item.meal,unit=item.restores==='mana'?heroManaUnit():1;
      return item.restores==='mana'?'Восстанавливает '+(unit?n(amount*unit)+' маны':'ману')+' за '+secs+' с. Начатая порция действует и в бою.':'Восстанавливает '+n(amount)+' здоровья за '+secs+' с вне боя.';}
    if(!u)return '';
    if(u.type==='potion'){const unit=u.mana?heroManaUnit():0;return 'Восстанавливает '+[u.health?span(u.health)+' здоровья':'',u.mana?unit?span(u.mana.map(x=>Math.max(1,x*unit)))+' маны':'ману':''].filter(Boolean).join(' и ')+every(B.CONSUMABLES.potionCd)+'.';}
    if(u.type==='buff')return B.consumableStats(u)+' на '+battlesWord(B.CONSUMABLES.buffBattles)+'.';
    return {bomb:()=>u.min+'–'+u.max+' урона огнём всем врагам и ещё '+u.dot+' за '+u.secs+' с',haste:()=>'Атака быстрее на '+u.pct+'% на '+u.secs+' с',acid:()=>'Броня врага −'+u.armor+' на '+u.secs+' с',blur:()=>'Враг промахивается на '+u.pct+'% чаще '+u.secs+' с'}[u.effect]()+every(u.cd)+'.';
  }
  function itemEffectLines(item){
    const use=itemUseText(item);if(use)return [['Использование: '+use,'g']];
    const all=item.effects||[],gear=item.kind==='gear'||!item.kind,idle=e=>!gear||e.idle,off=all.filter(idle).length; /* idle — эффекты, которым в бою нет места (scripts/build_item_bonuses.py) */
    return all.map(e=>[(e.kind==='use'?'Использование: ':e.kind==='hit'?'При попадании: ':'Если на персонаже: ')+e.text.replace(/^\+(\d+) ед\. маны каждые 5 секунд$/,(_,x)=>manaPer5Text(+x)+' маны каждые 5 с'),idle(e)?'n':'g'])
      .concat(off?[[!gear?'В игре пока не действует':off===all.length?'Особый эффект не действует':'Часть эффектов не действует','n']]:[]);
  }
  function manaPer5Text(x){const unit=heroManaUnit();return (x>0?'+':'')+String(Math.round(x*(unit||1)*10)/10).replace('.',',');}
  function questLootLines(hero,item){
    const out=[],material={cloth:'Ткань',leather:'Кожа',mail:'Кольчуга',plate:'Латы'}[item.armorType];
    const weapon=item.weaponType&&B.WEAPON_TYPES?B.WEAPON_TYPES[item.weaponType]:'';
    if(item.kind&&item.kind!=='gear')out.push([LOOT_KIND[item.kind]||'Предмет','']);
    else{const wear=canEquipQuestGear(hero,item);out.push([[item.hand&&item.hand!==item.label?item.hand:item.label,item.shield?'Щит':material||weapon].filter(Boolean).join(' · '),wear?'':'r']);}
    if(item.armorFlat)out.push(['Броня: '+item.armorFlat,'']);
    if(item.dmg)out.push(['Урон: '+item.dmg[0]+'–'+item.dmg[1]+(item.speed?' · скорость '+item.speed.toFixed(2):''),'']);
    if(item.dmg&&item.speed)out.push(['('+itemDps(item).toFixed(1).replace('.',',')+' урона в секунду)','']); /* строка подсказки 1.12 */
    for(const [stat,label] of [['stamina','к выносливости'],['strength','к силе'],['agility','к ловкости'],['intellect','к интеллекту'],['spirit','к духу']])if(item[stat])out.push(['+'+item[stat]+' '+label,'']);
    for(const [school,value] of Object.entries(item.resist||{}))out.push(['+'+value+' к сопротивлению: '+({fire:'огонь',frost:'лёд',nature:'природа',shadow:'тьма',arcane:'тайная магия'}[school]||school),'']);
    out.push(...itemEffectLines(item));
    if(item.requiredLevel)out.push(['Требуется уровень '+item.requiredLevel,item.requiredLevel>classicHeroLevel(hero)?'r':'']);
    if(item.kind==='gear'&&!canEquipQuestGear(hero,item))out.push(['Не для вашего класса','r']);
    else if(item.kind==='gear'&&!gearSlotReady(item))out.push(['Нельзя надеть','r']);
    else if(item.kind==='gear'&&item.weaponType&&!item.shield&&item.slot==='offhand'&&!canDualWield(hero))out.push(['Требуется «Бой двумя оружиями»','r']);
    else if(item.consumable&&item.consumable.type!=='buff')out.push([consumableText(item),'n']); /* когда герой его применит */
    return out;
  }
  function questLootRow(hero,item,count,radio){
    const row=document.createElement('label'),wear=item.kind!=='gear'||canEquipQuestGear(hero,item);
    row.className='az-quest-loot ui-item-row'+(wear?'':' az-quest-loot-red');row.dataset.itemId=String(item.id);
    if(radio)row.append(radio);
    const mark=gearMark(hero,item),icon=document.createElement('span');icon.className='ui-slot';icon.innerHTML=azItemIconHtml(item)+gearMarkHtml(mark);
    if(count>1){const n=document.createElement('small');n.textContent=count;icon.append(n);}
    const text=document.createElement('span');text.className='ui-name';
    const name=document.createElement('b');name.textContent=item.name;name.style.color=item.color;text.append(name);
    const worn=item.slot&&gearItemIn(hero,gearDefaultKey(hero,item));
    for(const [line,cls] of questLootLines(hero,item)){const node=document.createElement('small');node.className=cls||'';node.textContent=line;text.append(node);}
    const say=(line,cls)=>{const node=document.createElement('small');node.className=cls;node.textContent=line;text.append(node);};
    if(worn&&wear){const diff=worn.id===item.id?[]:gearDiff(item,worn);for(const d of diff)say(d.label+' '+d.value+' к надетому',d.up?'g compbag-up':'r compbag-down');
      if(!diff.length)say(worn.id===item.id?'Такая же вещь надета':'Числа те же, что у надетой','n');} /* молчание читалось как ошибка (владелец 2026-12-30) */
    const why=gearMarkLine(hero,item,mark);if(why)say(why[0],why[1]);
    row.append(icon,text);return row;
  }
  function renderQuestGear(key) { if(S.hero?.qprog?.['az_test_paid:'+key]?.[0]===1)return;
    const hero=S.hero,options=questGearOptions(hero,key),fixed=questFixedRewards(key);
    if((!options.length&&!fixed.length)||qState(key)===3)return;
    const section=document.createElement('section');section.className='az-quest-loot-box';section.setAttribute('aria-label','Предметная награда');
    const current=resolveQuestGear(hero,key),turn=document.getElementById('q-turn');
    if(options.length){
      const title=document.createElement('h4');title.textContent=options.length>1?'Выбери одну награду':'Предметная награда';section.append(title);
      for(const item of options){
        let radio=null;
        if(options.length>1){radio=document.createElement('input');radio.type='radio';radio.name='elwynn-quest-gear';radio.checked=!!current&&current.id===item.id;radio.disabled=qState(key)!==2;radio.setAttribute('aria-label',item.name);radio.onchange=()=>{const y=document.querySelector('#jd .q-body')?.scrollTop||0;if(selectQuestGear(hero,key,item.id)){renderJournal();const q=document.querySelector('#jd .q-body');if(q)q.scrollTop=y;}};}
        section.append(questLootRow(hero,item,1,radio));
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
  /* Редкость видна, не открывая вещь (владелец 2026-12-28): рамка цвета названия поверх иконки (и поверх красного у недоступных) у необычных и выше, у серых и обычных её нет.
     В Classic 1.12 рамок нет, цвета — его (item.color). Рисунок — .ui-q в styles.css. */
  const PLAIN_COLORS=['#9d9d9d','#ffffff'];
  function itemRareHtml(item){const c=String(item&&item.color||'').toLowerCase();return /^#[0-9a-f]{6}$/.test(c)&&PLAIN_COLORS.indexOf(c)===-1?'<i class="ui-q" style="--q:'+c+'" aria-hidden="true"></i>':'';}
  function azItemIconHtml(item){
    if(item&&item.icon&&typeof azItemIconSrc==='function')return '<img class="az-item-icon" src="'+esc(azItemIconSrc(item.icon))+'" width="40" height="40" alt="" aria-hidden="true" decoding="async" style="display:block;width:100%;height:100%;object-fit:cover">'+itemRareHtml(item);
    const path=typeof azGearSlotIcon==='function'?azGearSlotIcon(item):'M5 5h22v22H5z';
    return '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="'+esc(path)+'" fill="currentColor" stroke="#c9ab79"/></svg>';
  }
  // AZ_ELWYNN_QUEST_GEAR_END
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
    for(const id of Object.keys(QUEST_DATA.items)){const item=Object.assign({},QUEST_DATA.items[id],{id:Number(id)}),old=gearById(item.id); /* не поиском по каталогу: это четверть запуска игры на телефоне */
      if(old){delete old.iconPath;Object.assign(old,item);}else gearItems.push(item);}
  })();
  /* LOOT-05: вещь со случайным свойством Classic («Меч … со знаком медведя»). Её id — обычное число SUFFIX_ID × свойство + id вещи, поэтому вид
     сохранения прежний; запись появляется в gearItems, когда вещь выпала или нашлась в сохранении. Неизвестная вещь или свойство — null. */
  const SUFFIX_ID = 100000;
  function suffixItem(id) {
    const old = gearById(id);
    if (old || !Number.isSafeInteger(id) || id < SUFFIX_ID) return old || null;
    const property = Math.floor(id / SUFFIX_ID), baseId = id % SUFFIX_ID, loot = B.WORLD_LOOT, base = gearById(baseId);
    const list = loot.lists[loot.random[baseId]], suffix = loot.suffixes[property];
    if (!base || !suffix || !list || !list.some(function (r) { return r[0] === property; })) return null;
    const item = Object.assign(B.itemBonuses.withSuffix(base, suffix), { id: id, baseId: baseId, name: base.name + ' ' + suffix.name });
    gearItems.push(item); return item;
  }
  function worldQuestItems() {
    const wood = [{id:'quest:ef_bundle:wood',name:'Связка древесины',short:'Древесина',questKey:'ef_bundle',questItem:true}];
    if (typeof QUEST_DATA === 'undefined' || !QUEST_DATA) return wood;
    return wood.concat(Object.keys(QUEST_DATA.quests).filter(k=>QUEST_DATA.quests[k].gather).map(k=>{const g=QUEST_DATA.quests[k].gather;return {id:'quest:'+k+':'+g.item,name:g.name,short:g.short,icon:g.icon,questKey:k,questItem:true};}));
  }
  /* Вещи заданий в сумке (владелец 2026-12-28: «собираю свечи кобольдов по квесту а где они в сумке?»): собранное на карте лежит в hero.items,
     снятое с врагов — счёт цели в qprog; до сдачи задания и то, и другое видно в сумке, как в Classic. Одна вещь с разных врагов — одна ячейка. */
  function questBag(h) {
    const out = worldQuestItems().map(function (i) { return { item: i, count: inventoryCount(h.items, i.id) }; }).filter(function (c) { return c.count > 0; });
    QUESTS.forEach(function (q) {
      const s = h.q && h.q[q.k]; if (s !== 1 && s !== 2) return;
      const p = h.qprog && h.qprog[q.k] || [], mine = {};
      (q.goals || []).forEach(function (g, i) {
        const n = g.icon ? Math.min(p[i] || 0, g.count) : 0; if (!n) return;
        if (mine[g.label]) mine[g.label].count += n;
        else out.push(mine[g.label] = { item: { id: 'quest:' + q.k + ':goal' + i, name: g.label, short: g.label, icon: g.icon, questKey: q.k, questItem: true }, count: n });
      });
    });
    return out;
  }
  /* Уничтожить вещь в сумке, как в Classic — всю ячейку и навсегда (владелец 2026-12-28); надетое остаётся. Вещь задания снимается со счёта его цели:
     задание снова не выполнено, собирать надо заново. */
  function dropItem(h, item) {
    if (!item.questItem) { const n = bagItemCount(h, item); if (!n) return false; takeInventoryItem(h, item.id, n); return true; }
    const k = item.questKey, q = QUESTS.find(function (x) { return x.k === k; });
    if (h.items && h.items[item.id]) { delete h.items[item.id]; if (h.qprog && h.qprog[k + ':gather']) h.qprog[k + ':gather'] = [0, 0].concat(h.qprog[k + ':gather'].slice(2)); }
    else if (q && h.qprog && h.qprog[k]) h.qprog[k] = h.qprog[k].map(function (n, i) { const g = q.goals[i]; return g && g.icon && g.label === item.name ? 0 : n; });
    else return false;
    if (h.q && h.q[k] === 2) h.q[k] = 1;
    return true;
  }
  function cleanInventory(items) {
    Object.keys(items && typeof items === 'object' ? items : {}).forEach(function (id) { suffixItem(Number(id)); });
    return Object.fromEntries(gearItems.concat(worldQuestItems()).map(function (item) { return [item.id, inventoryCount(items, item.id)]; }).filter(function (entry) { return entry[1] > 0; }));
  }
  /* Вещей-сумок в игре больше нет (владелец 2026-12-26): за те, что лежат в старом сохранении, герой при загрузке получает цену продажи Classic
     (QUEST_DATA.bags). hero.bagsSold = [штук, монет] лежит в сохранении, пока игрок не прочтёт об этом при входе в мир (bagsSoldNews). */
  function sellOldBags(hero, raw) {
    const told = raw && Array.isArray(raw.bagsSold) && raw.bagsSold.length === 2 && raw.bagsSold.every(function (n) { return Number.isSafeInteger(n) && n > 0; }) ? raw.bagsSold : [0, 0];
    const now = Object.keys(QUEST_DATA.bags).reduce(function (sum, id) { const n = inventoryCount(raw && raw.items, id); return [sum[0] + n, sum[1] + n * QUEST_DATA.bags[id]]; }, [0, 0]);
    if (now[0]) hero.money = (hero.money || 0) + now[1];
    if (told[0] + now[0]) hero.bagsSold = [told[0] + now[0], told[1] + now[1]];
    return hero;
  }
  function bagsSoldNews(hero) {
    if (!hero.bagsSold) return;
    tvToast('Сумки проданы: ' + hero.bagsSold[0] + ' шт., ' + moneyHtml(hero.bagsSold[1]), 9000);
    delete hero.bagsSold; save();
  }
  function bagItemCount(hero, item) {
    return Math.max(0, inventoryCount(hero.items, item.id) - gearWornKeys(hero, item).length);
  }
  /* SLOT-01: снятие, если вещь надета и запасной копии нет; иначе — надевание в ячейку по умолчанию (свободную или первую). */
  function azGearRemoving(hero,item){return gearWornKeys(hero,item).length>0&&!bagItemCount(hero,item);}
  function addInventoryItem(hero, id, count) {
    if (!hero || !gearById(id) || !Number.isSafeInteger(count) || count <= 0) return false;
    const total = inventoryCount(hero.items, id) + count;
    if (!Number.isSafeInteger(total)) return false;
    if (!hero.items || typeof hero.items !== 'object' || Array.isArray(hero.items)) hero.items = {};
    hero.items[id] = total; return true;
  }
  function takeInventoryItem(hero, id, count) { const left = inventoryCount(hero.items, id) - count; if (left > 0) hero.items[id] = left; else { delete hero.items[id]; if (hero.wear) delete hero.wear[id]; } }
  /* Продажа count штук из сумки (владелец 2026-12-12: из стака продаётся сразу сколько нужно, не по одной). Надетые копии не продаются. */
  function sellInventoryItem(hero, id, count) {
    if (typeof vendorSavePending === 'boolean' && vendorSavePending) return false;
    const item = gearById(id), n = count === undefined ? 1 : count;
    if (!hero || S.hero !== hero || !item || !Number.isSafeInteger(item.price) || item.price <= 0 || !Number.isSafeInteger(n) || n < 1 || n > bagItemCount(hero, item)) return false;
    const money = S.money + item.price * n;
    if (!Number.isSafeInteger(money)) return false;
    const wear = gearWear(hero, item); takeInventoryItem(hero, id, n);
    S.money = money; keepSold(hero, id, n, item.price * n, wear); return true;
  }
  /* Выкуп, как в Classic (VMaNGOS Player.h BUYBACK_SLOT 69–81, Player.cpp AddItemToBuyBackSlot, ItemHandler.cpp HandleBuybackItem): 12 последних
     продаж, стопка целиком и за ту же цену; тринадцатая вытесняет самую старую. В сохранение не пишется: в Classic выход из игры тоже
     стирает выкуп (_SaveInventory). Последняя продажа — первая. */
  const BUYBACK_SLOTS = 12, soldItems = new WeakMap();
  let soldNo = 0; /* номер продажи: одну вещь можно продать дважды */
  function buybackList(hero) { return soldItems.get(hero) || []; }
  function keepSold(hero, id, count, price, wear) { soldItems.set(hero, [Object.assign({ id: id, count: count, price: price, no: ++soldNo }, wear ? { wear: wear } : null)].concat(buybackList(hero)).slice(0, BUYBACK_SLOTS)); }
  function buyBackItem(hero, sold) {
    if (!hero || S.hero !== hero || typeof vendorSavePending === 'boolean' && vendorSavePending) return false;
    if (buybackList(hero).indexOf(sold) === -1 || S.money < sold.price || !addInventoryItem(hero, sold.id, sold.count)) return false;
    if (sold.wear) (hero.wear = hero.wear || {})[sold.id] = Math.max(sold.wear, hero.wear[sold.id] || 0);
    S.money -= sold.price; soldItems.set(hero, buybackList(hero).filter(function (x) { return x !== sold; })); return true;
  }
  /* Вещь, которую сменит новая в этой ячейке; под двуручным оружием левая рука пуста, но сменится двуручное. */
  function gearReplaced(hero, key) { return gearItemIn(hero, key) || (key === 'offhand' && !gearKeyFree(hero, key) ? gearItemIn(hero, 'mainhand') : null); }
  /* Лучше ли вещь надетой, решает прогноз боя, а не числа вещи: герой собирается тем же расчётом, что «Если надеть» и сам бой (partyHeroes), до и после
     смены. Поэтому класс и специализация учтены сами: облику зверя урон оружия ничего не даёт, охотнику его даёт дальнобойное.
     heroForce — чем герой силён: life — сколько физического урона выдержит (здоровье, броня, уклонение, защита вещей), hp — здоровье, damage — урон
     оружием в секунду (weaponDps) с критом, меткостью и эффектами оружия «при попадании»; у того, кто бьёт и лечит заклинаниями, вместо него power — сила его заклинаний — и side —
     удары между ними: выстрелы жезлом, у паладина Света — оружие; mana — запас и то, что вернётся за FORCE_SECS от духа и вещей; block и ward — доли: блок
     щитом и сопротивления; rest — здоровье и мана от духа за тик между боями. Сила против вида существ в прогноз не входит. */
  const FORCE_SECS = 30; /* наше: примерно один бой */
  function unitDps(u) { return B.classicHit({ rnd: function () { return .5; } }, u, { auto: true }) / B.TURN_SEC; }
  /* Урон оружием в секунду: белые удары обеих рук и умения, которые бьют уроном оружия. Удар умения — тем же расчётом, что в бою (classicHit: своя или
     нормализованная скорость, прибавка и доля ранга), поэтому медленное оружие сильнее быстрого с тем же уроном в секунду. Как часто: воин тратит на них
     ярость своих белых ударов — по порядку WARRIOR_BLOWS, не чаще перезарядки; разбойник — всю энергию; Печать повиновения — раз в минуту 7 (Classic).
     Превосходство — после промаха; Вихрь — в половине боёв, где врагов двое, по обоим; Удар героя заменяет белый, поэтому прибавляет только число ранга.
     HUNTER_PACE — наше, по замеру боёв: охотник успевает половину выстрелов, что позволяет перезарядка. */
  const WARRIOR_BLOWS = ['overpower', 'mortal', 'bloodthirst', 'shieldslam', 'whirlwind', 'slam'], HUNTER_PACE = 0.5, SEAL_A_MINUTE = 7, NO_BOW = 0.1 /* без лука выстрелов нет: рукопашный бой ценится меньше любого лука */;
  function weaponDps(u, miss, dualMiss) {
    const C = B.classic, c = u.classic, lv = u.level, mid = { rnd: function () { return .5; } }, has = function (s) { return u.skills.indexOf(s) !== -1; }, two = c.off && !c.shoots;
    const rank = function (s) { return u.cls === 'warrior' ? B.resourceRank(s, lv) : C.spellRank(B.CLASSIC_SPELLS[s].ranks, lv); }, num = function (x) { return typeof x === 'number' ? x : x ? C.rankAmount(x, lv) : 0; }, cd = function (s) { return B.skillCooldown(s).sec; };
    const blow = function (s, ranged) { const r = rank(s); return (r.apPct ? B.meleeAP(u) * num(r.apPct) / 100 : r.hit ? (num(r.hit.min) + num(r.hit.max)) / 2 : (B.classicHit(mid, u, { real: r.weapon === 'real', ranged: ranged }) + num(r.bonus)) * (r.pct || 100) / 100) * (1 - miss); };
    const white = unitDps(u) * (1 - (two ? dualMiss : miss)); let sum = white;
    if (u.cls === 'warrior') {
      const full = Object.assign({}, u, { rage: B.RAGE_CFG.max }), swings = C.swingsPerTurn((c.main || C.UNARMED).speed) / B.TURN_SEC; let rage = white * B.RAGE_CFG.autoFactor / B.rageConversion(lv);
      WARRIOR_BLOWS.forEach(function (s) {
        if (!has(s) || s === 'shieldslam' && !B.hasShield(u)) return;
        const cost = B.rageCost(full, s), often = Math.min(rage / cost, s === 'overpower' ? swings * miss : s === 'whirlwind' ? .5 / cd(s) : 1 / (cd(s) || B.GCD.base)); rage -= often * cost; sum += often * blow(s) * (s === 'whirlwind' ? 2 : 1);
      });
      if (has('heroicstrike')) sum += rage / B.rageCost(full, 'heroicstrike') * num(rank('heroicstrike').bonus);
    } else if (u.cls === 'rogue') { const s = has('hemorrhage') ? 'hemorrhage' : 'sinister'; sum += B.ENERGY_CFG.regen / B.TURN_SEC / B.ENERGY_COST[s] * blow(s); }
    else if (u.cls === 'paladin' && u.spec === 'ret' && has('seal')) sum += SEAL_A_MINUTE / 60 * blow('seal');
    else if (u.cls === 'hunter') { (c.ranged ? ['aimed', 'multishot'] : []).concat(c.shoots ? [] : ['raptor']).forEach(function (s) { if (has(s)) sum += HUNTER_PACE / cd(s) * blow(s, s !== 'raptor'); }); }
    return sum;
  }
  function heroForce(u) {
    const C = B.classic, c = u.classic, g = c.gear || {}, spells = u.type === 'magic' && u.role !== 'tank' /* паладин «Защиты» бьёт оружием */, wand = c.ranged && c.ranged.kind === 'wand' ? c.ranged : null, mana = u.resource === 'mana';
    const w = c.shoots ? c.ranged : c.main, skill = w && !c.form && w.skill || 0, ticks = FORCE_SECS / C.TICK_SECONDS, res = u.resist || {}, schools = B.creatureSchools.RESIST_SCHOOLS;
    const miss = function (two) { return C.meleeMissChance(u.level, u.level, { hitBonus: g.hit || 0, weaponSkill: skill, dualWield: two }) / 100; };
    const saved = (g.defense || 0) * C.DEFENSE_POINT * (u.parryBase ? 2 : 1); /* промах врага и парирование; уклонение от защиты уже в dodgeBase */
    return { life: u.maxHp / (1 - B.armorShare(u)) / (1 - (u.dodgeBase || 0) - saved), hp: u.maxHp + (g.healthPer5 || 0) * FORCE_SECS / 5,
      damage: spells ? 0 : (weaponDps(u, miss(false), miss(true)) * (1 + ((u.crit || 0) + skill * C.DEFENSE_POINT) * (C.CRIT_MULTIPLIER.physical - 1)) + B.itemProcDps(u) * (1 - miss(false))) * (u.cls === 'hunter' && !c.ranged ? NO_BOW : 1),
      power: spells && u.spellBook ? u.skills.reduce(function (a, s) { const b = u.spellBook[s]; return a + (b ? ['d', 'o', 'h', 'a'].reduce(function (n, k) { return n + (b[k] ? b[k].ref : 0); }, 0) : 0); }, 0) : 0,
      mana: mana ? C.mana(u.cls, u.level, c.stats.int) + C.spiritManaPerTick(u.cls, c.stats.spi) * ticks + (g.manaPer5 || 0) * FORCE_SECS / 5 : 0, side: wand ? (wand.min + wand.max) / 2 / wand.speed : spells && u.cls === 'paladin' ? unitDps(u) : 0,
      block: 1 + (c.shield ? (g.blockChance || 0) / 100 + (g.defense || 0) * C.DEFENSE_POINT : 0), ward: 1 + schools.reduce(function (a, x) { return a + B.creatureSchools.resistAvg(res[x] || 0, u.level); }, 0) / schools.length,
      rest: C.spiritHealthPerTick(u.cls, c.stats.spi) + (mana ? C.spiritManaPerTick(u.cls, c.stats.spi) : 0) };
  }
  /* Прогноз помнится, пока на герое то же самое: сдача задания и окно торговца спрашивают о десятках вещей по нескольку раз. */
  /* Сколько для боя стоит доля каждой силы и во сколько раз рост должен быть больше потерь (или потери больше роста), чтобы стояла стрелка. Подобрано по
     одинаковым боям всех классов с разными вещами (scripts/sim_gear_verdict.cjs, docs/evidence/gear-verdict-2026-12-26). rest бой не видит: вес — наше решение. */
  const FORCE_WORTH = { life: .8, hp: .2, damage: 1, power: 2, mana: .6, side: .15, block: .5, ward: .5, rest: .1 }, GEAR_SURE = 1.5;
  /* Бойцу главное — урон, в отряде его прикрывают: живучесть и отдых весят вчетверо меньше (владелец 2026-12-30: «ставлю подбор на кошку, всё равно плохо показывает»). Танку и лекарю — по замеру. */
  const FIGHTER_LIFE = .25;
  /* Чего больше и чего меньше у спорной вещи (gearVerdict, even): силы одного смысла — вместе. */
  const FORCE_WORDS = { life: 'живучести', hp: 'живучести', damage: 'урона', power: 'силы заклинаний', side: 'урона оружием', mana: 'маны', block: 'блока', ward: 'сопротивлений', rest: 'восстановления' };
  let gearTrials = {}; /* по роли, под которую считали ('' — нынешняя специализация) */
  /* Роль, на которую игрок собирает вещи (владелец 2026-12-29: «выбрать роль, на какую собираешь шмот», «или танк, дд или хил… у дру и милли, и рдд»; «Ещё», 350):
     hero.prep.me.gear — tank, heal, dd, у друида вместо dd — melee и ranged; без выбора ('now') — нынешняя специализация. gearRole — специализация этой роли, по которой
     идёт счёт, или '', если нынешняя и есть эта роль. До Облика кошки «вблизи» считается медведем, как и сам бой. Под роль считаются стрелки и отбор торговца;
     кнопка «Надеть» и совет после боя — всегда под нынешнюю. */
  let gearTrialSpec = ''; /* пока идёт сравнение, specKey('me') (180) отвечает этой ролью */
  function gearRoleOf(spec) { const sp = B.CLASSES[S.hero.cls].specs[spec]; return sp.role !== 'dd' || S.hero.cls !== 'druid' ? sp.role : sp.type === 'magic' ? 'ranged' : 'melee'; }
  /* Роли класса, которые герою открыты: { роль: специализация }. */
  function gearRoles() {
    const out = {}; if (!S.hero || !canSpecialize('me')) return out;
    const all = B.CLASSES[S.hero.cls].specs, open = Object.keys(all).filter(function (k) { return !FERAL_FORMS[k] || beastOpen(k); });
    ['tank', 'dd', 'melee', 'ranged', 'heal'].forEach(function (r) { const k = open.find(function (k) { return gearRoleOf(k) === r; }); if (k) out[r] = k; });
    return out;
  }
  function gearRole() { const h = S.hero, own = h && h.prep && h.prep.me && h.prep.me.gear, roles = own && own !== 'now' ? gearRoles() : {}; return Object.keys(roles).indexOf(own) !== -1 && gearRoleOf(specKey('me')) !== own ? roles[own] : ''; }
  function gearRoleLabel(role) { return { melee: 'Боец вблизи', ranged: 'Боец издали' }[role] || B.ROLE_NAMES[role]; }
  function gearRoleName(spec) { return gearRoleLabel(gearRoleOf(spec)); }
  /* Рост и потери всех сил складываются со своим весом. 'better' — рост больше потерь в GEAR_SURE раз, 'worse' — наоборот, '' — спорно или вещь ничего не
     меняет, пустая ячейка тоже не в счёт. gain — рост без потерь; keep — вещь хоть что-то прибавит или ляжет в пустую ячейку. Вещи нет в сумке (товар
     торговца) — считается, будто герой её взял. */
  function gearVerdict(hero, item, key, now) { /* now — под нынешнюю специализацию, что бы ни собирал игрок */
    gearTrialSpec = now ? '' : gearRole();
    try { return gearCompare(hero, item, key); } finally { gearTrialSpec = ''; }
  }
  function gearCompare(hero, item, key) {
    const own = hero.gear, wear = hero.wear, bag = hero.items, items = bagItemCount(hero, item) ? bag : Object.assign({}, bag, { [item.id]: inventoryCount(bag, item.id) + 1 });
    let beastForm = false;
    const force = function (gear) { hero.gear = gear; hero.items = items; hero.wear = null; /* сломанную вещь починят: сравнение — с целой */ try { const u = partyHeroes(['me'])[0]; beastForm = /cat|bear/.test(u.classic.form || ''); return heroForce(u); } finally { hero.gear = own; hero.items = bag; hero.wear = wear; } };
    const of = JSON.stringify([hero.id, own, classicHeroLevel(hero), specKey('me'), armsLoadout('me'), prepArg('me'), liveBuffs('me').map(function (b) { return b.id; })]) /* всё, от чего зависит прогноз (partyHeroes): без баффов «сейчас» и «если надеть» считались при разных, и такая же вещь выходила лучше */, id = item.id + ':' + key;
    let trials = gearTrials[gearTrialSpec];
    if (!trials || trials.of !== of) trials = gearTrials[gearTrialSpec] = { of: of, now: force(own), form: beastForm, by: new Map() };
    if (trials.by.has(id)) return trials.by.get(id);
    const trial = { items: items, gear: Object.assign({}, own), cls: hero.cls, level: classicHeroLevel(hero) }, out = { is: '', gain: 0, keep: false };
    if (equipGear(trial, item, key)) {
      const now = trials.now, then = force(trial.gear); let up = 0, down = 0; const sum = {}, fighter = B.CLASSES[hero.cls].specs[specKey('me')].role === 'dd';
      Object.keys(now).forEach(function (k) { const d = (fighter && (k === 'life' || k === 'hp' || k === 'rest') ? FIGHTER_LIFE : 1) * FORCE_WORTH[k] * (then[k] - now[k]) / (now[k] || then[k] || 1); if (d > 1e-9) up += d; else if (d < -1e-9) down -= d; else return; sum[FORCE_WORDS[k]] = (sum[FORCE_WORDS[k]] || 0) + d; });
      if (own && own.mainhand && !trial.gear.mainhand) down += 1; /* вещь левой руки сняла двуручное: правая рука пуста */
      out.gain = up - down; out.keep = up > 0 || gearKeyFree(hero, key);
      out.is = up > GEAR_SURE * down ? 'better' : down > GEAR_SURE * up ? 'worse' : '';
      /* why — в чём разница, словами: рядом со стрелкой. Спорная (и лучше, и хуже примерно поровну) — знак «≈» (владелец 2026-12-29: «нет стрелок вообще»). */
      const words = Object.keys(sum).sort(function (a, b) { return sum[b] - sum[a]; }), more = words[0], less = words[words.length - 1];
      out.why = (more && sum[more] > 0 ? ['больше ' + more] : []).concat(less && sum[less] < 0 ? ['меньше ' + less] : []).join(', ');
      out.even = !out.is && up > 0 && down > 0;
      /* Заклинателю урон оружия силы не даёт, но если больше ничего не меняется, оружие с большим уроном лучше (владелец 2026-12-27: «посох лучше, но нет стрелочки»). Облику зверя оно не даёт ничего. */
      if (!up && !down && key === 'mainhand' && !trials.form) { const d = itemDps(item) - itemDps(gearItemIn(hero, key) || {}); if (Math.abs(d) > .05) { out.is = d > 0 ? 'better' : 'worse'; out.keep = out.keep || d > 0; out.gain = d / 1e4; } }
      /* Танк (кроме друида) дерётся со щитом: вещь, которая его снимет или закроет ему руку, не «лучше», как бы ни вырос урон (владелец 2026-12-27). */
      const held = gearItemIn(hero, 'offhand'), main = gearItemIn(hero, 'mainhand'), unshields = held && held.shield && !item.shield && trial.gear.offhand !== own.offhand || item.twoHand && main && !main.twoHand;
      if ((out.is === 'better' || out.even) && unshields && hero.cls !== 'druid' && B.CLASSES[hero.cls].specs[specKey('me')].role === 'tank') { out.is = ''; out.even = false; }
    }
    trials.by.set(id, out); return out;
  }
  /* Сравнить вещи заранее, по нескольку мс между кадрами, пока игрок выбирает в меню «Город» (362): ответы помнит gearTrials, окно берёт готовые.
     Герой изменился или не успели — окно досчитает само. done — окно уже открыто и ждёт ответов (аукцион, 365): без паузы, порции больше. */
  let gearWalk = 0;
  function gearAhead(goods, done) {
    const turn = ++gearWalk, hero = S.hero; let list = null;
    const slice = function () {
      if (turn !== gearWalk || !hero || S.hero !== hero) return;
      if (!list) list = goods(hero); else { const until = performance.now() + (done ? 12 : 4); do { if (!list.length) { if (done) done(); return; } gearMark(hero, list.shift()); } while (performance.now() < until); }
      setTimeout(slice, done ? 0 : 10);
    };
    setTimeout(slice, done ? 0 : 200); /* меню уже открылось */
  }
  /* Ячейки, где вещь лучше надетой: кнопка «Надеть» у добычи; unsure — и те, где она хоть что-то прибавит: «Продать весь хлам» такое не продаёт. */
  function gearBetterKeys(hero, item, unsure, now) {
    if (!canEquipQuestGear(hero, item) || (item.requiredLevel || 0) > classicHeroLevel(hero)) return [];
    const keys = gearEquipKeys(hero, item), two = (gearItemIn(hero, 'mainhand') || {}).twoHand; /* одноручное вместо двуручного — в правую руку */
    return keys.filter(function (key) { if (key === 'offhand' && two && keys.length > 1) return false; const v = gearVerdict(hero, item, key, now); return v.is === 'better' || !!unsure && v.keep; });
  }
  /* Снаряжение, которое есть у героя (в сумке и надетое): по сумке, а не по каталогу. */
  function bagGear(hero) {
    return Object.keys(hero.items || {}).map(function (id) { return suffixItem(+id); }).filter(function (i) { return i && i.slot && inventoryCount(hero.items, i.id) > 0; });
  }
  /* Собирая вещи на другую роль, герой их не носит: вещь хуже тех, что уже лежат в сумке, не нужна, даже если она лучше надетой. */
  function gearBeaten(hero, item) {
    if (!gearRole()) return false;
    const keys = gearEquipKeys(hero, item), gain = function (i, at) { return Math.max.apply(null, at.map(function (key) { return gearVerdict(hero, i, key).gain; })); }, mine = gain(item, keys);
    let better = 0;
    bagGear(hero).forEach(function (i) { /* только сумка: каталог растёт с игрой */
      if (better >= keys.length || i === item) return;
      const count = bagItemCount(hero, i), at = count > 0 && canEquipQuestGear(hero, i) && (i.requiredLevel || 0) <= classicHeroLevel(hero) ? gearEquipKeys(hero, i).filter(function (key) { return keys.indexOf(key) !== -1; }) : [];
      if (at.length && gain(i, at) > mine + 1e-9) better += count;
    });
    return better >= keys.length;
  }
  /* Стрелка на вещи везде, где она видна (владелец 2026-12-26: «не только у торговцев, а везде… хуже — красная вниз, лучше — зелёная вверх»): 'up' — лучше
     надетой хоть в одной ячейке, 'down' — в каждой хуже, 'even' (≈) — хоть в одной спорная. Без знака: надетая, такая же, бесполезная, чужого класса и не по уровню. */
  function gearMark(hero, item) {
    if (!hero || !item || !item.slot || gearWornKeys(hero, item).length && bagItemCount(hero, item) < 1 || !canEquipQuestGear(hero, item) || (item.requiredLevel || 0) > classicHeroLevel(hero)) return '';
    const better = gearBetterKeys(hero, item).length > 0;
    if (better) return gearBeaten(hero, item) ? 'down' : 'up';
    const keys = gearEquipKeys(hero, item);
    if (keys.length && keys.every(function (key) { return gearVerdict(hero, item, key).is === 'worse'; })) return 'down';
    return keys.some(function (key) { return gearVerdict(hero, item, key).even; }) ? 'even' : '';
  }
  const GEAR_MARK = { up: ', лучше надетого', down: ', хуже надетого', even: ', примерно как надетое' }; /* для подписи кнопки */
  /* Строка под стрелкой: [слова, класс]; mark — ответ gearMark. */
  function gearMarkLine(hero, item, mark) {
    if (!mark) return null;
    const role = gearRole(), all = gearEquipKeys(hero, item).map(function (key) { return gearVerdict(hero, item, key); }), better = all.some(function (v) { return v.is === 'better'; });
    const v = all.find(function (v) { return mark === 'up' ? v.is === 'better' : mark === 'even' ? v.even : v.is === 'worse'; });
    return [(mark === 'up' ? 'Лучше надетого' : mark === 'even' ? '≈ Примерно как надетое' : better ? 'Хуже, чем есть в сумке' : 'Хуже надетого') + (role ? ' · ' + gearRoleName(role) : '') + (v && v.why && !(mark === 'down' && better) ? ': ' + v.why : ''), { up: 'g', even: 'cmp', down: 'r' }[mark]];
  }
  function gearMarkHtml(mark) { return mark ? '<i class="ui-cmp ' + mark + '" aria-hidden="true">' + (mark === 'up' ? '▲' : mark === 'down' ? '▼' : '≈') + '</i>' : ''; }
  /* Ячейка для кнопки «Надеть» у добычи: из тех, где вещь лучше, пустая, а если пустой нет — с худшей вещью (оружие — по урону в секунду, остальное — где
     прирост больше). Где надевание сняло бы ещё и вещь другой руки (двуручное — щит или левое оружие, левая рука — двуручное), кнопки нет: это игрок
     решает в карточке вещи. Стрелка вниз (для роли, на которую игрок собирает) — тоже без кнопки (владелец 2026-12-30: «шмотка хуже, но предлагает надеть»). */
  function gearWearKey(hero, item) {
    if (!hero || bagItemCount(hero, item) < 1 || gearMark(hero, item) === 'down') return null;
    const worth = function (key) { const old = gearItemIn(hero, key); return !old ? -Infinity : old.weaponType && !old.shield ? itemDps(old) : -gearVerdict(hero, item, key, true).gain; };
    return gearBetterKeys(hero, item, false, true).filter(function (key) { return key === 'offhand' ? !(gearItemIn(hero, 'mainhand') || {}).twoHand : !(key === 'mainhand' && item.twoHand && gearItemIn(hero, 'offhand')); })
      .map(function (key) { return [key, worth(key)]; }).sort(function (a, b) { return a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0; }).map(function (x) { return x[0]; })[0] || null;
  }
  /* Хлам — серые вещи (качество 0 Classic) с ценой, а пока профессий нет, и рецепты с сырьём (craft: класс вещи Classic 9, 5 и 7, scripts/build_item_classes.py;
     владелец 2026-12-26); сырьё, которое в Classic просит ещё не сданное задание игры (quests), остаётся. Серое снаряжение лучше надетого остаётся (владелец 2026-12-26), спорное — тоже, столько штук, сколько ячеек. Надетое (bagItemCount), вещи заданий (их нет в gearItems) и стоящее в ячейках остаются. */
  const JUNK_COLOR = '#9d9d9d';
  /* Вещь ещё нужна герою: стоит в ячейке или её просит ещё не сданное задание. Торговец, аукцион и почта её не берут. */
  function itemKept(hero, item) { return (hero.slots || []).indexOf(item.id) !== -1 || !(item.quests || []).every(function (k) { return !!hero.q && hero.q[k] === 3; }); }
  /* Что герой может отдать другому (аукцион 365, почта 366): вещи из сумки без персональных (hero.bound, ITEM_BINDS), надетых, стоящих в ячейках и нужных
     заданию. tradePart — сколько штук уходит за раз: пачка Classic. */
  function tradeFree(hero, item) {
    if (ITEM_BINDS.pickup.indexOf(item.baseId || item.id) !== -1 || itemKept(hero, item)) return 0;
    return inventoryCount(hero.items, item.id) - (gearBinds(item) ? boundCount(hero, item) : gearWornKeys(hero, item).length);
  }
  function tradeBag(hero) { return gearItems.filter(function (i) { return inventoryCount(hero.items, i.id) > 0 && tradeFree(hero, i) > 0 && !gearWear(hero, i); }); } /* изношенное сначала чинят: ERR_AUCTION_REPAIR_ITEM */
  function tradePart(hero, item) { return Math.min(tradeFree(hero, item), item.stack || 1); }
  function junkItems(hero) {
    return gearItems.filter(function (i) { return (i.color === JUNK_COLOR || i.craft) && i.price > 0 && !i.questItem && !itemKept(hero, i) && bagItemCount(hero, i) > 0; })
      .map(function (i) { const count = bagItemCount(hero, i) - Math.max(gearBetterKeys(hero, i, true).length, gearRole() ? gearBetterKeys(hero, i, true, true).length : 0); return { item: i, count: count, price: i.price * count }; }).filter(function (j) { return j.count > 0; });
  }
  /* Дешёвое продаётся первым: если видов хлама больше 12, в выкупе остаётся самое дорогое. */
  function sellJunk(hero) {
    return junkItems(hero).sort(function (a, b) { return a.price - b.price; }).filter(function (j) { return sellInventoryItem(hero, j.item.id, j.count); })
      .reduce(function (sum, j) { return { count: sum.count + j.count, price: sum.price + j.price }; }, { count: 0, price: 0 });
  }
  /* SLOT-01: старые сохранения (6 ячеек) переходят как есть — новые ячейки пусты. Вещь остаётся надетой, только если её тип подходит ячейке,
     класс её носит и копий хватает на все ячейки с ней. */
  function cleanGear(h){
    const items=cleanInventory(h.items),out={},used={},src=h&&h.gear&&typeof h.gear==='object'&&!Array.isArray(h.gear)?h.gear:{};
    for(const key of GEAR_SLOT_KEYS){const id=src[key],item=gearById(id);if(!item||!items[item.id]||!gearKeyFits(h,item,key)||!canEquipQuestGear(h,item)||gearUnique(item)&&used[item.id])continue;
      if((used[item.id]||0)+1>items[item.id])continue;used[item.id]=(used[item.id]||0)+1;out[key]=item.id;}
    if(out.offhand&&gearById(out.mainhand)?.twoHand)delete out.offhand;return out;
  }
  /* Прочность (src/core/durability.js): hero.wear = { вещь: сколько потеряно }. Вещи у нас различает номер, а не копия, поэтому одинаковые изнашиваются
     и чинятся вместе; последняя ушла из рук — запись уходит с ней, а выкуп её возвращает. */
  function gearWear(hero,item){return Math.min(B.durability.max(item),hero&&hero.wear&&hero.wear[item.id]||0);}
  function gearBroken(hero,item){return B.durability.broken(item,gearWear(hero,item));}
  /* Строка подсказки 1.12: «Прочность: 45 / 50», у сломанной — красная; '' — вещь не изнашивается. */
  function gearWearLine(hero,item){const max=B.durability.max(item);return max?['Прочность: '+(max-gearWear(hero,item))+' / '+max,gearBroken(hero,item)?'r':'']:null;}
  function cleanWear(h){
    const raw=h&&h.wear&&typeof h.wear==='object'&&!Array.isArray(h.wear)?h.wear:{},out={};
    Object.keys(cleanInventory(h&&h.items)).forEach(id=>{const item=gearById(Number(id)),max=item?B.durability.max(item):0;if(max&&Number.isSafeInteger(raw[id])&&raw[id]>0)out[id]=Math.min(max,raw[id]);});
    return Object.keys(out).length?out:undefined;
  }
  /* Герой погиб deaths раз: износ надетого. Что сказать в итогах боя — строка игры («…теряют 10% прочности») и что сломалось сейчас; '' — износа нет. */
  function gearFall(hero,deaths){
    const worn=hero&&deaths>0?[...new Set(GEAR_SLOT_KEYS.map(key=>gearItemIn(hero,key)))].filter(i=>i&&B.durability.max(i)):[];if(!worn.length)return '';
    const whole=worn.filter(i=>!gearBroken(hero,i));if(!whole.length)return '';hero.wear=hero.wear||{};
    worn.forEach(i=>{hero.wear[i.id]=B.durability.fall(i,gearWear(hero,i),deaths);});
    const gone=whole.filter(i=>gearBroken(hero,i)).map(i=>i.name);
    return 'Надетые вещи потеряли '+Math.min(100,Math.round(B.durability.DEATH*100*deaths))+'% прочности.'+(gone.length?' Сломано и не действует, пока не починит торговец: '+gone.join(', ')+'.':'');
  }
  /* Что чинить: надетое, потом сумка; одинаковые надетые вещи — цена за каждую. */
  function repairList(hero){
    const ids=Object.keys(hero&&hero.wear||{}).map(Number),order=GEAR_SLOT_KEYS.map(key=>hero&&hero.gear&&hero.gear[key]);
    return [...new Set(order.concat(ids))].map(gearById).filter(i=>i&&inventoryCount(hero.items,i.id)&&gearWear(hero,i)).map(i=>({item:i,count:Math.max(1,gearWornKeys(hero,i).length)})).map(x=>({item:x.item,count:x.count,price:B.durability.price(x.item,gearWear(hero,x.item))*x.count}));
  }
  /* Починить эти вещи; не хватает денег на все — не чинится ничего. */
  function repairGear(hero,list){
    const cost=list.reduce((sum,x)=>sum+x.price,0);
    if(!hero||S.hero!==hero||!list.length||typeof vendorSavePending==='boolean'&&vendorSavePending||!Number.isSafeInteger(cost)||S.money<cost)return false;
    S.money-=cost;list.forEach(x=>{delete hero.wear[x.item.id];});return true;
  }
  /* Надетые вещи главного героя, которые действуют (целы, ячейка и класс подходят): [ячейка, вещь]. */
  function wornGear(){return GEAR_SLOT_KEYS.map(key=>[key,gearItemIn(S.hero,key)]).filter(([key,i])=>i&&!gearBroken(S.hero,i)&&gearKeyAllowed(S.hero,i,key)&&canEquipQuestGear(S.hero,i));}
  function equipmentStats(k){return k!=='me'||!S.hero?{}:B.itemBonuses.sum(wornGear().map(x=>x[1]));} /* src/core/item-bonuses.js */
  /* Тип надетого оружия главного героя (шаг: типы оружия, 2026-12-04); у спутников снаряжения нет — движок берёт тип стартового оружия класса. */
  function equippedWeapon(k){if(k!=='me'||!S.hero)return undefined;const i=gearById(S.hero.gear?.mainhand);return i&&i.slot==='mainhand'&&S.hero.items?.[i.id]&&!gearBroken(S.hero,i)&&canEquipQuestGear(S.hero,i)&&i.weaponType||null;}
  /* STAT-01 Э2а: числа надетого оружия главного героя (урон, скорость, тип) — движок считает удары Classic (classicWeapon, script-05/060).
     У спутников вещей нет; у вещи без чисел (стартовый комплект, оружие торговца) — null, движок бьёт без оружия, как в Classic. */
  function equippedWeapons(k){return k!=='me'||!S.hero?undefined:B.itemBonuses.weapons(Object.fromEntries(wornGear()));}
  /* Сила надетых вещей (уровень и цвет): так же одеты спутники (движок, gearLevel). */
  function equippedLevel(k){return k!=='me'||!S.hero?undefined:B.gearLevel(wornGear().map(x=>x[1]));}
  /* STAT-01 Э2а шаг 3: редкость спутника (таверна, 0 — обычный) — прибавка к вещам героя (companionOutfit); у главного героя — свои вещи. */
  function companionRarity(k){if(!S.hero||k==='me')return undefined;const g=tavRec(k);return g&&Number.isInteger(g.r)?g.r:0;}
  function hasMorbentsBane(){return !!S.hero&&[1,2].includes(qState('cl_sven15'));}
