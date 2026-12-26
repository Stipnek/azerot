  function renderHead() {
    const c = S.hero; if (!c) { $('w-head').innerHTML = ''; return; }
    const p = B.levelProgress((c.hxp.me != null ? c.hxp.me : c.hxp[c.cls]) || 0);
    const bar = p.need ? '<div class="ui-bar xpbar" role="progressbar" aria-label="Опыт" aria-valuemin="0" aria-valuemax="' + p.need + '" aria-valuenow="' + p.cur + '"><i style="width: ' + Math.round(p.cur / p.need * 100) + '%"></i><span>' + p.cur + ' / ' + p.need + '</span></div>' : '<div class="ui-bar xpbar"><i style="width: 100%"></i><span>Максимальный уровень</span></div>';
    $('w-head').innerHTML = '<b style="--cc: var(--c-' + c.cls + ')">' + esc(c.name) + '</b><span>' + S.level + ' ур. · ' + esc(RACES[c.race].name) + ', ' + esc(B.CLASSES[c.cls].name) + '</span><span>Деньги: ' + moneyHtml(S.money) + '</span>' + (c.res ? '<span>Ресурсы: ' + c.res + '</span>' : '') + (function () { const tv0 = tavOf(); return tv0 ? '<span>' + gameIcon('stone') + ' Камни призыва: ' + tv0.st + '</span>' : ''; })() + vitalsHtml('head') + bar; vitalsRefresh($('w-head'));
  }
  __AZEROT_CORE_WORLD_MAPS__
  const MAP_SVG = '';
  function renderMap() {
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
  }
  function legacyGatherRenderMap() {
    const Z = zoneSync();
    const vis = QUESTS.filter(function (q, i) { return qVisible(i) && qZone(q) === Z; });
    const jvis = QUESTS.filter(function (q, i) { return qVisible(i) && qZone(q) === Z; });
    const jaway = QUESTS.filter(function (q, i) { return (qState(q.k) === 1 || qState(q.k) === 2) && qVisible(i) && qZone(q) !== Z; }); /* взятые, которые ведут в другую зону */
    const towns = Object.keys(PLACES).filter(function (k) { return PLACES[k].z === Z; }).map(function (k) { const p = PLACES[k]; return '<i class="pin" style="left: ' + p.x + '%; top: ' + p.y + '%"></i><span class="town' + (p.edge ? ' edge-' + p.edge : '') + '" style="left: ' + (p.x + p.lx) + '%; top: ' + (p.y + p.ly) + '%">' + esc(p.label || p.name) + '</span>'; }).join('');
    if (!jvis.length && !jaway.length) {
      $('map').innerHTML = MAP_SVG + towns + polyBtn() + meHtml();
      $('jl').innerHTML = '';
      $('jd').innerHTML = emptyZoneHtml(Z);
      $('jmsg').textContent = ''; $('runopts').hidden = true;
      S.qopen = false; $('qsheet').hidden = true; document.body.classList.remove('qlock');
      return;
    }
    const jsort0 = function (a, b) { return encOf(a.k).level - encOf(b.k).level || qIdx(a.k) - qIdx(b.k); };
    const jorder = jvis.filter(function (q) { return encOf(q.k).size === 1; }).sort(jsort0).concat(jvis.filter(function (q) { return encOf(q.k).size > 1; }).sort(jsort0), jaway.sort(jsort0));
    if (!S.qsel || qIdx(S.qsel) === -1 || !jorder.some(function (q) { return q.k === S.qsel; })) S.qsel = jorder[0].k; /* верхний в журнале */
    const byPl = {};
    vis.forEach(function (q) { if(isDungeon(q.k)||q.dungeon&&qState(q.k)===1)return;/* на входе стоит значок подземелья (220) */ const p = qPlace(q); (byPl[p] = byPl[p] || []).push(q); });
    const selQ = vis.find(function (q) { return q.k === S.qsel; });
    const selPl = S.qopen ? (S.hub || (selQ ? qPlace(selQ) : null)) : null;
    $('map').innerHTML = MAP_SVG + towns + Object.keys(byPl).map(function (pl) {
      const L = byPl[pl], p = PLACES[pl], sts = L.map(function (q) { return qState(q.k); });
      const s = sts.indexOf(2) !== -1 ? 2 : sts.indexOf(0) !== -1 ? 0 : sts.indexOf(1) !== -1 ? 1 : 3;
      const cls = ['avail', 'taken', 'done', 'turned'][s] + (L.some(function (q) { return encOf(q.k).size > 1; }) ? ' grp' : '') + (p.x < 22 ? ' lft' : p.x > 78 ? ' rgt' : '');
      const nm = L.length === 1 ? encOf(L[0].k).name : p.name + ': ' + qCount(L.length);
      return '<button class="qn ' + cls + '" style="left: ' + p.x + '%; top: ' + p.y + '%" data-pl="' + pl + '"' + (L.length === 1 ? ' data-q="' + L[0].k + '"' : '') + ' aria-pressed="' + (selPl === pl) + '" aria-label="' + esc(p.name + '. ' + (L.length === 1 ? encOf(L[0].k).name + ': ' + Q_WORD[sts[0]] : qCount(L.length))) + '"><span class="mk" aria-hidden="true">' + Q_MARK[s] + (cls.indexOf(' grp') !== -1 ? '<span class="grpb">' + gameIcon('group') + '</span>' : '') + '</span>' + (L.length > 1 ? '<span class="cnt" aria-hidden="true">' + L.length + '</span>' : '') + '<span class="nmx">' + esc(nm) + '</span></button>';
    }).join('') + polyBtn() + meHtml();
    const jgo = function (q) { /* куда идти в другой зоне: сдать — когда всё сделано или осталось только поговорить */
      const p = PLACES[qPlace(q)], turn = qState(q.k) === 2 || encOf(q.k).type === 'talk' && !GATHER[q.k] && (q.e || q.d) === q.d;
      return '<small>' + (turn ? 'Сдать: ' : 'Выполнить: ') + esc(p.name + ', ' + ZONES[p.z].name) + '</small>';
    };
    const jrow = function (q) {
      const e = encOf(q.k), s = qState(q.k), grp = e.size > 1;
      return '<button class="jq ui-card' + (grp ? ' grp' : '') + '" data-q="' + q.k + '" aria-pressed="' + (S.qsel === q.k) + '"><span class="st" aria-hidden="true">' + Q_MARK[s] + '</span>' + (qZone(q) === Z ? esc(e.name) : '<span>' + esc(e.name) + jgo(q) + '</span>') + (grp ? '<span class="gm" title="Групповой квест">' + gameIcon('group') + '</span>' : '') + lvBadge(e.level, e.elite) + '</button>';
    };
    const jsort = function (a, b) { return encOf(a.k).level - encOf(b.k).level || qIdx(a.k) - qIdx(b.k); };
    const jtrain = jvis.filter(function (q) { return q.tutorial; }).sort(jsort);
    const jsolo = jvis.filter(function (q) { return !q.tutorial && encOf(q.k).size === 1; }).sort(jsort);
    const jgrp = jvis.filter(function (q) { return !q.tutorial && encOf(q.k).size > 1; }).sort(jsort);
    const jkeep = $('jl').scrollTop;
    $('jhandle').textContent = 'Журнал заданий · ' + jorder.length;
    $('jl').innerHTML = (jtrain.length ? '<div class="jgh">Обучение</div>' + jtrain.map(jrow).join('') : '') + jsolo.map(jrow).join('') + (jgrp.length ? '<div class="jgh">Групповые квесты</div>' + jgrp.map(jrow).join('') : '') + (jaway.length ? '<div class="jgh">В других зонах</div>' + jaway.map(jrow).join('') : '');
    $('jl').scrollTop = jkeep;
    const jsel = $('jl').querySelector('[aria-pressed="true"]');
    if (jsel && (jsel.offsetTop < jkeep || jsel.offsetTop + jsel.offsetHeight > jkeep + $('jl').clientHeight)) $('jl').scrollTop = Math.max(0, jsel.offsetTop - ($('jl').clientHeight - jsel.offsetHeight) / 2);
    renderJournal();
    $('qsheet').hidden = !S.qopen; fitQuestTitle();
    document.body.classList.toggle('qlock', !!S.qopen);
  }
  function renderJournal() {
    legacyGatherRenderJournal();
    const C = GATHER[S.qsel];
    if (!C || !S.hero || S.hub) return;
    const s = qState(C.key), go = $('q-go'), jd = $('jd');
    if ($('q-fight') && s === 1 && questKillsDone(QUESTS[qIdx(C.key)])) $('q-fight').textContent = C.nodes.some(function (n) { return n.at === S.hero.at; }) ? 'Собрать' : C.msg.toPlace;
    if (go && s === 0) go.textContent = 'Принять квест';
    if (go && s === 1) go.textContent = C.nodes.some(function (n) { return (n.at || C.place) === S.hero.at; }) ? 'Собрать' : C.msg.toPlace;
    if ((s === 1 || s === 2) && jd && !$('az-gather-progress')) {
      const box = document.createElement('p'); box.className = 'hint'; box.id = 'az-gather-progress';
      box.textContent = C.msg.progress + Math.min(elwynnGatherHave(C.key), C.count) + ' / ' + C.count + C.msg.progressTail;
      jd.querySelector('.az-quest-rewards').before(box);
    }
  }
  function legacyGatherRenderJournal() {
    if (S.hub && PLACES[S.hub]) {
      const L = placeQuests(S.hub);
      if (L.length > 1) {
        $('jd').innerHTML = '<h3>' + esc(PLACES[S.hub].name) + '</h3><div class="q-body hubl">' + L.map(function (q) {
          const e2 = encOf(q.k), grp = e2.size > 1;
          return '<button class="jq ui-card' + (grp ? ' grp' : '') + '" data-q="' + q.k + '"><span class="st" aria-hidden="true">' + Q_MARK[qState(q.k)] + '</span>' + esc(e2.name) + (grp ? '<span class="gm" title="Групповой квест">' + gameIcon('group') + '</span>' : '') + lvBadge(e2.level, e2.elite) + '</button>';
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
    const takeBtn = q.drop ? '<div class="row"><p>Квест начинается с предмета: график выпадает с гноллов из стаи Речной Лапы при выполнении «' + esc(encOf(q.drop).name) + '».</p></div>' : '<div class="row"><button class="go" id="q-take">Принять квест</button></div>';
    let btns = '';
    if (!open) { const miss = (q.need || []).find(function (nk) { return !qDone(nk); }); btns = '<div class="row"><p>Откроется, когда сдашь «' + esc(miss ? encOf(miss).name : '') + '».</p></div>'; }
    else if (e.type === 'talk') btns = s === 3 ? '' : s === 2 ? '<div class="row"><button class="go" id="q-turn">Сдать квест</button></div>' : one || s === 1 ? '<div class="row"><button class="go" id="q-go">' + esc(one ? (e.verb || 'Поговорить') : 'Выполнять') + '</button></div>' : takeBtn;
    else if (s === 0) btns = takeBtn;
    else if (s === 2) btns = '<div class="row"><button class="go" id="q-turn">Сдать квест</button></div>';
    else btns = '<div class="row">' + (solo ? '' : '<button class="btn" id="q-party">Сменить состав</button>') + '<button class="go" id="q-fight">' + (s === 3 ? 'Бой ещё раз' : 'Выполнять') + '</button></div>';
    const tn = esc(pnz(q.t)) + (q.npc ? ', ' + esc(q.npc) : '');
    const where = q.drop ? '<p class="qw"><i class="q-take"></i> Выпадает: гноллы из стаи Речной Лапы, ' + esc(PLACES[q.t].name) + '<br><i class="q-turn"></i> Сдать: ' + esc(PLACES[q.e || q.t].name) + (q.npc ? ', ' + esc(q.npc) : '') + '</p>' : q.t === q.d ? '<p class="qw"><i class="q-take"></i> Где: ' + tn + '</p>'
      : '<p class="qw"><i class="q-take"></i> Взять: ' + tn + '<br><i>' + gameIcon('fight') + '</i> ' + (e.type === 'talk' ? 'Доложить: ' : 'Выполнить: ') + esc(pnz(q.d)) + (q.e && q.e !== q.d ? '<br><i class="q-turn"></i> Сдать: ' + esc(pnz(q.e)) : '') + '</p>';
    $('jd').innerHTML = '<h3>' + esc(e.name) + '</h3>' +
      '<p class="q-sub"><span>Уровень ' + lvBadge(e.level, e.elite) + ' · ' + (q.rep && qRepN(k) ? 'Повтор №' + (qRepN(k) + 1) + ' (без камней) · ' : q.rep ? 'Можно проходить снова после сдачи · ' : '') + esc(B.TYPE_NAMES[e.type]) + (e.type === 'talk' ? '' : ', ' + (solo ? '1 герой' : 'до ' + e.size + ' героев')) + ' · ' + Q_WORD[s] + '</span></p><div class="q-body">' + where +
      questStoryHtml(k, e.text) + questGoalsHtml(q) + undeadNote(e) +

      '<section class="az-quest-rewards" aria-label="Награда за задание"><h4>Награда</h4><p>' + (xp ? xp + ' опыта' : 'опыта нет') + (cu ? ', ' + moneyHtml(cu) : '') + (e.res ? ', ресурсы +' + e.res : '') + (qStones(k) ? ', ' + gameIcon('stone') + ' ' + qStones(k) + ' камней призыва' : '') + (s === 3 ? ' (уже получена)' : '') + '</p>' + (k==='cl_sven15'?'<p>Штаны Ночного Дозора · Ноги · один предмет.</p>':'') + '</section></div>' +
      btns;
    renderQuestGear(k);
    if(k==='tutorial_hire'||k==='tutorial_party'){const p=$('jd').querySelector('.az-quest-rewards > p')||[...$('jd').children].find(n=>n.tagName==='P'&&n.textContent.startsWith('Награда:'));if(p)p.textContent=k==='tutorial_hire'?'Награда: гарантированный спутник. Наём бесплатный, один раз на персонажа.':'Результат: спутник в составе отряда. Дополнительной валюты за этот шаг нет.';}
    $('jmsg').textContent = ''; $('jmsg').classList.remove('ok');
    updateRunOpts();
    if (!open || s !== 1 && s !== 3) $('runopts').hidden = true;
    fitQuestTitle();
  }
  /* Длинное название — мельче, чтобы вошло в табличку целиком («… Сандерса · 1/2/3/4»). */
  function fitQuestTitle() { const h = $('jd').querySelector('h3'); if (!h || !h.clientWidth) return; h.style.fontSize = ''; const r = document.createRange(); r.selectNodeContents(h); for (let n = 17; n >= 9 && r.getBoundingClientRect().width > h.clientWidth - 1; n--) h.style.fontSize = n + 'px'; }
  function azTestPaid(k){return S.hero?.qprog?.['az_test_paid:'+k]?.[0]===1;} function azTestZoneReset(z){const h=S.hero;if(!h||!ZONES[z]||S.walk||S.amb||run||playing||tavBusy||!$('battle').hidden)return {ok:false,message:'Завершите текущее действие перед сбросом.'};const quests=QUESTS.filter(q=>!q.tutorial&&PLACES[q.t]?.z===z);if(!quests.length)return {ok:false,message:'Нет заданий для сброса.'};if(save()!==true)return {ok:false,message:'Сохранение не удалось. Сброс отменён.'};const backupKey=KEY+'-before-zone-reset';try{const raw=localStorage.getItem(KEY);if(!raw)throw Error('empty');localStorage.setItem(backupKey,raw);if(localStorage.getItem(backupKey)!==raw)throw Error('backup');}catch(e){return {ok:false,message:'Не удалось создать резервную копию. Сброс отменён.'};}const previous={q:h.q,qprog:h.qprog,rep:h.rep,dly:h.dly};h.q=Object.assign({},h.q);h.qprog=Object.assign({},h.qprog);h.rep=Object.assign({},h.rep);h.dly=Object.assign({},h.dly);for(const q of quests){if(!q.rep&&(h.q[q.k]===3||azTestPaid(q.k)))h.qprog['az_test_paid:'+q.k]=[1];delete h.q[q.k];delete h.qprog[q.k];delete h.rep[q.k];delete h.dly[q.k];}if(save()!==true){Object.assign(h,previous);return {ok:false,message:'Не удалось сохранить сброс. Состояние в памяти восстановлено; резервная копия сохранена.'};}S.qsel=null;S.qopen=false;S.hub=null;return {ok:true,message:'Задания: '+ZONES[z].name+' — сброшено '+quests.length+'. Одноразовые награды за уже сданные задания повторно не выдаются.'};} function azMountZoneReset(){const host=$('chk-allq')?.closest('.box');if(!host||document.getElementById('az-test-zone-reset'))return;const testLabel=$('chk-test')?.closest('label');if(testLabel){host.append(testLabel);for(const node of testLabel.childNodes)if(node.nodeType===3)node.textContent=' Автопробег подземелий (тест)';}const box=document.createElement('section');box.id='az-test-zone-reset';box.style.cssText='margin-top:12px;padding-top:12px;border-top:1px solid #827151';const label=document.createElement('label');label.textContent='Сброс заданий: ';const select=document.createElement('select');select.setAttribute('aria-label','Локация для сброса заданий');select.style.cssText='min-height:44px;max-width:100%';for(const z of ['elwynn','westfall','redridge','duskwood']){if(!ZONES[z])continue;const option=document.createElement('option');option.value=z;option.textContent=ZONES[z].name;select.append(option);}label.append(select);const status=document.createElement('p');status.setAttribute('role','status');const button=gearButton('Сбросить задания',()=>{const z=select.value;if(!ZONES[z])return;if(!window.confirm('Сбросить задания: '+ZONES[z].name+'? Прогресс целей будет удалён. Герои, вещи, уровни и задания других зон сохранятся. Стартовое обучение не сбрасывается. Награды уже сданных одноразовых заданий повторно не выдаются.'))return;const result=azTestZoneReset(z);status.textContent=result.message;});button.style.cssText='min-height:44px;margin:8px 0';const note=document.createElement('p');note.className='hint';note.textContent='Временный тестовый инструмент. Сброс по локации выдачи задания; стартовое обучение сохраняется. Перед сбросом создаётся резервная копия. Боевые награды не отключаются.';box.append(label,document.createElement('br'),button,note,status);host.append(box);}
  /* Тестовые герои (владелец 2026-12-04, после шага 3б): кнопки «Воин 10/20/30» в «Ещё» создают отдельного персонажа «Тест N» — воин-человек,
     Оружие, линия талантов спутника (B.armsIntegrated.line), стартовый набор, отряд из жреца (Свет), мага (Огонь) и чернокнижника (Колдовство)
     на том же уровне. Имя с пробелом и цифрами игрок создать не может, поэтому по нему тестовый герой узнаётся без нового поля в сохранении;
     повторное нажатие заменяет героя этого уровня, остальные персонажи не меняются. После создания — экран выбора, как при создании героя. */
  const AZ_TEST_HEROES = [10, 20, 30];
  function azTestHeroName(level) { return 'Тест ' + level; }
  function azMakeTestHero(level) {
    const coll = { g1: { cls: 'priest', n: 'Тиранда', sp: 'holy', br: 2, r: 2, k: 1, race: 'nightelf', t: 1 }, g2: { cls: 'mage', n: 'Джайна', sp: 'fire', br: 2, r: 2, k: 1, race: 'human', t: 2 }, g3: { cls: 'warlock', n: 'Нокс', sp: 'affliction', br: 2, r: 2, k: 1, race: 'human', t: 3 } };
    const hxp = { me: B.xpAt(level) }; Object.keys(B.CLASSES).concat(Object.keys(coll)).forEach(function (k) { hxp[k] = B.xpAt(level); });
    const c = { talentsV: TALENTS_V, armsTalents: Object.assign({}, B.armsIntegrated ? B.armsIntegrated.line(level) : {}), specTalents: {}, intro: { elwynn: 1 }, onboarding: false, zone: 'elwynn', at: 'goldshire', pos: spot('goldshire'),
      id: newId(), name: azTestHeroName(level), race: 'human', cls: 'warrior', look: {}, level: level, party: ['me', 'g1', 'g2', 'g3'], specs: Object.assign(cleanSpecs(null), { me: 'arms', warrior: 'arms', g1: 'holy', g2: 'fire', g3: 'affliction' }),
      q: {}, hxp: hxp, xpCurve: 2, names: cleanNames(null), dly: {}, res: 0, money: 0, tav: cleanTav({ st: 0, coll: coll }) };
    return withStarterKit(c, null);
  }
  function azTestHero(level) {
    if (S.walk || S.amb || run || playing || tavBusy || !$('battle').hidden) return 'Завершите текущее действие.';
    const name = azTestHeroName(level), old = S.chars.find(function (c) { return c.name === name; });
    if (!old && S.chars.length >= 10) return 'Достигнут лимит: 10/10 персонажей.';
    if (old && !window.confirm('Заменить героя «' + name + '» новым?')) return '';
    const c = azMakeTestHero(level);
    if (old) S.chars[S.chars.indexOf(old)] = c; else S.chars.push(c);
    S.cur = c.id; save(); showSelect(); return '';
  }
  function azMountTestHeroes() {
    const host = $('tav-give') && $('tav-give').closest('.box'); if (!host || document.getElementById('az-test-heroes')) return;
    const box = document.createElement('div'); box.id = 'az-test-heroes'; box.className = 'row';
    const status = document.createElement('p'); status.setAttribute('role', 'status');
    AZ_TEST_HEROES.forEach(function (L) { const b = document.createElement('button'); b.className = 'btn'; b.dataset.testHero = L; b.textContent = 'Воин ' + L + ' (тест)'; b.addEventListener('click', function () { status.textContent = azTestHero(L); }); box.append(b); });
    $('tav-give').closest('.row').after(box, status);
  }
  function renderMore() { azMountZoneReset(); azMountTestHeroes();
    $('lv-val').textContent = S.level;
    $('chk-allq').checked = S.allQ; $('chk-allspecs').checked = !!S.allSpecs; $('chk-amb').checked = !!S.ambTest; $('chk-comp').checked = S.compAll !== false; $('chk-test').checked = S.testClear; $('chk-test').closest('label').hidden = !S.testClear && !TEST_SPEED; /* пропуск забега — для проверок: адрес с ?testspeed или уже включён */ $('chk-snd').checked = S.sound !== false; $('chk-hardcore').checked = !!S.hardcore;
    const c = S.hero;
    renderHead();
  }
  $('bnav').addEventListener('click', function (ev) { if (S.walk || S.amb) return; const b = ev.target.closest('[data-tab]'); if (b) showWorld(b.dataset.tab); });
  $('world').addEventListener('click', function (ev) {
    if (S.amb) return;
    const mz = ev.target.closest('[data-mz]');
    if (mz) { mapZoomStep(Number(mz.dataset.mz)); return; }
    if (ev.target.closest('#jhandle')) { const open = $('journal').classList.toggle('open'); $('jhandle').setAttribute('aria-expanded', open); return; } /* шторка журнала на телефоне */
    if (S.walk) { if (ev.target.closest('[data-walkskip]')) S.walk.skip(); return; } /* касание карты в пути — не пропуск */
    const zg = ev.target.closest('[data-zgo]');
    if (zg) { travelZone(zg.dataset.zgo); return; }
    if (ev.target.closest('[data-teleport]')) { teleport(); return; }
    if (ev.target.closest('[data-wm]')) { wmOpen(); return; }
    const qb = ev.target.closest('[data-q]');
    if (qb) { S.qsel = qb.dataset.q; S.hub = null; S.qopen = true; renderMap(); return; }
    if (ev.target.closest('[data-poly]')) { polyOpen(); return; }
    if (ev.target.closest('[data-tav]')) { tavOpen(); return; }
    const pb = ev.target.closest('[data-pl]');
    if (pb) { S.hub = pb.dataset.pl; S.qopen = true; renderMap(); return; }
    if (ev.target.closest('#qclose') || ev.target.id === 'qsheet') { S.qopen = false; S.hub = null; renderMap(); return; }
    const k = S.qsel;
    if (ev.target.closest('#q-take')) { goTake(k); return; }
    if (ev.target.closest('#q-go')) { goDo(k); return; }
    if (ev.target.closest('#q-turn')) { goTurn(k); return; }
    if (ev.target.closest('#q-party')) { pickParty(); return; }
    if (ev.target.closest('#q-fight')) { questFight(); return; }
    if (ev.target.closest('#tosel')) { showSelect(); return; }
  });
  $('chk-hardcore').addEventListener('change', function () { S.hardcore = $('chk-hardcore').checked; S.hardcoreTold = true; save(); }); /* soloPack (030) */
  /* Подсказка о «Хардкоре» (владелец 2026-12-24: «после 10-го показываем игроку, что есть такая штука»): один раз на устройство, на карте, после выбора
     специализации. Поверх другого окна, пути или засады не выходит — ждёт следующего показа карты (showWorld 320). */
  function hardcoreHintReady() {
    const lv = $('lvup'), ns = $('az-newskill');
    return ARMS_HERO_MODE && !!S.hero && !S.hardcoreTold && hLevel('me') >= SPEC_LEVEL && !specPickNeeded() && !S.walk && !S.amb && S.tab === 'map' && !$('world').hidden && $('pop').hidden
      && !(lv && lv.classList.contains('on')) && !(ns && !ns.hidden);
  }
  function hardcoreHint() { if (hardcoreHintReady()) setTimeout(hardcoreHintShow, 400); }
  function hardcoreHintShow() {
    if (!hardcoreHintReady()) return;
    let el = $('az-hardcore');
    if (!el) {
      el = document.createElement('div'); el.id = 'az-hardcore'; document.body.appendChild(el);
      el.innerHTML = '<div class="az-ns-in ui-win" role="dialog" aria-modal="true" aria-labelledby="az-hardcore-t"><div class="az-ns-t" id="az-hardcore-t">Режим «Хардкор»</div><p>Сейчас в одиночных заданиях и засадах нападают 1–2 врага. Хочешь труднее — включи «Хардкор»: нападать будут 1–3.</p><p class="az-ns-note">Включить и выключить можно в любой момент: «Ещё» → «Режим игры».</p><div class="row"><button type="button" class="btn az-ns-book" data-hardcore="0">Оставить 1–2</button><button type="button" class="btn az-ns-book" data-hardcore="1">Включить</button></div></div>';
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
    if (S.party.length > encOf(S.enc).size) { $('msg').textContent = 'На это задание идёт до ' + encOf(S.enc).size + ' героев. Убери лишних.'; return; }
    S.pick = null; save(); showWorld('map');
  });
  $('pick-no').addEventListener('click', function () { if (S.pick) S.party = S.pick.prev; S.pick = null; save(); showWorld('map'); });
  document.addEventListener('click', function (ev) {
    const pg = ev.target.closest('[data-pg]');
    if (pg && !pg.disabled) {
      if (pg.dataset.pg === 'ros') { S.rosPage += Number(pg.dataset.d); renderPrep(); }
      else { S.selPage += Number(pg.dataset.d); S.selKeep = true; renderSelect(); }
      return;
    }
    const inf = ev.target.closest('[data-info]');
    if (inf) {
      const k = inf.dataset.info, ck = clsOf(k), c = B.CLASSES[ck], training=armsLoadout(k).neutralTraining===true, view=training?kStats(k):null;
      const sp=training?{name:'без специализации',role:'training',spd:view.unit.spd}:B.specOf(ck,specKey(k));
      const hs=training?view:B.heroStats(ck,specKey(k),hLevel(k)), lg=document.querySelector('#prep details.legend');
      $('pop-c').innerHTML = '<p class="sect">' + classBadge(ck,badgeSpec(k)) + ' ' + (k === 'me' ? esc(S.hero.name) + ' · ' : '') + esc(c.name) + ' <small>' + esc(sp.name) + (k === 'me' ? ', ур.\u00a0' + hLevel(k) : '') + '</small></p><p class="hint">ХП ' + hs.hp + ', ' + (sp.role === 'heal' ? 'лечение ' + hs.heal + ', мана ' + hs.mana : 'атака ' + hs.atk) + ', броня ' + Math.round((training ? B.armorShare(view.unit) : hs.armor) * 100) + '%, скорость ' + sp.spd + '</p>' + petPanel(k, false) + skillsHtml(ck, sp, c, k === 'me', hLevel(k), poisonsFor(k) || prepArg(k)).replace('<details', '<details open') + (lg ? lg.outerHTML : '');
      $('pop').hidden = false; $('pop-x').focus(); return;
    }
    if (ev.target.id === 'pop' || ev.target.closest('#pop-x')) $('pop').hidden = true;
  });
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && !$('pop').hidden) $('pop').hidden = true; if (ev.key === 'Escape' && !$('sel-delbox').hidden) closeDel(); if (ev.key === 'Escape' && !$('wmsheet').hidden) wmClose(); if (ev.key === 'Escape' && !$('tavsheet').hidden) tavClose(); });
  $('tavclose').addEventListener('click', tavClose);
  $('tavsheet').addEventListener('click', function (ev) { if (ev.target === $('tavsheet')) tavClose(); });
  $('tav-pull').addEventListener('click', tavPull);
  $('tav-result').addEventListener('click',function(event){if(event.target.closest('.tv-card'))tavPull();});
  $('tav-result').addEventListener('keydown',function(event){if((event.key==='Enter'||event.key===' ')&&!event.repeat&&event.target.closest('.tv-card')){event.preventDefault();tavPull();}});
  $('wmsheet').addEventListener('click', function (ev) {
    if (S.walk) { if (ev.target.closest('[data-walkskip]')) S.walk.skip(); return; } /* герой идёт по карте мира (walkContinent) */
    if (ev.target.closest('#wmclose') || ev.target.id === 'wmsheet') { wmClose(); return; }
    const b = ev.target.closest('[data-wmz]');
    if (!b || b.disabled) return;
    const z = b.dataset.wmz;
    wmClose();
    if (heroZone() !== z) travelZone(z);
    else { S.view = z; S.qopen = false; S.hub = null; S.qsel = null; renderMap(); }
  });

  (function () {
    const root = document.documentElement, fsb = document.getElementById('fsb'), rot = document.querySelector('.rot');
    const isFs = function () { return !!(document.fullscreenElement || document.webkitFullscreenElement); };
    const unlock = function () { if (screen.orientation && screen.orientation.unlock) try { screen.orientation.unlock(); } catch (e) {} };
    const label = function () { const on = isFs(); fsb.innerHTML = signIcon(on ? 'exit' : 'full'); fsb.setAttribute('aria-label', on ? 'Выйти из полного экрана' : 'На весь экран'); fsb.title = fsb.getAttribute('aria-label'); };
    fsb.addEventListener('click', function () {
      if (isFs()) { Promise.resolve((document.exitFullscreen || document.webkitExitFullscreen).call(document)).catch(function () {}); return; }
      const req = root.requestFullscreen || root.webkitRequestFullscreen;
      if (!req) { rot.textContent = 'На iPhone браузер не даёт полный экран: «Поделиться» → «На экран «Домой»»'; rot.style.display = 'block'; return; }
      Promise.resolve(req.call(root, { navigationUI: 'hide' })).catch(function () {});
    });
    document.addEventListener('fullscreenchange', function () { if (!isFs()) unlock(); label(); });
    document.addEventListener('webkitfullscreenchange', function () { if (!isFs()) unlock(); label(); });
    label();
  })();
