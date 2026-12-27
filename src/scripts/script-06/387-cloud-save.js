  /* Облачное сохранение (владелец 2026-12-27: «через Gist, секретный только»): одно сохранение на компьютере и телефоне без своего сервера.
     Включает его только ключ GitHub, который игрок ввёл в «Ещё»; без ключа игра в сеть не ходит. Файл FILE в секретном Gist — тот же, что «Экспорт в файл».
     localStorage[STATE] = { token, id — Gist, rev — его версия, которую это устройство знает, hash — сохранение в этой версии, sent — что отправляли последним, at — когда здесь играли }.
     Правило одно: чужая версия в облаке заменяет здешнее сохранение молча, только если здесь с прошлой сверки ничего не изменилось; иначе спрашиваем. Облако не переписываем, не сверив версию. */
  (function () {
    const API = 'https://api.github.com/gists', FILE = 'azerot-save.json', STATE = 'azeroth-cloud-save', EVERY = 30000;
    const NEW_KEY = 'https://github.com/settings/tokens/new?scopes=gist&description=Azerot';
    let busy = null, asking = null, seen = AZ_BK.current(), told = false, ui = null;
    function read() { try { const o = JSON.parse(localStorage.getItem(STATE)); return o && typeof o.token === 'string' && o.token ? o : null; } catch (e) { return null; } }
    function write(o) { try { if (o) localStorage.setItem(STATE, JSON.stringify(o)); else localStorage.removeItem(STATE); return true; } catch (e) { return false; } }
    function patch(o) { const s = read(); return !!s && write(Object.assign(s, o)); }
    function hash(t) {
      let a = 0xdeadbeef, b = 0x41c6ce57;
      for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
      return t.length + '-' + (a >>> 0).toString(36) + (b >>> 0).toString(36);
    }
    function fail(text, code) { return Object.assign(new Error(text), { say: text, code: code }); }
    async function call(token, path, method, body, last) {
      const abort = new AbortController(), timer = setTimeout(function () { abort.abort(); }, 15000), text = body && JSON.stringify(body);
      let r;
      try {
        r = await fetch(API + path, { method: method || 'GET', cache: 'no-store', credentials: 'omit', signal: abort.signal, body: text, keepalive: !!last && !!text && new Blob([text]).size < 60000,
          headers: Object.assign({ Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + token }, text ? { 'Content-Type': 'application/json' } : {}) });
        if (r.ok) return await r.json();
      } catch (e) { throw fail('Нет связи с GitHub. Отправим, когда появится.', 0); } finally { clearTimeout(timer); }
      if (r.status === 401) throw fail('GitHub не принял ключ: он неверный, удалён или истёк. Создайте новый.', 401);
      if (r.status === 429 || r.status === 403 && (r.headers.get('retry-after') || r.headers.get('x-ratelimit-remaining') === '0')) throw fail('GitHub просит подождать. Попробуем позже.', 429);
      if (r.status === 403 || r.status === 404 && method === 'POST') throw fail('У ключа нет права «gist».', 403);
      throw fail('GitHub ответил ошибкой ' + r.status + '.', r.status);
    }
    function revOf(g) { return String(g.history && g.history[0] && g.history[0].version || g.updated_at || ''); }
    /* Сохранение из Gist: { id, rev, at, data }. Открытый Gist не берём: сохранение — только в секретном. */
    function open(g) {
      if (g.public !== false) throw fail('Этот Gist открыт для всех. Удалите его на GitHub и подключитесь снова.', 1);
      const f = g.files && g.files[FILE]; if (!f) throw fail('В Gist нет файла сохранения.', 404);
      if (f.truncated) throw fail('Сохранение в облаке слишком большое.', 1);
      const p = AZ_BK.parse(f.content || ''); if (!p) throw fail('Файл в облаке не читается. Здесь ничего не изменено.', 1);
      const o = JSON.parse(f.content);
      return { id: g.id, rev: revOf(g), at: o.exportedAt || g.updated_at, data: typeof o.data === 'string' ? o.data : p.data };
    }
    async function find(token) {
      for (let page = 1; page <= 10; page++) {
        const list = await call(token, '?per_page=100&page=' + page), g = list.find(function (x) { return x.public === false && x.files && x.files[FILE]; });
        if (g) return open(await call(token, '/' + g.id));
        if (list.length < 100) return null;
      }
      return null;
    }
    async function push(data, last) {
      const s = read(); if (!s || !patch({ sent: hash(data) })) throw fail('В браузере нет места для сохранения.', 1);
      const body = { files: {} }; body.files[FILE] = { content: AZ_BK.pack(data) };
      if (!s.id) Object.assign(body, { description: 'Azerot: сохранение игры', public: false });
      const g = await call(s.token, s.id ? '/' + s.id : '', s.id ? 'PATCH' : 'POST', body, last);
      patch({ id: g.id, rev: revOf(g), hash: hash(data) });
    }
    /* Взять из облака: страница перезагрузится, прежнее сохранение останется копией «До замены». */
    function take(c) {
      const old = read(); if (!old || !patch({ id: c.id, rev: c.rev, hash: hash(c.data), at: c.at })) throw fail('В браузере нет места для сохранения.', 1);
      if (!AZ_BK.apply(c.data)) { write(old); throw fail('Не удалось записать сохранение.', 1); }
      return 'take';
    }
    function idle() { return $('battle').hidden && $('create').hidden && !run && !playing; }
    async function step(last, first) {
      let s = read(), here = AZ_BK.current(), cloud = null; if (!s) return 'off';
      const has = !!(here && AZ_BK.parse(here));
      if (s.id) try { cloud = open(await call(s.token, '/' + s.id)); } catch (e) { if (e.code !== 404) throw e; patch({ id: '', rev: '', hash: '' }); }
      if (!cloud) cloud = await find(s.token);
      if (AZ_BK.locked() || !read()) return 'off';
      s = read(); here = AZ_BK.current();
      if (!cloud) { if (has) await push(here, last); return 'ok'; }
      if (hash(cloud.data) === s.sent && cloud.rev !== s.rev) { patch({ id: cloud.id, rev: cloud.rev, hash: s.sent }); s = read(); } /* наша отправка, ответа на которую не дождались */
      if (cloud.data === here) { patch({ id: cloud.id, rev: cloud.rev, hash: hash(here) }); return 'ok'; }
      if (cloud.rev === s.rev) { if (has && hash(here) !== s.hash) await push(here, last); return 'ok'; }
      /* В облаке чужая версия. При открытии страницы, до входа в мир, игрок ещё ничего не менял: сверяем и то, с чем страница открылась (игра приводит сохранение в порядок сама). */
      const same = hash(here || '') === s.hash || first && $('world').hidden && hash(AZ_BK.opened() || '') === s.hash;
      if (!has || idle() && same) return take(cloud);
      if (!last) ask(cloud); return 'ask';
    }
    function sync(last, first) {
      if (busy || asking || !read() || AZ_BK.locked()) return busy || Promise.resolve('');
      paint('Сверяем с облаком…');
      busy = step(last, first).then(function (r) { told = false; if (r === 'ok') { patch({ okAt: new Date().toISOString() }); paint(); } else paint(r === 'ask' ? 'Выберите, какое сохранение оставить.' : ''); return r; }, function (e) {
        paint(e.say || 'Не удалось сверить сохранение.');
        if ((e.code === 401 || e.code === 403) && !told) { told = true; tvToast('Облачное сохранение: ' + e.say, 6000); }
        return 'fail';
      }).finally(function () { busy = null; });
      return busy;
    }
    function el(tag, cls, text) { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; }
    function button(id, text, fn) { const b = el('button', 'btn', text); b.type = 'button'; b.id = id; b.onclick = fn; return b; }
    function heroes(data) { try { const o = JSON.parse(data); return (o.chars || [o.hero]).map(function (h) { return String(h.name).slice(0, 12) + ', ' + (Number(h.level) || 1) + ' ур.'; }).join(' · '); } catch (e) { return ''; } }
    function ask(cloud) {
      const d = asking = el('dialog', 'ui-win'), here = AZ_BK.current(), s = read(); d.id = 'az-cloud-ask'; d.setAttribute('aria-labelledby', 'az-cloud-title');
      const title = el('h2', '', 'Какое сохранение оставить?'); title.id = 'az-cloud-title';
      const card = function (name, at, data, id, text, fn) { const c = el('div', 'box'); c.append(el('p', 'sect', name), el('p', '', heroes(data)), el('p', 'hint', at ? AZ_BK.when({ at: at }) : ''), button(id, text, fn)); return c; };
      const status = el('p', 'hint'); status.setAttribute('role', 'status');
      const close = function () { asking = null; d.close(); d.remove(); };
      d.append(title, el('p', 'hint', 'Играли на двух устройствах. Второе сохранение останется копией в «Ещё».'),
        card('Это устройство', s.at, here, 'az-cloud-keep', 'Оставить это', function () {
          /* Копия облака — до отправки; версия облака теперь известна, поэтому следующая сверка отправит здешнее. */
          if (!AZ_BK.put(cloud.data, '', 'cloud') || !patch({ id: cloud.id, rev: cloud.rev, hash: hash(cloud.data) })) { status.textContent = 'В браузере нет места для копии. Ничего не изменено.'; return; }
          close(); sync();
        }),
        card('Облако', cloud.at, cloud.data, 'az-cloud-take', 'Взять из облака', function () { try { save(); take(cloud); close(); } catch (e) { status.textContent = e.say || 'Не удалось.'; } }), status);
      d.addEventListener('cancel', function (ev) { ev.preventDefault(); });
      document.body.append(d); d.showModal();
    }
    async function connect(input) {
      const token = input.value.trim(); if (!/^[\x21-\x7e]{20,300}$/.test(token)) { paint('Вставьте ключ целиком.'); return; }
      input.value = ''; if (S.hero) save();
      if (!write({ token: token })) { paint('В браузере нет места для ключа.'); return; }
      const r = await sync(); if (r === 'fail') { const text = ui.status.textContent; write(null); draw(); paint(text); } else draw();
    }
    function paint(text) {
      if (!ui) return; const s = read();
      ui.status.textContent = text || (s && s.okAt ? 'В облаке: ' + AZ_BK.when({ at: s.okAt }) : '');
    }
    function draw() {
      if (!ui) return; const on = read(); ui.body.replaceChildren(); ui.body.className = 'az-cloud-row';
      if (on) ui.body.append(button('az-cloud-sync', 'Сверить сейчас', function () { if (S.hero) save(); sync(); }), button('az-cloud-off', 'Отключить', function () {
        if (!window.confirm('Отключить облако на этом устройстве?\nКлюч будет стёрт отсюда, сохранение останется и здесь, и в облаке.')) return; write(null); draw(); }));
      else {
        const link = el('a', 'btn', 'Создать ключ'); link.href = NEW_KEY; link.target = '_blank'; link.rel = 'noopener noreferrer';
        const input = el('input'); input.type = 'password'; input.id = 'az-cloud-key'; input.autocomplete = 'off'; input.placeholder = 'Ключ GitHub'; input.setAttribute('aria-label', 'Ключ GitHub');
        ui.body.append(link, input, button('az-cloud-on', 'Подключить', function () { connect(input); }));
      }
      paint();
    }
    function mount() {
      const box = document.getElementById('az-save-backup'); if (!box || ui) return;
      const part = el('div'); part.id = 'az-cloud'; ui = { body: el('div'), status: el('p', 'hint') }; ui.status.id = 'az-cloud-status'; ui.status.setAttribute('role', 'status');
      part.append(el('p', 'sect', 'Облако'), el('p', 'hint', 'Одни герои на всех ваших устройствах: сохранение лежит в вашем секретном Gist на GitHub.'), ui.body, ui.status);
      box.prepend(part); draw();
    }
    function changed() { const d = AZ_BK.current(); if (d === seen) return false; seen = d; if (!document.hidden) patch({ at: new Date().toISOString() }); return true; }
    function start() { mount(); sync(false, true); }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true }); else setTimeout(start, 0);
    document.addEventListener('visibilitychange', function () { if (!read()) return; changed(); const s = read(), d = AZ_BK.current(); if (!document.hidden) sync(); else if (d && hash(d) !== s.hash) sync(true); });
    setInterval(function () { if (!document.hidden && read()) { changed(); const d = AZ_BK.current(); if (d && hash(d) !== read().hash) sync(); } }, EVERY);
  })();
