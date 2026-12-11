
  const V56_ITEM={id:2954,name:'Штаны Ночного Дозора',englishName:'Night Watch Pantaloons',slot:'legs',armor:39,stamina:9,intellect:8,source:'https://classicdb.ch/?item=2954'};
  function azGearTypeCount(n){const mod100=n%100,mod10=n%10;return n+' '+(mod100>=11&&mod100<=14?'типов':mod10===1?'тип':mod10>=2&&mod10<=4?'типа':'типов');}
  function azGearSlotIcon(i){return i.iconPath||({feet:'M8 4h11v13l7 4v6H5v-8h3z',chest:'M9 4 4 8l3 8 4-2v13h10V14l4 2 3-8-5-4-4 4h-6z',legs:'M7 5h18v22h-7l-2-13-2 13H7z',head:'M5 18v-5a11 11 0 0 1 22 0v5l-5 3v7l-6-3-6 3v-7z'})[i.slot]||'M5 5h22v22H5z';}
  function azGearStatRows(selected,other,on){
    return [['armorFlat','Броня'],['stamina','Выносливость'],['strength','Сила'],['agility','Ловкость'],['intellect','Интеллект']].map(([key,label])=>{const value=selected[key]||0,delta=on?null:value-(other?.[key]||0);return {key,label,value,delta};}).filter(row=>row.value||(!on&&row.delta));
  }
  /* SLOT-01: снятие, если вещь надета и запасной копии нет; иначе — надевание в ячейку по умолчанию (свободную или первую). */
  function azGearRemoving(hero,item){return gearWornKeys(hero,item).length>0&&!bagItemCount(hero,item);}
  function azGearPreview(item,key){const before=kStats('me'),hero=S.hero,previous=hero.gear;try{hero.gear=Object.assign({},previous);const worn=gearWornKeys(hero,item);if(azGearRemoving(hero,item))delete hero.gear[worn[worn.length-1]];else equipGear(hero,item,key||gearDefaultKey(hero,item));return {before,after:kStats('me')};}finally{hero.gear=previous;}}
  /* SLOT-01, D4: короткая строка характеристик под названием вещи в кукле. */
  function azGearShortStats(i){return [['armorFlat','брон.'],['stamina','вын.'],['strength','сил.'],['agility','лов.'],['intellect','инт.']].filter(([k])=>i[k]).map(([k,l])=>(k==='armorFlat'?'':'+')+i[k]+' '+l).join(' · ');}
  var azGearViews;
  function renderV56Gear(root,selected=null,onChange=null){
    if(!S.hero)return;azGearViews=azGearViews||new WeakMap();let views=azGearViews.get(S.hero);if(!views){views={};azGearViews.set(S.hero,views);}const key=root.closest('dialog')?'dungeon':'hero',state=views[key]||(views[key]={scroll:0,id:null});if(selected)state.id=selected.id;else selected=gearItems.find(i=>i.id===state.id&&S.hero.items?.[i.id])||null;
    renderV56GearLegacy(root,selected,onChange);renderWorldQuestBag(root);const inv=root.querySelector('.az573-inv'),detail=root.querySelector('.az573-inspect');if(!inv||!detail)return;
    if(!document.getElementById('az-gear-dock-style')){const style=document.createElement('style');style.id='az-gear-dock-style';style.textContent='.az-gear-dock{display:flex!important;flex-direction:column;gap:0!important;height:min(660px,74dvh);min-height:360px;overflow:hidden;min-width:0}.az-gear-scroll{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;overflow-anchor:none;padding:8px}.az-gear-footer{box-sizing:border-box;flex:0 0 252px;height:252px;padding:10px;border-top:1px solid #827151;background:#222a2d;color:#fff2dc;display:flex;flex-direction:column;gap:6px;min-width:0}.az-gear-title{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-height:24px}.az-gear-table{width:100%;border-collapse:collapse;font-size:13px;line-height:1.35;font-variant-numeric:tabular-nums}.az-gear-table th,.az-gear-table td{text-align:right;padding:2px 4px}.az-gear-table th:first-child,.az-gear-table td:first-child{text-align:left}.az-gear-actions{display:flex;gap:8px;margin-top:auto}.az-gear-actions button{min-height:44px;flex:1;white-space:normal}.az-gear-note{font-size:12px;line-height:1.2;margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}@media(min-width:760px),(max-height:500px){.az-gear-dock{flex-direction:row;height:360px;min-height:0}.az-gear-scroll{flex:1}.az-gear-footer{flex:0 0 300px;height:100%;border-top:0;border-left:1px solid #827151}}';document.head.append(style);}
    inv.classList.add('az-gear-dock');const scroll=document.createElement('div');scroll.className='az-gear-scroll';Array.from(inv.children).filter(n=>n!==detail).forEach(n=>scroll.append(n));detail.remove();const footer=document.createElement('section');footer.className='az-gear-footer';footer.setAttribute('aria-label','Сравнение экипировки');inv.append(scroll,footer);scroll.scrollTop=state.scroll;scroll.addEventListener('scroll',()=>{state.scroll=scroll.scrollTop;},{passive:true});if(!selected){footer.textContent='Выбери предмет: здесь появятся изменения характеристик и кнопка действия.';return;}
    const title=document.createElement('strong');title.className='az-gear-title';title.textContent=selected.name;title.title=selected.name;footer.append(title);const buttons=Array.from(detail.querySelectorAll('.az-equip-action')),action=buttons[0];for(const b of buttons){b.remove();b.removeAttribute('aria-describedby');}const preview=azGearPreview(selected),table=document.createElement('table');table.className='az-gear-table';table.innerHTML='<thead><tr><th scope="col">При '+(azGearRemoving(S.hero,selected)?'снятии':'замене')+'</th><th scope="col">Сейчас</th><th scope="col">Станет</th><th scope="col">Разница</th></tr></thead>';const body=document.createElement('tbody');for(const [key,label]of [['hp','ХП'],['atk','Атака'],['heal','Лечение'],['mana','Мана'],['armor','Броня, %']]){if(key==='heal'&&preview.before.role!=='heal')continue;if(key==='mana'&&!preview.before.mana&&!preview.after.mana)continue;const value=x=>key==='armor'?Math.round(x.unit.armor*1000)/10:Math.round(x[key]||0),a=value(preview.before),b=value(preview.after),delta=Math.round((b-a)*10)/10,tr=document.createElement('tr');tr.innerHTML='<th scope="row">'+label+'</th><td>'+a+'</td><td>'+b+'</td><td>'+ (delta>0?'+':'')+delta+'</td>';tr.lastElementChild.style.color=delta>0?'#9fe3aa':delta<0?'#ffaaa0':'inherit';body.append(tr);}table.append(body);footer.append(table);
    const note=document.createElement('p');note.className='az-gear-note';note.textContent=action?.disabled?(action.title||'Предмет пока нельзя надеть. Подробности — в описании.'):'Прогноз на начало боя; смена вещи не лечит.';note.title=note.textContent;footer.append(note);const actions=document.createElement('div');actions.className='az-gear-actions';const more=gearButton('Подробнее',()=>{const dialog=document.createElement('dialog');dialog.className='az-sheet';dialog.setAttribute('aria-label',selected.name);dialog.style.cssText='width:min(540px,94vw);max-height:85dvh;overflow:auto';const copy=detail.cloneNode(true);copy.removeAttribute('aria-live');copy.style.cssText='height:auto;max-height:none;overflow:visible';copy.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'));dialog.append(gearButton('Закрыть',()=>dialog.close()),copy);dialog.addEventListener('close',()=>{dialog.remove();more.focus({preventScroll:true});},{once:true});document.body.append(dialog);dialog.showModal();});actions.append(more);actions.append(...buttons);if(buttons.length>2)actions.style.flexWrap='wrap';footer.append(actions);
  }
  function renderV56GearLegacy(root,selected=null,onChange=null){
    const h=S.hero;if(!h)return;
    const stats=equipmentStats('me'),stat=$('v572-armor');if(stat){stat.textContent=(stats.armorFlat||0)?'+'+stats.armorFlat+' к броне':'0 к броне';stat.className=stats.armorFlat?'az573-up':'';}
    const worn=i=>gearWornKeys(h,i).length>0&&inventoryCount(h.items,i.id)>0;
    const icons={57001:'M9 4 4 8l3 8 4-2v13h10V14l4 2 3-8-5-4-4 4h-6z',2954:'M7 5h18v22h-7l-2-13-2 13H7z'};
    root.innerHTML='<div class="az573-inv"><section><h3>Экипировка</h3><div class="az573-equip"></div></section><section><h3>Сумка <small class="az573-count"></small></h3><div class="az573-bag"></div></section><div class="az573-inspect" aria-live="polite"></div></div>';
    const equip=root.querySelector('.az573-equip'),bag=root.querySelector('.az573-bag'),detail=root.querySelector('.az573-inspect');
    const inventory=gearItems.filter(i=>bagItemCount(h,i)>0);root.querySelector('.az573-count').textContent=azGearTypeCount(inventory.length)+' · '+inventory.reduce((sum,i)=>sum+bagItemCount(h,i),0)+' шт.';
    function tile(parent,i,label){const cell=document.createElement('div');const button=gearButton('',()=>renderV56Gear(root,i,onChange));button.className='az573-cell';button.dataset.gearSlot=parent===equip?label[0]:i?gearSlotKeysFor(i).join(' ')||i.slot||'':'';button.disabled=!i;const text=Array.isArray(label)?label[1]:label;button.setAttribute('aria-label',i?text+': '+i.name:text+' — пусто');if(i){button.style.setProperty('--item',i.color);button.innerHTML=azItemIconHtml(i);button.setAttribute('aria-pressed',String(selected===i));}else button.textContent='·';cell.append(button);if(parent===bag&&i){const count=document.createElement('small');count.textContent='×'+bagItemCount(h,i);cell.append(count);button.setAttribute('aria-label',text+': '+i.name+', количество '+bagItemCount(h,i));}if(parent===equip){const cap=document.createElement('small');cap.textContent=label[2];cell.append(cap);if(i){button.dataset.itemName=i.name;button.dataset.itemStats=azGearShortStats(i);}}parent.append(cell);}
    for(const [key,cap] of GEAR_SLOTS){const n=/[12]$/.test(key)?' '+key.slice(-1):'';tile(equip,gearItemIn(h,key),[key,cap+n,cap]);}
    for(let n=0;n<Math.max(12,Math.ceil(inventory.length/6)*6);n++)tile(bag,inventory[n],'Ячейка '+(n+1));
    if(!selected){detail.textContent='Выбери предмет, чтобы сравнить характеристики.';return;}
    detail.style.cssText='height:auto;max-height:none;overflow:visible;min-width:0;overflow-wrap:anywhere';
    root.querySelector('.az573-inv').prepend(detail);
    const on=azGearRemoving(h,selected),other=gearItemIn(h,gearDefaultKey(h,selected));const name=document.createElement('strong');name.textContent=selected.name;name.style.color=selected.color;detail.append(name,' · '+selected.label,document.createElement('br'));
    for(const row of azGearStatRows(selected,other,on)){
      const line=document.createElement('div');line.className='az-item-stat';line.style.cssText='display:block;color:#efdfc0;line-height:1.5';line.textContent=row.label+' '+(row.value>0?'+':'')+row.value;
      if(row.delta!==null&&row.delta!==0){const comparison=document.createElement('small');comparison.className=row.delta>0?'az573-up':'az573-down';comparison.textContent=' · При замене: '+(row.delta>0?'+':'')+row.delta;line.append(comparison); }
      detail.append(line);
    }
    const materialKey=selected.armorType||selected.questProfile?.split(':')[0];
    const materialName={cloth:'Ткань',leather:'Кожа',mail:'Кольчуга',plate:'Латы'}[materialKey];
    const materialLine=document.createElement('p');materialLine.className='az-item-material';materialLine.textContent=selected.classic?questLootLines(h,selected)[0][0]:(materialName||'Материал не указан')+' · '+selected.label;detail.append(materialLine);
    if(selected.classic)for(const [line,cls] of questLootLines(h,selected).slice(1)){if(/^(Броня:|Требуется уровень|\+\d+ к (выносливости|силе|ловкости|интеллекту)$)/.test(line))continue;const node=document.createElement('p');node.className='az-item-extra';node.style.cssText='margin:2px 0;color:'+(cls==='r'?'#a32620':cls==='g'?'#1d7a2c':'inherit');node.textContent=line;detail.append(node);}
    const required=selected.requiredLevel||0;
    if(required)detail.append(document.createElement('br'),'Требуется уровень '+required);
    /* SLOT-01: «Снять» для надетой вещи; «Надеть» — в свободную ячейку, а если подходящие заняты — выбор, вместо какой вещи (владелец 2026-12-11). */
    const style='min-height:44px;padding:10px 20px;border:2px solid #c7a66b;border-radius:6px;background:#344638;color:#fff4db;font-weight:700;opacity:1;text-shadow:none';
    const commit=fn=>()=>{if(S.hero!==h||!inventoryCount(h.items,selected.id))return;if(!fn())return;const saved=save()===true;if(onChange)onChange(saved);else renderHero();};
    const make=(text,fn)=>{const b=gearButton(text,commit(fn));b.classList.add('az-equip-action');b.style.cssText=style;return b;};
    const wornKeys=gearWornKeys(h,selected),buttons=[];
    if(wornKeys.length)buttons.push(make('Снять',()=>unequipGear(h,wornKeys[wornKeys.length-1])));
    if(!on){
      const keys=gearEquipKeys(h,selected).filter(key=>!wornKeys.includes(key)),free=keys.find(key=>gearKeyFree(h,key));
      const hand={mainhand:'В правую руку',offhand:'В левую руку'};
      if(free||keys.length<2)buttons.push(make('Надеть',()=>equipGear(h,selected,free||keys[0])));
      else for(const key of keys){const old=gearItemIn(h,key),b=make((hand[key]||'Вместо')+(old?(hand[key]?' (вместо ':' «')+old.name+(hand[key]?')':'»'):''),()=>equipGear(h,selected,key));b.dataset.gearKey=key;buttons.push(b);}
      const action=buttons[buttons.length-1];
      const equipReasons=[];
      if(hLevel('me')<required)equipReasons.push('Требуется уровень '+required+'. Ваш уровень: '+hLevel('me')+'.');
      if(selected.kind&&selected.kind!=='gear')equipReasons.push('Это не снаряжение: предмет лежит в сумке, его можно продать торговцу.');
      else if(!canEquipQuestGear(h,selected)){equipReasons.push('Ваш класс не может носить этот предмет.');detail.append(document.createElement('br'),'Не подходит вашему классу.');}
      else if(!gearSlotReady(selected))equipReasons.push('Эту вещь пока нельзя надеть.');
      else if(!keys.length&&selected.slot==='offhand'&&selected.weaponType)equipReasons.push('Оружие в левой руке — после навыка «Бой двумя оружиями».');
      if(equipReasons.length){
        for(const b of buttons)if(b.textContent!=='Снять'){b.disabled=true;b.style.background='#383633';b.style.color='#ddd3c1';b.style.borderColor='#827967';}
        const reason=document.createElement('p');reason.className='az-equip-reason';reason.id='az-equip-reason';reason.style.cssText='color:#a32620;background:#fff0d5;padding:8px 10px;border-left:3px solid #a32620;text-align:left';reason.textContent=equipReasons.join(' ');detail.append(reason);
        action.setAttribute('aria-describedby',reason.id);action.title=reason.textContent;
      }
    }
    detail.append(document.createElement('br'),...buttons);
  }
  function gearButton(text,fn){const b=document.createElement('button');b.type='button';b.className='btn';b.textContent=text;b.onclick=fn;return b;}
  let vendorDialog;
  function vendorOpen(){
    if(!S.hero)return;
    if(!vendorDialog){vendorDialog=document.createElement('dialog');vendorDialog.className='az-mf-dialog';vendorDialog.setAttribute('aria-label','Торговец Златоземья');document.body.append(vendorDialog);
      /* Владелец 2026-12-09: тап вне окошка товара (и вне ячейки товара) закрывает окошко. */
      vendorDialog.addEventListener('click',function(ev){if(vendorTip!==null&&!(ev.target.closest&&ev.target.closest('.az-mf-tip,.az-mf-slot'))){vendorTip=null;vendorRender(vendorDialog.querySelector('.az-mf-status')?.textContent||'');}});
      window.addEventListener('resize',function(){if(vendorDialog.open)vendorFit();});}
    vendorRender('');if(!vendorDialog.open)vendorDialog.showModal();
  }
  var vendorSavePending = false;
  let vendorTab = 'equipment', vendorPick = null;
  const VENDOR_PRICES = { stone: 100, items: { 57001: 40, 1433: 120, 1427: 100 } };
  function vendorItemPrice(id) { if (Object.prototype.hasOwnProperty.call(VENDOR_PRICES.items, id)) return VENDOR_PRICES.items[id]; const item = gearItems.find(function (entry) { return entry.id === id && entry.vendorGear; }); return item && Number.isSafeInteger(item.vendorPrice) ? item.vendorPrice : 0; }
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
    if (!canEquipQuestGear(hero, item)) return vendorFailure('Этот предмет не подходит вашему классу.');
    if (!Number.isSafeInteger(S.money) || S.money < price) return vendorFailure('Недостаточно денег.');
    if (!addInventoryItem(hero, id, 1)) return vendorFailure('Не удалось добавить предмет в сумку.');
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
  let vendorPage = {}, vendorTip = null;
  const MF_PER_PAGE = 10;
  function vendorFit() {
    const f = vendorDialog && vendorDialog.querySelector('.az-mf-wrap'); if (!f) return;
    const sc = Math.max(0.6, Math.min(1.5, (window.innerWidth - 8) / 352, (window.innerHeight - 24) / 488));
    f.style.setProperty('--mf', sc);
  }
  function vendorStock(hero) {
    if (vendorTab === 'equipment') {
      const order = ['head','neck','shoulder','back','chest','wrist','hands','waist','legs','feet','finger','trinket','mainhand','offhand','ranged'];
      return gearItems.filter(function (entry) { return vendorItemPrice(entry.id) > 0 && canEquipQuestGear(hero, entry); }).sort(function (x, y) { return order.indexOf(x.slot) - order.indexOf(y.slot) || (x.requiredLevel || 1) - (y.requiredLevel || 1) || x.id - y.id; })
        .map(function (item) { return { key: 'i' + item.id, item: item, name: item.name, color: item.color, price: vendorItemPrice(item.id), icon: azGearSlotIcon(item), act: 'buy' }; });
    }
    if (vendorTab === 'stones') return [1, 10, 50].map(function (q) { return { key: 's' + q, stones: q, name: (q === 1 ? 'Камень призыва' : 'Камни призыва ×' + q), color: '#1eff00', price: VENDOR_PRICES.stone * q, count: q, act: 'stones' }; });
    return gearItems.filter(function (i) { return i.price > 0 && bagItemCount(hero, i) > 0; })
      .map(function (item) { return { key: 'b' + item.id, item: item, name: item.name, color: item.color, price: item.price, icon: azGearSlotIcon(item), count: bagItemCount(hero, item), act: 'sell' }; });
  }
  function vendorTipHtml(hero, row) {
    const item = row.item, lv = hLevel('me'), out = ['<b style="color:' + esc(row.color) + '">' + esc(row.name) + '</b>'];
    if (!item) { out.push('<span>Призыв героя в таверне.</span>', '<span class="g">Количество: ' + row.stones + '</span>'); return out.join(''); }
    const material = { cloth: 'Ткань', leather: 'Кожа', mail: 'Кольчуга', plate: 'Латы' }[item.armorType || (item.questProfile || '').split(':')[0]], weapon = item.weaponType && B.WEAPON_TYPES ? B.WEAPON_TYPES[item.weaponType] : '';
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
      const diff = [['armorFlat','Броня'],['stamina','Выносливость'],['strength','Сила'],['agility','Ловкость'],['intellect','Интеллект']].map(function (pair) { const d = (item[pair[0]] || 0) - (worn[pair[0]] || 0); return d ? '<span class="' + (d > 0 ? 'g' : 'r') + '">' + (d > 0 ? '+' : '') + d + ' ' + pair[1] + '</span>' : ''; }).join('');
      out.push('<span class="cmp">По сравнению с надетым «' + esc(worn.name) + '»:</span>' + (diff || '<span>без разницы</span>'));
    }
    if (row.act === 'sell') out.push('<span class="g">В сумке: ' + row.count + '</span>');
    return out.join('');
  }
  function vendorAct(hero, row) {
    let result, done;
    if (row.act === 'buy') { result = buyVendorItem(hero, row.item.id); done = 'Куплено: ' + row.name + '. '; }
    else if (row.act === 'stones') { result = buyVendorStones(hero, row.stones); done = 'Куплено камней: ' + row.stones + '. '; }
    else { if (!sellInventoryItem(hero, row.item.id)) return; const saved = save() === true; vendorSavePending = !saved; renderHead(); vendorTip = null; vendorRender('Продано: ' + row.name + (saved ? '' : ' · Не удалось сохранить. Не закрывайте вкладку.')); return; }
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
      const x = 24 + (n % 2) * 165, y = 80 + Math.floor(n / 2) * 52, item = row.item, red = item && (item.requiredLevel > hLevel('me') || !canEquipQuestGear(hero, item)) && row.act === 'buy';
      const cell = document.createElement('div'); cell.className = 'az-mf-item'; cell.style.left = x + 'px'; cell.style.top = y + 'px';
      const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'az-mf-slot' + (red ? ' red' : ''); btn.setAttribute('aria-pressed', String(vendorTip === row.key));
      btn.setAttribute('aria-label', row.name + ', ' + moneyTxt(row.price) + (red ? ', нельзя надеть' : ''));
      btn.innerHTML = row.item && row.item.icon ? azItemIconHtml(row.item) : row.icon ? '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="' + row.icon + '" fill="currentColor" stroke="#c9ab79"/></svg>' : '<span class="az-mf-gem" aria-hidden="true">💎</span>';
      if (row.count > 1) btn.insertAdjacentHTML('beforeend', '<i class="az-mf-cnt">' + row.count + '</i>');
      btn.onclick = function () { vendorTip = vendorTip === row.key ? null : row.key; vendorRender(''); };
      cell.innerHTML = '<span class="az-mf-name" style="color:' + esc(row.color) + '">' + esc(row.name) + '</span><span class="az-mf-price">' + moneyHtml(row.price) + '</span>';
      cell.prepend(btn); grid.append(cell);
      if (vendorTip === row.key) {
        const tip = document.createElement('div'); tip.className = 'az-mf-tip'; tip.setAttribute('role', 'dialog'); tip.setAttribute('aria-label', row.name);
        tip.innerHTML = vendorTipHtml(hero, row);
        const go = gearButton('', function () { vendorAct(hero, row); }); go.className = 'az-mf-btn';
        go.innerHTML = (row.act === 'sell' ? 'Продать за ' : 'Купить за ') + moneyHtml(row.price);
        go.disabled = vendorSavePending || (row.act !== 'sell' && S.money < row.price) || (row.act === 'buy' && !canEquipQuestGear(hero, item));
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
    vendorDialog.innerHTML='<div class="az-mf-wrap"><div class="az-mf"><span class="az-mf-portrait" aria-hidden="true">💰</span><strong class="az-mf-title">Торговец Златоземья</strong><p class="az-mf-status" role="status"></p><div class="az-mf-items"></div><div class="az-mf-page"></div><p class="az-mf-hint"></p><span class="az-mf-left"></span><span class="az-mf-money"></span><div class="az-mf-tabs" role="tablist" aria-label="Раздел торговца"></div></div></div>';
    const frame=vendorDialog.querySelector('.az-mf');
    frame.style.backgroundImage='url('+F.mfTL+'),url('+F.mfTR+'),url('+F.mfBL+'),url('+F.mfBR+')';
    const close=gearButton('',()=>vendorDialog.close());close.className='az-mf-close';close.setAttribute('aria-label','Закрыть');close.style.backgroundImage='url('+F.close+')';frame.append(close);
    frame.querySelector('.az-mf-status').textContent=message||'';
    frame.querySelector('.az-mf-hint').textContent=vendorTab==='sale'?'Нажми на вещь, чтобы продать.':'Нажми на товар: подробности и покупка.';
    frame.querySelector('.az-mf-left').textContent='Камни призыва: '+(tavOf()?.st||0);
    frame.querySelector('.az-mf-money').innerHTML=moneyHtml(S.money);
    const tabs=frame.querySelector('.az-mf-tabs');
    for(const entry of [['equipment','Экипировка'],['stones','Камни призыва'],['sale','Продажа']]){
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
      '.az-mf-btn{margin-top:6px;min-height:30px;padding:4px 8px;border:1px solid #d8b55a;border-radius:4px;background:linear-gradient(#8e1a12,#4a0905);color:#ffd100;font-size:12px;cursor:pointer}.az-mf-btn:disabled{filter:grayscale(1);opacity:.6;cursor:default}.az-mf-btn img{width:11px;height:11px}.az-mf-retry{position:absolute;left:110px;top:396px;z-index:6}';
      document.head.append(css);}
    frame.style.setProperty('--mf-slot','url('+F.mfSlot+')');frame.style.setProperty('--mf-label','url('+F.mfLabel+')');
  }
