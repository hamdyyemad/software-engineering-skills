---
name: codebase-docs
description: Documents a codebase from its code, then installs a local docs portal on top. Reads the code, proposes an outline (numbered business flows, technical docs, what happens to existing docs) and stops for approval. Then it writes the docs, checks every claim against the code, and installs the portal. The portal is a single page with the project's name, diagrams, search, dark mode, and notes (highlights and comments) kept in .visualizer-history/, never in the .md files. A later run refreshes only what the code changed. Use it when the developer says "document this codebase", "document this project", "write docs for", "set up a docs portal", "refresh the docs", "update the docs", or "the docs are out of date", or wants to understand a codebase through written flows and diagrams. Works with any language or framework.
metadata:
  version: "1.0.1"
---

# Codebase docs: document a project from its code

You write the documentation a newcomer can trust: what the product does for its users, flow by flow, and how it is built, layer by layer, each claim taken from code you read in this run. Then you install the docs portal, a single page that shows the docs under the project's name and lets the developer keep notes on them.

## The rule above every other rule

**Every claim comes from code you read in this run.** Copy numbers, limits, names, routes and messages from the code, and list the files in the doc's `## Sources`. When you can't confirm something (behaviour outside the repo, settings only production has), write "not verified" and add it to the technical README's "Unverified areas". Where the product, its README or its marketing says something the code doesn't do, write that down as a gap. Don't smooth it over, and don't fix the code. A doc that states something the code doesn't do is a failure, however good it reads.

## When to use it, and when not

Use it to document a whole project, to put the portal on docs that already exist, or to bring the docs up to date after the code has moved on.

Don't use it for a one-off edit to a README or a single doc: just edit the file. The portal is left-to-right with English labels. Write the docs in English, or in another left-to-right language when the developer asks. Right-to-left languages (Arabic, Hebrew) aren't supported, so say so if asked.

## First run

The repo has no `<docs>/portal.json` with a `documentedAt` field. (If it has one, go to **Refresh**.)

1. **Read the code.** Read the entry points (routes, pages, commands, jobs, queues, emails), the data layer, auth, errors and outside services, and the existing docs. Find the flows as described in `references/business-flows.md`, and the technical topics as described in `references/technical-docs.md`. For each existing doc, compare it with the code.

2. **Propose an outline and stop.** Write nothing before the developer agrees. The outline lists:
   - **Portal name**: how the portal will title itself ("Acme docs").
   - **Docs folder**: `docs/` unless it is taken. It is taken when `docs/index.html` belongs to something else, or when `docs/` is a site generator's source or a published site. That means `docusaurus.config.*` or `mkdocs.yml` at the root, or `.vitepress/`, `.vuepress/`, `_config.yml` (Jekyll), `conf.py` (Sphinx), `.nojekyll` or `CNAME` (GitHub Pages) inside `docs/`. Treat any other site generator's config you find the same way. If it is taken, propose another folder (e.g. `project-docs/`) and say why.
   - **Business flows**: numbered in the order a user meets them, one line each.
   - **Technical docs**: path and one line each, only for the folders the project needs.
   - **Existing docs**: the fate of each one: **keep**, **fix** (what is wrong), **move** (with `git mv`, so history is kept) or **archive** (to `technical/archive/`, with a dated note).
   - **Links to update**: links elsewhere in the repo that point at a doc you will move.
   - **Gaps already seen**: claims in the README or docs that the code doesn't support.

   End with one question: does this outline match what they want?

3. **Write the docs.** Use the layout below. For flows, follow `references/business-flows.md`; for technical docs, `references/technical-docs.md`; for diagrams, `references/diagrams.md`. Move and archive docs exactly as agreed, and update the links you listed.

4. **Verify.** Go through `references/verification.md`: every sentence traceable to its `## Sources`, exact values, "not verified" where needed, and the gaps listed.

