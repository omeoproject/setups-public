// Writes a plan into a folder and runs its steps. Never writes into a non-empty folder unless told to.
const fs = require('fs');
const path = require('path');
const { spawn, spawnSync } = require('child_process');
const { assertSafe } = require('./secrets');

function isEmptyDir(dir) {
  return !fs.existsSync(dir) || fs.readdirSync(dir).length === 0;
}

function writePlan(target, plan, { allowNonEmpty = false } = {}) {
  const blocking = plan.problems.filter((p) => p.level === 'block');
  if (blocking.length) throw new Error(blocking.map((p) => p.text).join('\n'));
  const root = path.resolve(target);
  if (!isEmptyDir(root) && !allowNonEmpty) {
    const err = new Error(`${root} is not empty`);
    err.code = 'NOT_EMPTY';
    throw err;
  }
  const createdFolder = !fs.existsSync(root);
  fs.mkdirSync(root, { recursive: true });
  let written = 0;
  for (const [rel, f] of plan.files) {
    const full = path.resolve(root, rel);
    if (!full.startsWith(root + path.sep)) throw new Error(`Refused path outside the project: ${rel}`);
    assertSafe(rel, typeof f.content === 'string' ? f.content : '');
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, f.content);
    written++;
  }
  return { createdFolder, written };
}

function hasCommand(bin) {
  if (!bin) return true;
  const r = spawnSync(process.platform === 'win32' ? 'where' : 'which', [bin], { stdio: 'ignore', shell: false });
  return r.status === 0;
}

/** Runs one step; onLine gets output lines. Resolves { code, skipped, tail }. */
function runStep(step, cwd, onLine = () => {}) {
  if (!hasCommand(step.needs)) return Promise.resolve({ code: 0, skipped: `${step.needs} not found on PATH`, tail: '' });
  return new Promise((resolve) => {
    const child = spawn(step.run, { cwd, shell: true, windowsHide: true });
    const tail = [];
    const feed = (buf) => String(buf).split(/\r?\n/).filter(Boolean).forEach((l) => { tail.push(l); if (tail.length > 40) tail.shift(); onLine(l); });
    child.stdout.on('data', feed);
    child.stderr.on('data', feed);
    child.on('error', (e) => resolve({ code: 1, tail: e.message }));
    child.on('close', (code) => resolve({ code: code ?? 1, tail: tail.join('\n') }));
  });
}

module.exports = { writePlan, runStep, hasCommand, isEmptyDir };
