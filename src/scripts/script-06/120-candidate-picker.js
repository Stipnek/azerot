  let azSlot=-1, azRole='all', azReturn=null;
  const azPick=document.createElement('dialog');azPick.className='az-sheet compbag-pick ui-win';azPick.setAttribute('aria-label','Подбор спутника');document.body.append(azPick);
  let azRarity='all',azSort='level';
  function azCandidateMeta(button){const key=button.dataset.candidate,g=tavRec(key);return {button,key,level:hLevel(key),rarity:g.r,stars:g.k,power:azSort==='power'?kPower(key):0};}
  function azCandidateCompare(a,b){
    const gone=azGoneRank(a.key)-azGoneRank(b.key);if(gone)return gone;
    if(azSort==='power')return b.power-a.power||b.level-a.level||b.rarity-a.rarity||b.stars-a.stars||a.key.localeCompare(b.key);
    if(azSort==='rarity')return b.rarity-a.rarity||b.stars-a.stars||b.level-a.level||a.key.localeCompare(b.key);
    return b.level-a.level||b.rarity-a.rarity||b.stars-a.stars||a.key.localeCompare(b.key);
  }
  /* PLAY-17 + PARTY-02 (владелец, 27 ноября): компактные фильтры подбора; CSS здесь, чтобы не трогать styles-24 (проверка CSS по эталону). */
  function azPickerCompactStyle(){if(document.getElementById('az-picker-compact'))return;const s=document.createElement('style');s.id='az-picker-compact';s.textContent='.compbag-pick .az-buttons:has([data-role]){gap:6px;margin-block:6px}.compbag-pick .az-buttons:has([data-picker-sort]){grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:8px;margin-block:6px 10px}.compbag-pick label:has(select){font-size:0;gap:0}.compbag-pick label:has(select) select{font-size:.9rem;min-height:40px}.compbag-pick [data-candidate]{overflow:hidden}';document.head.appendChild(s);}
  function azCandidates(){
    azPickerCompactStyle();
    azCandidatesBase();
    const list=azPick.querySelector('.az-candidates'),rows=Array.from(list.querySelectorAll('[data-candidate]')).map(azCandidateMeta).filter(row=>azRarity==='all'||row.rarity===Number(azRarity)).sort(azCandidateCompare);
    list.replaceChildren();
    for(const row of rows){
      const b=row.button,g=tavRec(row.key),rarity=RAR[row.rarity];
      b.style.setProperty('border','2px solid '+rarity.c,'important');b.style.setProperty('--rc',rarity.c);
      const bonus=rarity.n+' · +'+Math.round(tavBonus(g)*100)+'% к комплекту';b.title=bonus;b.dataset.rarity=String(row.rarity);
      b.setAttribute('aria-label',heroName(row.key)+', '+row.level+' уровень, '+rarity.n+', +'+Math.round(tavBonus(g)*100)+'% к комплекту, '+row.stars+' звёзд');list.append(b);
    }
    if(!rows.length)list.textContent='Нет свободных полученных спутников под выбранные фильтры.';
    const controls=document.createElement('div');controls.className='az-buttons';
    function selectControl(title,data,entries,current,change){const label=document.createElement('label'),select=document.createElement('select');label.append(title+' ');select.setAttribute('aria-label',title);select.setAttribute(data,'');for(const [value,text] of entries){const option=document.createElement('option');option.value=String(value);option.textContent=text;select.append(option);}select.value=current;select.onchange=()=>{change(select.value);azCandidates();azPick.querySelector('['+data+']')?.focus();};label.append(select);controls.append(label);}
    selectControl('Редкость спутника','data-picker-rarity',[['all','Любая редкость'],...RAR.map((r,i)=>[String(i),r.n])],azRarity,value=>{azRarity=value;});
    selectControl('Сортировка спутников','data-picker-sort',[['level','По уровню'],['rarity','По редкости'],['power','По силе']],azSort,value=>{azSort=value;});
    list.before(controls);
  }
  /* «Убрать из отряда» — только из окна подземелья: в «Составе» для этого крестик на ячейке (владелец 2026-12-26). */
  function azCandidatesBase(){

    const old=S.party[azSlot];
    azPick.innerHTML='<header><h2>'+ (old?'Заменить: '+esc(heroName(old)):'Добавить спутника') +'</h2><button type="button" class="ui-close" data-close aria-label="Закрыть">Закрыть</button></header><div class="az-buttons">'+PT_ROLES.map(r=>'<button type="button" class="ui-tab" data-role="'+r[0]+'" aria-pressed="'+(azRole===r[0])+'">'+r[1]+'</button>').join('')+'</div><div class="az-candidates"></div>'+(old&&dmLobby?.open?'<button type="button" class="btn" data-remove>Убрать из отряда</button>':'');
    const list=azPick.querySelector('.az-candidates');
    const keys=Object.keys(S.hero.tav?.coll||{}).filter(k=>clsOf(k)&&!S.party.includes(k)&&rosterKeys().includes(k)).filter(k=>azRole==='all'||B.specOf(clsOf(k),specKey(k)).role===azRole).sort((a,b)=>hLevel(b)-hLevel(a));
    for(const k of keys){const b=document.createElement('button');b.type='button';b.dataset.candidate=k;const cls=B.CLASSES[clsOf(k)],sp=B.specOf(clsOf(k),specKey(k));b.className='compbag-comp ui-card ui-rare';b.innerHTML='<span class="compbag-portrait">'+classBadge(clsOf(k),specKey(k))+'</span><b class="compbag-level" aria-label="Уровень '+hLevel(k)+'">'+hLevel(k)+'</b><strong>'+esc(heroName(k))+'</strong><small>'+esc(cls.name+' · '+sp.name)+'</small><span class="compbag-stars">'+esc(starsTxt(tavRec(k).k))+'</span>';list.append(b);}
    if(!keys.length)list.textContent=azRole==='all'?'Нет свободных полученных спутников.':'Нет свободных спутников этой роли.';
  }
  function azOpen(i,trigger){if(i<1)return;azSlot=i;azRole='all';azRarity='all';azSort='level';azReturn=trigger;azCandidates();azPick.showModal();}
  azPick.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-close'))return azPick.close();if(b.dataset.role){azRole=b.dataset.role;azCandidates();azPick.querySelector('[aria-pressed=true]')?.focus();return;}
    const k=b.dataset.candidate,old=S.party[azSlot];if(b.hasAttribute('data-remove')&&old&&old!=='me'){azPick.close();azLeave(old);return;}else if(k&&azSlot<maxSize()&&azSlot<=S.party.length&&tavRec(k)&&rosterKeys().includes(k)&&!S.party.includes(k)){if(old){S.party.splice(azSlot,1,k);azLeft(old);}else S.party.push(k);S.ptSel=k;}else return;completeTutorialParty();save();azPick.close();renderPrep();azSlotFocus(azSlot);});
  azPick.addEventListener('close',()=>{if(azReturn?.isConnected)azReturn.focus();});
  let azCandidateHold=null,azCandidateBlocked=null,azCandidateBlockUntil=0;
  function azCancelCandidateHold(){if(azCandidateHold){clearTimeout(azCandidateHold.timer);azCandidateHold=null;}}
  azPick.addEventListener('pointerdown',e=>{
    azCancelCandidateHold();
    const b=e.target.closest('[data-candidate]');
    if(!b||e.isPrimary===false||(e.pointerType==='mouse'&&e.button!==0))return;
    azCandidateBlocked=null;
    const p={button:b,id:e.pointerId,x:e.clientX,y:e.clientY,timer:null};
    azCandidateHold=p;
    p.timer=setTimeout(()=>{
      if(azCandidateHold!==p)return;
      azCandidateHold=null;
      if(!azPick.open||!b.isConnected||!tavRec(b.dataset.candidate))return;
      azCandidateBlocked=b;azCandidateBlockUntil=Infinity;
      azInspect(b.dataset.candidate,b);
    },800);
  });
  document.addEventListener('pointermove',e=>{
    const p=azCandidateHold;
    if(p&&e.pointerId===p.id&&Math.hypot(e.clientX-p.x,e.clientY-p.y)>10)azCancelCandidateHold();
  },true);
  function azEndCandidateHold(){azCancelCandidateHold();if(azCandidateBlocked)azCandidateBlockUntil=performance.now()+1000;}
  document.addEventListener('pointerup',azEndCandidateHold,true);
  document.addEventListener('pointercancel',azEndCandidateHold,true);
  azPick.addEventListener('scroll',azCancelCandidateHold,true);
  azPick.addEventListener('close',()=>{azCancelCandidateHold();azCandidateBlocked=null;});
  azPick.addEventListener('contextmenu',e=>{if(e.target.closest('[data-candidate]'))e.preventDefault();});
  azPick.addEventListener('click',e=>{
    const b=e.target.closest('[data-candidate]');
    if(b&&b===azCandidateBlocked&&performance.now()<=azCandidateBlockUntil){
      e.preventDefault();e.stopImmediatePropagation();azCandidateBlocked=null;
    }
  },true);
  const azDetail=document.createElement('dialog');azDetail.className='az-sheet ui-win';azDetail.setAttribute('aria-label','Герой коллекции');document.body.append(azDetail);
  let azInspectReturn=null;azDetail.addEventListener('close',()=>{if(azInspectReturn?.isConnected&&azPick.open)azInspectReturn.focus({preventScroll:true});azInspectReturn=null;});
  /* Карточка спутника в окне просмотра: без кнопок героя и выбора специализации (спек спутника задан выпадением). */
  function azInspectFill(box,k){box.innerHTML=heroCard(k);vitalsRefresh(box);box.querySelectorAll('[data-replace],[data-gohero],[data-spec]').forEach(n=>n.remove());}
  function azInspect(k,trigger){azInspectReturn=trigger||document.activeElement;const box=document.createElement('div');box.className='pt-card ui-panel';azInspectFill(box,k);azDetail.replaceChildren();const b=document.createElement('button');b.className='ui-close';b.textContent='Закрыть';b.onclick=()=>azDetail.close();azDetail.append(b,box);azDetail.showModal();}
  /* Ячейки «Состава» (владелец 2026-12-26: «чтобы не раздражало убирать и ставить, но надо и инфу по персонажу»): касание спутника показывает его
     карточку ниже, крестик в углу убирает сразу. Кого убрали или заменили — первым в списке «+», чтобы вернуть одним касанием. */
  let azGone={hero:null,keys:[]};
  function azGoneRank(k){const i=azGone.hero===S.hero?azGone.keys.indexOf(k):-1;return i===-1?azGone.keys.length:i;}
  function azLeft(k){azGone={hero:S.hero,keys:[k].concat(azGone.hero===S.hero?azGone.keys.filter(x=>x!==k):[])};}
  function azSlotFocus(i){const cell=$('slots').children[Math.min(i,$('slots').children.length-1)];if(cell)(cell.querySelector('.slot')||cell).focus();}
  function azLeave(k){const i=S.party.indexOf(k);if(i<1)return;S.party.splice(i,1);azLeft(k);if(S.ptSel===k)S.ptSel='me';completeTutorialParty();save();renderPrep();azSlotFocus(i);}
  $('prep').addEventListener('click', function (ev) {
    const empty=ev.target.closest('[data-empty-slot]'),tile=ev.target.closest('#roster .rt');
    if(empty){azOpen(Number(empty.dataset.emptySlot),empty);return;}
    const leave=ev.target.closest('[data-leave]'),swap=ev.target.closest('[data-replace]');
    if(leave){azLeave(leave.dataset.leave);return;}
    if(swap){azOpen(S.party.indexOf(swap.dataset.replace),swap);return;}
    if(tile){azInspect(tile.dataset.sel);return;}
    const spB = ev.target.closest('[data-spec]');
    const sel = ev.target.closest('[data-sel]');
    const flt = ev.target.closest('[data-flt]');
    if (ev.target.closest('#pt-head')) { openAnalytics(); return; }
    if (ev.target.closest('[data-gohero]')) { showWorld('hero'); return; }
    if (flt) { S.ptF.role = flt.dataset.flt; S.rosPage = 0; renderPrep(); return; }
    if (sel) { const at = Array.from($('slots').children).indexOf(sel.parentElement); S.ptSel = sel.dataset.sel; $('msg').textContent = ''; renderPrep(); if (at !== -1) azSlotFocus(at); return; }
    if (!spB) return;
    $('msg').textContent = '';
    if(tavRec(spB.dataset.cls) || !canSpecialize(spB.dataset.cls))return; const cls = B.CLASSES[clsOf(spB.dataset.cls)]; if (!cls || !cls.specs[spB.dataset.spec]) return; S.specs[spB.dataset.cls] = spB.dataset.spec;
    save();
    renderPrep();
  });
  function setAllLevels(l) { if (!S.hero) return; l = Math.max(1, Math.min(B.XPC.cap, l)); Object.keys(B.CLASSES).concat(Object.keys((S.hero.tav && S.hero.tav.coll) || {})).forEach(function (k) { S.hero.hxp[k] = B.xpAt(l); }); S.hero.hxp.me = B.xpAt(l); syncLevel(); save(); }
  $('lv-minus').addEventListener('click', function () { setAllLevels(S.level - 1); renderMore(); });
  $('lv-plus').addEventListener('click', function () { setAllLevels(S.level + 1); renderMore(); });
  $('chk-auto').addEventListener('change', function () { S.auto = $('chk-auto').checked; save(); });
  $('chk-test').addEventListener('change', function () { S.testClear = $('chk-test').checked; if (!S.testClear) { S.auto = false; clearTimeout(autoTimer); } save(); updateRunOpts(); });
  $('skipbtn').addEventListener('click', function () {
    if (battleParty().length > encOf(S.enc).size) { $('jmsg').textContent = B.DUNGEONS[S.enc.slice(8)].into + ' идёт до ' + encOf(S.enc).size + ' героев.'; return; }
    skipRun();
  });
