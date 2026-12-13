// Setups renderer: plain JS, one state object, views re-render on change.
const S = { state: null, view: 'dashboard', np: null, flow: null, part: null, file: null };
const call = (ch, ...a) => window.api.call(ch, ...a);
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ICON = {
  dashboard: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  new: '<path d="M12 5v14M5 12h14"/>',
  flow: '<path d="M3 6h4l4 6-4 6H3"/><path d="M11 12h10"/><path d="m17 8 4 4-4 4"/>',
  presets: '<path d="M12 2 2 7l10 5 10-5-10-5Z"/><path d="m2 17 10 5 10-5"/><path d="m2 12 10 5 10-5"/>',
  parts: '<path d="M19.4 11H18V7a1 1 0 0 0-1-1h-4V4.6a2 2 0 1 0-4 0V6H5a1 1 0 0 0-1 1v3.4h1.4a2 2 0 1 1 0 4H4V18a1 1 0 0 0 1 1h3.4v-1.4a2 2 0 1 1 4 0V19H17a1 1 0 0 0 1-1v-4h1.4a2 2 0 1 0 0-4Z"/>',
  settings: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
  help: '<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
};
const svg = (name) => `<svg viewBox="0 0 24 24">${ICON[name]}</svg>`;
const NAV_MAIN = [['dashboard', 'Dashboard'], ['new', 'New project'], ['flow', 'Flow']];
const NAV_LIB = [['presets', 'Presets'], ['parts', 'Parts'], ['settings', 'Settings'], ['help', 'Help']];
// "?" buttons: hb(id) for app features (help.js), hbp(partId) for a part's own "help".
const hb = (id) => `<button type="button" class="help-btn" data-help="${esc(id)}" aria-label="Help: ${esc((HELP[id] || {}).title || id)}" aria-expanded="false">?</button>`;
const hbp = (id) => `<button type="button" class="help-btn" data-help-part="${esc(id)}" aria-label="Help: ${esc((partById(id) || {}).name || id)}" aria-expanded="false">?</button>`;
const HOOK_EVENTS = ['PreToolUse', 'PostToolUse', 'SessionStart', 'Stop', 'SubagentStop', 'UserPromptSubmit', 'Notification', 'PreCompact'];

function toast(msg, err = false) {
  const t = document.createElement('div');
  t.className = `toast${err ? ' err' : ''}`;
  t.textContent = msg;
  $('#toasts').append(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 400); }, err ? 6000 : 3000);
}
async function safe(fn) { try { return await fn(); } catch (e) { toast(e.message, true); return undefined; } }
const PRESET_ORDER = ['web', 'desktop', 'prototype', 'blank'];
const rank = (id) => (PRESET_ORDER.includes(id) ? PRESET_ORDER.indexOf(id) : 99);
async function reload() {
  S.state = await call('app:state');
  S.state.presets.sort((a, b) => rank(a.id) - rank(b.id) || a.name.localeCompare(b.name));
}
function partById(id) { return S.state.parts.find((p) => p.id === id); }

function go(view) {
  const swap = () => { S.view = view; render(); };
  if (document.startViewTransition && view !== S.view) document.startViewTransition(swap); else swap();
}

function render() {
  const nav = (list) => list.map(([id, label]) => `<a class="${S.view === id ? 'on' : ''}" data-go="${id}">${svg(id)}${label}</a>`).join('');
  $('#nav-main').innerHTML = nav(NAV_MAIN);
  $('#nav-lib').innerHTML = nav(NAV_LIB);
  $('#page-title').innerHTML = `${esc([...NAV_MAIN, ...NAV_LIB].find(([id]) => id === S.view)[1])} ${HELP[`view.${S.view}`] ? hb(`view.${S.view}`) : ''}`;
  closeHelp();
  $('#side-foot').textContent = `${S.state.parts.length} parts · ${S.state.presets.length} presets`;
  document.documentElement.dataset.theme = S.state.settings.theme;
  const v = $('#view');
  ({ dashboard, new: newProject, flow, presets, parts, settings, help: helpView })[S.view](v);
  if (S.state.errors.length && !S.warned) S.warned = true, toast(`Some templates did not load:\n${S.state.errors.join('\n')}`, true);
}
const rise = (i) => `data-rise style="--i:${i}"`;

/* Dashboard */
function dashboard(v) {
  const reg = S.state.registry;
  const used = new Set(reg.reservedPorts);
  reg.projects.forEach((p) => { if (p.port) used.add(p.port); if (p.protoPort) used.add(p.protoPort); });
  const last = reg.projects[0];
  const tiles = [
    ['Projects created', reg.projects.length], ['Presets', S.state.presets.length], ['Parts', S.state.parts.length],
    ['Ports in use', used.size], ['Last created', last ? esc(last.title) : '—'],
  ];
  v.innerHTML = `
    <div class="tiles">${tiles.map(([k, n], i) => `<div class="tile" ${rise(i)}><span>${k} ${i === 0 ? hb('dash.tiles') : ''}</span><strong class="ellipsis">${n}</strong></div>`).join('')}</div>
    <div class="card" id="dash-projects" ${rise(5)}>
      <div class="row"><h2>Projects ${hb('dash.projects')}</h2><span class="spacer"></span><button class="primary" data-go="new">${svg('new')} New project</button></div>
      ${reg.projects.length ? `<ul class="list">${reg.projects.map((p, i) => `
        <li class="click" data-open="${i}">
          <div class="ellipsis" style="flex:1"><b>${esc(p.title)}</b><div class="muted small ellipsis">${esc(p.path)}</div></div>
          <span class="muted small">:${esc(p.port)} · :${esc(p.protoPort)}</span>
          <span class="badge ${esc(p.status)}">${esc(p.status)}</span>
          <button class="small" data-folder="${i}">Open folder</button>
        </li>`).join('')}</ul>` : '<div class="empty">No projects yet. Make your first one with New project.</div>'}
    </div>`;
  $$('[data-open]', v).forEach((el) => el.addEventListener('click', (e) => {
    const p = reg.projects[+el.dataset.open];
    if (e.target.closest('.help-btn')) return;
    if (e.target.closest('[data-folder]')) return safe(() => call('shell:open', p.path));
    S.flow = { cards: p.cards || [], target: p.path, title: p.title, live: false, createdFolder: false, logs: {}, first: false };
    go('flow');
  }));
}

