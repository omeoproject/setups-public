// Electron main process: owns the filesystem; the renderer only talks through preload.js.
const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const fs = require('fs');
const path = require('path');
const lib = require('./src/core/library');
const { buildPlan } = require('./src/core/plan');
const { writePlan, runStep, isEmptyDir } = require('./src/core/writer');
const reg = require('./src/core/registry');
const { harvest, saveHarvest } = require('./src/core/harvester');
const { defaultValues } = require('./src/core/placeholders');

const ROOT = __dirname;
const TEMPLATES = path.join(ROOT, 'templates');
let win;
let lastPlan = null; // the plan the preview shows; run:start writes exactly this
let run = null; // { target, createdFolder, cards, steps }

const library = () => lib.loadLibrary(TEMPLATES);

function seedPortsOnce() {
  const r = reg.loadRegistry(ROOT);
  if (r.seeded) return;
  const dirs = [];
  for (const parent of ['C:\\laragon\\www', 'C:\\main-system']) {
    if (!fs.existsSync(parent)) continue;
    dirs.push(parent);
    for (const e of fs.readdirSync(parent, { withFileTypes: true })) if (e.isDirectory()) dirs.push(path.join(parent, e.name));
  }
  r.reservedPorts = [...new Set([...r.reservedPorts, ...reg.portsFromLaunchFiles(dirs)])].sort((a, b) => a - b);
  r.seeded = true;
  reg.saveRegistry(ROOT, r);
}

function summary() {
  const l = library();
  const parts = Object.values(l.parts).map((p) => ({ id: p.id, category: p.category, files: p.files, ...p.meta }));
  return {
    settings: reg.loadSettings(ROOT), registry: reg.loadRegistry(ROOT),
    categories: lib.CATEGORIES, labels: lib.LABELS, parts, presets: Object.values(l.presets), errors: l.errors,
  };
}

function serializePlan(plan, target) {
  const files = [...plan.files].map(([p, f]) => ({
    path: p, from: f.from, overridden: f.overridden, edited: !!f.edited, mergedFrom: f.mergedFrom || [], appendedFrom: f.appendedFrom || [],
    binary: typeof f.content !== 'string', size: f.content.length,
  })).sort((a, b) => a.path.localeCompare(b.path));
  return {
    target, targetEmpty: isEmptyDir(target), values: plan.values, ids: plan.ids, files,
    steps: plan.steps.map(({ key, label, run: cmd, phase, needs, from, default: d }) => ({ key, label, run: cmd, phase, needs, from, default: d })),
    notes: plan.notes, problems: plan.problems, budget: plan.budget,
  };
}

function send(ev) { if (win && !win.isDestroyed()) win.webContents.send('run:event', ev); }

function setCard(key, patch) {
  const card = run.cards.find((c) => c.key === key);
  Object.assign(card, patch);
  send({ type: 'card', card });
  saveRunToRegistry();
}

function saveRunToRegistry() {
  const r = reg.loadRegistry(ROOT);
  const p = r.projects.find((x) => x.path === run.target);
  if (p) {
    p.cards = run.cards.map(({ log, ...c }) => c);
    p.status = run.cards.some((c) => c.state === 'failed') ? 'failed' : run.cards.every((c) => ['done', 'skipped'].includes(c.state)) ? 'done' : 'running';
    reg.saveRegistry(ROOT, r);
  }
}

async function runCard(key) {
  const step = run.steps.find((s) => s.key === key);
  setCard(key, { state: 'running', detail: step.run });
  const res = await runStep(step, run.target, (line) => send({ type: 'log', key, line }));
  if (res.skipped) setCard(key, { state: 'skipped', detail: res.skipped });
  else setCard(key, res.code === 0 ? { state: 'done', detail: step.run } : { state: 'failed', detail: res.tail.split('\n').slice(-8).join('\n') });
}

function handle(channel, fn) {
  ipcMain.handle(channel, async (_e, ...args) => {
    try { return { ok: true, value: await fn(...args) }; }
    catch (err) { return { ok: false, error: err.message, code: err.code }; }
  });
}

