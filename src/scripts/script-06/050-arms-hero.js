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
  function feralTalents(all, alloc) { Object.keys(FERAL_FORMS).forEach(function (form) { all[form] = Object.assign({}, alloc); }); return all; }
  function specTalentsClean(hero, level) {
    const out = {}, c = hero && B.CLASSES[hero.cls];
    if (!c || !B.specTalents) return out;
    Object.keys(c.specs).forEach(function (spec) { const a = specTalentData(hero, spec, level); if (Object.keys(a).length) out[spec] = a; });
    if (hero.cls === 'druid') { const now = hero.specs && hero.specs.me, one = FERAL_FORMS[now] && out[now] || out.cat || out.bear; if (one) feralTalents(out, one); } /* у старых героев облики имели разные таланты: остаются от того, что выбран */
    return out;
  }
  function armsLoadout(k) {
    if (S.hero && k === 'me') {
      const a=S.hero.autoSpec15,level=hLevel(k);
      if (a && a.version===1 && a.chosen===null && Number.isFinite(a.roll) && a.roll>=0 && a.roll<1 && Number.isInteger(level) && level>=1 && level<SPEC_LEVEL) return {neutralTraining:true};
    }

    if (S.hero && k === 'me' && B.specTalents && B.specTalents.rules(clsOf(k), specKey(k))) return { talents: specTalentData(S.hero, specKey(k), hLevel(k)) };
    if (!S.hero || clsOf(k) !== 'warrior' || specKey(k) !== 'arms') return {};
    return k === 'me' ? { proto: 'arms', integratedArms: true, talents: armsHeroData(S.hero, hLevel(k)) } : { proto: 'arms', integratedArms: true };
  }
  function armsHeroEffect(id) {
    const C = B.armsIntegrated.CONFIG;
    const effects = {
      ihs: 'Удар героя стоит на ' + C.ihs.join('/') + ' ярости меньше.',
      impcharge: 'Рывок даёт на 3/6 ярости больше.',
      mortal: 'Урон оружием + число ранга; лечение цели −50% на 10 с.',
      deflection: 'Шанс парировать +' + [1, 2, 3, 4, 5].map(r => Math.round(C.deflectionPerRank * 100 * r)).join('/') + '%.',
      imprend: 'Урон Кровопускания +' + C.impRend.map(x => Math.round(x * 100)).join('/') + '%.',
      impthunder: 'Удар грома стоит на ' + C.impThunder.join('/') + ' ярости меньше.',
      impoverpower: 'Шанс критического удара Превосходства +25/50%.',
      deepwounds: 'Критический удар оружием вызывает кровотечение: ' + C.deepWounds.totalOfAtk.map(x => Math.round(x * 100)).join('/') + '% атаки за ' + C.deepWounds.secs + ' с.',
      twohand: 'Урон оружием +' + [1, 2, 3, 4, 5].map(r => Math.round(C.twoHandPerRank * 100 * r)).join('/') + '%.',
      impale: 'Критические удары умений наносят на ' + Math.round(C.impalePerRank * 100) + '/' + Math.round(C.impalePerRank * 200) + '% больше урона.',
      tactical: 'Бой начинается с ' + [1, 2, 3, 4, 5].map(r => C.tacticalRage * r).join('/') + ' ярости.',
      anger: C.angerRage + ' ярости каждые 6 с.',
      axe: 'С топором шанс критического удара +1/2/3/4/5%.',
      sweeping: 'Следующие ' + C.sweeping.charges + ' ударов оружием за ' + C.sweeping.secs + ' с задевают ещё одного врага. ' + C.sweeping.rage + ' ярости, перезарядка ' + C.sweeping.cd * 6 + ' с.',
      mace: 'С дробящим оружием удар с шансом 1/2/3/4/6% оглушает цель на 3 с. Не действует на боссов.',
      sword: 'С мечом удар с шансом 1/2/3/4/5% даёт лишний удар.',
      polearm: 'С древковым оружием шанс критического удара +1/2/3/4/5%.',
      imphamstring: 'Подрезание сухожилий с шансом 5/10/15% обездвиживает цель на 5 с. Не действует на боссов.'
    };
    return Object.prototype.hasOwnProperty.call(effects, id) ? effects[id] : 'Недоступно';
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
  function permanentSpecLis(cls, spec, level, poisons) {
    if (!B.permanentEffects) return '';
    return B.permanentEffects(cls, spec, false, level, poisons).map(function (e) { const on = level >= e.level;
      return '<li class="au" data-permanent-effect="' + esc(e.id) + '"' + (on ? '' : ' style="opacity:.55;filter:grayscale(1)"') + '><span class="sic" aria-hidden="true">' + permanentIcon(e) + '</span><span><b>' + esc(e.name) + '</b> <span class="scd">' + (on ? 'пассивно, весь бой' : 'с ' + e.level + ' ур.') + '</span><br>' + esc(e.desc) + '</span></li>'; }).join('');
  }
  function neutralTrainingSkillsHtml(cls,level) {
    const auto=B.autoOf(cls,null);
    const items=B.neutralTraining.slots(cls,level).slice().sort(function(a,b){return (a.unlockLevel||0)-(b.unlockLevel||0);}).map(function(slot){
      const d=B.SKILLS[slot.id],cost=d.rage!==undefined?'ярость '+B.rageCostText(slot.id):d.energy!==undefined?'энергия '+d.energy:d.mana?'мана '+d.mana:'без затрат ресурса';
      return '<li class="az-training-skill'+(slot.available?'':' az-ability-locked')+'" data-neutral-skill="'+esc(slot.id)+'" data-available="'+slot.available+'" data-own-level="'+level+'"><span class="az-training-icon" aria-hidden="true">'+wowIcon(d)+'</span><div class="az-training-copy"><b class="az-training-name">'+esc(slot.name)+'</b><strong class="az-training-state">'+esc(slot.available?'Доступно · с '+slot.unlockLevel+' уровня':'Откроется на '+slot.unlockLevel+' уровне')+'</strong><p class="az-training-description">'+esc(neutralTrainingText(slot.id,slot.description))+'</p><p class="az-training-meta">'+esc(cost)+' · перезарядка '+esc(secTxt(d.cd*B.ROUND_SEC))+'</p></div></li>';
    }).join('');
    return '<style>[data-neutral-training] ul{list-style:none;padding:0;margin:12px 0;display:grid;gap:10px}[data-neutral-training] li.az-training-skill{display:grid;grid-template-columns:44px minmax(0,1fr);gap:10px;align-items:start;padding:12px;margin:0;border:1px solid #697159;border-radius:8px;background:#1c2329;color:#fff2dc;opacity:1!important;filter:none!important}[data-neutral-training] .az-training-icon{display:block;width:44px;min-height:44px;overflow:hidden}[data-neutral-training] .az-training-icon img{max-width:100%;height:auto}[data-neutral-training] [data-available=false] .az-training-icon{filter:grayscale(1);opacity:.55}[data-neutral-training] .az-training-copy{min-width:0;overflow-wrap:anywhere}[data-neutral-training] .az-training-name{display:block;font-size:16px;line-height:1.35}[data-neutral-training] .az-training-state{display:block;width:fit-content;max-width:100%;box-sizing:border-box;margin:6px 0;padding:4px 8px;border:1px solid #74a66e;border-radius:5px;color:#c5edb3;font-size:13px;line-height:1.4}[data-neutral-training] [data-available=false] .az-training-state{border-color:#d2ad61;color:#ffe0a0;background:#30291e}[data-neutral-training] [data-available=false]{border-color:#666!important}[data-neutral-training] .az-training-description{margin:8px 0;color:#fff2dc;font-size:14px;line-height:1.5}[data-neutral-training] .az-training-meta{margin:6px 0 0;color:#c0c6cb;font-size:12px;line-height:1.4}</style><details class="sk" open data-neutral-training="'+esc(cls)+'" data-own-level="'+level+'"><summary>Умения · '+esc(B.CLASSES[cls].name)+'</summary><p>Автоатака: '+esc(auto.name)+'.'+'</p><ul>'+items+(typeof permanentTrainingLis === 'function' ? permanentTrainingLis(cls,level) : '')+'</ul></details>';
  }
  /* ARMS_HERO_END */
