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
    return !item.allowedClasses||item.allowedClasses.includes(hero?.cls);
  }
  function questGearOptions(hero,key) {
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
  function renderQuestGear(key) { if(S.hero?.qprog?.['az_test_paid:'+key]?.[0]===1)return;
    const hero=S.hero,options=questGearOptions(hero,key);
    if(!options.length||qState(key)===3)return;
    const section=document.createElement('section');section.className='box';section.setAttribute('aria-label','Предметная награда');
    const title=document.createElement('h4');title.textContent=options.length>1?'Выбери одну награду':'Предметная награда';section.append(title);
    const note=document.createElement('p');note.className='hint';note.textContent='Предмет попадёт в сумку, не надевается автоматически.';section.append(note);
    const current=resolveQuestGear(hero,key),turn=document.getElementById('q-turn');
    for(const item of options){
      const row=document.createElement('label');row.style.cssText='display:block;padding:10px;margin:6px 0;border:1px solid #b89a5a66;border-radius:6px';
      if(options.length>1){const radio=document.createElement('input');radio.type='radio';radio.name='elwynn-quest-gear';radio.checked=!!current&&current.id===item.id;radio.disabled=qState(key)!==2;radio.setAttribute('aria-label',item.name);radio.onchange=()=>{if(selectQuestGear(hero,key,item.id))renderJournal();};row.append(radio,' ');}
      const name=document.createElement('strong');name.textContent=item.name;name.style.color=item.color;row.append(name,document.createElement('br'));
      const worn=gearItems.find(other=>hero.gear?.[item.slot]===other.id&&inventoryCount(hero.items,other.id)>0);
      row.append(item.label+' · Надеть с '+(item.requiredLevel||1)+' ур.',document.createElement('br'));
      for(const [stat,label] of [['armorFlat','Броня'],['stamina','Выносливость'],['strength','Сила'],['agility','Ловкость'],['intellect','Интеллект']]){
        const value=item[stat]||0,delta=value-(worn?.[stat]||0);if(!value&&!delta)continue;
        const line=document.createElement('span');line.className=delta>0?'az573-up':delta<0?'az573-down':'';line.textContent=label+' '+value+' ('+(delta>0?'+':'')+delta+' к надетому)';row.append(line,document.createElement('br'));
      }
      section.append(row);
    }
    if(turn)turn.disabled=current===false;
    const rewards=$('jd').querySelector('.az-quest-rewards');
    if(rewards)rewards.append(section);else if(turn)turn.parentElement.before(section);else $('jd').append(section);
  }
  // AZ_ELWYNN_QUEST_GEAR_END
  gearItems.push(...dmCatalogue());
  function inventoryCount(items, id) {
    if (!items || typeof items !== 'object' || !Object.prototype.hasOwnProperty.call(items, id)) return 0;
    const raw = items[id], n = raw === true ? 1 : typeof raw === 'number' ? raw : typeof raw === 'string' && /^[0-9]+$/.test(raw) ? Number(raw) : 0;
    return Number.isSafeInteger(n) && n > 0 ? n : 0;
  }
  function worldQuestItems() {
    return [{id:'quest:ef_bundle:wood',name:'Связка древесины',questKey:'ef_bundle',questItem:true}];
  }
  function renderWorldQuestBag(root) {
    if (!S.hero) return;
    const bag=root.querySelector('.az573-bag'), count=root.querySelector('.az573-count'), detail=root.querySelector('.az573-inspect');
    if (!bag || !count || !detail) return;
    const rows=worldQuestItems().filter(item=>inventoryCount(S.hero.items,item.id)>0);
    if (!rows.length) return;
    for (const item of rows) {
      const n=inventoryCount(S.hero.items,item.id), cell=document.createElement('div');
      const button=gearButton('Древесина',function () { (root.querySelector('.az-gear-footer')||detail).textContent=item.name+' ×'+n+' · Предмет задания. Нельзя надеть или продать.'; });
      button.className='az573-cell';
      button.style.cssText='font-size:10px;overflow-wrap:anywhere';
      button.setAttribute('aria-label',item.name+', количество '+n+', предмет задания');
      const quantity=document.createElement('small'); quantity.textContent='×'+n;
      cell.append(button,quantity); bag.append(cell);
    }
    const gear=gearItems.filter(item=>bagItemCount(S.hero,item)>0);
    count.textContent=(gear.length+rows.length)+' типов · '+(gear.reduce((sum,item)=>sum+bagItemCount(S.hero,item),0)+rows.reduce((sum,item)=>sum+inventoryCount(S.hero.items,item.id),0))+' шт.';
  }
  function cleanInventory(items) {
    return Object.fromEntries(gearItems.concat(worldQuestItems()).map(function (item) { return [item.id, inventoryCount(items, item.id)]; }).filter(function (entry) { return entry[1] > 0; }));
  }
  function bagItemCount(hero, item) {
    return Math.max(0, inventoryCount(hero.items, item.id) - (hero.gear?.[item.slot] === item.id ? 1 : 0));
  }
  function addInventoryItem(hero, id, count) {
    if (!hero || !gearItems.some(function (item) { return item.id === id; }) || !Number.isSafeInteger(count) || count <= 0) return false;
    const total = inventoryCount(hero.items, id) + count;
    if (!Number.isSafeInteger(total)) return false;
    if (!hero.items || typeof hero.items !== 'object' || Array.isArray(hero.items)) hero.items = {};
    hero.items[id] = total; return true;
  }
  function sellInventoryItem(hero, id) {
    if (typeof vendorSavePending === 'boolean' && vendorSavePending) return false;
    const item = gearItems.find(function (entry) { return entry.id === id; });
    if (!hero || S.hero !== hero || !item || !Number.isSafeInteger(item.price) || item.price <= 0 || !bagItemCount(hero, item)) return false;
    const money = S.money + item.price;
    if (!Number.isSafeInteger(money)) return false;
    const left = inventoryCount(hero.items, id) - 1;
    if (left) hero.items[id] = left; else delete hero.items[id];
    S.money = money; return true;
  }
  function cleanGear(h){const items=cleanInventory(h.items);return Object.fromEntries(gearItems.filter(i=>items[i.id]&&h.gear?.[i.slot]===i.id&&canEquipQuestGear(h,i)).map(i=>[i.slot,i.id]));}
  function equipmentStats(k){const out={};if(k!=='me'||!S.hero)return out;for(const i of gearItems)if(S.hero.items?.[i.id]&&S.hero.gear?.[i.slot]===i.id&&canEquipQuestGear(S.hero,i))for(const key of ['armorFlat','stamina','strength','agility','intellect'])if(i[key])out[key]=(out[key]||0)+i[key];return out;}
  /* Тип надетого оружия главного героя (шаг: типы оружия, 2026-12-04); у спутников снаряжения нет — движок берёт тип стартового оружия класса. */
  function equippedWeapon(k){if(k!=='me'||!S.hero)return undefined;const i=gearItems.find(x=>x.slot==='mainhand'&&S.hero.gear?.mainhand===x.id&&S.hero.items?.[x.id]&&canEquipQuestGear(S.hero,x));return i&&i.weaponType||null;}
  function hasMorbentsBane(){return !!S.hero&&[1,2].includes(qState('cl_sven15'));}
