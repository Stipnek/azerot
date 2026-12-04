  function passivesOf(sp) { return sp.passives || (sp.passive ? [sp.passive] : []); }

  const AZ_SPEC_ICONS = {"warrior": {"prot": "ability_warrior_defensivestance", "arms": "ability_warrior_savageblow", "fury": "ability_warrior_innerrage"}, "paladin": {"holy": "spell_holy_holybolt", "prot": "spell_holy_devotionaura", "ret": "spell_holy_auraoflight"}, "druid": {"bear": "ability_racial_bearform", "cat": "ability_druid_catform", "resto": "spell_nature_healingtouch", "balance": "spell_nature_starfall"}, "priest": {"holy": "spell_holy_holybolt", "disc": "spell_holy_wordfortitude", "shadow": "spell_shadow_shadowwordpain"}, "mage": {"fire": "spell_fire_firebolt02", "arcane": "spell_holy_magicalsentry", "frost": "spell_frost_frostbolt02"}, "hunter": {"mm": "ability_marksmanship", "bm": "ability_hunter_beasttaming", "surv": "ability_hunter_swiftstrike"}, "rogue": {"combat": "ability_backstab", "assn": "ability_rogue_eviscerate", "subt": "ability_stealth"}, "warlock": {"aff": "spell_shadow_deathcoil", "demo": "spell_shadow_metamorphosis", "destro": "spell_shadow_rainoffire"}};
  const AZ_ICON_ROOT = 'https://wow.zamimg.com/images/wow/icons/large/';
  function classBadge(cls, spec) {
    const c = B.CLASSES[cls]; if (!c) return '';
    const sp = spec && c.specs[spec] ? c.specs[spec] : null;
    const icon = sp && AZ_SPEC_ICONS[cls][spec];
    const label = c.name + (sp ? ' · ' + sp.name : '');
    const img = function(name,alt) { return '<img class="az-icon-img" src="' + AZ_ICON_ROOT + name + '.jpg" width="56" height="56" alt="' + esc(alt) + '" decoding="async" referrerpolicy="no-referrer" onerror="this.hidden=true;this.parentElement.classList.add(&quot;az-icon-failed&quot;)">'; };
    return '<span class="az-badge" data-class="'+cls+'" data-spec="'+(sp?spec:'')+'" role="img" aria-label="'+esc(label)+'" title="'+esc(label)+'" style="--az-class-color:var(--c-'+cls+',#b89a5a)"><span class="az-class-face"><span class="az-icon-fallback" aria-hidden="true">'+esc(c.name.slice(0,2))+'</span>'+img('classicon_'+cls,c.name)+'</span>'+(icon?'<span class="az-spec-face"><span class="az-icon-fallback" aria-hidden="true">'+esc(sp.name.slice(0,1))+'</span>'+img(icon,sp.name)+'</span>':'')+'</span>';
  }
  function unitBadge(u) { return u && u.side === 'hero' && !u.pet && B.CLASSES[u.cls] ? classBadge(u.cls,u.spec) : (u ? u.icon : ''); }


  // v42: image metadata belongs to the presentation layer, never to Battle state.
  const AZ_ASSET_REGISTRY = JSON.parse(document.getElementById('az-asset-manifest').textContent);
  /* Владелец, 27 ноября: умения из поздних дополнений заменены классическими (ключи сохранены): «Удар воина Света» → «Печать праведности», «Верный выстрел» → «Оглушающий выстрел». */
  (function () {
    const icon = function (name, file) { return { name: name, icon: file, url: 'https://wow.zamimg.com/images/wow/icons/large/' + file + '.jpg', category: 'active', verified: false }; };
    const fix = { crusader: icon('Печать праведности', 'ability_thunderbolt'), steady: icon('Оглушающий выстрел', 'spell_frost_stun') };
    Object.keys(fix).forEach(function (k) {
      if (AZ_ASSET_REGISTRY.assets && AZ_ASSET_REGISTRY.assets['skill:' + k]) AZ_ASSET_REGISTRY.assets['skill:' + k] = fix[k];
      if (AZ_ASSET_REGISTRY.skills && AZ_ASSET_REGISTRY.skills[k]) AZ_ASSET_REGISTRY.skills[k] = fix[k];
    });
  })();
  /* TALENT-03: иконки Classic для новых умений и таланта «Шквал» (Wowhead, как остальные иконки умений). */
  AZ_ASSET_REGISTRY.assets["skill:shieldblock"] = { name: "Блок щитом", icon: "ability_defend", url: 'https://wow.zamimg.com/images/wow/icons/large/ability_defend.jpg', category: "active", verified: false };
  AZ_ASSET_REGISTRY.assets["skill:concussion"] = { name: "Оглушающий удар", icon: "ability_thunderbolt", url: 'https://wow.zamimg.com/images/wow/icons/large/ability_thunderbolt.jpg', category: "active", verified: false };
  /* CLASS-01 (owner 2026-11-28): Classic icons of the warrior trainer abilities, vendored by scripts/icon_assets.py */
  AZ_ASSET_REGISTRY.assets["skill:hamstring"] = { name: "Подрезать сухожилия", icon: "ability_shockwave", url: 'https://wow.zamimg.com/images/wow/icons/large/ability_shockwave.jpg', category: "active", verified: false };
  AZ_ASSET_REGISTRY.assets["skill:bloodrage"] = { name: "Кровавая ярость", icon: "ability_racial_bloodrage", url: 'https://wow.zamimg.com/images/wow/icons/large/ability_racial_bloodrage.jpg', category: "active", verified: false };
  AZ_ASSET_REGISTRY.assets["skill:sunder"] = { name: "Раскол брони", icon: "ability_warrior_sunder", url: 'https://wow.zamimg.com/images/wow/icons/large/ability_warrior_sunder.jpg', category: "active", verified: false };
  AZ_ASSET_REGISTRY.assets["skill:overpower"] = { name: "Превосходство", icon: "ability_meleedamage", url: 'https://wow.zamimg.com/images/wow/icons/large/ability_meleedamage.jpg', category: "active", verified: false };
  AZ_ASSET_REGISTRY.assets["skill:demoshout"] = { name: "Деморализующий крик", icon: "ability_warrior_warcry", url: 'https://wow.zamimg.com/images/wow/icons/large/ability_warrior_warcry.jpg', category: "active", verified: false };
  AZ_ASSET_REGISTRY.assets["skill:mockingblow"] = { name: "Дразнящий удар", icon: "ability_warrior_punishingblow", url: 'https://wow.zamimg.com/images/wow/icons/large/ability_warrior_punishingblow.jpg', category: "active", verified: false };
  AZ_ASSET_REGISTRY.assets["skill:disarm"] = { name: "Разоружение", icon: "ability_warrior_disarm", url: 'https://wow.zamimg.com/images/wow/icons/large/ability_warrior_disarm.jpg', category: "active", verified: false };
  AZ_ASSET_REGISTRY.assets["skill:retaliation"] = { name: "Возмездие", icon: "ability_warrior_challange", url: 'https://wow.zamimg.com/images/wow/icons/large/ability_warrior_challange.jpg', category: "active", verified: false };
  AZ_ASSET_REGISTRY.assets["skill:intimshout"] = { name: "Устрашающий крик", icon: "ability_golemthunderclap", url: 'https://wow.zamimg.com/images/wow/icons/large/ability_golemthunderclap.jpg', category: "active", verified: false };
  AZ_ASSET_REGISTRY.assets["skill:challshout"] = { name: "Вызывающий крик", icon: "ability_bullrush", url: 'https://wow.zamimg.com/images/wow/icons/large/ability_bullrush.jpg', category: "active", verified: false };
  AZ_ASSET_REGISTRY.assets["skill:shieldbash"] = { name: "Удар щитом", icon: "ability_warrior_shieldbash", url: 'https://wow.zamimg.com/images/wow/icons/large/ability_warrior_shieldbash.jpg', category: "active", verified: false };
  AZ_ASSET_REGISTRY.assets["effect:battleshout"] = { name: "Боевой крик", icon: "ability_warrior_battleshout", url: 'https://wow.zamimg.com/images/wow/icons/large/ability_warrior_battleshout.jpg', category: "passive", verified: false };
  AZ_ASSET_REGISTRY.assets["effect:parry"] = { name: "Парирование", icon: "ability_parry", url: 'https://wow.zamimg.com/images/wow/icons/large/ability_parry.jpg', category: "passive", verified: false };
  AZ_ASSET_REGISTRY.assets["effect:battlestance"] = { name: "Боевая стойка", icon: "ability_warrior_offensivestance", url: 'https://wow.zamimg.com/images/wow/icons/large/ability_warrior_offensivestance.jpg', category: "passive", verified: false };
  AZ_ASSET_REGISTRY.assets["effect:defstance"] = { name: "Оборонительная стойка", icon: "ability_warrior_defensivestance", url: 'https://wow.zamimg.com/images/wow/icons/large/ability_warrior_defensivestance.jpg', category: "passive", verified: false };
  AZ_ASSET_REGISTRY.assets["effect:berserkerstance"] = { name: "Стойка берсерка", icon: "ability_racial_avatar", url: 'https://wow.zamimg.com/images/wow/icons/large/ability_racial_avatar.jpg', category: "passive", verified: false };
  AZ_ASSET_REGISTRY.assets["skill:laststand"] = { name: "Ни шагу назад", icon: "spell_holy_ashestoashes", url: 'https://wow.zamimg.com/images/wow/icons/large/spell_holy_ashestoashes.jpg', category: "active", verified: false };
  AZ_ASSET_REGISTRY.assets["skill:piercinghowl"] = { name: "Пронзительный вой", icon: "spell_shadow_deathscream", url: 'https://wow.zamimg.com/images/wow/icons/large/spell_shadow_deathscream.jpg', category: "active", verified: false };
  AZ_ASSET_REGISTRY.assets["talent:flurry"] = { name: "Шквал", icon: "ability_ghoulfrenzy", url: 'https://wow.zamimg.com/images/wow/icons/large/ability_ghoulfrenzy.jpg', category: "passive", verified: false };
  AZ_ASSET_REGISTRY.assets["skill:sweeping"] = { name: "Размашистые удары", icon: "ability_rogue_slicedice", url: 'https://wow.zamimg.com/images/wow/icons/large/ability_rogue_slicedice.jpg', category: "active", verified: false };
  AZ_ASSET_REGISTRY.assets["auto:druid:bear"] = { name: "Удар лапой", icon: "ability_racial_bearform", url: 'https://wow.zamimg.com/images/wow/icons/large/ability_racial_bearform.jpg', category: "auto", verified: false };
  /* Owner 2026-12-02: leader auras have Classic icons (vendored by scripts/icon_assets.py as the class badges). */
  const AURA_ICONS = {"Боевой клич": "ability_warrior_battleshout", "Зов полководца": "ability_warrior_rallyingcry", "Ярость берсерка": "spell_nature_ancestralguardian", "Аура благочестия": "spell_holy_devotionaura", "Аура сопротивления": "spell_frost_wizardmark", "Аура воздаяния": "spell_holy_auraoflight", "Знак дикой природы": "spell_nature_regeneration", "Аура жизни": "spell_nature_healingtouch", "Вожак стаи": "spell_nature_unyeildingstamina", "Аура лунного совуха": "spell_nature_moonglow", "Слово силы: Стойкость": "spell_holy_wordfortitude", "Внутренний огонь": "spell_holy_innerfire", "Аура тьмы": "spell_shadow_shadowwordpain", "Искра": "spell_nature_wispsplode", "Чародейский интеллект": "spell_holy_magicalsentry", "Ледяная аура": "spell_frost_frostarmor02", "Аура меткого выстрела": "ability_trueshot", "Дух зверя": "ability_hunter_beastwithin", "Шипы": "spell_nature_thorns", "Аура мастера клинка": "ability_dualwield", "Аура отравы": "ability_poisons", "Аура тени": "ability_stealth", "Кровавый союз": "spell_shadow_lifedrain02", "Демонический пакт": "spell_shadow_summonimp", "Пламя Скверны": "spell_fire_felfire"};
  function auraIcon(name, size) { const f = AURA_ICONS[name]; if (!f) return ''; const s = size || 20; return '<img class="az-aura-ic" src="' + AZ_ICON_ROOT + f + '.jpg' + '" width="' + s + '" height="' + s + '" alt="" aria-hidden="true" decoding="async">'; }
  const AZ_REFS = new WeakMap();
  function registerAz(obj,key) { if(obj && AZ_ASSET_REGISTRY.assets[key]) AZ_REFS.set(obj,key); }
  Object.keys(B.SKILLS).forEach(function(id) { registerAz(B.SKILLS[id],'skill:'+id); });
  Object.keys(B.AUTO).forEach(function(cls) { registerAz(B.AUTO[cls],'auto:'+cls); });
  registerAz(B.AUTO_DEFAULT,'auto:default');
  /* Bug hunt 2026-11-28: the training mage, priest and warlock staff swing uses the Classic staff icon (the druid staff), not an emoji. */
  AZ_ASSET_REGISTRY.assets['auto:training-staff'] = { name: 'Удар посохом', icon: 'inv_staff_08', url: 'https://wow.zamimg.com/images/wow/icons/large/inv_staff_08.jpg', category: 'auto', verified: false };
  registerAz(B.autoOf('mage', null), 'auto:training-staff');
  /* Bug hunt 2026-11-28, finding 1.2: Classic icons for whole-fight effects shown in the hero tab. */
  AZ_ASSET_REGISTRY.assets['effect:frostarmor'] = { name: 'Ледяной доспех', icon: 'spell_frost_frostarmor02', url: 'https://wow.zamimg.com/images/wow/icons/large/spell_frost_frostarmor02.jpg', category: 'passive', verified: false };
  AZ_ASSET_REGISTRY.assets['effect:demonskin'] = { name: 'Демоническая кожа', icon: 'spell_shadow_ragingscream', url: 'https://wow.zamimg.com/images/wow/icons/large/spell_shadow_ragingscream.jpg', category: 'passive', verified: false };
  AZ_ASSET_REGISTRY.assets['effect:motw'] = { name: 'Знак дикой природы', icon: 'spell_nature_regeneration', url: 'https://wow.zamimg.com/images/wow/icons/large/spell_nature_regeneration.jpg', category: 'passive', verified: false };
  AZ_ASSET_REGISTRY.assets['effect:pwsward'] = { name: 'Слово силы: Щит', icon: 'spell_holy_powerwordshield', url: 'https://wow.zamimg.com/images/wow/icons/large/spell_holy_powerwordshield.jpg', category: 'passive', verified: false };
  AZ_ASSET_REGISTRY.assets['effect:rf'] = { name: 'Праведное неистовство', icon: 'spell_holy_sealoffury', url: 'https://wow.zamimg.com/images/wow/icons/large/spell_holy_sealoffury.jpg', category: 'passive', verified: false };
  AZ_ASSET_REGISTRY.assets['effect:retaura'] = { name: 'Аура воздаяния', icon: 'spell_holy_auraoflight', url: 'https://wow.zamimg.com/images/wow/icons/large/spell_holy_auraoflight.jpg', category: 'passive', verified: false };
  AZ_ASSET_REGISTRY.assets['effect:sealright'] = { name: 'Печать праведности', icon: 'ability_thunderbolt', url: 'https://wow.zamimg.com/images/wow/icons/large/ability_thunderbolt.jpg', category: 'passive', verified: false };
  AZ_ASSET_REGISTRY.assets['effect:manashield'] = { name: 'Мана-щит', icon: 'spell_shadow_detectlesserinvisibility', url: 'https://wow.zamimg.com/images/wow/icons/large/spell_shadow_detectlesserinvisibility.jpg', category: 'passive', verified: false };
  /* Шаг 4: эффекты жреца (Внутренний огонь на весь бой, таланты) — иконки Classic. */
  AZ_ASSET_REGISTRY.assets['effect:innerfire'] = { name: 'Внутренний огонь', icon: 'spell_holy_innerfire', url: 'https://wow.zamimg.com/images/wow/icons/large/spell_holy_innerfire.jpg', category: 'passive', verified: false };
  AZ_ASSET_REGISTRY.assets['effect:blackout'] = { name: 'Затмение', icon: 'spell_shadow_gathershadows', url: 'https://wow.zamimg.com/images/wow/icons/large/spell_shadow_gathershadows.jpg', category: 'passive', verified: false };
  AZ_ASSET_REGISTRY.assets['effect:shweave'] = { name: 'Плетение теней', icon: 'spell_shadow_blackplague', url: 'https://wow.zamimg.com/images/wow/icons/large/spell_shadow_blackplague.jpg', category: 'passive', verified: false };
  AZ_ASSET_REGISTRY.assets['effect:spirittap'] = { name: 'Захват духа', icon: 'spell_shadow_requiem', url: 'https://wow.zamimg.com/images/wow/icons/large/spell_shadow_requiem.jpg', category: 'passive', verified: false };
  AZ_ASSET_REGISTRY.assets['effect:focused'] = { name: 'Сосредоточенное заклинание', icon: 'spell_nature_tranquility', url: 'https://wow.zamimg.com/images/wow/icons/large/spell_nature_tranquility.jpg', category: 'passive', verified: false };
  AZ_ASSET_REGISTRY.assets['effect:blessedrec'] = { name: 'Благословенное восстановление', icon: 'spell_holy_blessedrecovery', url: 'https://wow.zamimg.com/images/wow/icons/large/spell_holy_blessedrecovery.jpg', category: 'passive', verified: false };
  AZ_ASSET_REGISTRY.assets['effect:inspiration'] = { name: 'Вдохновение', icon: 'spell_holy_layonhands', url: 'https://wow.zamimg.com/images/wow/icons/large/spell_holy_layonhands.jpg', category: 'passive', verified: false };
  AZ_ASSET_REGISTRY.assets['effect:shadowform'] = { name: 'Облик Тьмы', icon: 'spell_shadow_shadowform', url: 'https://wow.zamimg.com/images/wow/icons/large/spell_shadow_shadowform.jpg', category: 'passive', verified: false };
  Object.keys(B.CLASSES).forEach(function(cls) {
    Object.keys(B.CLASSES[cls].specs).forEach(function(spec) {
      const sp = B.CLASSES[cls].specs[spec];
      registerAz(sp.auto,'auto:'+cls+':'+spec);
      passivesOf(sp).forEach(function(p,i) { registerAz(p,'passive:'+cls+':'+spec+':'+i); });
    });
  });
  Object.keys(B.RACES).forEach(function(race) { registerAz(B.RACES[race].passive,'racepassive:'+race); });
  Object.keys(B.PETS).forEach(function(pet) { registerAz(B.PETS[pet].auto,'auto:pet:'+pet); });
  function azKey(d) { return d && (d.azIconKey || AZ_REFS.get(d)); }
  function wowIcon(d) {
    if(!d) return '';
    const key=azKey(d), a=key && AZ_ASSET_REGISTRY.assets[key];
    if(!a) return d.icon || '';
    return '<span class="az-skill-icon" data-az-icon="'+key+'" title="'+esc(d.name || a.name)+'"><span class="az-skill-fallback" aria-hidden="true">'+esc(d.icon || '·')+'</span><img src="'+a.url+'" alt="'+esc(d.name || a.name)+'" width="36" height="36" decoding="async" referrerpolicy="no-referrer" onload="this.parentElement.classList.add(&quot;az-skill-loaded&quot;);this.parentElement.classList.remove(&quot;az-skill-unavailable&quot;)" onerror="this.hidden=true;this.parentElement.classList.remove(&quot;az-skill-loaded&quot;);this.parentElement.classList.add(&quot;az-skill-unavailable&quot;)"></span>';
  }
  function presentationAuto(u) {
    return u && u.pet && B.PETS[u.spec] ? B.PETS[u.spec].auto : B.autoOf(u.cls,u.spec);
  }
  function autoEventIcon(e,state) {
    if(!e) return '';
    const u = state && B.byId(state,e.src);
    if(u && !u.pet && u.role === 'heal' && (e.name === 'Вспышка Света' || e.name === 'Малое исцеление')) {
      const id=e.name === 'Вспышка Света' ? 'flash' : 'lesserheal';
      return wowIcon({azIconKey:'skill:'+id,name:e.name,icon:e.icon});
    }
    if(u && u.side === 'hero') {
      const a=presentationAuto(u);
      return wowIcon({azIconKey:azKey(a),name:e.name || a.name,icon:e.icon || a.icon});
    }
    return e.icon || '';
  }

  function integratedSkillsHtml(level, isMain) {
    const P = B.armsIntegrated, alloc = isMain && S.hero ? armsHeroData(S.hero, level) : P.line(level);
    const auto = B.autoOf('warrior','arms');
    const items = P.slots(level,alloc,isMain).map(function (slot) {
      const label = slot.source === 'talent' ? (slot.available ? 'талант' : 'талант, ряд с '+slot.unlockLevel+' ур.') : (slot.available ? 'с '+slot.unlockLevel+' ур.' : 'Откроется на '+slot.unlockLevel+' уровне');
      const cost = slot.id === 'execute' ? B.rageCostText(slot.id) : slot.rage;
      return '<li data-integrated-skill="'+slot.id+'" data-available="'+slot.available+'" data-own-level="'+level+'"'+(slot.available?'':' style="opacity:.55"')+'>'+wowIcon(B.SKILLS[slot.id])+' <b>'+esc(slot.name)+'</b> · '+esc(label)+' · ярость '+esc(cost)+' · перезарядка '+slot.cd+'<br>'+esc(slot.description)+'</li>';
    }).join('');
    const passives = P.passives(level,alloc).map(p=>'<li data-integrated-passive="'+p.id+'">'+wowIcon(p)+' <b>'+esc(p.name)+'</b><br>'+esc(p.text)+'</li>').join('') + (B.permanentEffects ? B.permanentEffects('warrior', level < SPEC_LEVEL ? null : 'arms', level < SPEC_LEVEL, level).map(function (e) { const on = level >= e.level; return '<li data-permanent-effect="' + esc(e.id) + '"' + (on ? '' : ' style="opacity:.55"') + '>' + (typeof permanentIcon === 'function' ? permanentIcon(e) : '') + ' <b>' + esc(e.name) + '</b> · ' + (on ? 'весь бой' : 'с ' + e.level + ' ур.') + '<br>' + esc(e.desc) + '</li>'; }).join('') : '');
    const aura = isMain && level >= SPEC_LEVEL ? B.auraOf('warrior','arms') : null;
    return '<details class="sk" open data-integrated-level="'+level+'"><summary>'+(level<SPEC_LEVEL?'Учебный набор воина':'Умения Оружия')+'</summary><p>Автоатака: '+esc(auto.name)+'. '+(level<SPEC_LEVEL?'Аура и пассивки специализации закрыты до '+SPEC_LEVEL+' уровня.':'')+'</p><ul>'+items+passives+'</ul>'+(aura?'<p>Аура: '+esc(aura.name)+' · '+esc(aura.text)+'</p>':'')+'</details>';
  }
  function integratedUnitPassives(u) { return u.neutralTraining ? [] : u.integratedArms ? B.armsIntegrated.passives(u.level,u.tal) : passivesOf(B.specOf(u.cls,u.spec)); }
  function integratedRageText(u,id) { const cost=u.integratedArms?B.armsIntegrated.cost(id,u.tal):undefined;return id==='execute'||cost===undefined?B.rageCostText(id):String(cost); }

  function skillsHtml(k, sp, c, isMain, ownLevel) {
    if (typeof ARMS_HERO_MODE !== 'undefined' && ARMS_HERO_MODE && isMain && k===S.main && armsLoadout('me').neutralTraining === true) return neutralTrainingSkillsHtml(k,ownLevel);
    const A = sp.auto || B.AUTO[k] || B.AUTO_DEFAULT, auKey = Object.keys(c.specs).find(function (x) { return c.specs[x] === sp; }) || c.def, auL = B.AURAS[k + ':' + auKey];
    /* PLAY-02: учебный набор воина до 15 — только у своего героя; спутник показывает умения выпавшей специализации. */
    if (typeof ARMS_HERO_MODE !== 'undefined' && ARMS_HERO_MODE && k === 'warrior' && ((isMain && ownLevel < SPEC_LEVEL) || auKey === 'arms')) return integratedSkillsHtml(ownLevel,isMain);
    const autoLi = '<li><span class="sic" aria-hidden="true">' + wowIcon(A) + '</span><span><b>' + esc(A.name) + '</b> <span class="scd">автоатака</span><br>' + (sp.role === 'heal' ? 'Каждый ход перед умением лечит раненого (' + Math.round(B.HEALAUTO.frac * 100) + '% силы лечения, мана ' + B.HEALAUTO.mana + '), если все здоровы или не хватает маны на лечение, бесплатно бьёт: ' + esc(A.name).toLowerCase() + '.' : 'Каждый ход перед умением, ' + Math.round(B.AUTO_MULT * 100) + '% атаки' + (A.hits > 1 ? ', в ' + A.hits + ' удара' : '') + '.') + '</span></li>';
    const items = autoLi + B.abilityProgression.slots(k, auKey, ownLevel).slice().sort(function (a, b) { return (a.unlockLevel || 0) - (b.unlockLevel || 0); }).map(function (slot) { /* шаг 2: по уровню открытия */
      const s = slot.id, d = B.SKILLS[s];
      const unlock = slot.unlockLevel === null ? '' : (slot.available ? ' · с ' + slot.unlockLevel + ' ур.' : ' · Откроется на ' + slot.unlockLevel + ' уровне');
      const cd = d.cd ? 'перезарядка ' + d.cd + ' х.' : 'без перезарядки';
      const mana = d.mana !== undefined && B.resourceType(k, auKey) === 'mana' ? ', мана ' + d.mana : '';
      const rage = d.rage !== undefined && B.resourceType(k, auKey) === 'rage' ? ', ярость ' + B.rageCostText(s) : '';
      const energy = d.energy !== undefined && B.resourceType(k, auKey) === 'energy' ? ', энергия ' + d.energy : '';
      return '<li class="az-ability-row' + (slot.available ? '' : ' az-ability-locked') + '" data-skill="' + s + '" data-available="' + slot.available + '" data-own-level="' + ownLevel + '"' + (slot.available ? '' : ' style="opacity:.55;filter:grayscale(1)"') + '><span class="sic" aria-hidden="true">' + wowIcon(d) + '</span><span><b>' + esc(slot.name) + '</b> <span class="scd">' + cd + mana + rage + energy + esc(unlock) + '</span><br>' + esc(slot.description) + '</span></li>';
    }).join('') + (function () {
      /* TALENT-03: умения из талантов (у своего героя — по сохранённой раскладке, у спутника — по его линии). */
      const TR = typeof ARMS_HERO_MODE !== 'undefined' && ARMS_HERO_MODE && B.specTalents ? B.specTalents.rules(k, auKey) : null;
      if (!TR) return '';
      const a = isMain && S.hero ? specTalentData(S.hero, auKey, ownLevel) : TR.line(ownLevel);
      return TR.slots(ownLevel, a).map(function (slot) {
        const d = B.SKILLS[slot.id], cd = d.cd ? 'перезарядка ' + d.cd + ' х.' : 'без перезарядки', rage = d.rage !== undefined ? ', ярость ' + B.rageCostText(slot.id) : '';
        const note = slot.available ? ' · талант' : ' · талант, ряд с ' + slot.unlockLevel + ' ур.';
        return '<li class="az-ability-row' + (slot.available ? '' : ' az-ability-locked') + '" data-skill="' + slot.id + '" data-talent-skill="' + esc(slot.talent) + '" data-available="' + slot.available + '" data-own-level="' + ownLevel + '"' + (slot.available ? '' : ' style="opacity:.55;filter:grayscale(1)"') + '><span class="sic" aria-hidden="true">' + wowIcon(d) + '</span><span><b>' + esc(slot.name) + '</b> <span class="scd">' + cd + rage + esc(note) + '</span><br>' + esc(slot.description) + '</span></li>';
      }).join('') + (TR.rank(a, 'flurry') ? '<li class="au" data-talent-passive="flurry"><span class="sic" aria-hidden="true">' + wowIcon({ azIconKey: 'talent:flurry', name: 'Шквал' }) + '</span><span><b>Шквал</b> <span class="scd">талант</span><br>' + esc(TR.effect('flurry')) + '</span></li>' : '');
    })();
    return '<details class="sk" data-sk="' + k + '"' + (openSk[k] ? ' open' : '') + '><summary>Умения: ' + esc(sp.name) + '</summary><ul>' + items +
      passivesOf(sp).map(function (p) { return '<li class="au"><span class="sic" aria-hidden="true">' + wowIcon(p) + '</span><span><b>' + esc(p.name) + '</b> <span class="scd">пассивно</span><br>' + esc(p.text) + '</span></li>'; }).join('') + (typeof permanentSpecLis === 'function' ? permanentSpecLis(k, auKey, ownLevel) : '') +
      (isMain && auL ? '<li class="au"><span class="sic" aria-hidden="true">' + (auraIcon(auL.n, 36) || '✦') + '</span><span><b>Аура вашего героя: «' + esc(auL.n) + '»</b><br>' + esc(auL.t) + '.' + auL.r.map(function (r) { return '<br>Резонанс «' + esc(r.n) + '» — ' + esc(r.w) + ': ' + esc(r.x) + '.'; }).join('') + '</span></li>' : '') + '</ul></details>';
  }

  function pagerHtml(page, pages, id) { return pages > 1 ? '<button class="btn" data-pg="' + id + '" data-d="-1" aria-label="Предыдущая страница"' + (page ? '' : ' disabled') + '>‹</button><span>' + (page + 1) + ' / ' + pages + '</span><button class="btn" data-pg="' + id + '" data-d="1" aria-label="Следующая страница"' + (page < pages - 1 ? '' : ' disabled') + '>›</button>' : ''; }
