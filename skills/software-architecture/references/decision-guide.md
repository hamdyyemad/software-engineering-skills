# Decision guide: how much structure does this feature need?

## Contents
1. The ladder: from "put it in the route" to "separate service"
2. Forces: what earns a step up, how to spot it, what to ask
3. Defaults you apply without asking
4. How modules talk to each other
5. Signs of too much and too little structure
6. Example rounds

---

## 1. The ladder

Start at rung 0 and climb only while a force from §2 is present. Each rung keeps everything below it. Name the rung in the decision.

| Rung | Shape | Earned by | Costs |
|---|---|---|---|
| **0. In place** | Code goes inside the existing route, handler, component or script, or the feature is a constant or a config entry | Nothing pushes it up: static data, a UI-only change, a field on an existing flow, a throwaway prototype | None now; tangles if rules arrive later |
| **1. Thin edge + one data function** | The route or handler does HTTP only (auth, input shape, response) and calls one query/repository function | Talks to the DB, but has no business rules: plain CRUD, listings, lookups | One more file |
| **2. Use case + repository** | One use-case class or function per action (`execute`) coordinates the steps; the repository holds all the SQL/ORM; the composition root wires them together | Several steps or a decision (check → write → notify); the same action reached from more than one entry point (route + webhook + cron + job); an action worth testing without HTTP | Two to three files per action |
| **3. Domain rules in the model** | Invariants live in an entity (`order.refund(amount)`), a value object (`Email`, `Money`), or pure rule functions; the use case only orchestrates | A rule that must *always* hold, whatever the entry point (limits, state transitions, money, uniqueness inside an aggregate); the same rule repeated in two places; the use case filling up with business `if`s | Types and mapping between DB rows and domain objects |
| **4. Port + adapter** | The consumer owns an interface for an outside dependency (`PaymentGateway`, `EmailSender`, `AiClient`); infrastructure implements it; the composition root plugs it in | A vendor SDK or outside API; a real chance of a second implementation; a need to fake it in tests; keeping I/O out of rule code | One interface plus mapping into your own types; indirection when reading the code |
| **5. New module** | A vertical slice with its own folder, its own tables, one public entry (`index.ts`/facade) and its own composition root | A distinct business capability with its own data and vocabulary, changing for its own reasons; the existing module would otherwise mix two capabilities; different people own it | Boundary rules, a public API to maintain, calls through ports instead of imports |
| **6. Async between modules** | Events through an in-process bus (or a durable outbox and broker), mapped to integration-event DTOs | The caller must not know or wait for who reacts; several consumers; slow or failure-prone side effects that must not break the request | Eventual consistency, retries, idempotency, ordering, harder debugging |
| **7. Separate deployable** | A service of its own (or CQRS with a separate read store) | Independent scaling, deploy cadence, technology or team that one deployment genuinely blocks; measured, not predicted | Network failures, distributed data, operations work. Almost never the answer for one feature |

Climbing is per piece, not per feature. Refunds can be rung 3 for the refund rule, rung 4 for the payment provider and rung 1 for the "list refunds" screen, all in the same feature.

## 2. Forces

For every force, **look in the code first**. Ask the developer only what the code can't tell you: business intent, future plans, constraints.

| Force | Look for | Ask when unknown | Pushes to |
|---|---|---|---|
| **Business invariant** | Rules in the ticket or spec: "can't exceed", "only if", "at most", "once", state names | "Must X always hold, even when it's triggered from a job or by an admin?" | 3 |
| **Multiple entry points** | Webhooks, cron, queues, admin tools, AI tools calling the same thing | "Will anything besides this route trigger it, like a webhook, a job or an admin action?" | 2 |
| **Outside dependency** | SDK imports, `fetch` to third parties, existing adapters for the same vendor | "Is <vendor> fixed, or might it change or need a second provider?" | 4 (reuse an existing port first) |
| **Testing pressure** | An existing test suite and what it fakes; how risky the logic is | Rarely ask. Follow the repo's testing habit | 2–4 |
| **Data ownership** | Which module owns the tables involved; whether the feature adds tables | "Does <data> belong to <existing module>, or is it its own thing with its own lifecycle?" | 5 if separate |
| **Needs another module** | Data or actions that live in another module | "Does this need fresh data from <module> at the moment of the action, or is a slightly stale copy fine?" | §4 |
| **Money or critical consistency** | Payments, balances, stock, quotas | "Should the payment and the record succeed or fail together?" | Transaction or source read inside rung 2–3; never a stale copy |
| **Side effects others care about** | Emails, notifications, analytics, audit, search indexing | "Must the request fail if the email fails?" | Direct call by default; 6 if it must not block or fail the request |
| **Lifespan** | A prototype branch, a feature flag, an experiment | "Is this an experiment we may delete in a month?" | Stay low |
| **Load / read shape** | Heavy listings, reports, dashboards joining many tables | "Roughly how much data, and how fresh must it be?" | Query function or SQL view (rung 1) before any separate read model |
| **Team / ownership** | CODEOWNERS, team folders | "Will another team own this?" | 5 |

