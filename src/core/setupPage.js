// docs/setup.html: a frozen copy of the setup card flow, safe to open or share later.
const { CATEGORIES, LABELS } = require('./library');

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function setupPage(lib, plan) {
  const v = plan.values;
  const cards = CATEGORIES.map((cat) => {
    const ids = plan.ids.filter((id) => lib.parts[id].category === cat);
    if (!ids.length) return '';
    return `<article class="card"><h3>${esc(LABELS[cat])}</h3><ul>${ids.map((id) => `<li><b>${esc(plan.metas[id].name)}</b><span>${esc(plan.metas[id].description || '')}</span></li>`).join('')}</ul></article>`;
  }).filter(Boolean);
  const notes = plan.notes.map((n) => `<pre>${esc(n.text)}</pre>`).join('');
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(v.title)} · setup</title>
<style>
:root{--bg:#07061a;--text:#eef0ff;--muted:#a3a9d4;--line:rgb(255 255 255/.1);--accent:#ffb547;--ease:cubic-bezier(.2,.8,.2,1)}
body{margin:0;font:15px/1.45 system-ui,sans-serif;color:var(--text);background:radial-gradient(900px 700px at -5% -10%,#12286a,transparent 55%),radial-gradient(1100px 760px at 85% 115%,#45205f,transparent 60%),var(--bg) fixed;padding:32px}
h1{margin:0}.muted{color:var(--muted)}small{color:var(--accent);letter-spacing:.18em;font-weight:700;font-size:.7rem}
.flow{display:flex;flex-wrap:wrap;gap:28px;margin-top:24px}
.card{position:relative;width:250px;padding:16px;border:1px solid var(--line);border-radius:14px;background:linear-gradient(180deg,rgb(255 255 255/.09),rgb(255 255 255/.025));animation:rise .7s var(--ease) both}
.card:not(:last-child)::after{content:'';position:absolute;top:50%;right:-29px;width:28px;height:2px;background:linear-gradient(90deg,var(--accent),transparent)}
.card h3{margin:0 0 8px;font-size:.8rem;letter-spacing:.14em;text-transform:uppercase;color:var(--accent)}
ul{list-style:none;margin:0;padding:0}li{padding:4px 0;border-bottom:1px solid var(--line)}li:last-child{border:0}li span{display:block;color:var(--muted);font-size:.8rem}
pre{white-space:pre-wrap;background:rgb(255 255 255/.06);border:1px solid var(--line);border-radius:10px;padding:12px}
@keyframes rise{from{opacity:0;transform:translateY(18px) scale(.98);filter:blur(8px)}}
@media (prefers-reduced-motion:reduce){.card{animation:none}}
</style></head><body>
<small>SETUP</small><h1>${esc(v.title)}</h1>
<p class="muted">Created ${esc(v.today)} · app port ${esc(v.port)} · prototypes port ${esc(v.protoPort)} · ${plan.ids.length} parts · ~${plan.budget ? plan.budget.tokens : '?'} always-on tokens</p>
<section class="flow">${cards.map((c, i) => c.replace('class="card"', `class="card" style="animation-delay:${i * 70}ms"`)).join('')}</section>
${notes ? `<h2>Deploy later</h2>${notes}` : ''}
</body></html>
`;
}

module.exports = { setupPage, esc };
