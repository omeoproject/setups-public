const test = require('node:test');
const assert = require('node:assert');
const pkg = require('../package.json');

test('package points Electron at the electron-vite build output', () => {
  assert.strictEqual(pkg.main, 'out/main/index.js');
});