/* New project */
function startNp(presetId) {
  const preset = S.state.presets.find((p) => p.id === presetId) || S.state.presets[0];
  const prev = S.np || {};
  S.np = {
    preset: preset ? preset.id : null,
    parts: new Set(preset ? preset.parts : []),
    title: prev.title || '', parent: prev.parent || S.state.settings.parentFolder,
    port: prev.port, protoPort: prev.protoPort, dbName: '', domain: '', overrides: {}, steps: null, plan: null, showAll: prev.showAll || false,
  };
}
const targetOf = (np) => {
  const name = (np.title || 'new-project').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'new-project';
  return np.parent.replace(/[\\/]+$/, '') + '\\' + name;
};

let planTimer;
function schedulePlan() { clearTimeout(planTimer); planTimer = setTimeout(buildPlan, 220); }
async function buildPlan() {
  const np = S.np;
  if (!np.port) Object.assign(np, await call('ports:next'));
  const values = { title: np.title || 'new-project', port: np.port, protoPort: np.protoPort };
  if (np.dbName) values.dbName = np.dbName;
  if (np.domain) values.domain = np.domain;
  const plan = await safe(() => call('plan:build', { parts: [...np.parts], values, target: targetOf(np), overrides: np.overrides }));
  if (!plan) return;
  np.plan = plan;
  if (!np.steps || np.stepsFor !== plan.steps.map((s) => s.key).join()) {
    np.steps = new Set(plan.steps.filter((s) => (/^npm (install|ci)\b/.test(s.run) ? S.state.settings.npmInstall : s.default !== false)).map((s) => s.key));
    np.stepsFor = plan.steps.map((s) => s.key).join();
  }
  if (S.view === 'new') renderPreview();
}

function newProject(v) {
  if (!S.np) startNp('web');
  const np = S.np;
  const preset = S.state.presets.find((p) => p.id === np.preset);
  const shown = (p) => np.showAll || !preset || np.parts.has(p.id) || preset.parts.includes(p.id) || (preset.off || []).includes(p.id);
  v.innerHTML = `
    <div class="row muted small" style="margin-bottom:8px">Preset ${hb('np.presets')}</div>
    <div class="presets">${S.state.presets.map((p, i) => `
      <button class="pick ${p.id === np.preset ? 'on' : ''}" data-preset="${esc(p.id)}" ${rise(i)}><b>${esc(p.name)}</b><span>${esc(p.description || '')}</span></button>`).join('')}
    </div>
    <div class="grid2">
      <div class="card" id="np-parts" ${rise(4)}>
        <div class="row"><h2>Parts ${hb('np.parts')}</h2><span class="spacer"></span><label class="row small muted"><input type="checkbox" id="show-all" ${np.showAll ? 'checked' : ''}> Show every part</label>${hb('np.showAll')}</div>
        ${S.state.categories.map((cat) => {
          const list = S.state.parts.filter((p) => p.category === cat && shown(p));
          if (!list.length) return '';
          return `<div class="cat"><h3>${esc(S.state.labels[cat])}</h3>${list.map((p) => `
            <label class="part"><input type="checkbox" data-part="${esc(p.id)}" ${np.parts.has(p.id) ? 'checked' : ''}>
              <span><b>${esc(p.name)}</b><small>${esc(p.description || '')}</small></span><span class="cost" data-cost="${esc(p.id)}"></span>${hbp(p.id)}</label>`).join('')}</div>`;
        }).join('')}
      </div>
      <div>
        <div class="card" id="np-details" ${rise(5)}>
          <h2>Project details</h2>
          <div class="form">
            <label class="f wide" for="np-title"><span>Name ${hb('np.name')}</span><input id="np-title" placeholder="My new app" value="${esc(np.title)}"></label>
            <label class="f wide" for="np-parent"><span>Parent folder ${hb('np.parent')}</span><span class="row"><input id="np-parent" style="flex:1" value="${esc(np.parent)}"><button id="np-browse">Browse</button></span></label>
            <label class="f" for="np-port"><span>App port ${hb('np.port')}</span><input id="np-port" type="number" value="${esc(np.port ?? '')}"></label>
            <label class="f" for="np-proto"><span>Prototype port ${hb('np.protoPort')}</span><input id="np-proto" type="number" value="${esc(np.protoPort ?? '')}"></label>
            <label class="f" for="np-db"><span>D1 database ${hb('np.db')}</span><input id="np-db" placeholder="same as name" value="${esc(np.dbName)}"></label>
            <label class="f" for="np-domain"><span>Domain ${hb('np.domain')}</span><input id="np-domain" placeholder="name.workers.dev" value="${esc(np.domain)}"></label>
          </div>
          <p class="muted small" id="np-target"></p>
        </div>
        <div id="preview"><div class="card muted">Building preview…</div></div>
      </div>
    </div>`;
  $$('[data-preset]', v).forEach((b) => b.addEventListener('click', () => { startNp(b.dataset.preset); render(); schedulePlan(); }));
  $('#show-all', v).addEventListener('change', (e) => { np.showAll = e.target.checked; render(); renderPreview(); });
  $$('[data-part]', v).forEach((c) => c.addEventListener('change', () => { c.checked ? np.parts.add(c.dataset.part) : np.parts.delete(c.dataset.part); schedulePlan(); }));
  const bind = (id, key, num) => $(id, v).addEventListener('input', (e) => { np[key] = num ? Number(e.target.value) || undefined : e.target.value; schedulePlan(); });
  bind('#np-title', 'title'); bind('#np-parent', 'parent'); bind('#np-port', 'port', true); bind('#np-proto', 'protoPort', true); bind('#np-db', 'dbName'); bind('#np-domain', 'domain');
  $('#np-browse', v).addEventListener('click', async () => {
    const dir = await safe(() => call('dialog:folder', np.parent));
    if (dir) { np.parent = dir; $('#np-parent').value = dir; schedulePlan(); }
  });
  if (np.plan) renderPreview(); else schedulePlan();
}

