# Review checklist: is this feature's structure right-sized?

A review looks **in both directions**: structure that's missing where a force exists, and structure that exists where no force does. For each finding report:
- where (`file:line`);
- what you saw (quote the import or line);
- which force is present or absent;
- the change;
- what the change costs;
- when it's *not* worth doing.

Don't recommend a change without its cost.

## 1. Map first (keep it quick)
1. Read the repo's own architecture docs and one healthy feature, so you judge against the house rules and not an ideal.
2. Name the style actually in use and its size and lifespan. A prototype and a five-year product deserve different advice.
3. Trace two or three real flows end to end, reading **imports and constructor parameters**. They show the true dependency direction, whatever the folders claim.
4. While tracing, note **correctness, money, security and data-integrity bugs**. Report them first:
   - a side effect before an invariant check;
   - a missing transaction;
   - an `UPDATE` without `WHERE`;
   - client-controlled authorization flags;
   - floating-point money;
   - SQL built from strings.

   Users are hurt by bugs before they're hurt by layering. Link each one to its structural cause when there is one.

## 2. Missing structure (a force exists, nothing handles it)
- [ ] Business rules in routes, controllers, components, Server Actions or SQL.
- [ ] The same rule or limit duplicated across handlers, schemas and DB constraints with different values.
- [ ] Use cases or domain code importing an ORM, SDK, HTTP or framework package while the repo uses ports.
- [ ] Interfaces sitting next to their implementations, so the core imports infrastructure. The inversion is lost.
- [ ] `new SomeRepository()` inside business code instead of in the composition root.
- [ ] A request body bound straight into a use-case input, so the API dictates the contract.
- [ ] Use cases full of business `if`s → move the rules into the entity, a value object or a domain service.
- [ ] Domain objects calling each other directly → a domain service.
- [ ] A module importing another module's internals or tables → its public entry, or a port answered in the composition root.
- [ ] Full-stack app: backend code importing frontend code, frontend importing backend internals instead of calling the API, or shared code (contracts, schemas, constants) living inside one side → move the shared part to the top-level shared folder and add a lint rule (SKILL.md fixed rule).
- [ ] Money-critical decisions made on a replicated or eventually consistent copy.
- [ ] Raw domain objects published as cross-module events → integration-event DTOs.
- [ ] Module boundaries not enforced by lint, tests or tooling.
- [ ] Risky, frequently changed logic that can't be tested without a database.

## 3. Excess structure (cost with no force behind it)
- [ ] Interfaces with a single implementation, no test fake, and no plausible second one.
- [ ] Sinkhole services or layers that only forward calls.
- [ ] Mappers between identical shapes.
- [ ] Rich entities or value objects for data with no rules.
- [ ] Use cases injected everywhere when they're stateless (construct them inline).
- [ ] A DI container where manual wiring is a dozen lines.
- [ ] Modules without their own data or vocabulary, or a chatty pair that should be one module.
- [ ] Events nobody consumes; a bus between in-process modules that must stay consistent.
- [ ] Microservices or separate read stores with no measured scaling, deploy or team need.

## 4. Report
```text
### <N>. <short title> (Bug | Missing structure | Excess structure), <High/Med/Low>
Where: path/file.ts:line
Saw: <quoted import or line>
Force: <present/absent force, e.g. "invariant enforced only in the route; also reachable from the webhook">
Change: <the smallest concrete step>
Cost: <files, mapping, migration risk, learning>
Skip if: <when it isn't worth it>
```
End with:
1. The top three changes ranked by value-to-cost ratio.
2. What's already right-sized and should stay that way.
