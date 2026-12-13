const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { HELP, HELP_SECTIONS, TOUR } = require('../src/renderer/help');
const { loadLibrary } = require('../src/core/library');

const APP = fs.readFileSync(path.join(__dirname, '..', 'src', 'renderer', 'app.js'), 'utf8');

test('every "?" button in the app points at written help', () => {
  const ids = [...APP.matchAll(/hb\('([\w.]+)'\)/g)].map((m) => m[1]);
  assert.ok(ids.length > 30, `expected many help buttons, found ${ids.length}`);
  for (const id of ids) assert.ok(HELP[id], `missing help text for ${id}`);
  // View titles use hb(`view.<id>`) for every view that has help.
  for (const view of ['dashboard', 'new', 'flow', 'presets', 'parts', 'settings']) assert.ok(HELP[`view.${view}`], `missing view.${view}`);
});

test('help entries are complete and filed under a known section', () => {
  const sections = new Set(HELP_SECTIONS.map(([id]) => id));
  for (const [id, e] of Object.entries(HELP)) {
    assert.ok(sections.has(e.section), `${id} has unknown section ${e.section}`);
    assert.ok(e.title && e.body && e.body.length >= 40, `${id} needs a title and a real explanation`);
  }
});

test('every part has its own help text', () => {
  const lib = loadLibrary(path.join(__dirname, '..', 'templates'));
  const parts = Object.values(lib.parts);
  assert.deepStrictEqual(lib.errors, []);
  assert.ok(parts.length >= 35);
  for (const p of parts) assert.ok(typeof p.meta.help === 'string' && p.meta.help.length >= 150, `${p.id} needs "help"`);
});

test('tour steps name a real view and say something', () => {
  const views = new Set(['dashboard', 'new', 'flow', 'presets', 'parts', 'settings', 'help']);
  for (const [i, s] of TOUR.entries()) {
    assert.ok(views.has(s.view), `step ${i + 1} view ${s.view}`);
    assert.ok(s.title && s.text, `step ${i + 1} text`);
    if (s.sel && s.sel.startsWith('#')) assert.ok(APP.includes(`id="${s.sel.slice(1)}"`), `step ${i + 1} target ${s.sel} not in app.js`);
  }
});
