# software-engineering-mastery
An engineering-driven skills framework &amp; professional software development methodology.

Portable [Agent Skills](https://agentskills.io) for real projects. Each skill is a folder with a `SKILL.md`, and AI coding agents load it on demand: Claude Code, Cursor, Codex, GitHub Copilot and [other compatible agents](#other-agents).

| Skill | What it does | Use it when you say… |
|---|---|---|
| [**software-architecture**](skills/software-architecture/) · [changelog](skills/software-architecture/CHANGELOG.md) | Decides how to structure a feature: reads your repo, asks a few targeted questions, and picks the simplest structure that fits | "How should I structure refunds?" · "Is this over-engineered?" |
| [**codebase-docs**](skills/codebase-docs/) · [changelog](skills/codebase-docs/CHANGELOG.md) | Documents a codebase from its code (business flows and technical docs, each claim checked), then installs a local docs portal with diagrams, search and notes | "Document this codebase" · "Refresh the docs" |

**Contents:** [Quick start](#quick-start) · [Install](#install) · [Update or remove](#update-or-remove) · [Using a skill](#using-a-skill) · [The skills](#the-skills) · [Contributing](#contributing) · [Versioning](#versioning)

---

## Quick start

From your project folder:

```bash
npx skills@latest add hamdyyemad/software-engineering-skills
```

The [Skills CLI](https://github.com/vercel-labs/skills) lists the skills in this repo, asks which ones you want and for which agents, and copies them into your project. Then open your agent and ask, for example, *"How should I structure this feature?"*. You need [Node.js](https://nodejs.org) 22 or later.

## Install

Every command below works for any skill in this repo, including ones added later. Swap in a skill name from the [table above](#software-engineering-mastery), or run `npx skills@latest add hamdyyemad/software-engineering-skills --list` to see what's available.

### With the Skills CLI (recommended)

| I want to… | Run |
|---|---|
| Pick skills and agents interactively | `npx skills@latest add hamdyyemad/software-engineering-skills` |
| Install one skill in this project | `npx skills@latest add hamdyyemad/software-engineering-skills --skill software-architecture` |
| Install several skills | `npx skills@latest add hamdyyemad/software-engineering-skills --skill software-architecture codebase-docs` |
| Install every skill | `npx skills@latest add hamdyyemad/software-engineering-skills --skill '*'` |
| Install for all my projects (user level) | add `-g`, e.g. `npx skills@latest add hamdyyemad/software-engineering-skills --skill software-architecture -g` |
| Choose which agents get it | add `--agent claude-code cursor codex` (or `--agent '*'` for every supported agent) |
| Skip the prompts (scripts, CI) | add `-y` |

**Where the files go:**
- **Project install:** the agent's own folder in your project. For Claude Code that's `.claude/skills/<skill>/`, so commit it to share the skill with your team.
- **User-level install (`-g`):** your home folder, e.g. `~/.claude/skills/<skill>/`.

### Manually, without Node (Claude Code)

Clone the repo once, then copy the skills you want.

**macOS / Linux:**
```bash
git clone https://github.com/hamdyyemad/software-engineering-skills.git
mkdir -p ~/.claude/skills

# one skill
cp -r software-engineering-skills/skills/software-architecture ~/.claude/skills/

# or every skill
cp -r software-engineering-skills/skills/* ~/.claude/skills/
```

**Windows (PowerShell):**
```powershell
git clone https://github.com/hamdyyemad/software-engineering-skills.git
New-Item -ItemType Directory -Force "$HOME\.claude\skills" | Out-Null

# one skill
Copy-Item -Recurse software-engineering-skills\skills\software-architecture "$HOME\.claude\skills\"

# or every skill
Copy-Item -Recurse software-engineering-skills\skills\* "$HOME\.claude\skills\"
```

To install for a single project instead, copy into that project's `.claude/skills/` folder. To pick up new versions later, `git pull` in the clone and copy again.

### Other agents
The skills use the open Agent Skills format: `SKILL.md` with YAML frontmatter, plus plain Markdown references, and scripts only where a skill needs them. The Skills CLI installs them into each agent's skills folder automatically, with `--agent <name>`. For an agent without skill support, paste the skill's `SKILL.md` into its project instructions and keep the skill folder where the agent can read it.

## Update or remove

```bash
npx skills@latest update                           # update installed skills to the latest release
npx skills@latest remove software-architecture     # remove one skill
npx skills@latest list                             # see what's installed
```

Add `-g` to act on user-level installs. Each skill's `CHANGELOG.md` lists what changed between versions.

## Using a skill

- **Automatically:** just ask. Your agent reads each installed skill's description and loads the skill when your request matches.
- **Explicitly in Claude Code:** type `/` and the skill name, e.g. `/software-architecture how should I structure refunds?`
- **Other agents:** name it in your request, e.g. "use the codebase-docs skill to document this repo".

Check what Claude Code has loaded with `/skills`. Start a new session after installing.

---

## The skills

### software-architecture

**Decides how to structure a feature before you build it.** It works like a senior colleague at the whiteboard, not a lecturer:

1. **Looks before it asks.** It reads your architecture docs, folder layout, wiring and one similar feature, and never asks something the code can answer.
2. **Keeps simple things simple.** Trivial work, like a constant, plain CRUD or a UI tweak, gets a few lines of advice and no interview.
3. **Interviews in short rounds.** It asks only the questions that change the structure, numbered, each with a recommended answer you can accept with "yes".
4. **Decides.** You get the shape, why, the files to add or change, what it's deliberately *not* doing and when to revisit that, and the trade-offs.
5. **Builds it after you agree**, in your repo's style.

| Situation | Try saying |
|---|---|
| New feature | "We need to add refunds through Stripe with a customer email. How should I structure it?" |
| Simple feature | "Where should the list of countries we ship to live?" |
| A single decision | "Do I need a repository and an interface for this, or is that overkill?" |
| Two modules | "Orders needs the customer's loyalty tier from the accounts module. How should they talk?" |
| Review | "Is the structure of src/backend/modules/billing over-engineered?" |

<details>
<summary><b>How it decides, the full-stack rule, and what it's built on</b></summary>

**The ladder of structure.** It picks the lowest rung your answers justify:
*in place* → *thin route + data function* → *use case + repository* → *domain rules in the model* → *port + adapter* → *new module* → *events between modules* → *separate service*.

Every step up needs a concrete reason: a business invariant, several entry points, an outside vendor, data ownership, money. "We might need it later" doesn't count.

**Full-stack rule** (Next.js, Nuxt, SvelteKit, Remix):
- The backend never imports frontend code.
- The frontend talks to the backend only through its API.
- Anything both sides need (contracts, schemas, constants) lives in a top-level shared folder such as `src/shared/`.

**Reviews in both directions.** It flags missing structure where a real need exists (rules in routes, modules reaching into each other's tables). It also flags excess structure where none does (single-implementation interfaces, sinkhole services, unused events).

**Built on:**
- A software architecture course, distilled into decision material: layered, ports and adapters, clean/onion, domain modeling, modular monolith, module integration, CQRS, testing strategy.
- The author's projects as the house style:
  - [people-board](https://github.com/hamdyyemad/people-board/tree/phase-1/core/employees), a full Clean core.
  - jobak, a lighter modular monolith.

More: [skills/software-architecture](skills/software-architecture/).
</details>

### codebase-docs

**Documents a codebase from its code, then puts a local docs portal on top.** Use it when a project's docs are missing or can't be trusted.

1. **Reads the code:** routes, pages, commands, jobs, data, auth, outside services, and the existing docs.
2. **Proposes an outline and stops.** It covers the portal's name, the business flows numbered in the order a user meets them, the technical docs, and what happens to each existing doc. Nothing is written before you agree.
3. **Writes the docs:**
   - `docs/business/NN-<flow>.md` in plain words for non-engineers.
   - `docs/technical/` for engineers.

   Every claim links to the code it describes. Anything it can't confirm is marked "not verified".
4. **Installs the portal and builds it.** Broken links and broken diagrams fail the build.

Run it again later and it **refreshes** only the docs whose code changed, keeping your notes.

| Situation | Try saying |
|---|---|
| No docs yet | "Document this codebase and set up the docs portal." |
| Stale docs | "Our docs are out of date. Check them against the code." |
| Later | "Refresh the docs." |

<details>
<summary><b>The portal, and what it needs</b></summary>

**The page:** one file, `docs/index.html`, titled with your project's name. It has:
- a sidebar and home page built from your docs folders;
- search by section;
- a gallery of every diagram;
- dark mode.

**Notes:** select text to highlight it in four colours or comment on it, then edit, remove, see the history and undo. Notes are kept in `.visualizer-history/` at the repo root, one file per doc, and never written into the `.md` files.

**Opening it:**
- Double-click the page to read.
- Run `npm run docs` (or `node docs/site/tools/serve.mjs`) to add notes.

**Requirements and limits:**
- Needs Node 18+, with no install; the libraries ship with the skill.
- The page is left-to-right with English labels. Right-to-left languages aren't supported.
- The skill ships a script and the portal's files (about 3.7 MB, mostly Mermaid), and the agent runs the script with Node.
- It refuses a `docs/` folder that belongs to Docusaurus, MkDocs, VitePress, VuePress, Jekyll, Sphinx or a GitHub Pages site, and proposes another folder.

More: [skills/codebase-docs](skills/codebase-docs/).
</details>

---

## Contributing

`main` is protected, so every change goes through a pull request, and the repository owner reviews and merges it.

1. Create a branch, e.g. `feat/<skill>-<change>`.
2. Make the change, then record it under `## [Unreleased]` in the skill's `CHANGELOG.md`.
3. Run `node scripts/skill-version.mjs check`.
4. Open a pull request against `main`.

### Adding a new skill
1. Create `skills/<skill-name>/SKILL.md`. The folder name must match `name:` in the frontmatter (kebab-case), and the frontmatter needs a `description` that says when to use the skill, plus:
   ```yaml
   metadata:
     version: "0.1.0"   # or "1.0.0" if it's ready
   ```
2. Add `skills/<skill-name>/CHANGELOG.md` with `## [Unreleased]` and a first release heading.
3. Put details in `references/`, helpers in `scripts/`, and test cases in `evals/`, only as needed.
4. Add a row to the [skills table](#software-engineering-mastery) and a short section under [The skills](#the-skills).
5. Check that the CLI finds it: `npx skills@latest add ./ --list`.

Once it's merged, it installs the same way as the others, with no extra setup.

### Repository layout
```text
skills/<skill>/                 one folder per skill: SKILL.md, CHANGELOG.md, and references/, scripts/, assets/, evals/ as needed
skills/codebase-docs/assets/    the docs portal the codebase-docs skill installs (with its tests)
scripts/skill-version.mjs       version check and bump for every skill
.github/CODEOWNERS              reviews required from the repository owner
manual/                         original course notes (source material)
```

## Versioning

Each skill has its own version, using [Semantic Versioning](https://semver.org/). The version lives in two places, and the check script keeps them in sync:
- `metadata.version` in the skill's `SKILL.md` frontmatter.
- The newest release heading in the skill's `CHANGELOG.md` ([Keep a Changelog](https://keepachangelog.com/en/1.1.0/)).

| Bump | When the change… | Examples |
|---|---|---|
| **MAJOR** | Changes what users get back or how they must use the skill | A different workflow or output format, a removed capability, a renamed skill |
| **MINOR** | Adds something without breaking existing use | A new reference file, a new rule, wider triggering |
| **PATCH** | Fixes without changing behavior on purpose | Wording, typos, broken links, evals only |

```bash
node scripts/skill-version.mjs check                          # verify every skill (run before committing, or in CI)
node scripts/skill-version.mjs list                           # print every skill's version
node scripts/skill-version.mjs bump software-architecture minor   # release: moves Unreleased notes under a dated heading
```

After the release is merged, tag it per skill, e.g. `git tag software-architecture@1.2.0 && git push --tags`. The script needs only Node.

## License
[MIT](LICENSE)
