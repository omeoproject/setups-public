const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { loadLibrary, writePartFile, newPart } = require('../src/core/library');
const { buildPlan } = require('../src/core/plan');
const { writePlan } = require('../src/core/writer');
const { isSecretPath, looksLikeSecret } = require('../src/core/secrets');
const { fill } = require('../src/core/placeholders');
const { nextFreePair } = require('../src/core/registry');
const { harvest } = require('../src/core/harvester');

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'setups-test-'));
function put(file, text) { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, text); }

// Two tiny parts: a base and one that merges, appends, overrides and adds a hook budget.
function fixture() {
  const root = tmp();
  const a = path.join(root, 'parts', 'platform', 'base');
  put(path.join(a, 'part.json'), JSON.stringify({
    name: 'Base', description: 'base',
    merge: { 'package.json': { name: '{{projectName}}', scripts: { dev: 'vite --port {{port}}' } }, '.claude/launch.json': { configurations: [{ name: 'app', port: '{{#port}}' }] } },
    append: { 'CLAUDE.md': '# {{title}}\n' },
    steps: [{ label: 'Commit', run: 'echo commit', phase: 'final' }, { label: 'Init', run: 'echo init', phase: 'init' }],
  }));
  put(path.join(a, 'files', 'src', 'App.vue'), '<template>base</template>');
  const b = path.join(root, 'parts', 'tokens', 'lean');
  put(path.join(b, 'part.json'), JSON.stringify({
    name: 'Lean', description: 'lean', requires: ['platform/base'], hookOutputChars: 400,
    merge: { 'package.json': { scripts: { test: 'vitest run' } } },
    append: { 'CLAUDE.md': '## Rules\n- grep the wiki\n' },
  }));
  put(path.join(b, 'files', 'src', 'App.vue'), '<template>lean</template>');
  put(path.join(b, 'files', '.claude', 'agents', 'explore.md'), '---\nname: explore\ndescription: Wide read-only search.\nmodel: haiku\n---\nBody that is not counted.');
  return root;
}
const values = { title: 'My App', projectName: 'my-app', port: 8800, protoPort: 8801, dbName: 'my-app', domain: 'x', today: '2026-12-14' };

test('placeholders fill text and quoted numbers', () => {
  assert.strictEqual(fill('{"port": "{{#port}}", "n": "{{projectName}}"}', values), '{"port": 8800, "n": "my-app"}');
  assert.strictEqual(fill('{{unknown}}', values), '{{unknown}}');
});

test('plan merges JSON, appends text, orders steps, lets later parts override, counts budget', () => {
  const lib = loadLibrary(fixture());
  const plan = buildPlan(lib, ['tokens/lean', 'platform/base'], values);
  assert.deepStrictEqual(plan.problems, []);
  const pkg = JSON.parse(plan.files.get('package.json').content);
  assert.deepStrictEqual(pkg, { name: 'my-app', scripts: { dev: 'vite --port 8800', test: 'vitest run' } });
  assert.strictEqual(JSON.parse(plan.files.get('.claude/launch.json').content).configurations[0].port, 8800);
  assert.strictEqual(plan.files.get('CLAUDE.md').content, '# My App\n\n## Rules\n- grep the wiki\n');
  assert.strictEqual(plan.files.get('src/App.vue').content, '<template>lean</template>');
  assert.deepStrictEqual(plan.files.get('src/App.vue').overridden, ['platform/base']);
  assert.deepStrictEqual(plan.steps.map((s) => s.phase), ['init', 'final']);
  assert.strictEqual(plan.budget.hooks, 400);
  assert.ok(plan.budget.descriptions > 0 && plan.budget.descriptions < 60, 'only name/description lines count');
});

test('plan reports a missing required part', () => {
  const lib = loadLibrary(fixture());
  const plan = buildPlan(lib, ['tokens/lean'], values);
  assert.match(plan.problems[0].text, /needs platform\/base/);
});