function renderPreview() {
  const np = S.np; const plan = np.plan; const box = $('#preview');
  if (!box || !plan) return;
  for (const [sel, key] of [['#np-port', 'port'], ['#np-proto', 'protoPort']]) { const el = $(sel); if (el && !el.value && np[key]) el.value = np[key]; }
  $('#np-target').textContent = `Will create ${plan.target}${plan.targetEmpty ? '' : '  (folder is not empty)'}`;
  for (const el of $$('[data-cost]')) {
    const t = plan.budget.perPart[el.dataset.cost];
    el.textContent = t ? `~${t} tok` : '';
  }
  const b = plan.budget;
  const pct = Math.min(100, (b.tokens / 4000) * 100);
  const color = { ok: 'var(--pos)', amber: 'var(--warn)', red: 'var(--neg)' }[b.level];
  const blocks = plan.problems.filter((p) => p.level === 'block');
  box.innerHTML = `
    <div class="tiles">
      <div class="tile ${b.level}" id="np-budget" title=""CLAUDE.md + CLAUDE.local.md ${b.mds} chars · hooks ${b.hooks} · descriptions ${b.descriptions}">
        <span>Always-on context ${hb('np.budget')}</span><strong>~${b.tokens.toLocaleString()} tokens</strong>
        <div class="meter"><i style="width:${pct}%;background:${color}"></i></div>
        <span class="small">${b.level === 'ok' ? 'Lean' : b.level === 'amber' ? 'Over 2k: check the heavy parts' : 'Over 4k: trim before creating'}</span>
      </div>
      <div class="tile"><span>Files</span><strong>${plan.files.length}</strong><span class="small">${plan.ids.length} parts</span></div>
    </div>
    ${blocks.length ? `<div class="card"><h2 class="neg">Fix before creating ${hb('np.problems')}</h2><ul class="list problems">${blocks.map((p) => `<li>${esc(p.text)}</li>`).join('')}</ul></div>` : ''}
    <div class="card" id="np-steps">
      <h2>Steps ${hb('np.steps')}</h2>
      ${plan.steps.length ? plan.steps.map((s) => `<label class="part"><input type="checkbox" data-step="${esc(s.key)}" ${np.steps.has(s.key) ? 'checked' : ''}>
        <span><b>${esc(s.label)}</b><small><code>${esc(s.run)}</code>${s.needs ? ` · needs ${esc(s.needs)}` : ''}</small></span><span class="badge pending">${esc(s.phase)}</span></label>`).join('') : '<p class="muted small">No commands to run, just files.</p>'}
    </div>
    <div class="card" id="np-files">
      <div class="row"><h2>Files ${hb('np.files')}</h2><span class="spacer"></span><span class="muted small">Click a file to check or edit it for this project only</span></div>
      <ul class="list tree">${plan.files.map((f) => `
        <li class="click" data-file="${esc(f.path)}"><code class="ellipsis" style="flex:1">${esc(f.path)}</code>
          ${f.edited ? '<span class="badge running">edited</span>' : ''}
          ${f.overridden.length ? `<span class="badge changed" title="Replaces ${esc(f.overridden.join(', '))}">override</span>` : ''}
          <span class="muted small">${esc(f.from)}</span></li>`).join('')}</ul>
    </div>
    <div class="row end">${hb('np.create')}<button class="primary" id="create" ${blocks.length || !np.title.trim() ? 'disabled' : ''}>Create project</button></div>`;
  $$('[data-step]', box).forEach((c) => c.addEventListener('change', () => { c.checked ? np.steps.add(c.dataset.step) : np.steps.delete(c.dataset.step); }));
  $$('[data-file]', box).forEach((li) => li.addEventListener('click', (e) => { if (!e.target.closest('.help-btn')) openPlanFile(li.dataset.file); }));
  $('#create', box).addEventListener('click', createProject);
}

async function openPlanFile(rel) {
  const text = await safe(() => call('plan:file', rel));
  if (text === undefined) return;
  if (text === null) return toast(`${rel} is a binary file`);
  modal(`<h2><code>${esc(rel)}</code></h2>
    <p class="muted small">Changes here apply to this new project only. To change it for every project, edit the part in Parts.</p>
    <textarea class="code" id="m-text" spellcheck="false">${esc(text)}</textarea>
    <div class="row end"><button data-close>Cancel</button><button class="primary" id="m-save">Use this version</button></div>`, (m, close) => {
    $('#m-save', m).addEventListener('click', () => {
      const val = $('#m-text', m).value;
      if (rel.endsWith('.json')) { try { JSON.parse(val); } catch (e) { return toast(`Not valid JSON: ${e.message}`, true); } }
      S.np.overrides[rel] = val; close(); schedulePlan();
    });
  });
}

async function createProject() {
  const np = S.np; const plan = np.plan;
  let allowNonEmpty = false;
  if (!plan.targetEmpty) {
    allowNonEmpty = await confirmBox(`${plan.target} is not empty`, 'Write into it anyway? Files with the same names will be replaced.', 'Write into it');
    if (!allowNonEmpty) return;
  }
  $('#create').disabled = true;
  safe(() => call('run:start', { target: plan.target, allowNonEmpty, steps: [...np.steps], preset: np.preset }))
    .then(async (r) => { if (!r && S.view === 'new') { $('#create') && ($('#create').disabled = false); } await reload(); if (S.view === 'dashboard') render(); });
}

/* Flow */
const STATE_LABEL = { pending: 'pending', running: 'running', done: 'done', failed: 'failed', skipped: 'skipped' };
function cardHtml(c, i) {
  return `<article class="fcard ${esc(c.state)}" data-card="${esc(c.key)}" ${rise(i)}>
    <div class="head"><b>${esc(c.label)} ${c.key === 'later' ? hb('flow.later') : ''}</b><span class="badge ${esc(c.state)}">${STATE_LABEL[c.state] || esc(c.state)}</span></div>
    ${c.from ? `<span class="muted small">${esc(c.from)}</span>` : ''}
    ${c.detail ? `<pre>${esc(c.detail)}</pre>` : ''}
    ${c.state === 'running' ? `<div class="log ellipsis" data-log>${esc((S.flow.logs || {})[c.key] || 'working…')}</div>` : ''}
    ${c.state === 'failed' && S.flow.live ? `<div class="row"><button class="small" data-retry="${esc(c.key)}">Retry</button><button class="small" data-skip="${esc(c.key)}">Skip</button>${hb('flow.retry')}</div>` : ''}
  </article>`;
}
function linkClass(next) { return next.state === 'running' ? 'live' : next.state === 'pending' ? 'dim' : ''; }

