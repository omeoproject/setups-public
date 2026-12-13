// Shared helpers for the prototypes: icons, staggered rise, view transitions, toasts, tooltip, tilt.
const P = {
  home: '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  cal: '<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M3 9h18M8 2v4M16 2v4"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  bell: '<path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10 21h4"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
  back: '<path d="M15 18l-6-6 6-6"/>',
  x: '<path d="M18 6L6 18M6 6l12 12"/>',
  left: '<path d="M15 18l-6-6 6-6"/>',
  right: '<path d="M9 18l6-6-6-6"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  play: '<path d="M7 4l13 8-13 8z"/>',
};
export const icon = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${P[n] ?? ''}</svg>`;
export const $ = (s, el = document) => el.querySelector(s);
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Re-run the staggered rise animation on the glass panels inside `root`. */
export function stagger(root) {
  [...root.querySelectorAll('.glass, [data-rise]')].forEach((el, i) => {
    el.style.setProperty('--i', i);
    el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
  });
}
/** Swap content with the View Transitions API when available. */
export function morph(fn) {
  if (!document.startViewTransition || reduced || document.hidden) return fn();
  const t = document.startViewTransition(fn);
  t.ready.catch(() => {}); // aborted transitions still run fn; just skip the animation
}

/** Short message at the bottom. `html` must already be escaped; `undo` adds an Undo button. */
export function toast(html, undo) {
  let box = $('.toasts');
  if (!box) { box = document.createElement('div'); box.className = 'toasts'; box.setAttribute('aria-live', 'polite'); document.body.append(box); }
  const el = document.createElement('div');
  el.className = 'toast glass';
  el.innerHTML = `<span class="ok">✓</span><span>${html}</span>${undo ? '<button class="btn sm">Undo</button>' : ''}`;
  box.append(el);
  const close = () => { el.classList.add('out'); setTimeout(() => el.remove(), 350); };
  el.querySelector('button')?.addEventListener('click', () => { undo(); close(); }, { once: true });
  setTimeout(close, 5000);
}

let tipEl;
export const tip = {
  show(html, x, y) {
    if (!tipEl) { tipEl = document.createElement('div'); tipEl.className = 'tip glass'; document.body.append(tipEl); }
    tipEl.innerHTML = html;
    tipEl.style.left = `${Math.min(x, innerWidth - 240)}px`;
    tipEl.style.top = `${Math.min(y, innerHeight - 120)}px`;
    tipEl.classList.add('on');
  },
  hide() { tipEl?.classList.remove('on'); },
};

/** Elements with [data-tilt] lean towards the pointer. */
export function tilt() {
  if (reduced) return;
  addEventListener('pointermove', (e) => {
    const el = e.target.closest?.('[data-tilt]');
    document.querySelectorAll('[data-tilt].tilting').forEach((o) => { if (o !== el) { o.classList.remove('tilting'); o.style.transform = ''; } });
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    el.classList.add('tilting');
    el.style.transform = `perspective(900px) rotateX(${-y * 8}deg) rotateY(${x * 10}deg) translateY(-2px)`;
  });
}
