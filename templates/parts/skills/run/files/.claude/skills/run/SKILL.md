---
name: run
description: Start, test or preview {{title}} locally.
---

- App: `npm run dev` (web apps on http://localhost:{{port}}); the preview pane's launch config is `app`.
- Web UI with hot reload: `npm run dev:ui` while `npm run dev` serves `/api`.
- Tests: the matching test file first, then `npm test` once at the end.
- Prototypes: launch config `prototypes`, or `python -m http.server {{protoPort}} -d prototypes`, then http://localhost:{{protoPort}}.
- Port taken: `netstat -ano | findstr :{{port}}`. Stop only a process you started.