function flow(v) {
  const f = S.flow;
  if (!f) { v.innerHTML = '<div class="empty">No flow yet. Create a project, or open one from the Dashboard.</div>'; return; }
  const grow = f.first ? '1600ms' : '900ms';
  f.first = false;
  const parts = [];
  // Each link travels with the card it leads into, so a wrapped row starts with its link.
  f.cards.forEach((c, i) => {
    const link = i ? `<div class="link ${linkClass(c)}" style="--i:${i};--grow:${grow}" data-link="${esc(c.key)}"><i></i><i></i><i></i></div>` : '';
    parts.push(`<div class="step">${link}${cardHtml(c, i)}</div>`);
  });
  const done = f.cards.length && f.cards.every((c) => ['done', 'skipped', 'failed'].includes(c.state));
  v.innerHTML = `
    <div class="row" style="margin-bottom:8px"><div><div class="muted small">${esc(f.target)}</div><h2 style="margin:2px 0 0">${esc(f.title || '')}</h2></div><span class="spacer"></span>
      ${hb('flow.open')}<button id="fl-open">Open folder</button>
      ${f.live && f.createdFolder ? `${hb('flow.delete')}<button class="danger" id="fl-delete">Delete folder</button>` : ''}
      <button class="primary" data-go="dashboard">Dashboard</button></div>
    <section class="flow" id="flow">${parts.join('')}</section>
    <p class="muted small" id="fl-status">${done ? doneText() : 'Working…'}</p>`;
  bindFlow(v);
  $('#fl-open', v).addEventListener('click', () => safe(() => call('shell:open', f.target)));
  const del = $('#fl-delete', v);
  if (del) del.addEventListener('click', async () => { if (await safe(() => call('run:deleteFolder'))) { toast('Folder deleted'); S.flow = null; await reload(); go('dashboard'); } });
}
function doneText() {
  const cards = S.flow.cards;
  if (cards.some((c) => c.state === 'failed')) return 'Some steps failed: Retry or Skip them.';
  const installed = cards.some((c) => c.state === 'done' && /npm (install|ci)/.test(c.detail || ''));
  return installed ? 'Finished. Open the folder and run <code>npm run dev</code>.' : 'Finished. Open the folder to start working.';
}
function bindFlow(root) {
  $$('[data-retry]', root).forEach((b) => b.addEventListener('click', () => safe(() => call('run:retry', b.dataset.retry))));
  $$('[data-skip]', root).forEach((b) => b.addEventListener('click', () => safe(() => call('run:skip', b.dataset.skip))));
}
function patchCard(card) {
  const f = S.flow;
  const i = f.cards.findIndex((c) => c.key === card.key);
  if (i < 0) return;
  f.cards[i] = card;
  const el = $(`[data-card="${CSS.escape(card.key)}"]`);
  if (!el) return;
  const tmp = document.createElement('div');
  tmp.innerHTML = cardHtml(card, 0);
  const fresh = tmp.firstElementChild;
  fresh.removeAttribute('data-rise'); // no replay of the entrance on updates
  el.replaceWith(fresh);
  bindFlow(fresh);
  const link = $(`[data-link="${CSS.escape(card.key)}"]`);
  if (link) link.className = `link ${linkClass(card)}`;
}

window.api.onRun(async (ev) => {
  if (ev.type === 'start') {
    S.flow = { cards: ev.cards, target: ev.target, title: S.np && S.np.title, live: true, createdFolder: ev.createdFolder, logs: {}, first: true };
    S.np = null;
    await reload();
    go('flow');
  } else if (!S.flow) {
    return;
  } else if (ev.type === 'card') {
    if (S.view === 'flow') patchCard(ev.card); else S.flow.cards = S.flow.cards.map((c) => (c.key === ev.card.key ? ev.card : c));
    const st = $('#fl-status');
    if (st) st.innerHTML = S.flow.cards.some((c) => ['pending', 'running'].includes(c.state)) ? 'Working…' : doneText();
  } else if (ev.type === 'log') {
    S.flow.logs[ev.key] = ev.line;
    const el = $(`[data-card="${CSS.escape(ev.key)}"] [data-log]`);
    if (el) el.textContent = ev.line;
  } else if (ev.type === 'end') {
    await reload();
    const st = $('#fl-status');
    if (st) st.innerHTML = doneText();
  }
});

/* Presets */
function presets(v) {
  v.innerHTML = `
    <div class="row" style="margin-bottom:14px"><span class="spacer"></span>
      ${hb('presets.harvest')}<button id="pr-harvest">Save a project as preset</button>${hb('presets.new')}<button class="primary" id="pr-new">${svg('new')} New preset</button></div>
    <div class="presets">${S.state.presets.map((p, i) => `
      <button class="pick" data-edit="${esc(p.id)}" ${rise(i)}><b>${esc(p.name)}</b><span>${esc(p.description || '')}</span><span>${p.parts.length} parts</span></button>`).join('')}</div>`;
  $$('[data-edit]', v).forEach((b) => b.addEventListener('click', () => editPreset(S.state.presets.find((p) => p.id === b.dataset.edit))));
  $('#pr-new', v).addEventListener('click', () => editPreset(null));
  $('#pr-harvest', v).addEventListener('click', harvestFlow);
}

function editPreset(p) {
  const isNew = !p;
  p = p || { id: '', name: '', description: '', parts: [], off: [] };
  const stateOf = (id) => (p.parts.includes(id) ? 'on' : (p.off || []).includes(id) ? 'off' : '');
  modal(`<h2>${isNew ? 'New preset' : esc(p.name)}</h2>
    <div class="form">
      ${isNew ? '<label class="f">Id<input id="m-id" placeholder="my-preset"></label>' : ''}
      <label class="f">Name<input id="m-name" value="${esc(p.name)}"></label>
      <label class="f wide">Description<input id="m-desc" value="${esc(p.description || '')}"></label>
    </div>
    <p class="muted small">On = ticked when you pick this preset. Shown = listed but unticked. Blank = hidden. ${hb('presets.states')}</p>
    ${S.state.categories.map((cat) => {
      const list = S.state.parts.filter((x) => x.category === cat);
      return list.length ? `<div class="cat"><h3>${esc(S.state.labels[cat])}</h3>${list.map((x) => `
        <div class="part"><span>${hbp(x.id)}</span><span><b>${esc(x.name)}</b><small>${esc(x.id)}</small></span>
          <select data-ps="${esc(x.id)}"><option value="">—</option><option value="on" ${stateOf(x.id) === 'on' ? 'selected' : ''}>On</option><option value="off" ${stateOf(x.id) === 'off' ? 'selected' : ''}>Shown</option></select></div>`).join('')}</div>` : '';
    }).join('')}
    <div class="row end"><button data-close>Cancel</button><button class="primary" id="m-save">Save preset</button></div>`, (m, close) => {
    $('#m-save', m).addEventListener('click', async () => {
      const id = isNew ? $('#m-id', m).value.trim() : p.id;
      const sel = $$('[data-ps]', m);
      const body = { name: $('#m-name', m).value.trim() || id, description: $('#m-desc', m).value.trim(),
        parts: sel.filter((s) => s.value === 'on').map((s) => s.dataset.ps), off: sel.filter((s) => s.value === 'off').map((s) => s.dataset.ps) };
      if (await safe(() => call('lib:savePreset', id, body)) !== undefined) { close(); toast('Preset saved'); await reload(); render(); }
    });
  });
}

