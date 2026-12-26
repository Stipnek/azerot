  /* gender и look — внешность героя (055): выбираются на последнем шаге, идут в сохранение как есть. */
  const CR = { race: 'human', cls: 'warrior', gender: 'male', look: 'male-1', name: '', step: 0 };
  const CR_STEPS = ['Раса', 'Класс', 'Внешность и имя'];
  /* Фракции (владелец 2026-12-24): Орда видна, но неактивна; нажатие говорит, что она в разработке. */
  function factionButtons() {
    const F = (window.__crestUIAssets || {}).factions || {};
    return [['alliance', 'Альянс', 'Создание героя'], ['horde', 'Орда', 'В разработке']].map(function (f) {
      return '<button type="button" class="cr-faction ui-card" data-faction="' + f[0] + '" ' + (f[0] === 'horde' ? 'aria-disabled="true"' : 'aria-pressed="true"') + '>' + (F[f[0]] ? '<img src="' + F[f[0]].data + '" alt="" width="32" height="32">' : '') + '<span>' + f[1] + '<small>' + f[2] + '</small></span></button>';
    }).join('');
  }
  /* Последний шаг: вместо галереи — сам герой, как в создании персонажа WoW; слева пол, по бокам стрелки. */
  function lookStage() {
    const stage = $('cr-stage'), pick = function (sel) { renderLook(); stage.querySelector(sel).focus({ preventScroll: true }); };
    function renderLook() {
      const box = heroLookBox(CR, function (look, side) { setHeroLook(CR, look); pick('.az-look-btn.' + side); }, 'Внешность'), g = document.createElement('div');
      g.className = 'cr-gender'; g.setAttribute('role', 'group'); g.setAttribute('aria-label', 'Пол героя');
      g.innerHTML = [['male', 'Мужчина'], ['female', 'Женщина']].map(function (x) { return '<button type="button" data-gender="' + x[0] + '" aria-label="' + x[1] + '" aria-pressed="' + (CR.gender === x[0]) + '"></button>'; }).join('');
      g.onclick = function (ev) {
        const b = ev.target.closest('[data-gender]'); if (!b || b.dataset.gender === CR.gender) return;
        CR.gender = b.dataset.gender; CR.look = CR.gender + CR.look.slice(CR.look.indexOf('-')); pick('[data-gender="' + CR.gender + '"]');
      };
      box.append(g); stage.replaceChildren(box);
    }
    renderLook();
  }
  function crAllowed(k) { return RACES[CR.race].classes.indexOf(k) !== -1; }
  // WoW race portrait icons, not official website artwork. Network links are unverified.
  function creationRaceIcon(key, label) {
 const P=window.__crestUIAssets, a=P&&P.races[key];
 if(!a)return esc(label||'');
 if(typeof AZ_ASSET_REGISTRY!=='undefined'&&AZ_ASSET_REGISTRY.assets&&!P.registryBound){
  Object.keys(P.races).forEach(function(k){const x=P.races[k],old=AZ_ASSET_REGISTRY.assets['raceportrait:'+k]||{};AZ_ASSET_REGISTRY.assets['raceportrait:'+k]=Object.assign({},old,{name:x.label,icon:x.icon,url:x.data,sourceUrl:x.sourceUrl,category:'creation-race-icon',embedded:true,verified:false,verificationStatus:'LOCAL_DECODE_PASSED_VISUAL_REVIEW_REQUIRED'});});
  Object.keys(P.factions).forEach(function(k){const x=P.factions[k];AZ_ASSET_REGISTRY.assets['factioncrest:'+k]={name:x.label,icon:x.icon,url:x.data,sourceUrl:x.sourceUrl,category:'faction-crest',embedded:true,verified:false,verificationStatus:'LOCAL_DECODE_PASSED_VISUAL_REVIEW_REQUIRED'};});P.registryBound=true;
 }
 return '<span class="az-race-portrait ready"><img src="'+a.data+'" alt="'+esc(label||a.label)+'" width="64" height="64"></span>';
}
  const CR_RACE_LORE = {"human":{"subtitle":"Стойкость. Честь. Новое начало.","home":"Штормград · Восточные королевства","text":"Люди Штормграда пережили войны и утраты, но не потеряли решимости. Их сила — в умении объединяться, приспосабливаться и снова подниматься после поражений.","tone":"#d5b16c"},"dwarf":{"subtitle":"Камень помнит. Сталь защищает.","home":"Стальгорн · Хаз Модан","text":"Среди заснеженных гор живут стойкие дварфы Стальгорна — искусные мастера и бесстрашные исследователи. Их влекут древние руины и тайны собственного происхождения.","tone":"#cfa789"},"gnome":{"subtitle":"Маленький рост. Большие открытия.","home":"Гномреган · Дун Морог","text":"Изобретательные гномы славятся острым умом и смелыми идеями. Даже потеряв родной Гномреган, они сохраняют любопытство, бодрость и веру в следующее великое открытие.","tone":"#d6a6cc"},"nelf":{"subtitle":"Под сенью древних лесов.","home":"Тельдрассил · Калимдор","text":"Древние ночные эльфы веками хранили леса Калимдора. Их история связана с магией, тяжёлыми испытаниями и нерушимой привязанностью к природе.","tone":"#a8b5db"}};

  let crGalleryTimer = null, crGalleryEpoch = 0, crGalleryPaused = false;
  function stopCrGallery() {
    clearTimeout(crGalleryTimer); crGalleryTimer = null; crGalleryEpoch++;
  }
  function crAbilityCard(d, type, cooldown) {
    return '<article class="creator-ability"><div class="creator-ability-icon">' + wowIcon(d) + '</div><div><small>' + type + '</small><h3>' + esc(d.name) + '</h3><p>' + esc(d.text) + '</p>' + (cooldown ? '<span class="creator-cd">Восстановление: ' + secTxt(cooldown * B.ROUND_SEC) + '</span>' : '') + '</div></article>';
  }
  function startCrGallery(race, cls, hostId) {
    const host = $(hostId || 'cr-stage'), epoch = crGalleryEpoch, keys = cls ? AZ_ASSET_REGISTRY.raceClassGallery[race+':'+cls] || [] : AZ_ASSET_REGISTRY.creationGalleryByRace[race] || [];
    window.AzerotArtDiagnostics = window.AzerotArtDiagnostics || {};
    const diagnostics = window.AzerotArtDiagnostics[(hostId || 'cr-stage') + ':' + (cls || race)] = {events:[]};
    const layers = Array.from(host.querySelectorAll('.creator-art')), status = host.querySelector('.creator-art-status');
    const pause = host.querySelector('[data-creator-pause]'), next = host.querySelector('[data-creator-next]');
    const source = host.querySelector('.creator-source'), counter = host.querySelector('.creator-art-count');
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let current = -1, active = 0, busy = false, failed = new Set();
    function valid() { return epoch === crGalleryEpoch && host.isConnected && !host.closest('[hidden]'); }
    if(!keys.length){ status.textContent='Подходящая иллюстрация ещё не добавлена';pause.hidden=true;next.hidden=true;counter.textContent='';return; }
    function schedule() {
      clearTimeout(crGalleryTimer);
      if (valid() && !crGalleryPaused && !reduced && keys.length > 1 && failed.size < keys.length - 1)
        crGalleryTimer = setTimeout(function () { show((current + 1) % keys.length, 0); }, 10000);
    }
    function show(index, attempts) {
      if (!valid() || busy || !keys.length) return;
      if (attempts >= keys.length) { status.textContent = 'Иллюстрации недоступны. Выбор расы работает.'; host.classList.add('creator-art-error'); return; }
      const asset = AZ_ASSET_REGISTRY.assets[keys[index]];
      if (!asset || asset.race !== race || (cls && asset.characterClass !== cls)) { diagnostics.events.push({status:'blocked_identity_mismatch',key:keys[index]}); failed.add(index); show((index + 1) % keys.length, attempts + 1); return; }
      busy = true;
      const preload = new Image(); preload.referrerPolicy = 'no-referrer';
      const urls = [asset.url].concat(asset.fallbackUrls || []); let candidate = 0;
      let settled = false;
      let timeout = setTimeout(failure, 12000);
      function failure() {
        if (settled) return; settled = true; clearTimeout(timeout); busy = false;
        if (!valid()) return;
        if (candidate + 1 < urls.length) {
          diagnostics.events.push({status:'candidate_failed',url:urls[candidate]});
          settled = false; busy = true; timeout = setTimeout(failure,12000); preload.src = urls[++candidate]; return;
        }
        diagnostics.events.push({status:'load_error',key:keys[index]});
        failed.add(index);
        if (current >= 0) { status.textContent = 'Часть иллюстраций недоступна'; schedule(); }
        else show((index + 1) % keys.length, attempts + 1);
      }
      preload.onerror = failure;
      preload.onload = function () {
        const decoded = preload.decode ? preload.decode() : Promise.resolve();
        decoded.then(function () {
          if (settled) return; settled = true; clearTimeout(timeout); busy = false;
          if (!valid()) return;
          failed.delete(index);
          const target = current < 0 ? active : 1 - active;
          layers[target].src = urls[candidate]; layers[target].alt = asset.name + (cls ? ' — иллюстрация класса' : ' — иллюстрация расы');
          diagnostics.current = {key:keys[index],url:urls[candidate],width:preload.naturalWidth,height:preload.naturalHeight};
          layers[target].classList.add('visible');
          if (current >= 0) layers[active].classList.remove('visible');
          active = target; current = index;
          host.classList.add('creator-has-art'); host.classList.remove('creator-art-error');
          status.textContent = asset.name + ' · Hearthstone / Blizzard';
          counter.textContent = (index + 1) + ' / ' + keys.length;
          source.href = asset.source; source.hidden = false;
          schedule();
        }).catch(failure);
      };
      preload.src = urls[candidate];
    }
    function pauseLabel() {
      pause.textContent = crGalleryPaused || reduced ? 'Продолжить' : 'Пауза';
      pause.setAttribute('aria-pressed', String(crGalleryPaused || reduced));
      next.disabled = keys.length < 2;
      if (keys.length < 2) {pause.textContent = 'Иллюстрация';pause.disabled = true;}
      if (reduced) { pause.textContent = 'Без анимации'; pause.disabled = true; }
    }
    pause.addEventListener('click', function () { crGalleryPaused = !crGalleryPaused; pauseLabel(); if (crGalleryPaused) clearTimeout(crGalleryTimer); else schedule(); });
    next.addEventListener('click', function () { clearTimeout(crGalleryTimer); show((current + 1) % keys.length, 0); });
    pauseLabel(); show(0, 0);
  }
  function creatorStageHtml(race, cls) {
    const rc=RACES[race], cl=cls && B.CLASSES[cls];
    return '<div class="creator-art-backdrop">'+(cl ? classBadge(cls,startSpec(cls)) : creationRaceIcon(race,rc.name))+'</div><img class="creator-art" alt=""><img class="creator-art" alt=""><div class="creator-art-shade"></div><div class="creator-art-heading"><span>'+(cl?'ПУТИ АЗЕРОТА':'НАРОДЫ АЗЕРОТА')+'</span><h2>'+esc(cl ? rc.name+' · '+cl.name : rc.name)+'</h2><p>'+esc(cl ? (AZ_ASSET_REGISTRY.raceClassGallery[race+':'+cls] ? 'Иллюстрация выбранной расы и класса' : 'Значок класса · подходящий арт ещё не добавлен') : CR_RACE_LORE[race].subtitle)+'</p></div><div class="creator-art-controls"><span class="creator-art-count">—</span><button type="button" class="btn" data-creator-pause>Пауза</button><button type="button" class="btn" data-creator-next aria-label="Следующая иллюстрация">Следующая</button></div><div class="creator-art-footer"><span class="creator-art-status" role="status">Загрузка иллюстрации…</span><a class="creator-source" hidden target="_blank" rel="noopener noreferrer">Источник изображений</a></div>';
  }

  
