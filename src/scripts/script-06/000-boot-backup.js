
(function () {
  'use strict';
  const B = window.Battle;
  const LIMIT = 5;
  const ARMS_HERO_MODE = window.__AZEROT_ARMS_HERO__ === true;
  const KEY = ARMS_HERO_MODE ? 'azeroth-arms-hero-v1' : 'azeroth-ab-setup-v5';
  if (ARMS_HERO_MODE) {
    // Copy once into an isolated test namespace; never write normal saves.
    try { if (localStorage.getItem(KEY) === null) { const raw = localStorage.getItem('azeroth-ab-setup-v5'); if (raw !== null) localStorage.setItem(KEY, raw); } } catch (e) {}
  } else {
    try{if(!localStorage.getItem('azeroth-ab-backup-before-v57')&&localStorage.getItem(KEY))localStorage.setItem('azeroth-ab-backup-before-v57',localStorage.getItem(KEY));}catch(e){}
  }
  /* Срез 1, шаг 1 (В94–В95): автокопия сохранения при смене сборки (3 последние на ключ), в «Ещё»: экспорт в файл, импорт из файла, вернуть копию.
     Копия: localStorage['azeroth-backup-<дата>'] = {v, key, build, at, why, data}; data — строка сохранения как есть. Сохранение ключа KEY не меняется до явного импорта/возврата. */
  const AZ_BK = (function () {
    const PFX = 'azeroth-backup-', KEEP = 3, UNDO = 'azeroth-backup-undo-' + KEY, MARK = 'azeroth-backup-build-' + KEY, FORMAT = 'pocket-azeroth-save';
    let raw0 = null, lock = false;
    try { raw0 = localStorage.getItem(KEY); } catch (e) {}
    function stamp() { return new Date().toISOString().replace(/[:.]/g, '-'); }
    function rec(k) { try { const o = JSON.parse(localStorage.getItem(k)); return o && o.v === 1 && o.key === KEY && typeof o.data === 'string' ? o : null; } catch (e) { return null; } }
    function copies() {
      const r = [];
      try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (!/^azeroth-backup-\d{4}-/.test(k || '')) continue; const o = rec(k); if (o) r.push(Object.assign({ id: k }, o)); } } catch (e) {}
      return r.sort(function (a, b) { return a.id < b.id ? 1 : a.id > b.id ? -1 : 0; });
    }
    function put(data, build, why) {
      if (typeof data !== 'string' || !data) return false;
      const c = copies(); if (c[0] && c[0].data === data) return true; /* то же содержимое уже в последней копии */
      const body = JSON.stringify({ v: 1, key: KEY, build: build || '', at: new Date().toISOString(), why: why, data: data });
      let id = PFX + stamp(), ok = false;
      try { while (localStorage.getItem(id) !== null) id += 'z'; } catch (e) { return false; }
      for (let t = 0; t <= KEEP && !ok; t++) {
        try { localStorage.setItem(id, body); ok = true; } catch (e) { const old = copies(); if (!old.length) break; try { localStorage.removeItem(old[old.length - 1].id); } catch (e2) { break; } }
      }
      copies().slice(KEEP).forEach(function (o) { try { localStorage.removeItem(o.id); } catch (e) {} });
      return ok;
    }
    function buildId() { try { const m = document.getElementById('az-build-metadata'); return m ? String(JSON.parse(m.textContent).sourceCommit || '') : ''; } catch (e) { return ''; } }
    function onBuild() {
      const b = buildId(); if (!b) return;
      let prev = null; try { prev = localStorage.getItem(MARK); } catch (e) {}
      if (prev === b) return;
      if (raw0) put(raw0, prev || '', 'update');
      try { localStorage.setItem(MARK, b); } catch (e) {}
    }
    function parse(text) {
      let o; try { o = JSON.parse(text); } catch (e) { return null; }
      if (o && o.format === FORMAT) { if (typeof o.data !== 'string') return null; try { o = JSON.parse(o.data); } catch (e) { return null; } }
      if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
      const list = Array.isArray(o.chars) ? o.chars : o.hero ? [o.hero] : [];
      const names = list.filter(function (h) { try { return !!(h && typeof h === 'object' && cleanChar(Object.assign({}, h))); } catch (e) { return false; } }).map(function (h) { return String(h.name).slice(0, 12); });
      return names.length ? { data: JSON.stringify(o), names: names } : null;
    }
    function current() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
    function apply(data) {
      const cur = current();
      try { if (cur && cur !== data) localStorage.setItem(UNDO, JSON.stringify({ v: 1, key: KEY, build: buildId(), at: new Date().toISOString(), why: 'undo', data: cur })); } catch (e) {}
      lock = true;
      try { localStorage.setItem(KEY, data); } catch (e) { lock = false; return false; }
      if (current() !== data) { lock = false; return false; }
      setTimeout(function () { location.reload(); }, 50);
      return true;
    }
    function when(o) { const d = new Date(o.at); return isNaN(d) ? '?' : d.toLocaleString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); }
    function heroes(data) { const p = parse(data); return p ? p.names.join(', ') : 'не читается'; }
    function mount() {
      const root = document.getElementById('w-more'); if (!root || document.getElementById('az-save-backup')) return;
      const box = document.createElement('div'); box.id = 'az-save-backup'; box.className = 'box';
      const el = function (tag, cls, text) { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
      const status = el('p', 'hint'); status.id = 'az-save-status'; status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite');
      const say = function (t) { status.textContent = t; };
      const btn = function (id, text, fn) { const b = el('button', 'btn', text); b.type = 'button'; b.id = id; b.style.minHeight = '44px'; b.onclick = fn; return b; };
      const ask = function (what) { return window.confirm(what + '\nТекущее сохранение будет заменено; его копия останется здесь же («До замены»). Игра перезапустится.'); };
      const file = el('input'); file.type = 'file'; file.accept = '.json,application/json'; file.id = 'az-save-file'; file.hidden = true;
      file.onchange = function () {
        const f = file.files && file.files[0]; file.value = ''; if (!f) return;
        if (f.size > 4 * 1024 * 1024) { say('Файл слишком большой для сохранения игры.'); return; }
        const r = new FileReader();
        r.onload = function () { const p = parse(String(r.result || '')); if (!p) { say('Это не сохранение Pocket Azeroth или в нём нет героев. Ничего не изменено.'); return; } if (!ask('Загрузить сохранение из файла (герои: ' + p.names.join(', ') + ')?')) { say('Импорт отменён.'); return; } say(apply(p.data) ? 'Сохранение загружено, перезапуск…' : 'Не удалось записать сохранение. Ничего не изменено.'); };
        r.onerror = function () { say('Не удалось прочитать файл.'); };
        r.readAsText(f);
      };
      const exp = btn('az-save-export', 'Экспорт в файл', function () {
        save(); const raw = current(); if (!raw) { say('Сохранения пока нет.'); return; }
        const body = JSON.stringify({ format: FORMAT, version: 1, key: KEY, build: buildId(), exportedAt: new Date().toISOString(), data: raw });
        const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([body], { type: 'application/json' })); a.download = 'pocket-azeroth-' + stamp().slice(0, 10) + '.json';
        document.body.append(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 10000);
        say('Файл сохранения скачан.');
      });
      const imp = btn('az-save-import', 'Импорт из файла', function () { file.click(); });
      const row = el('div'); row.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px'; row.append(exp, imp, file);
      box.append(el('p', 'sect', 'Сохранение'), el('p', 'hint', 'При обновлении игры сохранение копируется само; хранятся 3 последние копии. Файл экспорта можно перенести на другое устройство.'), row);
      const list = copies(), undo = rec(UNDO);
      const item = function (o, label, id) { const line = el('div'); line.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:8px'; line.append(el('span', 'hint', label + ' · ' + when(o) + (o.build ? ' · сборка ' + o.build.slice(0, 7) : '') + ' · ' + heroes(o.data)), btn(id, 'Вернуть', function () { if (!parse(o.data)) { say('Копия повреждена. Ничего не изменено.'); return; } if (!ask('Вернуть копию от ' + when(o) + '?')) return; say(apply(o.data) ? 'Копия возвращена, перезапуск…' : 'Не удалось записать сохранение. Ничего не изменено.'); })); box.append(line); };
      if (list.length || undo) box.append(el('p', 'sect', 'Копии'));
      list.forEach(function (o, i) { item(o, 'Перед обновлением', 'az-save-restore-' + i); });
      if (undo) item(undo, 'До замены', 'az-save-restore-undo');
      if (!list.length && !undo) box.append(el('p', 'hint', 'Копий пока нет.'));
      box.append(status);
      const anchor = document.getElementById('az-settings');
      if (anchor && anchor.parentElement === root) anchor.after(box); else root.append(box);
    }
    function start() { onBuild(); mount(); }
    if (typeof document === 'undefined') { /* узкие VM-тесты движка без страницы */ } else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true }); else setTimeout(start, 0);
    /* Основное сохранение важнее копий: при нехватке места удаляем самые старые копии и пробуем снова. */
    function write(k, data) {
      for (;;) { try { localStorage.setItem(k, data); return; } catch (e) { const old = copies(); if (!old.length) throw e; localStorage.removeItem(old[old.length - 1].id); } }
    }
    return { locked: function () { return lock; }, copies: copies, parse: parse, write: write };
  })();