async function harvestFlow() {
  const dir = await safe(() => call('dialog:folder', S.state.settings.parentFolder));
  if (!dir) return;
  const r = await safe(() => call('harvest:scan', dir));
  if (!r) return;
  const blocked = (f) => f.status === 'secret' || f.status === 'skipped';
  modal(`<h2>Save ${esc(r.name)} as a preset</h2>
    <p class="muted small">Setup files found. <b>same</b> reuses an existing part; <b>new</b>/<b>changed</b> become new parts. Secret files are never read or saved.</p>
    <div class="form"><label class="f">Preset id<input id="m-id" value="${esc(r.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'))}"></label>
      <label class="f">Name<input id="m-name" value="${esc(r.name)}"></label></div>
    <ul class="list tree" style="max-height:46vh;margin-top:10px">${r.files.map((f) => `
      <li><input type="checkbox" data-h="${esc(f.rel)}" ${blocked(f) ? 'disabled' : 'checked'}>
        <code class="ellipsis" style="flex:1">${esc(f.rel)}</code><span class="muted small">${esc(f.part || f.category)}</span><span class="badge ${esc(f.status)}">${esc(f.status)}</span></li>`).join('') || '<li class="muted">No setup files found.</li>'}</ul>
    <div class="row end"><button data-close>Cancel</button><button class="primary" id="m-save">Save preset</button></div>`, (m, close) => {
    $('#m-save', m).addEventListener('click', async () => {
      const picked = $$('[data-h]:checked', m).map((c) => c.dataset.h);
      const res = await safe(() => call('harvest:save', { result: r, picked, presetId: $('#m-id', m).value.trim(), presetName: $('#m-name', m).value.trim() }));
      if (res) { close(); toast(`Saved preset ${res.presetId} with ${res.parts.length} parts`); await reload(); render(); }
    });
  });
}

/* Parts */
function parts(v) {
  const sel = S.part && partById(S.part);
  v.innerHTML = `
    <div class="editor">
      <div class="card" id="parts-list" style="max-height:calc(100vh - 140px);overflow:auto">
        <div class="row" style="margin-bottom:8px"><h2>Parts</h2><span class="spacer"></span>${hb('parts.new')}<button class="small primary" id="pt-new">New</button></div>
        ${S.state.categories.map((cat) => `<div class="cat"><h3>${esc(S.state.labels[cat])}</h3>
          <ul class="list file-list">${S.state.parts.filter((p) => p.category === cat).map((p) => `<li class="click ${p.id === S.part ? 'on' : ''}" data-pick="${esc(p.id)}">${esc(p.name)}</li>`).join('') || '<li class="muted small">none</li>'}</ul></div>`).join('')}
      </div>
      <div id="pt-body">${sel ? partEditor(sel) : '<div class="card empty">Pick a part to edit its files, or make a new one.</div>'}</div>
    </div>`;
  $$('[data-pick]', v).forEach((li) => li.addEventListener('click', () => { S.part = li.dataset.pick; S.file = 'part.json'; render(); }));
  $('#pt-new', v).addEventListener('click', newPartModal);
  if (sel) bindPartEditor(sel);
}

function partEditor(p) {
  const files = ['part.json', ...p.files.map((f) => `files/${f}`)];
  return `<div class="card">
      <div class="row"><div style="flex:1"><h2 style="margin:0">${esc(p.name)} ${hbp(p.id)}</h2><span class="muted small">${esc(p.id)} · ${esc(p.description || '')}</span></div>
        ${hb('parts.duplicate')}<button class="small" id="pt-dup">Duplicate</button></div>
    </div>
    <div class="editor" style="grid-template-columns:220px 1fr">
      <div class="card"><div class="row muted small" style="margin-bottom:6px">Files ${hb('parts.files')}</div><ul class="list file-list">${files.map((f) => `<li class="click ${f === S.file ? 'on' : ''}" data-f="${esc(f)}" title="${esc(f)}"><code class="ellipsis">${esc(f)}</code></li>`).join('')}</ul>
        <div class="row" style="margin-top:10px"><input id="pt-path" placeholder="files/path/to/file.md" style="flex:1;min-width:0"><button class="small" id="pt-add">Add</button></div></div>
      <div class="card">
        <div class="row" style="margin-bottom:8px"><code style="flex:1">${esc(S.file)}</code>
          ${S.file !== 'part.json' ? '<button class="small danger" id="pt-del">Delete file</button>' : ''}${hb('parts.editor')}<button class="small primary" id="pt-save">Save</button></div>
        <textarea class="code" id="pt-text" spellcheck="false">Loading…</textarea>
      </div>
    </div>
    ${p.category === 'hooks' ? `<div class="card"><h2>Hooks in this part ${hb('parts.hooks')}</h2><div id="pt-hooks"></div>
      <div class="form" style="margin-top:10px">
        <label class="f">Event<select id="hk-event">${HOOK_EVENTS.map((e) => `<option>${e}</option>`).join('')}</select></label>
        <label class="f">Matcher<input id="hk-matcher" placeholder="Edit|Write (tool events only)"></label>
        <label class="f wide">Command<input id="hk-cmd" placeholder='node "$CLAUDE_PROJECT_DIR/.claude/hooks/my-hook.mjs"'></label>
        <label class="f">Timeout (s)<input id="hk-timeout" type="number" value="10"></label>
        <label class="f"><span>&nbsp;</span><button class="primary" id="hk-add">Add hook</button></label>
      </div></div>` : ''}`;
}

