# Setup notes: {{title}}

| What | Value |
|---|---|
| App port (local) | {{port}} |
| Prototype port | {{protoPort}} |
| Worker name | `{{projectName}}` |
| D1 database | `{{dbName}}` |
| Domain | {{domain}} |

## One-time Cloudflare setup
1. Log in. A stray `CLOUDFLARE_API_TOKEN` environment variable overrides the login, so clear it first:
   ```powershell
   Remove-Item Env:CLOUDFLARE_API_TOKEN -ErrorAction SilentlyContinue
   npx wrangler login
   npx wrangler whoami
   ```
   In bash, put `env -u CLOUDFLARE_API_TOKEN` in front of each wrangler command instead.
2. Create the database and paste the `database_id` it prints into `wrangler.toml` (it is not a secret):
   ```powershell
   npx wrangler d1 create {{dbName}}
   ```
3. Secrets:
   - Production: `npx wrangler secret put <NAME>` once per secret. Wrangler asks for the value, so it never lands in a file.
   - Local: copy `.dev.vars.example` to `.dev.vars` (git-ignored) and fill it in.
   - Local-only switches (like skipping login) go in `.dev.vars` only, never in `wrangler.toml`.

## Run locally
```powershell
npm run db:migrate
npm run dev
```
Open http://localhost:{{port}}.

## Each deploy
```powershell
npm test
npm run db:migrate:remote   # only when there are new migrations
npm run deploy
```
Live at `https://{{projectName}}.<account-subdomain>.workers.dev` (or {{domain}} once it is routed).

## Query the live database
```powershell
npx wrangler d1 execute {{dbName}} --remote --command "SELECT name FROM sqlite_master WHERE type = 'table'"
```
