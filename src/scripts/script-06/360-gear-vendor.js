
  const V56_ITEM={id:2954,name:'Штаны Ночного Дозора',englishName:'Night Watch Pantaloons',slot:'legs',armor:39,stamina:9,intellect:8,source:'https://classicdb.ch/?item=2954'};
  function azGearTypeCount(n){const mod100=n%100,mod10=n%10;return n+' '+(mod100>=11&&mod100<=14?'типов':mod10===1?'тип':mod10>=2&&mod10<=4?'типа':'типов');}
  function azGearSlotIcon(i){return i.iconPath||({feet:'M8 4h11v13l7 4v6H5v-8h3z',chest:'M9 4 4 8l3 8 4-2v13h10V14l4 2 3-8-5-4-4 4h-6z',legs:'M7 5h18v22h-7l-2-13-2 13H7z',head:'M5 18v-5a11 11 0 0 1 22 0v5l-5 3v7l-6-3-6 3v-7z'})[i.slot]||'M5 5h22v22H5z';}
  function azGearStatRows(selected,other,on){
    return [['armorFlat','Броня'],['stamina','Выносливость'],['strength','Сила'],['agility','Ловкость'],['intellect','Интеллект']].map(([key,label])=>{const value=selected[key]||0,delta=on?null:value-(other?.[key]||0);return {key,label,value,delta};}).filter(row=>row.value||(!on&&row.delta));
  }
  function azGearPreview(item){const before=kStats('me'),hero=S.hero,previous=hero.gear;try{hero.gear=Object.assign({},previous);if(hero.gear[item.slot]===item.id)delete hero.gear[item.slot];else hero.gear[item.slot]=item.id;return {before,after:kStats('me')};}finally{hero.gear=previous;}}
  var azGearViews;
  function renderV56Gear(root,selected=null,onChange=null){
    if(!S.hero)return;azGearViews=azGearViews||new WeakMap();let views=azGearViews.get(S.hero);if(!views){views={};azGearViews.set(S.hero,views);}const key=root.closest('dialog')?'dungeon':'hero',state=views[key]||(views[key]={scroll:0,id:null});if(selected)state.id=selected.id;else selected=gearItems.find(i=>i.id===state.id&&S.hero.items?.[i.id])||null;
    renderV56GearLegacy(root,selected,onChange);renderWorldQuestBag(root);const inv=root.querySelector('.az573-inv'),detail=root.querySelector('.az573-inspect');if(!inv||!detail)return;
    if(!document.getElementById('az-gear-dock-style')){const style=document.createElement('style');style.id='az-gear-dock-style';style.textContent='.az-gear-dock{display:flex!important;flex-direction:column;gap:0!important;height:min(660px,74dvh);min-height:360px;overflow:hidden;min-width:0}.az-gear-scroll{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;overflow-anchor:none;padding:8px}.az-gear-footer{box-sizing:border-box;flex:0 0 252px;height:252px;padding:10px;border-top:1px solid #827151;background:#222a2d;color:#fff2dc;display:flex;flex-direction:column;gap:6px;min-width:0}.az-gear-title{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-height:24px}.az-gear-table{width:100%;border-collapse:collapse;font-size:13px;line-height:1.35;font-variant-numeric:tabular-nums}.az-gear-table th,.az-gear-table td{text-align:right;padding:2px 4px}.az-gear-table th:first-child,.az-gear-table td:first-child{text-align:left}.az-gear-actions{display:flex;gap:8px;margin-top:auto}.az-gear-actions button{min-height:44px;flex:1;white-space:normal}.az-gear-note{font-size:12px;line-height:1.2;margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}@media(min-width:760px),(max-height:500px){.az-gear-dock{flex-direction:row;height:360px;min-height:0}.az-gear-scroll{flex:1}.az-gear-footer{flex:0 0 300px;height:100%;border-top:0;border-left:1px solid #827151}}';document.head.append(style);}
    inv.classList.add('az-gear-dock');const scroll=document.createElement('div');scroll.className='az-gear-scroll';Array.from(inv.children).filter(n=>n!==detail).forEach(n=>scroll.append(n));detail.remove();const footer=document.createElement('section');footer.className='az-gear-footer';footer.setAttribute('aria-label','Сравнение экипировки');inv.append(scroll,footer);scroll.scrollTop=state.scroll;scroll.addEventListener('scroll',()=>{state.scroll=scroll.scrollTop;},{passive:true});if(!selected){footer.textContent='Выбери предмет: здесь появятся изменения характеристик и кнопка действия.';return;}
    const title=document.createElement('strong');title.className='az-gear-title';title.textContent=selected.name;title.title=selected.name;footer.append(title);const action=detail.querySelector('.az-equip-action');if(action){action.remove();action.removeAttribute('aria-describedby');}const preview=azGearPreview(selected),table=document.createElement('table');table.className='az-gear-table';table.innerHTML='<thead><tr><th scope="col">При '+(S.hero.gear?.[selected.slot]===selected.id?'снятии':'замене')+'</th><th scope="col">Сейчас</th><th scope="col">Станет</th><th scope="col">Разница</th></tr></thead>';const body=document.createElement('tbody');for(const [key,label]of [['hp','ХП'],['atk','Атака'],['heal','Лечение'],['mana','Мана'],['armor','Броня, %']]){if(key==='heal'&&preview.before.role!=='heal')continue;if(key==='mana'&&!preview.before.mana&&!preview.after.mana)continue;const value=x=>key==='armor'?Math.round(x.unit.armor*1000)/10:Math.round(x[key]||0),a=value(preview.before),b=value(preview.after),delta=Math.round((b-a)*10)/10,tr=document.createElement('tr');tr.innerHTML='<th scope="row">'+label+'</th><td>'+a+'</td><td>'+b+'</td><td>'+ (delta>0?'+':'')+delta+'</td>';tr.lastElementChild.style.color=delta>0?'#9fe3aa':delta<0?'#ffaaa0':'inherit';body.append(tr);}table.append(body);footer.append(table);
    const note=document.createElement('p');note.className='az-gear-note';note.textContent=action?.disabled?(action.title||'Предмет пока нельзя надеть. Подробности — в описании.'):'Прогноз на начало боя; смена вещи не лечит.';note.title=note.textContent;footer.append(note);const actions=document.createElement('div');actions.className='az-gear-actions';const more=gearButton('Подробнее',()=>{const dialog=document.createElement('dialog');dialog.className='az-sheet';dialog.setAttribute('aria-label',selected.name);dialog.style.cssText='width:min(540px,94vw);max-height:85dvh;overflow:auto';const copy=detail.cloneNode(true);copy.removeAttribute('aria-live');copy.style.cssText='height:auto;max-height:none;overflow:visible';copy.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'));dialog.append(gearButton('Закрыть',()=>dialog.close()),copy);dialog.addEventListener('close',()=>{dialog.remove();more.focus({preventScroll:true});},{once:true});document.body.append(dialog);dialog.showModal();});actions.append(more);if(action)actions.append(action);footer.append(actions);
  }
  function renderV56GearLegacy(root,selected=null,onChange=null){
    const h=S.hero;if(!h)return;
    const stats=equipmentStats('me'),stat=$('v572-armor');if(stat){stat.textContent=(stats.armorFlat||0)?'+'+stats.armorFlat+' к броне':'0 к броне';stat.className=stats.armorFlat?'az573-up':'';}
    const worn=i=>h.gear?.[i.slot]===i.id&&h.items?.[i.id];
    const icons={57001:'M9 4 4 8l3 8 4-2v13h10V14l4 2 3-8-5-4-4 4h-6z',2954:'M7 5h18v22h-7l-2-13-2 13H7z'};
    root.innerHTML='<div class="az573-inv"><section><h3>Экипировка</h3><div class="az573-equip"></div></section><section><h3>Сумка <small class="az573-count"></small></h3><div class="az573-bag"></div></section><div class="az573-inspect" aria-live="polite"></div></div>';
    const equip=root.querySelector('.az573-equip'),bag=root.querySelector('.az573-bag'),detail=root.querySelector('.az573-inspect');
    const inventory=gearItems.filter(i=>bagItemCount(h,i)>0);root.querySelector('.az573-count').textContent=azGearTypeCount(inventory.length)+' · '+inventory.reduce((sum,i)=>sum+bagItemCount(h,i),0)+' шт.';
    function tile(parent,i,label){const cell=document.createElement('div');const button=gearButton('',()=>renderV56Gear(root,i,onChange));button.className='az573-cell';button.dataset.gearSlot=i?.slot||'';button.disabled=!i;button.setAttribute('aria-label',i?label+': '+i.name:label+' — пусто');if(i){button.style.setProperty('--item',i.color);button.innerHTML='<svg viewBox="0 0 32 32" aria-hidden="true"><path d="'+(azGearSlotIcon(i))+'" fill="currentColor" stroke="#c9ab79"/></svg>' ;button.setAttribute('aria-pressed',String(selected===i));}else button.textContent='·';cell.append(button);if(parent===bag&&i){const count=document.createElement('small');count.textContent='×'+bagItemCount(h,i);cell.append(count);button.setAttribute('aria-label',label+': '+i.name+', количество '+bagItemCount(h,i));}if(parent===equip){const cap=document.createElement('small');cap.textContent=label;cell.append(cap);}parent.append(cell);}
    for(const label of ['Голова','Грудь','Ноги','Ступни','Правая рука','Левая рука'])tile(equip,gearItems.find(i=>i.label===label&&worn(i)),label);
    for(let n=0;n<Math.max(12,Math.ceil(inventory.length/6)*6);n++)tile(bag,inventory[n],'Ячейка '+(n+1));
    if(!selected){detail.textContent='Выбери предмет, чтобы сравнить характеристики.';return;}
    detail.style.cssText='height:auto;max-height:none;overflow:visible;min-width:0;overflow-wrap:anywhere';
    root.querySelector('.az573-inv').prepend(detail);
    const on=worn(selected),other=gearItems.find(i=>i.slot===selected.slot&&worn(i));const name=document.createElement('strong');name.textContent=selected.name;name.style.color=selected.color;detail.append(name,' · '+selected.label,document.createElement('br'));
    for(const row of azGearStatRows(selected,other,on)){
      const line=document.createElement('div');line.className='az-item-stat';line.style.cssText='display:block;color:#efdfc0;line-height:1.5';line.textContent=row.label+' '+(row.value>0?'+':'')+row.value;
      if(row.delta!==null&&row.delta!==0){const comparison=document.createElement('small');comparison.className=row.delta>0?'az573-up':'az573-down';comparison.textContent=' · При замене: '+(row.delta>0?'+':'')+row.delta;line.append(comparison); }
      detail.append(line);
    }
    const materialKey=selected.armorType||selected.questProfile?.split(':')[0];
    const materialName={cloth:'Ткань',leather:'Кожа',mail:'Кольчуга',plate:'Латы'}[materialKey];
    const materialLine=document.createElement('p');materialLine.className='az-item-material';materialLine.textContent=(materialName||'Материал не указан')+' · '+selected.label;detail.append(materialLine);
    const required=selected.requiredLevel||0;
    if(required)detail.append(document.createElement('br'),'Требуется уровень '+required);
    const action=gearButton(on?'Снять':'Надеть',()=>{if(S.hero!==h||!h.items?.[selected.id]||(!on&&(hLevel('me')<required||!canEquipQuestGear(h,selected))))return;if(on)delete h.gear[selected.slot];else(h.gear||={})[selected.slot]=selected.id;const saved=save()===true;if(onChange)onChange(saved);else renderHero();});
    action.disabled=!on&&hLevel('me')<required;
    if(!on&&!canEquipQuestGear(h,selected)){action.disabled=true;detail.append(document.createElement('br'),'Не подходит вашему классу.');}
    action.classList.add('az-equip-action');
    action.style.cssText='min-height:44px;padding:10px 20px;border:2px solid #c7a66b;border-radius:6px;background:#344638;color:#fff4db;font-weight:700;opacity:1;text-shadow:none';
    const equipReasons=[];
    if(!on&&hLevel('me')<required)equipReasons.push('Требуется уровень '+required+'. Ваш уровень: '+hLevel('me')+'.');
    if(!on&&!canEquipQuestGear(h,selected))equipReasons.push('Ваш класс не может носить этот предмет.');
    if(equipReasons.length){
      action.style.background='#383633';action.style.color='#ddd3c1';action.style.borderColor='#827967';
      const reason=document.createElement('p');reason.className='az-equip-reason';reason.id='az-equip-reason';reason.style.cssText='color:#a32620;background:#fff0d5;padding:8px 10px;border-left:3px solid #a32620;text-align:left';reason.textContent=equipReasons.join(' ');detail.append(reason);
      action.setAttribute('aria-describedby',reason.id);action.title=reason.textContent;
    }
    detail.append(document.createElement('br'),action);
  }
  function gearButton(text,fn){const b=document.createElement('button');b.type='button';b.className='btn';b.textContent=text;b.onclick=fn;return b;}
  let vendorDialog;
  function vendorOpen(){
    if(!S.hero)return;
    if(!vendorDialog){vendorDialog=document.createElement('dialog');vendorDialog.className='az-sheet';vendorDialog.setAttribute('aria-label','Торговец Златоземья');document.body.append(vendorDialog);}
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
  function vendorRender(message) {
    if (!S.hero) return;
    vendorSaleRender(message);
    const hero = S.hero, header = vendorDialog.querySelector('header'), list = vendorDialog.querySelector('.az-candidates');
    vendorDialog.querySelector('header strong').textContent = 'Торговец';
    vendorDialog.querySelector('[role=status]').textContent = message || '';
    const balance = document.createElement('p');
    balance.innerHTML = 'Кошелёк: ' + moneyHtml(S.money) + ' · Камни призыва: ' + (tavOf()?.st || 0);
    const tabs = document.createElement('div'); tabs.className = 'btns'; tabs.setAttribute('role', 'tablist'); tabs.setAttribute('aria-label', 'Раздел торговца');
    list.id = 'vendor-panel'; list.setAttribute('role', 'tabpanel');
    for (const entry of [['equipment','Экипировка'],['stones','Камни призыва'],['sale','Продажа']]) {
      const button = gearButton(entry[1], function () { vendorTab = entry[0]; vendorRender(''); });
      button.id = 'vendor-tab-' + entry[0]; button.setAttribute('role', 'tab'); button.setAttribute('aria-selected', String(vendorTab === entry[0])); button.setAttribute('aria-controls', 'vendor-panel'); tabs.append(button);
    }
    list.setAttribute('aria-labelledby', 'vendor-tab-' + vendorTab);
    header.after(balance, tabs);
    if (vendorTab !== 'sale') list.replaceChildren();
    if (vendorTab === 'equipment') {
      /* Владелец 2026-12-06: витрина ячейками с иконками, как сумка; товар только своего класса; выбранная вещь — сравнение и покупка. */
      const order = ['head','chest','legs','feet','mainhand','offhand'], stock = gearItems.filter(function (entry) { return vendorItemPrice(entry.id) > 0 && canEquipQuestGear(hero, entry); }).sort(function (x, y) { return order.indexOf(x.slot) - order.indexOf(y.slot) || (x.requiredLevel || 1) - (y.requiredLevel || 1) || x.id - y.id; });
      if (!stock.some(function (entry) { return entry.id === vendorPick; })) vendorPick = (stock.find(function (entry) { return !(entry.requiredLevel > hLevel('me')); }) || stock[0] || {}).id;
      const shelf = document.createElement('div'); shelf.className = 'az-vendor-shelf';
      for (const [slot, label] of [['head','Голова'],['chest','Грудь'],['legs','Ноги'],['feet','Ступни'],['mainhand','Правая рука'],['offhand','Левая рука']]) {
        const items = stock.filter(function (entry) { return entry.slot === slot; }).sort(function (x, y) { return (x.requiredLevel || 1) - (y.requiredLevel || 1) || x.id - y.id; });
        if (!items.length) continue;
        const group = document.createElement('section'), head = document.createElement('h4'), row = document.createElement('div'); group.className = 'az-vendor-slot'; head.textContent = label; row.className = 'az-vendor-row';
        for (const item of items) {
          const cell = document.createElement('div'), button = gearButton('', function () { vendorPick = item.id; vendorRender(''); }), cap = document.createElement('small');
          button.className = 'az573-cell'; button.dataset.gearSlot = slot; button.style.setProperty('--item', item.color);
          button.innerHTML = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="' + azGearSlotIcon(item) + '" fill="currentColor" stroke="#c9ab79"/></svg>';
          button.setAttribute('aria-pressed', String(item.id === vendorPick)); button.setAttribute('aria-label', label + ': ' + item.name + ', ' + (item.requiredLevel || 1) + ' уровень');
          cap.textContent = (item.requiredLevel || 1) + ' ур.'; if (item.requiredLevel > hLevel('me')) cap.className = 'az573-down';
          cell.append(button, cap); row.append(cell);
        }
        group.append(head, row); shelf.append(group);
      }
      list.append(shelf);
      const item = stock.find(function (entry) { return entry.id === vendorPick; });
      if (item) {
        const row = document.createElement('section'), title = document.createElement('strong'), details = document.createElement('p'); row.className = 'box az-vendor-pick'; title.textContent = item.name; title.style.color = item.color === '#ffffff' ? '#3a2a12' : item.color;
        const worn = gearItems.find(function (entry) { return entry.slot === item.slot && hero.gear?.[entry.slot] === entry.id && inventoryCount(hero.items, entry.id) > 0; });
        const material = { cloth: 'Ткань', leather: 'Кожа', mail: 'Кольчуга', plate: 'Латы' }[item.armorType], weapon = item.weaponType && B.WEAPON_TYPES ? B.WEAPON_TYPES[item.weaponType] : '';
        details.textContent = item.label + (material ? ' · ' + material : '') + (weapon ? ' · ' + weapon : '') + (item.requiredLevel ? ' · Надеть с ' + item.requiredLevel + ' уровня' : '') + (worn ? ' · Надето: ' + worn.name : ''); row.append(title, details);
        for (const pair of [['armorFlat','Броня'],['stamina','Выносливость'],['strength','Сила'],['agility','Ловкость'],['intellect','Интеллект']]) {
          const value = item[pair[0]] || 0, delta = value - (worn?.[pair[0]] || 0); if (!value && !delta) continue;
          const stat = document.createElement('p'); stat.className = delta > 0 ? 'az573-up' : delta < 0 ? 'az573-down' : ''; stat.textContent = pair[1] + ': ' + value + ' (' + (delta > 0 ? '+' : '') + delta + ' к надетому)'; row.append(stat);
        }
        const price = vendorItemPrice(item.id), buy = gearButton('', function () { const result = buyVendorItem(hero, item.id); renderHead(); vendorRender((result.ok ? 'Куплено: ' + item.name + '. ' : '') + result.message); });
        buy.innerHTML = 'Купить за ' + moneyHtml(price); buy.disabled = vendorSavePending || S.money < price; row.append(buy); list.append(row);
      }
      if (!document.getElementById('az-vendor-css')) { const css = document.createElement('style'); css.id = 'az-vendor-css'; css.textContent = '.az-vendor-shelf{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px 12px}.az-vendor-slot h4{margin:4px 0}.az-vendor-row{display:flex;flex-wrap:wrap;gap:6px}.az-vendor-row>div{display:flex;flex-direction:column;align-items:center;width:50px}.az-vendor-row .az573-cell{width:46px;height:46px;min-width:0;padding:4px}.az-vendor-row small{font-size:11px}.az-vendor-pick{margin-top:8px}'; document.head.append(css); }
    } else if (vendorTab === 'stones') {
      const note = document.createElement('p'); note.innerHTML = 'Один камень: ' + moneyHtml(VENDOR_PRICES.stone) + '. Призыв героя выполняется в таверне.'; list.append(note);
      for (const quantity of [1, 10, 50]) {
        const buy = gearButton('', function () { const result = buyVendorStones(hero, quantity); renderHead(); vendorRender((result.ok ? 'Куплено камней: ' + quantity + '. ' : '') + result.message); });
        buy.innerHTML = 'Купить ' + quantity + ' за ' + moneyHtml(quantity * VENDOR_PRICES.stone); buy.disabled = vendorSavePending || S.money < quantity * VENDOR_PRICES.stone; list.append(buy);
      }
    }
    const tuning = document.createElement('p'); tuning.className = 'hint'; tuning.textContent = 'Тестовый ассортимент и цены. Купленные вещи идут в сумку, не надеваются автоматически.'; list.append(tuning);
    if (vendorSavePending) {
      list.querySelectorAll('button').forEach(function (button) { button.disabled = true; });
      const warning = document.createElement('p'); warning.setAttribute('role', 'alert'); warning.textContent = 'Есть несохранённая операция. Торговля приостановлена. Не закрывайте вкладку.';
      const retry = gearButton('Повторить сохранение', function () { const ok = retryVendorSave(); vendorRender(ok ? 'Прогресс сохранён. Торговля доступна.' : 'Сохранение не удалось. Операция не повторялась.'); });
      vendorDialog.append(warning, retry);
    }
  }
  function vendorSaleRender(message){
    const h=S.hero;vendorDialog.innerHTML='<header><strong>Торговец Златоземья</strong></header><p role="status"></p><div class="az-candidates"></div>';
    vendorDialog.querySelector('header').append(gearButton('Закрыть',()=>vendorDialog.close()));
    vendorDialog.querySelector('[role=status]').textContent=(message?message+' · ':'')+'Кошелёк: '+moneyTxt(S.money);
    const list=vendorDialog.querySelector('.az-candidates');const items=gearItems.filter(i=>i.price>0&&bagItemCount(h,i)>0);if(!items.length)list.textContent='Нет вещей для продажи.';
    for(const i of items){const b=gearButton(i.name+' ×'+bagItemCount(h,i)+' · Продать одну за '+moneyTxt(i.price),()=>{if(!sellInventoryItem(h,i.id))return;const saved=save()===true;vendorSavePending=!saved;renderHead();vendorRender('Продано: '+i.name+(saved?'':' · Не удалось сохранить. Не закрывайте вкладку.'));});list.append(b);}
  }