## 3. Defaults (apply them, then mention them; don't turn them into questions)

1. **The repo's conventions win.** Same folder names, same file suffixes, same wiring style, same error handling, same validation library.
2. **Reads don't need a domain model.** Listings and lookups go straight from a query or repository function to a DTO, even in a module whose writes are rich (the course's CQRS-lite split: queries have no domain layer).
3. **Validate shape at the edge, enforce rules in the domain.** A schema (Zod or similar) checks the request; invariants live in rung 3, because the request is only one of the entry points. If the same limit appears in both, keep it in one constant used by both.
4. **Interfaces only where something gets swapped or faked.** Inject things that do I/O (repositories, ID generators, clocks, outside clients). Don't inject stateless helpers or use cases; construct them where they're used.
5. **One module's tables are read and written only by that module.** Sharing tables is the strongest, most hidden kind of coupling.
6. **Money-critical decisions read from the source of truth**, inside a transaction where it matters, never from a replicated copy.
7. **Raise an event only when something consumes it now.** No technical events "for later".
8. **Never let a request shape dictate a use-case contract.** Map the request to the use case's own input type when they differ.
9. **Start with an application service or use case; extract a domain service** when cross-entity rules pile up as `if`s.
10. **Order side effects after checks.** Validate invariants before charging, emailing or publishing.

## 4. How modules talk to each other

Default, top to bottom, stopping at the first option that works:

1. **Don't.** If two modules call each other constantly, they're one module. Merge them.
2. **Direct call through a port owned by the caller.** The consumer declares a small interface in its own domain (`TitleCatalogue`, `NotificationSender`), and the composition root answers it with the other module's use case or facade. Fast, simple and explicit, and the call mechanism can change later without touching the caller.
3. **Event, in process.** The producer publishes an integration-event DTO (never the domain object); consumers subscribe in their infrastructure and handle it in their application layer. Use this when the producer shouldn't know its consumers. Expect a thin consumer module to learn about every module it listens to.
4. **Durable messaging (outbox or broker).** Use this when losing an event is unacceptable or work must survive a crash or retry.

Never: import another module's internal files; read or write its tables; publish raw domain objects.

| Style | Coupling | Complexity | Freshness |
|---|---|---|---|
| Shared tables | Very high (hidden) | Very low | Fast |
| Direct call via port/facade | Medium | Low | Immediate |
| Messaging / events | Low | High | Fast, eventually consistent |
| File transfer / batch | Low | Medium | Slow (external systems only) |

## 5. Signals

**Too much structure (remove or don't add):**
- An interface with one implementation, no fake in tests, and no plausible second one.
- A service method that only forwards to a repository (sinkhole layer).
- Mappers copying identical shapes back and forth.
- Rich entities for data with no rules.
- A module without its own data or vocabulary.
- Events no one consumes.
- A message bus between modules that live in the same process and must stay consistent.
- "In case we switch databases."

**Too little structure (add the lowest rung that fixes it):**
- Business rules in routes, components or SQL strings.
- The same check copied into two handlers.
- A use case importing an SDK or ORM directly while the repo uses ports.
- A module importing another module's internals or tables.
- In a full-stack app, the backend importing frontend code, the frontend importing backend internals, or code that both sides use kept inside one of them.
- Money moved before the invariant is checked.
- Nothing testable without a database, for logic that's risky and changes often.

## 6. Example rounds

Trivial (no interview):
> Countries we ship to are a fixed list used by one dropdown. → Rung 0: a typed constant in the shared contracts the frontend already imports. No endpoint, table or module. "Anything that makes this more than it looks, like an admin needing to edit the list?"

Non-trivial, round 1 (only questions whose answers change the shape):
```
❓ **Q1 · Partial refunds**: Can a support agent refund part of an order, as long as the total refunded never exceeds what was paid?
➡️ Recommended: yes. That's the invariant that justifies putting `refund()` on Order (rung 3) instead of in the route.

❓ **Q2 · Failure coupling**: If the confirmation email fails, should the refund still go through?
➡️ Recommended: yes. Call notifications after the refund commits, and log the failure. No event bus needed.
```
Asked nothing about the framework, the payment provider or the folder layout: the code already showed Next.js, an existing `PaymentGateway` port and the module layout.
