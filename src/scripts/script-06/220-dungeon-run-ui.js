  function statusLine() {
    const x = B.runStatus(run);
    return 'Отряд: ХП ' + Math.round(x.avgHp * 100) + '%, павших ' + x.dead + (x.minMana === null ? '' : ', мана лекаря ' + Math.round(x.minMana * 100) + '%') + '. Отдыхов осталось: ' + run.rests + '.';
  }
  /* Кто воскресил и вылечил отряд после комнаты (B.partyAid): павших с одним спасителем — одной фразой. */
  function aidLine() { return aidText(run.aid || [], function (i) { const p = run.party[i]; return p.nm || B.CLASSES[p.cls].name; }); }
  function aidText(aid, name) {
    const raised = new Map(), out = [], back = aid.filter(function (a) { return a.act === 'return'; }).map(function (a) { return name(a.target); });
    aid.forEach(function (a) {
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
    return (bag ? 'Второй отдых — на еде из сумки' : 'Второй отдых — с магом или со своей едой и водой, их продаёт торговец') + ': ' + [part('health', n.food), part('mana', n.water)].filter(Boolean).join(' и ') + '. Старая тоже годится, но восстановит меньше.';
  }
  function lobbyParty() { return S.party.map(function (k) { return { cls: clsOf(k), level: hLevel(k) }; }); }
  /* Итог забега и экран между комнатами: [середина окна, кнопки] для resultShow. */
  function runSummaryHtml() {
    if (run.state === 'cleared') setCleared(run.dk);
    const bosses = function (rooms) { return rooms.filter(function (k) { return B.DUNGEON_LOOT[k]; }).length; };
    const loot = lootStacks(run.loot.map(function (l) { return { item: questLootItem(l.itemId), count: l.count }; }));
    return ['<div class="ui-line"></div><h3>' + (run.state === 'cleared' ? 'Подземелье пройдено' : run.state === 'exit' ? 'Отряд вышел с добычей' : 'Забег окончен') + '</h3><p>Боссов убито: ' + bosses(run.rooms.slice(0, run.kills)) + ' из ' + bosses(run.rooms) + ' · опыт: ' + run.xp + ' · отдыхов: ' + run.usedRest + '</p>' +
      (loot.length ? '<h3>' + (run.dmLootReady ? 'Добыча с боссов' : 'Трофеи боссов (справочно, не в сумке)') + '</h3><div class="ui-items">' + loot.map(function (l) { return run.dmLootReady ? lootRowHtml(l.item, l.count) : azItemReceiptHtml(l.item, l.count, true); }).join('') + '</div>' : ''),
      '<button class="btn" id="again">Новый забег</button><button class="btn" id="back">На карту</button>'];
  }
  /* После победы цели задания ещё не выполнены: следующий бой сразу, без карты (владелец 2026-12-24: «кнопку „Следующий бой“ делай»). */
  function questNextFight() { return !!(st && st.questK && st.questK === S.enc && !S.amb && qState(S.enc) === 1 && !questKillsDone(QUESTS[qIdx(S.enc)])); }
  function foesLeft() { const l = run.left[B.roomKey(run)]; return l ? ', врагов в комнате: ' + l.length : ''; }
  function tailHtml() {
    if (run && run.state === 'wipe' && S.hero && S.hero.dungeon) return ['', '<button class="btn" id="again">Ещё раз</button><button class="btn" id="back">На карту</button>']; /* поход не окончен (187) */
    if (run && run.state === 'between') {
      const next = B.ENCOUNTERS[B.roomKey(run)];
      return ['<div class="ui-line"></div><h3 id="rnextname">Дальше: ' + esc(next ? next.name : 'следующий босс') + '</h3><p class="hint">' + esc(B.DUNGEONS[run.dk].name) + ', побеждено ' + run.kills + ' из ' + run.rooms.length + foesLeft() + '</p>' + aidHtml() +
        '<p class="hint" id="runstat">' + statusLine() + '</p>' + slotRow(),
        '<button class="btn" id="rrest" title="Полностью восстановить отряд"' + (run.rests > 0 ? '' : ' disabled') + '>' + restLabel() + '</button><button class="btn" id="rexit">Выйти с добычей</button><button class="go" id="rnext">' + (B.ENCOUNTERS[B.roomKey(run)].enemies.some(k=>B.ENEMIES[k].boss)?'К следующему боссу':'В следующую комнату') + '</button>'];
    }
    if (run && (run.state === 'cleared' || run.state === 'wipe')) return runSummaryHtml();
    const win = !!st && st.result === 'win';
    return ['', (win ? questNextFight() ? '<button class="go" id="nextfight">Следующий бой</button>' : '' : '<button class="btn" id="again">Ещё раз</button>') + '<button class="btn" id="back">' + (S.amb && win ? 'Продолжить путь' : 'На карту') + '</button>'];
  }
  let dungeonGearDialog=null;
  function dmCanGear(){return !!S.hero&&!!run&&['between','cleared'].includes(run.state);}
  /* Смена вещей между комнатами останавливает автопереход до следующего боя — из сумки и кнопкой «Надеть» у добычи (360). */
  function dmGearPause(){if(!dmCanGear())return;clearTimeout(autoTimer);run.dmAutoPaused=true;if(S.auto&&$('runstat'))$('runstat').textContent=statusLine();}
  function dmOpenGear(item){if(!dmCanGear())return false;dmGearPause();const activeRun=run,hero=S.hero;if(!dungeonGearDialog){dungeonGearDialog=document.createElement('dialog');dungeonGearDialog.className='az-sheet';dungeonGearDialog.setAttribute('aria-label','Экипировка между боями');document.body.append(dungeonGearDialog);}const d=dungeonGearDialog;d.innerHTML='<p role="status"></p><div data-dm-bag data-close-label="Вернуться к забегу"></div>';const repaint=(saved,pick=null)=>{if(run!==activeRun||S.hero!==hero||!dmCanGear()){d.close();return;}d.querySelector('[role=status]').textContent=saved===false?'Не удалось сохранить изменения. Не закрывайте игру.':'Смена вещей не восстанавливает здоровье и ману. Автопереход приостановлен до следующего боя.';renderGearPanel(d.querySelector('[data-dm-bag]'),pick,repaint);};if(!d.open)d.showModal();if(typeof window!=='undefined')window.AzerotEquipmentWindow?.decorate(d,d.querySelector('[data-dm-bag]'));repaint(undefined,item);return true;}
  /* Необязательная комната, которую предлагают прямо перед последним боссом, пока в неё не зашли. */
  function dmDetour(){if(!run||run.state!=='between'||run.idx!==run.rooms.length-1)return null;const d=B.DUNGEONS[run.dk],key=run.found.find(k=>!run.rooms.includes(k)&&B.ENCOUNTERS[k]);return key?Object.assign({key},d.detours[key]):null;}
  function dmAddDetour(){const way=dmDetour();if(!way||dungeonGearDialog?.open)return false;clearTimeout(autoTimer);run.dmAutoPaused=true;run.rooms.splice(run.idx,0,way.key);if($('rdetour'))$('rdetour').disabled=true;if($('rnext'))$('rnext').textContent=way.next;if($('rnextname'))$('rnextname').textContent='Дальше: '+way.name;if($('runstat'))$('runstat').textContent=statusLine()+' Следующий бой — '+way.name+'. Дополнительного отдыха нет.';renderRoom();return true;}
  function dmMountControls(){if(!dmCanGear())return;const host=$('result'),put=(id,text,fn)=>{if(host.querySelector('#'+id))return;const b=gearButton(text,fn);b.id=id;(host.querySelector('#rnext')?.parentElement||host.querySelector('.btns')||host).append(b);};put('rgear','Сумка и вещи',()=>dmOpenGear());const way=dmDetour();if(way)put('rdetour',way.button,dmAddDetour);}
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
  /* PLAY-13 (владелец, 27 ноября): один значок входа для всех подземелий; размер от ширины карты (10%, 44–60 px) вместо 72×55, зеркалирование — flip в DUNGEONS. Арт не меняется; CSS добавляется здесь, чтобы не трогать styles-27 (проверка CSS по эталону). */
  function dmEntranceStyle(){if(document.getElementById('az-dm-entry-size'))return;const s=document.createElement('style');s.id='az-dm-entry-size';s.textContent='#dm-map-entry{width:clamp(44px,10%,60px)!important;height:auto!important;aspect-ratio:72/55}#dm-map-entry .mk{width:100%!important;height:100%!important}#dm-map-entry[data-flip] .mk{transform:scaleX(-1)!important}';document.head.appendChild(s);}
  function dmEntranceHtml(){const zone=S.mapZ||viewZone(),dk=Object.keys(B.DUNGEONS).find(k=>PLACES[B.DUNGEONS[k].at]?.z===zone);if(!dk)return '';const d=B.DUNGEONS[dk],p=PLACES[d.at];dmEntranceStyle();return '<button type="button" id="dm-map-entry" class="qn grp" data-dungeon-entry="'+dk+'"'+(d.flip?' data-flip=""':'')+' style="left:'+p.x+'%;top:'+p.y+'%" aria-label="'+esc(d.name)+': состав, боссы и добыча"><span class="mk" aria-hidden="true">Вход</span><span class="nmx">'+esc(d.name)+'</span></button>';}
  function dmLobbyAllowed(){return !!S.hero&&!S.walk&&!S.amb&&!run&&!playing&&!tavBusy&&!S.pick&&$('battle').hidden;}
  function dmLobbyRender(){
    if(!dmLobby||!dmLobby.open||S.hero!==dmLobbyHero)return;
    const dk=dmLobbyDungeon,d=B.DUNGEONS[dk],mage=B.hasWaterMage(lobbyParty()),bag=!mage&&dungeonSupplies(lobbyParty()),rests=B.dungeonRests(dk,lobbyParty(),bag),rooms=d.rooms,optional=(d.optional||[]).filter(k=>B.ENCOUNTERS[k]);
    const active=document.activeElement,oldSlot=active?.dataset.dmSlot??(active?.hasAttribute('data-dm-add')?String(S.party.length-1):null);
    dmLobby.innerHTML='<div class="az-dm-layout"><header class="az-dm-head"><div class="az-dm-emblem" aria-hidden="true"></div><div><div class="az-eyebrow">'+esc(d.place.toUpperCase())+' / ПОДЗЕМЕЛЬЕ</div><h2>'+esc(d.name)+'</h2></div><button type="button" class="ui-close az-dm-close" aria-label="Закрыть">×</button></header><nav class="az-dm-nav" aria-label="Разделы подготовки"></nav><div class="az-dm-scroll"><section><div class="az-dm-meta"></div><div class="az-dm-sectionhead"><h3>Ваш отряд</h3><span class="az-chip az-dm-count"></span></div><div data-dm-party></div><p data-dm-roles></p>'+slotRow()+'</section><section><div class="az-dm-sectionhead"><h3>Маршрут</h3><span class="az-chip">'+rooms.length+' основных · '+optional.length+(optional.length===1?' необязательный':' необязательных')+'</span></div><ol data-dm-bosses></ol></section><section><div class="az-dm-sectionhead"><h3>Возможная добыча</h3><span class="az-chip">Справочник</span></div><p class="az-dm-muted">Список по боссам. '+esc(d.lootText)+' Класс не важен: что герой не носит, можно продать.</p><div data-dm-loot></div></section><section><h3>Правила забега</h3><dl class="az-dm-rules"><dt>Опыт</dt><dd>'+B.dungeonXp(S.level,dk)+' за основные комнаты. Необязательный босс даёт опыт отдельно; награда за задание выдаётся один раз.</dd><dt>Восстановление</dt><dd>Здоровье и мана переносятся. После комнаты живые восстанавливают до '+Math.round(B.RECOVERY.hp*100)+'% максимума ХП и '+Math.round(B.RECOVERY.mana*100)+'% маны, не выше максимума. Павших воскрешают живой жрец (с '+B.CLASSIC_SPELLS.resurrection.ranks[0].level+' ур.) или паладин (с '+B.CLASSIC_SPELLS.redemption.ranks[0].level+' ур.) за свою ману. Кого не воскресили, возвращается сам к следующему бою: '+Math.round(B.RETURN.hp*100)+'% здоровья и маны. Живой жрец, друид или паладин лечит остальных до 100%. Отдых полностью восстанавливает отряд (на старой еде — частично); доступно: '+rests+'. '+mealRule(mage,bag)+' Смена вещей не лечит.</dd><dt>Выход</dt><dd>Можно выйти между боями с полученным. Перезагрузка сохраняет героя и добычу, но не продолжает забег.</dd><dt>Гибель отряда</dt><dd>Поход не кончается: дух бежит от кладбища ко входу, отряд встаёт с '+Math.round(B.RETURN.hp*100)+'% здоровья и маны и идёт в ту же комнату. Убитые враги и боссы остаются убитыми, раненые выздоравливают. Это сохраняется.</dd></dl></section></div><footer class="az-dm-footer"></footer></div>';
    dmLobby.querySelector('header button').onclick=()=>dmLobby.close();
    const body=dmLobby.querySelector('.az-dm-scroll'),panels=Array.from(body.children),nav=dmLobby.querySelector('nav'),tabs=[];
    function select(i){dmLobby.dataset.dmTab=String(i);panels.forEach((p,n)=>{p.hidden=n!==i;});tabs.forEach((t,n)=>t.setAttribute('aria-pressed',String(n===i)));body.scrollTop=0;}
    ['Отряд','Боссы','Добыча','Правила'].forEach((label,i)=>{const b=gearButton(label,()=>select(i));b.className='ui-tab';b.setAttribute('aria-controls','az-dm-panel-'+i);panels[i].id='az-dm-panel-'+i;tabs.push(b);nav.append(b);});
    select(Math.min(3,Math.max(0,Number(dmLobby.dataset.dmTab)||0)));
    const level=hLevel('me'),below=level<d.level,over=S.party.length>d.size,young=level<(d.minLevel||1),allowed=dmLobbyAllowed();
    dmLobby.querySelector('.az-dm-meta').innerHTML='<div class="az-dm-stat ui-panel '+(below?'az-warn':'')+'"><small>Уровень героя</small><strong>'+level+' <span>/ рекоменд. '+d.level+'</span></strong><small>'+(below?'Ниже рекомендации':'Уровень подходит')+'</small></div><div class="az-dm-stat ui-panel"><small>Маршрут</small><strong>'+rooms.length+' <span>основных боёв</span></strong><small>'+optional.length+' по выбору'+(optional.length&&optional.every(k=>d.rare&&d.rare[k])?', если встретится':'')+'</small></div><div class="az-dm-stat ui-panel"><small>Запас отряда</small><strong>'+rests+' <span>'+(rests===1?'полный отдых':rests>=2&&rests<=4?'полных отдыха':'полных отдыхов')+'</span></strong><small>'+(mage?'С водой мага':bag?(bag.weak?'Последний — на старой еде, неполный':'С едой из сумки'):'Между боями')+'</small></div>';
    dmLobby.querySelector('.az-dm-count').textContent=S.party.length+' / '+d.size+' занято';
    const party=dmLobby.querySelector('[data-dm-party]'),roles={tank:0,heal:0,dd:0};
    S.party.forEach((k,i)=>{const cls=clsOf(k),sp=B.specOf(cls,specKey(k));roles[sp.role]++;const b=i===0?document.createElement('div'):gearButton('',()=>{if(dmLobbyAllowed())azOpen(i,b);});b.className='az-dm-member ui-card';b.dataset.dmSlot=String(i);b.innerHTML='<span class="az-dm-portrait">'+classBadge(cls,specKey(k))+'</span><span><small>'+ (i===0?'Вы · лидер':'В отряде · заменить')+'</small><strong>'+esc(heroName(k)||B.CLASSES[cls].name)+'</strong><small>'+hLevel(k)+' ур. · '+esc(RN[sp.role])+'</small></span>';party.append(b);});
    for(let i=S.party.length;i<d.size;i++){const next=i===S.party.length,b=next?gearButton('',()=>{if(dmLobbyAllowed())azOpen(S.party.length,b);}):document.createElement('div');b.className='az-dm-member az-dm-empty ui-card';if(next)b.dataset.dmAdd='';b.innerHTML='<span class="az-dm-portrait" aria-hidden="true">'+(next?'+':'·')+'</span><span><strong>'+(next?'Добавить соратника':'Свободное место')+'</strong><small>Слот '+(i+1)+' из '+d.size+'</small></span>';party.append(b);}
    const roleRow=dmLobby.querySelector('[data-dm-roles]');roleRow.innerHTML='<span class="az-chip">Танк: '+roles.tank+'</span><span class="az-chip">Лекарь: '+roles.heal+'</span><span class="az-chip">Бойцы: '+roles.dd+'</span>';
    const route=dmLobby.querySelector('[data-dm-bosses]'),loot=dmLobby.querySelector('[data-dm-loot]');
    const order=rooms.slice();order.splice(Math.max(0,order.length-1),0,...optional);
    for(const k of order){
      const e=B.ENCOUNTERS[k],opt=optional.includes(k),first=k===rooms[0],li=document.createElement('li');li.className='ui-panel';li.dataset.stage=opt?'optional':first?'next':'later';
      li.innerHTML='<span class="az-dm-step" aria-hidden="true">'+(opt?'◇':String(rooms.indexOf(k)+1).padStart(2,'0'))+'</span><div><strong>'+esc(e.name)+'</strong><small>'+e.level+' ур. · '+(opt?'Необязательный перед финалом'+(d.rare&&d.rare[k]?', встречается в '+d.rare[k]+'% походов':''):first?'Первый бой':'Ожидает впереди')+'</small><small>'+esc(e.tip||e.text||'')+'</small></div>';route.append(li);
      if(!B.DUNGEON_LOOT[k])continue;
      const details=document.createElement('details');details.className='ui-panel';details.innerHTML='<summary>'+esc(e.name)+' <small>варианты предметов</small></summary>';
      for(const {id,chance,count} of dmLootList(k)){
        const item=questLootItem(id),p=document.createElement('p');p.className='az-dm-item ui-item-row';
        const owned=inventoryCount(S.hero.items,id)>0,on=owned&&gearWornKeys(S.hero,item).length>0,gear=item.kind==='gear',wear=gear&&canEquipQuestGear(S.hero,item);
        const lines=questLootLines(S.hero,item).filter(line=>line[1]!=='r'&&line[1]!=='n').map(line=>line[0]);
        const [note,cls]=on?['Уже надето','n']:owned?['Уже есть в сумке','n']:!gear?['Можно продать торговцу','n']:!wear?['Для другого класса, можно продать','r']:level>=(item.requiredLevel||0)?['Подходит вашему герою','g']:['Подходит, но нужен уровень '+item.requiredLevel,'r'];
        p.innerHTML='<span class="ui-slot" aria-hidden="true">'+azItemIconHtml(item)+gearMarkHtml(gearMark(S.hero,item))+'</span><span class="ui-name"><b style="color:'+esc(item.color)+'">'+esc(item.name)+(count>1?' ×1–'+count:'')+'</b>'+['Шанс '+dmChance(chance),...lines].map(line=>'<small>'+esc(line)+'</small>').join('')+'<small class="'+cls+'">'+esc(note)+'</small></span>';details.append(p);
      }
      const world=dmWorldLoot(k);if(world.length){const p=document.createElement('p');p.className='hint';p.textContent='Из общей добычи мира: '+world.map(([name,chance])=>name+' вещь — '+dmChance(chance)).join(', ')+'.';details.append(p);}
      loot.append(details);
    }
    const footer=dmLobby.querySelector('footer'),note=document.createElement('div');note.className='az-dm-ready';note.id='az-dm-readiness';note.innerHTML='<strong>'+(young?'Вход с '+d.minLevel+' уровня':over?'Слишком большой отряд':!allowed?'Начало недоступно':below?'Можно начать · уровень ниже рекомендации':'Можно начать')+'</strong><small>'+(young?'Как в Classic: герой ещё мал для этого подземелья.':over?'Уберите лишних участников через занятый слот.':!allowed?'Дождитесь окончания текущего действия.':!roles.heal?'Лекаря нет. Далее: путь ко входу и первый бой.':'Далее: путь ко входу и первый бой.')+'</small>';footer.append(note);
    const start=gearButton('Начать забег',()=>{if(!dmLobbyAllowed()||S.hero!==dmLobbyHero||S.party.length>d.size)return;dmLobbyStarting=true;dmLobby.close();if(!enterDungeon(dk)){dmLobbyStarting=false;dmOpenLobby(dk);}});start.dataset.dmStart='';start.disabled=!allowed||over||young;start.setAttribute('aria-describedby',note.id);footer.append(start);
    if(oldSlot!==null){const slot=party.querySelector('button[data-dm-slot="'+oldSlot+'"]')||party.querySelector('button[data-dm-add]');if(slot&&!slot.closest('[hidden]'))slot.focus();}
  }
  function dmOpenLobby(dk){if(!B.DUNGEONS[dk]||!dmLobbyAllowed())return false;if(dmLobby?.open){dmLobbyRender();return true;}if(!dmLobby){dmLobby=document.createElement('dialog');dmLobby.id='dm-lobby';dmLobby.className='az-sheet az-review ui-win';document.body.append(dmLobby);dmLobby.addEventListener('close',()=>{if(!dmLobbyStarting&&S.hero===dmLobbyHero)S.enc=dmLobbyPrevious;dmLobbyHero=null;dmLobbyPrevious=null;});}dmLobbyDungeon=dk;dmLobby.setAttribute('aria-label','Подготовка: '+B.DUNGEONS[dk].name);dmLobbyHero=S.hero;dmLobbyPrevious=S.enc;dmLobbyStarting=false;S.enc='dungeon:'+dk;S.qopen=false;$('qsheet').hidden=true;document.body.classList.remove('qlock');dmLobby.dataset.dmTab='0';dmLobby.showModal();dmLobbyRender();dmLobby.querySelector('.az-dm-close').focus();return true;}
  function dmInstallLobby(){azPick.addEventListener('close',()=>{if(dmLobby?.open)dmLobbyRender();});$('world').addEventListener('click',event=>{const entry=event.target.closest('[data-dungeon-entry]');if(!entry)return;event.preventDefault();event.stopImmediatePropagation();dmOpenLobby(entry.dataset.dungeonEntry);},true);}
  function bindTail() {
    clearTimeout(autoTimer);
    const q = function (id, fn) { const el = $(id); if (el) el.addEventListener('click', fn); };
    q('again', startBattle); q('nextfight', startBattle); q('back', toPrep); q('rnext', runNext); q('rrest', runRest); q('rexit', runExit);
    dmMountControls();
    if (run && run.state === 'between' && S.auto && autoAllowed() && !run.dmAutoPaused) autoStep();
  }
  function runNext() { if(!run||run.state!=='between'||dungeonGearDialog?.open)return; clearTimeout(autoTimer); run.dmAutoPaused=false; $('result').hidden=true; beginBattle(B.roomKey(run),run.carry); }
  function takeRest() { if (!B.restRun(run)) return false; paySupplies(); dungeonKeep(); return true; }
  function restLabel() { return 'Отдохнуть' + (run.supplies && run.rests === 1 ? (run.supplies.weak ? ' со старой едой' : ' с едой из сумки') : '') + ' (' + run.rests + ')'; }
  function runRest() {
    clearTimeout(autoTimer);
    if (!takeRest()) return;
    $('runstat').innerHTML = statusLine() + ' Отряд отдохнул.';
    $('rrest').disabled = run.rests === 0; $('rrest').textContent = restLabel();
    renderRoom();
  }
  function runExit() {
    clearTimeout(autoTimer);
    run.state = 'exit'; S.hero.dungeon = null; vitalsAfterRun();
    resultShow('Вы вышли', ...runSummaryHtml());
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
  /* Экран похода без боя: пропущенный забег и отряд, который вернулся после гибели (187). */
  function runScreen() {
    clearTimeout(timer); clearTimeout(autoTimer); st = null; logClear();
    battleShow();
    $('tokens').innerHTML = ''; $('aggro').innerHTML = ''; $('skillbar').innerHTML = ''; $('enr').textContent = ''; $('room').textContent = '';
    $('bossbar').classList.remove('on'); $('card').hidden = true; $('cast').hidden = true;
    sceneShow();
  }
  function skipRun() { if (!autoAllowed()) return;
    run = newDungeonRun();
    B.simulateRun(run); paySupplies(); vitalsAfterRun();
    runScreen();
    const ok = run.state === 'cleared';
    if (ok && qState(S.enc) === 1) setQ(S.enc, 2);
    resultShow(ok ? 'Победа' : run.state === 'exit' ? 'Вы вышли' : 'Поражение', ...runSummaryHtml());
  }

  function toPrep() {
    S.polyOn = false;
    const amb = S.amb, won = !!(st && st.result === 'win');
    if (S.hero && run && run.state !== 'wipe') S.hero.dungeon = null; /* ушёл из похода сам */
    if (vitalsFighting()) vitalsAfterBattle(st); else if (run && run.state === 'between') vitalsAfterRun(); /* ушёл посреди боя или похода */
    clearTimeout(timer); clearTimeout(autoTimer); st = null; run = null; S.amb = null; playing = false;
    showWorld('map');
    if (amb && won && amb.resume) amb.resume();
    else {
      const lost = amb && (amb.fail || function () { $('jmsg').textContent = 'Засада не отбита: ничего не потеряно, попробуй ещё раз.'; });
      if (S.hero && S.hero.spirit) spiritRun(lost); else if (lost) lost(); else dungeonResume();
    }
  }

