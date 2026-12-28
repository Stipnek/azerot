  /* Как в Classic (владелец 2026-12-24: «вернём как в классике всё»): вещь с врага падает с шансом g.drop (% из creature_loot_template), каждая цель
     бросает своё; убийство без вещи цель не двигает, опыт за него идёт. questGoalHits — какие цели двинул этот убитый. */
  /* Одну вещь носят несколько видов врагов (g.also, 470): подходит любой, у каждого свой шанс (g.drops); на бой и «Пулл» вид — случайный. */
  function questGoalFoes(g){return g.also?[g.enemy].concat(g.also):[g.enemy];}
  /* g.inside (214) — враги подземелья, с которых падает вещь задания, выполняемого снаружи: на бой и «Пулл» их не берут. */
  function questGoalCarries(g,key){return questGoalFoes(g).concat(g.inside||[]).indexOf(key)>=0;}
  function questGoalDrop(g,key){return g.drops?g.drops[key]:g.drop;}
  function questGoalFoe(g){const a=questGoalFoes(g);return a.length>1?a[Math.floor(Math.random()*a.length)]:a[0];}
  function questGoalHits(q,p,key){const hit=[];q.goals.forEach(function(g,i){if(!questGoalCarries(g,key)||(p[i]||0)>=g.count)return;const drop=questGoalDrop(g,key);if(drop){if(Math.random()*100<drop)hit.push(i);}else if(!hit.some(function(j){return !questGoalDrop(q.goals[j],key);}))hit.push(i);});return hit;}
  /* Сколько врагов цели ещё понадобится: с шансом — в среднем; босса — одного. */
  function questFoesLeft(g,have){const n=Math.max(0,g.count-(have||0)),en=B.ENEMIES[g.enemy],a=questGoalFoes(g),drop=a.reduce(function(s,k){return s+(questGoalDrop(g,k)||100);},0)/a.length;return drop<100&&!(en&&en.boss)?Math.ceil(n*100/drop):n;}
  function questProgress(q){const p=S.hero&&S.hero.qprog&&S.hero.qprog[q.k]||[];return (q.goals||[]).some(function(g,i){return p[i]>g.count;})?p.map(function(v,i){return q.goals[i]?Math.min(v,q.goals[i].count):v;}):p;}/* владелец 2026-12-09: «Ночной дозор» сокращён (В62: не больше 10 на цель) — старый прогресс выше новой цели показывается как выполненный */
  /* Задание с боем и сбором вместе (204, 604; владелец 2026-12-24) выполнено, когда готово и то, и другое: questKillsDone — только бой, questGoalsDone — всё. */
  function questKillsDone(q){const p=questProgress(q);return (q.goals||[]).every(function(g,i){return (p[i]||0)>=g.count;});}
  function questGoalsDone(q){return questKillsDone(q)&&(!GATHER[q.k]||elwynnGatherHave(q.k)>=GATHER[q.k].count);}
  /* Владелец 2026-12-11 («как в классике»): в «Угрозе Чёрной горы» (Classic: 10 боевых топоров с обычных орков Чёрной горы) орки идут по одному,
     как их тянули в Classic; второго можно подтянуть «Пуллом». Два «Воина Чёрной горы» сразу были вне цели BAL-05 и до SLOT-01 PR 2. */
  const QUEST_ONE_AT_A_TIME={rr_menace:1};
  /* Одиночное задание начинается с одного врага (владелец 2026-12-28: классы без лечения умирали от второго), в режиме «Хардкор» (галочка в «Ещё», владелец 2026-12-24) — со случайных 1–3.
     Кого подтянуть ещё, решает игрок «Пуллом». Засада на дороге — своё число (ambushFoes, 300); волны сопровождения и охрана — точный список. */
  const SOLO_PACK=1,SOLO_PACK_HARDCORE=3;
  function soloPack(){return S.hardcore?SOLO_PACK_HARDCORE:SOLO_PACK;}
  /* Кто стоит в начале боя за целями задания. Одиночное: один враг, в «Хардкоре» 1–3 (soloPack), виды по очереди, чтобы на старте были разные
     цели, дальше кнопка «Пулл». Групповое: B.questFoes (src/core/quest-foes.js) — враги целей и соседи из списка файла зоны (e0.list: enemies боя каждый раз свои). */
  function prepareQuestEnemies(q){
    if(!q||!q.goals||!q.goals.length)return;
    const p=questProgress(q),e0=B.ENCOUNTERS[q.k],left=q.goals.map(function(g,i){return questFoesLeft(g,p[i]);});let a=[];
    if(questSoloEnc(e0)){const cap=QUEST_ONE_AT_A_TIME[q.k]?1:1+Math.floor(Math.random()*soloPack());for(let r=0;a.length<cap&&left.some(function(n){return n>0;});r++){const i=r%q.goals.length;if(left[i]>0){a.push(questGoalFoe(q.goals[i]));left[i]--;}}}
    else{e0.list=e0.list||e0.enemies;a=B.questFoes.group(e0,e0.list,q.goals.map(questGoalFoes),left,function(kinds){return kinds[Math.floor(Math.random()*kinds.length)];});}
    if(a.length)e0.enemies=a;
  }
  function recordQuestVictory(k,state){const q=QUESTS[qIdx(k)];if(!q)return true;const noGoals=!q.goals||!q.goals.length;if(state.goalsCounted)return noGoals||questGoalsDone(q);state.goalsCounted=true;const kills=isDungeon(k)?[]:questAllKills(k,state);/* подземелье: опыт за врагов уже дала комната (settleDungeonRoom 180), а боя с ключом dungeon:* в B.ENCOUNTERS нет — здесь выходил NaN, и опыт всего отряда пропадал */if(kills.length){giveXp(questKillEnc(k,kills));syncLevel();}if(noGoals){save();return true;}const h=S.hero;h.qprog=h.qprog||{};const p=questProgress(q).slice();state.enemies.forEach(function(e){if(e.hp<=0&&!e.ghost&&!e.totem)questGoalHits(q,p,e.key).forEach(function(i){p[i]=(p[i]||0)+1;});});h.qprog[k]=p;save();return questGoalsDone(q);}
  /* owner 2026-12-05 (пулл): каждое убийство цели задания засчитывается сразу, как в WoW, даже если бой потом проигран; опыт за убийства — в конце боя. */
  /* Владелец 2026-12-10: опыт за каждого убитого врага в бою задания — как в Classic (B.foeKill: уровень врага, элитный ×2), не 12% награды за цель.
     Враги сверх целей (пулл) тоже дают опыт: «кнопка пулл позволяет гриндить — доп. опыт». */
  function questAllKills(k,state){return state.enemies.filter(function(e){return e.hp<=0&&!e.ghost&&!e.totem;}).map(function(e){return questKillRec(k,e.key);});}
  function questKillRec(k,key){return B.foeKill(B.ENCOUNTERS[k],key);}
  function questKillEnc(k,kills){return Object.assign({},B.ENCOUNTERS[k],{kills:kills});}
  function questSoloEnc(e0){return !!e0&&e0.size===1&&e0.type!=='dungeon';}
  /* Групповое задание: сколько врагов в начале — B.questFoes; пулл добавляет по одному, пока на поле меньше 5 и цели ещё нужны (владелец 2026-12-05/09). */
  function questGroupEnc(e0){return !!e0&&e0.size>1&&e0.type!=='dungeon';}
  /* Задания подземелья (поле dungeon: 387, 388, 391, 386, 377, 378 — Тюрьма, 2040 — копи) и задания снаружи, вещь которых носят и враги внутри (g.inside): убитые в его комнатах идут в счёт всем взятым заданиям сразу, как в WoW,
     и остаются, если отряд потом проиграл или вышел. Опыт за врагов даёт комната (settleDungeonRoom, 180). */
  function dungeonQuests(dk){return QUESTS.filter(function(q){return qState(q.k)===1&&(q.dungeon===dk||(q.goals||[]).some(function(g){return g.inside;}));});}
  function questDungeonSync(state){if(!run||!state||state.test||!S.hero)return [];const h=S.hero,took=dungeonQuests(run.dk),out=[];if(!took.length)return out;h.qprog=h.qprog||{};state.enemies.forEach(function(e){if(e.hp>0||e.qCounted||e.totem)return;e.qCounted=true;took.forEach(function(q){const p=questProgress(q).slice(),hit=questGoalHits(q,p,e.key);if(!hit.length)return;hit.forEach(function(i){p[i]=(p[i]||0)+1;out.push(q.goals[i].label+': '+p[i]+' / '+q.goals[i].count);});h.qprog[q.k]=p;(state.qDungeon=state.qDungeon||new Set()).add(q.k);if(questGoalsDone(q))h.q[q.k]=2;});});if(out.length)save();return out;}
  function questSyncKills(state){if(!state||!state.questK||!S.hero)return [];const q=QUESTS[qIdx(state.questK)];if(!q||!q.goals||!q.goals.length)return [];const h=S.hero;h.qprog=h.qprog||{};const p=questProgress(q).slice(),hit=[];state.enemies.forEach(function(e){if(e.hp>0||e.qCounted||e.totem)return;e.qCounted=true;if(!e.ghost)(state.qKills=state.qKills||[]).push(questKillRec(q.k,e.key));questGoalHits(q,p,e.key).forEach(function(i){p[i]=(p[i]||0)+1;hit.push(i);});});if(hit.length){h.qprog[q.k]=p;state.qGained=(state.qGained||0)+hit.length;save();}return hit.map(function(i){return q.goals[i].label+': '+p[i]+' / '+q.goals[i].count;});}
  /* Цели задания прямо в бою (владелец 2026-12-28): строка под часами боя, как жёлтая строка Classic «Большая свеча: 7/8»; got — строки, что двинулись сейчас. */
  function questFightGoals(state){const mine=state&&!state.test&&S.hero?(run?dungeonQuests(run.dk):state.questK?[QUESTS[qIdx(state.questK)]]:[]):[];return mine.reduce(function(out,q){const p=q?questProgress(q):[];return out.concat((q&&q.goals||[]).map(function(g,i){return {text:g.label+': '+(p[i]||0)+' / '+g.count,done:(p[i]||0)>=g.count};}));},[]);}
  function showFightGoals(rows,got){const box=$('fgoals');box.innerHTML=rows.map(function(r){return '<div class="'+(r.done?'done':'')+(got&&got.indexOf(r.text)>=0?' got':'')+'">'+esc(r.text)+'</div>';}).join('');}
  function questFinishKills(state){const q=QUESTS[qIdx(state.questK)];questSyncKills(state);if(!state.goalsCounted){state.goalsCounted=true;const kills=state.qKills||[];if(kills.length){giveXp(questKillEnc(state.questK,kills));syncLevel();save();}}return questGoalsDone(q);}
  /* Кого можно подтянуть пуллом: цель задания, которую ещё надо убить сверх уже стоящих на поле. null — пулл не горит. */
  function questPullKey(state){if(!state||!state.questPull||state.over)return null;if(state.enemies.filter(function(e){return e.hp>0&&!e.ghost;}).length>=5)return null;const q=QUESTS[qIdx(state.questK)];if(!q||!q.goals)return null;const p=questProgress(q);let best=null,bestN=0;for(let i=0;i<q.goals.length;i++){const g=q.goals[i],onField=state.enemies.filter(function(e){return e.hp>0&&questGoalFoes(g).indexOf(e.key)>=0;}).length,n=questFoesLeft(g,p[i])-onField;if(n>bestN){bestN=n;best=questGoalFoe(g);}}return best||(state.questPull==='group'?null:questGoalFoe(q.goals[0]));}/* в групповом — только нужные цели (второго босса не подтянуть) *//* тот тип, которого ещё нужно больше всего; владелец 2026-12-05: «кнопка пула должна работать всегда» — и когда для задания уже хватает, тогда первый тип задания (предел — 5 живых, мест на поле 5) */
  function questGoalsHtml(q){const a=q.goals||[],p=questProgress(q);return a.length?'<section class="q-goals"><h4>Цели</h4>'+a.map(function(g,i){return '<div>'+esc(g.label)+': '+(p[i]||0)+' / '+g.count+'</div>';}).join('')+'</section>':'';}
