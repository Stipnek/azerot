  let run = null, autoTimer = null;
  const PET_CHOICE = ['imp', 'voidwalker', 'felhunter', 'succubus'], HUNTER_PETS = ['turtle', 'cat', 'wolf', 'owl']; /* PET-01, владелец 2026-12-17 */
  function petFree(k) { return hLevel(k) >= PET_SELECTION_LEVEL || S.allSpecs; }
  /* Демон — с уровня классового квеста Classic, который его даёт (B.PETS[..].level: демон Бездны 10, суккуб 20, охотник Скверны 30; владелец 2026-12-16).
     Питомец охотника — с 10 (Урок приручения), семейство — не ниже уровня зверя (черепаха 15); до 10 у охотника питомца нет (владелец 2026-12-17). */
  function petOpen(k, pet) { return S.allSpecs || hLevel(k) >= B.PETS[pet].level; }
  function petFor(k) {
    const cls = clsOf(k), ch = S.hero && S.hero.pets && S.hero.pets[k];
    if (cls === 'hunter') return !petFree(k) || ch === 'none' ? null : HUNTER_PETS.indexOf(ch) !== -1 && petOpen(k, ch) ? ch : 'wolf';
    if (cls !== 'warlock') return null;
    return petFree(k) && PET_CHOICE.indexOf(ch) !== -1 && petOpen(k, ch) ? ch : 'imp';
  }
  /* Ловушка охотника до боя (владелец 2026-12-17: «выбираем ловушки, которые срабатывают перед боем»): по уровню тренера; без выбора — первая доступная. */
  function trapLevel(t) { const r = B.hunterClassic.TRAINER.find(function (x) { return x[0] === t; }); return r ? r[1] : 0; }
  function trapFor(k) {
    if (clsOf(k) !== 'hunter') return undefined;
    const ch = S.hero && S.hero.traps && S.hero.traps[k], open = B.hunterClassic.TRAPS.filter(function (t) { return hLevel(k) >= trapLevel(t); });
    return ch === 'none' ? 'none' : open.indexOf(ch) !== -1 ? ch : open[0] || 'none';
  }
  /* Подготовка к бою в карточке бойца во «Отряде» (владелец 2026-12-17: питомцы — не в характеристиках, а в отряде): разделы того же вида, что выбор
     специализации, — плитки с иконкой WoW, недоступные серые «с N ур.»; под выбранным — его навыки. Сюда же потом — прочие выборы перед боем (PLAN). */
  function prepCards(label, attr, k, opts, on, cols) {
    return '<div class="az-spec-cards" role="radiogroup" aria-label="' + esc(label) + '" style="--az-spec-n:' + (cols || (opts.length === 3 ? 3 : 2)) + '">' + opts.map(function (o) {
      return '<button type="button" role="radio" class="az-spec-card ui-card" ' + attr + '="' + esc(o.id) + '" data-pk="' + esc(k) + '" aria-checked="' + (o.id === on) + '"' + (o.open ? '' : ' disabled') + '>'
        + o.icon + '<span' + (/\S{15}/.test(o.name) ? ' class="long"' : '') + '>' + esc(o.name) + '</span><small>' + (o.open ? '' : o.note || 'с ' + o.from + ' ур.') + '</small></button>';
    }).join('') + '</div>';
  }
  function prepIcon(html) { const m = /src="([^"]+)"/.exec(html); return m ? '<img class="az-spec-icon" src="' + m[1] + '" width="32" height="32" alt="" aria-hidden="true" decoding="async">' : ''; } /* как иконка спека */
  function petSkillLevel(x) { for (let l = 1; l <= B.classic.MAX_LEVEL; l++) if (B.classic.petSpellRank(x, l)) return l; return 0; }
  /* Навык питомца или ловушка — плиткой книги умений (иконка, название, коротко); описание — по нажатию в окне карточки умения книги (340),
     владелец 2026-12-17: «на экране только нужная инфа». */
  function prepSkill(id, open, from, note) {
    const d = B.SKILLS[id];
    return '<li><button type="button" class="az-book-tile ui-card' + (open ? '' : ' az-book-locked') + '" data-prep-skill="' + esc(id) + '" data-meta="' + esc(open ? note : 'с ' + from + ' ур.') + '" aria-haspopup="dialog"><span class="az-book-ic" aria-hidden="true">' + wowIcon(d)
      + '</span><span class="az-book-nm"><b>' + esc(d.name) + '</b><small>' + esc(open ? note : 'с ' + from + ' ур.') + '</small></span></button></li>';
  }
  function openPrepSkill(b) {
    const d = B.SKILLS[b.dataset.prepSkill], dlg = bookDialog('az-skill-card');
    dlg.querySelector('.az-book-body').innerHTML = '<header class="az-book-card-h"><span class="az-book-ic" aria-hidden="true">' + wowIcon(d) + '</span><div><h2>' + esc(d.name) + '</h2><p class="hint">' + esc(b.dataset.meta || '') + '</p></div></header><p>' + esc(d.text) + '</p>';
    dlg.ret = b; if (!dlg.open) dlg.showModal(); dlg.querySelector('[data-book-close]').focus({ preventScroll: true });
  }
  function petPanel(k) {
    const cls = clsOf(k); if (cls !== 'hunter' && cls !== 'warlock') return '';
    const pk = petFor(k), pd = pk && B.PETS[pk], lv = hLevel(k), list = cls === 'hunter' ? HUNTER_PETS : PET_CHOICE.slice().sort(function (a, b) { return B.PETS[a].level - B.PETS[b].level; });
    const opts = list.map(function (o) { return { id: o, name: B.PETS[o].name, icon: prepIcon(petWowIcon(o)), open: o === pk || (petFree(k) && petOpen(k, o)), from: Math.max(B.PETS[o].level, PET_SELECTION_LEVEL) }; });
    let h = '<div class="az-spec-head"><p class="sect" style="margin:0">Питомец</p>' + (cls === 'hunter' && petFree(k) ? '<button type="button" class="sp" data-cpet="none" data-pk="' + esc(k) + '" aria-pressed="' + !pk + '">Без питомца</button>' : '') + '</div>';
    h += prepCards('Питомец', 'data-cpet', k, opts, pk);
    if (pd) h += '<ul class="az-book-grid">' + pd.skills.map(function (x) { const from = petSkillLevel(x); const r = B.classic.petSpellRank(x, Math.max(lv, from || 1)); return prepSkill(x, !from || lv >= from, from, r && r.cd ? 'перезарядка ' + (r.cd >= 60 ? r.cd / 60 + ' мин' : r.cd + ' с') : 'без перезарядки'); }).join('') + '</ul>';
    return '<div class="az-spec az-spec-party" data-prep="pet">' + h + '</div>';
  }
  function trapPanel(k) {
    if (clsOf(k) !== 'hunter') return '';
    const on = trapFor(k), lv = hLevel(k), T = B.hunterClassic.TRAPS;
    const opts = T.map(function (t) { return { id: t, name: B.SKILLS[t].name.replace(' ловушка', ''), icon: prepIcon(wowIcon(B.SKILLS[t])), open: S.allSpecs || lv >= trapLevel(t), from: trapLevel(t) }; });
    let h = '<div class="az-spec-head"><p class="sect" style="margin:0">Ловушка до боя</p>' + (opts.some(function (o) { return o.open; }) ? '<button type="button" class="sp" data-ctrap="none" data-pk="' + esc(k) + '" aria-pressed="' + (on === 'none') + '">Без ловушки</button>' : '') + '</div>';
    h += prepCards('Ловушка', 'data-ctrap', k, opts, on);
    if (on && on !== 'none') h += '<ul class="az-book-grid">' + prepSkill(on, true, 0, 'до боя') + '</ul>';
    return '<div class="az-spec az-spec-party" data-prep="trap">' + h + '</div>';
  }
  /* Демоническое жертвоприношение до боя (владелец 2026-12-18: «игрок сам выбирает, как ловушки у охотника — зависит от геймплея»): у
     чернокнижника с талантом. «В жертву» — выбранный выше демон в бой не выходит, бафф на 30 мин (B: warlockPreSacrifice, 229). */
  function sacOpen(k) { if (clsOf(k) !== 'warlock') return false; const t = armsLoadout(k).talents; return !!(t && t.sacrifice); }
  function sacFor(k) { return sacOpen(k) && !!(S.hero && S.hero.sacrifices && S.hero.sacrifices[k] === true); }
  function sacPanel(k) {
    if (!sacOpen(k)) return '';
    const on = sacFor(k), pk = petFor(k);
    const opts = [{ id: 'keep', name: 'Демон в бою', /* владелец 2026-12-18: коротко — «Охотник Скверны в бою» не влезал; какой демон — видно по иконке */ icon: pk ? prepIcon(petWowIcon(pk)) : '', open: true },
      { id: 'sacrifice', name: 'В жертву', icon: prepIcon(wowIcon(B.SKILLS.sacrifice)), open: !!pk }];
    let h = '<div class="az-spec-head"><p class="sect" style="margin:0">Жертвоприношение до боя</p></div>';
    h += prepCards('Жертвоприношение', 'data-csac', k, opts, on ? 'sacrifice' : 'keep');
    /* Подпись — бафф Classic выбранного демона одной строкой: плитка книги переносила длинное название по слогам (владелец 2026-12-18). */
    if (on && pk) { const bf = B.warlockClassic.sacrificeBuff(pk, hLevel(k)); h += '<p class="hint">' + esc('«' + bf.name + '»: ' + bf.desc.charAt(0).toLowerCase() + bf.desc.slice(1) + ', ' + bf.secs / 60 + ' мин.') + '</p>'; }
    return '<div class="az-spec az-spec-party" data-prep="sacrifice">' + h + '</div>';
  }
  /* Яды до боя (владелец 2026-12-08): по выбору на каждое оружие, на весь бой; уровни тренера Classic. Правило выбора — B.rogueClassic.coat (224). */
  function poisonsFor(k) { return clsOf(k) === 'rogue' ? (S.hero && S.hero.poisons && S.hero.poisons[k]) || {} : undefined; }
  function poisonPanel(k) {
    if (clsOf(k) !== 'rogue') return '';
    const R = B.rogueClassic, lv = hLevel(k), on = R.coat(lv, poisonsFor(k));
    const row = function (hand, title) {
      const opts = R.POISONS.map(function (t) { return { id: hand + ':' + t, name: B.SKILLS[t].name.replace(' яд', ''), icon: prepIcon(wowIcon(B.SKILLS[t])), open: lv >= R.level(t), from: R.level(t) }; });
      return '<div class="az-spec-head"><p class="sect" style="margin:0">' + title + '</p>' + (lv >= R.level('instantpoison') ? '<button type="button" class="sp" data-cpoison="' + hand + ':none" data-pk="' + esc(k) + '" aria-pressed="' + !on[hand] + '">Без яда</button>' : '') + '</div>'
        + prepCards(title, 'data-cpoison', k, opts, hand + ':' + on[hand]) + (on[hand] ? '<p class="hint">' + esc(R.poisonText({ level: lv, wt: {} }, on[hand])) + '.</p>' : '');
    };
    return '<div class="az-spec az-spec-party" data-prep="poison">' + row('main', 'Яд: основная рука') + row('off', 'Яд: вторая рука') + '</div>';
  }
  function prepPanels(k) { return petPanel(k) + sacPanel(k) + trapPanel(k) + sneakPanel(k) + poisonPanel(k) + classChoices(k) + slotPanel(k); } /* sneakPanel — 305, classChoices — 182, slotPanel — 184 */
  function setPoison(k, v) { if (!S.hero) return; const x = v.split(':'); if (!S.hero.poisons) S.hero.poisons = {}; S.hero.poisons[k] = Object.assign({}, S.hero.poisons[k]); S.hero.poisons[k][x[0]] = x[1]; save(); }
  function setPet(k, v) { if (!S.hero) return; if (!S.hero.pets) S.hero.pets = {}; S.hero.pets[k] = v; save(); }
  function setSac(k, v) { if (!S.hero) return; if (!S.hero.sacrifices) S.hero.sacrifices = {}; if (v) S.hero.sacrifices[k] = true; else delete S.hero.sacrifices[k]; save(); }
  function setTrap(k, v) { if (!S.hero) return; if (!S.hero.traps) S.hero.traps = {}; S.hero.traps[k] = v; save(); }
  document.addEventListener('click', function (ev) {
    const sk = ev.target.closest('[data-prep-skill]'); if (sk) { openPrepSkill(sk); return; }
    const pb = ev.target.closest('[data-cpet], [data-ctrap], [data-csac], [data-cpoison], [data-csneak], [data-cprep]'); if (!pb || pb.disabled) return;
    if (pb.dataset.cprep) pickPrep(pb.dataset.pk, pb.dataset.cprep, pb.dataset.v); else if (pb.dataset.cpoison) setPoison(pb.dataset.pk, pb.dataset.cpoison); else if (pb.dataset.csneak) setSneak(pb.dataset.csneak === 'on');
    else if (pb.dataset.cpet) setPet(pb.dataset.pk, pb.dataset.cpet); else if (pb.dataset.csac) setSac(pb.dataset.pk, pb.dataset.csac === 'sacrifice'); else setTrap(pb.dataset.pk, pb.dataset.ctrap);
    /* Выбор в окне просмотра спутника (каталог) перерисовывает и это окно, не только «Состав». */
    const card = pb.closest('.pt-card'); if (card && card.id !== 'pt-card') azInspectFill(card, pb.dataset.pk);
    if (pb.dataset.cprep === 'gear') { gearRoleRender(); $('gear-role').querySelector('[data-v="' + pb.dataset.v + '"]').focus({ preventScroll: true }); return; }
    renderPrep();
  });
  function partyArg() { return battleParty().map(function (k) { const g = tavRec(k); return { ...armsLoadout(k), key: k, cls: clsOf(k), spec: specKey(k), level: hLevel(k), main: S.hero ? k === 'me' : undefined, pet: petFor(k), trap: trapFor(k), poisons: poisonsFor(k), consumables: consumablesArg(k), prep: prepArg(k), seen: k === 'me' && !!(S.amb && S.amb.seen), sacrifice: sacFor(k), race: S.hero ? (k === 'me' ? S.hero.race : g && g.race ? g.race : undefined) : undefined, /* шаг 2: расовые спутников */ nm: heroName(k) || undefined, statBonuses:equipmentStats(k), weapon:equippedWeapon(k),weapons:equippedWeapons(k),outfit:companionRarity(k), stars:g?g.k:undefined, morbentsBane:k==='me'&&hasMorbentsBane(), rb: tavBonus(g), fightCharges: typeof fightChargesArg === 'function' ? fightChargesArg(k) : undefined }; }); }
  /* Рабочий спек героя: у героя таверны спек выпадения; галочка «Все спеки с любого уровня» в тестах открывает любой. */
  function specKey(k) {
    const cls = clsOf(k), c = B.CLASSES[cls]; if (!c) return null;
    if (k === 'me' && gearTrialSpec) return gearTrialSpec; /* сравнение вещей под выбранную роль (020) */
    /* PLAY-02 (владелец, 27 ноября): спутник с 1 уровня сражается той специализацией, что показана в каталоге; правило «до 15 — стартовая» остаётся только для своего героя. */
    if (k === 'me' && !canSpecialize(k)) return startSpec(cls);
    const own = selectedSpec(k); if (k === 'me' && FERAL_FORMS[own] && !beastOpen(own)) return beastOpen('cat') ? 'cat' : startSpec(cls); /* облик еще не открыт (041) */
    return own;
  }
  /* New-player gate 2026-11-28: before 15 the main hero has no specialization (PLAY-06, bug hunt 1.4), so its badges show the class only. */
  function badgeSpec(k) { return k === 'me' && armsLoadout('me').neutralTraining === true ? '' : specKey(k); }
  function rosterKeys() { if (!S.hero) return Object.keys(B.CLASSES); if (S.compAll || !S.hero.tav) return Object.keys(B.CLASSES).concat(Object.keys((S.hero.tav&&S.hero.tav.coll)||{})); return Object.keys(S.hero.tav.coll); }
  function compFilter() { if (!S.hero) return; const ok = rosterKeys(); S.party = ['me'].concat(S.party.filter(function (k, i, a) { return k !== 'me' && ok.indexOf(k) !== -1 && a.indexOf(k) === i; })).slice(0, LIMIT); }
  function renderRoom() {
    showFightGoals(questFightGoals(st));
    $('room').textContent = run ? 'Комната ' + (run.idx + 1) + ' из ' + run.rooms.length + ': ' + B.ENCOUNTERS[B.roomKey(run)].name + ' · отдыхов: ' + run.rests : '';
  }
  const dungeonRoomReceipts = new WeakMap();
  /* LOOT-03: добыча боссов Classic (бросок — B.endRoom) падает в сумку без фильтра по классу, как в Classic. */
  function dmGrant(drops){
    const items=[];let failed=!S.hero;
    if(S.hero)for(const [base,count,suffix] of drops){const item=suffix?suffixItem(suffix*SUFFIX_ID+base):questLootItem(base);if(item&&addInventoryItem(S.hero,item.id,count))items.push({item,count});else failed=true;}
    return {items,failed};
  }
  function dmReceipt(state){
    const r=state&&dungeonRoomReceipts.get(state);
    return r&&r.loot?{items:r.loot.items,failed:r.loot.failed,saved:r.saved}:null;
  }

  function enterDungeon(dk) {
    if (!S.hero || S.walk || S.amb || run || playing || tavBusy || !$('battle').hidden) return false;
    const dungeon = B.DUNGEONS[dk];
    if (!dungeon || S.party.length > dungeon.size || hLevel('me') < (dungeon.minLevel || 1)) return false;
    if (!PLACES[dungeon.at]) return false;
    const hero = S.hero;
    travel(dungeon.at, function () {
      if (S.hero !== hero) return;
      S.enc = 'dungeon:' + dk; S.pick = null; S.auto = false;
      startBattle();
    });
    return true;
  }
  /* Старые сохранения: повторяемое задание подземелья стало обычным, кто его повторял — тот его уже сдал. */
  function settleRepeatedDungeonQuests() {
    let changed = false;
    QUESTS.forEach(function (quest) {
      const key = quest.k; if (!isDungeon(key)) return;
      delete quest.rep;
      S.chars.forEach(function (hero) {
        if ((hero.rep && hero.rep[key] > 0) || (hero.dly && hero.dly[key] > 0)) {
          hero.q = hero.q || {};
          if (hero.q[key] !== 3) { hero.q[key] = 3; changed = true; }
        }
      });
    });
    if (changed) save();
  }
  function settleDungeonRoom(state){if(!run||!state||state.test||!['win','lose'].includes(state.result))return null;if(dungeonRoomReceipts.has(state))return dungeonRoomReceipts.get(state);if(state.encounter!==B.roomKey(run))return null;const ledger=run.dmReceipts||(run.dmReceipts=new Map()),key=run.idx+':'+state.encounter;if(ledger.has(key))return ledger.get(key);questDungeonSync(state);const receipt={xp:0,saved:true,loot:null,money:0};ledger.set(key,receipt);dungeonRoomReceipts.set(state,receipt);const before=run.loot.length,drop=B.endRoom(run,state);if(state.result==='win'){receipt.loot=dmGrant(drop.items);receipt.money=drop.money;run.dmLootReady=true;run.loot.splice(before);for(const got of receipt.loot.items)run.loot.push({room:state.encounter,itemId:got.item.id,count:got.count});const reward=giveXp(B.ENCOUNTERS[state.encounter]);receipt.xp=reward.main;syncLevel();if(S.hero)S.hero.dungeon=null;try{receipt.saved=save()===true;}catch(_){receipt.saved=false;}}else if(S.hero)S.hero.dungeon=B.dungeonRun.keep(run);/* отряд погиб: поход ждёт его (187); сохранит vitalsAfterBattle */return receipt;}
  /* Еда и вода для второго отдыха в подземелье (B.dungeonRests): по одной на героя, сначала лучшая. Лучшая ступень торговца по уровню
     героя восстанавливает всё, старая — своё число из Classic (владелец 2026-12-25: «использовать старое, просто оно восстанавливает меньше»). */
  function mealGoods(restores) { return gearItems.filter(function (i) { return i.kind === 'food' && i.restores === restores && (i.requiredLevel || 1) <= hLevel('me'); }).sort(function (a, b) { return (a.requiredLevel || 1) - (b.requiredLevel || 1) || a.price - b.price || a.id - b.id; }); }
  function mealBest(restores) { return mealGoods(restores).filter(function (i) { return i.buy; }).pop(); }
  function dungeonSupplies(party) {
    const need = B.dungeonMeals(party), items = [], give = { health: [], mana: [] }; /* give — сколько даёт каждая штука, null — всё */
    if (!S.hero || !party.length) return null;
    for (const [restores, count] of [['health', need.food], ['mana', need.water]]) {
      let left = count; const from = count && mealBest(restores).requiredLevel || 1;
      const lv = function (i) { return i.requiredLevel || 1; };
      for (const i of mealGoods(restores).sort(function (a, b) { return lv(b) - lv(a) || a.price - b.price || a.id - b.id; })) {
        const n = Math.min(left, inventoryCount(S.hero.items, i.id)); if (!n) continue;
        items.push([i.id, n]); left -= n; for (let k = 0; k < n; k++) give[restores].push(lv(i) < from ? i.meal[0] : null);
      }
      if (left) return null;
    }
    return { items: items, give: give, weak: give.health.concat(give.mana).some(function (x) { return x !== null; }) };
  }
  /* Отряд съел запас на отдыхе — вещи уходят из сумки сразу и один раз. */
  function paySupplies() {
    const s = run && run.supplies; if (!s || !s.used || s.paid || !S.hero) return;
    s.paid = true;
    s.items.forEach(function (x) { const left = inventoryCount(S.hero.items, x[0]) - x[1]; if (left > 0) S.hero.items[x[0]] = left; else delete S.hero.items[x[0]]; });
    save();
  }
  function newDungeonRun() { const party = partyArg().map(function (p) { return Object.assign(p, { consumables: undefined }); }); /* пропуск забега расходников не тратит; бой комнаты берёт их сам (beginBattle) */ return B.newRun(S.enc.slice(8), party, S.main, S.level, (Math.random() * 1e9) >>> 0, dungeonSupplies(party)); }
  function startBattle() {
    clearTimeout(autoTimer);
    if (S.amb) { run = null; beginBattle('ambush', null); return; }
    if (isDungeon(S.enc)) {
      run = newDungeonRun();
      beginBattle(B.roomKey(run), null);
    } else {
      run = null;
      beginBattle(S.enc, null);
    }
  }
  function beginBattle(encKey, carry, test) {
    if (specCast) specCastCancel(); /* TALENT-01: смена спека только вне боя */
    S.polyOn = !!test;
    const q56=QUESTS[qIdx(S.enc)];if(!S.amb&&!test&&encKey===S.enc)prepareQuestEnemies(q56);
    const enc = B.ENCOUNTERS[encKey];
    toastActsHide(); startBuffs(test); barPrepare();
    st = B.createBattle({ party: partyArg(), main: S.main, encounter: encKey, level: S.level, carry: carry || !test && S.hero && vitalsFight() || undefined, enemies: !test && run && run.left[encKey] || undefined, test: test || undefined });
    barBegin();
    st.questK = !S.amb && !test && !run && encKey === S.enc && q56 && q56.goals && q56.goals.length && qState(S.enc) === 1 ? S.enc : null; /* owner 2026-12-05: убийства целей засчитываются сразу */
    st.questPull = !st.questK ? false : questSoloEnc(enc) ? true : questGroupEnc(enc) ? 'group' : false; /* пулл в одиночных и (владелец 2026-12-09) групповых заданиях */
    if (S.hero) { const mh = st.heroes.find(function (h) { return h.isMain; }); if (mh) { mh.name = S.hero.name; mh.race = S.hero.race; } const bpk = battleParty(); st.heroes.forEach(function (h, i) { if (!h.isMain && !h.dummy && bpk[i]) { const nm = heroName(bpk[i]); if (nm) h.name = nm; h.key = bpk[i]; } }); }
    speedApply(); logIdx = 0; paused = false; cardPause = null; saidLow = {}; bd = {}; bdDeaths = []; bdLast = {}; bdTab = 'dmg'; playing = false;
    $('pause').textContent = 'Пауза'; $('quit').textContent = test ? 'Стоп' : 'Выйти';
    $('result').hidden = true; fightSheetClose(); $('card').hidden = true; fightOver(); $('result').innerHTML = '';
    logClear();
    $('fightbar').textContent = enc.name; battleShow();
    buildTokens(); renderPull();
    addLine(enc.name + ', ' + enc.place + '. Ваш герой ' + S.level + ' ур.', 'skill');
    if (enc.text) addLine(enc.text, 'info');
    const mu = st.heroes.find(function (h) { return h.isMain; }); if (mu) addLine(mu.name + ': «В бой!»', 'say');
    st.heroes.forEach(function (h) { (h.effects || []).forEach(function (f) { if (f.permanent && f.desc && (!f.src || f.src === h.id) && !(f.kind === 'stance' && f.name === 'Боевая стойка')) addLine(h.name + ': «' + f.name + '»', 'info'); /* owner 2026-12-04: battle log short, the effect text lives in the book */ }); }); /* bug hunt 1.2; CLASS-01: the party's Battle Shout once, by the warrior */
    renderLog();
    barSoon = null; $('skillbar').innerHTML = ''; renderSkillBar(); /* Б2: панель героя с начала боя, погашенная до его хода (140) */
    renderRoom();
    updateTokens(); renderEnrage();
    window.scrollTo(0, 0);
    schedule(1100);
  }


