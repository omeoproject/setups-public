// Always-on context estimate: what Claude loads every session in the new project. tokens ~= chars / 4.
const AMBER = 2000;
const RED = 4000;

// Agents, skills and commands load their frontmatter description, not the whole file.
const DESCRIBED = /^\.claude\/(agents\/[^/]+\.md|skills\/[^/]+\/SKILL\.md|commands\/[^/]+\.md)$/;
const ALWAYS = ['CLAUDE.md', 'CLAUDE.local.md'];

function frontmatterChars(text) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
  if (!m) return Math.min(text.length, 200);
  const keep = m[1].split(/\r?\n/).filter((l) => /^(name|description):/.test(l));
  return keep.join('\n').length;
}

function estimateBudget(plan) {
  const perPart = {};
  const add = (id, n) => { perPart[id] = (perPart[id] || 0) + n; };
  let mds = 0; let hooks = 0; let descriptions = 0;

  for (const rel of ALWAYS) {
    const f = plan.files.get(rel);
    if (!f) continue;
    mds += f.content.length;
    // Credit each appended block to its part; the base file to whoever wrote it.
    const meta = (id) => plan.metas[id] || {};
    let credited = 0;
    for (const id of f.appendedFrom || []) {
      const n = String((meta(id).append || {})[rel] || '').length;
      add(id, n); credited += n;
    }
    add(f.from, Math.max(0, f.content.length - credited));
  }
  for (const id of plan.ids) {
    const n = Number(plan.metas[id].hookOutputChars) || 0;
    if (n) { hooks += n; add(id, n); }
  }
  for (const [rel, f] of plan.files) {
    if (!DESCRIBED.test(rel) || typeof f.content !== 'string') continue;
    const n = frontmatterChars(f.content);
    descriptions += n; add(f.from, n);
  }
  const chars = mds + hooks + descriptions;
  const tokens = Math.ceil(chars / 4);
  const perPartTokens = Object.fromEntries(Object.entries(perPart).map(([k, v]) => [k, Math.ceil(v / 4)]));
  return { chars, tokens, mds, hooks, descriptions, perPart: perPartTokens, level: tokens > RED ? 'red' : tokens > AMBER ? 'amber' : 'ok' };
}

module.exports = { estimateBudget, AMBER, RED };
