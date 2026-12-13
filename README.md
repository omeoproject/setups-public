# Setups

An Electron app that keeps your project setups as editable **parts** and creates new project folders from any mix of them.

Each part is a small piece of a setup: a CLAUDE.md block, a hook, a skill, wrangler config, a starter app, and so on.

```powershell
npm install
npm start
```

## Using it
- **New project**:
  1. Pick a preset, then tick or untick parts.
  2. Name the project and choose a parent folder.
  3. Check the preview: file tree, steps, and the **Always-on context** meter. The meter shows how many tokens Claude loads every session in the new project.
  4. Click any file in the preview to change it for this project only.
  5. Click **Create project**. You'll watch the card flow while files are written and the steps run.
- **Flow**: shows each step as a card. A failed card has **Retry** and **Skip** buttons. **Delete folder** appears only when this run created the folder, and it asks before deleting.
- **Presets**: edit which parts a preset ticks (On) or only lists (Shown). **Save a project as preset** reads an existing project's setup files, shows a review list, and saves them as parts. Secret files are never read.
- **Parts**:
  - Edit any part's files. A `.json` file that doesn't parse is refused, and so is anything that looks like a secret.
  - Hook parts have a form for adding and removing hooks.
  - **New** creates a part from blank; **Duplicate** gives a preset its own copy.
- **Settings**: default parent folder, first port, whether `npm install` runs by default, and theme.

## Help
- Every view, field, step, meter and part has a **?** button. Click it, or press Enter on it, to see what it does, when to use it, what it changes, and any risk. Esc closes it.
- The **Help** page in the sidebar has all of that text in one place, with search.
- The **tour** starts by itself the first time you open the app. Replay it from Help or Settings. Use Next and Back (or the arrow keys); Esc ends it.
- App help text lives in `src/renderer/help.js`. Each part's help is the `help` field in its `part.json`, which you can edit in Parts.

## Adding a part
1. In the app, go to **Parts → New**. Or make the folder `templates/parts/<category>/<id>/` by hand.
2. Put the files the new project should get under `files/`, using the same paths they'll have in the project.
3. In `part.json`, describe what the part adds to shared files:
   - `merge` for JSON files such as `package.json` and `.claude/settings.json`
   - `append` for text files such as `CLAUDE.md` and `.gitignore`
   - `steps` for commands to run, such as `npm install`
4. Write a `help` text: what the part writes, when to use it, what it runs, and any cost or risk.
5. Use placeholders like `{{projectName}}`, `{{port}}` and `{{dbName}}` instead of real names.

The full format is in [templates/SPEC.md](templates/SPEC.md).

## Adding a preset
Go to **Presets → New preset**, or add `templates/presets/<id>.json` with `name`, `description`, `parts` (ticked) and `off` (shown but unticked).

## Files the app keeps
- `templates/`: the parts and presets. These are plain files you can edit.
- `registry.json`: projects you created, the ports they use, and their saved flow cards.
- `settings.json`: your settings.

On first start, the app reads the `.claude/launch.json` files of your other projects (under `C:\laragon\www` and `C:\main-system`). It records their ports so new projects never take a port that's already in use.

## Tests
```powershell
npm test
```
`node --test` covers the folder writer, the secret filter, placeholder filling, plan merging, the budget meter, the harvester and the port picker.
