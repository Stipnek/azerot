  /* ---------- world: map, journal, nav ---------- */
  /* The world map: zones, places (map pins) and roads come only from the zone files (src/quests/zones/*.json → QUEST_DATA, in zone
     order); edit the zone file, not this code. */
  const ZONES = {}, PLACES = {}, ROADS = QUEST_DATA.roads.map(function (r) { return r[2] === 'portal' ? [r[0], r[1], [], true] : [r[0], r[1], r[2] || []]; }); /* [place, place, waypoints along the real road, from the first place] */
  const LINKS = QUEST_DATA.links; /* переходы между зонами: { a, b } — две стороны границы; way — дорога через земли без наших зон, в процентах карты мира; sails — путь корабля по картам материков */
  QUEST_DATA.zones.forEach(function (z) { const m = Object.assign({}, z); delete m.key; delete m.intro; ZONES[z.key] = m; });
  Object.keys(QUEST_DATA.places).forEach(function (k) { PLACES[k] = Object.assign({}, QUEST_DATA.places[k]); });
  /* t: где квест берут («!»), d: где его выполняют, e: где сдают («?»), по умолчанию там же, где взяли. Источник: Classic WoW. */
  /* ЧИСТКА-1 (2026-12-11): every quest record comes from the quest machine (src/quests/zones/*.json → src/generated/quest-data.json,
     QUEST_DATA in 020-quest-gear-inventory.js), in its order. There is no other quest source in game code;
     scripts/test_world_content_snapshot.py guards the result. */
  const QUESTS = QUEST_DATA.order.map(function (k) { const d = QUEST_DATA.quests[k]; return Object.assign({ k: k }, JSON.parse(JSON.stringify(d.quest)), { need: d.need.slice(), minLevel: d.minLevel, classes: d.classes, group: d.group, home: d.home }); });
  /* Training (quest.tutorial) is its own kind of quest: one set for the hero, standing where Classic heroes begin (owner 2026-12-27): Northshire
     (START_AT, the quests of elwynn.json) or map.training of the zone of the races listed there; done once, it is gone everywhere. */
  const START_AT = 'abbey', TRAINING_HOME = {};
  function heroStart(race) {
    const z = Object.keys(ZONES).find(function (k) { const t = ZONES[k].training; return t && (t.races || []).indexOf(race) !== -1; }), at = z ? ZONES[z].training.at : START_AT;
    return { zone: PLACES[at].z, at: at, pos: spot(at), intro: { [PLACES[at].z]: 1 } };
  }
  /* In a zone where heroes begin the training is met there, elsewhere at the start of the hero's race: called when the hero enters the world and crosses into another zone. */
  function placeTraining() {
    const z = heroZone(), t = z === PLACES[START_AT].z ? null : ZONES[z].training || ZONES[heroStart(S.hero.race).zone].training;
    QUESTS.forEach(function (q) {
      if (!q.tutorial) return;
      const e = B.ENCOUNTERS[q.k], home = TRAINING_HOME[q.k] = TRAINING_HOME[q.k] || { quest: { t: q.t, d: q.d, e: q.e, npc: q.npc }, enc: { name: e.name, place: e.place, text: e.text, verb: e.verb } };
      Object.assign(q, home.quest, t ? { t: t.at, d: t.at, e: t.at, npc: t.npc } : {});
      Object.assign(e, home.enc, t ? Object.assign({ place: PLACES[t.at].name }, t.quests[q.k]) : {});
    });
  }
  function qDoneFor(c,k){return c.q&&c.q[k]===3;}
  function fixHeroPlace(c){if(!c)return;if(c.at==='tavern'){c.at='ew_stormwind';c.pos=spot(c.at);}if(c.hearth?.home==='tavern')c.hearth.home='ew_stormwind';/* отдельной «Таверны» в Штормграде больше нет (2026-12-28) */if(!ZONES[c.zone]||(c.at&&!PLACES[c.at])){c.zone='elwynn';c.at='goldshire';c.pos=spot('goldshire');}if(c.spirit&&PLACES[c.spirit.at]?.z!==c.spirit.z)c.spirit.at=null;c.onboarding=!!c.onboarding;return c;}
  function tutorialHire(){
    if(tavBusy){tavBusy.skip();return;}if(!tavernCanFree())return;
    const c=S.hero,cls=c.cls==='warrior'?'priest':'warrior',sp=cls==='priest'?'holy':'prot',id=newGid(),tv=tavOf(),br=1,s0=tv.st;
    const g=tv.coll[id]={cls,n:heroNameFor(cls,sp,br),sp,br,r:br,k:0,race:pickRace(cls,''),t:Date.now()};c.firstRecruit=id;c.hxp[id]=0;S.specs[id]=sp;
    if(c.onboarding){setQ('tutorial_hire',3);setQ('tutorial_party',1);S.qsel='tutorial_party';S.qopen=false;}save();renderHead();
    const o={free:true,rar:br,cls,sp,nm:g.n,kind:'new',msg:'',k0:0,r0:br,k1:0,r1:br,gain:0,id,joined:false};tavReveal(o,s0,tv);if(S.tab==='party')renderPrep();
  }
  function completeTutorialParty(){const c=S.hero;if(c?.onboarding&&c.firstRecruit&&S.party.includes(c.firstRecruit)&&qDone('tutorial_hire')&&!qDone('tutorial_party')){setQ('tutorial_party',3);S.qsel='tutorial_team';}}
  /* Quest actions (quest.action in the zone file, checked by scripts/build_quest_data.py): a talk quest done in a game window instead
     of on the map. Called on «go» (290) and on turn-in (310); onTurnIn: the party window opens only while the step is not done. */
  const QUEST_ACTIONS = {
    tavern: function () { tavOpen(); },
    party: function (k, onTurnIn) { completeTutorialParty(); if (!onTurnIn || !qDone(k)) showWorld('party'); }
  };
  function runQuestAction(k, onTurnIn) { const q = QUESTS[qIdx(k)], act = q && QUEST_ACTIONS[q.action]; if (!act) return false; act(k, onTurnIn); return true; }


