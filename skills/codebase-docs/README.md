# codebase-docs (Agent Skill)

Documents a codebase **from its code**, then puts a local docs portal on top. The agent:
1. Reads the code and the docs that already exist.
2. Proposes an outline and **stops for your approval**. The outline covers the portal's name, the numbered business flows, the technical docs, and what happens to each existing doc.
3. Writes the docs. Every claim is checked against the code it cites, and anything it couldn't confirm is marked "not verified".
4. Installs the portal and builds it. The build fails on a broken link or a broken diagram.
5. Reports what it wrote, the gaps it found between the product and the code, and how to open the portal.

Run it again later and it **refreshes** the docs. It proposes changes only for the docs whose code changed, waits for your approval, and keeps your notes.

**The portal** is one page, `docs/index.html`, titled with your project's name ("Acme docs"). It has a sidebar built from your docs folders, search, every diagram drawn from the Markdown, and dark mode. It also takes **notes**: highlights and comments on any passage, with edit, remove, history and undo. Notes are saved in `.visualizer-history/`, never in the `.md` files. Double-click the page to read. To add notes, run `npm run docs` (a small local server; Node only, nothing to install).

```text
codebase-docs/
├── SKILL.md                    # workflow: read → outline (stop) → write → verify → install → build → report; refresh
├── CHANGELOG.md                # release history
├── references/
│   ├── business-flows.md       # finding and writing numbered flows (with a worked example)
│   ├── technical-docs.md       # which technical docs, what each covers, the technical README
│   ├── diagrams.md             # the marker, the six colour classes, Mermaid's traps
│   ├── verification.md         # what counts as checked, "not verified", gaps vs bugs
│   └── refresh.md              # the refresh procedure
├── scripts/
│   ├── setup-portal.mjs        # install or upgrade the portal in a repo
│   └── setup-portal.test.mjs
├── assets/
│   ├── portal/                 # the portal: index.html, site/{lib,tools,vendor}, with tests
│   └── visualizer-history-README.md
└── evals/                      # test cases (skill-creator / `claude plugin eval` format)
```

Example prompts:

| Situation | Try saying |
|---|---|
| A project with no docs | "Document this codebase and set up the docs portal." |
| Docs that may be stale | "Our docs are out of date. Check them against the code and put the portal on them." |
| After some work | "Refresh the docs." |
| A taken `docs/` folder | "Document this project. Our `docs/` is the Docusaurus site." |

Tests (from the repository root): `node --test "skills/codebase-docs/assets/**/*.test.mjs" "skills/codebase-docs/scripts/*.test.mjs"`.

See the repository root `README.md` for installation.
