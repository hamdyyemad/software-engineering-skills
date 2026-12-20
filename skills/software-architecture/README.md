# software-architecture (Agent Skill)

Decides how to structure a feature **before** it's built. The agent:
1. Reads the repo's own conventions.
2. Asks the developer only the questions that would change the structure, each with a recommended answer.
3. Picks the **smallest structure that fits**: from "put it in the existing route" up to use cases, domain rules, ports and adapters, a new module, or events between modules.

The rule above all others: **if something is simple, keep it simple.**

The skill also reviews an existing feature's structure in both directions: what's missing where a real need exists, and what's excess where none does.

```text
software-architecture/
├── SKILL.md                    # workflow: look → triage → interview → decide → build (version in frontmatter)
├── CHANGELOG.md                # release history
├── references/
│   ├── decision-guide.md       # the ladder of structure, forces, default questions, how modules talk
│   ├── patterns.md             # when / when not / cost of each pattern (from the course notes)
│   ├── house-style.md          # conventions from the author's projects (people-board, jobak)
│   └── review-checklist.md     # right-sizing review: missing vs excess structure
└── evals/                      # test cases (skill-creator / `claude plugin eval` format)
```

See the repository root `README.md` for installation and usage.
