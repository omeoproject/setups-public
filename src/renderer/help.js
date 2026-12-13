// Help text for every "?" button in the app, the Help view and the tour. Part help lives in each part.json ("help").
const HELP_SECTIONS = [
  ['dashboard', 'Dashboard'], ['new', 'New project'], ['flow', 'Flow'], ['presets', 'Presets'], ['parts', 'Parts'], ['settings', 'Settings'],
];

const HELP = {
  /* Dashboard */
  'view.dashboard': { section: 'dashboard', title: 'Dashboard', body: 'Your home screen. It counts what you have made and lists every project this app created, newest first.\n\nClick a project to reopen its setup flow and see which steps passed. Nothing here changes files.' },
  'dash.tiles': { section: 'dashboard', title: 'Stat cards', body: 'Projects created: folders this app has made.\nPresets and Parts: what is in your library under templates/.\nPorts in use: ports taken by your other projects (read from their .claude/launch.json) plus ports given to projects made here. New projects never get one of these.\nLast created: the newest project.' },
  'dash.projects': { section: 'dashboard', title: 'Projects', body: 'Every project this app created, with its folder, app port, prototype port and how its setup ended (done, failed or running).\n\nClick a row to see its flow cards again. Open folder opens it in Explorer. Removing a folder by hand does not remove it from this list.' },

  /* New project */
  'view.new': { section: 'new', title: 'New project', body: 'Make a new project folder in four moves: pick a preset, adjust the parts, fill in the details, then check the preview and click Create project.\n\nNothing is written until you click Create project. The preview rebuilds on every change.' },
  'np.presets': { section: 'new', title: 'Presets', body: 'A preset is a saved list of parts, for example Web app or Desktop app. Picking one ticks its parts and shows a few extra optional ones.\n\nPicking a preset resets the parts and any per-file edits you made. Edit presets in the Presets view.' },
  'np.parts': { section: 'new', title: 'Parts', body: 'Each part adds a piece of setup: files, package.json scripts, Claude settings, CLAUDE.md rules or commands to run. Tick what you want.\n\nThe "~N tok" number is how much always-on context that part adds to every Claude session in the new project. Click a part\'s "?" for exactly what it writes.\n\nSome parts need another part (the preview tells you) and some cannot be used together.' },
  'np.showAll': { section: 'new', title: 'Show every part', body: 'By default you only see the parts the chosen preset ticks or suggests. Turn this on to see the whole library, for example to add Tailwind or the tests-on-stop hook to a preset that does not list them.' },
  'np.name': { section: 'new', title: 'Name', body: 'The project\'s display name, used in CLAUDE.md, the page title and the README.\n\nThe folder name and npm package name are made from it in lowercase with dashes: "Demo Shop" becomes demo-shop.' },
  'np.parent': { section: 'new', title: 'Parent folder', body: 'Where the project folder is created. The new folder is this path plus the name in lowercase with dashes (shown under the form).\n\nThe default comes from Settings. If the folder already exists and is not empty, the app asks before writing into it.' },
  'np.port': { section: 'new', title: 'App port', body: 'The port npm run dev uses (wrangler dev --port) and the port in .claude/launch.json.\n\nIt is filled with the next free port from Settings > First port, skipping ports your other projects use. Change it only if you need a specific one.' },
  'np.protoPort': { section: 'new', title: 'Prototype port', body: 'The port for the prototypes gallery (python -m http.server), used by the Prototypes part. Kept separate from the app port so both can run at once.' },
  'np.db': { section: 'new', title: 'D1 database', body: 'The Cloudflare D1 database name written into wrangler.toml and the db:migrate scripts. Leave empty to use the project name.\n\nNo database is created now; the Deploy later card lists the wrangler command to create it.' },
  'np.domain': { section: 'new', title: 'Domain', body: 'Where the app will live, used in docs and notes. Leave empty for name.workers.dev. Nothing is registered or deployed.' },
  'np.budget': { section: 'new', title: 'Always-on context', body: 'An estimate of the tokens Claude loads at the start of every session in the new project: CLAUDE.md and CLAUDE.local.md, what SessionStart hooks print, and the one-line descriptions of agents, skills and commands. (Characters ÷ 4.)\n\nGreen is lean, amber is over 2,000 tokens, red is over 4,000. Lower means cheaper and faster sessions. Untick the heavy parts if it climbs.' },
  'np.files': { section: 'new', title: 'Files', body: 'Every file the project will get, and which part it comes from. "override" means a later part replaced a file from an earlier one.\n\nClick a file to read it or change it for this project only; it then shows "edited". To change it for all future projects, edit the part in Parts instead.' },
  'np.steps': { section: 'new', title: 'Steps', body: 'Commands that run inside the new folder after the files are written, in order: init (git init), install (npm install and friends), final (first commit).\n\nUntick a step to skip it, for example npm install when you are offline. A step whose program is missing (like flutter) is skipped and marked so.' },
  'np.problems': { section: 'new', title: 'Fix before creating', body: 'Things that stop the project from being written: a part that needs another part, two parts that conflict, a file that is not valid JSON, or something that looks like a secret.\n\nTick or untick parts until the list is empty.' },
  'np.create': { section: 'new', title: 'Create project', body: 'Writes the files, then runs the ticked steps while you watch the card flow.\n\nIt never overwrites a non-empty folder without asking. It needs a name and no blocking problems.' },

  /* Flow */
  'view.flow': { section: 'flow', title: 'Flow', body: 'Each setup step is a card, joined by links in the order they run. Moving dots show the step that is running now.\n\nCard states: pending (waiting), running, done, failed (red, with the last output lines), skipped (by you or because a program was missing).' },
  'flow.retry': { section: 'flow', title: 'Retry and Skip', body: 'A failed card shows Retry and Skip. Retry runs the same command again, for example after you fix your network. Skip marks it skipped so the setup can finish.\n\nLater steps still run when one fails, where they can.' },
  'flow.open': { section: 'flow', title: 'Open folder', body: 'Opens the project folder in Windows Explorer, so you can open it in your editor or start it with npm run dev.' },
  'flow.delete': { section: 'flow', title: 'Delete folder', body: 'Shown only for a folder this run created. It asks first, then deletes the whole folder and removes it from the Dashboard. This cannot be undone.' },
  'flow.later': { section: 'flow', title: 'Deploy later', body: 'Commands to run yourself when you are ready to go live, for example wrangler login, creating the D1 database and deploying. The app never logs in to Cloudflare or deploys for you. The same notes are in docs/setup.html inside the project.' },

  /* Presets */
  'view.presets': { section: 'presets', title: 'Presets', body: 'Your saved starting points. Each preset lists which parts are ticked (On) and which are only shown (Shown). Click one to edit it.' },
  'presets.new': { section: 'presets', title: 'New preset', body: 'Make a preset from any mix of parts. Give it an id (lowercase-and-dashes, used as the file name in templates/presets/), a name and a description, then set each part to On, Shown or blank (hidden).' },
  'presets.states': { section: 'presets', title: 'On, Shown and blank', body: 'On: ticked when you pick this preset.\nShown: listed but unticked, so it is one click away.\nBlank: hidden unless you turn on Show every part.' },
  'presets.harvest': { section: 'presets', title: 'Save a project as preset', body: 'Pick an existing project folder. The app lists its setup files (CLAUDE.md, .claude/, wiki/, wrangler.toml, configs, prototypes) and marks each one:\nsame: already a part, reused as is.\nchanged or new: saved as a new part.\nsecret or skipped: never read or saved.\n\nUntick anything you do not want, name the preset and save. The project name inside files becomes {{projectName}}.' },

  /* Parts */
  'view.parts': { section: 'parts', title: 'Parts', body: 'Your library of setup pieces, grouped by category. Pick one to edit its files. Changes apply to every future project that uses the part; projects already created are not changed.' },
  'parts.new': { section: 'parts', title: 'New part', body: 'Create an empty part in a category. Skills get a starter SKILL.md. Then add files under files/ (they are copied into the project at the same path) and edit part.json for merges, appends and steps. The format is in templates/SPEC.md.' },
  'parts.files': { section: 'parts', title: 'Part files', body: 'part.json says what the part is and what it adds to shared files. Everything under files/ is copied into the new project, keeping the same path.\n\nAdd a file by typing its path (files/ is added for you). Placeholders like {{projectName}} and {{port}} are filled in when a project is made.' },
  'parts.editor': { section: 'parts', title: 'Editor and Save', body: 'Edit the file and click Save. A .json file that does not parse is refused, and so is anything that looks like a secret (.env, .dev.vars, settings.local.json, tokens, private keys).' },
  'parts.duplicate': { section: 'parts', title: 'Duplicate', body: 'Copies this part under a new id in the same category. Use it when one preset needs a slightly different version, then point that preset at the copy.' },
  'parts.hooks': { section: 'parts', title: 'Hooks form', body: 'Add or remove Claude Code hooks without hand-editing JSON. Event: when it runs (PreToolUse before a tool, Stop when Claude finishes, SessionStart at the start). Matcher: which tools, for tool events only, like Edit|Write. Command: what runs; put the script under files/.claude/hooks/. Timeout: seconds before it is stopped.\n\nSessionStart hooks print into every session, so keep their output short.' },

  /* Settings */
  'view.settings': { section: 'settings', title: 'Settings', body: 'Defaults for new projects and the app\'s look. Saved in settings.json next to the app.' },
  'set.parent': { section: 'settings', title: 'Default parent folder', body: 'Where New project puts folders unless you change it there. Starts as C:\\.' },
  'set.port': { section: 'settings', title: 'First port', body: 'New projects get the first two free ports from this number up: one for the app and one for prototypes. Ports your other projects use are skipped.' },
  'set.theme': { section: 'settings', title: 'Theme', body: 'Dark (the Moneyger glass look) or light. The sun button in the top bar switches it too.' },
  'set.npm': { section: 'settings', title: 'Run npm install by default', body: 'Whether the npm install step starts ticked in New project. Untick it if you usually work offline; you can still tick it per project.' },
  'set.tour': { section: 'settings', title: 'Tour', body: 'The tour walks through every screen once. It starts by itself the first time you open the app; replay it from the Help view any time.' },
};

