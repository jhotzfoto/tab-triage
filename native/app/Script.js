// Tab Triage app window: guided setup. The native side (ViewController.swift) calls
// TabTriageApp.setup({...}) once and TabTriageApp.state({ enabled }) whenever it re-checks.
(function () {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const post = (msg) => { try { webkit.messageHandlers.controller.postMessage(msg); } catch (e) { /* preview outside the app */ } };
  let enabled = null;
  let installed = '';

  /** "2.10.0" is newer than "2.9.1". */
  function isNewer(a, b) {
    const x = String(a).split('.').map((n) => parseInt(n, 10) || 0);
    const y = String(b).split('.').map((n) => parseInt(n, 10) || 0);
    for (let i = 0; i < Math.max(x.length, y.length); i++) {
      const p = x[i] || 0, q = y[i] || 0;
      if (p !== q) return p > q;
    }
    return false;
  }

  /** Update row: only for copies built from source (the native side sends { source: false } otherwise). */
  function renderUpdate(u) {
    const box = $('#update');
    $('#releases-link').classList.toggle('hidden', !!u.source);
    box.classList.toggle('hidden', !u.source);
    if (!u.source) return;
    const run = $('#update-run');
    const latest = typeof u.latest === 'string' ? u.latest : '';
    const avail = latest && installed && isNewer(latest, installed);
    box.classList.toggle('avail', !!avail);
    $('#update-text').textContent = !latest
      ? "Can't read the source folder's version."
      : avail ? `Version ${latest} is available (you have ${installed}).` : `Up to date (${installed || latest}).`;
    run.textContent = avail ? 'Update now' : 'Rebuild';
    run.disabled = !u.canRun;
    $('#update-note').textContent = u.canRun
      ? 'Opens Terminal: runs the tests, rebuilds from your source folder, then reopens Tab Triage. Safari keeps your settings.'
      : `The source folder isn't on this Mac (${u.folder || 'unknown'}).`;
  }

  function ticked() { return [...document.querySelectorAll('input[data-step]:checked')].map((i) => i.dataset.step); }

  function render() {
    const status = $('#status');
    $('#step-enable').classList.toggle('done', enabled === true);
    status.className = 'status ' + (enabled === true ? 'on' : enabled === false ? 'off' : 'unknown');
    status.textContent = enabled === true ? 'On'
      : enabled === false ? 'Off: tick Tab Triage in the list.'
        : "Safari doesn't see Tab Triage yet. Open Safari once, then check its Extensions list.";
    for (const box of document.querySelectorAll('input[data-step]')) {
      box.closest('.step').classList.toggle('done', box.checked);
    }
    const all = enabled === true && ticked().length === 3;
    $('#ready').classList.toggle('hidden', !all);
  }

  window.TabTriageApp = {
    setup(info) {
      installed = info.version || '';
      $('#version').textContent = info.version ? `Version ${info.version}` + (info.build ? ` (${info.build})` : '') : '';
      $('#unsigned').classList.toggle('hidden', info.signed !== false);
      for (const el of document.querySelectorAll('.sw')) el.textContent = info.settingsWord || 'Settings';
      for (const box of document.querySelectorAll('input[data-step]')) box.checked = (info.steps || []).includes(box.dataset.step);
      render();
    },
    state(s) { enabled = typeof s.enabled === 'boolean' ? s.enabled : null; render(); },
    update(u) { renderUpdate(u || {}); },
    isNewer
  };

  $('#update-check').addEventListener('click', () => {
    $('#update-text').textContent = 'Checking…';
    post({ action: 'check-update' });
  });
  $('#update-run').addEventListener('click', () => {
    $('#update-run').disabled = true;
    $('#update-note').textContent = 'Opening Terminal… Tab Triage quits and reopens when the new version is installed.';
    post({ action: 'run-update' });
  });

  $('#open-settings').addEventListener('click', () => post({ action: 'open-safari-settings' }));
  for (const box of document.querySelectorAll('input[data-step]')) {
    box.addEventListener('change', () => { post({ action: 'save-steps', steps: ticked() }); render(); });
  }
  for (const a of document.querySelectorAll('a[data-url]')) {
    a.addEventListener('click', (e) => { e.preventDefault(); post({ action: 'open-url', url: a.dataset.url }); });
  }
  render();
})();
