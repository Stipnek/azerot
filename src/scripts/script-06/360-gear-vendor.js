
  const NIGHT_WATCH_PANTS={id:2954,name:'Штаны Ночного Дозора',englishName:'Night Watch Pantaloons',slot:'legs',armor:39,stamina:9,intellect:8,source:'https://classicdb.ch/?item=2954'};
  function azGearSlotIcon(i){return i.iconPath||({feet:'M8 4h11v13l7 4v6H5v-8h3z',chest:'M9 4 4 8l3 8 4-2v13h10V14l4 2 3-8-5-4-4 4h-6z',legs:'M7 5h18v22h-7l-2-13-2 13H7z',head:'M5 18v-5a11 11 0 0 1 22 0v5l-5 3v7l-6-3-6 3v-7z'})[i.slot]||'M5 5h22v22H5z';}
  /* SLOT-01: снятие, если вещь надета и запасной копии нет; иначе — надевание в ячейку по умолчанию (свободную или первую). */
  function azGearRemoving(hero,item){return gearWornKeys(hero,item).length>0&&!bagItemCount(hero,item);}
  function azGearPreview(item,key){const before=kStats('me'),hero=S.hero,previous=hero.gear;try{hero.gear=Object.assign({},previous);const worn=gearWornKeys(hero,item);if(azGearRemoving(hero,item))delete hero.gear[worn[worn.length-1]];else equipGear(hero,item,key||gearDefaultKey(hero,item));return {before,after:kStats('me')};}finally{hero.gear=previous;}}
  /* SLOT-01, D4: короткая строка характеристик под названием вещи в кукле. */
  function azGearShortStats(i){return [['armorFlat','брон.'],['stamina','вын.'],['strength','сил.'],['agility','лов.'],['intellect','инт.']].filter(([k])=>i[k]).map(([k,l])=>(k==='armorFlat'?'':'+')+i[k]+' '+l).join(' · ');}
  /* SLOT-01 (владелец 2026-12-11: «должно быть как в WoW… цвета и всё остальное», как окно торговца): окно персонажа — CharacterFrame 1.12
     (PaperDollFrame.xml: рамка 384×512 из UI-Character-CharacterTab-*, ячейки 37×37 слева x 21 и справа x 305 с шагом 41 от y 74, оружие x 122/164/206,
     y 385; пустая ячейка — UI-PaperDoll-Slot-*). Вместо 3D-модели в центре — названия цветом качества и характеристики (D4, владелец 2026-11-29).
     Рубашки и накидки в игре нет (D16): владелец 2026-12-11 — их ячейки убраны из рамки, запястья поднимаются на шестое место левой колонки. Сумка — ContainerFrame 1.12 (UI-Bag-Components, 4 колонки,
     ряд 41 px, сколько угодно рядов, D15). Касание вещи — подсказка как в WoW с кнопками; вещь из сумки подсвечивает подходящие ячейки,
     касание подсвеченной ячейки надевает вещь туда (как перетаскивание в WoW). */
  var azGearViews;
  const CF_SLOTS=(function(){
    const out=[];
    [['head','Голова','Head'],['neck','Шея','Neck'],['shoulder','Плечи','Shoulder'],['back','Спина','Chest'],['chest','Грудь','Chest'],['wrist','Запястья','Wrists']]
      .forEach((s,i)=>out.push({key:s[0],label:s[1],tex:s[2],x:21,y:74+41*i,side:'l'}));
    [['hands','Кисти рук','Hands'],['waist','Пояс','Waist'],['legs','Ноги','Legs'],['feet','Ступни','Feet'],['finger1','Палец','Finger'],['finger2','Палец','RFinger'],['trinket1','Аксессуар','Trinket'],['trinket2','Аксессуар','Trinket']]
      .forEach((s,i)=>out.push({key:s[0],label:s[1],tex:s[2],x:305,y:74+41*i,side:'r'}));
    [['mainhand','Правая рука','MainHand'],['offhand','Левая рука','SecondaryHand'],['ranged','Дальний бой','Ranged']].forEach((s,i)=>out.push({key:s[0],label:s[1],tex:s[2],x:122+42*i,y:385,side:'w'}));
    return out;
  })();
  function azGearCss(){
    if(document.getElementById('az-cf-css'))return;const css=document.createElement('style');css.id='az-cf-css';css.textContent=
      '.az-gv{--cf:1;display:flex;flex-wrap:wrap;justify-content:center;align-items:flex-start;gap:8px;font:12px/1.15 "PT Sans",Arial,sans-serif;color:#fff}'+
      '.az-cf-wrap{width:calc(352px*var(--cf));height:calc(440px*var(--cf));overflow:hidden;flex:none}.az-cf{position:relative;width:384px;height:512px;transform:scale(var(--cf));transform-origin:0 0;background-repeat:no-repeat;background-position:0 0,256px 0,0 256px,256px 256px}'+
      '.az-cf-portrait{position:absolute;left:9px;top:7px;width:58px;height:58px;border-radius:50%;overflow:hidden;background:#000}.az-cf-portrait img{width:100%;height:100%;object-fit:cover;display:block}'+
      '.az-cf-title{position:absolute;left:74px;right:62px;top:13px;height:16px;text-align:center;color:#ffd100;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'+
      '.az-cf-level{position:absolute;left:74px;right:62px;top:42px;height:22px;margin:0;display:flex;align-items:center;justify-content:center;text-align:center;color:#ffd100;font-size:11px}.az-cf-level.err{color:#ff2020}'+
      '.az-cf-close{position:absolute;left:324px;top:8px;width:32px;height:32px;padding:0;border:0;background:transparent center/contain no-repeat;cursor:pointer}'+
      '.az-cf-slot,.az-cb-slot{position:absolute;width:37px;height:37px;padding:0;border:0;border-radius:0;background:#000 center/37px 37px no-repeat;cursor:pointer;color:#fff}.az-cf-slot::after,.az-cb-slot::after{content:"";position:absolute;left:-14px;top:-14px;width:64px;height:64px;background:var(--cf-border) 0 0/64px 64px no-repeat;pointer-events:none}'+
      '.az-cf-slot img,.az-cb-slot img{display:block;width:37px;height:37px}.az-cf-slot.off{cursor:default;opacity:.45}.az-cf-slot[aria-pressed=true],.az-cb-slot[aria-pressed=true]{box-shadow:0 0 0 2px #ffd100,0 0 8px #ffd100}.az-cf-slot.fit{box-shadow:0 0 0 2px #ffd100,0 0 10px 2px #ffd100;animation:az-cf-fit 1s ease-in-out infinite alternate}@keyframes az-cf-fit{to{box-shadow:0 0 0 1px #ffd10080,0 0 4px #ffd10080}}@media(prefers-reduced-motion:reduce){.az-cf-slot.fit{animation:none}}'+
      '.az-cb-slot.red img{filter:sepia(1) saturate(4) hue-rotate(-50deg) brightness(.75)}.az-cb-cnt{position:absolute;right:2px;bottom:1px;font:700 12px Arial;color:#fff;text-shadow:1px 1px 0 #000,-1px -1px 0 #000;z-index:1;pointer-events:none}'+
      '.az-cf-name{position:absolute;width:118px;height:37px;display:flex;flex-direction:column;justify-content:center;gap:1px;overflow:hidden;pointer-events:none}.az-cf-name.l{left:62px}.az-cf-name.r{left:182px;text-align:right}'+
      '.az-cf-name b{font-size:11px;line-height:1.1;font-weight:400;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow-wrap:anywhere}.az-cf-name small{font-size:9.5px;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'+
      '.az-cb-wrap{flex:none;overflow:hidden}.az-cb{position:relative;width:192px;transform:scale(var(--cf));transform-origin:0 0}.az-cb-bg{position:absolute;left:0;width:192px;background-repeat:no-repeat}'+
      '.az-cb-portrait{position:absolute;left:7px;top:5px;width:40px;height:40px;border-radius:50%;background:center/40px no-repeat}.az-cb-name{position:absolute;left:47px;top:10px;width:112px;height:12px;line-height:12px;color:#fff;font-size:12px;white-space:nowrap;overflow:hidden}'+
      '.az-cf-tip{position:fixed;z-index:20;left:50%;bottom:calc(8px + env(safe-area-inset-bottom));transform:translateX(-50%);width:min(300px,calc(100vw - 16px));max-height:60dvh;overflow:auto;box-sizing:border-box;padding:8px 10px;display:flex;flex-direction:column;gap:2px;background:rgba(9,9,20,.94);border:1px solid #b8b8b8;border-radius:5px;box-shadow:0 0 0 1px #000,0 6px 14px #000c;font:12px/1.25 "PT Sans",Arial,sans-serif;color:#fff;text-align:left}'+
      '.az-cf-tip b{font-size:13px;font-weight:400}.az-cf-tip .row{display:flex;justify-content:space-between;gap:8px}.az-cf-tip .g{color:#1eff00}.az-cf-tip .r{color:#ff2020}.az-cf-tip .y,.az-cf-tip .cmp{color:#ffd100}.az-cf-tip .cmp{margin-top:4px}.az-cf-tip .n{color:#9d9d9d}'+
      '.az-cf-tip .az-cf-acts{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}.az-cf-tip .az-equip-action{flex:1 1 120px;min-height:44px;padding:4px 8px;border:1px solid #d8b55a;border-radius:4px;background:linear-gradient(#8e1a12,#4a0905);color:#ffd100;font-size:12px;cursor:pointer}.az-cf-tip .az-equip-action:disabled{filter:grayscale(1);opacity:.6;cursor:default}';
    document.head.append(css);
  }
  function azGearFit(root){
    const gv=root.querySelector('.az-gv');if(!gv)return;
    /* по ширине экрана (окно прокручивается); рамка и сумка рядом, если помещаются */
    const W=Math.max(200,(root.clientWidth||window.innerWidth)-2);
    if(gv.dataset.only==='bag'){gv.style.setProperty('--cf',String(Math.floor(Math.min(1.75,W/192)*100)/100));return;} /* одна сумка (184) */
    const side=W>=560,s=side?Math.min(1.5,(W-8)/(352+192)):Math.min(1.5,W/352);
    gv.style.setProperty('--cf',String(Math.max(0.5,Math.floor(s*100)/100)));
  }
  if(typeof window!=='undefined')window.addEventListener('resize',()=>document.querySelectorAll('.az-gv').forEach(gv=>azGearFit(gv.parentElement)));
  /* Строки подсказки вещи (как GameTooltip WoW): [текст, класс]. Для вещей Classic — questLootLines (LOOT-01). */
  function azGearTipLines(h,item){
    if(item.classic)return questLootLines(h,item);
    const out=[],material={cloth:'Ткань',leather:'Кожа',mail:'Кольчуга',plate:'Латы'}[item.armorType];
    const weapon=item.weaponType&&B.WEAPON_TYPES?B.WEAPON_TYPES[item.weaponType]:'';
    out.push([item.label+'\t'+(material||weapon||''),canEquipQuestGear(h,item)?'':'r']);
    if(item.armorFlat)out.push(['Броня: '+item.armorFlat,'']);
    for(const [stat,label] of [['stamina','к выносливости'],['strength','к силе'],['agility','к ловкости'],['intellect','к интеллекту']])if(item[stat])out.push(['+'+item[stat]+' '+label,'']);
    if(item.requiredLevel)out.push(['Требуется уровень '+item.requiredLevel,item.requiredLevel>classicHeroLevel(h)?'r':'']);
    if(!canEquipQuestGear(h,item))out.push(['Не подходит вашему классу.','r']);
    return out;
  }
  /* Сумка ContainerFrame 1.12 — одна на экипировку и ячейки расходников (184): cells — [{ item, count }], не меньше BAG_CELLS
     ячеек (владелец 2026-12-24: «под 80», «всё должно быть консистентно»); each(кнопка, ячейка) — что окну нужно от ячейки: красная, нажата, действие. */
  const BAG_CELLS=80;
  function bagFrame(cells,each){
    const F=ELITE_FRAME;
    const rows=Math.max(BAG_CELLS/4,Math.ceil(cells.length/4)),bagH=94+((rows-1)*41-9)+10;
    const bw=document.createElement('div');bw.className='az-cb-wrap';bw.style.width='calc(192px*var(--cf))';bw.style.height='calc('+bagH+'px*var(--cf))';
    const cb=document.createElement('div');cb.className='az-cb';cb.style.height=bagH+'px';cb.setAttribute('role','group');cb.setAttribute('aria-label','Сумка: '+cells.length+' '+(cells.length%10===1&&cells.length%100!==11?'вещь':[2,3,4].includes(cells.length%10)&&![12,13,14].includes(cells.length%100)?'вещи':'вещей'));bw.append(cb);
    const bg=(top,height,srcY)=>{const d=document.createElement('span');d.className='az-cb-bg';d.style.top=top+'px';d.style.height=height+'px';d.style.backgroundImage='url('+F.bag+')';d.style.backgroundPosition='-64px '+(-srcY)+'px';cb.append(d);};
    /* ContainerFrame_GenerateFrame 1.12: верх (1 ряд, 94 px), средние ряды кусками до 6 рядов (с y 181 текстуры), низ 10 px (y 169) */
    bg(0,94,2);let y=94,left=rows-1;while(left>0){const r=Math.min(6,left),hgt=r===left?r*41-9:r*41;bg(y,hgt,181);y+=hgt;left-=r;}bg(y,10,169);
    const bp=document.createElement('span');bp.className='az-cb-portrait';bp.style.backgroundImage='url('+F.bagIcon+')';bp.setAttribute('aria-hidden','true');cb.append(bp);
    const bn=document.createElement('span');bn.className='az-cb-name';bn.textContent='Сумка';bn.setAttribute('aria-hidden','true');cb.append(bn);
    cells.forEach((c,k)=>{
      const row=Math.floor(k/4),col=k%4,i=c.item,b=document.createElement('button');b.type='button';b.className='az-cb-slot';
      b.style.left=(17+42*col)+'px';b.style.top=(bagH-9-37-41*(rows-1-row))+'px';b.dataset.itemId=String(i.id);
      b.innerHTML=i.questItem?'<span style="display:grid;place-items:center;width:37px;height:37px;font-size:9px;line-height:1;text-align:center;color:#ffd100">'+esc(i.short||'')+'</span>':azItemIconHtml(i);
      if(c.count>1)b.insertAdjacentHTML('beforeend','<i class="az-cb-cnt">'+c.count+'</i>');
      b.setAttribute('aria-label',i.name+(c.count>1?', количество '+c.count:'')+(i.questItem?', предмет задания':''));
      each(b,c);cb.append(b);
    });
    cb.style.setProperty('--cf-border','url('+F.itemBorder+')');
    return bw;
  }
  function renderGearPanel(root,selected=null,onChange=null){
    if(!S.hero)return;const h=S.hero,F=ELITE_FRAME;azGearCss();
    azGearViews=azGearViews||new WeakMap();let views=azGearViews.get(h);if(!views){views={};azGearViews.set(h,views);}
    const view=root.dataset.gearView||'hero',state=views[view]||(views[view]={sel:null});
    if(selected)state.sel={id:selected.id};
    const rerender=()=>renderGearPanel(root,null,onChange);
    const commit=(fn,after)=>()=>{if(S.hero!==h)return;if(!fn())return;state.sel=after||null;const saved=save()===true;if(onChange)onChange(saved);else{renderHero();rerender();}};
    const quest=worldQuestItems().filter(i=>inventoryCount(h.items,i.id)>0),bagGear=gearItems.filter(i=>bagItemCount(h,i)>0);
    let sel=state.sel,item=null;
    if(sel&&sel.id!=null){item=gearItems.find(i=>i.id===sel.id)||quest.find(i=>i.id===sel.id)||null;if(!item||!inventoryCount(h.items,item.id)||(sel.key&&h.gear?.[sel.key]!==item.id)||(!sel.key&&!item.questItem&&!bagItemCount(h,item)))sel=state.sel=null,item=null;}
    const fromBag=!!item&&!sel.key&&!item.questItem;
    const fitKeys=fromBag&&canEquipQuestGear(h,item)&&(item.requiredLevel||0)<=classicHeroLevel(h)?gearEquipKeys(h,item):[];
    root.innerHTML='';const gv=document.createElement('div');gv.className='az-gv';root.append(gv);
    root.onclick=ev=>{if(state.sel&&!(ev.target.closest&&ev.target.closest('.az-cf-tip,.az-cf-slot,.az-cb-slot'))){state.sel=null;rerender();}};
    /* рамка персонажа */
    const wrap=document.createElement('div');wrap.className='az-cf-wrap';const cf=document.createElement('div');cf.className='az-cf';cf.setAttribute('role','group');cf.setAttribute('aria-label','Экипировка');
    cf.style.backgroundImage='url('+F.cfTL+'),url('+F.cfTR+'),url('+F.cfBL+'),url('+F.cfBR+')';cf.style.setProperty('--cf-border','url('+F.itemBorder+')');wrap.append(cf);gv.append(wrap);
    const portrait=document.createElement('span');portrait.className='az-cf-portrait';portrait.setAttribute('aria-hidden','true');if(typeof azItemIconSrc==='function')portrait.innerHTML='<img alt="" src="'+esc(azItemIconSrc('classicon_'+h.cls))+'">';cf.append(portrait);
    const title=document.createElement('strong');title.className='az-cf-title';title.textContent=h.name||'';cf.append(title);
    const level=document.createElement('p');level.className='az-cf-level'+(root.dataset.status?' err':'');level.setAttribute('role','status');
    level.textContent=root.dataset.status||('Уровень '+hLevel('me')+' '+(RACES[h.race]?.name||'')+' '+(B.CLASSES[h.cls]?.name||'')).trim();cf.append(level);
    if(root.dataset.closeLabel){const x=gearButton('',()=>root.closest('dialog')?.close());x.className='az-cf-close';x.setAttribute('aria-label',root.dataset.closeLabel);x.title=root.dataset.closeLabel;x.style.backgroundImage='url('+F.close+')';cf.append(x);}
    for(const s of CF_SLOTS){
      const ready=GEAR_SLOT_KEYS.includes(s.key),worn=ready?gearItemIn(h,s.key):null,n=/[12]$/.test(s.key)?' '+s.key.slice(-1):'';
      const b=document.createElement('button');b.type='button';b.className='az-cf-slot'+(ready?'':' off')+(fitKeys.includes(s.key)?' fit':'');b.dataset.slot=s.key;b.style.left=s.x+'px';b.style.top=s.y+'px';
      b.style.backgroundImage='url('+F['ps'+s.tex]+')';
      if(!ready){b.disabled=true;b.setAttribute('aria-hidden','true');b.tabIndex=-1;cf.append(b);continue;}
      b.setAttribute('aria-label',worn?s.label+n+': '+worn.name:s.label+n+' — пусто');b.setAttribute('aria-pressed',String(!!sel&&sel.key===s.key&&!!worn||!!sel&&sel.slot===s.key));
      if(worn){b.innerHTML=azItemIconHtml(worn);b.dataset.itemId=String(worn.id);}
      b.onclick=fitKeys.includes(s.key)?commit(()=>equipGear(h,item,s.key),{id:item.id,key:s.key}):()=>{state.sel=worn?{id:worn.id,key:s.key}:{slot:s.key};rerender();};
      if(fitKeys.includes(s.key))b.setAttribute('aria-label',(worn?'Надеть вместо «'+worn.name+'»: ':'Надеть сюда: ')+s.label+n);
      cf.append(b);
      if(worn&&s.side!=='w'){const t=document.createElement('span');t.className='az-cf-name '+s.side;t.style.top=s.y+'px';t.setAttribute('aria-hidden','true');
        const nm=document.createElement('b');nm.textContent=worn.name;nm.style.color=worn.color||'#fff';const st=document.createElement('small');st.textContent=azGearShortStats(worn);t.append(nm,st);cf.append(t);}
    }
    /* сумка */
    const cells=bagGear.map(i=>({item:i,count:bagItemCount(h,i)})).concat(quest.map(i=>({item:i,count:inventoryCount(h.items,i.id)})));
    gv.append(bagFrame(cells,(b,c)=>{
      const i=c.item;b.dataset.gearSlot=i.questItem?'':gearSlotKeysFor(i).join(' ');
      if(!i.questItem&&(!canEquipQuestGear(h,i)||(i.requiredLevel||0)>classicHeroLevel(h)))b.classList.add('red');
      b.setAttribute('aria-pressed',String(!!item&&!sel.key&&item.id===i.id));
      b.onclick=()=>{state.sel=state.sel&&state.sel.id===i.id&&!state.sel.key?null:{id:i.id};rerender();};
    }));
    /* подсказка */
    if(sel&&(item||sel.slot)){
      const tip=document.createElement('div');tip.className='az-cf-tip';tip.setAttribute('role','dialog');
      const line=(text,cls)=>{const p=document.createElement('span');if(cls)p.className=cls;if(String(text).includes('\t')){p.classList.add('row');const [a,b2]=String(text).split('\t');const x1=document.createElement('span'),x2=document.createElement('span');x1.textContent=a;x2.textContent=b2;p.append(x1,x2);}else p.textContent=text;tip.append(p);return p;};
      if(!item){const s=CF_SLOTS.find(x=>x.key===sel.slot);tip.setAttribute('aria-label',s.label);line(s.label,'').style.fontSize='13px';const fits=bagGear.filter(i=>gearEquipKeys(h,i).includes(sel.slot)&&canEquipQuestGear(h,i));line(fits.length?'Подходит из сумки: '+fits.map(i=>i.name).join(', '):'В сумке нет подходящих вещей.','n');gv.append(tip);}
      else{
        tip.setAttribute('aria-label',item.name);const nm=document.createElement('b');nm.textContent=item.name;nm.style.color=item.color||'#fff';tip.append(nm);
        if(item.questItem){line('Предмет задания','');line('Нельзя надеть или продать.','n');}
        else{
          for(const [text,cls] of azGearTipLines(h,item))line(text,cls==='r'?'r':cls==='g'?'g':cls==='n'?'n':'');
          const wornKeys=gearWornKeys(h,item),buttons=[],acts=document.createElement('div');acts.className='az-cf-acts';
          const make=(text,fn,after)=>{const b=gearButton(text,commit(fn,after));b.className='az-equip-action';return b;};
          let target=null;
          if(sel.key)buttons.push(make('Снять',()=>unequipGear(h,sel.key),{id:item.id}));
          else{
            const keys=gearEquipKeys(h,item).filter(k=>!wornKeys.includes(k)),free=keys.find(k=>gearKeyFree(h,k)),hand={mainhand:'В правую руку',offhand:'В левую руку'};
            if(free||keys.length<2){target=free||keys[0]||null;buttons.push(make('Надеть',()=>!!target&&equipGear(h,item,target),{id:item.id,key:target}));}
            else for(const k of keys){const old=gearItemIn(h,k),b=make((hand[k]||'Вместо')+(old?(hand[k]?' (вместо ':' «')+old.name+(hand[k]?')':'»'):''),()=>equipGear(h,item,k),{id:item.id,key:k});b.dataset.gearKey=k;buttons.push(b);}
            const reasons=[];
            if(hLevel('me')<(item.requiredLevel||0))reasons.push('Требуется уровень '+item.requiredLevel+'. Ваш уровень: '+hLevel('me')+'.');
            if(item.kind&&item.kind!=='gear')reasons.push('Это не снаряжение: предмет лежит в сумке, его можно продать торговцу.');
            else if(!canEquipQuestGear(h,item))reasons.push('Ваш класс не может носить этот предмет.');
            else if(!gearSlotReady(item))reasons.push('Эту вещь нельзя надеть.');
            else if(!keys.length&&item.slot==='offhand'&&item.weaponType)reasons.push('Оружие в левой руке — после навыка «Бой двумя оружиями».');
            if(reasons.length){for(const b of buttons)b.disabled=true;const r=line(reasons.join(' '),'r');r.classList.add('az-equip-reason');}
            else if(keys.length>1&&!free)line('Или коснись подсвеченной ячейки.','n');
            const old=target?gearItemIn(h,target):null;
            if(old&&old.id!==item.id&&!reasons.length){line('По сравнению с надетым «'+old.name+'»:','cmp');let any=false;
              for(const [k,label] of [['armorFlat','Броня'],['stamina','Выносливость'],['strength','Сила'],['agility','Ловкость'],['intellect','Интеллект']]){const d=(item[k]||0)-(old[k]||0);if(d){any=true;line((d>0?'+':'')+d+' '+label,d>0?'g':'r');}}
              if(!any)line('без разницы','');}
          }
          /* прогноз на начало боя (сектор 8: только то, что работает в бою) */
          if(sel.key||(target&&!buttons.every(b=>b.disabled))){
            const p=sel.key?(()=>{const prev=h.gear,before=kStats('me');try{h.gear=Object.assign({},prev);delete h.gear[sel.key];return {before,after:kStats('me')};}finally{h.gear=prev;}})():azGearPreview(item,target),rowsOut=[];
            for(const [k,label] of [['hp','ХП'],['atk','Атака'],['heal','Лечение'],['mana','Мана'],['armor','Броня, %']]){if(k==='heal'&&p.before.role!=='heal')continue;const v=x=>k==='armor'?Math.round(x.unit.armor*1000)/10:Math.round(x[k]||0),a=v(p.before),b=v(p.after),d=Math.round((b-a)*10)/10;if(d)rowsOut.push([label+': '+a+' → '+b+' ('+(d>0?'+':'')+d+')',d>0?'g':'r']);}
            if(rowsOut.length){line(sel.key?'Если снять (на начало боя):':'Если надеть (на начало боя):','cmp');for(const [t,c] of rowsOut)line(t,c);}
          }
          if(buttons.length){acts.append(...buttons);tip.append(acts);}
        }
        gv.append(tip);
      }
    }
    azGearFit(root);
  }
  function gearButton(text,fn){const b=document.createElement('button');b.type='button';b.className='btn';b.textContent=text;b.onclick=fn;return b;}
  let vendorDialog;
  function vendorOpen(){
    if(!S.hero)return;
    if(!vendorDialog){vendorDialog=document.createElement('dialog');vendorDialog.className='az-mf-dialog';vendorDialog.setAttribute('aria-label','Торговец Златоземья');document.body.append(vendorDialog);
      /* Владелец 2026-12-09: тап вне окошка товара (и вне ячейки товара) закрывает окошко. */
      vendorDialog.addEventListener('click',function(ev){if(vendorTip!==null&&!(ev.target.closest&&ev.target.closest('.az-mf-tip,.az-mf-slot'))){vendorTip=null;vendorRender(vendorDialog.querySelector('.az-mf-status')?.textContent||'');}});
      window.addEventListener('resize',function(){if(vendorDialog.open)vendorFit();});}
    if(!vendorDialog.open)vendorDialog.showModal();vendorRender('');
  }
  var vendorSavePending = false;
  let vendorTab = 'equipment', vendorPick = null;
  /* LOOT-04 (владелец 2026-12-23): белое оружие и броня торговцев Classic из наших зон, цена 1.12 — scripts/build_vendor_goods.py. */
  const VENDOR_PRICES = { stone: 100, items: __AZEROT_DATA_VENDOR_GOODS__ };
  const VENDOR_SLOTS = ['mainhand','offhand','ranged','head','neck','shoulder','back','chest','wrist','hands','waist','legs','feet','finger','trinket'];
  function vendorItemPrice(id) { if (Object.prototype.hasOwnProperty.call(VENDOR_PRICES.items, id)) return VENDOR_PRICES.items[id]; const food = vendorFood(id); return food ? food.buy[1] : 0; }
  /* Еда и вода (владелец 2026-12-23): пачка и цена Classic (src/quests/vendor-food.json), как в Classic — по пять штук. */
  function vendorFood(id) { return gearItems.find(function (i) { return i.id === id && Array.isArray(i.buy); }) || null; }
  function vendorUsable(hero, item) { return item.kind === 'food' ? (item.requiredLevel || 1) <= hLevel('me') : canEquipQuestGear(hero, item); }
  function vendorFailure(message) { return { ok: false, message: message }; }
  function finishVendorPurchase() {
    let persisted = false;
    try { persisted = save() === true; } catch (_) {}
    vendorSavePending = !persisted;
    return { ok: true, saved: persisted, message: persisted ? 'Покупка сохранена.' : 'Покупка выполнена, но не сохранена. Повторите сохранение, не закрывая вкладку.' };
  }
  function buyVendorItem(hero, id) {
    if (!hero || S.hero !== hero) return vendorFailure('Активный персонаж изменился.');
    if (vendorSavePending) return vendorFailure('Сначала сохраните предыдущую операцию.');
    const item = gearItems.find(function (entry) { return entry.id === id; }), price = vendorItemPrice(id);
    if (!item || !Number.isSafeInteger(price) || price <= 0) return vendorFailure('Этот предмет не продаётся.');
    if (!vendorUsable(hero, item)) return vendorFailure(item.kind === 'food' ? 'Нужен уровень ' + item.requiredLevel + '.' : 'Этот предмет не подходит вашему классу.');
    if (!Number.isSafeInteger(S.money) || S.money < price) return vendorFailure('Недостаточно денег.');
    if (!addInventoryItem(hero, id, item.buy ? item.buy[0] : 1)) return vendorFailure('Не удалось добавить предмет в сумку.');
    S.money -= price;
    return finishVendorPurchase();
  }
  function buyVendorStones(hero, quantity) {
    if (!hero || S.hero !== hero) return vendorFailure('Активный персонаж изменился.');
    if (vendorSavePending) return vendorFailure('Сначала сохраните предыдущую операцию.');
    if (![1, 10, 50].includes(quantity)) return vendorFailure('Недопустимое количество камней.');
    const price = VENDOR_PRICES.stone * quantity, wallet = tavOf();
    if (!wallet || !Number.isSafeInteger(wallet.st) || wallet.st < 0 || !Number.isSafeInteger(wallet.st + quantity)) return vendorFailure('Не удалось зачислить камни.');
    if (!Number.isSafeInteger(price) || !Number.isSafeInteger(S.money) || S.money < price) return vendorFailure('Недостаточно денег.');
    S.money -= price; wallet.st += quantity;
    return finishVendorPurchase();
  }
  function retryVendorSave() {
    if (!vendorSavePending) return true;
    let persisted = false;
    try { persisted = save() === true; } catch (_) {}
    vendorSavePending = !persisted; return persisted;
  }
  /* Владелец 2026-12-06: «у нас же есть в UI-репозитории, как окно вендора выглядит». Окно — MerchantFrame WoW 1.12: рамка 384×512 из текстур
     Gethe/wow-ui-textures (ELITE_FRAME.mf*), 10 предметов на страницу в 2 колонки (MerchantItemTemplate 153×44: ячейка UI-EmptySlot, плашка
     UI-Merchant-LabelSlots, название, цена), листание страниц, деньги внизу справа, вкладки под рамкой. Касание предмета — подсказка как в WoW с кнопкой. */
  let vendorPage = {}, vendorTip = null, vendorQty = 0; /* vendorQty: сколько штук открытого стака продать; 0 — весь стак */
  const MF_PER_PAGE = 10;
  function vendorFit() {
    const f = vendorDialog && vendorDialog.querySelector('.az-mf-wrap'); if (!f) return;
    const sc = Math.max(0.6, Math.min(1.5, (window.innerWidth - 8) / 352, (window.innerHeight - 24) / 488));
    f.style.setProperty('--mf', sc);
  }
  /* Витрина под героя: на каждый вид брони и оружия две лучшие вещи по уровню и следующая, до которой он ещё не дорос. */
  function vendorGoods(hero) {
    const level = hLevel('me'), kinds = {}, power = function (i) { return itemDps(i) || i.armorFlat || 0; };
    gearItems.forEach(function (i) {
      if (i.buy || !(vendorItemPrice(i.id) > 0) || !canEquipQuestGear(hero, i)) return;
      const kind = i.slot + (i.shield ? '/shield' : i.weaponType ? '/' + i.weaponType + (i.twoHand ? '/2' : '') : '');
      (kinds[kind] = kinds[kind] || []).push(i);
    });
    const now = [], later = [];
    Object.keys(kinds).forEach(function (kind) {
      const all = kinds[kind].sort(function (x, y) { return power(y) - power(x) || vendorItemPrice(x.id) - vendorItemPrice(y.id) || x.id - y.id; })
        .filter(function (i, n, list) { return !n || power(i) !== power(list[n - 1]); }), can = all.filter(function (i) { return (i.requiredLevel || 1) <= level; });
      now.push.apply(now, can.slice(0, 2));
      const next = all.filter(function (i) { return (i.requiredLevel || 1) > level && (!can.length || power(i) > power(can[0])); }).pop();
      if (next) later.push(next);
    });
    const order = function (x, y) { return VENDOR_SLOTS.indexOf(x.slot) - VENDOR_SLOTS.indexOf(y.slot) || power(y) - power(x) || x.id - y.id; };
    return now.sort(order).concat(later.sort(function (x, y) { return x.requiredLevel - y.requiredLevel || order(x, y); }));
  }
  function vendorStock(hero) {
    if (vendorTab === 'equipment') {
      /* еда и вода первыми: их берут чаще всего, а вещей — несколько страниц */
      return ['health', 'mana'].map(mealBest).filter(Boolean).map(function (item) { return { key: 'i' + item.id, item: item, name: item.name, color: item.color, price: item.buy[1], count: item.buy[0], act: 'buy' }; })
        .concat(vendorGoods(hero).map(function (item) { return { key: 'i' + item.id, item: item, name: item.name, color: item.color, price: vendorItemPrice(item.id), icon: azGearSlotIcon(item), act: 'buy' }; }));
    }
    if (vendorTab === 'stones') return [1, 10, 50].map(function (q) { return { key: 's' + q, stones: q, name: (q === 1 ? 'Камень призыва' : 'Камни призыва ×' + q), color: '#1eff00', price: VENDOR_PRICES.stone * q, count: q, act: 'stones' }; });
    return gearItems.filter(function (i) { return i.price > 0 && bagItemCount(hero, i) > 0; })
      .map(function (item) { return { key: 'b' + item.id, item: item, name: item.name, color: item.color, price: item.price, icon: azGearSlotIcon(item), count: bagItemCount(hero, item), act: 'sell' }; });
  }
  function vendorTipHtml(hero, row) {
    const item = row.item, lv = hLevel('me'), out = ['<b style="color:' + esc(row.color) + '">' + esc(row.name) + '</b>'];
    if (!item) { out.push('<span>Призыв героя в таверне.</span>', '<span class="g">Количество: ' + row.stones + '</span>'); return out.join(''); }
    const material = { cloth: 'Ткань', leather: 'Кожа', mail: 'Кольчуга', plate: 'Латы' }[item.armorType], weapon = item.weaponType && B.WEAPON_TYPES ? B.WEAPON_TYPES[item.weaponType] : '';
    const worn = gearItemIn(hero, gearDefaultKey(hero, item)); /* SLOT-01: вещь в ячейке, куда ляжет покупка */
    if (item.classic) for (const pair of questLootLines(hero, item)) out.push('<span' + (pair[1] === 'r' ? ' class="r"' : pair[1] === 'g' ? ' class="g"' : '') + '>' + esc(pair[0]) + '</span>'); /* LOOT-01 */
    else {
    out.push('<span class="row"><span>' + esc(item.label) + '</span><span>' + esc(material || weapon || '') + '</span></span>');
    if (item.armorFlat) out.push('<span>Броня: ' + item.armorFlat + '</span>');
    for (const pair of [['stamina','Выносливость'],['strength','Сила'],['agility','Ловкость'],['intellect','Интеллект']]) if (item[pair[0]]) out.push('<span>+' + item[pair[0]] + ' ' + pair[1] + '</span>');
    if (item.requiredLevel) out.push('<span' + (item.requiredLevel > lv ? ' class="r"' : '') + '>Требуется уровень ' + item.requiredLevel + '</span>');
    if (!canEquipQuestGear(hero, item)) out.push('<span class="r">Не подходит вашему классу</span>');
    }
    if (row.act === 'buy' && worn && worn.id !== item.id) {
      const gain = Math.round((itemDps(item) - itemDps(worn)) * 10) / 10;
      const diff = [['armorFlat','Броня'],['stamina','Выносливость'],['strength','Сила'],['agility','Ловкость'],['intellect','Интеллект']].map(function (pair) { const d = (item[pair[0]] || 0) - (worn[pair[0]] || 0); return d ? '<span class="' + (d > 0 ? 'g' : 'r') + '">' + (d > 0 ? '+' : '') + d + ' ' + pair[1] + '</span>' : ''; }).join('') + (itemDps(item) && itemDps(worn) && gain ? '<span class="' + (gain > 0 ? 'g' : 'r') + '">' + (gain > 0 ? '+' : '') + String(gain).replace('.', ',') + ' урона в секунду</span>' : '');
      out.push('<span class="cmp">По сравнению с надетым «' + esc(worn.name) + '»:</span>' + (diff || '<span>без разницы</span>'));
    }
    if (row.act === 'sell') out.push('<span class="g">В сумке: ' + row.count + '</span>');
    return out.join('');
  }
  function sellQty(row) { return vendorQty >= 1 && vendorQty <= row.count ? vendorQty : row.count; }
  function vendorAct(hero, row) {
    let result, done;
    if (row.act === 'buy') { result = buyVendorItem(hero, row.item.id); done = 'Куплено: ' + row.name + '. '; }
    else if (row.act === 'stones') { result = buyVendorStones(hero, row.stones); done = 'Куплено камней: ' + row.stones + '. '; }
    else { const n = sellQty(row); if (!sellInventoryItem(hero, row.item.id, n)) return; const saved = save() === true; vendorSavePending = !saved; renderHead(); vendorTip = null; vendorRender('Продано: ' + row.name + (saved ? '' : ' · Не удалось сохранить. Не закрывайте вкладку.')); return; }
    /* Владелец 2026-12-09: после покупки окошко товара закрывается, как после продажи. */
    if (result.ok) vendorTip = null;
    renderHead(); vendorRender((result.ok ? done : '') + result.message);
  }
  function vendorRender(message) {
    if (!S.hero) return;
    vendorSaleRender(message);
    const hero = S.hero, F = ELITE_FRAME, frame = vendorDialog.querySelector('.az-mf'), grid = frame.querySelector('.az-mf-items');
    const rows = vendorStock(hero), pages = Math.max(1, Math.ceil(rows.length / MF_PER_PAGE)), page = vendorPage[vendorTab] = Math.max(0, Math.min(pages - 1, vendorPage[vendorTab] || 0));
    rows.slice(page * MF_PER_PAGE, page * MF_PER_PAGE + MF_PER_PAGE).forEach(function (row, n) {
      const x = 24 + (n % 2) * 165, y = 80 + Math.floor(n / 2) * 52, item = row.item, red = item && (item.requiredLevel > hLevel('me') || !vendorUsable(hero, item)) && row.act === 'buy';
      const cell = document.createElement('div'); cell.className = 'az-mf-item'; cell.style.left = x + 'px'; cell.style.top = y + 'px';
      const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'az-mf-slot' + (red ? ' red' : ''); btn.setAttribute('aria-pressed', String(vendorTip === row.key));
      btn.setAttribute('aria-label', row.name + ', ' + moneyTxt(row.price) + (red ? ', нельзя надеть' : ''));
      btn.innerHTML = row.item && row.item.icon ? azItemIconHtml(row.item) : row.icon ? '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="' + row.icon + '" fill="currentColor" stroke="#c9ab79"/></svg>' : '<span class="az-mf-gem" aria-hidden="true">' + gameIcon('stone') + '</span>';
      if (row.count > 1) btn.insertAdjacentHTML('beforeend', '<i class="az-mf-cnt">' + row.count + '</i>');
      btn.onclick = function () { vendorTip = vendorTip === row.key ? null : row.key; vendorQty = 0; vendorRender(''); };
      cell.innerHTML = '<span class="az-mf-name" style="color:' + esc(row.color) + '">' + esc(row.name) + '</span><span class="az-mf-price">' + moneyHtml(row.price) + '</span>';
      cell.prepend(btn); grid.append(cell);
      const nm = cell.querySelector('.az-mf-name'); /* длинное название Classic: шрифт меньше, пока строки не влезут в поле */
      for (let px = 10; px >= 8 && nm.scrollHeight > nm.clientHeight; px--) nm.style.fontSize = px + 'px';
      if (vendorTip === row.key) {
        const tip = document.createElement('div'); tip.className = 'az-mf-tip'; tip.setAttribute('role', 'dialog'); tip.setAttribute('aria-label', row.name);
        tip.innerHTML = vendorTipHtml(hero, row);
        const go = gearButton('', function () { vendorAct(hero, row); }); go.className = 'az-mf-btn';
        const qty = row.act === 'sell' ? sellQty(row) : 1;
        if (row.act === 'sell' && row.count > 1) { /* как окно разделения стака в WoW: стрелки меняют число, по умолчанию весь стак */
          const q = document.createElement('div'); q.className = 'az-mf-qty';
          const dec = gearButton('◀', function () { vendorQty = Math.max(1, qty - 1); vendorRender(''); }), inc = gearButton('▶', function () { vendorQty = Math.min(row.count, qty + 1); vendorRender(''); });
          const all = gearButton('Все', function () { vendorQty = row.count; vendorRender(''); });
          dec.disabled = qty <= 1; inc.disabled = qty >= row.count; all.disabled = qty === row.count;
          dec.setAttribute('aria-label', 'Меньше'); inc.setAttribute('aria-label', 'Больше');
          const num = document.createElement('span'); num.className = 'az-mf-qn'; num.textContent = qty + ' из ' + row.count;
          q.append(dec, num, inc, all); tip.append(q);
        }
        go.innerHTML = (row.act === 'sell' ? 'Продать' + (qty > 1 ? ' ' + qty + ' шт.' : '') + ' за ' : 'Купить' + (row.count > 1 && row.act === 'buy' ? ' ' + row.count + ' шт.' : '') + ' за ') + moneyHtml(row.price * qty);
        go.disabled = vendorSavePending || (row.act !== 'sell' && S.money < row.price) || (row.act === 'buy' && !vendorUsable(hero, item));
        tip.append(go);
        tip.style.top = Math.min(y, 250) + 'px'; tip.style.left = (n % 2 ? 22 : 174) + 'px';
        frame.append(tip);
      }
    });
    if (!rows.length) grid.innerHTML = '<p class="az-mf-empty">' + (vendorTab === 'sale' ? 'Нет вещей для продажи.' : 'Пока нечего предложить.') + '</p>';
    const pg = frame.querySelector('.az-mf-page');
    const prev = gearButton('', function () { vendorPage[vendorTab] = page - 1; vendorTip = null; vendorRender(''); }), next = gearButton('', function () { vendorPage[vendorTab] = page + 1; vendorTip = null; vendorRender(''); });
    prev.className = 'az-mf-pbtn prev'; next.className = 'az-mf-pbtn next'; prev.disabled = page <= 0; next.disabled = page >= pages - 1; prev.setAttribute('aria-label', 'Назад'); next.setAttribute('aria-label', 'Вперёд');
    prev.style.backgroundImage = 'url(' + (prev.disabled ? F.pagePrevOff : F.pagePrev) + '),url(' + F.pageBg + ')'; next.style.backgroundImage = 'url(' + (next.disabled ? F.pageNextOff : F.pageNext) + '),url(' + F.pageBg + ')';
    const pt = document.createElement('span'); pt.className = 'az-mf-ptext'; pt.textContent = 'Страница ' + (page + 1) + ' из ' + pages;
    const pl = document.createElement('span'), nl = document.createElement('span'); pl.className = 'az-mf-plabel l'; nl.className = 'az-mf-plabel r'; pl.textContent = 'Назад'; nl.textContent = 'Вперёд';
    pg.append(prev, pl, pt, nl, next);
    if (vendorSavePending) {
      const warn = frame.querySelector('.az-mf-hint'); warn.setAttribute('role', 'alert'); warn.textContent = 'Есть несохранённая операция. Торговля приостановлена.';
      const retry = gearButton('Повторить сохранение', function () { const ok = retryVendorSave(); vendorRender(ok ? 'Прогресс сохранён. Торговля доступна.' : 'Сохранение не удалось. Операция не повторялась.'); }); retry.className = 'az-mf-btn az-mf-retry'; frame.append(retry);
      frame.querySelectorAll('.az-mf-tip .az-mf-btn').forEach(function (b) { b.disabled = true; });
    }
    vendorFit();
  }
  function vendorSaleRender(message){
    /* Каркас окна; вкладки Экипировка/Камни/Продажа под рамкой, как вкладки «Торговец»/«Выкуп» в WoW. Продажа — vendorAct (vendorSavePending=!saved). */
    const F=ELITE_FRAME;
    vendorDialog.innerHTML='<div class="az-mf-wrap"><div class="az-mf"><span class="az-mf-portrait" aria-hidden="true">' + gameIcon('coins') + '</span><strong class="az-mf-title">Торговец Златоземья</strong><p class="az-mf-status" role="status"></p><div class="az-mf-items"></div><div class="az-mf-page"></div><p class="az-mf-hint"></p><span class="az-mf-left"></span><span class="az-mf-money"></span><div class="az-mf-tabs" role="tablist" aria-label="Раздел торговца"></div></div></div>';
    const frame=vendorDialog.querySelector('.az-mf');
    frame.style.backgroundImage='url('+F.mfTL+'),url('+F.mfTR+'),url('+F.mfBL+'),url('+F.mfBR+')';
    const close=gearButton('',()=>vendorDialog.close());close.className='az-mf-close';close.setAttribute('aria-label','Закрыть');close.style.backgroundImage='url('+F.close+')';frame.append(close);
    frame.querySelector('.az-mf-status').textContent=message||'';
    frame.querySelector('.az-mf-hint').textContent=vendorTab==='sale'?'Нажми на вещь, чтобы продать.':'Нажми на товар: подробности и покупка.';
    frame.querySelector('.az-mf-left').textContent='Камни призыва: '+(tavOf()?.st||0);
    frame.querySelector('.az-mf-money').innerHTML=moneyHtml(S.money);
    const tabs=frame.querySelector('.az-mf-tabs');
    for(const entry of [['equipment','Товары'],['stones','Камни призыва'],['sale','Продажа']]){
      const b=gearButton(entry[1],function(){vendorTab=entry[0];vendorTip=null;vendorRender('');});b.className='az-mf-tab';b.id='vendor-tab-'+entry[0];b.setAttribute('role','tab');b.setAttribute('aria-selected',String(vendorTab===entry[0]));
      b.style.backgroundImage='url('+(vendorTab===entry[0]?F.tabOn:F.tabOff)+')';tabs.append(b);
    }
    if(!document.getElementById('az-mf-css')){const css=document.createElement('style');css.id='az-mf-css';css.textContent=
      'dialog.az-mf-dialog{padding:0;border:0;background:transparent;overflow:visible;max-width:none;max-height:none;margin:auto}dialog.az-mf-dialog::backdrop{background:#000a}'+
      '.az-mf-wrap{--mf:1;width:calc(352px*var(--mf));height:calc(488px*var(--mf));overflow:hidden}.az-mf{position:relative;width:384px;height:512px;transform:scale(var(--mf));transform-origin:0 0;margin-left:-6px;margin-top:-2px;background-repeat:no-repeat;background-position:0 0,256px 0,0 256px,256px 256px;font:12px/1.15 "PT Sans",Arial,sans-serif;color:#fff}'+
      '.az-mf-portrait{position:absolute;left:9px;top:8px;width:56px;height:56px;border-radius:50%;display:grid;place-items:center;font-size:32px;background:radial-gradient(#5b4a2a,#1a140c)}'+
      '.az-mf-title{position:absolute;left:74px;right:62px;top:12px;height:18px;text-align:center;color:#ffd100;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'+
      '.az-mf-close{position:absolute;left:324px;top:8px;width:32px;height:32px;padding:0;border:0;background:transparent center/contain no-repeat;cursor:pointer}'+
      '.az-mf-status{position:absolute;left:74px;right:42px;top:40px;height:26px;margin:0;display:flex;align-items:center;justify-content:center;text-align:center;color:#ffd100;font-size:11px}'+
      '.az-mf-item{position:absolute;width:153px;height:44px}.az-mf-item::before{content:"";position:absolute;left:-13px;top:-13px;width:64px;height:64px;background:var(--mf-slot) 0 0/64px 64px no-repeat;pointer-events:none}.az-mf-item::after{content:"";position:absolute;left:42px;top:-2px;width:128px;height:78px;background:var(--mf-label) 0 0/128px 78px no-repeat;pointer-events:none;z-index:0}'+
      '.az-mf-slot{position:absolute;left:0;top:0;width:37px;height:37px;padding:0;border:0;border-radius:3px;background:#0b0b0b;color:#c9ab79;display:grid;place-items:center;cursor:pointer;z-index:1}.az-mf-slot svg{width:80%;height:80%}.az-mf-slot.red{background:#5a0c0c;color:#ff6a6a}.az-mf-slot[aria-pressed=true]{box-shadow:0 0 0 2px #ffd100,0 0 8px #ffd100}.az-mf-gem{font-size:22px}.az-mf-cnt{position:absolute;right:2px;bottom:0;font:700 11px Arial;color:#fff;text-shadow:1px 1px 0 #000;font-style:normal}'+
      '.az-mf-name{position:absolute;left:47px;top:0;width:100px;height:28px;display:flex;align-items:center;font-size:11px;line-height:1.1;z-index:1;overflow:hidden}.az-mf-price{position:absolute;left:47px;top:31px;width:100px;height:13px;line-height:13px;z-index:1;font-size:11px;white-space:nowrap;overflow:hidden}.az-mf-price *{line-height:13px}.az-mf-price img{width:11px;height:11px;vertical-align:-1px}'+
      '.az-mf-empty{position:absolute;left:30px;right:50px;top:150px;text-align:center;color:#ffd100}'+
      '.az-mf-page{position:absolute;left:0;top:340px;width:384px;height:32px}.az-mf-pbtn{position:absolute;top:0;width:32px;height:32px;padding:0;border:0;background:center/32px no-repeat;cursor:pointer}.az-mf-pbtn.prev{left:21px}.az-mf-pbtn.next{left:308px}.az-mf-plabel{position:absolute;top:9px;color:#ffd100}.az-mf-plabel.l{left:56px}.az-mf-plabel.r{right:79px}.az-mf-ptext{position:absolute;left:110px;width:140px;top:9px;text-align:center;color:#ffd100}'+
      '.az-mf-hint{position:absolute;left:28px;width:300px;top:382px;margin:0;color:#ccc;font-size:11px;text-align:center}.az-mf-left{position:absolute;left:22px;top:430px;width:152px;height:13px;line-height:13px;display:flex;align-items:center;font-size:11px;color:#fff;white-space:nowrap;overflow:hidden}.az-mf-money{position:absolute;left:191px;top:431px;width:143px;height:13px;line-height:13px;display:flex;align-items:center;justify-content:flex-end;font-size:11px;white-space:nowrap;overflow:hidden}.az-mf-money *{line-height:13px}.az-mf-money>span,.az-mf-price>span{display:inline-flex;align-items:center;gap:2px;margin-right:4px;height:13px}.az-mf-money>span:last-child,.az-mf-price>span:last-child{margin-right:0}.az-mf-money img,.az-mf-price img{vertical-align:0!important}.az-mf-money img{width:11px;height:11px;vertical-align:-1px}'+
      '.az-mf-tabs{position:absolute;left:12px;top:450px;display:flex}.az-mf-tab{min-width:110px;height:32px;margin-right:-14px;padding:6px 18px 0;border:0;background:center top/100% 32px no-repeat;color:#ffd100;font-size:11px;cursor:pointer;white-space:nowrap}.az-mf-tab[aria-selected=true]{color:#fff;padding-top:3px}'+
      '.az-mf-tip{position:absolute;width:190px;z-index:5;padding:8px 10px;display:flex;flex-direction:column;gap:2px;background:rgba(9,9,20,.94);border:1px solid #b8b8b8;border-radius:5px;box-shadow:0 0 0 1px #000,0 6px 14px #000c;font-size:12px}.az-mf-tip b{font-size:13px}.az-mf-tip .row{display:flex;justify-content:space-between;gap:8px}.az-mf-tip .g{color:#1eff00}.az-mf-tip .r{color:#ff2020}.az-mf-tip .cmp{color:#ffd100;margin-top:4px}'+
      '.az-mf-btn{margin-top:6px;min-height:30px;padding:4px 8px;border:1px solid #d8b55a;border-radius:4px;background:linear-gradient(#8e1a12,#4a0905);color:#ffd100;font-size:12px;cursor:pointer}.az-mf-btn:disabled{filter:grayscale(1);opacity:.6;cursor:default}.az-mf-btn img{width:11px;height:11px}.az-mf-retry{position:absolute;left:110px;top:396px;z-index:6}'+
      '.az-mf-qty{display:flex;align-items:center;gap:6px;margin-top:6px}.az-mf-qty button{min-width:30px;min-height:28px;padding:2px 6px;border:1px solid #d8b55a;border-radius:4px;background:#1b1208;color:#ffd100;cursor:pointer}.az-mf-qty button:disabled{opacity:.45;cursor:default}.az-mf-qn{flex:1;text-align:center;color:#fff}';
      document.head.append(css);}
    frame.style.setProperty('--mf-slot','url('+F.mfSlot+')');frame.style.setProperty('--mf-label','url('+F.mfLabel+')');
  }
  window.AzerotGear={render:renderGearPanel};


