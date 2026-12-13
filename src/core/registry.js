// registry.json (created projects + used ports) and settings.json, both beside templates/.
const fs = require('fs');
const path = require('path');

const DEFAULT_SETTINGS = { parentFolder: 'C:\\', firstPort: 8800, npmInstall: true, theme: 'dark', tourDone: false };

function readJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; }
}
function writeJson(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
}

function loadSettings(root) {
  return { ...DEFAULT_SETTINGS, ...readJson(path.join(root, 'settings.json'), {}) };
}
function saveSettings(root, s) {
  const clean = { ...DEFAULT_SETTINGS, ...s, firstPort: Number(s.firstPort) || DEFAULT_SETTINGS.firstPort };
  writeJson(path.join(root, 'settings.json'), clean);
  return clean;
}

function loadRegistry(root) {
  return { projects: [], reservedPorts: [], ...readJson(path.join(root, 'registry.json'), {}) };
}
function saveRegistry(root, reg) {
  writeJson(path.join(root, 'registry.json'), reg);
}

/** Ports found in other projects' .claude/launch.json files. */
function portsFromLaunchFiles(projectDirs) {
  const ports = new Set();
  for (const dir of projectDirs) {
    const cfg = readJson(path.join(dir, '.claude', 'launch.json'), null);
    for (const c of (cfg && cfg.configurations) || []) if (Number(c.port)) ports.add(Number(c.port));
  }
  return [...ports];
}

function usedPorts(reg) {
  const used = new Set(reg.reservedPorts.map(Number));
  for (const p of reg.projects) { if (p.port) used.add(Number(p.port)); if (p.protoPort) used.add(Number(p.protoPort)); }
  return used;
}

/** Next free app/prototype pair from `start`, skipping anything already used. */
function nextFreePair(reg, start) {
  const used = usedPorts(reg);
  const free = [];
  for (let p = Number(start); free.length < 2 && p < 65535; p++) if (!used.has(p)) free.push(p);
  return { port: free[0], protoPort: free[1] };
}

module.exports = { DEFAULT_SETTINGS, loadSettings, saveSettings, loadRegistry, saveRegistry, portsFromLaunchFiles, usedPorts, nextFreePair };
