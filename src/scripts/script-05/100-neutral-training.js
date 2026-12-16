  const NEUTRAL_BASE_SPEC = Object.freeze({warrior:'arms',paladin:'ret',druid:'balance',priest:'shadow',mage:'fire',hunter:'mm',rogue:'combat',warlock:'aff'});
  function isNeutralTraining(p) {
    if (!p || p.neutralTraining !== true) return false;
    if (!Number.isInteger(p.level) || p.level < 1 || p.level > ownLevelCap()) throw new RangeError('Neutral training requires an explicit own level');
    if (p.level >= TALENT_CFG.specLevel) return false; /* шаг 3б: учебный набор до 10 */
    if (p.proto || p.integratedArms) throw new Error('Neutral training cannot use a specialization prototype');
    return true;
  }
  function applyNeutralTraining(h, p) {
    if (!isNeutralTraining(p)) return;
    const key = NEUTRAL_BASE_SPEC[p.cls], base = CLASSES[p.cls].specs[key];
    const hs = heroStats(p.cls,key,h.level,p.statBonuses), rb = p.outfit !== undefined && p.outfit !== null ? 0 : p.rb || 0;
    Object.assign(h, {neutralTraining:true,spec:null,ai:'neutral_training',specName:'без специализации',role:'training',
      maxHp:Math.round(hs.hp*(1+rb)),atk:hs.rawAtk*(1+rb),armor:hs.armor,
      spd:base.spd,crit:base.crit,threatMult:1,type:base.type,healPow:0,
      fury:false,shadowform:false,pids:[],skills:api.neutralTraining.active(p.cls,h.level),primary:hs.primary,
      primaryMultiplier:1+rb,resource:hs.resource,maxEnergy:hs.resource==='energy'?ENERGY_CFG.max:0,
      energy:hs.resource==='energy'?ENERGY_CFG.start:0,maxRage:hs.resource==='rage'?RAGE_CFG.max:0,
      rage:RAGE_CFG.start,maxMana:Math.round(hs.mana*(1+rb)),mana:Math.round(hs.mana*(1+rb)),maxCp:p.cls==='rogue'?5:0,cp:0});
    h.hp=h.maxHp;
    const shape=TRAINING_SHAPE[p.cls]||{};h.autoMul=shape.auto||1;
  }
  /* PLAY-11/12 (владелец, 27 ноября, вариант А): в учебном наборе (1–14) у бойцов ближнего боя основной урон — автоатака (55–65%), умения слабее;
     у кастеров главный урон — заклинание (75–85%), автоатака — слабый удар посохом вблизи вместо жезла. auto — множитель автоатаки.
     Подобрано scripts/sim_campaign.cjs и scripts/sim_early.cjs. Таблица открыта как Battle.neutralTraining.shape для симуляторов. */
  const TRAINING_SHAPE = {warrior:{auto:3},paladin:{auto:3},rogue:{auto:3},hunter:{auto:3},druid:{auto:1},priest:{auto:1},mage:{auto:1},warlock:{auto:1}}; /* владелец 2026-12-13: учебного набора нет — множители умений ×0,5/×1,2 убраны, заклинания по рангам Classic; auto у героев Classic не действует (белые удары Classic); множитель питомца снят в Э7 К2 (тело Classic, 090) */
  const TRAINING_STAFF = { name: 'Удар посохом', icon: '🪵', type: 'phys' };
  /* Сила подобрана scripts/sim_early.cjs: с умеренными значениями кастеры против двух врагов близки к бойцам ближнего боя (основной вклад — сближение). */
  const TRAINING_WARDS = { mage: { level: 1, armor: 0.05, name: 'Ледяной доспех', icon: '🧊' }, warlock: { level: 1, armor: 0.05, name: 'Демоническая кожа', icon: '😈' },
    druid: { level: 1, armor: 0.04, name: 'Знак дикой природы', icon: '🍃' } }; /* шаг 4: у жреца оберега нет — «Слово силы: Щит» с 6 у тренера (CLASS-01) */
  /* Bug hunt 2026-11-28, finding 1.2: effects that last the whole fight (training wards, class tools) carry permanent: true and a
     player text (desc). The battle view shows no turn counter for them, the hero tab lists them with their level, the battle view names them
     at battle start. permanentEffects() is the single source for those texts. */
  const WARD_IDS = { mage: 'frostarmor', warlock: 'demonskin', druid: 'motw' };
  function wardEffect(cls) {
    const w = TRAINING_WARDS[cls]; if (!w) return null;
    return { id: WARD_IDS[cls], kind: w.shield ? 'shield' : 'ward', name: w.name, icon: w.icon, level: w.level,
      desc: w.armor ? '+' + Math.round(w.armor * 100) + '% брони на весь бой' : 'В начале боя щит на ' + Math.round(w.shield * 100) + '% максимума ХП' };
  }
  function toolEffects(cls, spec) {
    const t = CLASS_TOOLS[cls + ':' + spec], out = []; if (!t) return out;
    const pc = function (x) { return Math.round(x * 100) + '%'; };
    if (t.rf) out.push({ id: 'rf', kind: 'rf', name: 'Праведное неистовство', icon: '🔥', level: t.level, desc: 'Угроза от урона ×1,6: враги охотнее бьют паладина.' });
    if (t.reflect) out.push({ id: 'retaura', kind: 'reflect', name: 'Аура воздаяния', icon: '✨', level: t.level, desc: 'Враг, ударивший паладина, получает ' + pc(t.reflect) + ' его атаки уроном Света.' });
    if (t.seal) out.push({ id: 'sealright', kind: 'seal', name: 'Печать праведности', icon: '⚖️', level: t.level, desc: 'Удары с шансом 30% добавляют 70% атаки уроном Света.' });
    if (t.shield) out.push({ id: 'manashield', kind: 'shield', name: 'Мана-щит', icon: '🔷', level: t.level, desc: 'В начале боя щит на ' + pc(t.shield) + ' максимума ХП' });
    return out;
  }
  function permanentEffects(cls, spec, training, level) { const extra = cls === 'warrior' ? WARRIOR_PERMANENT.concat(warriorStanceList(spec, training, level)) : cls === 'priest' ? PRIEST_PERMANENT.slice() : cls === 'paladin' ? PALADIN_PERMANENT.concat(paladinAuraList(spec, training, level)) : []; if (training) { const w = wardEffect(cls); return (w ? [w] : []).concat(extra); } return toolEffects(cls, spec).concat(extra); }
  function neutralTrainingAct(st,h) {
    const foes=alive(st.enemies),t=focusEnemy(st);if(!t)return;
    const ready=id=>{if(!h.skills.includes(id)||h.cd[id]||!canPayRage(h,id)||!canPayEnergy(h,id))return false;const cost=manaCostOf(h,id);if(cost&&(!h.maxMana||h.mana<cost)){h.oomHit=true;return false;}return true;};
    if(offHealAct(st,h,ready))return;
    const cast=(id,fn)=>{if(!ready(id))return false;if(!use(st,h,id))return false;fn();return true;};
    const hit=(id,m,type)=>cast(id,()=>damage(st,h,t,m,{type:type||h.type}));
    const hasDot=name=>t.effects.some(f=>f.kind==='dot'&&f.src===h.id&&f.name===name);
    const effect=(target,id,kind,extra)=>{addEffect(target,Object.assign({kind,src:h.id,name:SKILLS[id].name,icon:SKILLS[id].icon,skill:id},extra));emit(st,{t:'debuff',tgt:target.id});};
    const control=foes.filter(e=>!e.boss&&!e.effects.some(f=>f.kind==='stun')).sort((a,b)=>b.atk-a.atk)[0];
    switch(h.cls){
      case 'warrior':
        if(foes.length>=2&&!shackleUp(st)&&cast('thunder',()=>{aoe(st,h,0.55,{threatBonus:1.5});alive(st.enemies).forEach(e=>effect(e,'thunder','slow',{amt:0.10,turns:3}));}))return;
        if(!hasDot('Кровопускание')&&!bleedImmune(t)&&cast('rend',()=>effect(t,'rend','dot',{bleed:true,mult:0.12,turns:6})))return;
        cast('heroicstrike',()=>damage(st,h,t,PROT_CFG.heroicMultiplier,{threatBonus:1.5}));return;
      case 'druid':
        if(control&&cast('entangle',()=>{effect(control,'entangle','dot',{mult:0.7,turns:3});effect(control,'entangle','stun',{turns:2});}))return;
        if(!hasDot('Лунный огонь')&&cast('moonfire',()=>{damage(st,h,t,0.35,{type:'magic'});if(t.hp>0)dot(st,h,t,'moonfire',0.4);}))return;
        hit('wrath',1,'magic');return;
      case 'priest':
        if(!hasDot('Слово Тьмы: Боль')&&cast('swp',()=>{dot(st,h,t,'swp',0.5);emit(st,{t:'debuff',tgt:t.id});}))return;
        if(hit('mindblast',1.7,'magic'))return;hit('smiteh',1.2,'magic');return;
      case 'mage':
        /* бюджет 6 с: у стрел Classic нет перезарядки — порядок держит эффекты: замедление Ледяной стрелы, горение Огненного шара, потом стрелы */
        if(!t.effects.some(f=>f.kind==='slow'&&f.name==='Ледяная стрела'&&f.src===h.id)&&cast('frostbolt',()=>{damage(st,h,t,1.2,{type:'magic'});if(t.hp>0)effect(t,'frostbolt','slow',{amt:0.2,turns:3});}))return;
        if(!hasDot('Горение')&&cast('fireball',()=>{damage(st,h,t,1.3,{type:'magic'});if(t.hp>0)addEffect(t,{kind:'dot',mult:0.3,turns:3,src:h.id,skill:'fireball',name:'Горение',icon:SKILLS.fireball.icon});}))return;
        if(cast('missiles',()=>channel(st,h,'missiles',f=>{if(t.hp<=0)return false;damage(st,h,t,2.0*f,{type:'magic'});})))return;
        cast('fireball',()=>{damage(st,h,t,1.3,{type:'magic'});if(t.hp>0)addEffect(t,{kind:'dot',mult:0.3,turns:3,src:h.id,skill:'fireball',name:'Горение',icon:SKILLS.fireball.icon});});return;
      case 'hunter':
        if(!hasDot('Укус змеи')&&cast('serpent',()=>{damage(st,h,t,0.4);if(t.hp>0)effect(t,'serpent','dot',{mult:0.3,turns:5});}))return;
        if(hit('arcshot',1.2,'magic'))return;hit('raptor',1.5,'phys');return;
      case 'rogue':
        if(h.cp>=5){if(ready('eviscerate')){const n=h.cp;cast('eviscerate',()=>{h.cp=0;damage(st,h,t,0.5+0.4*n);});return;}if(h.skills.includes('eviscerate'))return;}
        if(h.cp>=4&&!h.effects.some(f=>f.kind==='haste'&&f.name==='Мясорубка')&&h.skills.includes('sliceanddice')){if(ready('sliceanddice')){const n=h.cp;cast('sliceanddice',()=>{h.cp=0;addEffect(h,{kind:'haste',amt:0.30,turns:2+n,src:h.id,name:'Мясорубка',icon:SKILLS.sliceanddice.icon});emit(st,{t:'buff',tgt:h.id});});}return;}
        cast('sinister',()=>{h.cp=Math.min(h.maxCp,h.cp+1);damage(st,h,t,1.3);});return;
      case 'warlock':
        if(!hasDot('Жертвенный огонь')&&cast('immolate',()=>{damage(st,h,t,0.7,{type:'magic'});if(t.hp>0)effect(t,'immolate','dot',{mult:0.25,turns:5});}))return;
        if(!hasDot('Порча')&&cast('corruption',()=>effect(t,'corruption','dot',{mult:0.3,turns:5})))return;
        hit('shadowbolt',1.3,'magic');return;
    }
  }