window.__skillinfoDescribe=function(race,cls,level){const c=B.CLASSES[cls],r=B.RACES[race];return {race:race,cls:cls,level:Number(level)||1,name:c?c.name:'',initial:c?startSpec(cls):'',initialName:c?B.specOf(cls,startSpec(cls)).name:'',specLevel:SPEC_LEVEL,abilities:r?[{type:'Пассивная',name:r.passive.name,text:r.passive.text,cd:0,iconHtml:wowIcon(r.passive)},{type:'Активная',name:B.SKILLS[r.active].name,text:B.SKILLS[r.active].text,cd:B.SKILLS[r.active].cd,iconHtml:wowIcon(B.SKILLS[r.active])}]:[],specs:c?Object.keys(c.specs).map(function(k){const q=c.specs[k];return {key:k,name:q.name,role:q.role,skills:q.skills.map(function(id){const d=B.SKILLS[id];return {name:d.name,text:d.text};}),kit:skillinfoKit(cls,k,q)};}):[]};};
/* Владелец 2026-12-06: окно класса при создании — умения иконками с уровнем, отдельно таланты спека; карточка умения как в книге. */
function skillinfoKit(cls,spec,q){
  const one=function(id,level,talent){const d=B.SKILLS[id];if(!d)return null;const e=B.skillBook&&B.skillBook.entry(cls,id)||{};let when='';try{when=B.skillBook.when(cls,spec,id,false)||'';}catch(_){}
    const rule=(typeof fightChargeRule==='function'&&fightChargeRule(id))||skillCdTxt(id);return {id:id,name:d.name,text:d.text,when:when,classic:e.classic||'',level:level||1,talent:!!talent,meta:[d.mana!==undefined&&d.mana!==null?'мана '+d.mana:'',d.rage!==undefined?'ярость '+d.rage:'',d.energy?'энергия '+d.energy:'',e.passive?'пассивно':rule].filter(Boolean).join(' · '),iconHtml:wowIcon(d)};};
  let base=[];try{base=B.abilityProgression.slots(cls,spec,60).filter(function(x){return x.source==='level';}).map(function(x){return one(x.id,x.unlockLevel,false);});}catch(_){}
  if(!base.length)base=q.skills.map(function(id){return one(id,(B.ABILITY_UNLOCKS[cls+':'+spec]||{})[id]||1,false);});
  let tal=[];try{const r=B.specTalents.rules(cls,spec);if(r)tal=r.slots(60,{}).map(function(x){return one(x.id,x.unlockLevel,true);});}catch(_){}
  const seen={};return {base:base.filter(function(x){return x&&!seen[x.id]&&(seen[x.id]=1);}),talents:tal.filter(function(x){return x&&!seen[x.id]&&(seen[x.id]=1);})};
}
function skillinfoAbilityRow(race,er){const arr=[{type:'Пассивная',data:er.passive,cd:0},{type:'Активная',data:B.SKILLS[er.active],cd:B.SKILLS[er.active].cd}];return '<div class="skillinfo-abilities" role="group" aria-label="Расовые способности">'+arr.map(function(a,i){return '<button type="button" class="skillinfo-ability ui-card" data-skillinfo-kind="ability" data-skillinfo-race="'+race+'" data-skillinfo-index="'+i+'"><span aria-hidden="true">'+wowIcon(a.data)+'</span><span>'+esc(a.data.name)+'<small>'+a.type+(a.cd?' · '+secTxt(a.cd*B.ROUND_SEC):'')+'</small></span></button>';}).join('')+'</div><p class="skillinfo-hint">Наведи, выбери клавиатурой или нажми на способность для пояснения её эффекта в автобатлере.</p>';}