handle('app:state', () => summary());
handle('settings:save', (s) => reg.saveSettings(ROOT, s));
handle('lib:read', (partId, rel) => lib.readPartFile(library(), partId, rel));
handle('lib:write', (partId, rel, text) => lib.writePartFile(library(), partId, rel, text));
handle('lib:delete', (partId, rel) => lib.deletePartFile(library(), partId, rel));
handle('lib:newPart', (category, slug, meta) => lib.newPart(TEMPLATES, category, slug, meta));
handle('lib:duplicate', (partId, slug) => lib.duplicatePart(library(), partId, slug));
handle('lib:savePreset', (id, preset) => lib.savePreset(TEMPLATES, id, preset));

handle('ports:next', () => reg.nextFreePair(reg.loadRegistry(ROOT), reg.loadSettings(ROOT).firstPort));

handle('plan:build', ({ parts, values, target, overrides }) => {
  const v = { ...defaultValues(values.title || 'new-project', { port: values.port, protoPort: values.protoPort }), ...values };
  lastPlan = buildPlan(library(), parts, v, overrides || {});
  return serializePlan(lastPlan, target);
});
handle('plan:file', (rel) => {
  const f = lastPlan && lastPlan.files.get(rel);
  if (!f) throw new Error(`No file ${rel} in the preview`);
  return typeof f.content === 'string' ? f.content : null;
});

handle('dialog:folder', async (defaultPath) => {
  const r = await dialog.showOpenDialog(win, { defaultPath, properties: ['openDirectory', 'createDirectory'] });
  return r.canceled ? null : r.filePaths[0];
});
handle('shell:open', (p) => shell.openPath(p));

handle('run:start', async ({ target, allowNonEmpty, steps: enabled, preset }) => {
  if (!lastPlan) throw new Error('Build the preview first');
  const { createdFolder } = writePlan(target, lastPlan, { allowNonEmpty });
  const v = lastPlan.values;
  const steps = lastPlan.steps.filter((s) => enabled.includes(s.key));
  run = { target, createdFolder, steps, cards: [] };
  run.cards.push({ key: 'write', label: 'Write files', state: 'done', detail: `${lastPlan.files.size} files` });
  for (const s of steps) run.cards.push({ key: s.key, label: s.label, state: 'pending', detail: s.run, from: s.from });
  if (lastPlan.notes.length) run.cards.push({ key: 'later', label: 'Deploy later', state: 'done', detail: lastPlan.notes.map((n) => n.text).join('\n\n') });

  const r = reg.loadRegistry(ROOT);
  r.projects = r.projects.filter((p) => p.path !== target);
  r.projects.unshift({ title: v.title, name: v.projectName, path: target, port: v.port, protoPort: v.protoPort, preset, parts: lastPlan.ids, created: new Date().toISOString(), status: 'running' });
  reg.saveRegistry(ROOT, r);
  saveRunToRegistry();
  send({ type: 'start', cards: run.cards, target, createdFolder });

  // Failed cards don't stop the rest; the user can Retry or Skip them afterwards.
  for (const s of steps) await runCard(s.key);
  send({ type: 'end' });
  return { createdFolder };
});
handle('run:retry', async (key) => { await runCard(key); send({ type: 'end' }); });
handle('run:skip', (key) => setCard(key, { state: 'skipped', detail: 'Skipped by you' }));
handle('run:deleteFolder', async () => {
  if (!run || !run.createdFolder) throw new Error('Only a folder this run created can be deleted');
  const { response } = await dialog.showMessageBox(win, {
    type: 'warning', buttons: ['Cancel', 'Delete folder'], defaultId: 0, cancelId: 0,
    message: `Delete ${run.target}?`, detail: 'This removes the folder and everything in it. It cannot be undone.',
  });
  if (response !== 1) return false;
  fs.rmSync(run.target, { recursive: true, force: true });
  const r = reg.loadRegistry(ROOT);
  r.projects = r.projects.filter((p) => p.path !== run.target);
  reg.saveRegistry(ROOT, r);
  run = null;
  return true;
});

handle('harvest:scan', (dir) => harvest(dir, library()));
handle('harvest:save', ({ result, picked, presetId, presetName }) => saveHarvest(library(), result, picked, presetId, presetName));

app.whenReady().then(() => {
  seedPortsOnce();
  win = new BrowserWindow({
    width: 1400, height: 880, minWidth: 980, minHeight: 640, backgroundColor: '#07061a', title: 'Setups',
    autoHideMenuBar: true,
    webPreferences: { preload: path.join(ROOT, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  win.loadFile(path.join(ROOT, 'src', 'renderer', 'index.html'));
});
app.on('window-all-closed', () => app.quit());
