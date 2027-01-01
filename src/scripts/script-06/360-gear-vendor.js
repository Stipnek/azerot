
  function azGearSlotIcon(i){return i.iconPath||({feet:'M8 4h11v13l7 4v6H5v-8h3z',chest:'M9 4 4 8l3 8 4-2v13h10V14l4 2 3-8-5-4-4 4h-6z',legs:'M7 5h18v22h-7l-2-13-2 13H7z',head:'M5 18v-5a11 11 0 0 1 22 0v5l-5 3v7l-6-3-6 3v-7z'})[i.slot]||'M5 5h22v22H5z';}
  /* Атака оружием в прогнозе — средний урон автоатаки в секунду по формуле самого боя (classicHit, script-05/120): оружие, сила атаки, левая рука.
     Число «Атака» движка (unit.atk) урона оружия не знает; у заклинателя (null) в прогнозе остаётся оно. */
  /* Белый урон в секунду вместе с критом: без него ловкость медведя в подсказке не давала ничего (владелец 2026-12-29). Облик, спек и таланты уже в u. */
  function heroDps(u){return u.classic&&u.type!=='magic'?Math.round(unitDps(u)*(1+(u.crit||0)*(B.classic.CRIT_MULTIPLIER.physical-1))*100)/100:null;}
  function gearFormText(u){const f=u.classic&&u.classic.form;return f==='bear'?' (облик медведя)':f==='cat'?' (облик кошки)':'';}
  function azGearPreview(item,key){const before=kStats('me'),hero=S.hero,previous=hero.gear,bound=hero.bound;try{hero.gear=Object.assign({},previous);const worn=gearWornKeys(hero,item);if(azGearRemoving(hero,item))delete hero.gear[worn[worn.length-1]];else equipGear(hero,item,key||gearDefaultKey(hero,item));return {before,after:kStats('me')};}finally{hero.gear=previous;hero.bound=bound;}}
  /* SLOT-01 (владелец 2026-12-11: «должно быть как в WoW… цвета и всё остальное», как окно торговца): окно персонажа — CharacterFrame 1.12
     (PaperDollFrame.xml: рамка 384×512 из UI-Character-CharacterTab-*, ячейки 37×37 слева x 21 и справа x 305 с шагом 41 от y 74, оружие x 122/164/206,
     y 385; пустая ячейка — UI-PaperDoll-Slot-*). В центре, как в WoW, герой и характеристики под ним (владелец 2026-12-24: «сделать как в вов»):
     фигура — выбранная внешность (055), числа — те же, что на вкладке «Характеристики» (heroStatRows, 330). У ячеек только значки, всё о вещи — в подсказке.
     Рубашки и накидки в игре нет (D16): владелец 2026-12-11 — их ячейки убраны из рамки, запястья поднимаются на шестое место левой колонки. Сумка — ContainerFrame 1.12 (UI-Bag-Components),
     8 ячеек в ряд; ячеек столько, сколько занято, прокручивается только она (владелец 2026-12-24). Касание вещи — подсказка как в WoW с кнопками; вещь из сумки подсвечивает подходящие ячейки,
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
  /* Масштаб: рамка героя — --cf, сумка — --cb. Рядом, если экран лежачий; иначе друг под другом, и рамка уступает место двум с лишним рядам сумки. */
  const CF_W=352,CF_H=440,CB_W=360,CB_EDGE=53,CB_ROW=41,CB_TIP=256;
  function azGearFit(root){
    const gv=root.querySelector('.az-gv');if(!gv)return;
    const pc=PC_VIEW.matches&&gv.dataset.only!=='bag',win=pc&&root.closest('.tabwin,dialog.az-full-gear'); /* компьютер: окно героя растёт с числом рядов сумки (владелец 2026-12-30), высота — в styles-29 */
    if(win){win.style.setProperty('--bag-rows',gv.dataset.rows||1);if(win.id==='tabwin')winPut(win);}
    const W=Math.max(200,(root.clientWidth||window.innerWidth)-2),H=Math.max(200,root.clientHeight||window.innerHeight-16),set=(k,v)=>gv.style.setProperty(k,String(Math.floor(v*1000)/1000));
    const rows=+gv.dataset.rows||1,big=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--pc'))||1; /* размер на большом мониторе (styles-29, «Компьютер») */
    const side=W>H*1.2;gv.classList.toggle('side',side);
    if(gv.dataset.only==='bag'){set('--cb',Math.min(1.3,(gv.clientWidth-(side?8+CB_TIP:0))/CB_W));return;} /* одна сумка (184), подсказка под ней или сбоку */
    const cf=side?Math.min(1.5*big,H/CF_H,(W-8)*.5/CF_W):0,cb=side?Math.min(1.2*big,(W-8-CF_W*cf)/CB_W):Math.min(1.5*big,W/CB_W);
    const doll=seen=>Math.max(.6,Math.min(1.5*big,W/CF_W,(H-4-cb*(CB_EDGE+CB_ROW*Math.min(rows,seen)))/CF_H)); /* seen — сколько рядов сумки видно без прокрутки */
    set('--cb',cb);set('--cf',side?cf:pc?Math.max(doll(4.4),Math.min(doll(2.4),1.15*big)):doll(2.4));
  }
  /* Подсказка — рядом с вещью, как в WoW: сбоку от ячейки, у нижних ячеек — над ней; за край экрана не выходит и не закрывает
     подсвеченные ячейки, куда вещь можно надеть. */
  function azTipPlace(gv){
    const tip=gv.querySelector('.az-cf-tip'),cell=gv.querySelector('.az-cf-slot[aria-pressed=true],.az-cb-slot[aria-pressed=true]');if(!tip||!cell&&!tip.classList.contains('pick')||gv.dataset.only)return;
    if(tip.classList.contains('pick')){const f=gv.querySelector('.az-cf-wrap').getBoundingClientRect();tip.style.left=(f.left+f.right-tip.offsetWidth)/2+'px';tip.style.top=Math.max(8,(f.top+f.bottom-tip.offsetHeight)/2)+'px';return;} /* выбор — над фигурой: сумка остаётся открытой */
    const nav=document.getElementById('bnav')?.getBoundingClientRect(),foot=nav&&nav.height&&nav.top>window.innerHeight/2?nav.top:window.innerHeight; /* нижнее меню телефона лежит поверх окна: кнопки подсказки — над ним */
    const s=cell.getBoundingClientRect(),w=tip.offsetWidth,h=tip.offsetHeight,W=window.innerWidth,H=foot,low=s.bottom>H/2&&s.top-h-8>=8;
    const y=Math.max(8,Math.min(H-h-8,low?s.top-h-8:s.top)),fit=[...gv.querySelectorAll('.az-cf-slot.fit')].map(b=>b.getBoundingClientRect()),frame=gv.querySelector('.az-cf-wrap').getBoundingClientRect();
    const hides=x=>fit.reduce((sum,r)=>sum+Math.max(0,Math.min(r.right,x+w)-Math.max(r.left,x))*Math.max(0,Math.min(r.bottom,y+h)-Math.max(r.top,y)),0);
    const at=[low?s.left:s.left>W/2?s.left-w-6:s.right+6,(frame.left+frame.right-w)/2,8,W-w-8].map(x=>Math.max(8,Math.min(W-w-8,x))),best=Math.min(...at.map(hides));
    tip.style.left=at.find(x=>hides(x)===best)+'px';tip.style.top=y+'px';
  }
  if(typeof window!=='undefined')window.addEventListener('resize',()=>document.querySelectorAll('.az-gv').forEach(gv=>{azGearFit(gv.parentElement);azTipPlace(gv);}));
  /* Строки подсказки вещи (как GameTooltip WoW): [текст, класс]. Для вещей Classic — questLootLines (LOOT-01). */
  function azGearTipLines(h,item){
    const wear=inventoryCount(h.items,item.id)?gearWearLine(h,item):null;
    if(item.classic){const lines=questLootLines(h,item).map(([text,cls],n)=>[n?text:text.replace(' · ','\t'),cls]);
      if(wear){const at=lines.findIndex(([text])=>/^(Требуется|Не для вашего|Нельзя надеть)/.test(text));lines.splice(at<0?lines.length:at,0,wear);}
      if(gearUnique(item))lines.unshift(['Уникальный','']);
      const binds=gearBindLine(h,item);if(binds)lines.unshift([binds,'']);
      return lines;} /* «Пояс … Ткань» — по краям, как в WoW */
    const out=[],material={cloth:'Ткань',leather:'Кожа',mail:'Кольчуга',plate:'Латы'}[item.armorType];
    const weapon=item.weaponType&&B.WEAPON_TYPES?B.WEAPON_TYPES[item.weaponType]:'';
    out.push([item.label+'\t'+(material||weapon||''),canEquipQuestGear(h,item)?'':'r']);
    if(item.armorFlat)out.push(['Броня: '+item.armorFlat,'']);
    for(const [stat,label] of [['stamina','к выносливости'],['strength','к силе'],['agility','к ловкости'],['intellect','к интеллекту']])if(item[stat])out.push(['+'+item[stat]+' '+label,'']);
    if(wear)out.push(wear);
    if(item.requiredLevel)out.push(['Требуется уровень '+item.requiredLevel,item.requiredLevel>classicHeroLevel(h)?'r':'']);
    if(!canEquipQuestGear(h,item))out.push(['Не для вашего класса','r']);
    return out;
  }
  /* Сумка ContainerFrame 1.12 — одна на экипировку и ячейки расходников (184): cells — [{ item, count }], по 8 в ряд, ячеек столько, сколько
     вещей (владелец 2026-12-24: «показывались только столько ячеек, сколько айтемов… но показано 11/80»), последний ряд — до конца пустыми ячейками (владелец 2026-12-25); место — BAG_CELLS.
     each(кнопка, ячейка) — что окну нужно от ячейки: красная, нажата, действие; close — подпись крестика, если он нужен сумке. */
  const BAG_CELLS=80,BAG_COLS=8;
  function bagFrame(cells,each,close){
    const n=cells.length,rows=Math.max(1,Math.ceil(n/BAG_COLS));
    const bw=document.createElement('div');bw.className='az-cb-wrap';bw.setAttribute('role','group');bw.setAttribute('aria-label','Сумка: '+n+' '+(n%10===1&&n%100!==11?'вещь':[2,3,4].includes(n%10)&&![12,13,14].includes(n%100)?'вещи':'вещей')+' из '+BAG_CELLS);
    bw.innerHTML='<div class="az-cb-head" aria-hidden="true"><span class="az-cb-portrait"></span><span class="az-cb-name">Сумка</span><span class="az-cb-count">'+n+' / '+BAG_CELLS+'</span></div><div class="az-cb-scroll"><div class="az-cb-grid" style="--rows:'+rows+'"></div></div><div class="az-cb-foot"></div>';
    if(close){const x=document.createElement('button');x.type='button';x.className='ui-close';x.setAttribute('aria-label',close);bw.classList.add('closes');bw.append(x);}
    const grid=bw.querySelector('.az-cb-grid');
    cells.forEach((c,k)=>{
      const i=c.item,b=document.createElement('button');b.type='button';b.className='az-cb-slot';
      b.style.setProperty('--x',k%BAG_COLS);b.style.setProperty('--y',Math.floor(k/BAG_COLS));b.dataset.itemId=String(i.id);
      b.innerHTML=i.questItem&&!i.icon?'<span class="az-cb-quest">'+esc(i.short||'')+'</span>':azItemIconHtml(i);
      if(c.count>1)b.insertAdjacentHTML('beforeend','<i class="az-cb-cnt">'+c.count+'</i>');
      b.setAttribute('aria-label',i.name+(c.count>1?', количество '+c.count:'')+(i.questItem?', предмет задания':''));
      each(b,c);grid.append(b);
    });
    return bw;
  }
  /* Красная ячейка — герою нельзя это носить или рано использовать; зелья, еда и свитки по уровню — обычные. */
  function itemRed(hero,item){return !item.questItem&&((item.requiredLevel||0)>classicHeroLevel(hero)||!['food','potion','buff','use','misc'].includes(item.kind)&&!item.consumable&&!canEquipQuestGear(hero,item));}
  /* Герой в середине рамки: фигура, стрелки смены внешности (055) и характеристики под ним, как в PaperDollFrame 1.12. */
  function dollFigure(cf,h,change){
    const box=heroLookBox(h,change);box.classList.add('az-cf-model');
    const v=kStats('me'),r=heroStatRows('me',v,statBase('me')),by=(list,...names)=>names.map(n=>list.find(x=>x&&x[0]===n)).filter(Boolean);
    const left=r.main.concat(by(r.defence,'Здоровье','Броня')),right=r.attack.concat(by(r.defence,'Парирование'),r.resource).filter(Boolean);
    const stats=document.createElement('div');stats.className='az-cf-stats';
    stats.innerHTML=[left,right.length>5?right.filter(x=>x[0]!=='Скорость'):right].map(list=>'<div>'+list.slice(0,5).map(([label,cur,bas,unit])=>'<span><span>'+label+'</span><b class="'+(cur>bas?'g':cur<bas?'r':'')+'">'+statText(cur)+(unit||'')+'</b></span>').join('')+'</div>').join('');
    cf.append(box,stats);
  }
  function renderGearPanel(root,selected=null,onChange=null){
    if(!S.hero)return;const h=S.hero,F=ELITE_FRAME;
    azGearViews=azGearViews||new WeakMap();let views=azGearViews.get(h);if(!views){views={};azGearViews.set(h,views);}
    const view=root.dataset.gearView||'hero',state=views[view]||(views[view]={sel:null});
    if(selected)state.sel=bagItemCount(h,selected)||selected.questItem?{id:selected.id}:{id:selected.id,key:gearWornKeys(h,selected)[0]}; /* открыть карточку вещи: в сумке или надетой */
    const rerender=()=>renderGearPanel(root,null,onChange);
    const commit=(fn,after)=>()=>{if(S.hero!==h)return;if(!fn())return;state.sel=after||null;const saved=save()===true;renderHero();if(onChange)onChange(saved);else rerender();};
    const bagFree=()=>!S.gatherBusy&&!S.walk&&!S.amb; /* герой собирает на карте или в пути — сумка не меняется */
    const destroy=list=>commit(()=>{const gone=bagFree()?list.filter(i=>dropItem(h,i)):[];state.pick=null;if(gone.some(i=>i.questItem)&&!run)renderMap();return gone.length>0;});
    const questCells=questBag(h),quest=questCells.map(c=>c.item),bagGear=gearItems.filter(i=>inventoryCount(h.items,i.id)>0&&bagItemCount(h,i)>0);
    let sel=state.sel,item=null;
    if(sel&&sel.id!=null){item=gearItems.find(i=>i.id===sel.id)||quest.find(i=>i.id===sel.id)||null;if(!item||!item.questItem&&!inventoryCount(h.items,item.id)||(sel.key&&h.gear?.[sel.key]!==item.id)||(!sel.key&&!item.questItem&&!bagItemCount(h,item)))sel=state.sel=null,item=null;}
    const fromBag=!!item&&!sel.key&&!item.questItem;
    const fitKeys=fromBag&&canEquipQuestGear(h,item)&&(item.requiredLevel||0)<=classicHeroLevel(h)?gearEquipKeys(h,item):[];
    const oldBag=root.querySelector('.az-cb-scroll'),scroll=oldBag?oldBag.scrollTop:0;
    const next=document.createElement('div'),old=root.querySelector('.az-gv');let gv=document.createElement('div');gv.className='az-gv'+(old&&old.classList.contains('side')?' side':'');if(old)gv.style.cssText=old.style.cssText;next.append(gv); /* собрать новое в стороне, показать разом */
    root.onclick=ev=>{if(state.sel&&!state.pick&&ev.target.isConnected&&!(ev.target.closest&&ev.target.closest('.az-cf-tip,.az-cf-slot,.az-cb-slot,.az-look-btn'))){state.sel=null;rerender();}};
    /* рамка персонажа */
    const wrap=document.createElement('div');wrap.className='az-cf-wrap';const cf=document.createElement('div');cf.className='az-cf';cf.setAttribute('role','group');cf.setAttribute('aria-label','Экипировка');
    cf.style.backgroundImage='url('+F.cfTL+'),url('+F.cfTR+'),url('+F.cfBL+'),url('+F.cfBR+')';wrap.append(cf);gv.append(wrap);
    const portrait=document.createElement('span');portrait.className='az-cf-portrait';portrait.setAttribute('aria-hidden','true');if(typeof azItemIconSrc==='function')portrait.innerHTML='<img alt="" src="'+esc(azItemIconSrc('classicon_'+h.cls))+'">';cf.append(portrait);
    const title=document.createElement('strong');title.className='az-cf-title';title.textContent=h.name||'';cf.append(title);
    const level=document.createElement('p');level.className='az-cf-level'+(root.dataset.status?' err':'');level.setAttribute('role','status');
    level.textContent=root.dataset.status||('Уровень '+hLevel('me')+' '+(RACES[h.race]?.name||'')+' '+(B.CLASSES[h.cls]?.name||'')).trim();cf.append(level);
    if(root.dataset.closeLabel){const x=gearButton('',()=>root.closest('dialog')?.close());x.className='az-cf-close';x.setAttribute('aria-label',root.dataset.closeLabel);x.title=root.dataset.closeLabel;x.style.backgroundImage='url('+F.close+')';cf.append(x);}
    dollFigure(cf,h,(look,side)=>{setHeroLook(h,look);commit(()=>true,state.sel)();root.querySelector('.az-look-btn.'+side)?.focus({preventScroll:true});});
    for(const s of CF_SLOTS){
      const ready=GEAR_SLOT_KEYS.includes(s.key),worn=ready?gearItemIn(h,s.key):null,n=/[12]$/.test(s.key)?' '+s.key.slice(-1):'';
      const b=document.createElement('button');b.type='button';b.className='az-cf-slot'+(ready?'':' off')+(fitKeys.includes(s.key)?' fit':'')+(worn&&gearBroken(h,worn)?' red':'');b.dataset.slot=s.key;b.style.left=s.x+'px';b.style.top=s.y+'px';
      b.style.backgroundImage='url('+F['ps'+s.tex]+')';
      if(!ready){b.disabled=true;b.setAttribute('aria-hidden','true');b.tabIndex=-1;cf.append(b);continue;}
      b.setAttribute('aria-label',worn?s.label+n+': '+worn.name+(gearBroken(h,worn)?', сломано':''):s.label+n+' — пусто');b.setAttribute('aria-pressed',String(!!sel&&sel.key===s.key&&!!worn||!!sel&&sel.slot===s.key));
      if(worn){b.innerHTML=azItemIconHtml(worn);b.dataset.itemId=String(worn.id);}
      b.onclick=fitKeys.includes(s.key)?commit(()=>equipGear(h,item,s.key)&&thingSound(item,'put'),{id:item.id,key:s.key}):()=>{state.sel=worn?{id:worn.id,key:s.key}:{slot:s.key};rerender();};
      if(fitKeys.includes(s.key))b.setAttribute('aria-label',(worn?'Надеть вместо «'+worn.name+'»: ':'Надеть сюда: ')+s.label+n);
      cf.append(b);
    }
    /* сумка */
    const cells=bagGear.map(i=>({item:i,count:bagItemCount(h,i)})).concat(questCells);
    gv.dataset.rows=Math.ceil(cells.length/BAG_COLS);gv.append(bagFrame(cells,(b,c)=>{
      const i=c.item;b.dataset.gearSlot=i.questItem?'':gearSlotKeysFor(i).join(' ');
      if(itemRed(h,i))b.classList.add('red');
      const mark=i.questItem?'':gearMark(h,i);if(mark){b.insertAdjacentHTML('beforeend',gearMarkHtml(mark));b.setAttribute('aria-label',b.getAttribute('aria-label')+GEAR_MARK[mark]);}
      if(state.pick){b.setAttribute('aria-pressed',String(state.pick.includes(i.id)));b.onclick=()=>{state.sure=false;state.pick=state.pick.includes(i.id)?state.pick.filter(id=>id!==i.id):state.pick.concat(i.id);rerender();};return;}
      b.setAttribute('aria-pressed',String(!!item&&!sel.key&&item.id===i.id));
      b.onclick=()=>{state.sel=state.sel&&state.sel.id===i.id&&!state.sel.key?null:{id:i.id};rerender();};
    }));
    /* отмечено несколько вещей сумки */
    if(state.pick){
      const tip=document.createElement('div'),acts=document.createElement('div'),list=cells.map(c=>c.item).filter(i=>state.pick.includes(i.id)),text=document.createElement('span');
      tip.className='az-cf-tip ui-tip pick';tip.setAttribute('role','dialog');tip.setAttribute('aria-label','Выбор вещей');acts.className='az-cf-acts';
      text.textContent=state.sure?'Уничтожить выбранное, ячеек: '+list.length+'? Вернуть будет нельзя.'+(list.some(i=>i.questItem)?' Вещи заданий придётся собрать заново.':''):'Отметь вещи в сумке. Выбрано: '+list.length;if(state.sure)text.className='r';
      const yes=gearButton('Уничтожить',state.sure?destroy(list):()=>{state.sure=true;rerender();});yes.disabled=!list.length;yes.dataset.dropYes='';state.sure=!!state.sure&&list.length>0;
      acts.append(yes,gearButton('Отмена',()=>{state.pick=null;state.sure=false;rerender();}));tip.append(text,acts);gv.append(tip);
    }
    /* подсказка */
    else if(sel&&(item||sel.slot)){
      const tip=document.createElement('div');tip.className='az-cf-tip ui-tip';tip.dataset.tip=sel.id||sel.slot;tip.setAttribute('role','dialog');
      const line=(text,cls)=>{const p=document.createElement('span');if(cls)p.className=cls;if(String(text).includes('\t')){p.classList.add('row');const [a,b2]=String(text).split('\t');const x1=document.createElement('span'),x2=document.createElement('span');x1.textContent=a;x2.textContent=b2;p.append(x1,x2);}else p.textContent=text;tip.append(p);return p;};
      if(!item){const s=CF_SLOTS.find(x=>x.key===sel.slot);tip.setAttribute('aria-label',s.label);line(s.label,'').style.fontSize='16px';const fits=bagGear.filter(i=>gearEquipKeys(h,i).includes(sel.slot)&&canEquipQuestGear(h,i));line(fits.length?'В сумке: '+fits.map(i=>i.name).join(', '):'В сумке нет подходящих вещей','n');gv.append(tip);}
      else{
        tip.setAttribute('aria-label',item.name);const nm=document.createElement('b');nm.textContent=item.name;nm.style.color=item.color||'#fff';tip.append(nm);
        if(item.questItem){line('Предмет задания','');line('«'+(B.ENCOUNTERS[item.questKey]?.name||'')+'»','n');}
        else{
          for(const [text,cls] of azGearTipLines(h,item))line(text,cls==='r'?'r':cls==='g'?'g':cls==='n'?'n':'');
          const wornKeys=gearWornKeys(h,item),buttons=[],acts=document.createElement('div');acts.className='az-cf-acts';
          const make=(text,fn,after)=>{const b=gearButton(text,commit(fn,after));b.className='btn az-equip-action';return b;};
          let target=null;const supply=slotActs(item); /* расходник, еда, вода: в ячейки сразу отсюда (184) */
          if(supply){if(supply.why&&!/^Нужен уровень/.test(supply.why))line(supply.why,'r');for(const a of supply.acts){const b=make(a.text,()=>{thingSound(item,a.id?'put':'take');putInSlot(a.n,a.id);return true;},{id:item.id});b.dataset.supplySlot=a.n;buttons.push(b);}}
          else if(item.kind&&item.kind!=='gear');
          else if(sel.key)buttons.push(make('Снять',()=>unequipGear(h,sel.key)&&thingSound(item,'take'),{id:item.id}));
          else{
            const keys=gearEquipKeys(h,item).filter(k=>!wornKeys.includes(k)),free=keys.find(k=>gearKeyFree(h,k)),hand={mainhand:'В правую руку',offhand:'В левую руку'};
            if(free||keys.length<2){target=free||keys[0]||null;buttons.push(make('Надеть',()=>!!target&&equipGear(h,item,target)&&thingSound(item,'put'),{id:item.id,key:target}));}
            else for(const k of keys){const old=gearItemIn(h,k),b=make((hand[k]||'Вместо')+(old?(hand[k]?' (вместо ':' «')+old.name+(hand[k]?')':'»'):''),()=>equipGear(h,item,k)&&thingSound(item,'put'),{id:item.id,key:k});b.dataset.gearKey=k;buttons.push(b);}
            /* почему нельзя — красной строкой в описании вещи (azGearTipLines); у вещи не из Classic навык второй руки там не назван */
            const twin=gearUnique(item)&&wornKeys.length>0,unskilled=!keys.length&&item.slot==='offhand'&&!!item.weaponType,blocked=hLevel('me')<(item.requiredLevel||0)||!canEquipQuestGear(h,item)||!gearSlotReady(item)||unskilled||twin;
            if(blocked)for(const b of buttons)b.disabled=true;
            if(twin)line('Такое уже надето, второе носить нельзя','r');
            if(unskilled&&!item.classic)line('Требуется «Бой двумя оружиями»','r');
            /* рядом с кнопками «Вместо …» — сравнение с каждой вещью, которую она заменит (в пустую левую руку при двуручном — с двуручным) */
            const olds=blocked?[]:[...new Set((target?[target]:keys).map(k=>gearReplaced(h,k)))].filter(old=>old&&old.id!==item.id);
            for(const old of olds){line('Вместо «'+old.name+'»:','cmp');const diff=gearDiff(item,old);
              for(const d of diff)line(d.label+' '+d.value,d.up?'g':'r');
              if(!diff.length)line('без разницы','');
              const v=gearVerdict(h,item,(target?[target]:keys).find(k=>gearReplaced(h,k)===old));if(v.why&&(v.is||v.even))line((v.even?'≈ Примерно равны: ':v.is==='better'?'▲ Лучше: ':'▼ Хуже: ')+v.why,v.even?'cmp':v.is==='better'?'g':'r');}
          }
          /* прогноз на начало боя (сектор 8: только то, что работает в бою) */
          if(sel.key||(target&&!buttons.every(b=>b.disabled))){
            const p=sel.key?(()=>{const prev=h.gear,before=kStats('me');try{h.gear=Object.assign({},prev);delete h.gear[sel.key];return {before,after:kStats('me')};}finally{h.gear=prev;}})():azGearPreview(item,target),rowsOut=[];
            const values=x=>[['ХП',x.hp],heroDps(x.unit)===null?['Атака',x.atk]:['Урон в секунду',heroDps(x.unit)],x.role==='heal'?['Лечение',x.heal]:null,['Мана',x.mana||0],['Броня, %',Math.round(B.armorShare(x.unit)*1000)/10],...(heroDps(x.unit)===null?[]:[['Крит, %',Math.round(x.unit.crit*1000)/10],['Уклонение, %',Math.round((x.unit.dodgeBase||0)*1000)/10]])].filter(Boolean),after=values(p.after),num=v=>String(v).replace('.',',');
            values(p.before).forEach(([label,a],n)=>{const b=after[n][1],d=Math.round((b-a)*100)/100;if(d)rowsOut.push([label+': '+num(a)+' → '+num(b)+' ('+(d>0?'+':'')+num(d)+')',d>0?'g':'r']);});
            if(rowsOut.length){line((sel.key?'Если снять':'Если надеть')+gearFormText(p.before.unit)+':','cmp');for(const [t,c] of rowsOut)line(t,c);}
          }
          if(buttons.length){acts.append(...buttons);tip.append(acts);}
        }
        /* «Уничтожить» — с вопросом, как в Classic (владелец 2026-12-28); «Выбрать ещё» — отметить в сумке ещё вещи и уничтожить разом */
        if(!sel.key&&bagFree()){
          const acts=document.createElement('div'),n=cells.find(c=>c.item.id===item.id).count;acts.className='az-cf-acts';
          if(sel.drop){
            line('Уничтожить «'+item.name+'»'+(n>1?' ×'+n:'')+'? Вернуть будет нельзя.'+(item.questItem?' Для задания придётся собрать заново.':''),'r');
            const yes=gearButton('Уничтожить',destroy([item]));yes.dataset.dropYes='';acts.append(yes,gearButton('Оставить',()=>{state.sel={id:item.id};rerender();}));
          }else{
            const one=gearButton('Уничтожить',()=>{state.sel={id:item.id,drop:true};rerender();}),many=gearButton('Выбрать ещё',()=>{state.sel=null;state.pick=[item.id];rerender();});
            one.dataset.drop='';many.dataset.pick='';acts.append(one,many);
          }
          tip.append(acts);
        }
        gv.append(tip);
      }
    }
    MOTION.patch(root,next);gv=root.querySelector('.az-gv');azGearFit(root);const bagBox=gv.querySelector('.az-cb-scroll');bagBox.scrollTop=scroll;if(selected)bagBox.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'});
    azTipPlace(gv);
  }
  /* Добыча и награда в уведомлении и в итогах (lootRowHtml, 310): касание вещи открывает её карточку, «Надеть» надевает сразу (владелец 2026-12-26: «нажимаешь на
     него и сразу к этой шмотке, чтобы надеть… или прям из уведомления надеть»). Где сумка закрыта — в бою и в пути — закрыто и это. */
  function gearClosed(){return !S.hero||($('battle').hidden?!!(S.walk||S.amb||S.trip):$('result').hidden);}
  function lootRefresh(id,fail){document.querySelectorAll('[data-loot]').forEach(row=>{const item=S.hero&&gearItems.find(i=>i.id===+row.dataset.loot);if(!item)return;
    const at=row.contains(document.activeElement)&&document.activeElement,box=row.parentElement,n=[...box.children].indexOf(row);row.outerHTML=lootRowHtml(item,+row.dataset.count,item.id===id?fail:'');
    if(at)(at.hasAttribute('data-loot-wear')&&box.children[n].querySelector('[data-loot-wear]')||box.children[n].querySelector('[data-loot-open]')).focus({preventScroll:true}); /* перерисовка не теряет место клавиатуры */
  });}
  function lootWear(item){
    const h=S.hero,key=gearWearKey(h,item);if(!key)return '';
    if(!retryVendorSave())return 'Не удалось сохранить прошлую покупку или продажу. Не закрывайте игру.';
    if(!equipGear(h,item,key))return 'Эту вещь сейчас нельзя надеть.';
    thingSound(item,'put');dmGearPause();const saved=save()===true;renderHero();if(S.tab==='party'&&$('battle').hidden)renderPrep();
    return saved?'':'Надето, но не сохранено. Не закрывайте игру.';
  }
  function lootTap(ev){
    const b=ev.target.closest&&ev.target.closest('[data-loot-open],[data-loot-wear]');
    if(!b){const t=ev.target.closest&&ev.target.closest('#gtoast');if(t&&t.querySelector('[data-loot]'))toastHide();return;} /* касание мимо вещи убирает уведомление: под ним карта */
    const id=+b.closest('[data-loot]').dataset.loot,item=gearItems.find(i=>i.id===id),toast=!!b.closest('#gtoast'),host=b.closest('#gtoast,#result,#auction,#mail');if(!item||!host)return;
    if(gearClosed()){tvToast('Герой в пути');return;}
    if(b.hasAttribute('data-loot-open')){if(toast)toastHide();if(!dmOpenGear(item))window.AzerotEquipmentWindow.open(null,item);return;}
    lootRefresh(id,lootWear(item));host.querySelector('[data-loot="'+id+'"] [data-loot-open]')?.focus({preventScroll:true});
    if(toast){clearTimeout(tvToastTm);tvToastTm=setTimeout(toastHide,host.querySelector('[data-loot-wear]')?6000:3000);} /* успеть увидеть «Надето» и надеть следующую */
  }
  if(typeof document!=='undefined'&&document.addEventListener){document.addEventListener('click',lootTap);document.addEventListener('close',ev=>{if(ev.target.matches&&ev.target.matches('dialog'))lootRefresh();},true);} /* окно сумки закрыто — вещи могли смениться */
  function gearButton(text,fn){const b=document.createElement('button');b.type='button';b.className='btn';b.textContent=text;b.onclick=fn;return b;}
  let vendorDialog;
  function vendorOpen(){
    if(!S.hero)return;
    if(!vendorDialog){vendorDialog=document.createElement('dialog');vendorDialog.className='az-mf-dialog';vendorDialog.append(document.createElement('div'));document.body.append(vendorDialog);
      /* Владелец 2026-12-09: тап вне окошка товара (и вне ячейки товара) закрывает окошко. */
      vendorDialog.addEventListener('click',function(ev){if(vendorTip!==null&&!(ev.target.closest&&ev.target.closest('.az-mf-tip,.az-mf-item,.az-mf-filter'))){vendorTip=null;vendorRender(vendorDialog.querySelector('.az-mf-status')?.textContent||'');}});
      window.addEventListener('resize',function(){if(vendorDialog.open)vendorFit();});}
    const me=S.hero.vitals&&S.hero.vitals.who.me;if(me&&me.hp<LOW_HEALTH&&!mealSpare('health'))vendorTab='food'; /* мало здоровья и нечего есть (186, «К торговцу за едой») — сразу провизия */
    if(!vendorDialog.open){vendorMany=null;navIn(vendorDialog, true, function () { vendorFit(); });windowSound(vendorDialog,'sheetOpen','sheetClose');vendorDialog.showModal();}vendorRender('');
  }
  var vendorSavePending = false;
  let vendorTab = 'equipment';
  /* Отбор снаряжения (владелец 2026-12-26: «нужны фильтры»), помнится до перезагрузки: wear — уровень уже позволяет (сначала видно всё, рано носить — красное: владелец 2026-12-27), better — лучше надетого, slot — ячейка. */
  const vendorFilter = { wear: false, better: false, slot: '' };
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
    return { ok: true, saved: persisted, message: persisted ? '' : ' · Не удалось сохранить. Не закрывайте вкладку.' };
  }
  function buyVendorItem(hero, id) {
    if (!hero || S.hero !== hero) return vendorFailure('Активный персонаж изменился.');
    if (vendorSavePending) return vendorFailure('Сначала сохраните предыдущую операцию.');
    const item = gearItems.find(function (entry) { return entry.id === id; }), price = vendorItemPrice(id);
    if (!item || !Number.isSafeInteger(price) || price <= 0) return vendorFailure('Этот предмет не продаётся.');
    if (!vendorUsable(hero, item)) return vendorFailure(item.kind === 'food' ? 'Нужен уровень ' + item.requiredLevel + '.' : 'Не для вашего класса');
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
  /* Сделка аукциона и почты (365, 366): одна запись; не вышла — следующая сделка ждёт, пока retryVendorSave не запишет эту. */
  function tradeSave() { vendorSavePending = save() !== true; renderHead(); }
  function retryVendorSave() {
    if (!vendorSavePending) return true;
    let persisted = false;
    try { persisted = save() === true; } catch (_) {}
    vendorSavePending = !persisted; return persisted;
  }
  /* Владелец 2026-12-06: «у нас же есть в UI-репозитории, как окно вендора выглядит». Окно — MerchantFrame WoW 1.12: рамка 384×512 из текстур
     Gethe/wow-ui-textures (ELITE_FRAME.mf*), 10 предметов на страницу в 2 колонки (MerchantItemTemplate 153×44: ячейка UI-EmptySlot, плашка
     UI-Merchant-LabelSlots, название, цена), листание страниц, деньги внизу справа, вкладки под рамкой. Касание предмета — подсказка как в WoW с кнопкой. */
  let vendorMany = null; /* ключи вещей, отмеченных на продажу разом (владелец 2026-12-28); null — обычная продажа */
  let vendorPage = {}, vendorNames = {}, vendorTip = null, vendorQty = 0; /* vendorQty: сколько штук открытого стака продать; 0 — весь стак */
  const MF_PER_PAGE = 10;
  function vendorFit(box) {
    const f = (box || vendorDialog) && (box || vendorDialog).querySelector('.az-mf-wrap'); if (!f) return;
    const sc = Math.max(0.6, Math.min(1.5, (window.innerWidth - 8) / 352, (window.innerHeight - 24 - (vendorDialog.classList.contains('az-with-nav') ? $('bnav').getBoundingClientRect().height : 0)) / 488));
    f.style.setProperty('--mf', sc);
  }
  /* Витрина под героя: на каждый вид брони и оружия две лучшие вещи по уровню и следующая, до которой он ещё не дорос. */
  function vendorGoods(hero) {
    const level = hLevel('me'), kinds = {}, power = function (i) { return itemDps(i) || i.armorFlat || 0; };
    gearItems.forEach(function (i) {
      if (!(VENDOR_PRICES.items[i.id] > 0) || !canEquipQuestGear(hero, i)) return; /* не vendorItemPrice: он ищет еду по всем вещам игры, а здесь их тысячи */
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
  function vendorBetter(hero, item) { return !!item.slot && gearBetterKeys(hero, item).length > 0 && !gearBeaten(hero, item); }
  /* Витрина после отбора: то, что лучше надетого, — первым, остальное в прежнем порядке. */
  function vendorPicked(hero, goods) {
    const level = hLevel('me'), f = vendorFilter;
    return goods.filter(function (i) { return (!f.wear || (i.requiredLevel || 1) <= level) && (!f.slot || i.slot === f.slot); })
      .map(function (i) { return { item: i, better: vendorBetter(hero, i) }; }).filter(function (x) { return !f.better || x.better; })
      .sort(function (x, y) { return y.better - x.better; });
  }
  function gearSlotName(slot) { return GEAR_SLOTS.find(function (pair) { return pair[0].replace(/\d$/, '') === slot; })[1]; }
  /* Ячейки, для которых у торговца есть вещи этому герою; выбранной у другого героя может не быть — тогда снова все. */
  function vendorSlots(goods) {
    const slots = VENDOR_SLOTS.filter(function (slot) { return goods.some(function (i) { return i.slot === slot; }); });
    if (slots.indexOf(vendorFilter.slot) === -1) vendorFilter.slot = '';
    return slots.map(function (slot) { return [slot, gearSlotName(slot)]; });
  }
  function vendorStock(hero) {
    if (vendorTab === 'equipment') return vendorPicked(hero, vendorGoods(hero)).map(function (x) { const item = x.item; return { key: 'i' + item.id, item: item, better: x.better, name: item.name, color: item.color, price: vendorItemPrice(item.id), icon: azGearSlotIcon(item), act: 'buy' }; });
    if (vendorTab === 'food') {
      return ['health', 'mana'].flatMap(function (kind) { return mealGoods(kind).filter(function (i) { return i.buy; }).slice(-2).reverse(); }).map(function (item) { return { key: 'i' + item.id, item: item, name: item.name, color: item.color, price: item.buy[1], count: item.buy[0], act: 'buy' }; })
        .concat([1, 10, 50].map(function (q) { return { key: 's' + q, stones: q, name: (q === 1 ? 'Камень призыва' : 'Камни призыва ×' + q), color: '#1eff00', price: VENDOR_PRICES.stone * q, count: q, act: 'stones' }; }));
    }
    if (vendorTab === 'buyback') return buybackList(hero).map(function (sold) { const item = gearItems.find(function (i) { return i.id === sold.id; }); return { key: 'o' + sold.id + ':' + sold.no, item: item, sold: sold, name: item.name, color: item.color, price: sold.price, icon: azGearSlotIcon(item), count: sold.count, act: 'buyback' }; });
    if (vendorTab === 'repair') return repairList(hero).map(function (x) { return { key: 'w' + x.item.id, item: x.item, repair: x, name: x.item.name, color: x.item.color, price: x.price, icon: azGearSlotIcon(x.item), act: 'repair' }; });
    return gearItems.filter(function (i) { return i.price > 0 && bagItemCount(hero, i) > 0; })
      .map(function (item) { return { key: 'b' + item.id, item: item, name: item.name, color: item.color, price: item.price, icon: azGearSlotIcon(item), count: bagItemCount(hero, item), act: 'sell' }; });
  }
  function vendorTipHtml(hero, row) {
    const item = row.item, lv = hLevel('me'), out = ['<b style="color:' + esc(row.color) + '">' + esc(row.name) + '</b>'];
    if (!item) { out.push('<span>Призыв героя в таверне.</span>', '<span class="g">Количество: ' + row.stones + '</span>'); return out.join(''); }
    const material = { cloth: 'Ткань', leather: 'Кожа', mail: 'Кольчуга', plate: 'Латы' }[item.armorType], weapon = item.weaponType && B.WEAPON_TYPES ? B.WEAPON_TYPES[item.weaponType] : '';
    const key = gearDefaultKey(hero, item), worn = gearItemIn(hero, key), bare = !!key && !worn && gearKeyFree(hero, key); /* SLOT-01: вещь в ячейке, куда ляжет покупка; bare — ячейка пуста */
    const binds = gearBindLine(hero, item); if (binds) out.push('<span>' + binds + '</span>');
    if (item.classic) for (const pair of questLootLines(hero, item)) out.push('<span' + (pair[1] === 'r' ? ' class="r"' : pair[1] ? ' class="' + pair[1] + '"' : '') + '>' + esc(pair[0]) + '</span>'); /* LOOT-01 */
    else {
    out.push('<span class="row"><span>' + esc(item.label) + '</span><span>' + esc(material || weapon || '') + '</span></span>');
    if (item.armorFlat) out.push('<span>Броня: ' + item.armorFlat + '</span>');
    for (const pair of [['stamina','Выносливость'],['strength','Сила'],['agility','Ловкость'],['intellect','Интеллект']]) if (item[pair[0]]) out.push('<span>+' + item[pair[0]] + ' ' + pair[1] + '</span>');
    if (item.requiredLevel) out.push('<span' + (item.requiredLevel > lv ? ' class="r"' : '') + '>Требуется уровень ' + item.requiredLevel + '</span>');
    if (!canEquipQuestGear(hero, item)) out.push('<span class="r">Не для вашего класса</span>');
    }
    const wear = row.act !== 'buy' && gearWearLine(hero, item); if (wear) out.push('<span' + (wear[1] ? ' class="r"' : '') + '>' + wear[0] + '</span>');
    const why = gearMarkLine(hero, item, row.mark); if (why) out.push('<span class="' + why[1] + '">' + esc(why[0]) + '</span>');
    if (row.act === 'buy' && (bare || worn && worn.id !== item.id)) {
      const diff = gearDiff(item, worn || {}).map(function (d) { return '<span class="' + (d.up ? 'g' : 'r') + '">' + esc(d.label + ' ' + d.value) + '</span>'; }).join('');
      out.push('<span class="cmp">' + (bare ? 'Сейчас ячейка пуста:' : 'Вместо «' + esc(worn.name) + '»:') + '</span>' + (diff || '<span>без разницы</span>'));
    }
    if (row.act === 'sell') out.push('<span class="g">В сумке: ' + row.count + '</span>');
    return out.join('');
  }
  function sellQty(row) { return vendorQty >= 1 && vendorQty <= row.count ? vendorQty : row.count; }
  /* Продажа и выкуп: сохранить и показать итог. */
  function vendorTraded(done, sound) {
    uiSound(sound || 'coins');
    const saved = save() === true; vendorSavePending = !saved; renderHead(); vendorTip = null;
    vendorRender(done + (saved ? '' : ' · Не удалось сохранить. Не закрывайте вкладку.'));
  }
  function vendorSellJunk(hero) {
    const sold = sellJunk(hero); if (sold.count) vendorTraded('Хлам продан, вещей: ' + sold.count );
  }
  /* Отмеченное продаётся целыми стопками, дешёвое первым: в выкупе остаётся самое дорогое, как у хлама. */
  function vendorSellMany(hero, rows) {
    const sold = rows.slice().sort(function (a, b) { return a.price * a.count - b.price * b.count; }).filter(function (r) { return sellInventoryItem(hero, r.item.id, r.count); });
    vendorMany = null; if (sold.length) vendorTraded('Продано вещей: ' + sold.reduce(function (sum, r) { return sum + r.count; }, 0));
  }
  function vendorAct(hero, row) {
    let result, done;
    if (row.act === 'repair') { if (repairGear(hero, [row.repair])) vendorTraded('Починено: ' + row.name, 'repair'); return; }
    if (row.act === 'buy') { result = buyVendorItem(hero, row.item.id); done = 'Куплено: ' + row.name; }
    else if (row.act === 'stones') { result = buyVendorStones(hero, row.stones); done = 'Куплено камней: ' + row.stones; }
    else {
      const sell = row.act === 'sell';
      if (!(sell ? sellInventoryItem(hero, row.item.id, sellQty(row)) : buyBackItem(hero, row.sold))) return;
      vendorTraded((sell ? 'Продано: ' : 'Выкуплено: ') + row.name); return;
    }
    /* Владелец 2026-12-09: после покупки окошко товара закрывается, как после продажи. */
    if (result.ok) { vendorTip = null; uiSound('coins'); thingSound(row.item, 'put'); }
    renderHead(); vendorRender((result.ok ? done : '') + result.message);
  }
  function vendorRender(message) {
    if (!S.hero) return;
    const fresh = vendorSaleRender(message); let tipY = 0;
    const hero = S.hero, F = ELITE_FRAME, frame = fresh.querySelector('.az-mf'), grid = frame.querySelector('.az-mf-items');
    const rows = vendorStock(hero), perPage = vendorTab === 'buyback' ? BUYBACK_SLOTS : MF_PER_PAGE, pages = Math.max(1, Math.ceil(rows.length / perPage)), page = vendorPage[vendorTab] = Math.max(0, Math.min(pages - 1, vendorPage[vendorTab] || 0));
    rows.slice(page * perPage, page * perPage + perPage).forEach(function (row, n) {
      const x = 24 + (n % 2) * 165, y = 80 + Math.floor(n / 2) * 52, item = row.item, red = item && (item.requiredLevel > hLevel('me') || !vendorUsable(hero, item)) && row.act === 'buy', need = item && item.requiredLevel > 1 ? item.requiredLevel : 0;
      const spoilt = row.act === 'repair' && gearBroken(hero, item), mark = row.mark = row.act === 'repair' ? '' : row.better ? 'up' : gearMark(hero, item); /* только у видимых вещей */
      const cell = document.createElement('label'); /* касание названия и цены — касание ячейки */ cell.className = 'az-mf-item'; cell.dataset.goods = row.key; cell.style.left = x + 'px'; cell.style.top = y + 'px';
      const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'az-mf-slot' + (red || spoilt ? ' red' : ''); btn.setAttribute('aria-pressed', String(vendorMany ? vendorMany.indexOf(row.key) !== -1 : vendorTip === row.key));
      btn.setAttribute('aria-label', row.name + ', ' + moneyTxt(row.price) + (need ? ', требуется уровень ' + need : '') + (GEAR_MARK[mark] || '') + (red ? ', нельзя надеть' : spoilt ? ', сломано' : ''));
      btn.innerHTML = row.item && row.item.icon ? azItemIconHtml(row.item) : row.icon ? '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="' + row.icon + '" fill="currentColor" stroke="#c9ab79"/></svg>' : '<span class="az-mf-gem" aria-hidden="true">' + gameIcon('stone') + '</span>';
      if (row.count > 1) btn.insertAdjacentHTML('beforeend', '<i class="az-mf-cnt">' + row.count + '</i>');
      if (need) btn.insertAdjacentHTML('beforeend', '<i class="az-mf-lvl">ур. ' + need + '</i>');
      btn.insertAdjacentHTML('beforeend', gearMarkHtml(mark));
      btn.onclick = vendorMany ? function () { vendorMany = vendorMany.indexOf(row.key) === -1 ? vendorMany.concat(row.key) : vendorMany.filter(function (k) { return k !== row.key; }); vendorRender(''); } : function () { vendorTip = vendorTip === row.key ? null : row.key; vendorQty = 0; vendorRender(''); };
      cell.innerHTML = '<span class="az-mf-name" style="color:' + esc(row.color) + '">' + esc(row.name) + '</span><span class="az-mf-price">' + moneyHtml(row.price) + '</span>';
      cell.prepend(btn); grid.append(cell);
      if (vendorNames[row.name]) cell.querySelector('.az-mf-name').style.fontSize = vendorNames[row.name];
      if (vendorTip === row.key) {
        const tip = document.createElement('div'); tip.className = 'az-mf-tip ui-tip'; tip.dataset.tip = row.key; tip.setAttribute('role', 'dialog'); tip.setAttribute('aria-label', row.name);
        tip.innerHTML = vendorTipHtml(hero, row);
        const go = gearButton('', function () { vendorAct(hero, row); }); go.className = 'btn az-mf-btn';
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
        go.innerHTML = (row.act === 'sell' ? 'Продать' + (qty > 1 ? ' ' + qty + ' шт.' : '') + ' за ' : row.act === 'repair' ? 'Починить за ' : row.act === 'buyback' ? 'Выкупить за ' : 'Купить' + (row.count > 1 && row.act === 'buy' ? ' ' + row.count + ' шт.' : '') + ' за ') + moneyHtml(row.price * qty);
        go.disabled = vendorSavePending || (row.act !== 'sell' && S.money < row.price) || (row.act === 'buy' && !vendorUsable(hero, item));
        tip.append(go);
        tip.style.left = (n % 2 ? 10 : 156) + 'px'; frame.append(tip); tipY = y;
      }
    });
    if (!rows.length) grid.innerHTML = '<p class="az-mf-empty">' + (vendorTab === 'sale' ? 'Продать нечего' : vendorTab === 'repair' ? 'Все вещи целы' : vendorTab === 'equipment' && vendorFilter.better ? 'Лучше надетого нет' : 'Пусто') + '</p>';
    const pg = frame.querySelector('.az-mf-page');
    const prev = gearButton('', function () { vendorPage[vendorTab] = page - 1; vendorTip = null; vendorRender(''); MOTION.turn(vendorDialog.querySelector('.az-mf-items')); }), next = gearButton('', function () { vendorPage[vendorTab] = page + 1; vendorTip = null; vendorRender(''); MOTION.turn(vendorDialog.querySelector('.az-mf-items')); });
    prev.className = 'az-mf-pbtn prev'; next.className = 'az-mf-pbtn next'; prev.disabled = page <= 0; next.disabled = page >= pages - 1; prev.setAttribute('aria-label', 'Назад'); next.setAttribute('aria-label', 'Вперёд');
    prev.style.backgroundImage = 'url(' + (prev.disabled ? F.pagePrevOff : F.pagePrev) + '),url(' + F.pageBg + ')'; next.style.backgroundImage = 'url(' + (next.disabled ? F.pageNextOff : F.pageNext) + '),url(' + F.pageBg + ')';
    const pt = document.createElement('span'); pt.className = 'az-mf-ptext'; pt.textContent = 'Страница ' + (page + 1) + ' из ' + pages;
    const pl = document.createElement('span'), nl = document.createElement('span'); pl.className = 'az-mf-plabel l'; nl.className = 'az-mf-plabel r'; pl.textContent = 'Назад'; nl.textContent = 'Вперёд';
    if (vendorTab !== 'buyback') pg.append(prev, pl, pt, nl, next); /* выкуп 1.12 — одна страница на все 12 ячеек */
    if (vendorTab === 'equipment' && !vendorSavePending) frame.querySelector('.az-mf-hint').replaceWith(vendorFilterRow(hero));
    const junk = vendorTab === 'sale' && !vendorSavePending ? junkItems(hero) : [];
    if (vendorTab === 'sale' && rows.length && !vendorSavePending) {
      const bar = document.createElement('div'), picked = vendorMany ? rows.filter(function (r) { return vendorMany.indexOf(r.key) !== -1; }) : [];
      const pick = gearButton(vendorMany ? 'Отмена' : 'Выбрать', function () { vendorMany = vendorMany ? null : []; vendorTip = null; vendorRender(''); }); pick.className = 'btn az-mf-btn'; pick.dataset.many = '';
      bar.className = 'az-mf-sale';
      if (vendorMany) {
        const go = gearButton('', function () { vendorSellMany(hero, picked); }); go.className = 'btn az-mf-btn az-mf-many'; go.disabled = !picked.length;
        go.innerHTML = picked.length ? 'Продать выбранное за ' + moneyHtml(picked.reduce(function (sum, r) { return sum + r.price * r.count; }, 0)) : 'Отметь вещи на продажу'; bar.append(go);
      } else if (junk.length) {
      const all = gearButton('', function () { vendorSellJunk(hero); }); all.className = 'btn az-mf-btn az-mf-junk';
      all.innerHTML = 'Продать весь хлам за ' + moneyHtml(junk.reduce(function (sum, j) { return sum + j.price; }, 0)); bar.append(all);
      }
      bar.append(pick); frame.querySelector('.az-mf-hint').replaceWith(bar);
    }
    if (vendorTab === 'repair' && rows.length && !vendorSavePending) { /* «Починить все вещи» 1.12 — внизу, где у продажи хлам */
      const bar = document.createElement('div'), list = rows.map(function (r) { return r.repair; }), cost = list.reduce(function (sum, x) { return sum + x.price; }, 0);
      const all = gearButton('', function () { if (repairGear(hero, list)) vendorTraded('Все вещи починены', 'repair'); }); all.className = 'btn az-mf-btn az-mf-junk'; all.dataset.repairAll = '';
      all.innerHTML = 'Починить все вещи за ' + moneyHtml(cost); all.disabled = S.money < cost; bar.className = 'az-mf-sale'; bar.append(all); frame.querySelector('.az-mf-hint').replaceWith(bar);
    }
    if (vendorSavePending) {
      const warn = frame.querySelector('.az-mf-hint'); warn.setAttribute('role', 'alert'); warn.textContent = 'Есть несохранённая операция. Торговля приостановлена.';
      const retry = gearButton('Повторить сохранение', function () { const ok = retryVendorSave(); vendorRender(ok ? 'Прогресс сохранён. Торговля доступна.' : 'Сохранение не удалось. Операция не повторялась.'); }); retry.className = 'btn az-mf-btn az-mf-retry'; frame.append(retry);
      frame.querySelectorAll('.az-mf-tip .az-mf-btn').forEach(function (b) { b.disabled = true; });
    }
    vendorFit(fresh); MOTION.patch(vendorDialog.firstChild, fresh);
    /* Длинное название Classic: шрифт меньше, пока строки не влезут в поле. Размер помнится, чтобы не мерить каждую отрисовку. */
    const names = [...vendorDialog.querySelectorAll('.az-mf-name')].filter(function (nm) { return !(nm.textContent in vendorNames); }), fonts = document.fonts.status === 'loaded';
    let long = names; for (let px = 10; px >= 8 && long.length; px--) { long = long.filter(function (nm) { return nm.scrollHeight > nm.clientHeight; }); long.forEach(function (nm) { nm.style.fontSize = px + 'px'; }); }
    if (fonts) names.forEach(function (nm) { vendorNames[nm.textContent] = nm.style.fontSize; });
    const tip = vendorDialog.querySelector('.az-mf-tip'); if (tip) tip.style.top = Math.max(4, Math.min(tipY, 484 - tip.offsetHeight)) + 'px'; /* рядом с ячейкой; кнопка внизу подсказки — в пределах окна (488) */
  }
  /* Строка отбора — на месте подсказки под страницами: список из десяти вещей не сокращается. */
  function vendorFilterRow(hero) {
    const row = document.createElement('div'), f = vendorFilter; row.className = 'az-mf-filter'; row.setAttribute('role', 'group'); row.setAttribute('aria-label', 'Отбор снаряжения');
    const check = function (key, html) { return '<label><input type="checkbox" data-vendor-filter="' + key + '"' + (f[key] ? ' checked' : '') + '><span>' + html + '</span></label>'; };
    const slots = vendorSlots(vendorGoods(hero));
    row.innerHTML = check('wear', 'Могу носить') + check('better', gearMarkHtml('up') + ' Лучше надетого') +
      '<select data-vendor-filter="slot" aria-label="Ячейка"><option value="">Все ячейки</option>' + slots.map(function (s) { return '<option value="' + s[0] + '"' + (f.slot === s[0] ? ' selected' : '') + '>' + s[1] + '</option>'; }).join('') + '</select>';
    row.onchange = function (ev) {
      const key = ev.target.dataset.vendorFilter; f[key] = key === 'slot' ? ev.target.value : ev.target.checked;
      vendorPage.equipment = 0; vendorTip = null; vendorRender(''); vendorDialog.querySelector('[data-vendor-filter="' + key + '"]').focus({ preventScroll: true });
    };
    return row;
  }
  /* Кто торгует: поле sellers города в файле зоны (src/quests/zones) — оружейник или бронник и трактирщик или бакалейщик, что стоят там в Classic
     (creature_template и locales_creature VMaNGOS). Где такого нет, провизию продаёт просто «Торговец». */
  function vendorSeller() {
    const at = PLACES[S.hero.at];
    return at && at.sellers && at.sellers[vendorTab === 'food' ? 'food' : 'gear'] || 'Торговец';
  }
  function vendorSaleRender(message){
    /* Каркас окна; вкладки Снаряжение/Провизия/Продажа/Выкуп под рамкой, как вкладки «Торговец»/«Выкуп» в WoW. Продажа — vendorAct (vendorSavePending=!saved). */
    const F=ELITE_FRAME,seller=vendorSeller(),next=document.createElement('div');vendorDialog.setAttribute('aria-label',seller);
    next.innerHTML='<div class="az-mf-wrap"><div class="az-mf"><span class="az-mf-portrait" aria-hidden="true">' + gameIcon('coins') + '</span><strong class="az-mf-title">'+esc(seller)+'</strong><p class="az-mf-status" role="status"></p><div class="az-mf-items"></div><div class="az-mf-page"></div><p class="az-mf-hint"></p><span class="az-mf-left"></span><span class="az-mf-money"></span><div class="az-mf-tabs" role="tablist" aria-label="Раздел торговца"></div></div></div>';
    const frame=next.querySelector('.az-mf');
    frame.style.backgroundImage='url('+F.mfTL+'),url('+F.mfTR+'),url('+F.mfBL+'),url('+F.mfBR+')';
    const close=gearButton('',()=>vendorDialog.close());close.className='az-mf-close';close.setAttribute('aria-label','Закрыть');close.style.backgroundImage='url('+F.close+')';frame.append(close);
    frame.querySelector('.az-mf-status').textContent=message||(gearRole()?'Стрелки: '+gearRoleName(gearRole()):'');
    frame.querySelector('.az-mf-left').textContent='Камни призыва: '+(tavOf()?.st||0);
    frame.querySelector('.az-mf-money').innerHTML=moneyHtml(S.money);
    /* Кнопка ремонта 1.12 (наковальня): открывает изношенные вещи с ценой; всё цело — серая, как в Classic. */
    const fix=gearButton('',function(){uiSound('sheetTab');vendorTab='repair';vendorTip=null;vendorMany=null;vendorRender('');MOTION.turn(vendorDialog.querySelector('.az-mf-items'));}),spoilt=repairList(S.hero).length;
    fix.className='az-mf-repair';fix.disabled=!spoilt&&vendorTab!=='repair';fix.setAttribute('aria-label',spoilt?'Починка вещей':'Починка вещей: всё цело');fix.setAttribute('aria-pressed',String(vendorTab==='repair'));fix.style.backgroundImage='url('+F.repairAll+')';frame.append(fix);
    const tabs=frame.querySelector('.az-mf-tabs'); /* высота вкладки 32, но рамка текстуры кончается выше: внутри неактивной 2–23,7, активной 0–25,7 — поля .az-mf-tab ставят надпись посередине, у активной на 1 ниже */
    for(const entry of [['equipment','Снаряжение'],['food','Провизия'],['sale','Продажа'],['buyback','Выкуп']]){
      const b=gearButton(entry[1],function(){uiSound('sheetTab');vendorTab=entry[0];vendorTip=null;vendorMany=null;vendorRender('');MOTION.turn(vendorDialog.querySelector('.az-mf-items'));});b.className='az-mf-tab';b.id='vendor-tab-'+entry[0];b.setAttribute('role','tab');b.setAttribute('aria-selected',String(vendorTab===entry[0]));
      b.style.backgroundImage='url('+(vendorTab===entry[0]?F.tabOn:F.tabOff)+')';tabs.append(b);
    }
    if(!document.getElementById('az-mf-css')){const css=document.createElement('style');css.id='az-mf-css';css.textContent=
      'dialog.az-mf-dialog{padding:0;border:0;background:transparent;overflow:visible;max-width:none;max-height:none;margin:auto}dialog.az-mf-dialog::backdrop{background:#000a}'+
      '.az-mf-wrap{--mf:1;width:calc(352px*var(--mf));height:calc(488px*var(--mf));overflow:clip}.az-mf{position:relative;width:384px;height:512px;transform:scale(var(--mf));transform-origin:0 0;margin-left:-6px;margin-top:-2px;background-repeat:no-repeat;background-position:0 0,256px 0,0 256px,256px 256px;background-size:256px 256px,128px 256px,256px 256px,128px 256px;font:12px/1.15 var(--ui-text);color:#fff}'+
      '.az-mf-portrait{position:absolute;left:9px;top:8px;width:56px;height:56px;border-radius:50%;overflow:hidden;background:#000}.az-mf-portrait img{width:100%;height:100%}'+
      '.az-mf-title{position:absolute;left:74px;right:62px;top:14px;height:19px;font:400 16px/19px var(--ui-title);text-align:center;color:#ffd100;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'+
      '.az-mf-close{position:absolute;left:324px;top:8px;width:32px;height:32px;padding:0;border:0;background:transparent center/contain no-repeat;cursor:pointer}.az-mf-close::before{content:"";position:absolute;inset:-7px}'+
      '.az-mf-status{position:absolute;left:74px;right:88px;top:40px;height:26px;margin:0;display:flex;align-items:center;justify-content:center;text-align:center;color:#ffd100;font-size:11px}'+
      '.az-mf-item{position:absolute;width:153px;height:44px}.az-mf-item::before{content:"";position:absolute;left:-13px;top:-13px;width:64px;height:64px;background:var(--mf-slot) 0 0/64px 64px no-repeat;pointer-events:none}.az-mf-item::after{content:"";position:absolute;left:42px;top:-2px;width:128px;height:78px;background:var(--mf-label) 0 0/128px 78px no-repeat;pointer-events:none;z-index:0}'+
      '.az-mf-slot{position:absolute;left:0;top:0;width:37px;height:37px;padding:0;border:0;border-radius:3px;background:#0b0b0b;color:#c9ab79;display:grid;place-items:center;cursor:pointer;z-index:1}.az-mf-slot svg{width:80%;height:80%}.az-mf-slot.red{background:#5a0c0c;color:#ff6a6a}.az-mf-slot[aria-pressed=true]{box-shadow:0 0 0 2px #ffd100,0 0 8px #ffd100}.az-mf-gem{font-size:22px}.az-mf-cnt{position:absolute;right:2px;bottom:0;font:700 11px var(--ui-text);color:#fff;text-shadow:1px 1px 0 #000;font-style:normal}'+
      '.az-mf-lvl{position:absolute;left:0;top:0;padding:0 2px 1px;background:#000b;border-radius:3px 0 3px 0;font:700 10px/1.1 var(--ui-text);color:#fff;text-shadow:0 0 2px #000,1px 1px 0 #000,-1px -1px 0 #000}.az-mf-slot.red .az-mf-lvl{color:#ff8080}'+
      '.az-mf-filter{position:absolute;left:22px;top:373px;width:316px;display:flex;align-items:center;gap:8px;font-size:11px;z-index:1}.az-mf-filter label{display:flex;align-items:center;gap:4px;min-height:calc(44px/var(--mf));max-height:56px;color:#ffd100;cursor:pointer}.az-mf-filter label:first-child span{width:38px}.az-mf-filter label+label span{width:66px}.az-mf-filter input{width:24px;height:22px}.az-mf-filter select{flex:1;min-width:0;height:calc(44px/var(--mf));max-height:56px;font-size:12px}'+
      '.az-mf-name{position:absolute;left:47px;top:0;width:100px;height:28px;display:flex;align-items:center;font-size:11px;line-height:1.1;z-index:1;overflow:hidden}.az-mf-price{position:absolute;left:47px;top:31px;width:100px;height:13px;line-height:13px;z-index:1;font-size:11px;white-space:nowrap;overflow:hidden}.az-mf-price *{line-height:13px}.az-mf-price img{width:11px;height:11px;vertical-align:-1px}'+
      '.az-mf-empty{position:absolute;left:30px;right:50px;top:150px;text-align:center;color:#ffd100}'+
      '.az-mf-page{position:absolute;left:0;top:340px;width:384px;height:32px}.az-mf-pbtn{position:absolute;top:0;width:32px;height:32px;padding:0;border:0;background:center/32px no-repeat;cursor:pointer}.az-mf-pbtn::before,.az-mf-slot::before{content:"";position:absolute;inset:-9px}.az-mf-slot::before{inset:-4px -4px -10px}.az-mf-pbtn.prev{left:21px}.az-mf-pbtn.next{left:308px}.az-mf-plabel{position:absolute;top:9px;color:#ffd100}.az-mf-plabel.l{left:56px}.az-mf-plabel.r{right:79px}.az-mf-ptext{position:absolute;left:110px;width:140px;top:9px;text-align:center;color:#ffd100}'+
      '.az-mf-hint{position:absolute;left:28px;width:300px;top:382px;margin:0;color:#ccc;font-size:11px;text-align:center}.az-mf-left{position:absolute;left:22px;top:430px;width:152px;height:13px;line-height:13px;display:flex;align-items:center;font-size:11px;color:#fff;white-space:nowrap;overflow:hidden}.az-mf-money{position:absolute;left:191px;top:431px;width:143px;height:13px;line-height:13px;display:flex;align-items:center;justify-content:flex-end;font-size:11px;white-space:nowrap;overflow:hidden}.az-mf-money *{line-height:13px}.az-mf-money>span,.az-mf-price>span{display:inline-flex;align-items:center;gap:2px;margin-right:4px;height:13px}.az-mf-money>span:last-child,.az-mf-price>span:last-child{margin-right:0}.az-mf-money img,.az-mf-price img{vertical-align:0!important}.az-mf-money img{width:11px;height:11px;vertical-align:-1px}'+
      '.az-mf-tabs{position:absolute;left:12px;top:450px;display:flex}.az-mf-tab{min-width:84px;height:32px;margin-right:-14px;padding:2px 18px 8px;border:0;background:center top/100% 32px no-repeat;color:#ffd100;font-size:11px;cursor:pointer;white-space:nowrap}.az-mf-tab[aria-selected=true]{color:#fff;padding-top:4px}'+
      '.az-mf-tip{position:absolute;width:196px;z-index:5;box-sizing:border-box;padding:4px 7px;display:flex;flex-direction:column;gap:2px;border:5px solid transparent;border-image:var(--ui-panel) 48/13px/2px round;background:#090914f2;font-size:12px;max-height:480px;overflow-y:auto}.az-mf-tip>*{flex:none}.az-mf-tip b{font-size:14px;font-weight:400}.az-mf-tip .row{display:flex;justify-content:space-between;gap:8px}.az-mf-tip .g{color:#1eff00}.az-mf-tip .r{color:#ff2020}.az-mf-tip .n{color:#9d9d9d}.az-mf-tip .cmp{color:#ffd100;margin-top:4px}'+
      '.az-mf-btn{position:sticky;bottom:0;margin-top:6px;min-height:calc(44px/var(--mf));font-size:13px;white-space:nowrap}.az-mf-btn img{width:11px;height:11px}.az-mf-retry{position:absolute;left:110px;top:396px;z-index:6}.az-mf-sale{position:absolute;left:22px;width:316px;top:372px;height:56px;display:flex;justify-content:center;align-items:center;gap:4px}.az-mf-sale .az-mf-btn{position:static;margin:0;padding:0 6px}.az-mf-junk,.az-mf-many{flex:1;min-width:0}'+
      '.az-mf-qty{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px}.az-mf-qty button{flex:1;min-width:0;min-height:calc(44px/var(--mf));padding:0;font-size:13px}.az-mf-qn{order:-1;flex:1 0 100%;text-align:center;color:#fff}';
      document.head.append(css);}
    frame.style.setProperty('--mf-slot','url('+F.mfSlot+')');frame.style.setProperty('--mf-label','url('+F.mfLabel+')');return next;
  }
  window.AzerotGear={render:renderGearPanel};


