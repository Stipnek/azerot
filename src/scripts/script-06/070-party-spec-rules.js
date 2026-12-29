  function maxSize() { return S.pick ? encOf(S.enc).size : 5; }
  function isHealerKey(k) { const c = B.CLASSES[clsOf(k)], sp = c && c.specs[specKey(k)]; return !!sp && sp.role === 'heal'; }
  function soloFight() { return S.amb ? !S.amb.group : encOf(S.enc).size === 1; } /* задание или засада на одного: отряда там нет */
  function battleParty() { if (S.polyOn) return S.polyCfg && S.polyCfg.mode === 'heal' ? S.party.filter(isHealerKey) : S.party; return soloFight() && S.main ? [S.hero ? 'me' : S.main] : S.hero && !S.pick ? questParty() : S.party; }
  /* Кто идёт на групповое задание (владелец 2026-12-26: «на задание до 3 героев игра сама берёт троих, а после боя возвращает весь отряд»). Предел
     меньше полного отряда — идут не все, а S.party и сохранение не меняются. Сильнее всего выбор игрока для этого задания («Сменить состав»):
     помнится, пока открыта страница и не изменился сам отряд. Бой ещё открыт («Следующий бой») — те же, кто дрался. */
  let questPicks = {}; /* «id героя:задание» → { keys, party — отряд, при котором выбрано } */
  function wholeParty() { return S.pick && S.pick.own ? S.pick.prev : S.party; }
  function fightCap() { return (S.amb ? B.ENCOUNTERS.ambush : encOf(S.enc)).size; }
  function questPick(id) { const p = questPicks[id], ok = rosterKeys(); return p && p.party === wholeParty().join() && p.keys.every(function (k) { return k === 'me' || ok.indexOf(k) !== -1; }) ? p.keys : null; }
  function questParty() {
    const cap = fightCap(), own = cap < LIMIT && questPick(S.hero.id + ':' + S.enc);
    if (cap >= LIMIT || own) return own || S.party;
    if (st && !st.test && st.encounter === (S.amb ? 'ambush' : S.enc)) return st.heroes.map(function (h) { return h.pkey; });
    return S.party.length > cap ? autoParty(cap) : S.party;
  }
  function fightRole(k) { return B.specOf(clsOf(k), specKey(k)).role; }
  /* Сначала роли, которых нет у героя, — танк и лекарь; герой сам танк или лекарь — боец; остальные места — самым сильным. */
  function autoParty(cap) {
    const heroes = partyHeroes(S.party), power = {}, out = ['me'], mine = fightRole('me'); S.party.forEach(function (k, i) { power[k] = unitPower(heroes[i]); });
    const rest = S.party.filter(function (k) { return k !== 'me'; }).sort(function (a, b) { return power[b] - power[a]; });
    const take = function (role) { const k = rest.find(function (x) { return out.indexOf(x) === -1 && (!role || fightRole(x) === role); }); if (k && out.length < cap) out.push(k); };
    ['tank', 'heal', 'dd'].filter(function (r) { return r !== mine; }).forEach(take);
    while (out.length < Math.min(cap, S.party.length)) take('');
    return S.party.filter(function (k) { return out.indexOf(k) !== -1; });
  }
  /* Выбор для открытого задания; совпал с тем, что взяла бы игра, — не запоминается. */
  function questPickSet(keys) {
    const id = S.hero.id + ':' + S.enc, same = function (a, b) { return a.slice().sort().join() === b.slice().sort().join(); };
    delete questPicks[id]; if (!same(keys, questParty())) questPicks[id] = { keys: keys.slice(), party: S.party.join() };
  }
  /* Отряд и те, кого игрок взял на задание со стороны: они тоже едят и лечатся после боя (186). */
  function partyTeam() {
    const out = wholeParty().slice(); if (!S.hero) return out;
    Object.keys(questPicks).forEach(function (id) { if (id.indexOf(S.hero.id + ':') === 0) (questPick(id) || []).forEach(function (k) { if (out.indexOf(k) === -1) out.push(k); }); });
    return out;
  }
  function hLevel(k) { return S.hero && S.hero.hxp ? B.levelOf(S.hero.hxp[k] || 0) : S.level; }
  const SPEC_LEVEL = 10; /* шаг 3б (владелец 2026-12-03): спек и таланты с 10 в обоих режимах (D2) */
  const PET_SELECTION_LEVEL = 10;
  /* SPEC15_BEGIN */
  function selectedSpec(k) {
    const c = B.CLASSES[clsOf(k)], g = tavRec(k);
    if (!c) return null;
    const selected = g ? g.sp : S.specs[k];
    return c.specs[selected] ? selected : c.def;
  }
  function canSpecialize(k) {
    return !!B.CLASSES[clsOf(k)] && hLevel(k) >= SPEC_LEVEL;
  }
  /* SPEC15_END */
  /* стартовый путь до SPEC_LEVEL: друид — Баланс (начинает заклинателем, облик медведя на 10 уровне), остальные — первый боец. */
  function startSpec(cls) { return cls === 'druid' ? 'balance' : ddSpec(cls); }
  function effectiveSpec(c) {
    const sp = c && c.specs && c.specs.me, cl = c && B.CLASSES[c.cls];
    if (!cl) return null;
    const level = c.hxp && Number.isFinite(c.hxp.me) ? B.levelOf(c.hxp.me) : c.level;
    if (level < SPEC_LEVEL) return null;
    return sp && cl.specs[sp] ? sp : cl.def;
  }
  /* SPEC_PICK (шаг 3б, владелец 2026-12-03): на 10 уровне — окно выбора специализации (вместо случайного autoSpec15). Смена потом — бесплатно, переключателем. */
  function specPickNeeded() {
    const a = S.hero && S.hero.autoSpec15;
    return !!(S.hero && S.main && a && a.version === 1 && a.chosen === null && hLevel('me') >= SPEC_LEVEL && Object.keys(B.CLASSES[S.main].specs).length);
  }
  function specPickKeys() {
    const c = B.CLASSES[S.main], order = specTreeOrder().filter(function (k) { return c.specs[k]; });
    return specCardKeys(order.concat(Object.keys(c.specs).filter(function (k) { return order.indexOf(k) === -1; })), '');
  }
  function specPickShow() {
    if (!specPickNeeded() || typeof document === 'undefined' || !document.body) return;
    const lv = $('lvup'), ns = $('az-newskill');
    if ((lv && lv.classList.contains('on')) || (ns && !ns.hidden)) return; /* сначала «Новый уровень»; окно откроется после него */
    specSelectorStyle();
    let el = $('az-specpick');
    if (!el) {
      el = document.createElement('div'); el.id = 'az-specpick'; el.className = 'ui-over'; el.hidden = true; document.body.appendChild(el);
      const s = document.createElement('style'); s.textContent = '#az-specpick{position:fixed;inset:0;z-index:92;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.55);padding:16px}#az-specpick[hidden]{display:none}#az-specpick .az-ns-in{max-width:420px;width:100%}#az-specpick .az-spec-cards{grid-template-columns:repeat(var(--az-spec-n,3),minmax(0,1fr))}#az-specpick .az-spec-card{min-height:96px}'; el.appendChild(s);
      el.addEventListener('click', function (ev) { const b = ev.target.closest && ev.target.closest('[data-spec-first]'); if (b) specPickDone(b.dataset.specFirst); });
    }
    const c = B.CLASSES[S.main], keys = specPickKeys();
    const old = el.querySelector('.az-ns-in'); if (old) old.remove();
    el.insertAdjacentHTML('beforeend', '<div class="az-ns-in ui-win" role="dialog" aria-modal="true" aria-label="Специализация"><div class="az-ns-t">Специализация</div><div class="az-spec-cards" style="--az-spec-n:' + keys.length + '">' +
      keys.map(function (key) { const sp = c.specs[key]; if (FERAL_FORMS[key] && !beastOpen('cat')) return bearCard(key, 44); return '<button type="button" class="az-spec-card ui-card" data-spec-first="' + esc(key) + '">' + specIcon(key, 44) + '<span>' + esc(sp.name) + '</span><small>' + esc(specRoleText(key)) + '</small></button>'; }).join('') + '</div></div>');
    el.hidden = false;
    const b = el.querySelector('[data-spec-first]'); if (b) b.focus({ preventScroll: true });
  }
  function specPickDone(key) {
    if (!specPickNeeded() || !B.CLASSES[S.main].specs[key] || FERAL_FORMS[key] && !beastOpen('cat')) return;
    const a = S.hero.autoSpec15, old = S.specs.me; a.chosen = key; S.specs.me = key;
    if (!save()) { a.chosen = null; S.specs.me = old; return; }
    const el = $('az-specpick'); if (el) el.hidden = true;
    specCastSound('done'); specRefresh(); hardcoreHint();
  }
  function ddSpec(cls) { const c = B.CLASSES[cls]; return Object.keys(c.specs).find(function (k) { return c.specs[k].role === 'dd'; }) || c.def; }
