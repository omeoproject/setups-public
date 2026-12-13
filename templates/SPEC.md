# Parts and presets format

## Part = `templates/parts/<category>/<id>/`
- `part.json`: what the part is and what it contributes (below).
- `files/`: copied into the new project root, keeping the same paths.
  - In text files, `{{placeholders}}` are filled in.
  - Images and fonts are copied as-is.
  - If two parts write the same path, the part applied later wins, and the preview shows the override.

Categories, in the order they are applied: `platform, mds, git, localhost, deploy, ui, skills, hooks, agents, artifacts, tokens`.
Inside one category, parts are applied in the order the preset lists them.

```json
{
  "name": "Cloudflare Workers + D1",
  "description": "One line shown on the part card.",
  "help": "Full explanation shown by the part's ? button and on the Help page: what it writes, when to use it, what it runs, and any cost or risk.",
  "requires": ["platform/web"],
  "conflicts": ["git/ci-test"],
  "merge": {
    "package.json": { "scripts": {}, "dependencies": {}, "devDependencies": {} },
    ".claude/settings.json": { "hooks": {}, "permissions": { "allow": [], "deny": [] } },
    ".claude/launch.json": { "version": "0.0.1", "configurations": [] }
  },
  "append": {
    "CLAUDE.md": "## Section\n- short rules\n",
    ".gitignore": "CLAUDE.local.md\n",
    "wrangler.toml": "\n[[d1_databases]]\n..."
  },
  "steps": [
    { "label": "Install packages", "run": "npm install", "phase": "install", "default": true, "needs": "npm" }
  ],
  "notes": "Text shown on the closing 'Deploy later' card and in docs/setup.html.",
  "hookOutputChars": 1500,
  "generate": "setup-page"
}
```

Every key except `name` and `description` is optional. Give every part a `help` too: the tests check that each part has one.

- **merge** deep-merges JSON into that project file and creates the file if it is missing. Objects merge key by key. Arrays are joined, and exact duplicates are dropped.
- **append** adds text to the end of that project file and creates the file if it is missing.
- **steps** are shell commands run inside the new project folder.
  - Phases run in this order: `init`, then `install`, then `final`. All files are written before any phase starts.
  - `default: false` means the step's toggle starts off.
  - `needs` names a program that must be on PATH. If it is missing, the card is marked skipped.
- **hookOutputChars** is the estimated size of what the part's SessionStart hook prints. The budget meter uses it.
- **generate** names output the app creates itself. The only value so far is `setup-page`, which writes `docs/setup.html`.

## Placeholders
These work in `files/` text, in `part.json` string values, and in `notes`:

| Placeholder | Fills in |
|---|---|
| `{{projectName}}` | folder name (kebab-case) |
| `{{title}}` | display name |
| `{{port}}` | app port |
| `{{protoPort}}` | prototype port |
| `{{dbName}}` | D1 database name |
| `{{domain}}` | domain |
| `{{today}}` | date, YYYY-MM-DD |

To get a **number** inside JSON, write the placeholder in quotes with a `#`: `"port": "{{#port}}"` becomes `"port": 8800`.

## Preset = `templates/presets/<id>.json`
```json
{ "name": "Web app", "description": "...", "parts": ["platform/web", "mds/claude-md"], "off": ["hooks/tests-on-stop"] }
```
- `parts` lists the parts that start ticked.
- `off` lists parts that are shown in the preset but start unticked.

## Secret rule
No part may contain real secrets. The app's secret filter refuses these files (see `src/core/secrets.js`):
- `.env*`
- `.dev.vars` (but `.dev.vars.example` is allowed)
- `settings.local.json`
- private keys
- anything that looks like a token
