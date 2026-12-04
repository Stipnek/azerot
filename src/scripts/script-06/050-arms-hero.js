  /* ARMS_HERO_BEGIN */
  function armsHeroData(hero, level) {
    if (!Number.isInteger(level) || level < 1 || level > B.XPC.cap) throw new RangeError('Own hero level required');
    const raw = hero && hero.armsTalents;
    if (raw === undefined || raw === null) return {};
    if (typeof raw !== 'object' || Array.isArray(raw) || !B.armsIntegrated.validate(raw, level).ok) return {};
    return Object.fromEntries(Object.entries(raw));
  }
  /* TALENT-01 (владелец, 27 ноября): у каждого спека своя раскладка с полным запасом очков. Оружие хранится в armsTalents (как раньше),
     другие спеки — в specTalents[спек]; неверная раскладка при загрузке сбрасывается только у своего спека. */
  function specTalentData(hero, spec, level) {
    if (!Number.isInteger(level) || level < 1 || level > B.XPC.cap) throw new RangeError('Own hero level required');
    const R = hero && B.specTalents ? B.specTalents.rules(hero.cls || S.main, spec) : null, all = hero && hero.specTalents;
    const raw = R && all && typeof all === 'object' && !Array.isArray(all) && Object.prototype.hasOwnProperty.call(all, spec) ? all[spec] : null;
    if (!R || raw === null || raw === undefined || typeof raw !== 'object' || Array.isArray(raw) || !R.validate(raw, level).ok) return {};
    return Object.fromEntries(Object.entries(raw));
  }
  function specTalentsClean(hero, level) {
    const out = {}, c = hero && B.CLASSES[hero.cls];
    if (!c || !B.specTalents) return out;
    Object.keys(c.specs).forEach(function (spec) { const a = specTalentData(hero, spec, level); if (Object.keys(a).length) out[spec] = a; });
    return out;
  }
  function armsLoadout(k) {
    if (ARMS_HERO_MODE && S.hero && k === 'me') {
      const a=S.hero.autoSpec15,level=hLevel(k);
      if (a && a.version===1 && a.chosen===null && Number.isFinite(a.roll) && a.roll>=0 && a.roll<1 && Number.isInteger(level) && level>=1 && level<SPEC_LEVEL) return {neutralTraining:true};
    }

    if (ARMS_HERO_MODE && S.hero && k === 'me' && B.specTalents && B.specTalents.rules(clsOf(k), specKey(k))) return { talents: specTalentData(S.hero, specKey(k), hLevel(k)) };
    if (!ARMS_HERO_MODE || !S.hero || clsOf(k) !== 'warrior' || specKey(k) !== 'arms') return {};
    return k === 'me' ? { proto: 'arms', integratedArms: true, talents: armsHeroData(S.hero, hLevel(k)) } : { proto: 'arms', integratedArms: true };
  }
  function armsHeroEffect(id) {
    const C = B.armsIntegrated.CONFIG;
    const effects = {
      ihs: 'Удар героя требует на ' + C.ihs.join('/') + ' ярости меньше (Classic).',
      impcharge: 'Рывок даёт ещё +3/+6 ярости (Classic).',
      impoverpower: 'Шанс критического удара Превосходства +25/50% (Classic).',
      imphamstring: 'Подрезание сухожилий с шансом 5/10/15% обездвиживает врага (не босса) на ход: он не может подойти (Classic: на 5 с).',
      sword: 'С мечом: после попадания оружием шанс 1% за ранг на лишний удар автоатаки; лишний удар сам лишних не даёт (Classic). Нужен надетый меч; спутники бьют оружием стартового комплекта класса (у воина — меч).',
      axe: 'С топором: шанс критического удара +1% за ранг (Classic). Нужен надетый топор — топоров в игре пока нет.',
      mace: 'С дробящим оружием: попадание оружием с шансом 1/2/3/4/6% оглушает врага (не босса) на ход (Classic: на 3 с). Нужно надетое дробящее оружие — у воина его в игре пока нет.',
      polearm: 'С древковым оружием: шанс критического удара +1% за ранг (Classic). Нужно надетое древковое оружие — его в игре пока нет.',
      mortal: 'Открывает умение «Смертельный удар»: 180% урона цели, лечение цели −25% на 3 хода. Талант 7 ряда, как в Classic; спутники берут его сами.',
      deflection: 'Вероятность парирования увеличивается на ' + Math.round(C.deflectionPerRank * 100) + '% за ранг.',
      imprend: 'Урон Кровопускания увеличивается на ' + C.impRend.map(x => Math.round(x * 100)).join('/') + '%.',
      impthunder: 'Удар грома требует на ' + C.impThunder.join('/') + ' ярости меньше.',
      deepwounds: 'Критический удар оружием вызывает кровотечение: ' + C.deepWounds.totalOfAtk.map(x => Math.round(x * 100)).join('/') + '% атаки за 4 тика (Classic: за 12 с). Одно кровотечение на цель.',
      twohand: 'Урон оружейных автоатак и способностей увеличивается на ' + Math.round(C.twoHandPerRank * 100) + '% за ранг. Не усиливает кровотечения и Удар грома.',
      impale: 'Критическая прибавка к урону способностей увеличивается на ' + Math.round(C.impalePerRank * 100) + '/' + Math.round(C.impalePerRank * 200) + '%. Не усиливает автоатаки и периодический урон.',
      tactical: 'Бой начинается с запасом ярости: +' + C.tacticalRage + ' за ранг (до ' + C.tacticalRage * 5 + ' на 5/5). В игре нет стоек, поэтому это адаптация классического «Мастера тактики».',
      anger: 'В начале каждого своего хода герой получает ' + C.angerRage + ' ярости. Требует «Мастер тактики» 5/5.',
      sweeping: 'Открывает умение: оружейные удары дополнительно поражают вторую цель: до ' + C.sweeping.charges + ' ударов за ' + C.sweeping.turns + ' своих хода. Стоимость: ' + C.sweeping.rage + ' ярости; перезарядка: ' + C.sweeping.cd + ' ходов.'
    };
    return Object.prototype.hasOwnProperty.call(effects, id) ? effects[id] : 'Этот талант пока недоступен для изучения.';
  }
  function neutralTrainingText(id,text) {
    return id === 'heroicstrike' ? 'Отдельный удар после автоатаки: 100% атаки, повышенная угроза. Требует 15 ярости.' : text;
  }
  function permanentIcon(e) { return wowIcon({ azIconKey: 'effect:' + e.id, name: e.name, icon: e.icon }); }
  function permanentTrainingLis(cls, level) {
    if (!B.permanentEffects) return '';
    return B.permanentEffects(cls, null, true).map(function (e) { const on = level >= e.level;
      return '<li class="az-training-skill' + (on ? '' : ' az-ability-locked') + '" data-permanent-effect="' + esc(e.id) + '" data-available="' + on + '"><span class="az-training-icon" aria-hidden="true">' + permanentIcon(e) + '</span><div class="az-training-copy"><b class="az-training-name">' + esc(e.name) + '</b><strong class="az-training-state">' + esc(on ? 'Действует · с ' + e.level + ' уровня' : 'Откроется на ' + e.level + ' уровне') + '</strong><p class="az-training-description">' + esc(e.desc) + '</p><p class="az-training-meta">пассивно · само в начале каждого боя</p></div></li>'; }).join('');
  }
  function permanentSpecLis(cls, spec, level) {
    if (!B.permanentEffects) return '';
    return B.permanentEffects(cls, spec, false, level).map(function (e) { const on = level >= e.level;
      return '<li class="au" data-permanent-effect="' + esc(e.id) + '"' + (on ? '' : ' style="opacity:.55;filter:grayscale(1)"') + '><span class="sic" aria-hidden="true">' + permanentIcon(e) + '</span><span><b>' + esc(e.name) + '</b> <span class="scd">' + (on ? 'пассивно, весь бой' : 'с ' + e.level + ' ур.') + '</span><br>' + esc(e.desc) + '</span></li>'; }).join('');
  }
  function neutralTrainingSkillsHtml(cls,level) {
    const auto=B.autoOf(cls,null);
    const items=B.neutralTraining.slots(cls,level).slice().sort(function(a,b){return (a.unlockLevel||0)-(b.unlockLevel||0);}).map(function(slot){
      const d=B.SKILLS[slot.id],cost=d.rage!==undefined?'ярость '+B.rageCostText(slot.id):d.energy!==undefined?'энергия '+d.energy:d.mana?'мана '+d.mana:'без затрат ресурса';
      return '<li class="az-training-skill'+(slot.available?'':' az-ability-locked')+'" data-neutral-skill="'+esc(slot.id)+'" data-available="'+slot.available+'" data-own-level="'+level+'"><span class="az-training-icon" aria-hidden="true">'+wowIcon(d)+'</span><div class="az-training-copy"><b class="az-training-name">'+esc(slot.name)+'</b><strong class="az-training-state">'+esc(slot.available?'Доступно · с '+slot.unlockLevel+' уровня':'Откроется на '+slot.unlockLevel+' уровне')+'</strong><p class="az-training-description">'+esc(neutralTrainingText(slot.id,slot.description))+'</p><p class="az-training-meta">'+esc(cost)+' · перезарядка '+esc(d.cd)+' ход.</p></div></li>';
    }).join('');
    return '<style>[data-neutral-training] ul{list-style:none;padding:0;margin:12px 0;display:grid;gap:10px}[data-neutral-training] li.az-training-skill{display:grid;grid-template-columns:44px minmax(0,1fr);gap:10px;align-items:start;padding:12px;margin:0;border:1px solid #697159;border-radius:8px;background:#1c2329;color:#fff2dc;opacity:1!important;filter:none!important}[data-neutral-training] .az-training-icon{display:block;width:44px;min-height:44px;overflow:hidden}[data-neutral-training] .az-training-icon img{max-width:100%;height:auto}[data-neutral-training] [data-available=false] .az-training-icon{filter:grayscale(1);opacity:.55}[data-neutral-training] .az-training-copy{min-width:0;overflow-wrap:anywhere}[data-neutral-training] .az-training-name{display:block;font-size:16px;line-height:1.35}[data-neutral-training] .az-training-state{display:block;width:fit-content;max-width:100%;box-sizing:border-box;margin:6px 0;padding:4px 8px;border:1px solid #74a66e;border-radius:5px;color:#c5edb3;font-size:13px;line-height:1.4}[data-neutral-training] [data-available=false] .az-training-state{border-color:#d2ad61;color:#ffe0a0;background:#30291e}[data-neutral-training] [data-available=false]{border-color:#666!important}[data-neutral-training] .az-training-description{margin:8px 0;color:#fff2dc;font-size:14px;line-height:1.5}[data-neutral-training] .az-training-meta{margin:6px 0 0;color:#c0c6cb;font-size:12px;line-height:1.4}</style><details class="sk" open data-neutral-training="'+esc(cls)+'" data-own-level="'+level+'"><summary>Учебный набор · '+esc(B.CLASSES[cls].name)+'</summary><p>Автоатака: '+esc(auto.name)+'. До 10 уровня специализация не выбрана; её аура и пассивки не действуют. '+(B.casterStaff && B.casterStaff({cls: cls, spec: null}) ? 'Посохом бьёт вблизи, только когда не хватает маны на заклинание.' : '')+'</p><ul>'+items+(typeof permanentTrainingLis === 'function' ? permanentTrainingLis(cls,level) : '')+'</ul></details>';
  }
  function armsHeroPanel() {
    if (armsLoadout('me').neutralTraining === true) return neutralTrainingSkillsHtml(S.main,hLevel('me'));
    if (!ARMS_HERO_MODE || !S.hero || S.main !== 'warrior' || specKey('me') !== 'arms') return '';
    const P = B.armsIntegrated, level = hLevel('me'), alloc = armsHeroData(S.hero, level), v = P.validate(alloc, level);
    const icons = [[/heroic/i,1,'ability_warrior_savageblow'],[/deflection/i,2,'ability_parry'],[/rend/i,3,'ability_gouge'],[/charge/i,1,'ability_warrior_charge'],[/tactical/i,2,'spell_nature_enchantarmor'],[/thunder/i,4,'ability_thunderclap'],[/overpower/i,1,'inv_sword_05'],[/anger/i,2,'spell_holy_blessingofstamina'],[/deep/i,3,'ability_backstab'],[/two.hand/i,2,'inv_axe_09'],[/impale/i,3,'ability_searingarrow'],[/axe/i,1,'inv_axe_06'],[/sweeping/i,2,'ability_rogue_slicedice'],[/mace/i,3,'inv_mace_01'],[/sword/i,4,'inv_sword_27'],[/hamstring/i,3,'ability_shockwave'],[/polearm/i,1,'inv_weapon_halbard_01'],[/mortal/i,2,'ability_warrior_savageblow']];
    const nodes = P.TREE.map(function(n) {
      const rank = alloc[n.id] || 0, icon = icons.find(x => x[0].test(n.en));
      const plus = P.change(alloc, n.id, 1, level).ok, minus = P.change(alloc, n.id, -1, level).ok;
      const label = n.ru + ': ' + rank + '/' + n.max + (P.CONFIG.unavailable.includes(n.id) ? ' — пока недоступно' : '') + (n.req ? '; требуется ' + P.TREE.find(x => x.id === n.req).ru : '');
      return '<div style="grid-row:'+n.tier+';grid-column:'+(icon ? icon[1] : 1)+'" title="'+esc(label)+'"><button type="button" class="btn" data-arms-node="'+n.id+'" data-arms-hero="'+esc(S.hero.id)+'" aria-label="'+esc('Описание таланта: '+label)+'" style="padding:2px;border-color:'+(rank===n.max?'#e4bd52':plus?'#56ac48':'#777')+'">'+(icon?'<img width="36" height="36" alt="'+esc(n.ru)+'" src="https://wow.zamimg.com/images/wow/icons/large/'+icon[2]+'.jpg" onerror="this.hidden=true;this.parentNode.dataset.armsIcon=this.style.filter?&quot;locked&quot;:&quot;missing&quot;" style="'+(plus||rank?'':'filter:grayscale(1);opacity:.5')+'">':esc(n.ru))+'<br>'+rank+'/'+n.max+'</button><button type="button" class="btn" data-arms-node="'+n.id+'" data-arms-delta="-1" data-arms-hero="'+esc(S.hero.id)+'" aria-label="'+esc('Убрать ранг: '+n.ru)+'" aria-disabled="'+!minus+'"'+'>−</button><details data-arms-help="'+n.id+'"><summary>'+esc(n.ru)+'</summary><p hidden>'+esc(armsHeroEffect(n.id))+'</p></details></div>';
    }).join('');
    const kit = P.kit(level, alloc).map(id => '<li>'+esc(B.SKILLS[id].name)+'</li>').join('');
    return '<section class="box" data-arms-panel="'+esc(S.hero.id)+'"><style>#w-hero [data-arms-panel]{overflow-anchor:none}#w-hero [data-arms-panel] button,#w-hero [data-arms-panel] summary{box-sizing:border-box;min-width:44px;min-height:44px;touch-action:manipulation}#w-hero [data-arms-panel] [data-arms-node]{display:block;width:100%;margin:3px 0}#w-hero [data-arms-panel] details{font-size:12px;line-height:1.4;overflow-wrap:anywhere}#w-hero [data-arms-panel] summary{cursor:pointer;padding:5px 0}#w-hero [data-arms-panel] [data-arms-status]{min-height:1.4em}#w-hero [data-arms-inspector]{position:sticky;top:0;z-index:5;box-sizing:border-box;width:100%;height:32dvh;max-height:32dvh;overflow:auto;padding:8px;background:var(--panel,#222a2d);color:var(--ink,#fff2dc);border:1px solid var(--line,#827151);box-shadow:0 3px 10px #0004}#w-hero [data-arms-inspector][hidden]{display:block!important;visibility:hidden;pointer-events:none}#w-hero dialog:has([data-arms-inspector]){scroll-padding-top:calc(32dvh + 16px)}#w-hero [data-arms-inspector-close]{float:right;margin:0 0 4px 8px}#w-hero dialog:has([data-arms-panel])[open]{position:fixed;inset:0;z-index:9999;width:100vw;max-width:100vw;height:100dvh;max-height:100dvh;margin:0;padding:0 6px 6px;box-sizing:border-box;display:flex;flex-direction:column;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;scroll-padding:96px 0 64px;background:rgba(0,0,0,.92);border:0}#w-hero dialog:has([data-arms-panel])::backdrop{background:rgba(0,0,0,.75)}#w-hero dialog:has([data-arms-panel])>*{flex-shrink:0}#w-hero dialog:has([data-arms-panel])>.box:has([data-arms-panel]){order:-1}#w-hero dialog:has([data-arms-panel])>button.btn:first-child{order:-2}#w-hero dialog:has([data-arms-panel])>button.btn:first-child{position:sticky;top:0;z-index:7;display:block;width:100%;min-height:44px;margin:0 0 6px}#w-hero dialog:has([data-arms-panel]) [data-arms-inspector]+p{position:sticky;top:44px;z-index:6;margin:0;padding:6px 0;background:var(--panel,#222a2d);font-weight:700}#w-hero dialog:has([data-arms-panel]) [data-arms-panel] p:has(>[data-arms-reset]){position:sticky;bottom:0;z-index:6;margin:6px 0 0;padding:6px 0;background:var(--panel,#222a2d)}#w-hero dialog:has([data-arms-panel]) [data-arms-inspector]{position:fixed;top:auto;left:6px;right:6px;bottom:6px;width:auto;height:auto;max-height:45dvh;z-index:10001}#w-hero dialog:has([data-arms-panel]) [data-arms-inspector][hidden]{display:none!important}#w-hero dialog:has([data-arms-panel]){--arms-inspector-limit:45dvh}#w-hero dialog:has([data-arms-panel]) [data-arms-inspector]{max-height:var(--arms-inspector-limit)}#w-hero dialog:has([data-arms-panel]):has([data-arms-inspector]:not([hidden])){padding-bottom:calc(var(--arms-inspector-height, 45dvh) + 80px);scroll-padding-bottom:calc(var(--arms-inspector-height, 45dvh) + 80px)}#w-hero dialog:has([data-arms-panel]):has([data-arms-inspector]:not([hidden])) [data-arms-panel] p:has(>[data-arms-reset]){position:fixed;top:auto;left:6px;right:6px;bottom:calc(var(--arms-inspector-height, 45dvh) + 12px);z-index:10002}@media(max-height:420px){#w-hero dialog:has([data-arms-panel]){--arms-inspector-limit:30dvh}}#w-hero [data-arms-node] img{width:clamp(40px,9vw,56px);height:auto;aspect-ratio:1;object-fit:cover;background:#333}#w-hero [data-arms-node][data-arms-icon]::before{content:"⚔";display:inline-flex;align-items:center;justify-content:center;width:clamp(40px,9vw,56px);aspect-ratio:1;box-sizing:border-box;background:#3a3226;color:#f3e2b5;border:1px dashed #a08a5a;font-size:22px}#w-hero [data-arms-node][data-arms-icon=locked]::before{opacity:.45;filter:grayscale(1)}#w-hero [data-arms-heading]{font-size:15px;line-height:1.4;margin:0 0 6px}#w-hero [data-arms-effect],#w-hero [data-arms-status]{font-size:14px;line-height:1.45;white-space:normal;word-break:normal;overflow-wrap:normal;margin:4px 0}#w-hero [data-arms-panel]{min-width:0;max-width:100%;box-sizing:border-box}#w-hero [data-arms-panel]>div{min-width:0;width:100%;max-width:100%;box-sizing:border-box}#w-hero [data-arms-panel]>div>div{min-width:0;max-width:100%;box-sizing:border-box}#w-hero [data-arms-panel] details{min-width:0;width:100%;max-width:100%;box-sizing:border-box}#w-hero [data-arms-panel] summary{width:100%;max-width:100%;box-sizing:border-box;white-space:normal;word-break:normal;overflow-wrap:anywhere;hyphens:auto;overflow:visible;list-style-position:inside}#w-hero [data-arms-panel] [data-arms-node] img{display:inline-block}</style><h3>Таланты · Оружие</h3><p class="hint">Предварительная версия · баланс может измениться.</p><aside data-arms-inspector hidden aria-label="Описание таланта и результат действия"><button type="button" class="btn" data-arms-inspector-close>Скрыть описание</button><h4 data-arms-heading></h4><p data-arms-status role="status" aria-live="polite"></p><p data-arms-effect></p><div data-arms-actions></div></aside><p>Уровень '+level+'. Очки: '+v.spent+' / '+v.budget+'. '+(level<SPEC_LEVEL?'Таланты и аура Оружия откроются на '+SPEC_LEVEL+' уровне.':'')+'</p><p class="hint">Нажмите значок или название, чтобы посмотреть талант. Очки меняются только кнопками «Добавить ранг», «Убрать ранг» или «−». Правый клик снимает ранг.</p><div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px 4px;max-width:360px">'+nodes+'</div><p><button type="button" class="btn" data-arms-reset="1" data-arms-hero="'+esc(S.hero.id)+'">Сбросить очки</button></p><h4>Умения в бою</h4><ul>'+kit+'</ul></section>';
  }
  function armsHeroPresent(panel, id) {
    const box = panel.querySelector('[data-arms-inspector]');
    const detail = panel.querySelector('details[data-arms-help][open]');
    const key = id || (detail && detail.dataset.armsHelp);
    const node = B.armsIntegrated.TREE.find(n => n.id === key);
    const note = panel.querySelector('[data-arms-status]');
    box.hidden = !node && !note.textContent;
    panel.querySelector('[data-arms-heading]').textContent = node ? node.ru : 'Очки талантов';
    panel.querySelector('[data-arms-effect]').textContent = node ? armsHeroEffect(node.id) : '';
    const actions = panel.querySelector('[data-arms-actions]');
    if (actions) {
      const level = hLevel('me'), alloc = armsHeroData(S.hero, level);
      const rank = node ? (alloc[node.id] || 0) : 0;
      const control = function(delta, text) {
        const allowed = B.armsIntegrated.change(alloc, node.id, delta, level).ok;
        return '<button type="button" class="btn" data-arms-node="'+esc(node.id)+'" data-arms-delta="'+delta+'" data-arms-hero="'+esc(S.hero.id)+'" aria-disabled="'+!allowed+'">'+text+'</button>';
      };
      actions.innerHTML = node ? '<p>Ранг: '+rank+' / '+node.max+'</p>'+control(1, 'Добавить ранг')+control(-1, 'Убрать ранг') : '';
      armsHeroMeasure(panel);
    }
  }
  function armsHeroMeasure(panel) {
    const dialog = typeof panel.closest === 'function' && panel.closest('dialog');
    if (!dialog) return;
    const box = panel.querySelector('[data-arms-inspector]');
    const height = box.hidden ? 0 : Math.ceil(box.getBoundingClientRect().height);
    dialog.style.setProperty('--arms-inspector-height', height + 'px');
  }
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') window.addEventListener('resize', function () {
    document.querySelectorAll('#w-hero [data-arms-panel]').forEach(armsHeroMeasure);
  });
  function armsHeroRefusal(button, result) {
    const P = B.armsIntegrated, level = hLevel('me'), alloc = armsHeroData(S.hero, level);
    const node = P.TREE.find(n => n.id === button.dataset.armsNode);
    const removing = button.dataset.armsDelta === '-1' || result.removing;
    if (!node) return 'Сейчас это изменение недоступно.';
    const rank = alloc[node.id] || 0;
    if (P.CONFIG.unavailable.includes(node.id)) return 'Этот талант пока недоступен для изучения.';
    if (removing && !rank) return 'Нечего снимать: в этот талант ещё не вложены очки.';
    if (!removing && rank >= node.max) return 'Уже максимальный ранг.';
    if (!removing && P.validate(alloc, level).spent >= P.points(level)) return 'Все очки распределены. Снимите другой ранг, чтобы изменить выбор.';
    if (removing) return 'Этот ранг нужен талантам следующих рядов. Сначала снимите зависимые ранги.';
    const row = (result.errors || []).map(x => x.match(/Ряд (\d+) требует (\d+)/)).find(Boolean);
    if (row) return 'Ряд ' + row[1] + ': сначала вложите не менее ' + row[2] + ' очков в предыдущие ряды.';
    return 'Сначала полностью изучите требуемый талант.';
  }
  document.addEventListener('toggle', function (ev) {
    const detail = ev.target;
    if (!detail.isConnected || !detail.matches || !detail.matches('details[data-arms-help]')) return;
    const panel = detail.closest('[data-arms-panel]');
    if (detail.open) panel.querySelectorAll('details[data-arms-help][open]').forEach(x => { if (x !== detail) x.open = false; });
    armsHeroPresent(panel);
  }, true);
  document.addEventListener('click', function (ev) {
    const button = ev.target.closest('[data-arms-inspector-close]');
    if (!button) return;
    ev.preventDefault();
    const panel = button.closest('[data-arms-panel]');
    const summary = panel.querySelector('details[open] summary');
    panel.querySelectorAll('details[open]').forEach(x => { x.open = false; });
    panel.querySelector('[data-arms-status]').textContent = '';
    armsHeroPresent(panel);
    summary?.focus({preventScroll:true});
  }, true);
  function armsHeroAction(ev) {
    const button = ev.target.closest('[data-arms-node],[data-arms-reset]');
    if (!button) return;
    ev.preventDefault(); ev.stopPropagation();
    if (!ARMS_HERO_MODE || !S.hero || S.hero.id !== button.dataset.armsHero || S.main !== 'warrior' || specKey('me') !== 'arms' || (st && !st.over)) return;
    if (ev.type === 'click' && button.dataset.armsNode && !button.dataset.armsDelta) {
      const panel = button.closest('[data-arms-panel]');
      if (!panel) return;
      const detail = Array.from(panel.querySelectorAll('details[data-arms-help]')).find(x => x.dataset.armsHelp === button.dataset.armsNode);
      if (!detail) return;
      panel.querySelectorAll('details[data-arms-help][open]').forEach(x => { if (x !== detail) x.open = false; });
      panel.querySelector('[data-arms-status]').textContent = '';
      detail.open = true;
      armsHeroPresent(panel, button.dataset.armsNode);
      if (button.isConnected) requestAnimationFrame(function () {
        if (button.isConnected && detail.open && !panel.querySelector('[data-arms-inspector]').hidden) {
          const dialog = button.closest('dialog');
          const inspector = panel.querySelector('[data-arms-inspector]');
          const close = dialog.querySelector(':scope>button.btn');
          const reset = panel.querySelector('[data-arms-reset]').parentElement;
          inspector.style.removeProperty('max-height');
          armsHeroMeasure(panel);
          const bounds = function () {
            return {top:Math.max(dialog.getBoundingClientRect().top, close.getBoundingClientRect().bottom) + 8,
              bottom:Math.min(dialog.getBoundingClientRect().bottom, reset.getBoundingClientRect().top) - 8};
          };
          let safe = bounds();
          const shortage = button.getBoundingClientRect().height - (safe.bottom - safe.top);
          if (shortage > 0) {
            inspector.style.maxHeight = Math.max(44, inspector.getBoundingClientRect().height - shortage) + 'px';
            armsHeroMeasure(panel);
            safe = bounds();
          }
          for (let scroller = button.parentElement; scroller && dialog.contains(scroller); scroller = scroller.parentElement) {
            if (scroller.scrollHeight <= scroller.clientHeight || !/auto|scroll|overlay/.test(getComputedStyle(scroller).overflowY)) continue;
            const frame = scroller.getBoundingClientRect();
            const top = Math.max(safe.top, frame.top + scroller.clientTop);
            const bottom = Math.min(safe.bottom, frame.top + scroller.clientTop + scroller.clientHeight);
            const rect = button.getBoundingClientRect();
            const delta = rect.bottom > bottom ? rect.bottom - bottom : rect.top < top ? rect.top - top : 0;
            scroller.scrollTop += delta;
          }
        }
      });
      return;
    }
    const old = S.hero.armsTalents, had = Object.prototype.hasOwnProperty.call(S.hero, 'armsTalents');
    const alloc = armsHeroData(S.hero, hLevel('me'));
    const result = button.dataset.armsReset ? (ev.type === 'contextmenu' ? {ok:false} : {ok:true,alloc:{}}) : B.armsIntegrated.change(alloc, button.dataset.armsNode, ev.type === 'contextmenu' || button.dataset.armsDelta === '-1' ? -1 : 1, hLevel('me'));
    if (!result.ok) {
      const panel = typeof button.closest === 'function' && button.closest('[data-arms-panel]');
      const note = panel && panel.querySelector('[data-arms-status]');
      if (note) {
        note.textContent = armsHeroRefusal(button, Object.assign({}, result, {removing: ev.type === 'contextmenu'}));
        armsHeroPresent(panel, button.dataset.armsNode);
      }
      return;
    }
    S.hero.armsTalents = Object.fromEntries(Object.entries(result.alloc));
    if (!save()) {
      if (had) S.hero.armsTalents = old; else delete S.hero.armsTalents;
      window.alert('Не удалось сохранить таланты. Изменение отменено.');
      return;
    }
    const panel = typeof button.closest === 'function' && button.closest('[data-arms-panel]');
    const dialog = panel && panel.closest('dialog');
    if (dialog) {
      const top = dialog.scrollTop;
      const opened = Array.from(panel.querySelectorAll('details[open]')).map(x => x.dataset.armsHelp);
      const selector = button.dataset.armsReset ? '[data-arms-reset]' : '[data-arms-node="' + button.dataset.armsNode + '"]' + (button.dataset.armsDelta ? '[data-arms-delta="' + button.dataset.armsDelta + '"]' : ':not([data-arms-delta])');
      panel.outerHTML = armsHeroPanel();
      const fresh = dialog.querySelector('[data-arms-panel]');
      fresh.querySelectorAll('details').forEach(x => { x.open = opened.includes(x.dataset.armsHelp); });
      fresh.querySelector('[data-arms-status]').textContent = 'Очки сохранены.';
      armsHeroPresent(fresh);
      fresh.querySelector(selector)?.focus({preventScroll:true});
      dialog.scrollTop = top;
    } else showWorld('hero');
  }
  document.addEventListener('click', armsHeroAction, true);
  document.addEventListener('contextmenu', armsHeroAction, true);
  /* ARMS_HERO_END */