async function bindPartEditor(p) {
  const ta = $('#pt-text');
  const text = await safe(() => call('lib:read', p.id, S.file));
  ta.value = text === null ? '(binary file: not editable here)' : text ?? '';
  ta.disabled = text === null;
  $$('[data-f]').forEach((li) => li.addEventListener('click', () => { S.file = li.dataset.f; render(); }));
  $('#pt-save').addEventListener('click', async () => {
    if (await safe(() => call('lib:write', p.id, S.file, ta.value)) !== undefined) { toast('Saved'); await reload(); render(); }
  });
  const del = $('#pt-del');
  if (del) del.addEventListener('click', async () => {
    if (!(await confirmBox(`Delete ${S.file}?`, 'The file is removed from this part.', 'Delete'))) return;
    if (await safe(() => call('lib:delete', p.id, S.file)) !== undefined) { S.file = 'part.json'; await reload(); render(); }
  });
  $('#pt-add').addEventListener('click', async () => {
    let rel = $('#pt-path').value.trim().replace(/\\/g, '/');
    if (!rel) return;
    if (!rel.startsWith('files/')) rel = `files/${rel}`;
    if (await safe(() => call('lib:write', p.id, rel, rel.endsWith('.json') ? '{}\n' : '')) !== undefined) { S.file = rel; await reload(); render(); }
  });
  $('#pt-dup').addEventListener('click', () => modal(`<h2>Duplicate ${esc(p.name)}</h2>
    <label class="f">New id (in ${esc(p.category)})<input id="m-id" value="${esc(p.id.split('/')[1])}-copy"></label>
    <div class="row end" style="margin-top:12px"><button data-close>Cancel</button><button class="primary" id="m-save">Duplicate</button></div>`, (m, close) => {
    $('#m-save', m).addEventListener('click', async () => {
      const id = await safe(() => call('lib:duplicate', p.id, $('#m-id', m).value.trim()));
      if (id) { close(); S.part = id; S.file = 'part.json'; await reload(); render(); }
    });
  }));
  if (p.category === 'hooks') renderHooks(p);
}

async function renderHooks(p) {
  const raw = await safe(() => call('lib:read', p.id, 'part.json'));
  if (raw === undefined) return;
  const meta = JSON.parse(raw);
  const hooks = (((meta.merge || {})['.claude/settings.json'] || {}).hooks) || {};
  const rows = [];
  for (const [ev, groups] of Object.entries(hooks)) groups.forEach((g, gi) => (g.hooks || []).forEach((h) => rows.push({ ev, gi, matcher: g.matcher, cmd: h.command })));
  $('#pt-hooks').innerHTML = rows.length ? `<ul class="list">${rows.map((r, i) => `<li><span class="badge pending">${esc(r.ev)}</span><code class="ellipsis" style="flex:1">${esc(r.matcher ? `[${r.matcher}] ` : '')}${esc(r.cmd)}</code><button class="small danger" data-hrm="${i}">Remove</button></li>`).join('')}</ul>` : '<p class="muted small">No hooks yet.</p>';
  const save = async () => { if (await safe(() => call('lib:write', p.id, 'part.json', JSON.stringify(meta, null, 2) + '\n')) !== undefined) { toast('Hooks saved'); await reload(); render(); } };
  $$('[data-hrm]').forEach((b) => b.addEventListener('click', () => {
    const r = rows[+b.dataset.hrm];
    hooks[r.ev].splice(r.gi, 1);
    if (!hooks[r.ev].length) delete hooks[r.ev];
    save();
  }));
  $('#hk-add').addEventListener('click', () => {
    const ev = $('#hk-event').value; const cmd = $('#hk-cmd').value.trim();
    if (!cmd) return toast('Enter a command', true);
    meta.merge = meta.merge || {};
    const st = (meta.merge['.claude/settings.json'] = meta.merge['.claude/settings.json'] || {});
    st.hooks = st.hooks || {};
    const entry = { hooks: [{ type: 'command', command: cmd, timeout: Number($('#hk-timeout').value) || 10 }] };
    const matcher = $('#hk-matcher').value.trim();
    if (matcher) entry.matcher = matcher;
    (st.hooks[ev] = st.hooks[ev] || []).push(entry);
    save();
  });
}

function newPartModal() {
  modal(`<h2>New part</h2>
    <div class="form">
      <label class="f">Category<select id="m-cat">${S.state.categories.map((c) => `<option value="${c}">${esc(S.state.labels[c])}</option>`).join('')}</select></label>
      <label class="f">Id<input id="m-id" placeholder="my-part"></label>
      <label class="f wide">Name<input id="m-name"></label>
      <label class="f wide">Description<input id="m-desc"></label>
    </div>
    <p class="muted small">Skills: add <code>files/.claude/skills/&lt;name&gt;/SKILL.md</code>. Hooks: add the script under <code>files/.claude/hooks/</code>, then use the hook form.</p>
    <div class="row end"><button data-close>Cancel</button><button class="primary" id="m-save">Create</button></div>`, (m, close) => {
    $('#m-save', m).addEventListener('click', async () => {
      const cat = $('#m-cat', m).value; const name = $('#m-name', m).value.trim();
      const meta = { name: name || $('#m-id', m).value.trim(), description: $('#m-desc', m).value.trim() };
      const id = await safe(() => call('lib:newPart', cat, $('#m-id', m).value.trim(), meta));
      if (!id) return;
      if (cat === 'skills') {
        const slug = id.split('/')[1];
        await safe(() => call('lib:write', id, `files/.claude/skills/${slug}/SKILL.md`, `---\nname: ${slug}\ndescription: ${meta.description || 'One short sentence: when to use this skill.'}\n---\n\n# ${meta.name}\n\nSteps:\n1. \n`));
      }
      close(); S.part = id; S.file = 'part.json'; await reload(); render();
    });
  });
}

