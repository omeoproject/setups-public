// SessionStart hook: a tiny wiki summary (hard cap 1500 chars). Sessions grep the wiki for the rest.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const MAX = 1500;
const wiki = join(process.env.CLAUDE_PROJECT_DIR || process.cwd(), 'wiki');
const read = (f) => { try { return readFileSync(join(wiki, f), 'utf8'); } catch { return ''; } };
const list = (d) => { try { return readdirSync(join(wiki, d)).filter((f) => f.endsWith('.md') && f !== 'TEMPLATE.md'); } catch { return []; } };

const pages = list('.');
if (pages.length) {
  const open = list('decisions')
    .map((f) => read(`decisions/${f}`))
    .filter((t) => /^[-*\s]*Status:\s*open\s*$/im.test(t))
    .map((t) => (t.match(/^#\s+(.+)$/m)?.[1] ?? '?').trim());
  const log = read('log.md').split(/\r?\n/).filter((l) => /^(#+\s*\[?)?\d{4}-\d\d-\d\d/.test(l)).slice(-3); // dated entries only
  const text = [
    `Wiki pages (grep, don't read whole pages): ${pages.join(', ')}`,
    `Open decisions: ${open.length ? open.join(' | ') : 'none'}`,
    log.length ? `Last log lines:\n${log.join('\n')}` : '',
  ].filter(Boolean).join('\n');
  process.stdout.write(text.slice(0, MAX));
}
