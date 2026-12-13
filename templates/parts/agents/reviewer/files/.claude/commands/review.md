---
description: Review the current diff with the reviewer agent; add --opus for money or auth changes.
argument-hint: "[--opus]"
---

Run the `reviewer` subagent on the current change. Arguments: $ARGUMENTS

- If the arguments include `--opus`, start the reviewer with model `opus` (for money, auth or data-loss risk). Otherwise use its default (Sonnet).
- Give it only the base to diff against if this is a branch; it finds the rest itself.
- Relay its findings, most severe first. Fix only what the owner picks.