function renderCreate() {
/*FACTION_CONTEXT*/Promise.resolve().then(function(){try{const c={race:CR.race,cls:CR.cls,step:CR.step};window.__factionInitialContext=c;window.dispatchEvent(new CustomEvent('faction-context',{detail:c}));}catch(e){console.warn('factionpick context',e);}});

    stopCrGallery();
    const st=CR.step, rc=RACES[CR.race], c=B.CLASSES[CR.cls], lore=CR_RACE_LORE[CR.race], er=B.RACES[CR.race];
    $('create').style.setProperty('--creator-accent',lore.tone);$('create').dataset.step=st;
    $('cr-steps').innerHTML=CR_STEPS.map(function(t,i){return '<span class="stp'+(i===st?' on':'')+'"'+(i===st?' aria-current="step"':'')+'><span class="creator-stepnum">'+(i+1)+'</span>'+esc(t)+'</span>';}).join('');
    $('screen-races').innerHTML=Object.keys(RACES).map(function(key){return '<button type="button" class="screen-race ui-card" data-race="'+key+'" aria-pressed="'+(CR.race===key)+'"><span class="screen-mini">'+creationRaceIcon(key,RACES[key].name)+'</span><span>'+esc(RACES[key].name)+'</span></button>';}).join('');
    $('cr-factions').hidden=st!==0;if(st===0)$('cr-factions').innerHTML=factionButtons();
    if(st===2)lookStage();else $('cr-stage').innerHTML=creatorStageHtml(CR.race,st===0?null:CR.cls);
    $('cr-cap').textContent=st===0?lore.home:rc.name+' · '+c.name;
    $('cr-namebox').hidden=st!==2;
    $('cr-go').textContent=st<2?'Далее':'Создать героя';
    $('cr-back').textContent=st>0?'Назад':'Мои герои';
    let page='';
    if(st===0){
      page='<h2 class="screen-title">'+esc(rc.name)+'</h2><div class="skillinfo-actions"><button type="button" class="btn skillinfo-action" data-skillinfo-kind="race" data-skillinfo-race="'+CR.race+'">История народа</button></div>'+skillinfoAbilityRow(CR.race,er);
    }else if(st===1){
      page='<h2 class="screen-title">Выберите класс</h2><div class="screen-classes" role="group" aria-label="Класс героя">'+CR_CLASSES.map(function(key){const cl=B.CLASSES[key],ok=crAllowed(key);return '<button type="button" class="screen-class ui-card" data-crcls="'+key+'" aria-pressed="'+(CR.cls===key)+'" aria-disabled="'+!ok+'"><span>'+classBadge(key)+'</span><span>'+esc(cl.name)+(ok?'':'<small>недоступен</small>')+'</span></button>';}).join('')+'</div><div class="skillinfo-actions"><button type="button" class="btn skillinfo-action" data-skillinfo-kind="class" data-skillinfo-class="'+CR.cls+'">'+esc(c.name)+': класс и специализации</button></div><p class="skillinfo-hint">Сейчас: '+esc(B.specOf(CR.cls,startSpec(CR.cls)).name)+'. Другие специализации открываются с '+SPEC_LEVEL+' уровня.</p>';
    }else{
      page='<h2 class="screen-title">Имя героя</h2><div class="screen-summary ui-panel">'+classBadge(CR.cls)+'<span>'+esc(rc.name)+' · '+esc(c.name)+'<small>Уровень 1 · Альянс</small></span></div><label class="creator-name-label" for="cr-name">Как зовут героя?</label><p class="screen-note" id="creator-name-hint">От 2 до 12 букв, без пробелов и цифр.</p>';
    }
    $('cr-page').innerHTML=page;
    const about=$('cr-page').querySelector('.skillinfo-actions'); /* компьютер: рассказ о народе и классе — сразу в панели, без кнопки и окна */
    if(about&&PC_VIEW.matches){about.remove();$('cr-page').insertAdjacentHTML('beforeend','<div class="skillinfo-inline" data-kind="'+(st===0?'race':'class')+'" data-key="'+(st===0?CR.race:CR.cls)+'"></div>');if(window.__skillinfoInline)window.__skillinfoInline();} /* первый экран заполнит сам script-14, он грузится позже */
    if(st===2)$('cr-name').setAttribute('aria-describedby','creator-name-hint');else $('cr-name').removeAttribute('aria-describedby');
    if(st<2)startCrGallery(CR.race,st===0?null:CR.cls,'cr-stage');
    const pane=$('cr-page').parentElement;if(pane&&window.__mobileStep!==CR.step)pane.scrollTop=0;window.__mobileStep=CR.step;
  }


  function figHtml(cls, race) {
    const spr = null, rc = RACES[race];
    return spr ? '<img src="' + spr.idle + '" alt="" style="--rx: ' + rc.rx + '; --ry: ' + rc.ry + '">' : '<span class="ph" style="--tc: var(--c-' + cls + ')" aria-hidden="true">' + classBadge(cls,startSpec(cls)) + '</span>';
  }
  function openCreate() {
    if (S.chars.length >= 10) { showSelect(); return; }
    window.AzerothAudio.menu();
    CR.race = 'human'; CR.cls = 'warrior'; CR.gender = 'male'; CR.look = 'male-1'; CR.name = ''; CR.step = 0;
    $('cr-name').value = ''; $('cr-msg').textContent = '';
    navOff(); $('prep').hidden = true; $('battle').hidden = true; $('select').hidden = true; $('create').hidden = false;
    renderCreate(); window.scrollTo(0, 0);
  }
  function curChar() { return S.chars.find(function (c) { return c.id === S.cur; }) || null; }
  function recentChars() {
    return S.chars.map(function(h,i){return {h:h,i:i};}).sort(function(a,b){return (b.h.lastEntered||0)-(a.h.lastEntered||0)||a.i-b.i;}).map(function(x){return x.h;});
  }
  function charCard(h) {
    return '<button class="ch ui-card" data-char="'+esc(h.id)+'" aria-pressed="'+(h.id===S.cur)+'" style="--cc: var(--c-'+h.cls+')"><span class="por" aria-hidden="true">'+classBadge(h.cls,effectiveSpec(h))+'</span><span class="ros-txt"><span class="nm">'+esc(h.name)+'</span><span class="sub">'+h.level+' ур. · '+esc(RACES[h.race].name)+'</span></span></button>';
  }
  $('sel-all').addEventListener('click',function(){ $('sel-all-list').innerHTML=recentChars().map(charCard).join(''); $('sel-all-title').textContent='Все персонажи · '+S.chars.length+'/10'; $('sel-all-dialog').showModal(); });
  $('sel-all-close').addEventListener('click',function(){ $('sel-all-dialog').close(); });
  $('sel-all-dialog').addEventListener('click',function(ev){if(ev.target===this)this.close();});
  $('sel-all-list').addEventListener('click',function(ev){const b=ev.target.closest('[data-char]');if(!b)return;closeDel();S.cur=b.dataset.char;save();renderSelect();$('sel-all-dialog').close();$('sel-enter').focus();});
  function renderSelect() {
/* CHARSEL selected hero context */window.__charselGetSelected=function(){const c=curChar();return c?{id:c.id,name:c.name,race:c.race,cls:c.cls,level:c.level,own:typeof c.look==='string'}:null;};Promise.resolve().then(function(){window.dispatchEvent(new Event('charsel-selected'));});

    const c = curChar();
    stopCrGallery();
    $('sel-pager').hidden = true;
    $('sel-chars').innerHTML = recentChars().slice(0, 3).map(charCard).join('') || '<p class="hint">Персонажей пока нет: создай первого.</p>';
    $('sel-all').textContent = 'Все персонажи · ' + S.chars.length + '/10';
    $('sel-all').disabled = !S.chars.length;
    $('sel-new').disabled = S.chars.length >= 10;
    $('sel-new').textContent = S.chars.length >= 10 ? 'Достигнут лимит: 10/10' : 'Создать персонажа';
    $('sel-enter').disabled = !c;
    /* Герой с выбранной внешностью стоит сам; у созданных раньше — галерея их класса. */
    const own = c && typeof c.look === 'string';
    if (own && !heroLooks(c).length) document.addEventListener('DOMContentLoaded', renderSelect, { once: true });
    if (own) $('sel-stage').replaceChildren(heroLookBox(c)); else $('sel-stage').innerHTML = c ? creatorStageHtml(c.race,c.cls) : '<div class="creator-empty"><h2>Ваша история впереди</h2><p>Создайте первого героя.</p></div>';
    $('sel-name').textContent = c ? c.name : '';
    $('sel-name').style.setProperty('--cc', c ? 'var(--c-' + c.cls + ')' : 'var(--ink)');
    $('sel-info').textContent = c ? c.level + ' ур. · ' + RACES[c.race].name + ' · Альянс' : '';
    $('sel-del').disabled = !c;
    if (c && !own) startCrGallery(c.race,c.cls,'sel-stage');
  }
  function closeDel() { $('sel-delbox').hidden = true; $('del-in').value = ''; $('del-yes').disabled = true; }
  function showSelect() { window.AzerothAudio.menu(); navOff(); $('create').hidden = true; $('battle').hidden = true; $('prep').hidden = true; $('select').hidden = false; closeDel(); renderSelect(); window.scrollTo(0, 0); }
  function enterWorld() {
    const c = curChar(); if (!c || window.AzerothAudio.isEntering()) return;
    window.AzerothAudio.enter(c.zone || 'elwynn', function () { enterWorldReady(c); });
  }
  function enterWorldReady(c) {
    fixHeroPlace(c);if(c.onboarding&&!qDoneFor(c,'tutorial_team'))S.compAll=false;
    c.lastEntered = Math.max(Date.now(), ...S.chars.map(function(h) { return (h.lastEntered || 0) + 1; }));
    S.hero = c; S.main = c.cls; S.party = cleanParty(c.party, c.cls); S.specs = cleanSpecs(c.specs); S.level = c.level; syncLevel(); compFilter(); placeTraining();
    S.pick = null; S.qsel = null; S.view = null;
    save(); showWorld('map'); bagsSoldNews(c); if (specPickNeeded()) setTimeout(specPickShow, 400);
  }
  $('sel-chars').addEventListener('click', function (ev) {
    const b = ev.target.closest('[data-char]'); if (!b) return;
    closeDel(); S.cur = b.dataset.char; save(); renderSelect();
  });
  $('sel-new').addEventListener('click', openCreate);
  $('sel-del').addEventListener('click', function () {
    const c = curChar(); if (!c) return;
    $('del-t').textContent = 'Удалить персонажа «' + c.name + '» (' + c.level + ' ур., ' + B.CLASSES[c.cls].name + ')? Это нельзя отменить.' + (S.chars.length > 1 ? ' Золото и ресурсы перейдут персонажу «' + S.chars.filter(function (x) { return x.id !== c.id; })[0].name + '».' : ' Это ваш единственный персонаж: если удалить его, вы потеряете всё: золото, ресурсы, камни призыва и вещи.') + ' Введи УДАЛИТЬ, чтобы подтвердить.';
    $('sel-delbox').hidden = false; $('del-in').focus();
  });
  $('del-in').addEventListener('input', function () { $('del-yes').disabled = $('del-in').value.trim().toLowerCase() !== 'удалить'; });
  $('del-in').addEventListener('keydown', function (ev) { if (ev.key === 'Enter') $('del-yes').click(); });
  $('sel-delbox').addEventListener('click', function (ev) { if (ev.target.id === 'sel-delbox' || ev.target.closest('#del-x')) closeDel(); });
  $('del-no').addEventListener('click', closeDel);
  $('del-yes').addEventListener('click', function () {
    const c = curChar(); if (!c || $('del-yes').disabled) return;
    S.chars = S.chars.filter(function (x) { return x.id !== c.id; });
    if (S.chars[0]) { S.chars[0].money = (S.chars[0].money || 0) + (c.money || 0); S.chars[0].res = (S.chars[0].res || 0) + (c.res || 0); }
    if (S.hero === c) S.hero = null;
    S.cur = S.chars[0] ? S.chars[0].id : null;
    closeDel(); save();
    if (S.chars.length) renderSelect(); else openCreate();
  });
  $('sel-enter').addEventListener('click', enterWorld);
  $('cr-page').addEventListener('click', function (ev) {
    const r = ev.target.closest('[data-race]'), k = ev.target.closest('[data-crcls]');
    if (!r && !k) return;
    $('cr-msg').textContent = '';
    if (r) {
      CR.race = r.dataset.race;
      if (!crAllowed(CR.cls)) CR.cls = RACES[CR.race].classes[0];
    } else if (k) {
      if (!crAllowed(k.dataset.crcls)) { $('cr-msg').textContent = 'Класс «' + B.CLASSES[k.dataset.crcls].name + '» недоступен расе «' + RACES[CR.race].name + '», как в классическом WoW.'; return; }
      CR.cls = k.dataset.crcls;
    }
    renderCreate();
  });
  $('screen-races').addEventListener('click', function(ev) {
    const button=ev.target.closest('[data-race]');if(!button||!RACES[button.dataset.race])return;
    CR.race=button.dataset.race;
    if(!crAllowed(CR.cls))CR.cls=RACES[CR.race].classes[0];
    $('cr-msg').textContent='';renderCreate();
  });
  $('cr-factions').addEventListener('click', function (ev) { if (ev.target.closest('[aria-disabled="true"]')) $('cr-horde').showModal(); });
  $('cr-horde').addEventListener('click', function (ev) { if (ev.target === this || ev.target.closest('button')) this.close(); });
  $('cr-name').addEventListener('input', function () { CR.name = $('cr-name').value; $('cr-msg').textContent = ''; });
  $('cr-name').addEventListener('keydown', function (ev) { if (ev.key === 'Enter') $('cr-go').click(); });
  $('cr-back').addEventListener('click', function () {
    $('cr-msg').textContent = '';
    if (CR.step > 0) { CR.step--; renderCreate(); } else showSelect();
  });
  $('cr-go').addEventListener('click', function () {
    $('cr-msg').textContent = '';
    if (S.chars.length >= 10) { $('cr-msg').textContent = 'Достигнут лимит: 10/10 персонажей.'; return; }
    if (CR.step < 2) { CR.step++; renderCreate(); return; }
    const raw = $('cr-name').value.trim();
    if (!/^[A-Za-zА-Яа-яЁё]{2,12}$/.test(raw)) { $('cr-msg').textContent = raw ? 'Имя: от 2 до 12 букв, без пробелов, цифр и знаков.' : 'Введи имя героя.'; $('cr-name').focus(); return; }
    const name = raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase();
    if (S.chars.some(function (c) { return c.name.toLowerCase() === name.toLowerCase(); })) { $('cr-msg').textContent = 'Имя «' + name + '» уже занято другим персонажем.'; $('cr-name').focus(); return; }
    const c = { ...(ARMS_HERO_MODE ? { autoSpec15: { version: 1, roll: Math.random(), chosen: null }, talentsV: TALENTS_V } : {}), ...heroStart(CR.race), onboarding:true, id: newId(), name: name, race: CR.race, cls: CR.cls, ...cleanLook(CR), level: 1, party: startParty(CR.cls), specs: cleanSpecs(null), q: {}, hxp: cleanHxp({ level: 1, hxp: {}, xpCurve: 2 }), xpCurve: 2, names: cleanNames(null), dly: {}, res: 0, money: 0, tav: cleanTav(null) };
    const from = curChar();
    if (from) { c.money = from.money || 0; c.res = from.res || 0; from.money = 0; from.res = 0; }
    withStarterKit(c, null); /* PLAY-18 */
    S.chars.push(c); S.cur = c.id;
    save(); showSelect();
  });

