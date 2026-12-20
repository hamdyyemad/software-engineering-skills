# Verification: what "checked against the code" means

The docs are worth reading only if a reader can trust each sentence without opening the code. Run this check on every doc before installing the portal, and again on every doc a refresh touches.

## What counts as checked

A sentence is checked when the code it describes was **read in this run** and is listed in the doc's `## Sources`:
- You opened the file and saw the behaviour: the handler, the condition, the constant, the query.
- For a chain (route → use case → repository → table), you followed each call, not just the imports.
- For "unused", "never called", "dead" or "no other place", you ran a search across the repo and it came back empty.

Not checked:
- What a file's name, a comment, a README or an old doc says it does.
- What a framework "usually" does, unless you saw this project's configuration.
- What you remember from an earlier session.

## Copy exact values

Copy these from the code. Don't round them or rephrase them:
- numbers: limits, sizes, timeouts, retries, prices, page sizes, rate limits, hours of a schedule;
- names: routes, environment variables, table and column names, commands, flags, settings as the user sees them;
- messages: error and empty-state text, as the user reads it.

When the value is computed or comes from configuration, say where it comes from: "the `DIGEST_HOUR` variable, 8 when unset".

## "Not verified"

Some things can't be confirmed from the repository: an outside service's behaviour, a setting that lives only in production, a scraper or workflow kept elsewhere, the internals of an auth provider. For each:
- write the sentence with **not verified** and the reason: "Payouts are made weekly (not verified: done by the payment provider's dashboard, outside this repo).";
- list it in `technical/README.md` → **Unverified areas**, with the doc it appears in.

Never present a guess as a fact. A doc with three honest "not verified" marks is better than one confident mistake.

## Gaps versus bugs

- A **gap** is a difference between what something says and what the code does: the README promises task sharing and nothing implements it; the page says 30 days and the code checks 7. Write it in the flow's `## Gaps` (or the overview), quoting both sides, and name it in the report.
- A **bug or risk** you notice (an unchecked input, a missing index, a rule the code breaks) goes in `technical/README.md` → Observations, with its file.
- **Report, don't fix.** These docs describe the code. Don't change the code while documenting it. The developer decides.

## The checks the tools run

1. **Build**: `node <docs>/site/tools/build.mjs`. It prints `<Name> docs: N documents, N diagrams, N note actions`, then checks:
   - every relative link resolves, and every `#anchor` is one of the target doc's headings (GitHub's heading ids);
   - every diagram has a unique `<!-- diagram: name -->` marker, no `call` node id, no `;` in a sequence message, and no undeclared class;
   - `portal.json` is valid JSON.

   It exits 1 on any problem and lists each one as `path:line  problem`. Fix the docs, never the check.
2. **Diagrams render**: `await window.docsCheckDiagrams()` in the served portal returns `failed: []` (see `diagrams.md`).
3. **Notes kept**: the build warns when a doc with notes no longer exists. After a rename, move its `.visualizer-history/<old>.md.jsonl` to the new path (see `refresh.md`), so the warning goes away and the notes follow the doc.

## Before you report

- [ ] Every doc ends with `## Sources`, and every link in it resolves.
- [ ] Every number and name in the docs was copied from a file you read.
- [ ] Each "not verified" is listed under Unverified areas.
- [ ] Each gap is in its flow's `## Gaps` and in your report.
- [ ] The build passes, and the diagram check returns no failures (or the developer was asked to look).
