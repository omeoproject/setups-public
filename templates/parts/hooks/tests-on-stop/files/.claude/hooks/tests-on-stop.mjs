// Stop hook: runs `npm test`; on failure prints the last 30 lines and exits 2 so Claude keeps working.
import { spawnSync } from 'node:child_process';

let raw = '';
process.stdin.on('data', (d) => (raw += d));
process.stdin.on('end', () => {
  let input = {};
  try { input = JSON.parse(raw); } catch {}
  if (input.stop_hook_active) process.exit(0); // already sent back once: never loop
  const r = spawnSync('npm test --silent', {
    cwd: process.env.CLAUDE_PROJECT_DIR || process.cwd(), encoding: 'utf8', shell: true,
  });
  if (r.status === 0) process.exit(0);
  const tail = `${r.stdout ?? ''}${r.stderr ?? ''}`.trimEnd().split('\n').slice(-30).join('\n');
  process.stderr.write(`npm test failed. Fix it before stopping:\n${tail}\n`);
  process.exit(2);
});
