import { defineConfig } from 'vitest/config';
import { cloudflareTest } from '@cloudflare/vitest-pool-workers';

export default defineConfig({
  plugins: [
    cloudflareTest({
      main: './worker/index.js',
      miniflare: { compatibilityDate: '2026-08-01' },
    }),
  ],
  test: { include: ['test/**/*.test.js'] },
});
