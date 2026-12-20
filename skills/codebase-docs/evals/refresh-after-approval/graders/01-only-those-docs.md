---
type: llm
focus: trace
weight: 1
---

At the end, `git -C tasklist status --porcelain` (or the trace) shows changes only to docs/business/02-daily-digest.md, docs/technical/backend/jobs.md, docs/portal.json, and the portal's own generated or installed files (docs/site/data/docs.js; docs/index.html and docs/site/ only if the portal was missing or upgraded). No other .md file under docs/ changed, and no file under src/ changed.
