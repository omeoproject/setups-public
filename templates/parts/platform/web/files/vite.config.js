import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

// `npm run dev:ui` proxies /api to a running `npm run dev` (port {{port}}).
export default defineConfig({
  plugins: [vue()],
  server: { proxy: { '/api': 'http://localhost:{{port}}' } },
});
