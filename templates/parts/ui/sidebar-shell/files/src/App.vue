<script setup>
import { ref } from 'vue';

const nav = [
  { id: 'home', label: 'Dashboard', d: 'M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z' },
  { id: 'list', label: 'Items', d: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01' },
  { id: 'reports', label: 'Reports', d: 'M4 20V10M10 20V4M16 20v-7M22 20H2' },
];
const current = ref('home');
const tiles = [
  { label: 'Today', value: '0' },
  { label: 'This week', value: '0' },
  { label: 'Open', value: '0' },
  { label: 'Done', value: '0' },
];
const toggleTheme = () => {
  const el = document.documentElement;
  el.dataset.theme = el.dataset.theme === 'dark' ? 'light' : 'dark';
};
</script>

<template>
  <div class="shell">
    <aside class="side">
      <div class="brand">
        <div class="logo"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" /></svg></div>
        <div><strong>{{title}}</strong><small>WORKSPACE</small></div>
      </div>
      <div class="side-label">Menu</div>
      <nav>
        <a v-for="n in nav" :key="n.id" href="#" :class="{ on: current === n.id }" @click.prevent="current = n.id">
          <svg viewBox="0 0 24 24"><path :d="n.d" /></svg>{{ n.label }}
        </a>
      </nav>
    </aside>
    <div class="content">
      <header class="top">
        <span class="muted">{{ nav.find((n) => n.id === current).label }}</span>
        <button class="icon-btn" aria-label="Switch theme" @click="toggleTheme">◐</button>
      </header>
      <main>
        <p class="eyebrow">Overview</p>
        <h1 class="hero">Hello</h1>
        <p class="lead muted">Edit <code>src/App.vue</code> to start.</p>
        <div class="tiles">
          <div v-for="(t, i) in tiles" :key="t.label" class="tile" data-rise :style="{ '--i': i }">
            <span>{{ t.label }}</span><strong>{{ t.value }}</strong>
          </div>
        </div>
      </main>
    </div>
  </div>
</template>

<style>
.shell { display: flex; min-height: 100vh; }
.content { flex: 1; min-width: 0; }
.side { width: 250px; flex: none; position: sticky; top: 10px; height: calc(100vh - 20px); margin: 10px 0 10px 10px; padding: 16px 14px; background: var(--surface); border: 1px solid var(--line); border-radius: 16px; display: flex; flex-direction: column; }
.brand { display: flex; align-items: center; gap: 12px; padding: 6px 8px 18px; }
.brand strong { display: block; font-size: 1.15rem; }
.brand small { color: var(--accent); letter-spacing: .18em; font-size: .68rem; font-weight: 700; }
.logo { width: 42px; height: 42px; border-radius: 10px; background: var(--accent); display: grid; place-items: center; }
.logo svg { stroke: #062a22; }
.side-label { font-size: .7rem; letter-spacing: .16em; text-transform: uppercase; color: var(--muted); font-weight: 700; margin: 18px 12px 8px; }
.side nav { display: flex; flex-direction: column; gap: 4px; }
.side nav a { display: flex; align-items: center; gap: 12px; padding: 10px 12px; border-radius: 10px; border: 1px solid transparent; color: var(--muted); font-weight: 500; }
.side nav a:hover { color: var(--text); background: var(--surface-2); }
.side nav a.on { color: var(--accent); background: var(--accent-soft); border-color: color-mix(in srgb, var(--accent) 55%, transparent); font-weight: 600; }
.shell svg { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; flex: none; }
.top { display: flex; justify-content: space-between; align-items: center; padding: 18px 24px 0; }
.icon-btn { width: 38px; height: 38px; padding: 0; border-radius: 50%; display: inline-grid; place-items: center; font-size: 1.2rem; line-height: 1; }
main { max-width: 1500px; margin: 0 auto; padding: 16px 24px 90px; }
.eyebrow { color: var(--accent); font-size: .78rem; font-weight: 700; letter-spacing: .2em; text-transform: uppercase; margin: 24px 0 4px; }
h1.hero { font-size: 2rem; letter-spacing: -.02em; margin: 0 0 4px; }
.lead { margin: 0 0 24px; }
@media (max-width: 760px) {
  .side { position: fixed; inset: auto 0 0 0; width: auto; height: auto; margin: 0; padding: 6px; border-radius: 0; border-width: 1px 0 0; z-index: 5; flex-direction: row; }
  .brand, .side-label { display: none; }
  .side nav { flex-direction: row; flex: auto; justify-content: space-around; gap: 0; }
  .side nav a { flex-direction: column; gap: 2px; padding: 6px 4px; font-size: .68rem; }
}
</style>