5. **Install the portal.** Run, from the repo root:
   ```bash
   node <skill>/scripts/setup-portal.mjs --repo . --name "<Name>" [--dir <folder>]
   ```
   `<Name>` is the project's name alone, such as "Acme": the portal adds "docs" after it in the title and the top bar. `<skill>` is the folder this `SKILL.md` is in. Setup copies the portal into the docs folder. It creates `portal.json` and `.visualizer-history/README.md`, and adds the `docs`, `docs:build` and `test:docs` scripts to `package.json` when those names are free. It refuses a taken folder and writes nothing in that case. Then fill `<docs>/portal.json`:
   - `tagline`: one plain sentence on what the project does for its users;
   - `home.diagrams`: the names of the two or three diagrams the home page should feature (usually the journey and the system context);
   - `documentedAt`: the output of `git rev-parse HEAD`.

6. **Build until it passes, then check the diagrams.** Run `node <docs>/site/tools/build.mjs`. It exits 1 on a broken relative link or `#anchor`, an invalid `portal.json`, or a diagram problem it can see in the text. Fix the docs and run it again until it passes. Then check that every diagram renders: serve the portal (`node <docs>/site/tools/serve.mjs --port 4400`) and, with a browser tool, open `http://127.0.0.1:4400/#diagrams` and run `await window.docsCheckDiagrams()`. It must return `failed: []`. Without a browser tool, ask the developer to open the Diagrams view and tell you which diagrams show an error.

7. **Report** (see Finishing).

## Refresh

`<docs>/portal.json` has `documentedAt`. Follow `references/refresh.md`. It covers what changed since that commit, which docs cite the changed files, and the hand-edited docs to flag. It also covers moving the notes when a doc is renamed, upgrading the portal, and setting `documentedAt` again.

There is **one stop for approval**, as on the first run. List the docs to update (and what is now wrong), the docs to add, the docs to archive and the renames, then wait. Nothing is rewritten, moved or archived before the developer agrees.

## The layout

```text
<docs>/                       docs/ unless taken (see step 2)
├── README.md                 the map: what is where, how to open the portal
├── index.html                the portal (installed by setup, never written by hand)
├── portal.json               name, tagline, home.diagrams, portalVersion, documentedAt
├── business/
│   ├── README.md             the flows table (# · flow · one line · status) and the journey diagram
│   └── NN-<flow>.md          one per flow, numbered in the order a user meets them
├── technical/
│   ├── README.md             the system at a glance, the docs list, how it was verified, observations, unverified areas
│   └── system/  backend/  frontend/  features/  operations/  design-records/  archive/
│                             only the folders the project needs (a CLI has no frontend/)
└── site/                     the portal's code (installed): lib/, tools/, vendor/, data/docs.js
.visualizer-history/          notes, one .jsonl per doc, plus a README (repo root)
```

The portal shows every `.md` under the docs folder. The top folders become sidebar sections (business and technical first), and their sub-folders become groups. Files named `NN-…` get a number badge. Never write notes into a `.md` file, and never edit `.visualizer-history/` by hand, except to move a renamed doc's file (`references/refresh.md`).

## Finishing

Report in this order:
- **Written**: the docs created, by folder.
- **Moved, fixed, archived**: each existing doc's fate, as agreed.
- **Gaps**: where the product, README or docs differ from the code, each with its doc.
- **Not verified**: what you couldn't confirm.
- **Checks**: the build's result line, and the diagram check's result (or that the developer was asked to look).
- **Open the portal**: double-click `<docs>/index.html` to read (read-only). To add highlights and comments, run `npm run docs` (or `pnpm docs`, `yarn docs`) when setup added the script, else `node <docs>/site/tools/serve.mjs`, then open http://127.0.0.1:4400. After editing a doc, run `node <docs>/site/tools/build.mjs` again.

## References (read what the current step needs)

| File | Read when |
|---|---|
| `references/business-flows.md` | Finding the flows, numbering them, writing a flow and the business README |
| `references/technical-docs.md` | Choosing and writing the technical docs and the technical README |
| `references/diagrams.md` | Drawing any diagram: the marker, the six colour classes, Mermaid's traps |
| `references/verification.md` | Before installing the portal: what counts as checked, "not verified", gaps, the build and diagram checks |
| `references/refresh.md` | A later run on a repo whose `portal.json` has `documentedAt` |
