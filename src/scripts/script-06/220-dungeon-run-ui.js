  /* Вода и еда для отдыха: всё, что стоит в ячейках героя (кончится одно — отряд берётся за следующее, mealOf), или от мага отряда. */
  function lobbyStock() {
    const mage = S.party.reduce(function (a, k) { return clsOf(k) === 'mage' ? Math.max(a, hLevel(k)) : a; }, 0);
    return ['mana', 'health'].map(function (kind) { const own = mealSlots().reduce(function (a, id) { return a + (mealItem(id).restores === kind ? inventoryCount(S.hero.items, id) : 0); }, 0); return '<strong>' + (mage && B.recovery.conjured(mage, kind, hLevel('me')) ? '∞' : own) + ' <span>' + (kind === 'mana' ? 'воды' : 'еды') + '</span></strong>'; }).join('') + (mage ? '<small>Кормит маг</small>' : '');
  }
  /* Ячейку поменяли, что-то съели — запас в открытом окне подземелья пересчитан (slotRefresh, 184; владелец 2026-12-31). */
  function lobbyStockDraw() { const el = dmLobby && dmLobby.open && dmLobby.querySelector('[data-dm-stock]'); if (el) MOTION.patch(el, lobbyStock()); }
  /* Итог забега и экран между комнатами для resultShow: [середина окна, кнопки, значки до статистики и после]. */
  function runSummaryHtml(worn) {
    if (run.state === 'cleared') setCleared(run.dk);
    const bosses = function (rooms) { return rooms.filter(function (k) { return B.DUNGEON_LOOT[k]; }).length; };
    const loot = lootStacks(run.loot.map(function (l) { return { item: questLootItem(l.itemId), count: l.count }; }));
    return ['<div class="ui-line"></div><h3>' + (run.state === 'cleared' ? 'Подземелье пройдено' : run.state === 'exit' ? 'Отряд вышел с добычей' : 'Забег окончен') + '</h3><p>Боссов убито: ' + bosses(run.rooms.slice(0, run.kills)) + ' из ' + bosses(run.rooms) + ' · опыт: ' + run.xp + ' · отдыхов: ' + run.usedRest + '</p>' + (worn ? '<p class="hint">' + esc(worn) + '</p>' : '') +
      (loot.length ? '<h3>' + (run.dmLootReady ? 'Добыча с боссов' : 'Трофеи боссов (не в сумке)') + '</h3><div class="ui-items">' + loot.map(function (l) { return run.dmLootReady ? lootRowHtml(l.item, l.count) : questLootRow(S.hero, l.item, l.count, null).outerHTML; }).join('') + '</div>' : ''),
      '<button class="btn" id="again">Новый забег</button><button class="btn" id="back">На карту</button>'];
  }
  /* После победы цели задания ещё не выполнены: следующий бой сразу, без карты (владелец 2026-12-24: «кнопку „Следующий бой“ делай»). */
  function questNextFight() { return !!(st && st.questK && st.questK === S.enc && !S.amb && qState(S.enc) === 1 && !questKillsDone(QUESTS[qIdx(S.enc)])); }
  function foesLeft() { const l = run.left[B.roomKey(run)]; return l ? ' · врагов: ' + l.length : ''; }
  function tailHtml() {
    if (run && run.state === 'wipe' && S.hero && S.hero.dungeon) return ['', deathButtons()]; /* поход не окончен (187) */
    if (run && run.state === 'between') {
      const next = B.ENCOUNTERS[B.roomKey(run)];
      return ['<div class="vit-after" id="runvitals">' + roomRows() + '</div>' + slotRow(true) + '<p class="hint" id="runstat">' + roomShort() + '</p>' + (dmJump() ? '<p class="hint" id="rjumphint">' + esc(dmJump().hint) + '</p>' : ''),
        '<button class="go" id="rnext">Дальше<small id="rnextname">' + esc(next ? next.name : 'Следующий босс') + foesLeft() + '</small></button>',
        resTool('spell_fire_fire', 'Отдохнуть', 'id="rrest"' + (roomRestCan() ? '' : ' disabled')) + resTool('inv_misc_bag_08', 'Сумка', 'id="rgear"'),
        resTool('inv_misc_gear_01', autoLabel(), 'id="rauto"' + (wasCleared(run.dk) ? '' : ' disabled')) + resTool('inv_boots_05', 'Выйти', 'id="rexit"')];
    }
    if (run && (run.state === 'cleared' || run.state === 'wipe')) return runSummaryHtml();
    const win = !!st && st.result === 'win';
    if (!win) return [autoTail(), deathButtons()]; /* «Ещё раз» нет: теперь есть смерть (владелец 2026-12-26) */
    return [autoTail(), (autoQuest ? '<button class="btn" id="autostop">Остановить авто</button>' : questNextFight() ? '<button class="go" id="nextfight">Следующий бой</button>' : '') + '<button class="btn" id="back">' + (S.amb ? 'Продолжить путь' : 'На карту') + '</button>'];
  }
  let dungeonGearDialog=null;
  function dmCanGear(){return !!S.hero&&!!run&&['between','cleared'].includes(run.state);}
  /* Смена вещей между комнатами останавливает автопереход до следующего боя — из сумки и кнопкой «Надеть» у добычи (360). */
  function dmGearPause(){if(!dmCanGear())return;clearTimeout(autoTimer);run.dmAutoPaused=true;if(S.auto&&$('runstat'))$('runstat').textContent=roomShort();}
  function dmOpenGear(item){if(!dmCanGear())return false;dmGearPause();const activeRun=run,hero=S.hero;if(!dungeonGearDialog){dungeonGearDialog=document.createElement('dialog');dungeonGearDialog.className='az-sheet';dungeonGearDialog.setAttribute('aria-label','Экипировка между боями');document.body.append(dungeonGearDialog);}const d=dungeonGearDialog;d.innerHTML='<p role="status"></p><div data-dm-bag data-close-label="Вернуться к забегу"></div>';const repaint=(saved,pick=null)=>{if(run!==activeRun||S.hero!==hero||!dmCanGear()){d.close();return;}const warn=d.querySelector('[role=status]');warn.hidden=saved!==false;warn.textContent=saved===false?'Не удалось сохранить изменения. Не закрывайте игру.':'';renderGearPanel(d.querySelector('[data-dm-bag]'),pick,repaint);};if(!d.open){windowSound(d,'bagOpen','bagClose');d.showModal();}if(typeof window!=='undefined')window.AzerotEquipmentWindow?.decorate(d,d.querySelector('[data-dm-bag]'));repaint(undefined,item);return true;}
  /* Необязательная комната, которую предлагают прямо перед последним боссом, пока в неё не зашли. */
  function dmDetour(){if(!run||run.state!=='between'||run.idx!==run.rooms.length-1)return null;const d=B.DUNGEONS[run.dk],key=run.found.find(k=>!run.rooms.includes(k)&&B.ENCOUNTERS[k]);return key?Object.assign({key},d.detours[key]):null;}
  function dmAddDetour(){const way=dmDetour();if(!way||dungeonGearDialog?.open)return false;clearTimeout(autoTimer);run.dmAutoPaused=true;run.rooms.splice(run.idx,0,way.key);if($('rdetour'))$('rdetour').disabled=true;if($('rnextname'))$('rnextname').textContent=way.name;if($('runstat'))$('runstat').textContent=roomShort();renderRoom();return true;}
  /* Короткий путь (jump, 05/180): предлагается между комнатами, пока пропускаемые впереди; «Авто» само не прыгает. */
  function dmJump(){if(!run||run.state!=='between')return null;const j=B.DUNGEONS[run.dk].jump;return j&&run.rooms[run.idx-1]===j.after&&j.skips.every((k,i)=>run.rooms[run.idx+i]===k)?j:null;}
  function dmTakeJump(){const j=dmJump();if(!j||dungeonGearDialog?.open)return false;clearTimeout(autoTimer);run.dmAutoPaused=true;run.rooms.splice(run.idx,j.skips.length);if($('rjump'))$('rjump').hidden=true;if($('rjumphint'))$('rjumphint').textContent=j.done;if($('rnextname'))$('rnextname').textContent=B.ENCOUNTERS[B.roomKey(run)].name;if($('runstat'))$('runstat').textContent=roomShort();renderRoom();return true;}
  function dmMountControls(){if(!dmCanGear())return;const host=$('result'),tools=host.querySelector('.res-more');if($('rgear'))$('rgear').onclick=()=>dmOpenGear();else if(tools){tools.insertAdjacentHTML('afterbegin',resTool('inv_misc_bag_08','Сумка','id="rgear"'));$('rgear').onclick=()=>dmOpenGear();}const put=(id,text,fn)=>{if(host.querySelector('#'+id))return;const b=gearButton(text,fn);b.id=id;(host.querySelector('.btns')||host).append(b);};const way=dmDetour();if(way)put('rdetour',way.button,dmAddDetour);const j=dmJump();if(j)put('rjump',j.button,dmTakeJump);}
  /* Все вещи комнаты из таблиц движка (один источник) с шансом за победу. */
  function dmLootList(room){return tableLootList((B.DUNGEON_LOOT[room]||[]).map(boss=>boss.loot));}
  /* Вещи таблиц добычи с шансом: сначала группы, потом строки со своим шансом; одинаковые вещи складываются. named — заходить и в именные общие таблицы. */
  function tableLootList(tables,named){
    const out=new Map(),add=([id,chance,,most],part)=>{if(!id)return;const old=out.get(id),p=part*chance/100;out.set(id,{id,chance:old?1-(1-old.chance)*(1-p):p,count:Math.max(most,old?old.count:0)});};
    const walk=(table,part,groups)=>{for(const [chance,times,ref] of table.refs||[]){const next=typeof ref!=='string'?ref:named&&B.WORLD_LOOT.shared[ref];if(next)for(let n=0;n<times;n++)walk(next,part*chance/100,groups);}for(const row of groups?(table.groups||[]).flat():table.rows||[])add(row,part);};
    for(const groups of [true,false])for(const table of tables)walk(table,1,groups);
    return [...out.values()];
  }
  /* Общая добыча мира с боссов комнаты (именные таблицы WORLD_LOOT.shared — сотни вещей): шанс зелёной и синей вещи вместо списка. */
  function dmWorldLoot(room){
    const expect=(table,color)=>[...(table.rows||[]),...(table.groups||[]).flat()].reduce((a,r)=>a+(questLootItem(r[0])?.color===color?r[1]/100:0),0)+(table.refs||[]).reduce((a,[chance,times,ref])=>a+chance/100*times*expect(B.WORLD_LOOT.shared[ref],color),0);
    const named=(B.DUNGEON_LOOT[room]||[]).flatMap(boss=>(boss.loot.refs||[]).filter(ref=>typeof ref[2]==='string'));
    return [['зелёная','#1eff00'],['синяя','#0070dd']].map(([name,color])=>[name,1-named.reduce((left,[chance,times,ref])=>left*Math.pow(1-chance/100*expect(B.WORLD_LOOT.shared[ref],color),times),1)]).filter(([,chance])=>chance>0);
  }
  function dmChance(part){const n=part*100;return (n<1?n.toFixed(2):String(Math.round(n))).replace('.',',')+'%';}
  let dmLobby=null,dmLobbyHero=null,dmLobbyPrevious=null,dmLobbyStarting=false,dmLobbyDungeon='';
  /* Вход — значок подземелья с карты WoW (src/assets/ui/dungeon-entrance.png, владелец 2026-12-29), один для всех; вид — styles-27.css. */
  /* Знак задания самого подземелья (владелец 2026-12-30); пусто, если задания нет. */
  function dmQuestSign(dk){const q='dungeon:'+dk,i=qIdx(q);return i!==-1&&qVisible(i)&&qState(q)<3?'<span class="dm-sign" data-dm-quest="'+q+'" aria-hidden="true">'+questMark(q,qState(q))+'</span>':'';}
  function dmEntranceHtml(){
    const zone=S.mapZ||viewZone(),dk=Object.keys(B.DUNGEONS).find(k=>PLACES[B.DUNGEONS[k].at]?.z===zone);if(!dk)return '';
    const d=B.DUNGEONS[dk],p=PLACES[d.at],wings=d.wing&&B.DUNGEON_WINGS[d.wing],name=wings?wings.name:d.name;
    const quest=(wings?wings.wings.map(w=>w.dk).filter(Boolean):[dk]).find(dmQuestSign),sign=quest?dmQuestSign(quest):'';
    return '<button type="button" id="dm-map-entry" class="qn grp" data-dungeon-entry="'+dk+'"'+(wings?' data-dungeon-wings="'+d.wing+'"':'')+' style="left:'+p.x+'%;top:'+p.y+'%" aria-label="'+esc(name)+(wings?': выбор крыла':': состав, боссы и добыча')+(sign?'. Задание: '+Q_WORD[qState('dungeon:'+quest)]:'')+'"><span class="mk" aria-hidden="true">Вход</span>'+sign+'<span class="nmx">'+esc(name)+'</span></button>';
  }
  function dmLobbyAllowed(){return !!S.hero&&!S.walk&&!S.amb&&!run&&!playing&&!tavBusy&&!S.pick&&$('battle').hidden;}
  function dmLobbyRender(){
    if(!dmLobby||!dmLobby.open||S.hero!==dmLobbyHero)return;
    const dk=dmLobbyDungeon,d=B.DUNGEONS[dk],rooms=d.rooms,optional=(d.optional||[]).filter(k=>B.ENCOUNTERS[k]);
    const active=document.activeElement,oldSlot=active?.dataset.dmSlot??(active?.hasAttribute('data-dm-add')?String(S.party.length-1):null);
    dmLobby.innerHTML='<div class="az-dm-layout"><header class="az-dm-head"><div class="az-dm-emblem" aria-hidden="true"></div><div><div class="az-eyebrow">'+esc(d.place.toUpperCase())+' / ПОДЗЕМЕЛЬЕ</div><h2>'+esc(d.name)+'</h2></div><button type="button" class="ui-close az-dm-close" aria-label="Закрыть">×</button></header><nav class="az-dm-nav" aria-label="Разделы подготовки"></nav><div class="az-dm-scroll"><section><div class="az-dm-meta"></div><div class="az-dm-sectionhead"><h3>Ваш отряд</h3><span class="az-chip az-dm-count"></span></div><div data-dm-party></div><p data-dm-roles></p>'+slotRow()+'</section><section><div class="az-dm-sectionhead"><h3>Маршрут</h3><span class="az-chip">'+rooms.length+' основных · '+optional.length+(optional.length===1?' необязательный':' необязательных')+'</span></div><ol data-dm-bosses></ol></section><section><div class="az-dm-sectionhead"><h3>Возможная добыча</h3></div><div data-dm-loot></div></section><section><h3>Правила забега</h3><dl class="az-dm-rules"><dt>Опыт</dt><dd>'+B.dungeonXp(S.level,dk)+' за основные бои</dd><dt>Камни призыва</dt><dd>За босса — '+BOSS_STONES+', за прохождение — '+clearStones(dk)+'</dd><dt>После боя</dt><dd>Здоровье и мана — сколько осталось<br>Павшие: '+Math.round(B.RETURN.hp*100)+'%</dd><dt>Отдых</dt><dd>Между боями, сколько угодно: каждый ест и пьёт из ячеек. Маг кормит и поит всех</dd><dt>Авто</dt><dd>Когда подземелье пройдено до конца хоть раз: бой за боем, с отдыхом, хоть от самого входа</dd><dt>Выход</dt><dd>Между боями, с добычей. Перезагрузка прерывает забег</dd><dt>Гибель отряда</dt><dd>Та же комната, '+Math.round(B.RETURN.hp*100)+'% здоровья и маны</dd></dl></section></div><footer class="az-dm-footer"></footer></div>';
    dmLobby.querySelector('header button').onclick=()=>dmLobby.close();
    const body=dmLobby.querySelector('.az-dm-scroll'),panels=Array.from(body.children),nav=dmLobby.querySelector('nav'),tabs=[];
    function select(i){dmLobby.dataset.dmTab=String(i);panels.forEach((p,n)=>{p.hidden=n!==i;});tabs.forEach((t,n)=>t.setAttribute('aria-pressed',String(n===i)));body.scrollTop=0;}
    ['Отряд','Боссы','Добыча','Правила'].forEach((label,i)=>{const b=gearButton(label,()=>{select(i);MOTION.turn(panels[i]);});b.className='ui-tab';b.setAttribute('aria-controls','az-dm-panel-'+i);panels[i].id='az-dm-panel-'+i;tabs.push(b);nav.append(b);});
    select(Math.min(3,Math.max(0,Number(dmLobby.dataset.dmTab)||0)));
    const level=hLevel('me'),below=level<d.level,over=S.party.length>d.size,stars=legendsOver(dk),young=level<(d.minLevel||1),allowed=dmLobbyAllowed();
    dmLobby.querySelector('.az-dm-meta').innerHTML='<div class="az-dm-stat ui-panel '+(below?'az-warn':'')+'"><small>Уровень героя</small><strong>'+level+' <span>/ рекоменд. '+d.level+'</span></strong></div><div class="az-dm-stat ui-panel"><small>Маршрут</small><strong>'+rooms.length+' <span>основных боёв</span></strong><small>'+optional.length+' по выбору</small></div><div class="az-dm-stat ui-panel"><small>Запас на отдых</small><div data-dm-stock>'+lobbyStock()+'</div></div>';
    dmLobby.querySelector('.az-dm-count').textContent=S.party.length+' / '+d.size;
    const party=dmLobby.querySelector('[data-dm-party]'),roles={tank:0,heal:0,dd:0};
    S.party.forEach((k,i)=>{const cls=clsOf(k),sp=B.specOf(cls,specKey(k));roles[sp.role]++;const b=i===0?document.createElement('div'):gearButton('',()=>{if(dmLobbyAllowed())azOpen(i,b);});b.className='az-dm-member ui-card';b.dataset.dmSlot=String(i);b.innerHTML='<span class="az-dm-portrait">'+classBadge(cls,specKey(k))+'</span><span><small>'+ (i===0?'Вы · лидер':'Заменить')+'</small><strong>'+esc(heroName(k)||B.CLASSES[cls].name)+'</strong><small>'+hLevel(k)+' ур. · '+esc(RN[sp.role])+'</small></span>';party.append(b);});
    for(let i=S.party.length;i<d.size;i++){const next=i===S.party.length,b=next?gearButton('',()=>{if(dmLobbyAllowed())azOpen(S.party.length,b);}):document.createElement('div');b.className='az-dm-member az-dm-empty ui-card';if(next)b.dataset.dmAdd='';b.innerHTML='<span class="az-dm-portrait" aria-hidden="true">'+(next?'+':'·')+'</span><span><strong>'+(next?'Добавить':'Свободно')+'</strong></span>';party.append(b);}
    const roleRow=dmLobby.querySelector('[data-dm-roles]');roleRow.innerHTML='<span class="az-chip">Танк: '+roles.tank+'</span><span class="az-chip">Лекарь: '+roles.heal+'</span><span class="az-chip">Бойцы: '+roles.dd+'</span><span class="az-chip">Легенды: '+partyLegends()+' / '+B.legendLimit(d.size)+'</span>';
    const route=dmLobby.querySelector('[data-dm-bosses]'),loot=dmLobby.querySelector('[data-dm-loot]');
    const order=rooms.slice();order.splice(Math.max(0,order.length-1),0,...optional);
    for(const k of order){
      const e=B.ENCOUNTERS[k],opt=optional.includes(k),li=document.createElement('li');li.className='ui-panel';li.dataset.stage=opt?'optional':k===rooms[0]?'next':'later';
      li.innerHTML='<span class="az-dm-step" aria-hidden="true">'+(opt?'◇':String(rooms.indexOf(k)+1).padStart(2,'0'))+'</span><div><strong>'+esc(e.name)+'</strong><small>'+e.level+' ур.'+(opt?' · Необязательный'+(d.rare&&d.rare[k]?' · '+d.rare[k]+'%':''):'')+'</small><small>'+esc(e.text||'')+'</small></div>';route.append(li);
      if(!B.DUNGEON_LOOT[k])continue;
      const details=document.createElement('details');details.className='ui-panel';details.innerHTML='<summary>'+esc(e.name)+'</summary>';
      for(const {id,chance,count} of dmLootList(k)){
        const item=questLootItem(id),p=document.createElement('p');p.className='az-dm-item ui-item-row';
        const owned=inventoryCount(S.hero.items,id)>0,on=owned&&gearWornKeys(S.hero,item).length>0,gear=item.kind==='gear',wear=gear&&canEquipQuestGear(S.hero,item);
        const lines=questLootLines(S.hero,item).filter(line=>line[1]!=='r'&&line[1]!=='n').map(line=>line[0]);
        const [note,cls]=on?['Надето','n']:owned?['В сумке','n']:!gear?[]:!wear?['Не для вашего класса','r']:level<(item.requiredLevel||0)?['Требуется уровень '+item.requiredLevel,'r']:[];
        p.innerHTML='<span class="ui-slot" aria-hidden="true">'+azItemIconHtml(item)+gearMarkHtml(gearMark(S.hero,item))+'</span><span class="ui-name"><b style="color:'+esc(item.color)+'">'+esc(item.name)+(count>1?' ×1–'+count:'')+'</b>'+['Шанс '+dmChance(chance),...lines].map(line=>'<small>'+esc(line)+'</small>').join('')+(note?'<small class="'+cls+'">'+esc(note)+'</small>':'')+'</span>';details.append(p);
      }
      const world=dmWorldLoot(k);if(world.length){const p=document.createElement('p');p.className='hint';p.textContent='Добыча мира: '+world.map(([name,chance])=>name+' — '+dmChance(chance)).join(', ');details.append(p);}
      loot.append(details);
    }
    const footer=dmLobby.querySelector('footer'),note=document.createElement('div');note.className='az-dm-ready';note.id='az-dm-readiness';note.innerHTML='<strong>'+(young?'Вход с '+d.minLevel+' уровня':over?'Слишком большой отряд':stars?legendsOverText(dk):!allowed?'Сейчас нельзя':[below&&'Уровень ниже рекомендации',!roles.heal&&'Нет лекаря'].filter(Boolean).join(' · '))+'</strong>';footer.append(note);
    const enter=auto=>()=>{if(!dmLobbyAllowed()||S.hero!==dmLobbyHero||S.party.length>d.size)return;dmLobbyStarting=true;dmLobby.close();if(!enterDungeon(dk,auto)){dmLobbyStarting=false;dmOpenLobby(dk);}},start=gearButton('Начать забег',enter(false));start.dataset.dmStart='';start.disabled=!allowed||over||stars||young;start.setAttribute('aria-describedby',note.id);footer.append(start);
    if(wasCleared(dk)){const auto=gearButton('Авто',enter(true));auto.dataset.dmAuto='';auto.disabled=start.disabled;start.before(auto);footer.classList.add('az-dm-two');} /* владелец 2026-12-30: один забег сам, со всеми комнатами и отдыхом */
    if(oldSlot!==null){const slot=party.querySelector('button[data-dm-slot="'+oldSlot+'"]')||party.querySelector('button[data-dm-add]');if(slot&&!slot.closest('[hidden]'))slot.focus();}
  }
  function dmOpenLobby(dk){if(!B.DUNGEONS[dk]||!dmLobbyAllowed())return false;if(dmLobby?.open){dmLobbyRender();return true;}if(!dmLobby){dmLobby=document.createElement('dialog');dmLobby.id='dm-lobby';dmLobby.className='az-sheet az-review ui-win';document.body.append(dmLobby);dmLobby.addEventListener('close',()=>{if(!dmLobbyStarting&&S.hero===dmLobbyHero)S.enc=dmLobbyPrevious;dmLobbyHero=null;dmLobbyPrevious=null;});}dmLobbyDungeon=dk;dmLobby.setAttribute('aria-label','Подготовка: '+B.DUNGEONS[dk].name);dmLobbyHero=S.hero;dmLobbyPrevious=S.enc;dmLobbyStarting=false;S.enc='dungeon:'+dk;S.qopen=false;$('qsheet').hidden=true;document.body.classList.remove('qlock');dmLobby.dataset.dmTab='0';dmLobby.showModal();dmLobbyRender();dmLobby.querySelector('.az-dm-close').focus();barAhead();return true;}
  function dmInstallLobby(){azPick.addEventListener('close',()=>{if(dmLobby?.open)dmLobbyRender();});$('world').addEventListener('click',event=>{const entry=event.target.closest('[data-dungeon-entry]');if(!entry)return;event.preventDefault();event.stopImmediatePropagation();const sign=event.target.closest('.dm-sign');if(sign){S.qsel=sign.dataset.dmQuest;S.hub=null;S.rare=null;S.qopen=true;renderMap();return;}if(entry.dataset.dungeonWings)wingsOpen(entry.dataset.dungeonWings);else dmOpenLobby(entry.dataset.dungeonEntry);},true);}
  function bindTail() {
    clearTimeout(autoTimer);
    const q = function (id, fn) { const el = $(id); if (el) el.addEventListener('click', fn); };
    q('again', startBattle); q('nextfight', startBattle); q('back', toPrep); q('stonerise', stoneRise); q('rnext', runNext); q('rrest', runRest); q('rauto', dungeonAuto); q('rexit', runExit);
    dmMountControls();
    if (run && run.state !== 'between') S.auto = false;
    if (S.auto && run && !run.dmAutoPaused) autoStep();
  }
  function runNext() { if(!run||run.state!=='between'||dungeonGearDialog?.open)return; clearTimeout(autoTimer); run.dmAutoPaused=false; run.inside=false; roomLeave(); $('result').hidden=true; beginBattle(B.roomKey(run),run.carry); }
  function runRest() {
    clearTimeout(autoTimer); roomMeals(); if (!roomRestCan()) return false;
    B.restStart(run); run.resting = true; run.restAt = Date.now(); roomDraw(); return true;
  }
  function runExit() {
    clearTimeout(autoTimer);
    run.state = 'exit'; S.hero.dungeon = null; vitalsAfterRun();
    resultShow('Вы вышли', ...runSummaryHtml());
  }
  /* Авто похода (владелец 2026-12-30: «если нет, надо сделать, чтобы садились пить и восстанавливались»): бой за боем до конца; кому-то не хватает здоровья или
     маны (B.restNeed) — отдых, нет еды и воды — ждёт, пока восстановит дух. Касание экрана выключает, как авто задания (autoTap, 225); гибель отряда — тоже. */
  function autoLabel() { return S.auto ? 'Стоп' : 'Авто'; }
  function autoSet(on) { S.auto = on; clearTimeout(autoTimer); resToolText('rauto', autoLabel()); if (!on && $('runstat')) $('runstat').textContent = roomShort(); }
  /* Подземелье ещё не пройдено до конца — «Авто» выключено, как и у входа (владелец 2026-12-31). */
  function dungeonAuto() { if (!wasCleared(run.dk)) return; autoSet(!S.auto); if (S.auto) { run.dmAutoPaused = false; autoStep(); } }
  function autoStep() {
    clearTimeout(autoTimer); if (!S.auto || !run || run.state !== 'between' || !$('runstat')) return;
    const say = function (text, ms, next) { $('runstat').innerHTML = '<b>Авто: ' + text + '</b>'; autoTimer = setTimeout(next || autoStep, ms); };
    if (autoBusy()) say('ждём', 1000);
    else if (run.resting) say('отдыхаем', 300);
    else if (B.restNeed(run) && runRest()) say('отдыхаем', 300);
    else if (B.restNeed(run)) { roomDraw(); const short = roomShort(); say('ждём здоровье и ману' + (short && '. ' + short), 1000); }
    else say('идём дальше', 1500, runNext);
  }
  /* Экран похода без боя: пропущенный забег и отряд, который вернулся после гибели (187). */
  function runScreen() {
    clearTimeout(timer); clearTimeout(autoTimer); st = null; logClear();
    battleShow();
    $('tokens').innerHTML = ''; $('aggro').innerHTML = ''; $('skillbar').innerHTML = ''; $('enr').textContent = ''; $('room').textContent = ''; $('fgoals').innerHTML = '';
    $('bossbar').classList.remove('on'); $('card').hidden = true; fightOver(); $('cast').hidden = true;
    sceneShow();
  }
  function skipRun() { if (!autoAllowed()) return;
    run = newDungeonRun();
    B.simulateRun(run); const worn = gearFall(S.hero, run.falls[run.party.findIndex(function (p) { return p.key === 'me'; })] || 0); vitalsAfterRun();
    runScreen();
    const ok = run.state === 'cleared';
    if (ok && qState(S.enc) === 1) setQ(S.enc, 2);
    resultShow(ok ? 'Победа' : run.state === 'exit' ? 'Вы вышли' : 'Поражение', ...runSummaryHtml(worn));
  }

  function toPrep() {
    S.polyOn = false;
    const amb = S.amb, won = !!(st && st.result === 'win');
    if (S.hero && run && run.state !== 'wipe') S.hero.dungeon = null; /* ушёл из похода сам */
    if (vitalsFighting()) { battleWear(st); vitalsAfterBattle(st); } else if (run && run.state === 'between') vitalsAfterRun(); /* ушёл посреди боя или похода */
    clearTimeout(timer); clearTimeout(autoTimer); st = null; run = null; S.amb = null; playing = false;
    showWorld('map');
    if (amb && won && amb.resume) amb.resume();
    else {
      const lost = amb && (amb.fail || function () { $('jmsg').textContent = 'Засада не отбита.'; });
      if (S.hero && S.hero.spirit) spiritRun(lost); else if (lost) lost(); else dungeonResume();
    }
  }

