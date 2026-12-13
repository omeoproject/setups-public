<script setup>
import { onMounted, ref } from 'vue';

const status = ref('checking…');
onMounted(async () => {
  try {
    status.value = (await (await fetch('/api/health')).json()).ok ? 'API is up' : 'API answered, not ok';
  } catch {
    status.value = 'API not reachable';
  }
});
</script>

<template>
  <main class="hello">
    <h1>{{title}}</h1>
    <p>Hello. Edit <code>src/App.vue</code> to start.</p>
    <p class="muted">{{ status }}</p>
  </main>
</template>

<style scoped>
.hello { max-width: 640px; margin: 15vh auto; padding: 0 20px; font-family: system-ui, sans-serif; }
.muted { opacity: .7; }
</style>
