  function maxSize() { return S.pick ? encOf(S.enc).size : 5; }
  function isHealerKey(k) { const c = B.CLASSES[clsOf(k)], sp = c && c.specs[specKey(k)]; return !!sp && sp.role === 'heal'; }
  function battleParty() { if (S.polyOn) return S.polyCfg && S.polyCfg.mode === 'heal' ? S.party.filter(isHealerKey) : S.party; return (S.amb || encOf(S.enc).size === 1) && S.main ? [S.hero ? 'me' : S.main] : S.party; }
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
    return !!B.CLASSES[clsOf(k)] && (hLevel(k) >= SPEC_LEVEL || (!ARMS_HERO_MODE && S.allSpecs));
  }
  function runtimeLeaderAura(party) {
    if (ARMS_HERO_MODE && S.hero && hLevel('me') < SPEC_LEVEL) return { res: [] };
    return B.leaderAura(party);
  }
  /* SPEC15_END */
  /* v33: стартовый путь до SPEC_LEVEL: воин — Защита, друид — Баланс (начинает заклинателем, облик медведя на 10 уровне), остальные — первый боец. */
  function startSpec(cls) { return cls === 'warrior' ? 'prot' : cls === 'druid' ? 'balance' : ddSpec(cls); }
  function effectiveSpec(c) {
    const sp = c && c.specs && c.specs.me, cl = c && B.CLASSES[c.cls];
    if (!cl) return null;
    const level = ARMS_HERO_MODE && c.hxp && Number.isFinite(c.hxp.me) ? B.levelOf(c.hxp.me) : c.level;
    if (ARMS_HERO_MODE && level < SPEC_LEVEL) return null;
    if (!ARMS_HERO_MODE && level < SPEC_LEVEL && !S.allSpecs) return startSpec(c.cls);
    return sp && cl.specs[sp] ? sp : cl.def;
  }
  /* SPEC_PICK (шаг 3б, владелец 2026-12-03): на 10 уровне — окно выбора специализации (вместо случайного autoSpec15). Смена потом — бесплатно, переключателем. */
  function specPickNeeded() {
    const a = S.hero && S.hero.autoSpec15;
    return !!(ARMS_HERO_MODE && S.hero && S.main && a && a.version === 1 && a.chosen === null && hLevel('me') >= SPEC_LEVEL && Object.keys(B.CLASSES[S.main].specs).length);
  }
  function specPickKeys() {
    const c = B.CLASSES[S.main], order = (typeof HERO_TREES !== 'undefined' && HERO_TREES[S.main] || []).map(function (r) { return r[0]; }).filter(function (k) { return c.specs[k]; });
    return order.concat(Object.keys(c.specs).filter(function (k) { return order.indexOf(k) === -1; }));
  }
  function specPickShow() {
    if (!specPickNeeded() || typeof document === 'undefined' || !document.body) return;
    const lv = $('lvup'), ns = $('az-newskill');
    if ((lv && lv.classList.contains('on')) || (ns && !ns.hidden)) return; /* сначала «Новый уровень»; окно откроется после него */
    specSelectorStyle();
    let el = $('az-specpick');
    if (!el) {
      el = document.createElement('div'); el.id = 'az-specpick'; document.body.appendChild(el);
      const s = document.createElement('style'); s.textContent = '#az-specpick{position:fixed;inset:0;z-index:92;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.55);padding:16px}#az-specpick[hidden]{display:none}#az-specpick .az-ns-in{max-width:420px;width:100%}#az-specpick .az-spec-cards{grid-template-columns:repeat(var(--az-spec-n,3),minmax(0,1fr))}#az-specpick .az-spec-card{min-height:96px;background:#1d150b;border-color:#8c7047;color:#fff3c4}#az-specpick .az-spec-card:hover,#az-specpick .az-spec-card:focus-visible{border-color:#ffd75e;box-shadow:0 0 12px rgba(255,210,80,.6)}'; el.appendChild(s);
      el.addEventListener('click', function (ev) { const b = ev.target.closest && ev.target.closest('[data-spec-first]'); if (b) specPickDone(b.dataset.specFirst); });
    }
    const c = B.CLASSES[S.main], keys = specPickKeys();
    const old = el.querySelector('.az-ns-in'); if (old) old.remove();
    el.insertAdjacentHTML('beforeend', '<div class="az-ns-in" role="dialog" aria-modal="true" aria-label="Специализация"><div class="az-ns-t">Специализация</div><div class="az-spec-cards" style="--az-spec-n:' + keys.length + '">' +
      keys.map(function (key) { const sp = c.specs[key]; return '<button type="button" class="az-spec-card" data-spec-first="' + esc(key) + '">' + specIcon(key, 44) + '<span>' + esc(sp.name) + '</span><small>' + esc(RN[sp.role]) + '</small></button>'; }).join('') + '</div></div>');
    el.hidden = false;
    const b = el.querySelector('[data-spec-first]'); if (b) b.focus({ preventScroll: true });
  }
  function specPickDone(key) {
    if (!specPickNeeded() || !B.CLASSES[S.main].specs[key]) return;
    const a = S.hero.autoSpec15, old = S.specs.me; a.chosen = key; S.specs.me = key;
    if (!save()) { a.chosen = null; S.specs.me = old; return; }
    const el = $('az-specpick'); if (el) el.hidden = true;
    specCastSound('done'); specRefresh();
  }
  function ddSpec(cls) { const c = B.CLASSES[cls]; return Object.keys(c.specs).find(function (k) { return c.specs[k].role === 'dd'; }) || c.def; }
