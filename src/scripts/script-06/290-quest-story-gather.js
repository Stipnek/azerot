  /* QUEST-07: короткий пересказ того, что происходит в задании, для телефона — 1–2 предложения своими словами по сюжету Classic,
     не перевод и не текст Blizzard. Показывается в карточке над задачей; служебные заглушки вместо описания при этом скрываются. */
  function questStory(k) {
    const m = questStory.m || (questStory.m = Object.freeze({
      kobold_camp: "Маршал Макбрайд встречает новичков у аббатства Североземья: армия ушла на войну, долину защищать некому, а кобольды уже разбили лагерь у самых стен.",
      wolves: "Иган Меховщик живёт охотой, но волков в долине стало слишком много: они подходят к самым фермам. Ему нужно мясо, а долине — поменьше волков.",
      thieves: "Помощник шерифа Виллем узнал, что люди в красных банданах шарят по дорогам Североземья. Это Братство Справедливости, и оно наглеет с каждым днём.",
      echo_scout: "Кобольды что-то роют в пещерах Эхо-хребта. Макбрайду нужно знать, сколько их там и не готовят ли они удар по аббатству.",
      echo_raid: "Разведка подтвердила худшее: на Эхо-хребте целый лагерь кобольдов. Макбрайд просит ударить первым, пока они не вышли из шахт.",
      garrick: "Ворами в Североземье верховодит Гаррик Тихокрад. Виллем назначил награду за его голову: без главаря банда разбежится.",
      necklace: "Тётушка Бернис хватилась любимого ожерелья. Она уверена, что без Билли Маклюра тут не обошлось: спроси у него.",
      pie: "Малыш Билли Маклюр выпросил пирог, но для начинки нужно кабанье мясо. Кабанов у ферм хватает с избытком.",
      goldtooth: "Ожерелье Бернис утащил кобольд Фикс: он тащит в нору всё, что блестит. Сам он не боец, но его охраняют.",
      fargo: "Маршал Дугхан из Златоземья беспокоится: в руднике Подземных глубин хозяйничают кобольды. Спустись и посмотри, что там творится.",
      gold_dust: "Реми Повторюха из Златоземья скупает золотую пыль и не спрашивает, откуда она. Её копят кобольды в шахтах Элвинна.",
      jasper: "В Яшмовой шахте тоже завелись кобольды. Дугхан просит осмотреть её и вернуться с докладом.",
      princess: "Огромная кабаниха по кличке Принцесса разоряет ферму Стоунфилдов, а с ней ходит свита из кабанов. Ма Стоунфилд хочет, чтобы с этим покончили.",
      gnolls: "Гноллы из стаи Речной Лапы перешли реку и грабят западные фермы Элвинна. Заместитель Рейнер платит за каждую их нарукавную повязку.",
      manhunt: "По графику из сумки гнолла Дугхан узнал, где Братство забирает награбленное золото. Сборщика прикрывают пираты, так что тихо не выйдет.",
      hogger: "Объявление в Златоземье: огромный гнолл Дробитель нападает на путников. Стража не справляется, награда — тому, кто его остановит.",
      ef_candles: "Вильям Пест из Златоземья скупает большие свечи, которые кобольды носят в шахтах. Ему есть кому их продать.",
      ef_kelp: "Вильяму Песту для зелья нужны ветки хрустального фукуса: их таскают мурлоки Хрустального озера. Зелье он варит для Мэйбелл Маклюр: та хочет тайком сбежать к Томми Джо Стоунфилду.",
      ef_linen: "Сара Тимберлейн шьёт для лесорубов Восточной вырубки, но ткани нет. Красный лён носят бандиты Братства — у них и забери.",
      ef_frontier: "Страж Томас держит восточную границу Элвинна. Волки и медведи нападают на лесорубов, и он просит проредить зверьё.",
      ef_bounty: "Мурлоки с озера тащат всё, что плохо лежит. Страж Томас платит за каждый плавник.",
      ef_eagan: "Помощник шерифа Виллем говорит, что Иган Меховщик у аббатства ищет охотника: волков в долине всё больше. Иган будет рад помощи.",
      ef_bundle: "У бригадира Раелена на Лесопилке Восточной долины беда: связки древесины разбросаны вокруг лагеря, а в лесу неспокойно. Собери их, пока не растащили.",
      wf_pie: "Лук почищен, тесто готово, подлива на огне. Для знаменитого мясного пирога Сальмы Сальден не хватает только печени жутеклыков.",
      wf_heirloom: "Хмуробровы бежали с фермы так быстро, что забыли в шкафу карманные часы. Дом теперь стерегут взбесившиеся машины.",
      wf_killing: "Механические дозорные полей у Сальденов сошли с ума и вместо урожая косят всё подряд. Без урожая ферме не пережить зиму.",
      wf_militia1: "Штормград забыл о Западном крае, и Братство грабит фермы. Гриан Камнегрив собирает ополчение на Сторожевом холме — каждый боец на счету.",
      wf_patrol: "Гноллы из стаи Речной Лапы заняли поля Западного края. Капитан Данувин платит за каждую лапу.",
      wf_stew2: "Сальма Сальден кормит беженцев похлёбкой, но продуктов не хватает. Мясо стервятника и рыло жутеклыка — всё пойдёт в котёл.",
      wf_bandanas: "Разведчица Галиан ведёт счёт людям Братства. Красные банданы с убитых бандитов покажут ополчению, как их много.",
      wf_militia2: "Братство засело в Луноречье и вокруг него и чувствует себя хозяином. Гриан просит проредить его людей.",
      wf_coast1: "Призрак капитана Грейсона всё ещё стережёт маяк в Западном Крае. Мурлоки облепили береговые хижины, и капитан просит их прогнать.",
      wf_sander4: "Последняя подсказка капитана Сандерса ведёт к берегу: где-то там ждёт его сундук.",
      wf_coast2: "Старый Мрачноглаз — самый страшный мурлок побережья. Грейсон предупреждает: в одиночку туда не ходи.",
      db3: "Гриан узнал, что гонец Братства везёт приказы главарям. Гонец прячется в руинах Луноречья — перехвати его, пока он не ушёл.",
      db4: "Один из людей Братства решил предать своих и показать, где их логово. Доведи его живым — путь ведёт к Мёртвым копям.",
      wf_militia3: "Ополчение крепнет, но Братство не отступает: на юге края засели самые опытные его бойцы. Гриан просит ударить по ним.",
      wf_silk: "Разведчица Риэль следит за главарями Братства у Мёртвых копей. Их красные шёлковые банданы — доказательство, что удар достиг цели.",
      rr_gnolls: "Стражник Паркер у Трёх Углов видит, как гноллы подходят всё ближе. Заместитель судьи Фелдон в Приозерье должен об этом узнать.",
      rr_tools: "Ящик с инструментами штейгера Ослоу лежит на дне озера Безмолвия, а в воде хозяйничают мурлоки. Без инструментов мост не починить.",
      rr_assess: "Заместителю судьи Фелдону нужно понять, сколько гноллов бродит вдоль Озерного тракта. Лучше всего считать их, сокращая.",
      rr_goulash: "Шеф-повар Брианна в Приозерье славится гуляшом, но за мясом теперь опасно ходить: вокруг пауки, кондоры и жутевепри.",
      rr_poach: "Мурлоки опустошают Озеро Безмолвия, и рыбакам Приозерья нечего ловить. Портовый начальник Барен просит разогнать браконьеров.",
      rr_menace: "Орки Чёрной горы спустились в долину Ренда. Маршал Маррис хочет видеть их боевые топоры: пусть Штормград поверит в угрозу.",
      rr_whelps: "Вернеру Осгуду нужна чешуя с брюха чёрных дракончиков. Они кружат у Озерного тракта, совсем рядом с Приозерьем, — недобрый знак для всего Красногорья.",
      rr_fangore: "Лейтенант Фангор ведёт стаю гноллов в долине Галарделл. Он трус и зовёт подмогу, едва запахнет жареным.",
      rr_tharil: "Орк Тарил’зун занял старую крепость и командует налётами на Красногорье. С ним два воина Чёрной горы.",
      rr_morganth: "В башне Илгалара засел тёмный маг Моргант со слугами. Теокрит из Башни Азоры хочет, чтобы эта угроза Красногорью исчезла.",
      rr_baying: "Ночами в Красногорье слышен лай гноллов, и Вернер Осгуд уже не спит. Проредите стаи на холмах к северу от городка.",
      rr_howler: "Вожак гноллов Изувой воет в холмах и собирает стаю. Вернер просит заставить его замолчать навсегда.",
      rr_bridge: "Гноллы растащили железо для моста через Озеро Безмолвия. Штейгер Ослоу просит вернуть пики и клепки.",
      rr_fish: "Барену в порту нечем торговать: мурлоки забирают весь улов. Отбери у них рыбу — Приозерье не обидит.",
      rr_shadow: "Орки-заклинатели Чёрной горы носят полуночные сферы. Маррис хочет знать, что за тёмная сила за ними стоит.",
      rr_law: "Мировой судья Соломон объявил закон: каждый гнолл в Красногорье — вне закона. Помощник судьи Конах следит за исполнением.",
      rr_gath: "Объявление в Приозерье: орк Гат’Илзогг, хозяин Каменной Стражи, разыскивается живым или мёртвым. Один не ходи.",
      cl_watch1: "Темнолесье держится только благодаря Ночному Дозору. Командир Алтея Чернодрев просит отбросить скелетов на Безмятежном кладбище, к югу от городка.",
      cl_watch2: "Мёртвые встают снова и снова. Алтея посылает тебя дальше, на кладбище Вороньего Холма.",
      cl_watch3: "Дозор отбил кладбище, но разносчики чумы ещё бродят у деревни. Алтея просит закончить начатое.",
      cl_cakes: "Шеф-повар Груаль в Темнолесье готовит из того, что даёт лес, а лес здесь опасный. Добудь ему ингредиенты.",
      cl_spiders: "Пауков у границы леса развелось слишком много, а командир не может отпустить солдат так далеко от Темнолесья. Дозорный Додс просит истребить их.",
      cl_wolves: "Ларс добывает еду для лагеря Свена, и каждый раз за ним по пятам идут лютые волки. Избавь лагерь хотя бы от части стаи.",
      cl_totem: "Мадам Ева, гадалка Темнолесья, собирает Тотем кары. Ей нужны части нежити и пауков, которых здесь в избытке.",
      cl_kabobs: "Шеф-повар Груаль обещает Дозору пряные волчьи кебабы. Волков в Темнолесье хватит на всех, только поймай.",
      cl_emb7: "Отшельник Аберкромби в хижине у леса просит собрать цветы гнили. Он вежлив и щедр — кто станет спрашивать, зачем ему такое?",
      cl_emb9: "Аберкромби снова нужна помощь: для «чучела» ему нужны части вурдалаков. Странная просьба для одинокого старика.",
      cl_emb10: "Огры украли у Аберкромби ящик с припасами. Он очень просит вернуть его — и не заглядывать внутрь.",
      cl_emb15: "Записка выдала Аберкромби: он копил припасы для тёмного ритуала, чтобы поднять свою мёртвую невесту Элизу. Лорд Элло Чернодрев просит остановить её.",
      cl_stalvan13: "Мадам Ева распутала старую трагедию семьи Мистмантл. Все следы ведут к Сталвану Мистмантлу — и он всё ещё в Темнолесье.",
      cl_grave3: "Алтея рассказала о рыцаре Моргане Ладиморе: проклятие сделало его чудовищем Мор’Ладимом, и он бродит у кладбища. Освободи его.",
      cl_worgen1: "В лесах Темнолесья видели воргенов, и Калор уверен, что это не простые звери. Начни с тенеткачей в Гниющем саду.",
      cl_worgen2: "Гниющий сад захватили вестники Тьмы из стаи Ночной Погибели, они сильнее тенеткачей. Калор просит выбить их оттуда.",
      cl_worgen3: "Калор вышел на логово стаи у рудника на юге, в Погибели Роланда. Пора ударить по самым опасным воргенам.",
      cl_sven8: "Свен Йорген живёт в лесу один и не доверяет чужакам. Докажи, что выстоишь против нежити, — тогда он расскажет больше.",
      cl_sven15: "Свен выследил некроманта Морбента Скверна, который поднимает мёртвых на Темнолесье. Погибель Морбента ослабит его — без неё он почти неуязвим.",
      cl_stars3: "Астроном Виктор Призм’Антрас остался без зеркала: его утащил безумный вурдалак. Слепая Мэри подсказывает, где его искать.",
      cl_stars4: "Монокль Виктора достался огру Ззарку’Вулу. Без него астроному не прочесть звёзды над Темнолесьем."
    }));
    return Object.prototype.hasOwnProperty.call(m, k) ? m[k] : '';
  }
  function questStoryHtml(k, text) {
    const story = questStory(k);
    if (!story) return '<p>' + esc(text) + '</p>';
    return '<p class="az-quest-story">' + esc(story) + '</p>';
  }
  /* ELWYNN_GATHER (задача #24): сбор на карте, пилот Раелена. Classic 5545 A Bundle of Trouble: 8 связок; согласованная адаптация — 4.
     Обычный сбор идёт на экране карты (~2 с, полоса на метке). Иконка метки — значок предмета Wowhead inv_tradeskillitem_03 (src/assets/icons/), встроена в сборку; бой только при нападении через существующую засаду.
     Шанс нападения при сборе 5% (утверждено владельцем 26 ноября); настройка attackChance.
     Квестовая машина (владелец 2026-12-10, «квесты на сбор вернуть, иконки как у айтема»): тот же сбор для любого квеста. Настройки и тексты
     остальных квестов на сбор — в файле зоны (поле gather, docs/quests/MACHINE.md); регистрирует их gatherRegister из 370. Ключ сохранения
     прежний: hero.qprog['<квест>:gather'], предмет 'quest:<квест>:<предмет>'. Без ключа функции работают с ef_bundle, как раньше. */
  const GATHER = { ef_bundle: Object.freeze({ key: 'ef_bundle', classicId: 5545, originalCount: 8, count: 8,
    item: 'quest:ef_bundle:wood', name: 'Связка древесины', short: 'Древесина', icon: '', place: 'eastvale', ms: 2000, attackChance: 0.05, interruptAt: 0.6,
    nodes: Object.freeze([{ x: 87.5, y: 61 }, { x: 84.2, y: 60.5 }, { x: 80.5, y: 64 }, { x: 87, y: 64.5 }, { x: 76.5, y: 64.2 }, { x: 77.2, y: 60.5 }, { x: 83.3, y: 57 }, { x: 80, y: 60.8 }, { x: 78.5, y: 67 }, { x: 86.2, y: 57.5 }]),
    msg: Object.freeze({ stop: 'Сбор прерван', pend: 'Сначала отбейся у прерванной связки',
      saveFail: 'Не удалось сохранить игру: связка не засчитана. Сбор остановлен.', bring: 'Отнеси древесину бригадиру Раелену.', inBag: 'Связка в сумке: ',
      won: 'Нападение отбито', ambush: 'Нападение у лесопилки', lPend: 'Связка древесины: нападение не отбито, начать бой',
      lBusy: 'Связка древесины: идёт сбор, нажми, чтобы прервать', lTake: 'Собрать связку древесины', toPlace: 'К лесопилке',
      progress: 'Связки древесины в сумке: ', needA: 'Нужно ', needB: ' связок древесины в сумке: сейчас ' }) }) };
  function gatherRegister(k, g, classicId) {
    if (GATHER[k]) return;
    const nodes = g.nodes.map(function (n) { const p = PLACES[n.at]; return p ? Object.freeze({ x: Math.min(97, Math.max(3, p.x + n.dx)), y: Math.min(95, Math.max(5, p.y + n.dy)), at: n.at }) : null; });
    if (nodes.some(function (n) { return !n; })) return;
    GATHER[k] = Object.freeze({ key: k, classicId: classicId, originalCount: g.originalCount, count: g.count, item: 'quest:' + k + ':' + g.item, name: g.name, short: g.short, icon: g.icon,
      place: nodes[0].at, ms: 2000, attackChance: g.guarded ? 0 : 0.05, interruptAt: 0.6, guarded: !!g.guarded, guard: g.guard ? Object.freeze(g.guard.slice()) : null,
      nodes: Object.freeze(nodes), msg: Object.freeze(Object.assign({}, g.msg)) });
  }
  function elwynnGatherCfg(k) { return GATHER[k || 'ef_bundle']; }
  function elwynnGatherState(k) {
    const p = (S.hero && S.hero.qprog && S.hero.qprog[elwynnGatherCfg(k).key + ':gather']) || [];
    return { mask: p[0] || 0, pending: p[1] ? p[1] - 1 : -1, cleared: p[2] || 0 };
  }
  /* cleared (2026-12-10, guarded nodes): bit i = the guard at node i is beaten; kept as a third element only for guarded quests. */
  function elwynnGatherSetState(mask, pending, k, cleared) {
    S.hero.qprog = S.hero.qprog || {};
    const C = elwynnGatherCfg(k), c = cleared === undefined ? elwynnGatherState(k).cleared : cleared;
    S.hero.qprog[C.key + ':gather'] = C.guarded ? [mask, pending >= 0 ? pending + 1 : 0, c] : [mask, pending >= 0 ? pending + 1 : 0];
  }
  function elwynnGatherHave(k) { return S.hero ? inventoryCount(S.hero.items, elwynnGatherCfg(k).item) : 0; }
  function elwynnGatherFree() { return !!S.hero && !S.walk && !S.amb && !run && !playing && !tavBusy && $('battle').hidden && !S.gatherBusy; }
  function elwynnGatherNodes(k) {
    const C = elwynnGatherCfg(k);
    if (!S.hero || qState(C.key) !== 1 || heroZone() !== PLACES[C.place].z || (S.mapZ && S.mapZ !== heroZone())) return [];
    const need = C.count - elwynnGatherHave(k), st = elwynnGatherState(k), out = [];
    if (need <= 0) return [];
    let mask = st.mask;
    if (C.nodes.every(function (n, i) { return mask & (1 << i); })) mask = 0;
    C.nodes.forEach(function (n, i) { if (out.length < need && !(mask & (1 << i))) out.push(i); });
    if (st.pending >= 0 && out.indexOf(st.pending) === -1) out.unshift(st.pending);
    return out;
  }
  /* Владелец 2026-12-06: красная строка над журналом сдвигала все квесты при сборе. Сообщения сбора — плашкой поверх карты, без сдвига; красным только ошибки. */
  function elwynnGatherMsg(t, err) {
    const m = $('jmsg'); if (m && m.textContent) m.textContent = '';
    const map = $('map'); if (!map) return;
    let n = map.querySelector('.az-gather-note');
    if (!n) { n = document.createElement('p'); n.className = 'az-gather-note'; n.setAttribute('role', 'status'); map.append(n); }
    n.textContent = t; n.classList.toggle('err', !!err);
  }
  function gatherVerb(C) { return C.nodes.length === 1 ? C.msg.lTake : C.nodes.some(function (n) { return (n.at || C.place) === S.hero.at; }) ? 'Собрать' : C.msg.toPlace; }
  function elwynnGatherGo(k) {
    const C = elwynnGatherCfg(k), q = QUESTS[qIdx(k)], hero = S.hero, s = qState(k);
    if (!q || !elwynnGatherFree() || !qOpen(qIdx(k))) return;
    if (s === 0) { travel(q.t, function () { if (S.hero !== hero || qState(k) !== 0) return; setQ(k, 1); questAcceptSound(); S.qsel = k; S.qopen = false; renderMap(); }); return; }
    if (s !== 1) return;
    const left = elwynnGatherNodes(k), here = left.filter(function (n) { return C.nodes[n].at === hero.at; }), i = here.length ? here[0] : left[0], first = C.nodes[i], at = (first && first.at) || C.place, act = i !== undefined && (C.nodes.length === 1 || hero.at === at);
    /* Владелец 2026-12-28: кнопка не только закрывает окно: на месте она собирает, а единственную отметку берёт сразу по приходу. */
    travel(at, function () { if (S.hero !== hero) return; S.qopen = false; renderMap(); if (act) elwynnGatherClick(i, k); });
  }
  function elwynnGatherClick(i, k) {
    const C = elwynnGatherCfg(k), hero = S.hero, busy = S.gatherBusy, at = C.nodes[i] && C.nodes[i].at || C.place;
    if (busy) { if (busy.i === i && busy.k === C.key && busy.hero === hero) { clearTimeout(busy.timer); S.gatherBusy = null; renderMap(); elwynnGatherMsg(C.msg.stop); } return; }
    if (!elwynnGatherFree() || qState(C.key) !== 1 || elwynnGatherNodes(C.key).indexOf(i) === -1) return;
    if (hero.at !== at) { travel(at, function () { if (S.hero === hero) renderMap(); }); return; }
    const st = elwynnGatherState(C.key);
    if (st.pending === i) { elwynnGatherAttack(i, C.key); return; }
    if (st.pending >= 0) { elwynnGatherMsg(C.msg.pend, true); return; }
    if (C.guarded && !(st.cleared & (1 << i))) {
      elwynnGatherSetState(st.mask, i, C.key);
      if (save() !== true) { elwynnGatherSetState(st.mask, -1, C.key); renderMap(); elwynnGatherMsg('Не удалось сохранить игру. Сбор остановлен.', true); return; }
      elwynnGatherAttack(i, C.key); return;
    }
    const roll = typeof window.__AZ_GATHER_ROLL === 'number' ? window.__AZ_GATHER_ROLL : Math.random();
    const b = S.gatherBusy = { i: i, k: C.key, hero: hero, attack: (RANDOM_AMBUSH || typeof window.__AZ_GATHER_ROLL === 'number') && roll < C.attackChance };
    b.timer = setTimeout(function () { elwynnGatherDone(b); }, b.attack ? Math.round(C.ms * C.interruptAt) : C.ms);
    S.qopen = false; renderMap();
  }
  function elwynnGatherDone(b) {
    const C = elwynnGatherCfg(b.k), hero = b.hero, k = C.key;
    if (S.gatherBusy !== b) return;
    S.gatherBusy = null;
    if (S.hero !== hero || qState(k) !== 1) { renderMap(); return; }
    const mask0 = elwynnGatherState(k).mask;
    if (b.attack) {
      elwynnGatherSetState(mask0, b.i, k);
      if (save() !== true) { elwynnGatherSetState(mask0, -1, k); renderMap(); elwynnGatherMsg('Не удалось сохранить игру. Сбор остановлен.', true); return; }
      elwynnGatherAttack(b.i, k); return;
    }
    const before = Object.assign({}, hero.items || {});
    hero.items = Object.assign({}, hero.items || {}); hero.items[C.item] = elwynnGatherHave(k) + 1;
    elwynnGatherSetState(mask0 | (1 << b.i), -1, k);
    if (questGoalsDone(QUESTS[qIdx(k)])) hero.q[k] = 2;
    if (save() !== true) { hero.items = before; hero.q[k] = 1; elwynnGatherSetState(mask0, -1, k); renderMap(); elwynnGatherMsg(C.msg.saveFail, true); return; }
    renderMap();
    elwynnGatherMsg(elwynnGatherHave(k) >= C.count ? 'Собрано ' + C.count + ' / ' + C.count + (hero.q[k] === 2 ? '. ' + C.msg.bring : '') : C.msg.inBag + elwynnGatherHave(k) + ' / ' + C.count + '.');
  }
  function elwynnGatherAttack(i, k) {
    const hero = S.hero, C = elwynnGatherCfg(k);
    ambush(function () {
      if (S.hero !== hero) return;
      const st = elwynnGatherState(C.key);
      if (st.pending === i) { elwynnGatherSetState(st.mask, -1, C.key, C.guarded ? st.cleared | (1 << i) : undefined); save(); }
      renderMap(); elwynnGatherMsg(C.msg.won);
    }, C.guard ? { enemies: C.guard, group: encOf(k).size > 1 ? encOf(k) : null } : null);
    if (B.ENCOUNTERS.ambush) { B.ENCOUNTERS.ambush.name = C.msg.ambush; B.ENCOUNTERS.ambush.text = C.guarded ? C.msg.ambush : 'На тебя напали во время сбора'; }
    const ax = $('mapui').querySelector('.ambx'); if (ax) ax.innerHTML = gameIcon('fight') + ' Нападение!';
  }
  function elwynnGatherStyle() {
    if (document.getElementById('az-gather-style')) return;
    const st = document.createElement('style'); st.id = 'az-gather-style';
    st.textContent = '.az-gather-note{position:absolute;left:50%;bottom:10px;transform:translateX(-50%);z-index:5;width:max-content;max-width:88%;box-sizing:border-box;margin:0;padding:6px 12px;border:1px solid #b89a5a;border-radius:6px;background:rgba(20,16,10,.88);color:#f3e2bd;font-size:13px;line-height:1.3;text-align:center;pointer-events:none}.az-gather-note.err{color:#ffb4a8;border-color:#c0504a}.az-gather{position:absolute;transform:translate(-50%,-50%);width:34px;height:34px;border-radius:50%;border:2px solid #e8c873;background:#241808 url(data:image/jpeg;base64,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) center/125% no-repeat;box-shadow:0 2px 6px rgba(0,0,0,.6);color:#fff;font-size:18px;line-height:1;padding:0;z-index:6;cursor:pointer;text-shadow:0 1px 3px #000}.az-gather.pend{border-color:#e0574a;background-color:#3a0d08;background-blend-mode:multiply}.az-gather:focus-visible{outline:3px solid #fff;outline-offset:2px}.az-gather-bar{position:absolute;left:-8px;right:-8px;bottom:-10px;height:6px;background:#2b1d0c;border-radius:3px;overflow:hidden}.az-gather-bar::after{content:"";position:absolute;inset:0;background:#e8c873;transform-origin:left;animation:azGatherFill linear forwards;animation-duration:inherit}@keyframes azGatherFill{from{transform:scaleX(0)}to{transform:scaleX(1)}}@media (max-width:600px){.az-gather{width:26px;height:26px;font-size:14px;border-width:1.5px}.az-gather-bar{bottom:-8px;height:5px}}@media (prefers-reduced-motion:reduce){.az-gather-bar::after{animation:none;transform:scaleX(1);opacity:.55}}';
    document.head.append(st);
  }
  document.addEventListener('click', function (ev) {
    const b = ev.target.closest && ev.target.closest('[data-az-gather]'); if (!b) return;
    ev.preventDefault(); ev.stopPropagation(); elwynnGatherClick(+b.dataset.azGather, b.dataset.azGk);
  }, true);
  /* ESCORT (владелец 2026-12-10, «хочу чтобы нормально эти квесты делались»): Classic-сопровождение, Missing In Action (219).
     Поле escort в файле зоны: npc, waves (1..3 волны погони, враги по ключам), msg {start, wave, lost, safe}. Квест — разговорный:
     герой ведёт спутника от quest.d к quest.e; волны нападают по дороге (первая — на выходе, остальные — на равных долях пути).
     stay (владелец 2026-12-24) — волны на месте, «Смерть со дна морского» (667): спутник никуда не идёт, волны одна за другой у quest.d.
     Проигрыш — спутник потерян, квест остаётся взятым, можно начать заново. Победа во всех волнах — квест выполнен, сдача там же. */
  const ESCORT = {};
  function escortGo(k) {
    const q = QUESTS[qIdx(k)], E = ESCORT[k], hero = S.hero, waves = E.waves;
    const lost = function () { if (S.hero !== hero) return; S.escort = null; renderMap(); elwynnGatherMsg(E.msg.lost, true); };
    const wave = function (i) {
      if (S.hero !== hero || qState(k) !== 1) return;
      if (i >= waves.length && E.stay) {
        S.escort = null; setQ(k, 2); if ((q.e || q.t) === q.d) turnIn(k); else renderMap(); elwynnGatherMsg(E.msg.safe); return;
      }
      if (i >= waves.length) {
        walkTo(q.e, function () {
          if (S.hero !== hero || qState(k) !== 1) return;
          S.escort = null; setQ(k, 2); elwynnGatherMsg(E.msg.safe); turnIn(k);
        }, 0);
        return;
      }
      const go = function () { ambush(function () { wave(i + 1); }, { enemies: waves[i], name: q ? encOf(k).name : '', text: E.msg.wave, fail: lost, group: encOf(k).size > 1 ? encOf(k) : null }); };
      if (i === 0 || E.stay) { go(); return; }
      walkTo(q.e, function (stopped) { if (S.hero !== hero) return; if (stopped) go(); else wave(waves.length); }, 1 / (waves.length - i + 1));
    };
    travel(q.d, function () {
      if (S.hero !== hero || qState(k) !== 1) return;
      S.escort = { k: k, npc: E.npc }; renderMap(); elwynnGatherMsg(E.msg.start);
      setTimeout(function () { wave(0); }, 600);
    });
  }
  function goFight(k) {
    if (ESCORT[k] && qState(k) === 1) return escortGo(k);
    if (runQuestAction(k, false)) return;
    const q = QUESTS[qIdx(k)], e = encOf(k);
    if (q.dungeon) { travel(q.d, function () { S.qopen = false; renderMap(); dmOpenLobby(q.dungeon); }); return; } /* задание подземелья: дойти до входа, состав и начало — в его окне */
    travel(q.d, function () { if(e.type==='talk'){if(qState(k)===3)return;setQ(k,2);if((q.e||q.t)===q.d)turnIn(k);else renderMap();}else startBattle(); }); /* every talk quest completes on arrival */
  }