test('writer writes into an empty folder and refuses a non-empty one', () => {
  const lib = loadLibrary(fixture());
  const plan = buildPlan(lib, ['platform/base'], values);
  const target = path.join(tmp(), 'new-app');
  const r = writePlan(target, plan);
  assert.strictEqual(r.createdFolder, true);
  assert.strictEqual(fs.readFileSync(path.join(target, 'src', 'App.vue'), 'utf8'), '<template>base</template>');
  assert.throws(() => writePlan(target, plan), (e) => e.code === 'NOT_EMPTY');
  assert.doesNotThrow(() => writePlan(target, plan, { allowNonEmpty: true }));
});

test('writer refuses a plan that would write a secret', () => {
  const lib = loadLibrary(fixture());
  const plan = buildPlan(lib, ['platform/base'], values, { '.dev.vars': 'X=1' });
  assert.ok(plan.problems.some((p) => /secret/i.test(p.text)));
  assert.throws(() => writePlan(path.join(tmp(), 'x'), plan), /secret/i);
});

test('secret filter: names and contents', () => {
  for (const f of ['.env', '.env.local', '.dev.vars', '.claude/settings.local.json', 'id_rsa', 'cert.pem']) assert.ok(isSecretPath(f), f);
  for (const f of ['.dev.vars.example', '.env.example', 'settings.json', 'CLAUDE.local.md']) assert.ok(!isSecretPath(f), f);
  assert.ok(looksLikeSecret('API_TOKEN=abcdefghijklmnopqrstuvwxyz123'));
  assert.ok(looksLikeSecret('-----BEGIN OPENSSH PRIVATE KEY-----'));
  assert.ok(!looksLikeSecret('token: ${{ secrets.CLOUDFLARE_API_TOKEN }}'));
  assert.ok(looksLikeSecret('//registry.npmjs.org/:_authToken=npm_abc123'));
  assert.ok(!looksLikeSecret('legacy-peer-deps=true'), 'a plain .npmrc is fine');
});

test('part editor refuses secrets and broken JSON', () => {
  const root = fixture();
  const lib = loadLibrary(root);
  assert.throws(() => writePartFile(lib, 'platform/base', 'files/.env', 'A=1'), /secret/i);
  assert.throws(() => writePartFile(lib, 'platform/base', 'part.json', '{oops'));
  assert.throws(() => writePartFile(lib, 'platform/base', '../../escape.txt', 'x'), /escapes/);
  assert.throws(() => newPart(root, 'platform', 'Bad Id', {}), /lowercase/);
});

test('harvester never reads secret files and marks reused parts', () => {
  const root = fixture();
  const proj = tmp();
  put(path.join(proj, 'package.json'), JSON.stringify({ name: 'demo' }));
  put(path.join(proj, '.dev.vars'), 'SECRET=should-never-be-read');
  put(path.join(proj, 'CLAUDE.md'), '# demo\n');
  put(path.join(proj, '.claude', 'agents', 'explore.md'), fs.readFileSync(path.join(root, 'parts', 'tokens', 'lean', 'files', '.claude', 'agents', 'explore.md'), 'utf8'));
  put(path.join(proj, 'node_modules', 'x', 'CLAUDE.md'), 'skip');
  const r = harvest(proj, loadLibrary(root));
  const by = Object.fromEntries(r.files.map((f) => [f.rel, f]));
  assert.strictEqual(by['.claude/agents/explore.md'].status, 'same');
  assert.strictEqual(by['CLAUDE.md'].status, 'new');
  assert.ok(!by['.dev.vars'], '.dev.vars is not a setup file and is never listed');
  assert.ok(!Object.keys(by).some((k) => k.startsWith('node_modules')));
});

test('ports: next free pair skips used ports', () => {
  const reg = { reservedPorts: [8800, 8802], projects: [{ port: 8801, protoPort: 8803 }] };
  assert.deepStrictEqual(nextFreePair(reg, 8800), { port: 8804, protoPort: 8805 });
});