/* Settings */
function settings(v) {
  const s = S.state.settings;
  v.innerHTML = `<div class="card" id="settings-card" style="max-width:720px" ${rise(0)}>
    <h2>Settings</h2>
    <div class="form">
      <label class="f wide" for="st-parent"><span>Default parent folder ${hb('set.parent')}</span><span class="row"><input id="st-parent" style="flex:1" value="${esc(s.parentFolder)}"><button id="st-browse">Browse</button></span></label>
      <label class="f" for="st-port"><span>First port ${hb('set.port')}</span><input id="st-port" type="number" value="${esc(s.firstPort)}"></label>
      <label class="f" for="st-theme"><span>Theme ${hb('set.theme')}</span><select id="st-theme"><option value="dark" ${s.theme === 'dark' ? 'selected' : ''}>Dark</option><option value="light" ${s.theme === 'light' ? 'selected' : ''}>Light</option></select></label>
      <div class="f wide row" style="flex-direction:row;align-items:center"><label class="row"><input type="checkbox" id="st-npm" ${s.npmInstall ? 'checked' : ''}> Run npm install by default</label>${hb('set.npm')}</div>
      <div class="f wide row" style="flex-direction:row;align-items:center"><button id="st-tour">Replay the tour</button>${hb('set.tour')}</div>
    </div>
    <p class="muted small">Ports already used by your other projects: ${esc(S.state.registry.reservedPorts.join(', ') || 'none found')}</p>
    <div class="row end"><button class="primary" id="st-save">Save</button></div></div>`;
  $('#st-tour', v).addEventListener('click', () => startTour(0));
  $('#st-browse', v).addEventListener('click', async () => { const d = await safe(() => call('dialog:folder', $('#st-parent').value)); if (d) $('#st-parent').value = d; });
  $('#st-save', v).addEventListener('click', async () => {
    const next = { ...s, parentFolder: $('#st-parent').value.trim() || 'C:\\', firstPort: Number($('#st-port').value), npmInstall: $('#st-npm').checked, theme: $('#st-theme').value };
    if (await safe(() => call('settings:save', next))) { toast('Settings saved'); S.np = null; await reload(); render(); }
  });
}

/* Modal + confirm */
function modal(html, bind, onClose) {
  const back = document.createElement('div');
  back.className = 'backdrop';
  back.innerHTML = `<div class="modal" role="dialog" aria-modal="true">${html}</div>`;
  const close = () => { back.remove(); if (onClose) onClose(); };
  back.addEventListener('click', (e) => { if (e.target === back || e.target.closest('[data-close]')) close(); });
  document.addEventListener('keydown', function onKey(e) { if (e.key === 'Escape') { close(); document.removeEventListener('keydown', onKey); } });
  document.body.append(back);
  bind(back, close);
  const first = $('input, textarea, select', back);
  if (first) first.focus();
}
function confirmBox(title, text, okLabel) {
  return new Promise((resolve) => modal(`<h2>${esc(title)}</h2><p>${esc(text)}</p>
    <div class="row end"><button data-close id="c-no">Cancel</button><button class="primary" id="c-yes">${esc(okLabel)}</button></div>`, (m, close) => {
    $('#c-yes', m).addEventListener('click', () => { resolve(true); close(); });
  }, () => resolve(false)));
}

/* Help: "?" popovers */
const paras = (text) => String(text || '').split(/\n\n+/).map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('');
let helpFrom = null; // the "?" button whose popover is open
function closeHelp() {
  const pop = $('#help-pop');
  if (pop) pop.remove();
  if (helpFrom) { helpFrom.setAttribute('aria-expanded', 'false'); if (document.body.contains(helpFrom)) helpFrom.focus(); }
  helpFrom = null;
}
function partHelp(id) {
  const p = partById(id);
  if (!p) return null;
  const extra = [
    p.requires && p.requires.length ? `Needs: ${p.requires.join(', ')}.` : '',
    p.conflicts && p.conflicts.length ? `Cannot be used with: ${p.conflicts.join(', ')}.` : '',
  ].filter(Boolean).join(' ');
  return { title: p.name, kicker: `${S.state.labels[p.category]} part · ${p.id}`, body: `${p.help || p.description || 'No help yet. Add a "help" field to this part.json in Parts.'}${extra ? `\n\n${extra}` : ''}` };
}
function openHelp(btn) {
  const same = helpFrom === btn;
  closeHelp();
  if (same) return;
  const entry = btn.dataset.helpPart ? partHelp(btn.dataset.helpPart) : HELP[btn.dataset.help];
  if (!entry) return;
  const pop = document.createElement('div');
  pop.id = 'help-pop';
  pop.className = 'help-pop';
  pop.setAttribute('role', 'dialog');
  pop.setAttribute('aria-labelledby', 'help-pop-title');
  pop.tabIndex = -1;
  pop.innerHTML = `<div class="row"><b id="help-pop-title">${esc(entry.title)}</b><span class="spacer"></span><button type="button" class="small" data-help-close aria-label="Close help">Close</button></div>
    ${entry.kicker ? `<div class="muted small">${esc(entry.kicker)}</div>` : ''}<div class="help-body">${paras(entry.body)}</div>`;
  document.body.append(pop);
  const r = btn.getBoundingClientRect();
  const w = pop.offsetWidth; const h = pop.offsetHeight;
  const left = Math.max(10, Math.min(r.left - 20, innerWidth - w - 10));
  const below = r.bottom + 8 + h < innerHeight - 10;
  pop.style.left = `${left}px`;
  pop.style.top = `${Math.min(innerHeight - h - 10, Math.max(10, below ? r.bottom + 8 : r.top - h - 8))}px`;
  helpFrom = btn;
  btn.setAttribute('aria-expanded', 'true');
  pop.focus();
}
document.addEventListener('click', (e) => {
  const btn = e.target.closest('.help-btn');
  if (btn) { e.preventDefault(); e.stopPropagation(); openHelp(btn); return; }
  if (e.target.closest('[data-help-close]') || (helpFrom && !e.target.closest('#help-pop'))) closeHelp();
}, true);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && helpFrom) { e.stopPropagation(); closeHelp(); }
}, true);

