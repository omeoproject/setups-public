---
name: senior
description: Plan, get one OK, then run a group checklist to the end in this session.
---

1. **Plan.** Grep `wiki/` for the area (never read whole pages). Write `wiki/groups/<name>.md` from `TEMPLATE.md`: goal, steps, files, the targeted test for each step.
2. **One OK.** Show the plan and ask the owner once. After the OK, don't ask again.
3. **Run it here.** Work the checklist in this session: no orchestrator, no subagent per step. Tick each step as it passes.
4. **Tests.** The targeted test after each step; the full suite once at the end.
5. **Stop only** after 2 failed fixes of the same problem, or for a decision only the owner can make (write it as `wiki/decisions/NNNN-*.md` with `Status: open`).
6. **Close, once, in this session:**
   - One wiki update: a line in `log.md`, `features.md` for what changed, any decision files.
   - Rotate: keep the last 20 entries of `log.md` and `failures.md`; move older ones to `wiki/archive/`.
   - Shrink the group page to 5 lines: goal, result, test line, PR, date.
