# House style: how the author structures real projects

Two of the author's codebases show the same ideas at two weights. When a repo has no conventions of its own, start from the **lighter** one (jobak) and borrow from the heavier one (people-board) only for parts with real invariants. If the repo *does* have conventions, follow those instead. This file is a fallback, not an override.

Both are Next.js + TypeScript, but the ideas carry to any stack.

## Shared by both

- **Thin routes.** A route is `withMiddlewares(options, handler)`: the middleware handles errors, auth, rate limiting and validation, and the handler makes one call into the module. No `try/catch`, auth checks or `request.json()` in routes.
- **One class per action**, with an `execute(...)` method: `CreateEmployeeUseCase`, `SubmitFeedbackUseCase`.
- **Repositories hold all the SQL/ORM**, behind an interface owned by the domain (`IEmployeeRepository`, a port in `domain/`).
- **A manual composition root**, with no DI container. It is the only file that names concrete classes. Routes get ready-made objects from it.
- **Zod schemas for request input** in a `validation/` folder, tied to the shared type or contract.
- **Errors are thrown as typed exceptions**, which the error middleware maps to HTTP status codes and error codes.
- **Framework isolation** where it's cheap: people-board keeps `next/server` imports in one adapter file, so a NestJS migration touches one place.

## jobak: the light modular monolith (default)

```
src/app/api/v1/<area>/route.ts          thin route → getXModule().<action>.execute(...)
src/backend/modules/<name>/
  composition.ts    getXModule(): builds use cases + repositories once, cached on globalThis with a VERSION
  index.ts          public entry: getXModule and the types others may use
  application/      <action>.use-case.ts — one class per action; no SQL, no fetch
  domain/           types, pure rule functions, ports (interfaces) — no I/O
  infrastructure/   Pg<Name>Repository, adapters to outside services — the only SQL
  validation/       <name>-schema.ts, `satisfies z.ZodType<Contract>`
src/backend/shared/  middleware chain, exceptions, db helpers, rate limit, crypto
src/shared/contracts/ response shapes shared with the frontend
```

**Rules that make it light:**
- **A module uses only the folders it needs.** `feedback` is one use case and one repository. The AI cover-letter tool has no infrastructure. `account` has no infrastructure, because it reads other modules through ports.
- **"Split the repository from the use case, unless it's trivial."**
- **Cross-module calls go through a port in the consumer's own `domain/`.** The composition root answers it with the other module's use case:
  ```ts
  // preferences/domain/title-catalogue.ts: owned by preferences, not imported from job-catalogue
  export interface TitleCatalogue { resolve(titles: string[]): Promise<...> }
  // preferences/composition.ts
  const catalogue = getJobCatalogueModule();
  const titles: TitleCatalogue = { resolve: (list) => catalogue.resolve.execute(list) };
  ```
- **One door per outside dependency.** All AI provider calls go through one factory in the `integrations` module (`clientForUser.execute(userId)` → `complete()`). Provider SDKs and URLs appear only in `integrations/ai/infrastructure/providers/`.
- **Named rate-limit policies**, one per integration. Code calling an outside service runs `enforceRateLimit(policy, key)` first.
- **The frontend is vertical slices too** (`src/frontend/modules/<name>/` with `api/`, `components/`, `hooks/`, `views/`, only as needed). Each module has an `index.ts` (client-safe) and a `server.ts` (loaders and guards). It never imports the backend; it calls the HTTP API with shared contracts. A component with real logic becomes a folder: a `use-<name>.ts` hook, pure helpers, and region components.
- **Lint enforces the boundaries:** no reaching into another module's files, and no imports between frontend and backend. Both sides import only from `src/shared/` (contracts, error codes, auth switch). This is the skill's fixed full-stack rule, which applies to every repo.
- **Design decisions are recorded** in `docs/technical/design-records/specs|plans/YYYY-MM-DD-topic.md`.

**Adding a feature, jobak style:**
1. Zod schema in `validation/`.
2. Use case in `application/`.
3. Repository method in `infrastructure/`.
4. A port in `domain/` only if the use case needs something outside the module.
5. One line in `composition.ts`; bump `VERSION`.
6. Export from `index.ts` if others need it.
7. Thin route.

## people-board: the full Clean core (for rule-heavy domains)

```
src/backend_lib/modules/core/
  domain/
    constants/        limits and messages: ONE source for value objects, entities, Zod and DB migrations
    entities/         classes extending BaseEntity<Event>, validate() in the constructor path
    value-objects/    PersonEmail, PersonPhoneNumber… (from / fromNullable / fromDatabase / equals)
    events/           employee-created…
    ports/            repositories/IEmployeeRepository, IIdGenerator
    exceptions/       InvalidEmployeeManagerError…
  application/
    use-cases/<entity>/   one class per action
    services/             façade per entity grouping its use cases (EmployeeService)
    dto/                  input/output DTOs + mappers to view models
  infrastructure/     Drizzle tables + repositories
  validation/         Zod schemas built from domain/constants
  composition-root.ts manual wiring; exports singleton services
src/app/api/v1/(core)/<entity>/route.ts   imports services only from the composition root
src/backend_lib/shared/adapters/next.ts   the only file importing next/server
```

**Decisions worth copying:**
- **Constants as the single source of truth** for limits and messages, shared by value objects, entities, Zod schemas and migrations. This kills the "validated in three places with three numbers" bug.
- **Inject what does I/O; construct the rest.** Services receive repositories and `IIdGenerator`. Use cases are constructed inline inside service methods, not injected. Injecting every use case was tried and reverted: the composition root grew with every use case and constructors became long parameter lists, for no gain. Revisit only when a use case needs its own fake in tests or brings infrastructure dependencies of its own.
- **No DI container** (tsyringe or Inversify were rejected): wiring stays visible, and a later NestJS migration would get DI from the framework anyway.

**Adding a feature, people-board style:**
1. Entity and value objects.
2. Shared constants.
3. Port, if new persistence is needed.
4. Use case.
5. Service method.
6. Repository.
7. Register in the composition root.
8. Call from the route.

## Choosing between them for a new piece of work

| The piece… | Use |
|---|---|
| Is CRUD or reading, with few rules | jobak shape, low rungs: use case + repository, or just a query |
| Has identity, a lifecycle and many invariants (people, money, hierarchies, statuses) | people-board shape *for that part*: entity + value objects + constants + domain exceptions |
| Needs another module | A port in the consumer's domain, answered in the composition root |
| Calls an outside vendor | One adapter behind a port, in the owning module's infrastructure; rate-limit policy if it costs money or quota |
| Is UI | A frontend slice; logic in a hook; data through the module's `api/` functions and shared contracts |
