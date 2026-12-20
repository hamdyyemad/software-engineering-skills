# software-engineering-mastery
An engineering-driven skills framework &amp; professional software development methodology.

This repository holds portable [Agent Skills](https://agentskills.io): folders with a `SKILL.md` that AI coding agents (Claude Code, Cursor, Codex, and other compatible agents) discover and load on demand.

| Skill | What it does |
|---|---|
| [`software-architecture`](skills/software-architecture/) ([changelog](skills/software-architecture/CHANGELOG.md)) | Decides how to structure a feature: reads your repo, asks a few targeted questions, and picks the simplest structure that fits |

---

## `software-architecture`

### What it does
Use it in real projects, before you build a feature. Instead of lecturing about patterns, the agent works like a senior colleague at the whiteboard:

1. **Looks before it asks.** It reads your architecture docs, folder layout, wiring and one similar feature. It never asks something the code can answer, and your repo's conventions always win.
2. **Triages.** Trivial work gets a few lines of advice and no interview: a constant, plain CRUD, a UI tweak.
3. **Interviews in short rounds** when the feature isn't trivial. It asks only the questions that would change the structure, numbered, each with a recommended answer you can accept with "yes".
4. **Decides.** It picks the lowest rung that the answers justify, and gives you the shape, why, the files to add or change, what it is deliberately *not* doing and when to revisit that, and the trade-offs.
5. **Builds it after you agree**, in your repo's style.

The ladder runs from *in place* → *thin route plus data function* → *use case plus repository* → *domain rules in the model* → *port plus adapter* → *new module* → *events between modules* → *separate service*. Every step up needs a concrete reason: a business invariant, several entry points, an outside vendor, data ownership, money, and so on. "We might need it later" doesn't count.

In full-stack frameworks such as Next.js it also enforces one fixed rule: **the backend never depends on the frontend**. The frontend talks to the backend only through its API, and anything both sides need (contracts, schemas, constants) lives in a top-level shared folder such as `src/shared/`.

It also **reviews existing code for right-sizing**: missing structure where a real need exists (rules in routes, modules reaching into each other's tables) and excess structure where none does (single-implementation interfaces, sinkhole services, unused events).

### What it's built on
- **Course knowledge**, distilled into decision material: layered, dependency inversion and composition root, ports and adapters, onion and clean, domain modeling, modular monolith with facade vs gateway, module integration styles, CQRS and eventual consistency, testing strategies.
- **The author's own projects** as the house style:
  - [people-board](https://github.com/hamdyyemad/people-board/tree/phase-1/core/employees): a full Clean core for a rule-heavy domain.
  - jobak: a lighter modular monolith where each module uses only the layers it needs.

### Example prompts
| Situation | Try saying |
|---|---|
| New feature | "We need to add refunds through Stripe with a customer email. How should I structure it?" |
| Simple feature | "Where should the list of countries we ship to live?" |
| A single decision | "Do I need a repository and an interface for this, or is that overkill?" |
| Two modules | "Orders needs the customer's loyalty tier from the accounts module. How should they talk?" |
| Review | "Is the structure of src/backend/modules/billing over-engineered?" |

### How to invoke it
- **Automatic:** ask how to structure a feature, or where code should live. Compatible agents load the skill from its description.
- **Explicit (Claude Code):** `/software-architecture how should I structure refunds?`
- **Other agents:** mention it by name ("use the software-architecture skill to…").

### Install in Claude Code
Personal (available in every project):
```bash
# from a clone of this repository
mkdir -p ~/.claude/skills
cp -r skills/software-architecture ~/.claude/skills/
```
Project-only (commit it with the project):
```bash
mkdir -p .claude/skills
cp -r /path/to/this-repo/skills/software-architecture .claude/skills/
```
Windows PowerShell (personal):
```powershell
New-Item -ItemType Directory -Force "$HOME\.claude\skills" | Out-Null
Copy-Item -Recurse skills\software-architecture "$HOME\.claude\skills\"
```
Start a new Claude Code session, then check with `/skills`.

### Install with the Vercel Skills CLI (`npx skills`)
Once this repository is on GitHub:
```bash
# into the current project, for the agents the CLI detects
npx skills@latest add <github-owner>/<repository> --skill=software-architecture

# globally (user level) for Claude Code only
npx skills@latest add <github-owner>/<repository> --skill=software-architecture -g --agent claude-code

# for several agents at once, or for every supported agent
npx skills@latest add <github-owner>/<repository> --skill=software-architecture --agent claude-code cursor
npx skills@latest add <github-owner>/<repository> --skill=software-architecture --agent '*'

# see what the repository offers without installing
npx skills@latest add <github-owner>/<repository> --list
```
Before publishing, you can test from a local clone: `npx skills add ./ --list`.

### Other compatible agents
The skill follows the open Agent Skills format: a folder with `SKILL.md` (YAML frontmatter with `name` and `description`) plus plain Markdown references. It needs no scripts or extra packages. Any agent that supports Agent Skills discovers it from its skills directory and reads the references on demand. For agents without skill support, paste `SKILL.md` into the project instructions and keep `references/` where the agent can read it.

### Repository layout
```text
skills/<skill>/                 one folder per skill (SKILL.md, CHANGELOG.md, references/, evals/)
scripts/skill-version.mjs       version check and bump for every skill
manual/                         original course notes (source material)
```

## Versioning

Every skill in `skills/` is versioned on its own with [Semantic Versioning](https://semver.org/). Each skill has two version records, and the check script keeps them in sync:
- `metadata.version` in its `SKILL.md` frontmatter. This is the field the Agent Skills format provides for it.
- The newest release heading in its own `CHANGELOG.md`, which follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

| Bump | When the change… | Examples |
|---|---|---|
| **MAJOR** | Changes what users get back or how they must use the skill | A different workflow or output format, a removed capability, a renamed skill |
| **MINOR** | Adds something without breaking existing use | A new reference file, a new pattern or rule, wider triggering |
| **PATCH** | Fixes without changing behavior on purpose | Wording, typos, broken links, evals only |

**Releasing a change:**
1. Describe it under `## [Unreleased]` in the skill's `CHANGELOG.md`.
2. Run `node scripts/skill-version.mjs bump <skill> <major|minor|patch>`. This moves the notes under a dated heading and updates `SKILL.md`.
3. Commit, then tag the release as `<skill>@<version>`, e.g. `git tag software-architecture@1.1.0`. Tags are per skill, so each skill releases independently.

**Adding a new skill:** start its `SKILL.md` frontmatter with `metadata:` / `version: "0.1.0"` (or `"1.0.0"` if it's ready), and add a `CHANGELOG.md` with `## [Unreleased]` and a first release heading.

`node scripts/skill-version.mjs check` verifies every skill. It fails if a skill has no version, if the version isn't valid SemVer, if the changelog is missing, or if the changelog and `SKILL.md` disagree. Run it before committing, or in CI. `list` prints every skill's version. The script needs only Node.

## License
[MIT](LICENSE)