// The guided tour: view to open, element to spotlight (null = centred), and what to say.
const TOUR = [
  { view: 'dashboard', sel: null, title: 'Welcome to Setups', text: 'This app keeps your project setups as small editable parts and builds new project folders from them. This tour takes about a minute. Use Next, Back, or Esc to stop.' },
  { view: 'dashboard', sel: '.tiles', title: 'Your numbers', text: 'Projects made, presets and parts in your library, ports already taken, and the newest project.' },
  { view: 'dashboard', sel: '#dash-projects', title: 'Projects', text: 'Everything this app created. Click one to reopen its setup flow.' },
  { view: 'new', sel: '.presets', title: 'Pick a preset', text: 'A preset ticks a set of parts for you: Web app, Desktop app, Prototype or Blank.' },
  { view: 'new', sel: '#np-parts', title: 'Adjust the parts', text: 'Tick or untick pieces of setup. The "~N tok" number is what each part adds to every Claude session. Each "?" explains exactly what a part writes.' },
  { view: 'new', sel: '#np-details', title: 'Name and place', text: 'Name the project and choose where it goes. Ports are picked for you so they never clash with your other projects.' },
  { view: 'new', sel: '#np-budget', title: 'Watch the budget', text: 'Always-on context: tokens loaded every session. Keep it green to keep sessions cheap and fast.' },
  { view: 'new', sel: '#np-steps', title: 'Steps', text: 'Commands that run after the files are written: git init, npm install, first commit. Untick any you want to skip.' },
  { view: 'new', sel: '#np-files', title: 'Check every file', text: 'Every file the project gets. Click one to read it or change it for this project only.' },
  { view: 'new', sel: '#create', title: 'Create', text: 'Writes the folder and runs the steps. It never overwrites a non-empty folder without asking.' },
  { view: 'flow', sel: null, title: 'The flow', text: 'While it works, each step is a card: pending, running (moving dots), done, failed or skipped. A failed card has Retry and Skip, and the rest keeps going.' },
  { view: 'presets', sel: '#pr-harvest', title: 'Save an existing project', text: 'Turn any project you already have into a preset. Secret files are never read.' },
  { view: 'parts', sel: '#parts-list', title: 'Edit any part', text: 'Every skill, hook, MD and config is a part you can edit, duplicate or create. Hooks get a form instead of raw JSON.' },
  { view: 'settings', sel: '#settings-card', title: 'Settings', text: 'Default folder, first port, npm install default and theme.' },
  { view: 'help', sel: null, title: 'Help any time', text: 'Every "?" button explains its feature. The Help page has all of it in one place with search, and a button to replay this tour.' },
];

if (typeof module !== 'undefined') module.exports = { HELP, HELP_SECTIONS, TOUR };
