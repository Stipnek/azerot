  /* Главная характеристика спека по Классике (только подпись; числа характеристик появятся позже). */
  function racePassText(race, cls, spec) {
    const r = B.RACES[race]; if (!r) return '';
    if (race !== 'gnome' || !cls) return r.passive.text;
    const m = mainStat(cls, spec); return '+2% к ' + ({ 'Сила': 'Силе', 'Ловкость': 'Ловкости', 'Интеллект': 'Интеллекту' }[m] || m);
  }
  function mainStat(cls, spec) { return B.PRIMARY_NAMES[B.primaryKey(cls, spec)]; }

  /* HERO_TREE_VIEW_BEGIN */
  const HERO_TREES = {
    warrior: [['arms','Оружие'],['fury','Неистовство'],['prot','Защита']],
    paladin: [['holy','Свет'],['prot','Защита'],['ret','Воздаяние']],
    druid: [['balance','Баланс'],['feral','Сила зверя'],['resto','Исцеление']],
    priest: [['disc','Послушание'],['holy','Свет'],['shadow','Тьма']],
    mage: [['arcane','Тайная магия'],['fire','Огонь'],['frost','Лёд']],
    hunter: [['bm','Повелитель зверей'],['mm','Стрельба'],['surv','Выживание']],
    rogue: [['assn','Ликвидация'],['combat','Бой'],['subt','Скрытность']],
    warlock: [['aff','Колдовство'],['demo','Демонология'],['destro','Разрушение']]
  };
  function heroTreeLeaders(totals) {
    if (!totals.length || totals.some(n => !Number.isSafeInteger(n) || n < 0)) return [];
    const max = Math.max(...totals);
    return max > 0 ? totals.flatMap((n,i) => n === max ? [i] : []) : [];
  }
  function heroTreeTotals() {
    const rows = HERO_TREES[S.main] || [], totals = rows.map(() => 0);
    if (S.main === 'warrior' && S.hero) {
      const v = B.armsIntegrated.validate(S.hero.armsTalents || {}, hLevel('me'));
      totals[0] = v.ok ? v.spent : null;
    }
    if (S.hero && B.specTalents) rows.forEach(function (row, i) { const key = row[0] === 'feral' ? feralSpec() : row[0], R = B.specTalents.rules(S.main, key); if (R) totals[i] = R.validate(specTalentData(S.hero, key, hLevel('me')), hLevel('me')).spent; });
    return totals;
  }
  function heroTreeButtons(opened) {
    const totals = heroTreeTotals(), leaders = heroTreeLeaders(totals);
    return '<div role="group" aria-label="Деревья талантов" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px">' + (HERO_TREES[S.main] || []).map((row,i) => '<button type="button" class="btn" data-tree-view="'+row[0]+'" data-primary-tree="'+leaders.includes(i)+'"'+(opened===row[0]?' aria-current="page"':'')+' style="min-height:48px;min-width:0;white-space:normal;overflow-wrap:anywhere;'+(leaders.includes(i)?'border:2px solid #e4bd52;':'')+'">'+esc(row[1])+'<br><small>Очки: '+(totals[i]===null?'?':totals[i])+(leaders.includes(i)?' · основное':'')+(opened===row[0]?' · просмотр':'')+'</small></button>').join('')+'</div>';
  }
  function openHeroTree(id, trigger) {
    const tree = (HERO_TREES[S.main] || []).find(row => row[0] === id);
    if (!tree || !S.hero) return;
    let dialog = document.querySelector('#w-hero > dialog[data-tree-screen]');
    if (!dialog) {
      dialog = document.createElement('dialog'); dialog.dataset.treeScreen = '';
      dialog.setAttribute('aria-label','Просмотр дерева талантов');
      dialog.style.cssText = 'position:fixed;inset:0;margin:0;width:100vw;max-width:100vw;height:100dvh;max-height:100dvh;box-sizing:border-box;padding:12px;overflow:auto;overscroll-behavior:contain;padding-bottom:40dvh';
      $('w-hero').append(dialog);
      dialog.addEventListener('close', () => {
        document.querySelectorAll('#w-hero [data-tree-view]').forEach(b => b.removeAttribute('aria-current'));
        if (dialog.treeReturn?.isConnected) dialog.treeReturn.focus({preventScroll:true});
      });
      dialog.addEventListener('click', ev => {
        const node = ev.target.closest('[data-tree-node]');
        if (!node) return;
        const n = B.armsIntegrated.TREE.find(x => x.id === node.dataset.treeNode);
        if (!n) return;
        const effect = armsHeroEffect(n.id);
        dialog.querySelector('[data-tree-inspector]').hidden = false;
        dialog.querySelector('[data-tree-description]').textContent = n.ru + ': ' + (effect === 'Этот талант пока недоступен для изучения.' ? 'Описание эффекта ещё не проверено.' : effect) + (B.armsIntegrated.CONFIG.unavailable.includes(n.id) ? ' Узел закрыт в текущей реализации; причина требует отдельной проверки.' : '');
      });
    }
    if (!dialog.open) dialog.treeReturn = trigger;
    dialog.innerHTML = '<header><h2>'+esc(tree[1])+'</h2><button type="button" class="btn" data-tree-close style="min-height:44px">Назад к герою</button></header>'+heroTreeButtons(id)+'<p>Просмотр не меняет боевой набор или сохранённые очки. Распределение между тремя деревьями ещё не подключено.</p>'+(S.main==='druid' && id==='feral'?'<p>Медведь и кошка относятся к этому дереву. Их боевые профили и механики сохранены раздельно.</p>':'')+'<aside data-tree-inspector hidden style="position:fixed;left:12px;right:12px;bottom:60px;max-height:30dvh;overflow:auto;background:var(--panel,#222);color:var(--ink,#fff);border:1px solid;padding:8px;z-index:2"><button type="button" class="btn" data-tree-hide>Скрыть описание</button><p data-tree-description role="status" style="overflow-wrap:anywhere"></p></aside><div data-tree-body></div><footer style="position:sticky;bottom:0;background:var(--panel,#222);padding:6px"><button type="button" class="btn" data-tree-close style="min-height:44px;width:100%">Назад к герою</button></footer>';
    dialog.querySelectorAll('[data-tree-close]').forEach(b => { b.onclick = () => dialog.close(); });
    dialog.querySelector('[data-tree-hide]').onclick = () => { dialog.querySelector('[data-tree-inspector]').hidden = true; };
    const body = dialog.querySelector('[data-tree-body]');
    if (S.main === 'warrior' && id === 'arms' && ARMS_HERO_MODE) {
      const P = B.armsIntegrated, raw = S.hero.armsTalents || {}, valid = P.validate(raw,hLevel('me')).ok;
      body.innerHTML = '<p>Текущее дерево Arms. Только просмотр: нажатие показывает описание, очки не тратятся. Баланс временный.</p>' + (valid?'':'<p role="alert">Сохранённые ранги не прошли проверку. Они не изменены.</p>') + [...new Set(P.TREE.map(n=>n.tier))].sort((a,b)=>a-b).map(tier => '<section><h3>Ряд '+tier+'</h3><div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px">'+P.TREE.filter(n=>n.tier===tier).map(n=>'<button type="button" class="btn" data-tree-node="'+esc(n.id)+'" style="min-height:48px;min-width:0;white-space:normal;overflow-wrap:anywhere">'+esc(n.ru)+'<br>'+esc(valid?(raw[n.id]||0):'?')+'/'+n.max+'</button>').join('')+'</div></section>').join('');
    } else body.textContent = 'Данные этого дерева ещё не подключены к просмотру. Здесь нельзя тратить очки или менять боевую специализацию.';
    document.querySelectorAll('#w-hero [data-tree-view]').forEach(b => {
      if (b.dataset.treeView === id) b.setAttribute('aria-current','page'); else b.removeAttribute('aria-current');
    });
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    dialog.querySelector('[data-tree-close]').focus({preventScroll:true});
  }
  /* HERO_TREE_VIEW_END */

  /* TALENT_WINDOW_BEGIN — окно талантов в виде WoW Classic (владелец, 27 ноября): одно окно для просмотра и распределения очков.
     Вид и раскладка берутся из данных (src/talents/<класс>.json → scripts/build_talent_window.py): для нового класса нужны только
     фон ветки и позиции талантов. Живые ветки меняют очки по правилам движка: Оружие — B.armsIntegrated (сохранение armsTalents),
     остальные — B.specTalents (сохранение specTalents[спек]). TALENT-01: у каждого спека своя раскладка; менять можно только ветку текущего спека. */
  const TALENT_WINDOW = __AZEROT_DATA_TALENT_WINDOW__;
  let talentDlg = null;
  /* «Сила зверя» друида — одна ветка на два спека: id дерева — спек кошки, если он выбран, иначе медведя (очки у каждого свои). */
  function feralSpec() { return S.hero && specKey('me') === 'cat' ? 'cat' : 'bear'; }
  function talentTrees() { return ((TALENT_WINDOW.classes[S.main] || {}).trees || []).map(function (t) { return t.id === 'feral' ? Object.assign({}, t, { id: feralSpec() }) : t; }); }
  function talentRules(tree) { return !tree ? null : tree.live === 'armsIntegrated' ? B.armsIntegrated : tree.live === 'specTalents' && B.specTalents ? B.specTalents.rules(S.main, tree.id) : null; }
  function talentLive(tree) { return !!talentRules(tree) && ARMS_HERO_MODE && !!S.hero && specKey('me') === tree.id; }
  function talentSaved(tree, level) { return !S.hero || !talentRules(tree) ? {} : tree.live === 'armsIntegrated' ? armsHeroData(S.hero, level) : specTalentData(S.hero, tree.id, level); }
  function talentEffect(tree, id) { const P = talentRules(tree); return tree.live === 'armsIntegrated' ? armsHeroEffect(id) : (P && P.effect(id)) || 'Этот талант пока недоступен для изучения.'; }
  function talentNodes(tree) {
    const P = talentRules(tree);
    return tree.nodes.map(function (n) {
      const e = P && P.TREE.find(function (x) { return x.id === n.id; });
      return { id: n.id, row: n.row, col: n.col, icon: n.icon, max: e ? e.max : n.max, name: e ? e.ru : n.name, req: e ? e.req : n.req, baseline: n.baseline || 0,
        unavailable: !!(e && (e.unavailable || P.CONFIG.unavailable.indexOf(n.id) !== -1)) };
    });
  }
  function talentState(tree) {
    const live = talentLive(tree), P = talentRules(tree), level = hLevel('me');
    const alloc = P ? talentSaved(tree, level) : {};
    const v = P ? P.validate(alloc, level) : null;
    return { live: live, P: P, level: level, alloc: alloc, spent: v && v.ok ? v.spent : 0, budget: P ? P.points(level) : 0, perTier: P && P.CONFIG.perTier ? P.CONFIG.perTier : 5 };
  }
  function talentStyle() {
    if (document.getElementById('az-talent-style')) return;
    const A = TALENT_WINDOW.art, s = document.createElement('style'); s.id = 'az-talent-style';
    s.textContent = '.az-talents{position:fixed;inset:0;margin:0;width:100vw;max-width:100vw;height:100dvh;max-height:100dvh;box-sizing:border-box;padding:8px;border:0;background:var(--page,#0b0906);color:#e8d9b5;overflow:hidden}'
      + '.az-talents::backdrop{background:#000c}.tw-wrap{display:flex;gap:12px;align-items:flex-start;justify-content:center;height:100%}.tw-main{display:flex;flex-direction:column;gap:8px}.tw-wrap.tw-col{flex-direction:column;align-items:center;justify-content:flex-start;gap:8px}'
      + '.tw-box{position:relative;flex:0 0 auto}.tw-frame{position:absolute;left:0;top:0;width:344px;height:442px;overflow:hidden;transform-origin:0 0}' + '.tw-frame::before,.tw-frame::after{content:"";position:absolute;top:0;height:442px;z-index:-1;background:url(' + A.frame + ') 0 0/384px 512px no-repeat}.tw-frame::before{left:0;width:300px}.tw-frame::after{left:300px;width:44px;background-position:-318px 0}'
      + '.tw-title{position:absolute;left:75px;top:13px;width:228px;margin:0;text-align:center;font:400 16px/20px var(--ui-title);color:#ffd100;text-shadow:1px 1px #000}'
      + '.tw-status{position:absolute;left:75px;top:48px;width:246px;margin:0;text-align:center;font:11px/20px var(--ui-text);color:#ffd100;text-shadow:1px 1px #000}'
      + '.tw-tree{position:absolute;left:23px;top:77px;width:296px;height:332px;background-size:296px 332px;background-repeat:no-repeat;overflow:hidden}'
      + '.tw-tree svg{position:absolute;inset:0;width:296px;height:332px;pointer-events:none}'
      + '.tw-node{position:absolute;width:36px;height:36px;padding:0;margin:0;border:0;background:#000;cursor:pointer;box-shadow:0 0 0 1px #000,0 0 0 2px #7f7f7f}'
      + '.tw-node img{display:block;width:36px;height:36px}.tw-node.tw-off img{filter:grayscale(1) brightness(.55)}'
      + '.tw-node.tw-can,.tw-node.tw-on{box-shadow:0 0 0 1px #000,0 0 0 2px #1eff00}.tw-node.tw-max{box-shadow:0 0 0 1px #000,0 0 0 2px #ffd100}'
      + '.tw-node.tw-sel{outline:2px solid #fff;outline-offset:2px}.tw-node:focus-visible{outline:2px solid #fff;outline-offset:2px}'
      + '.tw-node span{position:absolute;right:-13px;bottom:-13px;width:32px;height:32px;background:url(' + A.rank + ') 0 0/32px 32px no-repeat;font:bold 10px/32px var(--ui-text);text-align:center;color:#1eff00;text-shadow:1px 1px #000;pointer-events:none}'
      + '.tw-node.tw-max span{color:#ffd100}.tw-node.tw-off span{color:#9d9d9d}'
      + '.tw-foot{position:absolute;left:26px;top:413px;width:230px;height:14px;margin:0;overflow:hidden;white-space:nowrap;text-align:center;font:11px/14px var(--ui-text);color:#ffd100;text-shadow:1px 1px #000}' /* PLAY-08: centred in the frame's bottom bar (x 25-256, y 412-427 of frame.png) */
      + '.tw-portrait{position:absolute;left:9px;top:8px;width:56px;height:56px;border-radius:50%;overflow:hidden;display:flex;align-items:center;justify-content:center;font-size:30px;background:#000}.tw-portrait img,.tw-portrait svg{width:100%;height:100%;object-fit:cover}'
      + '.tw-portrait .az-badge{--az-size:56px!important;width:56px!important;height:56px!important;transform:none!important;margin:0!important}.tw-portrait .az-class-face{inset:0!important;border:0!important;box-shadow:none!important}.tw-portrait .az-spec-face{display:none!important}.tw-portrait .az-icon-fallback{font-size:20px}' /* PLAY-08: the class portrait fills the frame circle (centre 37,36, diameter 56 in frame.png) */
      + '.tw-x{left:290px;right:auto;top:1px;background-position:calc(50% + 9px) 50%}.tw-x::before{content:"";position:absolute;inset:min(-3px,(44px - 44px/var(--tw-s,1))/2)}'
      + '.tw-side{display:flex;flex-direction:column;gap:8px;width:min(340px,100%)}.tw-col .tw-side{width:min(384px,100%)}'
      + '.tw-tabs,.tw-bar{display:flex;gap:6px}.tw-tabs button,.tw-bar button{flex:1}'
      + ''
      + '.az-talents[open]:has(.tw-wide){display:grid;align-items:center}.tw-wide{height:auto}.tw-wide .tw-side{zoom:var(--pc,1)}'
      + '.tw-info{box-sizing:border-box;padding:10px 12px;font:13px/1.45 var(--ui-text)}'
      + '.tw-col .tw-info{position:fixed;left:8px;right:8px;bottom:8px;z-index:2;max-height:45dvh;overflow:auto}'
      + '.tw-info h3{margin:0 0 2px;font:bold 15px/1.3 var(--ui-text);color:#fff}.tw-info p{margin:4px 0}.tw-info .tw-desc{color:#ffd100}.tw-info .tw-need{color:#ff2020}.tw-info .tw-msg{color:#ff9f6b}'
      + '.tw-info .tw-acts{display:flex;gap:6px;margin-top:8px}.tw-info .tw-acts button{flex:1}';
    document.head.append(s);
  }
  function talentRender() {
    const d = talentDlg, tree = talentTrees().find(function (t) { return t.id === d.tree; }), s0 = talentState(tree), nodes = talentNodes(tree);
    const pos = function (n) { return { x: 37 + (n.col - 1) * 74, y: 32 + (n.row - 1) * 45 }; };
    const rankOf = function (n) { return n.baseline ? (s0.level >= n.baseline ? n.max : 0) : (s0.alloc[n.id] || 0); };
    const cell = function (n) {
      const r = rankOf(n), can = !n.baseline && s0.live && s0.P.change(s0.alloc, n.id, 1, s0.level).ok, p = pos(n), icon = n.icon;
      const cls = r >= n.max ? 'max' : r > 0 ? 'on' : can ? 'can' : 'off';
      return '<button type="button" class="tw-node tw-' + cls + (d.sel === n.id ? ' tw-sel' : '') + '" data-tw-node="' + esc(n.id) + '" style="left:' + (p.x - 18) + 'px;top:' + (p.y - 18) + 'px" aria-label="' + esc(n.name + ': ранг ' + r + ' из ' + n.max) + '"><img alt="" src="https://wow.zamimg.com/images/wow/icons/large/' + icon + '.jpg"><span>' + r + '/' + n.max + '</span></button>';
    };
    const arrows = nodes.filter(function (n) { return n.req; }).map(function (n) {
      const from = nodes.find(function (x) { return x.id === n.req; }); if (!from) return '';
      const a = pos(from), b = pos(n), lit = rankOf(from) >= from.max;
      const path = from.col === n.col ? 'M' + a.x + ' ' + (a.y + 20) + ' V' + (b.y - 22) : 'M' + (a.x + 20) + ' ' + a.y + ' H' + b.x + ' V' + (b.y - 22);
      return '<path d="' + path + ' m-5 -6 l5 6 5 -6" fill="none" stroke="' + (lit ? '#ffd100' : '#8a8a8a') + '" stroke-width="3" stroke-linecap="round"/>';
    }).join('');
    const sel = nodes.find(function (n) { return n.id === d.sel; });
    let info = '';
    if (sel) {
      const r = rankOf(sel), need = sel.baseline ? 0 : s0.perTier * (sel.row - 1), above = nodes.filter(function (n) { return n.row < sel.row; }).reduce(function (t, n) { return t + (s0.alloc[n.id] || 0); }, 0);
      const req = sel.req && nodes.find(function (n) { return n.id === sel.req; });
      const desc = sel.baseline ? (B.SKILLS[sel.id] ? B.SKILLS[sel.id].text + '. ' : '') + 'В игре это базовое умение ветки: изучается само с ' + sel.baseline + ' уровня, очко не нужно.' : !s0.P ? 'Ветка «' + tree.name + '» пока только для просмотра: её таланты появятся позже.' : sel.unavailable ? 'Этот талант пока недоступен: такой механики в игре нет.' : talentEffect(tree, sel.id);
      const add = !sel.baseline && s0.live && s0.P.change(s0.alloc, sel.id, 1, s0.level).ok, del = !sel.baseline && s0.live && s0.P.change(s0.alloc, sel.id, -1, s0.level).ok;
      info = '<div class="tw-info ui-panel" role="dialog" aria-label="' + esc(sel.name) + '"><h3>' + esc(sel.name) + '</h3><p>Ранг ' + r + '/' + sel.max + '</p><p class="tw-desc">' + esc(desc) + '</p>'
        + (!sel.baseline && s0.P && !s0.live ? '<p class="tw-need">Только для специализации «' + esc(tree.name) + '».</p>' : '')
        + (need && above < need && s0.P ? '<p class="tw-need">Нужно ' + need + ' очков в ветке выше (сейчас ' + above + ').</p>' : '')
        + (req && rankOf(req) < req.max ? '<p class="tw-need">Требуется: ' + esc(req.name) + ' ' + req.max + '/' + req.max + '.</p>' : '')
        + (d.msg ? '<p class="tw-msg" role="status">' + esc(d.msg) + '</p>' : '')
        + (s0.live && !sel.baseline ? '<div class="tw-acts"><button type="button" class="btn" data-tw-add aria-disabled="' + !add + '">Добавить ранг</button><button type="button" class="btn" data-tw-del aria-disabled="' + !del + '">Убрать ранг</button><button type="button" class="btn" data-tw-hide>Скрыть</button></div>' : '<div class="tw-acts"><button type="button" class="btn" data-tw-hide>Скрыть</button></div>') + '</div>';
    }
    const status = s0.live ? (s0.level < SPEC_LEVEL ? 'Таланты откроются на ' + SPEC_LEVEL + ' уровне' : 'Свободно очков: ' + Math.max(0, s0.budget - s0.spent)) : (talentRules(tree) ? '' : 'Только просмотр · скоро') /* шаг 2: без надписи «Распределение — когда…» */;
    d.innerHTML = '<div class="tw-wrap"><div class="tw-main"><div class="tw-box"><div class="tw-frame"><h2 class="tw-title">' + esc(tree.name) + '</h2><p class="tw-status">' + esc(status) + '</p>'
      + '<div class="tw-portrait" aria-hidden="true">' + classBadge(S.main, specKey('me')) + '</div>'
      + '<button type="button" class="ui-close tw-x" data-tw-close aria-label="Закрыть таланты">✕</button>'
      + '<div class="tw-tree" style="background-image:url(' + tree.bg + ')"><svg aria-hidden="true">' + arrows + '</svg>' + nodes.map(cell).join('') + '</div>'
      + '<p class="tw-foot">' + (s0.P ? 'Потрачено в ветке: ' + s0.spent + ' из ' + s0.budget : 'Уровень ' + s0.level) + '</p></div></div></div>'
      + '<div class="tw-side"><div class="tw-tabs" role="group" aria-label="Ветки талантов">' + talentTrees().map(function (t) { return '<button type="button" class="ui-tab" data-tw-tab="' + esc(t.id) + '" aria-pressed="' + (t.id === tree.id) + '">' + esc(t.name) + '</button>'; }).join('') + '</div>'
      + '<div class="tw-bar">' + (s0.live ? '<button type="button" class="btn" data-tw-reset aria-disabled="' + !s0.spent + '">Сбросить очки</button>' : talentRules(tree) && specSwitchAllowed() ? '<button type="button" class="btn" data-spec-activate="' + esc(tree.id) + '" aria-disabled="' + !!specCast + '">Активировать</button>' : '') + '</div>'
      + (sel ? '' : (d.msg ? '<p class="tw-msg" role="status">' + esc(d.msg) + '</p>' : '<p class="hint" style="color:#b6a98d;margin:0">Нажмите на талант, чтобы увидеть описание' + (s0.live ? ' и вложить очко' : '') + '.</p>')) + info + '</div></div>';
    if (specCast) specCastBar();
    talentFit();
  }
  function talentFit() {
    const d = talentDlg; if (!d) return;
    const box = d.querySelector('.tw-box'), side = d.querySelector('.tw-side'), wrap = d.querySelector('.tw-wrap'); if (!box) return;
    const W = Math.max(200, innerWidth - 16), H = Math.max(200, innerHeight - 16), col = W < 700 && W / H < 1.15, wide = !col && H >= 560;
    /* владелец 2026-12-04: на компьютере (wide) ветки и кнопки — под окном, справа — только описание таланта; телефон вертикально (col) и боком — как раньше */
    const tabs = d.querySelector('.tw-tabs'), bar = d.querySelector('.tw-bar'), main = d.querySelector('.tw-main');
    if (wide && tabs.parentNode !== main) { main.appendChild(tabs); main.appendChild(bar); }
    if (!wide && tabs.parentNode !== side) { side.insertBefore(bar, side.firstChild); side.insertBefore(tabs, side.firstChild); }
    wrap.classList.toggle('tw-col', col); wrap.classList.toggle('tw-wide', wide);
    let s;
    if (col) { const used = d.querySelector('.tw-tabs').offsetHeight + d.querySelector('.tw-bar').offsetHeight + 24; s = Math.min(W / 334, (H - used) / 442); }
    else if (wide) { const used = tabs.offsetHeight + bar.offsetHeight + 16; s = Math.min((W - Math.min(340, Math.max(220, W * 0.3)) - 12) / 334, (H - used) / 442); }
    else s = Math.min((W - Math.min(340, Math.max(220, W * 0.3)) - 12) / 334, H / 442);
    s = Math.max(0.45, Math.min(1.6, s));
    box.style.width = Math.floor(334 * s) + 'px'; box.style.height = Math.floor(442 * s) + 'px'; /* видимая часть рамки 334x442: владелец 2026-12-04 — щель под полосу прокрутки Classic (x 300–318 картинки рамки) вырезана, рамка прилегает к фону дерева; сама картинка не меняется */
    d.querySelector('.tw-frame').style.transform = 'scale(' + s + ')'; d.style.setProperty('--tw-s', s);
  }
  function talentChange(delta, reset) {
    const d = talentDlg, tree = talentTrees().find(function (t) { return t.id === d.tree; }), s0 = talentState(tree);
    if (!s0.live) return;
    if (st && !st.over) { d.msg = 'Таланты нельзя менять во время боя.'; return talentRender(); }
    const r = reset ? { ok: true, alloc: {} } : s0.P.change(s0.alloc, d.sel, delta, s0.level);
    if (!r.ok) { d.msg = delta < 0 ? 'Этот ранг нужен талантам ниже. Сначала снимите их.' : ((r.errors && r.errors[0]) || 'Сейчас это изменение недоступно.'); return talentRender(); }
    const arms = tree.live === 'armsIntegrated', field = arms ? 'armsTalents' : 'specTalents';
    const had = Object.prototype.hasOwnProperty.call(S.hero, field), old = S.hero[field];
    if (arms) S.hero.armsTalents = Object.fromEntries(Object.entries(r.alloc));
    else S.hero.specTalents = Object.assign({}, old && typeof old === 'object' && !Array.isArray(old) ? old : {}, { [tree.id]: Object.fromEntries(Object.entries(r.alloc)) });
    if (!save()) { if (had) S.hero[field] = old; else delete S.hero[field]; d.msg = 'Не удалось сохранить. Изменение отменено.'; return talentRender(); }
    d.changed = true; d.msg = reset ? 'Очки сброшены.' : ''; talentRender();
  }
  function talentClick(ev) {
    const t = ev.target.closest('button'); if (!t || !talentDlg.contains(t)) return;
    if (t.hasAttribute('data-tw-close')) { talentDlg.close(); return; }
    if (t.dataset.twTab) { talentDlg.tree = t.dataset.twTab; talentDlg.sel = null; talentDlg.msg = ''; talentRender(); return; }
    if (t.dataset.twNode) { talentDlg.sel = t.dataset.twNode; talentDlg.msg = ''; talentRender(); const b = talentDlg.querySelector('[data-tw-node="' + t.dataset.twNode + '"]'); if (b) b.focus({ preventScroll: true }); return; }
    if (t.hasAttribute('data-tw-hide')) { talentDlg.sel = null; talentDlg.msg = ''; talentRender(); return; }
    if (t.getAttribute('aria-disabled') === 'true') return;
    if (t.hasAttribute('data-tw-add')) talentChange(1);
    else if (t.hasAttribute('data-tw-del')) talentChange(-1);
    else if (t.hasAttribute('data-tw-reset')) talentChange(0, true);
  }
  function openTalentWindow(id, trigger) {
    if (!S.hero || !talentTrees().length) return; /* bug hunt 1.4: classes without talent data have no tree window yet */
    if (!talentDlg) {
      talentDlg = document.createElement('dialog'); talentDlg.className = 'az-talents'; talentDlg.setAttribute('aria-label', 'Таланты');
      document.body.append(talentDlg); talentStyle();
      talentDlg.addEventListener('click', talentClick);
      talentDlg.addEventListener('close', function () { const ret = talentDlg.ret, launch = ret && ret.closest && ret.closest('[data-tw-launch]'); if (talentDlg.changed) { talentDlg.changed = false; renderHero(); if (S.tab === 'book') renderBook(); if (S.tab === 'party') renderPrep(); } const back = ret && ret.isConnected ? ret : document.querySelector(launch ? '#w-book [data-tw-launch] [data-tree-view], #w-hero [data-tw-launch] [data-tree-view], #prep [data-tw-launch] [data-tree-view]' : '#w-hero [data-tree-view], #w-book [data-tree-view]'); if (back) setTimeout(function () { if (back.isConnected) back.focus({ preventScroll: true }); }, 0); });
      addEventListener('resize', talentFit);
    }
    const trees = talentTrees();
    talentDlg.tree = trees.some(function (t) { return t.id === id; }) ? id : trees[0].id; talentDlg.sel = null; talentDlg.msg = '';
    if (!talentDlg.open) { talentDlg.ret = trigger; talentDlg.showModal(); }
    talentRender();
  }
  function talentLauncher() {
    const tree = talentTrees().find(function (t) { return talentLive(t); }); if (!tree) return '';
    const s0 = talentState(tree);
    return '<section class="box" data-tw-launch><p class="sect">Таланты</p><p class="hint">' + (s0.level < SPEC_LEVEL ? 'Откроются на ' + SPEC_LEVEL + ' уровне.' : '') + '</p><button type="button" class="btn" data-tree-view="' + esc(tree.id) + '">Открыть таланты</button></section>';
  }
  /* TALENT_WINDOW_END */

  /* SLICE1_STATS: сектор 8 (В43–В44) — характеристики как окно персонажа Classic. База — герой один, без вещей и эффектов
     (пассивок отряда); текущее — на начало боя с отрядом и вещами. Выше базы — зелёным, ниже — красным, прибавка в скобках.
     Показываем только то, что работает в бою (В52). */
  function statBase(k) {
    try {
      const g = tavRec(k), unit = { ...armsLoadout(k), cls: clsOf(k), spec: specKey(k), level: hLevel(k), main: S.hero ? k === 'me' : k === S.main,
        race: k === 'me' ? S.hero && S.hero.race : g && g.race, statBonuses: {}, rb: tavBonus(g), pet: null };
      return B.createBattle({ party: [unit], main: S.main, encounter: 'test', level: S.level, seed: 1 }).heroes[0];
    } catch (e) { return null; }
  }
  /* Показатели героя — один список для листа «Характеристики» и окна экипировки (360): [название, сейчас, без вещей и отряда, единица, главная]. */
  function statText(v) { return String(v).replace('.', ','); }
  function heroStatRows(k, view, base) {
    const u = view.unit, bs = base || u, pct = function (v) { return Math.round((v || 0) * 1000) / 10; }, rb = 1 + tavBonus(tavRec(k)), mainKey = u.primary && u.primary.key;
    const prim = function (h, key) { const m = h.primary && key === h.primary.key ? h.primaryMultiplier || 1 : rb; return Math.round(((h.primary && h.primary.values[key]) || 0) * m); };
    return {
      main: Object.keys(B.PRIMARY_NAMES).map(function (key) { return [B.PRIMARY_NAMES[key], prim(u, key), prim(bs, key), '', key === mainKey]; }),
      attack: [u.role === 'heal' ? ['Сила лечения', Math.round(u.healPow), Math.round(bs.healPow)] : null, [u.type === 'magic' ? 'Сила заклинаний' : 'Сила атаки', Math.round(physAp(u)), Math.round(physAp(bs))],
        ['Крит', pct(u.type === 'magic' ? B.spellCritOf(u) : u.crit), pct(bs.type === 'magic' ? B.spellCritOf(bs) : bs.crit), '%'], ['Скорость', Math.round(u.spd), Math.round(bs.spd)]],
      defence: [['Здоровье', u.maxHp, bs.maxHp], ['Броня', pct(B.armorShare(u)), pct(B.armorShare(bs)), '%'], u.parryBase ? ['Парирование', pct(u.parryBase), pct(bs.parryBase), '%'] : null],
      resource: [u.maxMana ? ['Мана', u.maxMana, bs.maxMana || 0] : null, u.maxRage ? ['Ярость', u.maxRage, bs.maxRage || 0] : null, u.maxEnergy ? ['Энергия', u.maxEnergy, bs.maxEnergy || 0] : null]
    };
  }
  function statSheetHtml(k, view, base) {
    const u = view.unit, r = heroStatRows(k, view, base);
    const row = function (x) {
      const label = x[0], cur = x[1], unit = x[3], d = Math.round((cur - x[2]) * 10) / 10, cls = d > 0 ? ' up' : d < 0 ? ' down' : '';
      return '<div class="az-st-row' + (x[4] ? ' main' : '') + '"><span class="az-st-l">' + label + '</span><b class="az-st-v' + cls + '">' + statText(cur) + (unit || '') + '</b>' +
        (d ? '<small class="az-st-d' + cls + '">(' + (d > 0 ? '+' : '−') + statText(Math.abs(d)) + (unit || '') + ')</small>' : '') + '</div>';
    };
    const sect = function (title, rows) { rows = rows.filter(Boolean); return rows.length ? '<section class="az-st-sec"><h4>' + title + '</h4>' + rows.map(row).join('') + '</section>' : ''; };
    return sect('Основные', r.main) + sect('Атака', r.attack) + sect('Защита', r.defence) +
      (B.creatureSchools ? '<section class="az-st-sec az-st-res" data-res-sheet data-res-level="' + (u.level || 1) + '" data-res-race="' + esc(u.race || '') + '" data-res-items="' + esc(JSON.stringify(u.classic && u.classic.gear && u.classic.gear.resist || {})) + '"><h4>Сопротивления</h4>' + resistIconsHtml(u.resist, null, false) + '</section>' : '') +
      sect('Ресурс', r.resource);
  }
  /* Владелец 2026-12-09: «Характеристики» — все расписаны. Строки по движку (060-primary-stats, 120-battle-core): главная характеристика
     даёт силу 0,5 + 0,5 × значение / база; интеллект — +1 маны; выносливость вещей — 10 здоровья; крит ×1,5 (таланты больше); броня режет
     только физический урон; парирование — любой физический удар врага; скорость — частота ходов. Абзацы p.hint уходят в окно «Подробно» (script-16). */
  /* STAT-01 Э2а: у героя с физическим уроном — сила атаки Classic; у заклинателя — основа заклинаний (до Э2б). */
  function physAp(u) { return u.classic && u.type !== 'magic' ? (u.classic.shoots ? u.classic.rap : u.classic.ap) : u.atk; }
  function statHelpHtml(u) {
    const main = u.primary && B.PRIMARY_NAMES[u.primary.key], line = function (name, text) { return '<p class="hint az-st-help"><b>' + name + '</b> — ' + text + '</p>'; };
    return '<p class="hint az-st-help">Показатели на начало боя с текущим отрядом и пассивками. Зелёное (+N) — выше, чем у героя без вещей и отряда, красное (−N) — ниже.</p>' +
      line('Сила, Ловкость, Интеллект', 'главная характеристика' + (main ? ' (у героя — ' + esc(main) + ', выделена)' : '') + '. Как в Classic: Сила и Ловкость дают силу атаки (по классу), Ловкость — ещё крит, уклонение и броню, Интеллект — ману и крит заклинаний, Дух — ману со временем. Урон и лечение заклинаний от характеристик не растут — от уровня (ранга заклинания).') +
      (u.role === 'heal' ? line('Сила лечения', 'как в Classic: опорное исцеление класса лечит ровно на свой высший ранг этого уровня, остальные — на свой процент от него.') : '') +
      line(u.type === 'magic' ? 'Сила заклинаний' : 'Сила атаки', u.classic && u.type !== 'magic' ? 'как в Classic: удар оружием = урон оружия + сила атаки / 14 × скорость; автоатака — удар раз в скорость оружия, умение — свой процент от одного удара.' : 'как в Classic: опорное заклинание класса бьёт ровно на свой высший ранг этого уровня, остальные — на свой процент от него.') +
      line('Крит', u.type === 'magic' ? 'как в Classic: от интеллекта и талантов; заклинание или исцеление срабатывает в 1,5 раза сильнее (некоторые таланты — больше).' : 'как в Classic: от ловкости и талантов; критический удар оружием — вдвое сильнее.') +
      line('Скорость', 'как часто герой ходит: при скорости 110 — на 10% чаще, чем при 100.') +
      line('Здоровье', 'как в Classic: базовое здоровье класса на уровне и выносливость — первые 20 единиц по 1, дальше по 10 здоровья.') +
      line('Броня', 'как в Classic: броня вещей и 2 за каждую единицу ловкости; показано, на сколько процентов меньше физический урон врага своего уровня (враг выше уровнем пробивает больше); урон магией броня не уменьшает.') +
      (u.parryBase ? line('Парирование', 'шанс полностью отбить физический удар врага.') : '') +
      (B.creatureSchools ? line('Сопротивления', 'уменьшают урон магией своей школы; нажмите на значок — подробности.') : '');
  }
  function renderHero() {
    const c = S.hero; if (!c) { $('w-hero').innerHTML = ''; return; }
    const cl = B.CLASSES[S.main], sk = specKey('me'), sp = B.specOf(S.main, sk), lv = hLevel('me'), view = kStats('me'), unit = view.unit, hs = unit.neutralTraining ? {primary:view.primary} : B.heroStats(S.main, sk, lv);
    const p = B.levelProgress(c.hxp.me || 0), keys = Object.keys(cl.specs);
    const specNotice = !canSpecialize('me')
      ? (armsLoadout('me').neutralTraining === true ? '<p class="hint">Специализация — на ' + SPEC_LEVEL + ' уровне.</p>' : '<p class="hint">Выбор специализации откроется на ' + SPEC_LEVEL + ' уровне. Сохранённый выбор: ' + esc(B.specOf(S.main, selectedSpec('me')).name) + '.</p>')
      : '';
    const rk = S.hero && S.hero.race, rd = rk && B.RACES[rk];
    const raceBox = !rd ? '' : '<div class="box"><p class="sect">Раса: ' + esc(rd.name) + '</p><ul class="sklist"><li>' + wowIcon(rd.passive) + ' <b>' + esc(rd.passive.name) + '</b> <small>пассивно</small><br><span class="hint">' + esc(racePassText(rk, S.main, S.specs.me)) + '</span></li>' + (rd.active ? '<li>' + wowIcon(B.SKILLS[rd.active]) + ' <b>' + esc(B.SKILLS[rd.active].name) + '</b> <small>перезарядка ' + B.SKILLS[rd.active].cd + ' х.</small><br><span class="hint">' + esc(B.SKILLS[rd.active].text) + '</span></li>' : '') + '</ul></div>';
    $('w-hero').innerHTML =
      '<div class="box"><div class="hhead" style="--cc: var(--c-' + S.main + ')"><span class="hpor" aria-hidden="true">' + classBadge(S.main, armsLoadout('me').neutralTraining === true ? '' : specKey('me')) + '</span><div><div class="hname">' + esc(c.name) + '</div><div class="hint">' + esc(RACES[c.race].name) + ', ' + esc(cl.name) + ' · ' + lv + ' ур.' + (p.need ? ' · опыт ' + p.cur + ' / ' + p.need : '') + '</div></div></div></div>' +
      (ARMS_HERO_MODE ? '' : ('<div class="box" data-hero-spec><p class="sect">' + (ARMS_HERO_MODE && lv < SPEC_LEVEL ? 'Без специализации' : 'Спек: ' + esc(sp.name) + ' <small>' + RN[sp.role] + '</small>') + '</p>' + specNotice + (talentTrees().length ? heroTreeButtons() : '') + '</div>')) +
      '<div class="box"><p class="sect">Характеристики</p>' + buffLine() + '<div class="hstats az-stsheet ui-panel">' + statSheetHtml('me', view, statBase('me')) +
        '</div>' + statHelpHtml(unit) + '<p class="hint az-st-help"><b>Ресурс.</b> ' +
        (view.mana ? 'Как в Classic: дух восстанавливает ' + Math.round(unit.spiritMana === undefined ? B.MANA_CFG.regen : unit.spiritMana) + ' маны каждые ' + B.TURN_SEC + ' с, если пять секунд мана не тратилась; иначе — только доля от талантов.' + (unit.itemMana ? ' Вещи дают ещё ' + statText(Math.round(unit.itemMana / B.TURN_SEC * 50) / 10) + ' маны каждые 5 с, и при чтении заклинаний тоже.' : '') : (unit.maxRage ? 'Бой начинается с 0 ярости. Успешные автоатаки и прямой входящий урон дают ярость. Ярость расходуется умениями; основной удар может ждать накопления ресурса.' : 'Энергия восстанавливается на ' + B.ENERGY_CFG.regen + ' каждые ' + B.TURN_SEC + ' с и тратится на умения. При нехватке остаётся бесплатная автоатака.')) + '</p></div>' +
      '<div class="box"><p class="sect">Экипировка</p><p class="hint">Пока пусто: появится вместе со шмотом.</p></div>' +
      '';
  }
  /* Подсказка сопротивления в «Характеристиках» (владелец 2026-12-05, как подсказка WoW): значение, что делает, средний процент против врага своего уровня, источники. */
  const RES_DAT = { fire: 'огню', frost: 'льду', nature: 'природе', shadow: 'Тьме', arcane: 'тайной магии' }, RES_GEN = { fire: 'огня', frost: 'льда', nature: 'природы', shadow: 'Тьмы', arcane: 'тайной магии' },
    RES_INS = { fire: 'огнём', frost: 'льдом', nature: 'природой', shadow: 'Тьмой', arcane: 'тайной магией' };
  document.addEventListener('click', function (ev) {
    const b = ev.target.closest('[data-res-sheet] [data-res]'); if (!b || !B.creatureSchools) return;
    /* Владелец 2026-12-06: подсказка раскрывалась внутри листа и двигала его. Теперь — всплывающее окошко у иконки, лист не меняет высоту. */
    const sec = b.closest('[data-res-sheet]'), s = b.dataset.res, C = B.creatureSchools, was = b.classList.contains('on');
    let tip = document.getElementById('az-res-pop');
    if (!tip) { tip = document.createElement('div'); tip.id = 'az-res-pop'; tip.className = 'az-res-tip az-res-pop'; tip.setAttribute('role', 'tooltip'); tip.hidden = true; document.body.append(tip); }
    document.querySelectorAll('.az-res.on').forEach(function (x) { x.classList.remove('on'); });
    if (was) { tip.hidden = true; return; }
    b.classList.add('on');
    const lvl = Number(sec.dataset.resLevel) || 1, v = Number(b.querySelector('b').textContent) || 0, src = C.heroResist(sec.dataset.resRace, JSON.parse(sec.dataset.resItems || '{}'))[s].sources;
    tip.innerHTML = '<b>Сопротивление ' + RES_DAT[s] + ' ' + v + '</b><span class="g">Уменьшает урон от атак, заклинаний и способностей ' + RES_GEN[s] + '.</span>' +
      '<span>Против врага ' + lvl + ' ур.: в среднем −' + Math.round(C.resistAvg(v, lvl) * 100) + '% урона ' + RES_INS[s] + '</span>' +
      src.map(function (x) { return '<span class="s">' + esc(x.name) + ': +' + x.value + '</span>'; }).join('');
    tip.hidden = false;
    const r = b.getBoundingClientRect(), w = Math.min(320, window.innerWidth - 16);
    tip.style.width = w + 'px'; tip.style.left = Math.max(8, Math.min(r.left + r.width / 2 - w / 2, window.innerWidth - w - 8)) + 'px';
    const h = tip.offsetHeight, below = r.bottom + 8;
    tip.style.top = (below + h <= window.innerHeight - 8 ? below : Math.max(8, r.top - h - 8)) + 'px';
  });
  function resPopClose(ev) { const tip = document.getElementById('az-res-pop'); if (!tip || tip.hidden) return; if (ev && ev.type === 'click' && ev.target.closest && ev.target.closest('[data-res-sheet] [data-res], #az-res-pop')) return; if (ev && ev.type === 'keydown' && ev.key !== 'Escape') return; tip.hidden = true; document.querySelectorAll('.az-res.on').forEach(function (x) { x.classList.remove('on'); }); }
  document.addEventListener('click', resPopClose); document.addEventListener('keydown', resPopClose); window.addEventListener('scroll', resPopClose, true); window.addEventListener('resize', resPopClose);
