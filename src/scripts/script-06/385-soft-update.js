  // AZ_SOFT_UPDATE_BEGIN
  (function () {
    const current = window.__AZEROT_RUNNING_BUILD__;
    if (!/^[a-f0-9]{64}$/.test(current || '')) return;
    let available = null, checking = false, saving = false, message = '';
    const panel = document.createElement('aside');
    panel.id = 'az-update-notice';
    panel.hidden = true;
    panel.setAttribute('aria-label', 'Обновление игры');
    panel.style.cssText = 'position:fixed;right:10px;top:calc(10px + env(safe-area-inset-top,0px));z-index:90;max-width:min(340px,calc(100vw - 20px));padding:10px;background:var(--panel);color:var(--ink);border:1px solid var(--gold);border-radius:6px;box-shadow:0 3px 12px #0005';
    const label = document.createElement('p'), button = document.createElement('button');
    label.setAttribute('role', 'status');
    label.style.cssText = 'margin:0 0 6px;font-size:13px';
    button.type = 'button'; button.className = 'btn'; button.textContent = 'Обновить';
    panel.append(label, button); document.body.append(panel);
    function safe() {
      return !!S.hero && !S.walk && !S.amb && !S.pick && !tavBusy && !run && !playing
        && $('battle').hidden && $('create').hidden && $('select').hidden && !$('world').hidden
        && !document.querySelector('dialog[open], .qsheet:not([hidden]), #pop:not([hidden])');
    }
    function render() {
      panel.hidden = !available;
      button.disabled = saving || checking || !safe();
      const text = message || (safe() ? 'Доступно обновление. Прогресс будет сохранён.' : 'Доступно обновление. Завершите текущее действие.');
      if (label.textContent !== text) label.textContent = text;
    }
    async function check() {
      if (checking || document.hidden) return false;
      checking = true; render();
      const abort = new AbortController(), timeout = setTimeout(() => abort.abort(), 8000);
      try {
        const response = await fetch(new URL('version.json', location.href).href, {cache:'no-store', credentials:'same-origin', signal:abort.signal});
        if (!response.ok) return false;
        const version = await response.json();
        if (!/^[a-f0-9]{64}$/.test(version.build || '')) return false;
        available = version.build === current ? null : version.build;
        return true;
      } catch (_) { return false; }
      finally { clearTimeout(timeout); checking = false; render(); }
    }
    async function apply() {
      if (saving || checking || !available || !safe()) { render(); return false; }
      message = '';
      if (!await check()) { message = 'Не удалось проверить версию. Попробуйте позже.'; render(); return false; }
      if (!available || !safe()) { render(); return false; }
      saving = true; render();
      try {
        if (save() !== true) throw new Error('Save failed');
        if (!safe()) { saving = false; render(); return false; }
        const target = new URL(location.href);
        target.searchParams.set('azerot-update', available);
        location.replace(target.href);
        return true;
      } catch (_) {
        saving = false; message = 'Не удалось сохранить прогресс. Обновление отменено.'; render(); return false;
      }
    }
    button.onclick = apply;
    document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
    window.addEventListener('focus', check);
    setInterval(check, 60000);
    setInterval(() => { if (available) render(); }, 1000);
    check();
  })();
  // AZ_SOFT_UPDATE_END

