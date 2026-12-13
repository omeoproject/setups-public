// Reads and edits templates/parts and templates/presets (plain files, see templates/SPEC.md).
const fs = require('fs');
const path = require('path');
const { assertSafe } = require('./secrets');

const CATEGORIES = ['platform', 'mds', 'git', 'localhost', 'deploy', 'ui', 'skills', 'hooks', 'agents', 'artifacts', 'tokens'];
const LABELS = {
  platform: 'Platform', mds: "MD's", git: 'Git', localhost: 'Localhost', deploy: 'Deployments', ui: 'UI',
  skills: 'Skills', hooks: 'Hooks', agents: 'Agents', artifacts: 'Artifacts', tokens: 'Agent token-saving',
};
const BINARY = /\.(png|jpe?g|gif|webp|ico|woff2?|ttf|otf|zip|pdf)$/i;

function walk(dir, base = dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walk(full, base, out);
    else out.push(path.relative(base, full).replace(/\\/g, '/'));
  }
  return out;
}

function readJson(file) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); }
  catch (e) { throw new Error(`${file}: ${e.message}`); }
}

function loadLibrary(root) {
  const parts = {};
  const errors = [];
  for (const cat of CATEGORIES) {
    const catDir = path.join(root, 'parts', cat);
    if (!fs.existsSync(catDir)) continue;
    for (const e of fs.readdirSync(catDir, { withFileTypes: true })) {
      if (!e.isDirectory()) continue;
      const dir = path.join(catDir, e.name);
      const id = `${cat}/${e.name}`;
      try {
        const meta = readJson(path.join(dir, 'part.json'));
        parts[id] = { id, category: cat, dir, meta, files: walk(path.join(dir, 'files')) };
      } catch (err) { errors.push(err.message); }
    }
  }
  const presets = {};
  const pDir = path.join(root, 'presets');
  if (fs.existsSync(pDir)) {
    for (const f of fs.readdirSync(pDir).filter((f) => f.endsWith('.json'))) {
      try { presets[f.slice(0, -5)] = { id: f.slice(0, -5), ...readJson(path.join(pDir, f)) }; }
      catch (err) { errors.push(err.message); }
    }
  }
  return { root, parts, presets, errors };
}

// Keeps every edit inside the part's own folder.
function insidePart(lib, partId, rel) {
  const part = lib.parts[partId];
  if (!part) throw new Error(`Unknown part ${partId}`);
  const full = path.resolve(part.dir, rel);
  if (!full.startsWith(path.resolve(part.dir) + path.sep)) throw new Error(`Path escapes part: ${rel}`);
  return full;
}

function readPartFile(lib, partId, rel) {
  const full = insidePart(lib, partId, rel);
  return BINARY.test(rel) ? null : fs.readFileSync(full, 'utf8');
}

function writePartFile(lib, partId, rel, text) {
  if (rel.endsWith('.json')) JSON.parse(text); // refuse JSON that does not parse
  assertSafe(rel, text);
  const full = insidePart(lib, partId, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, text);
}

function deletePartFile(lib, partId, rel) {
  if (rel === 'part.json') throw new Error('part.json cannot be deleted');
  fs.rmSync(insidePart(lib, partId, rel), { force: true });
}

function newPart(root, category, slug, meta) {
  if (!CATEGORIES.includes(category)) throw new Error(`Unknown category ${category}`);
  if (!/^[a-z0-9][a-z0-9-]*$/.test(slug)) throw new Error('Part id: lowercase letters, numbers and dashes');
  const dir = path.join(root, 'parts', category, slug);
  if (fs.existsSync(dir)) throw new Error(`Part ${category}/${slug} already exists`);
  fs.mkdirSync(path.join(dir, 'files'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'part.json'), JSON.stringify(meta, null, 2) + '\n');
  return `${category}/${slug}`;
}

function duplicatePart(lib, partId, slug) {
  const src = lib.parts[partId];
  if (!src) throw new Error(`Unknown part ${partId}`);
  const id = newPart(lib.root, src.category, slug, { ...src.meta, name: `${src.meta.name} (copy)` });
  fs.cpSync(path.join(src.dir, 'files'), path.join(lib.root, 'parts', id, 'files'), { recursive: true });
  return id;
}

function savePreset(root, id, preset) {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(id)) throw new Error('Preset id: lowercase letters, numbers and dashes');
  const dir = path.join(root, 'presets');
  fs.mkdirSync(dir, { recursive: true });
  const { id: _drop, ...body } = preset;
  fs.writeFileSync(path.join(dir, `${id}.json`), JSON.stringify(body, null, 2) + '\n');
}

module.exports = {
  CATEGORIES, LABELS, BINARY, walk, loadLibrary, readPartFile, writePartFile, deletePartFile, newPart, duplicatePart, savePreset,
};
