# Setups: design (agreed 2026-12-14)

An Electron app in `C:\setups`. It saves your real project setups as editable **parts**, combines them into **presets**, and creates new project folders from any mix of parts.

## Core model
- **Parts library**: `templates/parts/<category>/<part>/` holds the part's files and a `part.json` (name, category, description, files, placeholders).
- **Presets**: `templates/presets/<name>.json` are named lists of parts.
- **Applying a part**: the app copies its files and fills in `{{projectName}}`, `{{port}}`, `{{protoPort}}`, `{{dbName}}` and `{{domain}}` with a plain string replace. No template engine, and no Claude calls.
- **Global skills** (smart-ship, apply-mcp, tdd, prototype…) are listed and linked in CLAUDE.md, not copied. Only project-local skills are copied.
- **Harvester**: one piece of code harvests the three source projects at the start and later saves any project as a preset. It matches files to known parts, makes new parts for the leftovers, and shows a review list before saving.
- **Own copy**: apply-workspace templates are copied once into `templates/`. The app never touches skill folders, and existing projects are never synced afterwards.

## Secret filter (never broken)
- The harvester never opens `.env*`, `.dev.vars`, `settings.local.json` or token files, not even to read key names.
- Each Deploy part carries a hand-written `.dev.vars.example` with keys taken from `wrangler.toml` and empty values.
- CLAUDE.local.md is harvested only as the model-routing part. The filter still scans it, and the file stays gitignored.

## Categories and parts
- **Platform**:
  - Web: Hono Worker + Vue 3 + Vite, served through `[assets]`, D1 as `DB`, Vitest with the workers pool, a hello page and 1 test.
  - Desktop: stripped Zeus `app/` (electron-vite + React + electron-builder).
  - Mobile: PWA on by default. Optional Capacitor (Android), Expo (`create-expo-app`) and Flutter (`flutter create`, skipped when the SDK is missing).
- **MDs**: CLAUDE.md (capped at about 4k chars), README, SETUP-NOTES, decisions as one file each, wiki/, GLOSSARY, CLAUDE.local.md (model routing).
- **Git**: init, .gitignore/.gitattributes, one local first commit, no remote. CI options: "typecheck + test" (default) or "CI + deploy" (based on loan-system's deploy.yml).
- **Localhost**:
  - `.claude/launch.json`.
  - Port registry, seeded from existing projects' launch.json files (8787/8790/8791/8798 are taken). New projects get the next free pair from 8800: one app port, one prototype port.
  - No Laragon vhost.
- **Deploy**: Cloudflare config only (wrangler.toml, D1, migrations/0001_init.sql, .dev.vars.example). Ends on a "Deploy later" card with the commands to run, and makes no cloud calls.
- **UI**: Moneyger theme tokens and fonts (read from its CSS during the build), Lucide icons, Moneyger sidebar shell, optional Tailwind.
- **Skills**: links to global skills, a per-project run skill, and New from blank.
- **Hooks**:
  - block-secrets (PreToolUse, on)
  - tests-on-stop (off)
  - Lean wiki-context (SessionStart)
  - No format-on-edit.
- **Agents**: Haiku Explore and extractor, a Sonnet reviewer used on demand.
- **Artifacts**: prototype gallery (money-manager `prototypes/shared/` kit, `three-kit.js` only when "3D" is ticked, http.server launch config). `docs/setup.html` shows the frozen card flow with applied parts, ports and deploy commands. No publishing to claude.ai.
- **Agent token-saving**:
  - Lean Senior (below).
  - Block reads of node_modules/dist/.wrangler/coverage/lock files.
  - Per-preset allowlist of safe commands, with no deploy or push.

## Lean Senior (replaces the Senior + Orchestrator flow and model-routing)
1. **Wiki**: the SessionStart hook prints at most 1,500 chars (page list, open decision titles, last 3 log lines). Decisions are one file each, and agents grep instead of reading whole pages.
2. **One session, no Orchestrator**: groups are a checklist in `wiki/groups/<name>.md`.
3. **Model**: Sonnet at medium effort by default. You switch to Opus with `/model` only when you decide to. No opusplan, no checklist.
4. **Tests**: the targeted test once per step, the full suite once per group.
5. **Review on demand**: `/review` runs a Sonnet reviewer on the diff only, with an `--opus` flag you can choose to add.
6. **Wiki update**: once per group, at the close, by the main session.
7. **Approval**: one OK on the plan, then it runs. It stops only after 2 failed fix attempts or on a decision only you can make.
8. **Rotation**: log.md and failures.md keep the last 20 entries, older ones go to `wiki/archive/`, and a finished group page shrinks to 5 lines.
- On by default for Web and Desktop, off for Prototype and Blank. Every point is an editable part.

## Presets shipped
1. Web app (Worker + Vue + D1, PWA, Lean Senior, basic CI)
2. Desktop app (electron-vite + React, Lean Senior)
3. Prototype (kit, gallery, launch config)
4. Blank (CLAUDE.md and git)

## App
- **Stack**: plain HTML/CSS/JS renderer, Electron as the only dependency, run with `npm start`, no installer.
- **Look**: Moneyger (dark navy, starfield, amber-accent sidebar, rounded stat cards). Light theme in Settings.
- **Views**: Dashboard, New project, Presets, Parts, Settings.
  - **Dashboard**: stat cards for projects created, presets, parts, ports in use and last created, plus a list of projects (click to reopen a flow).
  - **New project**: choose a preset or pick parts → project details → **preview** (file tree, context budget meter, edit any file just for this project) → write → card flow.
  - **Parts/Presets**: plain monospace editor that refuses `.json` that doesn't parse, a form for hooks, plus New and Duplicate.
  - **Settings** (`settings.json`): default parent folder (`C:\`), first port (8800), npm install on by default, theme.
- **Context budget meter**: chars/4 for CLAUDE.md, hook output, and skill and agent descriptions. Amber above 2k tokens, red above 4k, with each part's cost shown.
- **Card flow**: 2D cards with 3-flow's CSS:
  - Cards use `rise` (0.7s, 70ms stagger, `cubic-bezier(.2,.8,.2,1)`).
  - Links grow in over 900ms (1600ms on first open), with dots moving along them while a step runs.
  - View Transitions: 0.35s out, 0.55s in. Reduced motion is respected. No three.js.
  - States: pending, running, done, failed.
- **Failures**: the card turns red with Retry or Skip, and later cards keep going where they can. Delete folder is offered only if this run created the folder, and only after you confirm.
- **Safety**: the app never writes into a folder that isn't empty without asking. The last card runs `npm install`, which you can turn off.
- **Data**: `templates/`, `registry.json` (projects and ports), `settings.json`.

## Output
- **Tests** (`node --test`): folder-writer, secret filter, placeholder fill, budget meter.
- **Docs**: README on adding a part or preset.
- **Done when**: you can pick parts, choose an empty folder, watch the flow finish, and open a folder where `npm run dev` runs.
- **Ship**: `git init`, a private GitHub repo `setups`, then smart-ship. Merge only with your OK.
