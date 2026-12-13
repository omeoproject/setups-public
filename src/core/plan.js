// Turns selected parts + values into the exact files and steps a new project gets (nothing is written here).
const fs = require('fs');
const path = require('path');
const { CATEGORIES, BINARY } = require('./library');
const { fill } = require('./placeholders');
const { assertSafe } = require('./secrets');
const { estimateBudget } = require('./budget');
const { setupPage } = require('./setupPage');

const PHASES = ['init', 'install', 'final'];

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
function deepMerge(a, b) {
  if (Array.isArray(a) && Array.isArray(b)) {
    const seen = new Set(a.map((x) => JSON.stringify(x)));
    return a.concat(b.filter((x) => !seen.has(JSON.stringify(x))));
  }
  if (isObj(a) && isObj(b)) {
    const out = { ...a };
    for (const k of Object.keys(b)) out[k] = k in a ? deepMerge(a[k], b[k]) : b[k];
    return out;
  }
  return b;
}

function orderParts(lib, ids) {
  return ids
    .filter((id) => lib.parts[id])
    .sort((x, y) => CATEGORIES.indexOf(lib.parts[x].category) - CATEGORIES.indexOf(lib.parts[y].category) || ids.indexOf(x) - ids.indexOf(y));
}

function buildPlan(lib, selected, values, overrides = {}) {
  const problems = [];
  for (const id of selected) if (!lib.parts[id]) problems.push({ level: 'block', text: `Unknown part ${id}` });
  const ids = orderParts(lib, selected);
  const chosen = new Set(ids);

  const files = new Map(); // path -> { content: string|Buffer, from, overridden: [] }
  const merges = new Map(); // path -> [{ from, obj }]
  const appends = new Map(); // path -> [{ from, text }]
  const steps = [];
  const notes = [];
  const metas = {};

  for (const id of ids) {
    const part = lib.parts[id];
    const meta = JSON.parse(fill(fs.readFileSync(path.join(part.dir, 'part.json'), 'utf8'), values));
    metas[id] = meta;
    for (const r of meta.requires || []) if (!chosen.has(r)) problems.push({ level: 'block', text: `${meta.name} needs ${r}` });
    for (const c of meta.conflicts || []) if (chosen.has(c)) problems.push({ level: 'block', text: `${meta.name} conflicts with ${c}` });

    for (const rel of part.files) {
      const full = path.join(part.dir, 'files', rel);
      const content = BINARY.test(rel) ? fs.readFileSync(full) : fill(fs.readFileSync(full, 'utf8'), values);
      const prev = files.get(rel);
      files.set(rel, { content, from: id, overridden: prev ? [...prev.overridden, prev.from] : [] });
    }
    for (const [rel, obj] of Object.entries(meta.merge || {})) merges.set(rel, [...(merges.get(rel) || []), { from: id, obj }]);
    for (const [rel, text] of Object.entries(meta.append || {})) appends.set(rel, [...(appends.get(rel) || []), { from: id, text }]);
    (meta.steps || []).forEach((s, i) => steps.push({ key: `${id}#${i}`, from: id, phase: 'install', default: true, ...s }));
    if (meta.notes) notes.push({ from: id, text: meta.notes });
  }

  for (const [rel, list] of merges) {
    const prev = files.get(rel);
    let base = {};
    if (prev) {
      try { base = JSON.parse(prev.content); } catch { problems.push({ level: 'block', text: `${rel} from ${prev.from} is not valid JSON, cannot merge` }); }
    }
    const merged = list.reduce((acc, m) => deepMerge(acc, m.obj), base);
    files.set(rel, { content: JSON.stringify(merged, null, 2) + '\n', from: prev ? prev.from : list[0].from, overridden: prev ? prev.overridden : [], mergedFrom: list.map((m) => m.from) });
  }
  for (const [rel, list] of appends) {
    const prev = files.get(rel);
    let text = prev ? String(prev.content) : '';
    for (const a of list) text += (text && !text.endsWith('\n') ? '\n' : '') + (text ? '\n' : '') + a.text;
    files.set(rel, { content: text, from: prev ? prev.from : list[0].from, overridden: prev ? prev.overridden : [], appendedFrom: list.map((a) => a.from) });
  }

  steps.sort((a, b) => PHASES.indexOf(a.phase) - PHASES.indexOf(b.phase));

  const plan = { values, ids, files, steps, notes, problems, metas };
  plan.budget = estimateBudget(plan); // setup page shows it; recomputed after per-project edits
  for (const id of ids) {
    if (metas[id].generate === 'setup-page') files.set('docs/setup.html', { content: setupPage(lib, plan), from: id, overridden: [] });
  }
  for (const [rel, text] of Object.entries(overrides)) {
    const prev = files.get(rel);
    files.set(rel, { content: text, from: prev ? prev.from : 'you', overridden: prev ? prev.overridden : [], edited: true });
  }
  for (const [rel, f] of files) {
    try { assertSafe(rel, typeof f.content === 'string' ? f.content : ''); }
    catch (e) { problems.push({ level: 'block', text: e.message }); }
  }
  plan.budget = estimateBudget(plan);
  return plan;
}

module.exports = { buildPlan, deepMerge, PHASES };
