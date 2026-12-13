import { env } from 'cloudflare:workers';
import { expect, it } from 'vitest';
import app from '../worker/index.js';

it('GET /api/health says ok', async () => {
  const res = await app.request('/api/health', {}, env);
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ ok: true });
});
