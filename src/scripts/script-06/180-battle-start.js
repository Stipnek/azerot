  let run = null, autoTimer = null;
  const PET_CHOICE = ['imp', 'voidwalker', 'felhunter', 'succubus'];
  function petFree(k) { return hLevel(k) >= PET_SELECTION_LEVEL || S.allSpecs; }
  /* Демон — с уровня классового квеста Classic, который его даёт (B.PETS[..].level: демон Бездны 10, суккуб 20, охотник Скверны 30; владелец 2026-12-16). */
  function petOpen(k, pet) { return S.allSpecs || hLevel(k) >= B.PETS[pet].level; }
  function petFor(k) {
    const cls = clsOf(k), ch = S.hero && S.hero.pets && S.hero.pets[k];
    if (cls === 'hunter') return petFree(k) && ch === 'none' ? null : 'wolf';
    if (cls !== 'warlock') return null;
    return petFree(k) && PET_CHOICE.indexOf(ch) !== -1 && petOpen(k, ch) ? ch : 'imp';
  }
  /* Блок «Питомец»: кнопки выбора у охотника и чернокнижника, как в WoW переключаются свободно с 10 уровня. */
  /* Владелец 2026-12-16: все питомцы и их навыки видны списком, как навыки, с иконками WoW; недоступные — серые с уровнем, с которого откроются. */
  const LOCKED_ROW = ' style="opacity:.55;filter:grayscale(1)"';
  function petSkillLevel(x) { for (let l = 1; l <= B.classic.MAX_LEVEL; l++) if (B.classic.petSpellRank(x, l)) return l; return 0; }
  function petPanel(k, wide) {
    const cls = clsOf(k); if (cls !== 'hunter' && cls !== 'warlock') return '';
    const pk = petFor(k), pd = pk && B.PETS[pk], lv = hLevel(k), opts = cls === 'hunter' ? ['wolf'] : PET_CHOICE.slice().sort(function (a, b) { return B.PETS[a].level - B.PETS[b].level; });
    let h = '<p class="sect">Питомец: ' + esc(pd ? pd.name : 'без питомца') + '</p>';
    if (!petFree(k)) h += '<p class="hint">До ' + PET_SELECTION_LEVEL + ' уровня ' + (cls === 'hunter' ? 'волк' : 'только бес') + '. Выбор питомца откроется на ' + PET_SELECTION_LEVEL + ' уровне.</p>';
    h += '<ul class="sklist" role="group" aria-label="Питомец">' + opts.map(function (o) {
      const on = pk === o, from = Math.max(B.PETS[o].level, PET_SELECTION_LEVEL), open = on || (petFree(k) && petOpen(k, o));
      return '<li data-pet-option="' + o + '" data-available="' + open + '"' + (open ? '' : LOCKED_ROW) + '>' + petWowIcon(o) + ' <button class="sp" data-cpet="' + o + '" data-pk="' + k + '" aria-pressed="' + on + '"' + (open ? '' : ' disabled') + '>' + esc(B.PETS[o].name) + '</button> <small>' + (on ? 'выбран' : open ? '' : 'с ' + from + ' ур.') + '</small></li>';
    }).join('') + '</ul>';
    if (cls === 'hunter') h += '<p><button class="sp" data-cpet="none" data-pk="' + k + '" aria-pressed="' + !pk + '"' + (petFree(k) ? '' : ' disabled') + '>Без питомца</button>' + (petFree(k) ? '' : ' <small>с ' + PET_SELECTION_LEVEL + ' ур.</small>') + '</p>';
    if (pd) h += '<ul class="sklist">' + pd.skills.map(function (x) { const d = B.SKILLS[x], from = petSkillLevel(x), open = !from || lv >= from; return '<li data-pet-skill="' + x + '" data-available="' + open + '"' + (open ? '' : LOCKED_ROW) + '>' + wowIcon(d) + ' <b>' + esc(d.name) + '</b> <small>' + (open ? skillCdTxt(x) : 'с ' + from + ' ур.') + '</small><br><span class="hint">' + esc(d.text) + '</span></li>'; }).join('') + '</ul>';
    return wide ? '<div class="box">' + h + '</div>' : '<div class="pbox">' + h + '</div>';
  }
  function setPet(k, v) { if (!S.hero) return; if (!S.hero.pets) S.hero.pets = {}; S.hero.pets[k] = v; save(); }
  $('pop-c').addEventListener('click', function (ev) {
    const pb = ev.target.closest('[data-cpet]'); if (!pb) return;
    ev.stopPropagation(); setPet(pb.dataset.pk, pb.dataset.cpet);
    const inf = document.querySelector('#prep [data-info="' + pb.dataset.pk + '"]'); if (inf) inf.click();
  });
  function partyArg() { return battleParty().map(function (k) { const g = tavRec(k); return { ...armsLoadout(k), key: k, cls: clsOf(k), spec: specKey(k), level: hLevel(k), main: S.hero ? k === 'me' : undefined, pet: petFor(k), race: S.hero ? (k === 'me' ? S.hero.race : g && g.race ? g.race : undefined) : undefined, /* шаг 2: расовые спутников */ nm: heroName(k) || undefined, statBonuses:equipmentStats(k), weapon:equippedWeapon(k),weapons:equippedWeapons(k),outfit:companionRarity(k), stars:g?g.k:undefined, morbentsBane:k==='me'&&hasMorbentsBane(), rb: tavBonus(g), fightCharges: typeof fightChargesArg === 'function' ? fightChargesArg(k) : undefined }; }); }
  /* Рабочий спек героя: у героя таверны спек выпадения; галочка «Все спеки с любого уровня» в тестах открывает любой. */
  function specKey(k) {
    const cls = clsOf(k), c = B.CLASSES[cls]; if (!c) return null;
    /* PLAY-02 (владелец, 27 ноября): спутник с 1 уровня сражается той специализацией, что показана в каталоге; правило «до 15 — стартовая» остаётся только для своего героя. */
    if (ARMS_HERO_MODE && k === 'me' && !canSpecialize(k)) return cls === 'warrior' ? 'arms' : startSpec(cls);
    return selectedSpec(k);
  }
  /* New-player gate 2026-11-28: before 15 the main hero has no specialization (PLAY-06, bug hunt 1.4), so its badges show the class only. */
  function badgeSpec(k) { return k === 'me' && armsLoadout('me').neutralTraining === true ? '' : specKey(k); }
  function rosterKeys() { if (!S.hero) return Object.keys(B.CLASSES); if (S.compAll || !S.hero.tav) return Object.keys(B.CLASSES).concat(Object.keys((S.hero.tav&&S.hero.tav.coll)||{})); return Object.keys(S.hero.tav.coll); }
  function compFilter() { if (!S.hero) return; const ok = rosterKeys(); S.party = ['me'].concat(S.party.filter(function (k, i, a) { return k !== 'me' && ok.indexOf(k) !== -1 && a.indexOf(k) === i; })).slice(0, LIMIT); }
  function renderRoom() {
    $('room').textContent = run ? 'Комната ' + (run.idx + 1) + ' из ' + run.rooms.length + ': ' + B.ENCOUNTERS[B.roomKey(run)].name + ' · отдыхов: ' + run.rests : '';
  }
  const dungeonRoomReceipts = new WeakMap();
  function dmCatalogue(){const bosses=[['dm_rhahk','Рак-Зор','legs','Ноги'],['dm_sneed','Снид','chest','Грудь'],['dm_gilnid','Гилнид','feet','Ступни'],['dm_smite','Мистер Каюк','head','Голова'],['dm_green','Капитан Зеленямс','legs','Ноги'],['vancleef','Ван Клиф','chest','Грудь'],['dm_cookie','Куки','feet','Ступни']];const profiles=[['strength',['warrior','paladin'],'силы'],['agility',['hunter','rogue','druid'],'ловкости'],['intellect',['paladin','druid','mage','priest','warlock'],'интеллекта']];return bosses.flatMap(([room,name,slot,label],b)=>profiles.map(([stat,classes,title],p)=>({id:921000+b*10+p,slot,label,name:label+' · '+name+' · '+title,armorFlat:12+b*2,stamina:3+Math.floor(b/3),[stat]:4+Math.floor(b/2),requiredLevel:17,price:25+b*5,color:'#0070dd',origin:'azerot',bossSource:room,allowedClasses:classes,lootPrimary:stat})));}
  function dmGrant(room){const h=S.hero,cls=h&&(h.cls||S.main),c=B.CLASSES[cls];if(!h||!c)return {item:null,failed:true};const primary=B.primaryKey(cls,S.specs?.me||c.def),pool=dmCatalogue().filter(i=>i.bossSource===room&&i.lootPrimary===primary&&i.allowedClasses.includes(cls));if(!pool.length)return {item:null,failed:true};const roll=run.rnd();if(!Number.isFinite(roll)||roll<0||roll>=1)return {item:null,failed:true};const item=pool[Math.floor(roll*pool.length)];if(h.items&&(typeof h.items!=='object'||Array.isArray(h.items)))return {item:null,failed:true};const raw=h.items?.[item.id],n=raw===true?1:raw===undefined?0:typeof raw==='string'&&/^[0-9]+$/.test(raw)?Number(raw):raw;if(!Number.isSafeInteger(n)||n<0||n===Number.MAX_SAFE_INTEGER)return {item:null,failed:true};(h.items||={})[item.id]=n+1;return {item,failed:false};}
  function dmReceipt(state){const r=state&&dungeonRoomReceipts.get(state);if(!r||!r.loot)return '';if(r.loot.failed)return '<p role="alert">Не удалось выдать предмет босса.</p>';return questItemReceiptHtml([{item:r.loot.item,count:1}])+(r.saved?'':'<p role="alert">Не удалось сохранить добычу. Не закрывайте вкладку.</p>');}

  function enterFreeDeadmines() {
    if (!S.hero || S.walk || S.amb || run || playing || tavBusy || !$('battle').hidden) return false;
    const dungeon = B.DUNGEONS.deadmines;
    if (!dungeon || S.party.length > dungeon.size) return false;
    const quest = QUESTS.find(function (q) { return q.k === 'dungeon:deadmines'; });
    const destination = quest && PLACES[quest.d] ? quest.d : ZONES.westfall && ZONES.westfall.entry;
    if (!destination || !PLACES[destination]) return false;
    const hero = S.hero;
    travel(destination, function () {
      if (S.hero !== hero) return;
      S.enc = 'dungeon:deadmines'; S.pick = null; S.auto = false;
      startBattle();
    });
    return true;
  }
  function mountFreeDeadmines() {
    const key = 'dungeon:deadmines', quest = QUESTS.find(function (q) { return q.k === key; });
    if (quest) delete quest.rep;
    let changed = false;
    S.chars.forEach(function (hero) {
      if ((hero.rep && hero.rep[key] > 0) || (hero.dly && hero.dly[key] > 0)) {
        hero.q = hero.q || {};
        if (hero.q[key] !== 3) { hero.q[key] = 3; changed = true; }
      }
    });
    if (changed) save();
    document.getElementById('free-deadmines-entry')?.remove();
  }
  function settleDungeonRoom(state){if(!run||!state||state.test||!['win','lose'].includes(state.result))return null;if(run.dk!=='deadmines'){B.endRoom(run,state);return null;}if(dungeonRoomReceipts.has(state))return dungeonRoomReceipts.get(state);if(state.encounter!==B.roomKey(run))return null;const ledger=run.dmReceipts||(run.dmReceipts=new Map()),key=run.idx+':'+state.encounter;if(ledger.has(key))return ledger.get(key);const receipt={xp:0,saved:true,loot:null};ledger.set(key,receipt);dungeonRoomReceipts.set(state,receipt);const before=run.loot.length;B.endRoom(run,state);if(state.result==='win'){receipt.loot=dmGrant(state.encounter);run.dmLootReady=true;run.loot.splice(before);if(receipt.loot.item)run.loot.push({room:state.encounter,item:receipt.loot.item.name,itemId:receipt.loot.item.id});const reward=giveXp(B.ENCOUNTERS[state.encounter]);receipt.xp=reward.main;syncLevel();try{receipt.saved=save()===true;}catch(_){receipt.saved=false;}}return receipt;}
  function startBattle() {
    clearTimeout(autoTimer);
    if (S.amb) { run = null; lines = []; beginBattle('ambush', null); return; }
    if (isDungeon(S.enc)) {
      run = B.newRun(S.enc.slice(8), partyArg(), S.main, S.level, (Math.random() * 1e9) >>> 0);
      lines = [];
      beginBattle(B.roomKey(run), null);
    } else {
      run = null; lines = [];
      beginBattle(S.enc, null);
    }
  }
  function beginBattle(encKey, carry, test) {
    if (specCast) specCastCancel(); /* TALENT-01: смена спека только вне боя */
    S.polyOn = !!test;
    const q56=QUESTS[qIdx(S.enc)];if(!S.amb&&!test&&encKey===S.enc)prepareQuestEnemies(q56);
    const enc = B.ENCOUNTERS[encKey];
    barPrepare();
    st = B.createBattle({ party: partyArg(), main: S.main, encounter: encKey, level: S.level, carry: carry || undefined, test: test || undefined });
    barBegin();
    st.questK = !S.amb && !test && !run && encKey === S.enc && q56 && q56.goals && q56.goals.length && qState(S.enc) === 1 ? S.enc : null; /* owner 2026-12-05: убийства целей засчитываются сразу */
    st.questPull = !st.questK ? false : questSoloEnc(enc) ? true : questGroupEnc(enc) ? 'group' : false; /* пулл в одиночных и (владелец 2026-12-09) групповых заданиях */
    if (S.hero) { const mh = st.heroes.find(function (h) { return h.isMain; }); if (mh) { mh.name = S.hero.name; mh.race = S.hero.race; } const bpk = battleParty(); st.heroes.forEach(function (h, i) { if (!h.isMain && !h.dummy && bpk[i]) { const nm = heroName(bpk[i]); if (nm) h.name = nm; h.key = bpk[i]; } }); }
    logIdx = 0; paused = false; cardPause = null; saidLow = {}; bd = {}; bdDeaths = []; bdLast = {}; bdTab = 'dmg'; playing = false; cdHide = null;
    $('pause').textContent = 'Пауза'; $('quit').textContent = test ? 'Стоп' : 'Выйти';
    $('result').hidden = true; $('card').hidden = true; $('result').innerHTML = '';
    $('log').classList.remove('open');
    battleShow();
    buildTokens(); renderPull();
    addLine(enc.name + ', ' + enc.place + '. Ваш герой ' + S.level + ' ур.', 'skill');
    const mu = st.heroes.find(function (h) { return h.isMain; }); if (mu) addLine(mu.name + ': «В бой!»', 'say');
    st.heroes.forEach(function (h) { (h.effects || []).forEach(function (f) { if (f.permanent && f.desc && (!f.src || f.src === h.id) && !(f.kind === 'stance' && f.name === 'Боевая стойка')) addLine(h.name + ': «' + f.name + '»', 'info'); /* owner 2026-12-04: battle log short, the effect text lives in the book */ }); }); /* bug hunt 1.2; CLASS-01: the party's Battle Shout once, by the warrior */
    renderLog();
    $('now').className = 'banner';
    $('now').innerHTML = '<span class="ic" aria-hidden="true">⏳</span><span><b>Бой начинается</b><br><span class="l2">' + esc(enc.text) + '</span></span>';
    $('skillbar').innerHTML = ''; renderSkillBar(); /* Б2: панель героя с начала боя, погашенная до его хода (140) */
    renderRoom();
    updateTokens(); renderOrder(); renderEnrage();
    window.scrollTo(0, 0);
    schedule(1100);
  }


