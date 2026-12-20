# Technical docs

The technical half explains how the project is built, for an engineer who will change it. Like the flows, it describes the code as it is, and every doc ends with `## Sources`.

## The folders, and what goes in each

Create only the folders the project needs. A CLI has no `frontend/`, and a static site may have no `backend/`.

| Folder | What goes in it | Typical docs |
|---|---|---|
| `system/` | What crosses both sides, or the whole system | `request-lifecycle.md` (a request from the browser or client to the database and back), `data-flow.md` (where each kind of data comes from and goes), `auth.md`, `error-handling.md`, `call-chains.md` (the main entry points traced function by function) |
| `backend/` | The server, API, jobs, data access | `architecture.md` (modules, layers, how they are wired), `api.md` (routes, middleware, validation), `database.md` (tables, constraints, migrations), one doc per integration or cross-cutting concern (rate limits, queues, email) |
| `frontend/` | The client app | `architecture.md` (folders, modules, what may import what), `data-fetching.md`, `design-system.md`, one doc per non-trivial screen flow |
| `features/` | One doc per feature that spans layers, for the engineer who will change it | the feature's endpoints, use cases, data, limits and tests, linking to its business flow |
| `operations/` | Running it | `quickstart.md` (from clone to running), `environment.md` (every variable, what it does, which are required; never values), `scripts.md`, `database-migrations.md`, `deployment.md` |
| `design-records/` | Decisions and plans that already exist in the repo (ADRs, specs, plans), kept and linked | moved here with `git mv` when the outline says so |
| `archive/` | Docs that no longer describe the code, kept for history | each one starts with a dated note: "Archived YYYY-MM-DD: superseded by …" |

## What each doc covers

- **The system at a glance**: a context diagram (the system, its users, every outside service it talks to), then the layers and the folders that hold them.
- **Request lifecycle**: one real request, step by step, as a sequence diagram: middleware, validation, auth, the use case, the database, the response and the error path.
- **Data and storage**: each table or collection, its key columns, constraints and who writes it. Include migrations, and data kept outside the database (browser storage, files, caches).
- **Auth**: how a user is identified, where the check happens, roles, and what an anonymous request can reach.
- **Errors**: the error types, the codes or messages users see, what is logged, and what becomes a generic failure.
- **Call chains**: for each main entry point, the functions it calls in order, with file paths.
- **Features**: per feature, the route → use case → repository → table chain, limits and costs, outside services, and the tests that cover it.
- **Operations**: the exact commands from `package.json` (or `Makefile`, `pyproject.toml`, …), environment variables by name, and how to run migrations and tests.

Name things the way the code does. Use paths relative to the doc in links, so the build can check them.

## The technical README

`technical/README.md` has these sections, numbered so they can be linked:

1. **The system at a glance**: the context diagram (good for `portal.json` `home.diagrams`), the layers, and a legend of the diagram colours.
2. **The technical documents**: a table of every technical doc with one line each.
3. **Feature index** (when there are features): feature → business flow → technical doc → main files.
4. **How this was verified**: the methods used (reading each entry point, tracing call chains, reading the schema or migrations, greps behind every "unused" or "never called" claim), and what "confirmed" versus "inferred" means in these docs.
5. **Observations**: what an engineer should know that isn't a bug report: rules the code breaks, dead code, duplicated logic, costs, surprising behaviour. Each item names its file. Report these, and don't change the code.
6. **Unverified areas**: everything marked "not verified" in any doc, with why it couldn't be checked (outside the repo, production-only settings, a service's internals).

## `## Sources`

Every technical doc ends with a list of the files it describes, as relative links:

```markdown
## Sources

- [`src/server/middleware/auth.ts`](../../../src/server/middleware/auth.ts): the session check
- [`db/migrations/004_tasks.sql`](../../../db/migrations/004_tasks.sql): the tasks table
- [`src/jobs/`](../../../src/jobs/): every scheduled job
```

A folder is allowed when the doc covers all of it. Refresh uses these lists to decide which docs a code change touches (`refresh.md`), so list every file a claim depends on, and nothing you didn't read.

## The docs README (the map)

`<docs>/README.md` is the first page of the portal ("Documentation map"):
- one paragraph on what the project is;
- where to start: the business README for what it does, the technical README for how it is built;
- how to open the portal: double-click `index.html` to read, or run the docs server to add notes;
- a short tree of the docs folder.
