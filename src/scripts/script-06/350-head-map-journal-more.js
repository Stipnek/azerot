  /* Шторка журнала на телефоне: одна строка, весь список или спрятана целиком — в углу карты остаётся маленькая кнопка (владелец 2026-12-28: «закрывает кусок карты»). */
  /* На телефоне в чужой зоне внизу стоит «Отправиться», поэтому журнал прячется сам (владелец 2026-12-28). Касание открывает его на время
     (S.logPeek — зона, где его открыли, не сохраняется), выбор игрока S.logAway от этого не меняется. */
  function journalForeign() { return PHONE_MAP.matches && !!S.mapZ && S.mapZ !== heroZone(); }
  function journalHidden() { return journalForeign() ? S.logPeek !== S.mapZ : !!S.logAway; }
  function journalShape(open) {
    const j = $('journal'), away = journalHidden(); j.classList.toggle('away', away); j.classList.toggle('open', !!open && !away); $('jhandle').setAttribute('aria-expanded', !!open && !away);
    $('jhandle').textContent = $('jhandle').textContent.replace(/^[^·]+/, away ? 'Журнал ' : 'Журнал заданий ');
  }
  function journalAway(away) { const f = journalForeign(); if (f) S.logPeek = away ? null : S.mapZ; else { S.logAway = away; save(); } journalShape(f && !away); }
  function renderHead() {
    const c = S.hero; if (!c) { $('w-head').innerHTML = ''; return; }
    MOTION.patch($('w-head'), '<b style="--cc: var(--c-' + c.cls + ')">' + esc(c.name) + '</b><span>' + S.level + ' ур. · ' + esc(RACES[c.race].name) + ', ' + esc(B.CLASSES[c.cls].name) + '</span><span>Деньги: ' + moneyHtml(S.money) + '</span>' + (c.res ? '<span>Ресурсы: ' + c.res + '</span>' : '') + (function () { const tv0 = tavOf(); return tv0 ? '<span>' + gameIcon('stone') + ' Камни призыва: ' + tv0.st + '</span>' : ''; })() + vitalsHtml('head') + '<div class="xp-row">' + xpBarHtml() + '<div class="mend"></div></div>'); vitalsRefresh($('w-head'));
  }
  __AZEROT_CORE_WORLD_MAPS__
  const MAP_SVG = '';
  function renderMap() {
    if (!S.qopen) S.rare = null;
    legacyGatherRenderMap();
    const map = $('map'); if (!map) return;
    Object.keys(GATHER).forEach(function (gk) {
      const nodes = elwynnGatherNodes(gk);
      if (!nodes.length) return;
      elwynnGatherStyle();
      const C = elwynnGatherCfg(gk), st = elwynnGatherState(gk), busy = S.gatherBusy, M = C.msg;
      const icon = C.icon, bg = icon ? 'background-image: url(' + 'https://wow.zamimg.com/images/wow/icons/large/' + icon + '.jpg' + '); ' : '';
      map.insertAdjacentHTML('beforeend', nodes.map(function (i) {
        const n = C.nodes[i], pend = st.pending === i, act = !!busy && busy.i === i && busy.k === gk;
        const label = pend ? M.lPend : act ? M.lBusy : M.lTake;
        return '<button type="button" class="az-gather' + (pend ? ' pend' : '') + '" data-az-gather="' + i + '"' + (gk === 'ef_bundle' ? '' : ' data-az-gk="' + gk + '"') + ' style="' + bg + 'left: ' + n.x + '%; top: ' + n.y + '%" aria-label="' + label + '" title="' + label + '">' + (pend ? gameIcon('fight') : '') + (act ? '<i class="az-gather-bar" aria-hidden="true" style="animation-duration: ' + (busy.attack ? Math.round(C.ms * C.interruptAt) : C.ms) + 'ms"></i>' : '') + '</button>';
      }).join(''));
    });
    rarePlace();
  }
  /* Чужая зона открыта с карты мира: видны и задания, до которых герой ещё не дошёл, — чтобы решить, идти ли туда (владелец 2026-12-28). */
  function lookZone(z) { S.view = z; S.qopen = false; S.hub = null; S.qsel = null; renderMap(); }
  /* Порядок заданий в списках: лёгкие выше; в списке места — сначала одиночные, потом групповые (владелец 2026-12-30). */
  function questByLevel(a, b) { return encOf(a.k).level - encOf(b.k).level || qIdx(a.k) - qIdx(b.k); }
  function questSoloFirst(a, b) { return (encOf(a.k).size > 1) - (encOf(b.k).size > 1) || questByLevel(a, b); }
  function zoneLater(Z) {
    if (!S.hero || Z === heroZone() || S.hero.onboarding) return [];
    return QUESTS.filter(function (q) { return !q.drop && !q.tutorial && qZone(q) === Z && qState(q.k) === 0 && !qDone(q.k) && !qNeedMet(q) && !S.allQ; })
      .sort(questByLevel);
  }
  /* Метка классового задания — значок класса (classes — из базы Classic, RequiredClasses). */
  function questClassIcon(q) { return gameIcon('', 'classicon_' + q.classes[0]); }
  function questClassMark(q) { return '<span class="gm" title="Классовое задание">' + questClassIcon(q) + '</span>'; }
  function questWait(q) {
    const miss = (q.need || []).find(function (k) { return !qDone(k); }), low = q.minLevel && hLevel('me') < q.minLevel;
    return (low ? 'С ' + q.minLevel + ' уровня' : '') + (low && miss ? ', после ' : miss ? 'После ' : '') + (miss ? '«' + esc(encOf(miss).name) + '»' : '');
  }
  function legacyGatherRenderMap() {
    const Z = zoneSync(); $('map').classList.toggle('spirit', !!(S.hero && S.hero.spirit)); /* карта духа серая (187) */
    const vis = QUESTS.filter(function (q, i) { return qVisible(i) && qZone(q) === Z; });
    const jvis = QUESTS.filter(function (q, i) { return qVisible(i) && qZone(q) === Z; });
    const jaway = QUESTS.filter(function (q, i) { return (qState(q.k) === 1 || qState(q.k) === 2) && qVisible(i) && qZone(q) !== Z; }); /* взятые, которые ведут в другую зону */
    const jlater = zoneLater(Z);
    $('jhandle').textContent = 'Журнал · ' + (jvis.length + jaway.length + jlater.length); if (!journalForeign()) S.logPeek = null; journalShape($('journal').classList.contains('open'));
    /* Таверна или торговец — значок на самой точке места, как и герой, который туда приходит (владелец 2026-12-28); нажать можно и на название. Метка задания встаёт рядом (.by). */
    const towns = Object.keys(PLACES).filter(function (k) { return PLACES[k].z === Z; }).map(function (k) {
      const p = PLACES[k], inn = townSign(k), at = 'style="left: ' + p.x + '%; top: ' + p.y + '%"';
      return (inn ? '<button type="button" class="inn" data-inn="' + k + '" aria-label="' + (inn === 'shop' ? 'Торговец: ' : 'Таверна: ') + esc(p.name) + '" ' + at + '>' + gameIcon(inn) + '</button>' : '<i class="pin" ' + at + '></i>')
        + '<span class="town' + (p.edge ? ' edge-' + p.edge : '') + '"' + (inn ? ' data-inn-name="' + k + '"' : '') + ' style="left: ' + (p.x + p.lx) + '%; top: ' + (p.y + p.ly) + '%">' + esc(p.label || p.name) + '</span>';
    }).join('');
    if (!jvis.length && !jaway.length && !jlater.length) {
      $('map').innerHTML = MAP_SVG + towns + polyBtn() + rareMarks() + meHtml();
      $('jl').innerHTML = '';
      if (S.rare) { rareJournal(); $('qsheet').hidden = false; fitQuestTitle(); document.body.classList.add('qlock'); return; }
      $('jd').innerHTML = emptyZoneHtml(Z);
      $('jmsg').textContent = ''; $('runopts').hidden = true;
      S.qopen = false; $('qsheet').hidden = true; document.body.classList.remove('qlock');
      return;
    }
    /* Разделы журнала. Классовые — своим разделом с именем класса, как в журнале Classic (там у них вместо зоны заголовок «Друид»; владелец 2026-12-29: «выделить»).
       Задание другой зоны, у которого здесь следующий шаг («Братство Справедливости» сдают в Приозерье), — под именем своей зоны, выше местных. */
    const jpart = function (fits) { return jvis.filter(function (q) { return (q.tutorial ? 'train' : q.classes ? 'class' : encOf(q.k).size > 1 ? 'group' : qHome(q) !== Z ? 'guest' : 'solo') === fits; }).sort(questByLevel); };
    const jtrain = jpart('train'), jclass = jpart('class'), jguest = jpart('guest').sort(function (a, b) { return Object.keys(ZONES).indexOf(qHome(a)) - Object.keys(ZONES).indexOf(qHome(b)); }), jsolo = jpart('solo'), jgrp = jpart('group'); jaway.sort(questByLevel);
    const jorder = jtrain.concat(jclass, jguest, jsolo, jgrp, jaway, jlater);
    if (!S.qsel || qIdx(S.qsel) === -1 || !jorder.some(function (q) { return q.k === S.qsel; })) S.qsel = jorder[0].k; /* верхний в журнале */
    const byPl = {};
    vis.forEach(function (q) { if(isDungeon(q.k)||q.dungeon&&qState(q.k)===1)return;/* на входе стоит значок подземелья (220) */ const p = qPlace(q); (byPl[p] = byPl[p] || []).push(q); });
    const selQ = vis.find(function (q) { return q.k === S.qsel; });
    const selPl = S.qopen && !S.rare ? (S.hub || (selQ ? qPlace(selQ) : null)) : null;
    MOTION.patch($('map'), MAP_SVG + towns + Object.keys(byPl).map(function (pl) {
      const L = byPl[pl], p = PLACES[pl], sts = L.map(function (q) { return qState(q.k); });
      const s = sts.indexOf(2) !== -1 ? 2 : sts.indexOf(0) !== -1 ? 0 : sts.indexOf(1) !== -1 ? 1 : 3;
      const lvOf = function (q) { return B.levelColor(S.level, encOf(q.k).level); };
      const near = L.filter(function (q) { return qState(q.k) === s; }).sort(function (a, b) { return LV_NEAR.indexOf(lvOf(a)) - LV_NEAR.indexOf(lvOf(b)); })[0], lv = lvOf(near); /* несколько заданий — знак самого подходящего */
      const own = L.find(function (q) { return q.classes; }); /* классовое задание */
      const cls = ['avail', 'taken', 'done', 'turned'][s] + (L.some(function (q) { return encOf(q.k).size > 1; }) ? ' grp' : '') + (own ? ' cls' : '') + (p.x < 22 ? ' lft' : p.x > 78 ? ' rgt' : '') + (townSign(pl) ? ' by' : '');
      const nm = L.length === 1 ? encOf(L[0].k).name : p.name + ': ' + qCount(L.length);
      return '<button class="qn ' + cls + '" style="left: ' + p.x + '%; top: ' + p.y + '%; --lv: var(--lv-' + lv + ')" data-pl="' + pl + '"' + (L.length === 1 ? ' data-q="' + L[0].k + '"' : '') + ' aria-pressed="' + (selPl === pl) + '" aria-label="' + esc(p.name + '. ' + (L.length === 1 ? encOf(L[0].k).name + ': ' + Q_WORD[sts[0]] : qCount(L.length)) + ', ' + LV_WORD[lv]) + '"><span class="mk" aria-hidden="true">' + questMark(near.k, s) + (cls.indexOf(' grp') !== -1 ? '<span class="grpb">' + gameIcon('group') + '</span>' : '') + (own ? '<span class="clsb">' + questClassIcon(own) + '</span>' : '') + '</span>' + (L.length > 1 ? '<span class="cnt" aria-hidden="true">' + L.length + '</span>' : '') + '<span class="nmx">' + esc(nm) + '</span></button>';
    }).join('') + polyBtn() + rareMarks() + meHtml());
    const jgo = function (q) { /* куда идти в другой зоне: сдать — когда всё сделано или осталось только поговорить */
      const p = PLACES[qPlace(q)], turn = qState(q.k) === 2 || encOf(q.k).type === 'talk' && !GATHER[q.k] && (q.e || q.d) === q.d;
      return '<small>' + (turn ? 'Сдать: ' : 'Выполнить: ') + esc(p.name + ', ' + ZONES[p.z].name) + '</small>';
    };
    const jrow = function (q) {
      const e = encOf(q.k), s = qState(q.k), grp = e.size > 1;
      const later = jlater.includes(q);
      return '<button class="jq ui-card' + (grp ? ' grp' : '') + (q.classes ? ' cls' : '') + (later ? ' lock' : '') + '" data-q="' + q.k + '" aria-pressed="' + (S.qsel === q.k) + '"><span class="st" aria-hidden="true">' + questMark(q.k, s) + '</span>' + (later ? '<span>' + esc(e.name) + '<small>' + questWait(q) + '</small></span>' : qZone(q) === Z ? (grp && qHome(q) !== Z ? '<span>' + esc(e.name) + '<small>' + esc(ZONES[qHome(q)].name) + '</small></span>' : esc(e.name)) : '<span>' + esc(e.name) + jgo(q) + '</span>') + (q.classes ? questClassMark(q) : '') + (grp ? '<span class="gm" title="Групповой квест">' + gameIcon('group') + '</span>' : '') + lvBadge(e.level, e.elite) + '</button>';
    };
    const jkeep = $('jl').scrollTop;
    MOTION.patch($('jl'), (jtrain.length ? '<div class="jgh">Обучение</div>' + jtrain.map(jrow).join('') : '') + (jclass.length ? '<div class="jgh cls">' + esc(B.CLASSES[jclass[0].classes[0]].name) + '</div>' + jclass.map(jrow).join('') : '') + jguest.map(function (q, i) { return (i && qHome(jguest[i - 1]) === qHome(q) ? '' : '<div class="jgh">' + esc(ZONES[qHome(q)].name) + '</div>') + jrow(q); }).join('') + (jsolo.length && jorder.length > jsolo.length ? '<div class="jgh">' + esc(ZONES[Z].name) + '</div>' : '') + jsolo.map(jrow).join('') + (jgrp.length ? '<div class="jgh">Групповые квесты</div>' + jgrp.map(jrow).join('') : '') + (jaway.length ? '<div class="jgh">В других зонах</div>' + jaway.map(jrow).join('') : '') + (jlater.length ? '<div class="jgh">Пока закрыты</div>' + jlater.map(jrow).join('') : ''), '.jq');
    $('jl').scrollTop = jkeep;
    const jsel = $('jl').querySelector('[aria-pressed="true"]');
    if (jsel && (jsel.offsetTop < jkeep || jsel.offsetTop + jsel.offsetHeight > jkeep + $('jl').clientHeight)) $('jl').scrollTop = Math.max(0, jsel.offsetTop - ($('jl').clientHeight - jsel.offsetHeight) / 2);
    renderJournal();
    $('qsheet').hidden = !S.qopen; fitQuestTitle();
    document.body.classList.toggle('qlock', !!S.qopen);
  }
  function renderJournal() {
    if (S.rare) { rareJournal(); return; }
    legacyGatherRenderJournal();
    const C = GATHER[S.qsel];
    if (!C || !S.hero || S.hub) return;
    const s = qState(C.key), go = $('q-go'), jd = $('jd');
    if ($('q-fight') && s === 1 && questKillsDone(QUESTS[qIdx(C.key)])) $('q-fight').textContent = gatherVerb(C);
    if (go && s === 0) go.textContent = 'Принять квест';
    if (go && s === 1) go.textContent = gatherVerb(C);
    if ((s === 1 || s === 2) && jd && !$('az-gather-progress')) {
      const box = document.createElement('p'); box.className = 'hint'; box.id = 'az-gather-progress';
      box.textContent = C.msg.progress + Math.min(elwynnGatherHave(C.key), C.count) + ' / ' + C.count;
      jd.querySelector('.az-quest-rewards').before(box);
    }
  }
  function legacyGatherRenderJournal() {
    if (S.hub && PLACES[S.hub]) {
      const L = placeQuests(S.hub).sort(questSoloFirst);
      if (L.length > 1) {
        $('jd').innerHTML = '<h3>' + esc(PLACES[S.hub].name) + '</h3><div class="q-body hubl">' + L.map(function (q) {
          const e2 = encOf(q.k), grp = e2.size > 1;
          return '<button class="jq ui-card' + (grp ? ' grp' : '') + (q.classes ? ' cls' : '') + '" data-q="' + q.k + '"><span class="st" aria-hidden="true">' + questMark(q.k, qState(q.k)) + '</span>' + esc(e2.name) + (q.classes ? questClassMark(q) : '') + (grp ? '<span class="gm" title="Групповой квест">' + gameIcon('group') + '</span>' : '') + lvBadge(e2.level, e2.elite) + '</button>';
        }).join('') + '</div>';
        $('jmsg').textContent = ''; $('jmsg').classList.remove('ok'); $('runopts').hidden = true;
        return;
      }
      S.hub = null; if (L.length === 1) S.qsel = L[0].k;
    }
    const k = S.qsel, i = qIdx(k), q = QUESTS[i], e = encOf(k), s = qState(k), open = qOpen(i);
    S.enc = k;
    const solo = e.size === 1;
    const xp = B.xpFor(S.level, questRewardEncounter(k)), cu = qMoney(k);

    const one = q.t === q.d && e.type === 'talk';
    const takeBtn = q.drop ? '' : '<div class="row"><button class="go" id="q-take">Принять квест</button></div>';
    let btns = '';
    if (!open) btns = '<div class="row"><p>' + questWait(q) + '</p></div>';
    else if (e.type === 'talk') btns = s === 3 ? '' : s === 2 ? '<div class="row"><button class="go" id="q-turn">Сдать квест</button></div>' : one || s === 1 ? '<div class="row"><button class="go" id="q-go">' + esc(one ? (e.verb || 'Поговорить') : 'Выполнять') + '</button></div>' : takeBtn;
    else if (s === 0) btns = takeBtn;
    else if (s === 2) btns = '<div class="row"><button class="go" id="q-turn">Сдать квест</button></div>';
    else btns = '<div class="row">' + (solo ? '' : '<button class="btn" id="q-party">Сменить состав</button>') + '<button class="go" id="q-fight">' + (s === 3 ? 'Бой ещё раз' : 'Выполнять') + '</button>' + (autoFits(k) ? '<button class="btn q-auto" id="q-auto">Авто</button>' : '') + '</div>';
    const tn = esc(pnz(q.t)) + (q.npc ? ', ' + esc(q.npc) : '');
    const where = q.drop ? '<p class="qw"><i class="q-take"></i> Выпадает: гноллы из стаи Речной Лапы, ' + esc(PLACES[q.t].name) + '<br><i class="q-turn"></i> Сдать: ' + esc(PLACES[q.e || q.t].name) + (q.npc ? ', ' + esc(q.npc) : '') + '</p>' : q.t === q.d ? '<p class="qw"><i class="q-take"></i> Где: ' + tn + '</p>'
      : '<p class="qw"><i class="q-take"></i> Взять: ' + tn + '<br><i>' + questWork(k) + '</i> ' + (e.type === 'talk' ? 'Доложить: ' : 'Выполнить: ') + esc(pnz(q.d)) + (q.e && q.e !== q.d ? '<br><i class="q-turn"></i> Сдать: ' + esc(pnz(q.e)) : '') + '</p>';
    $('jd').innerHTML = '<h3>' + esc(e.name) + '</h3>' +
      '<p class="q-sub"><span>' + (q.classes ? '<b class="q-cls">Классовое задание</b> · ' : '') + 'Уровень ' + lvBadge(e.level, e.elite) + ' · ' + (q.rep && qRepN(k) ? 'Повтор №' + (qRepN(k) + 1) + ' (без камней) · ' : q.rep ? 'Повторяемое · ' : '') + esc(B.TYPE_NAMES[e.type]) + (e.type === 'talk' ? '' : ', ' + (solo ? '1 герой' : 'до ' + e.size + ' героев')) + ' · ' + (open ? Q_WORD[s] : 'пока закрыт') + '</span></p><div class="q-body">' + where + (solo || e.type === 'talk' || isDungeon(k) || q.dungeon || s === 2 ? '' : '<p class="qw" id="q-who"><i>' + gameIcon('group') + '</i> Пойдут: ' + fightersText(battleParty()) + '</p>') +
      questStoryHtml(k, e.text) + questGoalsHtml(q) + undeadNote(e) +

      '<section class="az-quest-rewards" aria-label="Награда за задание"><h4>Награда</h4><p>' + (xp ? xp + ' опыта' : 'опыта нет') + (cu ? ', ' + moneyHtml(cu) : '') + (e.res ? ', ресурсы +' + e.res : '') + (qStones(k) ? ', ' + gameIcon('stone') + ' ' + qStones(k) + ' камней призыва' : '') + (s === 3 ? ' (уже получена)' : '') + '</p>' + (k==='cl_sven15'?'<p>Штаны Ночного Дозора · Ноги · один предмет.</p>':'') + '</section></div>' +
      btns;
    renderQuestGear(k);
    if(k==='tutorial_hire'||k==='tutorial_party'){const p=$('jd').querySelector('.az-quest-rewards > p')||[...$('jd').children].find(n=>n.tagName==='P'&&n.textContent.startsWith('Награда:'));if(p)p.textContent=k==='tutorial_hire'?'Спутник':'Спутник в отряде';}
    $('jmsg').textContent = ''; $('jmsg').classList.remove('ok');
    updateRunOpts();
    if (!open || s !== 1 && s !== 3) $('runopts').hidden = true;
    fitQuestTitle();
  }
  /* Длинное название — мельче, чтобы вошло в табличку целиком («… Сандерса · 1/2/3/4»). */
  function fitQuestTitle() { const h = $('jd').querySelector('h3'); if (!h || !h.clientWidth) return; h.style.fontSize = ''; const r = document.createRange(); r.selectNodeContents(h); for (let n = 17; n >= 9 && r.getBoundingClientRect().width > h.clientWidth - 1; n--) h.style.fontSize = n + 'px'; }
  function fightersText(keys) { return keys.map(function (k) { return esc(heroName(k) || B.CLASSES[clsOf(k)].name) + (k === 'me' ? '' : '\u00a0— ' + RN[fightRole(k)].toLowerCase()); }).join(', '); }
  function azTestPaid(k){return S.hero?.qprog?.['az_test_paid:'+k]?.[0]===1;} function azTestZoneReset(z){const h=S.hero;if(!h||!ZONES[z]||S.walk||S.amb||run||playing||tavBusy||!$('battle').hidden)return {ok:false,message:'Завершите текущее действие перед сбросом.'};const quests=QUESTS.filter(q=>!q.tutorial&&PLACES[q.t]?.z===z);if(!quests.length)return {ok:false,message:'Нет заданий для сброса.'};if(save()!==true)return {ok:false,message:'Сохранение не удалось. Сброс отменён.'};const backupKey=KEY+'-before-zone-reset';try{const raw=localStorage.getItem(KEY);if(!raw)throw Error('empty');localStorage.setItem(backupKey,raw);if(localStorage.getItem(backupKey)!==raw)throw Error('backup');}catch(e){return {ok:false,message:'Не удалось создать резервную копию. Сброс отменён.'};}const previous={q:h.q,qprog:h.qprog,rep:h.rep,dly:h.dly};h.q=Object.assign({},h.q);h.qprog=Object.assign({},h.qprog);h.rep=Object.assign({},h.rep);h.dly=Object.assign({},h.dly);for(const q of quests){if(!q.rep&&(h.q[q.k]===3||azTestPaid(q.k)))h.qprog['az_test_paid:'+q.k]=[1];delete h.q[q.k];delete h.qprog[q.k];delete h.rep[q.k];delete h.dly[q.k];}if(save()!==true){Object.assign(h,previous);return {ok:false,message:'Не удалось сохранить сброс. Состояние в памяти восстановлено; резервная копия сохранена.'};}S.qsel=null;S.qopen=false;S.hub=null;return {ok:true,message:'Задания: '+ZONES[z].name+' — сброшено '+quests.length+'. Одноразовые награды за уже сданные задания повторно не выдаются.'};} function azMountZoneReset(){const host=$('chk-allq')?.closest('.box');if(!host||document.getElementById('az-test-zone-reset'))return;const box=document.createElement('section');box.id='az-test-zone-reset';box.style.cssText='margin-top:12px;padding-top:12px;border-top:1px solid #827151';const label=document.createElement('label');label.textContent='Сброс заданий: ';const select=document.createElement('select');select.setAttribute('aria-label','Локация для сброса заданий');select.style.cssText='min-height:44px;max-width:100%';for(const z of ['elwynn','westfall','redridge','duskwood']){if(!ZONES[z])continue;const option=document.createElement('option');option.value=z;option.textContent=ZONES[z].name;select.append(option);}label.append(select);const status=document.createElement('p');status.setAttribute('role','status');const button=gearButton('Сбросить задания',()=>{const z=select.value;if(!ZONES[z])return;if(!window.confirm('Сбросить задания: '+ZONES[z].name+'? Прогресс целей будет удалён. Герои, вещи, уровни и задания других зон сохранятся. Стартовое обучение не сбрасывается. Награды уже сданных одноразовых заданий повторно не выдаются.'))return;const result=azTestZoneReset(z);status.textContent=result.message;});button.style.cssText='min-height:44px;margin:8px 0';const note=document.createElement('p');note.className='hint';note.textContent='Перед сбросом сохраняется копия.';box.append(label,document.createElement('br'),button,note,status);host.append(box);}
  function renderMore() { azMountZoneReset();
    $('lv-val').textContent = S.level;
    $('chk-allq').checked = S.allQ; $('chk-allspecs').checked = !!S.allSpecs; $('chk-amb').checked = !!S.ambTest; $('chk-comp').checked = S.compAll !== false; $('chk-test').checked = S.testClear; $('chk-snd').checked = S.sound !== false; $('chk-hardcore').checked = !!S.hardcore;
    gearRoleRender();
    renderHead();
  }
  /* «Подбирать вещи для» (владелец 2026-12-29): роль, под которую считаются стрелки (gearRole, 020). */
  function gearRoleRender() {
    const box = $('gear-role'), open = gearRoles(), roles = Object.keys(open), icon = function (k) { return prepIcon(specIcon(k, 32)); }; box.hidden = roles.length < 2; if (box.hidden) { box.innerHTML = ''; return; }
    const own = prepOf('me').gear, on = roles.indexOf(own) === -1 ? gearRoleOf(specKey('me')) : own; specSelectorStyle();
    box.innerHTML = choicePanel('me', 'gear', 'Подбирать вещи для', roles.map(function (k) { return { id: k, name: gearRoleLabel(k), icon: icon(open[k]), open: true }; }), on, 'Стрелки на вещах');
  }
  $('bnav').addEventListener('click', function (ev) { if (S.walk || S.amb) return; const b = ev.target.closest('[data-tab]'); if (b) showWorld(b.dataset.tab === S.tab ? 'map' : b.dataset.tab); /* второе нажатие закрывает (владелец 2026-12-28) */ });
  $('world').addEventListener('click', function (ev) {
    if (S.amb) return;
    const mz = ev.target.closest('[data-mz]');
    if (mz) { if (mz.dataset.mz === '0' && S.mapZ !== heroZone() && !S.walk) lookZone(heroZone()); mapZoomStep(Number(mz.dataset.mz)); return; }
    if (ev.target.closest('#jhide')) { journalAway(true); uiSound('logClose'); return; }
    if (ev.target.closest('#jhandle')) { if (journalHidden()) journalAway(false); else if (journalForeign()) journalAway(true); else journalShape(!$('journal').classList.contains('open')); uiSound($('journal').classList.contains('open') ? 'logOpen' : 'logClose'); return; } /* шторка журнала на телефоне */
    if (S.walk) { if (S.walk.stop && ev.target.closest('[data-walkstop]')) S.walk.stop(); return; } /* касание карты путь не трогает */
    if (ev.target.closest('[data-zhome]')) { lookZone(heroZone()); return; }
    const zg = ev.target.closest('[data-zgo]');
    if (zg) { travelZone(zg.dataset.zgo); return; }
    const tp = ev.target.closest('[data-teleport]');
    if (tp) { teleport(tp.dataset.teleport); return; }
    if (ev.target.closest('[data-teleport-list]')) { teleportList(!S.tport); return; }
    if (ev.target.closest('[data-hearth]')) { hearthTap(); return; }
    if (ev.target.closest('[data-hearth-stop]')) { hearthStop(); return; }
    if (ev.target.closest('[data-hearth-home]')) { hearthSetHome(); return; }
    if (ev.target.closest('[data-wm]')) { wmOpen(); return; }
    const rb = ev.target.closest('[data-rare]');
    if (rb) { rareOpen(rb.dataset.rare); return; }
    if (ev.target.closest('#rare-fight')) { rareGo(); return; }
    if (ev.target.closest('#rare-party')) { pickParty(); return; }
    const qb = ev.target.closest('[data-q]');
    if (qb) { S.rare = null; S.qsel = qb.dataset.q; S.hub = null; S.qopen = true; renderMap(); return; }
    if (ev.target.closest('[data-poly]')) { polyOpen(); return; }
    const inn = ev.target.closest('[data-inn], [data-inn-name]'); if (inn) { innGo(inn.dataset.inn || inn.dataset.innName); return; }
    const pb = ev.target.closest('[data-pl]');
    if (pb) { S.rare = null; S.hub = pb.dataset.pl; S.qopen = true; renderMap(); return; }
    if (ev.target.closest('#qclose') || ev.target.id === 'qsheet') { MOTION.still($('jd')); S.qopen = false; S.hub = null; renderMap(); return; }
    const k = S.qsel;
    if (ev.target.closest('#q-take')) { goTake(k); return; }
    if (ev.target.closest('#q-go')) { goDo(k); return; }
    if (ev.target.closest('#q-turn')) { goTurn(k); return; }
    if (ev.target.closest('#q-party')) { pickParty(); return; }
    if (ev.target.closest('#q-fight')) { questFight(); return; }
    if (ev.target.closest('#q-auto')) { autoSheet(k); return; }
  });
  $('tosel').addEventListener('click', showSelect); /* на компьютере «Ещё» — отдельное окно вне #world */
  $('chk-hardcore').addEventListener('change', function () { S.hardcore = $('chk-hardcore').checked; S.hardcoreTold = true; save(); }); /* soloPack (030) */
  /* Подсказка о «Хардкоре» (владелец 2026-12-24: «после 10-го показываем игроку, что есть такая штука»): один раз на устройство, на карте, после выбора
     специализации. Поверх другого окна, пути или засады не выходит — ждёт следующего показа карты (showWorld 320). */
  function hardcoreHintReady() {
    const lv = $('lvup'), ns = $('az-newskill');
    return !!S.hero && !S.hardcoreTold && hLevel('me') >= SPEC_LEVEL && !specPickNeeded() && !S.walk && !S.amb && S.tab === 'map' && !$('world').hidden && $('pop').hidden
      && !(lv && lv.classList.contains('on')) && !(ns && !ns.hidden);
  }
  function hardcoreHint() { if (hardcoreHintReady()) setTimeout(hardcoreHintShow, 400); }
  function hardcoreHintShow() {
    if (!hardcoreHintReady()) return;
    let el = $('az-hardcore');
    if (!el) {
      el = document.createElement('div'); el.id = 'az-hardcore'; el.className = 'ui-over'; el.hidden = true; document.body.appendChild(el);
      el.innerHTML = '<div class="az-ns-in ui-win" role="dialog" aria-modal="true" aria-labelledby="az-hardcore-t"><div class="az-ns-t" id="az-hardcore-t">Режим «Хардкор»</div><p>В одиночку: 2–3 врага вместо одного</p><div class="row"><button type="button" class="btn az-ns-book" data-hardcore="0">Оставить 1–2</button><button type="button" class="btn az-ns-book" data-hardcore="1">Включить</button></div></div>';
      el.addEventListener('click', function (ev) { const b = ev.target.closest('[data-hardcore]'); if (!b) return; S.hardcore = b.dataset.hardcore === '1'; S.hardcoreTold = true; save(); el.hidden = true; });
    }
    el.hidden = false; el.querySelector('[data-hardcore="0"]').focus({ preventScroll: true });
  }
  $('chk-amb').addEventListener('change', function () { S.ambTest = $('chk-amb').checked; save(); });
  $('chk-comp').addEventListener('change', function () { S.compAll = $('chk-comp').checked; compFilter(); save(); if (S.tab === 'party') renderPrep(); });
  $('tav-give').addEventListener('click', function () { const t = tavOf(); if (t) { t.st += 200; save(); if (!$('tavsheet').hidden) tavRender(); } });
  $('chk-snd').addEventListener('change', function () { S.sound = $('chk-snd').checked; save(); if (S.sound) questSound(); });
  $('chk-allq').addEventListener('change', function () { S.allQ = $('chk-allq').checked; save(); renderMore(); });
  $('chk-allspecs').addEventListener('change', function () { S.allSpecs = $('chk-allspecs').checked; syncLevel(); save(); renderMore(); });
  $('pick-ok').addEventListener('click', function () {
    if (S.party.length > encOf(S.enc).size) { $('msg').textContent = 'Не больше ' + encOf(S.enc).size + ' героев'; return; }
    showWorld('map');
  });
  $('pick-no').addEventListener('click', function () { pickEnd(false); showWorld('map'); });
  document.addEventListener('click', function (ev) {
    const inf = ev.target.closest('[data-info]');
    if (inf) {
      const k = inf.dataset.info, ck = clsOf(k), c = B.CLASSES[ck], training=armsLoadout(k).neutralTraining===true, view=training?kStats(k):null;
      const sp=training?{name:'без специализации',role:'training',spd:view.unit.spd}:B.specOf(ck,specKey(k));
      const hs=training?view:B.heroStats(ck,specKey(k),hLevel(k));
      $('pop-c').innerHTML = '<p class="sect">' + classBadge(ck,badgeSpec(k)) + ' ' + (k === 'me' ? esc(S.hero.name) + ' · ' : '') + esc(c.name) + ' <small>' + esc(sp.name) + (k === 'me' ? ', ур.\u00a0' + hLevel(k) : '') + '</small></p><p class="hint">ХП ' + hs.hp + ', ' + (sp.role === 'heal' ? 'лечение ' + hs.heal + ', мана ' + hs.mana : 'атака ' + hs.atk) + ', броня ' + Math.round((training ? B.armorShare(view.unit) : hs.armor) * 100) + '%, скорость ' + sp.spd + '</p>' + petPanel(k, false) + skillsHtml(ck, sp, c, k === 'me', hLevel(k), poisonsFor(k) || prepArg(k)).replace('<details', '<details open');
      $('pop').hidden = false; $('pop-x').focus(); return;
    }
    if (ev.target.id === 'pop' || ev.target.closest('#pop-x')) $('pop').hidden = true;
  });
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && !$('pop').hidden) $('pop').hidden = true; if (ev.key === 'Escape' && !$('sel-delbox').hidden) closeDel(); if (ev.key === 'Escape' && !$('wmsheet').hidden) wmClose(); if (ev.key === 'Escape' && !$('tavsheet').hidden) tavClose(); });
  $('tavclose').addEventListener('click', tavClose);
  $('tavsheet').addEventListener('click', function (ev) { if (ev.target === $('tavsheet')) tavClose(); });
  $('tav-pull').addEventListener('click', tavPull); PULL_MANY.forEach(function (n) { $('tav-pull' + n).addEventListener('click', function () { tavPullMany(n); }); }); document.addEventListener('az-tavern-pull', tavPull);
  $('tav-result').addEventListener('click',function(event){if(event.target.closest('.tv-many')){if(tavBusy)tavBusy.skip();}else if(event.target.closest('.tv-card'))tavPull();}); /* касание одной из нескольких карт открывает все, но нового призыва не платит */
  $('tav-result').addEventListener('keydown',function(event){if((event.key==='Enter'||event.key===' ')&&!event.repeat&&event.target.closest('.tv-card')){event.preventDefault();tavPull();}});
  $('wmsheet').addEventListener('click', function (ev) {
    if (S.walk) { if (S.walk.stop && ev.target.closest('[data-walkstop]')) S.walk.stop(); return; } /* герой идёт по карте мира (walkContinent) */
    if (ev.target.closest('#wmclose') || ev.target.id === 'wmsheet') { wmClose(); return; }
    const land = ev.target.closest('[data-wmland]'); if (land) { wmOpen(land.dataset.wmland); return; }
    const b = ev.target.closest('[data-wmz]');
    if (!b || b.disabled) return;
    const z = b.dataset.wmz;
    wmClose(); lookZone(z); /* как в Classic: зона только открывается, идёт герой по «Отправиться» (владелец 2026-12-28) */
  });

  (function () {
    const root = document.documentElement, fsb = document.getElementById('fsb'), rot = document.querySelector('.rot');
    const isFs = function () { return !!(document.fullscreenElement || document.webkitFullscreenElement); };
    const unlock = function () { if (screen.orientation && screen.orientation.unlock) try { screen.orientation.unlock(); } catch (e) {} };
    const label = function () { const on = isFs(); fsb.innerHTML = signIcon(on ? 'exit' : 'full'); fsb.setAttribute('aria-label', on ? 'Выйти из полного экрана' : 'На весь экран'); fsb.title = fsb.getAttribute('aria-label'); };
    fsb.addEventListener('click', function () {
      if (isFs()) { Promise.resolve((document.exitFullscreen || document.webkitExitFullscreen).call(document)).catch(function () {}); return; }
      const req = root.requestFullscreen || root.webkitRequestFullscreen;
      if (!req) { rot.textContent = '«Поделиться» → «На экран «Домой»»'; rot.style.display = 'block'; return; }
      Promise.resolve(req.call(root, { navigationUI: 'hide' })).catch(function () {});
    });
    document.addEventListener('fullscreenchange', function () { if (!isFs()) unlock(); label(); });
    document.addEventListener('webkitfullscreenchange', function () { if (!isFs()) unlock(); label(); });
    label();
    document.getElementById('settings-open').innerHTML = signIcon('gear'); /* окно открывает первый экран (src/entry/screen.js) */
  })();
