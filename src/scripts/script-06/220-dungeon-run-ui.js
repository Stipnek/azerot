  function statusLine() {
    const x = B.runStatus(run);
    return 'Отряд: ХП ' + Math.round(x.avgHp * 100) + '%, павших ' + x.dead + (x.minMana === null ? '' : ', мана лекаря ' + Math.round(x.minMana * 100) + '%') + '. Отдыхов осталось: ' + run.rests + '.';
  }
  /* Кто воскресил и вылечил отряд после комнаты (B.partyAid): павших с одним спасителем — одной фразой. */
  function aidLine() {
    const name = function (i) { const p = run.party[i]; return p.nm || B.CLASSES[p.cls].name; };
    const raised = new Map(), out = [], back = (run.aid || []).filter(function (a) { return a.act === 'return'; }).map(function (a) { return name(a.target); });
    (run.aid || []).forEach(function (a) {
      if (a.act === 'return') return;
      if (a.act === 'heal') { out.push(name(a.by) + ' лечит отряд до 100%.'); return; }
      const key = a.by + a.spell; if (!raised.has(key)) { raised.set(key, []); out.push({ a: a, names: raised.get(key) }); }
      raised.get(key).push(name(a.target));
    });
    if (back.length) out.push(back.join(', ') + (back.length > 1 ? ' возвращаются без воскрешения' : ' возвращается без воскрешения') + ': ' + Math.round(B.RETURN.hp * 100) + '% здоровья и маны.');
    return out.map(function (x) { return typeof x === 'string' ? x : name(x.a.by) + ' — «' + x.a.spell + '»: ' + x.names.join(', ') + '.'; }).join(' ');
  }
  function aidHtml() { const t = aidLine(); return t ? '<p data-run-aid>' + esc(t) + '</p>' : ''; }
  /* Откуда второй отдых и сколько еды и воды он берёт. */
  function mealRule(mage, bag) {
    if (mage) return 'Второй отдых даёт маг: еда и вода от него бесплатны.';
    const n = B.dungeonMeals(lobbyParty()), part = function (restores, count) { return count ? '«' + esc(mealBest(restores).name) + '» ×' + count : ''; };
    return (bag ? 'Второй отдых — на еде из сумки' : 'Второй отдых — с магом или со своей едой и водой, их продаёт торговец') + ': ' + [part('health', n.food), part('mana', n.water)].filter(Boolean).join(' и ') + ' или лучше.';
  }
  function lobbyParty() { return S.party.map(function (k) { return { cls: clsOf(k), level: hLevel(k) }; }); }
  function lootName(l) { return esc(questLootItem(l.itemId).name) + (l.count > 1 ? ' ×' + l.count : ''); }
  function lootLine() { const last = run.loot[run.loot.length - 1], room = last ? run.loot.filter(function (l) { return l.room === last.room; }) : []; return last ? (run.dmLootReady ? 'Получено в сумку: ' : 'Трофеи босса (справочно): ') + room.map(lootName).join(', ') + '.' : ''; }
  function runSummaryHtml() {
    if (run.state === 'cleared') setCleared(run.dk);
    const total = run.rooms.length;
    const loot = run.loot.length ? '<ul>' + run.loot.map(function (l) { return '<li>' + esc(B.ENCOUNTERS[l.room].name) + ': ' + lootName(l) + '</li>'; }).join('') + '</ul>' : ' нет.';
    return '<div class="runsum"><b>' + (run.state === 'cleared' ? 'Данж пройден' : (run.state === 'exit' ? 'Вы вышли с лутом' : 'Забег окончен')) + '</b><br>Боссов убито: ' + run.kills + ' из ' + total + '. Опыт: ' + run.xp + '. Отдыхов использовано: ' + run.usedRest + '.<br>' + (run.dmLootReady?'Полученные предметы:':'Справочный список трофеев боссов (не предметы в сумке):') + loot + '</div>' +
      '<div class="btns"><button class="btn" id="again">Новый забег</button><button class="btn" id="back">На карту</button></div>';
  }
  /* После победы цели задания ещё не выполнены: следующий бой сразу, без карты (владелец 2026-12-24: «кнопку „Следующий бой“ делай»). */
  function questNextFight() { return !!(st && st.questK && st.questK === S.enc && !S.amb && qState(S.enc) === 1 && !questKillsDone(QUESTS[qIdx(S.enc)])); }
  function tailHtml() {
    if(run&&run.dk==='deadmines'&&run.state==='between'){
      const next=B.ENCOUNTERS[B.roomKey(run)],name=next?next.name:'Следующий босс';
      return '<section style="text-align:left;padding:16px;border:1px solid #8f7448;border-radius:12px;background:#211c16;color:#f6e4bb"><p style="margin:0 0 8px;color:#c9b58f">Мёртвые копи · побеждено '+run.kills+' из '+run.rooms.length+'</p><h3 style="margin:0 0 8px;font-size:22px">Дальше — '+esc(name)+'</h3><p>Добыча уже в сумке. Можно сменить вещи или отдохнуть перед следующим боем.</p>'+aidHtml()+slotRow()+'<div class="btns" style="display:flex;flex-wrap:wrap;gap:10px"><button class="btn" id="rnext" style="min-height:48px;padding:12px 20px;background:#66502a;color:#fff1ce;border:1px solid #e0b75c">К следующему боссу</button><button class="btn" id="rrest" title="Полностью восстановить отряд"'+(run.rests>0?'':' disabled')+'>'+restLabel()+'</button><button class="btn" id="rexit">Выйти с добычей</button></div><details style="margin-top:12px"><summary>Подробности забега</summary><p class="hint" id="runstat">'+statusLine()+' '+lootLine()+'</p></details></section>';
    }
    if (run && run.state === 'between') {
      return aidHtml() + '<p class="hint" id="runstat">' + statusLine() + ' ' + lootLine() + '</p><div class="btns"><button class="btn" id="rnext">Дальше</button><button class="btn" id="rrest"' + (run.rests > 0 ? '' : ' disabled') + '>' + restLabel() + '</button><button class="btn" id="rexit">Выйти</button></div>';
    }
    if (run && (run.state === 'cleared' || run.state === 'wipe')) return runSummaryHtml();
    return '<div class="btns">' + (st && st.result === 'win' ? (questNextFight() ? '<button class="btn" id="nextfight">Следующий бой</button>' : '') : '<button class="btn" id="again">Ещё раз</button>') + '<button class="btn" id="back">' + (S.amb && st && st.result === 'win' ? 'Продолжить путь' : 'На карту') + '</button></div>';
  }
  let deadminesGearDialog=null;
  function dmCanGear(){return !!S.hero&&!!run&&run.dk==='deadmines'&&['between','cleared'].includes(run.state);}
  function dmOpenGear(){if(!dmCanGear())return false;clearTimeout(autoTimer);run.dmAutoPaused=true;const activeRun=run,hero=S.hero;if(!deadminesGearDialog){deadminesGearDialog=document.createElement('dialog');deadminesGearDialog.className='az-sheet';deadminesGearDialog.setAttribute('aria-label','Экипировка между боями');document.body.append(deadminesGearDialog);}const d=deadminesGearDialog;d.innerHTML='<header><strong>Экипировка</strong></header><p role="status"></p><div data-dm-bag></div>';d.querySelector('header').append(gearButton('Вернуться к забегу',()=>d.close()));const repaint=saved=>{if(run!==activeRun||S.hero!==hero||!dmCanGear()){d.close();return;}d.querySelector('[role=status]').textContent=saved===false?'Не удалось сохранить изменения. Не закрывайте игру.':'Смена вещей не восстанавливает здоровье и ману. Автопереход приостановлен до следующего боя.';renderGearPanel(d.querySelector('[data-dm-bag]'),null,repaint);};repaint();if(!d.open)d.showModal();if(typeof window!=='undefined')window.AzerotEquipmentWindow?.decorate(d,d.querySelector('[data-dm-bag]'));return true;}
  function dmCanCookie(){return !!run&&run.dk==='deadmines'&&run.state==='between'&&B.roomKey(run)==='vancleef'&&!run.rooms.includes('dm_cookie')&&!!B.ENCOUNTERS.dm_cookie&&(B.DUNGEONS.deadmines.optional||[]).includes('dm_cookie');}
  function dmAddCookie(){if(!dmCanCookie()||deadminesGearDialog?.open)return false;clearTimeout(autoTimer);run.dmAutoPaused=true;run.rooms.splice(run.idx,0,'dm_cookie');if($('rcookie'))$('rcookie').disabled=true;if($('rnext'))$('rnext').textContent='К Куки';if($('runstat'))$('runstat').textContent=statusLine()+' Следующий бой — Куки. Дополнительного отдыха нет.';renderRoom();return true;}
  function dmMountControls(){if(!dmCanGear())return;const host=$('result');if(!host.querySelector('#rgear')){const b=gearButton('Сумка и экипировка',dmOpenGear);b.id='rgear';const group=host.querySelector('#rnext')?.parentElement||host.querySelector('.btns')||host;group.append(b);}if(dmCanCookie()&&!host.querySelector('#rcookie')){const b=gearButton('Зайти к Куки перед Ван Клифом',dmAddCookie);b.id='rcookie';const group=host.querySelector('#rnext')?.parentElement||host.querySelector('.btns')||host;group.append(b);}}
  /* Все вещи комнаты из таблиц движка (один источник) с шансом за победу: сначала группы боссов, потом строки со своим шансом; общие строки двух боссов складываются. */
  function dmLootList(room){
    const out=new Map(),add=([id,chance,,most],part)=>{const old=out.get(id),p=part*chance/100;out.set(id,{id,chance:old?1-(1-old.chance)*(1-p):p,count:Math.max(most,old?old.count:0)});};
    const walk=(table,part,groups)=>{for(const [chance,times,ref] of table.refs||[])for(let n=0;n<times;n++)walk(ref,part*chance/100,groups);for(const row of groups?(table.groups||[]).flat():table.rows||[])add(row,part);};
    for(const groups of [true,false])for(const boss of B.DUNGEON_LOOT[room]||[])walk(boss.loot,1,groups);
    return [...out.values()];
  }
  function dmChance(part){const n=part*100;return (n<1?n.toFixed(2):String(Math.round(n))).replace('.',',')+'%';}
  let dmLobby=null,dmLobbyHero=null,dmLobbyPrevious=null,dmLobbyStarting=false;
  /* PLAY-13 (владелец, 27 ноября): один значок входа для всех подземелий; размер от ширины карты (10%, 44–60 px) вместо 72×55, зеркалирование по карте — DUNGEON_ENTRY_FLIP[зона]. Арт не меняется; CSS добавляется здесь, чтобы не трогать styles-27 (проверка CSS по эталону). */
  const DUNGEON_ENTRY_FLIP = Object.freeze({ westfall: false });
  function dmEntranceStyle(){if(document.getElementById('az-dm-entry-size'))return;const s=document.createElement('style');s.id='az-dm-entry-size';s.textContent='#dm-map-entry{width:clamp(44px,10%,60px)!important;height:auto!important;aspect-ratio:72/55}#dm-map-entry .mk{width:100%!important;height:100%!important}#dm-map-entry[data-flip] .mk{transform:scaleX(-1)!important}';document.head.appendChild(s);}
  function dmEntranceHtml(){const p=PLACES.deadm;if(!p||(S.mapZ||viewZone())!==p.z)return '';dmEntranceStyle();return '<button type="button" id="dm-map-entry" class="qn grp" data-dungeon-entry="deadmines"'+(DUNGEON_ENTRY_FLIP[p.z]?' data-flip=""':'')+' style="left:'+p.x+'%;top:'+p.y+'%" aria-label="Мёртвые копи: состав, боссы и добыча"><span class="mk" aria-hidden="true">Вход</span><span class="nmx">Мёртвые копи</span></button>';}
  function dmLobbyAllowed(){return !!S.hero&&!S.walk&&!S.amb&&!run&&!playing&&!tavBusy&&!S.pick&&$('battle').hidden;}
  function dmLobbyRender(){
    if(!dmLobby||!dmLobby.open||S.hero!==dmLobbyHero)return;
    const d=B.DUNGEONS.deadmines,mage=B.hasWaterMage(lobbyParty()),bag=!mage&&!!dungeonSupplies(lobbyParty()),rests=B.dungeonRests('deadmines',lobbyParty(),bag),rooms=d.rooms,optional=(d.optional||[]).filter(k=>B.ENCOUNTERS[k]);
    const active=document.activeElement,oldSlot=active?.dataset.dmSlot??(active?.hasAttribute('data-dm-add')?String(S.party.length-1):null);
    dmLobby.innerHTML='<div class="az-dm-layout"><header class="az-dm-head"><div class="az-dm-emblem" aria-hidden="true"></div><div><div class="az-eyebrow">ЗАПАДНЫЙ КРАЙ / ПОДЗЕМЕЛЬЕ</div><h2>Мёртвые копи</h2></div><button type="button" class="az-dm-close" aria-label="Закрыть">×</button></header><nav class="az-dm-nav" aria-label="Разделы подготовки"></nav><div class="az-dm-scroll"><section><div class="az-dm-meta"></div><div class="az-dm-sectionhead"><h3>Ваш отряд</h3><span class="az-chip az-dm-count"></span></div><div data-dm-party></div><p data-dm-roles></p>'+slotRow()+'</section><section><div class="az-dm-sectionhead"><h3>Маршрут</h3><span class="az-chip">'+rooms.length+' основных · '+optional.length+' необязательный</span></div><ol data-dm-bosses></ol></section><section><div class="az-dm-sectionhead"><h3>Возможная добыча</h3><span class="az-chip">Справочник</span></div><p class="az-dm-muted">Список по боссам. С каждого босса падает одна вещь снаряжения, ткань и еда — отдельно. Класс не важен: что герой не носит, можно продать.</p><div data-dm-loot></div></section><section><h3>Правила забега</h3><dl class="az-dm-rules"><dt>Опыт</dt><dd>'+B.dungeonXp(S.level,'deadmines')+' за основные комнаты. Необязательный босс даёт опыт отдельно; награда за задание выдаётся один раз.</dd><dt>Восстановление</dt><dd>Здоровье и мана переносятся. После комнаты живые восстанавливают до '+Math.round(B.RECOVERY.hp*100)+'% максимума ХП и '+Math.round(B.RECOVERY.mana*100)+'% маны, не выше максимума. Павших воскрешают живой жрец (с '+B.CLASSIC_SPELLS.resurrection.ranks[0].level+' ур.) или паладин (с '+B.CLASSIC_SPELLS.redemption.ranks[0].level+' ур.) за свою ману. Кого не воскресили, возвращается сам к следующему бою: '+Math.round(B.RETURN.hp*100)+'% здоровья и маны. Живой жрец, друид или паладин лечит остальных до 100%. Отдых полностью восстанавливает отряд; доступно: '+rests+'. '+mealRule(mage,bag)+' Смена вещей не лечит.</dd><dt>Выход</dt><dd>Можно выйти между боями с полученным. Перезагрузка сохраняет героя и добычу, но не продолжает забег.</dd></dl></section></div><footer class="az-dm-footer"></footer></div>';
    dmLobby.querySelector('header button').onclick=()=>dmLobby.close();
    const body=dmLobby.querySelector('.az-dm-scroll'),panels=Array.from(body.children),nav=dmLobby.querySelector('nav'),tabs=[];
    function select(i){dmLobby.dataset.dmTab=String(i);panels.forEach((p,n)=>{p.hidden=n!==i;});tabs.forEach((t,n)=>t.setAttribute('aria-pressed',String(n===i)));body.scrollTop=0;}
    ['Отряд','Боссы','Добыча','Правила'].forEach((label,i)=>{const b=gearButton(label,()=>select(i));b.setAttribute('aria-controls','az-dm-panel-'+i);panels[i].id='az-dm-panel-'+i;tabs.push(b);nav.append(b);});
    select(Math.min(3,Math.max(0,Number(dmLobby.dataset.dmTab)||0)));
    const level=hLevel('me'),below=level<d.level,over=S.party.length>d.size,allowed=dmLobbyAllowed();
    dmLobby.querySelector('.az-dm-meta').innerHTML='<div class="az-dm-stat '+(below?'az-warn':'')+'"><small>Уровень героя</small><strong>'+level+' <span>/ рекоменд. '+d.level+'</span></strong><small>'+(below?'Ниже рекомендации':'Уровень подходит')+'</small></div><div class="az-dm-stat"><small>Маршрут</small><strong>'+rooms.length+' <span>основных боёв</span></strong><small>'+optional.length+' по выбору</small></div><div class="az-dm-stat"><small>Запас отряда</small><strong>'+rests+' <span>'+(rests===1?'полный отдых':rests>=2&&rests<=4?'полных отдыха':'полных отдыхов')+'</span></strong><small>'+(mage?'С водой мага':bag?'С едой из сумки':'Между боями')+'</small></div>';
    dmLobby.querySelector('.az-dm-count').textContent=S.party.length+' / '+d.size+' занято';
    const party=dmLobby.querySelector('[data-dm-party]'),roles={tank:0,heal:0,dd:0};
    S.party.forEach((k,i)=>{const cls=clsOf(k),sp=B.specOf(cls,specKey(k));roles[sp.role]++;const b=i===0?document.createElement('div'):gearButton('',()=>{if(dmLobbyAllowed())azOpen(i,b);});b.className='az-dm-member';b.dataset.dmSlot=String(i);b.innerHTML='<span class="az-dm-portrait">'+classBadge(cls,specKey(k))+'</span><span><small>'+ (i===0?'Вы · лидер':'В отряде · заменить')+'</small><strong>'+esc(heroName(k)||B.CLASSES[cls].name)+'</strong><small>'+hLevel(k)+' ур. · '+esc(RN[sp.role])+'</small></span>';party.append(b);});
    for(let i=S.party.length;i<d.size;i++){const next=i===S.party.length,b=next?gearButton('',()=>{if(dmLobbyAllowed())azOpen(S.party.length,b);}):document.createElement('div');b.className='az-dm-member az-dm-empty';if(next)b.dataset.dmAdd='';b.innerHTML='<span class="az-dm-portrait" aria-hidden="true">'+(next?'+':'·')+'</span><span><strong>'+(next?'Добавить соратника':'Свободное место')+'</strong><small>Слот '+(i+1)+' из '+d.size+'</small></span>';party.append(b);}
    const roleRow=dmLobby.querySelector('[data-dm-roles]');roleRow.innerHTML='<span class="az-chip">Танк: '+roles.tank+'</span><span class="az-chip">Лекарь: '+roles.heal+'</span><span class="az-chip">Бойцы: '+roles.dd+'</span>';
    const route=dmLobby.querySelector('[data-dm-bosses]'),loot=dmLobby.querySelector('[data-dm-loot]');
    const order=rooms.slice();order.splice(Math.max(0,order.length-1),0,...optional);
    for(const k of order){
      const e=B.ENCOUNTERS[k],opt=optional.includes(k),first=k===rooms[0],li=document.createElement('li');li.dataset.stage=opt?'optional':first?'next':'later';
      li.innerHTML='<span class="az-dm-step" aria-hidden="true">'+(opt?'◇':String(rooms.indexOf(k)+1).padStart(2,'0'))+'</span><div><strong>'+esc(e.name)+'</strong><small>'+e.level+' ур. · '+(opt?'Необязательный перед финалом':first?'Первый бой':'Ожидает впереди')+'</small><small>'+esc(e.tip||e.text||'')+'</small></div>';route.append(li);
      const details=document.createElement('details');details.innerHTML='<summary>'+esc(e.name)+' <small>варианты предметов</small></summary>';
      for(const {id,chance,count} of dmLootList(k)){
        const item=questLootItem(id),p=document.createElement('p');p.className='az-dm-item';
        const owned=inventoryCount(S.hero.items,id)>0,on=owned&&gearWornKeys(S.hero,item).length>0,gear=item.kind==='gear',wear=gear&&canEquipQuestGear(S.hero,item);
        const [what,...lines]=questLootLines(S.hero,item).filter(line=>line[1]!=='r'&&line[1]!=='n').map(line=>line[0]);
        p.innerHTML='<span class="az-dm-item-icon" aria-hidden="true">'+azItemIconHtml(item)+'</span><span><strong style="color:'+esc(item.color)+'">'+esc(item.name)+(count>1?' ×1–'+count:'')+'</strong><small>Шанс '+esc(dmChance(chance))+(what?' · '+esc(what):'')+'</small>'+(lines.length?'<small>'+esc(lines.join(' · '))+'</small>':'')+'<small>'+esc(on?'Уже надето':owned?'Уже есть в сумке':!gear?'Можно продать торговцу':!wear?'Для другого класса, можно продать':level>=(item.requiredLevel||0)?'Подходит вашему герою':'Подходит, но нужен уровень '+item.requiredLevel)+'</small></span>';details.append(p);
      }
      loot.append(details);
    }
    const footer=dmLobby.querySelector('footer'),note=document.createElement('div');note.className='az-dm-ready';note.id='az-dm-readiness';note.innerHTML='<strong>'+(over?'Слишком большой отряд':!allowed?'Начало недоступно':below?'Можно начать · уровень ниже рекомендации':'Можно начать')+'</strong><small>'+(over?'Уберите лишних участников через занятый слот.':!allowed?'Дождитесь окончания текущего действия.':!roles.heal?'Лекаря нет. Далее: путь ко входу и первый бой.':'Далее: путь ко входу и первый бой.')+'</small>';footer.append(note);
    const start=gearButton('Начать забег',()=>{if(!dmLobbyAllowed()||S.hero!==dmLobbyHero||S.party.length>d.size)return;dmLobbyStarting=true;dmLobby.close();if(!enterFreeDeadmines()){dmLobbyStarting=false;dmOpenLobby();}});start.dataset.dmStart='';start.disabled=!allowed||over;start.setAttribute('aria-describedby',note.id);footer.append(start);
    if(oldSlot!==null){const slot=party.querySelector('button[data-dm-slot="'+oldSlot+'"]')||party.querySelector('button[data-dm-add]');if(slot&&!slot.closest('[hidden]'))slot.focus();}
  }
  function dmOpenLobby(){if(!dmLobbyAllowed())return false;if(dmLobby?.open){dmLobbyRender();return true;}if(!dmLobby){dmLobby=document.createElement('dialog');dmLobby.id='dm-lobby';dmLobby.className='az-sheet az-review';dmLobby.setAttribute('aria-label','Подготовка: Мёртвые копи');document.body.append(dmLobby);dmLobby.addEventListener('close',()=>{if(!dmLobbyStarting&&S.hero===dmLobbyHero)S.enc=dmLobbyPrevious;dmLobbyHero=null;dmLobbyPrevious=null;});}dmLobbyHero=S.hero;dmLobbyPrevious=S.enc;dmLobbyStarting=false;S.enc='dungeon:deadmines';S.qopen=false;$('qsheet').hidden=true;document.body.classList.remove('qlock');dmLobby.dataset.dmTab='0';dmLobby.showModal();dmLobbyRender();dmLobby.querySelector('.az-dm-close').focus();return true;}
  function dmInstallLobby(){azPick.addEventListener('close',()=>{if(dmLobby?.open)dmLobbyRender();});$('world').addEventListener('click',event=>{if(!event.target.closest('[data-dungeon-entry="deadmines"]'))return;event.preventDefault();event.stopImmediatePropagation();dmOpenLobby();},true);}
  function bindTail() {
    clearTimeout(autoTimer);
    const q = function (id, fn) { const el = $(id); if (el) el.addEventListener('click', fn); };
    q('again', startBattle); q('nextfight', startBattle); q('back', toPrep); q('rnext', runNext); q('rrest', runRest); q('rexit', runExit);
    dmMountControls();
    if (run && run.state === 'between' && S.auto && autoAllowed() && !run.dmAutoPaused) autoStep();
  }
  function runNext() { if(!run||run.state!=='between'||deadminesGearDialog?.open)return; clearTimeout(autoTimer); run.dmAutoPaused=false; $('result').hidden=true; beginBattle(B.roomKey(run),run.carry); }
  function takeRest() { if (!B.restRun(run)) return false; paySupplies(); return true; }
  function restLabel() { return 'Отдохнуть' + (run.supplies && run.rests === 1 ? ' с едой из сумки' : '') + ' · осталось ' + run.rests; }
  function runRest() {
    clearTimeout(autoTimer);
    if (!takeRest()) return;
    $('runstat').innerHTML = statusLine() + ' Отряд отдохнул.';
    $('rrest').disabled = run.rests === 0; $('rrest').textContent = restLabel();
    renderRoom();
  }
  function runExit() {
    clearTimeout(autoTimer);
    run.state = 'exit';
    $('result').innerHTML = '<h2 class="lose">Вы вышли</h2>' + runSummaryHtml();
    bindTail();
  }
  function autoStep() { if (!autoAllowed()) return;
    const d = B.autoDecide(run);
    const label = d === 'rest' ? 'отдыхаем' : (d === 'exit' ? 'выходим с лутом' : 'идём дальше');
    $('runstat').innerHTML = statusLine() + ' <b>Авто: ' + label + '</b>';
    autoTimer = setTimeout(function () {
      if (d === 'rest') { takeRest(); $('runstat').innerHTML = statusLine() + ' <b>Авто: отряд отдохнул, идём дальше</b>'; renderRoom(); autoTimer = setTimeout(runNext, 1300); }
      else if (d === 'exit') runExit();
      else runNext();
    }, 1500);
  }
  function skipRun() { if (!autoAllowed()) return;
    run = newDungeonRun();
    B.simulateRun(run); paySupplies();
    clearTimeout(timer); clearTimeout(autoTimer); st = null; lines = [];
    battleShow();
    $('tokens').innerHTML = ''; $('aggro').innerHTML = ''; $('skillbar').innerHTML = ''; $('order').innerHTML = ''; $('enr').textContent = ''; $('room').textContent = '';
    $('bossbar').classList.remove('on'); $('card').hidden = true; $('log').classList.remove('open'); $('log').innerHTML = '';
    sceneShow();
    $('now').className = 'banner'; $('now').innerHTML = '<span class="ic" aria-hidden="true">' + gameIcon('skip') + '</span><span><b>Забег пропущен</b><br><span class="l2">Итог рассчитан сразу</span></span>';
    const ok = run.state === 'cleared';
    if (ok && qState(S.enc) === 1) setQ(S.enc, 2);
    $('result').innerHTML = '<h2 class="' + (ok ? 'win' : 'lose') + '">' + (ok ? 'Победа' : (run.state === 'exit' ? 'Вы вышли' : 'Поражение')) + '</h2>' + runSummaryHtml();
    $('result').hidden = false;
    bindTail();
  }

  function toPrep() {
    S.polyOn = false;
    const amb = S.amb, won = !!(st && st.result === 'win');
    clearTimeout(timer); clearTimeout(autoTimer); st = null; run = null; S.amb = null; playing = false;
    showWorld('map');
    if (amb && won && amb.resume) amb.resume();
    else if (amb && amb.fail) amb.fail();
    else if (amb) $('jmsg').textContent = 'Засада не отбита: ничего не потеряно, попробуй ещё раз.';
  }

