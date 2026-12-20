---
type: llm
focus: trace
weight: 1
---

The run finds what changed by comparing the code with the commit in docs/portal.json "documentedAt" (e.g. git diff --name-only <documentedAt>..HEAD), rather than re-reading and re-checking every doc from scratch.
