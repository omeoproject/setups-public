# Model routing (local, light)

- Default: Sonnet at medium effort for everything, including multi-file code.
- Wide searches (unknown location, many files): the Haiku `Explore` agent; it returns conclusions only.
- Long files or logs to mine for facts: the Haiku `extractor` agent if present.
- Opus only after the owner runs `/model opus`. Never switch models yourself.
- Review is on demand (`/review`), never forced.