/* Help view */
function helpView(v) {
  v.innerHTML = `
    <div class="card" ${rise(0)}>
      <div class="row"><input id="help-q" type="search" placeholder="Search help (for example: port, hook, budget, secret)" style="flex:1" aria-label="Search help">
        <button class="primary" id="help-tour">Take the tour</button></div>
    </div>
    <div id="help-list"></div>`;
  const list = $('#help-list', v);
  const draw = () => {
    const q = $('#help-q', v).value.trim().toLowerCase();
    const hit = (e) => !q || `${e.title} ${e.body}`.toLowerCase().includes(q);
    const blocks = HELP_SECTIONS.map(([sec, label]) => {
      const items = Object.values(HELP).filter((e) => e.section === sec && hit(e));
      return items.length ? `<section class="card"><h2>${esc(label)}</h2>${items.map((e) => `<details class="help-item" ${q ? 'open' : ''}><summary>${esc(e.title)}</summary>${paras(e.body)}</details>`).join('')}</section>` : '';
    });
    const parts = S.state.categories.map((cat) => {
      const items = S.state.parts.filter((p) => p.category === cat).map((p) => partHelp(p.id)).filter(hit);
      return items.length ? `<h3>${esc(S.state.labels[cat])}</h3>${items.map((e) => `<details class="help-item" ${q ? 'open' : ''}><summary>${esc(e.title)}</summary>${paras(e.body)}</details>`).join('')}` : '';
    }).join('');
    if (parts) blocks.push(`<section class="card"><h2>Parts library</h2>${parts}</section>`);
    list.innerHTML = blocks.join('') || '<div class="card empty">Nothing matches. Try another word.</div>';
  };
  $('#help-q', v).addEventListener('input', draw);
  $('#help-tour', v).addEventListener('click', () => startTour(0));
  draw();
}

/* Guided tour */
let tour = null;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
async function waitFor(sel, ms) {
  for (let t = 0; t < ms; t += 100) { const el = $(sel); if (el) return el; await wait(100); }
  return null;
}
function startTour(i = 0) {
  closeHelp();
  $$('.backdrop').forEach((b) => b.remove());
  if (!$('#tour')) {
    const t = document.createElement('div');
    t.id = 'tour';
    t.className = 'tour';
    t.setAttribute('role', 'dialog');
    t.setAttribute('aria-modal', 'true');
    t.setAttribute('aria-labelledby', 'tour-title');
    t.innerHTML = `<div class="tour-spot"></div><div class="tour-card" tabindex="-1">
      <div class="muted small" id="tour-count"></div><h2 id="tour-title"></h2><p id="tour-text"></p>
      <div class="row"><button id="tour-skip">Skip tour</button><span class="spacer"></span><button id="tour-back">Back</button><button class="primary" id="tour-next">Next</button></div></div>`;
    document.body.append(t);
    $('#tour-skip').addEventListener('click', () => endTour());
    $('#tour-back').addEventListener('click', () => stepTour(-1));
    $('#tour-next').addEventListener('click', () => stepTour(1));
  }
  tour = { i, el: null, token: 0 };
  showTourStep();
}
function stepTour(d) {
  if (!tour) return;
  const n = tour.i + d;
  if (n >= TOUR.length) return endTour();
  if (n < 0) return;
  tour.i = n;
  showTourStep();
}
async function showTourStep() {
  const token = ++tour.token;
  const st = TOUR[tour.i];
  const root = $('#tour');
  root.classList.add('moving');
  if (S.view !== st.view) { go(st.view); await wait(reducedMotion() ? 50 : 650); }
  let el = st.sel ? await waitFor(st.sel, 2500) : null;
  if (!tour || token !== tour.token) return; // user moved on meanwhile
  if (el) { el.scrollIntoView({ block: 'center', behavior: reducedMotion() ? 'auto' : 'smooth' }); await wait(reducedMotion() ? 0 : 380); }
  if (!tour || token !== tour.token) return;
  tour.el = el;
  $('#tour-count').textContent = `Step ${tour.i + 1} of ${TOUR.length}`;
  $('#tour-title').textContent = st.title;
  $('#tour-text').textContent = st.text;
  $('#tour-back').disabled = tour.i === 0;
  $('#tour-next').textContent = tour.i === TOUR.length - 1 ? 'Done' : 'Next';
  placeTour();
  root.classList.remove('moving');
  $('#tour-next').focus();
}
function placeTour() {
  if (!tour) return;
  const spot = $('#tour .tour-spot'); const card = $('#tour .tour-card');
  const el = tour.el && document.body.contains(tour.el) ? tour.el : null;
  $('#tour').classList.toggle('center', !el);
  if (!el) { spot.style.cssText = ''; card.style.left = `${(innerWidth - card.offsetWidth) / 2}px`; card.style.top = `${(innerHeight - card.offsetHeight) / 2}px`; return; }
  const r = el.getBoundingClientRect(); const pad = 8;
  const top = Math.max(6, r.top - pad); const bottom = Math.min(innerHeight - 6, r.bottom + pad);
  spot.style.cssText = `left:${r.left - pad}px;top:${top}px;width:${r.width + pad * 2}px;height:${Math.max(30, bottom - top)}px`;
  const cw = card.offsetWidth; const ch = card.offsetHeight;
  let x = r.right + 18; let y = r.top;
  if (x + cw > innerWidth - 12) { x = Math.min(innerWidth - cw - 12, Math.max(12, r.left)); y = bottom + 14; }
  if (y + ch > innerHeight - 12) y = Math.max(12, top - ch - 14);
  if (y < 12) y = 12;
  card.style.left = `${Math.max(12, x)}px`;
  card.style.top = `${y}px`;
}
async function endTour() {
  tour = null;
  const t = $('#tour');
  if (t) t.remove();
  if (!S.state.settings.tourDone) S.state.settings = await safe(() => call('settings:save', { ...S.state.settings, tourDone: true })) || S.state.settings;
}
addEventListener('resize', () => placeTour());
document.addEventListener('keydown', (e) => {
  if (!tour) return;
  if (e.key === 'Escape') { e.preventDefault(); endTour(); }
  else if (e.key === 'ArrowRight') stepTour(1);
  else if (e.key === 'ArrowLeft') stepTour(-1);
});

/* Boot */
document.addEventListener('click', (e) => { const a = e.target.closest('[data-go]'); if (a) { if (a.dataset.go === 'new' && S.view !== 'new') S.np = null; go(a.dataset.go); } });
$('#theme-btn').addEventListener('click', async () => {
  const s = { ...S.state.settings, theme: S.state.settings.theme === 'dark' ? 'light' : 'dark' };
  const go2 = async () => { S.state.settings = await call('settings:save', s); document.documentElement.dataset.theme = s.theme; if (S.view === 'settings') render(); };
  document.startViewTransition ? document.startViewTransition(go2) : go2();
});
$('#today').textContent = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' });
reload().then(() => { render(); if (!S.state.settings.tourDone) startTour(0); }).catch((e) => { document.body.textContent = `Could not start: ${e.message}`; });
