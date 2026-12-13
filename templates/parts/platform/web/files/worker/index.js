import { Hono } from 'hono';

const app = new Hono();

app.get('/api/health', (c) => c.json({ ok: true }));
app.all('/api/*', (c) => c.json({ error: 'not found' }, 404));
// Everything else is the built Vue app (wrangler.toml [assets], binding ASSETS).
app.all('*', (c) => c.env.ASSETS.fetch(c.req.raw));

export default app;
