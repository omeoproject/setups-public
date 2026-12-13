// Reads an existing project's setup files and turns them into parts + a preset (always after a review list).
const fs = require('fs');
const path = require('path');
const { walk, newPart, savePreset, BINARY } = require('./library');
const { isSecretPath, looksLikeSecret } = require('./secrets');
const { kebab } = require('./placeholders');

const SKIP_DIRS = /(^|\/)(node_modules|\.git|dist|build|out|coverage|\.wrangler|\.scratch|worktrees|\.claude\/worktrees)(\/|$)/;
const SETUP_FILES = [
  /^CLAUDE(\.local)?\.md$/, /^(README|SETUP-NOTES|GLOSSARY)\.md$/i, /^\.claude\//, /^wiki\//, /^docs\/decisions\//,
  /^\.github\//, /^wrangler\.toml$/, /^migrations\/0001[^/]*\.sql$/, /^(vite|vitest)\.config\.[cm]?[jt]s$/,
  /^prototypes\/(index\.html|shared\/)/, /^\.git(ignore|attributes)$/, /^tsconfig\.json$/,
];
const SKIP_FILES = /(\.state\.json|senior-flow\.(off|on))$/;
const MAX_BYTES = 512 * 1024;

function guessCategory(rel) {
  if (rel.startsWith('.claude/hooks/')) return 'hooks';
  if (rel.startsWith('.claude/agents/') || rel.startsWith('.claude/commands/')) return 'agents';
  if (rel.startsWith('.claude/skills/')) return 'skills';
  if (rel === '.claude/launch.json') return 'localhost';
  if (rel.startsWith('.claude/') || rel === 'CLAUDE.local.md') return 'tokens';
  if (rel.startsWith('.github/') || rel.startsWith('.git')) return 'git';
  if (rel === 'wrangler.toml' || rel.startsWith('migrations/')) return 'deploy';
  if (rel.startsWith('prototypes/')) return 'artifacts';
  if (rel.endsWith('.md')) return 'mds';
  return 'platform';
}

function projectNameOf(dir) {
  try { return JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8')).name || path.basename(dir); }
  catch { return path.basename(dir); }
}

// shortcut: only the project name becomes a placeholder; ports/db names stay literal until edited in the Parts view.
function toTemplate(text, name) {
  if (!name || name.length < 3) return text;
  return text.split(name).join('{{projectName}}');
}

function harvest(projectDir, lib) {
  const name = projectNameOf(projectDir);
  const known = {}; // rel -> partId (first part that ships this path)
  for (const p of Object.values(lib.parts)) for (const rel of p.files) if (!known[rel]) known[rel] = p.id;

  const files = [];
  for (const rel of walk(projectDir)) {
    if (SKIP_DIRS.test(rel) || SKIP_FILES.test(rel) || !SETUP_FILES.some((re) => re.test(rel))) continue;
    const item = { rel, category: guessCategory(rel), part: known[rel] || null };
    if (isSecretPath(rel)) { files.push({ ...item, status: 'secret' }); continue; } // never opened
    const full = path.join(projectDir, rel);
    if (fs.statSync(full).size > MAX_BYTES || BINARY.test(rel)) { files.push({ ...item, status: 'skipped' }); continue; }
    const text = fs.readFileSync(full, 'utf8');
    if (looksLikeSecret(text)) { files.push({ ...item, status: 'secret' }); continue; }
    let status = 'new';
    if (item.part) {
      const partText = fs.readFileSync(path.join(lib.parts[item.part].dir, 'files', rel), 'utf8');
      status = partText === toTemplate(text, name) ? 'same' : 'changed';
    }
    files.push({ ...item, status });
  }
  return { projectDir, name, files };
}

/** Saves the ticked files: 'same' files reuse their part, the rest become new parts, then one preset lists them. */
function saveHarvest(lib, result, picked, presetId, presetName) {
  const slug = kebab(presetId);
  const chosen = result.files.filter((f) => picked.includes(f.rel) && f.status !== 'secret' && f.status !== 'skipped');
  const parts = [...new Set(chosen.filter((f) => f.status === 'same').map((f) => f.part))];
  const byCat = {};
  for (const f of chosen.filter((f) => f.status !== 'same')) (byCat[f.category] = byCat[f.category] || []).push(f);
  for (const [cat, list] of Object.entries(byCat)) {
    const id = newPart(lib.root, cat, `${slug}-${cat}`, { name: `${presetName}: ${cat}`, description: `Saved from ${result.name}` });
    for (const f of list) {
      const text = toTemplate(fs.readFileSync(path.join(result.projectDir, f.rel), 'utf8'), result.name);
      const dest = path.join(lib.root, 'parts', id, 'files', f.rel);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, text);
    }
    parts.push(id); // listed after reused parts, so changed files override them
  }
  savePreset(lib.root, slug, { name: presetName, description: `Saved from ${result.projectDir}`, parts });
  return { presetId: slug, parts };
}

module.exports = { harvest, saveHarvest, guessCategory, toTemplate };
